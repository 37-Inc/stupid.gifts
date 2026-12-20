import {runtimeDigest} from '../../lib/catalog/runtime-catalog.ts';
import type {RelatedCandidates} from '../../static-site/lib/related-gifts.ts';
import type {RuntimeCatalogBucket,RuntimeContext} from './runtime-data.ts';

// Optional immutable hints. The current catalog alone supplies visible products.
export const relatedDigest='8d52fa5ff797a2d17ed697625ef3a8f4915c50defa602d4244440ac2b1272f0a';
export const relatedKey='public-related/'+relatedDigest+'.json';
const relatedBytes=256351;

export async function readRelatedCandidates(read:()=>Promise<Uint8Array|undefined>):Promise<RelatedCandidates|undefined>{
  try{
    const bytes=await read();
    if(bytes?.byteLength!==relatedBytes||await runtimeDigest(bytes)!==relatedDigest)return;
    const {ids,neighbors}:{ids:string[];neighbors:[number,number][][]}=JSON.parse(new TextDecoder().decode(bytes));
    return new Map(ids.map((id,i)=>[id,neighbors[i].map(([j,score])=>[ids[j],score/1000] as const)]));
  }catch{return;} // Missing or unavailable hints must never prevent a publish or a page.
}

// Only a full product render needs the object. Share one bounded read per
// isolate, back off on failure and retain only an authenticated success.
export function createRelatedReader(now:()=>number){
  let pending:ReturnType<typeof readRelatedCandidates>|undefined,retryAt=0;
  return (bucket:RuntimeCatalogBucket,ctx?:RuntimeContext)=>{
    if(!pending&&now()>=retryAt){
      let timer:ReturnType<typeof setTimeout>;
      const timeout=new Promise<undefined>(resolve=>{timer=setTimeout(()=>resolve(undefined),100);});
      const read=readRelatedCandidates(async()=>{
        const object=await bucket.get('catalog-v1/'+relatedKey);
        if(!object||object.size!==relatedBytes){void object?.body?.cancel().catch(()=>{});return;}
        return new Uint8Array(await object.arrayBuffer());
      });
      pending=Promise.race([read,timeout]).then(value=>{
        clearTimeout(timer);
        if(!value){pending=undefined;retryAt=now()+60_000;}
        return value;
      });
      // Keep the originating request alive while another render may share its read.
      ctx?.waitUntil(pending);
    }
    return pending;
  };
}
