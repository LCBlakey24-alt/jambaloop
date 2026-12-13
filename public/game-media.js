// Media is opt-in. A future game can ship a written guide before it has a film.
import {outdatedFilms} from './outdated-recordings.js';
export const recordedShowIds = Object.freeze([
  'classic', 'wheel', 'board', 'dice', 'knockout', 'punchline',
  'cards', 'tracks', 'bluff', 'bloodmoon', 'potato', 'quizrace', 'showdown',
  'samepage', 'spotlight', 'brain', 'topanswers', 'rare', 'soclose', 'wayoff',
  'catchup', 'shade', 'dontlook', 'sketch', 'moreless', 'gridgambit', 'debate',
]);
const cardShows = ['bank', 'relicriot', 'colourcircuit'];
/**
 * Games with a written guide, captions and illustrations but no recorded media yet: no film, no music bed, no title
 * sting and no recorded introduction or guide. The Offer (13 December 2026) is text-only by design; its intro and
 * guide scripts are read from captions (and the device voice where offered). Record against the current script
 * before taking a game out of this list.
 */
export const unrecordedShowIds = Object.freeze(['offer']);
export const themedShowIds = Object.freeze([...recordedShowIds, ...cardShows]);
export const filmModeIds = Object.freeze([...recordedShowIds, ...cardShows, 'marble']);
const films = new Set(filmModeIds);
const themedShows = new Set(themedShowIds);

// A film whose words are no longer true stays on disk but is not offered; the illustrated guide plays instead.
export const hasFilm = mode => films.has(mode) && !outdatedFilms.has(mode);
export const musicFor = mode => themedShows.has(mode) ? 'game-' + mode : 'lobby';
export const titleStingFor = mode => themedShows.has(mode) ? 'sting-' + mode : null;
