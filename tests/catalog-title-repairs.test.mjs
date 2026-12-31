import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {mkdtemp,realpath,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {applyTitleReviews,repairTitleQueue,readTitleRepairs,titleRepairPlan} from '../scripts/catalog/title-repairs.mjs';
import {createOperatorStateStore} from '../scripts/catalog/operator-state-store.ts';
import {createCatalogEditorial,createEditorialStages} from '../scripts/catalog/catalog-editorial.mjs';
import {readMerchandising,productTitleView} from '../lib/catalog/merchandising.ts';
import {catalogDisplayView} from '../lib/catalog/display.ts';
import {GIFT_NAME_RULES,SHORT_COPY_PROMPT_VERSION,resolveShortDescriptionAttempt} from '../scripts/ops/catalog-editorial-core.mjs';
import {snapshotKeywordSearch} from '../workers/site/snapshot-search.ts';
import {giftGuides} from '../lib/gift-guide-definitions.ts';
import {SHOW_PRESETS} from '../static-site/lib/show-rehearsal.ts';

const description='A book teaching how to draw optical illusions.';
const product=(id='book')=>({id,slug:id,title:'The Art of Drawing Optical Illusions: More ...',description,eligibleUntil:null});
const empty=()=>({schemaVersion:1,reviews:{},attempts:{}});
const review=p=>({id:p.id,sourceTitle:p.title,sourceDescription:p.description,displayTitle:'The Art of Drawing Optical Illusions'});
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
async function runtime(t){
  const base=await realpath(await mkdtemp(path.join(os.tmpdir(),'title-repairs-')));
  t.after(()=>rm(base,{recursive:true,force:true}));
  return{care:path.join(base,'care'),state:createOperatorStateStore(base)};
}
function database(t,products){
  const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());
  sql.exec(`CREATE TABLE products(id PRIMARY KEY,last_verified_at,editorial_status,source_record_json,rights_json);
    CREATE TABLE catalog_public_products(product_id,public_id,catalog_revision,public_display_json)`);
  for(const {checkedAt=null,status='stale',admission={},rights={},...p} of products){
    sql.prepare('INSERT INTO products VALUES(?,?,?,?,?)').run(p.id,checkedAt,status,JSON.stringify({product:admission}),JSON.stringify(rights));
    sql.prepare('INSERT INTO catalog_public_products VALUES(?,?,?,?)').run(p.id,p.id,'accepted',JSON.stringify(p));
  }
  return {prepare:query=>({bind:(...args)=>({all:async()=>({results:sql.prepare(query).all(...args)})})})};
}
test('prioritize current picks and visible truncation over clipped supplier suffixes',async t=>{
  const guide=giftGuides.find(g=>g.curatedProductIds?.length).curatedProductIds[0];
  const show=SHOW_PRESETS.matan[0];
  const products=[product('visible'),{...product('suffix'),title:'Penguin coffee mug, fun kitchenware ...',checkedAt:'2026-12-10'},
    {...product(show),slug:'saved-show-gift',title:'Complete show name'}, {...product(guide),title:'Complete guide name'}];
  products.push({...product('saved'),title:'Complete saved gift name'});
  const edits={'/collections/lineup':{payload:{ids:['saved']}}};
  const plan=await titleRepairPlan({db:database(t,products),revision:'accepted',state:empty(),edits});
  assert.deepEqual(new Set(plan.products.slice(0,3).map(p=>p.id)),new Set([guide,show,'saved']));
  assert.deepEqual(plan.products.slice(3).map(p=>p.id),['visible','suffix']);
});
test('current exposure and measured interest first; complete but weak legacy names also get a turn',async t=>{
  const products=['a','b','c','d'].map(id=>product(id));
  products.push({...product('complete'),title:'Complete book name'});
  const plan=await titleRepairPlan({db:database(t,products),revision:'accepted',state:empty(),exposedIds:['c'],priorityIds:['d','b']});
  assert.deepEqual(plan.products.map(p=>p.id),['c','d','b','a','complete']);
});
test('page through locked, unlisted, staff and already reviewed titles; prefer visible and recently refreshed gifts',async t=>{
  const legacy=id=>({...product(id),title:'Vendor gifts for bird lovers, pigeon mug'});
  const admission={editorialPromptVersion:SHORT_COPY_PROMPT_VERSION,punnyTitle:'Pigeon mug',wittyDescription:description};
  const db=database(t,[...Array.from({length:130},(_,i)=>({...legacy('a'+i),title:'Pigeon mug',admission})),
    {...legacy('locked'),status:'manual_locked'},legacy('staff'),legacy('hidden'),legacy('old'),
    {...legacy('manual'),rights:{persistent:{title:{reference:'staff-admission/request'}}}},
    {...legacy('fresh'),checkedAt:'2026-12-04'},legacy('visible'),{...legacy('changed'),admission}]);
  const plan=await titleRepairPlan({db,revision:'accepted',state:empty(),exposedIds:['visible'],
    edits:{'/products/staff':{payload:{title:'My chosen title'}},'/products/hidden':{payload:{visibility:'unlisted'}}}});
  assert.deepEqual(plan.products.map(p=>p.id),['visible','fresh','changed','old']);
  assert.equal(plan.remaining,0);
});
test('title repairs preserve matching campaign priority without overriding newer campaign facts',()=>{
  const {id,...proposal}=review(product()),signal={sourceTitle:proposal.displayTitle,sourceDescription:description,commissionPriority:1};
  assert.equal(id,'book');
  const signals={book:signal};
  applyTitleReviews(signals,{book:proposal});
  assert.equal(signals.book.commissionPriority,1);
  assert.equal(signals.book.displayTitle,proposal.displayTitle);
  const newer={book:{...signal,sourceDescription:'Different facts'}};
  applyTitleReviews(newer,{book:proposal});
  assert.equal(newer.book.displayTitle,undefined);
});
test('reviewed display title is consistent, source-bound, idempotent and never mutates catalog/history',async t=>{
  const p=product(),snapshot={products:[p],nativeHistory:'retained'},original=structuredClone(snapshot);
  const {id,...signal}=review(p),metadata=readMerchandising({[id]:signal});assert.ok(metadata);
  const displayed=catalogDisplayView(snapshot,metadata).products[0];
  assert.equal(displayed.title,signal.displayTitle);assert.equal(displayed.description,p.description);assert.equal(displayed.slug,p.slug);
  assert.deepEqual(productTitleView(displayed,metadata),displayed);assert.deepEqual(snapshot,original);
  for(const changed of [{...p,title:'Different actual object'},{...p,description:'Different facts'},{...p,id:'foreign'}])
    assert.deepEqual(productTitleView(changed,metadata),changed);
  const state={...empty(),reviews:metadata};
  const plan=item=>titleRepairPlan({db:database(t,[item]),revision:'accepted',state});
  for(const item of [p,displayed])assert.deepEqual((await plan(item)).products,[]);
  assert.equal((await plan({...displayed,description:'Updated facts'})).products.length,1);
  assert.equal(readMerchandising({book:{...signal,displayTitle:'Still cut off ...'}}),null);
  assert.throws(()=>readTitleRepairs({...empty(),attempts:{'bad/key':'a'.repeat(64)}}),/invalid/);
});
const frog=id=>({...product(id),title:'Frog riding a penny-farthing wall art',description:'Add whimsy to your wall with a frog riding a penny-farthing!'});
const dry='A frog rides a penny-farthing on this wall print.';
test('subtitle slots share the daily limit, prefer visible gifts and never touch staff copy',async t=>{
  const products=[...Array.from({length:14},(_,i)=>frog('frog'+i)),...Array.from({length:100},(_,i)=>product('p'+i))];
  const db=database(t,[...products,{...frog('locked'),status:'manual_locked'},frog('edited')]);
  const result=await titleRepairPlan({db,state:empty(),revision:'accepted',exposedIds:['frog9','locked','edited'],
    edits:{'/products/edited':{payload:{description:'Keep my subtitle.'}}}});
  assert.equal(result.products.length,100);assert.equal(result.remaining,14);
  assert.equal(result.products[0].id,'frog9');
  assert.equal(result.products.filter(p=>p.repairSubtitle).length,10);
  assert.ok(!result.products.some(p=>['locked','edited'].includes(p.id)));
});
test('reviewed names stay locked; only a source-bound, approved subtitle survives replay',async t=>{
  const r=await runtime(t),p=frog('frog'),prior={sourceTitle:p.title,sourceDescription:p.description,displayTitle:'Frog on a penny-farthing print'};
  const state={...empty(),reviews:{frog:prior}};
  await r.state.pointer('title-repairs',path.join(r.care,'title-repairs/current.json'),state,null);
  const records=new Map(),stages=createEditorialStages({read:async k=>records.get(k),put:async(k,v)=>records.set(k,v)});
  let calls=0;
  const editor=createCatalogEditorial({stages,complete:async request=>{
    calls++;
    const text=request.messages[1].content[0].text,inputs=JSON.parse(text.split('\n').at(-1));
    assert.match(text,/one dry sentence/);
    if(calls===2){
      assert.deepEqual(inputs.map(p=>p.id),['frog','reject']);
      assert.equal(inputs[0].displayTitle,prior.displayTitle);
    }
    const products=inputs.map(({id})=>calls===1?{id,title:'Replacement title',description:id==='bad'?'Add whimsy to your home with this frog print!':dry}
      :{id,approved:id!=='reject'});
    return {choices:[{finish_reason:'stop',message:{content:JSON.stringify({products})}}]};
  }});
  const admitted=id=>({...frog(id),admission:{editorialPromptVersion:SHORT_COPY_PROMPT_VERSION,punnyTitle:p.title,wittyDescription:p.description}});
  const options={runtime:r,db:database(t,[p,admitted('reject'),admitted('bad')]),revision:'accepted',day:'2026-12-14',editor,exposedIds:['frog']};
  const result=await repairTitleQueue(options);
  assert.equal(result.approved,1);assert.equal(result.selected,3);
  assert.deepEqual(result.state.reviews,{frog:{...prior,displayDescription:dry}});
  assert.deepEqual((await repairTitleQueue(options)).state,result.state);
  const signals={frog:{sourceTitle:p.title,sourceDescription:p.description,appeal:'standout'}};
  applyTitleReviews(signals,result.state.reviews);
  assert.equal(readMerchandising(signals).frog.appeal,'standout');
  const shown=productTitleView(p,signals);
  assert.equal(shown.description,dry);assert.equal(shown.title,prior.displayTitle);
  assert.deepEqual(productTitleView(shown,signals),shown);
  assert.equal(productTitleView({...p,description:'Different'},signals).description,'Different');
  assert.equal((await repairTitleQueue({...options,day:'2026-12-15'})).selected,0);
  assert.equal(calls,2);
});
test('database-free keyword search returns the same reviewed name, without models or modifying source',async()=>{
  const p=product(),snapshot={products:[p],catalogRevision:'accepted'},before=JSON.stringify(snapshot);
  const {id,...signal}=review(p),search=snapshotKeywordSearch(snapshot,{[id]:signal});
  const results=await search('optical illusions',24,new Date(),'accepted');
  assert.equal(results[0].title,signal.displayTitle);assert.equal(results[0].description,description);
  assert.equal(JSON.stringify(snapshot),before);
});
test('finite queue saves result before pointer, and lost-ACK retry never calls the editor again',async t=>{
  const r=await runtime(t),products=Array.from({length:110},(_,i)=>product(String(i).padStart(3,'0'))),original=structuredClone(products);
  let calls=0,lose=true;const pointer=r.state.pointer;
  r.state.pointer=async(...args)=>{await pointer(...args);if(lose){lose=false;throw Error('lost acknowledgement');}};
  const options={runtime:r,db:database(t,products),revision:'accepted',day:'2026-11-09',editor:{async repairTitles(ps){calls++;return ps.map(review);}}};
  await assert.rejects(repairTitleQueue(options),/lost acknowledgement/);
  const result=await repairTitleQueue(options);
  assert.equal(calls,2);assert.equal(result.selected,100);assert.equal(result.approved,100);assert.equal(result.remaining,10);assert.equal(result.deferred,0);
  assert.deepEqual(result.batches,[{selected:50,approved:50},{selected:50,approved:50}]);
  assert.deepEqual(products,original);
  const next=await repairTitleQueue({...options,day:'2026-11-10'});
  assert.equal(next.selected,10);assert.equal(next.approved,10);assert.equal(next.remaining,0);assert.equal(calls,3);
});
test('either batch can fail without losing its sibling or buying another attempt tomorrow',async t=>{
  for(const fail of [0,1]){
    const r=await runtime(t),products=Array.from({length:73},(_,i)=>product('p'+i)),calls=[];
    const editor={async repairTitles(ps){
      calls.push(ps);
      if(calls.length-1===fail)throw Error('editorial_dispatch_uncertain');
      return ps.map(review);
    }};
    const options={runtime:r,db:database(t,products),revision:'accepted',editor};
    const result=await repairTitleQueue({...options,day:'2026-12-09'});
    assert.deepEqual(calls.map(ps=>ps.length),[50,23]);
    assert.equal(result.approved,calls[1-fail].length);
    assert.equal(result.deferred,calls[fail].length);
    assert.equal(result.batches[fail].attention,'title_review_dispatch_unknown');
    assert.deepEqual(Object.keys(result.state.reviews).sort(),calls[1-fail].map(p=>p.id).sort());
    assert.equal((await repairTitleQueue({...options,day:'2026-12-10'})).selected,0);
    assert.equal(calls.length,2);
  }
});
test('restart before saving the daily result reuses both batches of draft and review responses',async t=>{
  const r=await runtime(t),put=r.state.put,records=new Map(),calls=[];
  const stages=createEditorialStages({read:async k=>records.get(k),put:async(k,v)=>records.set(k,v)});
  const editor=createCatalogEditorial({stages,complete:async request=>{
    const task=request.response_format.json_schema.name;
    const inputs=JSON.parse(request.messages[1].content[0].text.split('\n').at(-1));
    calls.push([task,inputs.length]);
    const products=inputs.map(({id})=>task==='title-draft'?{id,title:'Optical illusions book'}:{id,approved:true});
    return {choices:[{finish_reason:'stop',message:{content:JSON.stringify({products})}}]};
  }});
  const options={runtime:r,db:database(t,Array.from({length:51},(_,i)=>product('p'+i))),revision:'accepted',day:'2026-12-09',editor};
  r.state.put=async(file,value)=>{if(file.endsWith('/result.json'))throw Error('interrupted');return put(file,value);};
  await assert.rejects(repairTitleQueue(options),/interrupted/);
  r.state.put=put;
  assert.equal((await repairTitleQueue(options)).approved,51);
  assert.deepEqual(calls,[['title-draft',50],['title-review',50],['title-draft',1],['title-review',1]]);
});
test('new plans never reopen unchanged deferrals, even with the old fingerprint option',async t=>{
  const p=product(),source=digest([p.title,p.description]),reconsider=digest([[p.id,source]]);
  const state={...empty(),attempts:{book:source,unlisted:source}},db=database(t,[p]);
  const plan=await titleRepairPlan({db,revision:'accepted',state,reconsider});
  assert.deepEqual(plan,{state,remaining:0,deferred:1,products:[]});
  assert.deepEqual(state.attempts,{book:source,unlisted:source});
  const changed={...p,description:'Instructions for drawing optical illusions with colored pencils.'};
  const next=await titleRepairPlan({db:database(t,[changed]),revision:'accepted',state});
  assert.deepEqual(next.products.map(p=>p.id),['book']);
});
test('an unchanged deferral blocks both edits, while an approved name can still get a subtitle',async t=>{
  const held=frog('held'),approved=frog('approved'),source=digest([held.title,held.description]);
  const state={...empty(),attempts:{held:source,approved:source},reviews:{
    approved:{sourceTitle:approved.title,sourceDescription:approved.description,displayTitle:'Frog on a penny-farthing print'},
  }};
  const plan=await titleRepairPlan({db:database(t,[held,approved]),state,revision:'accepted'});
  assert.equal(plan.deferred,1);
  assert.deepEqual(plan.products.map(p=>[p.id,p.keepTitle,p.repairSubtitle]),[['approved',state.reviews.approved.displayTitle,true]]);
});
test('December 8 gets ordinary planning unless a historical plan already exists',async t=>{
  const day='2026-12-08',db=database(t,[]);
  const fresh=await repairTitleQueue({runtime:await runtime(t),day,db,revision:'accepted'});
  assert.equal(fresh.attention,undefined);
  const r=await runtime(t);
  const plan={previous:null,state:empty(),reopened:0,remaining:0,deferred:0,products:[],attention:'title_reconsider_scope_changed'};
  await r.state.put(path.join(r.care,'title-repairs',day,'plan.json'),plan);
  assert.equal((await repairTitleQueue({runtime:r,day})).attention,plan.attention);
});
test('a saved December 8 plan resumes as written and its result cannot roll back a newer pointer',async t=>{
  const r=await runtime(t),day='2026-12-08',directory=path.join(r.care,'title-repairs');
  const {id,title,description}=product(),source=digest([title,description]);
  const pointer=path.join(directory,'current.json');
  const prior={...empty(),attempts:{book:source,held:source}};
  const previous=(await r.state.pointer('title-repairs',pointer,prior,null)).toString();
  const plan={previous,state:{...empty(),attempts:{held:source}},reopened:1,remaining:0,deferred:0,products:[{id,title,description}]};
  await r.state.put(path.join(directory,day,'plan.json'),plan);
  const calls=[],editor={async repairTitles(ps){calls.push(ps);return ps.map(review);}};
  const result=await repairTitleQueue({runtime:r,day,editor});
  const {id:approvedId,...approved}=review(product());
  const state={...prior,reviews:{[approvedId]:approved}};
  assert.deepEqual(calls,[plan.products]);
  assert.deepEqual(result,{previous,state,reopened:1,remaining:0,deferred:0,selected:1,approved:1,batches:[{selected:1,approved:1}]});
  assert.deepEqual(JSON.parse(await r.state.bytes(pointer)),state);
  assert.deepEqual(await repairTitleQueue({runtime:r,day}),result);
  const next=await repairTitleQueue({runtime:r,day:'2026-12-09',db:database(t,[product(),product('new')]),revision:'accepted',editor});
  assert.deepEqual(calls[1].map(p=>p.id),['new']);
  assert.equal(next.deferred,0);
  await assert.rejects(repairTitleQueue({runtime:r,day}),/pointer_conflict/);
  assert.deepEqual(JSON.parse(await r.state.bytes(pointer)),next.state);
});
test('a saved single-batch result without migration fields still restores its original decisions',async t=>{
  const r=await runtime(t),day='2026-11-09',directory=path.join(r.care,'title-repairs');
  const {id,...approved}=review(product());
  const state={...empty(),reviews:{[id]:approved},attempts:{[id]:digest([approved.sourceTitle,approved.sourceDescription])}};
  const result={state,previous:null,selected:1,approved:1,remaining:0,deferred:0};
  await r.state.put(path.join(directory,day,'result.json'),result);
  assert.deepEqual(await repairTitleQueue({runtime:r,day}),result);
  assert.deepEqual(JSON.parse(await r.state.bytes(path.join(directory,'current.json'))),state);
});
test('uncertain or out-of-cohort review preserves products and is explicitly deferred, not paid-retried daily',async t=>{
  for(const respond of [()=>{throw Error('editorial_dispatch_uncertain');},()=>[review(product('foreign'))]]){
    const r=await runtime(t);let calls=0;
    const options={runtime:r,db:database(t,[product()]),revision:'accepted',day:'2026-11-09',editor:{async repairTitles(){calls++;return respond();}}};
    const first=await repairTitleQueue(options);assert.equal(first.approved,0);assert.equal(first.deferred,1);assert.ok(first.attention);
    const next=await repairTitleQueue({...options,day:'2026-11-10'});assert.equal(next.selected,0);assert.equal(next.deferred,1);assert.equal(calls,1);
  }
});
test('draft plus independent fact review is durable, rejects foreign/unfinished names and does not guess ambiguous objects',async()=>{
  const records=new Map(),stages=createEditorialStages({read:async k=>records.get(k),put:async(k,v)=>records.set(k,v)});
  let calls=0;
  const editor=createCatalogEditorial({stages,complete:async request=>{
    calls++;assert.equal(request.model,'gpt-6-luna');assert.equal(request.response_format.json_schema.strict,true);
    assert.ok(request.messages[1].content[0].text.includes(GIFT_NAME_RULES));
    const value=calls===1?{products:[{id:'book',title:'Optical illusions drawing book'},{id:'ambiguous',title:null},{id:'bad',title:'Clipped ...'}]}:{products:[{id:'book',approved:true}]};
    return{choices:[{finish_reason:'stop',message:{content:JSON.stringify(value)}}]};
  }});
  const products=[product(),product('ambiguous'),product('bad')],first=await editor.repairTitles(products);
  assert.equal(first.length,1);assert.equal(first[0].displayTitle,'Optical illusions drawing book');
  assert.deepEqual(await editor.repairTitles(products),first);assert.equal(calls,2);
  await assert.rejects(editor.repairTitles([product('other')]),/title_invalid/);
});
test('new admissions must have a complete reviewed factual name in existing copy calls',()=>{
  const p={...product(),sourceFacts:{format:'book',topic:'drawing optical illusions'}},options={draftDescription:description,review:{approved:true},reviewQuality:.9};
  for(const draftTitle of ['',p.title])assert.notEqual(resolveShortDescriptionAttempt(p,{...options,draftTitle}).editorialStatus,'short_ready');
  const accepted=resolveShortDescriptionAttempt(p,{...options,draftTitle:'Optical illusions drawing book'});
  assert.equal(accepted.editorialStatus,'short_ready');assert.equal(accepted.punnyTitle,'Optical illusions drawing book');
  assert.equal(accepted.editorialWriteup,undefined);
});
