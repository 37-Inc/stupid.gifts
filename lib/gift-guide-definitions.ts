import type { GiftGuideFaq } from './gift-guide-editorial';

// Pure canonical guide content and focus evidence, shared by live and static apps.
export interface GiftGuideDefinition {
  slug: string;
  title: string;
  subtitle: string;
  metadataTitle?: string;
  h1: string;
  description: string;
  intro: string;
  keywords: string[];
  /** Ordered editorial picks, resolved against the currently eligible catalog. */
  curatedProductIds?: readonly string[];
  /** Why a pick fits this guide. Never replaces the shared product description. */
  pickNotes?: Readonly<Record<string, string>>;
  /** Keep automatic matches after the editorial picks instead of showing only the picks. */
  includeKeywordMatches?: boolean;
  editorialHeading?: string;
  editorialAside?: string;
  editorialSections?: GiftGuideEditorialSection[];
  faqs?: GiftGuideFaq[];
}

export interface GiftGuideEditorialSection {
  title: string;
  paragraphs: string[];
  links?: Array<{
    slug: string;
    label: string;
  }>;
}

// A guide's broad keywords are useful for recall, but they are not all equally
// distinctive. These focus groups define the concrete evidence that should be
// present in the merchant title before a product leads a guide. Every group
// must match; terms within a group are alternatives. Keeping this separate
// from generated catalog copy prevents optimistic enrichment from making the
// same generic products lead dozens of pages.
export const giftGuideFocusKeywordGroups: Record<string, string[][]> = {
  'white-elephant-gifts': [['white elephant']],
  'funny-gifts-for-coworkers': [['coworker', 'coworkers']],
  'funny-gifts-for-dads': [['dad', 'father', 'grandpa']],
  'weird-kitchen-gadgets': [[
    'kitchen gadget',
    'kitchen tool',
    'kitchen utensil',
    'pizza cutter',
    'cheese grater',
    'egg separator',
    'jar scraper',
    'microwave cleaner',
    'spoon rest',
    'garlic press',
    'tea strainer',
    'toothpick holder',
    'oven mitt',
  ]],
  'novelty-desk-toys': [['desk toy', 'desktop toy', 'fidget']],
  'secret-santa-gag-gifts': [['secret santa']],
  'funny-gifts-for-dads-who-fish': [['fish', 'fishing', 'tackle']],
  'cat-lover-gag-gifts': [['cat', 'cats', 'kitten', 'kitty']],
  'dog-lover-gag-gifts': [['dog', 'dogs', 'puppy', 'canine']],
  'prank-gifts-for-friends': [['prank', 'fake']],
  'funny-birthday-gag-gifts': [['birthday']],
  'funny-retirement-gifts': [['retirement', 'retired', 'retiree']],
  'funny-gifts-for-bosses': [['boss', 'manager']],
  'office-prank-gifts': [['office', 'coworker', 'workplace'], ['prank']],
  'funny-coffee-mugs': [['coffee'], ['mug', 'cup', 'tumbler']],
  'weird-bathroom-gifts': [['bathroom', 'toilet', 'restroom']],
  'funny-poop-gifts': [['poop', 'fart', 'potty', 'shart', 'turd']],
  'funny-housewarming-gifts': [['housewarming', 'new home']],
  'funny-stocking-stuffers': [['stocking stuffer', 'stocking stuffers']],
  'white-elephant-gifts-for-adults': [['white elephant'], ['adult', 'adults', 'men', 'women']],
  'gifts-for-people-who-have-everything': [['have everything', 'has everything', 'hard to shop']],
  'funny-gifts-for-men': [['men', 'man', 'husband', 'boyfriend']],
  'funny-gifts-for-women': [['women', 'woman', 'wife', 'girlfriend']],
  'sarcastic-gifts': [['sarcastic', 'snark', 'snarky']],
  'funny-cooking-gifts': [['cooking', 'cook', 'chef']],
  'weird-home-decor-gifts': [['home decor', 'house decor', 'room decor', 'wall decor']],
  'optical-illusion-decor-gifts': [['optical illusion', 'illusion']],
  'funny-gifts-for-teachers': [['teacher', 'school', 'classroom']],
  'funny-gifts-for-nurses': [['nurse', 'nurses', 'nursing']],
  'funny-book-lover-gifts': [['book', 'books', 'bookmark', 'bookmarks', 'book lover', 'bookish', 'reader', 'reading']],
  'funny-sports-fan-gifts': [['sports fan', 'game day', 'football fan', 'soccer fan', 'baseball fan', 'basketball fan']],
  'funny-wine-gifts': [['wine']],
  'funny-bath-gifts': [['bath', 'spa'], ['bath bomb', 'soap', 'self care', 'relaxation', 'shower']],
  'adult-coloring-book-gifts': [['coloring book', 'colouring book']],
  'funny-halloween-gifts': [['halloween', 'spooky', 'horror']],
  'funny-christmas-gifts': [['christmas']],
  'funny-valentines-gifts': [['valentine', 'valentines']],
  'funny-gifts-for-moms': [['mom', 'mother', 'mama']],
  'funny-gifts-for-gamers': [['gamer', 'gaming', 'video game', 'controller']],
  'funny-golf-gifts': [['golf', 'golfer']],
  'funny-gardening-gifts': [['garden', 'gardening', 'gardener', 'plant lover']],
  'funny-hostess-gifts': [['hostess', 'host gift', 'host gifts', 'party host']],
};

export function keywordPattern(keyword: string): RegExp {
  const words = keyword.toLowerCase().match(/[a-z0-9]+/g) || [];
  if (!words.length) return /(?!)/;
  return new RegExp(
    `(^|[^\\p{L}\\p{N}])${words.join("[^\\p{L}\\p{N}]+")}([^\\p{L}\\p{N}]|$)`,
    "iu",
  );
}

export function guideTitleMatcher(guide: GiftGuideDefinition) {
  const groups = (giftGuideFocusKeywordGroups[guide.slug] || [guide.keywords.slice(0, 1)])
    .map(group => group.map(keywordPattern));
  return (title: string) => groups.every(group => group.some(pattern => pattern.test(title)));
}

// One ordered list keeps the guide notes attached to the right gifts when a pick drops out.
function reviewedPicks(intro: string, picks: [id: string, note: string][]) {
  return {
    intro,
    description: intro,
    curatedProductIds: picks.map(([id]) => id),
    pickNotes: Object.fromEntries(picks),
  };
}

export const giftGuides: GiftGuideDefinition[] = [
  {
    slug: 'white-elephant-gifts',
    title: 'Funny White Elephant Gifts',
    subtitle: 'For a room full of relatives, coworkers and people you just met.',
    metadataTitle: 'Funny White Elephant Gifts for Family and Work',
    h1: 'Funny white elephant gifts worth stealing',
    keywords: ['white elephant', 'secret santa', 'party', 'exchange', 'holiday', 'funny', 'gag'],
    ...reviewedPicks(
      'The best white elephant gifts make the whole room laugh. Then someone who swore they didn’t want one steals it on the very next turn.',
      [
        ['B0G9M9XPSX', 'Bring it with one long-stemmed rose. Say nothing.'],
        ['B082SHCSH6', 'The first person to wrap up in it will be very hard to negotiate with.'],
        ['0762463880', 'Challenge the next person who tries to steal it to a feat of strength.'],
        ['B0H3P21YPW', 'Wrap it like a treasured family portrait.'],
        ['B0HTH638Z6', 'Best opened immediately before the family dinner.'],
        ['B0BVM3SZD3', 'Fill it with goldfish crackers.'],
        ['B07VLBVQBP', 'Give it a wooden spoon to hold before you wrap it.'],
        ['B0C2N6XDM1', 'For a loud party. Or the exact moment a quiet party becomes one.'],
      ],
    ),
    editorialHeading: 'Picking for a mixed crowd',
    editorialSections: [
      {
        title: 'The steal test',
        paragraphs: [
          'Picture two people reaching for the same gift. One wants to see the look on a friend’s face. The other already knows where it’s going in the kitchen.',
        ],
        links: [
          { slug: 'funny-gifts-for-coworkers', label: 'Shopping for the office?' },
          { slug: 'white-elephant-gifts-for-adults', label: 'Want a ruder exchange?' },
          { slug: 'dirty-santa-gifts', label: 'More Dirty Santa picks' },
          { slug: 'secret-santa-gag-gifts', label: 'Drew a name? Try Secret Santa' },
        ],
      },
    ],
    faqs: [
      {
        question: 'What if I barely know anyone at the swap?',
        answer: 'Pick a useful gift that looks ridiculous. The joke should work from across the room, even for the new hire.',
      },
      {
        question: 'How much should I spend?',
        answer: 'Ask the host for the limit and check the current price before buying. If you tuck a gift card inside, count that too.',
      },
    ],
  },
  {
    slug: 'funny-gifts-for-coworkers',
    title: 'Funny Gifts for Coworkers',
    subtitle: 'For the people who know what you really meant by “per my last email.”',
    metadataTitle: 'Funny Gifts for Coworkers and Office Secret Santa',
    h1: 'Funny gifts for coworkers',
    keywords: ['coworker', 'office', 'desk', 'boss', 'meeting', 'work', 'safe'],
    ...reviewedPicks(
      'Shopping for office Secret Santa? Pick a gift that makes your coworker laugh on Friday and earns a permanent spot on their desk by Monday.',
      [
        ['B0H2WPYYF4', 'Write “tiny favor” on the first flame.'],
        ['B0HTH2XRD5', 'For your lunch buddy. Not your direct report.'],
        ['B0FR5J39PR', 'Let the frog make the face you can’t make on camera.'],
        ['B0H2TW8LZ9', 'Write “Talk to the goose” and go to lunch.'],
        ['0762460806', 'For the five seconds between “per my last email” and Send.'],
        ['B09T39W736', 'For the golfer who has time for one hole before the next call.'],
        ['B0BGXLMHRV', 'Give the unofficial office therapist someone to refer you to.'],
        ['076248229X', 'For the friend who had to come into the office twice this month.'],
      ],
    ),
    editorialHeading: 'Who’s opening it?',
    editorialSections: [
      {
        title: 'Drawing a name you barely know?',
        paragraphs: [
          'Pick something they can use without being in on a joke. A pad of notes works even if you’ve only met on Zoom. Save the tiny violin for someone who already complains to you for sport.',
        ],
        links: [
          { slug: 'secret-santa-gag-gifts', label: 'Secret Santa gifts' },
          { slug: 'funny-gifts-for-bosses', label: 'Gifts for a boss' },
        ],
      },
      {
        title: 'Buying for your work best friend?',
        paragraphs: [
          'Bookmark a page in How to Look Busy and label it “Required training.” Bonus points if you can get it into a company envelope.',
        ],
        links: [
          { slug: 'novelty-desk-toys', label: 'Desk toys' },
          { slug: 'office-prank-gifts', label: 'Office pranks' },
        ],
      },
    ],
    faqs: [
      {
        question: 'What’s safe to open at an office party?',
        answer: 'Make the printer, the deadline or the meeting the joke. If you have to explain something private about your coworker for it to be funny, pick another gift.',
      },
      {
        question: 'What if I drew my boss?',
        answer: 'Stick to the exchange budget and a hobby they talk about. Golf pens for a golfer are a much safer bet than a book about pretending to work.',
      },
    ],
  },
  {
    slug: 'funny-gifts-for-dads',
    title: 'Funny Gifts for Dads',
    subtitle: 'Give him some new material. You’ve heard the old stuff.',
    metadataTitle: 'Funny Dad Gifts and Dad Joke Gifts',
    h1: 'Funny dad gifts for birthdays, holidays, and bad puns',
    ...reviewedPicks(
      'What does Dad insist on doing himself? Start with the home repairs, the weekend grilling or the jokes he tells before anyone else is awake.',
      [
        ['B0BYNCRTBB', 'For the dad who needs a wrench even on a coffee break.'],
        ['B0CRRWZHK1', 'He already counts the spare rolls. Give him a flock to look after.'],
        ['1492675377', 'Bookmark a joke he hasn’t told you yet. This may take a while.'],
        ['B071DVYV82', 'For the angler who tells you how big dinner was before it got away.'],
      ],
    ),
    includeKeywordMatches: true,
    keywords: ['dad', 'father', 'grandpa', 'pun', 'joke', 'gadget', 'grill'],
    editorialHeading: 'Pick the dad before the punchline',
    editorialAside: 'Dad joke, hobby joke, or useful oddity?',
    editorialSections: [
      {
        title: 'Decide what kind of funny dad gift you mean',
        paragraphs: [
          'A dad-joke gift works when the joke sounds like something he would actually say. A birthday or Christmas gift can be broader, but it should still point to a real habit: guarding the thermostat, making coffee before conversation, narrating a home repair, or treating the grill like a control panel.',
          'Skip a generic “best dad” object unless the object itself fits his routine. A small practical novelty usually lasts longer than a punchline printed on something he will never use, and a specific joke feels chosen even when the gift is inexpensive.',
        ],
        links: [
          { slug: 'funny-coffee-mugs', label: 'Browse funny coffee mugs' },
          { slug: 'sarcastic-gifts', label: 'Find drier, more sarcastic gifts' },
        ],
      },
      {
        title: 'Use hobbies to narrow the field—not to fake expertise',
        paragraphs: [
          'Fishing, grilling, golf, gardening, and tinkering are useful filters only when they describe this dad. If you know his setup well enough to choose compatible gear, a genuinely useful tool can carry the joke. If you do not, stay adjacent: a funny mug, desk object, serving tool, or harmless accessory avoids guessing at sizes, brands, or technical preferences.',
          'For a grandpa, father-in-law, or newer dad you do not know as well, choose the lowest-pressure version of the idea. The gift should be easy to understand, easy to keep, and funny without asking him to perform a stereotype for the room.',
        ],
        links: [
          { slug: 'funny-gifts-for-dads-who-fish', label: 'Choose a fishing-dad gift' },
          { slug: 'weird-kitchen-gadgets', label: 'Compare useful kitchen oddities' },
          { slug: 'funny-golf-gifts', label: 'Browse funny golf gifts' },
        ],
      },
    ],
    faqs: [
      {
        question: 'What makes a good funny gift for a dad?',
        answer: 'Start with a real habit, hobby, or running joke, then choose an object he can understand and use without a long explanation. Specificity matters more than shock value: a modest gift tied to his coffee routine, workshop, grill, fishing habit, or favorite terrible pun usually feels more personal than a generic dad slogan.',
      },
      {
        question: 'What is a good funny birthday gift for Dad?',
        answer: 'A birthday is a good excuse for a practical novelty with one clear joke, such as an odd desk object, exaggerated everyday tool, or mug that fits an existing routine. Avoid clothing sizes and specialized hobby gear unless you know exactly what he uses.',
      },
      {
        question: 'Should I buy a fishing or grilling gift for Dad?',
        answer: 'Only if fishing or grilling is genuinely his thing. Buy technical gear when you know the required size, brand, or setup; otherwise choose a funny adjacent item that does not need to fit his equipment. The goal is to recognize the hobby, not prove that every dad has the same one.',
      },
    ],
  },
  {
    slug: 'weird-kitchen-gadgets',
    title: 'Weird Kitchen Gadgets',
    subtitle: 'Tools that look like a joke until you need one.',
    metadataTitle: 'Funny Kitchen Gadgets and Weird Kitchen Gifts',
    h1: 'Funny kitchen gadgets that earn drawer space',
    ...reviewedPicks(
      'Pick a job your cook does every week, from peeling potatoes to slicing Friday night pizza. Then find the strangest tool for it.',
      [
        ['B07VLBVQBP', 'For the cook who leaves a spoon-shaped puddle of tomato sauce on the counter.'],
        ['B0DC6FG4XX', 'Give the family mashed-potato champion a knighthood.'],
        ['B001XSFW42', 'For the friend who measures twice and still cuts eight uneven slices.'],
        ['B094NTCSDJ', 'For a baker with a strong stomach. The egg white comes out of the beak.'],
      ],
    ),
    includeKeywordMatches: true,
    keywords: ['kitchen', 'cook', 'cooking', 'mug', 'coffee', 'ramen', 'food'],
    editorialHeading: 'Make the weird part do some work',
    editorialAside: 'Usefulness, cleanup, and kitchen fit',
    editorialSections: [
      {
        title: 'Choose useful weird, not decorative weird',
        paragraphs: [
          'Start with a kitchen job the recipient already does: cutting pizza, grating cheese, serving snacks, protecting a hand from a hot pan, or making coffee. A funny shape can make that familiar task more memorable. An object with no clear job has to compete for counter or cabinet space after the first laugh.',
          'A novelty mug or serving piece still counts as useful when it fits an existing routine. For a small kitchen, favor one compact tool with an obvious purpose over a large single-use machine. For an experienced cook, avoid novelty versions of specialized gear unless you know the tool will suit the way they cook.',
        ],
        links: [
          { slug: 'funny-cooking-gifts', label: 'Browse funny gifts for cooks' },
          { slug: 'funny-coffee-mugs', label: 'Choose a mug for a real coffee routine' },
        ],
      },
      {
        title: 'Check the boring details before the joke',
        paragraphs: [
          'Look at size, materials, heat limits, moving parts, and the cleaning instructions on the current retailer listing. Dishwasher-safe is useful only when the maker actually says it; otherwise assume the recipient may need to wash an oddly shaped object by hand. Skip tools that appear difficult to dry, sharpen, or fit into a normal drawer.',
          'Match the gadget to the handoff as well as the cook. A visually ridiculous but functional tool can work in a white elephant exchange because the room understands it quickly. A host gift should be smaller and low-pressure, while a close friend can receive the stranger object that connects to a shared meal or kitchen habit.',
        ],
        links: [
          { slug: 'white-elephant-gifts', label: 'Apply the white elephant steal test' },
          { slug: 'funny-hostess-gifts', label: 'Compare low-pressure host gifts' },
        ],
      },
    ],
    faqs: [
      {
        question: 'What makes a funny kitchen gadget a good gift?',
        answer: 'It should have one obvious kitchen job, a joke or shape the recipient will understand quickly, and a realistic place to live after the gift is opened. A useful oddity usually lasts longer than a decorative prop or bulky single-use appliance.',
      },
      {
        question: 'How do I avoid giving a weird kitchen tool that becomes clutter?',
        answer: 'Choose a task the recipient already does, then check the product dimensions, materials, cleaning instructions, and storage needs on the current listing. Compact hand tools, mugs, and serving pieces are generally easier to keep than countertop machines or gadgets with many loose parts.',
      },
      {
        question: 'Are practical kitchen gifts still funny enough for a gag exchange?',
        answer: 'Yes. A familiar tool with an exaggerated shape, visual pun, or surprising mechanism can read immediately across the room and still be useful afterward. For a mixed group, avoid jokes about bodies, diets, health, or cooking ability.',
      },
    ],
  },
  {
    slug: 'novelty-desk-toys',
    title: 'Novelty Desk Toys',
    subtitle: 'Something to do with your hands while the meeting runs over.',
    h1: 'Novelty desk toys for bored hands and bad meetings',
    ...reviewedPicks(
      'How close is the next desk? Pick a fidget for a shared office or give someone who works from home a very loud new colleague.',
      [
        ['B0CYKK1167', 'Ask it “Could this meeting have been an email?” and accept the ruling.'],
        ['B0D4DXSDRW', 'For the pen spinner who keeps losing pens under the desk.'],
        ['B0FZDRNRH4', 'For the coworker who always remembers to hit mute.'],
        ['B0BGXLMHRV', 'Point his tiny chair at the inbox. He should see what you’re dealing with.'],
      ],
    ),
    includeKeywordMatches: true,
    keywords: ['desk', 'toy', 'office', 'fidget', 'work', 'meeting', 'gadget'],
  },
  {
    slug: 'secret-santa-gag-gifts',
    title: 'Secret Santa Gag Gifts',
    subtitle: 'For the name you pulled and the person you barely know.',
    metadataTitle: 'Funny Secret Santa Gifts for Coworkers and Friends',
    h1: 'Funny Secret Santa gifts by personality',
    keywords: ['secret santa', 'holiday', 'christmas', 'office-safe', 'coworker', 'party', 'gag'],
    ...reviewedPicks(
      'Drew the gym regular? Give them a workout for one finger. From birdwatchers to reluctant coworkers, here’s a Secret Santa gift for the person on your slip.',
      [
        ['0762463880', 'For the gym regular. Write “Never skip thumb day” on the tag.'],
        ['1452174032', 'For the birder who can identify a warbler by ear and still holds a grudge against a particular goose.'],
        ['B001XSFW42', 'For the friend who owns every power tool. Deliver it in an empty pizza box.'],
        ['B009SQQB6O', 'For the coworker who gets every stray assignment. Stamp the wrapping paper first.'],
        ['B094NTCSDJ', 'For the baker. The egg white comes out of the chicken’s mouth.'],
        ['B09T39W736', 'For the golfer. Make the card a scorecard for the first round at their desk.'],
        ['B0FR5J39PR', 'For the quiet one on video calls. The frog can handle the reaction shots.'],
        ['076248229X', 'For your favorite complainer. Include a list of your own grievances to play it over.'],
      ],
    ),
    editorialHeading: 'Buying for one person',
    editorialSections: [
      {
        title: 'What if you barely know them?',
        paragraphs: [
          'Think of one thing you’ve seen them do. A stack of takeout boxes is enough to go on. Save the “Not My Job” stamp for someone who’s already made that joke in front of the boss.',
        ],
        links: [
          { slug: 'funny-gifts-for-coworkers', label: 'More coworker gifts' },
          { slug: 'funny-gifts-for-bosses', label: 'Drew your boss?' },
          { slug: 'white-elephant-gifts', label: 'Swapping instead? Try white elephant gifts' },
        ],
      },
    ],
    faqs: [
      {
        question: 'How much should I spend on Secret Santa?',
        answer: 'Use the organizer’s limit. Check the current price before ordering, and count any extras. A handwritten joke costs nothing.',
      },
      {
        question: 'Are Secret Santa and white elephant gifts the same?',
        answer: 'In Secret Santa you draw a name and buy for that person. If anyone can steal the gift, pick a joke the whole room gets.',
      },
    ],
  },
  {
    slug: 'dirty-santa-gifts',
    title: 'Dirty Santa Gifts',
    subtitle: 'Make the next player put down their perfectly good gift and steal yours.',
    metadataTitle: 'Funny Dirty Santa Gifts Worth Stealing',
    h1: 'Dirty Santa gifts worth stealing',
    keywords: ['dirty santa', 'white elephant', 'holiday', 'christmas', 'party', 'exchange', 'gag'],
    ...reviewedPicks(
      'The best Dirty Santa gifts get stolen before the wrapping paper hits the floor. Give yours a job during the swap and see who tries to keep it.',
      [
        ['B0CYKK1167', 'Ask the pickle, “Should I steal this?” Agree in advance whether its ruling is final.'],
        ['B0CRRWZHK1', 'Put a roll on each sheep. Wrap the whole flock together.'],
        ['B0FZDRNRH4', 'Appoint the goat to announce every theft. Best for a room without a sleeping baby.'],
        ['B08TJ1BSDV', 'Slip the cover over a spare cushion so the cowboy can watch the rest of the game.'],
        ['B07VLBVQBP', 'Give the crab a wooden spoon. Whoever holds it gets to read the rules.'],
        ['B0BHY3K6ZL', 'Label the package “Two drumsticks.” Keep it away from the buffet.'],
        ['0762460806', 'Offer a tiny rematch to the person who just lost their gift.'],
        ['B0HTCBDVYJ', 'Adults only. Wrap it like a serious gardening manual and see who asks for it back.'],
      ],
    ),
    editorialHeading: 'Picking for the swap',
    editorialSections: [
      {
        title: 'Does a Dirty Santa gift have to be rude?',
        paragraphs: [
          'No. The dirty part is stealing a gift someone else just opened. For a family swap, the sheep work without a single double meaning. Save the pencil book for friends.',
        ],
        links: [
          { slug: 'white-elephant-gifts', label: 'More gifts for a mixed crowd' },
          { slug: 'white-elephant-gifts-for-adults', label: 'Ruder gifts for an adults-only swap' },
          { slug: 'secret-santa-gag-gifts', label: 'Buying for one assigned person instead?' },
        ],
      },
    ],
    faqs: [
      {
        question: 'How do you play Dirty Santa?',
        answer: 'Everyone brings a wrapped gift and draws a number. On your turn, open a present or steal one that’s already open. If yours gets taken, you pick again. Ask the host about the spending limit, how many times a gift can move, and whether the first player gets a final steal.',
      },
    ],
  },
  {
    slug: 'funny-gifts-for-dads-who-fish',
    title: 'Funny Gifts for Dads Who Fish',
    subtitle: 'For the man who still talks about the one that got away.',
    h1: 'Funny gifts for dads who fish, tinker, and already own enough gear',
    description: 'Shop funny fishing dad gifts, practical gag gifts, and oddball finds for dads who already have the basics.',
    intro: 'For the dad who has a tackle box, a favorite chair, and a story about the one that got away. These lean practical, punny, and easy to hand over.',
    keywords: ['dad', 'father', 'fishing', 'fish', 'tackle', 'outdoor', 'gadget', 'joke'],
  },
  {
    slug: 'cat-lover-gag-gifts',
    title: 'Cat Lover Gag Gifts',
    subtitle: 'For people who live in a house their cat owns.',
    h1: 'Cat lover gag gifts for people with very specific taste',
    description: 'Find funny cat gifts, cat lover gag gifts, and oddball pet-themed products from the goose.gifts catalog.',
    intro: 'Cat people appreciate specificity. The best gag gift feels like it was chosen by someone who knows the exact household dynamic.',
    keywords: ['cat', 'cats', 'cat-lovers', 'pet', 'pets', 'book', 'coffee', 'gag'],
  },
  {
    slug: 'dog-lover-gag-gifts',
    title: 'Dog Lover Gag Gifts',
    subtitle: 'For the person who signs the dog’s name on every card.',
    h1: 'Dog lover gag gifts for proud pet people',
    description: 'Browse funny dog gifts, dog dad and dog mom finds, pet gag gifts, and silly catalog picks.',
    intro: 'Dog gifts can be sweet, practical, or completely unnecessary. The best ones make the owner laugh before the dog investigates.',
    keywords: ['dog', 'dogs', 'dog-lovers', 'pet', 'pets', 'dad', 'mom', 'treat'],
  },
  {
    slug: 'prank-gifts-for-friends',
    title: 'Prank Gifts for Friends',
    subtitle: 'A few seconds of panic, followed by a much longer laugh.',
    h1: 'Prank gifts for friends who can take the joke',
    ...reviewedPicks(
      'For a friend who reads every word on the box, hide a real present in fake packaging. For the one who tears right in, pick a prank that goes off when the lid opens.',
      [
        ['B0757WW6KB', 'Hide a perfectly sensible housewarming gift inside. Let them read the age recommendation.'],
        ['B07H75BJWW', 'For the friend who always gets called in to catch the spider.'],
        ['B00A26IUJK', 'Put a treat inside for the dog. The promise of clean floors is for the owner.'],
        ['B01KR3SAIS', 'For the newlyweds who want to reenact the proposal with sound effects.'],
      ],
    ),
    includeKeywordMatches: true,
    keywords: ['prank', 'fake', 'friend', 'friends', 'gag', 'joke', 'surprise', 'party'],
  },
  {
    slug: 'funny-birthday-gag-gifts',
    title: 'Funny Birthday Gag Gifts',
    subtitle: 'Another year older. Still not ready for a sensible present.',
    h1: 'Funny birthday gag gifts that beat another generic card',
    description: 'Shop funny birthday gag gifts, joke presents, novelty candles, and silly surprise ideas.',
    intro: 'Birthday gag gifts work when they feel personal enough to be intentional and ridiculous enough to earn a photo.',
    keywords: ['birthday', 'gag', 'joke', 'candle', 'friend', 'dad', 'mom', 'party'],
  },
  {
    slug: 'funny-retirement-gifts',
    title: 'Funny Retirement Gifts',
    subtitle: 'For someone whose calendar just opened up permanently.',
    h1: 'Funny retirement gifts for the newly unbothered',
    description: 'Browse funny retirement gifts, coworker farewell gifts, office-safe gag gifts, and novelty keepsakes.',
    intro: 'Retirement gifts should celebrate the escape without turning into a plaque nobody knows where to put.',
    keywords: ['retirement', 'retired', 'coworker', 'office', 'boss', 'work', 'sarcastic', 'gag'],
  },
  {
    slug: 'funny-gifts-for-bosses',
    title: 'Funny Gifts for Bosses',
    subtitle: 'Funny enough for the team. Safe enough for your next review.',
    h1: 'Funny gifts for bosses that still feel safe to hand over',
    description: 'Find funny boss gifts, office-safe gag gifts, desk finds, and meeting-friendly novelty products.',
    intro: 'The boss gift lane is narrow: funny, useful, and extremely unlikely to require an apology.',
    keywords: ['boss', 'office', 'meeting', 'work', 'desk', 'coworker', 'office-safe', 'safe'],
  },
  {
    slug: 'office-prank-gifts',
    title: 'Office Prank Gifts',
    subtitle: 'Low-stakes mischief for the desk next door.',
    h1: 'Office prank gifts that stay on the safe side of chaos',
    description: 'Browse office prank gifts, desk jokes, coworker gag gifts, and small workplace-friendly surprises.',
    intro: 'Office prank gifts should be funny at a glance, easy to clean up, and safe enough for shared spaces.',
    keywords: ['office', 'prank', 'desk', 'coworker', 'meeting', 'work', 'safe', 'gag'],
  },
  {
    slug: 'funny-coffee-mugs',
    title: 'Funny Coffee Mugs',
    subtitle: 'Let the mug do the talking until the coffee kicks in.',
    h1: 'Funny coffee mugs and caffeine-adjacent gifts',
    description: 'Find funny coffee mugs, coffee lover gag gifts, kitchen oddities, and practical novelty drinkware.',
    intro: 'A good mug gift earns counter space by being useful before 9 a.m. and funny after the second sip.',
    keywords: ['coffee', 'mug', 'kitchen', 'drink', 'coworker', 'office', 'dad', 'funny'],
  },
  {
    slug: 'weird-bathroom-gifts',
    title: 'Weird Bathroom Gifts',
    subtitle: 'Give guests something to think about while they’re in there.',
    h1: 'Weird bathroom gifts for remodels, housewarmings, and bad taste jokes',
    description: 'Browse weird bathroom gifts, bath gag gifts, novelty decor, and funny housewarming finds.',
    intro: 'Bathroom gifts are where useful, decorative, and deeply unserious all overlap. That makes them perfect for the right recipient.',
    keywords: ['bathroom', 'bath', 'toilet', 'spa', 'housewarming', 'home', 'decor', 'weird'],
  },
  {
    slug: 'funny-poop-gifts',
    title: 'Funny Poop Gifts',
    subtitle: 'For anyone who still laughs when somebody says “poop.”',
    h1: 'Funny poop gifts for people who think bathroom humor still works',
    description: 'Browse funny poop gifts, toilet jokes, bathroom gag gifts, fart pranks, and ridiculous potty-humor products from the goose.gifts catalog.',
    intro: 'Poop gifts are not subtle, which is exactly the point. These picks work for white elephant exchanges, prank-loving friends, and anyone whose sense of humor never fully grew up.',
    keywords: ['poop', 'toilet', 'bathroom', 'fart', 'potty', 'shart', 'prank', 'gag'],
  },
  {
    slug: 'funny-housewarming-gifts',
    title: 'Funny Housewarming Gifts',
    subtitle: 'Help them make the new place a little less respectable.',
    h1: 'Funny housewarming gifts for people with enough normal candles',
    ...reviewedPicks(
      'Pick the first spot they showed you on the tour. A bare wall needs a portrait, and a brand-new coffee table needs protection from the housewarming party.',
      [
        ['B0H3P21YPW', 'For a gallery wall. Introduce him as a distant relative and see who nods.'],
        ['B0HML521VZ', 'For the apartment advertised as having a basement.'],
        ['B0BGR9H9CF', 'Bring these with a six-pack for the cat owner who just bought a nice table.'],
        ['B0GL7JRG81', 'Add a little plant and tuck a bookstore gift card behind the chair.'],
      ],
    ),
    keywords: ['housewarming', 'home', 'decor', 'kitchen', 'candle', 'bath', 'novelty', 'gag'],
  },
  {
    slug: 'funny-stocking-stuffers',
    title: 'Funny Stocking Stuffers',
    subtitle: 'Little gifts that get a bigger laugh than the box under the tree.',
    h1: 'Funny stocking stuffers small enough to be dangerous',
    description: 'Browse funny stocking stuffers, small gag gifts, holiday novelty products, and weird little finds.',
    intro: 'Stocking stuffers should be small, fast, and more memorable than their size suggests.',
    keywords: ['stocking', 'stuffer', 'holiday', 'christmas', 'small', 'gag', 'prank', 'funny'],
  },
  {
    slug: 'white-elephant-gifts-for-adults',
    title: 'White Elephant Gifts for Adults',
    subtitle: 'For friends who will absolutely read the card out loud.',
    metadataTitle: 'White Elephant Gifts for Adults: Gags and Pranks',
    h1: 'White elephant gifts for adults',
    keywords: ['white elephant', 'adult', 'adults', 'party', 'exchange', 'gag', 'weird', 'funny'],
    ...reviewedPicks(
      'Rude white elephant gifts for a friends-only swap, from instant underpants to a button that calls bullshit on the best story of the night.',
      [
        ['B004A2LW6A', 'Wrap these with a bottle of water marked “In case of emergency.”'],
        ['B000L70MQO', 'Put it within reach of whoever has heard that fishing story before.'],
        ['B0HPNLL9KJ', 'For the host who likes to leave a light on for guests.'],
        ['B0HTCBDVYJ', 'Wrap it with a very short pencil.'],
        ['B0B29GZHMK', 'An unofficial trophy for whoever got everyone to agree on a date.'],
        ['B08BC25ZTP', 'Ask the winner to help wrap the next present.'],
        ['B07H75BJWW', 'Tape a real gift card underneath as an apology.'],
        ['B0CL62TGN7', 'Hand the remote to the most trustworthy-looking person in the room.'],
      ],
    ),
    editorialHeading: 'How far to take the joke',
    editorialSections: [
      {
        title: 'Know who’s opening it',
        paragraphs: [
          'If you know everyone well enough to give them the pencil book, go for it. If half the room is meeting for the first time, give the person who organized the whole thing the wine glass.',
        ],
        links: [
          { slug: 'white-elephant-gifts', label: 'Keep it family-friendly' },
          { slug: 'prank-gifts-for-friends', label: 'More pranks for friends' },
        ],
      },
    ],
  },
  {
    slug: 'gifts-for-people-who-have-everything',
    title: 'Funny Gifts for People Who Have Everything',
    subtitle: 'A few things they almost certainly didn’t think to buy.',
    h1: 'Funny gifts for people who have everything except this nonsense',
    ...reviewedPicks(
      'When someone buys themselves everything they want, give them a twist on a habit you know by heart. Start with movie night, a hobby or their daily commute.',
      [
        ['B082SHCSH6', 'For the person who rolls up in a blanket before the opening credits. Add guacamole.'],
        ['B082PSJYYP', 'Challenge the family bowling champion to a rematch at the dinner table.'],
        ['B07B4PP1BB', 'For the family historian. Put it in a frame and write “Uncle Frank, date unknown” on the back.'],
        ['B00ZAK89DA', 'For the friend who picks you up at the airport every time. Give it with gas money.'],
      ],
    ),
    keywords: ['everything', 'hard to shop', 'weird', 'novelty', 'gag', 'odd', 'unique', 'funny'],
  },
  {
    slug: 'funny-gifts-for-men',
    title: 'Funny Gifts for Men',
    subtitle: 'For his oddly specific hobbies and deeply questionable taste.',
    h1: 'Funny gifts for men that are better than another multitool',
    ...reviewedPicks(
      'Pick a gift for the guy you know best. The friend who runs game night and the brother who collects bicycles deserve different punchlines.',
      [
        ['B000L70MQO', 'Put this within reach of the guy who always catches a bluff at poker night.'],
        ['B0H17W776Q', 'For the cyclist with no room for another bike. Check his wall space.'],
        ['0762462876', 'Give his tiny home office the grand opening it deserves.'],
        ['B0CQP2F1WJ', 'For the late-night drive-through regular. Check his shoe size before ordering the combo.'],
      ],
    ),
    includeKeywordMatches: true,
    keywords: ['men', 'man', 'dad', 'grandpa', 'gadget', 'joke', 'sports', 'grill'],
  },
  {
    slug: 'funny-gifts-for-women',
    title: 'Funny Gifts for Women',
    subtitle: 'For her running jokes, favorite things, and stranger obsessions.',
    h1: 'Funny gifts for women that are playful without being lazy',
    ...reviewedPicks(
      'Think of the last thing she sent you because it made her laugh. Was it a cat with a grudge, an art joke or a very specific pickle meme?',
      [
        ['B0GSW1X3P4', 'For the friend who narrates her cat’s inner monologue in a threatening voice.'],
        ['B00SRGPELO', 'Bring soup to her housewarming and let a lake monster surface in the pot.'],
        ['B0FHKFPH5V', 'For the art lover with a shelf just outside the frame of her work calls.'],
        ['B0DJW52YJD', 'Tuck a little emotional support into a care package for the friend who always takes your pickle.'],
      ],
    ),
    includeKeywordMatches: true,
    keywords: ['women', 'woman', 'friend', 'beauty', 'makeup', 'self care', 'spa', 'birthday'],
  },
  {
    slug: 'sarcastic-gifts',
    title: 'Sarcastic Gifts',
    subtitle: 'For people who say “love that for you” and mean almost the opposite.',
    h1: 'Sarcastic gifts for people fluent in side-eye',
    description: 'Browse sarcastic gifts, snarky desk finds, funny mugs, and gag products for dry-humor people.',
    intro: 'Sarcastic gifts need a sharp edge but not a mean one. The best ones feel like an inside joke.',
    keywords: ['sarcastic', 'snark', 'snarky', 'joke', 'office', 'mug', 'desk', 'gag'],
  },
  {
    slug: 'funny-cooking-gifts',
    title: 'Funny Cooking Gifts',
    subtitle: 'For the person who takes dinner seriously and very little else.',
    h1: 'Funny cooking gifts for kitchens that already have the basics',
    description: 'Shop funny cooking gifts, weird kitchen tools, novelty food gifts, and practical gadgets.',
    intro: 'Kitchen gifts are strongest when they are actually useful once and funny every time they appear.',
    keywords: ['cooking', 'cook', 'kitchen', 'food', 'gadget', 'mug', 'coffee', 'weird'],
  },
  {
    slug: 'weird-home-decor-gifts',
    title: 'Weird Home Decor Gifts',
    subtitle: 'Conversation starters for shelves, walls, and unsuspecting guests.',
    h1: 'Weird home decor gifts for people who do not want another beige thing',
    description: 'Find weird home decor gifts, oddball shelf pieces, funny housewarming gifts, and novelty room finds.',
    intro: 'Weird decor works when it gives a room a story without requiring a full explanation.',
    keywords: ['home-decor', 'decor', 'home', 'housewarming', 'weird', 'candle', 'statue', 'novelty'],
  },
  {
    slug: 'optical-illusion-decor-gifts',
    title: 'Optical Illusion Decor Gifts',
    subtitle: 'Things that make you look twice and still get it wrong.',
    h1: 'Optical illusion decor gifts for rooms that need a double take',
    description: 'Browse optical illusion decor gifts, weird statues, odd shelf pieces, and conversation-starting home finds.',
    intro: 'Optical illusion decor works when the joke is visual before anyone reads the box. These picks are built for shelves, desks, and rooms that need one strange focal point.',
    keywords: ['optical', 'illusion', 'decor', 'statue', 'home', 'weird', 'shelf', 'novelty'],
  },
  {
    slug: 'funny-gifts-for-teachers',
    title: 'Funny Gifts for Teachers',
    subtitle: 'For the person who deserves a laugh after the bell rings.',
    h1: 'Funny gifts for teachers who have earned the joke',
    description: 'Browse funny teacher gifts, classroom-safe gag gifts, desk items, mugs, and practical novelty finds.',
    intro: 'Teacher gifts should be useful, respectful, and funny enough to survive the last week of school.',
    keywords: ['teacher', 'school', 'classroom', 'desk', 'coffee', 'mug', 'office-safe', 'work'],
  },
  {
    slug: 'funny-gifts-for-nurses',
    title: 'Funny Gifts for Nurses',
    subtitle: 'A little comic relief for the end of a long shift.',
    h1: 'Funny gifts for nurses with a strong tolerance for chaos',
    description: 'Find funny nurse gifts, work-safe gag gifts, coffee gifts, desk finds, and self-care novelty products.',
    intro: 'Nurse gifts should respect the job and still acknowledge that the shift probably deserves a laugh.',
    keywords: ['nurse', 'healthcare', 'work', 'coffee', 'mug', 'self care', 'office-safe', 'sarcastic'],
  },
  {
    slug: 'funny-book-lover-gifts',
    title: 'Funny Book Lover Gifts',
    subtitle: 'For readers who swear they have room for one more book.',
    h1: 'Funny book lover gifts for readers with shelf control issues',
    description: 'Browse funny book lover gifts, trivia books, coloring books, journals, and bookish gag finds.',
    intro: 'Bookish gifts work when they fit the ritual: reading, collecting, annotating, or avoiding people politely.',
    keywords: ['book', 'bookish', 'reader', 'reading', 'journal', 'coloring', 'trivia', 'coffee'],
  },
  {
    slug: 'funny-sports-fan-gifts',
    title: 'Funny Sports Fan Gifts',
    subtitle: 'For the person who thinks their seat on the couch affects the score.',
    h1: 'Funny sports fan gifts for people who narrate the game from the couch',
    ...reviewedPicks(
      'For the fan who calls every play from the couch. Pick a game-day ritual you recognize, from the pregame snack to the postgame rant.',
      [
        ['B00KOQ560E', 'Pack mini marshmallows for free throws over hot chocolate.'],
        ['B07SLSJ38C', 'Hand it over before the penalty shootout. The couch cushions have suffered enough.'],
        ['B00Q61TFKI', 'For the league commissioner who turns every coffee break into a trade negotiation.'],
        ['B0C5LWBWGF', 'Give every armchair referee a whistle. Only do this if you can watch the game somewhere else.'],
      ],
    ),
    keywords: ['sports', 'soccer', 'game', 'fan', 'dad', 'party', 'gadget', 'funny'],
  },
  {
    slug: 'funny-wine-gifts',
    title: 'Funny Wine Gifts',
    subtitle: 'Something to go with the bottle besides another bottle.',
    h1: 'Funny wine gifts for people who bring commentary with the bottle',
    description: 'Browse funny wine gifts, drinkware, kitchen gag gifts, party products, and silly host gifts.',
    intro: 'Wine gifts should either help pour the drink, protect the table, or make the next toast a little less dignified.',
    keywords: ['wine', 'drink', 'party', 'kitchen', 'glass', 'host', 'friend', 'gag'],
  },
  {
    slug: 'funny-bath-gifts',
    title: 'Funny Bath Gifts',
    subtitle: 'A little nonsense before the first cup of coffee.',
    h1: 'Funny bath gifts for the morning routine',
    ...reviewedPicks(
      'A little counter space is enough for a funny bath gift. For a bigger surprise, check the shower curtain size and give the whole bathroom a new face.',
      [
        ['B0D1VXBZ36', 'For the couple whose toothbrushes just moved in together.'],
        ['B0DNHXZL4F', 'For a guest bath where visitors already feel a little too comfortable.'],
        ['B0FG7VPYKF', 'For the dog person who has a pug in every room except this one.'],
        ['B078XK6CN6', 'For the trek from the bathroom to the coffee maker. Check their shoe size first.'],
      ],
    ),
    keywords: ['bath', 'bath bomb', 'spa', 'self care', 'skincare', 'bathroom', 'candle', 'novelty'],
  },
  {
    slug: 'adult-coloring-book-gifts',
    title: 'Adult Coloring Book Gifts',
    subtitle: 'Stay inside the lines. Everything else is fair game.',
    h1: 'Adult coloring book gifts for stress, jokes, and questionable themes',
    description: 'Browse adult coloring book gifts, funny activity books, pet coloring books, holiday coloring books, and weird book finds.',
    intro: 'A coloring book gift is low pressure, easy to wrap, and surprisingly specific when the theme is strange enough.',
    keywords: ['adult-coloring', 'coloring', 'book', 'activity', 'stress', 'holiday', 'pet', 'funny'],
  },
  {
    slug: 'funny-halloween-gifts',
    title: 'Funny Halloween Gifts',
    subtitle: 'More laughs than screams for the spookiest night of the year.',
    h1: 'Funny Halloween gifts for spooky people with a sense of humor',
    description: 'Find funny Halloween gifts, spooky novelty products, horror coloring books, and weird seasonal gag gifts.',
    intro: 'Halloween gifts get to be theatrical, strange, and seasonal without apologizing for it.',
    keywords: ['halloween', 'horror', 'spooky', 'holiday', 'weird', 'candy', 'party', 'gag'],
  },
  {
    slug: 'funny-christmas-gifts',
    title: 'Funny Christmas Gifts',
    subtitle: 'Give the family something new to talk about this Christmas.',
    h1: 'Funny Christmas gifts that do more than fill wrapping paper',
    description: 'Browse funny Christmas gifts, holiday gag gifts, stocking stuffers, and white elephant-ready products.',
    intro: 'Christmas gag gifts work best when they fit the person, the party, or the stocking without needing a long setup.',
    keywords: ['christmas', 'holiday', 'stocking', 'white elephant', 'secret santa', 'party', 'gag', 'funny'],
    curatedProductIds: ['B0HTH638Z6'], // How to Survive a Family Dinner
    includeKeywordMatches: true,
  },
  {
    slug: 'funny-valentines-gifts',
    title: 'Funny Valentines Gifts',
    subtitle: 'Say “I love you” in a way no florist would suggest.',
    h1: 'Funny Valentines gifts for people who prefer jokes with affection',
    description: 'Find funny Valentines gifts, silly couple gifts, candles, self-care finds, and romantic gag products.',
    intro: 'A funny Valentines gift should feel affectionate first and unserious second.',
    keywords: ['valentine', 'valentines', 'couple', 'friendship', 'candle', 'spa', 'beauty', 'gag'],
  },
  {
    slug: 'funny-gifts-for-moms',
    title: 'Funny Gifts for Moms',
    subtitle: 'For the woman who knows all your embarrassing stories.',
    h1: 'Funny gifts for moms who deserve better than another plain candle',
    description: 'Browse funny gifts for moms, mom gag gifts, coffee finds, self-care jokes, and useful novelty products.',
    intro: 'Mom gifts work best when they feel useful, personal, and just ridiculous enough to prove you did not panic-buy the first beige thing.',
    keywords: ['mom', 'mother', 'mama', 'coffee', 'self care', 'spa', 'kitchen', 'women'],
  },
  {
    slug: 'funny-gifts-for-gamers',
    title: 'Funny Gifts for Gamers',
    subtitle: 'For the person who’s been saying “one more game” for two hours.',
    h1: 'Funny gifts for gamers who already have the serious gear',
    description: 'Find funny gamer gifts, gaming desk finds, controller-adjacent jokes, and novelty products for people who live in side quests.',
    intro: 'Gamer gifts should fit the setup, the desk, or the running joke. The best ones feel like a side quest with free shipping.',
    keywords: ['gamer', 'gaming', 'game', 'controller', 'desk', 'keyboard', 'nerd', 'geek'],
  },
  {
    slug: 'funny-golf-gifts',
    title: 'Funny Golf Gifts',
    subtitle: 'For the friend whose best shots happen at the nineteenth hole.',
    h1: 'Funny golf gifts for people who narrate every bad shot',
    description: 'Browse funny golf gifts, golfer gag gifts, dad golf finds, and novelty game-day products from the goose.gifts catalog.',
    intro: 'Golf gifts have permission to be practical, smug, and a little too specific. That is the whole sport.',
    keywords: ['golf', 'golfer', 'club', 'tee', 'sports', 'dad', 'outdoor', 'game'],
  },
  {
    slug: 'funny-gardening-gifts',
    title: 'Funny Gardening Gifts',
    subtitle: 'For people who have named every plant in the house.',
    h1: 'Funny gardening gifts for plant people with dirt under control',
    description: 'Shop funny gardening gifts, plant lover finds, yard jokes, and useful novelty products for people who treat seedlings like pets.',
    intro: 'Gardening gifts are strongest when they belong outside, near a windowsill, or in the hands of someone who has opinions about soil.',
    keywords: ['garden', 'gardening', 'plant', 'plants', 'yard', 'outdoor', 'mom', 'dad'],
  },
  {
    slug: 'funny-hostess-gifts',
    title: 'Funny Hostess Gifts',
    subtitle: 'A little thank-you for the person who let everyone into their house.',
    h1: 'Funny hostess gifts that do more than replace the wine',
    ...reviewedPicks(
      'Bring something the host can put straight on the table. Bonus points if it starts a conversation while dinner runs late.',
      [
        ['B09WT19P1Y', 'Bring it loaded with cheese. Let the host take the credit for the opening act.'],
        ['B0D7MQ3MS6', 'For the host who usually supplies all the punch lines.'],
        ['B0B5RCZ77D', 'Bring the bottle too. The rooster has already volunteered to lie down for the evening.'],
        ['B08L1526FG', 'Park it by the appetizers and see who makes the first bee joke.'],
      ],
    ),
    keywords: ['host', 'hostess', 'party', 'wine', 'kitchen', 'home', 'candle', 'housewarming'],
  },
];

export function getGiftGuide(slug: string): GiftGuideDefinition | undefined {
  return giftGuides.find((guide) => guide.slug === slug);
}

export const featuredGiftGuideSlugs = [
  'white-elephant-gifts',
  'funny-gifts-for-coworkers',
  'funny-gifts-for-dads',
  'weird-kitchen-gadgets',
  'novelty-desk-toys',
  'secret-santa-gag-gifts',
  'cat-lover-gag-gifts',
  'dog-lover-gag-gifts',
  'prank-gifts-for-friends',
  'funny-birthday-gag-gifts',
  'funny-coffee-mugs',
  'funny-poop-gifts',
  'funny-gifts-for-dads-who-fish',
  'gifts-for-people-who-have-everything',
  'funny-gifts-for-moms',
  'funny-gifts-for-gamers',
  'funny-golf-gifts',
  'funny-gardening-gifts',
  'funny-hostess-gifts',
];

export function getFeaturedGiftGuides(
  activeSlug?: string,
  limit: number = 12
): GiftGuideDefinition[] {
  const featuredGuides = featuredGiftGuideSlugs
    .map((slug) => getGiftGuide(slug))
    .filter((guide): guide is GiftGuideDefinition => Boolean(guide));

  if (!activeSlug || featuredGuides.some((guide) => guide.slug === activeSlug)) {
    return featuredGuides.slice(0, limit);
  }

  const activeGuide = getGiftGuide(activeSlug);

  return activeGuide
    ? [activeGuide, ...featuredGuides.slice(0, Math.max(0, limit - 1))]
    : featuredGuides.slice(0, limit);
}

