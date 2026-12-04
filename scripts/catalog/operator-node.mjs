import {readFileSync} from 'node:fs';

// CI installs the exact .nvmrc release. Local operators can use patch updates
// on the same major. Resolve against this source, never the caller's directory.
export function requireOperatorNode(version=process.versions.node){
  const pin=readFileSync(new URL('../../.nvmrc',import.meta.url),'utf8').trim();
  if(!/^\d+\.\d+\.\d+$/.test(pin)||version.split('.')[0]!==pin.split('.')[0])
    throw Error('catalog_operator_node_mismatch');
}
