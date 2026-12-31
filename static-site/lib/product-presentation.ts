/** Presentation only: the original merchant title and catalog copy stay intact. */
export function shortProductName(title: string): string {
  const clean = title.replace(/[®©™]/g, "").replace(/\s+/g, " ").trim();
  const parts = clean.split(/\s+[|–—]\s*|\s+-\s+|,|\s*\(|:\s+(?=how to\b)/i).map(part => part.trim());
  const object = /\b(?:mug|cup|shirt|socks?|hat|apron|towel|blanket|vase|statue|figurine|sculpture|tapestry|poster|print|plaque|lamp|light|box|button|toy|game|book|notebook|calendar|spatula|ladle|scraper|holder|bag|ring|toilet paper)\b/i;
  // A keyword-only prefix is not a product name; retain the actual object
  // from the same supplied title rather than inventing a replacement.
  const first = /\bgifts?\b/i.test(parts[0]) && !object.test(parts[0])
    ? parts.find(part => object.test(part)) || parts[0] : parts[0];
  // A short label can put the punch line or even the object after the comma.
  if (clean.length <= 60 && parts.length === 2 && clean.includes(",") && !/(?:\.{3}|…)$/.test(clean)) {
    const quoted = /“[^”]+”|"[^"]+"/.test(clean);
    if (first === parts[0] && (quoted || (!object.test(first) && object.test(parts[1])))) return clean;
  }
  const name = first.length >= 12 ? first : clean;
  // A clipped merchant suffix can leave a dangling connector. Drop only that
  // unfinished qualifier; do not guess missing words or clip a complete name.
  const beforeQualifier = name.replace(/\s+(?:with|for|and)\s*(?:\.{3}|…)$/i, "");
  return beforeQualifier.length >= 12 ? beforeQualifier : name;
}
