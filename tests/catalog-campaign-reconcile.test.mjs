import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {matches,reconcile} from '../scripts/catalog/reconcile-campaigns.mjs';
import {compileMerchandising,readCampaignFeed,WEBSITE_CAMPAIGN_SCOPE as scope} from '../lib/catalog/campaigns.ts';
import {rankHybridResults} from '../lib/catalog/hybrid-ranking.ts';

const asin='B000000001',campaignId='amzn1.campaign.ABC',url='https://stupid.gifts/gifts/potato';
const catalog=[{id:asin,slug:'potato',title:'Potato joke',description:'A potato.'}];
const observedAt='2026-12-01T16:00:00.000Z',activeAt='2026-12-09T16:00:00.000Z';
const saved={asin,campaignId:'ABC',campaignName:'Potato',campaignUrl:'https://affiliate-program.amazon.com/p/connect/request?campaignId='+campaignId,
  observedAt,expiresAt:'2026-12-02T16:00:00.000Z',startsAt:'2026-12-01T08:00:00.000Z',endsAt:'2027-01-01T08:00:00.000Z',
  enrollment:'accepted',enrollmentEvidence:'original',joinable:false,advertisedBonusRate:.2,verifiedTotalRate:null,
  funded:true,requirementsReviewed:true,websiteEligible:null,sellerQualified:null,sourceEvidence:'old',
  content:{state:'submitted',url,observedAt,evidence:'original-link'}};
const feed={schemaVersion:1,scope,campaigns:[saved]};
const offer={asin,campaignId,start:'2026-12-01',end:'2026-12-31',bonus:.2,funded:true};
const proof={asin,campaignId,websiteEligible:true,sellerQualified:true,requirementsReviewed:true,verifiedBonusRate:.2,
  reviewedAt:'2026-12-08T12:00:00.000Z',validUntil:'2026-12-10T10:00:00.000Z',evidence:'seller-and-terms'};
const activeSha256='a'.repeat(64);
const input={catalog,feed,active:[offer],available:[],activeSha256,now:Date.parse(activeAt)+1000};
const review={scope,activeAt,activeSha256,products:[proof]};
test('bare and prefixed IDs match; seeing another offer does not erase a receipt or trigger a rejoin',()=>{
  const result=reconcile({...input,active:[],available:[offer]});
  assert.equal(result.rows.length,1);
  assert.equal(result.rows[0].savedEnrollment,'accepted');
  assert.equal(result.rows[0].savedContent,'submitted');
  assert.equal(result.rows[0].action,'review_saved');
  assert.ok(result.rows[0].blockers.includes('not_in_active_export'));
  assert.equal(result.rows[0].fundedAtExport,null);
  assert.equal(result.rows[0].advertisedBonus,null);
  assert.deepEqual(result.delta.campaigns,[]);
});
test('bounded Active evidence preserves the receipt and changes tied search only until expiry',()=>{
  const [next]=reconcile({...input,review}).delta.campaigns;
  assert.deepEqual(next.content,saved.content);assert.equal(next.enrollmentEvidence,'original');
  assert.equal(next.expiresAt,proof.validUntil);assert.equal(next.verifiedTotalRate,null);
  const peers=[{...catalog[0],id:'B000000002',slug:'other'},catalog[0]];
  const signals=compileMerchandising(catalog,{},[next],input.now);
  const first=now=>rankHybridResults('potato',peers,peers.slice().reverse(),signals,now)[0].id;
  assert.equal(first(input.now),asin);assert.equal(first(Date.parse(next.expiresAt)),peers[0].id);
});
test('weekly review allows ten days from export, never from import or past campaign end',()=>{
  const weekly={...review,products:[{...proof,validUntil:'2027-02-01T00:00:00.000Z'}]};
  const args={...input,available:undefined,review:weekly,now:Date.parse('2026-12-18T22:00:00Z')};
  const {rows,delta}=reconcile(args);
  assert.equal(rows[0].availableExport,null);
  assert.equal(rows[0].action,'proposed_refresh');
  assert.deepEqual(rows[0].blockers,[]);
  assert.equal(feed.campaigns[0].expiresAt,saved.expiresAt);
  assert.equal(delta.campaigns[0].expiresAt,'2026-12-19T16:00:00.000Z');
  assert.throws(()=>reconcile({...args,now:Date.parse(delta.campaigns[0].expiresAt)}));
  const ending=reconcile({...args,now:Date.parse('2026-12-30T17:00:00Z'),
    review:{...weekly,activeAt:'2026-12-30T16:00:00.000Z'}});
  assert.equal(ending.delta.campaigns[0].expiresAt,saved.endsAt);
});
test('a conflicting Active snapshot flags even a still-current preference for review',()=>{
  const current={...input,feed:reconcile({...input,review}).delta};
  assert.equal(reconcile(current).rows[0].action,'eligible_in_feed');
  for(const active of [[],[{...offer,funded:false}],[{...offer,bonus:.1}]]){
    const {rows,delta}=reconcile({...current,active,available:[offer]});
    assert.equal(rows[0].action,'review_saved');
    assert.deepEqual(rows[0].blockers,[active.length?'check_offer':'not_in_active_export']);
    assert.deepEqual(delta.campaigns,[]);
  }
});
test('downloading the same Active file again cannot restart its review window',()=>{
  const first=reconcile({...input,review}).delta;
  assert.deepEqual(reconcile({...input,feed:first,review}).delta,first);
  const later='2026-12-09T17:00:00.000Z';
  assert.throws(()=>reconcile({...input,feed:first,now:Date.parse(later),review:{...review,activeAt:later}}));
});
test('reviewed ordinary Affiliate+ brief needs no submitted URL; explicit obligations and receipts survive',()=>{
  const apply=(content,linkRequired=false)=>reconcile({...input,feed:{...feed,campaigns:[{...saved,content}]},
    review:{...review,products:[{...proof,linkRequired}]}}).delta.campaigns[0];
  const next=apply(undefined);
  assert.deepEqual(next.content,{state:'not_required',url:null,observedAt:proof.reviewedAt,evidence:proof.evidence});
  assert.ok(compileMerchandising(catalog,{},[next],input.now)[asin].commissionPriority);
  assert.deepEqual(apply(saved.content).content,saved.content);
  assert.throws(()=>apply({...saved.content,state:'required',url:null}));
  assert.throws(()=>apply(undefined,true));
  assert.throws(()=>apply(next.content,true));
});
test('no refresh on stale/future exports, missing or changed terms, wrong account, variant or unreviewed obligations',()=>{
  for(const patch of [{active:[]},{activeSha256:'b'.repeat(64)},{now:Date.parse(activeAt)-1},{now:Date.parse(activeAt)+86400000},
    {review:{...review,products:[proof,proof]}},
    ...[{enrollment:'offered'},{enrollmentEvidence:null},{observedAt:'2026-12-09T16:00:01.000Z',expiresAt:proof.validUntil}]
      .map(p=>({feed:{...feed,campaigns:[{...saved,...p}]}})),
    ...[{funded:false},{asin:'B000000002'},{bonus:.25},{end:'2027-01-31'}].map(p=>({active:[{...offer,...p}]})),
    {review:{...review,scope:{...scope,storeId:'wrong'}}},{review:{...review,products:[{...proof,sellerQualified:null}]}},
    {feed:{...feed,campaigns:[{...saved,content:undefined}]}}])assert.throws(()=>reconcile({...input,review,...patch}));
});
test('reviewed storefront uses advertised bonus only for ranking, bounded by both observations',()=>{
  const match={asin,campaignId,matchedSeller:'Potato Shop',requirementsReviewed:true,
    reviewedAt:proof.reviewedAt,validUntil:saved.endsAt,evidence:'storefront check'};
  const apply=(patch={},terms={})=>reconcile({...input,feed:{...feed,campaigns:[{...saved,...patch}]},
    review:{...review,products:[{...match,...terms}]}}).delta.campaigns[0];
  const next=apply();
  assert.equal(next.expiresAt,'2026-12-18T12:00:00.000Z');
  const expiry=Date.parse(next.expiresAt);
  assert.ok(compileMerchandising(catalog,{},[next],expiry-1)[asin].commissionPriority);
  assert.deepEqual(compileMerchandising(catalog,{},[next],expiry),{});
  // The hosted reader accepts exactly ten days from observation, not a millisecond more.
  const direct={...next,observedAt:match.reviewedAt};
  readCampaignFeed({...feed,campaigns:[direct]});
  assert.throws(()=>readCampaignFeed({...feed,campaigns:[{...direct,expiresAt:new Date(expiry+1).toISOString()}]}));
  assert.equal(next.sellerQualified,null);
  assert.equal(next.verifiedBonusRate,null);
  assert.deepEqual(next.content,saved.content);
  assert.equal(compileMerchandising(catalog,{},[next],input.now)[asin].commissionPriority,1);
  for(const patch of [{websiteEligible:false},{sellerQualified:false},{funded:false},{requirementsReviewed:false},
    {advertisedBonusRate:0},{enrollment:'offered'},{content:{...saved.content,url:url+'-other'}}]){
    assert.deepEqual(compileMerchandising(catalog,{},[{...next,...patch}],input.now),{});
  }
  for(const patch of [{sellerQualified:false},{websiteEligible:false},{verifiedBonusRate:0},{verifiedTotalRate:0},
    {advertisedBonusRate:.3},{content:{...saved.content,state:'required',url:null}}])assert.throws(()=>apply(patch));
  assert.throws(()=>apply({},{matchedSeller:' '}));
  assert.throws(()=>apply({},{verifiedBonusRate:.2}));
  assert.equal(apply({content:undefined},{websiteEligible:true,linkRequired:false}).content.state,'not_required');
});
test('stage a future match without ranking it before launch or past expiry; overlapping campaigns never stack',()=>{
  const startsAt='2026-12-10T08:00:00.000Z';
  const result=reconcile({...input,feed:{...feed,campaigns:[{...saved,startsAt}]},active:[{...offer,start:'2026-12-10'}],
    review:{...review,products:[{...proof,sellerQualified:null,websiteEligible:null,matchedSeller:'Potato Shop',verifiedBonusRate:null}]}});
  assert.equal(result.rows[0].action,'upcoming');
  const [c]=result.delta.campaigns;
  const rank=at=>compileMerchandising(catalog,{},[c,{...c,campaignId:'other'}],Date.parse(at))[asin]?.commissionPriority;
  assert.equal(rank(activeAt),undefined);
  assert.equal(rank(startsAt),1);
  assert.equal(rank(c.expiresAt),undefined);
});
test('real CSV shape: exact ASIN only, quoted fields, BOM, wrong report type rejected',async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'gift-match-'));t.after(()=>rm(dir,{recursive:true,force:true}));
  const file=path.join(dir,'report.csv');
  await writeFile(file,'\ufeffASIN List,Campaign Id,Campaign Name,Campaign Start Date,Campaign End Date,Commission Rate,Budget Remaining\n"['+asin+', B000000002]",'+campaignId+',"Hello, potato",2026-12-01,2026-12-31,20%,100\n');
  assert.equal(matches(file,[asin],'active').matches[0].bonus,.2);
  assert.equal(matches(file,['B000000003'],'active').matches.length,0);
  assert.throws(()=>matches(file,[asin],'available'));
});
