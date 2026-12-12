import assert from 'node:assert/strict';
import test from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {loadAutomationDiscoveryInputs,loadAutomationMerchandising} from '../scripts/catalog/automation-inputs.mjs';
const NOW=Date.parse('2026-11-06T20:00:00.000Z');
function runtime(value){return{care:'/owned/care',state:{async bytes(){if(value instanceof Error)throw value;return Buffer.from(JSON.stringify(value));}}};}
test('campaign leads deduplicate all identities including held records before fetching',async()=>{
  const leads=[{campaignKey:'a',observedAt:'2026-11-06T12:00:00.000Z',endsAt:'2026-11-10T12:00:00.000Z',advertisedRate:'20%',
    discoveryAsins:['B000000001','B000000002','B000000003']}];
  const db={prepare(sql){return{async all(){return{results:sql==='SELECT id FROM products'?[{id:'B000000001'},{id:'B000000002'}]:[
    {topic:'funny guitar gift',completed_searches:8,zero_result_searches:4,sparse_searches:1},
    {topic:'one private search',completed_searches:1,zero_result_searches:1,sparse_searches:0},
    {topic:'private@example.com',completed_searches:8,zero_result_searches:8,sparse_searches:0},
  ]};}};}};
  assert.deepEqual(await loadAutomationDiscoveryInputs({runtime:runtime(leads),db,now:NOW}),{leadAsins:['B000000003'],searchTopics:['funny guitar gift']});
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
