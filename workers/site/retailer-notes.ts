import type {SafeHeldProduct} from '../../lib/catalog/types.ts';
import type {RuntimeCatalogView} from './runtime-data.ts';

// Original editorial copy and direct links to the exact model. Never reuse
// the unavailable retailer's photo, listing text, price or affiliate tracking.
const notes = new Map([
  ['B0024USJ98', {
    slug: 'trenkle-black-forest-weather-house',
    title: 'Trenkle Black Forest weather house',
    model: 'TU 0814',
    description: 'Two tiny roommates who never go out together. As the humidity changes, one steps outside and the other heads back in.',
    retailer: 'CuckooClocks.com',
    url: 'https://www.cuckooclocks.com/details-German-Black-Forest-weather-houses-German-Black-Forest-weather-house-TU-0814.asp?AID=1312&lang=e',
  }],
]);

export function retailerNote(held: SafeHeldProduct, view: RuntimeCatalogView) {
  if (held.reason !== 'unavailable') return;
  // A staff unlisting can arrive while the supplier hold is already in place.
  const edit = view.collections['/products/' + held.publicId]?.payload;
  if (edit && typeof edit === 'object' && 'visibility' in edit && edit.visibility === 'unlisted') return;
  const note = notes.get(held.id);
  if (note?.slug === held.slug) return {id: held.id, ...note};
}

export type RetailerNote = NonNullable<ReturnType<typeof retailerNote>>;
