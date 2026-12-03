import {validManualListing} from '../../lib/catalog/manual-admission.ts';
import {productPhotoPath,readProductPhoto} from '../../lib/catalog/product-photos.ts';
import {editorialSourceHash} from '../ops/catalog-editorial-core.mjs';

// Substitute only the input to staff preparation. The normal journal, source
// fence, embedding proof, writer and publication still own the actual addition.
export function manualAdmission({payload,requestId,createdAt},tag,evidence,embed){
  const {asin:id,manual,photo}=payload;
  if(!validManualListing(id,manual,Date.parse(createdAt))||!readProductPhoto(photo))throw Error('invalid_manual_admission');
  const {title,description,listingUrl,inStockAt}=manual;
  const reference='staff-admission/'+requestId;
  const imageUrl=productPhotoPath(id,photo),affiliateUrl=listingUrl+'?tag='+tag;
  const owned=value=>({basis:'owned',reference,value});
  const persistent={title:owned(title),description:owned(description),affiliateUrl:owned(affiliateUrl),
    imageUrl:{basis:'licensed',reference,value:imageUrl}};
  // A staff pass earns the existing minimum reviewed scores, no merchandising
  // bonus. Zero is the catalog's unknown-price sentinel, never a public offer.
  const product={id,source:'amazon',title,imageUrl,affiliateUrl,wittyDescription:description,
    price:0,currency:'USD',humorTags:[],isActive:true,availabilityStatus:'IN_STOCK',
    sourceFacts:{title,description},editorialStatus:'short_ready',qualityScore:0.55,editorialQualityScore:0.8};
  const sourceFactsHash=editorialSourceHash(product);
  product.editorialSourceHash=sourceFactsHash;
  return {
    evidence:{...evidence,intent(method,args){
      const intent=evidence.intent(method,args);
      if(method!=='upsertProduct'||args[0].id!==id||args[1]!==sourceFactsHash||!intent.embeddingById?.[id])
        throw Error('manual_admission_proof_missing');
      return {...intent,rightsById:{[id]:{...persistent,persistent}},
        verificationById:{[id]:{reference,observedAt:inStockAt,sourceFactsHash}}};
    }},
    async execute(options,_seed,telemetry,store,proof){
      if((await store.getActiveCatalogIdentities()).some(p=>p.id===id))return {inserted:0};
      const vectors=await embed([product],telemetry,proof,options.editorialStages);
      await store.upsertProduct({...product,embedding:vectors.get(id)},sourceFactsHash);
      return {inserted:1,embeddedCandidates:1};
    },
  };
}
