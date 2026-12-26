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
  ['necktie', 'tie'], ['tumbler', 'cup'], ['prank', 'gag'], ['bbq', 'barbecue'],
]);

export function catalogTermGroups(query: string): string[][] {
  return catalogSearchTerms(query).map(term => {
    const related = RELATED.get(term);
    return related ? [term, related] : [term];
  });
}
