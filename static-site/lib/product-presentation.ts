/** Complete names (including staff and reviewed titles) are already ready to show.
 * Only rescue an obviously clipped legacy subtitle while it awaits review. */
export function shortProductName(title: string): string {
  if (!/(?:\.{3}|…)\s*$/.test(title)) return title;
  const [first] = title.split(/\s+[|–—-]\s+|,\s+|\s+\(|:\s+how to\b/i);
  const name = first.replace(/\s+(?:with|for|and)\s*(?:\.{3}|…)\s*$/i, "").trim();
  return name.length >= 12 ? name : title;
}
