import assert from 'node:assert/strict';
import test from 'node:test';
import { select } from '../scripts/ops/test-changed.mjs';

test('small changes select their own checks and combine without duplicates', () => {
  for (const [source, expected] of [
    ['scripts/catalog/reconcile-campaigns.mjs', 'catalog-campaign-reconcile'],
    ['scripts/ops/prefetch-catalog.mjs', 'catalog-reviewed-discovery'],
    ['scripts/catalog/catalog-editorial.mjs', 'catalog-visual-editor'],
    ['tests/helpers/derived-search-fixture.mjs', 'site-worker-derived-search'],
    ['lib/catalog/hybrid-ranking.ts', 'catalog-hybrid-ranking'],
  ]) {
    const { broad, tests } = select([source, 'docs/ops/README.md']);
    assert.equal(broad, false, source);
    assert.ok(tests.includes(`tests/${expected}.test.mjs`), source);
  }
  const file = 'tests/catalog-visual-editor.test.mjs';
  assert.deepEqual(select([file]).tests, [file]);
  const { tests } = select([file, 'scripts/catalog/catalog-editorial.mjs', 'scripts/ops/prefetch-catalog.mjs']);
  assert.equal(tests.filter(path => path === file).length, 1);
  assert.deepEqual(select(['docs/ops/README.md']).tests, []);
});

test('shared, unknown and deleted paths widen the plan without losing changed tests', () => {
  assert.ok(select(['migrations/d1/data.sql']).tests.includes('tests/catalog-migration.test.mjs'));
  assert.ok(select(['scripts/catalog/recovery-delta.ts']).tests.includes('tests/catalog-recovery.test.mjs'));
  const upload = 'tests/catalog-publication-upload-command.test.mjs';
  assert.ok(select([upload]).tests.includes(upload));
  assert.ok(!select([upload], true).tests.includes(upload));
  for (const path of ['package-lock.json', 'scripts/new.mjs',
    'tests/removed.test.mjs', 'scripts/catalog/publish-release.ts', 'tests/catalog-cloudflare-weekly.test.mjs']) {
    const { broad, tests } = select([path, 'tests/catalog-hybrid-ranking.test.mjs']);
    assert.ok(broad, path);
    assert.ok(tests.includes('tests/catalog-hybrid-ranking.test.mjs'));
    assert.ok(tests.includes('tests/catalog-workspace-durability.test.mjs'));
  }
});
