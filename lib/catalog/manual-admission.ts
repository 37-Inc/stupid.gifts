import {validDisplayTitle} from './merchandising.ts';

// The editor verifies this exact US listing and supplies original copy and a
// durable photo grant. Never accept caller-selected tags, scores or bucket keys.
export function validManualListing(asin:string,value:unknown,at?:number):boolean{
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const v=value as Record<string,unknown>;
  if(Object.keys(v).sort().join(',')!=='description,inStockAt,listingUrl,photoPermission,photoSource,title'
    ||v.listingUrl!=='https://www.amazon.com/dp/'+asin||!validDisplayTitle(v.title)
    ||!validDisplayTitle(v.description)||v.description.length>220
    ||[v.photoSource,v.photoPermission].some(note=>typeof note!=='string'||!note.trim()||note.length>500)
    ||typeof v.inStockAt!=='string')return false;
  const words=v.description.split(/\s+/).length,observed=Date.parse(v.inStockAt);
  const timestamp=v.inStockAt.length===20?v.inStockAt.replace(/Z$/,'.000Z'):v.inStockAt;
  return words>=6&&words<=35&&Number.isFinite(observed)
    &&new Date(observed).toISOString()===timestamp
    &&(at===undefined||observed<=at&&at-observed<86400000);
}
