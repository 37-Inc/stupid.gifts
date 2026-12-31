# Stupid Gifts — Foundational search-demand telemetry

**Live and verified November 5, 2026**, following owner approval and PR351 merge.
Acceptance: [deployment and ingestion evidence](evidence/2026-11-05-search-demand-accepted.json). Bead:
**Measure settled search demand and unmet topics** (`roadmap-lbbz1.18`).

## What it measures

- A normalized topic once current results have settled for 1.5 seconds, or sooner after explicit Search/Enter or a result click. Intermediate edits, aborted/stale responses, Clear and unmount cancel pending observations.
- Pressing Enter within five seconds of the same automatic search reuses its pending or completed request. It records the explicit submission once. Edits, history navigation, errors and product expiry invalidate reuse.
- Results actually shown (0–36), unavailable searches separately, and the first result selected/its one-based position. Repeated submits do not inflate a search; retries of unavailable searches are new attempts. A later click updates the same record, including when network deliveries arrive out of order.
- A random **per-search** nonce provides idempotency, not a visitor identity. We keep no IP, user/session ID, keystroke trail, product copy, separate recipient fields, full URL, referrer or cookies. The browser request omits credentials and referrer. No topics enter GA4/PostHog; their existing count-only contract is unchanged.
- A normalized topic is the search phrase itself, lowercased/space-normalized, **not an AI category label**. It can still contain personal details our filter misses; this is first-party free-text collection with the limitations below, not guaranteed anonymization.
- Obvious emails, URLs, phone-like input and oversized/freeform topics are suppressed on both sides. Filtering cannot guarantee removal of all personal details. DNT/GPC disables collection; QA attribution, localhost, Preview and illustrative fixtures do not collect.

## Storage and reporting

- One small D1 `search_demand` table, separate from catalog identities/history and publication fencing. One idempotent upsert per settled search; at most one subsequent selection update. No model, vector or supplier calls and no new service/scheduler.
- Observations expire from reports after 30 days. Indexed deletion runs with each subsequent ingestion. With no traffic, expired physical rows can remain until the next ingestion; this is not a strict wall-clock deletion guarantee. Reports always exclude them. Original expiry/day cannot be renewed by selection/retry.
- Operator-only aggregate report (UTC days, no public read endpoint):

  ```sh
  CLOUDFLARE_ACCOUNT_ID=7f05a1dcb6e16f9c239564a0293bbe74 npm run searches:report -- --days 7
  # Isolated cf fixture database in .cloudflare/state only
  npm run searches:report -- --days 7 --local
  ```

- Report columns: completed/unavailable searches, zero/sparse (1–3) counts/rates, average shown, searches with a selection, selection rate among searches with results, average selected position and latest UTC day. Top 50 topics by observed volume. `--days` accepts 1–30; this command is SELECT-only.
- Use the repository Node version and project-local cf. Remote reports use the
  production D1 ID and the operator's cf login. Local reports use `cf d1 raw`
  with `--local --persist-to .cloudflare/state` and fixture ID
  `00000000-0000-4000-8000-000000000001`. Initialize a synthetic search_demand
  fixture there first. Local reporting never falls back to production.
- These are interactions, not unique people or proven purchases. Many results can still be poor; no selection does not prove dissatisfaction. Bots can submit observations too. An empty report means no collected observations, not no visitors/searches. Compare provider count-only events for coverage, accounting for settlement/opt-outs/suppression.
- Use frequent zero/sparse/no-selection topics to prioritize a human review of results, then propose discovery through normal quality/dedup/admission-before-enrichment. No automatic ranking changes or backfill in this foundation.

## Reliability and release

- This is an independent best-effort same-origin POST. Search never awaits its network or D1 work. Missing migration, unavailable storage, timeout and blocked browser APIs do not change results or native link navigation. No visitor quota/spending gate or new model call.
- Same-origin JSON only, strict allowlisted payload, 1 KiB transport bound, bounded optional-request timeouts, parameterized SQL and no query/provider-error logging. These protect telemetry transport, not public search availability. No CORS export or public topic read API.
- Rollout complete: the remote pending-migration list contained **only `0017_search_demand.sql`**; normal D1 migration application and independent table/history readback passed. The code-only serving release preserved the actual accepted catalog, original D1 receipt, resolved build, idle owner and successor. Do not replay the completed migration, helper, upload, activation or provider phases.
- Verify one clearly labeled synthetic search directly against an isolated local DB first. After production approval, verify a permitted observation and report readback, then check opt-out/QA emits nothing and search still works with telemetry unavailable. Ordinary QA (`utm_medium=qa`) intentionally produces no record; do not pretend a QA search proves ingestion. Use no real private recipient text.
- Rollback is code-only: previous serving code ignores this additive table; catalog and indexes are unchanged. Do not delete catalog/history or reset publication receipts to disable optional telemetry.

## Offline relevance check

Run the [Worker replay](../../tests/catalog-hybrid-ranking.test.mjs) with the
repository Node version and installed dependencies.

```sh
node --import tsx --test --test-name-pattern='offline relevance' tests/catalog-hybrid-ranking.test.mjs
```

The fixed catalog and queries are invented. Aggregate demand motivated
including sparse and empty lists alongside fuller results. The mix gives each
case equal weight. The Worker runs keyword search alone, then combines it
with hand-picked semantic neighbors using [offline bindings](../../tests/helpers/derived-search-fixture.mjs).
This tests how the ranker handles those candidates. Live retrieval quality
and vector size are outside the comparison.

| Synthetic replay | Useful first | Useful within five | Useful cards among first five shown | Empty |
| --- | ---: | ---: | ---: | ---: |
| Original keyword | 7/10 | 8/10 | 12/26 | 2/12 |
| Original with simulated neighbors | 8/10 | 9/10 | 15/33 | 1/12 |
| Revised keyword | 10/10 | 10/10 | 14/28 | 1/12 |
| Revised with simulated neighbors | 10/10 | 10/10 | 16/34 | 1/12 |

The first three columns cover cases with a suitable gift in stock. Count
only displayed slots, up to five per case. The empty rate uses all twelve
completed searches, including the two without suitable stock. An unavailable
response fails the replay separately.

The original keyword search missed “necktie” entirely. For “cat tumbler”
the kitten travel cup came sixth behind five cat accessories even as the
strongest simulated neighbor. Both now rank first. Query expansion considers
a small set of related terms. A cat and a kitten cover the same requested
concept. Complete literal matches outrank related matches, which outrank
partial coverage. Keep each concept's weight once. The deployed catalog and
fallback database both use the same query vocabulary.

Treat these examples as regression tests. They informed the vocabulary and
cannot predict overall lift. “Golf umbrella” still returns other golf gifts
when the catalog has no umbrella. Check the actual stock behind apparent
successes and review other related words before expanding the vocabulary.

Aggregate demand shows both empty searches and selections beyond the
first five. A single example changes the fixture's empty rate substantially,
and a late selection alone cannot establish that earlier gifts were
irrelevant. Compare future runs on the same cases and review the private
aggregates separately.

## Recipient fit and wording

An explicit child age or intended young recipient changes both retrieval and
ranking. With an interest, the keyword lookup uses the interest alone. Age-only
requests use audience terms. Both keyword and semantic candidates go through
the same check for conflicting birthdays, age ranges and adult themes in the
public copy. This improves relevance but cannot establish product safety or
age suitability. A price or a child giving a gift to an adult should not
trigger the filter.

Literal wording, common plurals and related hobby terms share a concept.
When an entire word is missing, the snapshot index can also recognize a fan
nickname formed from a surname if a full name and media context appear in
the listing. This last fallback is specific to the in-memory public index.
No vector rebuild or new model call is required.

Run the recipient and vocabulary fixtures alongside the original replay with
`node --import tsx --test tests/catalog-search-*.test.mjs tests/catalog-hybrid-ranking.test.mjs`.
Check both the first few cards and the empty results. Filling an absent
interest with otherwise unrelated gifts for the right age masks a gap.

## Verification

- `npm run test:search-demand` covers normalization, strict schema, settlement/edit/submit/click cancellation, opt-out, dependency/transport failures, SQLite migration/upsert/idempotence, original retention, report math and slow bodies.
- Existing search, analytics and Worker regression suites cover preserved browsing/provider contracts and production-only endpoint dispatch. Both strict typechecks, lint and explicit-context static build/release verification are required before merge. A local fixture build is not production ingestion evidence.
