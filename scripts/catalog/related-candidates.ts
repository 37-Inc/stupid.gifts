import {DERIVED_SEARCH_PROFILE,semanticEntryFromMetadata,semanticVectorIdentity} from '../../lib/catalog/semantic-profile.ts';
import {nativeVectorDigest} from './immutable-native-vector.ts';
import type {DerivedVector} from './sync-semantic-delta.ts';

// Offline only: take one already verified serving vector per current public gift.
// Persist just public IDs and similarity scores. No vectors, titles or supplier data.
export async function buildRelatedCandidates(rows:readonly DerivedVector[],current:ReadonlyMap<string,string>){
  const sorted=[...rows].sort((a,b)=>a.metadata.publicId.localeCompare(b.metadata.publicId));
  const ids=sorted.map(r=>r.metadata.publicId);
  if(!ids.length||new Set(ids).size!==ids.length)throw Error('related_duplicate_or_empty');
  const vectors=await Promise.all(sorted.map(async ({id,metadata,values})=>{
    const binding=semanticEntryFromMetadata(id,metadata,current.get(metadata.publicId)??'');
    if(!binding||values.length!==DERIVED_SEARCH_PROFILE.dimensions||values.some(v=>!Number.isFinite(v))
      ||Math.abs(Math.hypot(...values)-1)>1e-5||nativeVectorDigest(values)!==metadata.derivedNativeSha256
      ||await semanticVectorIdentity(binding)!==id)throw Error('related_vector_invalid');
    return Float32Array.from(values);
  }));
  const neighbors=ids.map(()=>[] as [number,number][]);
  // Each dot product supplies both directions. Exclude the diagonal and weak pairs.
  for(let i=0;i<ids.length;i++)for(let j=0;j<i;j++){
    const a=vectors[i],b=vectors[j];
    let score=0;
    for(let k=0;k<a.length;k++)score+=a[k]*b[k];
    if(score<=0.42)continue;
    neighbors[i].push([j,score]);neighbors[j].push([i,score]);
  }
  return {ids,neighbors:neighbors.map(matches=>matches.sort((a,b)=>b[1]-a[1]||a[0]-b[0])
    .slice(0,6).map(([index,score])=>[index,Math.round(score*1000)] as const))};
}
