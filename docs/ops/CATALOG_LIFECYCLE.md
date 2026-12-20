# Stupid Gifts — Catalog lifecycle

## Which path changes what?

Keep a fast storefront over a prepared catalog. A lineup edit does not need
supplier work, a new gift does not need a discovery pass, and a code release
does not need to republish the catalog. One writer still serializes catalog
commits so a delayed job cannot silently overwrite a newer product.

| Intent | Path | Evidence of success |
| --- | --- | --- |
| Fix a name, photo or visibility; reorder or restore a lineup | Read the current revision and use the [staff API](CONTENT_ADMIN.md). Keep the same request key for an identical retry. | Read back the applied revision **and** affected page. A lost response calls for a status check. Unlisted means retained; restore that ID, do not re-admit it. |
| Add an exact gift | Check existing and held IDs, including numeric book ASINs. Admission prepares just the requested item, then uses the shared publisher. [Manual evidence](CONTENT_ADMIN.md#when-amazons-api-cannot-return-a-gift) requires the exact in-stock variant, original reviewed copy and documented photo permission. | HTTP 202 means queued. Follow the request through the workflow and [accepted publication](RUNBOOK.md#publication-recovery-and-acceptance). Check the actual page, image and tagged destination without clicking out. |
| Change UI, guide code or aired episode credits | [Deploy the application](RUNTIME_CATALOG.md), independently of care. | Verify the intended app revision, catalog identity and affected routes. A merge isn't a deployment. |
| Discover and maintain gifts | [Hosted care](HOSTED_CATALOG.md) prepares reviewed changes. [Short publication](RUNTIME_DELTA_PUBLICATION.md) reuses unchanged public data. | Verify the release, then check index delivery and cleanup separately. Neither a saved selection nor a search update proves a new catalog went live. |

## Reading hosted runs

The [runbook](RUNBOOK.md#current-mode) owns timing and recovery. Follow the
original due slot, not the runner start date. The morning slot uses the Pacific
day; the evening photo slot uses its UTC date, often tomorrow. The same-slot
catch-up can correctly skip. A supervised resume is not a second unattended
success. Never restart ingestion to escape a pending publication.

For discovery yield, compare ordinary full runs with full runs: separate raw
leads, unique variants reviewed, duplicate families, approved, deferred and
actually listed gifts. Sample the jokes and compare supplier retries, model
usage and published additions on the same basis. More searches or a bigger
batch alone is not progress. Compare photo-only runs separately; no due
photos is a healthy no-op. Record missing costs as unknown.

## Historical local policy — before hosted cutover

The limits, schedule, throughput observations and transition proposal below
describe the earlier operator. They are not live defaults or instructions to
start a local writer. See the [editor](HOMEPAGE_EDITOR.md) for edition formats.

- Existing local Codex task,08:30 Pacific: optional campaign digest, visual
  homepage edition, up to10 existing gift refreshes, agent review and one normal
  Cloudflare catalog publication. Urgent finite photos first; then one
  weekly-due unavailable-stock recheck; ordinarily four featured/six other gifts
  with sparse-lane backfill. All remain within10, not10 per lane.
- Homepage: four weekly highlights plus twenty daily picks from the
  accepted catalog. Rotation is not new-product ingestion. No keyword/category
  gates or paid per-visitor curation.
- Monday only: six search themes, up to60 raw results; catalog/family dedup
  includes private holds; admit at most20 worthwhile gifts before copy/review
  and embeddings. New gifts require short factual copy, not a long article.
- Tuesday–Sunday maintenance reuses existing copy/vectors without model calls.
-20:30 Pacific: at most10 genuinely due photos, otherwise a read-only no-op.
  No new products, copy, articles or embeddings in this invocation.
- Accepted new text uses one canonical short description, one saved native
  embedding and its serving projection. Native/serving search indexes and
  static keyword data update through the same publication. Static pages and
  search continue serving on Cloudflare if the Mac is asleep; catalog care does
  not run until its local runner is available.
- Confirmed retailer-unavailable products leave public surfaces and buy links,
  retaining private identity/history and cleared content. Unknown/errors/age
  are not stock evidence. A fresh positive observation restores the same URL.
  Original supplier deadlines and settled/unknown usage never reset.

### Observed throughput, not promises

- November2:60 candidates →46 quality rejects →11 duplicates →three new public
  gifts. Two other private candidates were not public additions.
- Current maximum is20 additions/week, not20/day and not a target to fill.
- At ten checks/morning, one whole-catalog pass of roughly3,350 gifts takes at
  least335days; urgent photos and lane preferences can make it slower.
- November3's normal scheduled run took25m52s end-to-end. Supplier work took
  under a minute; most elapsed time was full-catalog verification, build/proof
  and local cleanup. Recovery engineering time is not normal run latency.

### Proposed automation transition

The consolidated [catalog automation specification](CATALOG_AUTOMATION_SPEC.md)
defines the final reviewed target, parallel implementation boundaries and staged
hosted cutover. It supersedes earlier informal target-state proposals, not the
then-current local policy above. The project now uses the [hosted coordinator](HOSTED_CATALOG.md).

The specification does not itself enable a cadence/throughput change, another
batch under the current schedule, a new service plan or campaign enrollment.
