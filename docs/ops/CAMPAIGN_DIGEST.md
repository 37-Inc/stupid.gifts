# Stupid Gifts — Manual campaign digest

Optional work inside the existing morning Codex task, not a new service,
timer, enrollment bot or catalog-publication prerequisite. Evening care stays
photo-only. No command in this integration joins a campaign.

## Shared product and ranking contract

- `lib/catalog/presentation.ts` resolves the existing public `description` for
  cards, details, metadata, guides, keyword search and new embedding inputs.
  `content/catalog-presentation.json` contains only exact-input-bound legacy
  corrections, replacing old card-note and homepage-copy overrides. November5:
  all3,355 public products covered;2,319 descriptions reused directly and1,036
  correction records. IDs, slugs, imagery, articles, holds, sealed snapshots
  and native history are unchanged.
- New embeddings use title plus that description. Saved legacy vectors keep
  their original recipe/identity; changed cohorts use the versioned v2 projection
  through normal delivery. Known contradictory old vectors are not served, but
  remain retained; correct keyword content does not wait for re-embedding.
- Search retrieves lexical and ANN candidates before truncation, fuses ranks,
  protects exact matches, then orders comparable relevance by reviewed appeal
  and descending reviewed commission priority. Verified design groups spread
  repeats without deleting variants. No category quotas, legacy quality-score
  boosts, per-query generation or new public-search budgets.
- Missing appeal is neutral. Commission preference expires even on cache hits.
  Rates/account details stay private. The homepage editor has an additional
  reviewed-campaign candidate lane, not reserved promotional slots.

## Existing morning task

Use the accepted operator and runbook's scrubbed Node prefix, before preparing
a NEW run. Never change a prepared/active run's source or captured config.

1. `npm run catalog:campaigns -- status`. Reuse complete saved Creator Research
   inventory as **leads**, bypassing its video/sales/payback calculator and
   qualified-only pool. `research <export.json>` accepts its complete
   `CampaignInventoryEntry[]` export and retains every valid exact ASIN. Each lead
   includes `publicAsins` and `discoveryAsins`; the latter are nonpublic leads,
   not guaranteed new identities. Normal admission still deduplicates against
   held/private products and verified families. No outside lead is silently
   admitted or sent as an enrollment action.
   Card-only, full and other-account observations never become website proof.
   No runtime connection to research SQLite or credentials is introduced.
2. Verify promising leads read-only in Chrome37's parent store
   `rileyehrlic0b-20`, tracking ID `goose-gifts-37-20`. Never switch the separate
   Creator Product Research profile's account. `import <feed.json>` saves the
   normalized schema1 website facts defined in `lib/catalog/campaigns.ts`:
   actual observation/expiry and campaign dates, exact ASIN and safe detail URL,
   bonus/effective rate, enrollment and requirements evidence. Copy/accept-action
   URLs are not safe detail links. Do not renew observations without readback.
3. Review a small cohort's current title, description and photos. Save specific
   appeal or verified same-design judgments with `review '<JSON>'`, schema:

   ```json
   {"schemaVersion":1,"reviews":{"ASIN":{"title":"exact current title","description":"exact current description","appeal":"standout","reason":"specific gag-fit reason","reviewedAt":"UTC ISO"}}}
   ```

   Appeal:standout/giftable/ordinary/unreviewed; optional `variantGroup` identifies
   a genuinely verified same-design family, never title/category similarity.
   Changed products do not inherit another object's review.
4. `digest` previews actionable manual joins and known unmet content-link
   obligations for already-joined public products. `digest --send` sends new/changed groups
   via existing OpenClaw to marketing `C0AGRSTBP5H`: products, advertised bonus,
   account, deadline and manual detail link. Unchanged notices deduplicate.
   `test-notification` is a one-time configuration test, not daily work.
5. Continue homepage editorial and normal `catalog:care`. Preparation pins
   optional merchandising in the normal publication config. Appeal/commission
   metadata needs no supplier batch, catalog rewrite or product embedding.

Drafts, source handoffs, facts and notification receipts stay private in
`daily-catalog-care/campaigns`. Import retains content-hashed history. Never
commit provider exports. Initial reviewed appeal records live in
`content/catalog-merchandising.json`; ordinary/unreviewed products stay public.

After hosted cutover, the same schema1 website feed can be supplied as the
optional Production Actions secret `STUPID_GIFTS_WEBSITE_CAMPAIGNS`. This holds
private observations, not a new credential. The sole coordinator merges it into
the existing versioned R2 inputs only before a new intent. Pending runs keep
their original input version; shadow is read-only. Other campaigns and newer
content submissions are preserved. Invalid/missing metadata stays neutral and
never blocks catalog care. Update this protected input after a manually verified
join/content submission; never commit raw provider exports or rates to Git.

Only current offered/joinable/website-eligible campaigns for actual admitted,
reviewed gag gifts notify. Outside-catalog products are discovery leads, not an
extra-batch authorization. Cameron joins manually. Verify accepted participation
afterward, including rate, seller, funding, dates and
content-link obligations. Accepted campaigns full to newcomers can still qualify.
Notification or a Slack acknowledgement is not enrollment evidence.

### Website reconciliation (no Amazon automation)

This feed is for **Affiliate+ sales bonuses**, not Sponsored Products for
Creators (eligible clicks). The December 2026 click-program notice removes
individual opt-in there, not Affiliate+ acceptance. Never convert a click
offer to a percentage or infer enrollment across tabs.

[Amazon US creator guide, pp. 11 and 16](https://m.media-amazon.com/images/G/01/Associates/Marketing/CreatorConnections/Amazon_Creator_Connections_Getting_Started_Guide._CB787389053_.pdf#page=16):
the tagged **outbound** link matters; sending the brand our **page URL** is
normally optional. Check the brief for special commitments and disclosures.
Only record `required` for an actual obligation, not an empty URL field.

Once a week, use the latest **Active** Affiliate+ download for the website
parent above. Reuse a Research download only when its account and original
export time are confirmed. Otherwise ask for a fresh Active file. Keep exports
and CLI output private. Add `--available available.zip` only for discovery;
omitted means unchecked. Neither a different account nor a sales report
proves eligibility. Actual earnings are reporting only, never a ranking input.

```sh
npm run --silent catalog:campaigns:check -- --feed website-feed.json --active active.zip
```

The default catalog is the protected GET `/campaigns/catalog` (public IDs in
the form of retailer ASIN and slug). For a fully offline check add
`--catalog listed.json` containing `[{ "id": "B000000001", "slug": "desk-potato" }]`.
Requires Python 3 for standard ZIP/CSV reading. Use the latest full private
feed, including saved but not yet imported observations. Bare and prefixed
Amazon campaign IDs match, never across ASINs. Absence from an export does
not mean withdrawal. An export can predate a join, even when downloaded
again. Keep later dated campaign-page evidence. Never ask for another join
or submission just because an export is missing a row.

Read `savedEnrollment` and `savedContent` separately from ranking blockers.
`not_in_active_export` and `check_offer` concern this snapshot only.
With a review, `proposed_refresh` means the proposed row passes ranking
checks, not that it has been imported or served. A newer direct campaign
observation can use the regular reviewed website feed without waiting for
another export. Verify seller, terms and funding before awarding a preference.

No extension needed. **Disconnect computer use before manual
edits**. Stop on account mismatch, uncertainty or challenges. Save explicit
join/submission proof with original timestamps in the private feed as below.

To refresh already accepted rows without rechecking unchanged, still-valid
terms each week, supply `--review review.json`. This is an explicit private
attestation, not a scraper. Example (replace all placeholders):

```json
{
  "scope": {"storeId":"rileyehrlic0b-20","trackingId":"goose-gifts-37-20","marketplace":"www.amazon.com"},
  "activeSha256":"digest printed by the check", "activeAt":"2026-12-09T16:00:00.000Z",
  "products":[{"campaignId":"amzn1.campaign.EXAMPLE","asin":"B000000001",
    "reviewedAt":"2026-12-09T15:00:00.000Z","validUntil":"2026-12-10T10:00:00.000Z",
    "websiteEligible":true,"sellerQualified":true,"requirementsReviewed":true,"linkRequired":false,
    "verifiedBonusRate":0.20,"evidence":"private-review.json#exact-seller-and-terms"}]
}
```

Use the original Active export time, never today's clock for an old file.
After checking the brief, `linkRequired:false` records `not_required` for a
missing or unknown link state. It never replaces an existing submission or
explicit obligation. Correct a mistaken historical obligation separately,
with dated evidence. If required, verify a real submission.
Retain each review and its supporting evidence. Only carry proof to a
defensible deadline for this seller, SKU and terms. If unknown, omit the row.
New matching Active evidence must confirm rate, dates and remaining budget.
The internal ranking tie-break expires at the earliest of that review deadline,
campaign end or ten days from the original Active export. The extra three
days allow the weekly check and normal publication to finish. This does not
extend any product data or photo lifetime. Never redate a copied file.
The tool cannot establish seller identity or payment from CSV.
The preview flags missing or conflicting Active matches for review even
while a saved preference is current. It proposes updates only, not withdrawals:
on adverse evidence record a fresh disqualification through the regular
reviewed feed instead.

Review the result before using `--delta` to emit just the validated updates.
Use only after compatible readers ship and **all previous staged rows have
been imported**, since a new secret replaces the pending input. Never pipe
an empty or failed result to the secret setter. Preserve the full local ledger.
Verify adoption on the next new intent; no forced supplier or catalog run.

For a **ranking estimate**, use `"matchedSeller":"actual storefront name"`
in the review instead of `sellerQualified` and `verifiedBonusRate`. Check the current featured
seller against the campaign brand or an individually reviewed alias; save
the basis privately. No fuzzy matches. Leave ambiguous sellers neutral. An accepted exact product, current funding, reviewed terms,
and positive advertised bonus are still required. Confirm the website channel
or retain the matching submitted website URL when channel eligibility is
unknown. Explicit exclusions and outstanding obligations always block.
Limit estimates to ten days from **both** observations (campaign and seller),
or any earlier deadline. This applies to direct reviews too. A future offer
can be staged but needs a catalog compilation during its active window.

Staff GET `/campaigns` shows saved blockers, `rankingRate` and matched seller
separately from live `verifiedPreferences` (legacy name: active ordinal and
expiry, not a payout guarantee). Use the verified total or verified bonus
when known; otherwise only a reviewed match can use the advertised bonus.
Never stack. Neither a preference nor a placement proves earnings.

### Content requirement facts

Schema1 feeds may record a per-product `content` object:

```json
{"state":"submitted","url":"https://stupid.gifts/gifts/exact-product-slug","observedAt":"2026-11-06T12:00:00.000Z","evidence":"retained-submission-reference"}
```

States are `unknown`, `not_required`, `required` and `submitted`. `not_required`
needs retained requirements evidence and a null URL; `submitted` needs retained
submission evidence and the exact canonical product URL. `required` produces a
manual content-link action after accepted participation; the operator never
submits a URL or joins a campaign. Keep its actual independent `observedAt`;
recording a later submission must not renew the older campaign observation or
expiry. Current participation/eligibility must still
qualify independently, so content submission alone earns no boost.

Historical feeds without this field remain readable. Missing/unknown fulfillment
is neutral for commission and appears in `status` as `contentReviewRequired`.
Do not infer fulfillment from a legacy `requirementsReviewed` flag alone.
Join and content-link notices deduplicate separately; satisfying a requirement
removes its action, while unchanged reruns do not resend.

Slack failure falls back to this thread and never blocks site care. An uncertain
delivery retains its intent; inspect Slack history for the printed digest ID
before resolving, never blindly resend. Missing/stale facts remove monetary
preference, not listings. An unavailable optional compiler reuses bound
nonmonetary metadata or neutral defaults, stripping commission preference.

## Scope and evidence

Chrome37 readback on November5 confirmed the correct parent store and Creator
Connections access. A live gag-gift offer was inspected; its four ASINs do not
overlap the accepted catalog, so it remains a private lead, not a join
notification or active boost. Provider-specific rates/terms remain in protected
evidence, not public artifacts. No campaign was joined by this work. Enrollment
and actual bonus earnings remain distinct owner/provider follow-up.

Monday's existing discovery caps admissions before generation. The deeper
collect→agent-shortlist→enrich internal split and automated research export
remain follow-ups, not claims made by this release. No cadence expansion,
new provider plan or wholesale enrichment is introduced.

PR350/353 are merged and production-verified; see
`evidence/2026-11-05-catalog-quality-accepted.json`. The existing morning task is
updated and ACTIVE. One configuration-test Slack message was delivered and
independently read back; this is transport evidence, not an actual enrollment
request or campaign-participation proof. No actionable current-catalog offer
was invented merely to demonstrate a notification. The remaining export/pilot
and deeper shortlist stage have separate Beads, not hidden publication gates.
