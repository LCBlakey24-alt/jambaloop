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
export const filmModeIds = Object.freeze([...recordedShowIds, 'marble']);
const films = new Set(filmModeIds);

export const hasFilm = mode => films.has(mode);
export const musicFor = mode => recordedShows.has(mode) ? 'game-' + mode : 'lobby';
export const titleStingFor = mode => recordedShows.has(mode) ? 'sting-' + mode : null;
