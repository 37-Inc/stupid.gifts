/** ID-only editorial presentation; never product existence or supplier rights. */
export interface HomepageEdition {
  schemaVersion: 1;
  day: string;
  anchors: string[];
  rotation: string[];
}

/** Both local and hosted logs accept only known machine codes, never raw provider errors. */
const fallbackReasons=new Set([
  'homepage_saved_edition_unavailable','homepage_editor_state_unavailable','homepage_editor_source_changed',
  'homepage_brief_failed','homepage_selection_failed','homepage_validation_failed','homepage_save_failed',
  'editorial_dispatch_uncertain','editorial_storage_unconfirmed','editorial_response_invalid','editorial_response_incomplete',
  'editorial_homepage_invalid','editorial_homepage_repeated_design','editorial_weekly_anchor_changed',
  'editorial_homepage_anchors_invalid','editorial_homepage_replacements_invalid','editorial_homepage_too_few_picks',
  'editorial_homepage_timeout','editorial_homepage_rate_limited','editorial_homepage_image_error',
  'editorial_homepage_connection_error','editorial_homepage_provider_error',
  'editorial_homepage_missing_photo','editorial_homepage_insufficient','editorial_homepage_input_changed',
]);
export function homepageFallbackReason(reason:unknown,fallback='homepage_editor_unavailable'):string{
  return typeof reason==='string'&&fallbackReasons.has(reason)?reason:fallback;
}

/** Invalid optional curation falls back before reserving a catalog run. */
export function readHomepageEdition(value: unknown): HomepageEdition | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as HomepageEdition;
  if (Object.keys(v).sort().join(',') !== 'anchors,day,rotation,schemaVersion'
    || v.schemaVersion !== 1 || typeof v.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v.day)
    || !Number.isFinite(Date.parse(v.day)) || new Date(v.day).toISOString().slice(0, 10) !== v.day
    || !Array.isArray(v.anchors) || ![4, 6].includes(v.anchors.length)
    || !Array.isArray(v.rotation) || v.rotation.length + v.anchors.length !== 24) return null;
  const ids = [...v.anchors, ...v.rotation];
  if (ids.some(id => typeof id !== 'string' || !/^[a-zA-Z0-9._-]{1,100}$/.test(id))
    || new Set(ids).size !== ids.length) return null;
  return { schemaVersion: 1, day: v.day, anchors: [...v.anchors], rotation: [...v.rotation] };
}

/** Preserve existing six-anchor editions exactly. New editions move the four
 * weekly favorites one slot per Pacific edition, not per visit or rebuild. */
export function homepageOpening<T>(edition: HomepageEdition, picks: (ids: string[]) => T[]): T[] {
  const anchors = picks(edition.anchors), rotation = picks(edition.rotation);
  const offset = Math.floor(Date.parse(edition.day) / 86400000) % 6;
  const opening: T[] = [];
  for (let i = 0; i < 24; i++) {
    const favorite = edition.anchors.length === 6 ? [0, 1, 4, 8, 13, 19].includes(i) : i % 6 === offset;
    const item = favorite ? anchors.shift() ?? rotation.shift() : rotation.shift() ?? anchors.shift();
    if (item !== undefined) opening.push(item);
  }
  return opening;
}
