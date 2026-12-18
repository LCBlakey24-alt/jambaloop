// Third source-checked Music estimate and true/false additions.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `music14cf-${id}`,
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

export const reviewedMusicThirdFormatsDecember14 = Object.freeze({
  music: Object.freeze([
    reviewed('standard-double-bass-strings', 'estimate', 2,
      'How many strings does a standard modern double bass have?', 4,
      'https://philharmonia.co.uk/resources/instruments/double-bass/',
      'The Philharmonia Orchestra describes the standard double bass as having four strings.',
      { unit: 'strings', min: 0, max: 8, factualScope: 'Standard orchestral double bass' }),
    reviewed('cats-musical-memory-song', 'boolean', 4,
      'The stage musical Cats features the song Memory.', true,
      'https://www.catsthemusical.com/music',
      'The official Cats website lists Memory among the songs on its original London and Broadway cast recordings.',
      { factualScope: 'Song included in the stage musical Cats' }),
  ]),
});
