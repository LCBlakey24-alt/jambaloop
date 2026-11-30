// Explicitly published show media. Adding a game never implies that a film,
// recording, theme or title sting exists. Bank starts with the illustrated
// guide, device speech/timed captions, house music and an original note cue.
// Existing recorded shows retain their strict asset and caption checks.
export const recordedShowIds = Object.freeze([
  'classic', 'wheel', 'board', 'dice', 'knockout', 'punchline',
  'cards', 'tracks', 'bluff', 'bloodmoon', 'potato', 'quizrace', 'showdown',
  'samepage', 'spotlight', 'brain', 'topanswers', 'rare', 'soclose', 'wayoff',
  'catchup', 'shade', 'dontlook', 'sketch', 'moreless', 'gridgambit', 'debate',
]);
const recordedShows = new Set(recordedShowIds);
// More or Less changed its all-miss rule on 30 November 2026. Its old how-to
// film is retired until re-recorded; the still-accurate intro/music/sting stay.
export const filmModeIds = Object.freeze([...recordedShowIds.filter(mode => mode !== 'moreless'), 'marble']);
const films = new Set(filmModeIds);

export const hasFilm = mode => films.has(mode);
export const musicFor = mode => recordedShows.has(mode) ? 'game-' + mode : 'lobby';
export const titleStingFor = mode => recordedShows.has(mode) ? 'sting-' + mode : null;
