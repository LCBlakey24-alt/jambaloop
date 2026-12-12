// Hot Potato results: the order players are listed in and the places they finish in. server.js uses these for
// the final screens and for the Game Night ledger, so both always agree.
//
// Hot Potato awards no points. A single timed potato: whoever is caught holding it finishes last and everyone
// else shares first. A match (three or five potatoes): fewest catches wins, and equal totals share a place.
// Untimed practice has no places at all.
import { caughtLast, finishRanks, placementRanks } from './result-ranks.js';

export const potatoMatch = room => room.mode === 'potato' && room.count > 1;
const catchesOf = (room, id) => room.party?.catches?.get(id) ?? 0;
export const byCatches = room => (a, b) => catchesOf(room, a.id) - catchesOf(room, b.id);

/** The player caught holding a single timed potato, by public id. A match has no single caught player. */
export const potatoCaughtId = room => room.mode === 'potato' && room.potatoSeconds !== 0 && !potatoMatch(room)
  ? room.players.get(room.party?.holder)?.id : undefined;

/** Whether this seat takes part in the results. */
export const potatoEntrant = () => true;

/** Every seat in results order. */
export function potatoOrder(room) {
  const seats = [...room.players.values()];
  const entrants = seats.filter(player => potatoEntrant(room, player));
  const others = seats.filter(player => !potatoEntrant(room, player));
  const ordered = potatoMatch(room) ? [...entrants].sort(byCatches(room)) : caughtLast(entrants, () => 0, potatoCaughtId(room));
  return [...ordered, ...others];
}

/** Final places by public id. Untimed practice places nobody. */
export function potatoPlacings(room) {
  if (room.potatoSeconds === 0) return new Map();
  const entrants = potatoOrder(room).filter(player => potatoEntrant(room, player));
  return potatoMatch(room) ? placementRanks(entrants, byCatches(room))
    : finishRanks(entrants, () => 0, { caughtId: potatoCaughtId(room) });
}
