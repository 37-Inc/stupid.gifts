import assert from 'node:assert/strict';
import test from 'node:test';
import {rankHybridResults} from '../lib/catalog/hybrid-ranking.ts';
import {readMerchandising} from '../lib/catalog/merchandising.ts';
import {snapshotKeywordSearch} from '../workers/site/snapshot-search.ts';
import { derivedFixture, derivedWorker } from './helpers/derived-search-fixture.mjs';
import fixture from '../static-site/fixtures/catalog.snapshot.json' with { type: 'json' };
const p=(id,title='Fishing gift',description='A fishing gift.')=>({id,title,description,rankScore:.99});

test('generic humor cannot crowd out a topic at retrieval or win through merchandising', async () => {
  const brush = { ...p('brush', 'Funny cat brush', 'A novelty brush.'), source: 'amazon', eligibleUntil: null };
  const golf = { ...p('golf', 'Desktop golf', 'A miniature putting green.'), source: 'amazon', eligibleUntil: null };
  const signals = { brush: { appeal: 'standout', commissionPriority: 3, commissionUntil: '2027-01-01T00:00:00Z' } };
  const now = new Date('2026-12-01');
  const keyword = snapshotKeywordSearch({ catalogRevision: 'r', products: [brush, golf] }, signals);
  assert.equal((await keyword('funny golf gifts', 1, now, 'r'))[0].id, 'golf');
  assert.equal((await keyword('funny gifts', 1, now, 'r'))[0].id, 'brush');
  assert.equal(rankHybridResults('funny golf gifts', [golf], [brush], signals, now.getTime())[0].id, 'golf');
});

test('related words cover one concept, with complete literals first and no substring credit',()=>{
  const literal=p('a','Dog Travel Tumbler'),related=p('b','Puppy Cup'),partial=p('c','Dog Puppy Poster');
  const unrelated=p('d','Hotdog Tumbler');
  const signals={b:{appeal:'standout'},d:{appeal:'standout',commissionPriority:12,commissionUntil:'2027-01-01T00:00:00Z'}};
  const ranked=rankHybridResults('dog tumbler',[partial,literal,related],[unrelated,related],signals,Date.parse('2026-12-01'));
  assert.deepEqual(ranked.slice(0,2).map(p=>p.id),['a','b']);
});

test('related titles cannot crowd a literal description out before ranking',async()=>{
  const product=(id,title,description)=>({...p(id,title,description),source:'amazon',eligibleUntil:null});
  const products=[product('literal','Silk accessory','Wear this necktie to work.'),
    ...Array.from({length:140},(_,i)=>product('tie'+i,'Hair Tie','For an updo.'))];
  const search=snapshotKeywordSearch({catalogRevision:'test',products});
  const hits=await search('necktie',100,new Date(),'test');
  assert.equal(hits[0].id,'literal');
  assert.equal(hits.length,100);
  assert.equal((await search('tie',100,new Date(),'test')).some(p=>p.id==='literal'),false);
});

test('full ANN page cannot bury an exact literal product; overlap strengthens rank fusion',()=>{
  const exact=p('vase','Raw chicken vase'),generic=p('mug','Chicken mug');
  assert.equal(rankHybridResults('raw chicken vase',[exact],[generic,exact])[0].id,'vase');
  const both=p('both'),lex=p('lex'),ann=p('ann');
  assert.equal(rankHybridResults('fishing',[lex,both],[ann,both])[0].id,'both');
});
test('appeal then verified commission orders comparable matches, never an unrelated lucrative item',()=>{
  const ordinary=p('net'),funny=p('funny'),higher=p('higher'),irrelevant=p('random','Luxury watch','A watch.');
  const signals={net:{appeal:'ordinary'},funny:{appeal:'standout'},higher:{appeal:'standout',commissionPriority:2,commissionUntil:'2026-11-06T00:00:00.000Z'},
    random:{appeal:'standout',commissionPriority:999,commissionUntil:'2026-11-06T00:00:00.000Z'}};
  assert.deepEqual(rankHybridResults('fishing',[ordinary,funny,higher],[ordinary,funny,higher,irrelevant],signals,Date.parse('2026-11-05')).map(p=>p.id),['higher','funny','net','random']);
});
test('expired commission loses preference on the same cached candidate set',()=>{
  const a=p('a'),b=p('b'),signals={b:{commissionPriority:2,commissionUntil:'2026-11-05T12:00:00.000Z'}};
  assert.equal(rankHybridResults('fishing',[a,b],[],signals,Date.parse('2026-11-05T11:00:00Z'))[0].id,'b');
  assert.equal(rankHybridResults('fishing',[a,b],[],signals,Date.parse('2026-11-05T13:00:00Z'))[0].id,'a');
});
test('retrieval-lane agreement does not override gag appeal within equal literal relevance',()=>{
  const ordinary=p('net','Fishing net'),funny=p('funny','Fishing joke toy');
  assert.equal(rankHybridResults('fishing',[ordinary,funny],[ordinary],
    {net:{appeal:'ordinary'},funny:{appeal:'standout'}})[0].id,'funny');
  assert.equal(rankHybridResults('fishing net',[ordinary,funny],[ordinary],
    {net:{appeal:'ordinary'},funny:{appeal:'standout'}})[0].id,'net');
});
test('bounded lexical retrieval does not discard a reviewed gag gift behind ordinary ASIN ties',async()=>{
  const products=Array.from({length:200},(_,i)=>({...p(String(i).padStart(4,'0'),'Cat object','A cat object.'),source:'amazon',eligibleUntil:null}));
  const snapshot={catalogRevision:'fixture',products},keyword=snapshotKeywordSearch(snapshot,{'0199':{appeal:'standout'}});
  assert.equal((await keyword('cat',36,new Date(),'fixture'))[0].id,'0199');
});
test('spread verified designs, not every blanket or category; no identity disappears',()=>{
  const items=[p('a','Cat blanket'),p('b','Cat blanket blue'),p('c','Cat blanket taco'),p('d','Cat blanket stars')];
  const result=rankHybridResults('cat blanket',items,[],{a:{variantGroup:'design1'},b:{variantGroup:'design1'}});
  assert.equal(result.length,4);assert.equal(new Set(result.map(p=>p.id)).size,4);
  assert.equal(rankHybridResults('cat blanket blue',items,[],{a:{variantGroup:'design1'},b:{variantGroup:'design1'}})[0].id,'b');
  assert.ok(readMerchandising({a:{appeal:'standout'}}));assert.equal(readMerchandising({a:{rawCommissionRate:50}}),null);
});

function judge({ response, body }, useful) {
  if (response.status === 503) return { outcome: 'unavailable' };
  assert.equal(response.status, 200);
  const ids = body.results.map(p => p.id);
  const first = ids.findIndex(id => useful.includes(id)) + 1;
  const top = ids.slice(0, 5);
  return {
    outcome: !useful.length ? 'no stock' : !first ? 'not retrieved' : first > 5 ? 'below five' : 'hit',
    first: first || null, hits: top.filter(id => useful.includes(id)).length, shown: top.length,
  };
}

test('offline relevance distinguishes unavailable, empty, missing inventory and buried matches', () => {
  const result = (...ids) => ({ response: { status: 200 }, body: { results: ids.map(id => ({ id })) } });
  assert.deepEqual(judge({ response: { status: 503 } }, []), { outcome: 'unavailable' });
  assert.deepEqual(judge(result(), ['a']), { outcome: 'not retrieved', first: null, hits: 0, shown: 0 });
  assert.deepEqual(judge(result('a'), []), { outcome: 'no stock', first: null, hits: 0, shown: 1 });
  const page = result('a', 'b', 'c', 'd', 'e', 'f');
  assert.deepEqual(judge(page, ['e', 'f']), { outcome: 'hit', first: 5, hits: 1, shown: 5 });
  assert.deepEqual(judge(page, ['f']), { outcome: 'below five', first: 6, hits: 0, shown: 5 });
});

test('offline relevance of early search results on a fixed catalog', async t => {
  const catalog = [
    ['lamp', 'Flying Toast Lamp', 'A slice on a tiny parachute.'],
    ['coaster', 'Toast Coaster', 'Cork toast for coffee cups.'],
    ['cup', 'Kitten Travel Cup', 'Insulated steel with a whiskered lid.'],
    ['stamp', 'Golf Ball Stamp', 'Put a tiny trophy on each ball.'],
    ['putter', 'Golf Pencil Putter', 'An office putting game with a pencil.'],
    ['brush', 'Funny Cat Brush', 'A fish skeleton with bristles.'],
    ['socks', 'Cat Toe Socks', 'Paws for your feet.'],
    ['bell', 'Cat Desk Bell', 'An office bell shaped like a paw.'],
    ['jar', 'Cat Treat Vault', 'A treat jar with a combination dial.'],
    ['pen', 'Cat Tail Pen', 'A pen with a waving tail.'],
    ['dad', 'Dad Joke Stamp', 'A funny gag that prints a pun.'],
    ['goat', 'Screaming Goat Button', 'An office gag for emergency laughs.'],
    ['tie', 'Funny Business Tie', 'A neck accessory printed with a meeting agenda.'],
  ];
  const f = await derivedFixture(catalog.map(([id, title, description], i) => ({
    ...fixture.products[0], id, slug: id, title, description,
    publicId: `00000000-0000-4000-8000-${String(i + 100).padStart(12, '0')}`,
  })));
  // Query, useful IDs, simulated semantic neighbors (best first).
  // A topical noun alone doesn't satisfy an object request. For broad humor
  // accept a visual joke, pun or prank, rather than every themed accessory.
  const cases = [
    ['Flying Toast Lamp', ['lamp'], ['coaster', 'lamp']],
    ['Cat Desk Bell', ['bell'], ['goat', 'bell']],
    ['gifts for father', ['dad'], ['tie', 'dad']],
    ['necktie', ['tie'], ['tie', 'socks']],
    ['funny golf gifts', ['stamp', 'putter'], ['brush', 'putter', 'stamp']],
    ['office bell', ['bell'], ['goat', 'bell']],
    ['office prank', ['goat'], ['bell', 'goat']],
    ['cat tumbler', ['cup'], ['cup', 'coaster']],
    ['funny gifts', ['lamp', 'coaster', 'putter', 'brush', 'socks', 'pen', 'dad', 'goat', 'tie'], ['goat', 'lamp', 'jar']],
    ['gag gifts', ['dad', 'goat'], ['goat', 'brush', 'dad']],
    ['golf umbrella', [], ['putter']],
    ['xylophone', [], []],
  ];
  const vectors = new Map(f.catalog.entries.map(e => [e.productId, f.vectors.find(v => v.id === e.vectorId)]));
  for (const [, useful, neighbors] of cases) {
    for (const id of [...useful, ...neighbors]) assert.ok(vectors.get(id), id);
  }
  for (const mode of ['keyword', 'hybrid']) {
    const stocked = [];
    let empty = 0;
    for (const [query, useful, neighbors] of cases) {
      const worker = derivedWorker(f, {
        env: { SEMANTIC_SEARCH_ENABLED: String(mode === 'hybrid') },
        vector: async () => ({ matches: neighbors.map((product, i) => {
          const { id, metadata } = vectors.get(product);
          return { id, metadata, score: 0.9 - i * 0.1 };
        }) }),
      });
      const reply = await worker.request(query);
      const row = judge(reply, useful);
      assert.notEqual(row.outcome, 'unavailable', `${mode} unavailable for ${query}`);
      const cards = row.shown ? `useful ${row.hits}/${row.shown}` : 'empty';
      t.diagnostic(`${mode} | ${query} | ${row.outcome} | first ${row.first ?? '-'} | ${cards}`);
      if (useful.length) {
        assert.equal(row.first, 1, query);
      }
      const semantic = reply.body.results.filter(p => p.matchType === 'semantic').map(p => p.id);
      assert.deepEqual(new Set(semantic), new Set(mode === 'hybrid' ? neighbors : []), query);
      if (useful.length) stocked.push(row);
      if (!row.shown) empty++;
    }
    const first = stocked.filter(row => row.first === 1).length;
    const early = stocked.filter(row => row.hits > 0).length;
    const hits = stocked.reduce((sum, row) => sum + row.hits, 0);
    const shown = stocked.reduce((sum, row) => sum + row.shown, 0);
    t.diagnostic(`${mode} | first ${first}/${stocked.length} | within five ${early}/${stocked.length}`
      + ` | useful ${hits}/${shown} | empty ${empty}/${cases.length}`);
  }
});
