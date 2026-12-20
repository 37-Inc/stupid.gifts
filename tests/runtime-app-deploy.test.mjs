import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {getWorkerConfigPath,getWorkerBundleDir,readBuildOutput} from '@cloudflare/build-output-utils';
import {stop} from 'esbuild';
import {deployRuntimeApp} from '../scripts/catalog/deploy-runtime-app.mjs';
import {CATALOG_SCOPE as SCOPE} from '../scripts/catalog/automation-runtime.mjs';
import {contentAdminSettings} from '../scripts/catalog/content-admin-settings.mjs';
after(stop);
const source='a'.repeat(40),old='00000000-0000-4000-8000-000000000001',next='00000000-0000-4000-8000-000000000002',deployment='00000000-0000-4000-8000-000000000003';
function fixture({lostActivation=false,lostUpload=false,dispatchBinding={name:'GITHUB_CATALOG_DISPATCH_TOKEN',type:'secret_text'}}={}){
  const objects=new Map(),writes=[],state={version:old,marker:null,uploads:0,activations:0},bindings=[{name:'DB',type:'d1',id:SCOPE.databaseId},
    {name:'ASSETS',type:'assets'},{name:'VECTORIZE',type:'vectorize',index_name:SCOPE.indexName},{name:'SEMANTIC_VECTORIZE',type:'vectorize',index_name:'actual-existing-search'},
    {name:'OPENAI_API_KEY',type:'secret_text'},{name:'ENVIRONMENT',type:'plain_text',text:'production'},{name:'SEMANTIC_SEARCH_ENABLED',type:'plain_text',text:'true'},
    ...(dispatchBinding?[dispatchBinding]:[])];
  const runtime={hosted:true,token:async()=>'SYNTHETIC_TOKEN',durable:{async get(key){const bytes=objects.get(key);return bytes?{bytes,etag:'"test"'}:null;},async putImmutable(key,bytes){
    const prior=objects.get(key);if(prior)assert.ok(Buffer.from(prior).equals(Buffer.from(bytes)));else{objects.set(key,new Uint8Array(bytes));writes.push(key);}return{bytes,etag:'"test"'};}}};
  const ok=result=>Response.json({success:true,result});
  const send=async(input,options={})=>{
    const url=new URL(input);assert.ok(['api.cloudflare.com','stupid.gifts'].includes(url.hostname));
    if(url.hostname==='stupid.gifts')return Response.json(url.pathname.endsWith('runtime-catalog.json')?{contract:'runtime-catalog-v1',catalogReleaseId:'unchanged-catalog',dataSha256:'c'.repeat(64)}:
      {release_id:state.metadata.releaseId,code_sha:source,manifest_sha256:state.manifestSha256,catalog_revision:'unchanged-catalog',catalog_snapshot_sha256:'d'.repeat(64)});
    if(options.method==='POST'){
      const body=JSON.parse(options.body);assert.deepEqual(body.versions,[{version_id:next,percentage:100}]);state.activations++;state.version=next;state.marker=body.annotations['workers/message'];
      if(lostActivation){lostActivation=false;throw Error('synthetic lost committed POST acknowledgement');}return ok({id:deployment});
    }
    if(url.pathname.endsWith('/deployments'))return ok({deployments:[{id:deployment,versions:[{version_id:state.version,percentage:100}],annotations:{'workers/message':state.marker}}]});
    if(url.pathname.endsWith('/versions'))return ok({items:state.uploaded?[{id:next,annotations:{'workers/tag':state.tag}}]:[]});
    if(url.pathname.endsWith('/versions/'+old))return ok({id:old,resources:{bindings}});
    if(url.pathname.endsWith('/versions/'+next))return ok({id:next,annotations:{'workers/tag':state.tag,'workers/message':state.message},resources:{bindings:state.bindings}});
    throw Error('Unexpected provider path');
  };
  const command=async(file,args,options)=>{
    assert.equal(file,process.execPath);assert.ok(!Object.keys(options.env).some(k=>/STUPID_GIFTS_|AMAZON|OPENAI|R2_SECRET/.test(k)));
    assert.equal(options.env.CLOUDFLARE_API_TOKEN,'SYNTHETIC_TOKEN');assert.ok(writes.some(k=>k.endsWith('/upload-dispatched.json')));
    assert.equal(options.env.CLOUDFLARE_ACCOUNT_ID,SCOPE.accountId);
    assert.ok(args[0].endsWith('/node_modules/cf/bin/cf'));
    assert.deepEqual(args.slice(1,5),['workers','versions','create','--prebuilt']);
    const dir=options.cwd;
    await readBuildOutput(dir);
    const config=JSON.parse(await readFile(getWorkerConfigPath(dir),'utf8'));
    assert.deepEqual(await readFile(path.join(getWorkerBundleDir(dir),'worker.mjs')),await readFile(path.join(dir,'worker.mjs')));
    const {env}=config;
    assert.equal(env.SEMANTIC_SEARCH_ENABLED.value,'true');
    assert.equal(env.SEMANTIC_VECTORIZE.name,'actual-existing-search');
    assert.equal(env.VECTORIZE.name,SCOPE.indexName);
    assert.equal(env.DB.id,SCOPE.databaseId);
    assert.equal(env.CATALOG_DATA.name,'stupid-gifts-catalog-private');
    assert.equal(env.PRODUCT_MEDIA.name,'stupid-gifts-product-media');
    assert.deepEqual(env.GITHUB_CATALOG_DISPATCH_TOKEN,{type:'secret'});
    assert.deepEqual(env.OPENAI_API_KEY,{type:'secret'});
    for(const [name,value]of Object.entries(contentAdminSettings))assert.equal(env[name].value,value);
    const bytes=await readFile(path.join(dir,'app-manifest.json'));state.metadata=JSON.parse(bytes);
    state.manifestSha256=(await import('node:crypto')).createHash('sha256').update(bytes).digest('hex');
    state.tag=args[args.indexOf('--tag')+1];state.message=args[args.indexOf('--message')+1];state.uploads++;state.uploaded=true;
    state.bindings=[...bindings.filter(b=>b.type!=='plain_text'&&b.type!=='r2_bucket'),
      ...Object.entries(env).filter(([,v])=>v.type==='text').map(([name,v])=>({type:'plain_text',name,text:v.value})),
      ...Object.entries(env).filter(([,v])=>v.type==='r2').map(([name,v])=>({type:'r2_bucket',name,bucket_name:v.name}))];
    if(lostUpload){lostUpload=false;throw Error('synthetic upload acknowledgement lost');}
  };
  return{runtime,send,command,state,objects,bindings};
}
for(const mode of ['normal','lostActivation','lostUpload'])test('app-only deploy preserves bindings/catalog and reconciles '+mode+' without catalog ownership or duplicate dispatch',async()=>{
  const f=fixture({[mode]:true}),result=await deployRuntimeApp({...f,source});
  assert.equal(result.state,'deployed');assert.equal(result.catalogReleaseId,'unchanged-catalog');assert.equal(result.supplierCalls,0);assert.equal(result.modelCalls,0);
  assert.equal(f.state.uploads,1);assert.equal(f.state.activations,1);
  assert.equal(f.state.bindings.find(b=>b.name==='DETAIL_PLAN_ENABLED').text,'true');
  const again=await deployRuntimeApp({...f,source});assert.equal(again.version,next);assert.equal(f.state.uploads,1);assert.equal(f.state.activations,1);
  assert.ok([...f.objects.keys()].every(k=>k.startsWith('app-releases/')),'No catalog pointer, product row or catalog mutation journal is written');
});
test('app deployment preserves a disabled detail lookup and checks it before activation',async()=>{
  const f=fixture();
  f.bindings.push({name:'DETAIL_PLAN_ENABLED',type:'plain_text',text:'false'});
  let uploaded;
  const command=async(...args)=>{
    await f.command(...args);
    const setting=f.state.bindings.find(b=>b.name==='DETAIL_PLAN_ENABLED');
    uploaded=setting.text;
    setting.text='true';
  };
  await assert.rejects(deployRuntimeApp({...f,source,command}),/runtime_app_uploaded_binding_changed/);
  assert.equal(uploaded,'false');
  assert.equal(f.state.activations,0);
});
test('app deploy retains an existing dispatch secret without putting it in generated config',async()=>{
  const f=fixture({dispatchBinding:{name:'GITHUB_CATALOG_DISPATCH_TOKEN',type:'secret_text'}});
  assert.equal((await deployRuntimeApp({...f,source})).state,'deployed');
  assert.deepEqual(f.state.bindings.find(b=>b.name==='GITHUB_CATALOG_DISPATCH_TOKEN'),{name:'GITHUB_CATALOG_DISPATCH_TOKEN',type:'secret_text'});
  assert.ok(!JSON.stringify([...f.objects.values()].map(bytes=>Buffer.from(bytes).toString())).includes('TEST_ONLY_DISPATCH_TOKEN'));
  assert.equal(contentAdminSettings.CONTENT_ADMIN_DISPATCH_ENABLED,'true');
});
test('enabled admission dispatch requires its approved secret before app upload',async()=>{
  const f=fixture({dispatchBinding:null});
  await assert.rejects(deployRuntimeApp({...f,source}),/runtime_app_bindings/);
  assert.equal(f.state.uploads,0);assert.equal(f.state.activations,0);
});
test('app deploy rejects a plaintext dispatch credential before uploading',async()=>{
  const f=fixture({dispatchBinding:{name:'GITHUB_CATALOG_DISPATCH_TOKEN',type:'plain_text',text:'TEST_ONLY_DISPATCH_TOKEN'}});
  await assert.rejects(deployRuntimeApp({...f,source}),/runtime_app_bindings/);
  assert.equal(f.state.uploads,0);assert.equal(f.state.activations,0);
});

test('cf validates the exact production package offline with no credentials',async()=>{
  const f=fixture();
  let ran=false;
  await deployRuntimeApp({...f,source,command:async(file,args,options)=>{
    await f.command(file,args,options);
    execFileSync(file,[...args,'--dry-run'],{cwd:options.cwd,timeout:60000,
      env:{PATH:process.env.PATH,HOME:options.cwd,CI:'true'},stdio:'pipe'});
    ran=true;
  }});
  assert.ok(ran);
});

test('wrong semantic index stops activation',async()=>{
  const f=fixture();
  await assert.rejects(deployRuntimeApp({...f,source,command:async(...args)=>{
    await f.command(...args);
    f.state.bindings=f.state.bindings.map(b=>b.name==='SEMANTIC_VECTORIZE'?{...b,index_name:'staging'}:b);
  }}),/runtime_app_uploaded_binding_changed/);
  assert.equal(f.state.activations,0);
});
