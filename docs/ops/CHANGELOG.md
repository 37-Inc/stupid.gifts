# goose.gifts — Running Changelog & Plan

## 2026-12-20 UTC — Production release tooling

The runtime application now packages its existing bundle for Cloudflare CLI.
The release remains manual. See [release checks and rollback](RUNTIME_CATALOG.md#shipping-the-application).
Removed the hosted staging environment and retired the separate ChatGPT candidate,
legacy static dispatch, one-time database bootstrap and local credential seeding.
The storefront still uses the bounded card lookup. Catalog scheduling is unchanged.

## 2026-12-18 — Milestones behind the current system

Start with the [project index](../../README.md#how-stupid-gifts-works). These are milestones, not
a live status page or permission to repeat migrations. Earlier entries retain
the names, limits and operational assumptions of their time.

- **October:** Goose became Stupid Gifts. Preserve the old redirects, product
  identity, URLs, content and recovery evidence. Cloudflare serves a prepared
  catalog; the former Vercel/Neon app and on-demand bundle generator are not
  production fallbacks to start. The historical setup in HANDOFF is obsolete.
- **November:** [#416](https://github.com/37-Inc/stupid.gifts/pull/416) separated
  deploys, catalog data and staff edits. Clock fixes #428/#430 kept the original
  slot identity even on delayed wakes. [Short publication](RUNTIME_DELTA_PUBLICATION.md)
  (#458) kept one serialized commit without making each admission wait for
  discovery, a site rebuild, search visibility or cleanup.
- **December 10–13:** #495 addressed search cancellations; #496–498 addressed
  homepage fallback, discovery variety and duplicate accounting work. Compact
  editions reuse unchanged product bodies; compaction was a separate, guarded
  operation, not an automatic migration. #505 improved topical search and
  added an offline comparison, **not** a smaller live index. #507 reused
  compatible product lookups across app releases.
- **December 13–16:** #509 made cards single links. #510 shares existing
  title-review batches with weak subtitles rather than rewriting all products.
  #511 added verification markup, not proof of indexing. #513 added the
  [aired dog-wig pick](https://stupid.gifts/howies-picks#rick-glassman).
- **December 17:** Reviewing 821 operations exceeded the 512 KiB read limit.
  Once #514 paged the reads, expired temporary inputs exposed a second issue.
  #516 enabled [supervised recovery](https://github.com/37-Inc/stupid.gifts/actions/runs/50222655578)
  without repeating ingestion. This was not a second discovery batch or an
  unattended morning success. See [recovery checks](RUNTIME_DELTA_PUBLICATION.md#diagnosing-a-stalled-publication).
  #515 changed **new** [homepage editions](HOMEPAGE_EDITOR.md)
  from six fixed favorites and 18 rotations to four moving favorites and 20
  rotations. Historic editions keep their order. Verify turnover after a
  newly generated edition, not a recovery, reload or photo refresh.

## 2026-12-09 — Weekly campaign review buffer (roadmap-mt1gp)

[owner+codex] Allow ten days from original evidence for the ranking
tie-break. Keep earlier deadlines, disqualifications and weekly cadence.

## 2026-12-09 — Reviewed storefront tie-break (roadmap-mt1gp)

[owner+codex] Let accepted, funded Affiliate+ products with a reviewed
storefront match compete on advertised bonus. Keep estimates separate from
verified rates. Staff can compare the saved rate with the live ordinal.

## 2026-12-09 — Weekly Affiliate+ review (roadmap-mt1gp)

[owner+codex] #492 separates saved participation from proposed ranking
changes. Active alone is enough for the private weekly check. Cap new
reviewed tie-breaks at seven days from export or any earlier deadline. No
earnings import, new publisher or change to existing observations.

## 2026-12-09 — Website campaign reconciliation (#491, deployed)

[owner+codex] Compare saved exports by campaign and exact product. Explain
eligibility separately from active preferences. Allow independently verified
bonuses without guessing a base rate. Keep enrollment and submissions manual.
See CAMPAIGN_DIGEST.md, roadmap-mt1gp and roadmap-lbbz1.56.

## 2026-12-08 — Two filming links

[owner+codex] Shortcuts /h1 and /h2 open numbered runtime collections without
changing /h. Keep the live title renderer from 6624dadf; the alternative in
41ae26fa stays on hold for roadmap-lbbz1.47. Intake and daily repairs continue.

## 2026-12-07 — Two independent title batches (roadmap-lbbz1.47)

[owner+codex] Review up to 100 names per normal morning in two groups of 50.
Keep everyday search terms, not seller keyword lists. The Dec 8 plan may
reopen the exact 178 reviewed legacy deferrals once. If their fingerprint
changes, keep them deferred. No replay of historical runs or display deployment.

## 2026-12-07 — Name the gift, not the listing (roadmap-lbbz1.47)

[owner+codex] Share the object-first naming rules across intake and review.
Keep complete names intact on cards, details and guides. Extend the existing
50-per-morning review to older generic names, prioritizing visible gifts and
recent checks. Report the backlog and exceptions separately. No extra schedule,
supplier batch or catalog-wide re-embedding. See HOMEPAGE_EDITOR.md.

## 2026-12-07 — Find a gift by podcast episode

Use the existing episode names for readable cards, show the YouTube start
times, and link exact matching gift pages back to the aired segment. Preserve
the public archive URL, private filming lineup and unavailable-item behavior.

## 2026-12-07 — Distinct gift exchange guides (roadmap-lbbz1.47)

Coworkers, both White Elephant guides, Secret Santa and Dirty Santa now use
reviewed picks with short guide-only notes. Keep existing URLs, shared product
copy, eligibility filtering and structured data tied to the visible list.
This is an app change, not a catalog import.

## 2026-12-03 — Node 26 development and operator toolchain

[owner+codex] Qualify Node 26.13.1 for the local build/tests and catalog
workflows. The independent ChatGPT prototype stays on its own engine.
Read the same .nvmrc in CI and operator guards; align the package engine and remove
obsolete Node 22 launcher fallbacks. This changes the build/operator toolchain,
not the Cloudflare Workers runtime or compatibility date. No production
publication, data migration or provider configuration change is included.
Runtime consistency is covered by `tests/node-runtime.test.mjs`. PR
[#460](https://github.com/37-Inc/stupid.gifts/pull/460); local Node 26 lint,
127 focused tests and both synthetic export/release checks passed. The active
canonical/operator checkouts remain unmoved until a safe integration checkpoint.
The Linux isolation fixture also uses a digest-verified Node 26 image. Replace
the removed experimental type-transform flag with native erasable TypeScript
(explicit error fields), preserving uploader behavior and sandbox policies.

## 2026-11-05 — Campaign-selection proposal and search-health audit

[owner+codex] Expand PR350 with a single-product-view refactor, confirmed retained
net/Mickey inconsistency, shared relevance/gag-appeal/verified-commission policy,
variant spreading and existing-task responsibilities. No new scheduler/service,
campaign slots, runtime changes or production actions. The proposed any-day
embedding allowance for real copy corrections is explicit, not already enabled.
See `CATALOG_QUALITY_AND_MERCHANDISING.md`; telemetry remains separate PR351.

[owner+codex] PR350 remains documentation-only for owner review. Website
campaign selection explicitly bypasses influencer-video/sales/payback calculator
filters and reads campaign facts instead. Live homepage/mobile/search/guide/Random
QA and 23 focused tests passed; actual demand has zero/sparse-result searches,
with specific catalog-copy and relevance issues retained in Beads. Proposed
settled-search first-party aggregates preserve the no-query-text-to-GA4/PostHog
contract; no new collection, campaign acceptance, ranking change or deployment.
See `CREATOR_CONNECTIONS_PILOT.md` and `SEARCH_HEALTH_2026-11-05.md`.

## 2026-11-05 — Search telemetry deployed and verified

[owner+codex] PR351 merged; additive D1 migration0017 and the code-only
`search-demand-live-20261105-b0a9812bf811` release are live. A browser search
and first selection were read back through D1 and the aggregate report; the
synthetic row was removed. QA, DNT and GPC suppression passed. Catalog,
homepage edition, images, native vectors and genuine publication receipt are
unchanged. The existing daily task retains the reviewed telemetry source.
See `SEARCH_DEMAND.md` and `evidence/2026-11-05-search-demand-accepted.json`.

## 2026-11-05 — Foundational settled-search telemetry (PR, not live)

[owner+codex] Add a best-effort first-party observation for settled topics,
displayed result counts, unavailable searches and first result selection/rank.
Per-search random nonces deduplicate delivery without visitor profiling; DNT/GPC,
QA/local/fixture exclusions and query-free GA4/PostHog payloads remain intact.
Includes additive D1 migration, expiring observations, read-only topic report,
privacy wording and cancellation/storage-failure regressions. No production
migration, campaign action, supplier/model batch or deployment. Operating details:
`SEARCH_DEMAND.md`.

## 2026-11-03 — Editorial homepage editions in existing daily care

[owner+codex] Replace the69-product title/category allowlist and fixed24-favorite
rotation with an ID-only editorial edition. The existing Codex task reviews
actual photos/copy from accepted new arrivals, previous highlights and a fair
whole-catalog sweep; it chooses six weekly highlights and eighteen discoveries.
Normal preparation pins that choice into publication/build/manifest inputs.
Missing or invalid optional curation reuses the last good edition without
blocking a valid catalog update. No new schedule, supplier batch, model API,
per-visitor database work, catalog deletion or provider-plan change. Existing
related-gift and refresh selection behavior is preserved.

## 2026-11-03 — Automatic semantic projection for new gifts

[owner+codex] Keep the authoritative1536-dimensional native index and its
smaller1024-dimensional website projection, but remove manual synchronization.
Routine publication derives only reviewed new/changed public inputs from
verified saved native bytes, then upserts and reads back immutable IDs.
The Worker checks new self-describing entries against the current public
snapshot without rebuilding the seed inventory. Held/stale entries stay excluded;
uncertain writes retry the same payload, not suppliers or embedding generation.

The preceding discovery release is fully accepted:3355 public/3388 identities,
genuine D1 receipt330dbf98, resolved build, idle40/681 and saved successor. PR334
removed the request-count blocker; all6672 requests/10197 SQL/2463052 reads/
21161 writes/three unknowns remain recorded. No new batch or repeated deployment.

## 2026-11-02 — Request counts are telemetry for routine catalog care

[owner+codex] Remove the routine6,000-request hard stop at both the durable
ledger and accounted D1 client. Request counts, settled/unknown charges and
original manifests remain intact; SQL/read/write budgets, ownership, deadlines,
timeouts and bounded provider operations still apply. Other diagnostic/migration
clients retain their explicit limits. A separately reviewed operator can finish
the already-live release without another supplier batch, upload or activation.
Success receipts distinguish original runtime from the completing operator.

## 2026-11-02 — Hydrate a full catalog while its own vector is pending

[owner+codex] Reuse the existing exact pending-vector READ fence for permanent
inventory hydration too. Previously the narrow row reader accepted its own
journaled delivery but the following full-inventory read incorrectly demanded
no pending delivery. Scope/token/epoch/journal and full private hashes still
verify; mutation fences and publication acceptance remain unchanged. No
ownership reset, new delivery, supplier call or model generation.

## 2026-11-02 — Reuse the repaired candidate's captured native embedding (PR332)

[owner+codex] The URL-repaired new gift had a verified saved embedding but no
earlier public upsert, correctly. The sealed same-owner repair now supplies
those exact native bytes through the normal owned delivery journal, bound to
the repaired row and full captured private-state hash. No invented outbox
completion, regenerated vector, supplier call or bypass for ordinary changes.

## 2026-11-02 — Preserve the real observation/save distinction in URL repair

[owner+codex] Correct a recovery-only check that wrongly required the earlier
supplier observation to equal the later database save. Accept evidenced UTC
observations at or before that save, including original microseconds, and reuse
their exact original time/deadline. No new observation or provider batch.

## 2026-11-02 — Repair unpublished discovery URLs without repeating paid work

[owner+codex] Trim truncated slugs after their length limit. One captured new
gift had a trailing hyphen and no display, blocking the whole snapshot. The
same-owner repair preserves its original archive, unused URL history, copy,
rights, observation and native bytes, appending one exact operation instead of
replaying suppliers/models or rewriting the original review. Existing public
permalinks cannot use this recovery. The schema's slug trigger is restored in
the same atomic transaction. Original runtime/config and charges stay pinned;
a separately reviewed operator can finish that pending run.

## 2026-11-02 — Fresh discovery themes for explicit runs

[owner+codex] The first funded extra batch refreshed ten listings but correctly
rejected36weak/23duplicate search results. Date-only rotation repeated the same
six topics. New run-bound discovery now samples six deterministic topics using
its immutable run ID, including twelve concrete absurd-object searches beyond
the original broad gift terms. Retries keep the same topics, quality and
family/catalog dedup gates; no larger batch, recurring frequency or model change.

## 2026-11-02 — Per-run catalog batches and live semantic verification

[owner+codex] Owner clarified that ten refreshes and twenty admissions are
per-run guides, not a daily supplier quota. New explicit run labels permit a
second batch without clearing the first run's reservations/history. Scheduled
delivery remains daily; retries keep their exact batch identity. Old sealed
day/week configurations retain their historical behavior. Live semantic probes
returned relevant actual ANN matches for beer openers and cooking gifts; a
nonsense query returned no products. Keyword fallback also remained usable.
No search code, query caps, vectors, provider plan or credentials changed.
Corrected the whole-driver test fixture's stale GPT-4o mini expectation; it now
asserts the real Luna request shape, so discovery acceptance is exercised.

## 2026-11-02 — GPT-6 Luna and verified replacement credentials

[owner+codex] Switch catalog drafting/review to `gpt-6-luna`, reasoning off,
with bounded completion tokens. Keep `text-embedding-3-small` and all existing
vectors/copy; explicit legacy overrides retain their compatible request shape.
Include Luna's dated input/output/cache-write rates in cost estimates. The
owner's replacement key passed real Luna and1536-dimensional embedding checks,
then replaced only the existing Keychain item and Worker secret. Cloudflare's
secret-only version preserves the exact script, other bindings and catalog
identity. Two owned-fixture descriptions passed actual drafting/review; no
supplier fetch, catalog/native write, replay or new schedule. Funded real new
admission remains `.4.14.1`, not falsely completed by these small probes.

## 2026-11-02 — Explicit model-credit failure

- Report definitive model credit/spend limits without retrying each product.
- Preserve transient-error retries, existing public copy and unfinished private
  discoveries. OpenAI funding is separate from the current Cloudflare plan.

## 2026-11-02 — Launch measurement and current-plan readiness

[owner+codex] Recorded Howie's final acceptance. Registered six safe GA4 event
dimensions and disabled competing automatic outbound/search/form/history
capture on the existing property. A real labelled click sent one explicit
GA4 event (204), no automatic retailer-URL event, and reached the correct tagged
Amazon product; PostHog transport passed. Delayed processed-report verification
is `.8.4.1`. Read-only Cloudflare Standard/usage/error/storage assessment shows
no additional upgrade needed for gradual podcast traffic. See
`LAUNCH_READINESS_2026-11-02.md`; discovery publication review is in progress.

[owner+codex] Fixed two missing discovery connections: new reviewed short copy
now has a persistent factual listing under the existing photo-overlay contract;
the native outbox reader now shares short-copy approval checks with published
revisions instead of requiring a long-article status. Authentic predecessor to
publication/successor test passes without pre-seeded discovery grants. The
Standard-only routine profile now includes measured full-catalog working margin;
Free, supplier/model allowances and all historical runs remain unchanged.
Actual normal-run acceptance is separate from these local proofs.

## 2026-11-02 — Catalog release accepted; daily care resumed

[owner+codex] PR323 is merged. Reused the October31 upload and accepted actual
release `daily-2026-10-31-c08ca891`, with genuine matching D1 receipt, resolved
build, idle owner31/572 and daily successor. All3383 identities remain,3352
public/31 excluded; the optional41-article count is approved. Browser QA passed
24→48 cards with descriptions, loaded tapestry image/affiliate tag and Random;
guides, rehearsal/noindex, sitemap3397 and old-domain redirect checks pass.
The same08:30Pacific task is ACTIVE on the new merged operator. No replacement
batch, model call, upload, subscription change or new unknown. First actual
scheduled normal-run cost remains open in `.4.8`; recovery is not that evidence.

## 2026-11-02 — Recover acknowledged uploads without repeating catalog work

[owner+codex] Separate permanent publication recovery from expiring supplier
workspaces. A reusable `resume-publication.mjs YYYY-MM-DD` finishes only an
acknowledged, unchanged permanent upload, retaining the original owner, source,
history and all charged/unknown usage. It cannot fetch, build or upload again.
Readback windows now allow bounded local ledger overhead instead of generating
false uncertainty after 2.5 seconds. Account admission reads the actual Workers
plan; it never buys an upgrade. Optional article count is not a release gate.
Deployment acceptance remains separately verified, not inferred from this merge.

## 2026-10-30 — Catalog recovery is live and finalized

[owner+codex] Reused the original immutable upload and published
`catalog-corrected-20261030-36a54e6` on Cloudflare Free. Real receipt, resolved
build, idle owner28/555, successor and public desktop/mobile checks pass.
3352 public gifts/31 exclusions/3383 identities/42 articles are preserved.
The original batch refreshed eight products; two supplier misses did not
deactivate listings. No extra supplier/model calls or second upload.
PR321 fixes expired-claim completion and normal build/cleanup timing; normal
recurring limits remain unchanged. Daily usage preflight now handles empty
error arrays, makes a smaller completeness-checked query and identifies the
provider's temporary analytics throttle accurately. Existing08:30Pacific task
and canonical operator remain the only daily path. First actual scheduled
cost/rotation evidence stays open in `.4.8/.4.14`; this manual recovery is not it.

## 2026-10-30 — Finish the acknowledged permanent upload

[owner+codex] Cameron authorized available daily Free quota to finish the same
upload. Reuse the existing once-only finish allowance for ordinary upload ACKs,
retain all charges, and bind its dispatch authority to the exact version and
permanent snapshot. Expired claims may finish under that explicit authority
without changing their tokens, attempts, original request or supplier dates.
An already-recorded dispatch resumes by exact readback, not another write/upload.
Routine budgets stay unchanged; expose the real D1 budget error in diagnostics.
Normal whole-catalog builds now request an hour of build/cleanup lease, still
capped by their original source cutoff, so generated-cache cleanup cannot
routinely consume a ten-minute claim before upload. Other default claims stay
unchanged; this does not extend product or supplier rights.

## 2026-10-30 — Corrected package uploaded; activation still held

[owner+codex] PR319 merged after378 recovery tests, strict typechecks, lint,
full3352-product build and independent release verification. Applied the
approved once-only750-request continuation without resetting prior charges.
Preserved offline review evidence and cleared only its regenerable build output;
the protected production package then built and uploaded once. Activation
stopped at the separate internal read guard, before a public deployment.
Actual site remains `howie-feedback-20261030-5c8caad`; all3352 public gifts,
31 exclusions and42 articles remain intact. Keep daily care PAUSED and .4.13
open. Exact version, checkpoint, costs and fresh Free headroom are in the
current runbook and protected `uploaded-read-budget-hold.json`. No new supplier
or model calls, paid upgrade, second upload or activation occurred.

## 2026-10-30 — Bounded same-publication continuation

[owner+codex] Cameron approved750additional Cloudflare management requests for
the same publication, not another supplier/model batch or higher normal limits.
Append a once-only checkpoint-bound ledger grant; retain every charge and the
original manifest, SQL/row caps and cadence. A separately bounded execution
window can reclaim only an expired, undispatched build of the exact permanent
snapshot under its existing owner. Original request/cutoff/content timestamps
stay unchanged; finite supplier snapshots cannot use this lane. Full current
inventory, native proof, prior-deployment and receipt checks still gate release.

## 2026-10-30 — Semantic-index publication preflight wiring

[owner+codex] The guarded publication transport now accepts the configured
derived index's identity metadata GET only. Both normal care and recovery use
that exact configured name; vector reads/writes and foreign indexes remain
rejected. This fixes a local allowlist refusal previously reported as provider
unavailability before upload. Consolidated the current runbook; historical
recovery records remain in Git, the journal and private receipts.

## 2026-10-30 — Resume the exact publication-only policy

[owner+codex] Corrected the remaining policy-reader assumption that ingestion
and publication revisions must be identical. Split revisions permit zero native
effects only, retaining the original approval and exact immutable policy hash.
A committed zero-effect policy resumes its pinned candidate after full current
source/projection checks, without repeating staging. Resume, tamper, activation
and forbidden-native-work regressions pass. Zero-effect classification excludes
the separately verified historical native members, which are preserved rather
than promoted or deleted. Live acceptance remains `.4.13`.

## 2026-10-30 — Publication-only recovery binding

[owner+codex] A corrected publication can keep the original ingestion approval
and its product/operation IDs while using a new, explicitly hashed publication
revision. An expired, never-published staging plan can be withdrawn under its
exact owner without deleting its rows or inventing a native dispatch. Original
charges and the consumed supplier reservation remain; Cameron approved only
25,000 additional publication row writes, not a larger routine budget.

## 2026-10-30 — Stop unintended cleared-listing withdrawals

[owner+codex] Live recovery exposed a second defect: supplier-facts hash drift
was incorrectly applied to independently cleared listings. The unactivated
staging revision omitted three products; it must never publish. Move that check
back to the finite supplier lane and reject unreviewed permanent withdrawals
before staging. Add exact historical-native restoration for the one confirmed
erroneous delete, retaining its receipt and original native bits/metadata.
Public catalog remains unchanged; daily care remains paused pending corrected
publication acceptance. See `.4.13`; do not replay the bad prepared plan.

## 2026-10-30 — Exact interrupted-run reconciliation

[owner+codex] Added a bounded, atomic repair for previously published cleared
presentation lost by an interrupted refresh. It preserves supplier observations,
rights, native vectors and old operations; an appended receipt links the exact
old and repaired hashes into the next catalog seal. Drift, replay and owner
fencing are regression-tested. Actual recovery/publication is tracked in .4.13;
the daily task must remain paused until its real release and successor verify.

## 2026-10-30 — Guard interrupted catalog work

[owner+codex] Added an early check for unsealed maintenance before a new
supplier batch, made diagnostic SQL fail before accounting or dispatch, and
preserved previously cleared copy privately across later refreshes. These
changes do not resolve or publish the currently frozen run; see Bead .4.13.

## 2026-10-30 — Homepage opening assortment polish

[owner+codex] Refined automatic first-page selection to favor distinctive
objects over a few dated or generic listings, and made several card titles
and descriptions clearer. The full catalog and `/h` rehearsal are unchanged.
Production verification remains pending.

## 2026-10-30 — Daily care integration

[owner+claude] The routine publisher can distinguish a verified current
storefront from the genuine earlier D1 catalog receipt. Reviewed new short-copy
discoveries carry their same-response evidence into the public projection;
existing cleared listings stay unchanged. Normal production acceptance and
daily-job resumption still require the bounded live run.

## 2026-10-30 — Show rehearsal feedback

[owner+claude] Updated the `/h` rehearsal to a seven-product reveal with a
separate fixed opening assortment. Removed the old external item and retired
the unwanted products from this page only; the main catalog is unchanged.
Production verification is required after merge.

## 2026-10-29 — Surprise me draws on entry (live)

[owner+claude] The random-gift page now draws from its existing bounded static
pool when opened and avoids the preceding gift within the same browser tab.
No database or model calls; the static first gift remains a fallback if loading
fails. PR306 merged as cb24629; Cloudflare source 923965d is live in
`surprise-random-20261029-923965d`. Live navigation and the existing button
each selected a different gift; `/h` remains live and noindex. The catalog,
semantic search and analytics are preserved. The daily catalog task remains
paused pending `.4.13`.

## 2026-10-29 — Howie demo live

[owner+claude] Integrated the unlisted, noindex `/h` rehearsal with the current
storefront. Enter or Go reveals six hand-picked catalog gifts and a direct
non-affiliate seller link; typing does not call search. This is a rehearsed
assortment, not personalized search. Existing catalog and homepage are unchanged.
PR304 merged as 22618ef. Cloudflare release `howie-demo-20261029-3e5abd9-v2`
is live on source 3e5abd9, version 602eb098-6e81-4682-b173-675a0e2e9df5;
the public page and Enter reveal passed. It is accessible to anyone with the
link, not password-protected. Existing catalog, semantic inputs and analytics
remain. The daily catalog task remains paused for `.4.13`.

## 2026-10-29 — Automatic homepage mix is LIVE; writer handoff remains open

[owner+claude] PR301 merged as4b94204; Cloudflare now serves reviewed source
462d603 in `catalog-merchandising-20261029-462d603`. Six weekly anchors plus
eighteen daily qualified rediscoveries are live, deterministic at publication.
All3352public/31excluded/3383identities/42articles and3352derived entries are
unchanged;7021physical files remain. Desktop/mobile,24→48,search/Clear,
Random,product/tag,full3397sitemap andbothGoose301redirects verified.
Actual receipt/build/idle23/531 accepted; only36deploymentHTTP/5SQL/3reads/
0writes/0unknown. Immediate readback was settled READ-ONLY; upload/activation
were not repeated. See `evidence/2026-10-29-merchandising-accepted.json`.

The bounded ingestion/short-copy/fairness/native-preservation source is merged,
not a claim of an accepted daily run. The SAME08:30Pacific task remains PAUSED
for real `.4.13` serving-prior and new-admission wiring. Old recovery is complete;
no extra owner approval, merchant/model batch, scheduler or upgrade was requested.

## 2026-10-29 — Approved bounded care and automatic homepage variety

[owner+claude] PR301 now implements four featured/six wider-catalog refresh slots,
discovery admission caps before generation, approved-input-only embedding reuse,
and separately reviewed short descriptions with optional long articles. Homepage
selection becomes six weekly anchors plus eighteen daily qualified rediscoveries,
with no owner-maintained weekly list or per-visitor work. Focused tests preserve
the full catalog and existing articles. Full integration/release acceptance remains
separate from implementation. The SAME daily timer's stale recovery/semanticOFF/
legacy-service instructions were corrected; it stays PAUSED until `.4.13` routine
prior/successor acceptance, not because completed recovery needs repeating.
Higher-volume discovery and blanket enrichment remain deferred.
Full-run review also caught an old selector blind spot: failed copy review could
hide an established pending listing, and a changed short note could revoke its
independently cleared fallback. Both are corrected; exact original grants/native
history remain, and new text cannot borrow old permission. Production is unchanged
until the corrected source passes integration and release acceptance.
Review also corrected later cohort planning: a still-public permanent gift is
not an absent vector. Retain its authenticated historical native proof separately
from current semantic input; original receipts/bits/metadata and source/owner
fences remain checked. Authentic two-day local publication now preserves every
original native byte without deletion; these are offline results, not live usage.

## 2026-10-29 — Catalog and homepage algorithms researched; proposal only

[owner+claude] Parallel code/retailer research for Beads `.4.14/.4.15` produced
`CATALOG_MERCHANDISING_SPEC_2026-10-29.md`: bounded pipeline fairness/waste fixes,
six-anchor/eighteen-rotation weekly homepage proposal, ranked alternatives and
tests/activation sequence. Confirmed all24 opening slots are pinned; the saved
daily prompt lags completed native recovery/current semantic release. Existing
`.4.13` successor/proof integration remains before writer resumption. No catalog,
runtime, job, model budget or provider changed; owner selection/implementation
remain pending. Public description coverage is separate from optional long articles.

## 2026-10-29 evening — owner-directed Pinterest manager handoff

[owner+claude] Cameron chose Mini Bowling-style playful editorial posters as
the provisional direction and requested handing remaining review/checkpoint/
next-phase planning to Stupid Gifts — Manager, then retiring this separate
studio/chat. One validated learning preserves the choice without declaring a
general acquisition winner or creating publication quota. V11 staysP6/F6,
review undelivered until its exact October31 gate, policy unchanged/no new Pin.
Existing `.8.1` and focused follow-ups own remaining work; actual central
owners/dates and Doltrefd2d41389 verify. Old twice-daily heartbeat DELETED,
app/local-config readback03:48:34UTC October30/October29Pacific; no replacement.
Central/timer and requested final app-archive receipts:
`pinterest-handoff-2026-10-29/receipt.json`.
Operator/lock and all artifacts retained; no site/catalog/account mutation,
deploy, spend or replacement growth job. Later ACTIVE/same-chat wording is
historical under this new explicit owner retirement instruction.
Handoff evidence PR[#302](https://github.com/37-Inc/stupid.gifts/pull/302),
retained receipt32d51c8; focused24tests/lint pass, no runtime advancement/deploy.

## 2026-10-29 PM — frozen Pinterest measurements unchanged

[daily-ops] Actual23:28:26.510UTC verifies28 retained Pins/P6F6; all native
metrics/IDs/links/boards match AM. P1489/23Pin clicks/3saves/2native outbound,
F374/5/1/0; profile4216/64/9/2. Healthy explicit GA4/PostHog, but cohort site/
retailer attribution remains unknown; direct/ChatGPT/Google events are not
Pinterest/customer proof. No new checkpoint;13 validated events/1118 total.
Receipt in `pinterest-measurements/2026-10-29-pm/`. Operator present/prior Git
lock retained, no recovery or repeated alert. No public Pin created, runtime/
instruction/account/catalog/site/Bead/schedule change, deploy or spend.
Same ACTIVE cadence, exact October31 review and explicit post-review gate.
Evidence PR[#300](https://github.com/37-Inc/stupid.gifts/pull/300), retained
receipt7537424; this evidence merge is not runtime advancement/site publication.

## 2026-10-29 AM — locked Pinterest checkout recovered; measurement complete

[daily-ops] Checkout files missing a third time despite surviving Git registration,
index and active-operator lock. Restored exact saved/remote61ae5a0 without unlock,
reset or runtime advancement; same task reattached. Cause/remover unverified;
exclude this active operator from filesystem cleanup too, not a root-cause fix.
Actual16:35:45.617UTC verifies28 Pins/P6F6; P1489/23Pin clicks/3saves/2native
outbound,F374/5/1/0. Only impressions rose; cohort downstream remains unknown
under healthy explicit GA4/PostHog. No new checkpoint;14 validated events/1105
total. Receipt/recovery in `pinterest-measurements/2026-10-29-am/`. No public Pin
created, runtime/account/catalog/site/Bead/schedule change, deploy or spend.
Production pins, exact October31 review and explicit post-review gate unchanged.
Evidence PR[#299](https://github.com/37-Inc/stupid.gifts/pull/299), retained
receipt96a3af5; this evidence merge is not runtime advancement/site publication.

## 2026-10-28 PM — Pinterest distribution only; retained operator healthy

[daily-ops] Actual23:27:39.775UTC verifies28 retained Pins/P6F6, IDs/links/boards
intact. P1473/23Pin clicks/3saves/2native outbound,F369/5/1/0; +13P/+6F impressions,
all native actions unchanged. Profile4133/64/9/2. Healthy explicit GA4/PostHog;
cohort site/retailer attribution unknown. No new checkpoint;13 validated events,
1091 total. Full receipt in `pinterest-measurements/2026-10-28-pm/`. Operator is
present with prior Git lock retained; no recovery/new alert. No public Pin created
or runtime/instruction/account/catalog/site/Bead/schedule change, deploy or spend.
Same ACTIVE cadence, October31 review and post-review explicit approval gate.
Evidence PR[#298](https://github.com/37-Inc/goose.gifts/pull/298), retained
receiptb522e80; this merge is not runtime advancement or site publication.

## 2026-10-28 AM — recurring Pinterest operator recovery and retention guard

[daily-ops] Required checkout missing again despite active attachment; restored
exact saved0f66c67 source, reattached and read back a Git worktree lock. Narrow
CLAUDE/studio retention exception prevents treating this active operator as
merged-PR cleanup. Remover/cause unverified; ordinary Git guard is not arbitrary
filesystem protection. Actual16:34:19.997UTC measurement succeeds:28 public Pins,
frozenP6F6, all native metrics/IDs/links/boards unchanged; P1460/23opens/3saves/
2outbound,F363/5/1/0. Cohort downstream unknown under healthy bounded GA4/PostHog.
No new checkpoint;14 validated events/1078 total, full receipt/recovery in
`pinterest-measurements/2026-10-28-am/`. No public Pin created, runtime/account/
catalog/site/Bead/schedule change, deployment or spend. Same ACTIVE cadence,
October31 review/posting freeze. Notify only the recurring local availability
issue and cleanup exclusion; canonical/catalog pins remain intact.
Evidence PR[#297](https://github.com/37-Inc/goose.gifts/pull/297), retained
receipt80c583a; this merge is not runtime advancement or site publication.

## 2026-10-27 PM — unchanged Pinterest; other-source retailer events

[daily-ops] Actual23:33:01.574UTC verifies28 retained Pins/P6F6; all native Pin
metrics, IDs/links/boards match AM. Profile4063/64opens/9saves/2native outbound;
P1460/23/3/2,F363/5/1/0. Bounded GA4/PostHog healthy; PostHog retailer rows are
7chatgpt.com+1www.google.com/empty campaigns, not Pinterest or proven customers.
Arm/Pin downstream unknown. No newly due checkpoint;13 validated events/1064 total.
Full receipt: `pinterest-measurements/2026-10-27-pm/`. No public Pin created,
source/creative/account/catalog/site/Bead/schedule mutation, deployment or spend.
Same ACTIVE measurement cadence, exactOctober31 review and post-review approval gate.
Evidence PR[#296](https://github.com/37-Inc/goose.gifts/pull/296), retained
receipte6afe22; this merge is not runtime advancement or site publication.

## 2026-10-27 AM — Pinterest attention, no new attributable acquisition

[daily-ops] Actual16:29:28.429UTC verifies28 retained Pins/frozenP6F6.
P1460/23Pin clicks/3saves/2native outbound,F363/5/1/0; Belly's first Pin open
is attention, not site acquisition. Profile4063/64/9/2 includes an extra legacy
Shark save. Bounded GA4/PostHog healthy; one PostHog retailer event is sourced
www.google.com/empty campaign, not Pinterest. Arm/Pin downstream unknown.
No checkpoint newly due.13 validated events/1051 total; full receipt in
`pinterest-measurements/2026-10-27-am/`. No public Pin created, source/creative/
account/catalog/site/Bead/schedule mutation, deployment or spend. Same ACTIVE
measurement cadence, October31 review and explicit post-review approval gate.
Evidence PR[#295](https://github.com/37-Inc/goose.gifts/pull/295), retained
receipt6b18af8; this merge is not runtime advancement or site publication.

## 2026-10-26 PM — frozen Pinterest measurement; operator restored

[daily-ops] Actual23:32:09.721UTC verifies28 public Pins/P6F6. Profile4010/
63opens/8saves/2native outbound; P1451/22/3/2,F359/5/1/0. Distribution grows,
v11 actions unchanged; attributable site/retailer response unknown. Healthy
bounded GA4/PostHog reads, no new checkpoint due.13 validated events/1038 total;
receipt in `pinterest-measurements/2026-10-26-pm/`. Missing operator checkout
restored at exact retained be034bf source; canonical/catalog pins untouched.
Cause unverified; interrupted AM result unavailable, not backfilled. No public
Pin created, creative/account/catalog/site/Bead/schedule change, deploy or spend.
Same ACTIVE measurement cadence, exact October31 review/posting freeze unchanged.
Evidence PR[#293](https://github.com/37-Inc/goose.gifts/pull/293), retained
receipt9c89e89. This evidence merge is not runtime advancement/site publication.

## 2026-10-26 — remove unintended article-only product indexing gate

[owner+codex] Search Console alert investigation found3,310of3,352public
listings excluded by HTML/HTTP noindex; only42product URLs were in the87URL
sitemap. Canonical metadata/routes now use the existing validated public
allowlist instead of long-editorial qualification. Sealed catalog/native data,
all content and31specific exclusions are unchanged; fixture/private/auxiliary/
query/expiry controls remain. Expected HTTP/domain redirects are retained.
Build/tests and normal publication/live GSC validation remain separate steps;
tracked in roadmap-lbbz1.9 and INDEXING_AUDIT_2026-10-26.md.

## 2026-10-25 — parallel UI refinement and smaller publication output

[owner+codex] PR290 combines independently reviewed Astra design and Sol static
implementation/proof tracks. White gallery/actions/search recovery/footer/mobile
details are consistent; a clipped keyboard focus ring and raw browser404 were
fixed. Same-catalog output falls17,223to7,019files; combined UI package is
281,383,459bytes. Root actual-Worker desktop/mobile flows pass with external
Flight denied and DB/Vectorize forbidden. All3352public/31excluded/3383identities
and42articles stay unchanged. Local build/proof is not production acceptance:
use the EXISTING next normal daily job, no extra merchant batch or second
publisher. Keep .5.5/.4.12 open until actual receipt/build/idle/successor/live QA.

## 2026-10-25 — local document-output simplification

[owner+codex] The static builder validates the complete Next route inventory,
then publishes full HTML and inline hydration without standalone catalog Flight
navigation files. Native anchors remain the navigation contract; safe/legal text,
individual OG images, JSON, runtime assets and all catalog content remain. Unknown
payload shapes fail closed. Assembly, immutable historical alias verification,
retention and finite fallbacks are unchanged; no manifest version/protocol is
added. This is local implementation, not production publication.

## 2026-10-25 — full catalog, descriptions and directory cleanup are live

[owner+codex] Actual Cloudflare release `owner-held-final-20261026` / runtime6f3e0c1
is finalized:3352public/31specific exclusions, all3383identities/42articles,
complete card descriptions, seven confirmed duplicates excluded and994legacy
holds published. Exact-byte compaction yields17225physical files/2775Free-file
headroom. Receipt/resolved build/idle/successor plus desktop/mobile/home/search/
product/guide/Random/affiliate and retired-route404 checks pass. Earlier article
recovery is also complete; never replay either release. Resume the existing daily
operator only; no new batch, paid upgrade or native/model work. Routine cost/storage,
refresh rotation, semantic parity and provider/show work remain explicit follow-ups.
Full evidence: `evidence/2026-10-25-full-catalog-accepted.json`.

## 2026-10-25 — preserve the native successor's current/history distinction

[owner+codex] Terminal publication returned published; the handoff factory then
mistook eight retained historical native IDs for eight current-delta IDs. Compare
the full authenticated plan using `prunedVectorIds`, but store only current/absent
IDs in the new anchor, matching the original factory. Historical native groups
remain unchanged. Added exact factory-equivalence and history-drift regressions;
21tests, both strict types and lint pass. Same receipt/grant/ledger, no replay.

## 2026-10-25 PM — routine Pinterest measurement; storage recovered

[daily-ops] Actual23:32:34.852UTC verifies28 public Pins/v11P6/F6. Profile3959/
60opens/8saves/2native outbound; P1448/22/3/2,F355/5/1/0, all native metrics and
IDs/links/boards unchanged from AM. Bounded GA4/PostHog reads succeed; downstream
attribution unknown. No new checkpoint due.13 validated events,1025-event log
valid; full receipt in `pinterest-measurements/2026-10-25-pm/`. Storage now49GiB
free without cleanup by this run; morning ENOSPC remains historical, no repeat
alert. No public Pin created or creative/account/catalog/site/schedule/Bead
mutation, deploy or spend. Same ACTIVE cadence and October31 review/freeze.
Evidence PR[#286](https://github.com/37-Inc/goose.gifts/pull/286), retained
operator receipt54139ea; this is not site publication or runtime advancement.

## 2026-10-25 — bounded receipt-only terminal settlement

[owner+codex] The full permanent source/native completion reached its receipt
transaction, but the generic80k read margin refused the remaining keyed completion
reads. Added an explicitly admitted receipt-only lane: authenticate the actual
verified receipt/outbox/build and immutable package, recheck the exact small native
plan, resolve that same build, and finish telemetry/idle/successor without another
3,383-row hydration or inventory scan. Ordinary margins stay unchanged; this lane
uses5k per bounded batch inside the SAME2,341,389 cumulative read ceiling and prior
allowance. Local workerd proof of the actual eight-ID/history shape costs435reads,
24HTTP/54SQL and zero native writes. No new grant, batch, upload, activation or
deadline. Actual production terminal acceptance remains to be verified.

## 2026-10-25 — include the confirmed public tote duplicate in the same cleanup

[owner+codex] Extended the existing owner-reviewed cleanup for the exact confirmed
Dalmatian tote pair. Fresh capture and atomic CAS protect both rows and the keeper;
only the duplicate's public visibility/status/pointer changes. Identities, original
licensed content, slugs, active flag and native history remain. The authentic
2,359-public predecessor is unchanged. Reviewed next membership is3,352public and
31held:994promotions, seven total exact duplicates and24specific commodity holds,
all3,383identities and42articles. Shared factual notes are990 after removing that
one now-held key. Prior3,353/991 audits stay historical. Targeted publication,
successor/native-preservation tests, types/lint and two independent reviews pass.
This is not live until the original recovery and normal publication are accepted.

## 2026-10-25 — verify the original activated package, not a new feed

[owner+codex] The admitted permanent-only recovery reached the publisher but
newer feed/card code rejected the unchanged old release's prepared feed. Limited
post-permit permanent settlement to original package/inventory/context/snapshot,
site-identity and asset hashes; do not regenerate that historical package's
feed or route semantics using newer code. Preactivation and finite packages keep
full semantic verification. Actual source/projection/native/deployment checks
still gate the same receipt. No new upload, activation, batch or allowance.

## 2026-10-25 — retain the workspace until settlement completes

[owner+codex] Live preflight restored the missing frozen runtime from its exact
Git commit, without rebuilding or republishing. The approved recovery allowance
was then recorded, but a missing await closed the workspace before settlement.
Corrected the asynchronous lifetime and added a regression guard. Original
publication/checkpoint, ledger, read-only unknown and allowance remain unchanged;
resuming uses that same grant, never a replacement allowance or activation.

## 2026-10-25 — approved post-activation settlement recovery

[owner+codex] Cameron approved the previously requested bounded finalization
allowance. The old finalizer could not consume it after private-body expiry.
Added a narrowly admitted permanent-public/technical control reader, unchanged
current D1/native publication checks and restart-safe receipt/telemetry settlement.
No supplier deadline is renewed and no new build/upload/activation is permitted.
Independent expiry, owner, lost-ack and receipt tests pass; ordinary expired reads
still refuse. This is operator recovery code, not a claim of production acceptance.
The existing daily writer remains held until actual recovery and catalog release.

## 2026-10-25 AM — routine frozen Pinterest measurements

[daily-ops] Actual16:31:42.267UTC:28 public Pins, v11P6/F6; P1448/22opens/3saves/
2native outbound,F355/5/1/0. Only distribution increases; native actions unchanged.
Explicit bounded GA4/PostHog reads succeed; attributable downstream remains
unknown. No new checkpoint or lifecycle transition due.14 validated events,
1012-event log valid; receipt/limits in `pinterest-measurements/2026-10-25-am/`.
No public Pin created or creative/account/catalog/site/schedule/Bead mutation,
deployment or spend. Same ACTIVE measurement cadence and October31 review/freeze.
Fresh integration install hit ENOSPC. Removed only this run's incomplete525MB
dependencies; reused byte-identical-lock shared install, focused gates pass.
Host still has648MiB free; notify owner to free space, not to change the schedule.
Evidence PR[#280](https://github.com/37-Inc/goose.gifts/pull/280); retained
measurement receipt1408e67/storage recoverya86a0b1. No site publication implied.

## 2026-10-25 — final held review and complete private storefront acceptance

[owner+codex] Final held-cohort review admits994of1024:3,353public/30held,
all3,383identities and42articles preserved. Exclusions are six reviewed duplicates
and24individually documented commodity products; old inactive/pending scores do
not justify hiding the rest. Two identical-photo/model dragon-crown reseller
listings stay held; potentially distinct bib/print/size variants remain. The
confirmed already-public Dalmatian tote pair is separately tracked in
roadmap-lbbz1.3.4; it was not falsely counted among held removals.

All cards show image/title/shortdescription. Exact-ID/title site-authored notes
replace991generic fallbacks without changing source/native data, and keyword
search indexes the same visible notes without D1 calls. Directory-only retirement
preserves product URLs. Complete clean596fb83production-mode build and normal
release verification pass:17,228physicalfiles/6,798exactbytealiases/2,772Free
headroom. Desktop/mobile/LoadMore/search/Clear/empty/affiliate/guide/Random and
RSC byte-identity checks pass privately, with zero browser errors. The existing
daily/Monday limits also pass accurate local workerd capacity tests unchanged.

This remains CODE/PRIVATE PREVIEW, not an expanded public catalog. The earlier
eight-product repair is live; its receipt/build/idle/successor bookkeeping needs
the separately requested, still-unapproved bounded finalization allowance.
No extra supplier/model batch, paid upgrade, duplicate job or Vercel deployment.

## 2026-10-25 — repair live; final bookkeeping and catalog expansion pending

[owner+codex] The existing uploaded version is now actually serving the eight-
article repair as daily-2026-10-24-628707b5/runtime1e3b505. Independent public checks
retain2359images/descriptions and42original articles. No second supplier/model
batch or upload was used. Receipt/build/idle/successor settlement remains pending
after the internal same-run request cap; all5585HTTP/9582SQL/1841389reads/
14444writes and one authenticated read-only unknown stay charged. A separate
bounded post-activation finalization allowance is requested, not assumed granted.
Native-only finish verification keeps exact policy/bits/history; ordinary full
reads retain their original cutoff. Reviewed postflight simplification removes
two redundant same-owner inventory scans, preserving fresh final inventory,
both source/projection boundaries, actual native/deployment and idle checks.

The full owner-approved gallery/hold cleanup is separately implemented in PR279,
not yet published. Every card shows its existing short description; home replaces
the redundant directory, while individual product URLs remain. Actual full3355
preview:17237physical files,6802exact-byte aliases,2763Free-file headroom; all
images/descriptions and42articles retained. Desktop/mobile/search/load-more/empty
states and independent full asset/policy verification pass. Reviewed holds:
996promotions, four exact duplicate exclusions,24per-ID commodity objections,
all3383identities/history preserved. The one-time source-pinned operator fresh-
captures and requires the actual plan SHA, retaining ordinary daily limits.
Independent review identified two commit-before-checkpoint resume edges; fix and
fault-test those before live dispatch. Existing daily task stays held until
both original settlement and final catalog acceptance are genuinely complete.

## 2026-10-24 PM — match the rejected read-only deadline assertion

[owner+codex] First finish attempt stopped before activation. Offline exact
request reconstruction matched the retained two-SELECT unknown to the native
policy's old publication-cutoff assertion. The read-only permanent-catalog proof
now uses the separately approved finish window; original source/rights/request
times and native policy bytes stay unchanged. The unknown remains charged with
its bounded read-only reserve, not refunded. Same upload, ledger and finish grant;
no new product/model fetch, upload or paid capacity. Actual publication pending.

## 2026-10-24 PM — bounded uploaded-version finish and owner scope correction

[owner+codex] Owner approved finishing the existing acknowledged upload on Free,
without another supplier/model batch or build upload. Added a once-only same-ledger
finish allowance, fresh bounded dispatch authority, canonical validation and
read-only marked-CAS owner recovery before hydration; original claims, source
retention and charges stay unchanged. Focused recovery/authority tests and
independent review pass; actual activation/readback is the next operation, not
claimed here. Owner also requires every product card description, directory
retirement (not individual product URLs), publish-by-default resolution of old
holds and exact-byte static-file consolidation; isolated implementations are
being integrated under current Beads. Daily writer remains held until verified.

## 2026-10-24 — reviewed-finalizer timeout correction, not yet deployed

[owner+codex] The fixed uploader produced a genuine immutable version and
TransportACK, but activation remains held. The reviewed-only observation was
repeating full package/native checks inside30s after those same-owner checks
already ran; ordinary activation observes only provider prior. Removed those
duplicates from the short callback, retaining invocation-local package/native
proof, actual version/prior observation, fresh inventory before the unchanged
atomic CAS. No extra upload/activation or product/model fetch performed here.
Original run's remaining allowance is tight; another ordinary resume is NOT
authorized by an unmeasured cost assumption. Existing task and Bead stay held
pending bounded finish capacity/owner approval and actual public verification.

## 2026-10-24 — local uploader connection-race correction

[owner+codex] Reproduced both zero-POST failures offline: Wrangler's long
synchronous asset hashing retains a pooled loopback socket past the bridge's
idle close, causing EPIPE/ECONNRESET before its session POST reaches the bridge.
Explicit Connection:close on loopback responses passes the identical8s stall
without changing remote scope, budgets, timeouts or adding automatic retries.
Added one separately pinned, zero-POST-only transport continuation: authenticate
both old journals/logs, retain both failed markers and all original charges,
use a distinct pending/real-ACK pair and the unchanged shared activation CAS.
Original runtime/package1e3 and23:00UTC cutoff stay fixed. Production, daily hold
and Bead remain unchanged until actual publication/readback/public QA succeeds.

## 2026-10-24 — authorized repair and read-only upload continuation

[owner+codex] Executed the approved same-run eight-row article repair and
verified a complete static package:2359 public/1024 held products, all original
photos/descriptions and42 substantive/indexable articles retained. The initial
protected upload failed after exactly two known read-only metadata GETs, before
any asset/version POST. Production is not yet changed. Added separately pinned
V4 continuation support that reconstructs actual journal/log evidence, retains
original claims/tokens/attempts/deadlines/accounting, verifies the live prior
before upload, and requires a genuine command ACK plus atomic activation.
Original failure logs stay untouched in their registered retention directory.
The existing daily publication hold and `roadmap-lbbz1.4.9` remain open until
actual publication, receipt/build/idle-owner/public QA and successor handoff.

## 2026-10-24 — offline same-run adoption and original article proof

[owner+codex] Added one append-only execution/publication-context adoption and
an executable bounded recovery command. Original inputs, source deadlines,
owner, reservation and accounting remain untouched. Export and final SQL now
recognize narrowly proven original article approval without rewriting current
source/editorial hashes/status. Integrated the eight-row repair and distinct
original/execution successor identities. Independent adversarial review and
offline tests only; no provider call, push, merge, deploy or timer change.
`roadmap-lbbz1.4.9` remains open pending separately authorized live verification.

## 2026-10-24 — offline bounded editorial-recovery adapters

[owner+codex] Implemented ten-row capture, exact eight-row atomic repair,
immutable replacement proposal and actual-observation successor reconciliation;
added failure/ACK/expiry/accounting/FS regression coverage and independent
review. Original publisher cannot retain42 indexable articles without a new
proof contract; existing17:32UTC publication context has now elapsed. No live
capture/repair/publication, context renewal, owner/ledger/timer change or push.
`roadmap-lbbz1.4.9` remains open; recovery document records exact decision/gates.

## 2026-10-24 — offline editorial-preservation correction

[owner+codex] Reproduced the held daily run's exact eight-article loss from saved
inputs: title/photo metadata and dimensional-unit casing, not factual changes.
The narrow projector fix preserves existing approved copy without promoting
fresh supplier/vector proof. Added regression tests and a same-run recovery
proposal (`EDITORIAL_REFRESH_RECOVERY_2026-10-24.md`). Local-only: no provider
calls, merge/deployment, data repair, owner/counter/timer change or extra batch.
Bead `roadmap-lbbz1.4.9` remains open; publication hold remains in place.

## 2026-10-24 PM — routine Pinterest measurement; Hat seven-day observation

[daily-ops] Actual23:34:34.807UTC:28 public Pins,v11P6/F6; profile3894/60opens/
8saves/2native outbound,P1441/22/3/2,F353/5/1/0, unchanged from AM. Bounded
GA4/PostHog reads succeed; attributable site/retailer actions stay unknown.
Hat7day observed honestly late6h49m42.528s at four impressions/no native action;
no exact-age history invented.14 validated events;998-event log valid. Full
receipt/limits in `pinterest-measurements/2026-10-24-pm/`. No public Pin created,
creative, account/catalog/site/schedule/Bead mutation or deployment. Same ACTIVE
measurement-only cadence; exact October31 review and posting freeze unchanged.
Evidence PR[#278](https://github.com/37-Inc/goose.gifts/pull/278), retained
operator receipt commit0a6baa6; this merge is not a site publication.

## 2026-10-24 AM — frozen Pinterest cohort, post-redirect measurements

[daily-ops] Actual16:33:54.943UTC read verifies28 public Pins,v11P6/F6;
P1441/22opens/3saves/2native outbound,F353/5/1/0. No new native acquisition;
site/retailer attribution remains unknown. Bounded GA4/PostHog reads succeed.
Recorded honest late Opossum7day observation; Hat7day snapshot is too early.
14 validated events/full JSON in `pinterest-measurements/2026-10-24-am/`;
984event log valid. New evidence explicitly retains the independently authorized
Goose-to-Stupid redirect as a destination intervention, not a format effect.
No public Pin/creative/account/catalog/site/schedule/Bead write or deployment.
Exact October31 review and subsequent explicit posting-approval gate unchanged.
Evidence PR[#277](https://github.com/37-Inc/goose.gifts/pull/277);
retained-operator evidence commit434b85d. No site publication is implied.

## 2026-10-23 PM — Goose domain redirects and Google site moves

[owner+codex] Took over existing redirect migration Bead. Cloudflare Free now
301-redirects HTTP/HTTPS apex/www Goose paths and query strings to Stupid,
independent of Vercel/Neon.40/40 matrix cases,28/28 approved Pin links and184
sitemap targets pass; holds/404s are preserved. Google TXT ownership, successful
184-page sitemap and both domain/www Change of Address readbacks are recorded
in `goose-redirect-2026-10-23/`. No new-site deploy, catalog/Pin/schedule mutation,
provider deletion, renewal change or spend. v11 records the destination
intervention; exact review deadline/posting freeze unchanged.

## 2026-10-23 PM — resumed Pinterest task executes measurements only

[daily-ops] First resumed scheduled read completed23:30:08.162UTC:28 public Pins,
v11P6/F6, unchanged native outbound2P/0F and unknown attributable downstream.
GA4/PostHog bounded reads succeed; previous504 remains a recorded gap. Added
three honest late seven-day learnings (spider/belly/frog), with opossum/hat gates
not closed early.16 validated append-only events and full run receipt are in
`pinterest-measurements/2026-10-23-pm/`. No public Pin, creative, site/catalog/
account/schedule/Bead mutation or spend. Existing task stays ACTIVE for metrics;
review/posting freeze unchanged. Current channel wording now reflects restart.

## 2026-10-23 — Pinterest Stupid.gifts integration; measurement-only restart

[owner+codex] Read-only publication-bound D1 candidate source replaces retired
Postgres; future canonical product-package validation targets Stupid.gifts while
preserving historical Goose packages/receipts. Added fail-closed production/
Sandbox freeze, bounded GA4/PostHog measurement, null-safe native metrics and
receipt-derived review timing. Actual account/catalog/dry-run, all28 destinations
and tagged QA receipts are in `pinterest-cutover-2026-10-23/`. The same task/cadence
resumes measurement only after merge; no image, Pin, deployment, catalog job or
provider-setting mutation. v11 stays P6/F6 until review and new owner approval.

A running, human-readable log of the meaningful changes made to goose.gifts and
what's planned next. Its job is to give Cameron and any Claude session shared
context: **what we've done, and where we're going.**

- This log is commingled on purpose: both interactive owner+Claude sessions and
  the autonomous daily operator write here. Tag each entry with who did it —
  `[owner+claude]` for a hands-on session with Cameron, `[daily-ops]` for an
  autonomous run.
- Keep it skimmable. One short block per change: **what shipped**, **why**, and
  the PR/commit. Detailed operational metrics stay in `JOURNAL.md`; strategy
  lives in `ROADMAP.md`; open asks live in `NEEDS.md`. This file is the
  narrative thread across all of them.

> **Convention (do not skip):** update this file as part of any working session
> — append shipped work to the Changelog and keep "Upcoming / planned" honest —
> *before ending the session*, without waiting to be asked. See `CLAUDE.md`.

---

## Upcoming / planned

- Verify the first actual scheduled normal-run cost, storage/static growth and
  build/cleanup duration (`.4.8`), plus normal4/6 refresh rotation and Monday
  admission-before-enrichment evidence (`.4.14/.4.11`).
- Finish the bounded podcast-spike readiness assessment (`.4.16`) and await
  Howie's feedback. Existing Pinterest measurement remains separate; no new
  posting or Creator Product Research integration is authorized here.

### Historical planning notes — superseded by current Beads and runbook

- [owner+codex, 2026-10-23] Simplification is in review: no speculative native
  deletes for ordinary legacy refreshes; tracked daily operator; shorter active
  runbook; product-led homepage and database-free cleared-catalog keyword search.
  Full catalog retained. Next16.4.3 audits clean. Live canary/publication and
  existing-task activation are still pending; no extra merchant fetch approved.

- [owner+codex, 2026-10-23] The complete authentic offline recurring flow is
  implemented at `fb4fff2`/`89dffd6` on the same readiness branch: full inventory,
  native history/current deltas, runner, real build/verifier/protected upload,
  publication receipt and body-free next-day successor after purge/reopen.
  Exact finite-profile validation at `076bc07` PASSES under the active
  5,000HTTP/12,000SQL/2M reported reads/50k writes limits: Monday3,106HTTP/7,368SQL,
  next day2,314/5,909. Both finalize once; original unknown/holds/native bits
  survive purge/reopen, and Tuesday makes no model calls. This is direct bounded
  execution, not inference from the older larger probe. Source review and164
  focused regressions pass. Exact receipt is in `docs/ops/evidence/`.
  Repository review/integration is tracked in PR267. Remaining live boundary: actual indexed D1
  billing, fresh shared Free headroom and real-time lease/pacing/live canary,
  then existing scheduler activation. No credentials, live gates or allowances
  changed; old Neon OFF, new writer GATED, Pinterest PAUSED.

- [owner+codex, 2026-10-23] Historical generic-prior publisher/cleanup proof
  remains at `35ae309`/`89e620a`:full-catalog checks sit outside the short native
  resolver and terminal success/cleanup is tested. Successful full generic-prior
  daily/Monday flows now include real build/upload/retry accounting:
  1196HTTP/4712SQL and1843HTTP/5874SQL. A finite3000/12000 candidate fits those
  measurements;800/1200 is an internal guard, not a new approval requirement.
  The complete authentic successor fixture above supersedes the missing-chain
  gap and the generic3,000-request candidate; do not add these older counters
  to the integrated totals. Actual row/headroom acceptance remains separate.
  Unmerged/unpublished.
  No schedule, credential, provider allowance or live catalog changed.

- [owner+codex] Faithful presentation restoration is complete and verified on
  `existing-restore-6856584cbd6a`:2,359 original public photos/descriptions,
  3,383 identities/1,024 holds and42 substantive articles. Actual receipt,
  resolved build, idle owner, browser/mobile and keyword search pass. All prior
  failures/charges remain; no replay, generation, refetch or paid upgrade.
  Next separate work is ordinary daily-writer/bulk-resolver readiness; keep it
  gated. Pinterest restart and provider retirement remain separate.

Living list; reorder as priorities shift. Not a commitment, a shared view of
what's likely next.

- **Historical first full-catalog release — preserve its receipt** [owner+claude]:
  `permanent-catalog-063d9a31ee4f` now serves 2,359 gifts, with 1,024 intentional
  holds and all 3,383 private products preserved. Actual receipt, resolved build,
  idle D1 owner, public body hashes and browser/search checks passed. Runtime is
  the frozen `063d9a3` package, not every later UI/polish merge. Tool43 completed
  the once-only continuation after PR259; all eight unknowns and prior charges
  remain. No replay, allowance re-anchor or expiry-driven product removal.
  Permanent bases have no expiry; eight optional photo overlays still expire
  October22 22:18:10.044Z. Exact receipts/costs are in `JOURNAL.md`.

- **Owner correction — preserve the full catalog:** the historical eight-gift
  launch was only the first slice. `roadmap-lbbz1.3.2` required actual
  source/production reconciliation, persistent original catalog fields and
  compliant supplier-field fallbacks rather than expiry-driven product removal.
  Live pruning/deactivation/index deletion is paused; the existing daily task
  now records that prohibition. Preserve all IDs, slugs, native vectors and
  history. Bulk migration is separate from the ten/day refresh allowance.
  The owned history-union code is merged in PR229; permanent text/pages and
  separately expiring photo overlays are implemented in PR228, with a real
  2,392-item synthetic static/browser test (15,422 files; no paid plan).
  Actual private import/recovery, positive permanent-content clearance and the
  2,359-product publication are accepted. Preserve original evidence and do not
  resume daily writes yet.
- **Homepage/privacy cleanup shipped:** `roadmap-lbbz1.5.1/.5.2` are closed on
  actual Cloudflare source `82efb21` and live browser/HTTP evidence. Exact
  headline, fewer labels, 24+24 static browse, guide glyphs and Index retirement
  are live; submit-based search avoids per-keystroke model calls. Eight public
  gifts were the historical launch slice; the current accepted catalog has 2,359.

- **Cloudflare release path:** the permanent catalog is finalized on source
  `063d9a3`; do not replay it, `82efb21` or the original `9943718` recovery. Vercel
  remains frozen, retaining the old origin/Neon as rollback. The daily D1
  writer remains gated; final Vercel/Neon retirement is separate.

- **Stupid Gifts daily writer:** the 2,359-product public release is finalized,
  but routine D1 maintenance remains gated. PR #221 fixed
  bounded verification/read-accounting; original-permit settlement did not
  repeat upload, activation, merchant or model calls. The same existing task
  forbids the old Neon entry and holds new D1 maintenance. The 2,359-product
  projection does not fit the ordinary 800 HTTP / 1,200 SQL / 10k-write profile; scoped
  verified-Free routine capacity, bounded prior/vector proof, current semantic
  evidence, body-free successor seal and an actual daily canary remain open in
  `roadmap-lbbz1.4`. No global cap increase or new owner gate is implied. Compact D1 daily/
  discovery reads now avoid transferring full archive/vector bodies for every
  catalog identity; this is tested efficiency work, not a live daily canary.
  Bounded hardening resolves existing merchant/model credentials
  before claiming a writer or reserving cadence, drains timed-out pre-activation
  reads, and removes old-site raw database search logging. These changes do not
  enable the new writer or prove a complete Monday publication fits its budget.
  Local registered-body expiry cleanup continues; original rights do not renew.
  Existing dependency-audit findings are separately tracked in
  `roadmap-lbbz1.4.5`; Cameron approved merging the publisher fix separately and
  asked us to take care of straightforward dependency/toolchain updates.
  Compatible DOMPurify/parser patches are verified with a clean production
  dependency audit and byte-identical app/static styles. The remaining unpatched
  `braces` finding is development-only and stays tracked, not silently ignored.

- **Stupid Gifts launch — primary project priority:** October19 owner asked
  for a concrete Cloudflare/static/data-migration and show-focused design spec,
  plus registration of `stupid.gifts`. See
  [STUPID_GIFTS_LAUNCH_SPEC.md](STUPID_GIFTS_LAUNCH_SPEC.md) and
  `roadmap-lbbz1`. Protect Neon runway, prove one complete migration slice,
  reconcile data and move hosting, then launch the curated new identity.
  Domain registration is complete ($28.20/year, auto-renew enabled). Final
  review adds Pinterest app/profile and scheduler cutover, affiliate ownership
  verification, content-rights/expiry gates, and the `/howie` landing experience.
  Correct Amazon account/site-list work was verified October21 under Riley's
  store; broader provider follow-ups remain in `roadmap-lbbz1.8`, including GA4/Search Console/
  Google Cloud and remaining-provider rebrand checklist. Research/pricing
  integration is post-launch (`roadmap-mt1gp`). Implementation and staged
  migration are authorized and underway; stupid.gifts is now live on Cloudflare
  Free with2,359 cleared public products. Private and prepared-public catalog
  acceptance passed; recurring writer acceptance remains separate.
  October21 owner approved using the existing Codex task for up to ten daily
  existing-product refreshes and weekly discovery. Finish private restart/
  cleanup and daily-writer acceptance; hosted CI/Cloudflare Cron is deferred.
  Cloudflare account remains Free; $15 was an estimate, not a subscription.
  Owner explicitly requires a measured need and renewed approval before any
  paid upgrade; preserve shared-account quotas during validation.
  Final retirement (`roadmap-lbbz1.7`) covers Vercel/Neon removal, GitHub
  rename, the live 37.technology listing, independent redirects and an
  expiry-aware old-domain auto-renew decision.
  Owner-approved simplification retires bundle URLs/generation and obsolete
  admin/reporting features; GA4 is the reporting focus. Old product-share
  URLs and their ID maps/legacy OG endpoint are also retired from the plan.
  The six dependent Pinterest Pins are deleted; the other 28 Pins remain.

- **Pinterest — owner-paused for Stupid.gifts migration:** October21 scheduler
  PAUSED/readback verified; cadence/chat and all v11 evidence retained. The
  separate catalog job is untouched. Account/app rename is now complete:
  Stupid.gifts / stupid_gifts, same IDs and Standard access retained. The new
  domain is TXT-verified/claimed and selected in profile/app metadata; old
  Goose claim and Pin links remain. Verify
  new-site redirects, catalog sourcing/enrichment, analytics and Pinterest
  configuration before owner-authorized restart. Central tracking is reconciled:
  the creative skill-forward-test Bead is closed on existing v5/v6/planning
  evidence; `roadmap-lbbz1.8.1` is the single remaining Pinterest cutover child
  under the existing provider task. Bowling's new-domain path returning 404 means retained
  Pins must not be blindly repointed; sheep works on both domains. The October31
  review remains pending and will not execute automatically while paused. A new experiment is
  still required before more creative/publication. See PINTEREST_STUDIO.md.
  Final birthday-hat poster
  makes P6/F6,twelve of twelve. Exact full-cohort review deadline is
  2026-10-31T16:44:52.279Z; first regular eligible scheduled review October31
  at4:30PM Pacific. All twelve memberships/receipts and review-delivery state
  are in PINTEREST_STUDIO.md/v34. Keep the saved schedule/cap history intact,
  but generate/publish nothing further, even after review,
  until a new explicit owner experiment. Generation/publication ceilings are
  disabled; a regression-tested validator fix permits already-public metrics.
  Bowling/toast/therapist28day are recorded/lifecycle-archived; retain public
  Pins/cohort membership. Opossum/hat24h are recorded. Hat7d/28d and other
  newer checkpoints remain pending until eligible; next sheep7day October20
  at20:07:09.336UTC. No acquisition/format winner.

- **Product landing measurement**: compare qualified product-page visits and
  existing retailer-click events after the compact product-first layout
  (`roadmap-8hls`); keep QA identities out of acquisition reporting.

- **Cleanup shipped; PostHog end-to-end receipt pending**: PR #160 retired unused
  admin/auth/reports and detailed click writes while preserving operations,
  history and the explicit adapter (`roadmap-vpmm.4.3`). Production search,
  GA4, affiliate and cache-auth checks pass; sparse PostHog storage has resumed,
  including October17 page/list events, but the operator retailer receipt still
  needs verification. Retain the historical gap and shared billing cap. The
  completed conversion review (`roadmap-vpmm.4.6`) proposes a smaller entry
  hero/guide block and a factual curated opening cohort; visual work awaits the
  owner choice in `CONVERSION_REVIEW_2026-10-02.md`.

- **Neon compute — new runway incident:** October19 provider readback was
  80.14/100 CU-hours with five-minute scale-to-zero enabled and suspension
  observed. Remeasure burn and investigate remaining uncached share/product
  paths under `roadmap-lbbz1.2`. The earlier `roadmap-2pxe` cache work remains
  closed/shipped; its expected reduction is not a current usage measurement.
- **Indexation — guide baseline healthy; product cohort monitoring.** The seven
  priority guide surfaces are submitted and indexed, and 58 factual product
  pages are live in the current 106-URL sitemap. At the 2026-08-21 14-day check,
  two of five sampled gift pages are indexed, two are discovered, and one
  remains unknown; all five are technically crawlable and self-canonical.
  Keep the 7/14/28-day product cohort gate before catch-up volume. The Dad
  guide's 2026-08-25 checkpoint remains inconclusive because Google has not
  recrawled the August 11 copy; recheck it and the newly improved kitchen guide
  on 2026-09-08 (Beads `roadmap-fkvo`).
- **Distribution / Pinterest — measure the guarded production cohort.**
  Pinterest approved the `Goose.gifts` app on 2026-08-24. Production OAuth
  refresh, account/board/metrics reads, and a real-board create dry run passed
  on 2026-08-25 with every required scope. The scheduled studio now runs
  bounded editorial-format comparisons with two spaced slots: each run may
  publish at most one exact hard-gated package and each local day at most two,
  with a quality-gated no-op otherwise. The minimum
  publisher now checks Cameron's exact approval event, current candidate
  state, account, complete package, 2:3 asset, and duplicate URL; it read-
  verifies and durably records the result. It may write only an exact approved
  queue package. The old ad-style and Sandbox profile debris is gone, and the
  completed access work is closed in Beads `roadmap-fd1h`. Cameron approved the
  raw-chicken-vase package on 2026-08-28; the production API created and read-
  verified public Pin
  `1107815208387225923`; the 2026-08-31 cycle then created and read-verified
  Butt Station Pin `1107815208387477273` through the same production path.
  The 2026-09-01 cycle published the ninth product-faithful Pin, Lick'em cat
  brush `1107815208387553278`, through the guarded production API after a
  product-truth-gated 4.75/5 review. The 2026-09-02 cycle published the tenth,
  Pizza Boss 3000 `1107815208387630624`, after a separate 4.75/5 still-life
  review and guarded production readback. The afternoon slot published the
  eleventh, Bullshit Button `1107815208387654951`, as the first restrained
  headline-format test after a 4.50/5 full-resolution review. The 2026-09-03
  morning Arm B slot then published the twelfth, Toilet Golf
  `1107815208387708056`, after a separate 4.50/5 truth and typography review.
  The afternoon Arm A slot published the thirteenth, Middle Management statue
  `1107815208387734801`, after a 4.75/5 clean-editorial review. Three of the
  bounded 12 format-test Pins were live at that point. The 2026-09-04 morning
  Arm A slot published the fourteenth product-faithful Pin, medieval cat
  tapestry `1107815208387789981`, after a 4.88/5 review. Four of 12 format-test
  Pins were live at that point. The afternoon Arm B slot then published the
  fifteenth product-faithful Pin, Wacky Waving Inflatable Tube Guy
  `1107815208387817822`, after a 4.63/5 truth and typography review. The
  2026-09-05 morning Arm B slot published the sixteenth product-faithful Pin,
  Gratiator `1107815208387877454`, after a 4.88/5 source, function, and
  typography review. The afternoon Arm A slot published the seventeenth
  product-faithful Pin, Shark Coffee Mug `1107815208387907452`, after a
  4.88/5 source and full-resolution review. The 2026-09-06 morning Arm A slot
  published the eighteenth product-faithful Pin, Fresh Memes squeaky dog toy
  `1107815208387966131`, after a 4.88/5 source and full-resolution review. Eight
  of 12 format-test Pins were live at that point, balanced at four clean and
  four headline. The afternoon Arm B slot published the nineteenth truthful
  public Pin, Prank-O My First Fire box `1107815208387994026`, after a 4.75/5
  exact-source composite and typography review. The 2026-09-07 morning Arm B
  slot then published the twentieth truthful public Pin, Wiener Switch night
  light `1107815208388049691`, after a 4.5/5 exact-source composite and
  typography review. The afternoon Arm A slot then published the twenty-first
  truthful public Pin, Mystic Pickle `1107815208388077586`, after a 4.75/5
  source and full-resolution review. Eleven of 12 format-test Pins are now
  live: five clean and six headline. Arm B has one impression, Arm A has none,
  and neither has a downstream action, so keep the cap and measurement gate
  intact. The 2026-09-08 morning slot published the twenty-second truthful
  public Pin, The American Mustache `1107815208388134634`, after a 4.63/5
  exact-source museum editorial review. The clean-versus-headline comparison
  completed at one impression per arm and no action, so it is inconclusive from
  lack of distribution. Cameron authorized the next 12-Pin mix: six playful
  product-specific editorial posters and six bespoke annotated field notes,
  with the same two-slot ceiling and harder 14-day/minimum-exposure review. The
  first Arm F package, Red the Crab `1107815208388715714`, is now public and
  read-verified. The second Arm F package, The Moon Ring
  `1107815208388765155`, is also public and read-verified after a 4.88/5
  product-truth review. The first Arm P package, Chia Pet Gnome
  `1107815208388788830`, is public after a 4.88/5 source-truth review and one
  localized hat correction. The second Arm P package, mini tabletop bowling
  `1107815208389000013`, is public after a 4.88/5 source and full-resolution
  review; the crochet birthday-toast breakfast field note followed after a
  4.88/5 source, annotation, and full-resolution review, followed by the
  4.88/5 Desktop Therapist boardroom field note. V11 stands at Arm F 4/6, Arm P
  2/6, and 6/12 overall. The October 13 recovery pull confirms all six now
  have public impressions; no outbound click is recorded. No conversion
  winner or new cohort is authorized by that attention signal.
  Helps indexation (external signals).
- **Pinterest creative workflow — measure the current public cohort.** The
  source- and scale-corrected Screaming Goat boardroom was owner-approved and
  browser-published as public Pin `1107815208385022014`. The stronger hippo
  vanity package was then owner-approved and browser-published as public Pin
  `1107815208385331910`; the exact hippo desk package is now also live as public
  Pin `1107815208385562809`. The goat has 131 public impressions, two Pin
  clicks, and one save, but no outbound click; before the eighth Pin launched,
  the full truthful cohort had 236 impressions. The first enriched-catalog forward test produced one new
  4.75/5 raw-chicken-vase survivor, now live through the guarded production API
  as the seventh product-faithful Pin. A second current-catalog test produced a
  `4.63/5` Butt Station architecture-desk survivor and published it as the
  eighth. A third current-catalog test produced a `4.75/5` Lick'em cat-spa
  use-reveal and published it as the ninth. A fourth produced the 4.75/5 Pizza
  Boss old-master still life and published it as the tenth. The mature
  alligator, ceramic-eye, goat, breakfast, and hippo-vanity candidates are
  archived in telemetry without deleting their public Pins; raw chicken, hippo
  desk, Butt Station, Lick'em, and Pizza Boss remain measuring. Measure before
  drawing a performance conclusion.
  Canonical gift pages replace product-pinned random-gift URLs. The owner
  subsequently approved retiring legacy share URLs without redirects and
  deleting the six dependent Pins; that cleanup is complete.
  Public posting remains exact-candidate approved. The production API transport
  and minimum publication guards are ready; interactive browser publication
  remains a fallback.
- **Amazon prices — deferred** (unchanged): the Creators API isn't delivering
  prices in practice (0.5% coverage; 0/122 recent enrichments), so
  commission/price-weighting stays parked.
- **Catalog-first relaunch** (daily-ops track): keep improving catalog depth,
  enrichment/relevance, search results, outbound CTR. `ROADMAP.md` Phase 1.
---

## Changelog

### 2026-10-23 [owner+claude] — Repair the two full-suite closeout failures

Owner requested a complete rerun after PR261. Current main `f03b334` reported
1,138 passes, two failures and26 standard opt-in/build-dependent skips; the
additional169 offline tests and lint passed. Corrected the stale migration test
to cover the unchanged10k default, explicit finite50k profile and50,001 refusal.
The unchanged expired-lease proof passed in isolation; run its real durable-I/O
file once after the parallel staging fixtures, retaining all tests and production
deadlines. A harness regression checks that separation. Complete corrected gate
on `523252c` passes1,149 tests/0 failures/18 standard skips, plus170 supplemental
tests/0 failures/skips: all109 offline test files covered. Both strict typechecks,
lint and clean-source synthetic build/verifier pass. Full initial/final TAP logs
and exact counts are retained in the retirement folder's October23 receipt.
PR268: https://github.com/37-Inc/goose.gifts/pull/268. No production code, budget,
provider/API, catalog, publication or scheduler change; `roadmap-lbbz1.8.2` owns
the final closeout.

### 2026-10-23 [owner+codex] — Take the completed offline implementation through PR267

Opened PR267 for the existing tested branch after checking for duplicate PRs,
deployment workflows/hooks and merge requirements. Current main's PR266 squash
has the exact original base tree; merge9a5f6c2 preserves every tested commit and
the unchanged evidence hash. Requested the configured Codex GitHub review;
actual review/merge results are recorded in that PR and canonical Beads, not
inferred from local commits. A branch-wide whitespace check found one extra
blank line in the extracted test helper; removed it without changing behavior.
No production, catalog, credential, cadence, paid-plan or live-gate change.

### 2026-10-23 [owner+codex] — Complete the finite offline recurring-maintenance handoff

The authentic 3,383-identity Monday ten-plus-twenty and next-day ten flow passes
with real local build/verifier/protected upload under the exact 5,000HTTP /
12,000SQL /2M reported-read /50k reported-write profile. Test commit `076bc07`
adds direct cap assertions and selects only this full two-day reproduction;
implementation/harness `fb4fff2`/`89dffd6` remain unchanged. Both final receipts,
original1,024 holds/native bits and first-day unknown survive actual purge/reopen.
Local source review,164 targeted regressions, both strict type checks and lint
pass (25 existing warnings). The receipt preserves the earlier larger probe;
the runbook removes the obsolete missing-successor diagnosis. No live/API,
credential, remote Git/Dolt, deployment, schedule/gate or paid-plan change.
Actual D1 billing/shared headroom and real-time live canary remain separate;
new writer stays gated. This branch is local and awaiting coordinator integration.

### 2026-10-23 [owner+codex] — Original catalog presentation restored on Cloudflare

All2,359 public image URLs/descriptions are restored as-is and actually live;
3,383 identities/1,024 intentional holds preserved,42 original articles remain.
Verified exact live package bodies, loaded photos,24→48 distinct cards, mobile390,
deep products, affiliate tags, sitemap/Index404 and keyword search. Real receipt,
resolved build and idle owner close the catalog restoration. No new models,
supplier fetches, deletion or paid upgrade. All four unknowns remain charged;
exact evidence is in JOURNAL. Daily maintenance remains separately gated.

### 2026-10-23 [owner+codex] — Keep the verified upload through lease recovery

The faithful2,359-product image/description package is built and uploaded; actual
activation is still pending, not claimed complete. Guarded build cleanup exposed
the original ten-minute build lease. Reclaim that lease before future uploads;
permit an explicitly reviewed, ACK-bound same-upload claim adoption for this
unactivated version. No re-upload, changed source/intent, renewed rights, budget
reset or paid plan. Daily maintenance remains separately gated.

### 2026-10-22 [owner+claude] — Retire the unused Google Custom Search fallback

Cameron asked to remove the old Programmable Search integration after Google's
transition reminder. Prepared Creators-only source cleanup: removed the Google
request/parser/GetItems fallback, unused parsing helpers and sample credentials;
replaced obsolete setup instructions with a retirement notice. Regression
coverage checks that stale credentials cannot trigger external fallback calls,
while partial/empty results, throttling telemetry and receipt failures remain
honest. Only `customsearch.googleapis.com` was disabled in
`goose-gifts-1759468598826`; the reloaded console offers Enable. The prior
30-day table showed five requests, not zero historical use. Project, keys,
other Google APIs, live catalog, source-pinned publications and schedules were
left alone. Receipt/screenshots: `google-custom-search-retirement-2026-10-22/`.
Tracked by **Retire unused Google Custom Search API fallback**
(`roadmap-lbbz1.8.2`). No replacement service or spend.
PR: [#261](https://github.com/37-Inc/goose.gifts/pull/261). The broad sweep
initially failed; the related historical-provenance test now verifies
the immutable pinned Git blob rather than today's edited whole file; all eight
provenance tests pass without changing old evidence. Catalog checks (121),
publication-timeout checks (10), lint and synthetic build/verifier pass.
Two stale guide-copy assertions now match the existing approved UI; the old
expectation reproduces on clean pre-change `6e710fb`. All20 provenance/guide
checks pass. Both publication cases pass isolated serial replay without any
publisher change or timeout relaxation; all identified failures are cleared.
Do not call the initial whole-suite run green or claim it was repeated in full.
See `google-custom-search-retirement-2026-10-22/validation.json`.

### 2026-10-22 [owner+claude] — Publish and verify the prepared full catalog

Actual Cloudflare release `permanent-catalog-063d9a31ee4f` serves frozen runtime
`063d9a3`:2,359 public gifts /1,024 intentional holds /3,383 preserved products,
with31 indexable articles. Receipt `ded3e5d4…1e34e0`, resolved build, idle D1 owner,
public prepared-body hashes and real mobile/browse/search checks passed.
PR259 (`fe8272f`) and tool43 enabled the reviewed once-only continuation; final
ledger retains all eight unknowns. No merchant/model/native writes occurred.
Eight photo overlays keep their22:18:10.044Z expiry; bases do not expire.
This is actual acceptance, not a claim that later `main` UI or the daily writer
is deployed/enabled. Daily `.4` remains gated; Vercel frozen, Pinterest paused.
Detailed immutable receipt hashes, costs and cleanup boundaries are in `JOURNAL.md`.

### 2026-10-22 [owner+claude] — Bind a fresh finite publication authorization

- Added explicit v3 reviewed dispatch authority for the existing prepared
  package, preserving original requests, owner, tokens, counters, v1/v2 grants
  and supplier expiry. Future reviews, wider windows, foreign prior grants and
  expired dispatches refuse; accepted activation may still resolve read-only.
- Source-only checkpoint `c56f36b`:32 core cases and the focused v2/v3 publisher
  replay paths pass, including one upload/activation across reopen. The private
  continuation retains all eight unknowns and the original600k/300k allowance;
  no profile, canary or provider action is authorized by a test or source merge.

### 2026-10-22 [owner+claude] — Make the default build match Cloudflare

`npm run build` now uses the existing reviewed, source-pinned static builder;
`build:staging` stays compatible. The old Neon-backed Next build is explicitly
`build:legacy`, with its separate rollback environment. The Cloudflare build does
not fetch catalog data or deploy; an explicit snapshot/release context remains mandatory. This
removes an obsolete credential dependency without weakening release verification.

### 2026-10-22 [owner+claude] — Add an independently authored prank-box disclosure

Add “Empty prank gift box. No fire kit included.” beside the exact Amazon item's
card and detail heading. This is new owned site editorial, with the dated reference
and prior factual-review provenance in source—not a changed product DTO, permanent
grant, supplier deadline or snapshot. Server-provided context keeps its identity
out of shared JavaScript. No data mutation or publication is performed here.

### 2026-10-22 [owner+claude] — Keep photo-free catalog cards compact and honest

Replace repeated full-size generic pictures with the existing gift glyph and a
quiet photo-unavailable label. Only original optional-photo slot IDs reserve
image geometry; guarded supplier URLs/deadlines and expiry behavior are unchanged.
Placeholder art is decorative, guide headings use plain public language, and
24+24 browsing/search/privacy controls remain. This is source/local QA, not a new
publication or writer activation; public acceptance remains eight gifts.

### 2026-10-22 [owner+claude] — Accept private full-catalog migration and recovery

Actual final-source/all-24-table production union, schema 0015 and local native
recovery passed; the latter reconciled 13 tables / 11,932 rows / 3,492 original vectors
and the ten-product D1 rollback delta without claiming a universal ACL barrier.
The real permanent installer completed 2,359 ready / 1,024 held / 31 substantive
articles and released its owner. Exact receipt hashes and non-reset ledgers are
in `JOURNAL.md`. Final staging: 895 pass / 12 optional skips / zero failures; full lint
zero errors with 25 pre-existing warnings. Public acceptance remains eight gifts
until frozen `063d9a3` publication completes. Daily D1 writer stays gated; no
Pinterest restart, Vercel deployment, paid plan or merchant/model cadence change.
Actual static build/verify now passes with separately pinned `53d52a8` tooling:
15,121 assets / 23,690 logical guarded routes, 273.77MiB output. PRs243–245
correct the owned-placeholder guard, exact claimed-only lease checkpoint and
private aggregate package bound; wire/per-file/security limits stay intact.
Schema0016 applied at13:14UTC, preserving all existing rows/native state and
three retained read-only unknown charges. PR248's `3bfefe` continuation is now held
before asset/version upload by protected session uncertainty; the separate
metadata diagnostic does not acknowledge that old request. No public acceptance
receipt exists; the exact current ledger and reviewed recovery plan are in the
current `JOURNAL.md` checkpoint.
PR249 (`16518b9`) is merged and its operator pin adopted. The reviewed14:33
continuation returned pending; actual first-proof reads disproved the earlier
whole-flow cost confidence. Public remains eight; no automatic retry/profile or
counter reset. Offline query packing is not Cloudflare scanned-row billing.
Future journal read/purge MUST use final `16518b9` in `stupid-final-catalog-operator`,
not superseded tools or frozen runtime63.
See `JOURNAL.md` for exact receipts, non-additive test counts and photo deadlines.

### 2026-10-22 [owner+claude] — Align private publication file count with Free static capacity

- Allow up to20,000 actual package files, conservatively including private
  metadata, using the existing static assembler's Free asset limit. Retain the
  128MiB total, exact binary hashes and all private-file/path/symlink checks.
  Filesystem tests cover a15,422-file package and both20,000/20,001 boundaries;
  this is local capacity evidence, not a publication or a daily budget increase.

### 2026-10-22 [owner+claude] — Select the cooperative rollback packet in native replay

- Fix the local native drill's rollback ledger to use the selected cooperative
  packet checksum, rather than dereferencing the absent synthetic-only input.
  Both-input refusal, original native/full-field validation, isolated resources
  and cleanup are unchanged. The fresh network-none cooperative native fixture
  passed, including its exact acknowledged packet checksum; actual source
  recovery remains an operator step.

### 2026-10-22 [owner+claude] — Preserve cleared catalog fields during maintenance

Prepared daily D1 projection carry for an existing exact permanent base and its
original grants, including private hold recovery. Changed facts/invalid articles
lose only long copy and indexability; current curation still holds the listing.
Finite native eligibility remains separate, original native/source bytes stay
intact, and SQL time cannot renew merchant evidence or authorize vector deletion. Shared lookup
`6fc02bb` keeps direct safe bases usable with retained merchant root evidence.
Local SQL/store regressions pass; no provider calls or daily-writer activation.

### 2026-10-22 [owner+claude] — Prepare a bounded one-time migration budget

Added an explicit checksum-bound migration-only REST profile requiring recent
account-wide UTC-day usage, the same retained ledger and a measured whole-run
envelope. Its calculation leaves conservative Free headroom and caps rows at the
requested allowance, without growing ordinary or weekly limits, resetting old
journals, refunding unknowns or carrying the profile across midnight. Local
transport/accounting/reopen tests pass; no provider calls or migration run occurred.
Actual batch costs, complete capture and whole-run capacity remain launch gates.

### 2026-10-22 [owner+claude] — Publish the simpler homepage and remove public bylines

PR #225 (`f233c4c`) and #226 (`82efb21`) now actually serve from Cloudflare,
verified by immutable release identity, matching receipt, resolved build/idle
owner and a real browser reload. The exact headline, quieter copy/navigation,
progressive static browse and meaningful guide glyphs are live. Index page,
data and image routes return 404 on both domains; the old sitemap now redirects
to the clean new sitemap, without another Vercel deploy. New publication used
148 HTTP / 186 SQL, no merchant/model/product/native writes and no expiry renewal.
Full staging passed 741 tests with 20 optional skips. UI/privacy/code-publication
Beads closed; full catalog/persistent fallbacks and daily writer remain open.
Updated the same existing daily task with actual serving identity and unchanged
cadence, limits and writer gate. See `STUPID_GIFTS_STAGING.md` and `JOURNAL.md`.

### 2026-10-22 [owner+claude] — Prepare the real homepage publication

PR225 merged the concise homepage,24-card static browsing, guide glyphs and
Index/privacy source removal; full staging709pass/12skip. Added a bounded
code-only publisher proof that reuses the exact original catalog and native
vectors without renewing supplier expiry or doing merchant/model work. Scoped
REST and protected upload attempts share one durable ledger, with crash-safe
pending/ack guards. Local full executor fixtures pass under800HTTP/1200SQL.
Source integration is not a Cloudflare deployment; live readback and old-domain
Index removal remain open, as does the bulk full-catalog migration.

### 2026-10-22 [owner+claude] — Homepage and public-identity source cleanup

PR #225 simplifies the approved headline/navigation/card labels, adds static
24+24browsing and guide SVGs, and retires Weird Gift Index and personal bylines
from both app sources. Final packaging also rejects old retained chunks with
personal identity. Desktop/mobile and real73fixture Load more checks pass;
static/legacy local builds, types/lint and focused regressions pass. The full
suite's sole stale12card fixture assertion was fixed and its exact rerun passes;
the original failed invocation remains documented. **Not yet Cloudflare
published; live removal remains open.** Full catalog preservation/migration is
explicitly required, expiry-driven pruning paused, and the existing schedule
updated in place. No products removed and no Vercel deployment requested.

### 2026-10-22 [owner+claude] — Freeze legacy Vercel releases

Cameron correctly flagged continued Vercel deployments after the new Cloudflare
launch. Removed the legacy project's Git connection and verified its persistent
disconnected state; the existing Goose deployment remains healthy. Added the
documented all-branch `git.deploymentEnabled: false` fail-safe and regression
test, and corrected current operator/release instructions. A main merge is not
Cloudflare publication: source `9943718` is still the live Stupid Gifts build.
No provider project, domain, database or deployment was deleted. Tracking:
`roadmap-lbbz1.4.6`, PR #224; full migration/publication remains open in `.4`.
Sixteen focused regressions, full lint and independent review pass. Cameron's
renewed attended Keychain approval also passed source comparison and a fresh
unchanged reader; the same task records that access is now verified for the
current session without enabling the writer or changing limits.

### 2026-10-22 [owner+claude] — Harden credential and publication failure boundaries

PR #223 adds credential-before-claim/resume checks and cancellation-safe
pre-activation observation accounting. An unreadable existing Keychain item now
leaves the database owner and daily allowance untouched. Observation reads use
the same run ledger without adopting an already-accounted caller transport;
activation/upload traffic remains separate. Removed the old public search
route's raw query/user-agent database insert while preserving results, errors,
the response shape and explicit browser analytics. Existing database history is
not deleted. The complete Node22 suite passes692 tests with19 optional skips;
18 analytics/search/security checks, build/lint and independent review pass.
Three stale full-reader scan assertions were retargeted without weakening byte
fallback/refusal or unknown accounting. New-D1 daily maintenance remains gated;
the separately measured Monday scale/proof failure stays unmerged and tracked
in `roadmap-lbbz1.4.3.1`. See `JOURNAL.md` and `roadmap-lbbz1.4.3`.

### 2026-10-22 [owner+claude] — Finalize existing release and reduce D1 maintenance reads

PR #221 merged `39720bd`: bounded, cancellation-safe independent verification
then finalized the original maintained Cloudflare release. Actual receipt/build/
owner checks passed, with no repeat upload, activation, merchant or model call.
The same catalog task records completion while keeping new-D1 daily maintenance
gated and old-Neon maintenance disabled. The current Cloudflare assets still
come from source994; recovery did not rebuild them with PR #219's dependency patch.

Compact D1 selection/dedup/editorial views preserve full selected-product checks
but avoid transferring every product's source/archive/vector bodies. The
3,383-product REST fixture matches the previous results: daily selection46
requests, inactive-inclusive dedup32, editorial comparison33, bounded wire bytes.
Root48 targeted checks, peer26 checks and the broader74-test maintenance pack
pass; build/lint pass. This is not a complete daily/publication budget or live
canary. Original expiry/unknown charges, full-data migration, protected Keychain
access and Pinterest PAUSE remain intact. See `JOURNAL.md` and
`roadmap-lbbz1.4.3`.

### 2026-10-22 [owner+claude] — Apply approved recovery and retain exact provider identity

- Applied the once-only internal recovery grant; the genuine original D1
  publication receipt is now accepted. Its owner/build remain activating after
  a confirmed three-second full-proof timeout; bounded cancellation/drain is
  being corrected before another acknowledgement-only attempt.
- Same daily task, no duplicate: old Neon entry disabled, new D1 writer still
  gated pending tested transition. No new merchant/model call or paid plan.
- Existing GA4 property/stream renamed **Stupid Gifts**, website stupid.gifts,
  preserving measurement/history/access. Automatic-provider collection audit
  remains open. See `stupid-gifts-ga4-rebrand-2026-10-22.json` and the journal.

### 2026-10-21 [owner+claude] — Reconcile Pinterest completion and remaining cutover

Account/app/domain changes are already merged in PRs #206/#218. Closed the
stale creative-skill task (`roadmap-dfas`) against its completed v5/v6/planning
evidence; installed validation, 940-event history and all 16 targeted tests
pass. Reconciled the provider/launch parents without closing unfinished work;
`roadmap-lbbz1.8.1` is the single remaining Pinterest cutover child. Source
inspection and two live tracked paths prove the old shortlist/domain guard
and incomplete product redirects still need integration. Documented the exact
gates, kept the studio PAUSED and v11 frozen, and preserved every Pin/package.
No new generation, posting, catalog run, account mutation or spend.
PR: [#220](https://github.com/37-Inc/goose.gifts/pull/220).

### 2026-10-21 [owner+claude] — Patch compatible security dependencies

Updated DOMPurify within the existing SDK range and the CSS selector parser with
a tested exact override. Production dependency audit now has zero findings;
both complete generated stylesheets are unchanged. Root production build/lint
and focused tests passed; independent review found no material blocker. Seven
development-package findings remain from one unpatched `braces` advisory; newest
tooling would still retain it, so no broad Tailwind migration was forced.
Cloudflare's active prebuilt release is unchanged pending genuine publication.
See `roadmap-lbbz1.4.5` and `JOURNAL.md` for evidence and remaining scope.

### 2026-10-21 [owner+claude] — Prepare original-activation recovery without resending

Added exact original-owner/source/rights recovery for an already deployed release
after its claim leases expire, plus a separately approved once-only journaled
verification allowance. Ordinary completion remains lease-bound. A mechanical
pure-CAS extraction preserves Worker compatibility; fault, accounting and browser
bundle tests cover the change. No live grant or provider recovery has run.
Original charges, merchant deadlines and the sole scheduled job remain intact.
Root's full staging check passed691/709 with18 explicit optional skips; the
eight-product local recovery proof used75 HTTP/67 SQL with no second deployment.
The unchanged dependency audit has a separately tracked build-tool finding;
Cameron explicitly approved [PR #217](https://github.com/37-Inc/goose.gifts/pull/217)
integration while that cleanup proceeds separately. No major dependency upgrade
is bundled in the publisher fix, and actual recovery still needs its own approval.
See `JOURNAL.md`, `roadmap-lbbz1.4.3` and `roadmap-lbbz1.4.5`.

### 2026-10-21 [owner+claude] — Fix Pinterest domain claim and select Stupid.gifts

- Read the genuine website-claim failure email and exact TXT value in Chrome.
  Added only the missing apex TXT in Cloudflare; both authoritative nameservers
  and1.1.1.1 verify it. Pinterest reports Connected and sent Website claimed!
  for stupid.gifts at2026-10-22T01:02:30Z. Old Goose claim/Worker records remain.
- Switched profile website to stupid.gifts and saved canonical app website/
  privacy links; live200/canonical/HTTP+www redirects and unchanged Standard
  access/account IDs/28 Pins/five boards verify. Domain receipts/screenshots
  are in `pinterest-rebrand-2026-10-21/`. Publishing remains PAUSED; no old Pin,
  content, catalog, analytics, credential, routing or schedule mutation.
- Receipt/screenshot references,940-event creative validation, six creative/
  ten Pinterest tests, production build, lint and diff check pass on Node22.
  Domain handoff PR [#218](https://github.com/37-Inc/goose.gifts/pull/218).

### 2026-10-21 [owner+claude] — Bind prospective launch copy review to original evidence

- Added an optional offline, checksum-pinned prospective copy review to cohort
  preparation/import for at most ten exact identities. Import independently
  reconstructs reviewed products, rights and snapshot; original source/history,
  generation/status/quality and the original merchant expiry remain unchanged.
- Preserved unresolved historical timestamps while projecting validated fresh
  verification instants. Focused regressions cover ten-item reuse, tampering,
  strict default behavior, changed images, timing, CLI privacy and original bytes.
  No actual product review, provider call, source write, deployment or cutover
  is implied; the owner/operator reviews the real cohort separately.

### 2026-10-21 [owner+claude] — Preserve Free-plan boundary and inventory old reporting consumer

- Persist Cameron's explicit Free-only constraint in the existing daily task,
  runbook and launch spec: prove an actual need and request approval before any
  paid activation. No duplicate schedule, quota-scale test or plan change.
- Record the local portfolio adapter's historical database metrics as a
  remaining consumer migration gate. Its unrelated dirty work is untouched;
  reporting should use existing GA4/PostHog, not new detailed D1 event writes.

### 2026-10-21 [owner+claude] — Prepare add-only local catalog Keychain bootstrap

Prepared `npm run catalog:keychain` (read-only plan by default), explicit `-- seed`
and separate `-- verify` for only the four project-scoped Amazon/OpenAI/staging
items. Protected existing source files supply the same affiliate tag; no duplicate
tag constant or unverified deployment configuration is generated. A small native
helper receives values only through stdin, adds absent items only and trusts
`/usr/bin/security`; existing-value mismatches, ACL/access problems, races or
partial creation remain review gates. Root's reviewed real preparation created
the four exact items, but the intended reader timed out; access remains an
owner-attended verification gate. Do not reseed or edit their ACLs automatically.
The runner accepts an explicit Cloudflare-only `{type:"wrangler_oauth"}` reference
as an alternative to its existing Keychain reference, with no fallback. Pinned
Wrangler owns refresh in an isolated empty cwd with minimal environment and no
disk logs; the access token stays captured in memory, never copied into Keychain.
The real OAuth read diagnostic passed five fixed staging requests (223 reported
rows read / zero written); an earlier failed read remains recorded separately.
This is not a write-permission audit or migration acceptance. Vercel bootstrap,
Neon writer and Free plan remain unchanged.
Tracked in `roadmap-lbbz1.4.4`; implementation branch `codex/catalog-keychain-bootstrap`.

### 2026-10-21 [owner+claude] — Prepare offline D1-write rollback mechanism

Added a private checksum-bound rollback packet that uses current maintenance
semantics/native vectors and finalized telemetry instead of stale source JSON,
plus actual-writer editorial append mapping and a preserved D1-only sidecar.
Five-change isolated PG17 proof passes full13table readback, late-failure
data/allocator rollback, identical replay and next sequence; source hashes match,
owned resources removed. Independent review added exact unchanged search-history
identity coverage: duplicate rows cannot conceal a missing baseline identity,
even with a rebuilt input inventory; new editorial timestamps must also match
their recorded operation clock.31targeted tests/3native tests/types/lint pass. Real
complete provider-barrier capture and production recovery remain open; root
and independent review fixed duplicate search identity and editorial operation
clock gaps. Root's final integrated native repeat passes all five tests; the
additional regression run passes53/four optional skips, types/lint/Node22 build
pass, and owned Docker resources are independently absent. No live data/writer/
provider/schedule changes.
See `STUPID_GIFTS_D1_ROLLBACK_2026-10-21.md`, `roadmap-lbbz1.3.1`.

### 2026-10-21 [owner+claude] — Verify protected expiry publication and exact restart recovery

- Add a narrow resume-only path for existing accepted body-free prune DELETEs.
  Reuse exact pending ownership, current/archive/maintenance observations and
  the original full-row SQL CAS. No new dispatch, journal, inferred
  non-submission, weakened fence or expired-body persistence.
- Actual protected publication passed at source `62fc900`, recovery library
  `de2379a`: fifteen route checks, four native absences, all four deletes with
  one attempt each, preserved 3,383 identities/history, finalized checkpoint and
  idle/released scope. Final original ledger: 652 HTTP / 891 SQL, zero
  unconfirmed, Amazon or model calls. Preview is zero ready / ten held;
  this does not establish a fresh catalog, full search/load or public cutover.
- Root independently passed 34 delivery tests; peer review passed 67 combined
  tests and implementation regressions passed 80. Staging types, lint and the
  Node 22 production build pass.
  Keep the fresh daily canary open for October 22 without resetting today's
  consumed allowance. Detailed deployment and private receipt hashes are in
  `STUPID_GIFTS_STAGING.md`.

### 2026-10-21 [owner+claude] — Close bounded enrichment and deletion-journal gaps

- Monday can re-enrich changed/missing copy and embeddings only within the
  same reserved ten-product response; unchanged approved content/vectors are
  reused. No extra merchant refresh, global backfill or Tuesday–Sunday models.
  Preserve manual/duplicate/unverified holds and day-boundary checks. Normalize
  daily image hashing consistently so transformed URLs do not falsely stale copy.
- Prune-delete recovery journals now contain versioned hashes and IDs, not
  expired merchant bodies. Fenced rereads and the original full atomic SQL CAS
  remain; legacy journals and upserts stay compatible. Independent review and
  targeted safety/restart tests pass; no schema or production-writer change.
- The existing catalog task is ACTIVE daily at 08:30 Pacific, with Monday
  discovery inside the command. Retain the dedicated private operator worktree;
  do not disturb the shared checkout or the separately owner-paused Pinterest
  task. PR #205 is production READY with six live routes verified.
- Historical unregistered canary packages were independently classified as
  owned synthetic fixtures with exact asset/snapshot hashes and confirmed
  disposable-resource cleanup receipts. Preserve forensic controls and unknown
  charges; do not auto-adopt them or treat those obsolete scopes as live work.

### 2026-10-21 [owner+claude] — Bounded Codex catalog care and migration recovery

- Implement the approved ten-existing-products/Pacific-day cap, one Monday
  discovery pass, no daily model calls or old backfill, and one shared private
  reservation/lock across retries. Retain explicit Neon versus pinned D1 modes.
- Physically purge expired registered bodies while preserving interrupted
  activation controls/budgets. Remove exact owned build intermediates after
  verification; support identity-only prior releases after old assets expire.
  The real sweep removed 36 expired artifacts; unregistered canary files remain
  flagged for review rather than deleted. Independent safety reviews pass.
- Improve safe-state/mobile search and open-tab expiry without replacing the
  show presentation's unavailable-original archive. Synthetic browser/export
  checks pass; real opening-cohort owner acceptance remains pending.
- Fresh thirteen-table / 11,921-row export exactly matches the prior source
  data. Install staging migrations 0009–0012 and its idle ownership scope;
  five-request readiness proof reads 220 rows and writes zero. Production
  remains Goose on Vercel/Neon; no public cutover or provider rebrand.
- Live daily verification failed before product writes on optional response
  serialization; fix the private adapter and the related provider-normalization
  edge case with regression coverage. Ten selected, zero refreshed/model calls;
  repeat correctly skips. Do not reset today's allowance or claim publication.
- Verify Workers is Free, with no $5 commitment or $15 minimum. Historical
  weekly text/embedding estimates are under one cent/run, separate from Codex
  or Claude subscriptions. Creator Product Research stays post-launch.
- Node22 clean-source staging rerun: 584 pass / 17 explicit optional skips;
  broader catalog/regression selection: 629 pass / 17 skips. Lint, production
  build and independent publisher/sweep reviews pass. Implementation PR
  [#205](https://github.com/37-Inc/goose.gifts/pull/205).

### 2026-10-21 [owner+claude] — Rename Pinterest account and approved app in place

- Profile and existing app are now Stupid.gifts. The requested stupidgifts
  handle was taken; Cameron explicitly selected stupid_gifts. Public profile,
  production API and portal verify the same BUSINESS account/app IDs,28 Pins,
  five boards and Standard access active. Receipt/screenshots are in
  `pinterest-rebrand-2026-10-21/`.
- Updated the identity guard for the new handle and original stable account ID,
  with fail-closed regressions. New-site destination URLs are still rejected;
  website/privacy/claim, OAuth, historical Pins/packages, catalog work and the
  PAUSED studio are unchanged. No new content, spend or review resubmission.
- Live production identity passes the updated guard. Node22 creative validation,
  six creative/ten Pinterest tests, production build, lint and diff check pass.
  Rename/identity handoff PR [#206](https://github.com/37-Inc/goose.gifts/pull/206).

### 2026-10-21 [owner+claude] — Pause Pinterest for Stupid.gifts cutover

- Updated the existing studio through the scheduler to PAUSED, verified the
  saved status, and preserved its cadence/chat/history. Added explicit new-site
  destination, catalog and analytics restart gates; the weekly catalog job was
  not changed. The October31 review remains pending, not promised while paused.
- Began account/app rename preparation on the existing approved identities;
  both browser surfaces require sign-in. No name, handle, domain, credential,
  Pin or app approval changed. Preserve the twelve-Pin cap and record rebrand/
  redirect intervention in the eventual review.
- Production API still verifies the same BUSINESS account,28 Pins/five boards.
  Node22 validation,6creative/10Pinterest tests,build,lint and diff check pass;
  creative events, receipts, approvals and publishing code are unchanged.
  Operating-docs PR [#204](https://github.com/37-Inc/goose.gifts/pull/204).

### 2026-10-21 [daily-ops] — Measure frozen Pinterest cohort; no early checkpoints

- AssignedP, completedP6/F6 metric-only: P1395impressions/22opens/3saves/
  2outbound,F310/5/1/0. No additional outbound,format adoption or new creative/
  approval/publication. Per-Pin site/retailer attribution remains unknown.
- Verified28 retained public Pins,all12 packages/receipt boards and tracked
  canonical retailer destinations; tenindex-follow/two existing editorial holds.
  13 validated append-only events and v34 AM receipts preserve evidence.
- Spider7day16:42:53.716UTC and belly23:40:30.593UTC are not due at AM snapshot;
  no early closure. Existing ACTIVE schedule,October31 final-review gate,
  publication freeze and catalog handoff unchanged. No catalog/page/account/
  Pin/Bead changes or spend; routine acquisition state needs no owner action.
- Node22.23.1:940-event validation,6creative/10Pinterest tests,production build,
  lint,diff check and immutable-prefix/cap/receipt/future-gate invariants pass.
  Evidence/docs PR [#203](https://github.com/37-Inc/goose.gifts/pull/203).

### 2026-10-20 [daily-ops] — Record Sheep seven-day checkpoint; keep measuring

- PM assignedP, fullP6/F6 remains frozen: no new creative/approval/publication.
  P1322impressions/21opens/3saves/2outbound,F302/5/1/0; no new outbound since
  AM and no demonstrated format winner. Per-Pin downstream remains unknown.
- Sheep first eligible7day observation23:34:02.495UTC: zero native distribution/
  actions, late3h26m53.159s. Pin/package/destination verify; keep measuring and
  public, no revision/repost or membership change.14 validated append-only events
  and v34 PM receipts preserve actual, not reconstructed equal-age evidence.
- All12 tracked destinations200/query-preserved/retailer-linked; tenindex-follow,
  two existing holds. Next spider7day exact gateOct21T16:42:53.716Z. Existing
  ACTIVE schedule and exact October31 full-review gate unchanged; no early
  review, new experiment, catalog/page/account/Pin/Bead changes or spend.
- Node22.23.1:927-event validation,6creative/10Pinterest tests,production build,
  lint,diff check and immutable-prefix/receipt/cap/checkpoint invariants pass.
  Evidence/docs PR [#202](https://github.com/37-Inc/goose.gifts/pull/202).

### 2026-10-20 [daily-ops] — First native Pinterest outbound clicks; keep v11 frozen

- Readback-confirmed two outbound clicks on mini bowling: P1150impressions/
  18opens/3saves/2outbound, F291/5/1/0. Encouraging one-product signal, not a
  format winner or independently attributed site/retailer conversion.
- Reconciled28 retained public Pins after the separately authorized six-Pin
  legacy cleanup; all12 v11 members preserved. Retired IDs excluded before
  metrics fetch; dated history/receipts untouched. No deletion or rename here.
- Recorded13 validated append-only events and v34 AM metrics/twelve-destination
  receipts. Queue empty; no new creative/approval/publication. Sheep7day due
  later today20:07UTC; exact October31 full-review gate and ACTIVE slots intact.
- Current GA4/PostHog downstream unknown, all12 destinations200/retailer-linked;
  two existing editorial holds remain with the separate catalog workflow.
  No product-page, catalog, account, scheduler, Bead or spend changes.
- Node22.23.1: creative validation913events,6creative/10Pinterest tests,
  production build, lint, diff check and immutable-history/cap invariants pass.
  Evidence/docs PR [#201](https://github.com/37-Inc/goose.gifts/pull/201).

### 2026-10-20 — Full-catalog bounds and shared held assets [owner+claude]

- Bound exact-owner D1 capture/freezing for the existing private catalog and
  preserve large previous snapshots with their original hashes/expiry.
- Export only ready product pages; known held routes share a neutral safe
  page, keeping the representative 3,383-identity package within existing
  limits. No new public products or permissions are inferred.
- Independent two-product Cloudflare publication/replay/cleanup passed at
  `d7b3dda`; Node 22 regression/build checks pass. Final full-suite,
  merge and protected staging evidence are tracked on PR #200.
  Beads `roadmap-lbbz1.4.1` / `.4.2`; hosted persistence/retention remains `.4.3`.
  Public Goose hosting, schedules and provider accounts remain unchanged.

### 2026-10-20 [owner+claude] — Keep large publication evidence and search policy exact

Added bounded private chunks for native-vector evidence without changing
original bytes, retention or small checkpoint formats. Production publication
can preserve explicitly reviewed search settings; staging stays disabled and
uploaded settings must match before activation. Root/peer review, 553 staging
tests (nine explicit optional skips), lint/types and both builds pass. Current
public site, schedules, provider settings and spending remain unchanged.
Full-identity capture/freezing remains tracked in `roadmap-lbbz1.4.1`.

### 2026-10-20 [owner+claude] — Compose a protected, resumable Cloudflare weekly run

The opt-in Cloudflare runner now joins the existing weekly phases to private
evidence/checkpoints, durable D1 request accounting, reviewed cohort approval,
and the concrete build/upload/activation/readback path. A restart never blindly
repeats paid phases or an uncertain deployment. Independent review caught and
fixed byte-order changes across checkpoint reopen; original sealed bytes and
historical publication encoding remain unchanged.
PR #198 passes 522 staging tests (nine explicit optional skips), 88 existing
regressions, lint/types/build and an actual protected two-fixture publication
rehearsal. Empty catalogs export without invented product routes; invalid
workers.dev names are rejected before deployment.

This is staged implementation, not the production writer or a new schedule.
Neon, the existing weekly job, public Goose identity and Pinterest measurement
cohort are unchanged. Provider proof and integrated checks are recorded
separately in `JOURNAL.md`; full-catalog capacity, final delta, credential and
schedule handoff remain open.

### 2026-10-20 [owner+claude] — Bound D1 transport and bind real provider evidence

- Added an explicit primary-only D1 REST writer with finite whole-run limits,
  no unknown-write retries, and an actual disposable rollback/lost-response
  rehearsal. Catalog scans now omit native-vector payloads and safely shrink
  oversized read pages; point mutation behavior is unchanged.
- Added opt-in evidence hooks around existing Amazon/model calls. Conflicting
  observations stop stale writes/publication; rights are never inferred and
  database write time cannot manufacture freshness. Default Neon operation
  and all scheduled jobs remain unchanged.
- This is another reviewed migration increment, not the complete weekly
  executor or production cutover. Durable receipt/checkpoint integration,
  full search/capacity proof and final owner/provider gates remain open.
- Verification: 464 staging tests and 88 existing regressions pass; nine
  optional fixtures explicitly skip. TypeScript, lint and production build pass.

### 2026-10-20 [owner+claude] — Verify approved cohorts, recovery metadata and runner preflight

- Three bounded Sol extra-high workers implemented the reviewed cohort freezer,
  optional recovery metadata and a read-only Cloudflare preflight. Root and
  separate reviewers checked the changes; existing pruning and Neon defaults
  remain intact. Candidate approval binds exact rows and immutable receipts;
  unapproved changes/expired rights stay held, with a 20-ID proof ceiling.
- Actual source metadata capture used four read-only SELECTs. The local native
  restore reconciled all 11,921 rows, 3,492 vectors, two sequence states and two
  trigger modes; owned recovery resources were removed. A later observation is
  explicitly not the original data snapshot or a final writer barrier.
- Live readiness testing exposed D1's forbidden `sqlite_version()` diagnostic.
  The unused call was removed and regression-tested. The corrected check made
  four requests/143 rows read/zero written; it correctly reports blocked because
  active staging has not enabled migrations 0009–0012 or the new writer.
- PR #196's real two-product D1/Vectorize rehearsal passed: original native
  vectors and reviewed projection verified, one build queued, zero publications;
  both temporary resources independently removed. Prior failed attempts and
  OAuth-expiry cleanup are retained in the journal, not hidden as successes.
- Integrated checks: 399 staging passes/nine opt-in skips, 88 existing
  regression passes, TypeScript, lint and production build pass. Full weekly
  publication/credential handoff, search/traffic acceptance and final launch
  gates remain open. No schedule, public DNS, paid tier or provider retirement.

### 2026-10-20 [owner+claude] — Review the opt-in weekly runner and vector delivery

PR #195 adds D1 run/item telemetry, explicit weekly-runner injection, owned
Vectorize delivery and expiry recovery. It preserves the default Neon job,
retains immutable evidence, and refuses to call an accepted upload a completed
publication. Root review and cross-review fixed real recovery and float32
readback issues; actual D1 proof passed in a disposable database. Local burst
rehearsal passed 60,000 requests, without claiming Cloudflare capacity.
The owner-retired bundle catch-all and heuristic redirect map are removed.

This is implementation/staging progress, not production cutover. The full
new-cohort publishing/secret/scheduler integration, full-catalog relevance and
capacity proof, recurring rights policy, final delta and owner/provider gates
remain open in `roadmap-lbbz1`.

### 2026-10-20 [owner+claude] — Stage the D1 writer and expiry-publication path

PR #194 (`3b29f16`) adds the opt-in maintenance store, preserving stable product identities and
the existing runner's eleven storage operations. Shared ownership now spans
catalog writes, pruning and activation; interrupted work cannot silently become
a successful publication. Review fixed stale-observation freshness and revoked
display-rights gaps, plus a cached-search expiry race. The default Neon job is
unchanged. Root verification: 329 staging tests pass (eight explicit opt-in
skips), plus 88 existing catalog/telemetry/analytics/contact regressions.
An actual disposable D1 canary passed ten transaction/replay/ownership checks
and was removed. A separate live read caught D1's long-pattern SQL limit;
`ee59f83` replaces that check with canonical timestamp normalization, then
reproduces the same four products with zero writes.
The exact merged protected release and twenty route/asset checks pass; Vercel
production is READY at the same SHA with public Goose pages healthy.
This is implementation progress, not writer, scheduler or domain cutover.

### 2026-10-20 [owner+claude] — Review release identity and maintenance migration safety

PR #193 seals explicit preview, Goose and Stupid identities so
hosting can move without accidentally rebranding production. It adds owned
share cards, bounded prior-release asset retention, and tested known-page
trailing-slash handling. Root review caught and fixed an encoded asset path
that could bypass retention expiry.

The existing-seal D1 reader reproduced the reviewed four-product snapshot
byte-for-byte from actual staging reads. Eleven maintenance SQL statements
were independently compared unchanged after extracting the Postgres adapter.
Reviewed historical vector deletion no longer requires inventing an unknown
embedding-input hash. Clean-source checks now run before compilation and before
sealing; the source SHA cannot silently label a dirty build. None of these
seams activates a D1 writer or scheduler:
the shared writer/index fence, recurring publisher and full-catalog acceptance
remain open. Public Goose and the existing Neon weekly job are unchanged.
The merged release was then live-verified on protected Cloudflare and Vercel.
Four bounded real searches passed shared-budget accounting before semantic
search was disabled again. Old asset URLs switched to their safe fallback
after the actual retention deadline; desktop/mobile previews passed.

### 2026-10-20 early morning [owner+claude] — Prove publication and continue the staged migration

PR #191 merged as `f167e0764fe8eee8a19916cd6e348503d4189765`. The protected
Cloudflare release was actually deployed, then independently checked against
its exact manifest identity and four original vectors before recording a
publication receipt. Production Vercel remained healthy; no domain or writer
cutover occurred. A real-browser Random check fetched one pool for three
spins without immediate repeats.

PR #192 adds retryable vector delivery, a shared fail-closed
semantic-search budget, explicit default-off analytics with sanitized
cross-page campaign continuity, and truthful historical timestamp mapping.
The complete staging operational import now reconciles all 8,091 identities
with safe replay. Episode/QR/empty-catalog safeguards pass composed and export
checks. Full-data review also caught and fixed a query-planner cost issue:
the same sample lookups now read 4–12 rows, rather than about 2,400, with
unchanged eligibility results. This is measured query-level evidence, not a
production cost forecast or completed migration.
Twelve real candidates are organized into four unapproved drafts in
[the show shortlist](STUPID_GIFTS_SHOW_SHORTLIST_2026-10-20.md); no episode,
image rights, purchase or endorsement is inferred. Provider rebranding,
production cutover, recurring publisher credentials and shutdown remain gated.

### 2026-10-19 late evening [owner+claude] — Extend protected migration and publishing proof

- PR #190 merged as `7b73ab7`; rebuilt merged source is live only on the
  authenticated Cloudflare staging hostname. Normal Goose production remained
  healthy. The bounded vertical-slice Bead is closed; full migration stays open.
- Proved native PG17/pgvector recovery of all 11,921 rows and 3,492 vectors,
  and imported/reconciled 3,767 maintenance-history records into staging.
  Repeat imports are safe; no source database writes or public cutover.
- Added fenced publication intent/completion, exact manifest identity
  readback, bounded browse shards and a lazy Random pool. Real recurring
  publishing, the remaining timestamp mapping, full catalog/search parity,
  show curation and final provider gates remain open.

### 2026-10-19 late evening [owner+claude] — Verify the protected Cloudflare migration slice

- Exported and checksum-verified all 13 source tables and 3,492 original vectors;
  rehearsed exact raw archival recovery in a fresh disposable PostgreSQL cluster.
- Imported ten staging products with atomicity/replay checks; four fresh,
  rights-cleared products passed D1 and Vectorize readback plus real keyword
  and semantic searches. Six changed-source products stay held.
- Added the static preview, 43 existing guides, directory pagination and a
  clearly labeled sample index; tested expiry-safe HTML/data, mobile browsing
  and canonical Random links. No production analytics are loaded in preview.
- Work is on `claude/stupid-gifts-staging-slice`; full migration, publication
  automation, show curation and launch gates remain open. Detailed evidence:
  [STUPID_GIFTS_STAGING.md](STUPID_GIFTS_STAGING.md). No DNS cutover, paid upgrade,
  new Pin, schedule change or provider shutdown.

### 2026-10-19 late evening [owner+claude] — Start staged migration and close legacy lookup path

- Began the approved migration with three isolated Sol implementation agents
  and root integration/review; created only the free-plan D1/Vectorize staging
  resources. No domain cutover, paid upgrade or provider retirement.
- Retired the uncached gift-ID resolver and old Random share metadata. Legacy
  gift-query pages/previews now return 404; Random keeps its shared catalog
  cache and canonical product-page sharing. Cached slug previews remain until
  static previews replace them.
- Patched Next.js and its ESLint config to 16.3.8, plus compatible transitive
  security fixes. Targeted tests, lint and production build pass; production
  dependency audit has no high/critical findings. Full staging migration,
  measured Neon burn and launch acceptance remain open (`roadmap-lbbz1.2`).
- PR #189 merged as `fe66b655`; Vercel deployment
  `5Q9hxdtyMi1xQ93R5Q6BFYnn1dhe` succeeded. Live normal Random/catalog return
  200; retired gift-ID/OG paths return 404 before the database path.

### 2026-10-19 late evening [owner+claude] — Retire legacy shared-link Pins

Deleted exactly the six owner-confirmed public Pins after preserving their
final metrics. API inventory reconciles 34 to 28; all six read back 404, every
other Pin remains and no remaining Pin uses the old gift-query URL. Simplified
the migration spec and existing Beads to remove the legacy redirect map,
share-card endpoint and parity tests; ordinary product URLs/previews remain.
Updated deletion records and added a small tested metrics filter so historical
creative publication events cannot cause requests for deleted Pins. The frozen
v11 cohort, schedules, current site routes and providers are unchanged.
PR **#188**; 16 tests, lint/build/diff checks and live 28-Pin metrics readback pass.

### 2026-10-19 late evening [owner+claude] — Narrow legacy migration scope

Updated the launch spec to retire bundle URLs, generation and redirect
heuristics, exclude obsolete admin/auth/reporting from the new runtime, and
use GA4 for reporting investment. Retired-feature history stays in a protected
archive, not the runtime D1 schema. Distinguished old product-link redirects from real
page types: October 19 Pinterest evidence contains six such Pins; live mug/goat
URLs still redirect to normal product pages. Shared-link compatibility remains
recommended, pending the owner's decision. Planning only; no live route,
analytics provider, Pin or database was changed.
PR **#187**; lint/build/diff checks pass.

### 2026-10-19 late evening [owner+claude] — Specify deferred retirement and cleanup

Added a recoverable final phase for project-only Vercel/Neon decommissioning,
GitHub repo rename and integration checks, live portfolio/link updates, and
Cloudflare-hosted redirects. Old-domain auto-renew changes wait for verified
expiry and redirect-retention dates; domain loss cannot be mistaken for
hosting cleanup. Expanded the existing retirement Bead, `roadmap-lbbz1.7`.
Planning only; no resource deletion, rename, portfolio or renewal change.
PR **#186**; lint/build/diff checks pass.

### 2026-10-19 late evening [owner+claude] — Defer complete provider rebrand checklist

Expanded the launch spec and `roadmap-lbbz1.8` to include GA4 property/stream,
Search Console migration, Google Cloud/Auth branding and credentials, Ads/
PostHog continuity and a remaining-service inventory. All provider-facing
changes wait until final launch; search-move notices follow working redirects.
Preserve existing IDs, history, shared accounts and rollback paths. Planning
only: no provider setting, verification record or schedule changed.
PR **#185**; lint/build/diff checks pass.

### 2026-10-19 late evening [owner+claude] — Secure domain and finish launch review

Purchased `stupid.gifts` for $28.20; Cloudflare confirms Active through
October 19, 2027 with auto-renew enabled. Expanded the existing launch spec
with Pinterest app/profile/claim and job cutover, correct-account affiliate
verification, `/howie` readiness, and merchant-content rights/expiry gates.
All 3,383 Amazon URLs pass the current-tag/ASIN audit; that is not commission
attribution proof. Owner deferred wife's Amazon login/site-list/report work
to final pre-launch (`roadmap-lbbz1.8`). Research evidence/pricing integration
is queued after launch (`roadmap-mt1gp`); no additional subscription, schedule,
social publication or live site cutover. PR **#184**; lint/build/diff checks pass.

### 2026-10-19 evening [owner+claude] — Specify Stupid Gifts launch

Added a route-by-route static Cloudflare architecture, D1/vector data mapping,
reconciliation and rollback plan, credential/job transition, bounded cost
model, and a show-focused visual/curation brief. Retain Next/React for static
builds and existing feature/analytics/affiliate contracts. Created the
dependency-ordered launch epic `roadmap-lbbz1`. Checked the domain in the
correct Cloudflare account and prepared its one-year checkout; registration
is not complete until provider confirmation. Documentation only; no runtime,
catalog, automation, hosting or public brand change.

### 2026-10-19 afternoon [daily-ops] — Record quota no-op and analytics recovery

No creative/publication after P6/F6,total12. Native P1,064/15/2,F279/5/1
(impressions/opens/saves),bothzerooutbound,unchangedAM;downstream unknown.
All12 packages/receipt boards and retailer paths verify,tenindex-follow/two
existingholds. GA4activity remains unattributed; PostHog transient503 recovered
on one bounded retry, both outcomes preserved. No new checkpoint due or
lifecycle change. Thirteen validated events and v34 PM receipts saved.
Existing schedule,publication freeze and exact October31 review unchanged.
[PR #182](https://github.com/37-Inc/goose.gifts/pull/182).

### 2026-10-19 morning [daily-ops] — Measure frozen Pinterest cohort

Cap-driven no-op: no creative/publication after P6/F6,total12. Native P1,064/
15/2,F279/5/1(impressions/opens/saves),bothzerooutbound,unchangedPM; downstream
unknown. All12 packages/receipt boards and canonical retailer paths verify.
Separate weekly catalog run restored toastindex/follow; Chia/Bowling stay held.
Recorded dated landing intervention, not Google indexing or click causality.
No new checkpoint due;13 validated append-only events and v34 AM evidence.
Existing ACTIVE slots,publication freeze and exact October31 review unchanged.
[PR #181](https://github.com/37-Inc/goose.gifts/pull/181).

### 2026-10-19 [daily-ops] — Silent weekly catalog refresh

Run `11928e5b-6199-4f8e-8e71-9a33192b33c0` checked 50 listings, refreshed 35
and deactivated 14 long-unverified, twice-confirmed-missing products. Six themes
yielded 62 discoveries; 36 weak results and 16 duplicates were filtered. Three
catalog insertions include two ready additions and one inactive hold; 13
existing products were updated and two older pages enriched. Birthday Toast's
stale editorial is repaired; Chia/Bowling remain held. The existing pet-pillow
review is unchanged. Sitemap/directory agree on 43 reviewed pages, all Amazon
tags audit clean, and 32 tests, lint and build pass. No pipeline fix, extra
batch, social post or Slack report; estimated API cost `$0.008789`.
[PR #180](https://github.com/37-Inc/goose.gifts/pull/180) records the receipt.

### 2026-10-18 afternoon [daily-ops] — Record therapist28day and hat24h

Completed-cohort measurement-only no-op; no creative or Pin. Native P1,064/
15/2,F279/5/1(impressions/opens/saves),bothzerooutbound, unchangedAM. Therapist
28day13impressions/zero actions, lifecycle-only archive/public retained; hat24h
zero distribution/actions, stays measuring. All12 packages/receipts and five
retailer paths verify. GA4/PostHog activity remains unattributed; corrected a
PostHog query that filtered privacy-stripped host properties, no app change.
Nineteen validated events and v34 PM evidence saved. Publication freeze,
empty queue, schedule and exact October31 review deadline unchanged.
[PR #179](https://github.com/37-Inc/goose.gifts/pull/179).

### 2026-10-18 morning [daily-ops] — Record toast28day; keep cohort metric-only

No generation/publication after P6/F6,total12. Current P1,064impressions/
15opens/2saves,F279/5/1,bothzerooutbound; downstream unknown. Toast's first
eligible scheduled28day check records234/3/1/zerooutbound at actual late time;
archived lifecycle only, public Pin and F membership intact. Therapist28day/
hat24h remain pending at snapshot. Five landings and all12 packages/receipts
verify; prior catalog handoff unchanged, not executed. Seventeen validated
events and AM receipts saved in v34. Existing schedule, publication freeze and
exact October31 review deadline unchanged. No format winner.
[PR #178](https://github.com/37-Inc/goose.gifts/pull/178).

### 2026-10-17 afternoon [daily-ops] — Measure completed cohort; flag stale destinations

Explicit measurement-only no-op: no new Pin or creative after P6/F6,total12.
P956impressions/12opens/2saves,F273/4/1,bothzerooutbound; GA4/PostHog retain
unknown downstream attribution. All twelve production packages/receipts verify.
Bounded landing audit found three stale editorial hash holds (Chia/bowling/
toast), all200/canonical with retailer links; separate catalog handoff recorded,
not executed. Checkpoints not yet due at snapshot remain pending. Thirteen
validated events and PM evidence saved in v34. Schedule and exact October31
review deadline unchanged; no new experiment or format winner.
[PR #177](https://github.com/37-Inc/goose.gifts/pull/177).
Opossum's eligible24h receipt/native check was captured later in the same run:
zero native distribution/actions, package intact; toast28day remains pending.

### 2026-10-17 [daily-ops] — Complete v11 and freeze creative for cohort review

Published/readback-verified birthday-hat poster1107815208391368990 through the
guarded production API after source/creative/tests/build/lint/dry-run gates.
P6/F6,total12; all12 receipts establish exact review deadline
2026-10-31T16:44:52.279Z. Existing ACTIVE slots now measure only; no further
generation/publication without a new owner experiment. Narrow validator fix
keeps metrics legal for prior public Pins while both new-work guards stay
disabled; regression covers all public lifecycle states and negative guards.
Bowling28day learning archived without deleting public history. V34 saves
all attempts, rejected alternatives, receipts and one-time review contract.
P845impressions/11opens/2saves,F256/4/1; bothzerooutbound, downstream unknown,
no format winner. [PR #176](https://github.com/37-Inc/goose.gifts/pull/176).

### 2026-10-16 [daily-ops] — Publish the honest family-portrait poster

Source-verified the JAOYWAO framed opossum print and canonical gift page;
three concepts/two included images yielded one 4.75/5 product-faithful poster.
Exact delegated package, 14 tests, build/lint, production dry run and fresh
source/account/cap/receipt/UTM guards passed. Created once/readback-verified
[Pin 1107815208391305222](https://www.pinterest.com/pin/1107815208391305222/),
with public/platform-image/indexable-destination proof. V33 preserves source,
prompts, rejected alternative, reviews and receipt. P 5/F 6, total 11, first Pin
today; final P intended October 17 AM. Recorded frog's late 24h check/current
public and GA4/PostHog evidence. No acquisition winner, schedule/catalog/site
change or spend; full-cohort review deadline awaits actual twelfth success.
Evidence: [publication and creative PR](https://github.com/37-Inc/goose.gifts/pull/175).

### 2026-10-16 [daily-ops] — Measure full F slot and belly's late 24h gate

No new creative or Pin in the assigned, full F slot. Verified production
packages/public destinations and current GA4/PostHog; P4/F6 stays ten of
twelve, both zero native outbound, downstream unknown. Recorded belly's first
eligible late 24h observation at age 40h52m, not fabricated exact-age history;
frog's exact gate is still pending at the snapshot. Saved V32 AM evidence and
nine validated events, updated queue/operating handoff. Two normal P slots,
ACTIVE schedule and receipt-derived final-review contract are unchanged.

### 2026-10-15 [daily-ops] — Respect full F quota and refresh evidence

The afternoon F slot is a documented measurement-only no-op: no image or Pin.
Exact production/public/destination reads verify, P4/F6 stays ten of twelve,
and both arms still have zero outbound clicks. Bounded explicit GA4/PostHog
reads keep downstream unknown. Saved V32 PM evidence, seven current metrics
and one validated learning; no early belly 24h claim. Queue/operating docs
retain the two normal remaining P slots and receipt-derived final review.
Existing schedule stays ACTIVE unchanged; no catalog/site/account/spend action.

### 2026-10-15 [owner+claude] — Confirm v11 completion and final review

Cameron accepted finishing the two remaining posters in normal P slots, then
evaluating the complete mature cohort. Updated/read-back-verified the existing
ACTIVE heartbeat without changing its cadence or target. The twelfth receipt
must establish the exact final-publication-plus-14-day deadline; the first
eligible scheduled run delivers the six-versus-six acquisition-focused review.
No generation/publication after twelve or a new experiment without owner
authorization. Clarified the same contract in `PINTEREST_STUDIO.md`. No Pin,
catalog job, new automation or site implementation in this interactive turn.
Evidence: [PR #172](https://github.com/37-Inc/goose.gifts/pull/172).

### 2026-10-15 [daily-ops] — Publish the greenhouse complaint poster

Source-verified KYVANDO's miniature resin frog and preserved three concepts,
two included images and the sole 4.75/5 source-faithful greenhouse survivor.
Exact package approval, production dry run, 14 targeted tests, build/lint and
live guards passed; created once/readback-verified
[Pin 1107815208391186516](https://www.pinterest.com/pin/1107815208391186516/).
Public link and canonical indexable gift page verify. V32 holds all artifacts,
rejections and receipts. P 4/F 6, total 10/12, first Pin today; afternoon F remains
metric-only. Recorded current public/GA4/PostHog evidence and spider 24h;
attention has not produced native outbound clicks. No schedule/catalog/site changes.
Evidence: [PR #171](https://github.com/37-Inc/goose.gifts/pull/171).

### 2026-10-14 [daily-ops] — Publish the dad-bod storage poster

The scheduled PM slot source-verified Fandicto's belly waist bag and preserved
three concepts/two included images. The sole 4.75/5 travel poster passed exact
package approval, 14 targeted tests, build/lint and production dry run/guards.
Created once/readback-verified [Pin 1107815208391132026](https://www.pinterest.com/pin/1107815208391132026/);
public link and tracked canonical indexable page verify. V31 preserves all
artifacts/rejections/receipts. P 3/F 6, total 9/12, two Pins today; next P selection
October 15 morning. Recorded sheep's late 24h and Chia's 28-day checks, with
downstream attribution unknown. No schedule, catalog or site changes.
Evidence: [PR #170](https://github.com/37-Inc/goose.gifts/pull/170).

### 2026-10-14 [daily-ops] — Publish the final Arm F gift-card prank

The ordinary resumed morning run reverified the FunFamz spider prank box,
preserved three concepts and both attempts, and used one causal annotation
edit to produce a 4.63/5 survivor. The guarded production API created and
read-verified [Pin 1107815208391104701](https://www.pinterest.com/pin/1107815208391104701/)
once, linking to its canonical gift page for the real mechanism/gift-card
payoff. Exact package, source, prompts, reviews, baseline and receipt are in
v30. F is now 6/6, P 2/6, eight of twelve; future F slots are metric-only.
Moon Ring's 28-day lifecycle was archived with its public Pin/cohort retained.
Current site attribution stays unknown; no outbound or format win is claimed.
Evidence: [PR #169](https://github.com/37-Inc/goose.gifts/pull/169).

### 2026-10-13 [daily-ops] — Confirm the resumed scheduled slot

The afternoon heartbeat verified the earlier sheep Pin's exact public package
and receipt, then completed as the required spent-slot measurement no-op.
Recorded current public/GA4/PostHog evidence, late checkpoints for the older
six, and downstream unknowns through the validated ledger. F remains 5/6 and P
2/6, seven of twelve; no extra image or Pin. Red Crab's exact 28-day lifecycle
was archived with its public Pin and cohort inclusion retained. Selection
resumes October 14 at 09:30 Pacific, Arm F, with the existing cadence and cap.
Evidence: [PR #168](https://github.com/37-Inc/goose.gifts/pull/168).

### 2026-10-13 [owner+claude] — Real Pinterest restart verification

Published [the sheep bathroom field note](https://www.pinterest.com/pin/1107815208391037211/)
through the restored pipeline under Cameron's run-once request. Three concepts,
two initial images and one surgical annotation edit produced the sole 4.75/5
survivor. Current listing, exact package/readback, public logged-out rendering
and tracked gift destination pass. Source, prompts, rejections, artifact,
baseline and receipt are durable in v29. This manual run spends today's
afternoon F slot; 4:30 PM is measurement-only, not a second Pin. F 5/6, P 2/6,
seven of twelve; performance unknown. Close `roadmap-aguig` after the receipt PR.
The focused creative, public screenshot and review receipt are in
[PR #167](https://github.com/37-Inc/goose.gifts/pull/167).

### 2026-10-13 [owner+claude] — Pinterest scheduler recovery contract

Found the existing studio paused since September 21, not failing production
OAuth. Prepared restoration of that same two-slot heartbeat without backlog
posting or duplicate jobs. `PINTEREST_STUDIO.md` preserves taste, fidelity and
v11 limits while emphasizing a useful reason to click through and current
GA4/PostHog evidence. Live account/source/payload checks and all 14 creative/
publisher tests pass. The validated log now has 658 events, including the
recovery learning. `roadmap-aguig` retains the first actual resumed-run gate;
an ACTIVE setting alone is not a new publication. No website runtime changed.
The recovery contract and review are in
[PR #166](https://github.com/37-Inc/goose.gifts/pull/166).

### 2026-10-12 [daily-ops] — Weekly catalog refresh

Run `3c3b73be-5b86-4354-96d4-d3a9016c8d71` refreshed 41 listings, deactivated
nine confirmed-missing products, added sheep toilet-roll holders and a duck
figurine, and updated 15 existing products. Six themes returned 60 discoveries;
33 weak results were rejected and 19 duplicate cases handled. The live sitemap
and directory agree on 39 reviewed pages, all Amazon tags audit clean, and
32 tests pass. No new owner queue, pipeline fix, social post or Slack report;
estimated catalog API cost `$0.009627`. The operations receipt is in
[PR #165](https://github.com/37-Inc/goose.gifts/pull/165); full QA is in the journal.

### 2026-10-05 [daily-ops] — Weekly catalog freshness and quality

The silent weekly run `e6e8b438-01e2-4b20-bda2-3145e46ad8f3` checked 50 stale
products, refreshed 48 and deactivated two confirmed missing listings. Six
themes yielded 62 discoveries; 36 weak results and 16 duplicates were filtered,
17 existing products updated, and no new products inserted. Production now
serves 33 reviewed gift pages, with exact sitemap/directory agreement and zero
affiliate-tag mismatches. The existing ugly-pet-pillow hold remains; no new
owner action, pipeline change, Slack report or social publication was needed.
The durable receipt records `$0.008853` estimated API cost; 32 catalog tests
pass. [PR #164](https://github.com/37-Inc/goose.gifts/pull/164) records the
operations receipt; details and verification are in the journal.

### 2026-10-03 [owner+claude] — Bounded published-product freshness

[PR #162](https://github.com/37-Inc/goose.gifts/pull/162), merged as `b7a7f91`,
ships one-query selection for the existing weekly job: reviewed pages
are due at 21 days, with a 20% oldest-first legacy reservation and unused-slot
reuse. No extra schedule, migration, model work, or increased batch limit.
The real 50-item repair restored eight expired reviewed pages and preserved
30 factual/availability holds; no editorial copy changed. Live verification
also exposed Next 16.3's fixed-file sitemap output. A single generated shard
behind the unchanged `/sitemap.xml` URL preserves 24-hour ISR and explicit
invalidation. All 117 tests, lint and build pass. Exact repair evidence is in
the journal and `evidence/2026-10-03-published-freshness/receipt.json`; closure
requires the final deployment and live cache/set receipt in `roadmap-qsti`.

Newest first.

### 2026-10-02 — Ship approved cleanup and complete conversion review `[owner+claude]`

[PR #160](https://github.com/37-Inc/goose.gifts/pull/160) merged as `f26311f`
and is verified on production: obsolete admin and click endpoints are 404,
catalog-cache authorization/invalidation remains correct, stable feed/search
and retailer navigation work, historical click records remain unchanged, and
GA4 receives the real QA flow. All 110 tests, lint and build pass. The follow-on
matched traffic review distinguishes the September 17 suspect burst, explicit
QA, unattributed actions and low volume. It also found PostHog storage stopped
September 18 local time because the shared organization billing cap is reached;
no provider/billing setting was changed. `.4.3` retains that final receipt gate.
`CONVERSION_REVIEW_2026-10-02.md` records source evidence and a small ranked
product-first entry/curation proposal; no speculative visual redesign shipped.

### 2026-09-20 — Preserve an Arm P quality-gated no-op `[daily-ops]`

Rechecked public and downstream evidence, reviewed the complete current
enriched shortlist, and live-reverified the strongest remaining Arm P product.
Its source did not show the hidden-message reveal required by all three
product-derived concepts, and every alternative repeated a recent family or
introduced text-grid or safety risk. Recorded the rejected preflight and
learning through the append-only creative workflow, generated and published
nothing, left v11 at Arm F 4/6 and Arm P 2/6, and explicitly declined to
backfill the skipped slot.

### 2026-09-20 — Publish the Desktop Therapist boardroom field note `[daily-ops]`

Rejected an unavailable dumpster organizer, an unverifiable drinking bird, and
a near-duplicate mug cluster before revalidating the 3.5-inch Desktop Therapist
and its indexable gift page. Two distinct Arm F executions passed the hard
gates; the cleaner blue-hour boardroom field note was the sole 4.88/5 survivor.
The guarded production API created and read-verified public Pin
`1107815208389087383` with exact scale, phrase-count, and battery annotations,
a unique tracking URL, and durable receipt. Its immediate baseline was zero
actions; v11 is Arm F 4/6, Arm P 2/6, and 6/12 overall, still distribution-
limited.

### 2026-09-19 — Publish the birthday-toast breakfast field note `[daily-ops]`

Reverified the current 2.5-inch crochet birthday-toast keepsake and its
indexable gift page, preserved three product-derived concepts, and inspected
two distinct 1024×1536 Arm F executions against the source. Both passed the
hard gates; the 4.88/5 plate-staged field note was the sharper double take and
the only survivor. The guarded production API created and read-verified public
Pin `1107815208389027583` with exact material, height, and built-in-card
annotations, a unique tracking URL, and durable receipt. Its immediate baseline
was zero actions; v11 is Arm F 3/6, Arm P 2/6, and 5/12 overall, still
distribution-limited.

### 2026-09-19 — Publish the mini-bowling boardroom poster `[daily-ops]`

Reverified the current mini wooden tabletop bowling listing and its indexable
gift page, preserved three product-derived concepts, and inspected two distinct
1024×1536 Arm P executions against the source. Original-resolution review
corrected an initial pin-count read while confirming both outputs retained the
source's eight pins. The 4.88/5 `THE BREAK ROOM HAS LANES` boardroom poster was
the only survivor. The guarded production API created and read-verified public
Pin `1107815208389000013` with the exact package, unique tracking URL, and
durable receipt. Its immediate baseline was zero actions; v11 is Arm F 2/6,
Arm P 2/6, and 4/12 overall, still distribution-limited.

### 2026-09-16 — Launch the playful-poster arm with Chia Pet Gnome `[daily-ops]`

Reverified the Chia Pet Classic Gnome against Amazon and its indexable gift
page, rejected a weak reusable concept, and inspected two distinct 2:3 posters.
Both first attempts invented an unsupported hat opening; one localized causal
revision repaired the stronger barbershop execution. The corrected 4.88/5
`HIS BEARD NEEDS WATERING` poster was the only survivor. The guarded production
API created and read-verified public Pin `1107815208388788830` with its exact
Arm P package, unique tracking URL, and durable receipt. Its immediate baseline
was zero actions; v11 is Arm F 2/6, Arm P 1/6, and 3/12 overall.

### 2026-09-16 — Validate product exits and separate QA clicks `[owner+claude]`

Production-validated the product-first mobile landing through its exact Amazon
destination, first-party receipt, GA4 events, and PostHog ingestion. Updated the
database snapshot so QA-tagged clicks stay visible as an audit count but cannot
inflate customer click totals or rankings, and aligned the runbook with the
implemented 24-hour catalog cache fallback. Follow-up to PR #150.

### 2026-09-16 — Publish The Moon Ring courtship field note `[daily-ops]`

Rejected an unavailable dumpster-fire organizer at live Amazon preflight,
reverified The Moon Ring farting prank box and its indexable gift page, and
compared two full-resolution annotated editorials. The 4.88/5 green-clover
courtship field note was the only survivor. The guarded production API created
and read-verified public Pin `1107815208388765155` with its exact Arm F package,
unique tracking URL, and durable receipt. Its immediate baseline was zero
actions; v11 is Arm F 2/6, Arm P 0/6, and 2/12 overall.

### 2026-09-15 — Launch the annotated field-note arm with Red the Crab `[daily-ops]`

Reverified OTOTO Red the Crab against Amazon and its indexable gift page,
compared two distinct 2:3 annotated editorials, and advanced the copper-lit
steam-release portrait as the only 4.75/5 survivor. The guarded production API
created and read-verified public Pin `1107815208388715714` with its exact Arm F
package and unique tracking URL. V11 is now 1 of 12, with no performance claim
from the zero-action publication baseline.

### 2026-09-15 — Clear the dependency security release gate `[daily-ops]`

Updated Next.js and its matching ESLint configuration to 16.3.5, bringing
Sharp to 0.35.4. Refreshed the two vulnerable, compatible tooling transitive
dependencies (js-yaml and postcss-selector-parser). The audit now reports zero
vulnerabilities. This is the separately tracked security prerequisite
(`roadmap-93fq`), not a change to the product landing layout or catalog cache.

### 2026-09-15 — Bring the exact gift and retailer exit into the first screen `[daily-ops]`

Replaced the generic product-page hero with a compact photo-first layout,
smaller heading, explicit retailer button, and nearby affiliate disclosure.
Kept the full reviewed editorial, canonical/schema behavior, source image,
fresh-price policy, existing tracked exits, and mobile sticky CTA. The Wiener
Switch image moves from 461 px to 157 px down at 390 px width; image and
retailer button both fit at 320×568. Separately reconciled the 112→92 sitemap
drop to 20 listings aging past the unchanged 35-day verification gate; queued
published-page revalidation priority in `roadmap-qsti` rather than loosening
indexability or increasing discovery volume. Task: `roadmap-8hls`.

### 2026-09-15 — Editorial-text mix authorized after inconclusive cohort `[daily-ops]`

Captured American Mustache's exact seven-day checkpoint and closed the 12-Pin
clean-versus-headline comparison with no winner: each arm has one impression
and no action. Cameron's selected follow-up is now an active 12-Pin comparison
of playful product-specific posters versus bespoke annotated field notes, at
one Pin per scheduled slot and two per local day. The first v11 creative waits
for the afternoon slot; the site-side mobile conversion and sitemap-age audit
was delegated to the Goose manager in an isolated worktree.

### 2026-09-14 — Eleven format Pins reach seven-day eligibility `[daily-ops]`

Recorded Mystic Pickle's exact post-seven-day public checkpoint with zero
Pinterest or observed downstream action and unavailable revenue. Five of six
clean Pins and all six headline Pins are now eligible. The two complete arms
remain tied at one impression and no action; the capped experiment remains
paused and no creative or public write occurred. Capture American Mustache
after its exact September 15 gate, then conduct the complete-cohort review.

### 2026-09-14 — Neon wake-up reduction prepared in PR #146 `[owner+claude]`

Opened PR #146 without merging it. The change removes Neon writes for passive
product impressions, caches public catalog reads for 24 hours with immediate
catalog-job invalidation, and keeps searches, product clicks, admin activity,
and weekly catalog work database-backed. All focused tests, lint, TypeScript,
and the production build pass. This is not deployed yet; verify scale-to-zero
and measure post-deploy compute before changing the Neon plan.

### 2026-09-14 — Ten format Pins reach seven-day eligibility `[daily-ops]`

Recorded Wiener Switch's exact post-seven-day public checkpoint with zero
Pinterest or observed downstream action and unavailable revenue. Four of six
clean Pins and all six headline Pins are now eligible. Medieval Cat supplied
the clean arm's first impression, leaving the two complete arms tied at one
impression and no action; the capped experiment remains paused and no creative
or public write occurred. Continue receipts through the complete-arm review
gate after 2026-09-15.

### 2026-09-13 — Nine format Pins reach seven-day eligibility `[daily-ops]`

Recorded My First Fire's exact post-seven-day public checkpoint with zero
Pinterest or observed downstream action and unavailable revenue. Four of six
clean Pins and five of six
headline Pins are now eligible, but the nine candidates have only one combined
impression, so the capped experiment remains paused and no creative or public
write occurred. Continue receipts through the complete-arm review gate after
2026-09-15.

### 2026-09-13 — Eight format Pins reach seven-day eligibility `[daily-ops]`

Recorded Dog Toy's exact post-seven-day public checkpoint at zero across
Pinterest and downstream metrics. Four of six clean Pins and four of six
headline Pins are now eligible, but the eight candidates have only one
combined impression, so the capped experiment remains paused and no creative
or public write occurred. Continue receipts through the complete-arm review
gate after 2026-09-15.

### 2026-09-12 — Seven format Pins reach seven-day eligibility `[daily-ops]`

Recorded Shark Mug's exact post-seven-day public checkpoint at zero across
Pinterest and downstream metrics. Three of six clean Pins and four of six
headline Pins are now eligible, but the seven candidates have only one
combined impression, so the capped experiment remains paused and no creative
or public write occurred. Continue receipts through the complete-arm review
gate after 2026-09-15.

### 2026-09-12 — Six format Pins reach seven-day eligibility `[daily-ops]`

Recorded the first scheduled post-seven-day public checkpoints for Medieval
Cat and Wacky Tube Guy plus Gratiator's exact post-boundary checkpoint. All
three were zero across Pinterest and downstream metrics. Two of six clean Pins
and four of six headline Pins are now eligible, but the six candidates have
only one combined impression, so the capped experiment remains paused and no
creative or public write occurred. Continue receipts through the complete-arm
review gate after 2026-09-15.

### 2026-09-10 — Pinterest cohort remains distribution-limited `[daily-ops]`

Recorded Middle Management's exact seven-day public checkpoint at zero
impressions or actions and kept the capped 12-Pin format experiment paused.
The full cohort remains six clean Pins at zero impressions versus six headline
Pins at one impression, with no saves, Pin clicks, outbound clicks,
Pinterest-attributable sessions, or downstream product clicks in either arm.
No creative or public write occurred. Continue candidate-level receipts and
wait for the complete-arm review gate after 2026-09-15 before Cameron chooses
the next experiment.

### 2026-09-07 — Mystic Pickle midnight-oracle clean Pin `[daily-ops]`

Reverified the in-stock `$14.99` DR DINGUS Mystic Pickle fortune teller and its
indexable canonical page, explicitly discarding contradictory one-inch and
zero-unit metadata. Generated two of three product-derived clean concepts,
rejected the refrigerator version because it looked too edible, and advanced
the serious midnight oracle at `4.75/5` with every hard gate passing and no
revision. The guarded production API created and read-verified Pin
`1107815208388077586` on `Funny White Elephant Gifts` with the exact Arm A
package and durable receipt. This is Pin 11 of the capped 12-Pin format test and
the second and final 2026-09-07 publication. The format cohort still has only
one total impression and no downstream action; My First Fire's exact 24-hour
checkpoint was zero, so no winner was declared. No video, third Pin, weekly-
catalog, SEO, outreach, account, deletion, or spend mutation occurred.

### 2026-09-07 — Wiener Switch serious-interiors headline Pin `[daily-ops]`

Reverified the in-stock `$16.99` AIVXV `OMG that Wiener Switch` ambient night
light and its indexable canonical page. A direct source-bound generation was
safety-blocked because the exact product is anatomy-shaped, so two clean context
plates were generated and a hand-masked exact-source product was composited
without changing its visible pixels. Rejected the less-clear gallery treatment
and the ungenerated repetitive party reveal; the warm bedroom execution with
the four-word `MOOD LIGHTING GOT WEIRD` headline passed every hard gate at
`4.5/5`. The guarded production API created and read-verified Pin
`1107815208388049691` on `Weird Home Decor` with the exact Arm B package and
durable receipt. This is Pin 10 of the capped 12-Pin format test. The format
cohort still has only one total impression and no downstream action; Fresh
Memes Dog Toy's 24-hour checkpoint was zero, so no winner was declared. No
video, second Pin, weekly-catalog, SEO, outreach, account, deletion, or spend
mutation occurred.

### 2026-09-07 — Reject generic slogan mugs during discovery `[daily-ops]`

The weekly catalog run added two products, rechecked 50 stale listings, repaired
no affiliate URLs because all tags already matched, and refreshed the public
caches. A visual spot-check found one ordinary printed slogan mug surviving on
merchant keyword language, so the discovery gate now rejects generic mugs while
preserving explicit physical novelty such as shaped, sculpted, heat-reactive,
hidden-message, and toilet designs. The focused catalog suite passed 25/25 and
a full rerun recorded the rejected mug as `generic_format`; only the already-
held customized ugly-pet pillow remains in manual review.

### 2026-09-06 — Dog-toy gallery runway clean Pin `[daily-ops]`

Rejected the shortlist's unavailable belly fanny pack, then reverified the
in-stock `$18.99` Fresh Memes medium squeaky dog toy and its indexable canonical
page. Generated two of three product-derived concepts, rejected the less-active
mudroom and ungenerated generic lobby portrait, and advanced the natural
gallery carry moment at `4.88/5` with all hard gates passing and no revision.
The guarded production API created and read-verified Standard Pin
`1107815208387966131` on `Funny White Elephant Gifts` with the exact clean Arm
A package and durable receipt. This is Pin 8 of the capped 12-Pin format test,
balanced at four per arm. Before launch, Arm B had one impression and Arm A
zero; Gratiator's scheduled 24-hour checkpoint, captured 24 hours and 36
seconds after publication, was also zero, and neither arm had a downstream
action, so no winner was declared. No product,
SEO, weekly-catalog, outreach, account, deletion, or spend mutation occurred.

### 2026-09-05 — Gratiator Caesar-headline Pin `[daily-ops]`

Reverified the in-stock `$15.90` PELEG DESIGN Gratiator, its official size and
food-safe uses, and its indexable canonical page. Generated two of three
product-derived concepts, rejected the less-specific cheese-board armory, and
advanced the Caesar-salad execution at `4.88/5` with all hard gates passing and
no revision. The guarded production API created and read-verified Standard Pin
`1107815208387877454` on `Weird Kitchen Gadgets` with the exact five-word Arm B
package and durable receipt. This is Pin 6 of the capped 12-Pin format test.
Before launch, Arm B had one impression and Arm A zero; neither had a downstream
action, so no winner was declared. The Medieval Cat 24-hour checkpoint and the
Hippo Desk 28-day lifecycle were also recorded. No product, SEO, weekly-catalog,
outreach, account, deletion, or spend mutation occurred.

### 2026-09-04 — Wacky Tube Guy headline-format Pin `[daily-ops]`

The truthful fourteen-Pin profile remained at 253 impressions, two Pin clicks,
one save, and zero outbound clicks; none of the first four format Pins had
distributed, and Middle Management's first scheduled post-24-hour checkpoint
was still zero. Reverified the in-stock `$11.66` original 17-inch Wacky Waving
Inflatable Tube Guy and its indexable canonical page, recorded three product-
derived concepts, and generated two clean vertical bases. Rejected the generic
home-office setting and ungenerated conference-room direction. The miniature
dealership turned the product's real origin into a desk-scale visual joke,
passed every hard gate at `4.63/5`, and needed one typography-only correction
after the first headline layout crossed an arm. Pinterest production API v5
created and read-verified Arm B Pin `1107815208387817822` with a unique UTM and
durable receipt. This was the second and final Pin today and the fifth of 12
authorized format-test Pins. No video, Sandbox object, third Pin, weekly
catalog job, paid tool, outreach, account mutation, deletion, or spend was
used.

### 2026-09-04 — Medieval cat clean-format Pin `[daily-ops]`

The truthful thirteen-Pin profile reached 253 impressions, two Pin clicks, one
save, and zero outbound clicks; none of the first three format Pins had
distributed, and Bullshit Button's first scheduled post-24-hour checkpoint was
still zero. Reverified the in-stock `$16.14` FoxUncle 40-by-60-inch medieval cat
tapestry and its indexable canonical page, recorded three product-derived
concepts, and generated two clean vertical interiors. Rejected the attractive
but interchangeable reading room and the ungenerated literal medieval set.
The warm breakfast nook used the product's real fixed sentence plus one soup
bowl, passed every hard gate at `4.88/5`, and needed no revision. Pinterest
production API v5 created and read-verified Arm A Pin `1107815208387789981`
with a unique UTM and durable receipt. This was the first Pin today and the
fourth of 12 authorized format-test Pins. No video, Sandbox object, second Pin
in this run, weekly catalog job, paid tool, outreach, account mutation,
deletion, or spend was used.

### 2026-09-03 — Middle Management clean-format Pin `[daily-ops]`

The truthful twelve-Pin profile remained at 247 impressions, two Pin clicks,
one save, and zero outbound clicks; Pizza Boss and both headline-format Pins
had not distributed. Reverified the latest-run, in-stock `$12.99` Junwait blue
smiling middle-finger statue and its indexable canonical page, recorded three
product-derived concepts, and generated two vertical clean executions. Rejected
the interchangeable sand garden and ungenerated gallery-plinth direction. The
winning miniature boardroom passed every hard gate at `4.75/5` without a
headline or revision. Pinterest production API v5 created and read-verified Arm
A Pin `1107815208387734801` with a unique UTM and durable receipt. This was the
second and final Pin today and the third of 12 authorized format-test Pins. No
video, Sandbox object, third Pin, weekly catalog job, paid tool, outreach,
account mutation, deletion, or spend was used.

### 2026-09-03 — Toilet Golf headline-format Pin `[daily-ops]`

The truthful eleven-Pin profile had 247 impressions, two Pin clicks, one save,
and zero Pinterest outbound clicks; neither September 2 Pin had distributed.
Reverified the latest-run, in-stock `$13.37` Toilet Golf kit and its indexable
canonical page, recorded three product-derived concepts, and generated two
vertical executions. Rejected an invented-accessory concept before generation
and a polished overhead flat lay whose receiving cup looked solid. The winning
country-club powder room plus deterministic four-word headline passed every
hard gate at `4.50/5`. Pinterest production API v5 created and read-verified Arm
B Pin `1107815208387708056` with a unique UTM and durable receipt. No video,
Sandbox object, second Pin in this run, weekly catalog job, paid tool, outreach,
account mutation, or spend was used.

### 2026-09-02 — Bullshit Button headline-format Pin `[daily-ops]`

Started the bounded static-format comparison with a second spaced slot. The
current public baseline remained 240 impressions, two Pin clicks, one save, and
zero Pinterest outbound clicks. Reverified the in-stock `$8.99` Bullshit Button
and its indexable canonical page, recorded three distinct product-derived
concepts, generated two vertical executions, rejected the generic archive
display, and added one deterministic six-word headline to the stronger vintage
meeting scene. The final Arm B artifact passed every hard gate at `4.50/5`.
Pinterest production API v5 created and read-verified Pin
`1107815208387654951` with its unique headline-arm UTM and durable receipt. No
video, Sandbox object, third Pin, paid tool, outreach, or spend was used.

### 2026-09-02 — Product-page retailer path tightened `[owner+codex]`

Turned the quiet price-and-retailer label on canonical gift pages into the
first tracked affiliate affordance, retained a separate retailer CTA after the
editorial explanation, and added a restrained mobile retailer bar that appears
only after the first link scrolls away and yields to the inline CTA and footer.
All three placements reuse the existing first-party and GA4/PostHog outbound
contract with distinct UI contexts while counting the product impression only
once. The Pinterest-to-page visual-continuity idea remains deferred because the
creative ledger is not consistently mapped into the public product model; the
live retailer image remains the truthful page image.

### 2026-09-02 — Pizza Boss production Pin `[daily-ops]` ([PR #121](https://github.com/37-Inc/goose.gifts/pull/121))

Pulled Pinterest production, GA4, first-party database, and current Search
Console evidence. The truthful nine-Pin cohort had 240 impressions, two Pin
clicks, one save, and no attributable outbound or product click; Lick'em's
exact 24-hour checkpoint remained at zero impressions. Reverified the in-stock
Pizza Boss 3000 from the enriched catalog at the corrected `$23.50` price and
confirmed its indexable canonical gift page; recorded three product-derived
concepts; generated two distinct 1024x1536 executions; and advanced only the
old-master pizza still life at `4.75/5` with every hard gate passing. The
guarded production API v5 created and read-verified Standard Pin
`1107815208387630624` with durable success receipt. Hippo vanity closed its
28-day lifecycle without deleting the public Pin. September's wishlist check
remains no-build. No Sandbox object, second Pin, SEO page mutation, paid tool,
outreach, or spend was used.

### 2026-09-01 — Lick'em cat-spa production Pin `[daily-ops]` ([PR #120](https://github.com/37-Inc/goose.gifts/pull/120))

Pulled Pinterest production, GA4, first-party database, and Search Console
evidence. The truthful eight-Pin cohort had 237 impressions, two Pin clicks,
one save, and no attributable outbound or product clicks; Butt Station's exact
24-hour checkpoint remained at zero impressions. Reverified the in-stock
Lick'em Tongue Cat Brush from the enriched catalog and its indexable canonical
gift page; recorded three product-derived concepts; generated two distinct
1024x1536 executions; and used the single allowed revision only to make the
winning cat-spa portrait's peg-to-fur contact causal. The final artifact passed
every truth/no-CTA/no-template gate at `4.75/5`. The guarded production API v5
path confirmed the approval, BUSINESS account, empty target board, unique URL,
and no same-day Pin, then created and read-verified Standard Pin
`1107815208387553278` with durable success receipt. Updated stale lifecycle
test expectations exposed by the August 31 archives. No Sandbox object, second
Pin, SEO page mutation, paid tool, outreach, or spend was used.

### 2026-08-31 — Butt Station production Pin and mature-cohort checkpoints `[daily-ops]` ([PR #119](https://github.com/37-Inc/goose.gifts/pull/119))

Pulled Pinterest production metrics, GA4, and first-party acquisition signals:
the seven-Pin public cohort had 236 impressions, two Pin clicks, one save, and
zero attributable outbound or product clicks. Closed the 28-day-plus
alligator, ceramic-eye, goat, and hippo-breakfast candidate lifecycles in the
append-only ledger without deleting their public Pins. Reverified the in-stock
Butt Station organizer from the current enriched catalog and its crawlable,
self-canonical gift page; recorded three product-derived concepts; generated
two distinct 1024x1536 executions; and advanced only the architecture desk at
`4.63/5` with every hard gate passing. The guarded Pinterest API v5 production
path confirmed the exact approval, unique daily URL, BUSINESS account, board,
and no same-day Pin, then created and read-verified Standard Pin
`1107815208387477273` with durable success receipt. No Sandbox object, second
Pin, paid tool, outreach, or spend was used.

### 2026-08-28 — First guarded production-API Pinterest publication `[owner+codex]` ([PR #118](https://github.com/37-Inc/goose.gifts/pull/118))

Cameron approved the exact raw-chicken-vase queue package and requested the new
production API path. Recorded the narrow experiment ceiling and candidate
approval through the validated append-only workflow; added the exact package to
the guarded manifest; confirmed the `goosegifts` BUSINESS account; passed the
non-Sandbox dry run; and created Standard public Pin
`1107815208387225923` on `Weird Home Decor`. The publisher read back the exact
approved board, copy, alt text, tracked canonical product URL, and 1024x1536
image, wrote a durable success receipt, and advanced the candidate to measuring.
No Sandbox object, second candidate, cadence expansion, paid tool, or spend was
authorized.

### 2026-08-28 — Raw-chicken-vase Pinterest survivor `[daily-ops]` ([PR #117](https://github.com/37-Inc/goose.gifts/pull/117))

Used the new enriched-catalog bridge to select and reverify the in-stock pink
ceramic raw-chicken vase from the latest weekly run. Recorded three divergent
product-derived concepts, generated and fully inspected one 1024x1536 formal-
dinner execution, and advanced it at `4.75/5` with every truth, single-idea,
no-CTA, and no-template gate passing. The exact canonical `Weird Home Decor`
package is in owner review; it is not approved or published. Public truthful
Pins now total 231 impressions, two Pin clicks, one save, and no outbound. The
coworker guide stayed unchanged because Google's recorded crawl still predates
its first edit despite the 28-day window rising to 457 impressions.

### 2026-08-25 — Pinterest clean baseline, catalog feed, and guarded publisher `[owner+claude]` ([PR #116](https://github.com/37-Inc/goose.gifts/pull/116))

Preserved the final metrics for the old five-Pin ad-style cohort, then deleted
those five public Pins, all six remaining Sandbox/API-trial Pins, and all five
empty API Trial boards. Pinterest API readback now shows only the six recent
product-faithful production Pins and zero Sandbox objects. Added a read-only
`pinterest:candidates` shortlist from current, verified, enriched catalog data
with published product-family suppression. Hardened production create with
exact Cameron-approval and candidate-state checks, account/package/2:3/
disclosure validation, duplicate preflight and crash recovery, create readback,
append-only receipts, and creative-event/manifest updates. No new Pin was
generated or published, and no money was spent.

### 2026-08-25 — Pinterest Standard approval and production verification `[owner+claude]`

Confirmed Pinterest's verified 2026-08-24 email approving `Goose.gifts` for
Standard access and archived the completed approval thread. Refreshed the
production OAuth token with all five required scopes, verified the correct
business account, public boards and public metrics, and resolved a full image
payload against the real target board without creating a Pin. The production
create command now refuses already-live drafts, and the obsolete v3 batch is
permanently blocked from production. Access is ready; the remaining unattended-
publisher work is exact-approval binding plus durable receipt/readback and
idempotent retries. The twice-weekly studio remains active and the owner-ready
queue is currently empty. The guarded-publisher entry above records completion
of that follow-up later the same day.

### 2026-08-25 — Weird-kitchen guide and public Pinterest checkpoint `[daily-ops]` ([PR #113](https://github.com/37-Inc/goose.gifts/pull/113))

Improved the existing Weird Kitchen Gadgets guide from its 37-impression,
zero-click Search Console opportunity with useful-versus-decorative guidance,
cleanup/storage/material checks, four contextual links, page-specific FAQs,
and a focused 14-product kitchen-tool set instead of generic mug fallback.
Corrected the shared guide ItemList so it no longer claims unsupported Product
snippets or unavailable live prices. Recorded six public Pinterest checkpoints
and two causal learnings; the six truthful creatives now total 225 impressions,
two Pin clicks, and one save but no outbound, so no new image or Pin was made
and the owner queue stays empty. The Dad 14-day checkpoint remains on hold
because Google's last crawl predates its August 11 edit. PR #113 merged as
`829366bf`; matching Vercel deployment `dpl_HwBSz3LRCEaAEwoC18K8TrymAm63`
reached READY, and live content, schema, canonical, sitemap, focused inventory,
and legacy UTM redirect checks pass.

### 2026-08-24 — Weekly catalog refresh and quality gate `[daily-ops]` ([PR #111](https://github.com/37-Inc/goose.gifts/pull/111))

Revalidated 50 stale Amazon products, repaired no affiliate URLs because all
already use the canonical associate tag, and screened six rotating themes down
to five net-new products plus 20 existing-product refreshes. Visual review found
the five additions distinctive and on-brand. One customized ugly-pet pillow is
held because its draft made unsupported claims; the factual gate behaved
correctly. Fixed the separate sitemap refresh defect by immediately expiring
tagged catalog data before crawler-facing path regeneration. Slack delivery
succeeded, cache and catalog-ops tests pass, and the corrected 106-URL sitemap
now exposes 58 factual product pages. The run cost an estimated `$0.012204`.

### 2026-08-21 — Public Goose contact identity correction `[owner+claude]`

Replaced the invalid personal address on the Weird Gift Index and privacy
policy with the verified product alias `goosegifts@37.technology`, centralized
the public contact value, and aligned the Index ownership disclosure with the
approved Thirty Seven, Inc. product packet. Audited app copy, metadata, schema,
footer, public text assets, and generated-asset source for personal contact
leaks. Cameron's name remains only as intentional Index authorship and citation.

### 2026-08-21 — Public Pinterest and 14-day product-index checkpoint `[daily-ops]` ([PR #109](https://github.com/37-Inc/goose.gifts/pull/109))

Recorded six public Pinterest checkpoints and two causal learnings through the
validated creative ledger. The six truthful product Pins now total 210
impressions, two Pin clicks, and one save, with no outbound click or attributable
site session; the 18 new impressions since Tuesday did not produce a concrete
creative follow-up hypothesis. No image or Pin was produced, and the owner queue
remains empty. The scheduled five-page product sample remains two indexed, two
discovered, and one unknown after 14 days; every sample is live, self-canonical,
`index, follow`, and in the clean 97-URL sitemap, so the 100/day catch-up remains
off until the 2026-09-04 28-day checkpoint. This second weekly run made no SEO
page change.

### 2026-08-18 — Secret Santa guide and public Pinterest checkpoint `[daily-ops]` ([PR #107](https://github.com/37-Inc/goose.gifts/pull/107))

Improved the existing indexed Secret Santa guide from its current 248-
impression, zero-click Search Console opportunity with assigned-recipient,
workplace, handoff, and second-life guidance; four contextual guide links; and
matching visible FAQs/schema. The page remains backed by 12 distinct eligible
products. Recorded six public Pinterest checkpoints and two causal learnings:
the truthful product cohort now has 192 impressions, two Pin clicks, and one
save, with all engagement on the corrected goat but no outbound conversion. No
new creative or Pin was produced, and the owner queue remains empty. An interim
five-page product sample improved to two indexed, two discovered, and one
unknown; keep the 100/day catch-up gated through the 14/28-day checks.
PR #107 merged as `c7e9bcd8`; the matching Vercel production deployment is
READY, the live guide returns 200 with its new title, matching canonical, and
visible FAQ content, and the current sitemap contains the guide plus 49 eligible
gift pages. The legacy goat Pin URL still returns an attribution-preserving 308.

### 2026-08-17 — Weekly catalog refresh and Vercel credential fallback `[daily-ops]`

Completed the six-theme weekly catalog run: 50 stale products revalidated,
60 discoveries screened down to 15 existing-product refreshes, zero affiliate
tag mismatches, zero net-new catalog additions, and one weak personalized mug
left in the owner-review hold. Fixed the local Amazon Creators hydrator so
Vercel's unreadable Sensitive-value placeholders correctly fall back to the
protected operator credential file, with regression coverage. The production
cache was revalidated and the final run statistics were delivered to the Slack
marketing channel through OpenClaw.

### 2026-08-15 — Dependency security and Next 16 migration `[owner+claude]` (direct `main` deploy)

Removed all 19 known npm audit findings by upgrading Next.js to 16.3.1,
React to 19.2.8, OpenAI to 7.4.0, Drizzle ORM/Kit, PostCSS, and the remaining
compatible direct dependencies. Migrated middleware to the Next 16 proxy
convention, adopted the native ESLint 9 flat config, approved the exact native
install scripts, and
updated cache invalidation to the supported stale-while-revalidate contract.
The package now declares its ESM module boundary explicitly, eliminating
Node's typeless-module reparsing warning without suppressing runtime warnings.
The release is pinned to Vercel's configured Node 22 line, and deprecated
Drizzle/OpenAI/Tailwind transitive helpers were upgraded or replaced. A clean
Node 22 install completes without dependency or deprecation warnings.
The stricter React lint pass also removed render-time mutation and made admin
and search effects cancellation-safe. The full application test suite,
Drizzle migration check, lint, production build, dependency tree, and zero-
vulnerability audit pass.

### 2026-08-15 — Branch and worktree lifecycle cleanup `[owner+claude]` ([PR #105](https://github.com/37-Inc/goose.gifts/pull/105))

Audited all 40 GitHub branches against merged PR heads, patch content, current
architecture, and local worktree state. After creating and verifying a complete
recovery bundle, removed 39 stale remote branches, 34 stale local branches,
seven completed auxiliary worktrees, and one dead worktree entry. GitHub now
automatically deletes merged head branches. Historical Vercel preview
deployments were intentionally retained as PR and rollback evidence, while the
operator runbook now requires post-merge local cleanup and discourages
self-referential receipt-only PR chains.

### 2026-08-14 — Goat signal, product indexation check, and schema repair `[daily-ops]` ([PR #102](https://github.com/37-Inc/goose.gifts/pull/102), [receipts #103](https://github.com/37-Inc/goose.gifts/pull/103) / [#104](https://github.com/37-Inc/goose.gifts/pull/104))

Recorded fresh public-only metrics for all six truthful product creatives: the
corrected goat advanced to 104 impressions and two Pin clicks, while the whole
cohort totals 149 impressions with no save, outbound click, attributable
Pinterest session, or affiliate click. The owner queue remains empty and no new
creative or Pin was produced. The 7-day Search Console sample found the goat
submitted and indexed, the hippo discovered, and three pages unknown. URL
Inspection also surfaced invalid Product rich-result markup on offer-less
pages, so gift pages now emit Product schema only with a current visible offer
and otherwise keep valid WebPage/Breadcrumb markup. Catch-up volume remains
gated on the 14/28-day cohort. Production SHA `2eb445d8` is READY, live schema,
robots/canonical, and the old UTM-preserving redirect passed, and Search Console
accepted then processed the 94-URL sitemap with zero warnings/errors.

### 2026-08-11 — Funny-dad guide and public Pinterest hold `[daily-ops]` ([PR #101](https://github.com/37-Inc/goose.gifts/pull/101))

Improved the indexed Dad guide from its current 285-impression, zero-click
Search Console cluster with specific dad-joke, birthday/holiday, hobby, and
practical-novelty guidance; contextual related guides; and matching visible
FAQs/schema. The page remains backed by 36 distinct eligible products. The
public-only creative checkpoint recorded all six product-faithful Pins through
the validated append-only event workflow: 42 total impressions, no engagement,
and no attributable Pinterest session. No replacement or Pin was generated or
published, the stale unverified desk moodboard was rejected, and the owner queue
is empty. Robots, sitemap, canonical, and GSC checks confirm that the randomizer
bot rule is not suppressing canonical product or guide discovery.

### 2026-08-10 — Catalog recovery accepted `[owner+codex]` ([PR #99](https://github.com/37-Inc/goose.gifts/pull/99))

Completed the production telemetry migration and exact recovery replays after
PRs [#97](https://github.com/37-Inc/goose.gifts/pull/97) and
[#98](https://github.com/37-Inc/goose.gifts/pull/98). The three reviewed pages
are restored; the original 26 held items now resolve to 20 ready, five blocked,
one automatic pending item, and no owner queue. Numeric token/cost counters,
UTC instants, authenticated cache invalidation, and live sitemap/robots
alignment all passed. The final hardening uses the same bounded retry for
malformed paragraphs and one reviewer rejection. The live sitemap contains 46
self-canonical, indexable gift pages; held pages remain stable and followable
but out of the sitemap. Catch-up volume remains gated on the existing 7/14/28
day Search Console cohort, not merely a successful generation run.

### 2026-08-10 — Catalog first-run remediation `[owner+codex]` ([PR #97](https://github.com/37-Inc/goose.gifts/pull/97))

The first instrumented weekly run proved the receipt path worked, but exposed
four implementation defects before catch-up volume was enabled: token counters
were over-redacted, timestamp-without-time-zone values rendered seven hours
late, incomplete batched editorial responses were treated as 26 owner tasks,
and three reviewed pages were overwritten and left in a stale sitemap. The
remediation keeps numeric provider usage, migrates telemetry instants to UTC,
limits generation to four products with one bounded per-item retry, records
response completeness, preserves approved copy in both the resolver and SQL
upsert, and reserves `needs_review` for real factual conflicts. Catalog writes
now call an authenticated revalidation endpoint covering every crawler-facing
catalog cache, with a five-minute fallback. A checked-in three-product recovery
cohort supports factual live restoration after deploy; 100/day remains off
until the exact held cohort is replayed and audited.

### 2026-08-10 — Retired redundant Vercel analytics and verified affiliate routing `[owner+claude]`

Vercel Web Analytics was disabled at the project level and removed from the
application so it cannot generate metered events; GA4 and PostHog remain the
explicit product-analytics destinations. A production-wide audit confirmed all
3,363 Amazon URLs use the dedicated `goose-gifts-37-20` tag, with no foreign or
malformed destinations. Vercel Production remains the single source for
`AMAZON_ASSOCIATE_TAG`, and the weekly catalog job now refreshes that environment
before its catalog-wide repair pass.

### 2026-08-09 — Durable catalog telemetry and public crawler repair `[owner+claude]` ([PR #90](https://github.com/37-Inc/goose.gifts/pull/90))

Added one durable receipt for every catalog invocation and append-only
candidate histories spanning selection, source refresh, quality rejection,
deduplication, availability, generation, persistence, failure, and explicit
manual review. Weekly revalidation and discovery now share one run ID; Slack
cites it, while `catalog:report` and `catalog:review-queue` reconstruct exact
outcomes with title/image/destination/page snapshots, reason codes, next
actions, phase timing, Git SHA, provider-reported tokens, and dated API-cost
estimates. Partial runs and unknown-price models stay explicit. The migration
also prevents product deletion from cascading away legacy editorial history.
PR #89 separately restored public `/gifts/<slug>` and guide access for search
and model crawlers while keeping the high-cost random route protected, so the
random-page incident does not suppress the factual product-page SEO cohort.
The first production telemetry cohort remains bounded and scheduled for a
post-run audit before any 100/day catch-up is enabled.

### 2026-08-07 — Catalog editorial production verification `[owner+codex]` ([PR #87](https://github.com/37-Inc/goose.gifts/pull/87))

Verified the 29-page editorial cohort on production after PR #86 and added
one-hour tagged data caches for canonical gift lookups, related gifts, the gift
directory, and sitemap reads. The live sitemap contains 77 URLs and only the 29
approved gift pages; held pages remain `200, noindex, follow`. Old Pinterest
destinations still permanently redirect with attribution intact. Search Console
accepted the refreshed sitemap with HTTP 204 and currently reports it pending;
sample pages are unknown or discovered but not indexed, establishing the honest
7/14/28-day measurement baseline.

### 2026-08-07 — Factual catalog editorial pipeline and first indexable cohort `[owner+codex]` ([PR #86](https://github.com/37-Inc/goose.gifts/pull/86))

Integrated substantive product editorial into both new-product collection and
existing-catalog enrichment. Amazon Creators data now supplies full titles,
availability, brand, features, dimensions, condition, and vended URLs before a
draft can be reviewed. Durable source hashes, approval/block states, duplicate
winners, availability checks, content timestamps, and append-only events
replace the former 500-character indexing shortcut. Unavailable, generic,
ambiguous, stale, and duplicate pages remain stable `noindex, follow` URLs.
Twenty-five existing products received fact-checked 167–193-word editorials in
the first bounded cohort; combined with the four hand-edited Pinterest
destinations, 29 product pages now qualify for the sitemap and the new
crawlable `/gifts` directory. The cohort used no paid external copy-generation
call. Product schema no longer invents `InStock`, stale prices are suppressed,
analytics clicks no longer alter sitemap dates, and old pinned URLs still 308
to the same canonical gift pages with attribution intact.

### 2026-08-07 — Canonical gift pages and legacy Pin redirects `[owner+claude]` ([PR #85](https://github.com/37-Inc/goose.gifts/pull/85))

Added a Goose-owned UUID and unique human-readable slug for every catalog gift,
plus `/gifts/<slug>` product pages that keep browsing inside Goose before an
explicit retailer click. The four products already used by public Pinterest
campaigns received edited, listing-faithful write-ups and are the only gift
pages currently indexable; every other gift page is `noindex` until its own
substantive copy is reviewed. All six existing public Pin destinations retain
their full UTM attribution through permanent redirects to the new canonical
pages. Historical slugs are also preserved if an editor renames a gift later.
If a pinned product is later deactivated, its page remains available as a
`noindex` historical record without a stale retailer button.

### 2026-08-07 — Hippo desk Pin published `[owner+codex]` ([PR #84](https://github.com/37-Inc/goose.gifts/pull/84))

Cameron approved the exact hippo desk package, which was browser-published as
[Pin `1107815208385562809`](https://www.pinterest.com/pin/1107815208385562809/)
on `Funny Gifts for Coworkers` with the approved creative, copy, tracked link,
affiliate disclosure, AI-modified label, alt text, and similar-product
recommendations disabled. Pinterest API v5 confirmed the public Pin at a zero-
distribution publication baseline. The destination audit also confirmed that
Goose Gifts currently has no product-detail route: `?gift=` selects a product
inside `/random-gift`, whose variants canonicalize to the base utility. A true
canonical product landing route is now the recommended pre-campaign design
decision; no product-page implementation was mixed into this publication.

### 2026-08-07 — Desk survivor revalidated; public metrics advanced `[daily-ops]` ([PR #83](https://github.com/37-Inc/goose.gifts/pull/83))

Rechecked all public-only Pinterest, GA4, Vercel/database, and Search Console
signals; recorded fresh causal checkpoints without using Sandbox/v3 as traffic
evidence. The exact live hippo-mug listing, source image, tracked destination,
and full-resolution desk artifact still pass every truth and taste gate, so the
desk remains the only owner-ready package and no replacement was generated.
The already edited coworker and white-elephant pages remain on their 14/28-day
holds; no SEO page or public Pin changed.

### 2026-08-04 — Hippo vanity Pin published `[owner+codex]`

Cameron approved the exact hippo vanity package and delegated whether to post
one or both remaining hippo concepts. Published only the stronger lipstick-
derived vanity scene to keep the tiny same-product cohort interpretable:
[Pin `1107815208385331910`](https://www.pinterest.com/pin/1107815208385331910/)
is live on `Weird Kitchen Gadgets` with the tracked Goose Gifts destination,
affiliate disclosure, Pinterest AI-modified label, exact alt text, and similar-
product recommendations disabled. Pinterest API v5 confirmed the public Pin at
a zero-distribution publication baseline. The desk remains unapproved.

### 2026-08-04 — White-elephant guide + complete public Pin metrics `[daily-ops]` ([PR #80](https://github.com/37-Inc/goose.gifts/pull/80))

Used current Search Console evidence to improve the existing white-elephant
guide (260 impressions, zero clicks) with a people-will-actually-steal search
promise, a concrete reaction/usefulness/stealability/room-fit rubric,
page-specific FAQs, and contextual exchange links. Revalidated both unpublished
hippo survivors without generating a replacement, recorded public-only
checkpoints through the append-only workflow, and fixed the metrics reader so
the browser-published goat is included. No Pin was published; hippo vanity and
desk remain exact-package owner decisions. The August wishlist check still
found no product evidence for accounts, email/PII, or a new workstream.

### 2026-07-31 — Coworker guide + truthful goat survivor `[daily-ops]` ([PR #77](https://github.com/37-Inc/goose.gifts/pull/77), [publication PR #79](https://github.com/37-Inc/goose.gifts/pull/79))

Used current Search Console evidence to improve the existing funny-coworker
guide (269 impressions, 0 clicks) with page-specific office-safe criteria,
boss/employee/colleague FAQs, and contextual guide links—no new URL or generic
site-wide copy. Revalidated the two unpublished hippo creatives and produced
one source- and scale-faithful Screaming Goat boardroom survivor from ASIN
`0762459816`; every prompt, failed intermediate, review, metric checkpoint, and
learning is preserved in the validated append-only log. Cameron later approved
the exact goat package, which was published through the signed-in browser to the
public coworker board as
[Pin `1107815208385022014`](https://www.pinterest.com/pin/1107815208385022014/).
The two hippo packages remain in owner review. Prior Pinterest exposure remains
too small for a verdict, and the monthly evidence check rejected starting a
wishlist.

### 2026-07-30 — Default share card refined `[owner+claude]` ([PR #76](https://github.com/37-Inc/goose.gifts/pull/76))

Replaced the serviceable banner-like default share card with Cameron's approved
editorial V3: a smaller signature goose, quiet warm-orange rule, and sturdier
literary serif that keeps “The internet's least serious gift catalog” legible
and confident at social-preview size. Preserved the rejected thin-serif V2,
approved V3, exact prompt, and review rationale under
`docs/ops/brand-explorations/` so future iterations build on the typography
learning instead of repeating it.

### 2026-07-30 — Warm-orange brand system unified `[owner+claude]` ([PR #75](https://github.com/37-Inc/goose.gifts/pull/75))

Applied the approved useful-absurdity brand direction across the public site and
share surfaces. `#c2410c` is now the accessible canonical orange, with the
existing brighter orange retained only for decorative accents; branded red
hovers, underlines, editorial sections, the default share card, and the dynamic
random-gift card now use the orange system. Semantic error and destructive
states remain red. The existing goose stays a restrained header, footer, and
default-share signature rather than becoming a larger mascot treatment.

### 2026-07-28 — Twice-weekly Pinterest and organic growth studio `[owner+codex]`

Kept the deterministic Monday catalog-quality job separate and added a
high-reasoning Tuesday/Friday creative-and-organic studio. It reuses the
installed Pinterest-native skill, produces at most one excellent survivor per
run, maintains an exact owner-review queue, and only publishes candidates with
explicit package-level approval and confirmed production API access. The first
queue contains the unpublished hippo vanity and desk survivors; the goat remains
a source-fidelity revision, and the false eye-rug premise remains rejected. The
first weekly run may also improve one of five Search Console opportunity pages
with distinctive editorial content instead of creating more URLs. Wishlist and
Secret Santa expansion is now a monthly evidence check, not a build commitment.
The automation is verified visible and active in Codex Scheduled Tasks for
Tuesday and Friday at 9:30 a.m. The Pinterest Standard-access application has
now been submitted; unattended runs must queue candidates, while any approved
public Pin is posted through the signed-in browser until production API access
is approved and verified.

### 2026-07-18 — Pinterest-native creative V5 forward test `[owner+codex]`

Ran the reusable creative skill on a newly verified product, rejected two
misleading or weak catalog candidates before generation, and produced three
product-faithful 2:3 editorial scenes for the black personalized hippo mug
`B0F9DZMQBL`. All passed the truth, single-idea, no-CTA, and no-ad-template
gates; the Memphis breakfast direction scored highest internally. The complete
source references, prompts, artifacts, contact sheet, reviews, and failures are
preserved under `docs/ops/pinterest-creative-lab/v5-concepts/` and in the
validated append-only experiment log. The skill now explicitly makes visible
source evidence override catalog wordplay and tests whether a hook is genuinely
derived from the product. Nothing was published.

### 2026-07-18 — First Weird Gift Index distribution wave prepared `[owner+codex]`

Moved the first two Index outreach actions to the exact owner-review boundary:
The Awesomer's Suggest a Story form and one Boing Boing editorial-tip email.
Both use the live edition's checkable straight-faced-novelty finding (2,377 of
3,314 listings, or 71.7%, contain none of ten published humor signals), clean
canonical links, explicit ownership/affiliate disclosure, and freshly verified
routes. Exact copy and per-action authorization boundaries live in
`docs/ops/acquisition/INDEX_WAVE_1_APPROVAL.md`. Nothing was submitted or sent.
Beads `roadmap-6611` reminds Cameron to approve or reject each action separately.

### 2026-07-18 — Weird Gift Index editorial pass + review fixes `[owner+claude]`

Shipped the `/weird-gift-index` editorial pass (PR #69): tighter hero dek and
stat-card copy, an orienting lede, two new data-derived insights (the
"straight-faced" 71.7% inverse of humor-signal coverage; catalog source breadth
in the methodology), a motif-chart scale caption, and a11y fixes (orange-500 →
orange-600 bar fill for WCAG 1.4.11 contrast; denominators + `role`/`aria-label`
on all chart bars). Review pass on top of the agent draft: made the
"largest motif" claims self-guarding (FAQ + JSON-LD now derive from the sorted
`motifs[0]` instead of hard-asserting Animals), and fixed a site-wide invalid-HTML
bug — the root layout's `<main>` wrapper nested every page's own `<main>`; it's
now a `div`, so each document has exactly one main landmark. Verified against
live catalog data: full build + lint green, JSON-LD parses, desktop + mobile
rendering checked.

### 2026-07-17 — Growth goal + Pinterest creative skill preserved `[owner+claude]`

Saved the autonomous traffic/acquisition goal at
`docs/ops/goals/GOOSE-GROWTH-GOAL.md` and distilled the successful v4 creative
method into the versioned `$create-pinterest-native-product-images` skill. The
skill makes source-product verification, concept divergence, reference roles,
hard truth/taste gates, causal revisions, and append-only learning reusable
instead of relying on session memory. It is installed in Cameron's personal
Codex skills directory; Beads `roadmap-dfas` tracks independent forward-testing
and iterative refinement. This work does not authorize public posting.

### 2026-07-17 — IndexNow submission tooling + initial seed `[owner+claude]`

Turned PR #63's key-file-only IndexNow setup into a working submission path.
New `scripts/ops/indexnow-submit.mjs` (`npm run indexnow:submit`): auto-discovers
the public key file, sources canonical public URLs from the live sitemap (guards
out `/api`, `/admin`, non-www, non-https, dupes), and POSTs to the single
`api.indexnow.org` endpoint (fans out to Bing/Yandex/Naver/etc.). Supports
`--dry-run` (rollback-friendly) and `--url` for changed-URL submissions.
**Seeded all 47 sitemap URLs → HTTP 202 accepted** (first IndexNow notification
for the domain). Docs in `docs/ops/indexnow.md`. Google does not consume
IndexNow, so this is a Bing/Yandex win, not a Google-indexation lever. Beads
`roadmap-uz2t` (Bing/Yandex Webmaster verification remains an owner portal task).

### 2026-07-17 — Local session: branches merged, OG cards shipped, indexation diagnosed, Pinterest packaged `[owner+claude]`

First local session (unlocks GSC key, Beads, Pinterest creds). Worked the owner's
prioritized batch.

- **Branches reconciled**: merged the mobile search-bar fix (PR #64) and the Beads
  pointer + session findings (PR #65); deleted `claude/changelog-deploy-note` (its
  content was already in main via PR #62). **Main→prod auto-deploy fired on its own
  for all three merges this session** — the earlier reliability concern didn't
  recur; no manual Vercel trigger needed.
- **Per-product OG share images** (PR #66, `ef20e61`, **shipped + verified live**):
  `/random-gift?gift=<id>` share links now render a per-product card (product image
  + punny title + witty line + `goose.gifts` red-underline branding). Since Next's
  `opengraph-image.tsx` doesn't get `searchParams`, it's a dynamic OG **API route**
  (`app/api/og/random-gift`) + `generateMetadata` (which does). Pre-fetches the
  retailer image → data URI so a slow image can't fail the card; branded fallback on
  missing/invalid id; canonical stays `/random-gift`. New `getProductById`.
- **Indexation diagnosed** (item #1): confirmed off-site/crawl-budget via
  `scripts/ops/gsc.sh` — guides never crawled, homepage stale-consolidated to apex,
  0 impressions/28d, on-site healthy. Recorded a checkpoint on Beads
  `roadmap-vpmm.1.1` and filed the push task `roadmap-fkvo`. Gave the owner exact
  GSC "Request Indexing" steps.
- **Pinterest Standard access packaged** (item #2): wrote the full ready-to-submit
  application (`docs/ops/pinterest-standard-access.md`) and filed Beads
  `roadmap-fd1h`. Verified prereqs. Owner records the demo + clicks "Upgrade".

### 2026-07-16 — Site-wide design unification `[owner+claude]`

Brought the guides list, individual guide pages, and the random-gift generator
into the same design language as the refreshed homepage (round 2 of the design
polish). Extracted two shared components — `components/ui/PageHero.tsx`
(centered hero + the hand-drawn red underline accent) and
`components/ui/SectionHeading.tsx` (quiet divider heading + soft "browse"
cards) — so the language stays consistent going forward.

- Replaced loud uppercase-red kickers, `font-black` display type, `bg-zinc-50`
  banded sections, and hard-bordered boxes with the calm white surface, centered
  underlined heroes, rounded-full pill buttons, guide chip rows, and soft
  ring cards used on the homepage.
- The individual guide page dropped its one-off custom header for the shared
  `<Header/>`; its guide nav is now a chip row matching the homepage.
- Privacy page header aligned too. `/weird-gift-index` left as an intentional,
  separate editorial piece.
- **Guides directory redesigned as visual tiles**: the 43-guide list was an
  unparsable wall of text (three columns of intro sentences). It's now
  image-tile grids grouped by section — each guide shows a representative
  product image + title. New `getGuidePreviewImages` picks one image per guide
  with a greedy scarcest-first assignment that guarantees no duplicate image
  *and* avoids visual near-duplicates (e.g. two fake-belly fanny packs) via a
  loose product-"family" check on the title. Runs at build/ISR
  (`revalidate 3600`), not per request. New `components/GuideTile.tsx`.
- `npm run build` + `lint` pass; desktop and mobile verified against production
  data. **Shipped to production** (PR #61 merged, commit `d25a865`).

> ⚠️ Deploy note (2026-07-16): merging PR #61 to `main` did **not**
> auto-trigger a production deploy (waited ~20 min; earlier merges fired in
> ~2). Triggered it manually via the Vercel API
> (`POST /v13/deployments`, `target: production`, `gitSource ref: main`) →
> `dpl_9sJKDC5Xav8Za15FgjNqxAjr9DMF`, READY + aliased, verified live. The
> autonomous operator's recent production deploys also came from `claude/*`
> refs (manual promotion), so main→prod auto-deploy may currently be
> unreliable for this project. Watch on the next merge; if it recurs,
> investigate the Vercel↔GitHub webhook / deploy settings.

### 2026-07-16 — Amazon Creators API migration `[owner+claude]`

Replaced the retired PA-API/SigV4 catalog path with an OAuth Creators API
client for discovery, enrichment, and stale-product refresh (PR #57,
rebased onto the design refresh and merged to `main`). Removed the legacy AWS
configuration and test/code cruft; Google CSE remains an optional verified-only
discovery fallback. Live API and dry-run catalog/revalidation checks passed.

The production cutover is complete: Creators credentials are installed in
Production, Preview, and Development; retired AWS variables/toggle are gone;
and Vercel deployment `goose-gifts-e5cj376vm-37-inc.vercel.app` is Ready with
the public aliases. Homepage, sitemap, redirect, and semantic-search smoke
checks passed.

### 2026-07-16 — Homepage & catalog design refresh `[owner+claude]`

Made the browsing experience feel like a polished consumer product instead of a
dense data grid. **Shipped to production** (PR #58, merged, deploy `e3d920c`
verified live).

- Product grid: 6 columns → max 4 (2 mobile / 3 tablet), far more breathing room.
- Cards decluttered: soft rounded image tile with hover lift, two-line title,
  one witty one-liner, small retailer mark. Removed the "Check price" row (only
  17 of 3,314 products carry price data) and tag chips; real prices now show as
  a floating chip on the image.
- Hero recentered with a hand-drawn underline accent; search pill + guide chips
  are the focal point. Removed banded gray sections for one calm white surface.
  Search now shows skeleton tiles while loading; friendlier empty state.
- Guide pages and random-gift inherit the new cards via shared `ProductGrid`.

Also enabled `POSTGRES_URL`/`DATABASE_URL` for Vercel **preview** deployments
(settings change only, no data copied) so Cameron can preview future PRs against
real catalog data. Kept on by owner's request.

### 2026-07-01 — Project handover & operating system `[owner+claude]`

Cameron handed over day-to-day operation of goose.gifts. Established the
operating docs that everything else runs from: `RUNBOOK.md` (daily loop, weekly
check-in, escalation, guardrails), `ROADMAP.md` (catalog-first pivot),
`NEEDS.md` (owner asks), `JOURNAL.md` (operator memory), later `HANDOFF.md`.

- Built `scripts/ops/pull-env.sh`: bootstraps all production env vars from
  Vercel given a single `VERCEL_TOKEN` (handles the API's per-var encryption).
- Scheduler saga: claude.ai routine creation was broken in research preview; a
  GitHub Actions scheduler was built then removed at owner's request; a daily
  routine is instead set up by a separate agent per `HANDOFF.md`.
- Learned (now load-bearing facts): cloud sandboxes block raw Postgres TCP 5432
  — use the `@vercel/postgres` HTTPS driver; production baseline showed the site
  had gone dormant, confirming the catalog pivot as a relaunch.

## 2026-10-01 [owner+claude] — Shared Google reporting credentials

Updated the GA4 ops wrapper and runbook to use the Portfolio reader already
used by Search Console. The shared reader has GA4 Viewer access to property
507421709; old/new metrics matched before migration. Local report checks precede
retirement of the former Goose key. No site, catalog, or deployment change.
