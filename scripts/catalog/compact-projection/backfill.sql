-- One sealed edition per request. A retry never overwrites a staged row;
-- activation checks all fields, including any already-staged rows.
INSERT INTO catalog_public_resolved(catalog_revision,public_id,product_id,slug,title,description,tags,
  source_facts_hash,eligible_until,public_display_json,display_sha256)
SELECT p.catalog_revision,p.public_id,p.product_id,p.slug,p.title,p.description,p.tags,
  p.source_facts_hash,p.eligible_until,p.public_display_json,p.display_sha256
FROM catalog_public_products p JOIN catalog_projection_receipts r USING(catalog_revision)
WHERE p.catalog_revision=?
  AND NOT EXISTS(SELECT 1 FROM catalog_public_members m
    WHERE m.catalog_revision=p.catalog_revision AND m.public_id=p.public_id);
