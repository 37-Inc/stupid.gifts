import type {CatalogD1} from '../../lib/catalog/storage/d1.ts';
import type {RuntimePageProps} from '../../static-site/runtime/App.tsx';
import {guides} from '../../static-site/lib/guides.ts';
import {validatePublicCatalogProduct} from '../../lib/catalog/snapshot.ts';
import {runtimeDigest} from '../../lib/catalog/runtime-catalog.ts';

export interface DetailHint {
  ids:string[]; guides:string[]; digest:string; indexable:boolean; og?:string;
  initialPhotoIndex?:RuntimePageProps['initialPhotoIndex'];
}
// Bump for incompatible decisions or row shapes. The selector label is optional:
// both old and new readers validate the same resolved products, IDs and expiry.
export const DETAIL_PLAN_FORMAT='detail-v1';
export type DetailCommon=Pick<RuntimePageProps,'version'|'poolSize'|'photoIndex'>;
// Keep SQLite's JSON traversal bounded without indexing a row for every URL.
export const BUCKETS=32;
export function detailBucket(slug:string){
  let n=0;
  for(const char of slug)n=(31*n+char.charCodeAt(0))%BUCKETS;
  return n;
}

const detailQuery=`WITH route AS MATERIALIZED (
  SELECT p.catalog_revision,d.common_json,d.valid_before,json_extract(d.routes_json,?) hint
  FROM catalog_runtime_head h JOIN catalog_runtime_publications p USING(release_id)
  JOIN catalog_projection_receipts c ON c.catalog_revision=p.catalog_revision AND c.snapshot_sha256=p.public_snapshot_sha256
  JOIN catalog_detail_plan d ON d.version=h.version AND d.data_sha256=p.data_sha256
  WHERE h.singleton=1 AND h.enabled=1 AND json_extract(d.common_json,'$.format')=? AND d.bucket=? AND d.valid_before>?
) SELECT r.catalog_revision,CASE WHEN i.key=0 THEN r.common_json END common_json,r.valid_before,r.hint,v.public_display_json
  FROM route r CROSS JOIN json_each(r.hint,'$.ids') i
  CROSS JOIN catalog_public_products v
  WHERE v.catalog_revision=r.catalog_revision AND v.public_id=i.value AND v.eligible_until IS NULL
  ORDER BY i.key`;

type DetailRow={catalog_revision:string;common_json:string;valid_before:number;hint:string;public_display_json:string};

export async function readDetailPlan(db:CatalogD1,slug:string,now:()=>number){
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>200)return;
  const {results}=await db.prepare(detailQuery).bind('$."'+slug+'"',DETAIL_PLAN_FORMAT,detailBucket(slug),now()).all<DetailRow>();
  const first=results[0];
  if(!first||results.length>4)return;
  const hint:DetailHint=JSON.parse(first.hint);
  const {version,poolSize,photoIndex,selector}:DetailCommon&{selector?:string}=JSON.parse(first.common_json);
  const rows=results.map(r=>validatePublicCatalogProduct(JSON.parse(r.public_display_json),new Date(now())));
  if(rows[0].slug!==slug||hint.ids.length!==rows.length||rows.some((p,i)=>p.publicId!==hint.ids[i]||p.eligibleUntil!==null)
    ||await runtimeDigest(JSON.stringify(rows))!==hint.digest||first.valid_before<=now())return;
  const [product,...related]=rows;
  const links=guides.filter(g=>hint.guides.includes(g.slug)).map(({slug,title})=>({slug,title}));
  if(links.length!==hint.guides.length)return;
  const props:RuntimePageProps={kind:'product',products:[product],cards:[],catalogRevision:first.catalog_revision,
    version,poolSize,photoIndex:hint.initialPhotoIndex?photoIndex:null,next:null,action:'/',guides:links,analytics:false,
    disclosures:{},photoSlots:Object.keys(hint.initialPhotoIndex?.products??{}),eligibleUntil:null,related,
    initialPhotoIndex:hint.initialPhotoIndex};
  return {props,indexable:hint.indexable,og:hint.og,until:first.valid_before,
    selector:selector==='blended'||selector==='local'?selector:'legacy'};
}
