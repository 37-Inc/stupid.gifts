// Shared by indexed lookup and result ranking. Conversational filler must not
// turn "a gift for dad who likes golf" into matches for every "gift" or "for".
const FILLER = new Set("a an and are as at be buy can do find for from get gift gifts give good great he her him his i idea ideas in is it like likes looking love loves me my of on or our present presents she some something that the their them they this to want what where who with would you your".split(" "));
const RECIPIENTS = new Map([["him", "men"], ["her", "women"], ["father", "dad"], ["mother", "mom"]]);

// Keep humor words searchable in the index, including on multi-word titles.
export function catalogIndexTerms(query: string): string[] {
  const words = [...new Set((query.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
    .map(word => RECIPIENTS.get(word) || word))].slice(0, 20);
  const meaningful = words.filter(word => word.length >= 2 && !FILLER.has(word));
  return (meaningful.length ? meaningful : words).map(word => {
    if (word === 'puppies' || word === 'bunnies') return word.slice(0, -3) + 'y';
    if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3);
    return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
  });
}

// Use the same stemming here as on queries (including words ending in "s").
const GENERIC = new Set(catalogIndexTerms('funny gag novelty silly stupid unusual weird ridiculous someone'));

export function catalogSearchTerms(query: string): string[] {
  const terms = catalogIndexTerms(query);
  // "Funny golf gifts" needs golf candidates, but "funny gifts" still needs funny.
  const topics = terms.filter(term => !GENERIC.has(term));
  return topics.length ? topics : terms;
}

// Expand the query only. Each group still represents one requested concept.
// Put the literal term first so a related object cannot outrank an exact one.
const RELATED = new Map([
  ['cat', 'kitten'], ['dog', 'puppy'], ['rabbit', 'bunny'],
  ['necktie', 'tie'], ['tumbler', 'cup'], ['prank', 'gag'],
  ['golfer', 'golf'], ['gardener', 'garden'], ['gamer', 'game'], ['camper', 'camp'],
  ['cyclist', 'bike'], ['drummer', 'drum'], ['barbeque', 'barbecue'],
]);

for (const [a, b] of [['bbq', 'barbecue'], ['bicycle', 'bike'], ['sofa', 'couch'],
  ['pajama', 'pyjama'], ['airplane', 'aeroplane'], ['kid', 'children'], ['teen', 'teenager']]) {
  RELATED.set(a, b);
  RELATED.set(b, a);
}

function relatedTerm(term: string): string | undefined {
  // After dropping plural -s, parties and cookies end alike. Keep the literal
  // spelling first, then try the other spelling as a whole word.
  if (RELATED.has(term)) return RELATED.get(term);
  if (term.length >= 4 && term.endsWith('ie')) return term.slice(0, -2) + 'y';
  if (/[b-df-hj-np-tv-z]y$/.test(term)) return term.slice(0, -1) + 'ie';
  if (/(?:sh|ch|ss|x|z)e$/.test(term)) return term.slice(0, -1);
  if (/(?:sh|ch|ss|x|z)$/.test(term)) return term + 'e';
}

// Some fan nicknames append -ie to a surname. Require a full name and
// media context to avoid guessing from arbitrary word endings.
export function fanAlias(term: string) {
  if (!/^[a-z]{5,}ie$/.test(term)) return;
  const stem = term.slice(0, -2);
  const name = new RegExp('\\b[A-Z][a-z]+ ' + stem[0].toUpperCase() + stem.slice(1) + '\\b');
  const media = /\b(album|artist|band|book|concert|fan|film|movie|music|record|song|tour|vinyl)s?\b/i;
  return { stem, matches({title, description}: {title: string; description: string}) {
    return (name.test(title) || name.test(description)) && media.test(title + ' ' + description);
  }};
}

// Bare numbers can be prices or sizes. Only interpret explicit age phrases.
const AGE = /\b(?:(?:age|turning) (\d{1,2})|(\d{1,2})(?: ?(?:yo|y o|yrs? olds?|years? olds?)|(?:st|nd|rd|th)(?= birthday)))\b/;
const CONTEXT = new Set('birthday boy girl kid child children toddler teen teenager tween youth son daughter grandson granddaughter nephew niece mom dad husband wife men women'.split(' '));
export const YOUTH = /\b(?:kids?|child|children|toddlers?|teens?|teenagers?|tweens?|youth|for (?:my |a )?(?:(?:little|young) )?(?:boys?|girls?))\b/;

export function catalogQuery(query: string) {
  const text = query.normalize('NFKC').toLowerCase().replace(/[-‐‑–/\s]+/g, ' ');
  const recipient = text.replace(/\bfrom .+?(?= for |$)/, '');
  const match = AGE.exec(recipient);
  const age = match ? Number(match[1] ?? match[2]) : undefined;
  const child = age !== undefined ? age < 18 : YOUTH.test(recipient);
  // Don't fill a specific request with unrelated gifts for the same audience.
  // Only search by age group when no interests remain after removing context.
  const audience = age !== undefined && age >= 13 ? 'teen' : 'kid';
  const base = child ? text.replace(AGE, '').replace(/\b(?:little|young) (?=girl|boy|child|kid)/, '') : text;
  const needsAudience = child && !/\b(?:kids?|children|teens?|teenagers?)\b/.test(base);
  const terms = catalogSearchTerms(needsAudience ? base + ' ' + audience : base);
  const groups = terms.map(term => {
    const related = relatedTerm(term);
    return related ? [term, related] : [term];
  });
  const interests = groups.filter(([term]) => !CONTEXT.has(term));
  return {
    child, age,
    groups: child && interests.length ? interests : groups,
    interests: child || interests.length < groups.length ? interests : [],
  };
}

export function catalogTermGroups(query: string): string[][] {
  return catalogQuery(query).groups;
}
