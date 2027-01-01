import test,{after} from 'node:test';
import {stop} from 'esbuild';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {pathToFileURL} from 'node:url';
import {buildRuntimeApp} from '../scripts/catalog/build-runtime-app.mjs';
import {runtimeDataBytes,runtimeDigest,runtimeAssetKey} from '../lib/catalog/runtime-catalog.ts';
import {createDerivedSemanticSearch} from '../workers/site/derived-search.ts';
import {DERIVED_SEARCH_PROFILE,semanticHash,semanticPublicFields,semanticVectorIdentity,semanticVectorMetadata} from '../lib/catalog/semantic-profile.ts';
import {canonicalJson} from '../lib/catalog/canonical-json.ts';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {generateKeyPair,exportJWK,SignJWT} from 'jose';

const source='a'.repeat(40),uuid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
// server.browser uses browser MessageChannels. Close only channels created by
// this isolated test's bundles after all SSR streams settle, so Node can exit.
const NativeMessageChannel=globalThis.MessageChannel,channels=[];
globalThis.MessageChannel=class extends NativeMessageChannel {constructor(){super();channels.push(this);}};
after(()=>{for(const channel of channels){channel.port1.close();channel.port2.close();}globalThis.MessageChannel=NativeMessageChannel;stop();});
export async function runtimeFixture(t){
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'stupid-runtime-'));t.after(()=>fs.rm(directory,{recursive:true,force:true}));
  const output=await buildRuntimeApp({codeSha:source,releaseId:'runtime-offline',outdir:path.join(directory,'app')});
  const time={now:Date.now()},products=Array.from({length:60},(_,i)=>({id:'B'+String(i+1).padStart(9,'0'),publicId:uuid(i+1),slug:'offline-desk-toy-'+(i+1),
    title:'Offline desk toy '+(i+1),description:'A cleared offline desk toy description '+(i+1)+'.',source:'amazon',currency:'USD',price:0,isActive:true,
    qualityScore:1,eligibleUntil:null,indexable:false,imageUrl:'/images/gift-placeholder.svg',affiliateUrl:'https://www.amazon.com/dp/B'+String(i+1).padStart(9,'0')+'?tag=goose-gifts-37-20'}));
  const snapshot={schemaVersion:1,dataKind:'catalog',catalogRevision:'offline-catalog',generatedAt:new Date(time.now-1000).toISOString(),products,
    heldProducts:[{id:'B999999999',publicId:uuid(999),slug:'held-offline',path:'/gifts/held-offline',title:'Gift currently unavailable',
      description:'This gift is not currently available in the curated catalog. Browse other gifts instead.',reason:'unavailable'}],
    slugHistory:[{slug:'historical-offline',canonicalSlug:products[0].slug,publicId:products[0].publicId}]};
  const objects=new Map(),lookups=[],data={schemaVersion:1,releaseId:'accepted-offline',sourceCodeSha:source,snapshot,assets:{},
    productOrder:products.map(p=>p.publicId),overlays:[],disclosures:{['amazon/'+products[0].id]:'Owned offline disclosure.'}};
  const head={version:1},collections=[{name:'/collections/saved-offline',revision:1,payload_json:JSON.stringify({ids:[products[1].publicId,products[0].publicId]})},
    {name:'/active-show',revision:1,payload_json:JSON.stringify({name:'saved-offline'})}];
  async function publish(){const bytes=runtimeDataBytes(data),sha=await runtimeDigest(bytes);objects.set('catalog-v1/public-catalog/'+sha+'.json',bytes);
    Object.assign(head,{release_id:data.releaseId,catalog_revision:data.snapshot.catalogRevision,data_sha256:sha,
      source_snapshot_sha256:await runtimeDigest(JSON.stringify(data.snapshot)+'\n'),public_snapshot_sha256:await runtimeDigest(JSON.stringify(data.snapshot)+'\n')});}
  await publish();
  const env={ENVIRONMENT:'production',RUNTIME_CATALOG_ENABLED:'true',DB:{prepare(sql){return{bind(){return this;},async all(){
    if(sql.includes('catalog_runtime_head'))return{results:[{...head}]};
    if(sql.includes('catalog_runtime_collections'))return{results:collections};
    throw Error('Unexpected offline SQL');}};}},
    CATALOG_DATA:{async get(key){lookups.push(key);const bytes=objects.get(key);return bytes?{async arrayBuffer(){return new Uint8Array(bytes).buffer;}}:null;}},
    ASSETS:{async fetch(request){const name=new URL(request.url).pathname;try{const bytes=await fs.readFile(path.join(output.assetsDirectory,name));
      return new Response(bytes,{headers:{'Content-Type':name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':name.endsWith('.png')?'image/png':'application/octet-stream'}});
    }catch{return new Response(null,{status:404});}}}};
  const realNow=Date.now;let worker;
  try{Date.now=()=>time.now;worker=(await import(pathToFileURL(output.entryPath).href)).default;}finally{Date.now=realNow;}
  const request=(url,options)=>worker.fetch(new Request('https://stupid.gifts'+url,options),env);
  return{directory,output,worker,request,env,data,head,collections,objects,lookups,publish,time,products};
}

test('cold detail plan survives unrelated app builds but not incompatible or stale catalog data',async t=>{
  const {createRuntimeCatalogReader}=await import('../workers/site/runtime-data.ts');
  const {detailPlanStatements}=await import('../scripts/catalog/compact-projection/detail-plan.ts');
  const {readDetailPlan}=await import('../workers/site/detail-plan.ts');
  const f=await runtimeFixture(t),at=f.time.now,base=f.products[0];
  f.data.sourceCodeSha='b'.repeat(40); // Catalog published by a different build.
  delete f.data.disclosures;
  const expiresAt=new Date(at+60000).toISOString();
  const overlays=f.products.map(p=>({...p,imageUrl:'https://m.media-amazon.com/images/I/OFFLINE-TEST.jpg',eligibleUntil:expiresAt,persistent:p}));
  const bytes=new TextEncoder().encode(JSON.stringify(overlays)+'\n'),sha256=await runtimeDigest(bytes);
  f.data.overlays=[{sha256,expiresAt}];f.objects.set(`catalog-v1/public-overlays/${Date.parse(expiresAt)}/${sha256}.json`,bytes);
  await f.publish();
  const view=await createRuntimeCatalogReader(()=>at)(f.env);
  const mf=new Miniflare(convertV4MiniflareOptions({modules:true,compatibilityDate:'2026-10-19',
    script:'export default {fetch(){return new Response(null)}}',d1Databases:{DB:'local-detail'}}));
  t.after(()=>mf.dispose());
  const db=await mf.getD1Database('DB');
  await db.exec(`CREATE TABLE catalog_runtime_head(singleton INTEGER PRIMARY KEY,release_id TEXT,version INTEGER,enabled INTEGER);
CREATE TABLE catalog_runtime_publications(release_id TEXT PRIMARY KEY,catalog_revision TEXT,data_sha256 TEXT,public_snapshot_sha256 TEXT);
CREATE TABLE catalog_projection_receipts(catalog_revision TEXT PRIMARY KEY,snapshot_sha256 TEXT);
CREATE TABLE catalog_public_bodies(body_id INTEGER PRIMARY KEY,public_id TEXT,public_display_json TEXT,eligible_until TEXT);
CREATE TABLE catalog_public_members(catalog_revision TEXT,public_id TEXT,body_id INTEGER,PRIMARY KEY(catalog_revision,public_id)) WITHOUT ROWID;
CREATE VIEW catalog_public_products AS SELECT m.catalog_revision,m.public_id,b.public_display_json,b.eligible_until FROM catalog_public_members m JOIN catalog_public_bodies b ON b.body_id=m.body_id AND b.public_id=m.public_id;`);
  await db.prepare(await fs.readFile(new URL('../scripts/catalog/compact-projection/detail-plan.sql',import.meta.url),'utf8')).run();
  const {releaseId,catalogRevision,dataSha256,version}=view.head;
  await db.batch([db.prepare('INSERT INTO catalog_runtime_head VALUES(1,?,?,1)').bind(releaseId,version),
    db.prepare('INSERT INTO catalog_runtime_publications VALUES(?,?,?,?)').bind(releaseId,catalogRevision,dataSha256,f.head.public_snapshot_sha256),
    db.prepare('INSERT INTO catalog_projection_receipts VALUES(?,?)').bind(catalogRevision,f.head.public_snapshot_sha256),
    ...f.products.map(p=>db.prepare('INSERT INTO catalog_public_bodies VALUES(NULL,?,?,NULL)').bind(p.publicId,JSON.stringify(p))),
    db.prepare('INSERT INTO catalog_public_members SELECT ?,public_id,body_id FROM catalog_public_bodies').bind(catalogRevision)]);
  const plans=await detailPlanStatements(db,view,at);
  const writes=(await db.batch(plans)).reduce((n,r)=>n+r.meta.rows_written,0);
  let reads;
  const measured={prepare:sql=>!sql.includes('catalog_detail_plan')?f.env.DB.prepare(sql):({bind:(...args)=>({all:async()=>{
    const response=await db.prepare(sql).bind(...args).all();reads=response.meta.rows_read;return response;
  }})})};
  const path='/gifts/'+base.slug;
  const get=(url=path,method='GET')=>f.worker.fetch(new Request('https://stupid.gifts'+url,{method}),{...f.env,DB:measured,DETAIL_PLAN_ENABLED:'true'});
  const before=f.lookups.length;
  const fast=await get();
  assert.equal(fast.status,200);
  assert.equal(f.lookups.length,before,'Compatible app builds must not load the whole catalog');
  const query=await get(path+'?q=offline');
  assert.equal(fast.headers.get('X-Detail-Plan'),null);
  assert.equal(fast.headers.get('X-Related-Selector'),null);
  const head=await get(path+'?utm_medium=qa','HEAD');
  assert.equal(head.headers.get('X-Detail-Plan'),'hit');
  assert.equal(head.headers.get('X-Related-Selector'),'local');
  assert.equal(head.body,null);
  assert.equal(query.headers.get('X-Robots-Tag'),'noindex, follow');
  assert.equal(f.lookups.length,before);
  t.diagnostic(JSON.stringify({writes,reads}));
  assert.ok(reads<25);
  assert.equal(fast.headers.get('X-Catalog-Revision'),catalogRevision);
  const check=(time=at)=>readDetailPlan(db,base.slug,()=>time);
  const html=await fast.text();
  assert.ok(html.includes('property="og:image" content="https://stupid.gifts'+f.output.metadata.brandOgPath+'"'),
    'Expiring supplier photos and placeholders must stay out of social previews');
  const {props}=await check();
  assert.deepEqual(props.photoSlots,[base,...props.related].map(p=>p.id));
  assert.ok(props.photoSlots.length<=4);
  assert.equal((html.match(/data-analytics-context="gift_related"/g)??[]).length,props.related.length);
  // Same v1 rows in either deployment order. A previous reader ignores the
  // extra label. A new app accepts old unlabeled decisions until the next head.
  const header=await db.prepare("SELECT common_json FROM catalog_detail_plan LIMIT 1").first();
  assert.equal(JSON.parse(header.common_json).format,'detail-v1');
  const hints=new Map([[base.publicId,[[f.products[59].publicId,0.9]]]]);
  await db.batch(await detailPlanStatements(db,view,at,hints));
  const blended=await get(path+'?utm_medium=qa');
  assert.equal(blended.headers.get('X-Detail-Plan'),'hit');
  assert.equal(blended.headers.get('X-Related-Selector'),'blended');
  assert.equal((await check()).props.related[0].publicId,f.products[59].publicId);
  await db.batch(plans);
  await db.exec("UPDATE catalog_detail_plan SET common_json=json_remove(common_json,'$.selector')");
  const legacy=await get(path+'?utm_medium=qa');
  assert.equal(legacy.headers.get('X-Detail-Plan'),'hit');
  assert.equal(legacy.headers.get('X-Related-Selector'),'legacy');
  assert.equal(await legacy.text(),html);
  assert.equal(f.lookups.length,before,'Neither valid plan generation reads the whole catalog or neighbor map');
  // Both unversioned and newer plans must fall back to the normal renderer.
  await db.exec("UPDATE catalog_detail_plan SET common_json=json_remove(common_json,'$.format')");
  assert.equal(await check(),undefined);
  await db.exec("UPDATE catalog_detail_plan SET common_json=json_set(common_json,'$.format','future-format')");
  const fallback=await get(path+'?utm_medium=qa');
  assert.equal(fallback.headers.get('X-Detail-Plan'),null);
  assert.equal(fallback.headers.get('X-Related-Selector'),'local');
  assert.ok(f.lookups.length>before);
  assert.equal(html,await fallback.text());
  await db.batch(plans);
  await db.exec("UPDATE catalog_runtime_publications SET data_sha256='unrelated'");
  assert.equal(await check(),undefined);
  await db.prepare('UPDATE catalog_runtime_publications SET data_sha256=?').bind(dataSha256).run();
  await db.prepare("UPDATE catalog_projection_receipts SET snapshot_sha256='unrelated'").run();
  assert.equal(await check(),undefined);
  await db.prepare('UPDATE catalog_projection_receipts SET snapshot_sha256=?').bind(f.head.public_snapshot_sha256).run();
  assert.ok(await check());
  assert.equal(await check(Date.parse(expiresAt)),undefined);
  await db.prepare('UPDATE catalog_runtime_head SET version=version+1').run();
  assert.equal(await check(),undefined);
  await db.prepare('UPDATE catalog_runtime_head SET version=version-1').run();
  await db.prepare("UPDATE catalog_public_bodies SET public_display_json=json_set(public_display_json,'$.title','Other') WHERE public_id=?").bind(base.publicId).run();
  assert.equal(await check(),undefined);
});

test('gift previews use the cleared photo, a clean canonical and no fallback from a related gift',async t=>{
  const f=await runtimeFixture(t),[gift,other,framed]=f.products;
  gift.imageUrl='https://images.example.org/desk.jpg?w=700&h=700';
  framed.imageUrl='https://m.media-amazon.com/images/I/banner._TSa%7Cb-src%3Asale.png%7Cpi-src%3Atoy.jpg%7Cpi-pos%3A0,0.json';
  await f.publish();
  const path='/gifts/'+gift.slug;
  const html=await (await f.request(path+'?utm_source=gift_share&utm_medium=referral')).text();
  for(const meta of ['property="og:image"','name="twitter:image"'])
    assert.ok(html.includes(meta+' content="https://images.example.org/desk.jpg?w=700&amp;h=700"'));
  assert.ok(html.includes('property="og:url" content="https://stupid.gifts'+path+'"'));
  assert.ok(html.includes('rel="canonical" href="https://stupid.gifts'+path+'"'));
  const shared=await (await f.request('/gifts/'+framed.slug)).text();
  const photo='https://m.media-amazon.com/images/I/toy.jpg';
  assert.ok(shared.includes('<img src="'+photo+'"'));
  for(const meta of ['property="og:image"','name="twitter:image"'])
    assert.ok(shared.includes(meta+' content="'+photo+'"'));
  for(const url of ['/gifts/'+other.slug,'/gifts/held-offline']){
    const body=await (await f.request(url)).text();
    assert.ok(body.includes('property="og:image" content="https://stupid.gifts'+f.output.metadata.brandOgPath+'"'));
  }
});

test('data-independent app builds without catalog paths or ambient credentials and renders a real SSR catalog',async t=>{
  const keys=['CATALOG_SNAPSHOT_PATH','OPENAI_API_KEY','NEXT_PUBLIC_POSTHOG_KEY'],previous=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
  for(const key of keys)process.env[key]='OFFLINE_SECRET_MUST_NOT_COMPILE';
  t.after(()=>{for(const key of keys)if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key];});
  const f=await runtimeFixture(t),script=await fs.readFile(f.output.entryPath,'utf8'),client=await fs.readFile(path.join(f.output.assetsDirectory,f.output.metadata.clientPath),'utf8');
  assert.doesNotMatch(script+client,/OFFLINE_SECRET_MUST_NOT_COMPILE|A cleared offline desk toy|node:crypto|catalog-presentation\.json/);
  assert.equal(f.output.metrics.assetFiles,7);assert.ok(f.output.metrics.assetBytes<500000);assert.ok(f.output.metrics.workerBytes<1000000);
  const response=await f.request('/'),html=await response.text();assert.equal(response.status,200,html);
  assert.match(html,/<title>Gag Gifts, Pranks &amp; White Elephant Ideas — Stupid Gifts<\/title>/);
  assert.match(html,/<meta name="description" content="Browse funny gifts for friends and coworkers/);
  assert.match(html,/<h1>Stupid gifts\. <span>Excellent taste\.<\/span><\/h1>/);
  assert.match(html,/<a href="\/gift-guides">Gift guides<\/a><a href="\/#catalog-search" class="nav-search nav-secondary">Search/);
  const second=await (await f.request('/page/2')).text();
  assert.match(second,/<title>Browse gifts · Page 2 — Stupid Gifts<\/title>/);
  assert.match(second,/<a href="\/#catalog-search" class="nav-search">Search/);
  assert.match(html,/<meta name="msvalidate\.01" content="28C91015AE6413474F5D0ADD50655CC5" \/><\/head>/);
  assert.equal((html.match(/data-analytics-card=""/g)??[]).length,24);assert.match(html,/runtime-props/);assert.match(html,/rel="canonical" href="https:\/\/stupid.gifts\/"/);
  assert.match(html,/application\/ld\+json/);assert.equal(response.headers.get('Cache-Control'),'no-store');
  assert.ok(html.includes('property="og:image" content="https://stupid.gifts'+f.output.metadata.brandOgPath+'"'));
  const brand=await f.request(f.output.metadata.brandOgPath);assert.equal(brand.status,200);assert.equal(brand.headers.get('Content-Type'),'image/png');
  assert.deepEqual([...new Uint8Array(await brand.arrayBuffer()).slice(0,8)],[137,80,78,71,13,10,26,10]);
  const props=JSON.parse(html.match(/id="runtime-props" type="application\/json">([^<]+)</)[1]);
  const next=await f.request(props.next),shard=await next.json();assert.equal(next.status,200);assert.equal(shard.products.length,24);
  assert.equal(new Set([...props.cards,...shard.products].map(p=>p.id)).size,48);assert.equal(shard.version,props.version);
  assert.equal((await f.request('/catalog/'+'0'.repeat(64)+'/feed-1.json')).status,404);
  assert.equal((await f.request('/app/not-the-reviewed-client.js')).status,404);
  t.diagnostic(JSON.stringify({offline:true,...f.output.metrics,initialCards:24,afterOneShard:48}));
});

test('runtime props limit guides and photo slots to what each route can display, including later cards',async t=>{
  const f=await runtimeFixture(t),expiresAt=new Date(f.time.now+60000).toISOString();
  ['Boss','Nurse','Dad','Kitchen gadget','Teacher','Fishing','Cat','Dog','Prank','Birthday','Retirement']
    .forEach((title,i)=>{f.products[i].title=title+' desk toy';});
  for(const product of f.products.slice(11))product.title=product.id+' desk toy';
  f.products[1].imageUrl='/images/owned.svg';
  const overlays=f.products.slice(0,-1).map(p=>({...p,imageUrl:'https://m.media-amazon.com/images/I/OFFLINE-TEST.jpg',
    eligibleUntil:expiresAt,persistent:p}));
  const bytes=new TextEncoder().encode(JSON.stringify(overlays)+'\n'),sha256=await runtimeDigest(bytes);
  f.data.overlays=[{sha256,expiresAt}];f.objects.set(`catalog-v1/public-overlays/${Date.parse(expiresAt)}/${sha256}.json`,bytes);
  await f.publish();
  const read=async path=>JSON.parse((await(await f.request(path)).text()).match(/id="runtime-props" type="application\/json">([^<]+)</)[1]);
  const directory=await read('/gift-guides');
  assert.ok(directory.guides.length>9&&directory.guides.every(g=>g.subtitle));
  const links=directory.guides.map(({slug,title})=>({slug,title}));
  const home=await read('/'),show=await read('/h'),deep=await read('/page/2'),last=await read('/page/3');
  assert.deepEqual(home.guides,links.slice(0,2));
  for(const props of [deep,last,show])assert.deepEqual(props.guides,[]);
  const slots=products=>products.filter(p=>p.id!==f.products[1].id&&p.id!==f.products.at(-1).id).map(p=>p.id);
  assert.deepEqual(home.photoSlots,slots([...home.cards,...deep.cards,...last.cards]));
  assert.deepEqual(show.photoSlots,home.photoSlots,'submit-only search and custom lineups can show any gift');
  assert.deepEqual(deep.photoSlots,slots([...deep.cards,...last.cards]));
  assert.deepEqual(last.photoSlots,slots(last.cards));
  assert.deepEqual(Object.keys(home.initialPhotoIndex.products),slots(home.cards));
  assert.deepEqual(Object.keys(show.initialPhotoIndex.products),slots(show.products));
  const random=await read('/random-gift'),pool=await(await f.request('/catalog/'+random.version+'/random.json')).json();
  assert.deepEqual(random.photoSlots,slots(pool.products));
  assert.deepEqual(random.guides,[]);
  const guide=await read('/gift-guides/novelty-desk-toys');
  assert.deepEqual(guide.guides,[
    {slug:'funny-gifts-for-bosses',title:'Funny Gifts for Bosses'},
    {slug:'funny-retirement-gifts',title:'Funny Retirement Gifts'},
  ]);
  assert.equal(guide.guide.keywords,undefined);
  assert.deepEqual(guide.photoSlots,slots(guide.products));
  assert.ok(guide.products.length>24);
  assert.deepEqual(Object.keys(guide.initialPhotoIndex.products),slots(guide.products.slice(0,24)));
  for(const path of ['/gift-guides','/privacy','/howie','/gifts/held-offline','/missing']){
    const props=await read(path);
    if(path!=='/gift-guides')assert.deepEqual(props.guides,[]);
    assert.deepEqual(props.photoSlots,[]);
    assert.equal(props.photoIndex,null);
    assert.equal(props.initialPhotoIndex,undefined);
  }
});

test('plain links cover the catalog once and serve the same slices as Load more',async t=>{
  const f=await runtimeFixture(t),seen=[];
  let path='/',previous,expected;
  while(path){
    assert.ok(seen.length<f.products.length,'pagination must terminate');
    const response=await f.request(path+'?utm_medium=qa'),html=await response.text();
    assert.equal(response.status,200);
    assert.ok(html.includes('rel="canonical" href="https://stupid.gifts'+path+'"'));
    assert.match(html,/name="robots" content="index, follow"/);
    assert.equal(html.match(/rel="prev" href="([^"]+)"/)?.[1],previous);
    if(path==='/')assert.doesNotMatch(html,/href="\/howies-picks"/);
    else assert.doesNotMatch(html,/msvalidate\.01/);
    const slugs=[...html.matchAll(/<a data-analytics-product-link="" href="\/gifts\/([^"]+)"/g)].map(m=>m[1]);
    assert.equal(slugs.length,Math.min(24,f.products.length-seen.length));
    if(expected)assert.deepEqual(slugs,expected);
    seen.push(...slugs);
    const props=JSON.parse(html.match(/id="runtime-props" type="application\/json">([^<]+)</)[1]);
    previous=path;path=html.match(/rel="next" href="([^"]+)"/)?.[1];
    assert.equal(Boolean(path),Boolean(props.next));
    if(path)expected=(await (await f.request(props.next)).json()).products.map(p=>p.slug);
  }
  assert.deepEqual(seen.sort(),f.products.map(p=>p.slug).sort());
  assert.equal(previous,'/page/3');
  for(const invalid of ['0','1','02','-2','2.5','4','999999','2/extra'])
    assert.equal((await f.request('/page/'+invalid)).status,404,invalid);
  assert.equal((await f.request('/page/2/')).headers.get('Location'),'/page/2');
});

test('a new day preserves deep page order when the opening stays the same',async t=>{
  const f=await runtimeFixture(t),ids=f.products.map(p=>p.id);
  f.data.homepage={schemaVersion:1,day:'2026-11-13',anchors:ids.slice(0,4),rotation:ids.slice(4,24)};
  await f.publish();
  const read=async()=>JSON.parse((await (await f.request('/page/2')).text()).match(/id="runtime-props" type="application\/json">([^<]+)</)[1]);
  const before=await read();
  f.time.now+=86400000;f.data.snapshot.generatedAt=new Date(f.time.now).toISOString();f.head.version++;await f.publish();
  const after=await read();
  assert.deepEqual(after.cards,before.cards);
  assert.notEqual(after.version,before.version,'daily random pool still rotates');
  assert.equal((await f.request(before.next)).status,404,'stale shards must not mix editions');
});

test('runtime pages retain saved/custom shows, submit-only search, product links/history, guides, privacy and branded 404',async t=>{
  const f=await runtimeFixture(t);
  const show=await (await f.request('/h')).text();assert.match(show,/<form[^>]+action="\/h"/);assert.match(show,/Owned offline disclosure/);
  assert.ok(show.indexOf('Offline desk toy 2')<show.indexOf('Offline desk toy 1'));
  const named=await f.request('/h/saved-offline');assert.equal(named.status,200);assert.match(named.headers.get('X-Robots-Tag'),/noindex/);
  assert.equal((await f.request('/h/not-a-saved-collection')).status,404);
  const lookup=await f.request('/api/catalog-gifts?ids='+uuid(1)+','+uuid(2)+'&view=cards'),cards=await lookup.json();
  assert.equal(lookup.status,200);assert.deepEqual(cards.products.map(p=>p.id),[f.products[0].id,f.products[1].id]);
  const detail=await (await f.request('/gifts/'+f.products[0].slug)).text();assert.match(detail,/tag=goose-gifts-37-20/);
  assert.match(detail,/rel="sponsored noopener noreferrer"/);assert.match(detail,/Owned offline disclosure/);assert.match(detail,/You might also like/);
  assert.doesNotMatch(detail,/<meta name="robots" content="noindex/,'An optional article flag must not noindex an accepted ready product');
  const held=await f.request('/gifts/held-offline'),heldHtml=await held.text();assert.equal(held.status,200);assert.match(heldHtml,/Gift currently unavailable/);assert.doesNotMatch(heldHtml,/Check price on/);
  const redirect=await f.request('/gifts/historical-offline');assert.equal(redirect.status,308);assert.equal(redirect.headers.get('Location'),'/gifts/'+f.products[0].slug);
  for(const path of ['/gift-guides','/gift-guides/novelty-desk-toys','/privacy','/random-gift','/howie'])assert.equal((await f.request(path)).status,200,path);
  const guide=await (await f.request('/gift-guides/white-elephant-gifts')).text();assert.match(guide,/What to know before picking one/);assert.match(guide,/FAQPage/);
  const sitemap=await (await f.request('/sitemap.xml')).text();assert.doesNotMatch(sitemap,/\/h<|held-offline/);assert.match(sitemap,/https:\/\/stupid.gifts\/gift-guides/);
  assert.ok(sitemap.includes('/gifts/'+f.products[0].slug),'Ready public gift with indexable:false remains in sitemap');
  const missing=await f.request('/not-a-real-gift'),missingHtml=await missing.text();assert.equal(missing.status,404);assert.match(missingHtml,/That gift wandered off/);assert.match(missingHtml,/stupid<span>\.<\/span>gifts/);
  assert.equal((await f.request('/gifts')).status,404);assert.equal((await f.request('/random-gift?gift=unapproved')).status,404);
  assert.equal((await f.request('/api/search-products?q=desk')).status,200);
  const identity=await (await f.request('/.well-known/catalog-release.json')).json();assert.equal(identity.code_sha,source);assert.equal(identity.catalog_revision,f.data.snapshot.catalogRevision);
  const runtime=await (await f.request('/.well-known/runtime-catalog.json')).json();assert.equal(runtime.contract,'runtime-catalog-v1');assert.equal(runtime.catalogReleaseId,f.data.releaseId);assert.equal(runtime.dataSha256,f.head.data_sha256);
  assert.equal((await f.request('/',{method:'HEAD'})).body,null);
});

test('guide directory pairs short subtitles with the same topic icons used across the storefront',async t=>{
  const f=await runtimeFixture(t);
  Object.assign(f.products[0],{id:'B0HTH638Z6',title:'How to Survive a Family Dinner',affiliateUrl:'https://www.amazon.com/dp/B0HTH638Z6?tag=goose-gifts-37-20'});
  Object.assign(f.products[2],{id:'B0HTCBDVYJ',title:'How to Grow Your Pencil',affiliateUrl:'https://www.amazon.com/dp/B0HTCBDVYJ?tag=goose-gifts-37-20'});
  const id='B0H2WPYYF4';
  Object.assign(f.products[1],{id,title:'Dumpster Fire Sticky Note Holder',affiliateUrl:'https://www.amazon.com/dp/'+id+'?tag=goose-gifts-37-20'});
  f.head.version++;await f.publish();
  const html=async path=>(await f.request(path)).text();
  const directory=await html('/gift-guides'),home=await html('/');
  const elephant=await html('/gift-guides/white-elephant-gifts');
  const office='/gift-guides/funny-gifts-for-coworkers';
  const icons=(page,path)=>[...page.matchAll(/<a href="([^"]+)"[^>]*><svg class="icon guide-icon"[^>]*><path d="([^"]+)"/g)]
    .filter(([,href])=>href===path).map(match=>match[2]);
  const [briefcase]=icons(directory,office);
  assert.ok(briefcase);
  assert.deepEqual(icons(home,office),[briefcase]);
  assert.deepEqual(icons(elephant,office),[briefcase]); // already linked in the editorial
  assert.doesNotMatch(elephant,/href="\/gift-guides\/secret-santa-gag-gifts"/); // no live pick
  assert.match(elephant,/href="\/gift-guides\/funny-christmas-gifts"/);
  assert.match(directory,/Funny Gifts for Coworkers<small>[^<]+<\/small>/);
  const [microphone]=icons(directory,'/howies-picks');
  assert.ok(microphone&&microphone!==briefcase);
  assert.match(elephant,/href="\/gift-guides\/white-elephant-gifts-for-adults"/);
  const adult=await html('/gift-guides/white-elephant-gifts-for-adults');
  assert.match(adult,/href="\/gift-guides\/white-elephant-gifts"/);
  assert.match(adult,/<em>Wrap it with a very short pencil\.<\/em>/);
  assert.doesNotMatch(elephant,/How to Grow Your Pencil/);
});

test('guide recommendations follow the topic and available picks',async t=>{
  const f=await runtimeFixture(t);
  f.products[0].title='Funny golf ball';
  const id='B00KOQ560E';
  Object.assign(f.products[1],{id,title:'Basketball mug',affiliateUrl:'https://www.amazon.com/dp/'+id+'?tag=goose-gifts-37-20'});
  f.products[2].title='Hostess makeup bag';
  f.products[3].title='Game day shirt';
  f.head.version++;await f.publish();
  const html=async slug=>(await f.request('/gift-guides/'+slug)).text();
  const sports=await html('funny-sports-fan-gifts');
  assert.match(sports,/<em>Pack mini marshmallows/);
  assert.doesNotMatch(sports,/Game day shirt|<em>[^<]*penalty shootout/);
  assert.deepEqual([...sports.matchAll(/href="\/gift-guides\/([^"]+)"/g)].map(m=>m[1]),['funny-golf-gifts']);
  assert.match(await html('funny-golf-gifts'),/href="\/gift-guides\/funny-sports-fan-gifts"/);
  assert.doesNotMatch(await html('funny-hostess-gifts'),/Hostess makeup bag|Keep browsing\./);
});

test('White Elephant copy stands alone when a pick is missing and its note returns with the gift',async t=>{
  const f=await runtimeFixture(t);
  const page=async()=>(await f.request('/gift-guides/white-elephant-gifts')).text();
  const absent=await page();
  assert.match(absent,/The steal test/);
  assert.doesNotMatch(absent,/chicken vase|the chicken|flowers in the vase|tortilla blanket|<em>Bring it with one long-stemmed rose/i);
  const id='B0G9M9XPSX';
  Object.assign(f.products[0],{id,title:'Raw chicken vase',affiliateUrl:'https://www.amazon.com/dp/'+id+'?tag=goose-gifts-37-20'});
  f.head.version++;f.time.now+=6000;await f.publish();
  const restored=await page();
  assert.ok(restored.includes('href="/gifts/'+f.products[0].slug+'"'));
  assert.match(restored,/<em>Bring it with one long-stemmed rose. Say nothing\.<\/em>/);
});

test('coworker guide renders search metadata and guide-only notes alongside shared product copy',async t=>{
  const f=await runtimeFixture(t),office='/gift-guides/funny-gifts-for-coworkers';
  const id='B0H2WPYYF4',product=f.products[0];
  Object.assign(product,{id,affiliateUrl:'https://www.amazon.com/dp/'+id+'?tag=goose-gifts-37-20'});
  f.head.version++;await f.publish();
  const page=await (await f.request(office)).text();
  const card=page.match(/<article class="product-card\b[\s\S]*?<\/article>/)?.[0];
  assert.ok(card);
  assert.match(page,/<title>Funny Gifts for Coworkers and Office Secret Santa — Stupid Gifts<\/title>/);
  assert.doesNotMatch(page,/grumpy frog|<em>Let the frog/i);
  assert.match(page,/<h1>Funny gifts for coworkers<\/h1>/);
  assert.match(page,/<meta name="description" content="Shopping for office Secret Santa\? [^"]+">/);
  assert.ok(page.includes('<link rel="canonical" href="https://stupid.gifts'+office+'">'));
  assert.ok(card.includes('href="/gifts/'+product.slug+'"'));
  assert.ok(card.includes(product.description));
  assert.match(card,/<em>Write “tiny favor” on the first flame\.<\/em>/);
  assert.doesNotMatch(page,/<em>For your lunch buddy/);
  assert.doesNotMatch(await (await f.request('/gifts/'+product.slug)).text(),/tiny favor/);
});

test('stock holds suggest listed alternatives and preserve the original episode credit',async t=>{
  const f=await runtimeFixture(t),held=f.data.snapshot.heldProducts[0];
  const publish=async()=>{f.head.version++;f.time.now+=6000;await f.publish();};
  const trisha=async()=>(await(await f.request('/howies-picks')).text()).split('<section id="trisha-paytas"')[1].split('</section>')[0];
  const alternative=f.products[0];
  for(const [original,id,title] of [
    ['B0CYKK1167','B0C2N6XDM1','Yodeling pickle'],
    ['B0FR5J39PR','B0CM96VWY6','Reading frog'],
    ['B0G9M9XPSX','B0CTN3S2XK','Popcorn bucket vase'],
  ]){
    held.id=original;
    Object.assign(alternative,{id,title,affiliateUrl:'https://www.amazon.com/dp/'+id+'?tag=goose-gifts-37-20'});
    await publish();
    const response=await f.request(held.path),html=await response.text();
    assert.equal(response.status,200);
    assert.match(response.headers.get('X-Robots-Tag'),/noindex/);
    assert.match(html,/Gift currently unavailable/);
    assert.ok(html.includes('href="/gifts/'+alternative.slug+'" aria-label="Alternative: '+title+'"'));
    assert.doesNotMatch(html,/data-analytics-outbound|application\/ld\+json|Check price on/);
  }
  const fallback=await trisha();
  assert.match(fallback,/she wanted the raw chicken vase/);
  assert.match(fallback,/aria-label="Alternative: Popcorn bucket vase"/);
  assert.doesNotMatch(await(await f.request('/gifts/'+alternative.slug)).text(),/howies-picks#trisha-paytas/);
  const absent=async()=>{
    await publish();
    assert.doesNotMatch(await(await f.request(held.path)).text(),/Alternative:|gift_alternative/);
    assert.match(await trisha(),/Raw chicken vase.*Not currently listed/s);
  };
  held.reason='editorial_hold';
  await absent();
  held.reason='unavailable';
  for(const p of [held,alternative]){
    f.collections.push({name:'/products/'+p.publicId,revision:1,payload_json:'{"visibility":"unlisted"}'});
    await absent();
    f.collections.pop();
  }
  f.data.snapshot.heldProducts=[];
  f.products.push({...f.products[1],id:held.id,publicId:held.publicId,slug:held.slug,title:'Raw chicken vase',
    affiliateUrl:'https://www.amazon.com/dp/'+held.id+'?tag=goose-gifts-37-20'});
  f.data.productOrder.push(held.publicId);
  await publish();
  assert.match(await(await f.request(held.path)).text(),/Check price on/);
  const restored=await trisha();
  assert.match(restored,/aria-label="Raw chicken vase"/);
  assert.doesNotMatch(restored,/Alternative:/);
});

test('the weather house has an independent retailer only during a stock hold',async t=>{
  const f=await runtimeFixture(t),held=f.data.snapshot.heldProducts[0];
  const id='B0024USJ98',slug='trenkle-black-forest-weather-house',path='/gifts/'+slug;
  Object.assign(held,{id,slug,path});
  const load=async()=>{
    f.head.version++;f.time.now+=6000;await f.publish();
    return f.request(path+'?utm_medium=qa');
  };
  const response=await load(),html=await response.text();
  const flula=async()=>{
    const archive=await(await f.request('/howies-picks')).text();
    assert.match(archive,/href="#flula-borg">Flula Borg/);
    const order=Array.from(archive.matchAll(/<section id="([^"]+)" class="podcast-pick"/g),m=>m[1]);
    assert.ok(order.includes('flula-borg')&&order.indexOf('flula-borg')<order.indexOf('rick-glassman'));
    const entry=archive.split('<section id="flula-borg"')[1].split('</section>')[0];
    assert.match(entry,/December 22, 2026/);
    assert.match(entry,/He picked the weather house/);
    assert.match(entry,/watch\?v=wqLswi4VKtI&amp;t=290s/);
    assert.match(entry.replaceAll('<!-- -->',''),/Watch on YouTube at 4:50/);
    assert.doesNotMatch(entry,/undefined|NaN|Alternative:/);
    return entry;
  };
  assert.equal(response.status,200);
  assert.match(html,/href="\/howies-picks#flula-borg"/);
  assert.match(await flula(),/href="\/gifts\/trenkle-black-forest-weather-house"[^>]*>Trenkle Black Forest weather house.*TU 0814/s);
  assert.match(response.headers.get('X-Robots-Tag'),/noindex/);
  assert.match(html,/<h1>Trenkle Black Forest weather house<\/h1>/);
  assert.match(html,/href="https:\/\/www\.cuckooclocks\.com\/[^"]*TU-0814\.asp\?AID=1312&amp;lang=e"/);
  assert.doesNotMatch(html,/amazon\.com|data-analytics-outbound|application\/ld\+json|Gift currently unavailable/);
  assert.ok(!(await(await f.request('/sitemap.xml')).text()).includes(path));
  for(const reason of ['editorial_hold','expired','inactive','duplicate','rights_unverified']){
    held.reason=reason;
    assert.doesNotMatch(await(await load()).text(),/cuckooclocks/i);
    assert.doesNotMatch(await flula(),/href="\/gifts\/|TU 0814/);
  }
  held.reason='unavailable';
  f.collections.push({name:'/products/'+held.publicId,revision:1,payload_json:'{"visibility":"unlisted"}'});
  assert.doesNotMatch(await(await load()).text(),/cuckooclocks/i);
  assert.doesNotMatch(await flula(),/href="\/gifts\/|TU 0814/);
  f.collections.pop();
  f.data.snapshot.heldProducts=[];
  f.products.push({...f.products[1],publicId:held.publicId,id,slug,affiliateUrl:'https://www.amazon.com/dp/'+id+'?tag=goose-gifts-37-20'});
  f.data.productOrder.push(held.publicId);
  const restored=await(await load()).text();
  assert.match(restored,/href="\/howies-picks#flula-borg"/);
  const listed=await flula();
  assert.match(listed,/href="\/gifts\/trenkle-black-forest-weather-house" aria-label="Trenkle Black Forest weather house"/);
  assert.match(listed,/data-analytics-id="B0024USJ98".*data-analytics-context="howies-picks:flula-borg"/);
  assert.match(restored,/amazon\.com\/dp\/B0024USJ98\?tag=goose-gifts-37-20/);
  assert.match(restored,/We may earn a commission if you buy/);
  assert.doesNotMatch(restored,/cuckooclocks/i);
});

test('public podcast archive follows exact listings without changing the private filming lineup',async t=>{
  const f=await runtimeFixture(t),path='/howies-picks';
  Object.assign(f.products[0],{id:'B0G9M9XPSX',affiliateUrl:'https://www.amazon.com/dp/B0G9M9XPSX?tag=goose-gifts-37-20'});
  f.head.version++;await f.publish();
  const response=await f.request(path+'?utm_medium=qa'),html=await response.text();
  assert.equal(response.status,200);
  assert.doesNotMatch(response.headers.get('X-Robots-Tag')??'',/noindex/);
  assert.match(html,/rel="canonical" href="https:\/\/stupid.gifts\/howies-picks"/);
  assert.match(html,/<title>Howie’s Picks: Gifts from Howie Mandel Does Stuff — Stupid Gifts<\/title>/);
  assert.match(html,/<meta name="description" content="[^"]*Trisha Paytas[^"]*Jeff Dunham/);
  assert.match(html,/href="\/gift-guides"/);
  for(const anchor of ['jeff-dunham','matan-even','trisha-paytas']){
    assert.ok(html.includes('href="#'+anchor+'"')&&html.includes('id="'+anchor+'"'));
  }
  assert.match(html,/youtube.com\/watch\?v=21-VRDdGxxM&amp;t=3188s/);
  const visible=html.replace(/<[^>]*>/g,'');
  for(const time of ['55:30','26:36','53:08'])assert.ok(visible.includes('on YouTube at '+time));
  assert.match(visible,/Arnold Schwarzenegger.*Howie offered Jeff Dunham’s puppet/);
  assert.match(html,/href="\/gifts\/offline-desk-toy-1"/);
  assert.match(html,/data-analytics-context="howies-picks:trisha-paytas"/);
  assert.match(html,/href="\/gifts\/offline-desk-toy-1" aria-label="Raw chicken vase"/);
  assert.match(html,/Inflatable girlfriend.*Not currently listed/s);
  assert.doesNotMatch(html,/href="\/gifts\/offline-desk-toy-2"/);
  const detail=async p=>(await f.request('/gifts/'+p.slug)).text();
  assert.match(await detail(f.products[0]),/href="\/howies-picks#trisha-paytas"/);
  assert.doesNotMatch(await detail(f.products[1]),/href="\/howies-picks#/);
  for(const route of ['/gift-guides','/howie'])assert.match(await(await f.request(route)).text(),/href="\/howies-picks"/);
  assert.match(await(await f.request('/robots.txt')).text(),/Allow: \/howies-picks\nDisallow: \/h\n/);
  assert.match(await(await f.request('/sitemap.xml')).text(),/https:\/\/stupid.gifts\/howies-picks<\/loc>/);
  assert.match((await f.request('/h')).headers.get('X-Robots-Tag'),/noindex/);
  const override={name:'/products/'+f.products[0].publicId,revision:1,payload_json:JSON.stringify({visibility:'unlisted'})};
  f.collections.push(override);f.head.version++;f.time.now+=6000;
  const later=await(await f.request(path)).text();
  assert.match(later,/Raw chicken vase.*Not currently listed/s);
  assert.doesNotMatch(later,/href="\/gifts\/offline-desk-toy-1"/);
  f.collections.pop();f.head.version++;f.time.now+=6000;
  assert.match(await(await f.request(path)).text(),/href="\/gifts\/offline-desk-toy-1"/);
});

test('Rick Glassman’s pick links both ways and shows the hour in the YouTube timestamp',async t=>{
  const f=await runtimeFixture(t),wig=f.products[1];
  Object.assign(wig,{id:'B09TFCMMLB',affiliateUrl:'https://www.amazon.com/dp/B09TFCMMLB?tag=goose-gifts-37-20'});
  f.head.version++;await f.publish();
  const html=await(await f.request('/howies-picks')).text();
  assert.match(html,/href="#rick-glassman">Rick Glassman/);
  const section=html.split('<section id="rick-glassman"')[1].split('</section>')[0];
  assert.match(section,/December 15, 2026/);
  assert.match(section,/href="\/gifts\/offline-desk-toy-2" aria-label="Black-and-brown dog wig"/);
  assert.match(section,/watch\?v=429tXvV-kQM&amp;t=3679s/);
  assert.match(section.replaceAll('<!-- -->',''),/Watch on YouTube at 1:01:19/);
  assert.match(await(await f.request('/gifts/'+wig.slug)).text(),/href="\/howies-picks#rick-glassman"/);
});

test('Matan shows a labeled alternative only while the actual pick is unlisted',async t=>{
  const f=await runtimeFixture(t);
  const [original,alternative]=f.products;
  for(const [p,id,title] of [[original,'B0DK82DBDG','Trixie'],[alternative,'B0CV82C5LS','Dorothy']]){
    Object.assign(p,{id,title,affiliateUrl:'https://www.amazon.com/dp/'+id+'?tag=goose-gifts-37-20'});
  }
  const hide=p=>({name:'/products/'+p.publicId,revision:1,payload_json:JSON.stringify({visibility:'unlisted'})});
  const episode=async()=>{
    f.head.version++;f.time.now+=6000;await f.publish();
    const html=await(await f.request('/howies-picks')).text();
    return html.split('<section id="matan-even"')[1].split('</section>')[0];
  };
  f.collections.push(hide(original));
  const fallback=await episode();
  assert.match(fallback,/href="\/gifts\/offline-desk-toy-2" aria-label="Alternative: Dorothy"/);
  assert.doesNotMatch(fallback,/offline-desk-toy-1"/);
  assert.doesNotMatch(await(await f.request('/gifts/'+alternative.slug)).text(),/howies-picks#matan-even/);
  f.collections.push(hide(alternative));
  assert.match(await episode(),/Inflatable girlfriend.*Not currently listed/s);
  f.collections.length=0;
  const restored=await episode();
  assert.match(restored,/href="\/gifts\/offline-desk-toy-1" aria-label="Inflatable girlfriend"/);
  assert.doesNotMatch(restored,/Alternative:|offline-desk-toy-2"/);
});

test('a curated guide resolves only available picks in editorial order and agrees with directory and sitemap',async t=>{
  const f=await runtimeFixture(t),path='/gift-guides/dirty-santa-gifts';
  const getGuide=async()=>{
    const response=await f.request(path),html=await response.text();
    assert.equal(response.status,200,html);
    const props=JSON.parse(html.match(/id="runtime-props" type="application\/json">([^<]+)</)[1]);
    return {response,html,products:props.products};
  };
  const inDirectory=async()=>(await(await f.request('/gift-guides')).text()).includes('href="'+path+'"');
  const inSitemap=async()=>(await(await f.request('/sitemap.xml')).text()).includes('https://stupid.gifts'+path+'</loc>');
  const empty=await getGuide();
  assert.equal(empty.response.headers.get('X-Robots-Tag'),'noindex, follow');
  assert.equal(await inDirectory(),false);assert.equal(await inSitemap(),false);

  const [crab,pickle,unrelated]=f.products;
  for(const [p,id,title] of [[crab,'B07VLBVQBP','Crab spoon rest'],[pickle,'B0CYKK1167','Fortune-telling pickle']]){
    Object.assign(p,{id,title,affiliateUrl:'https://www.amazon.com/dp/'+id+'?tag=goose-gifts-37-20'});
  }
  unrelated.title='Generic Dirty Santa gag';
  f.head.version++;await f.publish();f.time.now+=6000;
  const populated=await getGuide();
  assert.deepEqual(populated.products.map(p=>p.id),[pickle.id,crab.id]);
  assert.match(populated.html,/<em>Ask the pickle/);
  assert.match(populated.html,/<meta name="robots" content="index, follow"/);
  assert.equal((populated.html.match(/data-analytics-context="gift_guide:dirty-santa-gifts"/g)??[]).length,2);
  assert.equal(populated.response.headers.get('X-Robots-Tag'),null);
  assert.equal(await inDirectory(),true);assert.equal(await inSitemap(),true);
  const linkedGuides=async product=>{
    const html=await(await f.request('/gifts/'+product.slug)).text();
    const links=[...html.matchAll(/href="(\/gift-guides\/[^"]+)"/g)].map(m=>m[1]);
    assert.ok(links.length<=2);
    for(const link of links)assert.ok((await(await f.request(link)).text()).includes('href="/gifts/'+product.slug+'"'));
    return links;
  };
  assert.ok((await linkedGuides(pickle)).length>0);
  assert.ok(!(await linkedGuides(unrelated)).includes(path));

  f.collections.push({name:'/products/'+pickle.publicId,revision:1,payload_json:JSON.stringify({visibility:'unlisted'})});
  f.head.version++;f.time.now+=6000;
  const withoutPickle=await getGuide();
  assert.deepEqual(withoutPickle.products.map(p=>p.id),[crab.id]);
  assert.doesNotMatch(withoutPickle.html,/fortune-telling pickle|<em>Ask the pickle/i);
  f.collections.push({name:'/products/'+crab.publicId,revision:1,payload_json:JSON.stringify({visibility:'unlisted'})});
  f.head.version++;f.time.now+=6000;
  const unavailable=await getGuide();
  assert.deepEqual(unavailable.products,[]);
  assert.equal(unavailable.response.headers.get('X-Robots-Tag'),'noindex, follow');
  assert.equal(await inDirectory(),false);assert.equal(await inSitemap(),false);
});

test('short filming links keep each saved lineup separate and preserve query parameters',async t=>{
  const f=await runtimeFixture(t);
  assert.equal((await f.request('/h1')).status,404);
  for(const slot of [1,2]){
    const gift=f.products[slot];
    f.collections.push({name:'/collections/'+slot,revision:1,payload_json:JSON.stringify({ids:[gift.publicId]})});
    f.head.version++;f.time.now+=6000;
    const query='?q=dog%20bed&utm_medium=qa',path='/h/'+slot;
    const link=await f.request('/h'+slot+query);
    assert.equal(link.status,302);
    assert.equal(link.headers.get('Location'),path+query);
    const page=await f.request(path);
    assert.match(page.headers.get('X-Robots-Tag'),/noindex/);
    const props=JSON.parse((await page.text()).match(/id="runtime-props" type="application\/json">([^<]+)</)[1]);
    assert.equal(props.action,path);
    assert.deepEqual(props.products.map(p=>p.id),[gift.id]);
  }
});

test('new exact products and show order publish through data alone, preserving an archived lineup',async t=>{
  const f=await runtimeFixture(t),props=async path=>JSON.parse((await(await f.request(path)).text()).match(/id="runtime-props" type="application\/json">([^<]+)</)[1]);
  f.collections.push({name:'/collections/billy-ray',revision:1,payload_json:JSON.stringify({ids:[f.products[1].publicId,f.products[0].publicId]})});
  f.head.version++;f.time.now+=6000;
  const archived=await props('/h/billy-ray'),before=await(await f.request('/.well-known/catalog-release.json')).json();
  const additions=['B01DVUSR1Y','B0DK82DBDG'].map((id,i)=>({...f.products[0],id,publicId:uuid(100+i),slug:'new-exact-gift-'+i,
    title:'New exact gift '+i,description:'A current supplier-backed description '+i+'.',affiliateUrl:`https://www.amazon.com/dp/${id}?tag=goose-gifts-37-20`}));
  f.data.snapshot.products.push(...additions);f.data.productOrder.push(...additions.map(p=>p.publicId));
  f.data.snapshot.catalogRevision='two-product-admission';f.data.releaseId='accepted-two-products';await f.publish();
  f.collections.push({name:'/collections/matan',revision:1,payload_json:JSON.stringify({ids:[...additions.map(p=>p.publicId),f.products[2].publicId]})});
  f.collections[1].revision++;f.collections[1].payload_json=JSON.stringify({name:'matan'});f.head.version++;f.time.now+=6000;
  for(const route of ['/h','/h/matan']){
    const page=await props(route);assert.deepEqual(page.products.map(p=>p.id),[...additions.map(p=>p.id),f.products[2].id]);
    assert.equal(Object.hasOwn(page,'showPreviews'),false);
  }
  assert.deepEqual((await props('/h/billy-ray')).products,archived.products);
  for(const p of additions){const detail=await f.request('/gifts/'+p.slug),html=await detail.text();
    assert.equal(detail.status,200);assert.ok(html.includes(p.title));assert.ok(html.includes(p.description));assert.ok(html.includes(p.affiliateUrl));}
  const cards=await(await f.request('/api/catalog-gifts?ids='+additions.map(p=>p.publicId).join(',')+'&view=cards')).json();
  assert.deepEqual(cards.products.map(p=>p.id),additions.map(p=>p.id));
  const after=await(await f.request('/.well-known/catalog-release.json')).json();
  assert.equal(after.code_sha,before.code_sha);assert.equal(after.release_id,before.release_id);assert.equal(after.catalog_revision,'two-product-admission');
  assert.equal((await f.request('/api/show-preview')).status,404);
});
test('one runtime correction reaches cards, detail, real keyword search and shows; unlisting hides shopping without deleting URLs',async t=>{
  const f=await runtimeFixture(t),p=f.products[0];
  f.collections.push({name:'/products/'+p.publicId,revision:1,payload_json:JSON.stringify({title:'Corrected pineapple handset',description:'A wired retro handset.'})});
  const detail=await(await f.request('/gifts/'+p.slug)).text();assert.match(detail,/Corrected pineapple handset/);assert.match(detail,/A wired retro handset/);
  assert.doesNotMatch(detail,/A cleared offline desk toy description 1\./);
  assert.equal(f.lookups.some(key=>key.includes('/public-related/')),false,'An edited gift cannot use saved neighbors');
  const cards=await(await f.request('/api/catalog-gifts?ids='+p.publicId+'&view=cards')).json();assert.equal(cards.products[0].title,'Corrected pineapple handset');
  const search=await(await f.request('/api/search-products?q=pineapple')).json();assert.ok(JSON.stringify(search).includes('Corrected pineapple handset'));
  assert.match(await(await f.request('/h')).text(),/Corrected pineapple handset/);
  f.collections.at(-1).revision=2;f.collections.at(-1).payload_json=JSON.stringify({visibility:'unlisted'});f.head.version++;f.time.now+=6000;
  const held=await f.request('/gifts/'+p.slug);assert.equal(held.status,200);assert.doesNotMatch(await held.text(),/Check price on/);
  assert.doesNotMatch(await(await f.request('/sitemap.xml')).text(),new RegExp('/gifts/'+p.slug+'<'));
  assert.doesNotMatch(await(await f.request('/h')).text(),/Corrected pineapple handset/);
  assert.equal(f.data.snapshot.products.length,60,'Source catalog is not modified');
});

test('related gifts refill from eligible matches after an unlisting',async t=>{
  const f=await runtimeFixture(t),path='/gifts/'+f.products[0].slug;
  const suggestions=async()=>{
    const html=await (await f.request(path)).text();
    return JSON.parse(html.match(/id="runtime-props" type="application\/json">([^<]+)</)[1]).related.map(p=>p.publicId);
  };
  const before=await suggestions();
  assert.equal(before.length,3);
  f.collections.push({name:'/products/'+before[0],revision:1,payload_json:JSON.stringify({visibility:'unlisted'})});
  f.head.version++;f.time.now+=6000;
  const after=await suggestions();
  assert.equal(new Set(after).size,3);
  assert.ok(!after.includes(before[0]));
  assert.ok(!after.includes(f.products[0].publicId));
});

test('runtime assets only read accepted digest-bound public keys and fail closed on expiry/corruption',async t=>{
  const f=await runtimeFixture(t),bytes=new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>'),sha256=await runtimeDigest(bytes),asset={sha256,eligibleUntil:null,contentType:'image/svg+xml'};
  f.data.assets['/images/owned.svg']=asset;f.objects.set(runtimeAssetKey(asset),bytes);await f.publish();
  let response=await f.request('/images/owned.svg');assert.equal(response.status,200);assert.equal(response.headers.get('Content-Type'),'image/svg+xml');
  assert.ok(f.lookups.includes('catalog-v1/public-assets/'+sha256));assert.match(response.headers.get('Cache-Control'),/max-age=300/);
  f.objects.set(runtimeAssetKey(asset),new TextEncoder().encode('corrupt'));
  assert.equal((await f.request('/images/owned.svg')).status,503);
  assert.equal((await f.request('/catalog-v1/private/operator.json')).status,404);assert.ok(f.lookups.every(key=>key.startsWith('catalog-v1/public-')));
  const expired={...asset,eligibleUntil:new Date(f.time.now-1).toISOString()};f.data.assets['/images/expired.svg']=expired;
  // A new app instance consumes the same accepted data, not a compiled snapshot.
  await f.publish();const next=await buildRuntimeApp({codeSha:'b'.repeat(40),releaseId:'runtime-next',outdir:path.join(f.directory,'next')});
  const app=(await import(pathToFileURL(next.entryPath).href)).default;
  assert.equal((await app.fetch(new Request('https://stupid.gifts/images/expired.svg'),f.env)).status,404);
  const identity=await (await app.fetch(new Request('https://stupid.gifts/.well-known/catalog-release.json'),f.env)).json();
  assert.equal(identity.code_sha,'b'.repeat(40));assert.equal(identity.catalog_revision,f.data.snapshot.catalogRevision);
});

test('same app consumes new accepted catalog and collection revisions without rebuilding code or fetching suppliers',async t=>{
  const f=await runtimeFixture(t);assert.equal((await f.request('/')).status,200);
  f.data.snapshot.products[0].title='A newly accepted offline title';f.data.releaseId='accepted-offline-next';f.head.version++;await f.publish();f.time.now+=6000;
  const detail=await (await f.request('/gifts/'+f.products[0].slug)).text();assert.match(detail,/A newly accepted offline title/);
  f.collections[0].revision++;f.collections[0].payload_json=JSON.stringify({ids:[f.products[2].publicId]});f.head.version++;f.time.now+=6000;
  const show=await (await f.request('/h')).text();assert.match(show,/Offline desk toy 3/);assert.doesNotMatch(show,/Offline desk toy 2</);
  const identity=await (await f.request('/.well-known/catalog-release.json')).json();assert.equal(identity.code_sha,source);assert.equal(identity.release_id,'runtime-offline');
  const head=await (await f.request('/.well-known/runtime-catalog.json')).json();assert.equal(head.catalogReleaseId,'accepted-offline-next');
  assert.ok(f.lookups.every(key=>key.startsWith('catalog-v1/public-')));
});

test('finite photos retain exact deadlines, never enter evergreen SSR, and disappear without removing cleared gifts',async t=>{
  const f=await runtimeFixture(t),base=f.data.snapshot.products[0],expiresAt=new Date(f.time.now+10000).toISOString(),
    overlay={...base,imageUrl:'https://m.media-amazon.com/images/I/OFFLINE-NOT-FETCHED.jpg',eligibleUntil:expiresAt,persistent:base},
    bytes=new TextEncoder().encode(JSON.stringify([overlay])+'\n'),sha256=await runtimeDigest(bytes);
  f.data.overlays=[{sha256,expiresAt}];f.objects.set(`catalog-v1/public-overlays/${Date.parse(expiresAt)}/${sha256}.json`,bytes);await f.publish();
  const html=await (await f.request('/')).text();assert.doesNotMatch(html,/OFFLINE-NOT-FETCHED/);
  const props=JSON.parse(html.match(/id="runtime-props" type="application\/json">([^<]+)</)[1]);assert.ok(props.photoIndex);
  const index=await (await f.request(props.photoIndex)).json(),entry=index.products[base.id];assert.equal(entry.eligibleUntil,expiresAt);
  const detail=await (await f.request('/gifts/'+base.slug)).text();
  const detailProps=JSON.parse(detail.match(/id="runtime-props" type="application\/json">([^<]+)</)[1]);
  assert.deepEqual(detailProps.initialPhotoIndex.products[base.id],entry);
  assert.equal(detailProps.initialPhotoIndex.version,index.version);
  assert.ok(Object.keys(detailProps.initialPhotoIndex.products).length<=24);
  assert.doesNotMatch(JSON.stringify(detailProps.initialPhotoIndex),/https:|imageUrl|OFFLINE-NOT-FETCHED/);
  const shardPath=props.photoIndex.replace('photos.json','photos-'+entry.shard+'.json'),photo=await (await f.request(shardPath)).json();
  assert.equal(photo.images[base.id].imageUrl,overlay.imageUrl);assert.equal(photo.eligibleUntil,expiresAt);
  f.time.now=Date.parse(expiresAt)+1;
  assert.equal((await f.request(shardPath)).status,404);
  const fresh=await (await f.request('/gifts/'+base.slug)).text();assert.match(fresh,/A cleared offline desk toy description 1/);assert.doesNotMatch(fresh,/OFFLINE-NOT-FETCHED/);
});

test('saved show requests deliver only the opening row’s valid photo URLs, without leaking them into other pages',async t=>{
  const f=await runtimeFixture(t),picks=f.products.slice(0,5),expiresAt=new Date(f.time.now+10000).toISOString();
  const imageUrl=n=>'https://m.media-amazon.com/images/I/OFFLINE-SHOW-'+n+'.jpg';
  for(const n of [2,4])picks[n].imageUrl=imageUrl(n);
  const overlays=[0,1,3].map(n=>({...picks[n],imageUrl:imageUrl(n),eligibleUntil:expiresAt,persistent:picks[n]}));
  const bytes=new TextEncoder().encode(JSON.stringify(overlays)+'\n'),sha256=await runtimeDigest(bytes);
  f.data.overlays=[{sha256,expiresAt}];f.objects.set(`catalog-v1/public-overlays/${Date.parse(expiresAt)}/${sha256}.json`,bytes);
  f.collections[0].payload_json=JSON.stringify({ids:picks.map(p=>p.publicId)});await f.publish();
  const fromHtml=html=>JSON.parse(html.match(/id="runtime-props" type="application\/json">([^<]+)</)[1]);
  for(const route of ['/h?utm_medium=qa','/h/saved-offline']){
    const response=await f.request(route),html=await response.text(),props=fromHtml(html);
    assert.equal(response.headers.get('Cache-Control'),'no-store');
    assert.deepEqual(props.initialShowPhotos,Object.fromEntries(overlays.slice(0,2).map(p=>[p.id,{imageUrl:p.imageUrl,eligibleUntil:expiresAt}])));
    assert.deepEqual(props.products.map(p=>p.id),picks.map(p=>p.id));
    assert.equal(props.products[0].imageUrl,'/images/gift-placeholder.svg');
    const images=[...html.matchAll(/<img[^>]+>/g)].map(match=>match[0]);
    assert.equal(images.length,4);
    assert.ok(images.slice(0,3).every((tag,i)=>tag.includes(imageUrl(i))&&tag.includes('fetchPriority="high"')));
    assert.ok(images[3].includes('loading="lazy"'));
    assert.ok(!html.includes(imageUrl(3)));
  }
  for(const route of ['/','/gifts/'+picks[0].slug,'/h?ids='+picks[0].publicId,'/h?q=puppet']){
    const html=await (await f.request(route)).text();
    assert.equal(fromHtml(html).initialShowPhotos,undefined);
    assert.ok(!html.includes(imageUrl(0)),route);
  }
  f.time.now=Date.parse(expiresAt);
  const fresh=await (await f.request('/h')).text(),props=fromHtml(fresh);
  assert.equal(props.initialShowPhotos,undefined);
  assert.ok(!fresh.includes(imageUrl(0)));
  assert.deepEqual(props.products.map(p=>p.id),picks.map(p=>p.id));
});

test('homepage backfills only expired photo slots, without changing the edition, show or browse membership',async t=>{
  const f=await runtimeFixture(t),[anchor]=f.products;
  for(const p of f.products.slice(1))p.imageUrl='/images/offline.jpg';
  const ids=f.products.map(p=>p.id),edition={schemaVersion:1,day:'2026-11-13',anchors:ids.slice(0,6),rotation:ids.slice(6,24)};
  f.data.homepage=edition;
  const savePhoto=async()=>{
    const expiresAt=new Date(f.time.now+10000).toISOString();
    const overlay={...anchor,imageUrl:'https://m.media-amazon.com/images/I/OFFLINE.jpg',eligibleUntil:expiresAt,persistent:anchor};
    const bytes=new TextEncoder().encode(JSON.stringify([overlay])+'\n'),sha256=await runtimeDigest(bytes);
    f.data.overlays=[{sha256,expiresAt}];f.objects.set(`catalog-v1/public-overlays/${Date.parse(expiresAt)}/${sha256}.json`,bytes);
    await f.publish();return Date.parse(expiresAt);
  };
  const props=async(path)=>JSON.parse((await (await f.request(path)).text()).match(/id="runtime-props" type="application\/json">([^<]+)</)[1]);
  const expiry=await savePhoto(),before=await props('/');assert.equal(before.cards[0].id,anchor.id);
  f.time.now=expiry;
  const after=await props('/');assert.ok(!ids.slice(0,24).includes(after.cards[0].id));
  assert.deepEqual(after.cards.slice(1).map(p=>p.id),before.cards.slice(1).map(p=>p.id));
  const all=[...after.cards];let next=after.next;
  while(next){const shard=await (await f.request(next)).json();all.push(...shard.products);next=shard.next;}
  assert.deepEqual(all.map(p=>p.id).sort(),[...ids].sort());
  assert.equal((await props('/gifts/'+anchor.slug)).products[0].id,anchor.id);
  assert.ok((await props('/h')).products.some(p=>p.id===anchor.id));
  await savePhoto();f.time.now+=5001; // Allow the normal runtime head poll.
  assert.equal((await props('/')).cards[0].id,anchor.id);
});

test('runtime repaired-copy exclusion also rejects legacy provider-metadata fallback, without relabeling native vectors',async t=>{
  const f=await runtimeFixture(t),p=f.products[0],other=f.products[1];
  async function entry(product,recipe){const value={publicId:product.publicId,productId:product.id,publicFieldsSha256:await semanticHash(canonicalJson(semanticPublicFields(product,recipe))),
    inputSha256:'1'.repeat(64),originalNativeSha256:'2'.repeat(64),derivedNativeSha256:'3'.repeat(64),receiptSha256:'4'.repeat(64),sourceFactsHash:'5'.repeat(64),...(recipe?{inputRecipe:recipe}:{})};
    return{...value,vectorId:await semanticVectorIdentity(value)};}
  const legacy=await entry(p),catalog={schemaVersion:1,indexName:'offline-derived',profile:DERIVED_SEARCH_PROFILE,entries:[await entry(other)]},
    match=value=>({id:value.vectorId,score:.9,metadata:semanticVectorMetadata(value)});
  assert.equal((await createDerivedSemanticSearch(f.data.snapshot,catalog).resolve([match(legacy)])).length,1);
  assert.equal((await createDerivedSemanticSearch(f.data.snapshot,catalog,[p.publicId]).resolve([match(legacy)])).length,0);
  const current=await entry(p,'canonical-short-description-v2');
  assert.equal((await createDerivedSemanticSearch(f.data.snapshot,catalog,[p.publicId]).resolve([match(current)])).length,1);
  const display=structuredClone(f.data.snapshot);display.products[0].title='Approved clearer display title';
  const originalFields={[p.publicId]:legacy.publicFieldsSha256};
  assert.equal((await createDerivedSemanticSearch(display,catalog).resolve([match(legacy)])).length,0);
  const preserved=await createDerivedSemanticSearch(display,catalog,[],originalFields).resolve([match(legacy)]);
  assert.equal(preserved.length,1);assert.equal(preserved[0].product.title,'Approved clearer display title');
  assert.equal((await createDerivedSemanticSearch(display,catalog,[p.publicId],originalFields).resolve([match(legacy)])).length,0);
  assert.equal((await createDerivedSemanticSearch(display,catalog,[],originalFields).resolve([match(current)])).length,0);
  assert.equal((await createDerivedSemanticSearch(display,catalog,[],originalFields).resolve([match(await entry(display.products[0],'canonical-short-description-v2'))])).length,1);
});

test('canonical search bypasses page preparation and never reuses results across staff edits',async t=>{
  const {createRuntimeSite}=await import('../workers/site/runtime-site.tsx');
  const f=await runtimeFixture(t);
  const data={...f.data,get assets(){throw Error('search must not build page routes');}};
  let view={data,head:{version:1,catalogRevision:data.snapshot.catalogRevision},collections:{}};
  const app=createRuntimeSite({codeSha:source,releaseId:'fixture',manifestSha256:'b'.repeat(64),
    clientPath:'/app/client.js',cssPath:'/app/client.css',readView:async()=>view});
  const url='https://stupid.gifts/api/search-products?q=desk';
  const search=async()=>{
    const res=await app.fetch(new Request(url),f.env);
    assert.equal(res.status,200);
    assert.equal(res.headers.get('X-Catalog-Revision'),view.head.catalogRevision);
    return (await res.json()).results;
  };
  const first=await search();assert.ok(first.length);assert.deepEqual(await search(),first);
  const products=data.snapshot.products.filter(p=>p.id!==first[0].id);
  view={...view,head:{...view.head,version:2},data:{...f.data,snapshot:{...data.snapshot,products}}};
  assert.ok((await search()).every(p=>p.id!==first[0].id));
  assert.equal((await app.fetch(new Request(url,{method:'POST'}),f.env)).status,405);
});

test('actual workerd survives a cold search ending early, then serves search, SSR and feed shards',async t=>{
  const f=await runtimeFixture(t),mf=new Miniflare(convertV4MiniflareOptions({
    // End the first request context while its catalog read is outstanding.
    // A Node mock cannot reproduce workerd abandoning a request-owned promise.
    modules:[{type:'ESModule',path:'caller.mjs',contents:`
      import site from './site.mjs';
      export default {fetch(request,env,ctx){
        const result=site.fetch(request,env,ctx);
        if(request.headers.has('X-End-Early'))return new Response(null,{status:204});
        return result;
      }};`},{type:'ESModule',path:'site.mjs',contents:await fs.readFile(f.output.entryPath,'utf8')}],
    compatibilityDate:'2026-10-19',
    bindings:{ENVIRONMENT:'production',RUNTIME_CATALOG_ENABLED:'true'},d1Databases:{DB:'runtime-offline-db'},r2Buckets:['CATALOG_DATA']}));
  t.after(()=>mf.dispose());
  const db=await mf.getD1Database('DB'),bucket=await mf.getR2Bucket('CATALOG_DATA');
  await db.exec(`CREATE TABLE catalog_runtime_publications(release_id TEXT PRIMARY KEY,catalog_revision TEXT,data_sha256 TEXT,source_snapshot_sha256 TEXT,public_snapshot_sha256 TEXT);
    CREATE TABLE catalog_runtime_head(singleton INTEGER,release_id TEXT,version INTEGER,enabled INTEGER);
    CREATE TABLE catalog_runtime_collections(name TEXT,revision INTEGER,payload_json TEXT);`);
  await db.batch([db.prepare('INSERT INTO catalog_runtime_publications VALUES(?,?,?,?,?)').bind(f.head.release_id,f.head.catalog_revision,f.head.data_sha256,f.head.source_snapshot_sha256,f.head.public_snapshot_sha256),
    db.prepare('INSERT INTO catalog_runtime_head VALUES(1,?,1,1)').bind(f.head.release_id),
    ...f.collections.map(c=>db.prepare('INSERT INTO catalog_runtime_collections VALUES(?,?,?)').bind(c.name,c.revision,c.payload_json))]);
  for(const [key,bytes]of f.objects)await bucket.put(key,bytes);
  const search='https://stupid.gifts/api/search-products?q=desk';
  assert.equal((await mf.dispatchFetch(search,{headers:{'X-End-Early':'1'}})).status,204);
  const retry=await mf.dispatchFetch(search),result=await retry.json();
  assert.equal(retry.status,200,JSON.stringify(result.error));
  assert.ok(result.results.length>0);
  const response=await mf.dispatchFetch('https://stupid.gifts/'),html=await response.text();assert.equal(response.status,200,html);
  assert.equal((html.match(/data-analytics-card=""/g)??[]).length,24);
  const props=JSON.parse(html.match(/id="runtime-props" type="application\/json">([^<]+)</)[1]);
  const shard=await (await mf.dispatchFetch('https://stupid.gifts'+props.next)).json();assert.equal(shard.products.length,24);
  assert.equal((await mf.dispatchFetch('https://stupid.gifts/api/content-admin')).status,404);
});

test('staff photo editor uploads and restores via real Worker, D1 and private R2 without changing the source catalog',async t=>{
  const f=await runtimeFixture(t),issuer='https://test-photo-editor.cloudflareaccess.com',audience='b'.repeat(64);
  const keys=await generateKeyPair('RS256'),jwk={...await exportJWK(keys.publicKey),kid:'photo-fixture',alg:'RS256'};
  const jwt=await new SignJWT({type:'app',email:'staff@example.invalid'}).setProtectedHeader({alg:'RS256',kid:jwk.kid})
    .setIssuer(issuer).setAudience(audience).setSubject('staff-fixture').setIssuedAt().setExpirationTime('1h').sign(keys.privateKey);
  const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:await fs.readFile(f.output.entryPath,'utf8'),compatibilityDate:'2026-10-19',
    bindings:{ENVIRONMENT:'production',RUNTIME_CATALOG_ENABLED:'true',CONTENT_ADMIN_ENABLED:'true',
      CONTENT_ADMIN_TEAM_DOMAIN:issuer,CONTENT_ADMIN_AUD:audience,CONTENT_ADMIN_STAFF_EMAILS:'staff@example.invalid'},
    outboundService:request=>{assert.equal(request.url,issuer+'/cdn-cgi/access/certs');return Response.json({keys:[jwk]});},
    d1Databases:{DB:'photo-offline-db'},r2Buckets:['CATALOG_DATA','PRODUCT_MEDIA']}));
  t.after(()=>mf.dispose());
  const db=await mf.getD1Database('DB'),catalog=await mf.getR2Bucket('CATALOG_DATA'),media=await mf.getR2Bucket('PRODUCT_MEDIA');
  const schema=await fs.readFile(new URL('../migrations/d1/0018_content_admin_requests.sql',import.meta.url),'utf8');
  await db.prepare(schema.slice(schema.indexOf('CREATE TABLE'),schema.indexOf('CREATE TRIGGER'))).run();
  await db.exec(`CREATE TABLE catalog_runtime_publications(release_id TEXT PRIMARY KEY,catalog_revision TEXT,data_sha256 TEXT,source_snapshot_sha256 TEXT,public_snapshot_sha256 TEXT);
    CREATE TABLE catalog_runtime_head(singleton INTEGER,release_id TEXT,version INTEGER,enabled INTEGER);
    CREATE TABLE catalog_runtime_collections(name TEXT,revision INTEGER,request_id TEXT,payload_json TEXT);
    CREATE TABLE content_admin_results(request_id TEXT PRIMARY KEY,state TEXT,result_json TEXT,created_at TEXT);`);
  const head=f.head;
  await db.batch([db.prepare('INSERT INTO catalog_runtime_publications VALUES(?,?,?,?,?)').bind(head.release_id,head.catalog_revision,head.data_sha256,head.source_snapshot_sha256,head.public_snapshot_sha256),
    db.prepare('INSERT INTO catalog_runtime_head VALUES(1,?,1,1)').bind(head.release_id)]);
  for(const [key,bytes]of f.objects)await catalog.put(key,bytes);
  const gift=f.products[0],origin='https://stupid.gifts',editor='/api/content-admin/photos',detail='/gifts/'+gift.slug;
  const call=(path,options)=>mf.dispatchFetch(origin+path,{redirect:'manual',...options});
  const headers={'Cf-Access-Jwt-Assertion':jwt},writeHeaders={...headers,Origin:origin};
  const find=()=>call(editor+'?gift='+encodeURIComponent(origin+detail),{headers});
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/3iQAAAAASUVORK5CYII=','base64');
  const hash=await runtimeDigest(png),replacement='/images/product-media/'+gift.publicId+'/'+hash+'.png';
  const postForm=async(path,body,headers)=>{
    const request=new Request(origin+path,{method:'POST',headers,body});
    return call(path,{method:'POST',headers:Object.fromEntries(request.headers),body:await request.arrayBuffer()});
  };
  const submit=async(id,revision,action='upload',file=png,type='image/png',extra={},h=writeHeaders)=>{
    const form=new FormData();
    for(const [key,value]of Object.entries({publicId:gift.publicId,catalogRevision:head.catalog_revision,expectedRevision:String(revision),requestId:id,action,...extra}))
      form.set(key,value);
    if(action==='upload')form.set('image',new Blob([file],{type}),'test.png');
    return postForm(editor,form,h);
  };
  assert.equal((await call(editor)).status,403);
  assert.equal((await call(replacement)).status,404);
  const original=await(await find()).text();assert.match(original,/Use this photo/);assert.doesNotMatch(original,/Restore catalog photo/);
  assert.doesNotMatch(original,/type="checkbox"|name="rights"/);
  assert.equal((await submit(uuid(300),0,'upload',png,'image/png',{}, {...headers,Origin:'https://other.example.invalid'})).status,403);
  assert.equal((await submit(uuid(301),0,'upload',Buffer.from('<svg></svg>'))).status,415);
  const oversized=await submit(uuid(302),0,'upload',Buffer.alloc(2*1024*1024+1));assert.equal(oversized.status,413,await oversized.text());
  assert.equal((await submit(uuid(304),0,'upload',png,'image/png',{publicId:uuid(999)})).status,404);
  assert.equal((await media.list()).objects.length,0);
  const saved=await submit(uuid(305),0);assert.equal(saved.status,303,await saved.text());
  assert.equal(saved.headers.get('location'),editor+'?gift='+gift.slug+'&saved=1');
  assert.equal((await db.prepare('SELECT reason FROM content_admin_requests WHERE request_id=?').bind(uuid(305)).first()).reason,'Staff uploaded a product photo');
  assert.equal((await submit(uuid(305),0)).status,303,'exact form retry is idempotent');
  assert.equal((await submit(uuid(306),0)).status,409,'a stale photo form must not overwrite the newer edit');
  assert.equal((await media.list()).objects.length,1);
  assert.equal((await db.prepare('SELECT version FROM catalog_runtime_head').first()).version,2);
  await new Promise(resolve=>setTimeout(resolve,5100));
  assert.match(await(await find()).text(),/Restore catalog photo/);
  assert.match(await(await call(detail)).text(),new RegExp(replacement));
  const served=await call(replacement);assert.equal(served.status,200);assert.equal(served.headers.get('content-type'),'image/png');
  assert.deepEqual(Buffer.from(await served.arrayBuffer()),png);
  assert.equal((await call(replacement,{method:'HEAD'})).headers.get('Content-Length'),String(png.length));
  assert.equal((await call(replacement.replace(gift.publicId,f.products[1].publicId))).status,404);
  const after=await(await call('/.well-known/runtime-catalog.json')).json();assert.equal(after.dataSha256,head.data_sha256);
  const edit=await call('/api/content-admin/products/'+gift.publicId,{method:'PUT',headers:{...writeHeaders,'Content-Type':'application/json','Idempotency-Key':uuid(307)},
    body:JSON.stringify({catalogRevision:head.catalog_revision,expectedRevision:1,payload:{title:'Corrected photo fixture title'},reason:'Offline test'})});
  assert.equal(edit.status,200,await edit.text());
  const persisted=await db.prepare('SELECT payload_json FROM catalog_runtime_collections WHERE revision=2').first();
  assert.equal(JSON.parse(persisted.payload_json).photo.sha256,hash,'ordinary edits preserve a photo override');
  const restored=await submit(uuid(308),2,'restore');assert.equal(restored.status,303,await restored.text());
  await new Promise(resolve=>setTimeout(resolve,5100));
  assert.equal((await call(replacement)).status,404);
  const html=await(await call(detail)).text();assert.doesNotMatch(html,new RegExp(replacement));assert.match(html,/Corrected photo fixture title/);
  assert.equal((await media.list()).objects.length,1,'previous bytes remain private; do not erase audit history');
  for(let i=0;i<2;i++)assert.equal((await submit(uuid(309),3,'upload',png,'image/png',{rights:'yes'})).status,303,'legacy form and its exact retry still work');

  // Same authenticated endpoint, with an image instead of an Amazon lookup.
  await db.exec("CREATE TABLE products(id TEXT PRIMARY KEY,public_id TEXT); INSERT INTO products VALUES('B000000099','held-99');");
  const asin='B000000777',manual={listingUrl:'https://www.amazon.com/dp/'+asin,inStockAt:new Date(Date.now()-1000).toISOString(),
    title:'Crab tape dispenser',description:'A red crab holds a roll of tape between its claws.',
    photoSource:'Seller attachment',photoPermission:'Fixture seller approved hosting by email.'};
  const admit=(overrides={},id=asin,h={},key=uuid(310),file=png)=>{
    const body=new FormData();
    body.set('request',JSON.stringify({catalogRevision:head.catalog_revision,expectedRevision:0,reason:'Staff reviewed listing and copy',
      payload:{asin:id,manual:{...manual,listingUrl:'https://www.amazon.com/dp/'+id,...overrides}}}));
    body.set('image',new Blob([file],{type:'image/png'}),'crab.png');
    return postForm('/api/content-admin/admissions',body,{...writeHeaders,'Idempotency-Key':key,...h});
  };
  assert.equal((await admit({},asin,{'Cf-Access-Jwt-Assertion':'invalid'})).status,403);
  assert.equal((await admit({},asin,{Origin:'https://other.example.invalid'})).status,403);
  for(const bad of [{photoSource:' '},{photoPermission:''},{inStockAt:'2020-01-01T00:00:00Z'},{inStockAt:'2099-01-01T00:00:00Z'},
    {listingUrl:'https://www.amazon.com/dp/B000000001'},{description:'Truncated…'},{commission:99}]){
    assert.equal((await admit(bad)).status,400);
  }
  assert.equal((await admit({},'B000000099')).status,409);
  assert.equal((await admit({},asin,{},uuid(310),Buffer.from('not an image'))).status,415);
  assert.equal((await media.list()).objects.length,1);
  const queued=await admit();assert.equal(queued.status,202,await queued.text());
  assert.equal((await admit()).status,202);
  assert.equal((await admit({title:'Different title'})).status,409);
  assert.equal((await admit({},asin,{},uuid(311))).status,409);
  const row=await db.prepare('SELECT payload_json FROM content_admin_requests WHERE action=?').bind('admit').first();
  assert.deepEqual(JSON.parse(row.payload_json),{asin,manual,photo:{sha256:hash,format:'png',bytes:png.length}});
  assert.equal((await media.get(asin+'/'+hash+'.png')).size,png.length);
  assert.equal((await call('/images/product-media/'+asin+'/'+hash+'.png')).status,404,'queued photos stay private');
});

test('runtime failures log only bounded machine codes, never bucket errors, SQL, queries or private body text',async t=>{
  const f=await runtimeFixture(t),previous=console.error,logs=[];
  console.error=value=>logs.push(value);
  try{
    f.env.CATALOG_DATA.get=async()=>{throw Error('PRIVATE_SQL_OR_BUCKET_BODY token=secret');};
    const failed=await f.request('/?q=PRIVATE_SEARCH');assert.equal(failed.status,503);
    assert.deepEqual(JSON.parse(logs[0]),{state:'runtime_site_error',errorCode:'runtime_site_unavailable'});
    f.env.RUNTIME_CATALOG_ENABLED='false';
    assert.equal((await f.request('/')).status,503);
    assert.deepEqual(JSON.parse(logs[1]),{state:'runtime_site_error',errorCode:'runtime_catalog_unavailable'});
    assert.doesNotMatch(logs.join(''),/PRIVATE|secret|token|SELECT/);
  }finally{console.error=previous;}
});


test('robots policy requires no catalog even when storage fails and still respects host and staging auth',async t=>{
  const f=await runtimeFixture(t);
  let reads=0;
  f.env.DB.prepare=f.env.CATALOG_DATA.get=()=>{reads++;throw Error('offline');};
  const robots=await f.request('/robots.txt');
  assert.equal(robots.status,200);
  assert.equal(robots.headers.get('Cache-Control'),'public, max-age=300');
  assert.equal(await robots.text(),'User-agent: *\nAllow: /\nAllow: /howies-picks\nDisallow: /h\nDisallow: /api/\nSitemap: https://stupid.gifts/sitemap.xml\n');
  const head=await f.request('/robots.txt',{method:'HEAD'});
  assert.equal(head.status,200);assert.equal(head.body,null);
  assert.equal((await f.request('/robots.txt',{method:'POST'})).status,405);
  const alias=await f.worker.fetch(new Request('https://www.stupid.gifts/robots.txt?utm_medium=qa'),f.env);
  assert.equal(alias.status,308);
  assert.equal(alias.headers.get('Location'),'https://stupid.gifts/robots.txt?utm_medium=qa');
  assert.equal((await f.worker.fetch(new Request('https://example.invalid/robots.txt'),f.env)).status,404);
  f.env.ENVIRONMENT='staging';f.env.STAGING_AUTH_SECRET='offline-test-secret';
  assert.equal((await f.request('/robots.txt')).status,401);
  assert.equal(reads,0);
});

test('homepage prioritizes only its first three photos in server HTML', async t => {
  const f=await runtimeFixture(t);
  for(const p of f.data.snapshot.products)p.imageUrl='https://m.media-amazon.com/images/I/OFFLINE-NOT-FETCHED.jpg';
  await f.publish();
  const html=await(await f.request('/')).text();
  const images=[...html.matchAll(/<img[^>]+>/g)].map(m=>m[0]);
  assert.equal(images.length,24);
  assert.equal(images.filter(tag=>tag.includes('loading="eager"')).length,3);
  assert.equal(images.filter(tag=>tag.includes('fetchPriority="high"')).length,3);
  assert.ok(images.slice(3).every(tag=>tag.includes('loading="lazy"')));
});


test('versioned photo cache avoids catalog reads, is bounded by original expiry, and ignores non-photo routes',async t=>{
  const old=globalThis.caches,stored=new Map();let matches=0,puts=0;
  globalThis.caches={default:{async match(request){matches++;return stored.get(request.url)?.clone();},async put(request,response){puts++;stored.set(request.url,response.clone());}}};
  t.after(()=>{globalThis.caches=old;});
  const f=await runtimeFixture(t),base=f.products[0],expiresAt=new Date(f.time.now+10000).toISOString();
  const overlay={...base,imageUrl:'https://m.media-amazon.com/images/I/OFFLINE-CACHED.jpg',eligibleUntil:expiresAt,persistent:base};
  const bytes=new TextEncoder().encode(JSON.stringify([overlay])+'\n'),sha256=await runtimeDigest(bytes);
  f.data.overlays=[{sha256,expiresAt}];f.objects.set(`catalog-v1/public-overlays/${Date.parse(expiresAt)}/${sha256}.json`,bytes);await f.publish();
  const html=await(await f.request('/gifts/'+base.slug)).text(),props=JSON.parse(html.match(/id="runtime-props" type="application\/json">([^<]+)</)[1]);
  assert.equal(matches,0);
  await f.request(props.photoIndex);assert.equal(matches,0);
  const shard=props.photoIndex.replace('photos.json','photos-'+props.initialPhotoIndex.products[base.id].shard+'.json');
  const first=await f.request(shard);assert.equal(first.headers.get('X-Photo-Cache'),'MISS');assert.equal(puts,1);
  assert.ok(Number(first.headers.get('X-Photo-Cache-Until'))<=Date.parse(expiresAt));
  const original=f.env.DB.prepare;f.env.DB.prepare=()=>{throw Error('Cache hit must not read catalog');};
  const hit=await f.request(shard);assert.equal(hit.status,200);assert.equal(hit.headers.get('X-Photo-Cache'),'HIT');
  assert.deepEqual(await hit.json(),await first.json());assert.equal(puts,1);
  f.env.DB.prepare=original;
  f.env.RUNTIME_CATALOG_ENABLED='false';
  assert.equal((await f.request(shard)).status,503,'Disabling the runtime cannot serve a cached photo');
  f.env.RUNTIME_CATALOG_ENABLED='true';
  f.time.now=Date.parse(expiresAt)+1;
  // Deliberately keep the entry in this fake cache: the Worker must reject it too.
  assert.notEqual((await f.request(shard)).status,200);assert.equal(puts,1);
  const count=matches;await f.request(shard+'?ignored=1');await f.request(shard,{method:'HEAD'});
  assert.equal(matches,count);
});
