import assert from 'node:assert/strict';
import test from 'node:test';
import { rankHybridResults } from '../lib/catalog/hybrid-ranking.ts';
import { derivedFixture, derivedWorker } from './helpers/derived-search-fixture.mjs';
import fixture from '../static-site/fixtures/catalog.snapshot.json' with { type: 'json' };

const gift = (id, title, description = '') => ({ id, title, description });
const ids = results => results.map(p => p.id);

test('explicit ages retrieve the right audience, even without semantic search', async () => {
  const products = [
    gift('old', 'Old Timer Trophy', 'A retirement gag for the office.'),
    gift('art', 'Sticker Set', 'Make tiny robots. A kit for children.'),
    gift('desk', 'Desk Puzzle for Teens', 'A magnetic maze.'),
    gift('puzzle', 'Fox Puzzle', 'For ages 6–10.'),
  ];
  const catalog = await derivedFixture(products.map((product, i) => ({
    ...fixture.products[0], ...product, slug: product.id, humorTags: [],
    publicId: '00000000-0000-4000-8000-' + String(500 + i).padStart(12, '0'),
  })));
  const worker = derivedWorker(catalog, { env: { SEMANTIC_SEARCH_ENABLED: 'false' } });
  for (const [query, expected] of [['for a 7-year-old', 'art'], ['birthday age 9', 'art'], ['16yo', 'desk'], ['for teens', 'desk']]) {
    assert.deepEqual(ids((await worker.request(query)).body.results), [expected]);
  }
  assert.deepEqual(ids((await worker.request('birthday gifts for kids who love kites')).body.results), []);
  assert.deepEqual(ids((await worker.request('age 8 puzzles')).body.results), ['puzzle']);
});

test('child intent excludes conflicting birthday ages and adult gifts in either lane', () => {
  const lexical = [
    gift('milestone', '21st Birthday Party Pack'),
    gift('bar', 'Birthday Cup', 'A novelty wine glass.'),
    gift('party', 'Birthday Mad Libs for Kids'),
  ];
  const semantic = [
    gift('censor', 'Profanity Buzzer'),
    gift('wrong', '5th Birthday Hat'),
    gift('older', 'Board game', 'Ages 14+'),
    gift('match', '11th Birthday Balloon'),
  ];
  const signals = { bar: { appeal: 'standout' }, party: { appeal: 'standout' } };
  assert.deepEqual(ids(rankHybridResults('11th birthday', lexical, semantic, signals)), ['match', 'party']);
  assert.deepEqual(ids(rankHybridResults('for kids', [lexical[0]], [semantic[0]])), []);
});

test('interests outrank generic recipient labels, even with merchandising', () => {
  const gifts = [gift('birthday', 'Kids Birthday Game'), gift('mug', 'Dad Mug'), gift('owl', 'Owl Puzzle')];
  for (const query of ['owl birthday gifts for children', 'gift for dad who loves owls']) {
    assert.equal(rankHybridResults(query, gifts, [], { birthday: { appeal: 'standout' }, mug: { appeal: 'standout' } })[0].id, 'owl');
  }
});

test('unqualified, adult and budget searches keep adult matches', () => {
  const gifts = [gift('game', 'Beer Party Game'), gift('card', '21st Birthday Card')];
  for (const query of ['beer', '21st birthday', 'gifts under $15', 'birthday boy turning 29', 'for dad from the kids']) {
    assert.equal(rankHybridResults(query, gifts, []).length, gifts.length);
  }
});
