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
    reviewed('concert-harp-string-count', 'estimate', 2,
      'How many strings does a standard concert harp have?', 47,
      'https://philharmonia.co.uk/resources/instruments/harp/',
      'The Philharmonia Orchestra instrument guide describes the concert harp as having 47 strings.',
      { unit: 'strings', min: 0, max: 60, factualScope: 'Standard concert pedal harp' }),
    reviewed('nirvana-fronted-by-kurt-cobain', 'boolean', 4,
      'Nirvana was fronted by Kurt Cobain.', true,
      'https://catalog.rockhall.com/rrhof-ais/Details/fullCatalogue/200020101',
      'The Rock & Roll Hall of Fame catalogue credits Kurt Cobain with vocals and guitar in Nirvana.',
      { factualScope: 'Kurt Cobain’s role in Nirvana' }),
  ]),
});
