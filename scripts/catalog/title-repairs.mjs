import path from 'node:path';
import {createHash} from 'node:crypto';
import {productPresentation} from '../../lib/catalog/presentation.ts';
import {persistentPublicProduct} from '../../lib/catalog/display.ts';
import {merchandisingForProduct,validDisplayTitle,validDisplayDescription} from '../../lib/catalog/merchandising.ts';
import {SHORT_COPY_PROMPT_VERSION,needsSubtitle} from '../ops/catalog-editorial-core.mjs';
import {SHOW_PRESETS} from '../../static-site/lib/show-rehearsal.ts';
import {shortProductName} from '../../static-site/lib/product-presentation.ts';
import {giftGuides} from '../../lib/gift-guide-definitions.ts';

const hash=p=>createHash('sha256').update(JSON.stringify([p.title,p.description])).digest('hex');
const empty=()=>({schemaVersion:1,reviews:{},attempts:{}});
const file=runtime=>path.join(runtime.care,'title-repairs/current.json');
const optional=async read=>{try{return await read();}catch(e){if(e.code==='ENOENT')return null;throw e;}};
export function readTitleRepairs(value){
  if(!value||value.schemaVersion!==1||!value.reviews||typeof value.reviews!=='object'||Array.isArray(value.reviews)
    ||!value.attempts||value.subtitleAttempts===null
    ||Object.keys(value).some(k=>!['attempts','reviews','schemaVersion','subtitleAttempts'].includes(k))
    ||Object.keys(value.reviews).length>10000)throw Error('title_reviews_invalid');
  for(const [id,p] of Object.entries(value.reviews))if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id)
    ||!p||typeof p.sourceTitle!=='string'||typeof p.sourceDescription!=='string'||!validDisplayTitle(p.displayTitle)
    ||p.displayDescription!==undefined&&!validDisplayDescription(p.displayDescription)
    ||Object.keys(p).some(k=>!['displayTitle','displayDescription','sourceDescription','sourceTitle'].includes(k)))throw Error('title_reviews_invalid');
  for(const attempts of [value.attempts,value.subtitleAttempts??{}]){
    if(typeof attempts!=='object'||Array.isArray(attempts)||Object.keys(attempts).length>10000)throw Error('title_reviews_invalid');
    for(const [id,digest] of Object.entries(attempts))if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id)||!/^[a-f0-9]{64}$/.test(digest))throw Error('title_reviews_invalid');
  }
  return value;
}
export async function savedTitleRepairs(runtime){
  const bytes=await optional(()=>runtime.state.readPointer('title-repairs',file(runtime)));
  return{bytes,state:bytes?readTitleRepairs(JSON.parse(Buffer.from(bytes).toString('utf8'))):empty()};
}
const batchSize=50,dailyLimit=2*batchSize;
const clipped=title=>/(?:\.{3}|…)\s*$/.test(title);
// The accepted public row can already contain the applied display title.
const reviewed=(p,state)=>merchandisingForProduct(p,state.reviews);

// A public row may already show yesterday's repaired name. Keep compatible
// campaign signals, but never attach a stale repair to a different source.
export function applyTitleReviews(signals,reviews){
  for(const [id,review] of Object.entries(reviews)){
    if(review.displayTitle===review.sourceTitle&&!review.displayDescription)continue;
    const old=signals[id];
    const matches=old&&(old.sourceDescription===review.sourceDescription||old.sourceDescription===review.displayDescription)
      &&(old.sourceTitle===review.sourceTitle||old.sourceTitle===review.displayTitle);
    if(old&&!matches&&!old.displayTitle)continue;
    const signal={...(matches?old:{}),...review};
    if(!review.displayDescription)delete signal.displayDescription;
    signals[id]=signal;
  }
}
/** One pass per exact source. A stock/photo refresh raises priority, never invalidates a review. */
function byPriority(exposedIds,priorityIds,edits){
  const visible=new Set([...exposedIds,...Object.values(SHOW_PRESETS).flat(),...giftGuides.flatMap(g=>g.curatedProductIds??[])]);
  for(const [name,{payload}] of Object.entries(edits)){
    if(!name.startsWith('/collections/')||!Array.isArray(payload?.ids))continue;
    for(const id of payload.ids)visible.add(id);
  }
  const shown=p=>visible.has(p.id)||visible.has(p.publicId)||visible.has(p.slug);
  const ranked=new Map((Array.isArray(priorityIds)?priorityIds:[]).map((id,i)=>[id,i]));
  return (a,b)=>Number(shown(b))-Number(shown(a))
      ||(ranked.get(a.id)??Infinity)-(ranked.get(b.id)??Infinity)
      ||b.clipping-a.clipping
      ||(b.checkedAt??'').localeCompare(a.checkedAt??'')||b.title.length-a.title.length||a.id.localeCompare(b.id);
}
// Read only the name provenance from the original admission. Never send supplier
// records, embeddings, staff edits or the rest of the catalog to the editor.
export async function titleRepairPlan({db,revision,state,edits={},exposedIds=[],priorityIds=[]}){
  const eligible=[],subtitles=[];let after='',deferred=0;
  for(;;){
    const rows=(await db.prepare(`SELECT c.public_id,c.public_display_json,date(p.last_verified_at) checked_day,
      CASE WHEN json_extract(p.source_record_json,'$.product.editorialPromptVersion')=?
        THEN json_extract(p.source_record_json,'$.product.punnyTitle','$.product.wittyDescription') END AS intake_copy
      FROM catalog_public_products c JOIN products p ON p.id=c.product_id
      WHERE c.catalog_revision=? AND c.public_id>? AND p.editorial_status IS NOT 'manual_locked'
        AND coalesce(json_extract(p.rights_json,'$.persistent.title.reference'),'') NOT LIKE 'staff-admission/%'
      ORDER BY c.public_id LIMIT 128`).bind(SHORT_COPY_PROMPT_VERSION,revision,after).all()).results;
    for(const row of rows){
      after=row.public_id;
      const edit=edits['/products/'+row.public_id]?.payload;
      if(edit?.title||edit?.description||edit?.visibility==='unlisted')continue;
      const base=persistentPublicProduct(JSON.parse(row.public_display_json));
      if(!base)continue;
      const p=productPresentation(base);
      const intake=row.intake_copy&&JSON.parse(row.intake_copy);
      if(p.title!==base.title&&!clipped(p.title))continue;
      // A truncated card needs help sooner than a suffix hidden by the formatter.
      const clipping=clipped(shortProductName(p.title))?2:clipped(p.title)?1:0;
      const item={id:p.id,publicId:row.public_id,slug:p.slug,title:p.title,description:p.description,checkedAt:row.checked_day,clipping};
      const current=intake&&p.title===intake[0]&&p.description===intake[1];
      const prior=reviewed(p,state);
      const keepTitle=prior?.displayTitle??(current?p.title:null);
      const source=hash(p);
      if(!keepTitle){
        // An unchanged deferral also blocks a combined title and subtitle retry.
        if(state.attempts[p.id]===source){deferred++;continue;}
        eligible.push(item);
      }
      if(!prior?.displayDescription&&state.subtitleAttempts?.[p.id]!==source&&needsSubtitle(keepTitle??p.title,p.description))
        subtitles.push({...item,repairSubtitle:true,...(keepTitle?{keepTitle}:{})});
    }
    if(rows.length<128)break;
  }
  const priority=byPriority(exposedIds,priorityIds,edits);
  eligible.sort(priority);
  // Reserve at most ten of the existing 100 slots. A gift needing both
  // edits takes one slot, and a previously approved title stays locked.
  const selected=subtitles.sort(priority).slice(0,10);
  const ids=new Set(selected.map(p=>p.id));
  const queue=[...selected,...eligible.filter(p=>!ids.has(p.id))].slice(0,dailyLimit);
  return {state,deferred,remaining:new Set([...eligible,...subtitles].map(p=>p.id)).size-queue.length,
    products:queue.map(({id,title,description,repairSubtitle,keepTitle})=>
      ({id,title,description,...(repairSubtitle?{repairSubtitle}:{}),...(keepTitle?{keepTitle}:{})}))};
}
export async function repairTitleQueue({runtime,db,revision,day,editor,edits,exposedIds=[],priorityIds=[]}){
  const directory=path.join(runtime.care,'title-repairs',day);
  const saved=await optional(()=>runtime.state.bytes(directory+'/result.json'));
  if(saved){
    const result=JSON.parse(Buffer.from(saved).toString('utf8'));readTitleRepairs(result.state);
    await runtime.state.pointer('title-repairs',file(runtime),result.state,result.previous===null?null:Buffer.from(result.previous));
    return result;
  }
  let plan=await optional(()=>runtime.state.bytes(directory+'/plan.json'));
  if(plan)plan=JSON.parse(Buffer.from(plan).toString('utf8'));
  else{
    const previous=await savedTitleRepairs(runtime);
    plan={previous:previous.bytes?Buffer.from(previous.bytes).toString('utf8'):null,
      ...await titleRepairPlan({db,revision,state:previous.state,edits,exposedIds,priorityIds})};
    await runtime.state.put(directory+'/plan.json',plan);
  }
  const state=structuredClone(readTitleRepairs(plan.state));
  if(!Array.isArray(plan.products)||plan.products.length>dailyLimit)throw Error('title_plan_invalid');
  // Editorial stages already checkpoint each exact batch by input hash. Keep
  // their shared journal serial, but never discard a sibling batch's decisions.
  const batches=[];
  let approved=0,attention=plan.attention;
  for(let offset=0;offset<plan.products.length;offset+=batchSize){
    const products=plan.products.slice(offset,offset+batchSize);
    for(const p of products){
      if(!p.keepTitle)state.attempts[p.id]=hash(p);
      if(p.repairSubtitle)(state.subtitleAttempts??={})[p.id]=hash(p);
    }
    try{
      const reviews=await editor.repairTitles(products);
      if(!Array.isArray(reviews)||new Set(reviews.map(p=>p.id)).size!==reviews.length
        ||reviews.some(p=>!validDisplayTitle(p.displayTitle)
          ||!products.some(v=>v.id===p.id&&v.title===p.sourceTitle&&v.description===p.sourceDescription
            &&(!v.keepTitle||p.displayTitle===v.keepTitle)
            &&(p.displayDescription===undefined?!v.keepTitle:v.repairSubtitle&&validDisplayDescription(p.displayDescription)))))
        throw Error('title_review_scope');
      for(const {id,sourceTitle,sourceDescription,displayTitle,displayDescription} of reviews){
        const prior=reviewed({id,title:sourceTitle,description:sourceDescription},state);
        state.reviews[id]={sourceTitle:prior?.sourceTitle??sourceTitle,sourceDescription,displayTitle,...(displayDescription?{displayDescription}:{})};
      }
      approved+=reviews.length;
      batches.push({selected:products.length,approved:reviews.length});
    }catch(error){
      const reason=error?.message==='editorial_dispatch_uncertain'?'title_review_dispatch_unknown':'title_review_unavailable';
      attention??=reason;
      batches.push({selected:products.length,approved:0,attention:reason});
    }
  }
  // Historical plans already contain the post-migration state. Carry the count as a receipt only.
  const result={state,previous:plan.previous,selected:plan.products.length,approved,batches,reopened:plan.reopened??0,
    remaining:plan.remaining,deferred:plan.deferred+plan.products.length-approved,...(attention?{attention}:{})};
  await runtime.state.put(directory+'/result.json',result);
  await runtime.state.pointer('title-repairs',file(runtime),state,plan.previous===null?null:Buffer.from(plan.previous));
  return result;
}
