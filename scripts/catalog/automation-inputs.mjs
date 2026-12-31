import path from 'node:path';
import baseline from '../../content/catalog-merchandising.json' with {type:'json'};
import {readCampaignFeed,compileMerchandising} from '../../lib/catalog/campaigns.ts';
import {productPresentation} from '../../lib/catalog/presentation.ts';
import {resolvePublicProduct} from '../../lib/catalog/display.ts';
import {giftGuides,giftGuideFocusKeywordGroups,guideTitleMatcher} from '../../lib/gift-guide-definitions.ts';
import {searchDemandTopic} from '../../lib/search-demand.ts';
import {catalogIndexTerms,catalogSearchTerms} from '../../lib/catalog/search-terms.ts';
import {applyTitleReviews,savedTitleRepairs} from './title-repairs.mjs';

const optional=async(runtime,file,fallback)=>{
  try{return JSON.parse(await runtime.state.bytes(file));}catch(error){if(error.code==='ENOENT')return fallback;throw error;}
};

/** Optional campaign facts use current accepted product fields, not a local
 * copy of a previous build. Missing/stale account evidence means neutral money.
 * No account login, automatic enrollment or external request exists here. */
async function campaignMerchandising({runtime,db,seal,now=Date.now()}){
  try{
    const directory=path.join(runtime.care,'campaigns');
    const saved=await optional(runtime,path.join(directory,'website-feed.json'),null),campaigns=saved?readCampaignFeed(saved).campaigns:[];
    const reviews={...baseline,...await optional(runtime,path.join(directory,'product-reviews.json'),{})};
    const ids=[...new Set([...Object.keys(reviews),...campaigns.map(c=>c.asin)])],products=[];
    for(let offset=0;offset<ids.length;offset+=30){
      const rows=(await db.prepare(`SELECT public_display_json FROM catalog_public_products WHERE catalog_revision=?
        AND product_id IN (SELECT value FROM json_each(?))`).bind(seal.projectionReceipt.catalog_revision,JSON.stringify(ids.slice(offset,offset+30))).all()).results;
      for(const row of rows){const product=resolvePublicProduct(JSON.parse(row.public_display_json),now);if(product)products.push(productPresentation(product));}
    }
    return compileMerchandising(products,reviews,campaigns,now);
  }catch{return{};}
}
export async function loadAutomationMerchandising(options){
  const signals=await campaignMerchandising(options);
  try{const {state}=await savedTitleRepairs(options.runtime);
    applyTitleReviews(signals,state.reviews);
  }catch{/* Optional title metadata never gates catalog or campaign care. */}
  return signals;
}

// Use the published titles. Maintenance also covers gifts shoppers cannot see.
async function discoveryThemes(db,revision,now){
  const {results:catalog}=await db.prepare('SELECT title FROM catalog_public_products WHERE catalog_revision=? ORDER BY public_id')
    .bind(revision).all();
  const coverage=new Map();
  for(const word of Object.values(giftGuideFocusKeywordGroups).flat(2)){
    if(/^[a-z]+$/.test(word))coverage.set(word,0);
  }
  for(const product of catalog){
    const terms=new Set(catalogSearchTerms(product.title));
    for(const word of new Set(product.title.toLowerCase().match(/\b[a-z]{3,24}\b/g))){
      if(terms.has(catalogIndexTerms(word)[0]))coverage.set(word,(coverage.get(word)??0)+1);
    }
  }
  const words=[...coverage].filter(([,count])=>count<=3).map(([word])=>word);

  // Group different phrases inside D1. Require two observations and
  // fresh evidence yesterday, so one burst cannot occupy a slot all week.
  // Only indexes into our vocabulary leave D1. Never forward a shopper phrase.
  const day=new Date(now).toISOString().slice(0,10);
  const rows=await db.prepare(`WITH RECURSIVE words(id,day,term,rest) AS (
      SELECT id,day,'',topic||' ' FROM search_demand
      WHERE day>=date(?,'-7 days') AND day<? AND expires_at>?
        AND outcome='results' AND result_count<=3 AND selected_rank IS NULL
      UNION ALL
      SELECT id,day,substr(rest,1,instr(rest,' ')-1),substr(rest,instr(rest,' ')+1)
      FROM words WHERE rest!=''
    ), unmet AS (
      SELECT term,COUNT(DISTINCT day) AS days,COUNT(DISTINCT id) AS misses
      FROM words WHERE term!='' GROUP BY term HAVING misses>=2 AND MAX(day)=date(?,'-1 day')
    )
    SELECT vocabulary.key AS position FROM json_each(?) vocabulary
    JOIN unmet ON unmet.term=vocabulary.value
    ORDER BY days DESC,misses DESC,vocabulary.key LIMIT 2`)
    .bind(day,day,Math.floor(now/1000),day,JSON.stringify(words)).all();
  const topics=rows.results.map(({position})=>searchDemandTopic(`funny ${words[position]} gifts`)).filter(Boolean);
  if(topics.length===2||!catalog.length)return topics;

  // One rotating guide can use a spare slot. Count the same title matches as
  // the storefront and leave hand-picked lineups to their editors.
  const thin=giftGuides.filter(guide=>{
    if(guide.curatedProductIds)return false;
    const matches=guideTitleMatcher(guide);
    return !topics.some(matches)&&catalog.filter(p=>matches(p.title)).length<=3;
  });
  const guide=thin.length && searchDemandTopic(thin[Math.floor(now/86400000)%thin.length].title);
  if(guide&&!topics.includes(guide))topics.push(guide);
  return topics;
}

/** A finite input cohort, not an earnings forecast or a taste/acceptance gate.
 * Search hints use repeated misses and gaps in the published guides.
 * All existing/held identities are deduplicated before a new lead is fetched.
 */
export async function loadAutomationDiscoveryInputs({runtime,db,revision,now=Date.now()}){
  let leads=[];try{leads=await optional(runtime,path.join(runtime.care,'campaigns/research-leads.json'),[]);}catch{/* optional */}
  const fresh=Array.isArray(leads)?leads.filter(lead=>Number.isFinite(Date.parse(lead.observedAt))
    &&Date.parse(lead.observedAt)<=now&&Date.parse(lead.observedAt)>now-7*86400000
    &&(!lead.endsAt||Number.isFinite(Date.parse(lead.endsAt))&&Date.parse(lead.endsAt)>now)):[];
  // Advertised rates only order which leads we inspect; they confer NO boost.
  const percentage=value=>{const match=String(value).match(/^(\d+(?:\.\d+)?)\s*%?$/);return match?Number(match[1]):0;};
  fresh.sort((a,b)=>percentage(b.advertisedRate)-percentage(a.advertisedRate)||String(a.campaignKey).localeCompare(String(b.campaignKey)));
  const existing=new Set(fresh.length?(await db.prepare('SELECT id FROM products').all()).results.map(p=>p.id):[]);
  const leadAsins=[...new Set(fresh.flatMap(lead=>Array.isArray(lead.discoveryAsins)?lead.discoveryAsins:lead.asins??[]))]
    .filter(id=>typeof id==='string'&&/^[A-Z0-9]{10}$/.test(id)&&!existing.has(id)).slice(0,10);
  let topics=[];
  try{if(revision)topics=await discoveryThemes(db,revision,now);}catch{/* Telemetry cannot prevent ordinary discovery. */}
  // One full theme cycle, pinned with the run so retries don't reselect from live history.
  let recentRejects=[];
  try {
    const since=new Date(now-7*86400000).toISOString().slice(0,10);
    // Discovery runs last (at most 60 judgments + 60 persistence events).
    // Keep runs outermost so SQLite seeks each indexed tail, not the entire journal.
    const rows=await db.prepare(`SELECT DISTINCT i.external_id AS id
      FROM catalog_runs r CROSS JOIN catalog_run_items i ON i.run_id=r.id
      WHERE r.started_at >= ? AND r.mode='daily' AND r.status='completed' AND r.dry_run=0
        AND i.sequence > (SELECT max(sequence)-120 FROM catalog_run_items WHERE run_id=r.id)
        AND i.decision='reject' AND json_extract(i.source_record_json,'$.stage')='editorial_admission'
      ORDER BY i.external_id LIMIT 420`).bind(since).all();
    recentRejects=rows.results.map(row=>row.id).filter(id=>typeof id==='string'&&/^[A-Z0-9]{10}$/.test(id));
  } catch { /* Optional history must not block discovery. */ }
  return{leadAsins,searchTopics:topics,...(recentRejects.length?{recentRejects}:{})};
}
