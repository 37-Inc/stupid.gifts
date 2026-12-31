import type { CatalogSnapshot } from '../../lib/catalog/types.ts';
import { persistentPublicProduct } from '../../lib/catalog/display.ts';
import { catalogIndexTerms, catalogTermGroups } from '../../lib/catalog/search-terms.ts';
import { productPresentation } from '../../lib/catalog/presentation.ts';
import type { SearchStorage } from './bindings.ts';
import {appealPriority,usableCommissionPriority,merchandisingForProduct,productTitleView} from '../../lib/catalog/merchandising.ts';
import type {Merchandising} from '../../lib/catalog/merchandising.ts';

/** The deployed, independently cleared catalog is already in the Worker.
 * Search that immutable public view, not mutable/private D1 rows on each visit.
 * Mixed/finite catalogs retain the existing database adapter and expiry checks. */
export function snapshotKeywordSearch(snapshot: CatalogSnapshot,merchandising:Merchandising={}): SearchStorage['keyword'] | null {
  const products = snapshot.products.map(p=>{const base=persistentPublicProduct(p);return base?productTitleView(productPresentation(base),merchandising):null;});
  if (!products.length || products.some(p => !p)) return null;
  const index = new Map<string, Map<number, number>>();
  products.forEach((product, id) => {
    for (const [value, weight] of [[product!.title, 4], [product!.humorTags?.join(' ') || '', 2],
      [product!.description, 1]] as const) {
      for (const term of catalogIndexTerms(value)) {
        let matches = index.get(term);
        if (!matches) index.set(term, matches = new Map());
        matches.set(id, Math.max(weight, matches.get(id) || 0));
      }
    }
  });
  return async (query, limit, _now, revision) => {
    if (revision !== snapshot.catalogRevision || !Number.isInteger(limit) || limit < 1 || limit > 240)
      throw new Error('snapshot_search_scope');
    const scores = new Map<number, number>();
    for (const [term, related] of catalogTermGroups(query)) {
      const matches = index.get(term) || new Map<number, number>();
      const alternatives = related && index.get(related);
      // Complete words beat prefix guesses. Never prefix-search an expansion.
      if (!matches.size && !alternatives) for (const [word, postings] of index) if (word.startsWith(term))
        for (const [id, weight] of postings) matches.set(id, Math.max(weight, matches.get(id) || 0));
      for (const [id, weight] of matches) scores.set(id, (scores.get(id) || 0) + 10 + weight);
      // A related title must not crowd a literal description out of the
      // candidate pool. Count each requested concept only once per gift.
      // A plural such as "watches" needs the noun, not just "watching".
      const singular = related && term === related + 'e' ? new RegExp('\\b' + related + '\\b', 'i') : null;
      if (alternatives) for (const id of alternatives.keys()) {
        if (matches.has(id)) continue;
        const product = products[id]!;
        if (singular && !singular.test([product.title, product.description, ...(product.humorTags || [])].join(' '))) continue;
        scores.set(id, (scores.get(id) || 0) + 10);
      }
      // A fan nickname may append -ie to a surname. Only on a miss, check
      // existing surname postings for a full name. Never prefix-search a stem.
      if (!matches.size && !alternatives && /^[a-z]{5,}ie$/.test(term)) {
        const stem = term.slice(0, -2);
        const name = new RegExp('\\b[A-Z][a-z]+ ' + stem[0].toUpperCase() + stem.slice(1) + '\\b');
        for (const id of index.get(stem)?.keys() || []) {
          const product = products[id]!;
          const media = /\b(album|artist|band|book|concert|fan|film|movie|music|record|song|tour|vinyl)s?\b/i;
          if ((name.test(product.title) || name.test(product.description)) && media.test(product.title + ' ' + product.description))
            scores.set(id, (scores.get(id) || 0) + 10);
        }
      }
    }
    return [...scores].map(([id, score]) => ({ product: products[id]!, score,
      signal:merchandisingForProduct(products[id]!,merchandising) }))
      // Do not lose reviewed gag gifts at the bounded retrieval cutoff merely
      // because books/ordinary variants have alphabetically earlier ASINs.
      .sort((a, b) => b.score - a.score || appealPriority(b.signal?.appeal)-appealPriority(a.signal?.appeal)
        ||usableCommissionPriority(b.signal,_now.getTime())-usableCommissionPriority(a.signal,_now.getTime())
        || (a.product.id < b.product.id ? -1 : a.product.id > b.product.id ? 1 : 0))
      .slice(0, limit).map(entry => entry.product);
  };
}
