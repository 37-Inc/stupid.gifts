import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { headroom, observeHeadroom, currentD1Plan, routineLimits, routineSearchPolicy, routineServingPrior, assertNoUnsealedMaintenance, operatorInvocation, cleanupAcceptedPublication,
  routineAutomationPolicy,materializeRoutinePreparation,routineFreshnessPool,hydrateRoutineInputs,routineHostedPending,routineRecoveryPhase,routineUnstartedRecovery,reviewOperations } from '../scripts/catalog/daily-operator.mjs';
import {sha256,canonicalJson} from '../scripts/catalog/migration.ts';
import {derivedFixture} from './helpers/derived-search-fixture.mjs';
import {automationRuntime} from '../scripts/catalog/automation-runtime.mjs';

test('prepared start recovery requires exact config and absence of both local and durable execution state',async()=>{
  const hash='a'.repeat(64),config={runId:'original'},runtime={hosted:true,workspace:'/private',durable:{get:async()=>null}};
  assert.equal(await routineUnstartedRecovery(runtime,config,hash,hash,()=>false),true);
  for(const name of ['manifest.json','head.json']){
    assert.equal(await routineUnstartedRecovery(runtime,config,hash,hash,p=>p.endsWith(name)),false);
    assert.equal(await routineUnstartedRecovery({...runtime,durable:{get:async k=>k.endsWith(name)?{}:null}},config,hash,hash,()=>false),false);
  }
  assert.equal(await routineUnstartedRecovery(runtime,config,hash,'b'.repeat(64),()=>false),false);
  assert.equal(await routineUnstartedRecovery({...runtime,hosted:false},config,hash,hash,()=>false),false);
  await assert.rejects(routineUnstartedRecovery({...runtime,durable:{get:async()=>{throw Error('unknown');}}},config,hash,hash,()=>false),/unknown/);
});

test('phase recovery binds the original finite config and writer; publication recovery still needs approval',()=>{
  const hash='a'.repeat(64),config={runId:'original',cadence:{automation:{refreshIds:['B000000001'],discovery:false}}},
    cp={phase:'phases_running',owner:{phase:'writing',ownerReference:'original',operationKey:sha256(`weekly:${hash}`)}};
  assert.equal(routineRecoveryPhase(cp,config,hash,hash),'provider');
  assert.equal(routineRecoveryPhase({...cp,phase:'phases_complete'},config,hash,hash),'review');
  assert.equal(routineRecoveryPhase({...cp,phase:'phases_complete'},config,hash,'b'.repeat(64)),'publication');
  for(const changed of [{...cp,phase:'created'},{...cp,owner:{...cp.owner,ownerReference:'other'}},
    {...cp,owner:{...cp.owner,operationKey:'b'.repeat(64)}}])assert.throws(()=>routineRecoveryPhase(changed,config,hash,hash),/provider_replay_forbidden/);
  assert.throws(()=>routineRecoveryPhase(cp,config,hash,'b'.repeat(64)),/provider_replay_forbidden/);
  assert.throws(()=>routineRecoveryPhase(cp,{...config,cadence:{}},hash,hash),/provider_replay_forbidden/);
  assert.throws(()=>routineRecoveryPhase(null,config,hash,hash),/provider_replay_forbidden/);
  for(const phase of ['draining','freezing','publishing','attention','published','finalized']){
    assert.equal(routineRecoveryPhase({...cp,phase,pins:{approval:{sha256:hash}}},config,hash,hash),'publication');
    assert.throws(()=>routineRecoveryPhase({...cp,phase},config,hash,hash),/provider_replay_forbidden/);
  }
});

test('saved read-only preparation resumes without inventing or taking over a writer',()=>{
  const hash='a'.repeat(64),config={runId:'original',cadence:{admitAsins:['B000000001']}},
    cp={phase:'phases_running',owner:null,pins:{productPreparation:{sha256:hash,reference:'original-preparation'}}};
  assert.equal(routineRecoveryPhase(cp,config,hash,hash),'provider');
  assert.throws(()=>routineRecoveryPhase({...cp,pins:{}},config,hash,hash),/provider_replay_forbidden/);
  assert.throws(()=>routineRecoveryPhase(cp,config,hash,'b'.repeat(64)),/provider_replay_forbidden/);
  assert.throws(()=>routineRecoveryPhase(cp,{...config,inputs:{savedAdmission:{}}},hash,hash),/provider_replay_forbidden/);
  assert.throws(()=>routineRecoveryPhase({...cp,owner:{phase:'writing',ownerReference:'other'}},config,hash,hash),/provider_replay_forbidden/);
});

test('cleanup failures after acceptance are advisory, including open and close failures',async()=>{
  for(const failure of ['none','open','clean','close']){
    const calls=[],warnings=[];
    const open=async()=>{calls.push('open');if(failure==='open')throw Error('synthetic failure');return{
      async cleanPublicationBuild(id){assert.equal(id,'release');calls.push('clean');if(failure==='clean')throw Error('synthetic failure');},
      async close(){calls.push('close');if(failure==='close')throw Error('synthetic failure');},
    };};
    assert.deepEqual(await cleanupAcceptedPublication({},'release',open,message=>warnings.push(JSON.parse(message))),
      {cleanupPending:failure!=='none',releaseAccepted:true});
    assert.deepEqual(calls,failure==='open'?['open']:['open','clean','close']);
    assert.equal(warnings.length,failure==='none'?0:1);
  }
});

test('scheduled identity prevents duplicate invocations while named runs can repeat on the same day',()=>{
  const calendar={day:'2026-11-02'};
  assert.deepEqual(operatorInvocation(['prepare'],calendar),{command:'prepare',approvalSha:undefined,runKey:'scheduled-2026-11-02'});
  assert.equal(operatorInvocation(['prepare','--run','fresh-discovery'],calendar).runKey,'fresh-discovery');
  assert.equal(operatorInvocation(['--run','fresh-discovery','publish','a'.repeat(64)],calendar).approvalSha,'a'.repeat(64));
  assert.equal(operatorInvocation(['recover','a'.repeat(64),'--run','scheduled-2026-11-02'],calendar).command,'recover');
  assert.equal(operatorInvocation(['resume','--run','scheduled-2026-11-02'],calendar).approvalSha,undefined);
  assert.equal(operatorInvocation(['resume','a'.repeat(64),'--run','scheduled-2026-11-02'],calendar).approvalSha,'a'.repeat(64));
  assert.equal(operatorInvocation(['reconcile-availability','--run','availability-2026-11-02'],calendar).command,'reconcile-availability');
  for(const args of [['prepare','--run'],['prepare','--run','../escape'],['start','extra'],
    ['prepare','--run','one','--run','two'],['publish'],['unknown']])assert.throws(()=>operatorInvocation(args,calendar),/routine_command/);
});

test('exact photo IDs require photo-only preparation and cannot turn into discovery or admission',()=>{
  const base=['prepare','--photos-only','--run','photos-targeted'],calendar={day:'2026-11-13'},ids='B01DVUSR1Y,B0DK82DBDG';
  assert.deepEqual(operatorInvocation([...base,'--photo-asins',ids],calendar).photoAsins,ids.split(','));
  for(const args of [
    ['prepare','--run','photos-targeted','--photo-asins',ids],
    [...base,'--photo-asins',''],[...base,'--photo-asins','B01DVUSR1Y,B01DVUSR1Y'],
    [...base,'--photo-asins',ids,'--admit-asins','B000000001'],
    ['start','--run','photos-targeted','--photo-asins',ids],
  ])assert.throws(()=>operatorInvocation(args,calendar),/routine_command/);
});

test('automation is explicit opt-in and absent/disabled preserves the legacy config path',()=>{
  assert.equal(routineAutomationPolicy(null),null);
  assert.equal(routineAutomationPolicy({schemaVersion:1,enabled:false,discovery:true,homepage:true}),null);
  assert.deepEqual(routineAutomationPolicy({schemaVersion:1,enabled:true,discovery:false,homepage:true}),
    {schemaVersion:1,enabled:true,discovery:false,homepage:true});
  for(const value of [{enabled:true},{schemaVersion:1,enabled:'true',discovery:true,homepage:true},
    {schemaVersion:1,enabled:true,discovery:true,homepage:true,limit:10}])assert.throws(()=>routineAutomationPolicy(value));
});

test('one preparation bundle restores interrupted child writes with the original exact config and timestamps',async()=>{
  const directory='/protected/run',inputs={context:{cutoff:'2026-11-06T18:00:00.000Z'},rights:{rightsById:{}}},hash=value=>sha256(JSON.stringify(value)+'\n'),
    config={codeSha:'a'.repeat(40),runId:'original',inputs:Object.fromEntries(Object.entries(inputs).map(([name,value])=>[name,{path:directory+'/'+name+'.json',sha256:hash(value)}])),
      cadence:{automation:{refreshIds:['B000000001']}}},operator={source:config.codeSha,helperSha256:'b'.repeat(64),runId:config.runId,configPath:directory+'/config.json',configSha256:hash(config)},
    bundle={schemaVersion:1,kind:'routine-preparation',source:operator.source,helperSha256:operator.helperSha256,config,operator,inputs,
      freshness:{refreshIds:['B000000001']},preparationReceipt:{original:true}},saved=new Map();let fail=true;
  const put=async(file,value)=>{if(saved.has(file))assert.deepEqual(saved.get(file),value);else saved.set(file,structuredClone(value));
    if(fail&&file.endsWith('/context.json')){fail=false;throw Error('synthetic lost write ACK');}};
  await assert.rejects(materializeRoutinePreparation(directory,bundle,put));
  assert.deepEqual(await materializeRoutinePreparation(directory,bundle,put),operator);
  assert.deepEqual(saved.get(directory+'/context.json'),inputs.context);assert.deepEqual(saved.get(directory+'/config.json'),config);
  for(const change of [b=>{b.config.inputs.rights.path='/outside/rights.json';},b=>{b.freshness.refreshIds=[];}]){
    const altered=structuredClone(bundle);change(altered);await assert.rejects(materializeRoutinePreparation(directory,altered,put));}
});

test('freshness preparation pages metadata only and maps cleared stock/photo observations without ownership',async()=>{
  const rows=Array.from({length:205},(_,n)=>({id:'B'+String(n).padStart(9,'0'),source:'amazon',is_active:n===2?0:1,
    duplicate_of_product_id:n===3?'B000000001':null,availability_status:'IN_STOCK',availability_checked_at:'2026-11-01T00:00:00.000Z',photo_expiry:null}));let calls=0;
  const db={prepare(sql){assert.match(sql,/ORDER BY p.id LIMIT 100/);assert.doesNotMatch(sql,/SELECT[^]*p\.public_display_json[^]*FROM/);
    return{bind(after){return{async all(){calls++;return{results:rows.filter(row=>row.id>after).slice(0,100)};}};}};}};
  const result=await routineFreshnessPool(db);assert.equal(result.length,205);assert.equal(calls,4);
  assert.equal(result[2].isActive,false);assert.equal(result[3].duplicateOfProductId,'B000000001');assert.ok(result.every(p=>p.publiclyCleared));
});

test('fresh runner hydrates exact technical input refs before the driver',async()=>{
  const ref=name=>({path:'/protected/'+name+'.json',sha256:'a'.repeat(64)}),inputs={previous:ref('seal'),context:ref('context'),rights:ref('rights')},calls=[];
  const config={inputs,publication:{semanticSearch:{enabled:false}}};
  await hydrateRoutineInputs(config,async(file,hash)=>calls.push({file,hash}));
  assert.deepEqual(calls.map(c=>c.file),['/protected/seal.json','/protected/context.json','/protected/rights.json']);
  assert.ok(calls.every(c=>c.hash==='a'.repeat(64)));
});

test('semantic hydration verifies canonical identities across pretty/compact bytes and rejects changed catalog',async()=>{
  const {catalog}=await derivedFixture(),inputs=Object.fromEntries(['previous','context','rights'].map(name=>[name,{path:'/protected/'+name,sha256:'a'.repeat(64)}])),
    derived={path:'/protected/semantic.json',indexName:catalog.indexName,sha256:sha256(canonicalJson(catalog))},
    config={inputs,publication:{semanticSearch:{enabled:true,derivedCatalog:derived}}};
  for(const raw of [JSON.stringify(catalog),JSON.stringify(catalog,null,2)+'\n']){
    assert.notEqual(sha256(raw),derived.sha256);let semanticReads=0;
    await hydrateRoutineInputs(config,async(file,hash)=>{
      if(file===derived.path){semanticReads++;assert.equal(hash,undefined);return Buffer.from(raw);}
      assert.equal(hash,'a'.repeat(64));return Buffer.from('{}');
    });assert.equal(semanticReads,1);
  }
  const changed=structuredClone(catalog);changed.entries[0].receiptSha256='f'.repeat(64);
  await assert.rejects(hydrateRoutineInputs(config,async file=>Buffer.from(file===derived.path?JSON.stringify(changed):'{}')),/publication_semantic_catalog_changed/);
  changed.entries[0].vectorId='e'.repeat(64);
  await assert.rejects(hydrateRoutineInputs(config,async file=>Buffer.from(file===derived.path?JSON.stringify(changed):'{}')),/semantic_vector_identity_mismatch/);
});

test('hosted pending identity binds original source/run/day/inputs before any prepare or resume',async()=>{
  const source='a'.repeat(40),day='2026-11-05',runKey='scheduled-'+day,care='/protected/care',
    record={schemaVersion:1,runKey,source,day,kind:'full',inputsRef:{schemaVersion:1,key:'inputs/'+'b'.repeat(64)+'.json',sha256:'b'.repeat(64)}},
    body=Buffer.from(JSON.stringify(record)+'\n'),pointer={schemaVersion:1,pending:{path:care+'/runs/'+runKey+'/hosted-run.json',sha256:sha256(body)}};
  const runtime={care,state:{async readPointer(name,file){assert.equal(name,'pending-run');assert.equal(file,care+'/pending-run.json');return Buffer.from(JSON.stringify(pointer));},
    async bytes(file){assert.equal(file,pointer.pending.path);return body;}}};
  assert.deepEqual(await routineHostedPending(runtime,source,runKey),record);
  await assert.rejects(routineHostedPending(runtime,'c'.repeat(40),runKey));
  assert.deepEqual(await routineHostedPending(runtime,'c'.repeat(40),runKey,{recovery:true}),record);
  await assert.rejects(routineHostedPending(runtime,source,'scheduled-2026-11-06'));
  const original=pointer.pending.sha256;pointer.pending.sha256='d'.repeat(64);await assert.rejects(routineHostedPending(runtime,source,runKey));pointer.pending.sha256=original;
  const stopped={care,state:{async readPointer(){throw Error('read unknown');},async bytes(){assert.fail('Unknown pointer never becomes absence');}}};
  await assert.rejects(routineHostedPending(stopped,source,runKey),/read unknown/);
});

test('one-product canary is exact owner-invoked pending metadata, not a recurring business quota',async()=>{
  const source='a'.repeat(40),day='2026-11-05',canaryId='B000000001',runKey='canary-'+day+'-'+canaryId,care='/protected/care',
    record={schemaVersion:1,runKey,source,day,kind:'canary',canaryId,inputsRef:{schemaVersion:1,key:'inputs/'+'b'.repeat(64)+'.json',sha256:'b'.repeat(64)}},
    body=Buffer.from(JSON.stringify(record)+'\n'),runtime={care,state:{async readPointer(){return Buffer.from(JSON.stringify({schemaVersion:1,pending:{path:care+'/runs/'+runKey+'/hosted-run.json',sha256:sha256(body)}}));},async bytes(){return body;}}};
  const pending=await routineHostedPending(runtime,source,runKey);assert.equal(pending.canaryId,canaryId);
  assert.equal(operatorInvocation(['prepare','--run',runKey,'--canary-id',canaryId],{day}).canaryId,canaryId);
  for(const args of [['prepare','--canary-id',canaryId],['start','--run',runKey,'--canary-id',canaryId],
    ['prepare','--run',runKey,'--canary-id','B000000002'],['prepare','--run',runKey,'--canary-id',canaryId,'--photos-only']])
    assert.throws(()=>operatorInvocation(args,{day}));
});

test('photo-only preparation requires an explicit stable label; later commands use the saved config',()=>{
  const calendar={day:'2026-11-03'};
  assert.deepEqual(operatorInvocation(['prepare','--run','photos-2026-11-03','--photos-only'],calendar),
    {command:'prepare',approvalSha:undefined,runKey:'photos-2026-11-03',photosOnly:true});
  for(const args of [['prepare','--photos-only'],['start','--photos-only','--run','photos'],
    ['prepare','--run','photos','--photos-only','--photos-only']])assert.throws(()=>operatorInvocation(args,calendar),/routine_command/);
  assert.equal(operatorInvocation(['start','--run','photos-2026-11-03'],calendar).runKey,'photos-2026-11-03');
});

const usage = (rowsRead, rowsWritten) => async url => {
  assert.equal(url, 'https://api.cloudflare.com/client/v4/graphql');
  return Response.json({data:{viewer:{accounts:[{d1AnalyticsAdaptiveGroups:[{sum:{rowsRead,rowsWritten}}]}]}}});
};
test('review pages a large saved run in order, retaining the latest change and checking every scope',async()=>{
  const sql=new DatabaseSync(':memory:');
  try{
    sql.exec('CREATE TABLE catalog_maintenance_operations(run_id,operation_id,input_sha256,changes_json,next_epoch,generation,environment,index_name)');
    const insert=sql.prepare('INSERT INTO catalog_maintenance_operations VALUES(?,?,?,?,?,4,?,?)');
    for(let i=0;i<821;i++)insert.run('run',String(i),'a'.repeat(64),
      JSON.stringify([{productId:String(i%820),value:i,pad:'x'.repeat(500)}]),i,'production','stupid-gifts-production');
    insert.run('other','unused','','invalid',713,'test','other');
    const sizes=[],db={prepare(query){return {bind(...args){return {all(){
      const results=sql.prepare(query).all(...args);sizes.push(results.length);
      assert.ok(Buffer.byteLength(JSON.stringify(results))<524288);
      return {results};
    }};}};}};
    const result=await reviewOperations(db,'run',{generation:4});
    assert.deepEqual(sizes,[200,200,200,200,21]);
    assert.equal(result.size,820);assert.equal(result.get('0').change.value,820);
    assert.equal(result.get('200').op.next_epoch,200);
    insert.run('run','late','','[]',821,'production','wrong-index');
    await assert.rejects(reviewOperations(db,'run',{generation:4}),/operation_scope/);
  }finally{sql.close();}
});
test('review halves only oversized reads and propagates other failures',async()=>{
  const limits=[],db={prepare(){return {bind(...args){return {all(){
    const limit=args.at(-1);limits.push(limit);
    if(limit>100)throw Object.assign(Error('oversize'),{catalogDiagnostic:{stage:'response',reason:'response_bytes',
      dispatched:true,statementCount:1,requestBytes:100,requestSha256:'a'.repeat(64)}});
    throw Error('transport');
  }};}};}};
  await assert.rejects(reviewOperations(db,'run',{}),/transport/);
  assert.deepEqual(limits,[200,100]);
});
test('unpublished maintenance is detected before the next merchant batch',async()=>{
  let args;const rows=[];const db={prepare(sql){assert.match(sql,/catalog_maintenance_operations/);assert.match(sql,/generation>\?/);
    return {bind(...values){args=values;return {async all(){return {results:rows};}};}};}};
  const scope={environment:'production',indexName:'test-index'};
  await assertNoUnsealedMaintenance(db,{kind:'approved-catalog-seal',persistent:{generation:21}},scope);
  assert.deepEqual(args,['production','test-index',21]);
  rows.push({1:1});await assert.rejects(assertNoUnsealedMaintenance(db,{kind:'approved-catalog-seal',persistent:{generation:21}},scope),/unsealed_maintenance/);
  rows.length=0;await assertNoUnsealedMaintenance(db,{kind:'permanent-catalog-seal',control:{installationOwner:{generation:20}}},scope);
  assert.deepEqual(args,['production','test-index',21]);
  await assert.rejects(assertNoUnsealedMaintenance(db,{kind:'approved-catalog-seal',persistent:{}},scope),/prior_generation/);
});
test('preflight distinguishes recorded later product writes from old and unrelated operations',async()=>{
  const sql=new DatabaseSync(':memory:');try{
    sql.exec('CREATE TABLE catalog_maintenance_operations(environment TEXT,index_name TEXT,generation INTEGER,changes_json TEXT)');
    const add=sql.prepare('INSERT INTO catalog_maintenance_operations VALUES(?,?,?,?)');
    add.run('production','gifts',21,'[{"productId":"already-sealed"}]');
    add.run('production','gifts',22,'[]');
    add.run('production','other',23,'[{"productId":"other-project"}]');
    const db={prepare(query){return {bind(...values){return {async all(){return {results:sql.prepare(query).all(...values)};}};}};}};
    const seal={kind:'approved-catalog-seal',persistent:{generation:21}},scope={environment:'production',indexName:'gifts'};
    await assertNoUnsealedMaintenance(db,seal,scope);
    add.run('production','gifts',23,'[{"productId":"recovered-run"}]');
    await assert.rejects(assertNoUnsealedMaintenance(db,seal,scope),/unsealed_maintenance/);
  }finally{sql.close();}
});
test('preparation pins the settled storefront only when it serves the sealed catalog',async()=>{
  const seal={snapshotSha256:'a'.repeat(64),projectionReceipt:{catalog_revision:'catalog-one'}};
  const raw={release_id:'code-only',code_sha:'b'.repeat(40),catalog_revision:'catalog-one',
    catalog_snapshot_sha256:seal.snapshotSha256,manifest_sha256:'c'.repeat(64)};
  const version='01234567-89ab-cdef-0123-456789abcdef';
  const make=(identity=raw,second=version)=>{let calls=0;return async url=>{
    if(url.includes('catalog-release.json'))return Response.json(identity);
    return Response.json({success:true,result:{deployments:[{id:version,versions:[{version_id:++calls===1?version:second,percentage:100}]}]}});
  };};
  const result=await routineServingPrior('synthetic',seal,make());
  assert.equal(result.releaseId,'code-only');assert.equal(result.versionReference,version);
  await assert.rejects(routineServingPrior('synthetic',seal,make({...raw,catalog_snapshot_sha256:'d'.repeat(64)})),/serving_identity/);
  await assert.rejects(routineServingPrior('synthetic',seal,make(raw,'11234567-89ab-cdef-0123-456789abcdef')),/serving_identity/);
  await assert.rejects(routineServingPrior('synthetic',seal,make({...raw,extra:true})),/serving_identity/);
});
test('routine publication strips retired search budgets while preserving the verified index',()=>{
  assert.deepEqual(routineSearchPolicy(null),{enabled:false});
  const base=automationRuntime().base;
  const policy={enabled:true,dailyRequestCap:50,dailyTokenCap:32768,derivedCatalog:{
    path:base+'/search/catalog.json',sha256:'a'.repeat(64),indexName:'stupid-gifts-semantic-v1'}};
  const current={enabled:true,derivedCatalog:policy.derivedCatalog};
  assert.deepEqual(routineSearchPolicy(policy),current);assert.deepEqual(routineSearchPolicy(current),current);
  for(const change of [{dailyRequestCap:51},{dailyTokenCap:32769},{enabled:false},{extra:true},
    {derivedCatalog:{...policy.derivedCatalog,indexName:'stupid-gifts-production'}},
    {derivedCatalog:{...policy.derivedCatalog,path:'/tmp/catalog.json'}},
    {derivedCatalog:{...policy.derivedCatalog,path:base+'/../catalog.json'}}])
    assert.throws(()=>routineSearchPolicy({...policy,...change}),/semantic_policy/);
});
test('routine Free admission accepts an empty provider error array but refuses actual or malformed errors',async()=>{
  const send=errors=>async(...args)=>Response.json({...await(await usage(0,0)(...args)).json(),errors});
  assert.equal((await headroom('synthetic',undefined,null,send([]))).rowsRead,0);
  for(const errors of [[{message:'provider unavailable'}],{},'invalid'])
    await assert.rejects(headroom('synthetic',undefined,null,send(errors)),/headroom_unavailable/);
  await assert.rejects(headroom('synthetic',undefined,null,send([{extensions:{code:'budget'}}])),/headroom_rate_limited/);
  await headroom('synthetic',undefined,null,async(url,init)=>{
    assert.match(JSON.parse(init.body).query,/limit:1000,/);return usage(0,0)(url,init);
  });
  await assert.rejects(headroom('synthetic',undefined,null,async()=>Response.json({data:{viewer:{accounts:[{
    d1AnalyticsAdaptiveGroups:Array.from({length:1000},()=>({sum:{rowsRead:0,rowsWritten:0}}))}]}}})),/headroom_unavailable/);
});

test('routine Free admission includes remaining work, uncertainty, and untouched shared headroom',async()=>{
  const result=await headroom('synthetic',undefined,null,usage(2_000_000,20_000));
  assert.equal(result.rowsRead,2_000_000);
  assert.equal(result.untouchedReads,300_000);
  await assert.rejects(headroom('synthetic',undefined,null,usage(2_700_000,20_000)),/free_headroom/);
  await assert.rejects(headroom('synthetic',undefined,null,usage(2_000_000,56_000)),/free_headroom/);
});
test('settled work is not double charged but delayed analytics cannot erase it',async()=>{
  const spent={knownRowsRead:100_000,knownRowsWritten:1_000};
  await headroom('synthetic',spent,{rowsRead:2_000_000,rowsWritten:20_000},usage(2_100_000,21_000));
  await assert.rejects(headroom('synthetic',spent,{rowsRead:2_700_000,rowsWritten:20_000},usage(0,0)),/free_headroom/);
});
test('missing, malformed, exceeded or uncertain usage cannot authorize provider work',async()=>{
  for(const [read,write]of [[null,0],[0,null],[-1,0],[0,-1],[Number.MAX_SAFE_INTEGER+1,0]])
    await assert.rejects(headroom('synthetic',undefined,null,usage(read,write)),/headroom_invalid/);
  for(const spent of [{knownRowsRead:-1,knownRowsWritten:0},{knownRowsRead:Number.MAX_SAFE_INTEGER+1,knownRowsWritten:0},
    {knownRowsRead:0,knownRowsWritten:0,unconfirmedRequests:-1}])
    await assert.rejects(headroom('synthetic',spent,null,usage(0,0)),/run_budget_exceeded/);
});
test('historical unknowns remain charged but do not categorically prohibit current readback',async()=>{
  await headroom('synthetic',{knownRowsRead:100,knownRowsWritten:20,unconfirmedRequests:2},null,usage(100,20));
});
test('verified Standard uses measured finite full-catalog margin without relaxing Free or merchant limits',async()=>{
  assert.deepEqual(routineLimits('free'),{requests:5000,statements:12000,reportedRowsRead:1500000,reportedRowsWritten:30000});
  assert.deepEqual(routineLimits('standard'),{requests:6000,statements:12000,reportedRowsRead:3000000,reportedRowsWritten:40000});
  await headroom('synthetic',{knownRowsRead:1_830_000,knownRowsWritten:20_373},null,usage(30_000_000,200_000),'standard');
  await headroom('synthetic',{knownRowsRead:3_000_001,knownRowsWritten:0},null,usage(0,0),'standard');
  assert.throws(()=>routineLimits('unknown'),/plan_unavailable/);
});
test('provider-confirmed Standard skips obsolete Free account ceilings but keeps its finite run limit',async()=>{
  assert.equal(await currentD1Plan('synthetic',async()=>Response.json({success:true,result:{standard:true}})),'standard');
  assert.equal(await currentD1Plan('synthetic',async()=>Response.json({success:true,result:{standard:false}})),'free');
  await assert.rejects(currentD1Plan('synthetic',async()=>Response.json({success:true,result:{}})),/plan_unavailable/);
  await headroom('synthetic',undefined,null,usage(6_000_000,200_000),'standard');
  await assert.rejects(headroom('synthetic',undefined,null,usage(6_000_000,200_000),'free'),/free_headroom/);
  await headroom('synthetic',{knownRowsRead:3_000_001,knownRowsWritten:0},null,usage(0,0),'standard');
});

test('Standard usage reporting failure is unknown/advisory, not another release budget gate',async()=>{
  const fail=async()=>Response.json({errors:[{extensions:{code:'budget'}}]});
  const result=await observeHeadroom('synthetic',undefined,null,fail,'standard');
  assert.equal(result.usageUnknown,true);assert.equal(result.rowsRead,undefined);
  for(const send of [async()=>{throw Error('private transport detail');},async()=>new Response('not JSON')])
    assert.equal((await observeHeadroom('synthetic',undefined,null,send,'standard')).usageUnknown,true);
  await assert.rejects(observeHeadroom('synthetic',{knownRowsRead:-1,knownRowsWritten:0},null,fail,'standard'),/run_budget_exceeded/);
  await assert.rejects(observeHeadroom('synthetic',undefined,null,fail,'free'),/headroom_rate_limited/);
});
