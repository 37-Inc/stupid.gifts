import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {campaignBlockers,campaignDay,campaignId as canonicalId,campaignKey as key,readCampaignFeed,CAMPAIGN_REVIEW_MS,WEBSITE_CAMPAIGN_SCOPE} from '../../lib/catalog/campaigns.ts';
import {contentAdminFetch} from '../ops/content-admin-client.mjs';

const read=file=>JSON.parse(readFileSync(file,'utf8'));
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
const upcoming=(row,blockers)=>blockers.length===1&&blockers[0]==='not_started'&&row.startsAt<row.expiresAt;

// Only explicitly reviewed website terms can be carried across a new Active
// export. A saved file's timestamp is never replaced by the time we read it.
function refreshRow(row,offer,review,activeAt,activeSha256){
  check(row&&iso(review.reviewedAt)&&iso(review.validUntil)&&review.evidence?.trim());
  const observedAt=activeAt>review.reviewedAt?activeAt:review.reviewedAt;
  check(activeAt>=row.observedAt);
  // Amazon can serve the identical report under a new download time.
  const digest=' sha256:'+activeSha256,stamp='; active '+activeAt+digest;
  if(row.sourceEvidence.endsWith(digest))check(row.sourceEvidence.endsWith(stamp));
  check(review.requirementsReviewed===true);
  const next={...row};
  delete next.matchedSeller;
  let deadline=Date.parse(review.validUntil);
  if(review.matchedSeller!==undefined){
    // An estimate cannot overturn negative terms or manufacture a verified rate.
    check(review.verifiedBonusRate==null&&review.websiteEligible!==false&&review.sellerQualified!==false);
    check(row.websiteEligible!==false&&row.sellerQualified!==false&&row.verifiedBonusRate!==0&&row.verifiedTotalRate!==0);
    check(confirmsOffer(row,offer,row.advertisedBonusRate));
    if(review.reviewedAt<row.observedAt)check(row.requirementsReviewed&&row.matchedSeller===review.matchedSeller);
    next.matchedSeller=review.matchedSeller;
    next.websiteEligible=review.websiteEligible??row.websiteEligible;
    next.sellerQualified=null;
    next.verifiedBonusRate=null;
    deadline=Math.min(deadline,Date.parse(review.reviewedAt)+CAMPAIGN_REVIEW_MS);
  }else{
    check(review.websiteEligible===true&&review.sellerQualified===true&&confirmsOffer(row,offer,review.verifiedBonusRate));
    if(review.reviewedAt<row.observedAt)check(row.websiteEligible===true&&row.sellerQualified===true
      &&row.requirementsReviewed&&row.verifiedBonusRate===review.verifiedBonusRate);
    next.websiteEligible=true;
    next.sellerQualified=true;
    next.verifiedBonusRate=offer.bonus;
  }
  const expiresAt=new Date(Math.min(deadline,Date.parse(row.endsAt),Date.parse(activeAt)+CAMPAIGN_REVIEW_MS)).toISOString();
  // Affiliate+ normally makes sharing a content URL optional. Record that
  // once when checking the brief; never erase a receipt or an explicit duty.
  if(review.linkRequired===true)check(row.content?.state==='submitted');
  if(review.linkRequired===false&&(!row.content||row.content.state==='unknown')){
    check(!row.content||review.reviewedAt>=row.content.observedAt);
    next.content={state:'not_required',url:null,observedAt:review.reviewedAt,evidence:review.evidence};
  }
  return {...next,observedAt,expiresAt,advertisedBonusRate:offer.bonus,
    verifiedTotalRate:null,requirementsReviewed:true,funded:true,
    sourceEvidence:review.evidence+stamp};
}

export function reconcile({catalog,feed,active,available,review,activeSha256,now=Date.now()}){
  readCampaignFeed(feed);
  const products=new Map(catalog.map(({id,slug})=>[id,url(slug)]));
  check(products.size===catalog.length&&products.size>0);
  const saved=new Map(feed.campaigns.filter(c=>products.has(c.asin)).map(c=>[key(c),c]));
  const joined=new Map((active??[]).map(c=>[key(c),c])),offers=new Map((available??[]).map(c=>[key(c),c]));
  const changes=new Map();
  if(review){
    scope(review.scope);
    check(iso(review.activeAt)&&/^[a-f0-9]{64}$/.test(activeSha256)&&review.activeSha256===activeSha256);
    for(const proof of review.products){
      const id=key(proof);
      check(!changes.has(id));
      const next=refreshRow(saved.get(id),joined.get(id),proof,review.activeAt,activeSha256);
      // Use the same acceptance, content, timing and eligibility gates as live ranking.
      const blockers=campaignBlockers(next,now,products.get(next.asin));
      check(!blockers.length||upcoming(next,blockers));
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
      if(!activeOffer)blockers.push(active?'not_in_active_export':'active_unchecked');
      else if(!confirmsOffer(row,activeOffer,row.advertisedBonusRate))blockers.push('check_offer');
      if(blockers.includes('ended'))action='ended';
      else if(upcoming(row,blockers))action='upcoming';
      else if(blockers.includes('check_content')||blockers.includes('submit_link'))action='review_brief';
      else if(blockers.length)action='review_saved';
      else action=changes.has(id)?'proposed_refresh':'eligible_in_feed';
    }
    return {asin,campaignId:canonicalId(campaignId),productUrl,campaignUrl:prior?.campaignUrl??null,action,blockers,
      savedEnrollment:prior?.enrollment??'unknown',
      advertisedBonus:offer?.bonus??null,ends:offer?.end??null,
      activeExport:active?joined.has(id):null,availableExport:available?offers.has(id):null,fundedAtExport:offer?.funded??null,slots:offer?.slots??null,
      savedContent:prior?.content?.state??'unknown'};
  });
  return {listed:products.size,rows,delta:readCampaignFeed({...feed,campaigns:[...changes.values()]})};
}

// Keep one click count per gift, including gifts with no campaign or listing.
export function campaignPriorities({clicks,catalog,feed,active,available,now=Date.now()}){
  const {rows}=reconcile({catalog,feed,active,available,now});
  const listings=new Map(catalog.map(p=>[p.id,p.slug]));
  const campaigns=Map.groupBy(rows,row=>row.asin);
  check(Array.isArray(clicks)&&new Set(clicks.map(c=>c.asin)).size===clicks.length);
  return clicks.map(({asin,clicks})=>{
    check(typeof asin==='string'&&/^[A-Z0-9]{10}$/.test(asin)&&Number.isSafeInteger(clicks)&&clicks>=0);
    const slug=listings.get(asin);
    const matches=campaigns.get(asin)??[];
    const action=!slug?'check_listing':matches.length?'review_campaigns':
      available?'no_available_match':'check_available_offers';
    return {asin,clicks,slug:slug??null,action,campaigns:matches};
  }).sort((a,b)=>b.clicks-a.clicks||a.asin.localeCompare(b.asin));
}

async function liveCatalog(){
  const response=await contentAdminFetch('/campaigns/catalog');
  if(!response.ok)throw Error('campaign_catalog_unavailable');
  return response.json();
}
async function main(){
  const {values:v}=parseArgs({options:{catalog:{type:'string'},feed:{type:'string'},active:{type:'string'},
    clicks:{type:'string'},available:{type:'string'},review:{type:'string'},delta:{type:'boolean'}}});
  if(v.clicks!==undefined)check(v.clicks&&v.catalog&&v.feed&&!v.review&&!v.delta);
  else check(v.feed&&v.active&&(!v.delta||v.review));
  const catalog=v.catalog?read(v.catalog):await liveCatalog();
  const ids=catalog.map(p=>p.id);
  const active=v.active?matches(v.active,ids,'active'):null,available=v.available?matches(v.available,ids,'available'):null;
  if(v.clicks){
    const priorities=campaignPriorities({clicks:read(v.clicks),catalog,feed:read(v.feed),
      active:active?.matches,available:available?.matches});
    console.log(JSON.stringify({activeRows:active?.count??null,availableRows:available?.count??null,priorities}));
    return;
  }
  const activeSha256=active.sha256;
  const result=reconcile({catalog,feed:read(v.feed),active:active.matches,available:available?.matches,activeSha256,
    review:v.review?read(v.review):null});
  const output=JSON.stringify(v.delta?result.delta:{activeRows:active.count,availableRows:available?.count??null,activeSha256,...result});
  if(v.delta)check(result.delta.campaigns.length&&Buffer.byteLength(output)<48*1024);
  console.log(output);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
