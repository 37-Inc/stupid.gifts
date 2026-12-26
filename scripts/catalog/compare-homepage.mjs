import {readFileSync} from 'node:fs';
import {homepageOpening} from '../../lib/catalog/homepage-edition.ts';
import {eligibleHomepageBrief,validateHomepageDecision} from './catalog-editorial.mjs';
import {requireOperatorNode} from './operator-node.mjs';

// Blind review of two supplied judgments, before any live substitutions.
export function compareHomepage({brief,a,b}){
  const pool=eligibleHomepageBrief(brief);
  const order=choice=>homepageOpening(validateHomepageDecision(choice,pool),ids=>[...ids]);
  const left=order(a),right=order(b);
  return left.map((id,i)=>({slot:i+1,A:id,B:right[i]}));
}

if(import.meta.main){
  requireOperatorNode();
  let pair;
  try{pair=JSON.parse(readFileSync(0,'utf8'));}catch{throw Error('homepage_comparison_invalid_json');}
  console.table(compareHomepage(pair));
}
