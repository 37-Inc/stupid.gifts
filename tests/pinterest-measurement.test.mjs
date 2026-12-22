import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { loadPinterestCohort } from '../scripts/ops/pinterest-cohort.mjs';
import { assertPinterestAccount, canonicalizeUrl, excludeDeletedProductionPins } from '../scripts/ops/pinterest-publishing.mjs';

const root = path.resolve(import.meta.dirname, '..');
const { pins, ledger } = JSON.parse(fs.readFileSync(path.join(root, 'docs/ops/pinterest-measurement.json'), 'utf8'));

test('inventory is exactly the retained public destinations, with no drafts', () => {
  assert.equal(pins.length, 28);
  assert.equal(new Set(pins.map(pin => pin.id)).size, pins.length);
  for (const pin of pins) {
    assert.match(pin.id, /^\d+$/);
    assert.ok(pin.title && pin.cohort);
    const url = new URL(canonicalizeUrl(pin.trackingUrl));
    assert.equal(url.origin, 'https://www.goose.gifts');
    assert.equal(url.searchParams.get('utm_source'), 'pinterest');
  }
  for (const member of ledger.members) assert.ok(pins.some(pin => pin.id === member.pinId));
});

test('metrics use only published IDs, retain missing values and reconcile production receipts offline', () => {
  const mock = String.raw`
    globalThis.fetch = async (url, options) => {
      if ((options?.method || 'GET') !== 'GET' || !/^https:\/\/api\.pinterest\.com\/v5\/pins\/\d+\?pin_metrics=true$/.test(url))
        throw new Error('unexpected request');
      return Response.json({ pin_metrics: { lifetime_metrics: { impression: 3, save: 0 } } });
    };
  `;
  const result = execFileSync(process.execPath, ['--import', 'data:text/javascript;base64,' + Buffer.from(mock).toString('base64'),
    'scripts/ops/pinterest-api.mjs', 'public-pin-metrics'], {
    cwd: root, timeout: 5000, encoding: 'utf8',
    env: { PATH: '/nonexistent', PINTEREST_APP_ID: 'fixture', PINTEREST_APP_SECRET: 'fixture', PINTEREST_ACCESS_TOKEN: 'fixture' },
  });
  const metrics = JSON.parse(result);
  assert.deepEqual(metrics.pins.map(({ id, title, cohort }) => ({ id, title, cohort })),
    pins.map(({ id, title, cohort }) => ({ id, title, cohort })));
  assert.ok(metrics.cohorts.every(row => row.pinClicks === null && row.saves === 0 && row.impressions === row.pins * 3));
  assert.equal(loadPinterestCohort(root, metrics, new Date()).postingAllowed, false);
});

test('only production deletion receipts suppress IDs and wrong accounts are rejected', () => {
  const receipt = { type: 'cleanup.pins_deleted', pinIds: [pins[0].id] };
  assert.deepEqual(excludeDeletedProductionPins(pins, [{ ...receipt, environment: 'sandbox' }]), pins);
  assert.deepEqual(excludeDeletedProductionPins(pins, [{ ...receipt, environment: 'production' }]), pins.slice(1));
  assert.throws(() => assertPinterestAccount({ username: 'other' }), /Refusing production measurement/);
});
