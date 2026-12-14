import { CatalogCardArt, CatalogDescription, CatalogDisclosure } from "./CatalogPhotos";
import type { PublicCatalogProduct } from "../../lib/catalog/types";
import type { CatalogCard } from "../lib/card-shard";
import { isIllustrative } from "../lib/selection";
import { shortProductName } from "../lib/product-presentation";
import { GiftName } from "./GiftName";

export function ProductCard({
  product,
  lead = false,
  eager = false,
  context = "catalog",
  guideNote,
  displayName,
}: {
  product: PublicCatalogProduct | CatalogCard;
  lead?: boolean;
  eager?: boolean;
  context?: string;
  guideNote?: string;
  displayName?: string;
}) {
  const illustrative =
    "illustrative" in product ? product.illustrative : isIllustrative(product);
  const name = displayName ?? shortProductName(product.title);
  return (
    <article className="product-card"
      data-analytics-card={illustrative ? undefined : ""}
      data-analytics-id={illustrative ? undefined : product.id}
      data-analytics-source={illustrative ? undefined : product.source}
      data-analytics-context={context}
      data-analytics-expiry={product.eligibleUntil ?? undefined}
      data-analytics-permanent={product.eligibleUntil === null ? "" : undefined}>
      <a data-analytics-product-link="" href={`/gifts/${product.slug}`} aria-label={name}>
        <CatalogCardArt
          illustrative={illustrative}
          id={product.id}
          imageUrl={product.imageUrl}
          alt={illustrative ? `Original illustration for a fictional ${product.title}` : name}
          className="object-contain"
          sizes="(max-width: 700px) 45vw, 30vw"
          priority={lead || eager}
        />
        <div className="card-copy">
          {illustrative && <p className="eyebrow">Illustrative fixture · not for sale</p>}
          <h2><GiftName name={name} /></h2>
          {!illustrative && <CatalogDisclosure source={product.source} id={product.id} />}
          <CatalogDescription source={product.source} id={product.id} title={product.title} fallback={product.description} card />
          {guideNote && <p><em>{guideNote}</em></p>}
        </div>
      </a>
    </article>
  );
}
