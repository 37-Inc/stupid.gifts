import assert from 'node:assert/strict';
import test from 'node:test';
import { checkCatalogKeychain } from '../scripts/ops/check-catalog-keychain.mjs';

const values = { 'credential-id': 'fixture-id', 'credential-secret': 'fixture-secret', version: '3.1', 'associate-tag': 'fixture-20' };
test('read-only check reads all four synced fields and returns status only', () => {
  const reads = [];
  assert.deepEqual(checkCatalogKeychain([], field => { reads.push(field); return values[field]; }),
    { amazonCreators: 'readable', fields: 4 });
  assert.deepEqual(reads.sort(), Object.keys(values).sort());
});
test('missing, malformed and unreadable fields fail closed without leaking errors', () => {
  for (const field of Object.keys(values)) {
    assert.throws(() => checkCatalogKeychain([], k => k === field ? undefined : values[k]), /unavailable/);
  }
  assert.throws(() => checkCatalogKeychain([], () => { throw Error('private'); }), { message: 'Amazon Creators Keychain configuration unavailable or invalid' });
  for (const bad of [{ version: '1.0' }, { 'associate-tag': '!invalid' }, { 'credential-secret': '[encrypted]' }]) {
    assert.throws(() => checkCatalogKeychain([], k => ({ ...values, ...bad })[k]), /invalid/);
  }
});
test('retired seed mode is refused before any access', () => {
  let reads = 0;
  assert.throws(() => checkCatalogKeychain(['seed'], () => { reads++; }), /Usage/);
  assert.equal(reads, 0);
});
