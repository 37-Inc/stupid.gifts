# Stupid Gifts — Manual campaign digest

## Shared product and ranking contract

The storefront uses `lib/catalog/presentation.ts` and reviewed merchandising
inputs. Rates, private observations, provider exports and notification receipts
stay out of Git. Missing appeal is neutral. Expired preferences cannot promote
items. A campaign lead does not establish eligibility or enrollment.

## Existing morning task

Read the private operator guide at
`~/stupid-gifts/shared/docs/ops/CAMPAIGN_DIGEST.md` before campaign work.
It holds the current source, account, limits, evidence rules and notification
instructions. If unavailable, skip optional campaign work and report the gap.
Keep independent catalog care running under its existing runbook. Never
change the inputs of a prepared or active run or add a second scheduler.

Use the accepted operator and the [runbook](RUNBOOK.md) environment before a
new run. `npm run catalog:campaigns -- status` reports local status. Treat
research exports as leads only. Review current website facts, exact product
identity, observation dates and expiry before any import. `digest` previews
manual decisions. This integration does not join or apply to campaigns.

### Website reconciliation (no Amazon automation)

For already authorized local exports, run the offline comparison inside the
approved private working environment.

```sh
npm run --silent catalog:campaigns:check -- --feed website-feed.json --active active.zip
```

### Prioritize clicked gifts offline

Use the full website feed, a dated listing snapshot (`id` and `slug`) and one
QA-excluded aggregate per ASIN for the same click window, for example
`[{"asin":"B000000001","clicks":7}]`. Keep inputs and output private.

```sh
npm run --silent catalog:campaigns:check -- --catalog listed.json --feed website-feed.json --clicks clicks.json
```

Optionally supply confirmed website exports with `--active active.zip` and
`--available available.zip`. Omitted exports have null counts. Start with the
most-clicked gifts. Check missing listings before looking for offers. Review
each exact campaign’s action and blockers separately. Expired evidence needs
a fresh check. Clicks measure interest and cannot establish earnings. This
mode reads local files only and cannot produce an import delta.

### Content requirement facts

Use observed requirements for the exact campaign and product. Preserve unknown
states. Neither a research listing nor a matching public product proves a join,
fulfillment or commission.

## Scope and evidence

Keep account details, exports, review notes and delivery records private.
Use the existing operator for approved actions only. No new notification,
enrollment, publication or provider-access authority is granted here.
