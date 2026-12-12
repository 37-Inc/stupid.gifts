-- Optional, rebuildable lookup only. Not a migration or publication receipt.
-- An unmatched or missing bucket uses the complete accepted snapshot.
CREATE TABLE catalog_detail_plan (
  bucket INTEGER PRIMARY KEY,
  version INTEGER NOT NULL,
  data_sha256 TEXT NOT NULL,
  code_sha TEXT NOT NULL,
  valid_before INTEGER NOT NULL,
  common_json TEXT NOT NULL CHECK(json_valid(common_json)),
  routes_json TEXT NOT NULL CHECK(json_valid(routes_json))
);
