import { execFileSync } from 'node:child_process';
import path from 'node:path';
import {CATALOG_SCOPE} from '../catalog/catalog-scope.mjs';
import { fileURLToPath } from 'node:url';

/** Fixed SELECT only: topics and ratios, never per-search IDs or visitor records. */
export function searchDemandReportSql(days = 7) {
  if (!Number.isInteger(days) || days < 1 || days > 30) throw new Error('days must be 1..30');
  return `SELECT topic, COUNT(*) AS observations,
    SUM(outcome='results') AS completed_searches,
    SUM(outcome='unavailable') AS unavailable_searches,
    SUM(outcome='results' AND result_count=0) AS zero_result_searches,
    SUM(outcome='results' AND result_count BETWEEN 1 AND 3) AS sparse_searches,
    ROUND(100.0*SUM(outcome='results' AND result_count=0)/NULLIF(SUM(outcome='results'),0),1) AS zero_result_rate_pct,
    ROUND(100.0*SUM(outcome='results' AND result_count BETWEEN 1 AND 3)/NULLIF(SUM(outcome='results'),0),1) AS sparse_result_rate_pct,
    ROUND(AVG(result_count),2) AS average_results_shown,
    SUM(selected_rank IS NOT NULL) AS searches_with_selection,
    ROUND(100.0*SUM(selected_rank IS NOT NULL)/NULLIF(SUM(outcome='results' AND result_count>0),0),1) AS selection_rate_pct,
    ROUND(AVG(selected_rank),2) AS average_selected_rank, MAX(day) AS latest_utc_day
    FROM search_demand
    WHERE expires_at>unixepoch() AND day>=date('now','-${days - 1} days')
    GROUP BY topic ORDER BY observations DESC,topic LIMIT 50`;
}

export function searchDemandCommand(days,local=false){
  const sql=searchDemandReportSql(days);
  // A separate fixture identity and --local prevent local tests querying production.
  const target=local?['raw','00000000-0000-4000-8000-000000000001','--local','--persist-to','.cloudflare/state']:['query',CATALOG_SCOPE.databaseId];
  return ['d1',...target,'--sql',sql];
}

export function reportRows(output){
  const batches=JSON.parse(output);
  if(!Array.isArray(batches)||batches.length!==1||!batches[0].success)throw Error('search_report_failed');
  const [batch]=batches;
  if(Array.isArray(batch.results))return batches;
  const {columns,rows}=batch.results;
  return [{...batch,results:rows.map(row=>Object.fromEntries(columns.map((name,i)=>[name,row[i]])))}];
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let days = 7, local = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--local') local = true;
    else if (args[i] === '--days' && /^\d+$/.test(args[i + 1] ?? '')) days = Number(args[++i]);
    else throw new Error('Usage: npm run searches:report -- [--days 1..30] [--local]');
  }
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const result = execFileSync(process.execPath,[path.join(root,'node_modules/cf/bin/cf'),...searchDemandCommand(days,local)],{
    cwd:root,encoding:'utf8',timeout:60_000,
    env:{PATH:process.env.PATH,HOME:process.env.HOME,CI:'true',CLOUDFLARE_ACCOUNT_ID:CATALOG_SCOPE.accountId},
  });
  console.log(JSON.stringify(reportRows(result),null,2));
}
