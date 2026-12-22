# Stupid Gifts — Show shortlist

`/h` renders the active collection immediately, including without JavaScript.
It uses the normal storefront cards and search. Clear and Back restore the
shortlist. Use `shared/docs/ops/HOWIE_SHORTLIST.md` in the private project
workspace for lineup choices and operational checks.

## After an episode airs

The public [Howie’s Picks](https://stupid.gifts/howies-picks) archive is
independent of filming. Add one entry, newest first, in
[`howies-picks.ts`](../../static-site/lib/howies-picks.ts) and ship the app.
Verify the exact gifts and timestamp against the aired video. Say “offered”
if there was no clear choice. Keep the anchor stable for show notes, e.g.
`/howies-picks#trisha-paytas`. Unlisted items keep their name without a
shopping link unless you specify a similar gift in `alternatives`. It is
labeled “Alternative” and never credited as the episode pick on its product
page. The original automatically takes its place when listed again.

## Saved filming lineups

For two tapings, save collections named `1` and `2` through the same admin
API. Share `/h1` and `/h2`: each opens its own `/h/1` or `/h/2` lineup,
independent of the active `/h`. No guest-specific code or deploy is needed
to change the gifts. Both slots retain their normal collection history.

Saved URLs keep their own assortment through search and navigation.
Keep private routes unlisted, noindex and out of the sitemap.

## Fast existing-product lineups

Use the current content-admin collection and its revision history. Keep
product selection and show planning in the private workspace. A filming
lineup never establishes an aired pick.
