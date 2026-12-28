import { notFound } from "next/navigation";
import {
  guides,
  selectGuideProducts,
  createGuideSelector,
  relatedGuides,
  guideSchema,
} from "../../../lib/guides";
import { catalog, isFixtureRelease } from "../../../lib/catalog";
import { ProductCard } from "../../../components/ProductCard";
import { GuideIcon, GuideLink } from "../../../components/GuideIcon";
import { previewMetadata } from "../../../lib/metadata";
import { JsonLd } from "../../../components/JsonLd";
import { og } from "../../../lib/og-data";
export const dynamicParams = false;
export function generateStaticParams() {
  return guides.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = guides.find((item) => item.slug === slug);
  return previewMetadata(
    guide?.metadataTitle || guide?.title || "Gift guide",
    guide?.intro || "Selection under review.",
    `/gift-guides/${slug}`,
    { indexable: Boolean(guide && selectGuideProducts(catalog, guide).length), fixture: isFixtureRelease,
      image: og.cards.find((card) => card.kind === "guide" && card.subjectId === slug) },
  );
}
export default async function Guide({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = guides.find((item) => item.slug === slug);
  if (!guide) notFound();
  const select = createGuideSelector(catalog, Date.parse(catalog.generatedAt));
  const products = select(guide).picks();
  const related = relatedGuides(guide).filter(item => select(item).available);
  return (
    <main id="main" className="site-main guide-detail">
      <JsonLd data={guideSchema(guide, products)} />
      <a className="back-link" href="/gift-guides">
        ← Gift guides
      </a>
      <div className="page-heading">
        <p className="eyebrow"><GuideIcon slug={slug} />Gift guides</p>
        <h1>{guide.h1}</h1>
        <p>{guide.intro}</p>
      </div>
      <section
        className="guide-selection"
        aria-labelledby="guide-selection-heading"
      >
        <div className="section-heading">
          <h2 id="guide-selection-heading">
            Gift ideas
          </h2>
          <span className="quiet">
            {products.length}{" "}
            {products.length === 1 ? "selection" : "selections"}
          </span>
        </div>
        {isFixtureRelease && (
          <p className="fixture-note">
            Illustrative release only. Fictional examples are not product
            recommendations.
          </p>
        )}
        {products.length ? (
          <div className="catalog-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} context={`gift_guide:${slug}`} guideNote={guide.pickNotes?.[product.id]} />
            ))}
          </div>
        ) : (
          <div className="guide-pending">
            <p>
              No matching gifts yet. Browse all gifts for another idea.
            </p>
            <a className="text-action" href="/">
              Browse all gifts
            </a>
          </div>
        )}
      </section>
      {Boolean(guide.editorialSections?.length) && (
        <section className="guide-editorial section-block">
          <div className="section-heading">
            <h2>
              {guide.editorialHeading || "Choose the joke before the product"}
            </h2>
            {guide.editorialAside && (
              <span className="quiet">{guide.editorialAside}</span>
            )}
          </div>
          <div className="guide-editorial-grid">
            {guide.editorialSections?.map((section) => (
              <article key={section.title}>
                <h3>{section.title}</h3>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                {section.links?.map((link) => (
                  <GuideLink compact key={link.slug} slug={link.slug} title={link.label} />
                ))}
              </article>
            ))}
          </div>
        </section>
      )}
      {Boolean(guide.faqs?.length) && (
        <section className="guide-faq section-block">
          <h2>What to know before picking one.</h2>
          {guide.faqs?.map((faq) => (
            <article key={faq.question}>
              <h3>{faq.question}</h3>
              <p>{faq.answer}</p>
            </article>
          ))}
        </section>
      )}
      {related.length > 0 && (
        <section className="section-block">
          <h2>Keep browsing.</h2>
          <div className="related-guide-links">
            {related.map((item) => (
              <GuideLink compact key={item.slug} slug={item.slug} title={item.title} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
