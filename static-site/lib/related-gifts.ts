import type { PublicCatalogProduct } from "../../lib/catalog/types";
import { merchandisingForProduct, type Merchandising } from "../../lib/catalog/merchandising";
import { shortProductName } from "./product-presentation";

const stem = (word: string) => /s$/.test(word) && !/(?:ss|us|is)$/.test(word) ? word.slice(0, -1) : word;
const generic = new Set("and the for with from your you this that gifts gift funny fun novelty hilarious unique weird quirky gag white elephant men women adults birthday christmas stocking stuffers present set pack inch inches original decor decoration small mini black green pink red blue printed premium holder wall art framed vintage large cute style office home idea design".split(" ").map(stem));
const broadTags = new Set(["novelty", "weird", "funny", "gag", "white-elephant", "prank", "party", "quirky-gift"]);

export type RelatedCandidates = ReadonlyMap<string, readonly (readonly [string, number])[]>;
/** Only this current, displayable snapshot can supply a gift. */
export function createRelatedGiftSelector(products: readonly PublicCatalogProduct[], signals: Merchandising = {},
  edited: ReadonlySet<string> = new Set()) {
  const byId = new Map<string, number>();
  const byWord = new Map<string, number[]>(), byTag = new Map<string, number[]>();
  function add(index: Map<string, number[]>, values: Set<string>, rank: number) {
    for (const value of values) {
      const ranks = index.get(value);
      if (ranks) ranks.push(rank);
      else index.set(value, [rank]);
    }
  }
  function describe(p: PublicCatalogProduct) {
    const name = shortProductName(p.title).toLowerCase();
    const group = merchandisingForProduct(p, signals)?.variantGroup ?? p.id;
    const words = new Set((name.match(/[a-z]{3,}/g) || []).map(stem).filter(word => !generic.has(word)));
    const tags = new Set((p.humorTags || []).filter(tag => !broadTags.has(tag)));
    return {name, group, words, tags};
  }
  const items = products.map((p, rank) => {
    const item = describe(p);
    byId.set(p.publicId, rank);
    add(byWord, item.words, rank);
    add(byTag, item.tags, rank);
    return item;
  });
  return (product: PublicCatalogProduct, count = 3, candidates?: RelatedCandidates): PublicCatalogProduct[] => {
    if (count < 1) return [];
    const index = byId.get(product.publicId);
    const main = index !== undefined && products[index] === product ? items[index] : describe(product);
    const scores = new Map<number, number>();
    function addScore(rank: number, weight: number) {
      if (products[rank].id !== product.id) scores.set(rank, (scores.get(rank) ?? 0) + weight);
    }
    for (const word of main.words) for (const rank of byWord.get(word) ?? []) addScore(rank, 2);
    // A shared tag reinforces a specific match. On its own, "desk" is weak.
    if (main.tags.size) {
      const sharedWord = new Set(scores.keys());
      for (const tag of main.tags) for (const rank of byTag.get(tag) ?? []) addScore(rank, sharedWord.has(rank) ? 3 : 0.3);
    }
    // Edited gifts keep current title/tag matches but skip old hints in both directions.
    if (candidates && !edited.has(product.publicId)) {
      for (const [id, similarity] of candidates.get(product.publicId) ?? []) {
        const rank = byId.get(id);
        if (rank !== undefined && !edited.has(id) && similarity > 0.42) addScore(rank, (similarity - 0.42) * 4);
      }
    }
    const groups = new Set([main.group]), names = new Set([main.name]);
    const result: PublicCatalogProduct[] = [];
    // Pick only the requested slots. Browse rank breaks ties without sorting
    // every match for a common word or tag on every product page.
    while (result.length < count) {
      let best = -1, high = 0;
      for (const [rank, score] of scores) {
        if (score < high || (score === high && rank > best)) continue;
        const {group, name} = items[rank];
        if (groups.has(group) || names.has(name)) continue;
        best = rank;
        high = score;
      }
      if (best < 0) break;
      groups.add(items[best].group); names.add(items[best].name); result.push(products[best]);
    }
    return result;
  };
}
