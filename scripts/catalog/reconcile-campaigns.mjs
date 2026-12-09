import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {campaignBlockers,campaignDay,campaignId as canonicalId,campaignKey as key,readCampaignFeed,WEBSITE_CAMPAIGN_SCOPE} from '../../lib/catalog/campaigns.ts';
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

// Only explicitly reviewed website terms can be carried across a new Active
// export. A saved file's timestamp is never replaced by the time we read it.
function refreshRow(row,offer,review,activeAt,activeSha256,now){
  check(row&&offer&&key(row)===key(offer)&&key(row)===key(review));
  check(iso(activeAt)&&iso(review.reviewedAt)&&iso(review.validUntil)&&review.evidence?.trim());
  const observedAt=activeAt>review.reviewedAt?activeAt:review.reviewedAt;
  check(Date.parse(observedAt)<=now&&activeAt>=row.observedAt);
  // Never resurrect a qualification superseded by a later adverse observation.
  if(review.reviewedAt<row.observedAt)check(row.websiteEligible===true&&row.sellerQualified===true
    &&row.requirementsReviewed&&row.verifiedBonusRate===review.verifiedBonusRate);
  check(row.enrollment==='accepted'&&row.enrollmentEvidence&&review.websiteEligible===true
    &&review.sellerQualified===true&&review.requirementsReviewed===true);
  check(offer.bonus>0&&offer.bonus===review.verifiedBonusRate&&offer.funded===true
    &&campaignDay(row.startsAt)===offer.start&&campaignDay(row.endsAt,true)===offer.end);
  const expiresAt=new Date(Math.min(Date.parse(review.validUntil),Date.parse(row.endsAt),Date.parse(activeAt)+86400000)).toISOString();
  check(Date.parse(expiresAt)>now);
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
    sourceEvidence:review.evidence+'; active '+activeAt+' sha256:'+activeSha256};
}

export function reconcile({catalog,feed,active,available,captures=[],review,activeSha256,now=Date.now()}){
  readCampaignFeed(feed);
  const products=new Map(catalog.map(({id,slug})=>[id,url(slug)]));
  check(products.size===catalog.length&&products.size>0);
  const saved=new Map(feed.campaigns.filter(c=>products.has(c.asin)).map(c=>[key(c),c]));
  const joined=new Map(active.map(c=>[key(c),c])),offers=new Map(available.map(c=>[key(c),c]));
  const pages=new Map();
  for(const page of captures){
    check(page.storeId===WEBSITE_CAMPAIGN_SCOPE.storeId);
    check(page.kind==='visible-campaign-links-v1'&&iso(page.observedAt)&&Date.parse(page.observedAt)<=now
      &&/^amzn1\.campaign\.[A-Z0-9]+$/.test(page.campaignId)&&!pages.has(page.campaignId)
      &&Array.isArray(page.urls)&&page.urls.every(u=>/^https:\/\/stupid\.gifts\/gifts\/[a-z0-9-]+$/.test(u)));
    pages.set(page.campaignId,page);
  }
  const changes=[];
  if(review){
    scope(review.scope);
    check(/^[a-f0-9]{64}$/.test(activeSha256)&&review.activeSha256===activeSha256);
    for(const proof of review.products){
      const id=key(proof),next=refreshRow(saved.get(id),joined.get(id),proof,review.activeAt,activeSha256,now);
      check(!campaignBlockers(next,now,products.get(next.asin)).length);
      check(!changes.some(c=>key(c)===id));
      changes.push(next);
    }
  }
  const rows=[...new Set([...saved.keys(),...joined.keys(),...offers.keys()])].sort().map(id=>{
    const prior=saved.get(id),offer=joined.get(id)??offers.get(id),{asin}=prior??offer;
    const campaignId=canonicalId((prior??offer).campaignId);
    const productUrl=products.get(asin),page=pages.get(campaignId);
    const blockers=prior?campaignBlockers(prior,now,productUrl):['no_saved_website_proof'];
    let action='check_history';
    if(offers.has(id))action='review_offer';
    if(joined.has(id))action='verify_acceptance';
    if(prior?.enrollment==='declined')action='declined';
    if(prior?.enrollment==='accepted'){
      action=blockers.length?'review_saved':'eligible_in_feed';
      if(blockers.includes('check_content')||blockers.includes('submit_link'))action='review_brief';
      if(blockers.includes('ended'))action='ended';
    }
    return {asin,campaignId,productUrl,campaignUrl:prior?.campaignUrl??null,action,blockers,
      advertisedBonus:offer?.bonus??null,ends:offer?.end??null,
      activeExport:joined.has(id),availableExport:offers.has(id),fundedAtExport:offer?.funded??null,slots:offer?.slots??null,
      savedContent:prior?.content?.state??'unknown',visibleLink:page?page.urls.includes(productUrl):null,
      capturedAt:page?.observedAt??null};
  });
  const unmatchedLinks=[];
  for(const page of pages.values()){
    const expected=new Set(rows.filter(r=>r.campaignId===page.campaignId).map(r=>r.productUrl));
    for(const link of page.urls)if(!expected.has(link))unmatchedLinks.push({campaignId:page.campaignId,link});
  }
  return {listed:products.size,rows,unmatchedLinks,delta:readCampaignFeed({...feed,campaigns:changes})};
}

async function liveCatalog(){
  const response=await contentAdminFetch('/campaigns/catalog');
  if(!response.ok)throw Error('campaign_catalog_unavailable');
  return response.json();
}
async function main(){
  const {values:v}=parseArgs({options:{catalog:{type:'string'},feed:{type:'string'},active:{type:'string'},
    available:{type:'string'},capture:{type:'string',multiple:true},review:{type:'string'},delta:{type:'boolean'}}});
  check(v.feed&&v.active&&v.available&&(!v.delta||v.review));
  const catalog=v.catalog?read(v.catalog):await liveCatalog();
  const ids=catalog.map(p=>p.id);
  const active=matches(v.active,ids,'active'),available=matches(v.available,ids,'available');
  const activeSha256=active.sha256;
  const result=reconcile({catalog,feed:read(v.feed),active:active.matches,available:available.matches,activeSha256,
    captures:v.capture?.map(read),review:v.review?read(v.review):null});
  const output=JSON.stringify(v.delta?result.delta:{activeRows:active.count,availableRows:available.count,activeSha256,...result});
  if(v.delta)check(result.delta.campaigns.length&&Buffer.byteLength(output)<48*1024);
  console.log(output);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
