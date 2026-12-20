import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import {runtimeWorkerConfig} from '../scripts/catalog/deploy-runtime-app.mjs';
import {CATALOG_SCOPE} from '../scripts/catalog/catalog-scope.mjs';
import ts from 'typescript';

function productionEntry(overrides = {}) {
  const data = {
    snapshot: { dataKind: 'catalog', products: [{}] },
    manifest: { sourceMode: 'stupid-production', dataKind: 'catalog', productCount: 1 },
    siteIdentity: { sourceMode: 'stupid-production', origin: 'https://stupid.gifts' },
    ...overrides,
  };
  const adapters = {};
  const dependencies = {
    '../build/stupid-gifts/catalog.snapshot.json': data.snapshot,
    '../build/stupid-gifts/asset-manifest.json': data.manifest,
    '../build/stupid-gifts/feed-plan.json': {},
    '../build/stupid-gifts/release-identity.json': {},
    '../build/stupid-gifts/site-identity.json': data.siteIdentity,
    './site/index.ts': { createSiteWorker: options => options },
    './site/d1-search.ts': { d1SearchAdapters: adapters },
  };
  const source = readFileSync(new URL('../workers/production-entry.ts', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
  } });
  const commonJs = { exports: {} };
  vm.runInNewContext(outputText, { module: commonJs, exports: commonJs.exports,
    require(name) { if (!Object.hasOwn(dependencies, name)) throw new Error('Unexpected production dependency'); return dependencies[name]; } });
  return { worker: commonJs.exports.default, adapters };
}

test('production entry reuses D1 search with an isolated compiled production budget scope', () => {
  const { worker, adapters } = productionEntry();
  assert.equal(worker.searchAdapters, adapters);
  assert.equal(worker.canonicalOrigin, 'https://stupid.gifts');
  assert.deepEqual(JSON.parse(JSON.stringify(worker.semanticBudgetScope)), { environment: 'production', index: 'stupid-gifts-production' });
});

test('production entry refuses preview identity, fixtures, empty or inconsistent catalog builds', () => {
  for (const overrides of [
    { manifest: { sourceMode: 'preview', dataKind: 'catalog', productCount: 1 } },
    { manifest: { sourceMode: 'stupid-production', dataKind: 'synthetic_fixture', productCount: 1 } },
    { siteIdentity: { sourceMode: 'preview', origin: 'https://stupid.gifts' } },
    { siteIdentity: { sourceMode: 'stupid-production', origin: 'https://www.goose.gifts' } },
    { snapshot: { dataKind: 'synthetic_fixture', products: [{}] } },
    { snapshot: { dataKind: 'catalog', products: [] } },
    { manifest: { sourceMode: 'stupid-production', dataKind: 'catalog', productCount: 2 } },
  ]) assert.throws(() => productionEntry(overrides), /real, nonempty Stupid Gifts release/);
});

test('production is isolated, serves only the expected domains and disables previews', () => {
  const config=runtimeWorkerConfig({ENVIRONMENT:'production',SEMANTIC_SEARCH_ENABLED:'true'},'fixture-search',[]);
  assert.equal(config.name,'stupid-gifts-production');
  assert.equal(config.workersDev,false);
  assert.equal(config.previewUrls,false);
  assert.deepEqual(config.domains,['stupid.gifts','www.stupid.gifts']);
  assert.equal(config.env.DB.id,CATALOG_SCOPE.databaseId);
  assert.equal(config.env.VECTORIZE.name,'stupid-gifts-production');
  assert.equal(config.env.ASSETS.type,'assets');
  assert.deepEqual(config.assets,{runWorkerFirst:true,htmlHandling:'none',notFoundHandling:'none'});
  assert.doesNotMatch(JSON.stringify(config),/staging/);
});
