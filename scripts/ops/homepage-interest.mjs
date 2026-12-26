import {readFileSync} from 'node:fs';
import {homedir} from 'node:os';

// Four complete Pacific weeks, newest first. Keep event counts on the operator's machine.
export function interestQueries(through){
  const end=Date.parse(through+'T00:00:00Z');
  if(!Number.isFinite(end)||new Date(end).toISOString().slice(0,10)!==through)throw Error('invalid_report_date');
  const boundary=weeks=>"toDateTime('"+new Date(end+(1-7*weeks)*86400000).toISOString().slice(0,10)+" 00:00:00','America/Los_Angeles')";
  const week='multiIf('+[1,2,3].map(n=>'timestamp >= '+boundary(n)+','+(n-1)).join(',')+',3)';
  const scope="timestamp >= "+boundary(4)+" AND timestamp < "+boundary(0)+
    " AND coalesce(properties.traffic_medium,'') != 'qa' AND startsWith(coalesce(properties.pathname,''),'/')";
  const home="properties.pathname='/' AND properties.ui_context='home_browse'";
  return [
    ["JSONExtractString(arrayJoin(JSONExtractArrayRaw(toString(properties.items))),'item_id')",home+" AND event='view_item_list'"],
    ['properties.product_id',home+" AND event='select_item'"],
    ['properties.product_id',"event='conversion_event_outbound_click'"],
  ].map(([id,where])=>'SELECT '+id+','+week+',count() FROM events WHERE '+scope+' AND '+where+' GROUP BY 1,2 LIMIT 10000');
}

// Corroborate homepage interest with retailer exits for the same gift. These
// are independent counts, never a person-level funnel or a purchase claim.
export function rankInterest([renders,picks,exits]){
  const products=new Map();
  for(const [metric,rows] of [renders,picks,exits].entries()){
    for(const [id,week,count] of rows){
      if(!/^[A-Z0-9]{10}$/.test(id))continue;
      if(!products.has(id))products.set(id,[0,0,0]);
      products.get(id)[metric]+=count*2**-week;
    }
  }
  // Balance repeated interest and selection rate (their geometric mean).
  // Add 100 neutral renders so a single click on a rarely seen card stays small.
  return [...products].flatMap(([id,[shown,selected,out]])=>shown&&selected&&out?
    [{id,score:Math.min(selected,out)/Math.sqrt(100+shown)}]:[])
    .sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,10).map(p=>p.id);
}

export async function readInterest(through){
  const queries=interestQueries(through);
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'}).format(new Date());
  if(through>=today)throw Error('homepage_interest_incomplete_day');
  const {token}=JSON.parse(readFileSync(homedir()+'/.posthog/credentials.json','utf8'));
  const read=async(path,options)=>{
    const res=await fetch('https://us.posthog.com/api/projects/550427/'+path,{
      ...options,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},redirect:'error'});
    if(!res.ok)throw Error('homepage_interest_read_failed');
    return res.json();
  };
  if((await read('')).id!==550427)throw Error('homepage_interest_wrong_project');
  const reports=await Promise.all(queries.map(async query=>{
    const result=await read('query/',{method:'POST',body:JSON.stringify({query:{kind:'HogQLQuery',query}})});
    if(!Array.isArray(result.results)||result.hasMore||result.results.length>=10000)throw Error('homepage_interest_incomplete');
    return result.results;
  }));
  return {through,ids:rankInterest(reports)};
}

if(import.meta.main)console.log(JSON.stringify(await readInterest(process.argv[2])));
