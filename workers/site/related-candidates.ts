import {runtimeDigest} from '../../lib/catalog/runtime-catalog.ts';
import type {RelatedCandidates} from '../../static-site/lib/related-gifts.ts';

// An optional, immutable similarity input, not a catalog. Both renderers
// resolve these public IDs against the same current listing rules.
export const relatedDigest='8d52fa5ff797a2d17ed697625ef3a8f4915c50defa602d4244440ac2b1272f0a';
export const relatedKey='public-related/'+relatedDigest+'.json';

export async function readRelatedCandidates(read:()=>Promise<Uint8Array|undefined>):Promise<RelatedCandidates|undefined>{
  try{
    const bytes=await read();
    if(!bytes||await runtimeDigest(bytes)!==relatedDigest)return;
    const {ids,neighbors}:{ids:string[];neighbors:[number,number][][]}=JSON.parse(new TextDecoder().decode(bytes));
    return new Map(ids.map((id,i)=>[id,neighbors[i].map(([j,score])=>[ids[j],score/1000] as const)]));
  }catch{return;} // Missing or unavailable hints must never prevent a publish or a page.
}
