import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFileSync,execFile } from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { runCloudflareWeekly, validateCloudflareWeeklyConfig, weeklyCommandSummary, WEEKLY_RESUME_STATES, putOrdered, readOrdered } from '../scripts/catalog/run-cloudflare-weekly.ts';
import { openRunWorkspace, readRunWorkspace, WORKSPACE_BLOB_LIMITS } from '../scripts/catalog/run-workspace.ts';
import { getOpenAIClient, runCatalogWithBackend } from '../scripts/ops/prefetch-catalog.mjs';
import amazonCreators from '../lib/amazon-creators.js';
import { createD1CatalogMaintenanceStore } from '../scripts/catalog/maintenance-d1.ts';
import { claimMutationOwnership, readMutationOwner, releaseMutationOwnership } from '../lib/catalog/mutation-fence.ts';
import { createProjectionPacket, projectionQueries } from '../lib/catalog/d1.ts';
import { enqueueBuildRequest, claimBuildRequest, beginBuildActivation, resolveBuildActivation } from '../lib/catalog/build-requests.ts';
import { enqueuePublication, claimPublication, recordPublicationDispatch, completePublication } from '../lib/catalog/publication.ts';
import { createSealedSnapshotEnvelope } from '../scripts/catalog/export-d1-snapshot.ts';
import { canonicalJson, sha256 } from '../scripts/catalog/migration.ts';
import { editorialSourceHash } from '../scripts/ops/catalog-editorial-core.mjs';
import { createReleaseIdentity } from '../scripts/staging/release-identity.mts';
import { siteIdentityBytes } from '../scripts/staging/build.mts';
import { assembleReleaseAssets, readPriorRelease } from '../scripts/staging/retention.mts';
import { createStaticFeedPlan } from '../workers/site/feed.ts';
import { createBrowseRelease } from '../static-site/lib/browse.ts';
import { createOgRelease } from '../static-site/lib/og.ts';
import { siteIdentityFor } from '../static-site/lib/site-identity.ts';
import { guides } from '../static-site/lib/guides.ts';
import { nativeHash } from '../scripts/catalog/vector-outbox.ts';
import { encodePgvectorSendBase64 } from '../scripts/catalog/pgvector-binary.ts';
import { withCatalogCadence } from '../scripts/ops/catalog-daily.mjs';
import { accountedPublicationReadFetch } from '../scripts/catalog/publication-read-fetch.ts';
import {accountedPublicationUploadCommand} from '../scripts/catalog/publication-upload-command.ts';
import {permanentCatalogFixture} from './helpers/permanent-catalog-fixture.mjs';
import {preparePermanentCatalog,settlePermanentCatalog} from '../lib/catalog/freeze-permanent-catalog.ts';
import {prunedVectorPlan,prunedVectorIds} from '../lib/catalog/prune-existing-revision.ts';
import {readActivatedCatalogVectors} from '../scripts/catalog/owned-vector-delivery.ts';
import {createPermanentCatalogSeal} from '../scripts/catalog/permanent-catalog-seal.ts';
import {earliestDisplayExpiry} from '../lib/catalog/display.ts';
import {createPhotoRelease} from '../static-site/lib/photos.ts';
import {executionAdoptionDigest} from '../scripts/catalog/execution-adoption.ts';
import {exportRuntimeCatalog} from '../scripts/catalog/export-runtime-catalog.ts';
import {encodePublicationIntent} from '../lib/catalog/publication.ts';
import {runtimeDeltaSealBytes} from '../scripts/catalog/runtime-delta-seal.ts';

// Real composed stores/fence/evidence/driver/publisher/workspace over SQLite.
// Default cases mock external Amazon/OpenAI/CF and Next compilation. Capacity
// cases use real isolated build/verifier/Wrangler with only external responses
// simulated and child networking fenced. Real package
// verification, upload intent, activation CAS, independent identity/native proof
// and exact final telemetry remain in the call path. No network or live rights.
// Whole-driver cap refusals are not permanent-native successor acceptance. Model
// HTTP and merchant method calls are counted separately, never called CF-ledger
// coverage; default command seams mock upload, explicit capacity probes do not.
const NOW='2026-10-20T12:00:00.123Z',OLD='2026-07-01T00:00:00.000Z';
const capacityCase={skip:process.env.CATALOG_FULL_CAPACITY==='1'?false:'Heavy real build/upload probe: run npm run test:catalog-capacity on the Mac operator'};
const ID='B000000001',UUID='00000000-0000-4000-8000-000000000001';
const VERSION='00000000-0000-4000-8000-000000000002',DEPLOY='00000000-0000-4000-8000-000000000003';
const PRIOR_VERSION='00000000-0000-4000-8000-000000000004';
const values=Array(1536).fill(.1);values[0]=-0;values[1]=1e-45;
const writeup=Array(2).fill(Array(15).fill('Synthetic brass lobster desk bell fixture editorial.').join(' ')).join('\n\n');
const p={id:ID,title:'TEST ONLY novelty brass lobster desk bell',price:19.99,currency:'USD',imageUrl:'https://example.invalid/lobster.jpg',
  affiliateUrl:`https://www.amazon.com/dp/${ID}?tag=fixture-20`,source:'amazon',sourceQuery:'test-only fixture',humorTags:['fixture','desk'],
  punnyTitle:'Test only shell service',wittyDescription:'An independently owned synthetic desk bell description.',qualityScore:.85,
  rating:4.5,reviewCount:12,isActive:true,editorialWriteup:writeup,sourceFacts:{fixture:true,material:'brass',shape:'lobster'},
  availabilityStatus:'IN_STOCK',editorialStatus:'manual_locked',editorialQualityScore:.95,remotelyVerified:true};
const rights=Object.fromEntries(Object.entries({title:p.title,description:p.wittyDescription,imageUrl:p.imageUrl,affiliateUrl:p.affiliateUrl,
  punnyTitle:p.punnyTitle,wittyDescription:p.wittyDescription,editorialWriteup:p.editorialWriteup,humorTags:JSON.stringify(p.humorTags)})
  .map(([field,value])=>[field,{basis:'owned',reference:`test-only-owned/${field}`,value}]));
const original={fetch:globalThis.fetch,getItems:amazonCreators.getItems,searchItems:amazonCreators.searchItems};
const safeCatalogPayload=await fs.readFile(new URL('../static-site/public/safe/catalog.json',import.meta.url));
let route;globalThis.fetch=(...args)=>{if(!route)throw new Error('Live network forbidden');return route(...args);};
test.after(()=>{globalThis.fetch=original.fetch;amazonCreators.getItems=original.getItems;amazonCreators.searchItems=original.searchItems;});
test.beforeEach(t=>{
  // Skip ONLY mock provider pacing; retain proof/abort/lease/accounting timers.
  const timer=globalThis.setTimeout;t.mock.method(globalThis,'setTimeout',(callback,ms,...args)=>timer(callback,[1100,1200,2000].includes(ms)?0:ms,...args));
});
async function put(file,value){await fs.mkdir(path.dirname(file),{recursive:true,mode:0o700});await fs.writeFile(file,
  typeof value==='string'||value instanceof Uint8Array?value:`${JSON.stringify(value)}\n`,{mode:0o600});}
async function fullCheckpoint(options){const workspace=await openRunWorkspace(options);
  try{return await workspace.readCheckpoint();}finally{await workspace.close();}}
function sealedFixture(snapshot,context,prior=null){
  const pages=['/','/random-gift','/gift-guides','/howie','/preview/presentation',...guides.map(g=>`/gift-guides/${g.slug}`),
    ...snapshot.products.map(p=>`/gifts/${p.slug}`)];
  const assets=new Map(pages.map(p=>[p==='/'?'/index.html':`${p}.html`,Buffer.from('Owned fixture HTML')]));
  for(const name of ['/safe/catalog.html','/safe/product.html','/safe/howie.html','/safe/presentation.html','/safe/asset.txt'])assets.set(name,Buffer.from('Owned unavailable'));
  assets.set('/safe/catalog.json',safeCatalogPayload);
  for(const suffix of ['.txt','/__next._full.txt','/__next._tree.txt','/__next.safe.product.__PAGE__.txt'])assets.set(`/safe/product${suffix}`,Buffer.from('Owned safe RSC'));
  for(const shard of createBrowseRelease(snapshot).shards)assets.set(shard.path,Buffer.from(JSON.stringify(shard.payload)));
  const photos=createPhotoRelease(snapshot);if(photos.indexPath){assets.set(photos.indexPath,Buffer.from(JSON.stringify(photos.index)));
    assets.set('/safe/photos.json',Buffer.from('{"schemaVersion":1,"products":[]}'));
    for(const shard of photos.shards)assets.set(shard.path,Buffer.from(JSON.stringify(shard.payload)));}
  for(const name of createOgRelease(snapshot,siteIdentityFor('preview')).byPath.keys())assets.set(name,Buffer.from('Owned PNG fixture'));
  const assembled=assembleReleaseAssets(snapshot,assets,context,prior);const {retainedManifestSha256,...rest}=context;void retainedManifestSha256;
  const manifest={...rest,dataKind:'catalog',siteIdentitySha256:sha256(siteIdentityBytes('preview')),nextExpiry:earliestDisplayExpiry(snapshot.products),
    productCount:snapshot.products.length,slugCount:snapshot.products.length+snapshot.heldProducts.length,checksums:Object.fromEntries([...assembled.assets].map(([p,b])=>[p,sha256(b)])),routes:assembled.routes,retention:assembled.retention};
  const manifestBytes=Buffer.from(`${JSON.stringify(manifest,null,2)}\n`);
  return{manifest,assets:assembled.assets,files:{'asset-manifest.json':manifestBytes,'catalog.snapshot.json':`${JSON.stringify(snapshot)}\n`,
    'release-context.json':`${JSON.stringify(context)}\n`,'release-identity.json':JSON.stringify(createReleaseIdentity(manifestBytes)),
    'site-identity.json':siteIdentityBytes('preview'),'feed-plan.json':JSON.stringify(createStaticFeedPlan(snapshot,sha256(`${JSON.stringify(snapshot)}\n`)))}};
}
async function setup(t,{noPrior=false,at=NOW,permanent=0,held=0,discovered=0,realTransport=false,realUpload=false,authenticPrior=false,reviewedDiscoveryRights=true}={}){
  const NOW=at;
  const directory=await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(),'goose-weekly-')));t.after(()=>fs.rm(directory,{recursive:true,force:true}));
  const repo=path.join(directory,'source');await fs.mkdir(repo,{mode:0o700});await put(path.join(repo,'.gitignore'),'build/\nstatic-site/out/\nstatic-site/.next/\n*.tsbuildinfo\nnode_modules/\n.wrangler/\n');
  if(realUpload){const root=fileURLToPath(new URL('..',import.meta.url));
    for(const name of ['workers','lib','components','scripts/catalog','scripts/staging','static-site','content'])await fs.cp(path.join(root,name),path.join(repo,name),{recursive:true,
      filter:source=>!['.next','out','node_modules'].includes(path.basename(source))&&!source.endsWith('.tsbuildinfo')});
    for(const name of ['package.json','tsconfig.json'])await fs.copyFile(path.join(root,name),path.join(repo,name));
    await fs.symlink(path.join(root,'node_modules'),path.join(repo,'node_modules'));
  }
  const git=(...args)=>execFileSync('git',args,{cwd:repo,encoding:'utf8'}).trim();git('init','-q');git('add','.');
  git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-qm','Owned fixture');const codeSha=git('rev-parse','HEAD');
  let sql=new DatabaseSync(':memory:');t.after(()=>{if(!authenticPrior)sql.close();});sql.exec('PRAGMA foreign_keys=ON');
  for(const name of (await fs.readdir(new URL('../migrations/d1/',import.meta.url))).filter(n=>/^\d{4}.*\.sql$/.test(n)).sort())
    sql.exec(await fs.readFile(new URL(`../migrations/d1/${name}`,import.meta.url),'utf8'));
  let clock=OLD;sql.function('strftime',(format,instant)=>{assert.equal(format,'%Y-%m-%dT%H:%M:%fZ');return instant==='now'?clock:new Date(instant).toISOString();});
  const local={prepare(q){let params=[];return{bind(...v){params=v;return this;},async all(){return{results:sql.prepare(q).all(...params).map(r=>({...r}))};},
    async run(){return sql.prepare(q).run(...params);},execute(){return sql.prepare(q).all(...params);}};},async batch(queries){sql.exec('BEGIN');
    try{for(const q of queries)q.execute();sql.exec('COMMIT');}catch(e){sql.exec('ROLLBACK');throw e;}}};
  let scope={environment:'staging',indexName:'test-weekly-index'};
  sql.prepare('INSERT INTO catalog_mutation_scopes(environment,index_name) VALUES(?,?)').run(scope.environment,scope.indexName);
  const owner=await claimMutationOwnership(local,scope,{phase:'writing',ownerReference:'seed',operationKey:'a'.repeat(64)});
  const seed=createD1CatalogMaintenanceStore({db:local,owner,runId:'seed',catalogRevision:'prior-r',newPublicId:()=>UUID});
  await seed.upsertProduct({...p,remotelyVerified:false,embedding:null},editorialSourceHash(p));
  const asin=n=>`B${String(n).padStart(9,'0')}`,publicId=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
  const rawItem=product=>({asin:product.id,itemInfo:{title:{displayValue:product.title},features:{displayValues:['Novelty brass lobster desk bell','Synthetic fixture '+product.id]}},
    images:{primary:{large:{url:product.imageUrl}}},detailPageURL:product.affiliateUrl,
    offersV2:{listings:[{availability:{type:'IN_STOCK'},price:{money:{amount:product.price,currency:'USD'}}}]},
    customerReviews:{starRating:{value:product.rating},count:product.reviewCount}});
  const observedProduct=n=>{const product={...structuredClone(p),id:asin(n),title:`${String.fromCharCode(65+Math.floor(n/26))}${String.fromCharCode(65+n%26)} test-only brass fixture`,
    affiliateUrl:`https://www.amazon.com/dp/${asin(n)}?tag=fixture-20`,sourceFacts:{fixture:n,material:'brass',shape:'lobster'}};
    return realTransport?{...product,...amazonCreators.mapItem(rawItem(product))}:product;};
  const grants=product=>Object.fromEntries(Object.entries({title:product.title,description:product.wittyDescription,imageUrl:product.imageUrl,
    affiliateUrl:product.affiliateUrl,punnyTitle:product.punnyTitle,wittyDescription:product.wittyDescription,
    editorialWriteup:product.editorialWriteup,humorTags:JSON.stringify(product.humorTags)})
    .map(([field,value])=>[field,{basis:'owned',reference:'test-only exact independent clearance',value}]));
  const discoveryNames=['Amethyst zephyr','Borealis quince','Crimson tundra','Dahlia compass','Emerald quill','Fuchsia gyroscope','Garnet prism',
    'Hyacinth sundial','Indigo metronome','Jade kaleidoscope','Kestrel abacus','Lilac astrolabe','Magenta terrarium','Nectar pendulum',
    'Ochre sextant','Periwinkle barometer','Quartz telescope','Russet ocarina','Saffron harmonica','Teal periscope'];
  const discoveries=Array.from({length:discovered},(_,i)=>{
    const product={...observedProduct(5000+i),title:`Novelty ${discoveryNames[i]}`,humorTags:[`fixture-${i}`]};
    return{...product,wittyDescription:`${product.title} is a brass lobster fixture for a desk.`};
  });
  if(permanent&&!authenticPrior){
    // A pre-existing private full catalog, not 2,359 fresh supplier fetches or
    // native writes. The real current driver will update only its reserved ten.
    sql.prepare('DELETE FROM catalog_maintenance_products WHERE product_id=?').run(ID);
    sql.prepare('DELETE FROM products WHERE id=?').run(ID);
    for(let n=1;n<=permanent;n++){
      const copy=observedProduct(n),base={id:copy.id,publicId:publicId(n),slug:`cleared-object-${n}`,title:`Independently cleared object ${n}`,
        description:`Independently cleared object ${n}`,imageUrl:'/images/gift-placeholder.svg',affiliateUrl:copy.affiliateUrl,
        source:'amazon',currency:'USD',price:0,isActive:true,qualityScore:.85,eligibleUntil:null,indexable:false};
      const baseRights=Object.fromEntries(['title','description','imageUrl','affiliateUrl'].map(field=>[field,{basis:'owned',reference:'test-only exact permanent clearance',value:base[field]}]));
      sql.prepare(`INSERT INTO products(id,public_id,slug,source,title,description,tags,currency,quality_score,is_active,editorial_status,
        source_facts_hash,catalog_revision,public_display_json,rights_json,source_record_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .run(base.id,base.publicId,base.slug,base.source,base.title,base.description,'',base.currency,.85,1,'pending',editorialSourceHash(copy),'prior-r',
          JSON.stringify(base),JSON.stringify(baseRights),JSON.stringify({...Object.fromEntries(Object.entries(copy)
            .map(([key,value])=>[key.replace(/[A-Z]/g,letter=>`_${letter.toLowerCase()}`),value])),public_id:base.publicId,slug:base.slug}));
    }
    for(let n=3000;n<3000+held;n++)sql.prepare(`INSERT INTO products(id,public_id,slug,source,title,currency,quality_score,is_active,editorial_status,
      catalog_revision,rights_json,source_record_json) VALUES(?,?,?,?,?,'USD',.4,0,'pending','prior-r','{}',?)`)
      .run(asin(n),publicId(n),`held-${n}`,'amazon',`Funny dormant mariner compass ${n}`,JSON.stringify({id:asin(n),public_id:publicId(n),slug:`held-${n}`,title:`Funny dormant mariner compass ${n}`,
        source:'amazon',affiliate_url:`https://www.amazon.com/dp/${asin(n)}?tag=fixture-20`,humor_tags:[]}));
  }
  await releaseMutationOwnership(local,await readMutationOwner(local,scope));
  let authentic;
  if(authenticPrior){sql.close();const fixture=await permanentCatalogFixture(t,{count:permanent+held,publicCount:permanent,initialTime:Date.parse(NOW)-86400000});
    sql=fixture.sql;scope=fixture.scope;const prepared=await preparePermanentCatalog(fixture.db,fixture.owner,fixture.request);
    const queued=await settlePermanentCatalog(fixture.db,prepared.owner,prepared.revision,fixture.adapters);
    authentic={fixture,revision:prepared.revision,queued};clock=fixture.now().toISOString();
    sql.function('strftime',(format,instant)=>{assert.equal(format,'%Y-%m-%dT%H:%M:%fZ');return instant==='now'?clock:new Date(instant).toISOString();});
  }else clock=NOW;
  const baseline=sql.prepare('SELECT * FROM products ORDER BY public_id').all();
  const previous=authentic?.revision.snapshot??{schemaVersion:1,dataKind:'catalog',catalogRevision:'prior-r',generatedAt:NOW,
    products:baseline.filter(r=>r.public_display_json).map(r=>JSON.parse(r.public_display_json)),heldProducts:baseline.filter(r=>!r.public_display_json).map(r=>({id:r.id,publicId:r.public_id,
      slug:r.slug,path:`/gifts/${r.slug}`,title:'Gift currently unavailable',description:'This gift is not currently available in the curated catalog. Browse other gifts instead.',reason:'editorial_hold'})),slugHistory:[]};
  const packet=authentic?.revision.packet??await createProjectionPacket(previous,Object.fromEntries(baseline.map(r=>[r.public_id,r.source_facts_hash])),'b'.repeat(64),new Date(NOW));
  if(!authentic){sql.prepare('INSERT INTO catalog_revisions(revision,created_at,source_export_sha256,status) VALUES(?,?,?,?)').run('prior-r',NOW,'b'.repeat(64),'reconciled');
    for(const q of projectionQueries(packet))sql.prepare(q.sql).run(...q.params);}
  // Explicit owned already-deployed catalog fixture, not an automatic first
  // Worker deployment. Its bytes, D1 receipt and provider identity agree.
  const priorReleaseId=authentic?'permanent-prior-release':'prior-release';
  const priorContext={schemaVersion:1,sourceMode:'preview',releaseId:priorReleaseId,codeSha:authentic?.revision.request.codeSha??codeSha,catalogRevision:previous.catalogRevision,
    catalogSnapshotSha256:packet.receipt.snapshot_sha256,generatedAt:previous.generatedAt,vectorSyncWatermark:0,
    priorReleaseId:authentic?'original-release':null,retainedManifestSha256:null};
  const priorPackage=sealedFixture(previous,priorContext);const priorDirectory=path.join(directory,'verified-prior');
  for(const [name,value]of Object.entries(priorPackage.files))await put(path.join(priorDirectory,name),value);
  for(const [name,value]of priorPackage.assets)await put(path.join(priorDirectory,'assets',name.slice(1)),value);
  const priorManifestSha256=sha256(priorPackage.files['asset-manifest.json']);
  const priorIntent={releaseId:priorReleaseId,codeSha:priorContext.codeSha,catalogRevision:previous.catalogRevision,catalogSnapshotSha256:packet.receipt.snapshot_sha256,
    manifestSha256:priorManifestSha256,vectorSyncWatermark:0,priorReleaseId:priorContext.priorReleaseId,nextExpiry:earliestDisplayExpiry(previous.products)};
  let priorReceipt;
  if(!noPrior){
    // Separate synthetic operator bootstrap through the real publication/CAS
    // APIs; the weekly executor must never perform this initial deployment.
    const priorOwner=authentic?.queued.owner??await claimMutationOwnership(local,scope,{phase:'freezing',ownerReference:'test-only-operator-bootstrap',operationKey:'f'.repeat(64)});
    const {requestId}=authentic?.queued??await enqueueBuildRequest(local,{schemaVersion:1,environment:scope.environment,sourceRevision:previous.catalogRevision,
      sourceDigest:packet.receipt.snapshot_sha256,codeSha,priorReleaseId:null,capturedAt:NOW,cutoff:new Date(Date.parse(NOW)+3600000).toISOString()});
    const build=await claimBuildRequest(local,requestId,'test-only-operator-bootstrap',new Date(clock));
    await enqueuePublication(local,previous,priorIntent,new Date(clock));const publication=await claimPublication(local,previous,priorIntent.releaseId,new Date(clock));
    await recordPublicationDispatch(local,previous,publication,`version:${PRIOR_VERSION}`,new Date(clock));
    const permit=await beginBuildActivation(local,build,previous,publication,PRIOR_VERSION,
      async()=>({environment:scope.environment,settled:true,active:authentic?{...authentic.fixture.original.intent,
        versionReference:authentic.fixture.original.permit.versionReference}:null}),new Date(clock),priorOwner);
    const prove=async()=>{if(authentic){const plan=prunedVectorPlan(authentic.revision);await readActivatedCatalogVectors(authentic.fixture.db,permit,
      {catalogRevision:plan.catalogRevision,planSha256:sha256(canonicalJson(plan)),ids:prunedVectorIds(plan)},authentic.fixture.adapters,{permanent:authentic.revision});}};
    await completePublication(local,previous,priorIntent.releaseId,publication.token,async()=>{await prove();return priorIntent;},()=>new Date(clock),permit.mutationOwner);
    await resolveBuildActivation(local,permit,async()=>{await prove();return{environment:scope.environment,settled:true,active:{...priorIntent,versionReference:PRIOR_VERSION}};});
    priorReceipt={...sql.prepare('SELECT * FROM publication_receipts WHERE release_id=?').get(priorIntent.releaseId)};
  }
  const previousInput=authentic?createPermanentCatalogSeal(authentic.revision,{releaseId:priorReceipt.release_id,receiptSha256:sha256(canonicalJson(priorReceipt))}):previous;
  clock=NOW;const databaseId=authentic?.fixture.databaseId??UUID;
  const context={envelopeSha256:sha256(`${JSON.stringify(createSealedSnapshotEnvelope(previous))}\n`),snapshotSha256:packet.receipt.snapshot_sha256,
    projectionSha256:packet.receipt.projection_sha256,sourceExportSha256:packet.receipt.source_export_sha256,vectorSyncWatermark:0,
    publicationReceiptWatermark:sql.prepare('SELECT coalesce(max(rowid),0) n FROM publication_receipts').get().n,
    priorPublication:noPrior?null:{releaseId:priorReceipt.release_id,receiptSha256:sha256(canonicalJson(priorReceipt))},cutoff:new Date(Date.parse(NOW)+3600000).toISOString()};
  const inputs={};for(const [name,value]of Object.entries({previous:previousInput,context,rights:{rightsById:permanent
    ?Object.fromEntries([...Array.from({length:10},(_,i)=>observedProduct(i+(authentic?11:1))),...(reviewedDiscoveryRights?discoveries:[])].map(product=>[product.id,{...grants(product),
      ...(discoveries.some(p=>p.id===product.id)?{persistent:Object.fromEntries(Object.entries({title:product.title,description:product.wittyDescription,
        imageUrl:'/images/gift-placeholder.svg',affiliateUrl:product.affiliateUrl}).map(([field,value])=>[field,{basis:'owned',reference:'test-only independently cleared discovery base',value}]))}:{})}])):{[ID]:rights},reviewedDeleteReference:'test-only/delete'}})){
    const file=path.join(directory,`${name}.json`);await put(file,value);inputs[name]={path:file,sha256:sha256(await fs.readFile(file)),observedAt:NOW};}
  const ref=name=>({service:`goose.gifts.test.${name}`,account:'fixture'});
  const config={schemaVersion:1,runId:'test-weekly',catalogRevision:'weekly-r',codeSha,environment:scope.environment,accountId:'a'.repeat(32),
    database:{id:databaseId,name:authentic?'permanent-freeze':'test-weekly-db'},vectorIndex:{name:scope.indexName,dimensions:1536,metric:'cosine'},catalog:{associateTag:'fixture-20',marketplace:'www.amazon.com'},
    credentials:{cloudflare:ref('cloudflare'),amazonId:ref('amazon-id'),amazonSecret:ref('amazon-secret'),amazonVersion:'2.1',openai:ref('openai'),stagingAuthSecret:ref('staging')},
    limits:{requests:1000,statements:4000},backfillLimit:1,inputs,
    retention:{reviewReference:'test-only/owned-retention',rules:Object.fromEntries(['amazon-observation','embedding-response','phase','publication','checkpoint']
      .map(kind=>[kind,{maxAgeMs:86400000,notAfter:new Date(Date.parse(NOW)+86400000).toISOString()}]))},
    publication:{schemaVersion:1,environment:scope.environment,accountId:'a'.repeat(32),workerName:'test-weekly-worker',database:{id:databaseId,name:authentic?'permanent-freeze':'test-weekly-db'},indexName:scope.indexName,
      codeSha,sourceMode:'preview',sourceRoot:repo,releaseId:'test-release',identityOrigin:'https://test-weekly-worker.example.invalid',compatibilityDate:'2026-10-20',
      prior:noPrior?null:{directory:priorDirectory,manifestSha256:priorManifestSha256,releaseId:priorReleaseId,versionReference:PRIOR_VERSION}}};
  const configPath=path.join(directory,'config.json');await put(configPath,config);const configSha256=sha256(await fs.readFile(configPath));
  const workspace=path.join(directory,'runs');const workspaceOptions={directory:workspace,repository:repo,mode:'resume',runId:config.runId,configSha256,codeSha,
    scope:{...scope,accountId:config.accountId,databaseId:databaseId,databaseName:config.database.name,workerName:config.publication.workerName},retention:config.retention,
    budgetCaps:{httpRequests:config.limits.requests,sqlStatements:config.limits.statements},now:()=>clock};
  const calls={getItems:0,search:0,chat:0,embedding:0,http:0,d1:0,sql:0,modelHttp:0,merchantAuthHttp:0,merchantApiHttp:0,merchantRetries:0,
    uploadHttp:0,assetAttempts:0,versionAttempts:0,upsert:0,delete:0,activate:0,upload:0,build:0,finish:0};const index=authentic?.fixture.index??new Map();let mutation,upload,manifest;
  let targetVersion=VERSION,activeDeployment=DEPLOY,assetAttemptBase=0,versionAttemptBase=0;
  let priorIdentity=createReleaseIdentity(priorPackage.files['asset-manifest.json']);
  let active=noPrior?false:{versions:[{version_id:PRIOR_VERSION,percentage:100}],annotations:{'workers/message':'verified-operator-prior'}};
  const mode={};let dropWrite=false;let queryTamper;let lostReleaseReadbacks=0,versionReads=0;
  amazonCreators.getItems=async(...args)=>{calls.getItems++;assert.equal(process.env.AMAZON_ASSOCIATE_TAG,'fixture-20');assert.equal(process.env.POSTGRES_URL,undefined);
    assert.equal(process.env.CATALOG_DISCOVERY_THEMES,undefined);if(realTransport)return original.getItems(...args);
    const [ids]=args;return permanent?ids.map(id=>({...observedProduct(Number(id.slice(1))),
      title:'Supplier changed title does not replace permanent clearance',availabilityStatus:'OUT_OF_STOCK'})):[structuredClone(p)];};
  const discoveryResponses=!reviewedDiscoveryRights?[discoveries.slice(0,10),discoveries.slice(10,20)]:discovered?[[...discoveries.slice(0,9),{...observedProduct(3000),title:'Funny dormant mariner compass 3000'}],discoveries.slice(9,19),
    [...discoveries.slice(19,20),{...observedProduct(6000),title:'Funny dormant mariner compass 3000'}]]:[];
  amazonCreators.searchItems=async(...args)=>{calls.search++;if(realTransport)return original.searchItems(...args);
    if(discovered)return structuredClone(discoveryResponses[calls.search-1]||[]);return mode.superseded
    ?[structuredClone(calls.search>1?{...p,title:'Changed contradictory listing',sourceFacts:{material:'plastic'}}:p)]:[];};
  const response=result=>Response.json({success:true,result});
  const vectorResponse=rows=>new Response(`{"success":true,"result":[${rows.map(v=>`{"id":${JSON.stringify(v.id)},"values":[${v.values.map(n=>Object.is(n,-0)?'-0':n).join(',')}],"metadata":${JSON.stringify(v.metadata)}}`).join(',')}]}`);
  const dispatch=async(input,init={})=>{
    const url=new URL(typeof input==='string'?input:input.url||String(input));
    if(url.origin==='https://creatorsapi.auth.us-east-1.amazoncognito.com'){
      assert.equal(realTransport,true);assert.equal(init.method,'POST');calls.merchantAuthHttp++;
      return Response.json({access_token:'SYNTHETIC_TOKEN_'+calls.merchantAuthHttp,expires_in:3600});
    }
    if(url.origin==='https://creatorsapi.amazon'){
      assert.equal(realTransport,true);assert.equal(init.method,'POST');calls.merchantApiHttp++;
      const body=JSON.parse(init.body);assert.equal(body.partnerTag,'fixture-20');
      if(mode.merchantUnauthorized){delete mode.merchantUnauthorized;calls.merchantRetries++;return Response.json({errors:[{code:'Unauthorized'}]},{status:401});}
      if(url.pathname.endsWith('/getItems'))return Response.json({itemsResult:{items:body.itemIds.map(id=>rawItem(observedProduct(Number(id.slice(1)))))}});
      assert.ok(url.pathname.endsWith('/searchItems'));return Response.json({searchResult:{items:(discoveryResponses[calls.search-1]||[]).map(rawItem)}});
    }
    if(url.origin==='https://api.openai.com'){
      calls.modelHttp++;
      if(mode.modelTransientError){delete mode.modelTransientError;return Response.json({error:{message:'Synthetic transient',type:'server_error'}},{status:503});}
      const body=JSON.parse(init.body);assert.equal(init.headers.get?.('authorization')||init.headers.Authorization,'Bearer TEST_ONLY_openai');
      if(url.pathname.endsWith('/embeddings'))assert.equal(body.model,'text-embedding-3-small');
      else{
        assert.equal(body.model,'gpt-6-luna');assert.equal(body.reasoning_effort,'none');
        assert.ok(body.max_completion_tokens>=500);assert.equal('max_tokens' in body,false);
      }
      if(url.pathname.endsWith('/embeddings')){calls.embedding++;return new Response(`{"model":"text-embedding-3-small","usage":{"prompt_tokens":8,"total_tokens":8},"data":[${body.input.map((_input,index)=>`{"index":${index},"embedding":[${values.map(n=>Object.is(n,-0)?'-0':n).join(',')}]}`).join(',')}]}`,{headers:{'content-type':'application/json'}});}
      calls.chat++;const prompt=body.messages.at(-1).content,items=JSON.parse(prompt.slice(prompt.lastIndexOf('\n[')+1));
      return Response.json({choices:[{message:{content:JSON.stringify({products:items.map(item=>{
        const discovered=discoveries.find(p=>p.id===item.id),product=discovered||p;
        // The original native cohort intentionally fails the new-copy review:
        // ordinary refresh must preserve its existing licensed/native history.
        // The discovery cohort exercises the current successful short-copy path.
        return prompt.includes('Drafts:')?{id:item.id,approved:Boolean(discovered),qualityScore:.95,
          reasons:discovered?[]:['Synthetic existing-copy rejection'],correctedDescription:null,correctedTitle:null,correctedEditorial:null}
          :{id:item.id,punnyTitle:product.punnyTitle,wittyDescription:product.wittyDescription,humorTags:product.humorTags,
            qualityScore:product.qualityScore,isActive:true,shortTitle:product.title,
            shortDescription:discovered?.wittyDescription||`${item.title} is a brass lobster fixture for a desk.`,editorialWriteup:product.editorialWriteup};
      })})},finish_reason:'stop'}],usage:{prompt_tokens:10,completion_tokens:10,total_tokens:20}});
    }
    calls.http++;
    if(realUpload&&(url.pathname.endsWith(`/workers/services/${config.publication.workerName}`)||url.pathname.endsWith('/secrets')
      ||url.pathname.endsWith('/assets-upload-session')||url.pathname.includes('/workers/assets/upload')||url.pathname.endsWith('/versions')&&init.method==='POST')){
      calls.uploadHttp++;const jwt=value=>`${Buffer.from('{}').toString('base64url')}.${Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600,...value})).toString('base64url')}.SYNTHETIC`;
      if(url.pathname.includes('/services/'))return response({default_environment:{script:{tag:'owned',tags:[],last_deployed_from:'wrangler'}}});
      if(url.pathname.endsWith('/secrets'))return response([]);
      if(url.pathname.endsWith('/assets-upload-session')){
        // Real sessions partition cold-cache assets. A single giant synthetic
        // bucket exceeds the protected wire bound and is not a valid probe.
        const files=[...new Map(Object.values(JSON.parse(Buffer.from(init.body).toString('utf8')).manifest).map(v=>[v.hash,v])).values()],buckets=[];
        let bucket=[],size=0;for(const file of files){if(bucket.length&&size+file.size>8*1024*1024){buckets.push(bucket);bucket=[];size=0;}
          bucket.push(file.hash);size+=file.size;}if(bucket.length)buckets.push(bucket);
        return response({jwt:jwt({wrangler_single_asset_uploads:false,edge_kv_upload_concurrency:1}),buckets});}
      if(url.pathname.includes('/workers/assets/upload')){if(++calls.assetAttempts-assetAttemptBase===1)return Response.json({success:false,errors:[{code:10000,message:'Synthetic retry'}]},{status:503,headers:{'Retry-After':'0'}});
        return response({jwt:jwt({complete:true})});}
      if(++calls.versionAttempts-versionAttemptBase===1)return Response.json({success:false,errors:[{code:10000,message:'Synthetic retry'}]},{status:503,headers:{'Retry-After':'0'}});
      return response({id:targetVersion,startup_time_ms:1,metadata:{has_preview:false}});
    }
    if(url.origin===config.publication.identityOrigin){const isTarget=active?.versions[0].version_id===targetVersion;if(mode.identityFailure&&isTarget)return new Response('',{status:401});
      assert.equal(init.headers.Authorization,`Basic ${Buffer.from('staging:TEST_ONLY_staging').toString('base64')}`);
      return Response.json(isTarget?createReleaseIdentity(Buffer.from(`${JSON.stringify(manifest,null,2)}\n`)):priorIdentity);}
    assert.equal(url.origin,'https://api.cloudflare.com');
    if(url.pathname.endsWith(`/d1/database/${databaseId}`))return response({uuid:databaseId,name:config.database.name,read_replication:{mode:'disabled'}});
    if(url.pathname.endsWith('/query')){
      const queries=JSON.parse(init.body).batch;calls.d1++;calls.sql+=queries.length;const result=[];sql.exec('BEGIN');
      try{for(const q of queries){const before=sql.prepare('SELECT total_changes() n').get().n;const rows=sql.prepare(q.sql).all(...q.params).map(r=>({...r}));
        queryTamper?.(q,rows);const writes=sql.prepare('SELECT total_changes() n').get().n-before;
        const exceeded=mode.reportedUsageExceeded&&q.sql.startsWith('SELECT r.*,t.start_json,t.finish_json');if(exceeded)mode.reportedUsageExceeded=false;
        result.push({success:true,results:rows,meta:{served_by_primary:true,rows_read:exceeded?1_000_001:rows.length,rows_written:writes,changes:writes}});
      }sql.exec('COMMIT');}catch(error){sql.exec('ROLLBACK');throw error;}
      if(mode.loseProjectionSealRead&&queries.some(q=>q.sql.startsWith('INSERT INTO catalog_projection_receipts')))
        mode.projectionSealReadArmed=true;
      if(mode.projectionSealReadArmed&&queries.some(q=>q.sql.startsWith('SELECT coalesce(max(sequence),0) n FROM vector_sync_outbox WHERE source_revision=')&&q.params[0]===config.catalogRevision)){
        mode.projectionSealReadArmed=false;mode.loseProjectionSealRead=false;throw Error('TEST ONLY lost post-seal watermark read');}
      calls.finish+=queries.filter(q=>q.sql.startsWith('UPDATE catalog_run_telemetry SET finish_json=')).length;
      if(dropWrite&&queries.some(q=>q.sql.startsWith('INSERT INTO catalog_maintenance_products'))){dropWrite=false;throw new Error('TEST ONLY committed response loss');}
      if(mode.loseActivationFenceResponse&&queries.some(q=>q.sql.startsWith("UPDATE catalog_build_requests SET state='activating'"))){
        mode.loseActivationFenceResponse=false;throw new Error('TEST ONLY consumed activation-fence response');}
      if(mode.loseFinishReadback&&queries.some(q=>q.sql.includes('SELECT r.*,t.start_json,t.finish_json'))
        &&result.some(r=>r.results.some(row=>row.status==='completed'))){mode.loseFinishReadback=false;throw new Error('TEST ONLY finish readback loss');}
      if(mode.loseFinalRelease&&queries.some(q=>q.sql.startsWith("UPDATE catalog_mutation_scopes SET phase='idle'"))
        &&sql.prepare('SELECT status FROM catalog_runs').get()?.status==='completed'){
        mode.loseFinalRelease=false;lostReleaseReadbacks=1;throw new Error('TEST ONLY committed final release response loss');}
      if(lostReleaseReadbacks&&queries.some(q=>q.sql.includes('SELECT 1 FROM catalog_mutation_scopes'))){
        lostReleaseReadbacks--;throw new Error('TEST ONLY final release reconciliation unavailable');}
      return response(result);
    }
    if(url.pathname.endsWith(`/indexes/${scope.indexName}`))return response({name:scope.indexName,config:{dimensions:1536,metric:'cosine'}});
    if(url.pathname.endsWith('/upsert')){calls.upsert++;const v=JSON.parse(init.body);index.set(v.id,v);mutation=`00000000-0000-4000-8000-${String(100+calls.upsert).padStart(12,'0')}`;return response({mutationId:mutation});}
    if(url.pathname.endsWith('/delete_by_ids')){calls.delete++;for(const id of JSON.parse(init.body).ids)index.delete(id);
      mutation=`00000000-0000-4000-8000-${String(100000+calls.delete).padStart(12,'0')}`;return response({mutationId:mutation});}
    if(url.pathname.endsWith('/info'))return response({dimensions:1536,processedUpToMutation:mode.nativeProcessingPending?'prior-mutation':mutation});
    if(url.pathname.endsWith('/get_by_ids'))return vectorResponse(JSON.parse(init.body).ids.flatMap(id=>index.has(id)?[index.get(id)]:[]));
    if(url.pathname.endsWith('/versions'))return response({items:upload?[{id:targetVersion}]:[]});
    if(url.pathname.endsWith(`/versions/${targetVersion}`)){
      if(mode.stopAfterUpload&&++versionReads===3){mode.stopAfterUpload=false;throw new Error('TEST ONLY uploaded-stage interruption');}
      return response({id:targetVersion,annotations:{'workers/tag':upload.tag,'workers/message':upload.message},
      resources:{script_runtime:{compatibility_date:config.publication.compatibilityDate},bindings:[{name:'DB',type:'d1',id:databaseId},
        {name:'VECTORIZE',type:'vectorize',index_name:scope.indexName},{name:'ASSETS',type:'assets'},
        {name:'ENVIRONMENT',type:'plain_text',text:'staging'},{name:'SEMANTIC_SEARCH_ENABLED',type:'plain_text',text:'false'},
        {name:'SEMANTIC_SEARCH_DAILY_REQUEST_CAP',type:'plain_text',text:'50'},{name:'SEMANTIC_SEARCH_DAILY_TOKEN_CAP',type:'plain_text',text:'32768'},
        {name:'STAGING_AUTH_SECRET',type:'secret_text'}]}});}
    if(url.pathname.endsWith('/deployments')){
      if(init.method==='POST'){calls.activate++;active=JSON.parse(init.body);activeDeployment=targetVersion===VERSION?DEPLOY:'00000000-0000-4000-8000-000000000006';if(mode.activationLost)throw new Error('TEST ONLY consumed activation response');return response({id:activeDeployment});}
      return response({deployments:active?[{id:activeDeployment,versions:active.versions,annotations:active.annotations}]:[]});
    }
    throw new Error('Unexpected test-only HTTP');
  };
  const wire=Object.fromEntries(['cloudflare','merchant','model'].map(key=>[key,{requests:0,requestBodyBytes:0,responseBodyBytes:0}]));
  const fetch=async(input,init={})=>{if(!realUpload)return dispatch(input,init);
    const url=new URL(typeof input==='string'?input:input.url||String(input)),category=url.origin==='https://api.cloudflare.com'||url.origin===config.publication.identityOrigin?'cloudflare'
      :url.origin==='https://api.openai.com'?'model':'merchant',meter=wire[category];meter.requests++;
    meter.requestBodyBytes+=init.body?Buffer.byteLength(init.body instanceof URLSearchParams?init.body.toString():init.body):0;
    const response=await dispatch(input,init);
    const bytes=await response.arrayBuffer();meter.responseBodyBytes+=bytes.byteLength;
    return new Response(bytes,{status:response.status,headers:response.headers});};route=fetch;
  const command=async c=>{
    if(c.args.includes('upload')){calls.upload++;upload={tag:c.args[c.args.indexOf('--tag')+1],message:c.args[c.args.indexOf('--message')+1]};
      if(realUpload)await promisify(execFile)(c.file,c.args,{cwd:c.cwd,env:c.env,timeout:c.timeoutMs,maxBuffer:1024*1024});
      return;}
    if(realUpload){
      if(c.args.includes('scripts/staging/build.mts'))calls.build++;
      try{await promisify(execFile)('/usr/bin/sandbox-exec',['-p','(version 1)(allow default)(deny network-outbound)(allow network-outbound (remote tcp4 "localhost:*"))(allow network-outbound (remote unix-socket))',c.file,...c.args],
        {cwd:c.cwd,env:{...c.env,NEXT_TELEMETRY_DISABLED:'1'},timeout:c.timeoutMs,maxBuffer:4*1024*1024});}
      catch(error){console.error('Synthetic build/verify diagnostic:',String(error.stderr||error.message).slice(-4000));throw error;}
      if(c.args.includes('scripts/staging/build.mts'))manifest=JSON.parse(await fs.readFile(path.join(repo,'build/stupid-gifts/asset-manifest.json')));
      return;
    }
    if(!c.args.includes('scripts/staging/build.mts'))return;
    calls.build++;const context=JSON.parse(await fs.readFile(c.env.CATALOG_RELEASE_CONTEXT_PATH));const snapshot=JSON.parse(await fs.readFile(c.env.CATALOG_SNAPSHOT_PATH));
    const sealed=sealedFixture(snapshot,context,await readPriorRelease(context,config.publication.prior?.directory??undefined));manifest=sealed.manifest;
    for(const [name,value]of Object.entries(sealed.files))await put(path.join(c.cwd,'build/stupid-gifts',name),value);
    for(const [name,value]of sealed.assets)await put(path.join(c.cwd,'static-site/out',name.slice(1)),value);
  };
  const dependencies={repository:repo,fetch,resolveToken:async ref=>`TEST_ONLY_${ref.service.split('.').at(-1)}`,now:()=>clock,wait:async()=>{},publication:{fetch,command,now:()=>new Date(clock)}};
  const options={configPath,configSha256,workspace};
  return{sql,local,previous,packet,config,options,dependencies,mode,calls,wire,index,workspaceOptions,now:()=>clock,advance(ms){clock=new Date(Date.parse(clock)+ms).toISOString();},
    setServingPrior(){
      const serving={releaseId:'code-only-prior',codeSha:'e'.repeat(40),catalogRevision:previous.catalogRevision,
        catalogSnapshotSha256:packet.receipt.snapshot_sha256,manifestSha256:'f'.repeat(64),versionReference:'00000000-0000-4000-8000-000000000008'};
      config.publication.servingPrior=serving;active.versions=[{version_id:serving.versionReference,percentage:100}];
      priorIdentity={release_id:serving.releaseId,code_sha:serving.codeSha,catalog_revision:serving.catalogRevision,
        catalog_snapshot_sha256:serving.catalogSnapshotSha256,manifest_sha256:serving.manifestSha256};
    },
    async configure(){await put(options.configPath,config);options.configSha256=sha256(await fs.readFile(options.configPath));
      Object.assign(workspaceOptions,{runId:config.runId,configSha256:options.configSha256,retention:config.retention,
        budgetCaps:{httpRequests:config.limits.requests,sqlStatements:config.limits.statements}});},
    async nextDayAfterExpiry(){
      const oldOptions={...workspaceOptions,retention:structuredClone(workspaceOptions.retention),budgetCaps:{...workspaceOptions.budgetCaps}};
      const old=await openRunWorkspace(oldOptions),budget=await old.budget(),manifestBytes=await fs.readFile(path.join(old.directory,'manifest.json'));
      clock=new Date(Date.parse(clock)+25*3600000).toISOString();const expired=await old.purgeExpired();assert.ok(expired.length>0);
      await assert.rejects(old.readCheckpoint(),/expired/);await old.close();
      const reopened=await openRunWorkspace(oldOptions);let seal;try{seal=await reopened.catalogSuccessor();assert.ok(seal?.persistent);
        assert.deepEqual(await reopened.budget(),budget);assert.deepEqual(await fs.readFile(path.join(reopened.directory,'manifest.json')),manifestBytes);
      }finally{await reopened.close();}
      priorIdentity=createReleaseIdentity(Buffer.from(`${JSON.stringify(manifest,null,2)}\n`));
      const previousVersion=targetVersion;targetVersion='00000000-0000-4000-8000-000000000005';
      assetAttemptBase=calls.assetAttempts;versionAttemptBase=calls.versionAttempts;upload=null;
      config.runId='test-weekly-day2';config.catalogRevision='weekly-r-day2';config.publication.releaseId='test-release-day2';
      config.publication.prior={directory:null,manifestSha256:priorIdentity.manifest_sha256,releaseId:seal.publication.releaseId,versionReference:previousVersion};
      config.cadence.day=clock.slice(0,10);delete config.credentials.openai;
      config.retention={reviewReference:'test-only/next-day-retention',rules:Object.fromEntries(Object.keys(config.retention.rules)
        .map(kind=>[kind,{maxAgeMs:86400000,notAfter:new Date(Date.parse(clock)+86400000).toISOString()}]))};
      const nextContext={envelopeSha256:sha256(seal.envelopeJson+'\n'),snapshotSha256:seal.snapshotSha256,
        projectionSha256:seal.projectionReceipt.projection_sha256,sourceExportSha256:seal.projectionReceipt.source_export_sha256,
        vectorSyncWatermark:sql.prepare('SELECT coalesce(max(sequence),0) n FROM vector_sync_outbox WHERE source_revision=?').get(JSON.parse(seal.envelopeJson).catalogRevision).n,
        publicationReceiptWatermark:sql.prepare('SELECT max(rowid) n FROM publication_receipts').get().n,priorPublication:seal.publication,
        cutoff:new Date(Date.parse(clock)+3600000).toISOString()};
      for(const [name,value]of Object.entries({previous:seal,context:nextContext})){const file=path.join(directory,`${config.runId}-${name}.json`);await put(file,value);
        config.inputs[name]={path:file,sha256:sha256(await fs.readFile(file)),observedAt:clock};}
      config.inputs.rights={...config.inputs.rights,observedAt:clock};options.configPath=path.join(directory,'config-day2.json');
      await put(options.configPath,config);options.configSha256=sha256(await fs.readFile(options.configPath));
      Object.assign(workspaceOptions,{runId:config.runId,configSha256:options.configSha256,retention:config.retention});
      return{oldOptions,budget,manifestBytes,seal};
    },
    loseWrite(){dropWrite=true;},tamper(fn){queryTamper=fn;},
    async run(command,approval,flags={}){route=fetch;return runCloudflareWeekly({...options,command,...(approval?{approval}:{}),...flags},dependencies);},
    async enableRuntimeDelta(){
      const objects=new Map();let serial=0;
      const store={async get(key){return objects.get(key)??null;},async putImmutable(key,bytes){
        const old=objects.get(key);if(old)assert.deepEqual(old.bytes,bytes);else objects.set(key,{bytes:Buffer.from(bytes),etag:'"'+(++serial)+'"'});return objects.get(key);},
        async compareAndSwap(key,etag,bytes){assert.equal(objects.get(key)?.etag??null,etag);const value={bytes:Buffer.from(bytes),etag:'"'+(++serial)+'"'};objects.set(key,value);return value;},
        async remove(key,etag){assert.match(key,/^runs\/[^/]+\/objects\/[a-f0-9]{64}\.json$/);assert.equal(objects.get(key)?.etag,etag);objects.delete(key);}};
      const exported=await exportRuntimeCatalog({snapshot:previous,releaseId:'runtime-prior',sourceCodeSha:codeSha,store,now:()=>Date.parse(clock),registerFinite:async()=>{}});
      const receipt={release_id:'runtime-prior',catalog_revision:previous.catalogRevision,code_sha:codeSha,completed_at:clock,
        manifest_json:encodePublicationIntent({releaseId:'runtime-prior',codeSha,catalogRevision:previous.catalogRevision,
          catalogSnapshotSha256:exported.sourceSnapshotSha256,manifestSha256:exported.dataSha256,vectorSyncWatermark:0,priorReleaseId:priorReleaseId,nextExpiry:null})};
      sql.prepare('INSERT INTO publication_receipts(release_id,catalog_revision,code_sha,completed_at,manifest_json) VALUES(?,?,?,?,?)')
        .run(receipt.release_id,receipt.catalog_revision,receipt.code_sha,receipt.completed_at,receipt.manifest_json);
      sql.prepare(`INSERT INTO catalog_runtime_publications(release_id,catalog_revision,data_sha256,source_snapshot_sha256,public_snapshot_sha256,owner_json,created_at)
        VALUES(?,?,?,?,?,'{}',?)`).run(receipt.release_id,receipt.catalog_revision,exported.dataSha256,exported.sourceSnapshotSha256,exported.publicSnapshotSha256,clock);
      sql.prepare('INSERT INTO catalog_runtime_head VALUES(1,?,1,1)').run(receipt.release_id);
      const history=Buffer.from(canonicalJson({kind:'test-only original native history',publication:priorReceipt})),nativeHistorySha256=sha256(history);
      await store.putImmutable('catalog-history/'+nativeHistorySha256+'.json',history);
      const seal={schemaVersion:1,kind:'runtime-delta-seal',envelopeJson:JSON.stringify(createSealedSnapshotEnvelope(previous)),snapshotSha256:packet.receipt.snapshot_sha256,
        publication:{releaseId:receipt.release_id,receiptSha256:sha256(canonicalJson(receipt))},dataSha256:exported.dataSha256,publicSnapshotSha256:exported.publicSnapshotSha256,
        projectionReceipt:packet.receipt,nativeHistorySha256,indexDelivery:'asynchronous',previousPublication:{releaseId:priorReleaseId,receiptSha256:sha256(canonicalJson(priorReceipt))},
        generation:Number(sql.prepare('SELECT generation FROM catalog_mutation_scopes').get().generation),scope,
        request:{schemaVersion:1,environment:scope.environment,sourceRevision:previous.catalogRevision,sourceDigest:packet.receipt.snapshot_sha256,
          codeSha,priorReleaseId:priorReleaseId,capturedAt:previous.generatedAt,cutoff:new Date(Date.parse(clock)+3600000).toISOString()}};
      runtimeDeltaSealBytes(seal);await put(config.inputs.previous.path,seal);config.inputs.previous.sha256=sha256(await fs.readFile(config.inputs.previous.path));
      const nextContext={...context,priorPublication:seal.publication,publicationReceiptWatermark:sql.prepare('SELECT max(rowid) n FROM publication_receipts').get().n};
      await put(config.inputs.context.path,nextContext);config.inputs.context.sha256=sha256(await fs.readFile(config.inputs.context.path));
      config.publication.runtimeCatalog={schemaVersion:1,mode:'public-delta',previousReleaseId:receipt.release_id,previousDataSha256:exported.dataSha256,homepageRevision:0};
      const picks=Array.from({length:24},(_,i)=>'pick-'+i);
      config.publication.homepage={schemaVersion:1,day:NOW.slice(0,10),anchors:picks.slice(0,6),rotation:picks.slice(6)};
      config.publication.prior={directory:null,manifestSha256:exported.dataSha256,releaseId:receipt.release_id,versionReference:PRIOR_VERSION};
      options.durable=store;workspaceOptions.durable=store;return{store,objects,seal};
    },
    async approve(){
      const changes=sql.prepare('SELECT * FROM products WHERE catalog_revision=? ORDER BY public_id').all(config.catalogRevision).map(row=>{
        const op=sql.prepare(`SELECT * FROM catalog_maintenance_operations WHERE run_id=? AND EXISTS(
          SELECT 1 FROM json_each(changes_json) c WHERE json_extract(c.value,'$.productId')=?) ORDER BY next_epoch DESC LIMIT 1`).get(config.runId,row.id);
        assert.ok(op,'Approval requires an actual immutable operation for every complete current row');
        return{publicId:row.public_id,operationId:op.operation_id,inputSha256:op.input_sha256,
          productSha256:sha256(canonicalJson({...row})),displaySha256:sha256(row.public_display_json??'null')};});
      const approval={schemaVersion:1,runId:config.runId,catalogRevision:config.catalogRevision,changes};
      const file=path.join(directory,`${config.runId}-explicit-reviewed-postphase.json`);await put(file,approval);return{path:file,sha256:sha256(await fs.readFile(file))};
    }};
}

test('COMPOSED runtime driver publishes a manual staff listing from its saved preparation without a supplier lookup',async t=>{
  const {prepareStaffProduct,staffReady}=await import('../scripts/catalog/staff-preparation.mjs');
  const {createOperatorStateStore}=await import('../scripts/catalog/operator-state-store.ts');
  const {manualAdmission}=await import('../scripts/catalog/manual-admission.mjs');
  const {prepareCatalogProducts}=await import('../scripts/catalog/prepare-products.mjs');
  const {generateProductEmbeddings}=await import('../scripts/ops/prefetch-catalog.mjs');
  const {providerEnvironment,scopedProviders}=await import('../scripts/catalog/run-cloudflare-weekly.ts');
  const f=await setup(t,{permanent:2,held:1}),{store}=await f.enableRuntimeDelta();
  const base=path.dirname(f.options.configPath),day=NOW.slice(0,10),asin='B000005000';
  const runtime={base,care:base+'/care',durable:store,state:createOperatorStateStore(base,store)};
  const payload={asin,manual:{listingUrl:'https://www.amazon.com/dp/'+asin,title:'Crab tape dispenser',
    description:'A crab holds a roll of tape between its claws.',inStockAt:NOW,photoSource:'Seller attachment',photoPermission:'Fixture seller permission'},
    photo:{format:'png',sha256:'a'.repeat(64),bytes:100}};
  const row={request_id:'test-manual-admission',created_at:NOW,payload_json:JSON.stringify(payload)};
  const env=await providerEnvironment(f.config,ref=>{
    assert.equal(ref.service,f.config.credentials.openai.service);
    return f.dependencies.resolveToken(ref);
  },true,false);
  const prepare=({manual,tag,...input})=>scopedProviders(env,()=>prepareCatalogProducts({
    ...input,...manualAdmission(manual,tag,input.evidence,generateProductEmbeddings)
  }));
  await prepareStaffProduct({runtime,repository:f.dependencies.repository,source:f.config.codeSha,db:f.local,row,day,now:f.now,prepare});
  const pin=await staffReady(runtime,day,asin),file=path.join(base,'staff.json');
  await put(file,pin);
  f.dependencies.staffRuntime=runtime;
  f.config.inputs.staffPreparation={path:file,sha256:sha256(await fs.readFile(file)),observedAt:NOW};
  f.config.publication.releaseId=f.config.runId;
  f.config.cadence={day,featuredIds:[],runKey:f.config.runId,admitAsins:[asin]};
  f.config.backfillLimit=0;await f.configure();
  const applied=await f.run('start',undefined,{publicationOnly:true});
  assert.equal(applied.reason,'awaiting_reviewed_approval',JSON.stringify(applied));
  const result=await f.run('resume',await f.approve(),{publicationOnly:true});
  assert.equal(result.state,'finalized',JSON.stringify(result));
  assert.equal(f.calls.getItems+f.calls.search+f.calls.chat,0);
  assert.equal(f.calls.embedding,1);
  assert.equal(f.sql.prepare("SELECT count(*) n FROM content_admin_requests WHERE resource='/collections/homepage'").get().n,0,
    'a staff addition must not consume the revision reserved by the morning editor');
  const head=f.sql.prepare('SELECT * FROM catalog_runtime_head').get();
  assert.equal(head.release_id,f.config.publication.releaseId);
  const {data_sha256,catalog_revision}=f.sql.prepare('SELECT * FROM catalog_runtime_publications WHERE release_id=?').get(head.release_id);
  const data=JSON.parse((await store.get('public-catalog/'+data_sha256+'.json')).bytes);
  const p=data.snapshot.products.find(p=>p.id===asin);
  assert.equal(p.title,payload.manual.title);assert.equal(p.description,payload.manual.description);
  assert.equal(p.imageUrl,'/images/product-media/'+asin+'/'+payload.photo.sha256+'.png');
  assert.equal(p.affiliateUrl,payload.manual.listingUrl+'?tag=goose-gifts-37-20');
  assert.ok(!JSON.stringify(data).includes(payload.manual.photoPermission));
  assert.ok(!JSON.stringify(data).includes(payload.manual.photoSource));
  assert.ok(f.sql.prepare('SELECT 1 FROM catalog_public_products WHERE catalog_revision=? AND product_id=?').get(catalog_revision,asin));
});

for(const late of [false,true])test('COMPOSED runtime driver prepares owner-free then publishes the same saved cohort without providers or index waits'+(late?' after expiry':''),async t=>{
  const f=await setup(t,{permanent:2,held:1}),runtime=await f.enableRuntimeDelta();
  f.config.publication.releaseId=f.config.runId;
  f.config.cadence={day:'2026-10-20',featuredIds:[],runKey:f.config.runId,automation:{schemaVersion:1,refreshIds:[ID],discovery:false}};
  f.config.backfillLimit=0;delete f.config.credentials.openai;await f.configure();
  const originalRows=canonicalJson(f.sql.prepare('SELECT * FROM products ORDER BY id').all());
  const guarded=await f.run('start',undefined,{publicationOnly:true});assert.equal(guarded.errorCode,'catalog_preparation_required');
  assert.equal(f.calls.getItems+f.calls.search+f.calls.chat+f.calls.embedding,0,'publisher cannot begin product preparation');
  const staged=await f.run('resume',undefined,{prepareOnly:true});assert.equal(staged.state,'prepared',JSON.stringify(staged));
  assert.equal(await readMutationOwner(f.local,{environment:f.config.environment,indexName:f.config.vectorIndex.name}),null);
  assert.equal(canonicalJson(f.sql.prepare('SELECT * FROM products ORDER BY id').all()),originalRows,'preparation changes no product rows');
  const paid=structuredClone(f.calls);assert.equal((await f.run('resume',undefined,{prepareOnly:true})).state,'prepared');
  assert.equal(f.calls.getItems,paid.getItems);assert.equal(f.calls.chat+f.calls.embedding,0);
  const applied=await f.run('resume',undefined,{publicationOnly:true});assert.equal(applied.reason,'awaiting_reviewed_approval',JSON.stringify(applied));
  assert.equal(f.calls.getItems,paid.getItems);const approval=await f.approve();
  if(late){
    f.advance(25*3600000);
    f.tamper((q,rows)=>{if(q.sql.includes('json_each(o.changes_json)'))rows.length=0;});
    await assert.rejects(f.run('resume',approval,{publicationOnly:true}),/weekly_recovery_approval/);
    assert.equal(f.sql.prepare('SELECT release_id FROM catalog_runtime_head').get().release_id,'runtime-prior');
    f.tamper(undefined);
  }
  const result=await f.run('resume',approval,{publicationOnly:true});assert.equal(result.state,'finalized',JSON.stringify(result));
  assert.equal(result.catalogSeal.kind,'runtime-delta-seal');assert.equal(result.catalogSeal.nativeHistorySha256,runtime.seal.nativeHistorySha256);
  assert.equal(f.calls.getItems,paid.getItems);assert.equal(f.calls.chat+f.calls.embedding+f.calls.search,0);
  const events=[...runtime.objects].filter(([key])=>key.includes('/events/')).map(([,object])=>JSON.parse(object.bytes).event);
  assert.ok(events.some(event=>event.type==='reserve'&&event.previousUsage));
  assert.ok(events.some(event=>event.type==='publication-checkpoint'&&event.phaseJournal
    &&event.charge?.type==='reserve'&&event.charge.previousUsage));
  assert.equal(result.budget.unconfirmedRequests,0);
  const edition=f.sql.prepare("SELECT payload_json FROM catalog_runtime_collections WHERE name='/collections/homepage'").get();
  assert.deepEqual(JSON.parse(edition.payload_json).edition,f.config.publication.homepage);
  assert.equal(f.calls.upsert+f.calls.delete+f.calls.build+f.calls.upload+f.calls.activate,0);
  assert.equal(f.sql.prepare('SELECT release_id FROM catalog_runtime_head').get().release_id,f.config.publication.releaseId);
  assert.equal(f.sql.prepare('SELECT state FROM catalog_build_requests WHERE release_id=?').get(f.config.publication.releaseId).state,'resolved');
  assert.equal(await readMutationOwner(f.local,{environment:f.config.environment,indexName:f.config.vectorIndex.name}),null);
  assert.equal(f.sql.prepare('SELECT count(*) n FROM products').get().n,3);
  const {timings_ms:timings}=JSON.parse(f.sql.prepare('SELECT finish_json FROM catalog_run_telemetry WHERE run_id=?').get(f.config.runId).finish_json);
  assert.ok(timings.productApplication>0);
  for(const key of ['applicationD1Reserve','applicationD1Request','applicationD1Settle','applicationIntentJournal'])
    assert.ok(Number.isSafeInteger(timings[key])&&timings[key]>=0,key);
  assert.equal(Object.hasOwn(timings,'applicationD1Engine'),false,'missing provider durations are not zero');
  const before=structuredClone(f.calls);assert.equal((await f.run('resume',undefined,{publicationOnly:true})).state,'finalized');
  assert.deepEqual(f.calls,before,'finalized readback cannot replay any provider work');
});

test('acknowledged native indexing waits resume the same publication without repeating provider phases',async t=>{
  const f=await setup(t);
  assert.equal((await f.run('start')).reason,'awaiting_reviewed_approval');
  const approval=await f.approve();f.mode.nativeProcessingPending=true;
  const first=await f.run('resume',approval);
  assert.equal(first.state,'pending');assert.equal(first.errorCode,'not_visible');
  const paid=Object.fromEntries(['getItems','search','chat','embedding'].map(k=>[k,f.calls[k]]));
  const delivery=f.sql.prepare("SELECT delivery_id,attempts,mutation_reference FROM catalog_vector_deliveries WHERE status='pending'").get();
  assert.equal(delivery.attempts,1);assert.ok(delivery.mutation_reference);
  f.mode.nativeProcessingPending=false;
  const result=await f.run('resume',approval);
  assert.equal(result.state,'finalized',JSON.stringify(weeklyCommandSummary(result)));
  for(const [k,v]of Object.entries(paid))assert.equal(f.calls[k],v);
  assert.equal(f.sql.prepare('SELECT attempts FROM catalog_vector_deliveries WHERE delivery_id=?').get(delivery.delivery_id).attempts,1);
});

test('acknowledged indexing waits in the same driver without rehydrating or repeating provider phases',async t=>{
  const f=await setup(t);
  assert.equal((await f.run('start')).reason,'awaiting_reviewed_approval');
  const approval=await f.approve();f.mode.nativeProcessingPending=true;
  const paid=Object.fromEntries(['getItems','search','chat','embedding'].map(k=>[k,f.calls[k]]));
  let waits=0,delivery;
  f.dependencies.wait=async ms=>{
    assert.equal(ms,45000);waits++;
    delivery=f.sql.prepare("SELECT delivery_id,attempts,mutation_reference FROM catalog_vector_deliveries WHERE status='pending'").get();
    assert.equal(delivery.attempts,1);assert.ok(delivery.mutation_reference);
    f.mode.nativeProcessingPending=false;
  };
  f.dependencies.checkpointSaved=async({checkpoint})=>{
    if(checkpoint.checkpoint.phase==='publishing')throw Error('fixture_visibility_proved');
  };
  await assert.rejects(f.run('resume',approval),/fixture_visibility_proved/);
  assert.equal((await fullCheckpoint(f.workspaceOptions)).checkpoint.phase,'publishing');
  assert.equal(waits,1);
  for(const [k,v]of Object.entries(paid))assert.equal(f.calls[k],v);
  assert.equal(f.sql.prepare('SELECT attempts FROM catalog_vector_deliveries WHERE delivery_id=?').get(delivery.delivery_id).attempts,1);
});

test('prepared freezing revision reuses its verified request and resumes without provider replay',async t=>{
  const f=await setup(t);assert.equal((await f.run('start')).reason,'awaiting_reviewed_approval');
  const approval=await f.approve(),paid=Object.fromEntries(['getItems','search','chat','embedding'].map(k=>[k,f.calls[k]]));
  f.dependencies.checkpointSaved=async({checkpoint})=>{
    if(checkpoint.checkpoint.pins.preparedRevision)throw Error('fixture_prepared_pause');
  };
  await assert.rejects(f.run('resume',approval),/fixture_prepared_pause/);
  const paused=await fullCheckpoint(f.workspaceOptions);assert.equal(paused.checkpoint.phase,'freezing');assert.ok(paused.checkpoint.pins.preparedRevision);
  f.dependencies.checkpointSaved=async({checkpoint})=>{if(checkpoint.checkpoint.phase==='publishing')throw Error('fixture_prepared_verified');};
  await assert.rejects(f.run('resume',approval),/fixture_prepared_verified/);
  assert.equal((await fullCheckpoint(f.workspaceOptions)).checkpoint.phase,'publishing');
  for(const [key,value]of Object.entries(paid))assert.equal(f.calls[key],value);
});

test('same routine publication recovers a committed projection seal without repeating providers',async t=>{
  const f=await setup(t,{permanent:22,held:2,authenticPrior:true,realTransport:true});
  f.config.cadence={day:'2026-10-20',featuredIds:[ID]};f.config.backfillLimit=0;await f.configure();
  assert.equal((await f.run('start')).reason,'awaiting_reviewed_approval');
  const approval=await f.approve();f.mode.loseProjectionSealRead=true;
  await assert.rejects(f.run('resume',approval),/vector_delivery_failed|cohort_failed/);
  const old=(await fullCheckpoint(f.workspaceOptions)).checkpoint;
  const actual=await readMutationOwner(f.local,old.owner);
  assert.equal(old.phase,'freezing');assert.equal(actual.epoch,old.owner.epoch+1);assert.equal(old.pins.preparedRevision,undefined);
  const providerCounts=()=>Object.fromEntries(['getItems','search','chat','embedding','merchantApiHttp','modelHttp'].map(k=>[k,f.calls[k]]));
  const before=providerCounts();
  const result=await f.run('resume',approval);assert.equal(result.state,'finalized',JSON.stringify(result));
  assert.deepEqual(providerCounts(),before);
  assert.equal(result.budget.unconfirmedRequests,1);assert.equal(f.calls.upload,1);assert.equal(f.calls.activate,1);
  assert.equal((await readMutationOwner(f.local,old.owner)),null);
});
test('AUTHENTIC small whole runner consumes genuine permanent native predecessor and journals its successor',async t=>{
  const f=await setup(t,{permanent:22,held:2,authenticPrior:true,realTransport:true,at:'2026-10-19T18:00:00.000Z'});
  f.config.cadence={day:'2026-10-19',featuredIds:Array.from({length:10},(_,i)=>`B${String(11+i).padStart(9,'0')}`)};f.config.backfillLimit=0;
  f.config.limits={requests:5000,statements:15000,reportedRowsRead:2000000,reportedRowsWritten:50000};
  await put(f.options.configPath,f.config);f.options.configSha256=sha256(await fs.readFile(f.options.configPath));
  f.workspaceOptions.configSha256=f.options.configSha256;f.workspaceOptions.budgetCaps={httpRequests:5000,sqlStatements:15000};
  const native=new Map([...f.index].map(([id,v])=>[id,structuredClone(v)]));
  assert.equal((await f.run('start')).reason,'awaiting_reviewed_approval');
  const result=await f.run('resume',await f.approve());
  t.diagnostic(JSON.stringify({scenario:'authentic-small',result:weeklyCommandSummary(result),calls:f.calls}));
  assert.equal(result.state,'finalized',JSON.stringify(result));assert.ok(result.catalogSeal.persistent);
  assert.equal(result.catalogSeal.persistent.inventory.length,24);
  assert.equal(f.calls.delete,0);
  const retainedNative=new Set(result.catalogSeal.persistent.nativeHistory.flatMap(group=>group.ids));
  for(const id of native.keys())assert.ok(retainedNative.has(id),`Original native history missing ${id}`);
  const missingNative=[...native.keys()].filter(id=>!f.index.has(id));
  assert.deepEqual(missingNative,[],JSON.stringify({missingNative,
    products:missingNative.map(id=>{const row=f.sql.prepare('SELECT id,is_active,editorial_status,public_display_json FROM products WHERE public_id=?').get(id);
      const display=JSON.parse(row.public_display_json);return{...row,public_display_json:undefined,public:Boolean(display),permanent:Boolean(display&&(display.eligibleUntil===null||display.persistent))};}),
    vectorOperations:f.sql.prepare('SELECT public_id,operation,status FROM vector_sync_outbox ORDER BY sequence').all()}));
  for(const [id,v]of native)assert.deepEqual(f.index.get(id),v);
  const ws=await openRunWorkspace(f.workspaceOptions);try{assert.deepEqual(await ws.catalogSuccessor(),result.catalogSeal);}finally{await ws.close();}
});

test('Monday discovery publishes through a real permanent predecessor without pre-seeded discovery grants',async t=>{
  const f=await setup(t,{permanent:22,held:2,discovered:1,authenticPrior:true,realTransport:true,
    reviewedDiscoveryRights:false,at:'2026-10-19T18:00:00.000Z'});
  f.config.cadence={day:'2026-10-19',featuredIds:Array.from({length:10},(_,i)=>`B${String(11+i).padStart(9,'0')}`)};
  f.config.backfillLimit=0;
  f.config.limits={requests:5000,statements:12000,reportedRowsRead:1500000,reportedRowsWritten:30000};
  await f.configure();
  const originalIds=f.previous.products.map(p=>p.publicId),native=new Map([...f.index].map(([id,v])=>[id,structuredClone(v)]));
  const started=await f.run('start');
  assert.equal(started.reason,'awaiting_reviewed_approval',JSON.stringify(weeklyCommandSummary(started)));
  const row=f.sql.prepare("SELECT * FROM products WHERE id='B000005000'").get();
  assert.equal(row.editorial_status,'short_ready');
  const display=JSON.parse(row.public_display_json),rights=JSON.parse(row.rights_json);
  assert.ok(display.persistent);assert.equal(display.persistent.eligibleUntil,null);
  assert.equal(display.description,display.persistent.description);
  assert.equal(display.persistent.imageUrl,'/images/gift-placeholder.svg');
  assert.equal(rights.imageUrl.basis,'merchant');
  assert.match(rights.persistent.description.reference,/^[a-zA-Z0-9._:/-]+$/);
  const result=await f.run('resume',await f.approve());
  assert.equal(result.state,'finalized',JSON.stringify(weeklyCommandSummary(result)));
  const envelope=JSON.parse(result.catalogSeal.envelopeJson);
  assert.equal(envelope.products.length,23);assert.equal(envelope.heldProducts.length,2);
  for(const id of originalIds)assert.ok(envelope.products.includes(id));
  assert.ok(envelope.products.includes(row.public_id));
  assert.equal(f.calls.delete,0);
  for(const [id,vector]of native)assert.deepEqual(f.index.get(id),vector);
  const ws=await openRunWorkspace(f.workspaceOptions);
  try{assert.deepEqual(await ws.catalogSuccessor(),result.catalogSeal);}finally{await ws.close();}
});

async function authenticCycle(t,{full=false,realUpload=true}={}){
  const limits={requests:6000,statements:12000,reportedRowsRead:3000000,reportedRowsWritten:40000};
  const f=await setup(t,{permanent:full?3352:22,held:full?31:2,discovered:full?20:0,authenticPrior:true,
    reviewedDiscoveryRights:false,realTransport:true,realUpload,at:'2026-10-19T18:00:00.000Z'});
  f.config.cadence={day:'2026-10-19',featuredIds:Array.from({length:10},(_,i)=>`B${String(11+i).padStart(9,'0')}`)};
  f.config.backfillLimit=0;f.config.limits={...limits};await f.configure();
  const held=canonicalJson(f.sql.prepare('SELECT * FROM products WHERE is_active=0 ORDER BY public_id').all());
  const ids=f.previous.products.map(p=>p.publicId),native=new Map([...f.index].map(([id,v])=>[id,structuredClone(v)]));
  let previous;
  for(let day=1;day<=2;day++){
    assert.deepEqual(f.config.limits,limits);
    assert.deepEqual(f.workspaceOptions.budgetCaps,{httpRequests:limits.requests,sqlStatements:limits.statements});
    amazonCreators.clearToken();f.mode.merchantUnauthorized=true;if(day===1)f.mode.modelTransientError=true;
    const before=structuredClone(f.calls),wireBefore=structuredClone(f.wire),start=await f.run('start');
    assert.equal(start.reason,'awaiting_reviewed_approval',JSON.stringify(start));const approval=await f.approve();
    assert.equal(JSON.parse(await fs.readFile(approval.path)).changes.length,day===1&&full?30:10);
    let result;if(day===1){f.mode.loseFinishReadback=true;await assert.rejects(f.run('resume',approval),/catalog_d1_result_unknown/);
      const paid=structuredClone(f.calls);result=await f.run('resume');
      for(const key of ['getItems','search','modelHttp','upsert','activate','upload','build'])assert.equal(f.calls[key],paid[key]);
    }else result=await f.run('resume',approval);
    const delta=Object.fromEntries(Object.keys(before).map(k=>[k,f.calls[k]-before[k]]));
    const wire=Object.fromEntries(Object.keys(wireBefore).map(category=>[category,Object.fromEntries(Object.keys(wireBefore[category])
      .map(k=>[k,f.wire[category][k]-wireBefore[category][k]]))]));
    t.diagnostic(JSON.stringify({scenario:`AUTHENTIC ${full?'full3383':'small24'} ${day===1?(full?'Monday10+20':'Monday10+0'):'daily10 after expiry'}`,
      limits,result:weeklyCommandSummary(result),budget:result.budget,calls:delta,wire,
      rowCost:'Synthetic returned rows/SQLite changes, NOT D1 billed scans/index writes; no live headroom assertion'}));
    assert.equal(result.state,'finalized',JSON.stringify(weeklyCommandSummary(result)));
    assert.equal(result.budget.httpRequests,delta.http);assert.equal(result.budget.sqlStatements,delta.sql);
    assert.ok(result.budget.httpRequests<=limits.requests);assert.ok(result.budget.sqlStatements<=limits.statements);
    assert.ok(result.budget.knownRowsRead<=limits.reportedRowsRead);assert.ok(result.budget.knownRowsWritten<=limits.reportedRowsWritten);
    assert.equal(result.budget.unconfirmedRequests,day===1?1:0);assert.equal(wire.cloudflare.requests,delta.http);
    assert.equal(delta.build,1);assert.equal(delta.upload,1);assert.equal(delta.activate,1);assert.equal(delta.finish,1);
    if(realUpload){assert.ok(delta.assetAttempts>=2);assert.equal(delta.versionAttempts,2);assert.equal(delta.uploadHttp,5+delta.assetAttempts);}
    assert.equal(delta.merchantRetries,1);assert.equal(delta.merchantAuthHttp,2);
    if(day===2)assert.equal(delta.modelHttp+delta.search,0);
    assert.equal(f.sql.prepare('SELECT phase FROM catalog_mutation_scopes').get().phase,'idle');
    assert.equal(f.sql.prepare('SELECT state FROM catalog_build_requests WHERE release_id=?').get(f.config.publication.releaseId).state,'resolved');
    assert.equal(f.sql.prepare('SELECT count(*) n FROM publication_receipts WHERE release_id=?').get(f.config.publication.releaseId).n,1);
    assert.equal(canonicalJson(f.sql.prepare('SELECT * FROM products WHERE is_active=0 ORDER BY public_id').all()),held);
    assert.equal(result.catalogSeal.persistent.inventory.length,(full?3383:24)+(full?20:0));
    const publicIds=f.sql.prepare('SELECT public_id FROM catalog_public_products WHERE catalog_revision=?').all(f.config.catalogRevision).map(p=>p.public_id);
    assert.equal(publicIds.length,(full?3352:22)+(full?20:0));for(const id of ids)assert.ok(publicIds.includes(id));
    for(const [id,v]of native){assert.deepEqual(f.index.get(id),v);assert.ok(Object.is(f.index.get(id).values[0],-0));}
    for(const vector of f.index.values()){assert.ok(Object.is(vector.values[0],-0));assert.equal(nativeHash(vector.values),vector.metadata.vectorBytesSha256);}
    const paid=structuredClone(f.calls),again=await f.run('resume');assert.equal(again.state,'finalized');assert.deepEqual(again.catalogSeal,result.catalogSeal);assert.deepEqual(f.calls,paid);
    if(day===1){previous=await f.nextDayAfterExpiry();assert.equal(previous.budget.unconfirmedRequests,1);}
    else{const old=await openRunWorkspace(previous.oldOptions);try{assert.deepEqual(await old.budget(),previous.budget);
      assert.deepEqual(await old.catalogSuccessor(),previous.seal);assert.deepEqual(await fs.readFile(path.join(old.directory,'manifest.json')),previous.manifestBytes);
    }finally{await old.close();}}
  }
}
test('AUTHENTIC small complete build upload successor and next-day runner',capacityCase,t=>authenticCycle(t));
test('AUTHENTIC full complete Monday daily build upload shared-ledger successor',capacityCase,t=>authenticCycle(t,{full:true}));

test('pinned daily D1 uses one existing refresh with no model credential, then waits for real publication and does not repeat',async t=>{
  const f=await setup(t,{permanent:1});
  f.config.cadence={day:'2026-10-20',featuredIds:[ID]};f.config.backfillLimit=0;delete f.config.credentials.openai;
  await put(f.options.configPath,f.config);f.options.configSha256=sha256(await fs.readFile(f.options.configPath));
  f.workspaceOptions.configSha256=f.options.configSha256;
  const resolves=[];const dependencies={...f.dependencies,async resolveToken(ref){resolves.push(ref.service);return f.dependencies.resolveToken(ref);}};
  const result=await runCloudflareWeekly({...f.options,command:'start',cadenceOnly:true},dependencies);
  assert.equal(result.state,'pending');assert.equal(result.phase,'phases_complete');
  assert.equal(f.calls.getItems,1);assert.equal(f.calls.search,0);assert.equal(f.calls.chat,0);assert.equal(f.calls.embedding,0);
  assert.equal(resolves.some(s=>s.endsWith('openai')),false);assert.equal(f.calls.upload,0);assert.equal(f.calls.activate,0);
  assert.equal(f.sql.prepare('SELECT status FROM catalog_runs WHERE id=?').get(f.config.runId).status,'running');
  const before={...f.calls};
  assert.equal((await runCloudflareWeekly({...f.options,command:'resume',cadenceOnly:true},dependencies)).state,'pending');
  assert.deepEqual(f.calls.getItems,before.getItems);assert.equal(f.calls.chat,0);
  f.config.runId='same-day-other-run';await put(f.options.configPath,f.config);f.options.configSha256=sha256(await fs.readFile(f.options.configPath));
  assert.equal((await runCloudflareWeekly({...f.options,command:'start',cadenceOnly:true},dependencies)).state,'skipped');
  assert.equal(f.calls.getItems,1);
});

// The former full-catalog probes asserted refusal at800HTTP/1200SQL. Those
// estimates are now advisory for routine care. The positive small-cycle test
// below covers estimate crossings; full build/upload capacity remains in the
// authentic successor probes above, not obsolete quota-stop assertions.

test('real merchant client counts cold authorization and its single401 refresh without repeating the reserved daily phase',async t=>{
  const f=await setup(t,{permanent:1,realTransport:true});f.config.cadence={day:'2026-10-20',featuredIds:[ID]};
  f.config.backfillLimit=0;delete f.config.credentials.openai;f.mode.merchantUnauthorized=true;
  await put(f.options.configPath,f.config);f.options.configSha256=sha256(await fs.readFile(f.options.configPath));
  f.workspaceOptions.configSha256=f.options.configSha256;
  const result=await f.run('start');assert.equal(result.reason,'awaiting_reviewed_approval',JSON.stringify(result));
  assert.equal(f.calls.getItems,1);assert.equal(f.calls.search+f.calls.modelHttp,0);
  assert.equal(f.calls.merchantAuthHttp,2);assert.equal(f.calls.merchantApiHttp,2);assert.equal(f.calls.merchantRetries,1);
  const paid=structuredClone(f.calls);assert.equal((await f.run('resume')).reason,'awaiting_reviewed_approval');
  for(const key of ['getItems','search','modelHttp','merchantAuthHttp','merchantApiHttp','merchantRetries'])assert.equal(f.calls[key],paid[key]);
});

test('SMALL actual build and upload capacity harness',capacityCase,async t=>{
  const f=await setup(t,{permanent:1,held:1,realTransport:true,realUpload:true});f.config.cadence={day:'2026-10-20',featuredIds:[ID]};
  f.config.backfillLimit=0;delete f.config.credentials.openai;
  f.config.limits={requests:5000,statements:15000,reportedRowsRead:1_000_000,reportedRowsWritten:50_000};
  await put(f.options.configPath,f.config);f.options.configSha256=sha256(await fs.readFile(f.options.configPath));f.workspaceOptions.configSha256=f.options.configSha256;
  f.workspaceOptions.budgetCaps={httpRequests:5000,sqlStatements:15000};
  assert.equal((await f.run('start')).reason,'awaiting_reviewed_approval');const result=await f.run('resume',await f.approve());
  t.diagnostic(JSON.stringify({result:weeklyCommandSummary(result),calls:f.calls,wire:f.wire}));assert.equal(result.state,'finalized',JSON.stringify(weeklyCommandSummary(result)));
});

for(const monday of [false,true])test(`SUCCESS capacity probe full2359 ${monday?'Monday10+20':'daily10'} actual upload/client transport`,capacityCase,async t=>{
  const f=await setup(t,{permanent:2359,held:1024,discovered:monday?20:0,realTransport:true,realUpload:true,at:monday?'2026-10-19T18:00:00.000Z':NOW});
  f.config.cadence={day:monday?'2026-10-19':'2026-10-20',featuredIds:Array.from({length:10},(_,i)=>`B${String(i+1).padStart(9,'0')}`)};
  f.config.backfillLimit=0;f.config.limits={requests:5000,statements:15000,reportedRowsRead:1_000_000,reportedRowsWritten:50_000};
  f.mode.merchantUnauthorized=true;if(monday)f.mode.modelTransientError=true;
  if(!monday)delete f.config.credentials.openai;
  await put(f.options.configPath,f.config);f.options.configSha256=sha256(await fs.readFile(f.options.configPath));
  f.workspaceOptions.configSha256=f.options.configSha256;f.workspaceOptions.budgetCaps={httpRequests:5000,sqlStatements:15000};
  const initial=f.previous.products.map(p=>p.publicId),beforeHold=sha256(canonicalJson(f.sql.prepare('SELECT * FROM products WHERE is_active=0 ORDER BY public_id').all()));
  const start=await f.run('start');assert.equal(start.reason,'awaiting_reviewed_approval',JSON.stringify(start));
  const approval=await f.approve();assert.equal(JSON.parse(await fs.readFile(approval.path)).changes.length,monday?30:10);
  const result=await f.run('resume',approval);
  t.diagnostic(JSON.stringify({scenario:monday?'successful Monday10+20/full2359':'successful daily10/full2359',result:weeklyCommandSummary(result),calls:f.calls,wire:f.wire,
    prior:'Generic permanent display prior; NOT genuine permanent native predecessor acceptance',rowCost:'Synthetic returned/SQLite rows, NOT billed D1 scans/index writes'}));
  assert.equal(result.state,'finalized',JSON.stringify(weeklyCommandSummary(result)));assert.equal(f.calls.build,1);assert.equal(f.calls.upload,1);assert.equal(f.calls.activate,1);
  assert.ok(f.calls.assetAttempts>=2);assert.equal(f.calls.versionAttempts,2);assert.equal(f.calls.uploadHttp,5+f.calls.assetAttempts);
  assert.equal(result.budget.httpRequests,f.calls.http);assert.equal(result.budget.sqlStatements,f.calls.sql);assert.equal(result.budget.unconfirmedRequests,0);
  assert.equal(f.sql.prepare('SELECT phase FROM catalog_mutation_scopes').get().phase,'idle');
  const published=JSON.parse((await fs.readFile(f.config.inputs.previous.path)).toString());assert.deepEqual(published.products.map(p=>p.publicId),initial);
  const projections=f.sql.prepare('SELECT public_id FROM catalog_public_products WHERE catalog_revision=? ORDER BY public_id').all(f.config.catalogRevision);
  assert.equal(projections.length,2359+(monday?20:0));for(const id of initial)assert.ok(projections.some(p=>p.public_id===id));
  assert.equal(sha256(canonicalJson(f.sql.prepare('SELECT * FROM products WHERE is_active=0 ORDER BY public_id').all())),beforeHold);
  const paid=structuredClone(f.calls);assert.equal((await f.run('resume')).state,'finalized');assert.deepEqual(f.calls,paid);
});

test('routine SQL estimate crossing preserves costs and reaches review without provider replay',async t=>{
  const f=await setup(t,{permanent:1});f.config.cadence={day:'2026-10-20',featuredIds:[ID]};
  f.config.backfillLimit=0;f.config.limits={requests:800,statements:40};delete f.config.credentials.openai;
  await put(f.options.configPath,f.config);f.options.configSha256=sha256(await fs.readFile(f.options.configPath));
  f.workspaceOptions.configSha256=f.options.configSha256;f.workspaceOptions.budgetCaps={httpRequests:800,sqlStatements:40};
  f.workspaceOptions.requestLimit='observe';
  const result=await f.run('start');assert.equal(result.state,'pending');assert.equal(result.reason,'awaiting_reviewed_approval');
  const report=await readRunWorkspace(f.workspaceOptions);assert.ok(report.budget.sqlStatements>40);
  assert.equal(report.budget.httpRequests,f.calls.http);
  assert.equal(report.budget.sqlStatements,f.calls.sql);assert.equal(report.budget.unconfirmedRequests,0);
  const calls=structuredClone(f.calls),budget=structuredClone(report.budget);
  assert.equal((await f.run('resume')).reason,'awaiting_reviewed_approval');
  for(const key of ['getItems','search','chat','embedding','upsert','delete','build','upload','activate'])assert.equal(f.calls[key],calls[key]);
  const after=(await readRunWorkspace(f.workspaceOptions)).budget;
  assert.ok(after.httpRequests>=budget.httpRequests);assert.ok(after.sqlStatements>=budget.sqlStatements);
  assert.equal(after.unconfirmedRequests,0);
  assert.equal(f.calls.upload+f.calls.activate,0);
});

test('reported D1 usage excess retains the known cost and checkpoints attention without another diagnostic read',async t=>{
  const f=await setup(t);f.mode.reportedUsageExceeded=true;
  const result=await f.run('start');assert.equal(result.state,'attention');assert.equal(result.phase,'attention');
  assert.equal(result.errorCode,'catalog_d1_reported_usage_exceeded');
  const report=await readRunWorkspace(f.workspaceOptions);assert.equal((await fullCheckpoint(f.workspaceOptions)).checkpoint.state.errorCode,result.errorCode);
  assert.ok(report.budget.knownRowsRead>1_000_000);assert.equal(report.budget.unconfirmedRequests,0);
  assert.equal(report.budget.httpRequests,f.calls.http);assert.equal(report.budget.sqlStatements,f.calls.sql);
  const calls=structuredClone(f.calls),budget=structuredClone(report.budget);
  assert.equal((await f.run('resume')).state,'attention');assert.deepEqual(f.calls,calls);
  assert.deepEqual((await readRunWorkspace(f.workspaceOptions)).budget,budget);
  assert.equal(f.calls.getItems+f.calls.search+f.calls.chat+f.calls.embedding+f.calls.build+f.calls.upload+f.calls.activate,0);
});

test('adopted expired-context daily resumes new source through actual normal publication without provider replay or old config edits',async t=>{
  const f=await setup(t,{permanent:22,held:2,authenticPrior:true,realTransport:true});
  f.config.cadence={day:'2026-10-20',featuredIds:Array.from({length:10},(_,i)=>`B${String(11+i).padStart(9,'0')}`)};
  // Routine identity-only prior mode does not repackage yesterday's bodies.
  f.config.publication.prior.directory=null;
  f.config.backfillLimit=0;f.config.limits={requests:5000,statements:12000,reportedRowsRead:1500000,reportedRowsWritten:30000};
  delete f.config.credentials.openai;
  // Distinguish publication permission from still-valid supplier evidence.
  // The fixture's finite overlays last an hour; expire only its ten-minute
  // publication context, never lengthen or backdate an evidence deadline.
  const input=JSON.parse(await fs.readFile(f.config.inputs.context.path));
  input.cutoff=new Date(Date.parse(f.now())+10*60000).toISOString();await put(f.config.inputs.context.path,input);
  f.config.inputs.context.sha256=sha256(await fs.readFile(f.config.inputs.context.path));await f.configure();
  assert.equal((await f.run('start')).reason,'awaiting_reviewed_approval');
  const oldConfig=await fs.readFile(f.options.configPath),oldCode=f.config.codeSha,oldRoot=f.dependencies.repository;
  const newRoot=path.join(path.dirname(oldRoot),'adopted-source');await fs.cp(oldRoot,newRoot,{recursive:true});
  await put(path.join(newRoot,'reviewed-executor.txt'),'Synthetic independently reviewed continuation');
  const git=(...args)=>execFileSync('git',args,{cwd:newRoot,encoding:'utf8'}).trim();git('add','.');git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-qm','New reviewed fixture executor');
  const nextCode=git('rev-parse','HEAD'),effective={...f.config,codeSha:nextCode,publication:{...f.config.publication,codeSha:nextCode,sourceRoot:newRoot}};
  const file=path.join(path.dirname(f.options.configPath),'effective-config.json');await put(file,effective);
  const fileSha=sha256(await fs.readFile(file));f.advance(30*60000);
  let w=await openRunWorkspace(f.workspaceOptions);const originalManifest=await fs.readFile(path.join(w.directory,'manifest.json'));
  const cp=await w.readCheckpoint(),oldContext=await w.readArtifact(cp.checkpoint.pins.context),header=JSON.parse(await fs.readFile(path.join(w.directory,cp.checkpoint.pins.context.reference)));
  const nextContext={...oldContext,cutoff:new Date(Date.parse(f.now())+3600000).toISOString()},contextHash=sha256(canonicalJson(nextContext));
  const draft={schemaVersion:1,kind:'catalog-execution-adoption-v1',original:{manifestSha256:w.manifestSha256,configSha256:f.options.configSha256,codeSha:oldCode,sourceRoot:oldRoot,
    checkpointSha256:cp.sha256,owner:cp.checkpoint.owner,context:cp.checkpoint.pins.context,journal:JSON.parse(await fs.readFile(path.join(w.directory,'head.json'))),budgetCaps:w.manifest.budgetCaps},
    effective:{codeSha:nextCode,sourceRoot:newRoot,configSha256:fileSha,publicationConfigSha256:sha256(canonicalJson(effective.publication))},
    contexts:{original:oldContext,replacement:nextContext,ref:{sha256:contextHash,reference:`objects/${contextHash}.json`}},approvedAt:f.now(),observedAt:header.observedAt,notAfter:header.expiresAt};
  const adoption={...draft,approvalSha256:executionAdoptionDigest(draft)},approvalPath=path.join(path.dirname(file),'execution-approval.json');await put(approvalPath,adoption);
  const recovery={path:approvalPath,sha256:sha256(await fs.readFile(approvalPath)),configPath:file,configSha256:fileSha},deps={...f.dependencies,repository:newRoot};
  await w.close();const callsBefore=structuredClone(f.calls);
  await assert.rejects(runCloudflareWeekly({...f.options,command:'resume',recovery},deps),/execution_adoption_required/);assert.deepEqual(f.calls,callsBefore);
  w=await openRunWorkspace(f.workspaceOptions);const budget=await w.budget();await w.adoptExecution(adoption);assert.deepEqual(await w.budget(),budget);await w.close();
  const result=await runCloudflareWeekly({...f.options,command:'resume',recovery,approval:await f.approve()},deps);
  if(result.state!=='finalized'){
    const inspect=await openRunWorkspace(f.workspaceOptions);const view=await inspect.readCheckpoint({controlOnly:true});
    t.diagnostic(JSON.stringify({stage:view.checkpoint.control?.publication?.stage,calls:f.calls}));await inspect.close();
  }
  assert.equal(result.state,'finalized',JSON.stringify(result));assert.equal(f.calls.getItems,1);assert.equal(f.calls.chat+f.calls.search+f.calls.embedding,0);
  assert.equal(f.calls.upsert+f.calls.delete,0);assert.equal(result.catalogSeal.persistent.inventory.length,24);
  const receipt=f.sql.prepare('SELECT * FROM publication_receipts WHERE release_id=?').get(f.config.publication.releaseId);assert.equal(receipt.code_sha,nextCode);
  assert.equal(f.sql.prepare('SELECT phase FROM catalog_mutation_scopes').get().phase,'idle');
  assert.deepEqual(await fs.readFile(f.options.configPath),oldConfig);assert.equal(execFileSync('git',['rev-parse','HEAD'],{cwd:oldRoot,encoding:'utf8'}).trim(),oldCode);
  w=await openRunWorkspace(f.workspaceOptions);assert.deepEqual(await fs.readFile(path.join(w.directory,'manifest.json')),originalManifest);
  // Genuine persistent predecessor exercises successor sealing in the driver,
  // not just the simpler nonpersistent synthetic publication path.
  assert.equal((await w.catalogSuccessor()).persistent.request.codeSha,nextCode);
  assert.equal(w.execution.effective.codeSha,nextCode);
  assert.equal((await w.readCheckpoint()).checkpoint.phase,'finalized');await w.close();
});

test('small permanent daily finishes beyond HTTP and SQL estimates with model-free cadence and shared accounting',async t=>{
  const f=await setup(t,{permanent:1,held:1});f.config.cadence={day:'2026-10-20',featuredIds:[ID]};
  f.config.backfillLimit=0;f.config.limits={requests:5,statements:40};delete f.config.credentials.openai;
  await put(f.options.configPath,f.config);f.options.configSha256=sha256(await fs.readFile(f.options.configPath));
  f.workspaceOptions.configSha256=f.options.configSha256;f.workspaceOptions.budgetCaps={httpRequests:5,sqlStatements:40};
  f.workspaceOptions.requestLimit='observe';
  const start=await f.run('start');assert.equal(start.reason,'awaiting_reviewed_approval');
  const result=await f.run('resume',await f.approve());assert.equal(result.state,'finalized',JSON.stringify(result));
  assert.equal(f.calls.getItems,1);assert.equal(f.calls.search+f.calls.chat+f.calls.embedding,0);
  assert.equal(f.calls.build,1);assert.equal(f.calls.upload,1);assert.equal(f.calls.activate,1);
  const request=f.sql.prepare('SELECT * FROM catalog_build_requests WHERE release_id=?').get(f.config.publication.releaseId);
  assert.equal(request.state,'resolved');assert.equal(f.sql.prepare('SELECT phase FROM catalog_mutation_scopes').get().phase,'idle');
  assert.equal(f.sql.prepare('SELECT count(*) n FROM publication_receipts').get().n,2);
  // The supplier fixture explicitly reports OUT_OF_STOCK. The current stock
  // policy unlists it without destroying its permanently cleared presentation.
  // This remains a successful release, not an expiry-driven catalog deletion.
  const projected=f.sql.prepare("SELECT public_id,public_display_json FROM catalog_public_products WHERE catalog_revision='weekly-r' ORDER BY public_id").all();
  assert.deepEqual(projected,[]);
  const preserved=f.sql.prepare('SELECT public_display_json FROM products WHERE public_id=?').get(UUID);
  assert.equal(JSON.parse(preserved.public_display_json).eligibleUntil,null);
  assert.equal(f.sql.prepare('SELECT count(*) n FROM products').get().n,2);
  assert.equal(result.budget.httpRequests,f.calls.http);assert.equal(result.budget.sqlStatements,f.calls.sql);
  assert.ok(result.budget.httpRequests>f.config.limits.requests);
  assert.ok(result.budget.sqlStatements>f.config.limits.statements);
  const calls=structuredClone(f.calls);assert.equal((await f.run('resume')).state,'finalized');assert.deepEqual(f.calls,calls);
  t.diagnostic(JSON.stringify({scenario:'small permanent daily executor',budget:result.budget,providerCalls:f.calls,
    compilation:'mock',uploadCommand:'mock (protected bridge/asset HTTP tested separately, not part of this capacity proof)',
    full2359CapacityAccepted:false,rowsReadMeaning:'mock returned rows, NOT index-inclusive D1 billing'}));
});

test('routine saved permanent-cohort upload recovers beyond its queueing cutoff without provider replay',async t=>{
  const f=await setup(t,{permanent:22,held:2,authenticPrior:true});
  f.setServingPrior();
  f.config.publication.releaseId=f.config.runId;
  f.config.publication.prior.directory=null;
  f.config.cadence={day:'2026-10-20',featuredIds:Array.from({length:10},(_,i)=>`B${String(11+i).padStart(9,'0')}`)};f.config.backfillLimit=0;delete f.config.credentials.openai;
  f.config.retention.rules=Object.fromEntries(Object.keys(f.config.retention.rules).map(k=>[k,{maxAgeMs:86400000,notAfter:'2026-10-21T12:00:00.123Z'}]));
  const context=JSON.parse(await fs.readFile(f.config.inputs.context.path));context.cutoff=new Date(Date.parse(f.now())+600000).toISOString();
  await put(f.config.inputs.context.path,context);f.config.inputs.context.sha256=sha256(await fs.readFile(f.config.inputs.context.path));await f.configure();
  assert.equal((await f.run('start')).reason,'awaiting_reviewed_approval');const approval=await f.approve();
  const original=f.dependencies.publication.command;
  f.dependencies.publication.command=async c=>{
    if(!c.args.includes('upload'))return original(c);
    const log=path.join(c.env.WRANGLER_LOG_PATH,'wrangler-2026-10-20_12-00-00_123.log');
    await fs.mkdir(path.dirname(log),{recursive:true,mode:0o700});
    await fs.writeFile(log,`-- START CF API REQUEST: POST http://127.0.0.1:1234/nonce/client/v4/accounts/${f.config.accountId}/workers/assets/upload?base64=true\n`,{mode:0o600});
    await fs.writeFile(c.env.WRANGLER_OUTPUT_FILE_PATH,JSON.stringify({type:'wrangler-session',command_line_args:c.args,log_file_path:log})+'\n',{mode:0o600});
    throw Error('Synthetic content-addressed transfer interruption');
  };
  assert.equal((await f.run('resume',approval)).errorCode,'publication_upload_command_failed');
  const rows=canonicalJson(f.sql.prepare('SELECT * FROM products ORDER BY public_id').all()),paid={getItems:f.calls.getItems,search:f.calls.search,chat:f.calls.chat,embedding:f.calls.embedding};
  f.advance(30*60000);f.dependencies.publication.command=original;
  const result=await f.run('resume',approval);assert.equal(result.state,'finalized',JSON.stringify(result));
  assert.deepEqual({getItems:f.calls.getItems,search:f.calls.search,chat:f.calls.chat,embedding:f.calls.embedding},paid);
  assert.equal(canonicalJson(f.sql.prepare('SELECT * FROM products ORDER BY public_id').all()),rows);
  assert.equal(result.catalogSeal.persistent.inventory.length,24);assert.equal(f.calls.build,1);assert.equal(f.calls.upload,1);assert.equal(f.calls.activate,1);
  assert.equal(f.sql.prepare('SELECT phase FROM catalog_mutation_scopes').get().phase,'idle');
  const before=structuredClone(f.calls);assert.equal((await f.run('resume',approval)).state,'finalized');assert.deepEqual(f.calls,before);
});

test('daily entry point rejects a legacy weekly config before paid calls or workspace creation',async t=>{
  const f=await setup(t);
  await assert.rejects(runCloudflareWeekly({...f.options,command:'start',cadenceOnly:true},f.dependencies),/weekly_daily_cadence_required/);
  await assert.rejects(fs.stat(f.options.workspace),{code:'ENOENT'});assert.equal(f.calls.getItems,0);assert.equal(f.calls.search,0);
});

test('Monday selected enrichment requires a pinned model credential before owner claim even after discovery is reserved',async t=>{
  const f=await setup(t,{at:'2026-10-19T12:00:00.123Z'});
  f.config.cadence={day:'2026-10-19',featuredIds:[ID]};f.config.backfillLimit=0;delete f.config.credentials.openai;
  await put(f.options.configPath,f.config);f.options.configSha256=sha256(await fs.readFile(f.options.configPath));
  await withCatalogCadence({workspace:f.options.workspace,repository:f.dependencies.repository,now:f.dependencies.now},
    cadence=>cadence.reserve('discovery','already-discovered'));
  const before=f.sql.prepare('SELECT * FROM catalog_mutation_scopes').get();
  await assert.rejects(runCloudflareWeekly({...f.options,command:'start',cadenceOnly:true},f.dependencies),/weekly_model_credentials_missing/);
  assert.deepEqual(f.sql.prepare('SELECT * FROM catalog_mutation_scopes').get(),before);
  assert.equal(f.calls.getItems,0);assert.equal(f.calls.search,0);assert.equal(f.calls.chat,0);assert.equal(f.calls.embedding,0);
  await withCatalogCadence({workspace:f.options.workspace,repository:f.dependencies.repository,now:f.dependencies.now},async cadence=>{
    assert.deepEqual(await cadence.plan(),{daily:true,discovery:false});
  });
});

test('no-prior start/preflight and undispatched resume refuse before provider or workspace writes; status stays readable',async t=>{
  const f=await setup(t,{noPrior:true});const before={...f.calls};const writes=f.sql.prepare('SELECT total_changes() n').get().n;
  const dependencies={...f.dependencies,async resolveToken(){assert.fail('Bootstrap guard must precede credentials');}};
  const run=command=>runCloudflareWeekly({...f.options,command},dependencies);
  for(const command of ['start','preflight','resume'])await assert.rejects(run(command),/^Error: weekly_bootstrap_required$/);
  await assert.rejects(fs.stat(f.options.workspace),{code:'ENOENT'});
  for(const phase of ['created','phases_complete']){
    const w=await openRunWorkspace({...f.workspaceOptions,mode:phase==='created'?'create':'resume'});const current=await w.readCheckpoint();
    await w.writeCheckpoint(current?.sha256||null,{phase,owner:null,state:{},pins:{},phaseComplete:null});await w.close();
    const checkpoint=await readRunWorkspace(f.workspaceOptions);
    await assert.rejects(run('resume'),/^Error: weekly_bootstrap_required$/);
    assert.deepEqual(await readRunWorkspace(f.workspaceOptions),checkpoint);
  }
  const status=await run('status');assert.equal(weeklyCommandSummary(status).phase,'phases_complete');
  assert.deepEqual(f.calls,before);assert.equal(f.sql.prepare('SELECT total_changes() n').get().n,writes);
  assert.equal(f.sql.prepare('SELECT phase FROM catalog_mutation_scopes').get().phase,'idle');
});
test('null-prior historical activation remains reconcilable after expiry, including lost local permit checkpoint',async t=>{
  for(const savedPermit of [true,false]){
    const f=await setup(t,{noPrior:true});const at=new Date(f.now());const scope={environment:f.config.environment,indexName:f.config.vectorIndex.name};
    const owner=await claimMutationOwnership(f.local,scope,{phase:'freezing',ownerReference:f.config.runId,operationKey:'d'.repeat(64)});
    const request={schemaVersion:1,environment:scope.environment,sourceRevision:f.previous.catalogRevision,sourceDigest:f.packet.receipt.snapshot_sha256,
      codeSha:f.config.codeSha,priorReleaseId:null,capturedAt:f.now(),cutoff:new Date(at.getTime()+3600000).toISOString()};
    const {requestId}=await enqueueBuildRequest(f.local,request);const build=await claimBuildRequest(f.local,requestId,f.config.runId,at);
    const intent={releaseId:f.config.publication.releaseId,codeSha:f.config.codeSha,catalogRevision:f.previous.catalogRevision,
      catalogSnapshotSha256:f.packet.receipt.snapshot_sha256,manifestSha256:'c'.repeat(64),vectorSyncWatermark:0,priorReleaseId:null,nextExpiry:null};
    await enqueuePublication(f.local,f.previous,intent,at);const publication=await claimPublication(f.local,f.previous,intent.releaseId,at);
    await recordPublicationDispatch(f.local,f.previous,publication,`version:${VERSION}`,at);
    const permit=await beginBuildActivation(f.local,build,f.previous,publication,VERSION,
      async()=>({environment:scope.environment,settled:true,active:null}),at,owner);
    const control={publication:{schemaVersion:1,configSha256:sha256(canonicalJson(f.config.publication)),requestId,runReference:f.config.runId,
      stage:'activating',build,publication,intent,permit:savedPermit?permit:null,
      vectorPlan:{catalogRevision:f.previous.catalogRevision,planSha256:'e'.repeat(64),ids:[]},packageSha256:null,
      uploadMarker:'historical-upload',versionReference:VERSION,deploymentMarker:'historical-dispatch',deploymentId:null}};
    const w=await openRunWorkspace({...f.workspaceOptions,mode:'create'});let checkpoint;
    for(const phase of ['created','freezing','attention']){
      checkpoint=await w.writeCheckpoint(checkpoint?.sha256||null,{phase,owner:savedPermit?permit.mutationOwner:owner,state:{},pins:{},phaseComplete:null,control});
      if(phase!=='attention'){const calls={...f.calls};await assert.rejects(f.run('resume'),/^Error: weekly_bootstrap_required$/);assert.deepEqual(f.calls,calls);}
    }
    await w.close();
    f.advance(2*86400000);const result=await f.run('resume');assert.equal(result.state,'pending');
    assert.equal(result.errorCode,'publication_fresh_evidence_required');
    assert.equal(f.calls.getItems+f.calls.search+f.calls.chat+f.calls.embedding+f.calls.upsert+f.calls.activate+f.calls.upload+f.calls.build,0);
    assert.equal(f.sql.prepare('SELECT phase FROM catalog_mutation_scopes').get().phase,'activating');
    assert.equal(f.sql.prepare('SELECT count(*) n FROM publication_receipts').get().n,0);
  }
});
test('per-run cadence is bound to the exact configured run and ignores historical day reservations',async t=>{
  const f=await setup(t,{permanent:1});
  f.config.cadence={day:'2026-10-20',featuredIds:[ID],runKey:f.config.runId};
  f.config.backfillLimit=0;delete f.config.credentials.openai;
  assert.doesNotThrow(()=>validateCloudflareWeeklyConfig(f.config));
  assert.doesNotThrow(()=>validateCloudflareWeeklyConfig({...f.config,cadence:{...f.config.cadence,photosOnly:true}}));
  assert.throws(()=>validateCloudflareWeeklyConfig({...f.config,cadence:{...f.config.cadence,photosOnly:false}}),/weekly_cadence_invalid/);
  for(const runKey of ['../escape','another-run',null])assert.throws(()=>validateCloudflareWeeklyConfig({
    ...f.config,cadence:{...f.config.cadence,runKey},
  }),/weekly_cadence_invalid/);
  await withCatalogCadence({workspace:f.options.workspace,repository:f.dependencies.repository,now:f.dependencies.now},
    cadence=>cadence.reserve('daily','historical'));
  await put(f.options.configPath,f.config);f.options.configSha256=sha256(await fs.readFile(f.options.configPath));
  const result=await f.run('start');assert.equal(result.state,'pending');assert.equal(f.calls.getItems,1);
  const calls={...f.calls};assert.equal((await f.run('resume')).state,'pending');
  for(const name of ['getItems','search','chat','embedding','modelHttp','merchantAuthHttp','merchantApiHttp',
    'upsert','delete','activate','upload','build','finish'])assert.equal(f.calls[name],calls[name],name);
});
test('staging requires an explicit identity-auth reference; production auth optionality is unchanged',async t=>{
  const f=await setup(t);const {stagingAuthSecret,...credentials}=f.config.credentials;assert.ok(stagingAuthSecret);
  assert.throws(()=>validateCloudflareWeeklyConfig({...f.config,credentials}),/^Error: weekly_configuration_invalid$/);
  assert.doesNotThrow(()=>validateCloudflareWeeklyConfig({...f.config,environment:'production',credentials,
    publication:{...f.config.publication,environment:'production',sourceMode:'goose-production',identityOrigin:'https://www.goose.gifts'}}));
});
test('preflight reads exact schema/scope without workspace writes or merchant/model credentials',async t=>{
  const f=await setup(t);const refs=[];const before=f.sql.prepare('SELECT total_changes() n').get().n;
  const result=await runCloudflareWeekly({...f.options,command:'preflight'},{...f.dependencies,async resolveToken(ref){refs.push(ref.service);return f.dependencies.resolveToken(ref);}});
  assert.equal(result.executionAvailable,false);assert.equal(result.status,'checks_passed_execution_unavailable');
  assert.deepEqual(refs,[f.config.credentials.cloudflare.service]);assert.equal(f.sql.prepare('SELECT total_changes() n').get().n,before);
  await assert.rejects(fs.stat(f.options.workspace),{code:'ENOENT'});assert.equal(f.calls.search+f.calls.embedding+f.calls.activate,0);
});
test('weekly OAuth is Cloudflare-only and preflight preserves no-owner/no-workspace/no-provider-phase behavior',async t=>{
  const f=await setup(t);f.config.credentials.cloudflare={type:'wrangler_oauth'};
  assert.doesNotThrow(()=>validateCloudflareWeeklyConfig(f.config));
  for(const name of ['amazonId','amazonSecret','openai','stagingAuthSecret'])assert.throws(()=>validateCloudflareWeeklyConfig({
    ...f.config,credentials:{...f.config.credentials,[name]:{type:'wrangler_oauth'}},
  }),/weekly_configuration_invalid/);
  await fs.writeFile(f.options.configPath,JSON.stringify(f.config),{mode:0o600});
  f.options.configSha256=sha256(await fs.readFile(f.options.configPath));
  const before=f.sql.prepare('SELECT total_changes() n').get().n;let oauth=0;
  const result=await runCloudflareWeekly({...f.options,command:'preflight'},{...f.dependencies,
    resolveToken:async()=>assert.fail('No merchant/model/staging Keychain lookup during OAuth preflight'),
    resolveWranglerOAuth:async()=>{oauth++;return'TEST_TOKEN';}});
  assert.equal(oauth,1);assert.equal(result.status,'checks_passed_execution_unavailable');assert.equal(result.executionAvailable,false);
  assert.equal(f.sql.prepare('SELECT total_changes() n').get().n,before);
  await assert.rejects(fs.stat(f.options.workspace),{code:'ENOENT'});assert.equal(f.calls.search+f.calls.embedding+f.calls.activate,0);
});
test('hosted credentials require role-specific explicit names; old saved config bytes are unchanged',async t=>{
  const f=await setup(t),before=JSON.stringify(f.config);
  const names={cloudflare:'STUPID_GIFTS_CLOUDFLARE_API_TOKEN',amazonId:'STUPID_GIFTS_AMAZON_CREDENTIAL_ID',
    amazonSecret:'STUPID_GIFTS_AMAZON_CREDENTIAL_SECRET',openai:'STUPID_GIFTS_OPENAI_API_KEY',
    stagingAuthSecret:'STUPID_GIFTS_STAGING_AUTH_SECRET'};
  const credentials={...f.config.credentials,...Object.fromEntries(Object.entries(names).map(([role,name])=>[role,{type:'environment',name}]))};
  assert.doesNotThrow(()=>validateCloudflareWeeklyConfig({...f.config,credentials}));
  for(const role of Object.keys(names))assert.throws(()=>validateCloudflareWeeklyConfig({...f.config,
    credentials:{...credentials,[role]:{type:'environment',name:role==='cloudflare'?names.openai:names.cloudflare}}}),
    /weekly_configuration_invalid|runner_check_config_invalid/);
  assert.equal(JSON.stringify(f.config),before);
});
test('weekly OAuth start keeps merchant/model credentials on their exact Keychain refs and awaits approval before publication',async t=>{
  const f=await setup(t);f.config.credentials.cloudflare={type:'wrangler_oauth'};
  await fs.writeFile(f.options.configPath,JSON.stringify(f.config),{mode:0o600});
  f.options.configSha256=sha256(await fs.readFile(f.options.configPath));
  const refs=[];let oauth=0;
  const result=await runCloudflareWeekly({...f.options,command:'start'},{...f.dependencies,
    resolveToken:async ref=>{refs.push(ref);return f.dependencies.resolveToken(ref);},
    resolveWranglerOAuth:async()=>{oauth++;return'TEST_ONLY_cloudflare';}});
  assert.equal(oauth,1);assert.equal(result.reason,'awaiting_reviewed_approval');assert.equal(f.calls.activate,0);
  assert.deepEqual(refs,[f.config.credentials.amazonId,f.config.credentials.amazonSecret,f.config.credentials.openai]);
  assert.equal(f.sql.prepare('SELECT phase FROM catalog_mutation_scopes').get().phase,'writing');
});
test('driver rejects an already-accounted publication sender before opening or adopting any workspace',async t=>{
  const f=await setup(t);let reserved=0,settled=0,resolved=0;
  const owned=accountedPublicationReadFetch({async reserveBudget(){reserved++;},async settleBudget(){settled++;}},
    async()=>assert.fail('Already-accounted sender must not run'),{accountId:f.config.accountId,databaseId:f.config.database.id,
      workerName:f.config.publication.workerName,indexName:f.config.vectorIndex.name,identityOrigin:f.config.publication.identityOrigin});
  for(const key of ['observationFetch','fetch'])await assert.rejects(runCloudflareWeekly({...f.options,command:'start'},
    {...f.dependencies,publication:{...f.dependencies.publication,[key]:owned},resolveToken:async()=>{resolved++;return'FIXTURE_ONLY';}}),
    /weekly_observation_fetch_already_accounted/);
  for(const dependencies of [{...f.dependencies,fetch:owned},{...f.dependencies,
    publication:{...f.dependencies.publication,fetch:owned,observationFetch:f.dependencies.fetch}}])
    await assert.rejects(runCloudflareWeekly({...f.options,command:'start'},dependencies),/weekly_observation_fetch_already_accounted/);
  await assert.rejects(fs.stat(f.options.workspace),{code:'ENOENT'});
  assert.equal(reserved+settled+resolved+f.calls.http,0);
  assert.equal(f.sql.prepare('SELECT phase FROM catalog_mutation_scopes').get().phase,'idle');
});

test('driver accepts explicit finite row ceilings only as a complete immutable configuration, without changing defaults',async t=>{
  const f=await setup(t),limits={requests:3000,statements:12000,reportedRowsRead:2_000_000,reportedRowsWritten:35_000};
  assert.deepEqual(validateCloudflareWeeklyConfig({...f.config,limits}).limits,limits);
  assert.equal(validateCloudflareWeeklyConfig({...f.config,limits:{...limits,reportedRowsRead:3_000_000}}).limits.reportedRowsRead,3_000_000);
  for(const invalid of [{...limits,reportedRowsRead:3_000_001},{...limits,reportedRowsWritten:50_001},
    {...limits,reportedRowsRead:0},{requests:3000,statements:12000,reportedRowsRead:2_000_000},
    {...limits,reportedRowsWritten:NaN},{...limits,reportedRowsWritten:undefined},{...limits,unbounded:true},null,1,[]])
    assert.throws(()=>validateCloudflareWeeklyConfig({...f.config,limits:invalid}),/weekly_configuration_invalid/);
  assert.deepEqual(f.config.limits,{requests:1000,statements:4000});
});

test('driver never adopts a separately accounted uploader or foreign ledger',async t=>{
  const f=await setup(t),before=structuredClone(f.calls);
  const command=accountedPublicationUploadCommand({workspace:{async assertHeld(){},async reserveBudget(){assert.fail('Foreign reservation');},async settleBudget(){assert.fail('Foreign settlement');}},
    scope:{accountId:f.config.accountId,workerName:f.config.publication.workerName},send:async()=>assert.fail('No send'),command:async()=>assert.fail('No child')});
  await assert.rejects(runCloudflareWeekly({...f.options,command:'start'},{...f.dependencies,publication:{...f.dependencies.publication,command}}),/weekly_upload_command_already_accounted/);
  assert.deepEqual(f.calls,before);await assert.rejects(fs.access(f.options.workspace));
});
for(const credential of ['amazon-id','amazon-secret','openai'])test(`unreadable ${credential} stops before writer/cadence/merchant work and permits a safe initial resume`,async t=>{
  const monday=credential==='openai';
  const f=await setup(t,{permanent:1,at:monday?'2026-10-19T18:00:00.000Z':NOW});
  f.config.cadence={day:monday?'2026-10-19':'2026-10-20',featuredIds:[ID]};f.config.backfillLimit=0;
  if(!monday)delete f.config.credentials.openai;
  await put(f.options.configPath,f.config);f.options.configSha256=sha256(await fs.readFile(f.options.configPath));
  f.workspaceOptions.configSha256=f.options.configSha256;
  const before=f.sql.prepare('SELECT total_changes() n').get().n;
  const owner={...f.sql.prepare('SELECT * FROM catalog_mutation_scopes').get()};
  const resolves=[];const environment={...process.env};
  await assert.rejects(runCloudflareWeekly({...f.options,command:'start',cadenceOnly:true},{...f.dependencies,
    resolveToken:async ref=>{resolves.push(ref.service);if(ref.service.endsWith(`.${credential}`))throw new Error('runner_check_keychain_unavailable');
      return f.dependencies.resolveToken(ref);}}),/runner_check_keychain_unavailable/);
  assert.equal(f.sql.prepare('SELECT total_changes() n').get().n,before);
  assert.deepEqual({...f.sql.prepare('SELECT * FROM catalog_mutation_scopes').get()},owner);
  assert.equal(f.sql.prepare('SELECT count(*) n FROM catalog_runs').get().n,0);
  assert.equal((await readRunWorkspace(f.workspaceOptions)).checkpoint.checkpoint.phase,'created');
  assert.deepEqual(await fs.readdir(path.join(f.options.workspace,'cadence')),[]);
  assert.ok(Object.keys(environment).length===Object.keys(process.env).length
    &&Object.entries(environment).every(([key,value])=>process.env[key]===value),'Credential failure changed the scoped environment');
  assert.equal(f.calls.getItems+f.calls.search+f.calls.chat+f.calls.embedding+f.calls.upsert+f.calls.upload+f.calls.activate,0);
  if(!monday)assert.equal(resolves.some(s=>s.endsWith('.openai')),false);
  const called=[];
  const result=await runCloudflareWeekly({...f.options,command:'resume',cadenceOnly:true},{...f.dependencies,
    resolveToken:async ref=>{called.push(ref.service);return f.dependencies.resolveToken(ref);}});
  assert.equal(result.reason,'awaiting_reviewed_approval');assert.equal(f.calls.getItems,1);
  for(const service of new Set(called))assert.equal(called.filter(s=>s===service).length,1);
});
test('actual weekly phases defer for post-phase review, then compose owned delivery/build/activation/readback/exact finalization',async t=>{
  const f=await setup(t);const old=process.env.CATALOG_DISCOVERY_THEMES;process.env.CATALOG_DISCOVERY_THEMES='MUST_NOT_RUN';
  t.after(()=>{if(old===undefined)delete process.env.CATALOG_DISCOVERY_THEMES;else process.env.CATALOG_DISCOVERY_THEMES=old;});
  const start=await f.run('start');assert.equal(start.reason,'awaiting_reviewed_approval');assert.equal(f.sql.prepare('SELECT status FROM catalog_runs').get().status,'running');
  assert.equal(process.env.CATALOG_DISCOVERY_THEMES,'MUST_NOT_RUN');assert.equal(f.calls.search,6);assert.equal(f.calls.embedding,1);
  assert.ok(f.sql.prepare('SELECT public_display_json FROM products').get().public_display_json);
  const providerCounts={getItems:f.calls.getItems,search:f.calls.search,chat:f.calls.chat,embedding:f.calls.embedding};
  const result=await f.run('resume',await f.approve());assert.equal(result.state,'finalized',JSON.stringify(result));
  assert.equal(f.sql.prepare('SELECT status FROM catalog_runs').get().status,'completed');assert.equal(f.calls.activate,1);assert.equal(f.calls.build,1);
  assert.deepEqual(Object.fromEntries(Object.keys(providerCounts).map(k=>[k,f.calls[k]])),providerCounts);
  assert.equal(f.sql.prepare('SELECT phase FROM catalog_mutation_scopes').get().phase,'idle');
  assert.equal(f.sql.prepare('SELECT state FROM catalog_build_requests WHERE release_id=?').get(f.config.publication.releaseId).state,'resolved');
  assert.equal(f.sql.prepare('SELECT count(*) n FROM publication_receipts').get().n,2);
  assert.equal(nativeHash([...f.index.values()][0].values),nativeHash(values.map(Math.fround)));
  assert.equal((await f.run('resume')).state,'finalized');assert.equal(f.calls.activate,1);
});
test('lost D1 response and uncertain publication resume without paid phases, counter reset or second activation',async t=>{
  const f=await setup(t);f.loseWrite();assert.equal((await f.run('start')).reason,'awaiting_reviewed_approval');
  f.mode.identityFailure=true;f.mode.activationLost=true;const first=await f.run('resume',await f.approve());assert.equal(first.state,'pending');
  assert.equal(f.sql.prepare('SELECT status FROM catalog_runs').get().status,'running');assert.equal(f.calls.activate,1);
  // Both the lost D1 ACK and the consumed activation response are charged.
  // General publication REST was previously outside this workspace ledger.
  const before={...f.calls};const usage=(await readRunWorkspace(f.workspaceOptions)).budget;assert.equal(usage.unconfirmedRequests,2);
  delete f.mode.identityFailure;const result=await f.run('resume');assert.equal(result.state,'finalized',JSON.stringify(result));
  assert.equal(f.calls.activate,1);assert.equal(f.calls.search,before.search);assert.equal(f.calls.embedding,before.embedding);
  assert.ok(result.budget.httpRequests>usage.httpRequests);assert.equal(result.budget.unconfirmedRequests,2);assert.ok(result.budget.knownRowsWritten>=usage.knownRowsWritten);
});
test('uploaded-stage restart preserves sealed snapshot and fixed publication intent bytes before activation',async t=>{
  const f=await setup(t);await f.run('start');f.mode.stopAfterUpload=true;
  assert.equal((await f.run('resume',await f.approve())).state,'pending');assert.equal(f.calls.activate,0);
  const before=await readRunWorkspace(f.workspaceOptions);assert.equal(before.checkpoint.checkpoint.control.publication.stage,'uploaded');
  const counts={...f.calls};assert.equal((await f.run('resume')).state,'finalized');assert.equal(f.calls.activate,1);
  for(const key of ['getItems','search','embedding','upload','build'])assert.equal(f.calls[key],counts[key]);
});
for(const boundary of ['loseFinishReadback','loseFinalRelease'])test(`finalization restart after ${boundary} reuses exact finish receipt without paid/publication replay`,async t=>{
  const f=await setup(t);await f.run('start');f.mode[boundary]=true;
  await assert.rejects(f.run('resume',await f.approve()),/catalog_d1_result_unknown/);
  assert.equal(f.sql.prepare('SELECT status FROM catalog_runs').get().status,'completed');assert.equal(f.calls.finish,1);
  const before={...f.calls};const checkpoint=(await readRunWorkspace(f.workspaceOptions)).checkpoint.checkpoint;
  assert.equal(checkpoint.phase,'published');assert.ok(checkpoint.owner);
  if(boundary==='loseFinalRelease')assert.equal(f.sql.prepare('SELECT phase FROM catalog_mutation_scopes').get().phase,'idle');
  assert.equal((await f.run('resume')).state,'finalized');assert.equal(f.calls.finish,1);
  for(const key of ['getItems','search','embedding','upsert','activate','upload','build'])assert.equal(f.calls[key],before[key]);
});
test('ambiguous in-phase checkpoint stops without keys/network; status is read-only and candidate-free',async t=>{
  const f=await setup(t);await f.run('start');const w=await openRunWorkspace(f.workspaceOptions);const current=await w.readCheckpoint();
  await w.writeCheckpoint(current.sha256,{...current.checkpoint,phase:'phases_running'});await w.close();const before={...f.calls};
  const result=await f.run('resume');assert.equal(result.state,'attention');assert.deepEqual(f.calls,before);
  const status=await f.run('status');assert.equal(status.checkpoint.checkpoint.phase,'phases_running');assert.deepEqual(f.calls,before);
  const summary=weeklyCommandSummary(status);assert.equal(summary.phase,'phases_running');assert.equal(summary.runId,f.config.runId);
  assert.equal(summary.checkpoint,undefined);assert.equal(summary.owner,undefined);
  assert.doesNotMatch(JSON.stringify(status),/lobster|example.invalid\/lobster|TEST_ONLY|editorialWriteup/);assert.ok(WEEKLY_RESUME_STATES.phases_running);
});
test('lost activation-fence response remains reconcilable after receipt expiry without any new activation',async t=>{
  const f=await setup(t);await f.run('start');f.mode.loseActivationFenceResponse=true;
  assert.equal((await f.run('resume',await f.approve())).state,'pending');assert.equal(f.calls.activate,0);
  const before=await readRunWorkspace(f.workspaceOptions);assert.equal(before.checkpoint.checkpoint.control.publication.stage,'activating');
  assert.equal(before.checkpoint.checkpoint.control.publication.permit,null);
  f.advance(2*86400000);const result=await f.run('resume');assert.equal(result.state,'pending');assert.equal(f.calls.activate,0);
  const after=await readRunWorkspace(f.workspaceOptions);assert.ok(after.expired.length);assert.ok(after.checkpoint.checkpoint.control.publication.permit);
  assert.equal(f.sql.prepare('SELECT phase FROM catalog_mutation_scopes').get().phase,'activating');
  assert.equal(f.sql.prepare('SELECT status FROM catalog_runs').get().status,'running');
});
test('superseded facts fail the real phase without publication; existing run refuses before owner claim',async t=>{
  const f=await setup(t);f.mode.superseded=true;const result=await f.run('start');assert.equal(result.state,'attention');assert.equal(result.phase,'phase_failed');
  assert.equal(f.calls.activate,0);assert.equal(f.sql.prepare('SELECT status FROM catalog_runs').get().status,'partial');
  const g=await setup(t);g.sql.prepare("INSERT INTO catalog_runs(id,status,mode,dry_run,started_at,source_record_json) VALUES(?,'running','weekly',0,?,'{}')").run(g.config.runId,NOW);
  await assert.rejects(g.run('start'),/weekly_run_exists/);assert.equal(g.sql.prepare('SELECT phase FROM catalog_mutation_scopes').get().phase,'idle');assert.equal(g.calls.search,0);
});
test('finalization mismatch does not claim finalized; approved configuration has no ambient defaults',async t=>{
  const f=await setup(t);await f.run('start');f.tamper((q,rows)=>{if(q.sql.includes('SELECT r.*,t.start_json,t.finish_json')&&rows[0]?.status==='completed')rows[0].status='partial';});
  await assert.rejects(f.run('resume',await f.approve()),/weekly_finalization_mismatch/);
  assert.notEqual((await readRunWorkspace(f.workspaceOptions)).checkpoint.checkpoint.phase,'finalized');assert.equal(f.calls.activate,1);
  for(const patch of [{credentials:undefined},{backfillLimit:26},{limits:{requests:10001,statements:4000}},{extra:'ambient'}])
    assert.throws(()=>validateCloudflareWeeklyConfig({...f.config,...patch}));
});
test('explicit deferred helper alone leaves running on pending/unknown publication; absent option retains old argument/terminal behavior',async()=>{
  for(const deferred of [false,true]){
    let finished=0;let args;
    const telemetryStore={async loadCatalogRun(){return null;},async startCatalogRun(){},async insertCatalogRunItems(){},async finishCatalogRun(){},async loadRecentCatalogRuns(){}};
    const run=()=>runCatalogWithBackend({dryRun:false},{runId:'test-defer',maintenanceStore:{},telemetryStore,deferPublicationFinalization:deferred,
      execute:async()=>({updated:1}),async publish(input){args=input;return{status:'pending'};},async finalizeRun(id,input){finished++;return{run:{id,status:input.status}};}});
    if(deferred){assert.equal((await run()).deferred,true);assert.equal(finished,0);assert.ok(args.finalization);}
    else{await assert.rejects(run(),/not independently verified/);assert.equal(finished,1);assert.equal(args.finalization,undefined);}
  }
  let finishes=0;
  await assert.rejects(runCatalogWithBackend({dryRun:false},{runId:'test-unknown',maintenanceStore:{},deferPublicationFinalization:true,
    telemetryStore:{async loadCatalogRun(){return null;},async startCatalogRun(){},async insertCatalogRunItems(){},async finishCatalogRun(){},async loadRecentCatalogRuns(){}},
    execute:async()=>({updated:1}),async publish(){throw new Error('TEST ONLY unknown publication');},async finalizeRun(){finishes++;}}),/unknown publication/);
  assert.equal(finishes,0);
});
test('process-local phase guard prevents scoped environment races even before a second workspace opens',async t=>{
  const f=await setup(t);let release,entered;const ready=new Promise(r=>{entered=r;});const gate=new Promise(r=>{release=r;});
  const running=runCloudflareWeekly({...f.options,command:'start'},{...f.dependencies,async resolveToken(ref){
    if(ref.service.endsWith('.cloudflare')){entered();await gate;}return f.dependencies.resolveToken(ref);}});
  await ready;await assert.rejects(f.run('start'),/weekly_process_busy/);release();
  assert.equal((await running).reason,'awaiting_reviewed_approval');
});
test('SDK cache is key-bound; unchanged keys reuse and absent key cannot use cached credentials',()=>{
  const old=process.env.OPENAI_API_KEY;
  try{process.env.OPENAI_API_KEY='TEST_ONLY_FIRST';const a=getOpenAIClient();assert.equal(getOpenAIClient(),a);
    process.env.OPENAI_API_KEY='TEST_ONLY_SECOND';const b=getOpenAIClient();assert.notEqual(b,a);assert.equal(getOpenAIClient(),b);
    delete process.env.OPENAI_API_KEY;assert.equal(getOpenAIClient(),null);
  }finally{if(old===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=old;}
});
test('CLI summary exposes coarse waiting/publication identity, never private owner/control or raw errors',()=>{
  assert.deepEqual(weeklyCommandSummary({state:'pending',reason:'awaiting_reviewed_approval',errorCode:'mutation_unknown',releaseId:'test-release',
    receiptSha256:'a'.repeat(64),owner:{token:'PRIVATE'},control:{candidate:'PRIVATE'},error:'raw provider body'}),
  {state:'pending',reason:'awaiting_reviewed_approval',errorCode:'mutation_unknown',releaseId:'test-release',receiptSha256:'a'.repeat(64)});
  assert.deepEqual(weeklyCommandSummary({state:'attention',reason:'not a coarse reason: PRIVATE'}),{state:'attention'});
  const diagnostic={stage:'preflight',reason:'batch_statements',dispatched:false,statementCount:53,requestBytes:192780,requestSha256:'a'.repeat(64)};
  assert.deepEqual(weeklyCommandSummary({state:'attention',diagnostic:{...diagnostic,sql:'PRIVATE',params:['PRIVATE']}}),{state:'attention',diagnostic});
});

test('ordered derived freeze artifacts switch to bounded blobs without canonicalizing JSON bytes or changing small refs',async t=>{
  const f=await setup(t),w=await openRunWorkspace({...f.workspaceOptions,mode:'create'});t.after(async()=>{try{await w.close();}catch{}});
  const small={z:'first property',a:'second property'},smallRef=await putOrdered(w,small,NOW,'phase');
  assert.equal(await w.readArtifact(smallRef),JSON.stringify(small));assert.deepEqual(await readOrdered(w,smallRef),small);
  const nativeBase64=encodePgvectorSendBase64(values.map(Math.fround)),large={sourceRows:Array.from({length:80},(_,index)=>({z:index,nativeBase64,a:'last'})),label:'🎁'.repeat(70_000)};
  const ordered=Buffer.from(JSON.stringify(large)),ref=await putOrdered(w,large,NOW);
  assert.ok(ordered.length>WORKSPACE_BLOB_LIMITS.artifactBytes);assert.equal((await w.readArtifact(ref)).type,'run-workspace-blob');
  assert.deepEqual(await w.readBlob(ref),ordered);assert.deepEqual(await readOrdered(w,ref),large);
  await w.writeCheckpoint(null,{phase:'freezing',owner:null,state:{vectorOffset:0},pins:{preparedRevision:ref,legacy:smallRef},phaseComplete:smallRef});
  await w.close();const resumed=await openRunWorkspace(f.workspaceOptions);t.after(async()=>{try{await resumed.close();}catch{}});
  assert.deepEqual(await readOrdered(resumed,(await resumed.readCheckpoint()).checkpoint.pins.preparedRevision),large);
  f.advance(86400000);await assert.rejects(readOrdered(resumed,ref),/expired/);
  assert.equal((await resumed.readCheckpoint({controlOnly:true})).checkpoint.phase,'freezing');
});

test('actual driver pins reviewed oversized previous/original-vector RAW files and resumes without paid replay or D1 budget reset',async t=>{
  const f=await setup(t),nativeBase64=encodePgvectorSendBase64(values.map(Math.fround));
  const originals=Object.fromEntries(Array.from({length:80},(_,index)=>[`00000000-0000-4000-8000-${String(index+10).padStart(12,'0')}`,{nativeBase64}]));
  const bytes=Buffer.from(` {\n${JSON.stringify(originals).slice(1,-1)}\n}\n`);assert.ok(bytes.length>512*1024);
  const file=path.join(path.dirname(f.options.configPath),'reviewed-original-vectors.json');await put(file,bytes);
  const previousBytes=Buffer.concat([Buffer.from(' \n'),await fs.readFile(f.config.inputs.previous.path),Buffer.alloc(520*1024,32)]);
  await put(f.config.inputs.previous.path,previousBytes);f.config.inputs.previous.sha256=sha256(previousBytes);
  f.config.inputs.originalVectors={path:file,sha256:sha256(bytes),observedAt:NOW};await put(f.options.configPath,f.config);
  f.options.configSha256=sha256(await fs.readFile(f.options.configPath));f.workspaceOptions.configSha256=f.options.configSha256;
  assert.equal((await f.run('start')).reason,'awaiting_reviewed_approval');const paid={getItems:f.calls.getItems,chat:f.calls.chat,embedding:f.calls.embedding,search:f.calls.search};
  const w=await openRunWorkspace(f.workspaceOptions),saved=await w.readCheckpoint(),ref=saved.checkpoint.pins.originalVectors;
  assert.equal((await w.readArtifact(ref)).type,'run-workspace-blob');assert.deepEqual(await w.readBlob(ref),bytes);
  const previousRef=saved.checkpoint.pins.previous;assert.equal((await w.readArtifact(previousRef)).type,'run-workspace-blob');
  assert.deepEqual(await w.readBlob(previousRef),previousBytes);assert.deepEqual(await readOrdered(w,previousRef),f.previous);
  const before=await w.budget();await w.close();
  const oversized=path.join(path.dirname(f.options.configPath),'oversized-approval.json');await put(oversized,`{}${' '.repeat(512*1024)}`);
  await assert.rejects(f.run('resume',{path:oversized,sha256:sha256(await fs.readFile(oversized))}),/weekly_private_input/);
  assert.deepEqual({getItems:f.calls.getItems,chat:f.calls.chat,embedding:f.calls.embedding,search:f.calls.search},paid);
  const result=await f.run('resume',await f.approve());assert.equal(result.state,'finalized');assert.ok(result.budget.httpRequests>before.httpRequests);
  assert.deepEqual({getItems:f.calls.getItems,chat:f.calls.chat,embedding:f.calls.embedding,search:f.calls.search},paid);
  const reopened=await openRunWorkspace(f.workspaceOptions);try{assert.deepEqual(await reopened.readBlob(ref),bytes);
    assert.deepEqual(await reopened.readBlob(previousRef),previousBytes);
    assert.equal((await reopened.readCheckpoint()).checkpoint.phase,'finalized');assert.deepEqual(await reopened.budget(),result.budget);
    f.advance(86400000);await assert.rejects(readOrdered(reopened,previousRef),/expired/);
    assert.equal((await reopened.readCheckpoint({controlOnly:true})).checkpoint.phase,'finalized');}finally{await reopened.close();}
  assert.equal(f.calls.activate,1);assert.equal(f.calls.upload,1);
});

test('large previous ingress requires its exact raw SHA; context/rights inputs keep the old small limit',async t=>{
  for(const label of ['previous','rights','context']){
    const f=await setup(t),file=f.config.inputs[label].path;
    const bytes=Buffer.concat([await fs.readFile(file),Buffer.alloc(520*1024,32)]);await put(file,bytes);
    f.config.inputs[label].sha256=sha256(bytes);if(label==='previous')await fs.appendFile(file,' ');
    await put(f.options.configPath,f.config);f.options.configSha256=sha256(await fs.readFile(f.options.configPath));
    f.workspaceOptions.configSha256=f.options.configSha256;
    await assert.rejects(f.run('start'),label==='previous'?/weekly_input_digest/:/weekly_private_input/);
    assert.equal(f.calls.getItems+f.calls.search+f.calls.chat+f.calls.embedding+f.calls.upsert+f.calls.upload+f.calls.activate,0);
  }
});

test('prepared config above the old 32 KiB limit retains exact bytes and executes once',async t=>{
  const f=await setup(t),body=JSON.stringify(f.config)+' '.repeat(40000);
  await put(f.options.configPath,body);f.options.configSha256=sha256(body);f.workspaceOptions.configSha256=f.options.configSha256;
  assert.equal((await f.run('start')).reason,'awaiting_reviewed_approval');
  assert.equal(await fs.readFile(f.options.configPath,'utf8'),body);
  const paid={...f.calls};await assert.rejects(f.run('start'));
  assert.deepEqual(f.calls,paid);
});

test('resume checks capacity with the original ledger before any provider work',async t=>{
  const f=await setup(t);assert.equal((await f.run('start')).reason,'awaiting_reviewed_approval');
  const before={...f.calls},workspace=await openRunWorkspace({...f.workspaceOptions,mode:'resume'});
  const spent=await workspace.budget();await workspace.close();let checks=0;
  await assert.rejects(runCloudflareWeekly({...f.options,command:'resume'},{...f.dependencies,beforeResume:async usage=>{
    checks++;assert.deepEqual(usage,spent);throw Error('test_capacity_unavailable');
  }}),/test_capacity_unavailable/);
  assert.equal(checks,1);assert.deepEqual(f.calls,before);
});

test('oversized original input still binds reviewed RAW hash; config keeps its metadata bound',async t=>{
  const f=await setup(t),bytes=Buffer.from(`{"nativeBase64":"${'A'.repeat(520*1024)}"}\n`);
  const file=path.join(path.dirname(f.options.configPath),'unconfirmed-originals.json');await put(file,bytes);
  f.config.inputs.originalVectors={path:file,sha256:sha256(bytes),observedAt:NOW};await put(f.options.configPath,f.config);
  f.options.configSha256=sha256(await fs.readFile(f.options.configPath));f.workspaceOptions.configSha256=f.options.configSha256;
  await fs.appendFile(file,' ');await assert.rejects(f.run('start'),/weekly_input_digest/);
  assert.equal(f.calls.getItems+f.calls.search+f.calls.chat+f.calls.embedding+f.calls.upsert+f.calls.upload+f.calls.activate,0);
  const http=f.calls.http;await put(f.options.configPath,`${JSON.stringify(f.config)}${' '.repeat(8*1024*1024)}`);
  f.options.configSha256=sha256(await fs.readFile(f.options.configPath));await assert.rejects(f.run('preflight'),/weekly_private_input/);
  assert.equal(f.calls.http,http);
});

test('automation is strict opt-in and cannot broaden old cadence or combine admission authorities',async t=>{
  const f=await setup(t);f.config.backfillLimit=0;
  const cadence={day:'2026-10-20',featuredIds:[],runKey:f.config.runId,
    automation:{schemaVersion:1,refreshIds:[ID],discovery:false}};
  assert.deepEqual(validateCloudflareWeeklyConfig({...f.config,cadence}).cadence,cadence);
  for(const changed of [
    {...cadence,runKey:undefined}, {...cadence,admitAsins:[ID]},
    {...cadence,automation:{...cadence.automation,refreshIds:[ID,ID]}},
    {...cadence,automation:{...cadence.automation,extra:true}},
    {...cadence,photosOnly:true,automation:{...cadence.automation,discovery:true}},
  ])assert.throws(()=>validateCloudflareWeeklyConfig({...f.config,cadence:changed}),/cadence_invalid|automation_invalid/);
});

test('automation driver resumes an exact saved preparation without another supplier/model batch',async t=>{
  const f=await setup(t,{permanent:22,held:2,authenticPrior:true});f.config.backfillLimit=0;delete f.config.credentials.openai;
  f.config.cadence={day:'2026-10-20',featuredIds:[],runKey:f.config.runId,
    automation:{schemaVersion:1,refreshIds:[ID],discovery:false}};
  await f.configure();let stopped=false,mirrors=0;
  f.dependencies.checkpointSaved=async({workspace,checkpoint})=>{
    mirrors++;
    if(stopped||!checkpoint.checkpoint.state.automationJournal)return;
    const journal=await readOrdered(workspace,checkpoint.checkpoint.state.automationJournal);
    if(journal.entries['phase-0-prepared']){stopped=true;throw Error('test_only_terminated_after_preparation');}
  };
  const interrupted=await f.run('start');assert.equal(interrupted.state,'attention',JSON.stringify(interrupted));
  assert.equal(interrupted.phase,'phases_running');assert.equal(f.calls.getItems,1,JSON.stringify(interrupted));assert.equal(f.calls.chat+f.calls.embedding+f.calls.search,0);
  const preparedWorkspace=await openRunWorkspace(f.workspaceOptions);try{
    assert.equal((await preparedWorkspace.readCheckpoint()).checkpoint.owner,null,
      'Supplier preparation must not hold the catalog writer');
  }finally{await preparedWorkspace.close();}
  const providerCalls=f.calls.getItems;
  const resumed=await f.run('resume');assert.equal(resumed.reason,'awaiting_reviewed_approval',JSON.stringify(resumed));
  assert.equal(f.calls.getItems,providerCalls);assert.equal(f.calls.chat+f.calls.embedding+f.calls.search,0);assert.ok(mirrors>5);
  const ws=await openRunWorkspace(f.workspaceOptions);try{
    const cp=await ws.readCheckpoint(),journal=await readOrdered(ws,cp.checkpoint.pins.automationJournal);
    assert.ok(journal.entries['phase-0-applied']);assert.ok(journal.entries['provider-phases-complete']);
    assert.equal(journal.receipts.length,1);
  }finally{await ws.close();}
  const result=await f.run('resume',await f.approve());
  assert.equal(result.state,'finalized',JSON.stringify(result));assert.equal(f.calls.getItems,providerCalls);
});

test('exact staff admission shares unlocked preparation, saved retries and the existing catalog publisher',async t=>{
  const f=await setup(t,{permanent:22,held:2,discovered:1,authenticPrior:true,realTransport:true,
    reviewedDiscoveryRights:false,at:'2026-10-21T18:00:00.000Z'});
  f.config.backfillLimit=0;
  f.config.cadence={day:'2026-10-21',featuredIds:[],runKey:f.config.runId,admitAsins:['B000005000']};
  await f.configure();let stopped=false;
  f.dependencies.checkpointSaved=async({workspace,checkpoint})=>{
    if(stopped||!checkpoint.checkpoint.state.automationJournal)return;
    const journal=await readOrdered(workspace,checkpoint.checkpoint.state.automationJournal);
    if(journal.entries['phase-0-prepared']){
      assert.equal(checkpoint.checkpoint.owner,null);
      assert.equal(f.sql.prepare('SELECT count(*) n FROM products WHERE id=?').get('B000005000').n,0);
      stopped=true;throw Error('test_only_stop_before_commit');
    }
  };
  const first=await f.run('start');assert.equal(first.state,'attention',JSON.stringify(first));
  assert.equal(stopped,true);assert.equal(f.calls.getItems,1);assert.equal(f.calls.search,0);
  const counts={getItems:f.calls.getItems,chat:f.calls.chat,embedding:f.calls.embedding};
  const resolve=f.dependencies.resolveToken,providerServices=[f.config.credentials.amazonId.service,f.config.credentials.amazonSecret.service,f.config.credentials.openai.service];
  f.dependencies.resolveToken=async ref=>{
    assert.ok(!providerServices.includes(ref.service),'Fully prepared additions must not require supplier/model credentials again');
    return resolve(ref);
  };
  const resumed=await f.run('resume');assert.equal(resumed.reason,'awaiting_reviewed_approval',JSON.stringify(resumed));
  const row=f.sql.prepare('SELECT * FROM products WHERE id=?').get('B000005000');
  assert.ok(row,JSON.stringify(f.sql.prepare('SELECT source_record_json FROM catalog_run_items WHERE run_id=?').all(f.config.runId)));
  assert.equal(row.editorial_status,'short_ready');
  assert.equal(JSON.parse(row.public_display_json).editorialWriteup,undefined);
  const final=await f.run('resume',await f.approve());assert.equal(final.state,'finalized',JSON.stringify(final));
  for(const [key,value]of Object.entries(counts))assert.equal(f.calls[key],value,'Saved '+key+' must not repeat');
  assert.equal(f.calls.search,0);assert.equal(f.sql.prepare('SELECT count(*) n FROM products').get().n,25);
});

test('exact automation cohort publishes one hundred refreshes without embedding calls or dropping identities',async t=>{
  const f=await setup(t,{permanent:122,held:2,authenticPrior:true});f.config.backfillLimit=0;delete f.config.credentials.openai;
  const ids=f.sql.prepare("SELECT id FROM products WHERE public_display_json IS NOT NULL AND is_active=1 AND duplicate_of_product_id IS NULL ORDER BY id LIMIT 100").all().map(p=>p.id);
  assert.equal(ids.length,100);
  f.config.cadence={day:'2026-10-20',featuredIds:[],runKey:f.config.runId,automation:{schemaVersion:1,refreshIds:ids,discovery:false}};
  f.config.limits={requests:10000,statements:25000};await f.configure();
  const originalIds=f.sql.prepare('SELECT id,public_id,slug FROM products ORDER BY id').all();
  const originalNative=structuredClone(f.index);
  const first=await f.run('start');assert.equal(first.reason,'awaiting_reviewed_approval',JSON.stringify(first));
  assert.equal(f.calls.getItems,10);assert.equal(f.calls.chat+f.calls.embedding+f.calls.search,0);
  const approval=await f.approve(),outside=JSON.parse(await fs.readFile(approval.path,'utf8'));
  outside.changes[0].publicId=originalIds.find(p=>!ids.includes(p.id)).public_id;
  const bad=path.join(path.dirname(approval.path),'outside-automation-membership.json');await put(bad,outside);
  await assert.rejects(f.run('resume',{path:bad,sha256:sha256(await fs.readFile(bad))}),/automation_cohort_invalid/);
  const result=await f.run('resume',approval);
  t.diagnostic(JSON.stringify({scenario:'automation-100-refresh',result:weeklyCommandSummary(result),calls:f.calls}));
  assert.equal(result.state,'finalized',JSON.stringify(result));assert.equal(f.calls.getItems,10);
  assert.equal(f.calls.chat+f.calls.embedding+f.calls.search,0);
  assert.deepEqual(f.index,originalNative);assert.equal(f.calls.delete,0);
  assert.deepEqual(f.sql.prepare('SELECT id,public_id,slug FROM products ORDER BY id').all(),originalIds);
  const ws=await openRunWorkspace(f.workspaceOptions);try{
    const cp=await ws.readCheckpoint(),authority=await ws.readArtifact(cp.checkpoint.pins.automationAuthority);
    assert.equal(authority.products.length,100);assert.deepEqual(authority.refreshIds,ids);assert.deepEqual(authority.admittedIds,[]);
  }finally{await ws.close();}
});

test('automation prepared before midnight starts the same finite run after midnight without backdating observations',async t=>{
  const f=await setup(t,{permanent:22,held:2,authenticPrior:true,at:'2026-10-21T06:55:00.000Z'});
  f.config.backfillLimit=0;delete f.config.credentials.openai;
  f.config.cadence={day:'2026-10-20',featuredIds:[],runKey:f.config.runId,automation:{schemaVersion:1,refreshIds:[ID],discovery:false}};
  await f.configure();const originalConfigSha=f.options.configSha256;
  const context=JSON.parse(await fs.readFile(f.config.inputs.context.path,'utf8'));
  f.advance(10*60*1000);assert.equal(f.now(),'2026-10-21T07:05:00.000Z');assert.ok(f.now()<context.cutoff);
  const result=await f.run('start');assert.equal(result.reason,'awaiting_reviewed_approval',JSON.stringify(result));
  assert.equal(f.options.configSha256,originalConfigSha);assert.equal(f.calls.getItems,1);
  const ws=await openRunWorkspace(f.workspaceOptions);try{
    const cp=await ws.readCheckpoint(),journal=await readOrdered(ws,cp.checkpoint.pins.automationJournal);
    const receipt=await ws.readReceipt(journal.receipts[0]);assert.equal(Date.parse(receipt.observedAt),Date.parse(f.now()));
    assert.equal(JSON.parse(await fs.readFile(f.config.inputs.context.path,'utf8')).cutoff,context.cutoff);
  }finally{await ws.close();}
});

test('ready maintenance publishes when one discovery model response is unconfirmed, retaining its unknown charge without replay',async t=>{
  const f=await setup(t,{permanent:22,held:2,authenticPrior:true});f.config.backfillLimit=0;
  f.config.cadence={day:'2026-10-20',featuredIds:[],runKey:f.config.runId,automation:{schemaVersion:1,refreshIds:[ID],discovery:true}};
  f.config.limits={requests:5000,statements:15000};await f.configure();
  const original=f.sql.prepare('SELECT id,public_id,slug FROM products ORDER BY id').all();
  amazonCreators.searchItems=async()=>{f.calls.search++;return[{...structuredClone(p),id:'B000005000',title:'TEST ONLY wind-up brass crab stamp',
    sourceFacts:{material:'brass',shape:'wind-up crab'},affiliateUrl:'https://www.amazon.com/dp/B000005000?tag=fixture-20'}];};
  f.mode.modelTransientError=true;
  const first=await f.run('start');assert.equal(first.reason,'awaiting_reviewed_approval',JSON.stringify(first));
  assert.equal(f.calls.modelHttp,1);assert.equal(f.calls.embedding,0);assert.equal(f.calls.getItems,1);assert.equal(f.calls.search,6);
  const ws=await openRunWorkspace(f.workspaceOptions);try{
    const cp=await ws.readCheckpoint(),journal=await readOrdered(ws,cp.checkpoint.pins.automationJournal);
    const complete=await readOrdered(ws,journal.entries['provider-phases-complete']);
    assert.equal(complete.summary.usage.unknownDispatches.length,1);
    assert.equal(complete.summary.usage.unknownDispatches[0].provider,'openai');
    assert.equal(complete.summary.usage.unknownDispatches[0].stage,'discovery-review');
    assert.equal(complete.summary.usage.estimatedCostUsd,null);assert.equal(complete.summary.usage.knownEstimatedCostUsd,0);
    const prepared=await readOrdered(ws,journal.entries['phase-1-prepared']);assert.equal(prepared.mutations.length,0);
    assert.ok(prepared.items.some(item=>item.productId==='B000005000'&&item.decision==='defer'));
  }finally{await ws.close();}
  const result=await f.run('resume',await f.approve());assert.equal(result.state,'finalized',JSON.stringify(result));
  assert.equal(f.calls.modelHttp,1);assert.equal(f.calls.getItems,1);assert.equal(f.calls.search,6);assert.equal(f.calls.embedding,0);
  assert.deepEqual(f.sql.prepare('SELECT id,public_id,slug FROM products ORDER BY id').all(),original);
  assert.equal(f.sql.prepare('SELECT status FROM catalog_runs WHERE id=?').get(f.config.runId).status,'completed');
});
