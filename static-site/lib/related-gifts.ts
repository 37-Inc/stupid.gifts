import type { PublicCatalogProduct } from "../../lib/catalog/types";
import type { Merchandising } from "../../lib/catalog/merchandising";
import { shortProductName } from "./product-presentation";

const stem = (word: string) => /s$/.test(word) && !/(?:ss|us|is)$/.test(word) ? word.slice(0, -1) : word;
const generic = new Set("and the for with from your you this that gifts gift funny fun novelty hilarious unique weird quirky gag white elephant men women adults birthday christmas stocking stuffers present set pack inch inches original decor decoration small mini black green pink red blue printed premium holder wall art framed vintage large cute style office home idea design".split(" ").map(stem));
const words = (text: string) => new Set((shortProductName(text).toLowerCase().match(/[a-z]{3,}/g) || [])
  .map(stem)
  .filter(word => !generic.has(word)));
const tags = (product: PublicCatalogProduct) => new Set((product.humorTags || []).filter(tag =>
  !["novelty", "weird", "funny", "gag", "white-elephant", "prank", "party", "quirky-gift"].includes(tag)));
export type RelatedCandidates = ReadonlyMap<string, readonly (readonly [string, number])[]>;
/** Only this current, displayable snapshot can supply a gift. */
export function createRelatedGiftSelector(products: readonly PublicCatalogProduct[], signals: Merchandising = {}) {
  const byId = new Map(products.map((p, rank) => [p.publicId, rank]));
  const byWord = new Map<string, number[]>(), byTag = new Map<string, number[]>();
  function add(index: Map<string, number[]>, values: Set<string>, rank: number) {
    for (const value of values) {
      const ranks = index.get(value);
      if (ranks) ranks.push(rank);
      else index.set(value, [rank]);
    }
  }
  products.forEach((p, rank) => {
    add(byWord, words(p.title), rank);
    add(byTag, tags(p), rank);
  });
  return (product: PublicCatalogProduct, count = 3, candidates?: RelatedCandidates): PublicCatalogProduct[] => {
    if (count < 1) return [];
    const scores = new Map<number, number>();
    function addScore(rank: number, weight: number) {
      if (products[rank].id !== product.id) scores.set(rank, (scores.get(rank) ?? 0) + weight);
    }
    for (const word of words(product.title)) for (const rank of byWord.get(word) ?? []) addScore(rank, 2);
    // A shared tag reinforces a specific match. On its own, "desk" is weak.
    const sharedWord = new Set(scores.keys());
    for (const tag of tags(product)) for (const rank of byTag.get(tag) ?? []) addScore(rank, sharedWord.has(rank) ? 3 : 0.3);
    for (const [id, similarity] of candidates?.get(product.publicId) ?? []) {
      const rank = byId.get(id);
      if (rank !== undefined) addScore(rank, (similarity - 0.42) * 4);
    }
    // Equal scores retain the original browse order, independent of word order.
    const group = (p: PublicCatalogProduct) => signals[p.id]?.variantGroup ?? p.id;
    const seen = new Set([group(product)]), titles = new Set([product.title.toLowerCase()]);
    const result: PublicCatalogProduct[] = [];
    for (const [rank] of [...scores].sort(([a, x], [b, y]) => y - x || a - b)) {
      const pick = products[rank], key = group(pick), title = pick.title.toLowerCase();
      if (seen.has(key) || titles.has(title)) continue;
      seen.add(key); titles.add(title); result.push(pick);
      if (result.length === count) break;
    }
    return result;
  };
}
