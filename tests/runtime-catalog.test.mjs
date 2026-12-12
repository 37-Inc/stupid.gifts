import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {exportRuntimeCatalog} from '../scripts/catalog/export-runtime-catalog.ts';
import {serveProductMedia} from '../workers/site/product-media.ts';
import {runtimeDigest,runtimeOverlayKey} from '../lib/catalog/runtime-catalog.ts';
import {createRuntimeCatalogReader} from '../workers/site/runtime-data.ts';
import {createContentRequestStore} from '../lib/catalog/content-admin.ts';
import {applyRuntimeCollection} from '../lib/catalog/runtime-collections.ts';
import {DERIVED_SEARCH_PROFILE,semanticVectorIdentity,semanticPublicFields,semanticVectorMetadata} from '../lib/catalog/semantic-profile.ts';
import {canonicalJson} from '../lib/catalog/canonical-json.ts';
import {createDerivedSemanticSearch} from '../workers/site/derived-search.ts';

const uuid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`,source='a'.repeat(40);
const product=n=>({id:'B'+String(n).padStart(9,'0'),publicId:uuid(n),slug:'desk-goose-'+n,title:'Magnetic desk goose '+n,
  description:'A goose that holds paperclips.',source:'amazon',currency:'USD',price:0,isActive:true,qualityScore:1,indexable:false,
  eligibleUntil:null,imageUrl:'/images/gift-placeholder.svg',affiliateUrl:'https://www.amazon.com/dp/B'+String(n).padStart(9,'0')+'?tag=goose-gifts-37-20'});
async function fixture(t){
  const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());
  sql.exec('CREATE TABLE publication_receipts(release_id TEXT PRIMARY KEY);CREATE TABLE catalog_build_requests(request_id TEXT PRIMARY KEY);');
  for(const name of ['0018_content_admin_requests.sql','0019_runtime_catalog.sql'])sql.exec(await readFile(new URL('../migrations/d1/'+name,import.meta.url),'utf8'));
  let lost=false;
  const db={prepare(query){let params=[];return{bind(...p){params=p;return this;},async all(){return{results:sql.prepare(query).all(...params).map(r=>({...r}))};},async run(){return sql.prepare(query).run(...params);}};},
    async batch(statements){sql.exec('BEGIN');try{for(const statement of statements)await statement.run();sql.exec('COMMIT');}catch(error){sql.exec('ROLLBACK');throw error;}
      if(lost){lost=false;throw Error('synthetic lost batch ACK');}}};
  const objects=new Map(),events=[],time={now:Date.now()};
  const store={async get(key){return objects.has(key)?{bytes:objects.get(key),etag:'"fixture"'}:null;},async putImmutable(key,bytes){events.push(['put',key]);const old=objects.get(key);
    if(old)assert.deepEqual(old,bytes);else objects.set(key,new Uint8Array(bytes));return{bytes,etag:'"fixture"'};}};
  const snapshot={schemaVersion:1,dataKind:'catalog',catalogRevision:'test-public',generatedAt:new Date(time.now-1000).toISOString(),products:[product(1),product(2)],heldProducts:[],slugHistory:[]};
  const publish=async sourceSnapshot=>{
    const result=await exportRuntimeCatalog({snapshot:sourceSnapshot,releaseId:'accepted-test',sourceCodeSha:source,store,registerFinite:async ref=>events.push(['register',ref.key])});
    sql.exec("DELETE FROM catalog_runtime_head;INSERT OR IGNORE INTO publication_receipts VALUES('accepted-test');");
    // A test creates a fresh data fixture, not a mutation of immutable receipts.
    if(!sql.prepare('SELECT 1 FROM catalog_runtime_publications').get())sql.prepare('INSERT INTO catalog_runtime_publications(release_id,catalog_revision,data_sha256,source_snapshot_sha256,public_snapshot_sha256,owner_json,created_at) VALUES(?,?,?,?,?,?,?)')
      .run('accepted-test',sourceSnapshot.catalogRevision,result.dataSha256,result.sourceSnapshotSha256,result.publicSnapshotSha256,'{}',new Date(time.now).toISOString());
    sql.prepare('INSERT INTO catalog_runtime_head(singleton,release_id,version,enabled) VALUES(1,?,1,1)').run('accepted-test');return result;
  };
  const env={RUNTIME_CATALOG_ENABLED:'true',DB:db,CATALOG_DATA:{async get(key){const bytes=objects.get(key.replace(/^catalog-v1\//,''));return bytes?{async arrayBuffer(){return new Uint8Array(bytes).buffer;}}:null;}}};
  return{sql,db,store,objects,events,time,snapshot,publish,env,loseAck(){lost=true;}};
}
test('trim stale seed lookups without losing a restored exact match or accepting a forged one',async t=>{
  const {store,snapshot}=await fixture(t);
  const entries=await Promise.all(snapshot.products.map(async p=>{
    const input={publicId:p.publicId,productId:p.id,publicFieldsSha256:await runtimeDigest(canonicalJson(semanticPublicFields(p))),
      inputSha256:'1'.repeat(64),originalNativeSha256:'2'.repeat(64),derivedNativeSha256:'3'.repeat(64),
      receiptSha256:'4'.repeat(64),sourceFactsHash:'5'.repeat(64)};
    return {...input,vectorId:await semanticVectorIdentity(input)};
  }));
  const catalog={schemaVersion:1,indexName:'offline-derived',profile:DERIVED_SEARCH_PROFILE,entries};
  const exportSeed=async (snapshot,semanticCatalog)=> (await exportRuntimeCatalog({snapshot,semanticCatalog,
    releaseId:'semantic-test',sourceCodeSha:source,store})).data;
  const changed=structuredClone(snapshot),p=changed.products[0];
  const match={id:entries[0].vectorId,metadata:semanticVectorMetadata(entries[0]),score:.9};
  p.title='Changed desk toy';
  const reduced=await exportSeed(changed,catalog);
  assert.equal(reduced.semanticCatalog.entries.length,catalog.entries.length-1);
  assert.ok(catalog.entries.some(e=>e.vectorId===match.id));
  const resolve=(data,m)=>createDerivedSemanticSearch(data.snapshot,data.semanticCatalog,
    data.repairedSemanticIds,data.legacySemanticFieldsSha256).resolve([m]);
  assert.deepEqual(await resolve(reduced,match),[]);
  const restored=await exportSeed(snapshot,reduced.semanticCatalog);
  assert.equal((await resolve(restored,match))[0].product.id,p.id);
  assert.deepEqual(await resolve(restored,{...match,metadata:{...match.metadata,inputSha256:'0'.repeat(64)}}),[]);
  const broken=structuredClone(catalog);
  broken.entries.find(e=>e.vectorId===match.id).inputSha256='0'.repeat(64);
  await assert.rejects(exportSeed(changed,broken),/semantic_vector_identity_mismatch/);
});

test('concurrent readers share one protected load, propagate failure and recover on the next request',async t=>{
  const f=await fixture(t);await f.publish(f.snapshot);
  const read=createRuntimeCatalogReader(()=>f.time.now),tasks=[],ctx={waitUntil(task){tasks.push(task);}};
  const get=f.env.CATALOG_DATA.get;
  let reads=0;
  f.env.CATALOG_DATA.get=async key=>{if(++reads===1)throw Error('offline outage');return get(key);};
  await Promise.all([assert.rejects(read(f.env,ctx),/offline outage/),assert.rejects(read(f.env,ctx),/offline outage/)]);
  assert.equal(reads,1);assert.equal(tasks.length,1);
  const view=await read(f.env,ctx);
  assert.equal(view.head.releaseId,'accepted-test');
  assert.equal(await read(f.env,ctx),view);
  assert.equal(reads,2);assert.equal(tasks.length,2);
  await Promise.all(tasks);
});
test('a licensed base photo is served only at the exact published ASIN path',async t=>{
  const f=await fixture(t),p=f.snapshot.products[0],path='/images/product-media/'+p.id+'/'+'a'.repeat(64)+'.png';
  p.imageUrl=path;
  await f.publish(f.snapshot);
  const view=await createRuntimeCatalogReader(()=>f.time.now)(f.env);
  const bucket={get:key=>{assert.equal(key,path.slice('/images/product-media/'.length));return {size:3,body:new Response('png').body};}};
  const read=pathname=>{const url=new URL(pathname,'https://stupid.gifts');return serveProductMedia(new Request(url),url,view,bucket,()=>f.time.now);};
  assert.equal(await (await read(path)).text(),'png');
  assert.equal((await read(path.replace('.png','.jpg'))).status,404);
  assert.equal((await read(path.replace(p.id,f.snapshot.products[1].id))).status,404);
  const bad=structuredClone(f.snapshot);bad.products[1].imageUrl=path;
  await assert.rejects(f.publish(bad),/runtime_local_image_not_bound/);
});
test('finite DTOs register original retention BEFORE upload and remain outside permanent base; missing/expired overlays use cleared data',async t=>{
  const f=await fixture(t),finite={...product(1),description:'A finite supplier observation.',imageUrl:'https://m.media-amazon.com/images/I/fixture.jpg',eligibleUntil:new Date(f.time.now+20000).toISOString(),persistent:product(1)};
  f.snapshot.products[0]=finite;const exported=await f.publish(f.snapshot),ref=exported.data.overlays[0],key=runtimeOverlayKey(ref).slice(11),body=f.objects.get(key);
  assert.equal(exported.data.snapshot.products[0].description,product(1).description);
  assert.ok(!JSON.stringify(exported.data.snapshot).includes('finite supplier'));
  assert.ok(f.events.findIndex(e=>e[0]==='register'&&e[1]===key)<f.events.findIndex(e=>e[0]==='put'&&e[1]===key));
  f.objects.delete(key);const read=createRuntimeCatalogReader(()=>f.time.now);
  assert.equal((await read(f.env)).data.snapshot.products[0].description,product(1).description);
  f.objects.set(key,body);f.time.now+=5001;
  assert.equal((await read(f.env)).data.snapshot.products[0].description,finite.description,'A failed optional read is retried without a new data release');
  f.time.now+=20000;const before=f.env.DB;f.env.DB={...before,prepare(){throw Error('synthetic outage');}};
  // Keep the same binding identity; scope changes must never inherit a cache.
  f.env.DB=before;const original=before.prepare;before.prepare=()=>{throw Error('synthetic outage');};
  assert.equal((await read(f.env)).data.snapshot.products[0].description,product(1).description);
  before.prepare=original;
});
test('malformed overlay is atomic per group and hash/identity-bound; missing local images fail before transport',async t=>{
  const f=await fixture(t);f.snapshot.products[0]={...product(1),eligibleUntil:new Date(f.time.now+20000).toISOString(),persistent:product(1)};
  const result=await f.publish(f.snapshot),ref=result.data.overlays[0],key=runtimeOverlayKey(ref).slice(11);
  f.objects.set(key,new TextEncoder().encode('corrupt'));
  assert.equal((await createRuntimeCatalogReader(()=>f.time.now)(f.env)).data.snapshot.products[0].eligibleUntil,null);
  const bad=structuredClone(f.snapshot);bad.products[1].imageUrl='/images/not-exported.jpg';
  await assert.rejects(exportRuntimeCatalog({snapshot:bad,releaseId:'bad',sourceCodeSha:source,store:f.store}),/runtime_local_image_not_bound/);
  assert.equal(await runtimeDigest(f.objects.get('public-catalog/'+result.dataSha256+'.json')),result.dataSha256);
});
test('shared collections apply atomically, retain audit/history, recover a lost ACK and reject stale manual/daily races',async t=>{
  const f=await fixture(t);await f.publish(f.snapshot);const requests=createContentRequestStore(f.db);
  const input={requestId:'manual-collection-fixture-001',resource:'/collections/matan',action:'collection',actor:'staff-fixture',reason:'Reviewed lineup',
    baseCatalogRevision:f.snapshot.catalogRevision,expectedRevision:0,payload:{ids:[uuid(2),uuid(1)]}};
  const saved=await requests.save(input,new Date(f.time.now).toISOString());f.loseAck();
  assert.equal((await applyRuntimeCollection(f.db,saved.request)).state,'applied');
  assert.equal(f.sql.prepare('SELECT version FROM catalog_runtime_head').get().version,2);
  await applyRuntimeCollection(f.db,saved.request);assert.equal(f.sql.prepare('SELECT version FROM catalog_runtime_head').get().version,2);
  const stale=await requests.save({...input,requestId:'manual-collection-fixture-002',expectedRevision:1,payload:{ids:[uuid(1)]}},new Date(f.time.now).toISOString());
  const latest=await requests.save({...input,requestId:'manual-collection-fixture-003',expectedRevision:2,payload:{ids:[uuid(2)]}},new Date(f.time.now).toISOString());
  await assert.rejects(applyRuntimeCollection(f.db,stale.request),/revision_conflict/);
  await applyRuntimeCollection(f.db,latest.request);
  assert.equal(f.sql.prepare('SELECT count(*) n FROM content_admin_requests').get().n,3);
  assert.equal(f.sql.prepare('SELECT count(*) n FROM catalog_runtime_collections').get().n,2);
  const read=await createRuntimeCatalogReader(()=>f.time.now)(f.env);assert.deepEqual(read.collections['/collections/matan'].payload.ids,[uuid(2)]);
  assert.throws(()=>f.sql.prepare("UPDATE catalog_runtime_collections SET payload_json='{}'").run(),/immutable/);
});
test('product corrections and visibility use the same atomic revision service without changing source or license deadlines',async t=>{
  const f=await fixture(t);f.snapshot.products[0]={...product(1),eligibleUntil:new Date(f.time.now+20000).toISOString(),persistent:product(1)};
  await f.publish(f.snapshot);const before=JSON.stringify(f.snapshot),store=createContentRequestStore(f.db);
  const edit=async(payload,revision)=>{const saved=await store.save({requestId:'product-edit-fixture-'+revision,resource:'/products/'+uuid(1),action:'product',
    actor:'staff-fixture',reason:'Reviewed factual edit',baseCatalogRevision:f.snapshot.catalogRevision,expectedRevision:revision,payload},new Date(f.time.now).toISOString());
    f.loseAck();await applyRuntimeCollection(f.db,saved.request);await applyRuntimeCollection(f.db,saved.request);};
  await edit({title:'A corrected goose name',description:'A corrected factual sentence.'},0);
  const read=createRuntimeCatalogReader(()=>f.time.now);let view=await read(f.env),p=view.data.snapshot.products[0];
  assert.equal(p.title,'A corrected goose name');assert.equal(p.persistent.description,'A corrected factual sentence.');
  assert.equal(p.eligibleUntil,f.snapshot.products[0].eligibleUntil);assert.deepEqual(view.data.repairedSemanticIds,[uuid(1)]);
  await edit({visibility:'unlisted'},1);f.time.now+=6000;view=await read(f.env);
  assert.equal(view.data.snapshot.products.length,1);assert.equal(view.data.snapshot.heldProducts[0].publicId,uuid(1));
  const prepare=f.db.prepare;f.db.prepare=()=>{throw Error('offline');};f.time.now+=6000;
  assert.equal((await read(f.env)).data.snapshot.heldProducts[0].publicId,uuid(1),'An outage cannot erase an editorial hold');f.db.prepare=prepare;
  await edit({visibility:'listed'},2);f.time.now+=20000;view=await read(f.env);
  assert.equal(view.data.snapshot.products[0].description,'A corrected factual sentence.');assert.equal(view.data.snapshot.products[0].eligibleUntil,null);
  assert.equal(JSON.stringify(f.snapshot),before);assert.equal(f.sql.prepare('SELECT count(*) n FROM catalog_runtime_collections').get().n,3);
});
