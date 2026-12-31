import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {giftGuides} from '../lib/gift-guide-definitions.ts';
import {createCatalogD1ReadOnlyRest} from '../scripts/catalog/d1-write-rest.ts';
import {loadAutomationDiscoveryInputs,loadAutomationMerchandising} from '../scripts/catalog/automation-inputs.mjs';
const NOW=Date.parse('2026-11-06T20:00:00.000Z');
function runtime(value){return{care:'/owned/care',state:{async bytes(){if(value instanceof Error)throw value;return Buffer.from(JSON.stringify(value));}}};}
test('campaign leads deduplicate all identities including held records before fetching',async()=>{
  const leads=[{campaignKey:'a',observedAt:'2026-11-06T12:00:00.000Z',endsAt:'2026-11-10T12:00:00.000Z',advertisedRate:'20%',
    discoveryAsins:['B000000001','B000000002','B000000003']}];
  const db={prepare(sql){return{async all(){assert.equal(sql,'SELECT id FROM products');
    return{results:[{id:'B000000001'},{id:'B000000002'}]};}};}};
  assert.deepEqual(await loadAutomationDiscoveryInputs({runtime:runtime(leads),db,now:NOW}),{leadAsins:['B000000003'],searchTopics:[]});
});
test('daily discovery combines unmet wording variants and only returns public vocabulary positions from D1',async t=>{
  const sqlite=new DatabaseSync(':memory:');
  t.after(()=>sqlite.close());
  sqlite.exec(readFileSync(new URL('../migrations/d1/0017_search_demand.sql',import.meta.url),'utf8'));
  const insert=sqlite.prepare(`INSERT INTO search_demand VALUES (hex(randomblob(16)),?,?,?,?,?,?)`);
  function search(day,topic,count=0,rank=null,expiry=2147483647){
    insert.run('2026-11-0'+day,topic,count===null?'unavailable':'results',count,rank,expiry);
  }
  sqlite.exec('CREATE TABLE catalog_public_products(public_id INTEGER PRIMARY KEY, title, catalog_revision)');
  const add=sqlite.prepare('INSERT INTO catalog_public_products (title,catalog_revision) VALUES (?,?)');
  for(const title of ['Guitar guitar lamp','Guitar comb','Guitar calendar','Lion hat','Lion hat','Lion hat','Lion hat',
    'Drum with drumsticks','Violin','Maracas','Organ','Trombone','Harp'])add.run(title,'current');
  add.run('Guitar harp','prior');
  search(2,'guitar for a musician');search(3,'plastic guitar',1);search(5,'privateword guitar gear',3);
  search(4,'golf');search(5,'privateword golf prizes'); // Guide keyword, no matching titles.
  for(const term of ['privateword','lion','drum','violin','maracas','organ','harp'])search(5,term);
  search(4,'privateword');search(4,'lion');search(4,'drum',3,2);search(4,'violin',null);
  search(4,'maracas',4);search(4,'organ',0,null,1);search(6,'harp harp');
  search(2,'trombone');search(3,'trombone');search(3,'with');search(4,'with');search(5,'with');
  const config={accountId:'a'.repeat(32),databaseId:'00000000-0000-4000-8000-000000000001',databaseName:'fixture',token:'mock'};
  const db=await createCatalogD1ReadOnlyRest({...config,fetch:async(_,request)=>{
    const result=request.body?JSON.parse(request.body).batch.map(({sql,params})=>{
      const results=sql.includes('catalog_runs')?[]:sqlite.prepare(sql).all(...params);
      if(sql.includes('search_demand'))for(const row of results)assert.deepEqual(Object.keys(row),['position']);
      return{success:true,results,meta:{served_by_primary:true,rows_read:results.length,rows_written:0}};
    }):{uuid:config.databaseId,name:config.databaseName,read_replication:{mode:'disabled'}};
    return Response.json({success:true,result});
  }});
  const discover=async()=> (await loadAutomationDiscoveryInputs({runtime:runtime([]),db,revision:'current',now:NOW})).searchTopics;
  assert.deepEqual(await discover(),['funny guitar gifts','funny golf gifts']);
  add.run('Guitar bottle','current');
  const [first,guide]=await discover();
  assert.equal(first,'funny golf gifts');
  assert.ok(giftGuides.some(g=>!g.curatedProductIds&&g.title.toLowerCase()===guide));
  assert.notEqual(first,guide);
  search(5,'harp gear'); // Two distinct observations on the same day also count.
  assert.deepEqual(await discover(),['funny golf gifts','funny harp gifts']);
  search(4,'harp');search(3,'harp');search(4,'maracas');
  assert.deepEqual(await discover(),['funny harp gifts','funny golf gifts']);
});
test('a spare slot rotates one thin guide each day and leaves covered guides alone',async()=>{
  const catalog=['Garden hat','Garden gnome','Gardener gloves','Gardening tools'].map(title=>({title}));
  const db={prepare:sql=>({bind:()=>({all:()=>({results:sql.includes('catalog_public_products')?catalog:[]})})})};
  const discover=async day=>(await loadAutomationDiscoveryInputs({runtime:runtime([]),db,revision:'current',now:NOW+day*86400000})).searchTopics;
  const choices=[];
  for(let i=0;i<giftGuides.length;i++){
    const topics=await discover(i);
    assert.equal(topics.length,1);
    assert.deepEqual(topics,await discover(i));
    choices.push(...topics);
  }
  assert.ok(new Set(choices).size>1);
  assert.ok(choices.includes('funny golf gifts'));
  assert.ok(!choices.includes('funny gardening gifts'));
});
test('absent/stale campaigns and unavailable telemetry do not block ordinary discovery',async()=>{
  const db={prepare(sql){return{async all(){if(sql!=='SELECT id FROM products')throw Error('missing optional table');return{results:[]};}};}};
  const missing=Object.assign(Error('missing'),{code:'ENOENT'});
  assert.deepEqual(await loadAutomationDiscoveryInputs({runtime:runtime(missing),db,now:NOW}),{leadAsins:[],searchTopics:[]});
  const stale=[{campaignKey:'a',observedAt:'2026-10-01T12:00:00.000Z',asins:['B000000003']}];
  assert.deepEqual((await loadAutomationDiscoveryInputs({runtime:runtime(stale),db,now:NOW})).leadAsins,[]);
});
test('without campaign leads, read only recent completed visual rejections, not the products table',async t=>{
  const sqlite=new DatabaseSync(':memory:');
  t.after(()=>sqlite.close());
  sqlite.exec(`
    CREATE TABLE catalog_runs(id,started_at,mode,status,dry_run);
    CREATE TABLE catalog_run_items(sequence INTEGER PRIMARY KEY,run_id,external_id,decision,source_record_json);
    INSERT INTO catalog_runs VALUES ('ok','2026-10-30','daily','completed',0),
      ('old','2026-10-29','daily','completed',0),('failed','2026-11-05','daily','failed',0);
    INSERT INTO catalog_run_items(run_id,external_id,decision,source_record_json) VALUES
      ('ok','B000000001','reject','{"stage":"editorial_admission"}'),
      ('ok','B000000002','defer','{"stage":"editorial_admission"}'),
      ('ok','B000000003','reject','{"stage":"other"}'),
      ('old','B000000004','reject','{"stage":"editorial_admission"}'),
      ('failed','B000000005','reject','{"stage":"editorial_admission"}');`);
  const db={prepare:sql=>({bind:since=>({all:()=>({results:sqlite.prepare(sql).all(since)})})})};
  const inputs=await loadAutomationDiscoveryInputs({runtime:runtime([]),db,now:NOW});
  assert.deepEqual(inputs.recentRejects,['B000000001']);
});
test('unverified campaign metadata never produces a monetary boost',async()=>{
  const db={prepare(){return{bind(){return this;},async all(){return{results:[]};}};}};
  assert.deepEqual(await loadAutomationMerchandising({runtime:runtime({untrusted:'not website participation'}),db,seal:{projectionReceipt:{catalog_revision:'owned'}},now:NOW}),{});
});
