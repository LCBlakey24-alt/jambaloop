// Source-checked Music estimate and true/false additions, 14 December 2026.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `music14f-${id}`,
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

export const reviewedMusicFormatsDecember14 = Object.freeze({
  music: Object.freeze([
    reviewed('ukulele-standard-string-count', 'estimate', 2,
      'How many strings does a standard ukulele usually have?', 4,
      'https://www.mia.org.uk/app/uploads/Buying-a-Musical-Instrument-Making-the-Right-Choice.pdf',
      'The Music Industries Association guide describes the standard ukulele as having four nylon strings.',
      { unit: 'strings', min: 0, max: 12, factualScope: 'Standard ukulele; excludes uncommon multi-course variants' }),
    reviewed('nirvana-fronted-by-kurt-cobain', 'boolean', 4,
      'Nirvana was fronted by Kurt Cobain.', true,
      'https://catalog.rockhall.com/rrhof-ais/Details/fullCatalogue/200020101',
      'The Rock & Roll Hall of Fame catalogue credits Kurt Cobain with vocals and guitar in Nirvana.',
      { factualScope: 'Kurt Cobain’s role in Nirvana' }),
  ]),
});
