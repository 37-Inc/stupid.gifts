import {
  giftGuides,
  giftGuideFocusKeywordGroups,
} from "../../lib/gift-guide-definitions";
import type { GiftGuideDefinition } from "../../lib/gift-guide-definitions";
import { suppressNearDuplicateProducts } from "../../lib/db/product-scoring";
import type {
  CatalogSnapshot,
  PublicCatalogProduct,
} from "../../lib/catalog/types";
import { PREVIEW_ORIGIN } from "./metadata";
import { shortProductName } from "./product-presentation";
import { readySnapshotProducts } from "./selection";
import { siteIdentity } from "./site-identity";

export const guides = giftGuides;
export const GUIDE_PRODUCT_LIMIT = 36;

function keywordPattern(keyword: string): RegExp {
  const words = keyword.toLowerCase().match(/[a-z0-9]+/g) || [];
  if (!words.length) return /(?!)/;
  return new RegExp(
    `(^|[^\\p{L}\\p{N}])${words.join("[^\\p{L}\\p{N}]+")}([^\\p{L}\\p{N}]|$)`,
    "iu",
  );
}

/** Same canonical title-focus groups and conservative family dedup as production.
 * Do not use its broad generated-keyword fallback: a thin immutable sample must
 * stay thin, not borrow unrelated products merely containing "funny" or "gift".
 * The already-validated public projection is the only membership input.
 */
export function selectGuideProducts(
  snapshot: CatalogSnapshot,
  guide: GiftGuideDefinition,
  now = Date.parse(snapshot.generatedAt),
): PublicCatalogProduct[] {
  return createGuideSelector(snapshot, now)(guide).picks();
}

export function createGuideSelector(snapshot: CatalogSnapshot, now: number) {
  const products = readySnapshotProducts(snapshot, now);
  const byId = new Map(products.map(p => [p.id, p]));
  return (guide: GiftGuideDefinition) => guideSelection(products, byId, guide);
}

// Listing links only needs a nonempty selection. Defer scoring and deduplication
// until the guide itself or a possible member's page needs the exact lineup.
function guideSelection(products: PublicCatalogProduct[], byId: Map<string, PublicCatalogProduct>, guide: GiftGuideDefinition) {
  const picked = new Set(guide.curatedProductIds);
  const curatedOnly = guide.curatedProductIds && !guide.includeKeywordMatches;
  const groups = curatedOnly ? [] : (giftGuideFocusKeywordGroups[guide.slug] || [
    guide.keywords.slice(0, 1),
  ]).map((group) => group.map(keywordPattern));
  const matches = (p: PublicCatalogProduct) => picked.has(p.id) ||
    (!curatedOnly && groups.every(group => group.some(pattern => pattern.test(p.title))));
  let result: PublicCatalogProduct[] | undefined;
  const picks = () => result ??= rank();
  function rank() {
    const editorial = [...picked].flatMap(id => byId.get(id) ?? []);
    if (curatedOnly) return editorial.slice(0, GUIDE_PRODUCT_LIMIT);
    return rankCandidates(products.filter(p => !picked.has(p.id) && matches(p)), guide, editorial);
  }
  function contains(id: string) {
    const product = byId.get(id);
    return !!product && matches(product) && picks().some(p => p.id === id);
  }
  return { contains, picks, available: products.some(matches) };
}

function rankCandidates(products: PublicCatalogProduct[], guide: GiftGuideDefinition, editorial: PublicCatalogProduct[]) {
  const patterns = guide.keywords.map(keywordPattern);
  const score = (p: PublicCatalogProduct) => {
    const copy = [p.punnyTitle || "", p.wittyDescription || "", ...(p.humorTags || [])];
    return patterns.reduce((sum, pattern) => sum + (pattern.test(p.title) ? 4 : 0) +
      (copy.some((text) => pattern.test(text)) ? 1 : 0), 0);
  };
  const candidates = products
    .map((product) => ({ product, score: score(product) }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.product.qualityScore - a.product.qualityScore ||
        a.product.id.localeCompare(b.product.id),
    )
    .map(({ product }) => product);
  return suppressNearDuplicateProducts([...editorial, ...candidates], GUIDE_PRODUCT_LIMIT);
}

// Broad terms like “gag” occur throughout the catalog. Rank by keyword
// overlap only among guides that make sense for the same shopping trip.
const guideTopics = [
  ["white-elephant-gifts", "white-elephant-gifts-for-adults", "dirty-santa-gifts", "secret-santa-gag-gifts"],
  ["funny-christmas-gifts", "funny-stocking-stuffers", "secret-santa-gag-gifts", "white-elephant-gifts", "dirty-santa-gifts"],
  ["funny-gifts-for-coworkers", "funny-gifts-for-bosses", "funny-retirement-gifts", "novelty-desk-toys", "office-prank-gifts"],
  ["prank-gifts-for-friends", "office-prank-gifts", "funny-poop-gifts", "funny-halloween-gifts"],
  ["weird-kitchen-gadgets", "funny-cooking-gifts", "funny-hostess-gifts", "funny-housewarming-gifts"],
  ["funny-hostess-gifts", "funny-wine-gifts", "funny-housewarming-gifts"],
  ["funny-housewarming-gifts", "weird-home-decor-gifts", "optical-illusion-decor-gifts"],
  ["funny-gifts-for-dads", "funny-gifts-for-dads-who-fish", "funny-gifts-for-men"],
  ["funny-gifts-for-moms", "funny-gifts-for-women"],
  ["funny-golf-gifts", "funny-sports-fan-gifts"],
  ["cat-lover-gag-gifts", "dog-lover-gag-gifts"],
  ["funny-book-lover-gifts", "adult-coloring-book-gifts"],
  ["weird-bathroom-gifts", "funny-bath-gifts", "funny-poop-gifts"],
  ["sarcastic-gifts", "funny-coffee-mugs", "funny-gifts-for-coworkers"],
  ["funny-birthday-gag-gifts", "prank-gifts-for-friends", "gifts-for-people-who-have-everything"],
];

export function relatedGuides(guide: GiftGuideDefinition, available = guides) {
  const topics = guideTopics.filter(group => group.includes(guide.slug));
  const linked = new Set(guide.editorialSections?.flatMap(section => section.links?.map(link => link.slug) ?? []));
  const keywords = new Set(guide.keywords);
  return available
    .filter(g => g.slug !== guide.slug && !linked.has(g.slug) && topics.some(group => group.includes(g.slug)))
    .map((g) => ({
      guide: g,
      score: g.keywords.filter((k) => keywords.has(k)).length,
    }))
    .sort(
      (a, b) => b.score - a.score || a.guide.title.localeCompare(b.guide.title),
    )
    .slice(0, 8)
    .map((g) => g.guide);
}

export function guideSchema(
  guide: GiftGuideDefinition,
  products: PublicCatalogProduct[],
) {
  const url = `${PREVIEW_ORIGIN}/gift-guides/${guide.slug}`;
  const graph: Record<string, unknown>[] = [
    {
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      name: guide.title,
      headline: guide.h1,
      description: guide.intro,
      url,
      isPartOf: {
        "@type": "WebSite",
        name: siteIdentity.name,
        url: PREVIEW_ORIGIN,
      },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Gift guides",
          item: `${PREVIEW_ORIGIN}/gift-guides`,
        },
        { "@type": "ListItem", position: 2, name: guide.title, item: url },
      ],
    },
    {
      "@type": "ItemList",
      name: guide.title,
      numberOfItems: products.length,
      itemListElement: products.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: shortProductName(p.title),
        url: `${PREVIEW_ORIGIN}/gifts/${p.slug}`,
      })),
    },
  ];
  // The shared runtime fallback claims a live catalog. Keep exact authored FAQs,
  // not stale runtime claims or new synthetic FAQ content, in this static app.
  if (guide.faqs?.length)
    graph.push({
      "@type": "FAQPage",
      mainEntity: guide.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    });
  return { "@context": "https://schema.org", "@graph": graph };
}
