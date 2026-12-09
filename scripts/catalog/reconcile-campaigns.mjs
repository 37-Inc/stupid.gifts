import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {campaignBlockers,campaignDay,campaignId as canonicalId,campaignKey as key,readCampaignFeed,WEBSITE_CAMPAIGN_SCOPE} from '../../lib/catalog/campaigns.ts';
import {contentAdminFetch} from '../ops/content-admin-client.mjs';

const read=file=>JSON.parse(readFileSync(file,'utf8'));
const WEEK_MS=7*24*60*60*1000;
const url=slug=>'https://stupid.gifts/gifts/'+slug;
const iso=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString()===value;
function check(ok){if(!ok)throw Error('campaign_review_invalid');}
function scope(value){
  check(Object.entries(WEBSITE_CAMPAIGN_SCOPE).every(([k,v])=>value?.[k]===v));
}
export function matches(file,ids,kind){
  try{
    return JSON.parse(execFileSync('python3',['-B',fileURLToPath(new URL('./match-website-export.py',import.meta.url)),file,kind],
      {input:JSON.stringify(ids),maxBuffer:16*1024*1024,stdio:'pipe'}));
  }catch{throw Error('campaign_'+kind+'_export_unreadable_or_ambiguous');}
}

function confirmsOffer(row,offer,bonus){
  return offer?.funded===true&&offer.bonus>0&&offer.bonus===bonus
    &&campaignDay(row.startsAt)===offer.start&&campaignDay(row.endsAt,true)===offer.end;
}

// Only explicitly reviewed website terms can be carried across a new Active
// export. A saved file's timestamp is never replaced by the time we read it.
function refreshRow(row,offer,review,activeAt,activeSha256){
  check(row&&iso(review.reviewedAt)&&iso(review.validUntil)&&review.evidence?.trim());
  const observedAt=activeAt>review.reviewedAt?activeAt:review.reviewedAt;
  check(activeAt>=row.observedAt);
  // Amazon can serve the identical report under a new download time.
  const digest=' sha256:'+activeSha256,stamp='; active '+activeAt+digest;
  if(row.sourceEvidence.endsWith(digest))check(row.sourceEvidence.endsWith(stamp));
  // Never resurrect a qualification superseded by a later adverse observation.
  if(review.reviewedAt<row.observedAt)check(row.websiteEligible===true&&row.sellerQualified===true
    &&row.requirementsReviewed&&row.verifiedBonusRate===review.verifiedBonusRate);
  check(review.websiteEligible===true&&review.sellerQualified===true&&review.requirementsReviewed===true);
  check(confirmsOffer(row,offer,review.verifiedBonusRate));
  const expiresAt=new Date(Math.min(Date.parse(review.validUntil),Date.parse(row.endsAt),Date.parse(activeAt)+WEEK_MS)).toISOString();
  // Affiliate+ normally makes sharing a content URL optional. Record that
  // once when checking the brief; never erase a receipt or an explicit duty.
  const next={...row};
  if(review.linkRequired===true)check(row.content?.state==='submitted');
  if(review.linkRequired===false&&(!row.content||row.content.state==='unknown')){
    check(!row.content||review.reviewedAt>=row.content.observedAt);
    next.content={state:'not_required',url:null,observedAt:review.reviewedAt,evidence:review.evidence};
  }
  return {...next,observedAt,expiresAt,advertisedBonusRate:offer.bonus,verifiedBonusRate:offer.bonus,
    verifiedTotalRate:null,websiteEligible:true,sellerQualified:true,requirementsReviewed:true,funded:true,
    sourceEvidence:review.evidence+stamp};
}

export function reconcile({catalog,feed,active,available,review,activeSha256,now=Date.now()}){
  readCampaignFeed(feed);
  const products=new Map(catalog.map(({id,slug})=>[id,url(slug)]));
  check(products.size===catalog.length&&products.size>0);
  const saved=new Map(feed.campaigns.filter(c=>products.has(c.asin)).map(c=>[key(c),c]));
  const joined=new Map(active.map(c=>[key(c),c])),offers=new Map((available??[]).map(c=>[key(c),c]));
  const changes=new Map();
  if(review){
    scope(review.scope);
    check(iso(review.activeAt)&&/^[a-f0-9]{64}$/.test(activeSha256)&&review.activeSha256===activeSha256);
    for(const proof of review.products){
      const id=key(proof);
      check(!changes.has(id));
      const next=refreshRow(saved.get(id),joined.get(id),proof,review.activeAt,activeSha256);
      // Use the same acceptance, content, timing and eligibility gates as live ranking.
      check(!campaignBlockers(next,now,products.get(next.asin)).length);
      changes.set(id,next);
    }
  }
  const rows=[...new Set([...saved.keys(),...joined.keys(),...offers.keys()])].sort().map(id=>{
    const prior=saved.get(id),row=changes.get(id)??prior,activeOffer=joined.get(id);
    const accepted=row?.enrollment==='accepted';
    const offer=activeOffer??(accepted?undefined:offers.get(id));
    const {asin,campaignId}=row??offer;
    const productUrl=products.get(asin);
    const blockers=row?campaignBlockers(row,now,productUrl):['no_saved_website_proof'];
    let action=activeOffer?'verify_acceptance':offer?'review_offer':'check_history';
    if(row?.enrollment==='declined')action='declined';
    if(accepted){
      // Absence from a snapshot is not a withdrawal. Never substitute an
      // Available offer for an accepted campaign's current terms.
      if(!activeOffer)blockers.push('not_in_active_export');
      else if(!confirmsOffer(row,activeOffer,row.advertisedBonusRate))blockers.push('check_offer');
      if(blockers.includes('ended'))action='ended';
      else if(blockers.includes('check_content')||blockers.includes('submit_link'))action='review_brief';
      else if(blockers.length)action='review_saved';
      else action=changes.has(id)?'proposed_refresh':'eligible_in_feed';
    }
    return {asin,campaignId:canonicalId(campaignId),productUrl,campaignUrl:prior?.campaignUrl??null,action,blockers,
      savedEnrollment:prior?.enrollment??'unknown',
      advertisedBonus:offer?.bonus??null,ends:offer?.end??null,
      activeExport:joined.has(id),availableExport:available?offers.has(id):null,fundedAtExport:offer?.funded??null,slots:offer?.slots??null,
      savedContent:prior?.content?.state??'unknown'};
  });
  return {listed:products.size,rows,delta:readCampaignFeed({...feed,campaigns:[...changes.values()]})};
}

async function liveCatalog(){
  const response=await contentAdminFetch('/campaigns/catalog');
  if(!response.ok)throw Error('campaign_catalog_unavailable');
  return response.json();
}
async function main(){
  const {values:v}=parseArgs({options:{catalog:{type:'string'},feed:{type:'string'},active:{type:'string'},
    available:{type:'string'},review:{type:'string'},delta:{type:'boolean'}}});
  check(v.feed&&v.active&&(!v.delta||v.review));
  const catalog=v.catalog?read(v.catalog):await liveCatalog();
  const ids=catalog.map(p=>p.id);
  const active=matches(v.active,ids,'active'),available=v.available?matches(v.available,ids,'available'):null;
  const activeSha256=active.sha256;
  const result=reconcile({catalog,feed:read(v.feed),active:active.matches,available:available?.matches,activeSha256,
    review:v.review?read(v.review):null});
  const output=JSON.stringify(v.delta?result.delta:{activeRows:active.count,availableRows:available?.count??null,activeSha256,...result});
  if(v.delta)check(result.delta.campaigns.length&&Buffer.byteLength(output)<48*1024);
  console.log(output);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
