import assert from 'node:assert/strict';
import {compileMerchandising} from '../lib/catalog/campaigns.ts';
import {automatedHomepage,currentHomepageEdition} from '../scripts/catalog/homepage-editor.mjs';
import {createCatalogEditorial} from '../scripts/catalog/catalog-editorial.mjs';
import fs from 'node:fs';
import test from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {candidateSweep,homepageBrief,validateSelection,previewHtml} from '../scripts/catalog/homepage-editor.mjs';
import {routineHomepageEdition} from '../scripts/catalog/daily-operator.mjs';
import {validateBuildContext} from '../scripts/staging/build.mts';
import {verifyReleaseContext} from '../scripts/staging/verify-release.mts';
import {validatePublicationConfig} from '../scripts/catalog/publish-release.ts';

const fixture=JSON.parse(fs.readFileSync(new URL('../static-site/fixtures/catalog.snapshot.json',import.meta.url)));
const edition={schemaVersion:1,day:'2026-11-03',anchors:Array.from({length:6},(_,i)=>'p'+i),rotation:Array.from({length:18},(_,i)=>'p'+(i+6))};
function database(size=150){
  const sql=new DatabaseSync(':memory:');
  sql.exec('CREATE TABLE products(id TEXT PRIMARY KEY,created_at TEXT); CREATE TABLE catalog_public_products(catalog_revision TEXT,product_id TEXT,public_display_json TEXT)');
  sql.exec('CREATE TABLE catalog_runtime_collections(name TEXT,revision INTEGER,request_id TEXT,payload_json TEXT); CREATE TABLE content_admin_results(request_id TEXT,state TEXT,created_at TEXT)');
  for(let i=0;i<size;i++){
    const p={...fixture.products[0],id:'p'+i,publicId:'public'+i,slug:'gift'+i,title:i===149?'Alligator Oven Mitts':'Unclassified object '+i,eligibleUntil:null,qualityScore:0.5};
    sql.prepare('INSERT INTO products VALUES(?,?)').run(p.id,i===149?'2026-11-02':null);
    sql.prepare('INSERT INTO catalog_public_products VALUES(?,?,?)').run('accepted',p.id,JSON.stringify(p));
  }
  const db={prepare(query){return{bind(...params){return{all:async()=>({results:sql.prepare(query).all(...params)})};}};},
    batch:async statements=>Promise.all(statements.map(s=>s.all())),metrics:()=>({writes:0})};
  return{sql,db};
}
function publish(sql,ed,at,revision,state='applied'){
  sql.prepare('INSERT INTO catalog_runtime_collections VALUES(?,?,?,?)').run('/collections/homepage',revision,'req'+revision,JSON.stringify({edition:ed}));
  sql.prepare('INSERT INTO content_admin_results VALUES(?,?,?)').run('req'+revision,state,at);
}
const reviewedFacts=id=>({sourceTitle:'Unclassified object '+id.slice(1),sourceDescription:fixture.products[0].description});

test('only source-matched standouts and current bonuses get directly considered outside the sweep',async t=>{
  const {db,sql}=database();t.after(()=>sql.close());
  const day='2026-11-04',excluded=new Set([...candidateSweep(Array.from({length:150},(_,i)=>'p'+i),day),...edition.anchors,...edition.rotation,'p149']);
  const [winner,promoted,stale,changed]=Array.from({length:150},(_,i)=>'p'+i).filter(id=>!excluded.has(id));
  const merch={[winner]:{...reviewedFacts(winner),appeal:'standout'},[promoted]:{...reviewedFacts(promoted),commissionUntil:'2026-11-05T00:00:00Z',commissionPriority:2},
    [stale]:{...reviewedFacts(stale),commissionUntil:'2026-11-04T00:00:00Z',commissionPriority:9},[changed]:{appeal:'standout',sourceTitle:'old',sourceDescription:'old'}};
  const {candidates,historyDays}=await homepageBrief(db,'accepted',edition,day,Date.parse(day),merch);
  assert.equal(historyDays,0);
  assert.deepEqual(candidates.find(p=>p.id===winner).lanes,['reviewed-standout']);
  assert.deepEqual(candidates.find(p=>p.id===promoted).lanes,['verified-campaign']);
  assert.ok(!candidates.some(p=>p.id===stale||p.id===changed));
});

test('seven published Pacific closings count carryovers once a day, not drafts or edition labels',async t=>{
  const {db,sql}=database(34);t.after(()=>sql.close());
  const replace=id=>({...edition,rotation:[id,...edition.rotation.slice(1)]});
  publish(sql,replace('public24'),'2026-10-20T18:00:00.000Z',1);
  publish(sql,replace('p25'),'2026-11-01T06:59:59.999Z',2); // Oct 31 close: PDT
  publish(sql,replace('p26'),'2026-11-01T07:00:00.000Z',3);
  publish(sql,replace('p27'),'2026-11-02T07:59:59.999Z',4); // Nov 1 close: PST
  publish(sql,replace('p28'),'2026-11-02T08:00:00.000Z',5); // today excluded
  publish(sql,replace('p29'),'2026-11-01T19:00:00.000Z',6,'running');
  const {candidates,historyDays}=await homepageBrief(db,'accepted',edition,'2026-11-02');
  assert.equal(historyDays,7);
  assert.deepEqual(['p24','p25','p26','p27','p28','p29'].map(id=>candidates.find(p=>p.id===id).daysFeatured),[5,1,0,1,0,0]);
});

test('five mock mornings: comic merit, verified bonus, then published frequency; no forced novelty',async t=>{
  const {db,sql}=database(33);t.after(()=>sql.close());
  let prior=edition,calls=0;const editions=[],repeats=[];
  // Fixture judgments: p6 is funniest; p7–p31 are interchangeable distinct jokes;
  // p32 is an ordinary expensive product with the strongest bonus.
  const editor=createCatalogEditorial({stages:{run:async(_task,_key,fn)=>({value:await fn()})},complete:async request=>{
    calls++;const input=JSON.parse(request.messages[1].content[0].text.split('\n').at(-1));
    assert.equal(input.candidates.length,33);
    assert.ok(input.candidates.every(p=>!('lanes' in p)&&!('commissionPriority' in p)&&!('daysFeatured' in p)));
    const peers=Array.from({length:25},(_,i)=>'p'+(i+7));
    return{choices:[{finish_reason:'stop',message:{content:JSON.stringify({anchors:edition.anchors.slice(0,4),rotationTiers:[['p6'],peers,['p32']],anchorReplacements:[]})}}]};
  }});
  for(let i=0;i<5;i++){
    const day='2026-11-'+String(9+i).padStart(2,'0'),at=day+'T18:00:00.000Z';
    const products=['p31','p32'].map(id=>({id,slug:id,title:reviewedFacts(id).sourceTitle,description:reviewedFacts(id).sourceDescription}));
    const observedAt='2026-11-09T00:00:00.000Z',endsAt='2027-01-01T00:00:00.000Z';
    const campaigns=products.map(({id})=>({asin:id,observedAt,startsAt:observedAt,endsAt,
      expiresAt:id==='p31'?'2026-11-12T00:00:00.000Z':endsAt,verifiedBonusRate:id==='p31'?.1:.3,
      enrollment:'accepted',enrollmentEvidence:'fixture',requirementsReviewed:true,websiteEligible:true,sellerQualified:true,funded:true,
      content:{state:'not_required',url:null,observedAt,evidence:'ordinary brief'}}));
    const merchandising=compileMerchandising(products,{},campaigns,Date.parse(at));
    assert.equal(Boolean(merchandising.p31),i<3);assert.ok(merchandising.p32);
    const result=await automatedHomepage({db,revision:'accepted',prior,day,now:Date.parse(at),merchandising,editor,save:async ed=>publish(sql,ed,at,i+1)});
    assert.equal(result.state,'curated');prior=result.edition;editions.push(prior.rotation);repeats.push(result.mix.priorRotationRepeats);
    assert.equal(result.mix.historyDays,i);assert.deepEqual(prior.anchors,edition.anchors.slice(0,4));
    assert.equal(prior.rotation.length,20);
    assert.equal(prior.rotation[0],'p6');assert.ok(!prior.rotation.includes('p32'));
    if(i<3)assert.equal(prior.rotation[1],'p31');
  }
  assert.equal(calls,5);assert.ok(!editions[3].includes('p31'));
  assert.equal(new Set(editions.flat()).size,26);
  t.diagnostic('Rotation repeats: '+repeats.join(', ')+'; 26 distinct rotation gifts in five editions.');
});
test('a shuffled sweep covers every catalog identity without category or title gates',()=>{
  const ids=Array.from({length:3355},(_,i)=>'p'+i),seen=new Set();
  for(let i=0;i<48;i++)for(const id of candidateSweep(ids,new Date(Date.UTC(2026,10,3+i)).toISOString().slice(0,10)))seen.add(id);
  assert.equal(seen.size,ids.length);
  assert.deepEqual(candidateSweep(ids,'2026-11-03'),candidateSweep([...ids].reverse(),'2026-11-03'));
  assert.deepEqual(candidateSweep([],'2026-11-03'),[]);
});
test('brief contains real new arrivals, previous favorites and a broad rotating sample',async()=>{
  const{sql,db}=database();try{
    const brief=await homepageBrief(db,'accepted',edition,'2026-11-03');
    assert.equal(brief.catalogSize,150);
    assert.equal(brief.candidates.filter(p=>p.lanes.includes('newest')).length,1);
    assert.ok(brief.candidates.find(p=>p.id==='p149'));
    assert.equal(brief.candidates.filter(p=>p.lanes.includes('previous')).length,24);
    assert.equal(brief.candidates.filter(p=>p.lanes.includes('rediscovery')).length,72);
    assert.equal(new Set(brief.candidates.map(p=>p.id)).size,brief.candidates.length);
    assert.ok(brief.candidates.length<=116);
    await validateSelection(db,'accepted',edition);
    await assert.rejects(validateSelection(db,'wrong-revision',edition),/not_public/);
  }finally{sql.close();}
});
test('preview escapes listing content and contains no executable product markup',()=>{
  const html=previewHtml({day:'2026-11-03',candidates:[{id:'p1',title:'<script>alert(1)</script>',description:'"hello"',imageUrl:'https://example.com/x?y="',lanes:['previous']}]});
  assert.ok(!html.includes('<script>'));assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('noindex'));
});
test('editor starts with latest applied manual edition and normalizes public IDs once',async()=>{
  const manual={...edition,day:'2026-11-11',anchors:edition.anchors.map(id=>'public-'+id)};
  const db={prepare(sql){return{bind(){return this;},async all(){return{results:sql.includes('catalog_runtime_collections')
    ?[{payload_json:JSON.stringify({edition:manual})}]:edition.anchors.map(id=>({id,public_id:'public-'+id}))};}};}};
  assert.deepEqual(await currentHomepageEdition(db,edition),{...manual,anchors:edition.anchors});
});
test('missing or corrupt daily editorial input reuses last good edition; all missing uses reviewed seed',async()=>{
  const old={...edition,day:'2026-11-02'},prior='/protected/old/catalog-control.json';
  assert.deepEqual(await routineHomepageEdition('2026-11-03',prior,async file=>file.includes('/homepage/')?null:old),old);
  assert.deepEqual(await routineHomepageEdition('2026-11-03',prior,async file=>{if(file.includes('/homepage/'))throw Error('invalid');return old;}),old);
  assert.deepEqual(await routineHomepageEdition('2026-11-03',prior,async()=>old),old);
  const fallback=await routineHomepageEdition('2026-11-03',prior,async()=>null);
  assert.equal(fallback.anchors.length,6);assert.equal(fallback.rotation.length,18);
});
test('editorial IDs are sealed through publication config, context and manifest, including tamper detection',()=>{
  const context={schemaVersion:1,sourceMode:'stupid-production',releaseId:'editorial',codeSha:'a'.repeat(40),catalogRevision:fixture.catalogRevision,
    catalogSnapshotSha256:'b'.repeat(64),generatedAt:fixture.generatedAt,vectorSyncWatermark:0,priorReleaseId:null,retainedManifestSha256:null,homepage:edition};
  const validated=validateBuildContext(context,fixture,context.codeSha,context.catalogSnapshotSha256,new Date(fixture.generatedAt));
  assert.deepEqual(validated.homepage,edition);
  const manifest={...context,retention:null};
  assert.deepEqual(verifyReleaseContext(context,manifest,fixture,context.codeSha,new Date(fixture.generatedAt)).homepage,edition);
  assert.throws(()=>verifyReleaseContext(context,{...manifest,homepage:{...edition,rotation:[...edition.rotation].reverse()}},fixture,context.codeSha,new Date(fixture.generatedAt)),/context changed/);
  const config={schemaVersion:1,environment:'production',accountId:'a'.repeat(32),workerName:'stupid-gifts-production',database:{id:'11111111-1111-4111-8111-111111111111',name:'test'},indexName:'test',codeSha:context.codeSha,
    sourceMode:'stupid-production',sourceRoot:'/test',releaseId:'editorial',identityOrigin:'https://stupid.gifts',compatibilityDate:'2026-10-19',prior:null,homepage:edition};
  assert.deepEqual(validatePublicationConfig(config).homepage,edition);
  assert.throws(()=>validatePublicationConfig({...config,homepage:{...edition,secret:'bad'}}),/homepage_invalid/);
});
