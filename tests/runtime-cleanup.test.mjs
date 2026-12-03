import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {CATALOG_SCOPE} from '../scripts/catalog/automation-runtime.mjs';
import {cleanupRuntimeCatalog} from '../scripts/catalog/cleanup-runtime-catalog.mjs';

// Exercise the real D1 client configuration, not just the sweep loop.
function fixture(t){
  const db=new DatabaseSync(':memory:'),objects=new Map(),deleted=[];
  t.after(()=>db.close());
  db.exec('CREATE TABLE catalog_runtime_retention(object_key TEXT PRIMARY KEY,sha256 TEXT,not_after TEXT,purged_at TEXT)');
  t.mock.method(globalThis,'fetch',async(_,init)=>{
    const result=init.method==='GET'
      ?{uuid:CATALOG_SCOPE.databaseId,name:CATALOG_SCOPE.databaseName,read_replication:{mode:'disabled'}}
      :JSON.parse(init.body).batch.map(({sql,params})=>{
        const results=db.prepare(sql).all(...params);
        return{success:true,results,meta:{served_by_primary:true,rows_read:results.length,rows_written:Number(sql.startsWith('UPDATE'))}};
      });
    return Response.json({success:true,result});
  });
  const durable={get:async key=>objects.get(key),remove:async(key,etag)=>{
    assert.equal(etag,objects.get(key).etag);deleted.push(key);objects.delete(key);
  }};
  function add(ms,prefix='public-overlays'){
    const bytes=Buffer.from(String(ms)),sha=createHash('sha256').update(bytes).digest('hex');
    const key=`${prefix}/${ms}/${sha}${prefix==='public-overlays'?'.json':''}`;
    db.prepare('INSERT INTO catalog_runtime_retention VALUES(?,?,?,NULL)').run(key,sha,new Date(ms).toISOString());
    objects.set(key,{bytes,etag:'etag-'+ms});return key;
  }
  const sweep=()=>cleanupRuntimeCatalog({token:async()=>'fixture',durable},{now:()=>new Date(1000)});
  return{add,sweep,durable,objects,deleted};
}

test('ordinary sweep drains oldest 100, distinguishes absent bodies and leaves future assets alone',async t=>{
  const f=fixture(t);
  for(let i=1;i<=99;i++)f.add(i);
  f.objects.delete(f.add(100,'public-finite-assets'));
  const last=f.add(1000,'public-finite-assets'),future=f.add(1001);
  const first=await f.sweep();
  assert.equal(first.state,'more_due');assert.equal(first.remaining,1);
  assert.equal(first.oldestDue,new Date(1000).toISOString());
  assert.equal(first.removed,99);assert.equal(first.alreadyAbsent,1);
  const next=await f.sweep();
  assert.equal(next.state,'complete');assert.equal(next.remaining,0);assert.equal(next.removed,1);
  assert.equal(f.deleted.at(-1),last);assert.deepEqual([...f.objects.keys()],[future]);
});

test('unconfirmed deletion retries as absent; corruption and permanent keys are never marked',async t=>{
  const f=fixture(t),first=f.add(1),second=f.add(2),protectedKey=f.add(3,'public-assets');
  const remove=f.durable.remove;
  f.durable.remove=async(...args)=>{await remove(...args);throw Error('lost_ack');};
  await assert.rejects(f.sweep(),/lost_ack/);
  f.durable.remove=remove;
  const bytes=f.objects.get(second).bytes;
  f.objects.get(second).bytes=Buffer.from('changed');
  await assert.rejects(f.sweep(),/runtime_retention_body_changed/);
  f.objects.get(second).bytes=bytes;
  await assert.rejects(f.sweep(),/runtime_retention_binding_changed/);
  await assert.rejects(f.sweep(),/runtime_retention_binding_changed/);
  assert.deepEqual(f.deleted,[first,second]);assert.ok(f.objects.has(protectedKey));
});
