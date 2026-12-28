# Independent application and catalog publication

The site Worker renders accepted catalog data from private R2 and D1. Product
text, images, homepage IDs and search descriptors are **not compiled into the
application**. Existing React cards, search, Random and analytics are reused.

## Three small responsibilities

- **App deployment:** manual `Application deploy` workflow, mode `deploy`.
  Builds the shared client/CSS/font/brand assets and Worker only. It uses
  `app-production`, not the catalog queue, and receives no Amazon/model keys.
  It does not claim a catalog owner or change catalog rows/receipts/pointers.
- **Catalog care:** the existing morning/evening coordinator is still the only
  catalog writer. Supplier work, factual copy review, embeddings and both search
  indexes keep the existing pipeline. New supported runs save provider preparation
  before the catalog writer and deliver saved embeddings after it. Publication
  inherits the accepted PUBLIC catalog and stages only exact reviewed changes,
  then advances one D1 head with its genuine receipt/build resolution/idle owner.
  It does **not** build Next pages, upload application assets or activate a Worker.
- **Collections:** authenticated staff and the daily homepage editor share
  `applyRuntimeCollection`. ID-only save/order/activate/restore is one small D1
  transaction, without suppliers, models, vectors or an app deployment. A newer
  manual edition wins over an already-prepared daily edition.

```sh
gh workflow run app-deploy.yml --ref main -f mode=deploy
```

### Shipping the application

The production entry point is `scripts/catalog/deploy-runtime-app.mjs`. Use
Node from `.nvmrc` and the lockfile. The workflow runs only on manual dispatch
against main. Pushing code does not release it. The catalog cutover is complete.
The bootstrap job, standalone static production config and hosted staging
environment are retired. Local snapshot tests still use the staging build tools.

The app builder writes the exact ESM Worker and assets. Cloudflare's build-output
library packages those files without a second framework build. The project-local
`cf workers versions create --prebuilt` uploads one version. Upload intent and
the previous deployment are recorded first. Inspect the tagged version after an
uncertain response. Never send a second upload to resolve a lost response.
The provider API activates a verified version only after checking resources,
plain settings and existing secret bindings. No DNS or clock changes belong here.

For an offline rehearsal run
`node --import tsx --test tests/runtime-app-deploy.test.mjs tests/catalog-cloudflare-cli.test.mjs`.
The tests include the real version-create dry run with no deployed credentials,
failed binding checks and synthetic lost replies. After an approved release verify
both public identity endpoints, the active version and the unchanged catalog
head. For rollback verify the recorded previous version and storage compatibility
before switching traffic back. Never replay bootstrap or rewind catalog data.

## Acceptance and recovery

- `/.well-known/catalog-release.json` retains the five-field serving identity:
  app source/manifest plus current original catalog revision/snapshot hash.
- `/.well-known/runtime-catalog.json` separately reports the accepted data
  release/content hash/version. Do not mistake an app release for a new catalog
  receipt, or a data publication for a new Worker activation.
- Runtime publications retain the genuine original-schema `publication_receipts`
  row. Companion `catalog_runtime_publications` records the data contract;
  historical receipt schemas and native proofs are not rewritten.
- The final catalog transaction checks original owner and source barriers,
  expected predecessor and queued request; it records receipt/head/build/idle
  together. `version_reference=NULL` and `runtime:<hash>` truthfully resolve a
  data build request: no fake application version is invented.
- Public-delta receipts explicitly say index delivery is asynchronous and retain
  the original native-history anchor. They do not pretend pending delivery is a
  legacy verified native promotion. Legacy runs keep their native barriers.
- A retained body-free handoff settles a crash after commit. Exact readback
  recovers unknown acknowledgements, without another upload, owner takeover,
  supplier fetch or model phase. Existing hosted successor acceptance remains
  required before clearing the coordinator's pending pointer.
- App uploads/activations have separately retained dispatch records and exact
  provider tags/package hashes. An uncertain write is read back, not blindly
  repeated. Stale workflow sources cannot overwrite a newer main deployment.

Legacy static-publication code remains only for original frozen run recovery
and pre-cutover compatibility. Starting a new legacy `code` publication after
runtime activation is refused; use `Application deploy`. Historical cleanup runs
in its existing separate cleanup job, never the app/catalog critical queue.

## Rights, freshness and availability

Permanent base DTOs contain only cleared canonical title/short description,
images and optional approved articles. Finite supplier overlays/assets are
separate content-addressed objects, registered **before** upload with their
original deadlines. Expired bodies are not copied into fresh objects. The
existing cleanup job removes only due registered derived bodies; controls,
receipts, identities and native history remain.

The reader hash-checks accepted data, caches its small head observation for up to
five seconds, and reuses immutable bodies until a version/deadline changes.
Actual provider failures fall back to the last accepted cleared view. Missing
finite photos affect only those photos; no internal visitor/budget cutoff is
introduced. HTML is server-rendered, with canonical/OG/JSON-LD, full product
names and indexable public product pages regardless of optional-article flags.
Held products stay held/noindex. The [stock alternatives](../../workers/site/retailer-notes.ts)
pair a few unavailable gifts with a separately labeled, currently listed gift.
Staff unlisting and other holds suppress this suggestion. The same rule applies
to a sold-out original on Howie’s Picks. Restocking restores the original
automatically. The filming page at `/h` remains noindex.

The shared app build is locally measured in hundreds of milliseconds with seven
assets, not a promise of end-to-end GitHub/provider latency. Measure the first
actual scheduled data publication separately; local tests are not billing or
unattended-cycle acceptance.

### Checking a missing photo

First distinguish a held page from a listed gift with a missing image.
A confirmed stockout withholds shopping surfaces; an expired image does not
prove a stockout, and a missing retailer response proves neither. Don't
re-admit the product or extend a deadline to make it appear.

For a listed gift, check for an approved permanent image or a finite photo
slot. The initial product object may intentionally contain a placeholder.
For a slot, match the **same product ID and version** in the page's photo
index and referenced shard; verify both deadlines and then actual image
loading. A warm metadata cache, a successful page response or valid photo
record alone does not prove the image loaded. A stale version can explain
a mismatch after publication. See [photo delivery](../../workers/site/runtime-site.tsx)
and [photo overrides](CONTENT_ADMIN.md#change-a-product-photo).

If merchant photo rights expired mid-recovery, check the next normal
due-photo selection, its accepted result and the affected pages before
proposing extra work. Preserve the supplier deadlines even when a saved
publication is recoverable.

## Evaluating search and storage

**Search, related gifts and publication are different checks.** Keyword
retrieval can serve while semantic delivery catches up. The native 1,536 and
derived 1,024 representations reuse one saved embedding; the derived index
is not a second generation. A topic-ranking change or an offline benchmark
does not switch the production dimension. Verify the deployed policy, not
just which indexes exist. Detail-page neighbors are a separate display
problem: the [related-gifts selector](../../static-site/lib/related-gifts.ts)
matches distinctive words and tags within the snapshot, without a vector
query per view. It can also use [saved neighbors](#related-gifts).
Test relevance and unavailable-item replacements separately.

1. Count distinct **currently displayable** gifts with a matching vector for
   their resolved name, description and recipe. Historic versions inflate
   index counts. Check after a normal editorial change: a valid old vector
   may no longer describe the public text. Prove replacement works before
   a bulk repair; reuse identical inputs, never relabel mismatches.
2. Compare the same complete catalog, queries and ranking policy. Judge
   literal and topical matches, intent, variety and empty results, not just
   overlap with yesterday's results. Measure latency, usage and storage.
   Prefer one serving dimension unless a second stage earns its complexity.
3. Compact editions reuse unchanged bodies while keeping membership and
   receipts for each edition. Fewer database bytes alone cannot justify a
   plan downgrade: check peak normal-day writes, Worker CPU, account-wide
   vector storage including other projects, billing and rollback headroom.
   Rehearsal, cutover and retirement are separate decisions. Do not repeat a
   historical drop or prune vectors, receipts or backups on capacity estimates.

## Storefront page data

Send guide links only where they appear. The home page needs two. A guide
shows up to eight other guides. Only the directory needs every subtitle.
Photo slot IDs reserve space before the versioned index loads. Home and
show search can display any gift, so keep all relevant slots there. Later
browse pages need only their page and the rest of the feed. Other pages
use the cards they can show, including the full random selection pool.
Check later browse and search images as well as the first grid on rollout.

## Related gifts

Only current, displayable gifts can supply a card. The selector scores
title and humor-tag matches, optionally adding up to six saved neighbors.
It picks up to three distinct displayed names and variant groups, including
the source gift in both exclusions. New gifts use local matches immediately.
Staff edits invalidate the plan and suppress old hints in both directions
for affected gifts. A removed gift cannot be revived by the map.

**Rollout.** No backfill, schema migration or new schedule. Deploy the app
through the usual release workflow. The existing catalog writer resolves all
winners on the next genuine publication, staging 32 disposable buckets for
the next head. The v1 row shape, digest, receipt and expiry checks stay in
place in either release order. During the transition a valid cold plan can
show previous choices while the full renderer uses the new selector.

- Verify both release identities, then check representative product HTML
  with `?utm_medium=qa`. `X-Detail-Plan: hit` means a cold lookup served the
  page without reading the catalog or map from R2. `X-Related-Selector`
  identifies the selector available to that rendering (`legacy`, `local` or
  `blended`), not whether a specific neighbor won. After publication check
  a blended hit and a full render for distinct, listed choices. Compare the
  same page and head. A recently edited page may have no plan.
- A missing, invalid or slow map falls back to local ranking. The publisher
  tries a single optional S3 GET with a two-second timeout. A Worker shares
  a size-checked, digest-pinned read across full detail renders, waits at
  most 100 ms for the optional input and backs off for one minute on failure.
- **Rollback.** Revert the selector and publisher changes on main and deploy
  the reverted app. Existing v1 decisions remain readable until the next
  standard publication replaces them. If they must stop immediately, disable
  `DETAIL_PLAN_ENABLED` on the reverted app, accepting slower cold renders,
  then restore it after a verified replacement publication. Never overwrite
  buckets or rewind a catalog head to roll back recommendations.

**Refresh.** The separately pinned map records public IDs and scores only.
It cannot detect every underlying copy change. Review coverage and sampled
matches after substantial catalog or copy changes. Compare old and proposed
selectors on the same ranked listing, including full rows, repeated card
names, current topic matches, held IDs and time to select across all pages.
These offline checks do not measure clicks or sales. If a refresh is useful,
run `buildRelatedCandidates` in `scripts/catalog/related-candidates.ts` once
offline with one verified current serving vector per listed public ID and
the corresponding product IDs. Review results. Stage only the JSON plus a
newline at `catalog-v1/public-related/<sha256>.json` in private catalog R2.
Read back the exact bytes before updating `relatedDigest` and `relatedBytes`
in `workers/site/related-candidates.ts`. Keep the previous object for rollback.
Do not publish vectors, product copy or private receipts.

## Admin boundary

See [CONTENT_ADMIN.md](CONTENT_ADMIN.md). The verified path-only staff Access
policy protects writes. Collection, copy and visibility revisions apply at
runtime without a build. Exact-ASIN requests wake the existing coordinator on
demand, sharing preparation and publication with daily care. An active catalog
job can still queue an addition; HTTP202 or dispatch acknowledgement is not
publication. The private campaign feed reports manual actions and freshness;
no campaign is joined automatically.
