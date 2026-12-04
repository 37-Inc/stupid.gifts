// Newest first. Keep anchors stable for show notes. Match the exact product,
// never a similar replacement when a listing leaves the public catalog.
export const episodes = [
  {
    anchor:'jeff-dunham', guest:'Jeff Dunham & Walter', date:'December 1, 2026',
    watch:'https://www.youtube.com/watch?v=V0cFFQx7bW4&t=3330s',
    story:'On the episode with Arnold Schwarzenegger, Howie went shopping for Walter, not Jeff. He offered these three gifts. Walter had a comeback ready for the first one.',
    gifts:[['B01DVUSR1Y','Pink butt plug set'],['B08BC25ZTP','Butt tape dispenser'],['B09VTJRGBJ','Shart survival kit']],
  },
  {
    anchor:'matan-even', guest:'Matan Even', date:'November 17, 2026',
    watch:'https://www.youtube.com/watch?v=0LBsveYxZtc&t=1596s',
    story:'Howie showed Matan a girlfriend you grow in water. A few minutes later, he asked the crew to order the inflatable one.',
    gifts:[['B0DK82DBDG','Inflatable girlfriend']],
  },
  {
    anchor:'trisha-paytas', guest:'Trisha Paytas', date:'November 3, 2026',
    watch:'https://www.youtube.com/watch?v=21-VRDdGxxM&t=3188s',
    story:'Howie offered a fortune-telling pickle. Trisha had already made up her mind: she wanted the raw chicken vase.',
    gifts:[['B0G9M9XPSX','Raw chicken vase']],
  },
] as const;
