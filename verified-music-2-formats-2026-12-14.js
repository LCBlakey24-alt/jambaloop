// Second source-checked Music estimate and true/false additions.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `music14bf-${id}`,
    type,
    difficulty,
    prompt,
    answer,
    source,
    verifiedOn: '2026-12-14',
    status: 'verified',
    mayChange: false,
    evidence,
    ...extra,
  });

export const reviewedMusicSecondFormatsDecember14 = Object.freeze({
  music: Object.freeze([
    reviewed('brass-quintet-player-count', 'estimate', 2,
      'How many players are in a standard brass quintet?', 5,
      'https://www.penninemusic.com/piece/quintet-combo-full',
      'Pennine Music Publishing describes the basic brass quintet setup as five brass players.',
      { unit: 'players', min: 1, max: 10, factualScope: 'Standard quintet setup' }),
    reviewed('trombone-slide-changes-pitch', 'boolean', 4,
      'A trombone changes pitch by moving its slide.', true,
      'https://en.wikisource.org/wiki/1911_Encyclop%C3%A6dia_Britannica/Trombone',
      'The Encyclopaedia Britannica entry explains that moving the trombone slide changes the length of tubing and therefore the pitch.',
      { factualScope: 'Pitch control on a slide trombone' }),
  ]),
});
