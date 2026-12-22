// Only originals belong in episode credits. A hand-picked alternative can
// appear on the archive while the original is unlisted.
export const alternatives = new Map([
  ['B0DK82DBDG','B0CV82C5LS'], // Trixie → Dorothy
]);

// Newest first. Keep anchors stable for show notes.
export const episodes = [
  {
    anchor:'flula-borg', guest:'Flula Borg', date:'December 22, 2026',
    video:'wqLswi4VKtI', start:290,
    story:'Howie offered Flula a sausage stuffer, ring-shaped soap or a Black Forest weather house. Flula already had plenty of soap. He picked the weather house.',
    gifts:[['B0024USJ98','Trenkle Black Forest weather house']],
  },
  {
    anchor:'rick-glassman', guest:'Rick Glassman', date:'December 15, 2026',
    video:'429tXvV-kQM', start:3679,
    story:'Howie offered Rick a black-and-brown wig for his dog. Rick thought it was cute. He was less sure the dog would agree.',
    gifts:[['B09TFCMMLB','Black-and-brown dog wig']],
  },
  {
    anchor:'jeff-dunham', guest:'Jeff Dunham & Walter', date:'December 1, 2026',
    video:'V0cFFQx7bW4', start:3330,
    story:'Arnold Schwarzenegger was there, but the gifts were for Walter. Howie offered Jeff Dunham’s puppet a butt plug set, a butt tape dispenser or a shart survival kit.',
    gifts:[['B01DVUSR1Y','Pink butt plug set'],['B08BC25ZTP','Butt tape dispenser'],['B09VTJRGBJ','Shart survival kit']],
  },
  {
    anchor:'matan-even', guest:'Matan Even', date:'November 17, 2026',
    video:'0LBsveYxZtc', start:1596,
    story:'Howie showed Matan a girlfriend you grow in water. A few minutes later, he asked the crew to order Trixie, the inflatable one.',
    gifts:[['B0DK82DBDG','Inflatable girlfriend']],
  },
  {
    anchor:'trisha-paytas', guest:'Trisha Paytas', date:'November 3, 2026',
    video:'21-VRDdGxxM', start:3188,
    story:'Howie offered a fortune-telling pickle. Trisha had already made up her mind: she wanted the raw chicken vase.',
    gifts:[['B0G9M9XPSX','Raw chicken vase']],
  },
] as const;
