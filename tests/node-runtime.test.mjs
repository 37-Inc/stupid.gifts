import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {requireOperatorNode} from '../scripts/catalog/operator-node.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('catalog operators, engines and CI follow the repository runtime', () => {
  const version = read('.nvmrc').trim();
  const major = version.split('.')[0];
  requireOperatorNode();
  requireOperatorNode(major+'.0.0');
  assert.throws(()=>requireOperatorNode('0.0.0'), /catalog_operator_node_mismatch/);
  assert.equal(JSON.parse(read('package.json')).engines.node, major+'.x');
  assert.equal(JSON.parse(read('package-lock.json')).packages[''].engines.node, major+'.x');
  for (const file of readdirSync(new URL('../.github/workflows/', import.meta.url))) {
    if (!/\.ya?ml$/.test(file) || file==='chatgpt.yml') continue; // isolated prototype
    const yaml=read(`.github/workflows/${file}`);
    assert.equal(yaml.match(/node-version-file: '\.nvmrc'/g)?.length??0,
      yaml.match(/actions\/setup-node@/g)?.length??0,file);
    assert.doesNotMatch(yaml,/node-version:/);
  }
  assert.doesNotMatch(read('scripts/ops/pull-env.sh'), /\/node\/v22\./);
  assert.match(read('tests/fixtures/upload-isolation.Dockerfile'), new RegExp(`^FROM node:${version.replaceAll('.', '\\.')}\\b`));
  assert.doesNotMatch(read('tests/fixtures/upload-isolation.Dockerfile'), /experimental-transform-types/);
  assert.doesNotMatch(read('.github/workflows/catalog-hosted-proof.yml'), /experimental-transform-types/);
});

test('real CLI entry points pass the runtime guard, then reject invalid offline invocations',()=>{
  for(const [script,args,reason] of [
    ['hosted-coordinator',Array(6).fill('invalid'),/catalog_hosted_(runner|invocation)/],
    ['deploy-runtime-app',[],/runtime_app_source_not_clean_or_current_main/],
    ['build-runtime-app',[],/runtime_app_arguments/],
  ]){
    const child=spawnSync(process.execPath,['--import','tsx',`scripts/catalog/${script}.mjs`,...args],
      {encoding:'utf8',env:{HOME:'/home/runner',PATH:process.env.PATH,GITHUB_SHA:'invalid'}});
    assert.equal(child.status,1,script);
    assert.match(child.stderr,reason,script);
  }
});
