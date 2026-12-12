import type { PublicCatalogProduct } from "../../lib/catalog/types";
import { shortProductName } from "./product-presentation";

const stem = (word: string) => /s$/.test(word) && !/(?:ss|us|is)$/.test(word) ? word.slice(0, -1) : word;
const generic = new Set("and the for with from your you this that gifts gift funny fun novelty hilarious unique weird quirky gag white elephant men women adults birthday christmas stocking stuffers present set pack inch inches original decor decoration small mini black green pink red blue printed premium holder".split(" ").map(stem));
const words = (text: string) => new Set((shortProductName(text).toLowerCase().match(/[a-z]{3,}/g) || [])
  .map(stem)
  .filter(word => !generic.has(word)));
const tags = (product: PublicCatalogProduct) => new Set((product.humorTags || []).filter(tag =>
  !["novelty", "weird", "funny", "gag", "white-elephant", "prank", "party", "quirky-gift"].includes(tag)));
/** Built once per static snapshot; no database, vectors or per-visitor requests. */
export function createRelatedGiftSelector(products: readonly PublicCatalogProduct[]) {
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
  return (product: PublicCatalogProduct, count = 3): PublicCatalogProduct[] => {
    const scores = new Map<number, number>();
    function score(index: Map<string, number[]>, values: Set<string>, weight: number) {
      for (const value of values) for (const rank of index.get(value) ?? [])
        if (products[rank].id !== product.id) scores.set(rank, (scores.get(rank) ?? 0) + weight);
    }
    score(byWord, words(product.title), 2);
    score(byTag, tags(product), 3);
    // Equal scores retain the original browse order, independent of word order.
    return [...scores].sort(([a, x], [b, y]) => y - x || a - b)
      .slice(0, count).map(([rank]) => products[rank]);
  };
}
