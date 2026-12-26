import assert from 'node:assert/strict';
import {compileMerchandising} from '../lib/catalog/campaigns.ts';
import {automatedHomepage,currentHomepageEdition} from '../scripts/catalog/homepage-editor.mjs';
import {createCatalogEditorial} from '../scripts/catalog/catalog-editorial.mjs';
import fs from 'node:fs';
import test from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {createCatalogD1ReadOnlyRest} from '../scripts/catalog/d1-write-rest.ts';
import {candidateSweep,homepageBrief,validateSelection,previewHtml} from '../scripts/catalog/homepage-editor.mjs';
import {routineHomepageEdition} from '../scripts/catalog/daily-operator.mjs';
import {validateBuildContext} from '../scripts/staging/build.mts';
import {verifyReleaseContext} from '../scripts/staging/verify-release.mts';
import {validatePublicationConfig} from '../scripts/catalog/publish-release.ts';

const fixture=JSON.parse(fs.readFileSync(new URL('../static-site/fixtures/catalog.snapshot.json',import.meta.url)));
const edition={schemaVersion:1,day:'2026-11-03',anchors:Array.from({length:6},(_,i)=>'p'+i),rotation:Array.from({length:18},(_,i)=>'p'+(i+6))};
function database(size=150){
  const sql=new DatabaseSync(':memory:');
  sql.exec(`CREATE TABLE products(id TEXT PRIMARY KEY,created_at TEXT,public_id TEXT,slug TEXT,source TEXT,is_active INTEGER,
    duplicate_of_product_id TEXT,quality_score REAL,availability_status TEXT,editorial_status TEXT,source_facts_hash TEXT,
    editorial_source_hash TEXT,eligible_until TEXT,public_display_json TEXT,rights_json TEXT);
    CREATE TABLE catalog_public_products(catalog_revision TEXT,product_id TEXT,public_display_json TEXT,public_id TEXT,slug TEXT,source_facts_hash TEXT)`);
  sql.exec('CREATE TABLE catalog_runtime_collections(name TEXT,revision INTEGER,request_id TEXT,payload_json TEXT); CREATE TABLE content_admin_results(request_id TEXT,state TEXT,created_at TEXT)');
  for(let i=0;i<size;i++){
    const p={...fixture.products[0],id:'p'+i,publicId:'public'+i,slug:'gift'+i,title:i===149?'Alligator Oven Mitts':'Unclassified object '+i,eligibleUntil:null,qualityScore:0.5};
    sql.prepare('INSERT INTO products(id,created_at) VALUES(?,?)').run(p.id,i===149?'2026-11-02':null);
    sql.prepare('INSERT INTO catalog_public_products(catalog_revision,product_id,public_display_json) VALUES(?,?,?)').run('accepted',p.id,JSON.stringify(p));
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

test('source-matched standouts, current bonuses and shopper picks can return outside the sweep',async t=>{
  const {db,sql}=database();t.after(()=>sql.close());
  const day='2026-11-04',excluded=new Set([...candidateSweep(Array.from({length:150},(_,i)=>'p'+i),day),...edition.anchors,...edition.rotation,'p149']);
  const [winner,promoted,stale,changed,popular]=Array.from({length:150},(_,i)=>'p'+i).filter(id=>!excluded.has(id));
  const merch={[winner]:{...reviewedFacts(winner),appeal:'standout'},[promoted]:{...reviewedFacts(promoted),commissionUntil:'2026-11-05T00:00:00Z',commissionPriority:2},
    [stale]:{...reviewedFacts(stale),commissionUntil:'2026-11-04T00:00:00Z',commissionPriority:9},[changed]:{appeal:'standout',sourceTitle:'old',sourceDescription:'old'}};
  const {candidates,historyDays}=await homepageBrief(db,'accepted',edition,day,Date.parse(day),merch,{},false,[popular,'missing']);
  assert.deepEqual(candidates.find(p=>p.id===popular).lanes,['shopper-interest']);
  assert.ok(!candidates.some(p=>p.id==='missing'));
  assert.equal(historyDays,0);
  assert.deepEqual(candidates.find(p=>p.id===winner).lanes,['reviewed-standout']);
  assert.deepEqual(candidates.find(p=>p.id===promoted).lanes,['verified-campaign']);
  assert.ok(!candidates.some(p=>p.id===stale||p.id===changed));
});

test('a matching ordinary review retires even a popular, high-bonus weekly favorite',async t=>{
  const {db,sql}=database();t.after(()=>sql.close());
  const day='2026-11-04',id=edition.anchors[0];
  const signal={...reviewedFacts(id),appeal:'ordinary',commissionPriority:99,commissionUntil:'2026-11-05T00:00:00Z'};
  const candidates=async item=>(await homepageBrief(db,'accepted',edition,day,Date.parse(day),{[id]:item},{},false,[id])).candidates;
  assert.ok(!(await candidates(signal)).some(p=>p.id===id));
  assert.ok((await candidates({...signal,sourceTitle:'Different object'})).some(p=>p.id===id));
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

test('the editor can review a live merchant image over the exact accepted placeholder without borrowing current copy',async t=>{
  const {db,sql}=database(24);t.after(()=>sql.close());
  const now=Date.now(),stamp=ms=>new Date(ms).toISOString();
  const id='B000000001',publicId='00000000-0000-4000-8000-000000000002',slug='approved-object',facts='a'.repeat(64);
  const base={id,publicId,slug,source:'amazon',title:'Approved title',description:'Approved description',imageUrl:'/images/gift-placeholder.svg',
    affiliateUrl:'https://www.amazon.com/dp/'+id,price:0,currency:'USD',qualityScore:.8,isActive:true,eligibleUntil:null,indexable:false};
  const imageUrl='https://m.media-amazon.com/images/I/fixture.jpg',eligibleUntil=stamp(now+3600000);
  const overlay={...base,imageUrl,eligibleUntil,persistent:base,title:'Current supplier title'};
  const grant=value=>({value,basis:'owned',reference:'approved'});
  const persistent=Object.fromEntries(['title','description','affiliateUrl','imageUrl'].map(k=>[k,grant(base[k])]));
  const rights={...persistent,persistent,title:grant(overlay.title),imageUrl:{value:imageUrl,basis:'merchant',reference:'observed',
    observedAt:stamp(now-1000),expiresAt:eligibleUntil}};
  sql.prepare("UPDATE catalog_public_products SET product_id=?,public_display_json=?,public_id=?,slug=?,source_facts_hash=? WHERE product_id='p0'")
    .run(id,JSON.stringify(base),publicId,slug,facts);
  sql.prepare("UPDATE products SET id=?,created_at=?,public_id=?,slug=?,source='amazon',is_active=1,quality_score=.8,availability_status='IN_STOCK',editorial_status='short_ready',source_facts_hash=?,editorial_source_hash=?,eligible_until=?,public_display_json=?,rights_json=? WHERE id='p0'")
    .run(id,stamp(now-7200000),publicId,slug,facts,facts,eligibleUntil,JSON.stringify(overlay),JSON.stringify(rights));
  const active={...edition,anchors:[id,...edition.anchors.slice(1)]};
  const brief=(edits={},clock=now,allow=true)=>homepageBrief(db,'accepted',active,stamp(clock).slice(0,10),clock,{},edits,allow);
  const find=async(...args)=>(await brief(...args)).candidates.find(p=>p.id===id);
  const found=await find();
  assert.equal(found.title,base.title);
  assert.equal(found.imageUrl,imageUrl);
  assert.equal(found.photoUntil,eligibleUntil);
  assert.equal(JSON.stringify(found).includes('observedAt'),false);
  // Exercise the actual hosted read-only SQL gate and batched REST adapter.
  const batches=[],scope={accountId:'a'.repeat(32),databaseId:publicId,databaseName:'fixture',token:'fixture'};
  const rest=await createCatalogD1ReadOnlyRest({...scope,requestLimit:'observe',fetch:async(_url,init)=>{
    const ok=result=>new Response(JSON.stringify({success:true,result}));
    if(!init.body)return ok({uuid:publicId,name:scope.databaseName,read_replication:{mode:'disabled'}});
    const {batch}=JSON.parse(init.body);batches.push(batch.length);
    return ok(batch.map(query=>{
      const results=sql.prepare(query.sql).all(...query.params);
      return{success:true,results,meta:{served_by_primary:true,rows_read:results.length,rows_written:0,changes:0}};
    }));
  }});
  const loaded=await homepageBrief(rest,'accepted',active,stamp(now).slice(0,10),now,{},{},true);
  assert.equal(loaded.candidates.find(p=>p.id===id).imageUrl,imageUrl);
  await validateSelection(rest,'accepted',active,{},loaded.candidates);
  assert.deepEqual(batches,[1,1,5,1],'primary probe, IDs, existing candidate batch, final check');
  const changed=loaded.candidates.map(p=>p.id===id?{...p,photoUntil:stamp(now+1000)}:p);
  await assert.rejects(validateSelection(db,'accepted',active,{},changed),/missing_photo/);
  assert.equal(await find({},Date.parse(eligibleUntil)),undefined);
  assert.equal(await find({},now,false),undefined,'manual outputs cannot disclose the temporary URL');
  const edit=payload=>({['/products/'+publicId]:{revision:1,payload}});
  assert.equal(await find(edit({visibility:'unlisted'})),undefined);
  await assert.rejects(validateSelection(db,'accepted',active,edit({visibility:'unlisted'}),loaded.candidates),/missing_photo/);
  const photo={sha256:'b'.repeat(64),bytes:100,format:'jpg'};
  const staff=await find(edit({title:'Staff title',photo}));
  assert.equal(staff.title,'Staff title');
  assert.equal(staff.imageUrl,'https://stupid.gifts/images/product-media/'+publicId+'/'+photo.sha256+'.jpg');
  assert.equal(staff.photoUntil,null);
  await assert.rejects(validateSelection(db,'accepted',active,edit({photo}),(await brief()).candidates),/missing_photo/);
  for(const change of [
    "public_id='different'","slug='different'","source='etsy'","is_active=0","duplicate_of_product_id='other'",
    "availability_status='OUT_OF_STOCK'","editorial_status='blocked'","editorial_source_hash='different'",
    "source_facts_hash='different'","eligible_until=NULL","rights_json=NULL",
    "public_display_json=json_set(public_display_json,'$.persistent.title','wrong base')",
    "public_display_json=json_set(public_display_json,'$.publicId','different')",
    "rights_json=json_set(rights_json,'$.imageUrl.value','https://example.invalid/wrong')",
    "rights_json=json_set(rights_json,'$.imageUrl.observedAt','2020-01-01T00:00:00.000Z')",
    "rights_json=json_remove(rights_json,'$.persistent')",
    "rights_json=json_set(rights_json,'$.imageUrl.expiresAt','2020-01-01T00:00:00.000Z')",
  ]){
    sql.exec("SAVEPOINT invalid; UPDATE products SET "+change+" WHERE id='"+id+"'");
    assert.equal(await find(),undefined,change);
    await assert.rejects(validateSelection(db,'accepted',active,{},loaded.candidates),/missing_photo/,change);
    sql.exec('ROLLBACK TO invalid; RELEASE invalid');
  }
});
