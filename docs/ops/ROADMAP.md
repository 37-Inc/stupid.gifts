# goose.gifts — Strategy & Roadmap

## Current checkpoint — October30 2026

Full catalog restoration, held-listing cleanup and publication are complete:
3,352public gifts,31specific exclusions, all3,383identities and42original
articles.994legacy holds now publish; seven confirmed duplicates and24ordinary
products remain excluded. Existing licensed content/history/native records stay.
Every home/search/guide card has an image, title and short description; the white
gallery, Load more and working keyword search are live. Only the redundant
`/gifts` directory/aliases retire404, not individual product pages.

Actual `catalog-corrected-20261030-36a54e6` / runtime36a54e6 has matching D1
receipt, resolved build, idle owner28/555, successor and desktop/mobile QA.
Document-only publication reduced the package to7,021 physical assets, leaving
12,979 files of Free headroom; HTML/OG/legal/runtime assets remain. Earlier
recoveries are finalized and must never replay. Normal daily care uses the
maintained clean operator and the SAME08:30Pacific task. Remaining follow-ups
are first normal scheduled cost/storage (`.4.8`), fair4/6 refresh and bounded
Monday discovery evidence (`.4.14/.4.11`), podcast-spike readiness (`.4.16`),
attribution/consumer checks and existing Pinterest measurement (`.8/.8.1`),
and Howie's feedback. Semantic serving/keyword fallback and legacy Vercel/Neon
retirement are complete; preserve backups and Cloudflare redirects. These are
canonical Beads under `roadmap-lbbz1`, not a request to reimport the catalog,
regenerate all copy, add a scheduler or upgrade Cloudflare. Historical notes below
describe earlier checkpoints and are not current operating instructions.
Product redirects and Search Console migration (`.6.2`) are already closed in
canonical Beads; do not repeat their completed submissions as a launch prerequisite.

## Historical launch priorities — October19–22 2026

October22 owner correction: complete the full catalog migration, preserving
all identities/editorial/history independently of supplier refresh clocks.
Eight public launch gifts is not a finished migration. Pause expiry-driven
catalog pruning; implement field-level supplier-data fallbacks instead of
deleting/deactivating products (`roadmap-lbbz1.3.2`). Simplify the homepage to
“Stupid gifts. Excellent taste.” with full-catalog static Load more browsing,
remove redundant Collection labels/navigation and use meaningful guide glyphs
(`roadmap-lbbz1.5.1`). Retire Weird Gift Index and remove all public personal-name
attribution (`roadmap-lbbz1.5.2`). Full data reconciliation and broad useful
catalog availability take priority over more discovery or new features.

October22 deployment receipt: `.5.1/.5.2` and code-only publication `.4.3.2`
are complete on actual Cloudflare source `82efb21`, not merely merged source.
Both domains' Index routes return 404; no public byline exception remains.
The bulk migration/persistent-field separation in `.3.2` is the next priority:
preserve the existing full archive, reconcile the final source and target-native
delta, then make the broad catalog browseable independently of supplier refresh
clocks. Do not try to repopulate thousands of products through ten daily lookups.
Semantic-index capacity may limit the indexed subset, never catalog identity,
keyword coverage or the private original-vector archive. Daily writer remains
gated; no paid plan, extra model batch or new discovery is required to plan this.

Cameron has prioritized the weekly Howie Mandel Does Stuff opportunity and
requested the Stupid Gifts launch specification and domain registration.
The current plan is [Stupid Gifts launch and infrastructure](STUPID_GIFTS_LAUNCH_SPEC.md),
tracked by `roadmap-lbbz1`: static Next/React builds on Cloudflare Workers,
D1/Vectorize, recoverable data migration, and a curated show-focused redesign.
The owner subsequently authorized implementation and staged migration with
bounded Sol sub-agents and independent review. The new public domain is live
on Cloudflare Free with eight reviewed products; full writer/data/redirect
migration remains open. The existing daily job now forbids the old Neon entry
while engineering completes the tested new-site D1 maintenance contract.
October 21: Cameron explicitly authorizes immediate `stupid.gifts` launch as
soon as essential content/routing/recovery checks pass. No wait for tomorrow,
a broadcast date or another design approval. Combine brand/hosting cutover
where safe; keep the old service as rollback. The seven-day observation is
post-launch and gates destructive retirement only. Deferred creator research,
cosmetic provider renames and physical show preparation are not launch blockers.
Protect the remaining Neon compute runway first, then prove the migration
slice. Broad editorial catch-up and new features are secondary. Existing
bounded maintenance and Pinterest measurement-only controls remain in force.

October 19 final review: `stupid.gifts` is registered and Active in the existing
Cloudflare account. Provider/account migration is tracked by `roadmap-lbbz1.8`;
the owner deferred the wife's Amazon login/site-list update to the end.
That same final-stage checklist includes GA4, Search Console, Google
Cloud/Auth, Ads/PostHog and a sweep of remaining brand-dependent services.
Preserve resource IDs/history and shared account identity; no provider
rebranding now. Search-move submissions follow working production redirects.
`roadmap-mt1gp` tracks optional post-launch research evidence sharing and
compliant pricing. Do not reuse an influencer-video earnings model as website
EPC, or treat a valid affiliate URL as credited-commission evidence.
Content provenance/merchant expiry and verified scheduler transitions are
explicit migration acceptance gates; `/howie` is a small launch landing page,
not a separate microsite project.

Final cleanup is tracked by `roadmap-lbbz1.7`: remove project-scoped Vercel/
Neon resources after recovery and observation gates, rename the GitHub repo,
verify the updated 37.technology listing, and retain Cloudflare redirects.
Disabling old-domain auto-renew is deferred and must account for the actual
expiry and at least one year of redirects after launch. No decommissioning
or renewal settings change during planning.

The historical phases below explain the catalog foundations; the new spec
governs the next architecture and launch sequence where they differ.

Owner-approved direction (Cameron, 2026-07-01): pivot from generate-on-demand
to a **pre-indexed catalog** model, in the style of thisiswhyimbroke.com.

## Why the pivot

Today's flow — user submits a form, then waits while we run LLM generation +
live Amazon/Etsy searches — has three problems:

1. **Latency**: tens of seconds before the user sees anything. Most bounce.
2. **Cost**: every search pays for LLM calls + product API calls, even for
   duplicate/similar queries.
3. **SEO**: the best content is trapped behind a form; crawlers see little.

The catalog model inverts it: discovery, curation, scoring, and embedding
happen **once per product, in a bounded weekly batch**. The user-facing site becomes
fast, cheap, and crawlable.

## Phase 1 — Catalog-first architecture (architecture shipped; quality gate active)

The schema, homepage feed, semantic search, and weekly enrichment loop are live.
The current work is not more catalog volume: it is enforcing gag-gift relevance,
reducing exposure of source-less legacy inventory, and proving that crawlable
pages are indexed before expanding the page network.

### 1a. Catalog schema & ingestion pipeline

- Extend `products` with: `embedding vector(1536)`, `humorTags text[]`,
  `punnyTitle`/`wittyDescription` (LLM-written copy), `qualityScore`,
  `sourceQuery`, `isActive`, `lastVerifiedAt`. pgvector is already enabled.
- Weekly ingestion job (the local Codex scheduled task, not Vercel): pick N
  discovery themes (seasonal occasions, trending topics,
  gaps from search analytics) → search Amazon Creators API, with Google CSE as
  a discovery-only fallback that still requires Creators verification → dedupe
  against existing catalog → LLM pass to filter for genuine gag-gift quality,
  tag, and write punny copy → embed (`text-embedding-3-small`) → upsert.
- Current bound: at most 20 net-new discoveries and 25 existing editorial
  candidates per weekly run. The exact remediation replay is accepted (20
  ready, five blocked, one automatic pending, no owner queue), but the proposed
  100/day catch-up remains disabled. Resume catch-up planning only after the
  7/14/28-day Search Console cohort shows the factual pages are being crawled
  and indexed without duplicate, soft-404, canonical, or load regressions.
  The 2026-08-14 7-day sample found one of five eligible gift pages indexed,
  one discovered, and three unknown, with no product-page Search Analytics
  impressions; that is progress but not yet evidence to raise the bound.
- Re-verify stale products periodically (dead links, price drift) and
  deactivate the broken ones.
- Keep one durable run receipt across revalidation, discovery, and editorial:
  selection and rejection reasons, final item states, manual intervention,
  phase timing, Git SHA, provider token usage, and estimated API cost must be
  reviewable before changing volume or cadence.
- Treat generation completeness as automatic pipeline work, not an owner
  queue. Limit generation to four products per request, retry an omitted,
  structurally incomplete, or first rejected response once per item, preserve
  every previously approved write-up, and
  reserve manual review for explicit factual conflicts. Store response
  completeness diagnostics and invalidate every crawler-facing catalog cache
  after a successful write.
- Homepage eligibility requires a usable image/link, quality score of at least
  0.55, and either a curated discovery source or an explicit gag/funny signal
  in the original marketplace title. LLM-written puns alone do not establish
  relevance.

### 1b. New landing page (thisiswhyimbroke style)

- Home page = dense, scrollable grid of the best catalog items: punny title,
  image, price, one-liner; affiliate link on click. Ranked by the existing
  catalog quality and title relevance with stable daily seeded exploration,
  product-family deduplication, and format diversity. Historical click and
  impression counters no longer influence ranking.
- Statically rendered/ISR for speed and SEO; structured data (ItemList/Product)
  that matches visible products and uses clean, crawlable product images.
- Catalog cards must avoid promotional/composite marketplace images where
  possible. Normalize Amazon image URLs to their underlying product shot,
  render images contained rather than cropped, and treat text-heavy/seasonal
  promo imagery as a catalog-quality issue in daily ops.
- Do not revive bundle permalinks for the main product. Long-tail SEO should
  come from catalog-backed persona, occasion, and price pages with visible
  product feeds.

### 1c. Realtime semantic search

- Single search bar. Query → one embedding call → pgvector cosine similarity
  over the catalog → instant results (sub-second, ~$0.00002/query).
- Thin-result queries are logged as tomorrow's ingestion themes, so the search
  bar becomes a demand-discovery instrument without sending shoppers into a
  separate bundle flow.

### Cost effect

LLM + product-API spend becomes a measured weekly batch (bounded, tunable);
marginal cost per visitor drops to ~zero. This is the main margin lever.

## Phase 2 — SEO page network

- Programmatic landing pages generated from the catalog: occasion pages
  ("funny white elephant gifts"), persona pages ("gifts for coworkers who
  love cats"), price pages ("gag gifts under $20"). Interlinked, in the
  sitemap, each with real products and LLM-written editorial copy.
- Query clusters should be built from Search Console when access exists, then
  from on-site searches and catalog themes until then. Each page should have a
  clear target query, H1, meta title/description, canonical, ItemList/Product
  schema where eligible, internal links to sibling clusters, and at least one
  product grid that is useful without JavaScript.
- When reviewing organic growth,
  materially improve at most one existing Search Console opportunity from
  current page/query evidence. Do not create more guide URLs while the current
  priority pages and first product cohort are still establishing crawl and
  index evidence. Any later new guide must be catalog-backed and editorially
  distinct, not a return to bundle permalinks or a quota-driven template batch.
- Presentation standard: guide pages should feel editorially finished, with
  polished intro copy, scannable sections, useful product ordering, visible
  FAQ answers, related guide links, and desktop/mobile visual QA before merge.
- Seasonal calendar: build pages 6–8 weeks ahead of gifting peaks
  (Christmas/white elephant season is the big one — prep starts October;
  also Father's/Mother's Day, Valentine's, graduation, Halloween).
- Search Console feedback loop once access is granted (see NEEDS).
- Indexation gate: do not publish the routine 3-5-page weekly batch while the
  sitemap reports zero indexed URLs, Google chooses a conflicting canonical,
  or representative guides remain discovered-but-not-indexed. Use that sprint
  for canonical, crawl, internal-link, and catalog-quality repair instead.

### Immediate SEO/GEO todo list

The actionable checklist lives in `docs/ops/SEO_GROWTH_TODO.md`. Treat it as
part of Phase 2 until the site has a meaningful crawl footprint.

Priority order:

1. Fix crawl-signal hygiene: canonical `www`, sitemap/robots consistency, raw
   server-rendered schema, and compressed share assets.
2. Recover stale indexed bundle URLs with permanent redirects into catalog
   searches or guide pages. Do not rebuild the old bundle product, but do not
   waste indexed long-tail demand on hard 404s.
3. Build a larger guide network from catalog reality: start with query/tag
   clusters that already have enough products, then expand toward weird
   combinatorial pages that publishers and retailers under-serve.
4. Add FAQ/editorial content to guide pages so AI search engines can cite the
   page as an answer source, not just a list of outbound products.
5. Improve price/revenue coverage as data becomes available so ranking can
   optimize for affiliate value, not just click volume.

## Phase 3 — Growth loops & revenue depth

- Existing Pinterest links support [measurement only](PINTEREST_STUDIO.md).
- **Shareability foundation shipped 2026-08-07**: campaign destinations can now
  use canonical `/gifts/<slug>` pages backed by Goose-owned UUIDs. `/random-gift`
  remains the discovery utility, old `?gift=<retailer-id>` links permanently
  redirect with attribution intact, and only gifts with reviewed substantive
  editorial copy are indexable. Expand the indexable set deliberately rather
  than turning the entire catalog into thin SEO pages.
- Creative acquisition experiments: maintain a backlog of low-cost tests that
  could bring qualified shoppers without waiting for Google, such as themed
  linkable "ridiculous find of the day" pages, embeddable
  mini-roundups, creator/blogger pitch lists, seasonal PR hooks, and catalog
  data stories. Prepare assets and tracking first; get approval only for the
  outward-facing post/send/spend.
- Email capture + weekly "dumbest gifts this week" newsletter
  once Cameron approves email collection and outbound content.
- Owned social distribution once Cameron approves channels: X/Twitter for
  daily ridiculous finds, TikTok/Reels/Shorts for vertical product roundups. Generate assets from the
  catalog, track tagged links, and avoid spammy posting or fake engagement.
- Conversion and retention loops: test homepage ranking, product-card copy,
  guide CTA placement, outbound-click instrumentation, saved/favorite concepts,
  and returning-visitor paths so traffic has more chances to become revenue.
- Revenue optimization: use attributable outbound clicks for now. Amazon
  earnings are manual-report-only in the current setup and Awin is not
  configured; see `docs/ops/AFFILIATE_DATA.md`.

See [marketing references](MARKETING.md) for current reporting.
The legitimate link-earning and referral-acquisition workflow lives in
`docs/ops/ACQUISITION.md`.

## Success metrics

- Catalog size & freshness; % searches with strong semantic hits.
- Organic sessions (Search Console), indexed pages.
- Non-search acquisition: qualified referral/social/Pinterest sessions,
  repeatable content assets prepared, and approved distribution experiments run.
- Conversion quality: guide/home/search outbound CTR, product click depth,
  source-attributed clicks, and returning-user engagement.
- Outbound affiliate CTR; clicks → revenue once reporting access exists.
- Marginal cost per visitor (should trend to ~zero after Phase 1).
