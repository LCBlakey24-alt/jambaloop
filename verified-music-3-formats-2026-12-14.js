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
    reviewed('standard-trumpet-valves', 'estimate', 2,
      'How many valves does a standard modern trumpet usually have?', 3,
      'https://omeka-s.grinnell.edu/s/MusicalInstruments/item/1505',
      'Grinnell College’s musical instrument collection describes standard trumpets with three piston valves.',
      { unit: 'valves', min: 0, max: 8, factualScope: 'Standard modern trumpet; excludes unusual historical designs' }),
    reviewed('cats-musical-memory-song', 'boolean', 4,
      'The stage musical Cats features the song Memory.', true,
      'https://www.catsthemusical.com/music',
      'The official Cats website lists Memory among the songs on its original London and Broadway cast recordings.',
      { factualScope: 'Song included in the stage musical Cats' }),
  ]),
});
