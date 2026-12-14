# Stupid Gifts — Catalog care

Read current canonical Beads in `~/roadmap`, the actual public
`https://stupid.gifts/.well-known/catalog-release.json`, and the hosted private
R2 `pointers/last-success.json` first. The Mac's pre-cutover
`daily-catalog-care/last-success.json` is retained history, not the current hosted
catalog pointer. Serving code and accepted catalog can differ.
Use their clean retained operator; never overwrite a newer accepted
site with an old checkout or modify a source while its run is active.

## Current mode

The Cloudflare `stupid-gifts-catalog-clock` dispatches the single GitHub catalog
workflow at 08:30 Pacific full care, 20:30 due-photo care, a 10:30 morning catch-up
and a 22:30 evening catch-up using the same respective run identities. GitHub's
cron triggers are removed. Each dispatch carries the original due timestamp, so
runner/queue delay cannot change its day. Photo-only keys use the evening slot's
UTC date; full care retains Pacific dates. Saved pending records always keep
their original day/source/config. The old
`goose-gifts-daily-ops` Codex writing timer remains paused after cutover. Never
enable both. The explicitly activated private automation policy enables scaled
due-work, daily visual admission and API homepage editing; absence/disablement
retains the legacy ten-product/Monday/model-free policy.
See [HOSTED_CATALOG.md](HOSTED_CATALOG.md)
for shadow, canary, explicit activation and single-writer recovery, and
[the approved spec](CATALOG_AUTOMATION_SPEC.md) for successor behavior.

The existing post-publication cleanup job also checks up to 100 expired runtime
objects per pass. It runs automatically. `runtimeCleanup` distinguishes removed
from already absent and reports remaining due rows and the oldest deadline.
`more_due` drains on subsequent passes. A `runtime_cleanup_pending` warning
means inspect the error code even if publication succeeded. Leave unconfirmed
rows for retry; never clear them by hand.

For public-delta runs the checkpoint itself registers its phase journal.
The two immutable files upload together before one conditional head update.
Readers still accept older separate registrations. Use the run's source (or
a compatible newer reader) for recovery. Per-request accounting, owner checks
and receipt reconciliation still run; a log line is not a committed write.

During public-delta product application, the next D1 reservation also records
the previous response's row counts. The last counts flush on exit, including
errors. Unknown responses are recorded immediately. A hard stop between calls
can leave the last row counts unknown, never zero: the request and statement
charges were already saved before dispatch. Product receipts, ownership and
retry checks are unchanged. On a new mutation, the preflight reservation and
its intent now share one journal checkpoint. D1 waits for the conditional
head commit. An already recorded intent still needs a new reservation for
each request. Compare **reserve + settle + intent journal** across versions:
the shared write is timed once under reserve. Compare full and photo runs
separately and normalize by application requests.

### November 11 speed and clock changes

- Data-only care no longer installs the isolated legacy uploader. Only explicit
  `code` recovery needs it. Application deployments remain separate.
- New runtime-data runs group native upserts (at most eight, reduced by encoded
  payload size). One acknowledged mutation covers each group; every original
  product journal, exact native bytes, source check and owner fence remains.
  Pending groups resume as groups, never individual re-dispatches. Deletes and
  frozen historical runs retain their original path.
  Native upsert transactions store each member's immutable product/source proof
  once, then compare current rows against those saved values inside the same
  transaction. This avoids duplicate large request parameters; it does not
  increase the eight-member or 512 KiB transport bounds. Large members still
  shrink the group, and failed source checks roll back the inserted intents.
  One existing exact-ID readback covers the group; no second pairwise split.
- Migration `0020` adds a source-change counter maintained by database triggers.
  A full inventory proof is reused in the same process only while that counter,
  owner and inventory digest match. Any source write forces another scan; an
  absent migration keeps the original full-scan behavior. Accounting remains
  durable and unchanged; fewer requests mean fewer accounting round trips.
- Predecessor reconstruction and inventory checks share the same process-local
  source capture while that change counter and owner still match. Any change to
  products, private product state or operation history invalidates it. Missing
  migration or a changed owner falls back to full reads; no catalog or proof is
  cached across runs. This removes repeated downloads of identical source rows.
- The separate `stupid-gifts-catalog-clock` Worker is the enabled clock. Its only
  secret can dispatch Actions on `37-Inc/stupid.gifts` (plus
  GitHub's mandatory Metadata read); it has no catalog/provider/storage binding
  and no public trigger. Token expiry: **2027-02-09**. Renew before that date.
  At cutover, disable GitHub cron before enabling Cloudflare's UTC/DST-filtered
  clock. Keep the existing morning/evening and two-hour catch-up slots, passing
  the original `scheduled_at` to the same coordinator. Never run two clocks.
- Log intended slot, actual start/delay, inventory `complete` versus `reused`,
  and native batch size/duration. A dispatch ACK is not a catalog acceptance.
- Cloudflare wake timestamps need not land exactly on `:30:00.000`. Route by
  the intended Pacific slot hour, normalize to that hour's `:30` due identity,
  and let durable run identity handle duplicate wakes. A late wake is not a
  new batch. When the pending pointer is clear and the slot's finalized success
  matches the current accepted successor, its catch-up skips catalog checkout
  and recovery. The morning staff-queue fallback still runs. A duplicate wake
  is not a second successful cycle. A lost handoff against its original
  predecessor still reconciles. Once a newer run holds the head, skip the
  historical finalized slot without claiming that its release is current.
  Disabled/non-Pacific-slot wakes emit a bounded skip reason instead
  of silently looking like successful dispatches.
- Clock and staff dispatch share one Workers-tested transport. Use `redirect:
  manual`, not unsupported `error`, and reject redirects without following them.
  Accept GitHub's current HTTP200/numeric run ID as well as legacy204. Lost or
  malformed acknowledgements stay unknown; never blindly retry the POST.
- Historical native proof and current predecessor proof share the same resolved
  transport reader. Runtime data releases require their genuine immutable runtime
  row, receipt and matching `runtime:<hash>` dispatch, not a fictitious Worker
  version. Old native groups need not be the current runtime head. Preserve their
  exact original receipt, owner, vector bytes and history.
- Catalog config uses the existing 8 MiB metadata-sized reader, not the obsolete
  32 KiB control limit. The November 11 delayed morning intent saved 34,159 bytes
  of valid config (including canonical title/editorial reviews) and failed before
  any run workspace or supplier phase. A descendant controller may start that
  exact prepared config only after proving both local and durable manifest/head
  absent. It retains the original source, hash, decisions, deadlines and run ID;
  an existing/uncertain workspace always uses normal recovery, never another start.
- Runtime publication checkpoints and ID/hash-only request/revision controls do
  not expire with supplier response bodies. They retain the original approval,
  owner, accounting and source deadlines. Resume reconstructs the exact sealed
  projection from D1; current serving still drops expired overlays in favor of
  cleared content. A runner cutoff is not a content-expiry rule. Legacy finite-
  only publications retain their freshness checks. The narrowly supported old
  pre-plan admission recovery verifies the original request's content address
  before replacing its purged body with control metadata; expired summary values
  are explicitly unknown, never guessed. No supplier/model phase is replayed.

Measured baseline: November 11 run `43016472526` started 7h29m late and the
catalog job took 3h47m48s. Forty serial native updates spanned 111m03s; four
3,430-identity scans totaled 19m01s; separate cleanup took 29m50s. Local tests
prove four native gifts share one mutation and repeated unchanged inventory
checks avoid another full scan. These are operation-count improvements, **not**
yet a measured production-duration claim. Use the next normal due-work run;
do not fetch an extra batch just to benchmark. Beads: `roadmap-lbbz1.36` and
the existing unattended observation task `roadmap-lbbz1.16.1`.

### November 15 apply/review efficiency

Maintenance observes the existing operation receipt, fenced database clock,
current product/private state and pending index IDs in one primary read for an
upsert. The original per-product atomic transaction, full source/state CAS,
immutable receipt and lost-response recovery are unchanged. Telemetry similarly
combines receipt/clock checks rather than issuing separate preflight requests.
Preparation/review read exact selected IDs in byte-bounded pages, preserving
raw SQLite numbers and each product's full hash checks. No extra writer or
parallel mutation lane is introduced.

Identical local fixtures measured ten existing upserts at 40 → 10 preflight
reads (same ten transactions and final state hash), and 300 review rows at
300 → 5 reads. These are local request-count measurements, not production
duration claims. The existing `.36.4` observation owns the next ordinary run's
actual preparation/apply/review/publication timing; do not dispatch a new batch
to benchmark it.

For preparation, compare like-sized scheduled runs. `amazon_lookup` and
`amazon_search` time real supplier calls (including photo URLs, not a separate
image download). `discovery_collect` includes search and saving candidates;
`discovery_filter` covers local selection and `discovery_photo_review` covers
visual admission. These nest inside broader totals; don't add them to
`productPreparation`. Compare phase elapsed with that timer for final handoff
overhead on fresh work only. Replayed phases retain their original timings.
Provider calls stay serial: checkpoint time counts toward the supplier gap.
After expiry registration, immutable bytes and their event can upload together;
the journal head advances only after both succeed.

The reviewed public-delta rollout is documented in
[RUNTIME_DELTA_PUBLICATION.md](RUNTIME_DELTA_PUBLICATION.md). After additive
migration0022, NEW supported runtime runs prepare outside `catalog-production`,
then apply the finite saved cohort and publish only its reviewed public changes
over the actual accepted public head. There is no private whole-catalog scan,
native-history revalidation or provider visibility wait on this short path.
The publisher refuses missing preparation; the exact source/config/run handoff
prevents concurrent journal writers. Frozen configurations retain their original
reader/recovery path. Ready staff additions get the next turn before a NEW daily
publication and are checked again afterward; no per-product matrix or preemption
framework is introduced.

The same workflow delivers saved embeddings afterward in a separate index job,
without a catalog owner or Amazon/model credentials. A pending/failed delivery
is reported separately; a cleared keyword-searchable listing stays published.
Original native vectors/history, exact readback, paid/unknown accounting and
source deadlines remain intact. Do not rerun providers to finish index delivery.

Public-delta phase journals contain only artifact references and exact mutation
owner/hash proofs. They use the existing control store, not expiring provider-body
registration; supplier bodies keep their original deadlines. Per-phase
`application` progress now separates applying saved changes from provider work
and publication. Post-publication cleanup has an explicit cancellation guard so
the unused skipped preparation lane cannot silently skip cleanup. It stays in
its separate queue and never gates an accepted release.

Runtime-data publication records acknowledged derived-index upserts without
waiting for provider visibility. `semantic_indexing_pending` is optional
coverage, not listing failure or proof of visibility. Existing content-addressed
metadata resolution discovers those exact vectors when they appear; keyword
search remains usable meanwhile. Rejected/unknown writes and mismatched readback
still reconcile normally. Native history, source and publication receipt checks
remain mandatory. Legacy/frozen runs retain their original visibility behavior.

On a saved runtime publication, the coordinator may read the last few
hash-linked control events to choose the approved publish/recover command.
This read cannot fetch products, acquire a writer, or establish acceptance.
Unclear or terminal state uses the full journal; the publisher itself always
verifies the original workspace, approval and owner before continuing.

November 6 baseline: 3,390 identities, 3,347 public gifts, 43 holds, 37 optional
articles and roughly 7,008 static files. These are observations, not growth caps.
Full migration/17k-file cleanup are complete. Earlier recoveries, grants and
publications are historical; never replay their supplier/model phases, upload,
activation or finalization.

## Preservation and service

- Release only to Cloudflare `https://stupid.gifts` on the existing Workers
  Standard/D1 allocation. No plan changes. Vercel/Neon remain retired; preserve
  backups, redirects, historical source bindings, receipts and accounting.
- Preserve identities/slugs, licensed photos/copy, editorial, native vectors and
  history. Cleared base fields never expire. Finite overlays retain original
  observations/deadlines and fall back to cleared content. Expiry or failed
  enrichment alone never hides/deletes a gift or native identity.
- Current confirmed retailer `OUT_OF_STOCK`/`UNAVAILABLE` observations withhold
  shopping/search/sitemap/buy surfaces, not identity/history. Unknown responses,
  timeouts and undated imported labels are not current stockout evidence. A real
  positive observation restores the same gift/URL. Never mass-unlist old labels.
- Every public card uses image, factual title and one canonical short description
  across home/search/guides/product pages. Articles are optional. Keep the white
  24-item gallery, disclosures, hybrid search, Random and guides.
- Keep `/h` noindex, its saved approved picks and real submit-only
  search; Clear restores picks. No guest label or previously shown goat/pickle/
  vase. Follow [HOWIE_SHORTLIST.md](HOWIE_SHORTLIST.md). Directory `/gifts` and
  Weird Gift Index stay404; individual product URLs remain.
- Identity: Stupid Gifts / Thirty Seven Inc, `stupidgifts@37.technology`. No
  personal bylines, invented prices/stock or show endorsements. Affiliate tag:
  `goose-gifts-37-20`; website parent store: `rileyehrlic0b-20`.

Routine HTTP/SQL/read/write estimates are alerts, not visitor/publication cutoffs.
Preserve original manifests and charged/unknown attempts; never reset/refund or
fetch another batch to escape a failed run. Delayed Standard usage is unknown,
not zero or a release gate. Keep real provider throttling/Retry-After, finite
batches, timeouts, payload bounds, identity/integrity and single-writer checks.
Historical migration/diagnostic scopes do not authorize broader writes.

Public semantic search has no internal spending/request/token, per-IP query-count
or client-count shutoff. Preserve caching, provider timeouts and keyword fallback.
Native1536 and derived1024 delivery reuse the same saved embedding; no second
generation or manual seed edit. Changed text gets its own correct binding; never
relabel old vectors. No blanket rebuild or repeated paid smoke/load tests.

Related gifts never call a model or Vectorize at page load. The current
publisher blends title and tag matches with up to six saved neighbors and
materializes the three winners in the disposable detail plan. A staff edit
invalidates that plan. The full renderer reselects from current listings
using the same neighbors, skipping removed products and duplicate variants.
Missing hints and new products use titles and tags. A new detail format uses
the full renderer until the next normal catalog publication.

The optional neighbor map is a snapshot, not another daily job. To refresh,
pass one verified, current serving vector per public gift and its public-ID
to product-ID map to `buildRelatedCandidates` in `scripts/catalog/related-candidates.ts`.
Review the match sample. Stage only the result (JSON plus newline) under
`catalog-v1/public-related/<sha256>.json` in the existing private catalog bucket.
Verify the exact bytes before updating `relatedDigest` in
`workers/site/related-candidates.ts` and bumping the detail format.
Never ship raw vectors, product copy or private receipts in this file.

Campaign metadata is optional. Read [CAMPAIGN_DIGEST.md](CAMPAIGN_DIGEST.md): raw
research exports are leads, not video/payback scores or website participation
proof. Joins/content submissions stay manual. Only fresh accepted, active, exact
product/seller/funding/website/content evidence grants a boost; stale/unknown/
unjoined offers lose the boost, not the gift. Only new/changed actionable manual
notices may use the existing marketing Slack transport. Missing export/login/
Slack never gates care/search. No social/Pinterest posts, automatic enrollment,
seller messages, new paid service, duplicate publisher or blanket regeneration.
Search-demand topics remain private under [SEARCH_DEMAND.md](SEARCH_DEMAND.md);
never send them to GA4/PostHog or log visitor identities.

## Local fallback commands — never concurrent with hosted care

These commands are for an explicitly reconciled fallback only. First stop hosted
writes and settle its saved pending run; paused scheduling alone does not cancel
an in-flight publisher. Routine hosted resumption uses the same GitHub workflow.

Use the qualified Node 26.13.1 toolchain and this scrubbed prefix from the
canonical clean operator. Existing pinned/in-flight operators keep their original
source and runtime until an explicit safe checkpoint; do not restart them here.

```sh
env -i HOME="$HOME" PATH="/Users/cameronehrlich/.nvm/versions/node/v26.13.1/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin" npm run catalog:care -- prepare
```

Morning: optional `catalog:homepage preview`/`select` first, following
[HOMEPAGE_EDITOR.md](HOMEPAGE_EDITOR.md): six weekly anchors plus eighteen daily
discoveries from actual accepted photos/copy, no keyword/category quotas. Failure
reuses the last good edition. Preparation pins the edition/config.

`run_already_completed` means stop. Otherwise use the same prefix for `start`,
inspect `review`, then `publish <actual-proposal-SHA>`. Ordinary maintenance needs
no owner approval. `status` is diagnostic; `resume` continues the same saved run,
not another fetch. For named authorized work, append `--run <same-label>` to every
command. Never replace a pending run with a new label.

Legacy morning selection prioritizes due photos, then featured/other public
rotation and its weekly unavailable recheck. Monday searches six themes, dedups
all identities/families, and admits up to twenty before drafting/review/embedding.
Every admission needs short copy and one embedding, not an article. The approved
successor policy has scaled due-work and daily visual admission; it activates
only through HOSTED_CATALOG, not by rewriting historical configs.

Evening: with the same scrubbed prefix, use `prepare --run photos-YYYY-MM-DD
--photos-only`. `photos_current` means stop before suppliers/reservations.
Otherwise start/review/publish with the same label and omit `--photos-only` on
later commands; saved config pins it. Reuse unchanged copy/native bytes; no
discovery, homepage/model or article generation. Failed observations never hide
a listing or renew its deadline.
New photo-only runs keep the original accepted native search record when the
public search fields, saved vector bytes and source metadata still match and no
new vector event exists. A new photo deadline alone is not new search input.
Changed or unproven inputs follow ordinary delivery; existing saved runs keep
their original policy. Explicit native audits still read the provider.

Owner-picked admissions use `prepare --run <label> --admit-asins ASIN1,ASIN2`,
then the same saved run. No unrelated fetch/search or automatic campaign joining;
this does not change scheduled cadence.
For staff requests, POST the exact ASINs through the [content admin API](CONTENT_ADMIN.md),
which wakes the existing workflow's `admin` mode immediately. A completed morning
run also consumes saved requests if an on-demand dispatch was unavailable.
Direct operator `admit` with `admit_asins` uses that same exact-ASIN admission
pipeline. Both wait for unrelated pending publication to accept. Neither runs
discovery, refreshes unrelated gifts, rebuilds the application, or permits a
local fallback publisher. A queued request is not proof of public admission.

## Publication, recovery and acceptance

The [runtime catalog](RUNTIME_CATALOG.md) separates app deployment from routine
catalog publication. The private [content admin API](CONTENT_ADMIN.md) is enabled
behind the verified path-only staff Access policy. Factual copy, visibility,
collection ordering, active-show selection and restore use the shared runtime
revision service: HTTP200 with `application.state:applied` is a committed edit,
visible within five seconds without a deploy. Admissions alone return HTTP202
and wait for the existing coordinator; that response does not mean a product
has been admitted or any supplier/model call has run.

After runtime cutover, code/UI changes use the manual `Application deploy`
workflow (`app-deploy.yml`, mode `deploy`), independent of catalog care. It has
no supplier/model credentials and cannot change the accepted catalog head.
The historical [code-only route](CODE_ONLY_PUBLICATION.md) remains for exact
frozen pre-cutover recovery only; never start another legacy static publication.
Routine care retains the single catalog queue and genuine catalog receipts.
Data-only care does not install the legacy uploader's apt/bubblewrap runtime.
Only an explicit manual legacy `code` recovery installs that sandbox; current
application uploads retain their own isolation in the application workflow.

Pending work keeps original source/config/owner/checkpoint/review SHA. Do not
force locks/owners or blindly retry uncertain version/activation writes.
Content-addressed asset retries reuse exact bytes; provider readback settles
uncertainty. Allow bounded30–60-second same-publication index-visibility waits.
For older saved post-provider work, `catalog:care recover <original-review-SHA>
--run <original-key>` verifies its frozen source/helper. A reviewed descendant
controller may also resume saved automated `phases_running` work using the
original config SHA instead: the original writing owner and finite cohort must
match, saved responses and committed receipts are reused, and only originally
captured unattempted work can execute. No new batch or source/config relabeling.
Historical execution adoption stays local-only. Completed special
recovery helpers never replay. Persistent local post-acceptance output cleanup
is advisory and holds source locks, not database/Worker deployment locks.
Hosted generated output leaves with its ephemeral runner. Historical expired
body/package cleanup runs in a dependent `catalog-cleanup` job after the
job-scoped `catalog-production` queue releases, retaining original registrations,
sources and deadlines. It cannot hold application shipping behind old cleanup.
Normal app promotion no longer waits for catalog work. The once-only bootstrap
does settle the original saved code intent before enabling runtime publication.

Credentials come only from reviewed local Keychain/OAuth references or explicitly
approved hosted secrets. Access failure needs the exact attended action; never
expose/reseed keys, alter ACLs or use ambient substitutes. Registered body cleanup
uses original source bindings/deadlines and a compatible reader; preserve locks,
controls/history/charges. Cleanup is not catalog deletion.

Catalog acceptance requires finalized checkpoint, actual public identity,
genuine matching D1 receipt, resolved build, idle owner and accepted successor.
Merge/upload/exit-zero/cache200 alone is not acceptance. Code-only and catalog
receipts differ. Verify first24→48, loaded photos/short copy, search/fallback,
changed product and actual tagged Amazon URL, guides, Random and unchanged `/h`.
Browser QA uses `utm_medium=qa`; no test purchases or repeated paid queries.
Keep receipts private and execution source clean. Seven unattended hosted cycles/
cost belong to a separate follow-up, not local-fixture or manual-recovery proof.

Use isolated branches; review/simplify/test before merge. Relevant suites:
`test:catalog-automation`, `test:catalog-ops`, `test:catalog-availability`,
`test:homepage`, `test:search-demand`, `test:staging`, typechecks/lint, plus actual
production-context build/independent verification. A provider-mutating legacy
entry is not a test. Report meaningful completion/failure or exact owner action;
healthy maintenance/skips stay quiet.

Historical prose remains in [the November6 archive](archive/RUNBOOK_PRE_AUTOMATION_2026-11-06.md),
older archives, Git history and protected receipts. It is evidence, not replay
authorization or an alternate current operating source.
