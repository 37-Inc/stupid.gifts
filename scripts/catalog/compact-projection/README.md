# Compact public editions — offline rehearsal only

These files deliberately live **outside** automatic D1 migrations. No cron,
deployment or PR runs them against a provider. The current table still works.

- Store a complete product and index its text once per content/facts version.
  Keep a direct member per edition, not a chain of deltas. A receipt still
  describes the same ordered public fields, including exact rights deadlines.
- The publisher copies only unchanged member keys. Existing ownership, target
  readback, partial retry, receipt, head and successor checks still apply.
  Keyword search joins the same edition by body ID. BM25 corpus frequencies
  may change because repetitions across historical editions no longer vote.
- Use the existing reviewed bulk admission for a known set of products.
  Separately saved admin requests retain their own approvals and provenance.

## Release gate (not a production run command)

1. Rehearse a verified, isolated restore with the matching schema. Check
   database size, transaction limits, foreign keys, and original receipts.
   Verify eligibility, keyword search, rollback and exact sealed data before
   scheduling any change. Do not use a legacy capture reader that only knows
   older tables. Do not change the plan to run the migration.
2. `prepare.sql` creates only shadow storage. Bind one original sealed revision
   at a time to `backfill.sql`. A lost acknowledgement can be reconciled by
   re-reading the same edition. Original tables remain authoritative.
3. Only with an approved maintenance window, the sole publisher quiescent,
   no saved pending operation, a known-good restore, and the current head,
   receipt and successor verified: finish remaining editions, then run
   `activate.sql` **in one atomic transaction**, guard included. Never split
   it into separately committed statements. Abort on a mismatch, timeout,
   or uncertain acknowledgement; read the schema before deciding what ran.
4. Recheck all logical projections, the current and previous release, keyword
   and semantic results, FTS integrity and ownership before resuming. A failed
   transaction leaves the old schema active. After commit, preserve new writes;
   never roll back by pointing to an old table after another release. Use the
   normal revision rollback checks, not an old Worker or a stale database.
5. No reclamation is included. The old table and derived index are retained;
   peak allocation **increases** until separate, approved retirement. Confirm
   actual allocation on a compact restore, not just logical row counts. Check
   steady growth and account-wide Free limits before considering a downgrade.

Local checks: `node --import tsx --test tests/catalog-runtime-delta.test.mjs tests/catalog-public-projections.test.mjs tests/staging-cloudflare-runner.test.mjs`.
The local D1 rehearsal runs the real migrations through a disposable
Miniflare binding. It tests incomplete staging, a late failure in the same
batch, recovery, per-edition text search and a new edition after removing
only the fixture's originals. For a local capacity measurement run
`CATALOG_FULL_CAPACITY=1 node --import tsx --test tests/catalog-compact-d1.test.mjs`.
The small fixture runs in CI. Neither uses a Cloudflare account or token.
Local workerd counters are not provider billing or production recovery evidence.

## Optional cold product lookup (separate from the schema cutover)

Install `detail-plan.sql` once on the verified compact layout while idle,
after rehearsal. Without that table and the compact view, the publisher
never stages the lookup. Never populate it by hand.
With both, the existing fenced publisher prepares 32 replaceable buckets of
IDs, photo positions, digests and link decisions before the normal head swap.
They contain no product copy, affiliate URLs, or supplier image bodies.
They are not receipts and cannot activate a release. Inactive or partial
buckets are harmless: the normal catalog renderer remains authoritative.

The production app deployment sets `DETAIL_PLAN_ENABLED=true` unless already
disabled. A missing, expired or incompatible plan uses the normal renderer.
The publisher commit identifies provenance. Bump `DETAIL_PLAN_FORMAT`
when readers cannot safely use previous decisions. The optional
[related selector label](../../../docs/ops/RUNTIME_CATALOG.md#related-gifts)
keeps v1 compatible in both directions. Old unversioned buckets fall back
until the next normal publication. Verify
the receipt and HTML parity including photo deadlines. A cold product request
with `utm_medium=qa` returns `X-Detail-Plan: hit` only on actual use. A warm
renderer can serve the page without a lookup. Set the binding to `false`
to disable reads independently of the active catalog.
