import {BUCKETS,DETAIL_PLAN_FORMAT,detailBucket,type DetailHint} from '../../../workers/site/detail-plan.ts';
import {prepare,page,pageOg} from '../../../workers/site/runtime-site.tsx';
import {currentCollections,type RuntimeCatalogView} from '../../../workers/site/runtime-data.ts';
import {runtimeDigest,type RuntimeCatalogData} from '../../../lib/catalog/runtime-catalog.ts';
import type {CatalogSnapshot} from '../../../lib/catalog/types.ts';
import {runtimePresentation} from '../../../lib/catalog/runtime-presentation.ts';
import {mutationAssertion,type MutationOwner} from '../../../lib/catalog/mutation-fence.ts';
import {catalogDeadline} from '../../../lib/catalog/display.ts';
import {readRelatedCandidates,relatedKey} from '../../../workers/site/related-candidates.ts';
import type {RelatedCandidates} from '../../../static-site/lib/related-gifts.ts';
import type {CatalogObjectStore} from '../r2-object-store.ts';
import type {CatalogD1} from '../../../lib/catalog/storage/d1.ts';

// Only the existing publisher stages these disposable hints. Every slot is
// bound to the *next* head. A competing staff edit increments that version,
// which invalidates the plan instead of hiding the edit.
export async function stageDetailPlan(db:CatalogD1,owner:MutationOwner,data:RuntimeCatalogData,
  dataSha256:string,snapshotSha256:string,snapshot:CatalogSnapshot,at:number,store:CatalogObjectStore){
  const current=(await db.prepare('SELECT version FROM catalog_runtime_head WHERE singleton=1 AND enabled=1').all<{version:number}>()).results[0];
  if(!current)return;
  const head={releaseId:data.releaseId,catalogRevision:snapshot.catalogRevision,version:current.version+1,dataSha256,snapshotSha256};
  const collections=await currentCollections(db);
  const pageData={...data,snapshot:runtimePresentation(snapshot,collections).snapshot};
  const candidates=await readRelatedCandidates(async()=>(await store.get(relatedKey))?.bytes);
  const statements=await detailPlanStatements(db,{data:pageData,head,collections},at,candidates);
  for(let i=0;i<statements.length;i+=4)
    await db.batch([mutationAssertion(db,owner,['writing']),...statements.slice(i,i+4)]);
}

// Materialize only routing decisions. Copy, URLs and photo bodies stay in the
// existing public projection and rights-bound assets. Never extend a deadline.
export async function detailPlanStatements(db:CatalogD1,view:RuntimeCatalogView,at:number,candidates?:RelatedCandidates){
  const {head,data}=view;
  if(Object.keys(data.disclosures??{}).length)return [];
  const now=()=>at,prepared=await prepare(view,{releaseId:head.releaseId,codeSha:data.sourceCodeSha},now);
  let until=Number.MAX_SAFE_INTEGER;
  for(const ref of data.overlays)if(Date.parse(ref.expiresAt)>at)until=Math.min(until,Date.parse(ref.expiresAt));
  const buckets=Array.from({length:BUCKETS},()=>Object.create(null) as Record<string,DetailHint>);
  for(const product of prepared.products){
    const {props,indexable}=page('/gifts/'+product.slug,view,prepared,now,candidates);
    if(props.kind!=='product'||props.eligibleUntil!==null)continue;
    const rows=[product,...props.related??[]];
    if(rows.some(p=>view.collections['/products/'+p.publicId]))continue;
    const og=await pageOg(view,props,at);
    if(og)until=Math.min(until,catalogDeadline(data.assets[og].eligibleUntil));
    buckets[detailBucket(product.slug)][product.slug]={
      ids:rows.map(p=>p.publicId),guides:props.guides.map(g=>g.slug),indexable,og,
      initialPhotoIndex:props.initialPhotoIndex,digest:await runtimeDigest(JSON.stringify(rows)),
    };
  }
  const header=JSON.stringify({format:DETAIL_PLAN_FORMAT,selector:candidates?'blended':'local',...prepared.common});
  // Respect the existing 512 KiB REST payload bound including escaping.
  if(buckets.some(routes=>Buffer.byteLength(JSON.stringify([JSON.stringify(routes),header]))>100*1024))return [];
  return buckets.map((routes,bucket)=>db.prepare(`INSERT INTO catalog_detail_plan
    (bucket,version,data_sha256,code_sha,valid_before,common_json,routes_json) VALUES(?,?,?,?,?,?,?)
    ON CONFLICT(bucket) DO UPDATE SET version=excluded.version,data_sha256=excluded.data_sha256,
      code_sha=excluded.code_sha,valid_before=excluded.valid_before,
      common_json=excluded.common_json,routes_json=excluded.routes_json`)
    .bind(bucket,head.version,head.dataSha256,data.sourceCodeSha,until,header,JSON.stringify(routes)));
}
