import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

globalThis.React = React;
process.env.CATALOG_SITE_MODE = process.env.NEXT_PUBLIC_STATIC_SITE_MODE = "stupid-production";
const { shareGift } = await import("../static-site/components/ShareGift.tsx");
const { RuntimeApp } = await import("../static-site/runtime/App.tsx");
const gift = {
  slug: "screaming-goat", title: "Screaming goat | Desk toy", id: "goat",
  source: "amazon", imageUrl: "/goat.png", eligibleUntil: null, affiliateUrl: "https://example.com/retailer?tag=test",
};
const url = "https://stupid.gifts/gifts/screaming-goat?utm_source=gift_share&utm_medium=referral";

test("share uses the displayed name and public gift page, and cancel never writes to the clipboard", async () => {
  const shares = [], copies = [];
  const device = {
    share: async data => { shares.push(data); },
    clipboard: { writeText: async value => { copies.push(value); } },
  };
  assert.equal(await shareGift(gift, device), null);
  assert.deepEqual(shares, [{ title: "Screaming goat", text: "Screaming goat", url }]);
  device.share = async () => { throw new DOMException("Canceled", "AbortError"); };
  assert.equal(await shareGift(gift, device), null);
  assert.deepEqual(copies, []);
});

test("copy the same link without native sharing or offer selectable text when copying is blocked", async () => {
  const copies = [];
  const clipboard = { writeText: async value => { copies.push(value); } };
  const blocked = async () => { throw new DOMException("Blocked", "NotAllowedError"); };
  assert.equal(await shareGift(gift, { clipboard }), "copied");
  assert.equal(await shareGift(gift, { share: blocked, clipboard }), "copied");
  assert.deepEqual(copies, [url, url]);
  assert.deepEqual(await shareGift(gift, { clipboard: { writeText: blocked } }), { manualUrl: url });
  assert.deepEqual(await shareGift(gift, {}), { manualUrl: url });
});

test("share is separate from shopping actions and only shown for a displayed, listed gift", () => {
  const render = (kind, poolSize = 1) => renderToStaticMarkup(React.createElement(RuntimeApp, {
    kind, poolSize, products: [gift], cards: [gift], guides: [], eligibleUntil: null,
  }));
  assert.match(render("product"), /We may earn a commission if you buy\.<\/p><\/div><div class="gift-share"><button type="button"[^>]*>.*Share gift/);
  assert.match(render("random"), /Show me another gift<\/button>.*Share gift/);
  assert.doesNotMatch(render("random", 3), /Share gift/);
  assert.doesNotMatch(render("held"), /Share gift/);
  assert.doesNotMatch(render("home"), /Share gift/);
});
