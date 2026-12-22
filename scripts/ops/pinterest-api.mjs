#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { assertStudioCommandAllowed, publicMetric } from './pinterest-studio-policy.mjs';
import { excludeDeletedProductionPins } from './pinterest-publishing.mjs';

const command = process.argv[2] || 'whoami';
const sandbox = process.argv.includes('--sandbox');
const apiBase = sandbox ? 'https://api-sandbox.pinterest.com/v5' : 'https://api.pinterest.com/v5';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
assertStudioCommandAllowed(command, { root });
const APP_ID = process.env.PINTEREST_APP_ID || readKeychain('goose.gifts.PINTEREST_APP_ID') || '1588384';
const APP_SECRET = process.env.PINTEREST_APP_SECRET || readKeychain('goose.gifts.PINTEREST_APP_SECRET');
const measurementPath = path.join(root, 'docs/ops/pinterest-measurement.json');
const publicationReceiptsPath = path.join(root, 'docs/ops/pinterest-publication-receipts.jsonl');

if (!APP_SECRET) {
  throw new Error('Missing Pinterest app secret in PINTEREST_APP_SECRET or Keychain service goose.gifts.PINTEREST_APP_SECRET');
}

if (command === 'refresh') {
  const token = await refreshAccessToken({ sandbox });
  console.log(JSON.stringify(redactTokenResponse(token, sandbox), null, 2));
} else if (command === 'whoami') {
  const data = await apiGet('/user_account', { sandbox });
  console.log(JSON.stringify(data, null, 2));
} else if (command === 'boards') {
  const items = await apiGetAll('/boards', { sandbox });
  console.log(JSON.stringify({ items }, null, 2));
} else if (command === 'pins') {
  const items = await getAllOwnedPins({ sandbox });
  console.log(JSON.stringify({ items }, null, 2));
} else if (command === 'board-pins') {
  const boardId = getArg('--board-id');
  if (!boardId || !/^\d+$/.test(boardId)) {
    throw new Error('Missing or invalid --board-id <numeric Pinterest board id>.');
  }
  const items = await apiGetAll(`/boards/${boardId}/pins`, { sandbox });
  console.log(JSON.stringify({ boardId, items }, null, 2));
} else if (command === 'public-pin-metrics') {
  const metrics = await getPublicPinMetrics();
  console.log(JSON.stringify(metrics, null, 2));
} else if (command === 'publication-receipts') {
  console.log(JSON.stringify({ receipts: readPublicationReceipts() }, null, 2));
}

async function getPublicPinMetrics() {
  const manifest = JSON.parse(fs.readFileSync(measurementPath, 'utf8'));
  const published = manifest.pins.map(({ id, title, cohort }) => ({ id, title, cohort }));
  if (!published.length || published.some(pin => !/^\d+$/.test(pin.id) || !pin.title || !pin.cohort)
    || new Set(published.map(pin => pin.id)).size !== published.length) {
    throw new Error('Invalid Pinterest measurement inventory.');
  }
  const activePins = excludeDeletedProductionPins(published, readPublicationReceipts());
  const pins = await Promise.all(activePins.map(async (pin) => {
    if (!pin.id) throw new Error(`Could not resolve public Pinterest Pin id for ${pin.title}`);
    const data = await apiGet(`/pins/${pin.id}?pin_metrics=true`, { sandbox: false });
    const lifetime = data.pin_metrics?.lifetime_metrics || {};
    return {
      ...pin,
      title: data.title || pin.title,
      createdAt: data.created_at,
      link: data.link || null,
      boardId: data.board_id || null,
      impressions: publicMetric(lifetime.impression),
      pinClicks: publicMetric(lifetime.pin_click),
      outboundClicks: publicMetric(lifetime.outbound_click),
      saves: publicMetric(lifetime.save),
      lastUpdated: lifetime.last_updated || null,
    };
  }));

  const cohorts = Object.values(pins.reduce((byCohort, pin) => {
    byCohort[pin.cohort] ||= {
      cohort: pin.cohort,
      pins: 0,
      impressions: 0,
      pinClicks: 0,
      outboundClicks: 0,
      saves: 0,
    };
    const summary = byCohort[pin.cohort];
    summary.pins += 1;
    for (const key of ['impressions', 'pinClicks', 'outboundClicks', 'saves']) {
      summary[key] = summary[key] === null || pin[key] === null ? null : summary[key] + pin[key];
    }
    return byCohort;
  }, {}));

  return { generatedAt: new Date().toISOString(), cohorts, pins };
}

async function apiGet(path, { sandbox, refreshed = false }) {
  const token = await getAccessToken({ sandbox });
  const response = await fetch(`${apiBase}${path}`, {
    signal: AbortSignal.timeout(15000),
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 401 && !refreshed) {
    await refreshAccessToken({ sandbox });
    return apiGet(path, { sandbox, refreshed: true });
  }

  if (!response.ok) {
    throw new Error(`${path} failed: HTTP ${response.status}: ${await response.text()}`);
  }

  return response.json();
}

async function apiGetAll(path, { sandbox }) {
  const items = [];
  let bookmark = '';

  do {
    const separator = path.includes('?') ? '&' : '?';
    const page = await apiGet(
      `${path}${separator}page_size=100${bookmark ? `&bookmark=${encodeURIComponent(bookmark)}` : ''}`,
      { sandbox },
    );
    items.push(...(page.items || []));
    bookmark = page.bookmark || '';
  } while (bookmark);

  return items;
}

async function getAllOwnedPins({ sandbox }) {
  const boards = await apiGetAll('/boards', { sandbox });
  const boardPins = await Promise.all(
    boards.map((board) => apiGetAll(`/boards/${board.id}/pins`, { sandbox })),
  );
  const unique = new Map();
  for (const pin of boardPins.flat()) unique.set(pin.id, pin);
  return [...unique.values()].sort((left, right) => (
    new Date(right.created_at || 0).getTime() - new Date(left.created_at || 0).getTime()
  ));
}

function readPublicationReceipts() {
  return fs.readFileSync(publicationReceiptsPath, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line, index) => {
      try {
        return JSON.parse(line);
      } catch (error) {
        throw new Error(`Invalid publication receipt at line ${index + 1}: ${error.message}`);
      }
    });
}

function getArg(name) {
  const index = process.argv.indexOf(name);
  return index === -1 ? '' : process.argv[index + 1] || '';
}

async function getAccessToken({ sandbox }) {
  const suffix = sandbox ? 'SANDBOX_' : '';
  const token = process.env[`PINTEREST_${suffix}ACCESS_TOKEN`]
    || readKeychain(`goose.gifts.PINTEREST_${suffix}ACCESS_TOKEN`);

  if (token) return token;

  await refreshAccessToken({ sandbox });
  const refreshed = readKeychain(`goose.gifts.PINTEREST_${suffix}ACCESS_TOKEN`);
  if (!refreshed) throw new Error(`Missing goose.gifts.PINTEREST_${suffix}ACCESS_TOKEN after refresh`);
  return refreshed;
}

async function refreshAccessToken({ sandbox }) {
  const suffix = sandbox ? 'SANDBOX_' : '';
  const refreshToken = process.env[`PINTEREST_${suffix}REFRESH_TOKEN`]
    || readKeychain(`goose.gifts.PINTEREST_${suffix}REFRESH_TOKEN`);

  if (!refreshToken) {
    throw new Error(`Missing refresh token. Run scripts/ops/pinterest-oauth.mjs${sandbox ? ' --sandbox' : ''} first.`);
  }

  const endpoint = sandbox
    ? 'https://api-sandbox.pinterest.com/v5/oauth/token'
    : 'https://api.pinterest.com/v5/oauth/token';
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${APP_ID}:${APP_SECRET}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });

  if (!response.ok) {
    throw new Error(`Pinterest refresh failed: HTTP ${response.status}: ${await response.text()}`);
  }

  const token = await response.json();
  writeKeychain(`goose.gifts.PINTEREST_${suffix}ACCESS_TOKEN`, token.access_token);
  if (token.refresh_token) {
    writeKeychain(`goose.gifts.PINTEREST_${suffix}REFRESH_TOKEN`, token.refresh_token);
  }
  return token;
}

function redactTokenResponse(token, sandbox) {
  const suffix = sandbox ? 'SANDBOX_' : '';
  return {
    environment: sandbox ? 'sandbox' : 'production',
    tokenType: token.token_type,
    responseType: token.response_type,
    expiresIn: token.expires_in,
    refreshTokenExpiresIn: token.refresh_token_expires_in,
    refreshTokenExpiresAt: token.refresh_token_expires_at,
    scope: token.scope,
    stored: [
      `goose.gifts.PINTEREST_${suffix}ACCESS_TOKEN`,
      token.refresh_token ? `goose.gifts.PINTEREST_${suffix}REFRESH_TOKEN` : null,
    ].filter(Boolean),
  };
}

function readKeychain(service) {
  const result = spawnSync('security', [
    'find-generic-password',
    '-a',
    'goose.gifts',
    '-s',
    service,
    '-w',
  ], { encoding: 'utf8', timeout: 3000, maxBuffer: 8192 });

  return result.status === 0 ? result.stdout.trim() : '';
}

function writeKeychain(service, value) {
  const result = spawnSync('security', [
    'add-generic-password',
    '-U',
    '-a',
    'goose.gifts',
    '-s',
    service,
    '-w',
    value,
  ], { encoding: 'utf8' });

  if (result.status !== 0) {
    throw new Error(`Failed to write ${service} to Keychain: ${result.stderr || result.stdout}`);
  }
}
