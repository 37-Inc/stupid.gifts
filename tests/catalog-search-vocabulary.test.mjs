import assert from 'node:assert/strict';
import test from 'node:test';
import { rankHybridResults } from '../lib/catalog/hybrid-ranking.ts';
import { snapshotKeywordSearch } from '../workers/site/snapshot-search.ts';

function search(...rows) {
  const products = rows.map(([id, title, description = ''], index) => ({
    id, title, description, rankScore: index, source: 'amazon', eligibleUntil: null,
  }));
  const keyword = snapshotKeywordSearch({ catalogRevision: 'test', products });
  return async (query, neighbors = []) => {
    const candidates = await keyword(query, 36, new Date(), 'test');
    return rankHybridResults(query, candidates, neighbors).map(product => product.id);
  };
}

test('singular and plural spellings find each other without matching longer stems', async () => {
  const find = search(['story', 'Story'], ['party', 'Parties'], ['cookie', 'Cookie'],
    ['watch', 'Watch'], ['verb', 'Watching birds'], ['noise', 'Watcher'], ['box', 'Boxes'], ['boxer', 'Boxer']);
  for (const [query, expected] of [
    ['stories', 'story'], ['party', 'party'], ['cookies', 'cookie'],
    ['watches', 'watch'], ['box', 'box'], ['boxes', 'box'],
  ]) assert.deepEqual(await find(query), [expected], query);
});

test('reciprocal synonyms and hobby nouns preserve literal priority', async () => {
  const find = search(['a', 'Bicycle Bell'], ['b', 'Bike Bell'], ['c', 'Biker Jacket'],
    ['d', 'Garden Sign'], ['e', 'Gardenia Soap'], ['f', 'Barbecue Apron']);
  assert.deepEqual(await find('bike'), ['b', 'a']);
  assert.deepEqual(await find('bicycle'), ['a', 'b']);
  assert.deepEqual(await find('gifts for gardeners'), ['d']);
  assert.deepEqual(await find('BBQ'), ['f']);
});

test('on a miss, a fan nickname needs a full name and matching catalog context', async () => {
  const find = search(['a', 'Lena Arden tour poster'], ['b', 'Vinyl album', 'Music by Theo Coast.'],
    ['c', 'Ardenne music festival'], ['d', 'Coast travel book'], ['e', 'Dark Brown Towels']);
  assert.deepEqual(await find('Ardenies'), ['a']);
  const generic = { id: 'generic', title: 'Novelty gift', description: 'A party favor' };
  assert.deepEqual(await find('funny gifts for Ardenies', [generic]), ['a', 'generic']);
  assert.deepEqual(await find('Coastie'), ['b']);
  assert.deepEqual(await find('brownie'), []);
  const exact = search(['a', 'Lena Arden tour poster'], ['b', 'Ardenie Magnet']);
  assert.deepEqual(await exact('Ardenie'), ['b']);
});
