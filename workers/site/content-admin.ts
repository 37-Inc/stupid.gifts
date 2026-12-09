import type {CatalogSnapshot,SiteAssetManifest} from '../../lib/catalog/types.ts';
import type {SiteEnv} from './bindings.ts';
import type {SiteReleaseIdentity} from './index.ts';
import {ContentAdminError,createContentRequestStore} from '../../lib/catalog/content-admin.ts';
import type {ContentRequest} from '../../lib/catalog/content-admin.ts';
import {readHomepageEdition} from '../../lib/catalog/homepage-edition.ts';
import {validDisplayTitle,readMerchandising,usableCommissionPriority,merchandisingForProduct,productTitleView} from '../../lib/catalog/merchandising.ts';
import {resolvePublicProduct} from '../../lib/catalog/display.ts';
import {productPresentation} from '../../lib/catalog/presentation.ts';
import {contentAdminActor} from './content-admin-auth.ts';
import {dispatchAdmission,readAdmissionDispatch} from './content-admin-dispatch.ts';
import {boundedAdminBody} from './content-admin-body.ts';
import {PRODUCT_PHOTO_EDITOR,adminProductPhoto,photoForm,uploadPhoto} from './content-admin-photos.ts';
import {validManualListing} from '../../lib/catalog/manual-admission.ts';
import type {ProductMediaBucket} from './product-media.ts';

const PREFIX='/api/content-admin';
const exact=(v:Record<string,unknown>,keys:string)=>Object.keys(v).sort().join(',')===keys.split(',').sort().join(',');
function invalid():never{throw new ContentAdminError(400,'invalid_request');}
const object=(v:unknown):Record<string,unknown>=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:invalid();
const response=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store',
  'Cloudflare-CDN-Cache-Control':'no-store','CDN-Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','Vary':'Cf-Access-Jwt-Assertion'}});
async function body(request:Request):Promise<Record<string,unknown>>{
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type')??''))throw new ContentAdminError(415,'json_required');
  const bytes=await boundedAdminBody(request,20000);
  try{return object(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));}catch(error){if(error instanceof ContentAdminError)throw error;return invalid();}
}
export function createContentAdminHandler(options:{snapshot:CatalogSnapshot;manifest:SiteAssetManifest;releaseIdentity?:SiteReleaseIdentity;
  showCollections:Record<string,string[]>;activeShow:string;now:()=>number;
  applyCollection?:(request:ContentRequest)=>Promise<unknown>;readApplication?:(id:string)=>Promise<unknown>;
  campaigns?:()=>Promise<object>;hostedStatus?:()=>Promise<unknown>;productMedia?:ProductMediaBucket}){
  const {snapshot,manifest,now}=options;
  const metadata=readMerchandising(manifest.merchandising)??{};
  const identities=new Map([...snapshot.products,...snapshot.heldProducts].map(p=>[p.publicId,p]));
  function validate(resource:string,value:unknown,checkCurrent=true){
    const p=object(value);
    if(resource.startsWith('/products/')){
      if(!identities.has(resource.slice(10)))throw new ContentAdminError(404,'product_not_found');
      if(!Object.keys(p).length||Object.keys(p).some(k=>!['title','description','visibility'].includes(k)))invalid();
      if(p.title!==undefined&&!validDisplayTitle(p.title))invalid();
      if(p.description!==undefined&&(typeof p.description!=='string'||p.description!==p.description.trim()||p.description.length<3
        ||p.description.length>1000||/[\x00-\x1f<>]/.test(p.description)||/(?:\.{3}|…)\s*$/.test(p.description)))invalid();
      if(p.visibility!==undefined&&!['listed','unlisted'].includes(String(p.visibility)))invalid();return p;
    }
    if(resource==='/active-show'){
      if(!exact(p,'name')||typeof p.name!=='string'||! /^[a-z0-9][a-z0-9-]{0,59}$/.test(p.name)||p.name==='homepage')invalid();return p;
    }
    if(!/^\/collections\/[a-z0-9][a-z0-9-]{0,59}$/.test(resource))invalid();
    let ids:unknown;
    if(resource==='/collections/homepage'){
      const edition=readHomepageEdition(p.edition);if(!exact(p,'edition')||!edition)invalid();ids=[...edition.anchors,...edition.rotation];
    }else{if(!exact(p,'ids'))invalid();ids=p.ids;}
    if(!Array.isArray(ids)||!ids.length||ids.length>24||new Set(ids).size!==ids.length)invalid();
    if(ids.some(id=>typeof id!=='string'||! /^[a-zA-Z0-9._-]{1,100}$/.test(id)))invalid();
    const products=ids.map(id=>snapshot.products.find(product=>(product.publicId===id||resource==='/collections/homepage'&&product.id===id)&&resolvePublicProduct(product,now())));
    // A saved show keeps its archived identities when an item is temporarily
    // held. Rendering still filters unavailable gifts; editing must not erase
    // that history or admit a new held gift. Homepage picks must all be public.
    const retained=resource==='/collections/homepage'?[]:options.showCollections[resource.slice(13)]??[];
    if(checkCurrent&&products.some((p,i)=>!p&&!(retained.includes(ids[i])&&identities.has(ids[i]))))
      throw new ContentAdminError(409,'collection_product_not_public');
    if(checkCurrent&&new Set(products.map((p,i)=>p?.publicId??ids[i])).size!==products.length)invalid();
    return p;
  }
  return async(request:Request,env:SiteEnv)=>{
    if(env.CONTENT_ADMIN_ENABLED!=='true'||env.ENVIRONMENT!=='production'||snapshot.dataKind!=='catalog')return response({error:'not_found'},404);
    const url=new URL(request.url);
    if(url.origin!=='https://stupid.gifts'||url.search&&url.pathname!==PRODUCT_PHOTO_EDITOR) return response({error:'not_found'},404);
    try{
      const actor=await contentAdminActor(request,env,now());if(!actor)return response({error:'staff_authentication_required'},403);
      // Access returns the signed-in browser from another origin. A top-level
      // read-only navigation is safe; cross-origin fetches and all writes keep
      // the existing CSRF/origin checks and no CORS response.
      const loginNavigation=request.method==='GET'&&request.headers.get('Sec-Fetch-Mode')==='navigate'
        &&request.headers.get('Sec-Fetch-Dest')==='document';
      if(request.headers.has('Origin')&&request.headers.get('Origin')!==url.origin
        ||request.headers.get('Sec-Fetch-Site')&& !['same-origin','none'].includes(request.headers.get('Sec-Fetch-Site')!)&&!loginNavigation)
        return response({error:'cross_origin_denied'},403);
      if(!['GET','POST','PUT'].includes(request.method))return response({error:'method_not_allowed'},405);
      if(request.method!=='GET'&&request.headers.get('Origin')!==url.origin)return response({error:'origin_required'},403);
      if(!env.DB)return response({error:'admin_storage_unavailable'},503);
      const store=createContentRequestStore(env.DB),path=url.pathname.slice(PREFIX.length);
      if(url.pathname===PRODUCT_PHOTO_EDITOR){
        if(!options.productMedia||!options.applyCollection)return response({error:'photo_editor_unavailable'},503);
        return await adminProductPhoto({request,snapshot,store,actor,bucket:options.productMedia,apply:options.applyCollection,now:now()});
      }
      const withApplication=async(saved:ContentRequest)=>({...saved,application:await options.readApplication?.(saved.requestId)??null,
        ...(env.CONTENT_ADMIN_DISPATCH_ENABLED==='true'&&saved.action==='admit'
          ?{dispatch:await readAdmissionDispatch(env.DB!,saved.requestId)}:{})});
      if(request.method==='GET'){
        if(path==='/status'){
          const owner=(await env.DB.prepare('SELECT phase,generation,mutation_epoch,external_pending FROM catalog_mutation_scopes LIMIT 1').all()).results[0]??null;
          const pending=(await env.DB.prepare(`SELECT b.state,b.source_revision,b.release_id,b.version_reference,b.error_code,p.release_id matched_live_release
            FROM catalog_build_requests b LEFT JOIN publication_outbox p ON p.release_id=? AND p.catalog_revision=b.source_revision
              AND json_extract(p.intent_json,'$.codeSha')=json_extract(b.request_json,'$.codeSha')
            WHERE b.state NOT IN ('resolved','failed') ORDER BY b.rowid DESC LIMIT 1`).bind(options.releaseIdentity?.release_id??'').all()).results[0]??null;
          const lastRefresh=(await env.DB.prepare("SELECT id,status,mode,completed_at FROM catalog_runs WHERE completed_at IS NOT NULL ORDER BY completed_at DESC LIMIT 1").all()).results[0]??null;
          const lastBuildFailure=(await env.DB.prepare("SELECT source_revision,release_id,error_code FROM catalog_build_requests WHERE state='failed' ORDER BY rowid DESC LIMIT 1").all()).results[0]??null;
          const livePending=Boolean(options.releaseIdentity&&pending&&(pending.release_id===options.releaseIdentity.release_id
            ||pending.matched_live_release===options.releaseIdentity.release_id));
          return response({serving:options.releaseIdentity??null,catalogRevision:snapshot.catalogRevision,owner,pending,lastRefresh,lastBuildFailure,
            publicationState:livePending?'live_awaiting_bookkeeping':pending?'pending_not_confirmed_live':'no_pending_build',
            hostedSuccessor:await options.hostedStatus?.()??'not_observed',canStartAnotherPublisher:false,requests:await Promise.all((await store.recent()).map(withApplication)),
            applicationEnabled:Boolean(options.applyCollection),applications:{collections:options.applyCollection?'runtime_data':'draft_only',products:options.applyCollection?'runtime_data':'draft_only',
              admissions:env.CONTENT_ADMIN_DISPATCH_ENABLED==='true'?'on_demand_existing_coordinator':'existing_coordinator_queue'}});
        }
        if(path==='/campaigns/catalog'){
          const at=now();
          return response(snapshot.products.filter(p=>resolvePublicProduct(p,at)).map(({id,slug})=>({id,slug})));
        }
        if(path==='/campaigns'){
          const at=now();
          const saved=options.campaigns?await options.campaigns():{scope:'compiled_ranking_only',manualActions:null,privateFeed:'not_connected'};
          return response({...saved,verifiedPreferences:snapshot.products.flatMap(product=>{
            const current=resolvePublicProduct(product,at);
            if(!current)return [];
            const signal=merchandisingForProduct(productPresentation(current),metadata);
            const priority=usableCommissionPriority(signal,at);
            return priority>0?[{publicId:product.publicId,asin:product.id,priority,until:signal?.commissionUntil}]:[];
          })});
        }
        if(path==='/requests')return response({requests:await Promise.all((await store.recent()).map(withApplication)),applicationEnabled:Boolean(options.applyCollection)});
        if(/^\/requests\/[a-zA-Z0-9_-]{16,100}$/.test(path)){
          const saved=await store.byId(path.slice(10));return response(saved?await withApplication(saved):{error:'request_not_found'},saved?200:404);
        }
        if(/^\/products\/[a-zA-Z0-9._-]{1,100}$/.test(path)){
          const product=identities.get(path.slice(10));if(!product)return response({error:'product_not_found'},404);
          const current='eligibleUntil' in product?resolvePublicProduct(product,now()):product;
          const published=current&&'eligibleUntil' in current?productTitleView(productPresentation(current),metadata):current;
          return response({published,request:await store.get(path)});
        }
        if(path==='/active-show'||/^\/collections\/[a-z0-9][a-z0-9-]{0,59}$/.test(path)){
          const name=path.slice(13),published=path==='/active-show'?{name:options.activeShow}:name==='homepage'?manifest.homepage??null
            :options.showCollections[name]?{ids:options.showCollections[name]}:null;
          return response({published,request:await store.get(path)});
        }
        return response({error:'not_found'},404);
      }
      const restore=path.match(/^(\/collections\/[a-z0-9][a-z0-9-]{0,59})\/restore$/),admit=path==='/admissions';
      if(admit||restore){if(request.method!=='POST')return response({error:'method_not_allowed'},405);}
      else if(request.method!=='PUT')return response({error:'method_not_allowed'},405);
      const form=admit&&/^multipart\/form-data\s*;/i.test(request.headers.get('Content-Type')??'')?await photoForm(request):null;
      let input:Record<string,unknown>;
      if(form){
        const envelope=form.get('request');
        if(typeof envelope!=='string'||envelope.length>4000||!form.has('image')||[...form.keys()].length!==2)invalid();
        try{input=object(JSON.parse(envelope));}catch{return invalid();}
      }else input=await body(request);
      if(!exact(input,'catalogRevision,expectedRevision,payload,reason')||typeof input.catalogRevision!=='string'
        ||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>500||/[\x00-\x1f]/.test(input.reason)
        ||!Number.isSafeInteger(input.expectedRevision)||Number(input.expectedRevision)<0)invalid();
      let resource=restore?.[1]??path,action:'admit'|'restore'|'product'|'collection'|'active-show';
      if(admit){const payload=object(input.payload);if(!exact(payload,form?'asin,manual':'asin')||typeof payload.asin!=='string'||! /^[A-Z0-9]{10}$/.test(payload.asin))invalid();
        resource='/admissions/'+payload.asin;action='admit';}
      else action=restore?'restore':path==='/active-show'?'active-show':path.startsWith('/products/')?'product':'collection';
      const requestId=request.headers.get('Idempotency-Key')??'';
      if(!/^[a-zA-Z0-9_-]{16,100}$/.test(requestId))throw new ContentAdminError(400,'idempotency_key_required');
      const prior=await store.byId(requestId);
      if(!prior&&input.catalogRevision!==snapshot.catalogRevision)throw new ContentAdminError(409,'catalog_revision_conflict');
      let payload=input.payload;
      if(restore){const p=object(payload);if(!exact(p,'revision')||!Number.isSafeInteger(p.revision)||Number(p.revision)<1)invalid();
        const saved=await store.get(resource,Number(p.revision));if(!saved)throw new ContentAdminError(404,'revision_not_found');
        payload=saved.payload;}
      if(!admit)validate(resource,payload,!prior);
      if(action==='admit'&&!prior){
        const asin=String(object(payload).asin);
        // ALL identities, including held/private rows, not only current cards.
        const known=(await env.DB.prepare('SELECT public_id FROM products WHERE id=?').bind(asin).all()).results[0];
        if(known)return response({error:'product_already_exists',publicId:known.public_id},409);
        const last=await store.get(resource);
        if((last?.revision??0)!==input.expectedRevision)throw new ContentAdminError(409,'revision_conflict');
        if(last){
          // The coordinator owns one immutable preparation per Pacific day/ASIN.
          const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'});
          const result=await options.readApplication?.(last.requestId) as {state?:string}|null;
          if(!['applied','failed'].includes(result?.state??''))throw new ContentAdminError(409,'admission_pending');
          if(day.format(new Date(last.createdAt))===day.format(now()))throw new ContentAdminError(409,'admission_already_attempted_today');
        }
      }
      if(form){
        const {asin,manual}=object(payload);
        if(typeof asin!=='string'||!validManualListing(asin,manual,prior?undefined:now()))invalid();
        if(!options.productMedia)throw new ContentAdminError(503,'photo_editor_unavailable');
        payload={asin,manual,photo:await uploadPhoto(options.productMedia,asin,form.get('image'),Boolean(prior))};
      }
      if(resource==='/active-show'){
        const name=String(object(payload).name);
        if(!options.showCollections[name]){
          const saved=await store.get('/collections/'+name);
          const application=saved&&await options.readApplication?.(saved.requestId) as {state?:string}|null;
          if(!saved||options.applyCollection&&application?.state!=='applied')throw new ContentAdminError(409,'collection_not_found');
        }
      }
      const result=await store.save({requestId,resource,action,actor,reason:input.reason,baseCatalogRevision:input.catalogRevision,
        expectedRevision:Number(input.expectedRevision),payload},new Date(now()).toISOString());
      if(options.applyCollection&&['collection','restore','active-show','product'].includes(action)){
        const application=await options.applyCollection(result.request);
        return response({...result,application,publication:'runtime_data_applied',applicationEnabled:true},200);
      }
      let dispatch;
      if(action==='admit'&&env.CONTENT_ADMIN_DISPATCH_ENABLED==='true'){
        try{dispatch=env.GITHUB_CATALOG_DISPATCH_TOKEN?await dispatchAdmission({db:env.DB,requestId,token:env.GITHUB_CATALOG_DISPATCH_TOKEN,
          now:()=>new Date(now()).toISOString()}):{state:'unavailable',reason:'credential_not_configured'};}
        catch{dispatch={state:'unavailable',reason:'dispatch_not_confirmed'};}
      }
      return response({...result,publication:action==='admit'?'queued_for_existing_coordinator':'not_requested',applicationEnabled:false,
        ...(dispatch?{dispatch}:{})},202);
    }catch(error){return error instanceof ContentAdminError?response({error:error.message},error.status):response({error:'admin_temporarily_unavailable'},503);}
  };
}
