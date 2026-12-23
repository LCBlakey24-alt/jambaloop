// Carry on as yourself (owner, 23 December 2026). Somebody who drops out of a room can come back on any phone:
// they enter the room code, see who is away, tap their own name and get that seat back exactly as it was.
//
// A seat keeps the key it was made with for as long as it lives. That key is how the whole room refers to the
// player (scores, answers, teams, the captain, hands, roles, turn orders), so it is never changed. A phone that
// carries a seat on is given a pass instead: a new secret that opens the same seat. From then on the seat's own key
// and any earlier pass open nothing, so only the newest phone holds the seat.
//
//   room.seatPasses  Map pass -> seat key   the one pass that opens each carried-on seat
//   room.oldPasses   Set of passes that no longer open anything (so their phones can be told why)
//
// Both are plain data and travel in the TV's sealed copy. Neither is ever part of a room view.
import { randomBytes } from 'node:crypto';
import { isComputerKey } from './computer-players.js';
import { mascotOf } from './public/mascots.js';
import { liveConnection } from './room-presence.js';

const testSetting = (name, fallback) => /^\d+$/.test(process.env[name] ?? '') ? Number(process.env[name]) : fallback;
// How long a phone must have been gone before its seat is offered: longer than a page reload or a dropped stream.
// SEAT_AWAY_MS is for tests only.
export const seatAwayMs = testSetting('SEAT_AWAY_MS', 6000);
const keepOldPasses = 100;

/** True once a phone has had no live stream and sent nothing for `ms`. Computer players are never away. */
export function phoneGone(room, key, ms, now = Date.now()) {
  return !isComputerKey(key) && !liveConnection(room, key) && now - (room.lastSeen?.get(key) ?? 0) >= ms;
}

const everyone = room => [...room.players, ...room.waiting];

/** The people whose seats can be carried on, for somebody holding the room code: public ids, names and mascots only. */
export function awayPeople(room, now = Date.now()) {
  return everyone(room).filter(([key]) => phoneGone(room, key, seatAwayMs, now)).map(([, player]) => publicSeat(player));
}
const publicSeat = player => ({ id: player.id, name: player.name, mascot: mascotOf(player.avatar) });

/** An away seat with this nickname, so "that name is taken" can offer the seat instead. */
export function awaySeatNamed(room, name, now = Date.now()) {
  const seat = everyone(room).find(([, player]) => player.name.toLowerCase() === name.toLowerCase());
  return seat && phoneGone(room, seat[0], seatAwayMs, now) ? publicSeat(seat[1]) : undefined;
}

/**
 * Which seat a request's key opens: `{key}` for the seat (or the key itself when it opens none, such as the TV's or
 * a stranger's), or `{moved: true}` when that seat has since been carried on from another phone.
 */
export function openSeat(room, presented) {
  if (presented === undefined || !room.seatPasses?.size && !room.oldPasses?.size) return { key: presented };
  const seat = room.seatPasses?.get(presented);
  if (seat !== undefined) return { key: seat };
  if (room.oldPasses?.has(presented) || passFor(room, presented) !== undefined) return { key: undefined, moved: true };
  return { key: presented };
}

const passFor = (room, seatKey) => [...room.seatPasses ?? []].find(([, key]) => key === seatKey)?.[0];

/**
 * Give an away seat to the phone asking for it. `attempt` is that phone's own random id for this try, so a reply
 * lost on the way back can be asked for again. Returns `{pass, player}`, or `{status, error, code}`.
 */
export function carryOn(room, playerId, attempt, now = Date.now()) {
  const seat = everyone(room).find(([key, player]) => player.id === playerId && !isComputerKey(key));
  if (!seat) return { status: 404, code: 'seat-gone', error: 'That player is no longer in the room.' };
  const [key, player] = seat;
  const again = attempt === undefined ? undefined : room.joinAttempts?.get(attempt);
  if (again !== undefined && room.seatPasses?.get(again) === key) return { pass: again, key, player, again: true };
  if (!phoneGone(room, key, seatAwayMs, now)) return { status: 409, code: 'seat-taken', error: player.name + ' is already back in the game.' };
  const last = passFor(room, key);
  const pass = randomBytes(18).toString('hex');
  retire(room, last ?? key);
  if (last !== undefined) room.seatPasses.delete(last);
  (room.seatPasses ??= new Map()).set(pass, key);
  // The retry ids of the phones that held this seat before must not hand it back to them.
  for (const [id, held] of room.joinAttempts ?? []) if (held === key || held === last) room.joinAttempts.delete(id);
  if (attempt !== undefined) (room.joinAttempts ??= new Map()).set(attempt, pass);
  return { pass, key, player };
}

function retire(room, pass) {
  room.oldPasses ??= new Set();
  room.oldPasses.add(pass);
  // A long night stays small. A seat's own first key is still refused while a pass opens that seat (openSeat).
  while (room.oldPasses.size > keepOldPasses) room.oldPasses.delete(room.oldPasses.values().next().value);
}

/** A removed seat takes its pass with it: that phone is simply not in the room any more. */
export function forgetSeat(room, seatKey) {
  for (const [pass, key] of room.seatPasses ?? []) if (key === seatKey) {
    room.seatPasses.delete(pass);
    for (const [id, held] of room.joinAttempts ?? []) if (held === pass) room.joinAttempts.delete(id);
  }
}
