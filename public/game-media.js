// Explicitly published show media. Adding a game never implies that a film,
// recording, theme or title sting exists. Bank, Relic Riot and Colour Circuit
// have an illustrated guide (recorded since 1 December 2026), but no film.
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

// Since 1 December 2026 the three card games have their own theme and title
// sting (ElevenLabs Music and Sound Effects) but still no film.
export const themedShowIds = Object.freeze([...recordedShowIds, 'bank', 'relicriot', 'colourcircuit']);
const themedShows = new Set(themedShowIds);

export const hasFilm = mode => films.has(mode);
export const musicFor = mode => themedShows.has(mode) ? 'game-' + mode : 'lobby';
export const titleStingFor = mode => themedShows.has(mode) ? 'sting-' + mode : null;
