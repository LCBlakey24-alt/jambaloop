// Team Showdown's original cast. The reply always comes from a rival captain
// who is actually playing, including a three-team match without Clive.
const cheers = {
  max: {
    win: 'Yes! We did it! One for my team.',
    narrow: 'That was close enough to fog my glasses. Point to us!',
    landslide: 'Would you look at that margin! Take a bow, team.',
    comeback: 'We were chasing them. Now look at us! Back in it.',
    runaway: 'Three clear at least! My team, you are spoiling me.',
    decider: 'The very last question, and we have won it!',
  },
  poppy: {
    win: 'That point is ours! Nicely played, team.',
    narrow: 'Oof, by a whisker! I can breathe again.',
    landslide: 'That was the whole team pulling together. What a margin!',
    comeback: 'Caught them! I said we had a comeback in us.',
    runaway: 'We have opened up quite a gap. Beautiful work, team!',
    decider: 'Yes! We took the match on the last question!',
  },
  baz: {
    win: 'There it is! A point for our corner.',
    narrow: 'By a fraction! I had my nose against the glass.',
    landslide: 'Look at that daylight! A mighty round from my lot.',
    comeback: 'Caught the leaders! My corner has found its feet.',
    runaway: 'My lot have built a proper lead here!',
    decider: 'The final whistle, and my team have nicked the match!',
  },
  clive: {
    win: 'Point to us. Knew you had it in you.',
    narrow: 'Just squeezed that one in. Lovely.',
    landslide: 'Well, nobody needs a magnifying glass for that margin.',
    comeback: 'Pulled it back. Told you my lot had another gear.',
    runaway: 'A bit of breathing room for my team, that.',
    decider: 'Left it till the last question. Won it all the same.',
  },
};
const replies = {
  max: ['Fair play. My team, heads up.', 'Well earned. Hats off from my side.', 'A proper finish. Congratulations!'],
  poppy: ['Good try, team. That one was theirs.', 'Credit where it is due. Well played!', 'What a finish! Congratulations to your team.'],
};
export const showdownCalls = {};
for (const [speaker, moments] of Object.entries(cheers)) {
  const rival = speaker === 'max' || speaker === 'clive' ? 'poppy' : 'max';
  for (const [kind, text] of Object.entries(moments)) {
    const reply = kind === 'decider' ? 2 : ['landslide', 'runaway', 'comeback'].includes(kind) ? 1 : 0;
    showdownCalls[speaker + '-' + kind] = [[[speaker, text], [rival, replies[rival][reply]]]];
  }
}
showdownCalls.tie = [
  [['max', 'A dead heat for the round.'], ['poppy', 'Nobody takes the round point.']],
  [['poppy', 'Joint top! No point this round.'], ['max', 'Could not split them.']],
];
showdownCalls.empty = [
  [['poppy', 'That question caught every team.'], ['max', 'Nobody takes the point.']],
];
export const showdownIntro = [
  ['poppy', 'Welcome to Team Showdown! I have my team and Max has his.'],
  ['max', 'Three teams? Baz joins us. Four teams? Clive takes the fourth. Everybody answers on their own phone.'],
  ['poppy', 'The best average earns one team point each round. A tie earns none.'],
  ['max', 'Most rounds won takes the match. Captains ready? Let us play!'],
];
