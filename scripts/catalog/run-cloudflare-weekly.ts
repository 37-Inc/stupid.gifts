import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, open, realpath } from 'node:fs/promises';
import { isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { createCatalogD1Rest, catalogD1FailureDetail } from './d1-write-rest.ts';
import { checkCloudflareRunner, resolveReadToken, resolveCatalogCredential, resolveCloudflareCredential, validateRunnerCheckConfig } from './check-cloudflare-runner.ts';
import type { CloudflareCredentialReference } from './check-cloudflare-runner.ts';
import {isCatalogCredentialReference} from './credential-reference.ts';
import type {CatalogCredentialReference} from './credential-reference.ts';
import { createD1CatalogMaintenanceStore, createD1CatalogPreparationStore, loadMaintenanceVectorPayload } from './maintenance-d1.ts';
import { createD1CatalogTelemetryStore } from './telemetry-d1.ts';
import { createCatalogProviderEvidence } from './provider-evidence.ts';
import { createVectorizeRestAdapters } from './vectorize-rest.ts';
import { deliverOwnedOutboxEvent, deliverOwnedApprovedCohortVector, deliverOwnedApprovedCohortBatch, prepareOwnedApprovedCohortPlan, settleOwnedApprovedCohortVectorProof } from './owned-vector-delivery.ts';
import { canonicalJson, sha256 } from './migration.ts';
import { decodePgvectorSendBase64 } from './pgvector-binary.ts';
import { openRunWorkspace, readRunWorkspace, WORKSPACE_BLOB_LIMITS } from './run-workspace.ts';
import type { ArtifactRef, BudgetReservation, BudgetSettlement, ConfirmedUsage, RequestCharge, RetentionPolicy, RunWorkspace, RunWorkspaceOptions, WorkspaceCheckpoint, PublicationFinishBudget } from './run-workspace.ts';
import { executePublication, validatePublicationConfig } from './publish-release.ts';
import {publishRuntimeCatalog,readAcceptedRuntimeHandoff,applyReviewedRuntimeHomepage} from './publish-runtime-catalog.ts';
import {prepareRuntimeDeltaPublication,commitPreparedRuntimeDelta} from './runtime-delta-publication.ts';
import { accountedPublicationReadFetch, accountedPublicationFetch, isAccountedPublicationFetch } from './publication-read-fetch.ts';
import { accountedPublicationUploadCommand, isAccountedPublicationUploadCommand } from './publication-upload-command.ts';
import { approvedRequestControl, hydrateApprovedRequest, approvedRevisionControl, hydrateApprovedRevision,
  durableApprovedRevisionControl,hydrateDurableApprovedRevision,
  approvedArtifactObservedAt, readApprovedPrior, createPublishedApprovedCatalogSeal, createPublishedApprovedCatalogSealFromControl,catalogSuccessorBytes } from './approved-catalog-seal.ts';
import {isPersistentCatalogSeal,reconstructPermanentSnapshot} from './permanent-catalog-seal.ts';
import {recoverProjectionSeal} from './recover-projection-seal.ts';
import type {PermanentCatalogSeal} from './permanent-catalog-seal.ts';
import type { ApprovedCatalogSeal } from './approved-catalog-seal.ts';
import type {CatalogSuccessor} from './approved-catalog-seal.ts';
import {encodeBuildRequest} from '../../lib/catalog/build-requests.ts';
import type { PublicationConfig } from './publish-release.ts';
import { claimMutationOwnership, releaseMutationOwnership, readMutationOwner } from '../../lib/catalog/mutation-fence.ts';
import type { MutationOwner } from '../../lib/catalog/mutation-fence.ts';
import { approvedCohortOperationKey, approvedCohortVectorPlan } from '../../lib/catalog/freeze-approved-cohort.ts';
import type { ApprovedCohortRequest, ApprovedCohortRevision } from '../../lib/catalog/freeze-approved-cohort.ts';
import {validateAutomationCohort} from '../../lib/catalog/automation-cohort.ts';
import type {AutomationCohortAuthority} from '../../lib/catalog/automation-cohort.ts';
import type { CatalogD1 } from '../../lib/catalog/storage/d1.ts';
import { canonicalTime } from '../../lib/catalog/snapshot.ts';
import {repairApprovedNewSlugs} from './new-product-slug-repair.ts';
import {syncApprovedSearchDelta} from './sync-semantic-delta.ts';
import {maintenanceDigest} from './maintenance-state.ts';
import {productPresentation} from '../../lib/catalog/presentation.ts';
import type {Merchandising,GagAppeal} from '../../lib/catalog/merchandising.ts';
import {prepareCatalogProducts} from './prepare-products.mjs';
import {createReviewedPhaseJournal,applyReviewedPhase,reconcileReviewedPhaseOwner} from './reviewed-provider-phases.mjs';
import {routineUploadRetry} from './routine-upload-retry.ts';
import {automationRuntime} from './automation-runtime.mjs';
import {loadSavedAdmission,savedAdmissionEvidence} from './saved-admission.mjs';
import {repairSavedAdmission as repairSavedAdmissionFromOutputs,retainedFailedAdmission} from './saved-admission-repair.mjs';
import amazonCreators from '../../lib/amazon-creators.js';
import { automatedCatalogPhases,exactProductAdmissionPhase,validateCatalogAutomation,dailyCatalogPhases, pacificCatalogCalendar, runDailyCatalogWithBackend, withCatalogCadence, validCatalogRunKey } from '../ops/catalog-daily.mjs';
import {validateExecutionAdoption,validateExecutionAdoptionConfigs} from './execution-adoption.ts';
import type {ExecutionAdoption} from './execution-adoption.ts';
import {encodeReviewedUploadActivationApproval,readReviewedUploadActivation} from '../../lib/catalog/build-requests.ts';

type KeychainRef={service:string;account:string};
type InputRef={path:string;sha256:string;observedAt:string};
export interface CloudflareWeeklyConfig {
  schemaVersion:1;runId:string;catalogRevision:string;codeSha:string;environment:'staging'|'production';accountId:string;
  database:{id:string;name:string};vectorIndex:{name:string;dimensions:1536;metric:'cosine'};
  catalog:{associateTag:string;marketplace:'www.amazon.com'};backfillLimit:number;
  cadence?:{day:string;featuredIds:string[];runKey?:string;photosOnly?:true;admitAsins?:string[];
    automation?:{schemaVersion:1;refreshIds:string[];discovery:boolean;leadAsins?:string[];recentRejects?:string[];searchTopics?:string[]}};
  credentials:{cloudflare:CloudflareCredentialReference;amazonId:CatalogCredentialReference;amazonSecret:CatalogCredentialReference;amazonVersion:string;openai?:CatalogCredentialReference;stagingAuthSecret?:CatalogCredentialReference};
  limits:{requests:number;statements:number;reportedRowsRead?:number;reportedRowsWritten?:number};retention:RetentionPolicy;
  inputs:{previous:InputRef;context:InputRef;rights:InputRef;originalVectors?:InputRef;savedAdmission?:InputRef;staffPreparation?:InputRef};publication:PublicationConfig;
}
export const WEEKLY_RESUME_STATES=Object.freeze({
  created:'No provider phase started; the exact initial claim can be recovered.',
  phases_running:'Ambiguous provider work: STOP for explicit review; never replay automatically.',
  phases_complete:'Providers finished; await a separately reviewed post-phase approval, then drain/freeze.',
  draining:'Resume only the pinned outbox event and immutable payload; unknown mutation stays owned.',
  freezing:'Resume the same full-catalog seal and genuine whole native plan; <=30 reviewed changes, not a30-vector truncation.',
  publishing:'Resume pinned build/upload/activation/readback only; no merchant/model phases.',
  published:'Verified receipt; deliberately reacquire writing solely for exact telemetry finalization.',
  finalized:'Terminal exact telemetry readback; never rerun.',
  phase_failed:'Terminal failed/partial provider phase; review retained receipts, never rerun.',
  attention:'Explicit reconciliation needed; never infer completion or take ownership.',
});
const KEY=/^[a-zA-Z0-9._-]{1,100}$/;const HASH=/^[a-f0-9]{64}$/;
const repository=resolve(fileURLToPath(new URL('../..',import.meta.url)));
const exact=(value:unknown,keys:string)=>!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).sort().join(',')===keys;
const safeCode=(error:unknown)=>error instanceof Error&&/^[a-z][a-z0-9_]{1,100}$/.test(error.message)?error.message:'weekly_requires_review';
const resolving=(checkpoint:{control?:WorkspaceCheckpoint['control']})=>Boolean(checkpoint.control?.publication
  &&(checkpoint.control.publication.permit||checkpoint.control.publication.stage==='activating'));
/** Only an exact separately approved upload continuation can leave attention.
 * The publisher still authenticates its journal, claims, owner and provider. */
export function reviewedUploadResume(saved:{sha256:string;checkpoint:Omit<WorkspaceCheckpoint,'state'>}|null,
  retry:Parameters<typeof executePublication>[0]['reviewedUploadRetry']):boolean {
  if(!saved||!retry||!exact(retry,retry.transport?'approval,evidence,transport':'approval,evidence')||!exact(retry.evidence,'reference,sha256')
    ||retry.evidence.reference!==`objects/${retry.evidence.sha256}.json`)return false;
  try{encodeReviewedUploadActivationApproval(retry.approval);}catch{return false;}
  const cp=saved.checkpoint,c=cp.control?.publication,a=retry.approval,p=cp.pins;
  if(![4,5].includes(a.schemaVersion)||!['attention',...(retry.transport||a.schemaVersion===5?['publishing']:[])].includes(cp.phase)||cp.owner?.phase!=='freezing'||!c||c.permit||c.deploymentId
    ||!p.publicationUploadPending||!p.publicationUploadReview||p.publicationUploadAcknowledged
    ||p.publicationUploadRetryAcknowledged&&!p.publicationUploadRetryPending
    ||a.requestId!==c.requestId||a.packageSha256!==c.packageSha256||a.configSha256!==c.configSha256
    ||a.reviewPinSha256!==p.publicationUploadReview.sha256||a.evidenceSha256!==retry.evidence?.sha256)return false;
  if(retry.transport&&(!exact(retry.transport,'previous')||!exact(retry.transport.previous,'reference,sha256')
    ||retry.transport.previous.reference!==`objects/${retry.transport.previous.sha256}.json`
    ||retry.transport.previous.sha256!==p.publicationUploadRetryPending?.sha256||p.publicationUploadRetryAcknowledged))return false;
  const label=a.schemaVersion===5?`publicationUploadRoutine${a.attempt}`:retry.transport?'publicationUploadTransport':'publicationUploadRetry';
  const pending=p[`${label}Pending`],ack=p[`${label}Acknowledged`];
  if(ack&&!pending)return false;
  return pending
    ?!!ack&&['uploading','uploaded'].includes(c.stage)
    :saved.sha256===a.checkpointSha256&&c.stage==='uploading'&&c.versionReference===null;
}
/** A committed CAS with a lost local permit must be reconciled BEFORE any
 * revision hydration/native proof using the stale freezing owner. Never retry
 * the CAS here, infer its result from elapsed time, or dispatch a provider call. */
export async function recoverMarkedReviewedActivation(options:{db:CatalogD1;workspace:Pick<RunWorkspace,'readArtifact'>;
  saved:{sha256:string;checkpoint:WorkspaceCheckpoint};config:PublicationConfig;
  retry:Parameters<typeof executePublication>[0]['reviewedUploadRetry'];
  finishAuthorization?:Parameters<typeof executePublication>[0]['finishAuthorization']}) {
  const {db,workspace,saved,config,retry}=options,cp=saved.checkpoint,c=cp.control?.publication,pins=cp.pins;
  if(!pins.reviewedUploadActivationPending||c?.permit||!retry||![4,5].includes(retry.approval.schemaVersion))return null;
  if(!c||c.stage!=='uploaded'||!c.publication||!c.versionReference||!cp.owner||!['publishing','attention'].includes(cp.phase)
    ||!reviewedUploadResume({...saved,checkpoint:{...cp,phase:'attention'}},retry))
    throw new Error('weekly_reviewed_activation_fenced');
  const label=retry.approval.schemaVersion===5?`publicationUploadRoutine${retry.approval.attempt}`:retry.transport?'publicationUploadTransport':'publicationUploadRetry';
  const pending=pins[`${label}Pending`],acknowledged=pins[`${label}Acknowledged`];
  const record=await workspace.readArtifact(pending) as {original:unknown};
  const input={claim:c.build,publication:c.publication,versionReference:c.versionReference,owner:cp.owner,
    approval:retry!.approval,original:record.original,
    ...(retry.approval.schemaVersion===5&&config.servingPrior?{servingPrior:config.servingPrior}:{}),
    ...(retry!.priorApproval?{priorApproval:retry!.priorApproval}:{}),
    ...(options.finishAuthorization?{finishAuthorization:options.finishAuthorization}:{})};
  const expected={schemaVersion:1,input,retryPending:pending,retryAcknowledged:acknowledged,configSha256:sha256(canonicalJson(config))};
  if(canonicalJson(await workspace.readArtifact(pins.reviewedUploadActivationPending))!==canonicalJson(expected))
    throw new Error('weekly_reviewed_activation_fenced');
  const permit=await readReviewedUploadActivation(db,input as Parameters<typeof readReviewedUploadActivation>[1]);
  // Hydrate under the actual owner, but leave the checkpoint untouched. The
  // publisher must perform its exact marked-permit read, durable dispatch marker
  // and FIRST POST together; an already saved permit is reconciliation-only.
  return permit.mutationOwner!;
}
let executing=false; // Environment isolation across differing DB/workspace scopes in ONE process.

export function validateCloudflareWeeklyConfig(input:unknown):CloudflareWeeklyConfig {
  const c=input as CloudflareWeeklyConfig;
  const rowBudget=c?.limits&&typeof c.limits==='object'&&('reportedRowsRead' in c.limits||'reportedRowsWritten' in c.limits);
  const credentialKeys=['amazonId','amazonSecret','amazonVersion','cloudflare',...(c?.credentials?.openai?['openai']:[]),...(c?.credentials?.stagingAuthSecret?['stagingAuthSecret']:[])].sort().join(',');
  if(!exact(c,['accountId','backfillLimit','catalog','catalogRevision','codeSha','credentials','database','environment','inputs','limits','publication','retention','runId','schemaVersion','vectorIndex',...(c?.cadence?['cadence']:[])].sort().join(','))
    ||c.schemaVersion!==1||!KEY.test(c.runId)||!KEY.test(c.catalogRevision)||c.catalogRevision.length>64||!/^[a-f0-9]{40}$/.test(c.codeSha)
    ||!Number.isInteger(c.backfillLimit)||c.backfillLimit<0||c.backfillLimit>25
    ||!exact(c.credentials,credentialKeys)||!c.cadence&&!c.credentials.openai
    ||c.environment==='staging'&&!c.credentials.stagingAuthSecret
    ||!isCatalogCredentialReference(c.credentials.amazonId,'amazonId')||!isCatalogCredentialReference(c.credentials.amazonSecret,'amazonSecret')
    ||c.credentials.openai!==undefined&&!isCatalogCredentialReference(c.credentials.openai,'openai')
    ||c.credentials.stagingAuthSecret!==undefined&&!isCatalogCredentialReference(c.credentials.stagingAuthSecret,'stagingAuthSecret')
    ||!['2.1','2.2','2.3','3.1','3.2','3.3'].includes(c.credentials.amazonVersion)
    ||!exact(c.limits,rowBudget
      ?'reportedRowsRead,reportedRowsWritten,requests,statements':'requests,statements')
    ||!Number.isInteger(c.limits.requests)||c.limits.requests<2||c.limits.requests>10000
    ||!Number.isInteger(c.limits.statements)||c.limits.statements<1||c.limits.statements>25000
    ||rowBudget&&(!Number.isInteger(c.limits.reportedRowsRead)||!Number.isInteger(c.limits.reportedRowsWritten))
    ||c.limits.reportedRowsRead!==undefined&&(!Number.isInteger(c.limits.reportedRowsRead)||c.limits.reportedRowsRead<1||c.limits.reportedRowsRead>3_000_000)
    ||c.limits.reportedRowsWritten!==undefined&&(!Number.isInteger(c.limits.reportedRowsWritten)||c.limits.reportedRowsWritten<1||c.limits.reportedRowsWritten>50_000)
    ||!exact(c.inputs,['context','previous','rights',...(c.inputs?.originalVectors?['originalVectors']:[]),...(c.inputs?.savedAdmission?['savedAdmission']:[]),...(c.inputs?.staffPreparation?['staffPreparation']:[])].sort().join(',')))throw new Error('weekly_configuration_invalid');
  if(c.inputs.staffPreparation&&(c.cadence?.admitAsins?.length!==1||c.cadence.automation||c.inputs.savedAdmission))throw Error('weekly_staff_preparation_scope');
  if(c.inputs.savedAdmission&&(!c.cadence?.admitAsins||c.cadence.automation))throw Error('weekly_saved_admission_scope');
  if(c.cadence&&(!exact(c.cadence,`${Object.hasOwn(c.cadence,'admitAsins')?'admitAsins,':''}${Object.hasOwn(c.cadence,'automation')?'automation,':''}day,featuredIds${Object.hasOwn(c.cadence,'photosOnly')?',photosOnly':''}${c.cadence.runKey===undefined?'':',runKey'}`)
    ||c.cadence.admitAsins!==undefined&&(c.cadence.photosOnly||!c.cadence.runKey||!Array.isArray(c.cadence.admitAsins)
      ||!c.cadence.admitAsins.length||c.cadence.admitAsins.length>10||new Set(c.cadence.admitAsins).size!==c.cadence.admitAsins.length
      ||c.cadence.admitAsins.some(id=>! /^[A-Z0-9]{10}$/.test(id)))
    ||Object.hasOwn(c.cadence,'photosOnly')&&c.cadence.photosOnly!==true
    ||c.cadence.runKey!==undefined&&(!validCatalogRunKey(c.cadence.runKey)||c.cadence.runKey!==c.runId)
    ||!/^\d{4}-\d{2}-\d{2}$/.test(c.cadence.day)
    ||pacificCatalogCalendar(`${c.cadence.day}T12:00:00Z`).day!==c.cadence.day||c.backfillLimit!==0
    ||!Array.isArray(c.cadence.featuredIds)||c.cadence.featuredIds.length>100||new Set(c.cadence.featuredIds).size!==c.cadence.featuredIds.length
    ||c.cadence.featuredIds.some(id=>!/^[A-Z0-9]{10}$/.test(id))))throw new Error('weekly_cadence_invalid');
  if(c.cadence&&Object.hasOwn(c.cadence,'automation')){
    validateCatalogAutomation(c.cadence.automation);
    if(!c.cadence.runKey||c.cadence.admitAsins||c.cadence.photosOnly&&c.cadence.automation!.discovery)
      throw new Error('weekly_cadence_invalid');
  }
  validateRunnerCheckConfig({schemaVersion:1,environment:c.environment,accountId:c.accountId,database:c.database,vectorIndex:c.vectorIndex,
    catalog:c.catalog,cloudflareReadToken:c.credentials.cloudflare});
  const p=validatePublicationConfig(c.publication);
  if(p.environment!==c.environment||p.accountId!==c.accountId||p.database.id!==c.database.id||p.database.name!==c.database.name
    ||p.indexName!==c.vectorIndex.name||p.codeSha!==c.codeSha)throw new Error('weekly_publication_scope');
  for(const ref of Object.values(c.inputs)){
    if(!exact(ref,'observedAt,path,sha256')||!isAbsolute(ref.path)||!HASH.test(ref.sha256))throw new Error('weekly_input_reference');canonicalTime(ref.observedAt);
  }
  return structuredClone(c);
}
async function reviewedBytes(path:string,digest:string,repo:string,max=512*1024,canonical=false) {
  if(!isAbsolute(path)||!HASH.test(digest))throw new Error('weekly_private_input');
  const stat=await lstat(path);const actual=await realpath(path);const rel=relative(await realpath(repo),actual);
  if(stat.isSymbolicLink()||!stat.isFile()||stat.uid!==process.getuid?.()||stat.mode&0o077||stat.size>max
    ||rel===''||!rel.startsWith('..')&&!isAbsolute(rel))throw new Error('weekly_private_input');
  const handle=await open(path,constants.O_RDONLY|constants.O_NOFOLLOW);
  try{
    const opened=await handle.stat();if(opened.ino!==stat.ino||opened.dev!==stat.dev)throw new Error('weekly_private_input');
    const chunks:Buffer[]=[];let length=0;const hasher=createHash('sha256');
    for(;;){const chunk=Buffer.alloc(Math.min(WORKSPACE_BLOB_LIMITS.chunkBytes,max+1-length)),part=await handle.read(chunk);
      if(!part.bytesRead)break;length+=part.bytesRead;if(length>max)throw new Error('weekly_private_input');
      const bytes=chunk.subarray(0,part.bytesRead);chunks.push(bytes);hasher.update(bytes);}
    const after=await handle.stat();
    const bytes=Buffer.concat(chunks),actualDigest=canonical?sha256(canonicalJson(JSON.parse(bytes.toString('utf8')))):hasher.digest('hex');
    if(after.size!==stat.size||after.mtimeMs!==stat.mtimeMs||after.ctimeMs!==stat.ctimeMs||actualDigest!==digest)throw new Error('weekly_input_digest');
    return bytes;
  }finally{await handle.close();}
}
async function reviewed(path:string,digest:string,repo:string,max=512*1024,canonical=false) {
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await reviewedBytes(path,digest,repo,max,canonical)));
}
// Strip product/candidate bodies and search-theme strings from phase counts.
// Token/cost usage remains exact private operational evidence, not analytics.
function numbers(value:unknown):unknown {
  if(typeof value==='number')return Number.isFinite(value)?value:null;
  if(typeof value==='boolean'||value===null)return value;
  if(value&&typeof value==='object'&&!Array.isArray(value))return Object.fromEntries(Object.entries(value)
    .filter(([,v])=>v===null||['number','boolean','object'].includes(typeof v)&&!Array.isArray(v)).map(([k,v])=>[k,numbers(v)]));
  return null;
}
function finalization(input:Record<string,unknown>) {
  return{counts:numbers(input.counts),timingsMs:input.timingsMs,usage:input.usage,
    warnings:(Array.isArray(input.warnings)?input.warnings:[]).map(w=>({phase:String(w.phase||'unknown').slice(0,40),reasonCode:String(w.reasonCode||'unknown').slice(0,80)}))};
}
// Only the row counts of one answered request may wait. Its reservation is
// already durable, so a hard stop leaves it charged and explicitly unknown.
// This never buffers product writes, owner changes, receipts or failed calls.
export function pairApplicationUsage(ws:Pick<RunWorkspace,'reserveBudget'|'settleBudget'>){
  let pending:ConfirmedUsage|undefined;
  let intent:((charge:RequestCharge)=>Promise<boolean>)|undefined;
  const take=()=>{const last=pending;pending=undefined;return last;};
  const save=async(last?:ConfirmedUsage)=>{
    if(last)await ws.settleBudget(last.id,{status:'known',usage:last.usage});
  };
  return {
    // Apply is serial. Commit the intent with the first request BEFORE sending
    // it, including when the prior response already supplied the observation.
    beforeRequest(commit:(charge:RequestCharge)=>Promise<boolean>){
      if(intent)throw Error('application_intent_pending');
      intent=commit;
    },
    async reserveBudget(request:BudgetReservation){
      const previous=take(),commit=intent;intent=undefined;
      try{
        if(commit&&await commit({type:'reserve',reservation:request,...(previous?{previousUsage:previous}:{})}))return;
        // Replayed intents already have a durable checkpoint, not a new charge.
        await ws.reserveBudget(request,previous);
      }
      catch(error){await save(previous);throw error;}
    },
    async settleBudget(id:string,result:BudgetSettlement){
      if(result.status==='unknown'||pending)return ws.settleBudget(id,result);
      pending={id,usage:result.usage};
    },
    flush:()=>save(take()),
  };
}

// Snapshot/projection receipts bind JSON.stringify order, not canonicalJson.
// Preserve that reviewed byte order through the workspace's canonical store.
export async function putOrdered(ws:RunWorkspace,value:unknown,observedAt:string,kind:'phase'|'publication'='publication'){
  const bytes=JSON.stringify(value);
  return Buffer.byteLength(canonicalJson(bytes))<=WORKSPACE_BLOB_LIMITS.artifactBytes
    ?ws.putArtifact(bytes,{kind,observedAt}):ws.putBlob(Buffer.from(bytes,'utf8'),{kind,observedAt});
}
export async function readOrdered<T>(ws:RunWorkspace,ref:ArtifactRef):Promise<T>{
  const value=await ws.readArtifact(ref);
  if(ref.reference.startsWith('controls/'))return value as T;
  return JSON.parse(typeof value==='string'?value:new TextDecoder('utf-8',{fatal:true}).decode(await ws.readBlob(ref))) as T;
}
/** Reproduce the old content address without saving or renewing its body. */
export function orderedArtifactRef(value:unknown,raw?:Buffer):ArtifactRef{
  const text=JSON.stringify(value),bytes=raw??Buffer.from(text);
  let body:unknown=text;
  if(bytes.length>WORKSPACE_BLOB_LIMITS.artifactBytes||Buffer.byteLength(canonicalJson(text))>WORKSPACE_BLOB_LIMITS.artifactBytes){
    const digest=createHash('sha256').update(bytes).digest('hex'),count=Math.ceil(bytes.length/WORKSPACE_BLOB_LIMITS.chunkBytes),parts=[];
    for(let index=0;index<count;index++){
      const part=bytes.subarray(index*WORKSPACE_BLOB_LIMITS.chunkBytes,(index+1)*WORKSPACE_BLOB_LIMITS.chunkBytes);
      parts.push(sha256(canonicalJson({schemaVersion:1,type:'run-workspace-chunk',blobSha256:digest,blobByteLength:bytes.length,
        index,count,sha256:createHash('sha256').update(part).digest('hex'),byteLength:part.length,base64:part.toString('base64')})));
    }
    body={schemaVersion:1,type:'run-workspace-blob',sha256:digest,byteLength:bytes.length,chunkBytes:WORKSPACE_BLOB_LIMITS.chunkBytes,parts};
  }
  const digest=sha256(canonicalJson(body));return{sha256:digest,reference:`objects/${digest}.json`};
}
async function readOriginalVectors(ws:RunWorkspace,ref:ArtifactRef):Promise<Record<string,unknown>> {
  const value=await ws.readArtifact(ref);
  return(value&&typeof value==='object'&&!Array.isArray(value)&&value.type==='run-workspace-blob'
    ?JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await ws.readBlob(ref))):value) as Record<string,unknown>;
}
export async function providerEnvironment(config:Pick<CloudflareWeeklyConfig,'credentials'|'catalog'> & {inputs:{savedAdmission?:unknown}},resolveToken:(ref:KeychainRef)=>Promise<string>,needsModel:boolean,needsAmazon=!config.inputs.savedAdmission) {
  if(needsModel&&!config.credentials.openai)throw new Error('weekly_model_credentials_missing');
  const names=Object.keys(process.env).filter(key=>/^(CATALOG_|AMAZON_|OPENAI_|GOOGLE_SEARCH_|POSTGRES_|VERCEL_)/.test(key));
  const values={...Object.fromEntries(names.map(key=>[key,undefined])),AMAZON_ASSOCIATE_TAG:config.catalog.associateTag,
    AMAZON_MARKETPLACE:config.catalog.marketplace,AMAZON_CREATORS_CREDENTIAL_VERSION:config.credentials.amazonVersion,
    AMAZON_CREATORS_CREDENTIAL_ID:needsAmazon?await resolveCatalogCredential(config.credentials.amazonId,resolveToken):undefined,AMAZON_CREATORS_CREDENTIAL_SECRET:needsAmazon?await resolveCatalogCredential(config.credentials.amazonSecret,resolveToken):undefined,
    OPENAI_API_KEY:needsModel?await resolveCatalogCredential(config.credentials.openai!,resolveToken):undefined};
  return values;
}
export async function scopedProviders<T>(values:Awaited<ReturnType<typeof providerEnvironment>>,action:()=>Promise<T>) {
  const old=Object.fromEntries(Object.keys(values).map(key=>[key,process.env[key]]));
  try{for(const [key,value]of Object.entries(values)){if(value===undefined)delete process.env[key];else process.env[key]=value;}amazonCreators.clearToken();return await action();}
  finally{amazonCreators.clearToken();for(const [key,value]of Object.entries(old)){if(value===undefined)delete process.env[key];else process.env[key]=value;}}
}
// Reproduce the pinned authority from the original operation order, never
// from whichever products happen to be currently visible. A different
// membership, order, owner or run cannot satisfy the saved digest.
export async function expiredDeltaAuthority(db:CatalogD1,config:CloudflareWeeklyConfig,configSha256:string,cp:WorkspaceCheckpoint){
  const automation=config.cadence?.automation;
  if(!automation||!cp.pins.automationAuthority||!cp.pins.automationJournal||cp.owner?.phase!=='writing')
    throw Error('weekly_recovery_approval');
  const byId=new Map<string,{id:string;publicId:string}>();
  for(let offset=0;offset<=10000;offset+=1000){
    const rows=(await db.prepare(`SELECT p.id,p.public_id publicId FROM catalog_maintenance_operations o,
      json_each(o.changes_json) c JOIN products p ON p.id=json_extract(c.value,'$.productId')
      WHERE o.run_id=? ORDER BY o.next_epoch,o.operation_id,c.key LIMIT 1000 OFFSET ?`)
      .bind(config.runId,offset).all<{id:string;publicId:string}>()).results;
    if(offset+rows.length>10000)throw Error('weekly_recovery_approval');
    for(const p of rows)byId.set(p.id,p);
    if(rows.length<1000)break;
  }
  const changed=[...byId.values()],products=[];
  // Original authority was captured in 30-item batches, sorted within each batch.
  for(let i=0;i<changed.length;i+=30)products.push(...changed.slice(i,i+30).sort((a,b)=>a.id.localeCompare(b.id)));
  const refresh=new Set(automation.refreshIds);
  const authority:AutomationCohortAuthority={schemaVersion:1,runId:config.runId,configSha256,
    journalSha256:cp.pins.automationJournal.sha256,writerGeneration:cp.owner.generation,
    refreshIds:automation.refreshIds,admittedIds:changed.map(p=>p.id).filter(id=>!refresh.has(id)),products,
    ...(config.cadence?.photosOnly?{photosOnly:true as const}:{})};
  if(sha256(canonicalJson(authority))!==cp.pins.automationAuthority.sha256)throw Error('weekly_recovery_approval');
  return authority;
}

async function releaseExact(db:CatalogD1,owner:MutationOwner){
  try{await releaseMutationOwnership(db,owner);}catch{
    const rows=(await db.prepare(`SELECT 1 FROM catalog_mutation_scopes WHERE environment=? AND index_name=? AND phase='idle'
      AND generation=? AND mutation_epoch=? AND external_pending=0`).bind(owner.environment,owner.indexName,owner.generation,owner.epoch).all()).results;
    if(rows.length!==1)throw new Error('weekly_release_uncertain');
  }
}
export async function pendingVectorCode(db:CatalogD1,result:{errorCode:string|null;deliveryId:string}){
  if(result.errorCode!=='mutation_unknown')return result.errorCode;
  const row=(await db.prepare('SELECT mutation_reference FROM catalog_vector_deliveries WHERE delivery_id=?').bind(result.deliveryId).all()).results[0];
  // A durable provider ACK permits bounded visibility polling of this SAME
  // delivery. No ACK remains uncertain: never turn it into a dispatch retry.
  return typeof row?.mutation_reference==='string'&&row.mutation_reference.length>0?'not_visible':'mutation_unknown';
}
export interface WeeklyDriverOptions {
  command:'preflight'|'start'|'resume'|'status';configPath:string;configSha256:string;workspace:string;
  /** Explicit already-recorded same-run recovery; never an implicit new run. */
  recovery?:{path:string;sha256:string;configPath:string;configSha256:string};
  approval?:{path:string;sha256:string};
  /** Separately reviewed continuation of one retained, failed upload. */
  reviewedUploadRetry?:{path:string;sha256:string};
  cadenceOnly?:boolean;
  /** Owner-free provider preparation; never apply a product or publish. */
  prepareOnly?:boolean;
  /** Modern publisher may consume saved work, never start provider phases. */
  publicationOnly?:boolean;
  /** Runtime storage adapter only; not serialized into historical manifests. */
  durable?:RunWorkspaceOptions['durable'];
}
type Dependencies={repository?:string;fetch?:typeof fetch;resolveToken?:(ref:KeychainRef)=>Promise<string>;resolveWranglerOAuth?:()=>Promise<string>;now?:()=>string;
  staffRuntime?:ReturnType<typeof automationRuntime>;
  beforeResume?:(spent:Awaited<ReturnType<RunWorkspace['budget']>>)=>Promise<void>;
  repairSavedAdmission?:true;
  /** Keep the hydrated revision in memory while an acknowledged native write becomes visible. */
  wait?:(ms:number)=>Promise<void>;
  /** Hosted adapter mirrors new immutable objects and this accepted head before
   * the next external effect. No alternative ownership/checkpoint store. */
  checkpointSaved?:(input:{workspace:RunWorkspace;checkpoint:{sha256:string;checkpoint:WorkspaceCheckpoint}})=>Promise<void>;
  finishRecovery?:{budget:PublicationFinishBudget;authorization:NonNullable<Parameters<typeof executePublication>[0]['finishAuthorization']>;terminalReceiptOnly?:true};
  publication?:Parameters<typeof executePublication>[0]['dependencies'];cadence?:Parameters<typeof dailyCatalogPhases>[0]};

/** Only an already admitted, activated permanent release can enter this path.
 * Normal supplier artifacts remain expired. No provider phase/build/upload or
 * activation is created; the ordinary publisher settles the existing permit. */
export async function settleActivatedPermanentWeekly(input:{db:CatalogD1 & {providerIdentity:string};ws:RunWorkspace;config:CloudflareWeeklyConfig;configSha256:string;
  token:string;publication:NonNullable<Dependencies['publication']>;reviewedUploadRetry:Parameters<typeof executePublication>[0]['reviewedUploadRetry'];
  finish?:NonNullable<Dependencies['finishRecovery']>}){
  const {db,ws,config}=input;
  let saved=await ws.readCheckpoint({controlOnly:true});
  if(!saved?.checkpoint.control?.publication)throw Error('weekly_permanent_settlement_invalid');
  if(!saved.checkpoint.control.publication.permit&&!(await ws.publicationFinishBudget()))throw Error('weekly_permanent_settlement_invalid');
  const releaseId=saved.checkpoint.control.publication.intent?.releaseId;
  if(!releaseId||releaseId!==config.publication.releaseId)throw Error('weekly_permanent_settlement_invalid');
  if(saved.checkpoint.phase==='finalized')return{state:'finalized',runId:config.runId,catalogSeal:await ws.catalogSuccessor(),budget:await ws.budget()};
  const control=await ws.readPermanentFinalization('revision') as unknown as ReturnType<typeof approvedRevisionControl>;
  const save=async(phase:'published'|'finalized',owner:MutationOwner|null)=>{
    saved=await ws.readCheckpoint({controlOnly:true});if(!saved?.checkpoint.control)throw Error('weekly_checkpoint_missing');
    saved=await ws.writeControlCheckpoint(saved.sha256,{phase,owner,control:saved.checkpoint.control});
  };
  if(saved.checkpoint.phase!=='published'&&saved.checkpoint.phase!=='finalized'){
    const p=saved.checkpoint.control!.publication!,owner=saved.checkpoint.owner;
    if(!owner)throw Error('weekly_permanent_settlement_invalid');
    const receiptOnly=input.finish?.terminalReceiptOnly||Boolean(config.cadence&&p.stage==='published');
    const revision=receiptOnly||p.stage==='published'?null:await hydrateApprovedRevision(db,owner,control);
    const result=await executePublication({db,workspace:ws,owner,revision,...(revision?{approvedCatalog:revision}:{}),
      ...(receiptOnly?{acceptedReceiptOnly:true as const}:{}),routineCare:Boolean(config.cadence),
      requestId:p.requestId,runReference:p.runReference,config:config.publication,credentials:{cloudflareToken:input.token},
      dependencies:input.publication,reviewedUploadRetry:input.reviewedUploadRetry,finishAuthorization:input.finish?.authorization});
    if(result.state!=='published')return{...result,budget:await ws.budget()};
    if(result.releaseId!==releaseId)throw Error('weekly_publication_receipt_missing');
    const receipt=(await db.prepare('SELECT * FROM publication_receipts WHERE release_id=?').bind(releaseId).all()).results;
    if(receipt.length!==1)throw Error('weekly_publication_receipt_missing');
    const seal=await createPublishedApprovedCatalogSealFromControl(db,control,
      {releaseId,receiptSha256:sha256(canonicalJson(receipt[0]))},p.vectorPlan);
    await ws.recordCatalogSuccessor(seal);await save('published',null);
  }
  if(!await ws.catalogSuccessor())throw Error('weekly_permanent_successor_missing');
  const p=saved!.checkpoint.control!.publication!;
  const summary=await ws.readPermanentFinalization('summary') as Record<string,unknown>;
  const finish={...summary,status:'completed',counts:{...summary.counts as object,
    publication:{status:'published',releaseId,receiptSha256:p.receiptSha256}}};
  let owner=saved!.checkpoint.owner;
  const scope={environment:config.environment,indexName:config.vectorIndex.name};
  // A retained finalizer owner is reused; an idle scope after a lost release
  // response must never be claimed into yet another generation.
  if(!owner){owner=await claimMutationOwnership(db,scope,{phase:'writing',ownerReference:config.runId+':finalize',
    operationKey:sha256(`finalize:${input.configSha256}`)});if(!owner)throw Error('weekly_finalize_owner');await save('published',owner);}
  const cursor={current:owner},telemetry=createD1CatalogTelemetryStore({db,owner,ownerCursor:cursor,runId:config.runId,catalogRevision:config.catalogRevision});
  const prior=await telemetry.loadCatalogRun(config.runId,{items:false});
  if(await retainedFailedAdmission(ws,db,config,input.configSha256)){
    // Keep the original failed provider attempt and its usage immutable.
  }else if(prior?.run.status==='completed'){
    if(canonicalJson(prior.run.counts)!==canonicalJson(finish.counts))throw Error('weekly_finalization_mismatch');
    const actual=await readMutationOwner(db,scope);
    if(actual){
      if(canonicalJson({...actual,epoch:owner.epoch})!==canonicalJson(owner)||actual.epoch<owner.epoch||actual.epoch>owner.epoch+1)
        throw Error('weekly_finalize_owner');
      cursor.current=actual;await save('published',actual);
    }
  }else{
    await telemetry.finishCatalogRun(config.runId,finish);const actual=await telemetry.loadCatalogRun(config.runId,{items:false});
    if(actual?.run.status!=='completed'||canonicalJson(actual.run.counts)!==canonicalJson(finish.counts))throw Error('weekly_finalization_mismatch');
    await save('published',cursor.current);
  }
  await releaseExact(db,cursor.current);await save('finalized',null);
  return{state:'finalized',runId:config.runId,releaseId,receiptSha256:p.receiptSha256,
    catalogSeal:await ws.catalogSuccessor(),budget:await ws.budget()};
}

/** Concrete opt-in local command; no scheduling, schema enablement or ambient
 * credential fallback. A post-phase approval is independently reviewed/pinned.
 * The default Goose CLI/backend and its schedule are intentionally untouched.
 */
export async function runCloudflareWeekly(options:WeeklyDriverOptions,dependencies:Dependencies={}) {
  const repo=dependencies.repository||repository;const now=dependencies.now||(()=>new Date().toISOString());
  // Canonical title/campaign reviews grow with the catalog; this is metadata,
  // not a 32 KiB control message. Keep a bounded reader and the exact raw hash.
  const original=validateCloudflareWeeklyConfig(await reviewed(options.configPath,options.configSha256,repo,8*1024*1024));
  let config=original,adoption:ExecutionAdoption|null=null;
  if(options.recovery){
    if(!['resume','status'].includes(options.command))throw new Error('weekly_recovery_command');
    adoption=await reviewed(options.recovery.path,options.recovery.sha256,repo) as ExecutionAdoption;
    validateExecutionAdoption(adoption);
    config=validateCloudflareWeeklyConfig(await reviewed(options.recovery.configPath,options.recovery.configSha256,repo,8*1024*1024));
    validateExecutionAdoptionConfigs(original,config,adoption);
    if(adoption.original.configSha256!==options.configSha256||adoption.effective.configSha256!==options.recovery.configSha256)
      throw new Error('weekly_recovery_config');
  }
  if(options.cadenceOnly&&!config.cadence)throw new Error('weekly_daily_cadence_required');
  if(config.cadence&&!config.cadence.automation&&['start','resume'].includes(options.command)&&!dependencies.cadence)
    return withCatalogCadence({workspace:options.workspace,repository:repo,now,runKey:config.cadence.runKey},(cadence:Dependencies['cadence'])=>runCloudflareWeekly(options,{...dependencies,cadence}));
  if(options.approval&&options.command!=='resume')throw new Error('weekly_approval_requires_phase_resume');
  if(options.reviewedUploadRetry&&options.command!=='resume')throw new Error('weekly_upload_retry_requires_resume');
  let reviewedUploadRetry=options.reviewedUploadRetry
    ?await reviewed(options.reviewedUploadRetry.path,options.reviewedUploadRetry.sha256,repo) as Parameters<typeof executePublication>[0]['reviewedUploadRetry']:undefined;
  const scope={environment:config.environment,indexName:config.vectorIndex.name};const resolveToken=dependencies.resolveToken||resolveReadToken;
  const workspaceOptions:RunWorkspaceOptions={directory:options.workspace,repository:adoption?original.publication.sourceRoot:repo,mode:options.command==='start'?'create':'resume',
    publicationControls:Boolean(config.publication.runtimeCatalog),
    ...(options.durable?{durable:options.durable}:{}),
    runId:original.runId,configSha256:options.configSha256,codeSha:original.codeSha,
    scope:{...scope,accountId:config.accountId,databaseId:config.database.id,databaseName:config.database.name,workerName:config.publication.workerName},
    retention:original.retention,budgetCaps:{httpRequests:original.limits.requests,sqlStatements:original.limits.statements},
    ...(config.cadence?{requestLimit:'observe' as const}:{}),
    ...(adoption?{expectedManifestSha256:adoption.original.manifestSha256}:{}),now};
  if(options.command==='status'){
    const report=await readRunWorkspace(workspaceOptions);
    return{state:'status',runId:config.runId,phase:report.checkpoint?.checkpoint.phase??'created',
      resumeStates:WEEKLY_RESUME_STATES,...report};
  }
  // Creating the first verified Worker/catalog prior is a separate audited
  // operator step, never an implicit side effect of a routine weekly run.
  if(config.publication.prior===null){
    let prior;
    try{prior=options.command==='resume'?(await readRunWorkspace(workspaceOptions)).checkpoint?.checkpoint:null;}
    catch{throw new Error('weekly_bootstrap_required');}
    if(!prior||!(['publishing','attention'].includes(prior.phase)&&resolving(prior))
      &&!['published','finalized'].includes(prior.phase))throw new Error('weekly_bootstrap_required');
  }
  if(options.command==='preflight')return checkCloudflareRunner({schemaVersion:1,environment:config.environment,accountId:config.accountId,
    database:config.database,vectorIndex:config.vectorIndex,catalog:config.catalog,cloudflareReadToken:config.credentials.cloudflare},
  {resolveToken,resolveWranglerOAuth:dependencies.resolveWranglerOAuth,fetch:dependencies.fetch});
  if(!['start','resume'].includes(options.command))throw new Error('weekly_command');
  // This driver supplies the ledger and owns the sender's lifetime. A caller's
  // already-accounted sender may belong to another run; never double-charge or
  // silently adopt its workspace. The injection seam here is raw transport only.
  const observationSend=dependencies.publication?.observationFetch??dependencies.publication?.fetch??dependencies.fetch??fetch;
  if([dependencies.fetch,dependencies.publication?.fetch,observationSend].some(isAccountedPublicationFetch))
    throw new Error('weekly_observation_fetch_already_accounted');
  if(isAccountedPublicationUploadCommand(dependencies.publication?.command))throw new Error('weekly_upload_command_already_accounted');
  if(executing)throw new Error('weekly_process_busy');executing=true;
  let workspace:RunWorkspace|undefined;
  try{
    const head=execFileSync('git',['rev-parse','HEAD'],{cwd:repo,encoding:'utf8'}).trim();
    if(head!==config.codeSha||resolve(config.publication.sourceRoot)!==resolve(repo)
      ||execFileSync('git',['status','--porcelain','--untracked-files=all'],{cwd:repo,encoding:'utf8'}).trim())throw new Error('weekly_source_mismatch');
    workspace=await openRunWorkspace(workspaceOptions);const ws=workspace;
    if(adoption?canonicalJson(ws.execution)!==canonicalJson(adoption):ws.execution!==null)
      throw new Error('weekly_execution_adoption_required');
    if(options.command==='resume'&&dependencies.beforeResume)await dependencies.beforeResume(await ws.budget());
    const finish=dependencies.finishRecovery;
    if(finish){
      const normal=await ws.readCheckpoint({controlOnly:true});
      const acknowledged=normal?.checkpoint.pins.publicationUploadAcknowledged&&!normal.checkpoint.pins.publicationUploadReview;
      if(options.command!=='resume'||(!adoption||!reviewedUploadRetry)&&!acknowledged||finish.budget.approvalReference!==finish.authorization.authorizationSha256
        ||finish.budget.versionReference!==finish.authorization.versionReference
        ||!acknowledged&&finish.authorization.activationDeadline>original.retention.rules.publication.notAfter)
        throw new Error('weekly_finish_recovery_invalid');
    }
    if(adoption){
      const oldRoot=original.publication.sourceRoot;
      if(execFileSync('git',['rev-parse','HEAD'],{cwd:oldRoot,encoding:'utf8'}).trim()!==original.codeSha
        ||execFileSync('git',['status','--porcelain','--untracked-files=all'],{cwd:oldRoot,encoding:'utf8'}).trim())throw new Error('weekly_original_source_mismatch');
      const prior=await ws.readCheckpoint({controlOnly:true});
      if(!prior?.checkpoint.control?.publication?.permit&&now()>=adoption.contexts.replacement.cutoff&&!finish)throw new Error('weekly_recovery_context_elapsed');
    }
    if(finish)await ws.grantPublicationFinishBudget(finish.budget);
    // The owned read sender uses this exact durable ledger. It is separate
    // from normal publication mutation traffic; it can never activate a Worker.
    const networkScope={accountId:config.accountId,workerName:config.publication.workerName,indexName:config.vectorIndex.name,
      databaseId:config.database.id,identityOrigin:config.publication.identityOrigin,
      ...(config.publication.semanticSearch?.derivedCatalog?{derivedIndexName:config.publication.semanticSearch.derivedCatalog.indexName}:{})};
    const generalSend=accountedPublicationFetch(ws,dependencies.fetch??fetch,networkScope);
    const publication={...dependencies.publication,fetch:accountedPublicationFetch(ws,dependencies.publication?.fetch??dependencies.fetch??fetch,networkScope),
      command:accountedPublicationUploadCommand({workspace:ws,scope:networkScope,
        send:dependencies.publication?.fetch??dependencies.fetch,command:dependencies.publication?.command}),
      observationFetch:accountedPublicationReadFetch(ws,observationSend,networkScope)};
    let saved=await ws.readCheckpoint({controlOnly:true});
    const routineFinalization=Boolean(config.cadence&&saved?.checkpoint.phase!=='finalized'&&saved?.checkpoint.control?.publication?.permit
      &&saved.checkpoint.control.publication.intent?.nextExpiry===null&&resolving(saved.checkpoint));
    const permanentFinalization=routineFinalization||Boolean(finish&&(await ws.budgetRowsReadCeiling()!==null||!adoption));
    if(finish?.terminalReceiptOnly&&!permanentFinalization)throw Error('weekly_terminal_scope_required');
    if(!permanentFinalization&&!saved?.checkpoint.control?.runtimeCatalog)await ws.purgeExpired();
    if(config.cadence&&!routineFinalization&&!reviewedUploadRetry&&saved?.checkpoint.control?.publication){
      try{reviewedUploadRetry=await routineUploadRetry(ws,now());}
      catch(error){return{state:'attention',phase:saved.checkpoint.phase,errorCode:safeCode(error),budget:await ws.budget()};}
    }
    if(!permanentFinalization&&saved&&['phases_running','phase_failed','attention','finalized'].includes(saved.checkpoint.phase)
      &&!(dependencies.repairSavedAdmission&&config.inputs.savedAdmission&&saved.checkpoint.phase==='phase_failed')
      &&!((config.cadence?.automation||config.cadence?.admitAsins&&saved.checkpoint.pins.productPreparation)&&saved.checkpoint.phase==='phases_running')
      &&!(saved.checkpoint.phase==='attention'&&(resolving(saved.checkpoint)||reviewedUploadResume(saved,reviewedUploadRetry))))
      return{state:saved.checkpoint.phase==='finalized'?'finalized':'attention',phase:saved.checkpoint.phase,
        ...(saved.checkpoint.phase==='finalized'?{catalogSeal:await ws.catalogSuccessor()??undefined}:{}),budget:await ws.budget()};
    const token=await resolveCloudflareCredential(config.credentials.cloudflare,resolveToken,dependencies.resolveWranglerOAuth);
    const identityAuthorization=async()=>config.credentials.stagingAuthSecret
      ?`Basic ${Buffer.from(`staging:${await resolveCatalogCredential(config.credentials.stagingAuthSecret,resolveToken)}`).toString('base64')}`:undefined;
    const admittedReadCap=await ws.budgetRowsReadCeiling()??finish?.budget.reportedRowsRead;
    let accounting:Pick<RunWorkspace,'reserveBudget'|'settleBudget'>=ws;
    const db=await createCatalogD1Rest({accountId:config.accountId,databaseId:config.database.id,databaseName:config.database.name,
      token,fetch:dependencies.fetch,...(config.cadence?{requestLimit:'observe' as const}:{}),limits:finish?{...config.limits,requests:(await ws.budgetCeiling()).httpRequests,
        statements:(await ws.budgetCeiling()).sqlStatements,reportedRowsRead:admittedReadCap}:config.limits,accounting:{scope:{accountId:config.accountId,databaseId:config.database.id,databaseName:config.database.name},
        initial:await ws.budget(),reserve:async value=>{
          // Broad proof batches retain80k headroom. The explicit receipt-only
          // lane forbids hydration/scans and bounds its keyed/native batches at
          // 5k; both retain the SAME absolute admitted read ceiling.
          if(finish&&value.units.sqlStatements&&(await ws.budget()).knownRowsRead+(finish.terminalReceiptOnly?5000:80000)>admittedReadCap!)
            throw new Error('weekly_finish_read_margin');
          await accounting.reserveBudget(value);
        },settle:(id,value)=>accounting.settleBudget(id,value)}});
    if(permanentFinalization)return await settleActivatedPermanentWeekly({db,ws,config,configSha256:options.configSha256,token,
      publication,reviewedUploadRetry,finish});
    if(saved?.checkpoint.control?.runtimeCatalog&&options.durable){
      const runtimeControl=saved.checkpoint.control.runtimeCatalog;let handoff=await readAcceptedRuntimeHandoff(db,options.durable,runtimeControl);
      if(!handoff&&config.publication.runtimeCatalog?.mode==='public-delta'){
        await commitPreparedRuntimeDelta({db,store:options.durable,handoffSha256:runtimeControl.handoffSha256});
        handoff=await readAcceptedRuntimeHandoff(db,options.durable,runtimeControl);
        if(!handoff)throw Error('runtime_delta_acceptance_missing');
      }
      if(handoff){
        const receiptSha256=sha256(canonicalJson(handoff.receipt)),releaseId=runtimeControl.releaseId;
        const save=async(phase:'published'|'finalized',owner:MutationOwner|null)=>{
          saved=(await ws.readCheckpoint({controlOnly:true}))!;
          saved=await ws.writeControlCheckpoint(saved.sha256,{phase,owner,control:{runtimeCatalog:{...runtimeControl,stage:'published',receiptSha256}}});
        };
        await ws.recordCatalogSuccessor(handoff.seal);
        if(saved.checkpoint.phase!=='published')await save('published',null);
        const summary={...handoff.summary,status:'completed',counts:{...handoff.summary.counts,publication:{status:'published',releaseId,receiptSha256}}};
        const originalRun=(await db.prepare(`SELECT r.status,t.finish_json FROM catalog_runs r JOIN catalog_run_telemetry t ON t.run_id=r.id WHERE r.id=?`)
          .bind(config.runId).all<Record<string,unknown>>()).results[0];
        if(handoff.retainOriginalFailedTelemetry?originalRun?.status!=='failed':originalRun?.status==='completed'&&canonicalJson(JSON.parse(String(originalRun.finish_json)).counts)!==canonicalJson(summary.counts))
          throw Error('weekly_finalization_mismatch');
        if(handoff.retainOriginalFailedTelemetry||originalRun?.status==='completed'){
          const remaining=await readMutationOwner(db,scope);
          if(remaining){if(remaining.phase!=='writing'||remaining.ownerReference!==config.runId+':finalize'
            ||remaining.operationKey!==sha256(`finalize:${options.configSha256}`))throw Error('weekly_finalize_owner');
            await releaseExact(db,remaining);}
          await save('finalized',null);
          return{state:'finalized',runId:config.runId,releaseId,receiptSha256,catalogSeal:handoff.seal,budget:await ws.budget()};
        }
        let owner=saved.checkpoint.owner;
        if(!owner){owner=await claimMutationOwnership(db,scope,{phase:'writing',ownerReference:config.runId+':finalize',operationKey:sha256(`finalize:${options.configSha256}`)});
          if(!owner)throw Error('weekly_finalize_owner');await save('published',owner);}
        const cursor={current:owner},telemetry=createD1CatalogTelemetryStore({db,owner,ownerCursor:cursor,runId:config.runId,catalogRevision:config.catalogRevision});
        const existing=await telemetry.loadCatalogRun(config.runId,{items:false});
        if(existing?.run.status==='completed'){
          if(canonicalJson(existing.run.counts)!==canonicalJson(summary.counts))throw Error('weekly_finalization_mismatch');
          const actual=await readMutationOwner(db,scope);
          if(actual){if(actual.generation!==owner.generation||actual.ownerReference!==owner.ownerReference||actual.operationKey!==owner.operationKey
            ||actual.epoch<owner.epoch||actual.epoch>owner.epoch+1)throw Error('weekly_finalize_owner');cursor.current=actual;}
        }else{await telemetry.finishCatalogRun(config.runId,summary);await save('published',cursor.current);}
        const actual=await readMutationOwner(db,scope);if(actual)await releaseExact(db,cursor.current);
        await save('finalized',null);
        return{state:'finalized',runId:config.runId,releaseId,receiptSha256,catalogSeal:handoff.seal,budget:await ws.budget()};
      }
    }
    // Expiry never hides the minimal control identity required to resolve an
    // already-dispatched activation. No expired snapshot/evidence is read here.
    let cp:WorkspaceCheckpoint;
    try{const full=await ws.readCheckpoint();cp=full?.checkpoint||{phase:'created',owner:null,state:{},pins:{},phaseComplete:null};saved=full;}
    catch(error){
      if(error instanceof Error&&error.message==='run_workspace_expired'&&config.publication.runtimeCatalog
        &&saved?.checkpoint.phase==='freezing'&&saved.checkpoint.owner?.phase==='freezing'
        &&saved.checkpoint.pins.request&&!saved.checkpoint.pins.preparedRevision&&options.approval
        &&original.cadence?.admitAsins&&!original.cadence.automation&&!saved.checkpoint.control){
        // A pre-upgrade checkpoint may already have been purged. Recover its
        // exact request from independently hash-bound inputs and immutable D1;
        // do not resurrect provider journals or synthesize their lost telemetry.
        const old=saved.checkpoint,owner=await readMutationOwner(db,scope);
        if(!owner||canonicalJson({...owner,epoch:old.owner!.epoch})!==canonicalJson(old.owner)
          ||owner.epoch<old.owner!.epoch||owner.epoch>old.owner!.epoch+1)throw Error('weekly_recovery_owner');
        const prior=await reviewed(original.inputs.previous.path,original.inputs.previous.sha256,repo,8*1024*1024) as ApprovedCatalogSeal;
        // These two inputs originally passed through canonical artifact storage,
        // unlike the order-preserving predecessor. Reproduce those same bytes.
        const context=JSON.parse(canonicalJson(await reviewed(original.inputs.context.path,original.inputs.context.sha256,repo))) as ApprovedCohortRequest['context'];
        const approval=JSON.parse(canonicalJson(await reviewed(options.approval.path,options.approval.sha256,repo)));
        if(prior.kind!=='approved-catalog-seal'||!old.pins.approval||sha256(canonicalJson(approval))!==old.pins.approval.sha256)
          throw Error('weekly_recovery_approval');
        const previous=await readApprovedPrior(db,owner,prior,context);
        const request={previous,context,scope,codeSha:original.codeSha,predecessor:prior,approval,approvalSha256:old.pins.approval.sha256} as ApprovedCohortRequest;
        const control=approvedRequestControl(request);
        if(approvedCohortOperationKey(request)!==old.owner!.operationKey
          ||canonicalJson(orderedArtifactRef(control))!==canonicalJson(old.pins.request))throw Error('weekly_recovery_request');
        const publicationRequest=await ws.putPublicationControl('request',control);
        const publicationSummary=await ws.putPublicationControl('summary',{counts:{originalPhases:null},timingsMs:{},usage:null,
          warnings:[{phase:'publication',reasonCode:'original_summary_expired'}]});
        saved=await ws.writeCheckpoint(saved.sha256,{...old,state:{},pins:{...old.pins,publicationRequest,publicationSummary}});
        cp={...saved.checkpoint,state:{}};
      }else{
      if(!saved||!resolving(saved.checkpoint)||!saved.checkpoint.owner)throw error;
      const result=await executePublication({db,owner:saved.checkpoint.owner,revision:null,requestId:saved.checkpoint.control!.publication!.requestId,
        runReference:saved.checkpoint.control!.publication!.runReference,workspace:ws,config:config.publication,credentials:{cloudflareToken:token,
          identityAuthorization:await identityAuthorization()},dependencies:publication,reviewedUploadRetry,finishAuthorization:finish?.authorization});
      return result.state==='published'?{state:'attention',phase:'published',reason:'finalization_requires_review',releaseId:result.releaseId,
        receiptSha256:result.receiptSha256,budget:await ws.budget()}:{...result,budget:await ws.budget()};
      }
    }
    const hydrationOwner=saved?await recoverMarkedReviewedActivation({db,workspace:ws,saved:{sha256:saved.sha256,checkpoint:cp},config:config.publication,
      retry:reviewedUploadRetry,finishAuthorization:finish?.authorization}):null;
    const write=async(patch:Partial<WorkspaceCheckpoint>,journal?:unknown,charge?:RequestCharge)=>{const value={...cp,...patch};const next=await ws.writeCheckpoint(saved?.sha256||null,value,journal,charge);
      saved=next;cp=next.checkpoint;await dependencies.checkpointSaved?.({workspace:ws,checkpoint:next});};
    if(cp.phase==='phase_failed'&&dependencies.repairSavedAdmission){
      await repairSavedAdmissionFromOutputs({ws,db,config,configSha256:options.configSha256,now,checkpoint:cp,write});
      return{state:'pending',phase:cp.phase,reason:'awaiting_reviewed_approval',budget:await ws.budget()};
    }
    if(cp.phase==='attention'&&(resolving(cp)||reviewedUploadResume(saved,reviewedUploadRetry)))cp={...cp,phase:'publishing'};
    const state=()=>cp.state as Record<string,unknown>;
    if(!saved){
      if(options.command!=='start')throw new Error('weekly_checkpoint_missing');
      if((await db.prepare('SELECT id FROM catalog_runs WHERE id=?').bind(config.runId).all()).results.length)throw new Error('weekly_run_exists');
      const pins:Record<string,ArtifactRef>={};
      for(const [label,ref]of Object.entries(config.inputs)){
        if(label==='originalVectors'||label==='previous'){
          // The approved digest binds the RAW file (including order/whitespace),
          // not a reconstructed JS-number vector or a canonical JSON rewrite.
          const bytes=await reviewedBytes(ref.path,ref.sha256,repo,WORKSPACE_BLOB_LIMITS.bytes);
          const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
          pins[label]=bytes.length>WORKSPACE_BLOB_LIMITS.artifactBytes||Buffer.byteLength(canonicalJson(label==='previous'?JSON.stringify(value):value))>WORKSPACE_BLOB_LIMITS.artifactBytes
            ?await ws.putBlob(bytes,{kind:'phase',observedAt:ref.observedAt})
            :label==='previous'?await putOrdered(ws,value,ref.observedAt,'phase'):await ws.putArtifact(value,{kind:'phase',observedAt:ref.observedAt});continue;
        }
        const value=await reviewed(ref.path,ref.sha256,repo);
        pins[label]=await ws.putArtifact(value,{kind:'phase',observedAt:ref.observedAt});
      }
      await write({pins});
    }
    const reviewedPreparation=Boolean(config.cadence?.automation||config.cadence?.admitAsins&&!config.inputs.savedAdmission
      &&(cp.phase==='created'||cp.pins.productPreparation));
    const lateDelta=cp.phase==='phases_complete'&&config.publication.runtimeCatalog?.mode==='public-delta'
      &&Boolean(cp.pins.automationAuthority)&&Date.parse(now())>=Date.parse(config.retention.rules.phase.notAfter);
    if(reviewedPreparation&&!lateDelta&&(!config.publication.runtimeCatalog||['created','phases_running','phases_complete'].includes(cp.phase))){
      const journalRef=cp.pins.automationJournal??state().automationJournal as ArtifactRef|undefined;
      const initial=journalRef?await readOrdered(ws,journalRef):undefined;
      // Each pre-dispatch journal commit already writes a checkpoint. Include the
      // last confirmed owner there; a crash in between is reconciled by exact D1 receipt.
      let applying:{current:MutationOwner}|undefined;
      const journal=createReviewedPhaseJournal({initial,read:(ref:ArtifactRef)=>readOrdered(ws,ref),readReceipt:(ref:ArtifactRef)=>ws.readReceipt(ref),
        put:(value:unknown)=>putOrdered(ws,value,now(),'phase'),
        save:async(value:unknown)=>{
          const patch=applying?{owner:applying.current}:{};
          if(config.publication.runtimeCatalog?.mode==='public-delta')return write(patch,value);
          const pin=await putOrdered(ws,value,now(),'phase');
          await write({...patch,state:{...state(),automationJournal:{sha256:pin.sha256,reference:pin.reference}}});
        }});
      if(cp.phase==='created'||cp.phase==='phases_running'){
        const phases=config.cadence!.automation?automatedCatalogPhases(config.cadence!.automation,{runId:config.runId,photosOnly:config.cadence!.photosOnly})
          :[exactProductAdmissionPhase(config.cadence!.admitAsins)];
        const needsApplication=!(await journal.read('provider-phases-complete'));
        if(config.inputs.staffPreparation&&needsApplication&&!await journal.read('phase-0-prepared')){
          const pin=await ws.readArtifact(cp.pins.staffPreparation) as unknown as {day:string;asin:string;expiresAt:string};
          if(pin.day!==config.cadence!.day||pin.asin!==config.cadence!.admitAsins![0]||Object.values(config.retention.rules).some(r=>Date.parse(r.notAfter)>Date.parse(pin.expiresAt)))throw Error('weekly_staff_preparation_scope');
          await (await import('./staff-preparation.mjs')).importStaffPreparation({runtime:dependencies.staffRuntime??automationRuntime(),repository:repo,pin,ws,journal,runId:config.runId,now});
        }
        const savedPhases=needsApplication?await Promise.all(phases.map((_,index)=>journal.read(`phase-${index}-prepared`))):[];
        const needsProvider=savedPhases.some(value=>!value);
        if(options.publicationOnly&&needsProvider)return{state:'pending',phase:cp.phase,errorCode:'catalog_preparation_required',budget:await ws.budget()};
        const needsModel=needsProvider&&Boolean(config.cadence!.automation?.discovery||config.cadence!.admitAsins);
        const preparationIdentity={schemaVersion:1,kind:'product-preparation',runId:config.runId,configSha256:options.configSha256};
        if(cp.pins.productPreparation&&canonicalJson(await ws.readArtifact(cp.pins.productPreparation))!==canonicalJson(preparationIdentity))
          throw Error('reviewed_preparation_identity');
        const environment=needsProvider?await providerEnvironment(config,resolveToken,needsModel):null;
        if(cp.phase==='created'){
          const pin=await ws.putArtifact(preparationIdentity,{kind:'phase',observedAt:now()});
          await write({phase:'phases_running',owner:null,pins:{...cp.pins,productPreparation:pin}});
        }
        const intent=await ws.readArtifact(cp.pins.rights) as unknown as {rightsById:Record<string,never>;reviewedDeleteReference?:string};
        const evidence=createCatalogProviderEvidence({reviewedRightsById:intent.rightsById,reviewedDeleteReference:intent.reviewedDeleteReference,
          associateTag:config.catalog.associateTag,now,readReceipt:ref=>ws.readReceipt(ref) as never,
          saveReceipt:async input=>{const ref=await ws.saveReceipt(input);await journal.receipt(ref);return ref;},
          saveReviewedShort:async input=>{
            const {reviewedAt,...identity}=input,key=`short-review-${sha256(canonicalJson(identity))}`;
            const prior=await journal.read(key);if(prior)return prior as {reference:string};
            const ref=await ws.putArtifact({schemaVersion:1,kind:'reviewed-short-copy',...input},{kind:'phase',observedAt:reviewedAt});
            await journal.put(key,ref);return ref;
          }});
        const preparationStore=createD1CatalogPreparationStore({db,runId:config.runId,catalogRevision:config.catalogRevision,preservePermanentListings:true});
        // Preparation saves the exact calls and original evidence without a
        // catalog writer. An interrupted preparation resumes its saved stages.
        // Old runs which already own a writer retain it; never release or adopt
        // someone else's in-flight mutation merely to use this new path.
        let preparedPhases:Awaited<ReturnType<typeof prepareCatalogProducts>>=[];
        if(needsApplication){
          const prepare=async()=>{
            const {executeCatalog}=await import('../ops/prefetch-catalog.mjs');
            let client:import('openai').default|undefined;
            preparedPhases=await prepareCatalogProducts({phases,savedPhases,runId:config.runId,journal,evidence,store:preparationStore,now,execute:executeCatalog,
              complete:needsModel?async(request:unknown)=>{if(!client){const {default:OpenAI}=await import('openai');client=new OpenAI({apiKey:process.env.OPENAI_API_KEY,maxRetries:0});}
                return client.chat.completions.create(request as never);}:undefined,
              progress:(value:unknown)=>console.log(JSON.stringify({state:'catalog_phase_progress',...value as object}))});
          };
          try{if(environment)await scopedProviders(environment,prepare);else await prepare();}
          catch(error){return{state:'attention',phase:cp.phase,errorCode:safeCode(error),
            ...(catalogD1FailureDetail(error)?{diagnostic:catalogD1FailureDetail(error)}:{}),budget:await ws.budget()};}
        }
        if(options.prepareOnly){
          if(cp.owner)throw Error('catalog_preparation_owner_present');
          return{state:'prepared',phase:cp.phase,reason:'provider_preparation_complete',runId:config.runId,budget:await ws.budget()};
        }
        let owner=cp.owner;
        if(owner)owner=await reconcileReviewedPhaseOwner({db,owner,actual:await readMutationOwner(db,scope),journal,runId:config.runId,catalogRevision:config.catalogRevision});
        else owner=await claimMutationOwnership(db,scope,{phase:'writing',ownerReference:config.runId,operationKey:sha256(`weekly:${options.configSha256}`)});
        if(!owner)return{state:'pending',phase:cp.phase,errorCode:'weekly_owner_busy',budget:await ws.budget()};
        const cursor=applying={current:owner};await write({owner});
        let capturedIntent:unknown=null;
        let intentJournalMs=0;
        const paired=config.cadence&&config.publication.runtimeCatalog?.mode==='public-delta'&&!finish?pairApplicationUsage(ws):null;
        const beforeMutation=async(input:Parameters<typeof journal.beforeMutation>[0])=>{
          if(paired&&accounting===paired){
            // The combined write is measured once under applicationD1Reserve.
            paired.beforeRequest(charge=>journal.beforeMutation(input,(value:unknown)=>write({owner:input.owner},value,charge)));
            return;
          }
          const started=performance.now();
          try{await journal.beforeMutation(input);}finally{intentJournalMs+=performance.now()-started;}
        };
        const maintenance=createD1CatalogMaintenanceStore({db,owner,ownerCursor:cursor,runId:config.runId,catalogRevision:config.catalogRevision,preservePermanentListings:true,
          fitsApplicationBatch:paired?db.fitsApplicationBatch:undefined,
          intent:async(method,args)=>{
            if(!capturedIntent)throw new Error('reviewed_preparation_required');
            const intent=capturedIntent as ReturnType<typeof evidence.intent>;
            const inputSha256=maintenanceDigest({method,args,intent,runId:config.runId,catalogRevision:config.catalogRevision,
              environment:owner.environment,indexName:owner.indexName,listingPolicy:'permanent-base-v1'});
            await beforeMutation({operationId:sha256(`${config.runId}:${inputSha256}`),inputSha256,owner:cursor.current});return intent;
          }});
        const telemetry=createD1CatalogTelemetryStore({db,owner,ownerCursor:cursor,runId:config.runId,catalogRevision:config.catalogRevision,
          beforeMutation});
        const run=async()=>{
          const applicationStarted=performance.now(),d1Start=db.queryTimings();
          accounting=paired??ws;
          const results=[],warnings=[],timingsMs:Record<string,number>={},merchandising:Record<string,unknown>={},changed=new Set<string>(),admitted=new Set<string>();
          try{
            await telemetry.startCatalogRun({id:config.runId,mode:'daily',trigger:'scheduled',gitSha:config.codeSha,config:{backfillLimit:0}});
            for(let index=0;index<phases.length;index++){
              const key=`phase-${index}`,prepared=preparedPhases[index];
              const phaseStarted=Date.now(),progress=(stage:'start'|'complete')=>console.info(JSON.stringify({state:'catalog_application_progress',
                phase:index+1,totalPhases:phases.length,stage,elapsedMs:Math.max(0,Date.now()-phaseStarted)}));
              progress('start');
              await applyReviewedPhase({key,journal,prepared,store:maintenance,telemetryStore:telemetry,runId:config.runId,
                withIntent:async(value:unknown,action:()=>Promise<unknown>)=>{capturedIntent=value;try{return await action();}finally{capturedIntent=null;}}});
              progress('complete');
              results.push(numbers(prepared.result));warnings.push(...prepared.warnings);Object.assign(merchandising,prepared.merchandising);
              for(const[key,value]of Object.entries(prepared.timingsMs))timingsMs[key]=(timingsMs[key]||0)+Number(value);
              for(const mutation of prepared.mutations){
                if(mutation.method==='upsertProduct'){changed.add(mutation.args[0].id);if(phases[index].discoveryNewOnly)admitted.add(mutation.args[0].id);}
                if(mutation.method==='markConfirmedMissingUnavailable')for(const id of mutation.args[0])changed.add(id);
              }
            }
          }finally{
            accounting=ws;
            const flushStarted=performance.now();
            await paired?.flush();
            const flushMs=performance.now()-flushStarted;
            const end=db.queryTimings(),elapsedMs=Math.round(performance.now()-applicationStarted);
            const reserveMs=Math.round(end.reserveMs-d1Start.reserveMs),requestMs=Math.round(end.requestMs-d1Start.requestMs),
              settleMs=Math.round(end.settleMs-d1Start.settleMs+flushMs),journalMs=Math.round(intentJournalMs),
              engineStatements=end.engineStatements-d1Start.engineStatements,
              engineMs=engineStatements?Math.round(end.engineMs-d1Start.engineMs):null;
            Object.assign(timingsMs,{productApplication:elapsedMs,applicationD1Request:requestMs,applicationD1Reserve:reserveMs,
              applicationD1Settle:settleMs,applicationIntentJournal:journalMs,...(engineMs===null?{}:{applicationD1Engine:engineMs})});
            // D1 engine time is inside request time, not additive. Missing duration metadata stays unknown.
            console.info(JSON.stringify({state:'catalog_application_profile',elapsedMs,reserveMs,requestMs,settleMs,journalMs,
              engineMs,engineStatements,requests:end.requests-d1Start.requests}));
          }
          const summary={counts:{phases:results},warnings,timingsMs,usage:config.inputs.staffPreparation?await journal.read('staff-usage'):await journal.usage()};
          await journal.put('provider-phases-complete',{schemaVersion:1,summary,merchandising,changedIds:[...changed],admittedIds:[...admitted]});
        };
        try{
          if(needsApplication)await run();
          const complete=await journal.read('provider-phases-complete') as {summary:Record<string,unknown>;merchandising:Merchandising};
          const phaseComplete=config.publication.runtimeCatalog?await ws.putPublicationControl('summary',finalization(complete.summary))
            :await ws.putArtifact(finalization(complete.summary),{kind:'publication',observedAt:now()});
          const appeals=config.publication.runtimeCatalog?await ws.putPublicationControl('appeals',Object.entries(complete.merchandising).map(([id,v])=>
            ({id,sourceSha256:sha256(canonicalJson({title:v.sourceTitle,description:v.sourceDescription})),appeal:v.appeal}))):null;
          await write({phase:'phases_complete',owner:cursor.current,phaseComplete,pins:{...cp.pins,automationJournal:state().automationJournal as ArtifactRef,...(appeals?{appeals}:{})}});
        }catch(error){return{state:'attention',phase:cp.phase,errorCode:safeCode(error),
          ...(catalogD1FailureDetail(error)?{diagnostic:catalogD1FailureDetail(error)}:{}),budget:await ws.budget()};}
      }
      const complete=await journal.read('provider-phases-complete') as {merchandising:PublicationConfig['merchandising'];changedIds:string[];admittedIds:string[]}|undefined;
      if(complete){
        config={...config,publication:{...config.publication,merchandising:{...config.publication.merchandising,...complete.merchandising}}};
        if(config.cadence!.automation&&!cp.pins.automationAuthority){
          if(cp.phase!=='phases_complete'||!cp.owner||cp.owner.phase!=='writing')throw Error('automation_cohort_invalid');
          const products:Array<{id:string;publicId:string}>=[];
          for(let offset=0;offset<complete.changedIds.length;offset+=30){
            const selected=complete.changedIds.slice(offset,offset+30);
            const rows=(await db.prepare('SELECT id,public_id FROM products WHERE id IN(SELECT value FROM json_each(?)) ORDER BY id')
              .bind(JSON.stringify(selected)).all<{id:string;public_id:string}>()).results;
            if(rows.length!==selected.length)throw Error('automation_cohort_changed');
            products.push(...rows.map(p=>({id:p.id,publicId:p.public_id})));
          }
          const authority:AutomationCohortAuthority={schemaVersion:1,runId:config.runId,configSha256:options.configSha256,
            journalSha256:cp.pins.automationJournal.sha256,writerGeneration:cp.owner.generation,
            refreshIds:config.cadence!.automation!.refreshIds,admittedIds:complete.admittedIds,products,
            ...(config.cadence!.photosOnly?{photosOnly:true as const}:{})};
          validateAutomationCohort(authority);
          const pin=await ws.putArtifact(authority,{kind:'publication',observedAt:now()});await write({pins:{...cp.pins,automationAuthority:pin}});
        }
      }
    }
    if(cp.phase==='created'&&!config.cadence?.automation){
      let needsModel=!config.cadence;
      if(config.cadence){
        if(pacificCatalogCalendar(now()).day!==config.cadence.day)throw new Error('weekly_cadence_day_changed');
        const phases=await dailyCatalogPhases(dependencies.cadence!,config.cadence.featuredIds,config.cadence.photosOnly,config.cadence.admitAsins);
        if(!phases.length)return{state:'skipped',reason:'cadence_already_reserved'};
        needsModel=phases.some(p=>p.discoveryNewOnly||p.enrichSelectedExisting);
        if(needsModel&&!config.credentials.openai)throw new Error('weekly_model_credentials_missing');
      }
      // Resolve once before any DB ownership/telemetry write or daily reservation.
      // An unreadable existing Keychain item must not strand a writing owner or
      // consume the merchant allowance. Values remain in this invocation only;
      // resume after completed phases never resolves merchant/model credentials.
      const environment=await providerEnvironment(config,resolveToken,needsModel);
      const owner=await claimMutationOwnership(db,scope,{phase:'writing',ownerReference:config.runId,operationKey:sha256(`weekly:${options.configSha256}`)});
      if(!owner)throw new Error('weekly_owner_busy');const cursor={current:owner};await write({phase:'phases_running',owner});
      const intent=await ws.readArtifact(cp.pins.rights) as unknown as {rightsById:Record<string,never>;reviewedDeleteReference?:string};
      const evidence=createCatalogProviderEvidence({reviewedRightsById:intent.rightsById,reviewedDeleteReference:intent.reviewedDeleteReference,associateTag:config.catalog.associateTag,saveReceipt:input=>ws.saveReceipt(input),readReceipt:ref=>ws.readReceipt(ref),
        saveReviewedShort:async input=>ws.putArtifact({schemaVersion:1,kind:'reviewed-short-copy',...input},{kind:'phase',observedAt:input.reviewedAt}),now});
      let providerEvidence=evidence;
      if(config.inputs.savedAdmission){
        const pin=await reviewed(config.inputs.savedAdmission.path,config.inputs.savedAdmission.sha256,repo),
          saved=await loadSavedAdmission(automationRuntime(),pin.runKey,config.cadence!.admitAsins!,{now});
        if(canonicalJson(saved.pin)!==canonicalJson(pin)||Object.values(config.retention.rules).some(rule=>Date.parse(rule.notAfter)>Date.parse(pin.expiresAt)))
          throw Error('weekly_saved_admission_changed');
        const originalReceipt=await ws.saveReceipt({sha256:saved.ref.sha256,receipt:saved.receipt});
        await evidence.restoreReceipt(originalReceipt);
        providerEvidence=savedAdmissionEvidence(evidence,saved,config.cadence!.admitAsins!,config.catalog.associateTag);
      }
      const maintenance=createD1CatalogMaintenanceStore({db,owner,ownerCursor:cursor,runId:config.runId,catalogRevision:config.catalogRevision,
        intent:evidence.intent,preservePermanentListings:Boolean(config.cadence)});
      const telemetry=createD1CatalogTelemetryStore({db,owner,ownerCursor:cursor,runId:config.runId,catalogRevision:config.catalogRevision});
      try{await scopedProviders(environment,async()=>{
        const {runWeeklyCatalogWithBackend}=await import('../ops/catalog-weekly.mjs');
        const backend={runId:config.runId,gitSha:config.codeSha,backfillLimit:config.backfillLimit,
          maintenanceStore:maintenance,telemetryStore:telemetry,providerEvidence,deferPublicationFinalization:true,
          async publish(input:{finalization:Record<string,unknown>}){
            const phaseComplete=config.publication.runtimeCatalog?await ws.putPublicationControl('summary',finalization(input.finalization))
              :await ws.putArtifact(finalization(input.finalization),{kind:'publication',observedAt:now()});
            await write({phase:'phases_complete',owner:cursor.current,phaseComplete});return{status:'pending'};
          },async finalizeRun(id:string,input:Record<string,unknown>){await telemetry.finishCatalogRun(id,input);return telemetry.loadCatalogRun(id,{items:false});}};
        if(config.cadence)await runDailyCatalogWithBackend({...backend,cadence:dependencies.cadence!,featuredIds:config.cadence.featuredIds,
          photosOnly:config.cadence.photosOnly,admitAsins:config.cadence.admitAsins,preservePermanentListings:true});
        else await runWeeklyCatalogWithBackend(backend);
      });}catch(error){
        const durable=await ws.readCheckpoint();if(durable){saved=durable;cp=durable.checkpoint;}
        // Exhaustion can also be the accounting half of the backend's paired
        // phase/finalization failure. Do not spend another D1 read to diagnose
        // it or leave phases_running as if the merchant batch could be retried.
        const budgetError=[error,...(error instanceof AggregateError?error.errors:[])].find(value=>value instanceof Error
          &&['catalog_d1_budget_exhausted','catalog_d1_reported_usage_exceeded'].includes(value.message)) as Error|undefined;
        const errorCode=budgetError?.message??safeCode(error);
        if(cp.phase==='phases_running'){
          const row=budgetError?null:await telemetry.loadCatalogRun(config.runId,{items:false});
          await write({phase:row&&['partial','failed'].includes(String(row.run.status))?'phase_failed':'attention',owner:cursor.current,
            state:{errorCode}});
        }
        return{state:'attention',phase:cp.phase,errorCode,budget:await ws.budget()};
      }
    }
    // Admissions and photo runs carry the existing lineup for reference. Re-saving
    // it would invalidate a concurrent morning editor's expected revision.
    const editHomepage=!config.cadence?.photosOnly&&!config.cadence?.admitAsins;
    if(cp.phase==='phases_complete'&&config.publication.runtimeCatalog?.mode==='public-delta'){
      if(!cp.pins.approval){
        if(!options.approval)return{state:'pending',phase:cp.phase,reason:'awaiting_reviewed_approval',budget:await ws.budget()};
        const approval=await reviewed(options.approval.path,options.approval.sha256,repo);
        if(approval.runId!==config.runId||approval.catalogRevision!==config.catalogRevision)throw Error('weekly_approval_run');
        if(config.cadence?.automation)validateAutomationCohort(lateDelta
          ?await expiredDeltaAuthority(db,config,options.configSha256,cp)
          :await ws.readArtifact(cp.pins.automationAuthority) as unknown as AutomationCohortAuthority,approval);
        const pin=await ws.putPublicationControl('delta-approval',approval);await write({pins:{...cp.pins,approval:pin}});
      }else if(options.approval&&sha256(canonicalJson(await reviewed(options.approval.path,options.approval.sha256,repo)))!==cp.pins.approval.sha256)
        throw Error('weekly_approval_rewrite');
      if(!options.durable||!cp.owner||cp.owner.phase!=='writing')throw Error('runtime_delta_owner_invalid');
      let prior:CatalogSuccessor;
      if(lateDelta){
        const ref=original.inputs.previous,raw=await reviewedBytes(ref.path,ref.sha256,repo,WORKSPACE_BLOB_LIMITS.bytes);
        prior=JSON.parse(raw.toString('utf8'));
        if(prior.kind!=='runtime-delta-seal'||orderedArtifactRef(prior,raw).sha256!==cp.pins.previous.sha256)
          throw Error('weekly_recovery_request');
      }else prior=await readOrdered<CatalogSuccessor>(ws,cp.pins.previous);
      catalogSuccessorBytes(prior);
      const history=prior.kind==='runtime-delta-seal'?null:catalogSuccessorBytes(prior);
      const nativeHistorySha256=prior.kind==='runtime-delta-seal'?prior.nativeHistorySha256:sha256(history!.toString('utf8'));
      if(history)await options.durable.putImmutable('catalog-history/'+nativeHistorySha256+'.json',history);
      // Rebase saved PREPARATION onto the current accepted public head, before
      // staging any publication intent. Point-source CAS still protects every
      // prepared product; unrelated newly published gifts are inherited intact.
      const head=(await db.prepare(`SELECT r.*,p.data_sha256 FROM catalog_runtime_head h JOIN catalog_runtime_publications p
        ON p.release_id=h.release_id JOIN publication_receipts r ON r.release_id=p.release_id WHERE h.singleton=1 AND h.enabled=1`).all<Record<string,unknown>>()).results;
      if(head.length!==1)throw Error('runtime_predecessor_changed');const {data_sha256,...previousReceipt}=head[0];
      if(editHomepage)await applyReviewedRuntimeHomepage({db,homepage:config.publication.homepage,
        expectedRevision:config.publication.runtimeCatalog.homepageRevision,baseCatalogRevision:String(previousReceipt.catalog_revision),runReference:config.runId,at:now()});
      const prepared=await prepareRuntimeDeltaPublication({db,store:options.durable,owner:cp.owner,
        approval:await ws.readArtifact(cp.pins.approval) as unknown as ApprovedCohortRequest['approval'],approvalSha256:cp.pins.approval.sha256,
        previous:{releaseId:String(previousReceipt.release_id),receiptSha256:sha256(canonicalJson(previousReceipt)),dataSha256:String(data_sha256)},
        nativeHistorySha256,releaseId:config.publication.releaseId,codeSha:config.codeSha,runReference:config.runId,now:new Date(now()),
        homepage:editHomepage?config.publication.homepage:undefined,merchandising:config.publication.merchandising,
        summary:await ws.readArtifact(cp.pins.publicationSummary??cp.phaseComplete!) as Record<string,unknown>});
      const s=prepared.seal,runtime={schemaVersion:1 as const,configSha256:options.configSha256,requestId:sha256(encodeBuildRequest(s.request)),
        runReference:config.runId,releaseId:s.publication.releaseId,dataSha256:s.dataSha256,sourceSnapshotSha256:s.snapshotSha256,
        publicSnapshotSha256:s.publicSnapshotSha256,previousReleaseId:s.request.priorReleaseId!,handoffSha256:prepared.handoffSha256,stage:'prepared' as const};
      await write({phase:'publishing',control:{runtimeCatalog:runtime}});
      const accepted=await commitPreparedRuntimeDelta({db,store:options.durable,handoffSha256:prepared.handoffSha256});
      await ws.recordCatalogSuccessor(accepted.seal);
      const result={state:'published',owner:null,releaseId:s.publication.releaseId,receiptSha256:s.publication.receiptSha256,receipt:accepted.receipt};
      const published=await ws.putPublicationControl('publication-result',result);
      await write({phase:'published',owner:null,pins:{...cp.pins,published},control:{runtimeCatalog:{...runtime,stage:'published',receiptSha256:s.publication.receiptSha256}}});
    }
    const adapters=createVectorizeRestAdapters({...scope,accountId:config.accountId,token,fetch:generalSend});
    if(cp.phase==='phases_complete'||cp.phase==='draining'){
      const automation=config.cadence?.automation?await ws.readArtifact(cp.pins.automationAuthority) as unknown as AutomationCohortAuthority:undefined;
      if(automation){
        validateAutomationCohort(automation);
        if(automation.photosOnly&&!config.cadence!.photosOnly||automation.configSha256!==options.configSha256||automation.journalSha256!==cp.pins.automationJournal.sha256
          ||canonicalJson(automation.refreshIds)!==canonicalJson(config.cadence!.automation!.refreshIds))throw Error('automation_cohort_changed');
      }
      // Review is separate from running paid phases. Never synthesize an envelope
      // from whichever mutable rows happen to be ready when this command resumes.
      if(!cp.pins.approval){
        if(!options.approval)return{state:'pending',phase:cp.phase,reason:'awaiting_reviewed_approval',budget:await ws.budget()};
        const approval=await reviewed(options.approval.path,options.approval.sha256,repo);
        if(approval.runId!==config.runId||approval.catalogRevision!==config.catalogRevision)throw new Error('weekly_approval_run');
        if(automation)validateAutomationCohort(automation,approval);
        const pin=await ws.putArtifact(approval,{kind:'publication',observedAt:now()});await write({pins:{...cp.pins,approval:pin}});
      }else if(options.approval){const approval=await reviewed(options.approval.path,options.approval.sha256,repo);
        if(sha256(canonicalJson(approval))!==cp.pins.approval.sha256)throw new Error('weekly_approval_rewrite');}
      await write({phase:'draining'});
      const drainLimit=automation?automation.products.length+1:200;
      for(let n=0;n<drainLimit;n++){
        const sequence=Number(state().outboxSequence)||Number((await db.prepare("SELECT sequence FROM vector_sync_outbox WHERE source_revision=? AND status='pending' ORDER BY sequence LIMIT 1")
          .bind(config.catalogRevision).all()).results[0]?.sequence)||0;
        if(!sequence)break;
        if(automation){
          const rows=(await db.prepare('SELECT public_id FROM vector_sync_outbox WHERE sequence=? AND source_revision=?')
            .bind(sequence,config.catalogRevision).all<{public_id:string}>()).results;
          if(rows.length!==1||!automation.products.some(p=>p.publicId===rows[0].public_id))throw Error('automation_cohort_changed');
        }
        await write({state:{...state(),outboxSequence:sequence}});
        for(let pass=0;pass<4;pass++){
          const result=await deliverOwnedOutboxEvent({db,owner:cp.owner!,sequence,catalogRevision:config.catalogRevision,adapters,
            loadPayload:event=>loadMaintenanceVectorPayload(db,event)});await write({owner:result.owner});
          if(result.state==='expired')return{state:'attention',phase:cp.phase,reason:'expired_vector',budget:await ws.budget()};
          if(result.state==='complete'){await write({state:{...state(),outboxSequence:null}});break;}
          const errorCode=await pendingVectorCode(db,result);
          if(pass===3||errorCode==='mutation_unknown')
            return{state:'pending',phase:cp.phase,errorCode,budget:await ws.budget()};
          if(errorCode==='not_visible')await (dependencies.wait??sleep)(45000);
        }
        if(n===drainLimit-1)throw new Error('weekly_outbox_bound');
      }
      const prior=await readOrdered(ws,cp.pins.previous) as ApprovedCatalogSeal|PermanentCatalogSeal;
      const context=await ws.readArtifact(ws.execution?.contexts.ref??cp.pins.context) as unknown as ApprovedCohortRequest['context'];
      const previous=prior.kind==='permanent-catalog-seal'?await reconstructPermanentSnapshot(db,cp.owner!,prior)
        :['approved-catalog-seal'].includes(prior.kind)
        ?await readApprovedPrior(db,cp.owner!,prior,context):prior as unknown as ApprovedCohortRequest['previous'];
      const request={previous,context,scope,codeSha:config.codeSha,
        ...(isPersistentCatalogSeal(prior)?{predecessor:prior}:{}),
        ...(automation?{automation}:{}),
        approval:await ws.readArtifact(cp.pins.approval),approvalSha256:cp.pins.approval.sha256} as unknown as ApprovedCohortRequest;
      approvedCohortOperationKey(request);
      const pin=config.publication.runtimeCatalog?await ws.putPublicationControl('request',approvedRequestControl(request))
        :await putOrdered(ws,approvedRequestControl(request),now());await write({phase:'freezing',pins:{...cp.pins,request:pin}});
    }
    let revision:ApprovedCohortRevision|undefined;
    if(cp.phase==='freezing'){
      const stored=await readOrdered<ReturnType<typeof approvedRequestControl>>(ws,cp.pins.publicationRequest??cp.pins.request);
      const recovered=stored.kind==='approved-request-control'&&!cp.pins.preparedRevision&&cp.owner?.phase==='freezing'
        ?await recoverProjectionSeal(db,cp.owner,stored):null;
      if(recovered&&canonicalJson(recovered.owner)!==canonicalJson(cp.owner))await write({owner:recovered.owner});
      let request:ApprovedCohortRequest;
      if(cp.pins.preparedRevision){
        revision=cp.pins.preparedRevision.reference.startsWith('controls/')
          ?await hydrateDurableApprovedRevision(db,cp.owner!,await readOrdered(ws,cp.pins.preparedRevision))
          :await hydrateApprovedRevision(db,cp.owner!,await readOrdered(ws,cp.pins.preparedRevision));
        request=revision.request;
        // Hydration already verifies this request and its full predecessor.
        // Bind the independent checkpoint pin without reading the catalog twice.
        if(canonicalJson(stored.kind==='approved-request-control'?approvedRequestControl(request):request)!==canonicalJson(stored))
          throw Error('cohort_request_changed');
      }else{
        request=recovered?.request??(stored.kind==='approved-request-control'?await hydrateApprovedRequest(db,cp.owner!,stored):stored as unknown as ApprovedCohortRequest);
        const claim={phase:'freezing' as const,ownerReference:`${config.runId}:freeze`,operationKey:approvedCohortOperationKey(request)};
        let owner=await claimMutationOwnership(db,scope,claim);
        if(!owner){if(cp.owner?.phase!=='writing')throw new Error('weekly_freeze_claim');await releaseExact(db,cp.owner);owner=await claimMutationOwnership(db,scope,claim);}
        if(!owner)throw new Error('weekly_freeze_claim');await write({owner});
        owner=await repairApprovedNewSlugs(db,owner,request,now());await write({owner});
        const prepared=await prepareOwnedApprovedCohortPlan({db,owner,request,adapters});revision=prepared.revision;
        const pin=config.publication.runtimeCatalog?await ws.putPublicationControl('revision',durableApprovedRevisionControl(revision))
          :await putOrdered(ws,approvedRevisionControl(revision),approvedArtifactObservedAt(revision.snapshot,now(),config.retention.rules.publication.maxAgeMs));
        await write({owner:prepared.owner,pins:{...cp.pins,preparedRevision:pin},state:{...state(),vectorOffset:0,vectorIds:prepared.remainingIds}});
      }
      const plan=approvedCohortVectorPlan(revision);
      const originals=cp.pins.originalVectors?await readOriginalVectors(ws,cp.pins.originalVectors):{};
      const vectorIds=state().vectorIds as string[];
      if(!Array.isArray(vectorIds)||new Set(vectorIds).size!==vectorIds.length
        ||vectorIds.some(id=>!plan.products.some(p=>p.publicId===id)&&!plan.absentIds.includes(id)))throw new Error('weekly_vector_plan_changed');
      for(let index=Number(state().vectorOffset)||0;index<vectorIds.length;index++){
        const publicId=vectorIds[index];
        // New runtime-data runs batch approved upserts; deletes and historical
        // original-vector imports keep their existing individual proof path.
        const batchIds:string[]=[];
        if(config.publication.runtimeCatalog&&adapters.dispatchBatch){
          for(const id of vectorIds.slice(index,index+8)){
            if(!plan.products.some(p=>p.publicId===id)||!request.approval.changes.some(c=>c.publicId===id)||originals[id])break;
            batchIds.push(id);
          }
        }
        if(batchIds.length){
          const started=Date.now();let completed=0;
          for(let pass=0;pass<4;pass++){
            const result=await deliverOwnedApprovedCohortBatch({db,owner:cp.owner!,revision,publicIds:batchIds,adapters});await write({owner:result.owner});
            if(result.state==='expired')return{state:'attention',phase:cp.phase,reason:'expired_vector',budget:await ws.budget()};
            if(result.state==='complete'){
              completed=result.publicIds.length;
              await write({state:{...state(),vectorOffset:index+completed}});
              console.info(JSON.stringify({state:'publication_progress',phase:'native_batch',stage:'complete',products:completed,elapsedMs:Date.now()-started}));
              break;
            }
            const errorCode=await pendingVectorCode(db,result);
            if(pass===3||errorCode==='mutation_unknown')return{state:'pending',phase:cp.phase,errorCode,budget:await ws.budget()};
            if(errorCode==='not_visible')await(dependencies.wait??sleep)(45000);
          }
          index+=completed-1;continue;
        }
        // Replaying complete earlier journal entries recovers only their own
        // recorded epoch; the exact current checkpoint owner is never replaced
        // with an arbitrary DB cursor. Original signed zero stays native bytes.
        const raw=originals[publicId] as Record<string,unknown>|undefined;
        const {nativeBase64,...fields}=raw||{};
        const original=raw?{...fields,values:decodePgvectorSendBase64(nativeBase64)}:undefined;
        for(let pass=0;pass<4;pass++){
          const result=await deliverOwnedApprovedCohortVector({db,owner:cp.owner!,revision,publicId,adapters,
            ...(!request.approval.changes.some(c=>c.publicId===publicId)&&plan.products.some(p=>p.publicId===publicId)&&original
              ?{original:{sha256:sha256(canonicalJson(original)),async load(){return original as never;}}}:{})});
          await write({owner:result.owner});
          if(result.state==='expired')return{state:'attention',phase:cp.phase,reason:'expired_vector',budget:await ws.budget()};
          if(result.state==='complete'){await write({state:{...state(),vectorOffset:index+1}});break;}
          const errorCode=await pendingVectorCode(db,result);
          if(pass===3||errorCode==='mutation_unknown')
            return{state:'pending',phase:cp.phase,errorCode,budget:await ws.budget()};
          if(errorCode==='not_visible')await (dependencies.wait??sleep)(45000);
        }
      }
      const derived=config.publication.semanticSearch?.derivedCatalog;
      if(derived&&!cp.pins.searchDelta){
        const catalog=await reviewed(derived.path,derived.sha256,repo,8*1024*1024,true);
        const result=await syncApprovedSearchDelta({db,owner:cp.owner!,revision,catalog,
          accountId:config.accountId,token,fetch:generalSend,deferVisibility:Boolean(config.publication.runtimeCatalog)});
        if(result.pending)console.info(JSON.stringify({state:'semantic_indexing_pending',products:result.pending,catalogBlocked:false}));
        const value={catalogRevision:revision.snapshot.catalogRevision,...result};
        const pin=config.publication.runtimeCatalog?await ws.putPublicationControl('search-delta',value):await putOrdered(ws,value,now());
        await write({pins:{...cp.pins,searchDelta:pin}});
      }
      const queued=await settleOwnedApprovedCohortVectorProof({db,owner:cp.owner!,revision,adapters});
      const pin=cp.pins.preparedRevision;
      await write({phase:'publishing',owner:queued.owner,pins:{...cp.pins,revision:pin},state:{...state(),requestId:queued.requestId}});
    }
    if(cp.phase==='publishing'){
      revision=revision||(cp.pins.revision.reference.startsWith('controls/')
        ?await hydrateDurableApprovedRevision(db,hydrationOwner??cp.owner!,await readOrdered(ws,cp.pins.revision))
        :await hydrateApprovedRevision(db,hydrationOwner??cp.owner!,await readOrdered(ws,cp.pins.revision)));
      if(cp.pins.appeals){
        const appeals=await ws.readArtifact(cp.pins.appeals) as unknown as Array<{id:string;sourceSha256:string;appeal:GagAppeal}>;
        const merchandising={...config.publication.merchandising};
        for(const product of revision.snapshot.products){const view=productPresentation(product),signal=appeals.find(s=>s.id===view.id);
          if(signal?.sourceSha256===sha256(canonicalJson({title:view.title,description:view.description})))
            merchandising[view.id]={sourceTitle:view.title,sourceDescription:view.description,appeal:signal.appeal};
        }
        config={...config,publication:{...config.publication,merchandising}};
      }
      const result=config.publication.runtimeCatalog?await publishRuntimeCatalog({db,owner:cp.owner!,revision,requestId:String(state().requestId),runReference:config.runId,
        workspace:ws,config:config.publication,configSha256:options.configSha256,editHomepage,
        retainOriginalFailedTelemetry:await retainedFailedAdmission(ws,db,config,options.configSha256),
        store:options.durable??(()=>{throw Error('runtime_durable_store_required');})()})
        :await executePublication({db,owner:cp.owner!,revision,approvedCatalog:revision,requestId:String(state().requestId),runReference:config.runId,workspace:ws,
        config:config.publication,routineCare:Boolean(config.cadence),credentials:{cloudflareToken:token,identityAuthorization:await identityAuthorization()},dependencies:publication,reviewedUploadRetry,finishAuthorization:finish?.authorization});
      const changed=await ws.readCheckpoint();if(!changed)throw new Error('weekly_checkpoint_missing');saved=changed;cp=changed.checkpoint;
      if(result.state!=='published')return{...result,phase:cp.phase,budget:await ws.budget()};
      const actual=(await db.prepare('SELECT * FROM publication_receipts WHERE release_id=?').bind(result.releaseId).all()).results;
      if(actual.length!==1)throw new Error('weekly_publication_receipt_missing');
      const seal=await createPublishedApprovedCatalogSeal(db,revision,{releaseId:result.releaseId,receiptSha256:sha256(canonicalJson(actual[0]))});
      if(revision.persistent)await ws.recordCatalogSuccessor(seal);
      const pin=config.publication.runtimeCatalog?await ws.putPublicationControl('publication-result',result)
        :await ws.putArtifact(result,{kind:'publication',observedAt:now()}),sealPin=revision.persistent?null:await putOrdered(ws,seal,now());
      await write({phase:'published',owner:null,pins:{...cp.pins,published:pin,...(sealPin?{publishedSeal:sealPin}:{})}});
    }
    if(cp.phase==='published'){
      const receipt=await ws.readArtifact(cp.pins.published) as Record<string,unknown>;
      const owner=await claimMutationOwnership(db,scope,{phase:'writing',ownerReference:`${config.runId}:finalize`,operationKey:sha256(`finalize:${options.configSha256}`)});
      if(!owner)throw new Error('weekly_finalize_owner');await write({owner});
      const cursor={current:owner};const telemetry=createD1CatalogTelemetryStore({db,owner,ownerCursor:cursor,runId:config.runId,catalogRevision:config.catalogRevision});
      const summary=await ws.readArtifact(cp.pins.publicationSummary??cp.phaseComplete!) as Record<string,unknown>;
      const input={...summary,status:'completed',counts:{...summary.counts as object,publication:{status:'published',releaseId:receipt.releaseId,receiptSha256:receipt.receiptSha256}}};
      if(!await retainedFailedAdmission(ws,db,config,options.configSha256)){
        await telemetry.finishCatalogRun(config.runId,input);const actual=await telemetry.loadCatalogRun(config.runId,{items:false});
        if(actual?.run.id!==config.runId||actual.run.status!=='completed'||canonicalJson(actual.run.counts)!==canonicalJson(input.counts))throw new Error('weekly_finalization_mismatch');
      }
      await write({owner:cursor.current});await releaseExact(db,cursor.current);await write({phase:'finalized',owner:null});
      return{state:'finalized',runId:config.runId,releaseId:receipt.releaseId,receiptSha256:receipt.receiptSha256,
        catalogSeal:await ws.catalogSuccessor()??(cp.pins.publishedSeal?await readOrdered(ws,cp.pins.publishedSeal):undefined),budget:await ws.budget()};
    }
    throw new Error('weekly_checkpoint_phase');
  }finally{try{await workspace?.close();}finally{executing=false;}}
}

/** Exit zero may mean waiting/reconciliation, not a publication receipt. */
export function weeklyCommandSummary(result:Record<string,unknown>){
  const output:Record<string,unknown>={state:result.state??result.status};
  const diagnostic=catalogD1FailureDetail(result.diagnostic);if(diagnostic)output.diagnostic=diagnostic;
  for(const key of ['runId','phase','reason','errorCode','releaseId','receiptSha256']){
    const value=result[key];if(typeof value==='string'&&/^[a-zA-Z0-9._-]{1,200}$/.test(value))output[key]=value;
  }
  if(result.budget)output.budget=result.budget;
  if(result.budget&&typeof result.budget==='object'){
    const b=result.budget as Record<string,number>;
    const estimates={httpRequests:6000,sqlStatements:12000,knownRowsRead:3000000,knownRowsWritten:40000};
    const alerts=Object.entries(estimates).filter(([k,n])=>b[k]>n).map(([k,n])=>`${k}_above_estimate_${n}`);
    if(alerts.length)output.usageAlerts=alerts;
  }
  return output;
}
async function main(){
  const args=process.argv.slice(2);
  if(args.length===1&&args[0]==='--help'){console.log('Opt-in protected weekly driver: <preflight|start|resume|status> --config /private/reviewed.json --config-sha256 SHA --workspace /private/weekly-runs [--approval /private/post-phase.json --approval-sha256 SHA]\nExit zero may mean pending review/reconciliation; it is not a completion receipt.\n'+JSON.stringify(WEEKLY_RESUME_STATES));return;}
  if(!['preflight','start','resume','status'].includes(args[0])||![7,11].includes(args.length)||args[1]!=='--config'||args[3]!=='--config-sha256'||args[5]!=='--workspace'
    ||args.length===11&&(args[7]!=='--approval'||args[9]!=='--approval-sha256'))throw new Error('weekly_arguments');
  const result=await runCloudflareWeekly({command:args[0] as WeeklyDriverOptions['command'],configPath:resolve(args[2]),configSha256:args[4],workspace:resolve(args[6]),
    ...(args.length===11?{approval:{path:resolve(args[8]),sha256:args[10]}}:{})});
  // Never print candidate bodies, credentials, private checkpoints or provider errors.
  console.log(JSON.stringify(weeklyCommandSummary(result)));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(error=>{console.error(safeCode(error));process.exitCode=1;});
