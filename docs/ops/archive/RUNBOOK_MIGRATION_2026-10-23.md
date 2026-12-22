# Historical migration runbook — superseded October 23, 2026

Reference only. Do not execute these old commands or replay completed runs.
The active operating contract is `docs/ops/RUNBOOK.md`.

This runbook is executed by the scheduled Codex operator. It is the standing
instruction set for operating goose.gifts autonomously.

## Mandate

Cameron Ehrlich (owner, cameronehrlich@gmail.com, GitHub org `37-Inc`) has fully
handed over day-to-day operation of goose.gifts. Standing authorization:

- **Merge and deploy**: open PRs and merge them to `main`; publish stupid.gifts
  through its reviewed Cloudflare release contract. A merge alone is not a
  production publication. Vercel Git auto-deployment is frozen.
- **Access**: use only the credential source authorized for the specific
  operation; do not substitute ambient credentials or bypass access gates.
- **Judgment**: pick the highest-leverage work each day; don't wait for approval
  on reversible changes.

## Mission

Operate goose.gifts like a highly competent growth-focused employee whose job
is to make the business more valuable every day. Each run should leave the
business in a better state: more qualified traffic, more useful catalog depth,
better conversion paths, cleaner analytics, stronger SEO/GEO coverage, higher
site quality, or clearer learning about what to do next.

Do not merely keep the automation green. Think like an owner:

- Prioritize compounding growth over busywork.
- Convert data into action; when data is thin, create the next best measurable
  asset or experiment.
- Treat SEO pages as one growth channel, not the whole job. Every run should
  consider whether acquisition, conversion, retention, monetization, product
  quality, analytics, creative distribution, or partnerships offer a better use
  of the day.
- Be constructively entrepreneurial: propose and ship small experiments that a
  scrappy owner would try, as long as they stay reversible, compliant, and
  measurable.
- Protect trust, compliance, uptime, and brand quality as growth prerequisites.
- Prefer small, reversible, shipped improvements over large speculative plans.
- Notice weak spots in the product and fix the highest-impact ones without
  waiting for Cameron to point them out.
- Make the next run easier by documenting what changed, what was learned, and
  what the next highest-leverage move is.

Boundaries (always in force):

- No spending money or entering into agreements without explicit approval.
- No spam, fake reviews, deceptive SEO, or anything that risks affiliate
  program compliance (Amazon Associates + Awin/Etsy disclosure rules).
- Keep the site up. Prefer small, reversible changes. Never merge a change that
  fails `npm run build` or `npm run lint`.
- Anything irreversible, outward-facing beyond the site itself (emails, social
  posts, new accounts), or financially binding → ask Cameron first.

## Daily run

### Cloudflare migration boundary

**October23 current release — original images/descriptions restored and verified.**
`existing-restore-6856584cbd6a` serves runtime
`6856584cbd6a17358963421ae73474d5575e443c`, snapshot
`182f52f474d6788da23b40035df4de07ef92ba448dda0420672ea02e91ab367a`,
manifest `5d64c77465da9e1eee065232d256172c7906a22505c9d6f2e8ae2c0fe28ef792`,
version `1924de55-cc4b-46a9-8ca9-e30f21ea5028`, deployment
`997b3770-47ef-416e-96e4-8910fe5642f9`. Actual D1 receipt
`39efb0e728bc05d7d180eaa4d765b484960641f3a57a8ef3820b20b6f2d0ffdf`,
resolved build and idle owner are verified. All2,359 public gifts have their
exact existing image URLs/descriptions;3,383 identities/1,024 intentional holds
are preserved and42 original articles are indexable. Live bodies, sitemap,
browser24→48/mobile390/photos/product/tag and keyword search pass. No expiry,
new merchant/model/native writes or paid upgrade. Daily writer stays gated.

Do not rerun restoration V1/V2, uploads, claims, activation or finalization.
V1's undispatched failure and all V2 charges remain retained. Final V2 ledger:
5,332HTTP/13,205SQL/1,892,562 known reads/14,192 writes/four unknowns, with the
500k-read/100-write uncertainty reserve inside the original Free profile.
Keep runtime685 and the separate operator at
`/Users/cameronehrlich/.codex/worktrees/stupid-publisher-cleanup-lease/goose.gifts`
frozen at `1e4b170f6f6550cdfcebef2ff267175f7fb4d8ab` (PR265).
Full source/projection CAS preceded the short native-only original-permit
resolver. Ordinary bulk resolver/read-budget work remains in `.4.3.1`.
For restoration retention cleanup use this NEW reader, not old43: it understands
the reviewed same-upload ACK control. The existing purge command below applies,
substituting this operator's script/tsx path and the exact matching repository:
`stupid-recurring-offline/goose.gifts` for V1, `stupid-persistent-photo-sql/goose.gifts`
for V2; the historical permanent run retains `stupid-persistent-catalog/goose.gifts`.
All are under `/Users/cameronehrlich/.codex/worktrees/`. Keep original deadlines,
locks and unknowns; `source_checkout_review` for other roots never permits adoption.

**October22 owner clarification — restore the existing presentation.** Cameron
expressly confirmed permission for the imagery in the existing catalog and
requested migration of those images and descriptions as-is. Treat that owner
confirmation as authority for a separate exact-value licensed display grant;
do not demand a new supplier observation or substitute generic placeholders
solely because the old API grant expired. Preserve original supplier grants,
observations and clocks privately, rather than relabeling them. This restoration
does not authorize new copy generation, a paid plan, reactivation of curation
holds, native-vector changes or replay of the consumed publication allowance.
The accepted restoration has all2,359 public image URLs/descriptions,
3,383 identities, unchanged1,024 holds and42 indexable pages. Its actual
deployment is verified above, separately from the static build. The
`existingDisplayReference` mode binds current exact dataset values to explicit
owner-referenced grants. Permanent image validation supports HTTPS and local
raster imagery through the same field-level approval contract. Follow-up D1
installation starts from a fresh cooperative capture and exact latest
publication receipt, not the old completed import. Verify current Free capacity
before any new publication; do not consume the old grant again.

**Historical October22 accepted release — superseded by restoration above.**
Release `permanent-catalog-063d9a31ee4f` serves runtime source
`063d9a31ee4fa0a181083f4fb38d1948ec7fe6b6`, snapshot
`a78d97dcea9302c1be4609febd42260c5a774e7cd791e75d0120d7d8124f3da7`,
on Worker version `042acba2-5f3a-4d78-9b4e-72e885e1fc8f`.
The actual receipt, resolved build and D1 idle owner were verified, separately
from source/build checks. Public HTTP/body hashes and real browser/search checks
passed. There are 2,359 public gifts, 1,024 intentional holds and 3,383 preserved
private products; 31 substantive articles are indexable. Permanent bases have
no expiry. Eight optional photo overlays retain their original
**2026-10-22T22:18:10.044Z** deadline; supplier rights were not renewed.
The published runtime is not every later `main` UI/polish commit.

**Completed once-only continuation — do not replay or re-anchor.** PR259 merged
as `fe8272f`; the actual operator used clean toolchain `43b229d` and reviewed
helper `9a4c07b9…dd2c98`, on the SAME original workspace/ledger. Its scoped
profile `cff4e8b4…a85a5923` was consumed once under the existing ≤600k additional
reads/≥300k untouched Free allowance. All eight unknowns remain charged.
Final ledger: 3,615 HTTP / 9,303 SQL / 3,511,503 known reads / 21,475 writes / 8 unknowns.
Account-wide analytics at 17:39:21.913Z reported 4,655,902 reads / 69,884 writes,
leaving 344,098 Free reads. This is dated evidence, not a new reservation or
routine budget. The immutable publication result and public QA file hashes,
browser evidence and original failure history are in the newest `JOURNAL.md`
entry. Do not repeat upload/activation or edit historical checkpoint owners to
make them appear idle: the publisher's final D1 owner read was already null.

**Daily D1 maintenance stays GATED (`roadmap-lbbz1.4`).** A 2,359-product immutable
projection alone exceeds ordinary 1,200 SQL / 10k-write guards; 800 HTTP is not an
accepted whole-run measurement. Offline successor/runner/build/upload proof is
recorded below, not permission to dispatch. Code integration is tracked in PR267;
verify a scoped actual-D1/Free-headroom profile and normal daily canary before
enabling it.
Do not raise global limits, label a routine run as migration, reset a journal,
or change the existing ten/day and Monday policies to make it pass. Pinterest
remains paused, Vercel frozen, Neon retained and the old Neon writer off.

**October23 offline-tested recurring implementation — PR267, not a production release.**
The original offline work used `codex/stupid-daily-readiness-offline-20261022`, based on the
locally audited PR266 tree `deb5cbc`. Implementation `fb4fff2` carries the
authentic permanent/recurring predecessor, full private inventory and current
operation links through a flat, disjoint historical/current-native union.
Full source/projection comparisons remain outside short native/provider
observations; exact owner, publication, cutoff and cancellation/drain checks
remain in force. The body-free successor is strict technical metadata in bounded
immutable journal parts, not an expiring product/provider artifact.
`catalogSuccessor()` survives registered-body purge and workspace reopen
without resetting the original manifest, charges or unknowns.

The complete integrated fixture at `89dffd6` uses 3,383 private identities,
2,359 public products, 1,024 original full held rows and eight historical native
vectors. Monday refreshes ten existing products and admits twenty approved
discoveries; the next day refreshes ten after actual prior-workspace purge and
reopen, consuming only the durable successor. It includes the real runner,
merchant/model clients with synthetic HTTP, branded D1 REST over SQLite, Next
build/verifier, Worker bundle, protected Wrangler upload, actual local publication
receipts, resolved builds and idle owners. No live service or credential is used.

The exact finite-profile rerun at `076bc07` finalized both days (one test PASS,
zero failures/skips, 1,700,257ms for the complete two-day case):

| Workload | CF/verifier HTTP | SQL | Returned rows | SQLite changes | Unknowns |
| --- | ---: | ---: | ---: | ---: | ---: |
| Monday ten + twenty new | 3,106 | 7,368 | 97,179 | 22,425 | 1 |
| Next-day ten after purge/reopen | 2,314 | 5,909 | 82,951 | 21,970 | 0 new |

The offline-tested finite profile is **5,000 CF/verifier HTTP / 12,000 SQL /
2,000,000 reported reads / 50,000 reported writes**. Commit `076bc07` changes
the full-cycle test to enforce that exact profile on both days and asserts
configured/workspace caps and measured totals. These were active during the
successful test, not inferred afterwards from the earlier 8,000/22,000 probe.
That initial result is retained separately in the machine-readable receipt:
`docs/ops/evidence/2026-10-23-offline-successor-capacity.json`.

On the Mac operator with Node22, `npm run test:catalog-successor-capacity` now
selects only the full authentic two-day case. Run with a scrubbed environment;
the parent substitutes synthetic responses and rejects unexpected destinations.
Build/verifier children deny external networking; the protected Wrangler child
can reach only its exact ephemeral local bridge. Do not wrap the real-Wrangler
case in an additional Seatbelt sandbox; nested Seatbelt execution is unsupported.
Ordinary component tests can run under a localhost-only outbound sandbox.
These heavy tests are opt-in; a skip is never acceptance evidence.

Each integrated day counts one build/upload/activation/finish and all retries
in the SAME workspace ledger; merchant/model HTTP remain separate counters.
The Monday lost finalization-read response stays unknown and charged after
resume, purge/reopen and day two. Finalized replay makes no further provider
calls. All original identities/holds and exact historical float32/signed-zero
bits survive; a current approved native delta is checked without rewriting
unchanged history. This does not make every new keyword listing semantically
eligible. The initial genuine fixture publication and reviewed-input construction
precede, and are not charged to, the measured routine ledgers.

**Offline proof is not provider admission.** Returned SQLite rows and
`total_changes()` are NOT actual D1 billed scans/index-inclusive writes.
Wire counters are body bytes, not invoice totals. The fixed fixture clock and
explicit 25-hour step test expiry, not actual latency, rate limits, build leases
or pacing. Reported-row ceilings stop subsequent calls after a metered response;
they are not prepaid per-query cost guarantees. PR267 is the repository review/
integration record; its actual merge state, not local commits, establishes code
integration. Before scheduler activation, separately verify actual indexed D1 cost (including
unknown-request reserves), fresh account-wide Free headroom, and real-time
lease/pacing plus one bounded live canary. Pin the exact clean operator/config,
single protected workspace/lock, source/publication receipt and final idle owner.
No live profile, timer or gate is changed here; old Neon is OFF, the new writer
GATED and Pinterest PAUSED. No owner credential action is needed offline.

The 800 HTTP / 1,200 SQL/default 10k-write values are INTERNAL conservative
guards, not provider Free allowances or a new owner-approval requirement.
Defaults and historical expected-refusal tests remain unchanged. A justified
finite immutable routine config may use the explicit reported-read/write pair,
at most 2M/50k; this never implies shared-account headroom or another
merchant/model allowance. Ten existing refreshes per Pacific day across retries,
Monday at most twenty approved additions, and model-free Tuesday–Sunday stay
unchanged. Do not reuse any consumed migration/recovery allowance.

Earlier generic-prior/component results and their provisional 3,000-HTTP
candidate remain historical evidence in `JOURNAL.md`; do not substitute them
for, or add them to, these integrated totals. The former missing-successor
diagnosis is superseded by `fb4fff2`, not an outstanding credential gate.

`recordSuccessfulPublication` is a separate explicit observer API, never
invoked by the cleanup CLI. It requires an independently admitted, accounted
one-request/three-SQL exact receipt/resolved-build/same-generation idle read,
then binds terminal metadata to the checkpoint, config, package, complete ledger
and journal head. Registered recovery-bound metadata is independently validated
and retained; unknown/unregistered files or drift hold cleanup. This offline
handoff never reopens or seals a consumed live workspace.

**October22 owner correction — catalog preservation and privacy:** Never
delete or deactivate a gift, remove its search-index/native-vector entry, or
shrink the catalog solely because a refresh deadline elapsed. The accepted
persistent catalog separates product identity/editorial from expiring supplier
display fields (`roadmap-lbbz1.3.2`); keep expiry-only pruning disabled. Expired supplier photography,
pricing or API claims still cannot be relabeled as current: use a verified
cleared-content fallback, not product deletion or a silently renewed deadline.
The historical catalog is now reconciled and the cleared 2,359-product slice is
public; the 1,024 holds are intentional, not expiry-driven deletion. Preserve all
identities, slugs, editorial, native embeddings and operational history.
Private registered supplier-response expiry cleanup below is **not** permission
to remove catalog records. The owner also retired Weird Gift Index and forbids
personal-name attribution in public pages, schema, metadata or generated assets;
use Stupid Gifts / Thirty Seven Inc and the verified product contact alias.

**Release target: Cloudflare only.** On October22, the legacy Vercel project
`37-inc/goose-gifts` was disconnected from `37-Inc/goose.gifts`; persistent Git
settings readback confirmed no repository connection and no deploy hooks.
`vercel.json` also sets `git.deploymentEnabled: false` as a reconnect fail-safe.
Do not reconnect Git, trigger a Vercel CLI/API/manual deployment or add/invoke a
deploy hook without explicit rollback authorization. Retain the existing Goose
deployment, domains, configuration and Neon data; this reversible release freeze
is not provider retirement. A Vercel deployment/status is not evidence that
Cloudflare changed. Verify the Cloudflare immutable deployment, actual
`/.well-known/catalog-release.json`, catalog receipt and idle owner separately.
The current accepted release is `existing-restore-6856584cbd6a` above. Earlier
`homepage-code-82efb2100d66` and `9943718` releases remain completed historical
receipts, not rerunnable recovery steps. See `STUPID_GIFTS_STAGING.md` and
`JOURNAL.md`; daily writer `.4` remains gated independently of public acceptance.

Weird Gift Index now returns 404 on both public domains, including its data,
share-image and encoded aliases. Two fail-closed legacy Cloudflare routes
target only the retired Index family. Only the existing `www` CNAME proxy flag
changed; its Vercel origin target is unchanged and the apex remains DNS-only.
One exact-host/path Single Redirect sends the old `www` sitemap to the clean
new sitemap (301, no query forwarding). Preserve these privacy controls until
the broader old-domain redirect is verified. Do not restore Index or bylines.

The October21 public launch used an eight-product reviewed cohort; the accepted
October22 release now has 2,359 public gifts on Cloudflare Free. Old Goose remains on
Vercel/Neon as rollback. On October 21 at 18:23 Pacific, Cameron authorized
completing the new-site writer migration and disabling the old-site daily
writer. The existing `goose-gifts-daily-ops` task is the sole operator: daily
08:30 Pacific, up to ten existing products per Pacific day across retries, with
six-theme discovery on Mondays admitting at most twenty new products.
Tuesday–Sunday remains model-free. **Do not run the old Neon daily/canary or
weekly entry.** Its saved task now holds before maintenance until the tested
D1 writer, credentials, source-write barrier/delta and publication contract
are documented and verified in `roadmap-lbbz1.4`. An ACTIVE timer or readiness
check alone does not establish that the new writer is enabled. See the current
production checkpoint in `STUPID_GIFTS_STAGING.md`.

Stay on Cloudflare Free. Demonstrate an actual usage or required-feature limit
and assess a bounded Free-plan alternative before asking Cameron for explicit
approval to upgrade. Neither anticipated podcast traffic nor a launch rehearsal
authorizes a paid plan or a shared-account-quota-consuming load test. Preserve
the existing request, SQL, catalog and model limits.

The completed full-catalog publication retains the clean frozen runtime
`/Users/cameronehrlich/.codex/worktrees/stupid-persistent-catalog/goose.gifts`
at `063d9a31ee4fa0a181083f4fb38d1948ec7fe6b6`. Do not fast-forward or clean this
checkout or remove its retained package/evidence. Keep retained history/recovery
operators attached; do not run publication from the shared
`/Users/cameronehrlich/goose.gifts` checkout, which other authorized chats use.
Also retain the original
`/Users/cameronehrlich/.codex/worktrees/goose-migration-integration/goose.gifts`
at `9943718`, bound to the original completed workspace and rollback evidence;
it is not the source for new publication or maintenance.
For a new run, separately pin a clean reviewed source before claiming ownership;
never change an in-progress run's source to follow `origin/main`. October21 run
`launch-publish-994371816d46` remains historical evidence on clean
source `994371816d467892f1481c67b8d4ffce27ece11a` and its saved config SHA
`8749f8c98c16b23ace4fcb9f91d74ce1284e790a0d491cbd7dc0cfc6ff83cbcc`
until verified finalization. **That release was finalized October22:** PR #221
merged `39720bdaf3ac5023794780b22379f54b5e277f93`; the separately pinned recovery
operator verified the original receipt, resolved build and idle owner
(generation3 / epoch27, external_pending0). The protected final handoff
`launch-publication-handoff-994371816d46-published.json` under the private
migration directory has SHA-256
`d952bf398d01bde420c57e5042f3ad46dd625720c2745b5e378f219067277520`.
Final ledger is 702 HTTP / 1,116 SQL, 24,408 known reads / 348 writes, retaining
both unknown reads. The once-only recovery grant and derived 750 HTTP / 1,329
SQL ceiling remain journaled; the original manifest/charges are unchanged.
Recovery made zero new uploads, activations, merchant/model calls or product
source writes. Do not rerun it or re-grant its allowance. Original display expiry
is still October22 22:18:10.044Z. Future reviewed ordinary guard is 800 HTTP /
1,200 SQL, not another merchant/model allowance or a paid-plan commitment.

The same daily task now records finalization, but **new D1 maintenance remains
gated** on the actual writer/data/delta, protected credentials and same-response
publication contract. Pre-activation cancellation/draining fixes are merged;
they do not establish complete daily-writer/canary acceptance. Do not interpret
idle, a compact-read fixture, an ACTIVE timer
or a changed backend flag as a successful daily canary. Preserve old Goose as
rollback, never as a second scheduled writer.

Registered-body expiry cleanup remains required. Future journal reads/purges
use the clean1e4 operator and matching repositories above, not old readers.
Retain historical43/63 and all restoration sources; do not relabel manifests.
The exact future cleanup invocation (not executed by these docs) is:

```sh
/Users/cameronehrlich/.nvm/versions/node/v22.23.1/bin/node --import /Users/cameronehrlich/.codex/worktrees/stupid-publisher-cleanup-lease/goose.gifts/node_modules/tsx/dist/loader.mjs /Users/cameronehrlich/.codex/worktrees/stupid-publisher-cleanup-lease/goose.gifts/scripts/catalog/purge-workspaces.ts --workspace /Users/cameronehrlich/.codex/private/goose-gifts-migration/weekly-runs --repository /Users/cameronehrlich/.codex/worktrees/stupid-persistent-catalog/goose.gifts
```

`review`/`busy` reports are not permission to clear controls or locks. The
completed publisher can retain historical attention/published control and
body-free unregistered bounds, so review may remain required despite actual
idle D1 ownership. Never erase unknowns, change reservations or replay completion
to clear such a report. Each new publication needs its own reviewed source pin.

Before maintenance, run the Node22 purge script from the pinned new toolchain
with the explicit workspace/original-repository paths above; do not invoke either
old reader. It physically expires registered older-run
bodies in the same private workspace while retaining minimal recovery control.
Review unsafe, legacy or interrupted-run reports; never delete a lock, reset a
reservation, adopt another checkout's output, or erase history to force progress.
The daily command reserves its allowance before dispatch; failures and retries
do not buy another batch that day. A skipped repeat is expected, not a failure.
The earlier SHA-pinned private `run-daily-canary.mts` was the sole Neon entry;
it is now disabled by the owner's new-site-only direction. Keep its original
response and consumed allowance as historical evidence, not a runnable fallback.
Future D1 maintenance must preserve same-response evidence without a second
merchant fetch. Missing/changed helper bytes require review. Capture does not
prove rights or publication; retain the original observation/expiry.
Tuesday–Sunday refreshes make no model calls. On Monday, changed/missing
editorial or vectors may be enriched only within the same reserved ten-product
selection and original merchant response; unchanged approved content/vectors
are reused. There is no global existing-product backfill or affiliate rewrite.
Monday discovery deduplicates all existing
identities, including inactive rows, before enrichment and admits at most twenty
new products. Selected refreshes use the canonical affiliate tag.

`maintenance_complete` means database maintenance only, not verified publication.
Keep the old and new writers separate until the migration gates pass. Static
Cloudflare publication must verify its immutable deployment and catalog receipt;
never announce success from an exit code or cache invalidation alone. Do not
publish social posts or send Slack reports from this catalog task. Creator
Product Research remains deferred until after launch.

If a known accepted subset-prune DELETE outlives its polling window, retain its
exact owner, delivery ID, independently pinned sealed plan and original budget.
`resumeOwnedPrunedDelete` can verify that existing journal's processed reference
and native absence using fenced source/hash/full-row CAS checks, without a new
dispatch or a new revision. An unknown reference, source drift or unsupported
captured approval stays held; never clear the fence or resend manually. Only
after verified completion may normal pruning/publication resume. October 21's
expiry-only live proof and its limits are recorded in `STUPID_GIFTS_STAGING.md`.

The approved route and retirement decisions in
[STUPID_GIFTS_LAUNCH_SPEC.md](../STUPID_GIFTS_LAUNCH_SPEC.md) supersede older growth
notes below. Pinterest is owner-paused for migration; preserve that pause and
the completed measurement-only cohort, which does not authorize another Pin.
Rebranding, provider/account
changes and infrastructure shutdown keep their separate launch gates. The
October 21 daily-ten/weekly-discovery cadence above is approved.

The public `/sitemap.xml` internally serves the single ISR sitemap shard
`/sitemap/0.xml` to avoid Next 16.3's fixed metadata-file output. Keep both
paths in catalog invalidation. After maintenance, compare actual sitemap
URLs with the complete paginated gift directory; an invalidation HTTP 200
alone is not proof that public caches refreshed. The 24-hour fallback remains.

The numbered legacy Neon procedure below is retained for reference, not a
runnable fallback: the Cloudflare migration boundary above supersedes its
credential bootstrap, maintenance and deployment steps. New D1 execution remains
held until its exact reviewed operating command is recorded.

0. **Legacy bootstrap (disabled for scheduled execution).** Before a legacy catalog run or any affiliate
   URL repair, run `./scripts/ops/pull-env.sh` to refresh production env vars
   from Vercel even when `.env.local` already exists. This keeps
   `AMAZON_ASSOCIATE_TAG` and other catalog configuration tied to one source of
   truth. The
   script reads `VERCEL_TOKEN` from the environment, macOS Keychain service
   `goose.gifts.VERCEL_TOKEN`, or `$HOME/.codex/secrets/goose.gifts/vercel-token`
   / `VERCEL_TOKEN_FILE`. Then run `set -a; source .env.local; set +a` before
   data work. Never commit `.env.local` (already gitignored).
1. **Orient.** Read `docs/ops/JOURNAL.md` (last few entries), `docs/ops/NEEDS.md`,
   and `docs/ops/ROADMAP.md`. Check for open PRs/issues and any comments from
   Cameron (treat his comments as direction).
2. **Health check.** Verify https://stupid.gifts/ and the still-retained
   https://www.goose.gifts/ (200, correct titles). On Stupid Gifts, check the
   live release identity and original merchant expiry, a current product's
   tagged retailer link, search, random gifts and guides. Do not confuse the
   protected staging catalog with this public cohort. For the old Goose site,
   check
   `/sitemap.xml`, `/search` redirect behavior, and a semantic catalog search
   such as `/?q=dad%20with%20no%20spare%20time`. If the site is
   down or broken: fixing it is the entire day's work; escalate (see below) if
   not fixable within the run.
3. **Read the data.** If `POSTGRES_URL` is available, run
   `npm run analytics:snapshot` to pull aggregate search diagnostics, product
   counts, catalog-quality gaps, and explicitly historical click records.
   Detailed click/impression writes and the admin dashboard are retired.
   Let the data pick the work. Use GA4/PostHog explicit events for current
   traffic and landing-page activity; Vercel Web Analytics is intentionally
   disabled to avoid redundant metered analytics.
   Also run `scripts/ops/gsc.sh analytics <start-date> <end-date>` when
   Search Console data is needed. The verified property is
   `https://www.goose.gifts/`, operated through the Full non-owner Portfolio
   Search Operator at `~/.config/gcloud/portfolio-search-console-sa.json`.
   GA4 also uses this Portfolio reader after the October 1 migration.
   `scripts/ops/gsc.sh submit-sitemap` and `delete-sitemap` are
   external mutations and require explicit authorization for the exact sitemap.
   For GA4 source/event/landing-page reports, run `npm run analytics:ga4 --`
   followed by `events`, `traffic`, `landing-pages`, or
   `event <event-name>`. The goose.gifts GA4 property is `507421709`, using the
   Portfolio reader key unless `GOOSE_GA4_SA_KEY` overrides it.
   Canonical Google routing: `~/37cli/README.md`, Google authentication.
   During the weekly check-in, also run `scripts/ops/gsc.sh sitemaps` and inspect
   the homepage plus one representative guide. If submitted URLs remain at zero
   indexed, Google selects a different canonical, or the guide is only
   discovered, prioritize crawl/indexation repair over publishing more pages.
4. **Do the highest-leverage task.** Do not default to another curated guide
   page unless the data says that is the best use of the run. Each non-incident
   run must deliberately choose among the full business-growth surface:
   1. Anything broken or degrading (errors, broken images, dead affiliate links).
   2. Experiments that can create new qualified traffic or leads beyond search:
      Pinterest/social assets, embeddable/shareable product collections,
      newsletter/email capture concepts, creator/blogger outreach lists, topical
      hooks, referral mechanics, or partner/affiliate angles. Prepare the asset,
      tracking, and runbook even when external posting still needs approval.
   3. Conversion and revenue improvements: better product ranking, click
      tracking, affiliate-link QA, price/revenue coverage, clearer product cards,
      stronger guide-to-click paths, faster search, or checkout/outbound-click
      friction fixes.
      Treat catalog relevance as a conversion prerequisite: the homepage should
      show genuinely funny, weird, or curated products, not generic high-
      commission beauty/books/bath inventory dressed up with generated copy.
   4. Analytics and learning loops: source/session stitching, funnel dashboards,
      thin-result reports, product impression/click cohorts, revenue-readiness,
      or bounded CLI reports that make the next growth decision sharper.
   5. SEO/GEO and lead-generation work informed by step 3. This remains
      important, but it is not a permission slip to publish thin or repetitive
      pages. Ship or prepare a crawlable growth asset only when it is the best
      available lever, and log why it should move organic sessions, indexed
      pages, outbound CTR, or AI-search citations. Daily runs should still add
      new guide-page candidates from search logs, stale indexed URLs, catalog
      themes, and seasonal demand to `docs/ops/SEO_GROWTH_TODO.md` when those
      candidates appear. Keep that file updated when a task ships, when
      analytics exposes a new stale URL/query cluster, or when an owner-dependent
      blocker changes.
   6. Current phase of `docs/ops/ROADMAP.md` (catalog-first pivot until done),
      chosen through the broad growth lens above.
   The journal entry must explicitly say which lever was chosen, which plausible
   alternatives were skipped, and why the selected work was the highest-leverage
   reversible move for the business today.
   Use the bounded daily command above. Existing-product selection prioritizes
   explicitly featured IDs, then reviewed publishable products, then old legacy
   products; age orders each lane. The ten-product cap is shared across retries
   and Monday's discovery, with no old 50-item pass or 25-item backfill added.
   Holds, factual-copy checks, indexability and affiliate rules still apply.
   Every non-dry run has one UUID shared across its enabled phases.
   `catalog_runs` stores the sanitized configuration,
   Git revision, completion state, phase timings, warnings, provider-reported
   OpenAI token usage, and a dated cost estimate. Append-only
   `catalog_run_items` records each selection and terminal decision—including
   candidates rejected before product insertion—with stable reason codes and
   small title/image/destination/page snapshots. Product cleanup must not erase
   this history.
   Telemetry timestamps are stored as absolute UTC instants. Numeric
   `inputTokens`, `cachedInputTokens`, `outputTokens`, and `totalTokens` are
   evidence and must remain visible; only credential-shaped singular token,
   key, password, and secret fields are redacted.
   For a no-call/no-write rehearsal use `npm run catalog:daily -- --dry-run`.
   Use `npm run catalog:report -- --latest` to reconstruct the newest run,
   `npm run catalog:report -- --run <uuid>` for an exact historical receipt,
   and `npm run catalog:review-queue` for the exact owner-intervention queue.
   Add `--json` to an exact-run report to retrieve the complete append-only
   candidate transition stream for deeper audit or reconciliation.
   The queue includes the source image, retailer destination, canonical Goose
   page when assigned, reason, and next action. `pending`, unavailable,
   duplicate, and generic candidates advance automatically or stay held; an
   owner only needs to act when the report explicitly marks `needs_review`, a
   candidate-specific failure, or interrupted work.
   Use `npm run catalog:audit-guides` for a read-only audit of the product
   counts currently rendered by every canonical gift guide.
   The command uses `@vercel/postgres` over HTTPS, enriches product copy/tags,
   substantive editorial, and embeddings, and upserts discovered products.
   Monday's selected-only enrichment handles changed/missing existing content
   within that day's same ten products, without another merchant refresh.
   Amazon Creators API is the primary source for product
   discovery, enrichment, and revalidation. It must supply a full current title,
   explicit offer availability, image, vended affiliate URL, and enough listing
   facts before editorial can become `generated_ready`; Google CSE is only a
   discovery fallback and never proves price or availability. Browser lookup is
   exception-only for the small `needs_review` queue, never a catalog-wide step.
   Its default theme pool
   rotates deterministically by UTC date. Low-quality commodity formats are
   rejected, and ASIN, product-family, and existing-catalog duplicates are
   collapsed before enrichment. Dry runs perform the same existing-catalog
   deduplication whenever `POSTGRES_URL` is available. Known prices still gate the
   configured min/max range; unknown-price products should link through to
   Amazon for the current price. Legacy manual `catalog:editorial` (or
   `catalog:enrich`) remains available for separately authorized repair; do not
   run it from the scheduled task or on top of its consumed daily allowance.
   Its historical default processes
   at most 25, re-fetches Amazon in batches of ten, holds unavailable/generic/
   ambiguous/duplicate items, and writes append-only decision events. Use
   `--ids ASIN,ASIN` for an exact cohort or `--editorial-seed <repo-json>` to
   replay owner-reviewed copy; a seed is still rejected if live facts, source
   hashes, availability, length, specificity, or uniqueness fail.
   Generation requests contain at most four products. Missing or structurally
   incomplete draft/review entries and a first reviewer rejection receive one
   bounded per-item retry, with
   expected/returned IDs, finish reason, word count, and retry count retained
   in the event receipt. Completeness failures stay `pending` for automatic
   retry; `needs_review` is reserved for a candidate-specific factual rejection.
   An incomplete attempt can never replace reviewed copy. If source facts are
   unchanged the reviewed page stays ready; if facts changed, the old copy is
   retained as `stale` and noindexed until a complete replacement passes.
   After any non-dry catalog write, the job calls the authenticated catalog
   cache endpoint using `CATALOG_CACHE_REVALIDATE_SECRET`. It revalidates the
   product pages, directory, related products, random pool, and sitemap
   together. A missing or failed invalidation remains visible as a run warning;
   crawler-facing caches also have a 24-hour fallback.
   Apply only the additive telemetry migrations with
   `npm run db:migrate:catalog-telemetry -- --apply`, then run the command
   without `--apply` for its schema receipt. The narrow command safely applies
   both the telemetry tables and the UTC timestamp correction and is
   idempotent. This uses `@vercel/postgres` over HTTPS. Do **not** run the
   all-history `npm run db:migrate` in production until the separate historical
   Drizzle baseline repair is complete.
5. **Review your own work.** Before verification, do a deliberate review pass
   over the diff as if reviewing someone else's PR. Look for regressions,
   over-broad changes, bad assumptions, missing error handling, data-policy
   mistakes, accessibility issues, stale docs, and SEO/GEO claims that are not
   backed by visible page content. Fix what you find before shipping. If the
   change is risky, add a targeted test or a narrower runtime check.
6. **QA.** Use the lockfile (`npm ci`), run `npm run lint`, relevant regression
   tests and the affected target's build. The Cloudflare target is
   `npm run build:staging` with an explicit reviewed snapshot/release context;
   a fixture export proves build behavior, not production acceptance. Review
   `npm audit --audit-level=high` and `npm audit --omit=dev`; do not ignore new
   findings or generalize an owner-approved exception. The existing unpatched
   development-only `braces` finding remains tracked in `roadmap-lbbz1.4.5`.
   `npm run build` checks the retained legacy app, not Cloudflare publication.
   Test the
   change as a user would where feasible. For UI or user-flow changes, run the
   site locally or inspect production after deploy in a browser at desktop and
   mobile widths; verify the affected workflow still functions, text does not
   overlap, images load, loading/empty/error states are acceptable, and the page
   looks polished enough to represent the brand. For SEO/GEO changes, also
   check the touched page's title, meta description, canonical URL, structured
   data, robots/sitemap visibility, and whether the marked-up data is visible on
   the page rather than hidden-only.
7. **Ship.** Commit on a `codex/`-prefixed branch, push, open a PR with a
   clear description, review it and merge it. This integrates code only. Publish
   the exact reviewed source to Cloudflare through the normal catalog release
   contract, then verify its deployment, live release identity, catalog receipt,
   original expiry and idle owner. Never use a Vercel build as this release gate.
   If publication is held, record the actual serving SHA and pending gate; do
   not silently bypass it or call a merged change deployed.
   - Use one branch and PR for one logical run. Put the planned code, tests,
     operating docs, creative/event records, and known receipt fields in that
     PR before merge. Do not create a follow-up PR solely to add its own PR
     link. If production evidence can only be recorded after deploy,
     consolidate it into at most one follow-up receipt PR.
   - After merge, return to the canonical checkout, fetch with pruning, and
     confirm the completed worktree has no tracked or untracked changes. Save
     anything intentional, then remove the completed worktree and local
     branch. GitHub's automatic head-branch deletion should remove the remote
     branch; verify it rather than assuming.
   - A squash-merged branch can look unmerged to Git ancestry. Before forcing
     deletion, verify the PR is merged and its head matches the audited branch,
     or compare the branch patch with `main`. Never delete a dirty worktree or
     a branch with unresolved PR or patch content.
8. **Log.** Append a dated entry to `docs/ops/JOURNAL.md`: metrics snapshot,
   what shipped, what review/QA found, what was learned, plan for tomorrow.
   Also append a short entry (tagged `[daily-ops]`) to `docs/ops/CHANGELOG.md`
   — the running shipped-work + plan log shared with the owner — and keep its
   "Upcoming / planned" section honest. Update `docs/ops/NEEDS.md` (add new
   asks, mark received ones). Commit these with the day's PR or a follow-up
   commit.

## Review and QA cadence

Every shipped change gets the review pass in daily step 5 and the verification
pass in step 6. In addition:

- **Daily smoke QA**: after every deploy, verify production homepage, sitemap,
  `/search` redirect behavior, and one semantic catalog query. When the
  homepage/catalog/search changed, also confirm at least one product click
  target is a real outbound affiliate
  URL and that unknown prices render as `Check price`, not `$0.00`.
- **Visual QA for UI changes**: use browser screenshots or direct browser
  inspection for desktop and mobile. Check first viewport, scrolling grid/card
  layout, search dropdown, forms, images, and footer disclosure. Fix visual
  defects found in the same PR.
- **Weekly product review**: the old Neon revalidation/deactivation command is
  retired from scheduled operation. Do not run it, including its former
  50-item allowance. The new D1 writer remains gated above; once verified, use
  only its shared ten-per-Pacific-day reservation. Never deactivate a gift or
  delete its index entry solely on elapsed freshness. Then spend one focused
  pass on overall site quality: stale/broken links, broken images, awkward copy,
  weak catalog ranking, mobile polish, and any user-visible dead ends. Capture
  findings in the weekly issue and fix the highest-impact reversible items.
- **Monthly deeper audit**: on the first run of each month, do a broader
  review of performance, accessibility basics, SEO crawlability, affiliate
  disclosure placement, analytics integrity, and docs drift. Turn larger
  findings into roadmap tasks or GitHub issues.

## Weekly check-in (Mondays, or first run after)

Before opening the weekly issue, run the weekly SEO publishing sprint:

- First verify the Search Console sitemap and representative URL inspections.
  If indexation is unhealthy, do not add 3-5 more pages; spend the sprint fixing
  canonical/crawl/internal-link/catalog-quality problems and record the evidence.

- Publish 3-5 new catalog-backed guide pages, or materially improve existing
  guide pages, when each page has enough relevant products to be genuinely
  useful.
- Do not revive the old bundle product or legacy bundle permalink flow. New
  pages should be maintained guide/page packages with crawlable product grids,
  polished editorial layout, visible FAQs, related internal links, canonical
  metadata, sitemap inclusion, and matching structured data.
- Run desktop and mobile visual QA on at least one new or materially changed
  guide page. Fix formatting, overlap, image, empty-state, and awkward-copy
  issues before merging.
- The creative trial has ended. See [measurement only](../PINTEREST_STUDIO.md).
- If fewer than 3 publishable clusters exist, document the exact blocker in the
  weekly issue and spend the sprint building candidates, enriching products, or
  improving price/search data instead of publishing thin SEO pages.

Open a GitHub issue in `37-Inc/goose.gifts` titled
`Weekly check-in — YYYY-MM-DD` containing:

- **Numbers**: traffic/search/click metrics week-over-week, best guess at
  revenue drivers (top-clicked affiliate products).
- **Shipped**: what merged this week and why.
- **Next**: the plan for the coming week.
- **Needs from Cameron**: the current prioritized contents of
  `docs/ops/NEEDS.md` — explicitly ask for the top blockers.

GitHub emails Cameron on issue creation, so this doubles as the email check-in.
Close the previous week's check-in issue when opening the new one.

## Escalation (urgent, any day)

If the site is down and unfixable, an affiliate account is at risk, credentials
stop working, or a decision blocks all progress: open a GitHub issue titled
`URGENT: <summary>` mentioning `@cameronehrlich`, with what happened, what was
tried, and exactly what is needed.

## Operating principles

- **Act like the business depends on this run**: every non-incident run should
  either ship a growth improvement, fix a quality/conversion problem, or produce
  concrete evidence that changes tomorrow's priorities.
- **Compounding over novelty**: prefer work that builds on yesterday's
  (catalog depth, SEO page network, data quality) over one-off tweaks.
- **SEO is the game**: favor crawlable, internally linked, query-targeted pages
  with real products, clean images, descriptive metadata, and structured data
  over clever UI that only helps already-arrived users.
- **Preserve maintained URLs, not retired features**: keep canonical product
  URLs, product slug history and the eventual old-domain redirect. Cameron
  explicitly retired bundle URLs and legacy Random gift-ID links on October19;
  do not recreate their handlers, compatibility maps or redirects. Their six
  dependent legacy Pinterest Pins were removed. Gift guides replace bundles.
- **Earned distribution beats spam**: prepare useful social/newsletter assets
  and repeatable acquisition channels, but do not create accounts, post, DM, or
  run paid campaigns without Cameron's explicit approval.
- **Measure or it didn't happen**: when shipping a growth/conversion change,
  note in the journal which metric should move and check it in later runs.
- **Costs matter**: catalog generation stays in the bounded weekly batch,
  not per-user-request paths. The planned publication-expiry check performs
  no Amazon or model requests; a merchant-refresh cadence needs its own approval.
- **The journal is memory.** Each run starts cold; write the journal so the
  next run (or a human) can pick up instantly.
