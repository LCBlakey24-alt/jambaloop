// Hot Potato results: the order players are listed in and the places they finish in. server.js uses these for
// the final screens and for the Game Night ledger, so both always agree.
//
// Hot Potato awards no points. A single timed potato: whoever is caught holding it finishes last and everyone
// else shares first. A match (three or five potatoes): fewest catches wins, and equal totals share a place.
// Untimed practice has no places at all.
import { caughtLast, finishRanks, placementRanks } from './result-ranks.js';
import { connectedPlayers } from './room-presence.js';

export const potatoMatch = room => room.mode === 'potato' && room.count > 1;
const catchesOf = (room, id) => room.party?.catches?.get(id) ?? 0;
export const byCatches = room => (a, b) => catchesOf(room, a.id) - catchesOf(room, b.id);

/** The player caught holding a single timed potato, by public id. A match has no single caught player. */
export const potatoCaughtId = room => room.mode === 'potato' && room.potatoSeconds !== 0 && !potatoMatch(room)
  ? room.players.get(room.party?.holder)?.id : undefined;

/**
 * Who is in this game: the players connected (or inside their reconnect grace) when its first potato started,
 * as public ids in `party.entrants`, locked then and kept through reconnects and sealed handovers (a Set is
 * plain room data). Only entrants hold the potato, place, win or earn Game Night stars. A seat that was away at
 * the start, and comes back during the match, watches it and plays the next game. A room kept before entrants
 * were recorded has none, and every seat counts, as before.
 */
export function potatoEntrant(room, player) {
  const entrants = room.party?.entrants;
  return !(entrants instanceof Set) || entrants.has(player?.id);
}

/** The ids to lock in as this game's entrants: everyone connected as it starts. */
export const lockPotatoEntrants = room => new Set(connectedPlayers(room).map(key => room.players.get(key).id));

/** Seat keys that may hold the potato now: entrants whose phones are connected. */
export const potatoContenders = room => connectedPlayers(room).filter(key => potatoEntrant(room, room.players.get(key)));

/** Every seat in results order: the entrants by their result, then anyone who watched, unplaced. */
export function potatoOrder(room) {
  const seats = [...room.players.values()];
  const entrants = seats.filter(player => potatoEntrant(room, player));
  const others = seats.filter(player => !potatoEntrant(room, player));
  const ordered = potatoMatch(room) ? [...entrants].sort(byCatches(room)) : caughtLast(entrants, () => 0, potatoCaughtId(room));
  return [...ordered, ...others];
}

/** What a player finished on, in words: Hot Potato has no points to show. */
export function potatoFinish(room, player) {
  if (!potatoEntrant(room, player)) return 'Watched';
  if (potatoMatch(room)) { const caught = catchesOf(room, player.id); return caught === 1 ? '1 catch' : `${caught} catches`; }
  return room.potatoSeconds === 0 ? undefined : potatoCaughtId(room) === player.id ? 'Caught' : 'Safe';
}

/** Final places by public id, for entrants only. Untimed practice places nobody. */
export function potatoPlacings(room) {
  if (room.potatoSeconds === 0) return new Map();
  const entrants = potatoOrder(room).filter(player => potatoEntrant(room, player));
  return potatoMatch(room) ? placementRanks(entrants, byCatches(room))
    : finishRanks(entrants, () => 0, { caughtId: potatoCaughtId(room) });
}
