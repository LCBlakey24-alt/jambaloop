// Media is opt-in. A future game can ship a written guide before it has a film.
import {outdatedFilms} from './outdated-recordings.js';
export const recordedShowIds = Object.freeze([
  'classic', 'wheel', 'board', 'dice', 'knockout', 'punchline',
  'cards', 'tracks', 'bluff', 'bloodmoon', 'potato', 'quizrace', 'showdown',
  'samepage', 'spotlight', 'brain', 'topanswers', 'rare', 'soclose', 'wayoff',
  'catchup', 'shade', 'dontlook', 'sketch', 'moreless', 'gridgambit', 'debate',
]);
const cardShows = ['bank', 'relicriot', 'colourcircuit'];
export const themedShowIds = Object.freeze([...recordedShowIds, ...cardShows]);
export const filmModeIds = Object.freeze([...recordedShowIds, ...cardShows, 'marble']);
const films = new Set(filmModeIds);
// Released games with no recorded voice, theme, title sting or film yet (Slam Deck, 13 December 2026: its brief
// promises no new voice audio). They play text-first: captions and the device voice read the introduction and
// guide, the lobby music and a synthesised cue stand in for a theme and sting, and How to play shows the
// illustrated guide. Nothing here is described as recorded; take a game out once its audio really exists.
export const awaitingRecording = Object.freeze(new Set(['slamdeck']));
const themedShows = new Set(themedShowIds);

// A film whose words are no longer true stays on disk but is not offered; the illustrated guide plays instead.
export const hasFilm = mode => films.has(mode) && !outdatedFilms.has(mode);
export const musicFor = mode => themedShows.has(mode) ? 'game-' + mode : 'lobby';
export const titleStingFor = mode => themedShows.has(mode) ? 'sting-' + mode : null;
