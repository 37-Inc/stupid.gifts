import type { PublicCatalogProduct } from './types.ts';
import { catalogIndexTerms, catalogQuery, fanAlias, YOUTH } from './search-terms.ts';
import { appealPriority, usableCommissionPriority, merchandisingForProduct } from './merchandising.ts';
import type { Merchandising } from './merchandising.ts';

type RankedProduct = PublicCatalogProduct & {rankScore:number};
const normalized=(value:string)=>value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const DRINK = /\b(?:alcohol|liquor|wine|beer|whisk(?:e)?y|vodka|tequila|cocktails?|shot glass|drinking game)\b/;
const ADULT = /\b(?:adults? only|for adults|not for kids|nsfw|retire(?:d|ment)|over the hill|old age|profanity|swear(?:ing)?|fuck\w*|shit\w*|sex(?:ual|y)?|bikini|lingerie)\b/;

function childFit(product: RankedProduct, requestedAge?: number) {
  const copy = product.title + ' ' + product.description;
  const text = normalized(copy);
  if (DRINK.test(text) || ADULT.test(text)) return -1;
  const ages = copy.match(/\bages?\s+(\d{1,2})(?:\s*[-–—]\s*(\d{1,2})|\+)/i);
  if (ages) {
    const min = Number(ages[1]), max = Number(ages[2] ?? Infinity);
    if (min >= 18 || requestedAge !== undefined && (requestedAge < min || requestedAge > max)) return -1;
  }
  if (requestedAge !== undefined && requestedAge < 13 && /\bfor teens?\b/.test(text)) return -1;
  const birthday = text.match(/\b(\d{1,2})(?:st|nd|rd|th) birthday\b/);
  if (!birthday) return Number(!!ages || YOUTH.test(text));
  const age = Number(birthday[1]);
  if (age >= 18 || requestedAge !== undefined && age !== requestedAge) return -1;
  return requestedAge === age ? 2 : 1;
}

/** Fuse both lanes before applying recipient fit and comparable-relevance tiers.
 * Only verified same-design groups spread. */
export function rankHybridResults<T extends RankedProduct>(query:string,lexical:readonly T[],semantic:readonly T[],
  merchandising:Merchandising={},now=Date.now()):T[]{
  const candidates=new Map<string,{product:T;rrf:number;lexicalRank:number;hasSemantic:boolean}>();
  for(const [list,lane] of [[lexical,'lexical'],[semantic,'semantic']] as const){
    const seen=new Set<string>();
    list.forEach((product,index)=>{
      if(seen.has(product.id))return;seen.add(product.id);
      const entry=candidates.get(product.id)??{product,rrf:0,lexicalRank:Infinity,hasSemantic:false};
      entry.rrf+=1/(60+index+1);
      if(lane==='lexical')entry.lexicalRank=index;
      else {entry.product=product;entry.hasSemantic=true;}
      candidates.set(product.id,entry);
    });
  }
  const {child, age, groups: groupsForQuery, interests: topics} = catalogQuery(query);
  const needle = normalized(query);
  const aliases = new Map(groupsForQuery.map(group => [group, fanAlias(group[0])]));
  const ranked=[...candidates.values()].map(entry=>{
    const audience = child ? childFit(entry.product, age) : 0;
    if (audience < 0) return null;
    const title=normalized(entry.product.title);
    const names=new Set(catalogIndexTerms(title));
    const words=new Set([...names,...catalogIndexTerms(entry.product.description)]);
    const exact=title===needle || groupsForQuery.length>1&&(' '+title+' ').includes(' '+needle+' ');
    const literal=groupsForQuery.every(([term])=>words.has(term));
    const covers = (group: string[]) => group.some(term => words.has(term))
      || (Number.isFinite(entry.lexicalRank) && aliases.get(group)?.matches(entry.product));
    const related = groupsForQuery.every(covers);
    const titleMatches=groupsForQuery.filter(group=>group.some(term=>names.has(term))).length;
    // Keep full literal coverage ahead of synonyms, and synonyms ahead of
    // partial matches. Appeal and economics can only break ties within a tier.
    const relevance = literal ? 40 : related ? 30 : titleMatches * 2 >= groupsForQuery.length ? 20 : 10;
    const signal=merchandisingForProduct(entry.product,merchandising);
    // A specific interest beats matching only the occasion or recipient.
    const interests = topics.filter(covers).length;
    return{...entry,exact,relevance,interests,audience,appeal:appealPriority(signal?.appeal),
      commission:usableCommissionPriority(signal,now),group:signal?.variantGroup};
  }).filter(entry=>entry!==null).sort((a,b)=>Number(b.exact)-Number(a.exact)
    || b.interests-a.interests || b.audience-a.audience
    || b.relevance-a.relevance || b.appeal-a.appeal || b.commission-a.commission
    || b.rrf-a.rrf || Number(b.hasSemantic)-Number(a.hasSemantic)
    || a.lexicalRank-b.lexicalRank || a.product.id.localeCompare(b.product.id));
  const groups=new Set<string>(),first:typeof ranked=[],deferred:typeof ranked=[];
  for(const entry of ranked){
    if(!entry.exact&&entry.group&&groups.has(entry.group))deferred.push(entry);
    else{first.push(entry);if(entry.group)groups.add(entry.group);}
  }
  return [...first,...deferred].map(({product,rrf})=>({...product,rankScore:rrf}));
}
