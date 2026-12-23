// Which games have their own music and title sting. The films and spoken guides are listed in film-list.js.
export const recordedShowIds = Object.freeze([
  'classic', 'wheel', 'board', 'dice', 'knockout', 'punchline',
  'cards', 'tracks', 'bluff', 'bloodmoon', 'potato', 'quizrace', 'showdown',
  'samepage', 'spotlight', 'brain', 'topanswers', 'rare', 'soclose', 'wayoff',
  'catchup', 'shade', 'dontlook', 'sketch', 'moreless', 'gridgambit', 'debate',
]);
export const cardShows = ['bank', 'relicriot', 'colourcircuit'];
/**
 * Released games with a complete written guide, captions and illustrations but no recorded presentation yet: no film,
 * title sting or recorded introduction or guide. Music is tracked separately. Their scripts are read from captions (and the
 * device voice where offered), a synthesised cue stands in for a title sting, and
 * How to play shows the illustrated guide. Nothing here is described as recorded. Pinfall Party, The Night Broker, Tumble
 * Tray and Turnbuckle Tussle (13 December 2026) have no recorded narration; Turnbuckle Tussle's brief promises no new voice audio. Record
 * against the current script, then take the game out of this list and add it to the recorded lists above. This is
 * the one shared list: the guide, duo intros, learning page, tests and the film-library check read it.
 */
export const awaitingRecording = Object.freeze(new Set(['strike', 'offer', 'edge', 'slamdeck']));
export const themedShowIds = Object.freeze([...recordedShowIds, ...cardShows]);
export const houseLoopIds = Object.freeze(['strike', 'offer', 'edge', 'slamdeck']);
const themedShows = new Set(themedShowIds);
const musicBeds = new Set([...themedShowIds, ...houseLoopIds]);

export const musicFor = mode => musicBeds.has(mode) ? 'game-' + mode : 'lobby';
export const titleStingFor = mode => themedShows.has(mode) ? 'sting-' + mode : null;
