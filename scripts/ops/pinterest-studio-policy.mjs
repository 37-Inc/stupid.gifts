import fs from 'node:fs';
import path from 'node:path';

/** Fail closed until a separately reviewed owner-authorized experiment replaces this freeze. */
export function assertStudioCommandAllowed(command, { root }) {
  const policy = JSON.parse(fs.readFileSync(path.join(root, 'docs/ops/pinterest-studio-policy.json'), 'utf8'));
  if (policy.schemaVersion !== 1 || policy.mode !== 'measurement_only'
    || policy.generation !== false || policy.publicPosting !== false)
    throw new Error('Pinterest studio policy missing or unreviewed; refusing execution.');
  const allowed = ['refresh', 'measure', 'whoami', 'boards', 'pins', 'board-pins', 'public-pin-metrics', 'publication-receipts'];
  if (!allowed.includes(command)) {
    throw new Error('Pinterest is measurement-only. Publishing, generation and deletion are disabled.');
  }
  return policy;
}

export function publicMetric(value) {
  // Missing metrics are unknown, never coerced to zero; a measured zero remains zero.
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

export function sumPublicMetric(pins, name) {
  return pins.every(pin => pin[name] !== null) ? pins.reduce((sum, pin) => sum + pin[name], 0) : null;
}
