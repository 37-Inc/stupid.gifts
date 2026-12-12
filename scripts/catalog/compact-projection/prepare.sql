-- Additive only. Keep the old table readable until every revision has been
-- verified. An integer key is stable across VACUUM, unlike an implicit rowid.
CREATE TABLE catalog_public_bodies (
  body_id INTEGER PRIMARY KEY,
  public_id TEXT NOT NULL,
  product_id TEXT NOT NULL REFERENCES products(id),
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  tags TEXT NOT NULL,
  source_facts_hash TEXT CHECK (source_facts_hash IS NOT NULL OR coalesce(
    (eligible_until IS NULL AND json_type(public_display_json,'$.eligibleUntil')='null'
      AND json_type(public_display_json,'$.indexable')='false'),0)),
  eligible_until TEXT,
  public_display_json TEXT NOT NULL CHECK (json_valid(public_display_json)),
  display_sha256 TEXT NOT NULL CHECK(length(display_sha256)=64),
  UNIQUE(body_id,public_id)
);
CREATE UNIQUE INDEX catalog_body_identity ON catalog_public_bodies(public_id,display_sha256,coalesce(source_facts_hash,''));
CREATE TRIGGER catalog_body_product BEFORE INSERT ON catalog_public_bodies
WHEN NOT EXISTS(SELECT 1 FROM products WHERE id=new.product_id AND public_id=new.public_id AND slug=new.slug)
  OR EXISTS(SELECT 1 FROM catalog_public_bodies WHERE body_id=new.body_id OR
    (public_id=new.public_id AND display_sha256=new.display_sha256 AND coalesce(source_facts_hash,'')=coalesce(new.source_facts_hash,'')))
BEGIN SELECT RAISE(ABORT,'Public identity mismatch'); END;
CREATE TRIGGER catalog_body_immutable BEFORE UPDATE ON catalog_public_bodies
BEGIN SELECT RAISE(ABORT,'Public projections are immutable'); END;
CREATE TRIGGER catalog_body_retained BEFORE DELETE ON catalog_public_bodies
BEGIN SELECT RAISE(ABORT,'Public body is retained'); END;

-- Each membership is a direct reference, never a chain of past editions.
-- A product has one immutable public ID and slug in products, so the key
-- below enforces a single entry per product and slug for the edition.
CREATE TABLE catalog_public_members (
  catalog_revision TEXT NOT NULL,
  public_id TEXT NOT NULL,
  body_id INTEGER NOT NULL,
  PRIMARY KEY(catalog_revision,public_id),
  FOREIGN KEY(body_id,public_id) REFERENCES catalog_public_bodies(body_id,public_id)
) WITHOUT ROWID;
CREATE TRIGGER catalog_member_unique BEFORE INSERT ON catalog_public_members
WHEN EXISTS(SELECT 1 FROM catalog_public_members WHERE catalog_revision=new.catalog_revision AND public_id=new.public_id)
BEGIN SELECT RAISE(ABORT,'Public member already exists'); END;
CREATE TRIGGER catalog_member_immutable BEFORE UPDATE ON catalog_public_members
BEGIN SELECT RAISE(ABORT,'Public projections are immutable'); END;
CREATE TRIGGER catalog_member_retained BEFORE DELETE ON catalog_public_members
BEGIN SELECT RAISE(ABORT,'Public member is retained'); END;

CREATE VIEW catalog_public_resolved AS
SELECT m.catalog_revision,m.public_id,b.product_id,b.slug,b.title,b.description,b.tags,
  b.source_facts_hash,b.eligible_until,b.public_display_json,b.display_sha256,b.body_id AS rowid
FROM catalog_public_members m JOIN catalog_public_bodies b ON b.body_id=m.body_id AND b.public_id=m.public_id;

-- Use the digest only as an index. A collision or mismatched indexed fields
-- must fail closed, not silently reuse a different body.
CREATE TRIGGER catalog_body_resolve INSTEAD OF INSERT ON catalog_public_resolved BEGIN
  INSERT INTO catalog_public_bodies(public_id,product_id,slug,title,description,tags,
      source_facts_hash,eligible_until,public_display_json,display_sha256)
    SELECT new.public_id,new.product_id,new.slug,new.title,new.description,new.tags,
      new.source_facts_hash,new.eligible_until,new.public_display_json,new.display_sha256
    WHERE NOT EXISTS(SELECT 1 FROM catalog_public_bodies WHERE public_id=new.public_id
      AND display_sha256=new.display_sha256 AND coalesce(source_facts_hash,'')=coalesce(new.source_facts_hash,''));
  INSERT INTO catalog_public_members(catalog_revision,public_id,body_id)
    VALUES(new.catalog_revision,new.public_id,(
      SELECT body_id FROM catalog_public_bodies
      WHERE public_id=new.public_id AND display_sha256=new.display_sha256
        AND coalesce(source_facts_hash,'')=coalesce(new.source_facts_hash,'')
        AND product_id=new.product_id AND slug=new.slug AND title=new.title
        AND description=new.description AND tags=new.tags AND source_facts_hash IS new.source_facts_hash
        AND eligible_until IS new.eligible_until AND public_display_json=new.public_display_json
    ));
END;
