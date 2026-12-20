# Content admin API — runtime edits and queued admissions

`roadmap-lbbz1.32` provides authenticated read/status, versioned draft requests
and immediate presentation/collection edits in the existing Worker/D1.
There is no dashboard, new Worker/service, scheduler or second ingestion path.
Staff access uses the owner-approved path-only Access app. The existing `/admin` and
`/api/admin` routes remain retired.

## Explicit boundary

### On-demand additions, one shared pipeline

New exact-ASIN admissions and automatic care share the same saved preparation
code. Amazon collection, short-copy drafting/review and embedding preparation
run against a read-only canonical catalog view before claiming the catalog
writer. Only the prepared mutations enter the existing publication path. Saved
results resume without another supplier/model call. An exact source fingerprint
prevents a delayed preparation from overwriting a subsequently changed gift;
all catalog identities, including held products, remain part of deduplication.
Old started admissions/recoveries keep their original path and source binding.

Permanent-catalog publication reuses the genuine resolved receipt for unchanged
native-index history instead of downloading those old vectors again. Changed
vectors still receive exact provider readback, and the full inventory/owner
fence remains. Explicit native-history audits retain live readback by default.
Repeated source captures reuse the existing database change counter within one
process; product/private-state/history changes force a fresh capture. This is
not a cross-run snapshot or permission to skip changed-product verification.
Unchanged public projection rows copy directly from the verified prior revision
inside the database. Only differing rows use the normal insert batches. The full
target readback and receipt checks remain; a lost copy acknowledgement resumes
from the actual saved rows without copying them twice.

An authenticated admission wakes the existing coordinator immediately; it does
not wait for the daily schedule or build/deploy the application. Its
`prepare-admin` job runs outside `catalog-production`: it looks up explicit
requests, prepares the exact product and saves the original expiring evidence.
It cannot publish. Only the existing catalog writer commits the saved product,
with a fresh identity check against the current catalog. An active publisher
can still delay that commit, not the Amazon or copy work.

`CONTENT_ADMIN_DISPATCH_ENABLED=true` uses the approved repo-only GitHub
credential. Migration0021 must be verified before deploying that setting;
neither it nor `GITHUB_CATALOG_DISPATCH_TOKEN` is provisioned by app deployment.
The owner-approved Actions-write/Metadata-read token for this repository was
created November 12 and saved encrypted as that Cloudflare secret; it expires
December 12, 2026. The adapter can only dispatch `catalog-manual.yml` on `main`
in `admin` mode, after authenticated, same-origin, idempotent admission storage.
It cannot send caller-chosen workflow/ref/ASIN inputs. A durable dispatch claim
prevents duplicate POSTs after retries or lost acknowledgements. Its private
status is distinct from product publication; rejected/unknown dispatch leaves
the original admission queued; check its recorded workflow before manually waking
`admin` again. Provider responses
and credentials are never stored in the request or dispatch record. A dispatch
ACK is not product publication. GET the request to distinguish dispatch from
accepted catalog application; retain a real end-to-end admission measurement.
The current GitHub dispatch API's numeric workflow-run ID is retained when
acknowledged, so status can identify the real run rather than infer it from a
timestamp. A malformed/lost response remains unknown and is not redispatched.

`prepareCatalogProducts` is the shared preparation entry point. It restores
exact staff IDs with an indexed product lookup, including held products. Only
open-ended discovery reads the full gift pool for comparison, and short-copy
generation does not read the optional article library. Preparation restores
saved provider evidence and exact prepared phases before initializing a model
client; retrying a prepared phase does not collect or generate again. It owns
no writer, global pending pointer, or publication. The existing routine driver
calls it before writer acquisition, then applies its version-fenced mutations.
When every phase is already prepared, applying the saved result no longer
requires resolving Amazon/OpenAI credentials again; Cloudflare access remains
necessary for the actual commit and readback.

The short commit uses the same batched exact reads and atomic receipts as daily
care; it does not refresh unrelated products or build the app. Optional derived
search indexing no longer waits for visibility after a genuine provider ACK.
The accepted listing is keyword-searchable while that coverage catches up using
the existing metadata resolver, without another model call or publication.
This is not a second catalog or permission to skip source/native-history checks.
Publication remains serialized with the one catalog writer; a busy writer can
still queue a prepared addition. Measure real end-to-end latency separately
from local request-count improvements.

Article policy is unchanged: ordinary discovery/admission creates a product page
with factual short copy. `--long-editorial` is an explicitly requested optional
mode, not a ranking, commission or traffic threshold; generated articles still
need editorial approval. An article is not required for listing or indexing.

Admissions return HTTP202, `state: awaiting_application`,
`publication: queued_for_existing_coordinator`. Saving an admission
does **not** call Amazon/OpenAI. The existing serialized coordinator consumes
up to ten explicit staff requests through on-demand workflow mode `admin`; the
completed morning/evening run can consume already prepared requests. There is no
new clock. A durable preparation binds each explicit ASIN and request; retries
reuse private receipts, never a new observation time. Existing
identities (including held records) settle without refetching. Accepted runs
report `catalog_identity_recorded` or `not_admitted`, not a promise that every
requested gift is publicly listed. Request GET exposes that saved result.
An empty `admin` wake does nothing. A request for an already published gift
settles without touching unrelated care. A new gift waits for the existing
publisher to clear. An expired preparation is not refreshed implicitly; review
the request and make a fresh staff request if the product is still wanted.

Factual copy, editorial visibility, collection ordering, active-show selection
and restore use the shared
runtime revision service when enabled: HTTP200 and `application.state:applied`
mean the actual version/head transaction committed, visible within five seconds
without a Worker deploy. GET distinguishes `published` data from
the latest `request`. Do not describe a saved draft as an accepted catalog or
claim live job progress that this API has not observed. Copy/visibility edits
are cumulative, append-only presentation revisions over the accepted catalog;
they do not rewrite supplier observations, identities, licensed content or native
vectors. One projection feeds cards, detail, search, guides, Random, shows and
sitemaps. Unlisting preserves the product URL as a held page. Relisting cannot
override underlying stock/rights holds. Contradictory old semantic vectors are
excluded; correct keyword results remain available without a model call.

The [runtime catalog](RUNTIME_CATALOG.md) publishes data independently of app
builds. The fixed workflow dispatch only wakes the existing coordinator; it is
not a direct product-table writer. Path-only staff authentication and immediate runtime edits were
live-verified for `.32`; the first real queued-admission proof is tracked in `.34`.

## Add an exact product without a full refresh

1. POST `/admissions` once per owner-selected ASIN. Retain the request ID.
2. The response includes its fixed-workflow dispatch status and acknowledged run
   ID when available. It starts on demand. Unknown/rejected dispatch keeps the
   request; inspect the existing run before any manual continuation. Pending care
   retains its original identity and is never resumed by a new staff request.
3. The same normal admission pipeline fetches only the claimed ASINs, deduplicates
   against all identities, reviews factual short copy and saves embeddings once.
   It does not run discovery, refresh the rest of the catalog, or build/deploy the
   application. Ordinary admission quality/availability checks still apply.
4. Read the request result and independently verify the accepted catalog receipt,
   public product and hosted successor. Queued is not published, and an identity
   recorded as held is not a publicly purchasable gift.
5. PUT its public ID into a show collection. The usual runtime collection service
   supplies the same product page, photo, copy and affiliate link everywhere.

This is the standard route for one-offs, not a special filming hook in daily
care. There is no preview-only product endpoint or parallel product database.

### Change a product photo

Open [Product photos](https://stupid.gifts/api/content-admin/photos) with the
existing staff sign-in and enter the gift-page URL or slug. Upload a JPEG, PNG,
or WebP up to 2 MB that you own or have permission to host. Do not upload
retailer gallery images based on a retailer URL or screenshot alone. Choose
**Restore catalog photo** to remove the override.

The edit uses the same versioned product record as copy and visibility. A
single private R2 bucket (`stupid-gifts-product-media`) holds the image bytes;
only a currently attached photo on a public gift is served by the Worker.
Unassigned and previous versions remain private. Allow five seconds for a
change to appear in a fresh page; an already loaded or cached image can linger
in a visitor's browser. Refreshes preserve the edit, but it cannot unhold a
gift or renew supplier rights. No application deploy, supplier calls, search
reindex, or product re-enrichment is needed to change or undo the photo.
Accepted products enter ordinary stock/photo refresh and native/serving index
delivery. Do not reuse expired preview imagery or extend its old observation.

For an owner-requested photo repair, the same workflow accepts `mode=photos`
and `photo_asins` (up to ten exact existing public ASINs). The immutable run key
includes that cohort. It uses the ordinary photo-only refresh, with no discovery,
copy, article or embedding generation and no homepage edit. Other pending work
must finish first; retries keep the saved IDs and observations. Omitting the
field leaves scheduled due-photo selection unchanged.

## Authentication and rollout

Before enabling, review/apply migrations0018/0019 through the runtime bootstrap
against the intended database. Configure a path-scoped Cloudflare Access app
for `stupid.gifts/api/content-admin/*` and a small staff allow policy. Keep the
public website outside that policy. Confirm the Access app and staff identities
with the owner; do not reuse another app's audience or change account settings
merely to run local tests.

The reviewed serving package must explicitly retain these nonsecret bindings:

- `CONTENT_ADMIN_ENABLED=true`
- `CONTENT_ADMIN_TEAM_DOMAIN=https://<team>.cloudflareaccess.com`
- `CONTENT_ADMIN_AUD=<that application's 64-character audience>`
- `CONTENT_ADMIN_STAFF_EMAILS=<comma-separated approved staff emails>`
- `CONTENT_ADMIN_SERVICE_CLIENT_ID=<optional approved Access client ID; never the secret>`

Missing/invalid configuration denies access. The app publisher loads the reviewed
nonsecret `scripts/catalog/content-admin-settings.mjs` and verifies every setting
on the uploaded version. It names the owner-approved Access audience,
`cam@37.technology`, and, when enabled, the approved service client ID.
It does not provision credentials or change Access policies.
The Free Access app is `6a8715bd-84b8-4ecb-87d0-3ec807731d6a`, team
`37-technology`, six-hour sessions, HTTP-only path-scoped cookie, one email-only
allow policy. Public routes remain outside Access.

The Worker validates Access's signed RS256 JWT, fixed issuer/audience, expiry
and allowed staff email, and audits its signed subject. For CLI operations, a
separate Service Auth policy on this same application can include one exact
service token. The Worker matches its signed client identity against the
approved ID and audits that identity separately. It never trusts raw credential
or identity headers. Human browser sign-in is unchanged. It uses `jose`, as in
[Cloudflare's JWT validation example](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/).
Direct JWT verification is necessary here because
[Static Assets do not forward `ctx.access`](https://developers.cloudflare.com/workers/configuration/cloudflare-access/).
Public signing keys are cached; no token is stored or logged. All responses are
private/no-store/noindex, no CORS is enabled, and writes require exact same-origin
`Origin`, an idempotency key, and JSON (multipart for photo uploads). Request-body bounds are technical input
bounds, not visitor/spending cutoffs.

For local machine requests use `contentAdminFetch('/status')` from
`scripts/ops/content-admin-client.mjs`. The helper reads the Access client
pair from macOS Keychain (`goose.gifts.CONTENT_ADMIN_ACCESS`, account
`goose.gifts`) and never follows redirects. Writes use the usual method, body,
revision and idempotency key. The service credential can only reach this
application; it cannot manage Cloudflare or deploy anything. To revoke it,
disable/remove the specific token and its Service Auth policy in Cloudflare.
Do not change the existing staff allow policy.

## Routes

All paths below are relative to `/api/content-admin`.

| Method | Path | Effect |
| --- | --- | --- |
| GET | `/status` | Compiled live identity, bounded D1 owner/build/refresh observations and recent requests |
| GET | `/requests` or `/requests/<id>` | Latest50 private requests or one exact request |
| POST | `/admissions` | Queue one exact ASIN, normally from Amazon or explicitly from reviewed staff evidence |
| GET / PUT | `/products/<publicId>` | Read/apply factual title/description/editorial visibility |
| GET / PUT | `/collections/homepage` | Read or apply a [homepage edition](HOMEPAGE_EDITOR.md) with four weekly favorites and 20 daily picks |
| GET / PUT | `/collections/<name>` | Read/apply an ordered ID-only show collection, at most24 public products |
| POST | `/collections/<name>/restore` | Append an earlier saved payload as a new revision; retain all versions |
| GET / PUT | `/active-show` | Read/apply a named saved show choice |
| GET | `/campaigns` | Hash-verified saved website campaign observations, freshness and manual join/content actions |
| GET | `/campaigns/catalog` | Listed retailer IDs and slugs for private offline export matching |

Every write uses this envelope (example: PUT `/products/<publicId>`):

```json
{
  "catalogRevision": "<revision returned by status>",
  "expectedRevision": 0,
  "reason": "Owner reviewed the complete factual name",
  "payload": {"title": "A complete factual product name"}
}
```

Send `Origin: https://stupid.gifts`, `Content-Type: application/json`, a stable
16–100-character `Idempotency-Key` (letters/numbers/underscore/hyphen), and the
authenticated Access token through the approved client. Do not put the token in
a URL, Git, shell history or a report. An actual CLI must obtain its own staff
Access session; no credentials are created by this implementation.

Other payloads:

- Admission: `{"asin":"B012345678"}`. Only new exact IDs; an existing held
  product is not a new admission. The normal admission path still owns family
  deduplication, factual supplier evidence, copy and saved embeddings.
- Product: any nonempty combination of `title`, `description`, and
  `visibility: "listed" | "unlisted"`. A reason is required. No price, stock,
  licensed-image expiry, identity/slug, affiliate tag or vector edits. A listed
  intent cannot override retailer stock/rights. Original fields/history stay intact.
- Show collection: `{"ids":["<publicId>","<publicId>"]}`.
- Active show: `{"name":"billy-ray"}`. Must be a saved or compiled collection.
- Restore: `{"revision":1}` with the current `expectedRevision` in the envelope.

For `PUT /collections/homepage`, use this shape for `payload`. Replace the
example date with the Pacific edition day and the 24 placeholders with distinct
eligible product IDs. Older editions with six anchors and 18 rotation picks
remain readable and retain their original layout.

```json
{
  "edition": {
    "schemaVersion": 1,
    "day": "2026-12-20",
    "anchors": ["p01", "p02", "p03", "p04"],
    "rotation": [
      "p05", "p06", "p07", "p08", "p09", "p10", "p11", "p12", "p13", "p14",
      "p15", "p16", "p17", "p18", "p19", "p20", "p21", "p22", "p23", "p24"
    ]
  }
}
```

Revision0 means no prior request for that resource, not an unseen empty public
catalog. GET returns published and requested values separately. A changed
catalog or stale request revision returns409; refetch/review rather than silently
overwriting. Exact idempotent retries return the original record, even after a
later catalog update. A reused key with different input/actor returns409.
Append-only rows are the small actor/reason audit and rollback history. A
conditional atomic INSERT and unique resource/revision guard races; a lost
acknowledgement is settled by exact readback, not by starting another job.

## When Amazon's API cannot return a gift

Use **the same POST /admissions**, not a second publisher. Only do this after
checking the exact US variant is in stock, writing and reviewing original short
copy (6–35 words, at most 220 characters), and confirming permission to host
the image indefinitely. Record its source (URL or attachment reference) and
permission (who granted it, when and where) in the private request.
An API omission alone proves neither availability nor permission.

Send multipart form data with two fields: `image` (JPEG, PNG or WebP, max
2 MiB) and `request` (the normal JSON envelope as text). Example with the
existing authenticated client; supply the actual observation time, not the
time of a retry. Let fetch set the multipart boundary.

```js
const form = new FormData();
form.set('image', imageFile);
form.set('request', JSON.stringify({
  catalogRevision, expectedRevision, reason: 'Reviewed exact variant, copy and photo',
  payload: { asin, manual: {
    listingUrl: 'https://www.amazon.com/dp/' + asin,
    inStockAt, // UTC ISO time, within the last 24 hours on first submission
    title, description, photoSource, photoPermission
  }}
}));
await contentAdminFetch('/admissions', {
  method: 'POST', headers: {'Idempotency-Key': requestId}, body: form
});
```

- Start at revision 0. Retry identical input with the same key. If a prior
  lookup settled without a listing, use its revision and a new key on a later
  Pacific day; the coordinator reserves one preparation per ASIN/day. Never
  re-admit an existing or held ID.
- The staff request is the evidence, not an Amazon receipt. It supplies the
  approved facts and licensed base photo. Only the normal embedding is
  generated. Check request status and the live page after publication. No
  special homepage slot, price or commission is inferred.
- Daily checks can still observe a stockout or return to stock. If the API
  omits this item, keep the last state and flag it for manual review in run
  items. Recheck the listing directly when stale. Use normal product visibility
  to unlist/restore, and the photo editor to replace a photo. Neither overrides
  a retailer hold.

## Status and evidence

`live_awaiting_bookkeeping` means this actual serving Worker's identity matches
the pending D1 release/intent; it is not another deployment request. Otherwise
pending work is `pending_not_confirmed_live`. `lastRefresh` is a completed D1
run observation, **not** proof of hosted successor acceptance. Staff status reads
the exact saved R2 pending intent and hash-bound successor control; it labels
these observations separately from D1 and public serving state. A failed read
is `unknown`. Campaign reports read only the two named saved website feed/review
files, never the unrelated research account or an enrollment API. Stale facts
remain visible as stale, with no invented commission preference or join action.
Missing data returns `manualActions:null`, not zero. The API cannot start a publisher.

Local tests use signed synthetic Access JWTs, SQLite, and mocked public signing
keys. They cover forged/expired/wrong-audience/unauthorized tokens, CSRF,
idempotency, stale revisions, concurrent edits, lost INSERT ACK, held-ASIN dedup,
text/visibility drafts, collection save/order/activate/restore and the real
already-serving/pending-bookkeeping shape. They are not live Access, migration,
provider, job-execution or publication acceptance.
