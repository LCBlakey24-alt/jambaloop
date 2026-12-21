// Media is opt-in. A future game can ship a written guide before it has a film.
import {outdatedFilms, playableTake} from './outdated-recordings.js';
import {sharedSeats} from './game-config.js';
export const recordedShowIds = Object.freeze([
  'classic', 'wheel', 'board', 'dice', 'knockout', 'punchline',
  'cards', 'tracks', 'bluff', 'bloodmoon', 'potato', 'quizrace', 'showdown',
  'samepage', 'spotlight', 'brain', 'topanswers', 'rare', 'soclose', 'wayoff',
  'catchup', 'shade', 'dontlook', 'sketch', 'moreless', 'gridgambit', 'debate',
]);
const cardShows = ['bank', 'relicriot', 'colourcircuit'];
/**
 * Released games with a complete written guide, captions and illustrations but no recorded media yet: no film, no
 * music bed, no title sting and no recorded introduction or guide. Their scripts are read from captions (and the
 * device voice where offered), the lobby plays the house music, a synthesised cue stands in for a title sting and
 * How to play shows the illustrated guide. Nothing here is described as recorded. Pinfall Party, The Night Broker, Tumble
 * Tray and Turnbuckle Tussle (13 December 2026) are text-only so far; Turnbuckle Tussle's brief promises no new voice audio. Record
 * against the current script, then take the game out of this list and add it to the recorded lists above. This is
 * the one shared list: the guide, lobby music, duo intros, learning page, tests and the film-library check read it.
 */
export const awaitingRecording = Object.freeze(new Set(['strike', 'offer', 'edge', 'slamdeck']));
export const themedShowIds = Object.freeze([...recordedShowIds, ...cardShows]);
export const filmModeIds = Object.freeze([...recordedShowIds, ...cardShows, 'marble']);
const films = new Set(filmModeIds);
const themedShows = new Set(themedShowIds);

// A film whose words are no longer true stays on disk but is not offered; the illustrated guide plays instead.
export const hasFilm = mode => films.has(mode) && !outdatedFilms.has(mode);
// Only spoken guides autoplay when a game is chosen; written rules stay available on demand.
export function hasNarratedGuide(mode, panel = false, players = 0, connected = players) {
  if (mode === 'debate' && connected > 12) return Boolean(playableTake('guide-debate-crowd')?.length);
  if (sharedSeats(mode, players)) return Boolean(playableTake('guide-' + mode + '-shared')?.length);
  return hasFilm(mode) || Boolean(playableTake(mode === 'rare' && panel ? 'guide-panel' : 'guide-' + mode)?.length);
}
export const musicFor = mode => themedShows.has(mode) ? 'game-' + mode : 'lobby';
export const titleStingFor = mode => themedShows.has(mode) ? 'sting-' + mode : null;
