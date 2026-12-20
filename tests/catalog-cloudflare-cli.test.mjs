import assert from 'node:assert/strict';
import test from 'node:test';
import {localCloudflareReference,resolveCloudflareCredential} from '../scripts/catalog/check-cloudflare-runner.ts';
import {CATALOG_SCOPE} from '../scripts/catalog/catalog-scope.mjs';
import {reportRows,searchDemandCommand} from '../scripts/ops/search-demand-report.mjs';

test('Cloudflare REST credentials are explicit and cannot silently fall back',async()=>{
  assert.deepEqual(localCloudflareReference({CLOUDFLARE_API_TOKEN:'unrelated'}),{type:'wrangler_oauth'});
  assert.throws(()=>localCloudflareReference({STUPID_GIFTS_CF_AUTH:'typo'}),/auth_mode/);
  const ref=localCloudflareReference({STUPID_GIFTS_CF_AUTH:'environment'});
  assert.deepEqual(ref,{type:'environment',name:'STUPID_GIFTS_CLOUDFLARE_API_TOKEN'});
  const no=()=>assert.fail('unexpected credential fallback');
  await assert.rejects(resolveCloudflareCredential(ref,no,no,()=>{throw Error('missing');}),/missing/);
  assert.equal(await resolveCloudflareCredential(ref,no,no,()=> 'synthetic'),'synthetic');
});
test('search reporting separates production from local fixtures and preserves row output',()=>{
  const remote=searchDemandCommand(7),local=searchDemandCommand(7,true);
  assert.deepEqual(remote.slice(0,4),['d1','query',CATALOG_SCOPE.databaseId,'--sql']);
  assert.deepEqual(local.slice(3,6),['--local','--persist-to','.cloudflare/state']);assert.ok(!local.includes(CATALOG_SCOPE.databaseId));
  assert.match(remote.at(-1),/^SELECT/);assert.equal(remote.at(-1),local.at(-1));
  assert.throws(()=>searchDemandCommand(31));
  const rows=[{success:true,results:[{topic:'sample'}]}];
  assert.deepEqual(reportRows(JSON.stringify(rows)),rows);
  assert.deepEqual(reportRows(JSON.stringify([{success:true,results:{columns:['topic'],rows:[['sample']]}}])),rows);
  assert.throws(()=>reportRows('[{"success":false}]'),/failed/);
});
