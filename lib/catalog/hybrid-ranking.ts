import type { PublicCatalogProduct } from './types.ts';
import { catalogIndexTerms, catalogTermGroups } from './search-terms.ts';
import { appealPriority, usableCommissionPriority, merchandisingForProduct } from './merchandising.ts';
import type { Merchandising } from './merchandising.ts';

type RankedProduct = PublicCatalogProduct & {rankScore:number};
const normalized=(value:string)=>value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();

/** Reciprocal rank fusion, then explicit comparable-relevance/appeal tiers.
 * No category admission rules, legacy quality-score boost, or per-query model.
 * Only verified same-design groups spread; every variant stays available. */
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
  const groupsForQuery=catalogTermGroups(query),needle=normalized(query);
  const ranked=[...candidates.values()].map(entry=>{
    const title=normalized(entry.product.title);
    const names=new Set(catalogIndexTerms(title));
    const words=new Set([...names,...catalogIndexTerms(entry.product.description)]);
    const exact=title===needle || groupsForQuery.length>1&&(' '+title+' ').includes(' '+needle+' ');
    const literal=groupsForQuery.every(([term])=>words.has(term));
    const related=groupsForQuery.every(group=>group.some(term=>words.has(term)));
    const titleMatches=groupsForQuery.filter(group=>group.some(term=>names.has(term))).length;
    // Keep full literal coverage ahead of synonyms, and synonyms ahead of
    // partial matches. Appeal and economics can only break ties within a tier.
    const relevance=exact?100:literal?40:related?30:titleMatches*2>=groupsForQuery.length?20:10;
    const signal=merchandisingForProduct(entry.product,merchandising);
    return{...entry,exact,relevance,appeal:appealPriority(signal?.appeal),
      commission:usableCommissionPriority(signal,now),group:signal?.variantGroup};
  }).sort((a,b)=>b.relevance-a.relevance || b.appeal-a.appeal || b.commission-a.commission
    || b.rrf-a.rrf || Number(b.hasSemantic)-Number(a.hasSemantic)
    || a.lexicalRank-b.lexicalRank || a.product.id.localeCompare(b.product.id));
  const groups=new Set<string>(),first:typeof ranked=[],deferred:typeof ranked=[];
  for(const entry of ranked){
    if(!entry.exact&&entry.group&&groups.has(entry.group))deferred.push(entry);
    else{first.push(entry);if(entry.group)groups.add(entry.group);}
  }
  return [...first,...deferred].map(({product,rrf})=>({...product,rankScore:rrf}));
}
