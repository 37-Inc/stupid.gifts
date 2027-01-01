import assert from "node:assert/strict";
import test from "node:test";
import {
  giftGuides,
  giftGuideFocusKeywordGroups,
} from "../lib/gift-guide-definitions.ts";
import { serializeJsonLd } from "../static-site/components/JsonLd.tsx";
import { createStaticRoutes } from "../static-site/lib/asset-routes.ts";
import { createBrowseRelease } from "../static-site/lib/browse.ts";
import { createOgRelease } from "../static-site/lib/og.ts";
import { siteIdentity } from "../static-site/lib/site-identity.ts";
import { createGuideSelector, selectGuideProducts, guideSchema } from "../static-site/lib/guides.ts";

const generatedAt = "2026-10-20T00:00:00.000Z";
const until = "2026-10-21T00:00:00.000Z";
const product = (id, title, more = {}) => ({
  id,
  publicId: id,
  slug: `gift-${id}`,
  title,
  description: "Approved factual description.",
  imageUrl: "/owned.svg",
  affiliateUrl: "https://example.invalid/not-for-sale",
  source: "amazon",
  currency: "USD",
  price: 0,
  isActive: true,
  qualityScore: 0.8,
  eligibleUntil: until,
  ...more,
});
const snapshot = (products) => ({
  schemaVersion: 1,
  dataKind: "synthetic_fixture",
  catalogRevision: "test-r1",
  generatedAt,
  products,
  heldProducts: [
    {
      id: "held",
      slug: "held-secret-cat",
      title: "Gift currently unavailable",
    },
  ],
  slugHistory: [],
});

test("all 43 canonical guide definitions are unique, linked and remain pure", () => {
  assert.equal(giftGuides.length, 43);
  assert.equal(new Set(giftGuides.map((g) => g.slug)).size, 43);
  for (const guide of giftGuides) {
    if (!guide.curatedProductIds?.length || guide.includeKeywordMatches) {
      assert.ok(giftGuideFocusKeywordGroups[guide.slug]?.length, guide.slug);
    }
    if (guide.pickNotes) {
      assert.equal(new Set(guide.curatedProductIds).size, guide.curatedProductIds.length, guide.slug);
      for (const id of guide.curatedProductIds) assert.ok(guide.pickNotes[id]?.trim(), id);
    }
    for (const section of guide.editorialSections || []) {
      for (const link of section.links || [])
        assert.ok(giftGuides.some((g) => g.slug === link.slug));
    }
  }
});
test("lazy guide links require an eligible pick, not just a matching title", () => {
  const first = product("a", "Giant Cat Bookmark");
  const duplicate = product("b", first.title);
  const expired = product("c", "Other Cat", { eligibleUntil: generatedAt });
  const select = createGuideSelector(snapshot([first, duplicate, expired]), Date.parse(generatedAt));
  const guide = giftGuides.find(g => g.slug === "cat-lover-gag-gifts");
  const picks = select(guide);
  assert.equal(picks.available, true);
  assert.equal(picks.contains("a"), true);
  assert.equal(picks.contains("b"), false);
  assert.equal(picks.contains("c"), false);
  assert.deepEqual(picks.picks().map(p => p.id), ["a"]);
  assert.equal(select({ ...guide, curatedProductIds: ["c"], includeKeywordMatches: false }).available, false);
});

test("guide membership needs every canonical title focus group, not generated tags or generic gift words", () => {
  const products = [
    product("generic", "Plain gift mug", {
      punnyTitle: "Funny cat fishing office prank",
      humorTags: ["cat", "fishing", "office-safe"],
    }),
    product("cat", "Funny Cat Bookmark Gag Gift"),
    product("office", "Office Prank Sound Button"),
    product("wrong", "Office Desk Organizer"),
    product("expired", "Cat Bookmark", { eligibleUntil: generatedAt }),
  ];
  const select = (slug) =>
    selectGuideProducts(
      snapshot(products),
      giftGuides.find((g) => g.slug === slug),
    );
  assert.deepEqual(
    select("cat-lover-gag-gifts").map((p) => p.id),
    ["cat"],
  );
  assert.deepEqual(
    select("office-prank-gifts").map((p) => p.id),
    ["office"],
  );
  assert.equal(select("funny-gifts-for-dads-who-fish").length, 0);
  assert.deepEqual(
    selectGuideProducts(
      snapshot([...products].reverse()),
      giftGuides.find((g) => g.slug === "office-prank-gifts"),
    ),
    select("office-prank-gifts"),
  );
});
test("desk, prank and kitchen guides lead with available picks and keep other matches", () => {
  for (const [slug, title] of [
    ["novelty-desk-toys", "Magnetic desk toy"],
    ["prank-gifts-for-friends", "Prank greeting card"],
    ["weird-kitchen-gadgets", "Shark oven mitt"],
  ]) {
    const guide = giftGuides.find(g => g.slug === slug);
    const [first, second] = guide.curatedProductIds ?? [];
    assert.ok(first && second && guide.pickNotes[second], slug);
    const match = product("extra", title);
    const ids = (...items) => selectGuideProducts(snapshot([match, ...items]), guide).map(p => p.id);
    const next = product(second, "Second choice");
    assert.deepEqual(ids(next, product(first, "First choice")), [first, second, match.id], slug);
    assert.deepEqual(ids(next), [second, match.id], slug);
    assert.deepEqual(ids(), [match.id], slug);
  }
});

test("coworker guide keeps reviewed picks and skips unavailable ones without keyword filler", () => {
  const guide = giftGuides.find((g) => g.slug === "funny-gifts-for-coworkers");
  const holder = product("B0H2WPYYF4", "Dumpster Fire Sticky Note Holder");
  const book = product("B0HTH2XRD5", "How to Look Busy While Doing Nothing");
  const coworker = product("calendar", "Coworker Calendar");
  const ids = (...items) => selectGuideProducts(snapshot([coworker, ...items]), guide).map(p => p.id);
  assert.deepEqual(ids(book, holder), [holder.id, book.id]);
  assert.deepEqual(ids({ ...book, isActive: false }, holder), [holder.id]);
  assert.deepEqual(ids({ ...holder, isActive: false }), []);
});
test("the two exchanges keep their own paperbacks without filling both lists with the same keyword matches", () => {
  const pencil = product("B0HTCBDVYJ", "How to Grow Your Pencil");
  const dinner = product("B0HTH638Z6", "How to Survive a Family Dinner");
  const products = snapshot([pencil, dinner, product("swap", "Adult White Elephant Christmas Mug")]);
  const ids = slug => selectGuideProducts(products, giftGuides.find(g => g.slug === slug)).map(p => p.id);
  assert.deepEqual(ids("dirty-santa-gifts"), [pencil.id]);
  assert.deepEqual(ids("white-elephant-gifts-for-adults"), [pencil.id]);
  assert.deepEqual(ids("white-elephant-gifts"), [dinner.id]);
  assert.deepEqual(ids("funny-christmas-gifts"), [dinner.id, "swap"]);
});
test("membership uses whole words and existing conservative family deduplication", () => {
  const guide = giftGuides.find((g) => g.slug === "cat-lover-gag-gifts");
  const selected = selectGuideProducts(
    snapshot([
      product("a", "Cat Bookmark Black Novelty"),
      product("b", "Cat Bookmark Black Novelty", { qualityScore: 0.9 }),
      product("c", "Cathedral Garden Statue"),
    ]),
    guide,
  );
  assert.deepEqual(
    selected.map((p) => p.id),
    ["b"],
  );
});
test("guide schema lists exactly the rendered products and only explicit visible FAQs, without offers", () => {
  const guide = giftGuides.find((g) => g.slug === "cat-lover-gag-gifts");
  const selected = selectGuideProducts(
    snapshot([product("cat", "Funny Cat Bookmark, Set of 3", { punnyTitle: "An old title nobody sees" })]),
    guide,
  );
  const schema = guideSchema(guide, selected);
  const list = schema["@graph"].find((s) => s["@type"] === "ItemList");
  assert.equal(list.numberOfItems, selected.length);
  assert.equal(list.itemListElement.length, selected.length);
  assert.equal(list.itemListElement[0].name, "Funny Cat Bookmark");
  assert.equal(
    list.itemListElement[0].url,
    `${siteIdentity.origin}/gifts/gift-cat`,
  );
  assert.doesNotMatch(
    JSON.stringify(schema),
    /"Offer"|priceCurrency|live goose/,
  );
  assert.equal(
    schema["@graph"].some((s) => s["@type"] === "FAQPage"),
    Boolean(guide.faqs?.length),
  );
});
test("JSON-LD escapes script delimiters without changing its parsed values", () => {
  const data = { title: '</script><img src=x onerror="bad()">', text: "a < b" };
  const encoded = serializeJsonLd(data);
  assert.equal(encoded.includes("<"), false);
  assert.deepEqual(JSON.parse(encoded), data);
});
test("home browse JSON retains complete snapshot expiry without redundant directory exports", () => {
  const input = snapshot(
    Array.from({ length: 49 }, (_, i) =>
      product(
        String(i),
        `Unique ${i}`,
        i === 48 ? { eligibleUntil: "2026-10-20T12:00:00.000Z" } : {},
      ),
    ),
  );
  input.heldProducts = [];
  const paths = [
    "/index.html",
    "/random-gift.html",
    "/gift-guides.html",
    "/howie.html",
    "/preview/presentation.html",
    "/safe/catalog.html",
    "/safe/howie.html", "/safe/howie.txt", "/safe/presentation.html", "/safe/presentation.txt",
    "/safe/catalog.txt",
    "/safe/product.html",
    "/safe/catalog.json",
    ...createBrowseRelease(input).shards.map((shard) => shard.path),
    ...createOgRelease(input, siteIdentity).byPath.keys(),
    ...giftGuides.map((g) => `/gift-guides/${g.slug}.html`),
    ...input.products.map((p) => `/gifts/${p.slug}.html`),
  ];
  const routes = createStaticRoutes(input, paths);
  const showRoutes = createStaticRoutes(input, [...paths, "/h.html"]);
  assert.equal(showRoutes["/h"].indexable, false);
  assert.equal(showRoutes["/h"].assetPath, "/h.html");
  assert.equal(routes["/gifts"], undefined);
  assert.equal(routes["/gifts/page/1"], undefined);
  assert.equal(routes["/gifts/page/2"], undefined);
  assert.ok(routes[`/gifts/${input.products[0].slug}`]);
  for (const obsolete of ["/gifts.html", "/gifts.txt", "/gifts/page/2.html", "/gifts/page/2/__next.__PAGE__.txt"])
    assert.throws(() => createStaticRoutes(input, [...paths, obsolete]), /no freshness policy/);
  assert.equal(routes["/random-gift"].eligibleUntil,
    "2026-10-20T12:00:00.000Z");
  assert.equal(routes["/weird-gift-index"], undefined);
  assert.throws(() => createStaticRoutes(input, [...paths, "/weird-gift-index.html"]), /no freshness policy/);
  assert.equal(routes["/gifts/page/4"], undefined);
});
