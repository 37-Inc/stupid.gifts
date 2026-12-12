// Offline only: node --import tsx scripts/ops/compare-search-vectors.mjs <saved-vectors.json>
// A product is a proxy query, never its own answer. This measures local exact
// cosine work, not remote ANN latency, model time or human relevance.
import { readFileSync } from 'node:fs';
import { normalizeSemanticPrefix } from '../../lib/catalog/semantic-profile.ts';

const rows = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const dimensions = 1024, shortlist = 100, k = 10;
if (rows.length <= shortlist || new Set(rows.map(row => row.id)).size !== rows.length ||
    rows.some(row => !row.id || !Array.isArray(row.values) || row.values.length !== dimensions))
  throw Error('Expected >100 unique, full-size semantic vectors');

function project(width) {
  return rows.map(({ values }) => Float32Array.from(normalizeSemanticPrefix(values, width)));
}

function score(matrix, query, candidate) {
  const a = matrix[query], b = matrix[candidate];
  let sum = 0;
  for (let j = 0; j < a.length; j++) sum += a[j] * b[j];
  return { candidate, sum };
}

const best = (a, b) => b.sum - a.sum || a.candidate - b.candidate;
function scan(matrix, query) {
  const scores = [];
  for (let i = 0; i < matrix.length; i++) {
    if (i !== query) scores.push(score(matrix, query, i));
  }
  return scores.sort(best);
}

function timings(ms) {
  ms.sort((a, b) => a - b);
  return [0.5, 0.95].map(p => +ms[Math.ceil(p * ms.length) - 1].toFixed(3));
}

const full = project(dimensions);
const probes = rows.map((_, i) => i);
const exact = [];
for (const width of [dimensions, 384, 256]) {
  const matrix = width === dimensions ? full : project(width);
  const scanMs = [], totalMs = [], rerankMs = [];
  let raw = 0, reranked = 0, winner = 0;
  for (const query of probes.slice(0, 30)) scan(matrix, query);
  for (const query of probes) {
    const start = performance.now();
    const top = scan(matrix, query).slice(0, shortlist);
    const middle = performance.now();
    const result = width === dimensions ? top :
      top.map(({ candidate }) => score(full, query, candidate)).sort(best);
    const end = performance.now();
    scanMs.push(middle - start);
    rerankMs.push(end - middle);
    totalMs.push(end - start);

    if (width === dimensions) exact.push(top.slice(0, k).map(x => x.candidate));
    const reference = exact[query];
    raw += top.slice(0, k).filter(x => reference.includes(x.candidate)).length;
    reranked += result.slice(0, k).filter(x => reference.includes(x.candidate)).length;
    winner += Number(result[0].candidate === reference[0]);
  }
  console.log({ width, probes: probes.length, totalNeighbors: probes.length * k,
    raw, reranked, winner, scanP50P95ms: timings(scanMs),
    rerankP50P95ms: timings(rerankMs), totalP50P95ms: timings(totalMs) });
}
