// Fourth source-checked Music estimate and true/false additions.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `music14df-${id}`,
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

export const reviewedMusicFourthFormatsDecember14 = Object.freeze({
  music: Object.freeze([
    reviewed('woodwind-quintet-player-count', 'estimate', 2,
      'How many players make up a standard woodwind quintet?', 5,
      'https://www.petruccilibrary.us/files/imglnks/music_files/PMLUS06519-Bassett_-_Woodwind_Quintet_-_Score.pdf',
      'The published woodwind quintet score contains five instrumental parts: flute, oboe, clarinet, horn and bassoon.',
      { unit: 'players', min: 1, max: 10, factualScope: 'Standard woodwind quintet instrumentation' }),
    reviewed('french-horn-brass-family', 'boolean', 4,
      'The French horn belongs to the brass instrument family.', true,
      'https://www.britannica.com/art/French-horn',
      'Britannica classifies the French horn as a brass instrument.',
      { factualScope: 'Instrument family of the French horn' }),
  ]),
});
