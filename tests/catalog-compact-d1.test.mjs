import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import test from 'node:test';
import {Miniflare, convertV4MiniflareOptions} from 'miniflare';
import {unstable_splitSqlQuery as split} from 'wrangler';

// Always isolated: neither a provider binding nor a database name is accepted.
test('D1 batches refuse incomplete history, roll back a late fault, and preserve search after retirement', async t => {
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: true, compatibilityDate: '2026-10-19',
    script: 'export default {fetch(){return new Response(null)}}',
    d1Databases: { DB: 'offline-only' },
  }));
  t.after(() => mf.dispose());
  const db = await mf.getD1Database('DB');
  const batch = sql => db.batch(split(sql).map(statement => db.prepare(statement)));
  const source = name => readFile(new URL('../scripts/catalog/compact-projection/' + name + '.sql', import.meta.url), 'utf8');
  const migrations = new URL('../migrations/d1/', import.meta.url);
  for (const file of (await readdir(migrations)).filter(f => f.endsWith('.sql')).sort())
    await batch(await readFile(new URL(file, migrations), 'utf8'));
  await batch("INSERT INTO catalog_mutation_scopes(environment,index_name) VALUES('staging','fixture')");
  const full = process.env.CATALOG_FULL_CAPACITY === '1';
  const count = full ? 2884 : 24, editions = full ? 113 : 3;
  const revision = i => 'offline-only-synthetic-edition-' + i + '-12345678-12345678';
  await db.prepare(`WITH RECURSIVE ids(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM ids WHERE i<?)
    INSERT INTO products(id,public_id,slug,source,title,currency,is_active,editorial_status,catalog_revision,
      rights_json,source_record_json,updated_at)
    SELECT printf('B%09d',i),printf('00000000-0000-4000-8000-%012d',i),'offline-desk-toy-'||i,
      'amazon','Offline toy '||i,'USD',1,'short_ready','fixture','{}','{}','2026-12-01T00:00:00.000Z' FROM ids`)
    .bind(count).run();
  const put = db.prepare(`INSERT INTO catalog_public_products
    (catalog_revision,public_id,product_id,slug,title,description,tags,source_facts_hash,eligible_until,public_display_json,display_sha256)
    SELECT ?,public_id,id,slug,title,CASE WHEN rowid<=? THEN 'Edition'||? ELSE 'Standard' END,'office',printf('%064d',0),null,
      json_object('fixture',slug,'data',printf('%0550d',CASE WHEN rowid<=? THEN ? ELSE 0 END)),
      printf('%064d',CASE WHEN rowid<=? THEN ? ELSE 0 END) FROM products`);
  const seal = db.prepare(`INSERT INTO catalog_projection_receipts
    VALUES(?,printf('%064d',1),printf('%064d',2),printf('%064d',3),?,'2026-12-01T00:00:00.000Z')`);
  const changes = full ? 70 : 2;
  const publish = i => db.batch([put.bind(revision(i),changes,i,changes,i,changes,i),seal.bind(revision(i),count)]);
  for (let i=1; i<=editions; i++) await publish(i);
  const size = async () => (await db.prepare('SELECT 1').run()).meta.size_after;
  const before = await size();

  await batch(await source('prepare'));
  const fill = db.prepare(await source('backfill'));
  for (let i=1; i<editions; i++) await fill.bind(revision(i)).run();
  const activate = await source('activate');
  const kind = () => db.prepare("SELECT type FROM sqlite_schema WHERE name='catalog_public_products'").first('type');
  await assert.rejects(batch(activate), /malformed JSON/);
  assert.equal(await kind(), 'table');
  await fill.bind(revision(editions)).run();
  await fill.bind(revision(editions)).run(); // reconciled retry
  await assert.rejects(batch(activate + "\nSELECT json('bad');"), /malformed JSON/);
  assert.equal(await kind(), 'table');
  await batch(activate);
  assert.equal(await kind(), 'view');
  const peak = await size();
  assert.equal(await db.prepare('SELECT count(*) n FROM catalog_public_bodies').first('n'), count + changes*(editions-1));
  const matches = db.prepare(`SELECT count(*) AS n FROM catalog_public_products_fts
    CROSS JOIN catalog_public_products p ON catalog_public_products_fts.rowid=p.rowid
    WHERE catalog_public_products_fts MATCH ? AND p.catalog_revision=?`);
  const hits = (i, text) => matches.bind(text,revision(i)).first('n');
  assert.equal(await hits(1,'office'), count);
  // Only this ephemeral Miniflare instance, not an operator migration.
  await batch('DROP TABLE catalog_public_originals_fts; DROP TABLE catalog_public_originals;');
  const compact = await size();
  await publish(editions+1);
  for (const i of [1, editions, editions+1]) {
    assert.equal(await hits(i,'office'), count);
    assert.equal(await hits(i,'Edition'+i), changes);
    assert.equal(await hits(i,'Edition'+(i+1)), 0);
  }
  assert.equal(await db.prepare('PRAGMA foreign_key_check').first(), null);
  t.diagnostic(JSON.stringify({scope:'local D1',count,editions,before,peak,compact}));
  if (full) assert.ok(compact < before / 2);
});
