import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtemp,realpath,rm} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {APIConnectionError,APIConnectionTimeoutError,APIError} from 'openai/core/error';
import {hostedCommandEnvironment,hostedPublicationProgress} from '../scripts/catalog/hosted-coordinator.mjs';
import {interestQueries,rankInterest,readInterest} from '../scripts/ops/homepage-interest.mjs';
import {recentInterest,curateAutomationHomepage} from '../scripts/catalog/automated-homepage.mjs';
import {createOperatorStateStore} from '../scripts/catalog/operator-state-store.ts';
const repository=fileURLToPath(new URL('..',import.meta.url)),source=execFileSync('git',['rev-parse','HEAD'],{cwd:repository,encoding:'utf8'}).trim();
async function fixture(t){
  const base=await realpath(await mkdtemp(path.join(os.tmpdir(),'automated-homepage-')));t.after(()=>rm(base,{recursive:true,force:true}));
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const products=Array.from({length:24},(_,n)=>({id:'B'+String(n).padStart(9,'0'),publicId:'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),
    slug:'test-only-'+n,title:'Owned fixture '+n,description:'A factual owned fixture object.',imageUrl:'https://example.invalid/'+n+'.jpg',
    affiliateUrl:'https://www.amazon.com/dp/B'+String(n).padStart(9,'0')+'?tag=fixture-20',source:'amazon',currency:'USD',price:0,
    isActive:true,qualityScore:.5,eligibleUntil:null,indexable:true}));
  const rows=products.map(p=>({public_display_json:JSON.stringify(p)}));
  const db={prepare(query){return{bind(){return this;},async all(){return{results:query.includes('AS intake_copy')?[]:
    query.includes('SELECT v.public_display_json')?rows:products.map(p=>({product_id:p.id}))};}};},
    async batch(){return[{results:rows},{results:[]},{results:[]},{results:[]},{results:[]}];},metrics(){return{};}};
  const prior={schemaVersion:1,day,anchors:products.slice(0,4).map(p=>p.id),rotation:products.slice(4).map(p=>p.id)};
  const runtime={base,care:path.join(base,'care'),workspace:path.join(base,'workspace'),state:createOperatorStateStore(base)};
  return{runtime,db,seal:{projectionReceipt:{catalog_revision:'test-only'}},prior,day,repository,source};
}
test('aggregate interest fades, discounts exposure and needs both selection and retailer evidence',()=>{
  const ids=Array.from({length:6},(_,n)=>'B'+String(n).padStart(9,'0'));
  const rows=counts=>counts.map((count,i)=>[ids[i],i===1?3:0,count]);
  const ranked=rankInterest([rows([100,100,900,1,100,100]),rows([6,6,10,1,20,0]),rows([6,6,10,1,0,30])]);
  assert.deepEqual(ranked,[ids[0],ids[2],ids[3],ids[1]]);
  const queries=interestQueries('2026-11-02');
  assert.ok(queries.every(q=>q.includes('2026-10-06 00:00:00')&&q.includes('2026-11-03 00:00:00')
    &&q.includes('America/Los_Angeles')&&q.includes("!= 'qa'")));
  assert.throws(()=>interestQueries('2026-02-30'));
});
test('one weekly list reaches preparation only, with stale, future or invalid inputs neutral',async()=>{
  await assert.rejects(readInterest('9999-12-30'),/incomplete_day/);
  const ids=['B000000023'],raw=JSON.stringify({through:'2026-12-24',ids});
  const env={STUPID_GIFTS_HOMEPAGE_INTEREST:raw};
  assert.equal(hostedCommandEnvironment(env).STUPID_GIFTS_HOMEPAGE_INTEREST,undefined);
  assert.equal(hostedCommandEnvironment(env,{prepare:true}).STUPID_GIFTS_HOMEPAGE_INTEREST,raw);
  assert.deepEqual(recentInterest(raw,'2026-12-31'),ids);
  for(const day of ['2026-12-24','2026-12-23','2027-01-01'])assert.deepEqual(recentInterest(raw,day),[]);
  for(const bad of [undefined,'oops',raw.replace('B000000023','wrong')])assert.deepEqual(recentInterest(bad,'2026-12-25'),[]);
});
test('optional API edition is durable and an identical invocation never calls the model again',async t=>{
  const f=await fixture(t);let calls=0;
  const complete=async()=>{calls++;return{choices:[{finish_reason:'stop',message:{content:JSON.stringify({anchors:f.prior.anchors,rotationTiers:[f.prior.rotation],anchorReplacements:[]})}}]};};
  const first=await curateAutomationHomepage({...f,complete});assert.equal(first.state,'curated',JSON.stringify(first));assert.equal(calls,1);
  assert.equal(first.titleRepair.selected,0);
  const again=await curateAutomationHomepage({...f,complete});assert.equal(again.state,'already_curated');assert.equal(calls,1);
});
test('uncertain API dispatch keeps the prior edition without a repeated model call',async t=>{
  const f=await fixture(t);let calls=0;const complete=async()=>{calls++;throw Error('owned fixture network loss');};
  const first=await curateAutomationHomepage({...f,complete});assert.equal(first.state,'last_good');assert.deepEqual(first.edition,f.prior);
  const changedPrior={...f.prior,anchors:[...f.prior.anchors].reverse()};
  const again=await curateAutomationHomepage({...f,prior:changedPrior,complete});assert.equal(again.state,'last_good');
  assert.equal(again.attention,'editorial_dispatch_uncertain');assert.equal(calls,1);
});
test('hosted homepage reports only safe failure categories without replaying the dispatch',async t=>{
  const secret='private text that must never reach workflow logs';
  for(const [failure,attention] of [
    [new APIConnectionTimeoutError({message:secret}),'editorial_homepage_timeout'],
    [new APIConnectionError({message:secret}),'editorial_homepage_connection_error'],
    [new APIError(400,{code:'invalid_image_url'},secret,undefined),'editorial_homepage_image_error'],
    [new APIError(429,{},secret,undefined),'editorial_homepage_rate_limited'],
    [new APIError(503,{},secret,undefined),'editorial_homepage_provider_error'],
    [new Error(secret),'editorial_dispatch_uncertain'],
  ]){
    const f=await fixture(t);let calls=0;
    const complete=async()=>{calls++;throw failure;};
    const {state,edition,attention:code}=await curateAutomationHomepage({...f,complete});
    assert.deepEqual(edition,f.prior);assert.equal(state,'last_good');
    const log=hostedPublicationProgress(JSON.stringify({notice:'homepage_editor',outcome:state,attention:code}));
    assert.deepEqual(log,{step:'homepage',outcome:'last_good',attention});
    const again=await curateAutomationHomepage({...f,complete});
    assert.equal(again.attention,'editorial_dispatch_uncertain');assert.equal(calls,1);
  }
});
test('fresh runner finishes a saved successful response after edition-save failure without another model call',async t=>{
  const f=await fixture(t),objects=new Map();let sequence=0,calls=0;
  const copy=value=>value?{bytes:new Uint8Array(value.bytes),etag:value.etag}:null,write=(key,bytes)=>{const value={bytes:new Uint8Array(bytes),etag:'"'+(++sequence)+'"'};
    objects.set(key,value);return copy(value);},durable={async get(key){return copy(objects.get(key));},async putImmutable(key,bytes){
      const old=objects.get(key);if(old){assert.deepEqual(old.bytes,new Uint8Array(bytes));return copy(old);}return write(key,bytes);},
    async compareAndSwap(key,etag,bytes){const old=objects.get(key);assert.equal(old?.etag??null,etag);return write(key,bytes);},async remove(){assert.fail('No cleanup in this fixture');}};
  const state=createOperatorStateStore(f.runtime.base,durable),editionFile=path.join(f.runtime.care,'homepage',f.day+'.json');
  const firstRuntime={...f.runtime,durable,state:{...state,async put(file,value){if(file===editionFile)throw Error('synthetic edition-save failure');return state.put(file,value);}}};
  const complete=async()=>{calls++;return{choices:[{finish_reason:'stop',message:{content:JSON.stringify({anchors:f.prior.anchors,rotationTiers:[f.prior.rotation],anchorReplacements:[]})}}]};};
  const through=new Date(Date.parse(f.day)-86400000).toISOString().slice(0,10);
  const interest=JSON.stringify({through,ids:[f.prior.rotation.at(-1)]});
  const failed=await curateAutomationHomepage({...f,runtime:firstRuntime,complete,interest});assert.equal(failed.state,'last_good');
  assert.equal(failed.attention,'homepage_save_failed');assert.equal(calls,1);
  const base=await realpath(await mkdtemp(path.join(os.tmpdir(),'automated-homepage-fresh-')));t.after(()=>rm(base,{recursive:true,force:true}));
  const runtime={base,care:path.join(base,'care'),workspace:path.join(base,'workspace'),durable,state:createOperatorStateStore(base,durable)};
  const resumed=await curateAutomationHomepage({...f,runtime,complete});assert.equal(resumed.state,'curated',JSON.stringify(resumed));assert.equal(calls,1);
  const expected={...f.prior,rotation:[f.prior.rotation.at(-1),...f.prior.rotation.slice(0,-1)]};
  assert.deepEqual(JSON.parse(await runtime.state.bytes(path.join(runtime.care,'homepage',f.day+'.json'))),expected);
});
