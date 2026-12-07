import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { getGiftGuideFaqs } from '../lib/gift-guide-editorial.ts';

const giftGuidesPath = new URL('../lib/gift-guide-definitions.ts', import.meta.url);

test('page-specific FAQ overrides replace the shared fallback', () => {
  const guide = {
    title: 'Funny Gifts for Coworkers',
    intro: 'Office gifts need a narrow lane.',
    faqs: [
      {
        question: 'What makes a funny coworker gift office-safe?',
        answer: 'Use a harmless work routine as the joke.',
      },
      {
        question: 'What is a good funny gift for a boss?',
        answer: 'Choose a modest team gift with no personal edge.',
      },
    ],
  };
  const faqs = getGiftGuideFaqs(guide);
  assert.equal(faqs.length, 2);
  assert.equal(faqs[0].question, 'What makes a funny coworker gift office-safe?');
  assert.match(faqs[1].answer, /team gift/i);
});

test('guides without overrides keep the shared three-question fallback', () => {
  const guide = {
    title: 'Weird Kitchen Gadgets',
    intro: 'Useful once and funny every time.',
  };

  assert.equal(getGiftGuideFaqs(guide).length, 3);
  assert.match(getGiftGuideFaqs(guide)[0].question, /what makes a good weird kitchen gadgets/i);
});

test('the dad guide answers observed dad-joke and hobby intent with specific guidance', async () => {
  const source = await readFile(giftGuidesPath, 'utf8');
  const dadGuide = source.match(/slug: 'funny-gifts-for-dads',[\s\S]*?\n  \},\n  \{\n    slug: 'weird-kitchen-gadgets'/)?.[0];

  assert.ok(dadGuide);
  assert.match(dadGuide, /metadataTitle: 'Funny Dad Gifts and Dad Joke Gifts'/);
  assert.match(dadGuide, /thermostat.*coffee.*home repair.*grill/);
  assert.match(dadGuide, /sizes, brands, or technical preferences/);
  assert.match(dadGuide, /slug: 'funny-gifts-for-dads-who-fish'/);
  assert.match(dadGuide, /slug: 'weird-kitchen-gadgets'/);
  assert.match(dadGuide, /slug: 'funny-golf-gifts'/);
  assert.match(dadGuide, /recognize the hobby/);
});

test('the kitchen guide answers observed funny-kitchen intent with practical constraints', async () => {
  const source = await readFile(giftGuidesPath, 'utf8');
  const kitchenGuide = source.match(/slug: 'weird-kitchen-gadgets',[\s\S]*?\n  \},\n  \{\n    slug: 'novelty-desk-toys'/)?.[0];

  assert.ok(kitchenGuide);
  assert.match(kitchenGuide, /metadataTitle: 'Funny Kitchen Gadgets and Weird Kitchen Gifts'/);
  assert.match(kitchenGuide, /cutting pizza.*grating cheese.*serving snacks.*hot pan.*making coffee/);
  assert.match(kitchenGuide, /size, materials, heat limits, moving parts/);
  assert.match(kitchenGuide, /Dishwasher-safe.*maker actually says it/);
  assert.match(source, /'weird-kitchen-gadgets': \[\[[\s\S]*pizza cutter[\s\S]*cheese grater[\s\S]*egg separator[\s\S]*jar scraper/);
  assert.match(kitchenGuide, /slug: 'funny-cooking-gifts'/);
  assert.match(kitchenGuide, /slug: 'funny-hostess-gifts'/);
  assert.match(kitchenGuide, /How do I avoid giving a weird kitchen tool that becomes clutter/);
});

test('holiday guides have distinct selections and link to the other exchange formats', async () => {
  const { getGiftGuide } = await import('../lib/gift-guide-definitions.ts');
  const secret = getGiftGuide('secret-santa-gag-gifts');
  const dirty = getGiftGuide('dirty-santa-gifts');
  const links = guide => guide.editorialSections.flatMap(section => section.links.map(link => link.slug));
  assert.ok(links(secret).includes('funny-gifts-for-coworkers'));
  assert.ok(links(secret).includes('white-elephant-gifts'));
  assert.ok(links(dirty).includes(secret.slug));
  assert.ok(secret.curatedProductIds.length && dirty.curatedProductIds.length);
  assert.notDeepEqual(secret.curatedProductIds, dirty.curatedProductIds);
  for (const guide of [secret, dirty]) {
    assert.ok(!guide.includeKeywordMatches);
    for (const id of guide.curatedProductIds) assert.ok(guide.pickNotes[id]?.trim());
  }
});
