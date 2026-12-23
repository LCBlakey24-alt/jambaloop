// Which games have a recorded how-to-play film or a spoken guide on disk. Neither is shown at the moment (owner,
// 23 December 2026: no explanation videos), so no screen loads this; the film player and its checks still use it.
import {outdatedFilms, playableTake} from './outdated-recordings.js';
import {sharedSeats} from './game-config.js';
import {recordedShowIds, cardShows} from './game-media.js';

export const filmModeIds = Object.freeze([...recordedShowIds, ...cardShows, 'marble']);
const films = new Set(filmModeIds);
// A film whose words are no longer true stays on disk but is not offered.
export const hasFilm = mode => films.has(mode) && !outdatedFilms.has(mode);
/** A guide with every line recorded. */
export function hasNarratedGuide(mode, panel = false, players = 0, connected = players) {
  if (mode === 'debate' && connected > 12) return Boolean(playableTake('guide-debate-crowd')?.length);
  if (sharedSeats(mode, players)) return Boolean(playableTake('guide-' + mode + '-shared')?.length);
  return hasFilm(mode) || Boolean(playableTake(mode === 'rare' && panel ? 'guide-panel' : 'guide-' + mode)?.length);
}
