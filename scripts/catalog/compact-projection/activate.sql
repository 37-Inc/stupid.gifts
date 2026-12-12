-- Rehearse in an isolated database first. Execute only as one transaction
-- under exclusive publication maintenance after exact comparison of both
-- directions. Retain the source table; reclamation is a separate decision.
SELECT json(CASE WHEN
  (SELECT count(*) FROM catalog_mutation_scopes)=1 AND
  EXISTS(SELECT 1 FROM catalog_mutation_scopes WHERE phase='idle' AND external_pending=0) AND
  NOT EXISTS(SELECT 1 FROM catalog_build_requests WHERE state IN('pending','building','activating')) AND
  NOT EXISTS(SELECT 1 FROM catalog_runs WHERE status='running') AND
  -- Only an isolated staging rehearsal can lack a published head.
  ((NOT EXISTS(SELECT 1 FROM catalog_runtime_head) AND
    EXISTS(SELECT 1 FROM catalog_mutation_scopes WHERE environment='staging')) OR
   EXISTS(SELECT 1 FROM catalog_runtime_head h
    JOIN catalog_runtime_publications r ON h.release_id=r.release_id
    JOIN publication_receipts p ON p.release_id=h.release_id AND p.catalog_revision=r.catalog_revision
    JOIN catalog_projection_receipts c ON c.catalog_revision=p.catalog_revision AND c.snapshot_sha256=r.source_snapshot_sha256
    JOIN catalog_build_requests b ON b.request_id=r.request_id AND b.release_id=h.release_id
    JOIN catalog_mutation_scopes s ON s.environment=b.environment
    WHERE h.enabled=1 AND r.handoff_sha256 IS NOT NULL AND b.state='resolved'
      AND b.source_revision=r.catalog_revision AND b.dispatch_reference='runtime:'||r.data_sha256)) AND
  NOT EXISTS(SELECT 1 FROM catalog_projection_receipts r WHERE r.product_count!=
    (SELECT count(*) FROM catalog_public_products p WHERE p.catalog_revision=r.catalog_revision)) AND
  (SELECT count(*) FROM catalog_public_products)=(SELECT count(*) FROM catalog_public_members) AND
  NOT EXISTS(SELECT 1 FROM catalog_public_products p WHERE
    NOT EXISTS(SELECT 1 FROM catalog_projection_receipts r WHERE r.catalog_revision=p.catalog_revision)
    OR NOT EXISTS(SELECT 1 FROM catalog_public_resolved v WHERE v.catalog_revision=p.catalog_revision
      AND v.public_id=p.public_id AND v.product_id=p.product_id AND v.slug=p.slug AND v.title=p.title
      AND v.description=p.description AND v.tags=p.tags AND v.source_facts_hash IS p.source_facts_hash
      AND v.eligible_until IS p.eligible_until AND v.public_display_json=p.public_display_json
      AND v.display_sha256=p.display_sha256))
  THEN 'true' ELSE 'unsafe_projection_cutover' END);
DROP TRIGGER catalog_projection_complete;
DROP TRIGGER catalog_public_ai;
DROP TRIGGER catalog_public_ad;
DROP TRIGGER catalog_public_sealed;
ALTER TABLE catalog_public_products RENAME TO catalog_public_originals;
ALTER TABLE catalog_public_products_fts RENAME TO catalog_public_originals_fts;
CREATE VIEW catalog_public_products AS SELECT * FROM catalog_public_resolved;
CREATE TRIGGER catalog_public_no_update INSTEAD OF UPDATE ON catalog_public_products
BEGIN SELECT RAISE(ABORT,'Public projections are immutable'); END;
CREATE TRIGGER catalog_public_add INSTEAD OF INSERT ON catalog_public_products BEGIN
  INSERT INTO catalog_public_resolved(catalog_revision,public_id,product_id,slug,title,description,tags,
      source_facts_hash,eligible_until,public_display_json,display_sha256)
    VALUES(new.catalog_revision,new.public_id,new.product_id,new.slug,new.title,new.description,new.tags,
      new.source_facts_hash,new.eligible_until,new.public_display_json,new.display_sha256);
END;
CREATE TRIGGER catalog_member_sealed BEFORE INSERT ON catalog_public_members
WHEN EXISTS(SELECT 1 FROM catalog_projection_receipts WHERE catalog_revision=new.catalog_revision)
BEGIN SELECT RAISE(ABORT,'Public projection revision is sealed'); END;
CREATE TRIGGER catalog_projection_complete BEFORE INSERT ON catalog_projection_receipts
WHEN new.product_count!=(SELECT count(*) FROM catalog_public_members WHERE catalog_revision=new.catalog_revision)
BEGIN SELECT RAISE(ABORT,'Incomplete public projection'); END;
CREATE VIRTUAL TABLE catalog_public_products_fts USING fts5(
  title,description,tags,content='catalog_public_bodies',content_rowid='body_id',tokenize='unicode61'
);
CREATE TRIGGER catalog_public_ai AFTER INSERT ON catalog_public_bodies BEGIN
  INSERT INTO catalog_public_products_fts(rowid,title,description,tags) VALUES(new.body_id,new.title,new.description,new.tags);
END;
INSERT INTO catalog_public_products_fts(catalog_public_products_fts) VALUES('rebuild');
