// Crews: how the turn-based card tables (Bank, Colour Circuit, Relic Riot) seat a big group
// (owner direction, 19 December 2026: "every game should allow a large amount of people").
//
// Each table keeps the seat count its rules were balanced for. Up to that many players, everyone has a seat
// of their own, exactly as before. Above it, the players are shuffled and dealt round-robin into crews, one
// crew to a seat, so crew sizes differ by at most one. The rules engine only ever sees seats (crew IDs and
// names); it does not know crews exist, so every rule, deck and balance table is unchanged.
//
// A crew shares its seat and, where the game has one, its private hand: every member's phone shows the
// crew's hand, and no other phone, the TV, a public view or a log ever does. One member at a time is the
// caller and has the controls; the others see the same hand and who is calling. The caller rotates, so
// everyone in a crew takes real turns: per turn at Colour Circuit and Relic Riot, per card decision at Bank
// (each crew turn passes the call along the crew). A caller whose phone has been away past the reconnect
// grace is skipped for a connected crewmate, so a crew is never stuck while one of its members is still here.
//
// All state is plain data on room.tableCrews, so it survives the sealed room handover. No timers.
import {isConnected} from './room-presence.js';

/** Crew names. Not colours: Colour Circuit's cards already use colour names. */
export const CREW_NAMES = Object.freeze(['Foxes', 'Owls', 'Otters', 'Hares', 'Badgers', 'Herons', 'Robins', 'Wrens', 'Stoats', 'Larks', 'Newts', 'Puffins']);

/**
 * Seat a room. Returns {seats, crews}: `seats` is the roster for the rules engine ({id, name} each), and
 * `crews` is undefined when everyone has a seat of their own, or the plain-data crew record otherwise.
 * `players` are {id, name} in room order; `randomInt` is node:crypto.randomInt (or a seeded stand-in in tests).
 */
export function seatPlayers(players, maxSeats, randomInt) {
  if (players.length <= maxSeats) return {seats:players.map(({id, name}) => ({id, name})), crews:undefined};
  if (maxSeats > CREW_NAMES.length) throw new RangeError('Name every crew before allowing this many seats.');
  const order = players.map(({id}) => id);
  for (let index = order.length - 1; index > 0; index--) {
    const other = randomInt(index + 1);
    [order[index], order[other]] = [order[other], order[index]];
  }
  const list = Array.from({length:maxSeats}, (_, index) => ({id:'crew-' + (index + 1), name:CREW_NAMES[index], members:[], calls:0}));
  order.forEach((id, index) => list[index % maxSeats].members.push(id));
  return {seats:list.map(({id, name}) => ({id, name})), crews:{list}};
}

const crewList = room => room.tableCrews?.list ?? [];
export const hasCrews = room => crewList(room).length > 0;
export const crewFor = (room, seatId) => crewList(room).find(crew => crew.id === seatId);
const keyOf = (room, playerId) => [...room.players].find(([, player]) => player.id === playerId)?.[0];

/** The crew a player belongs to, or undefined (no crews, or not dealt into this game). */
export function crewOfPlayer(room, playerId) {
  return crewList(room).find(crew => crew.members.includes(playerId));
}

/**
 * The room key that may act for a seat right now: the crew member whose call it is, or, if their phone has
 * been away past the reconnect grace, the next connected member in rotation. Without crews, the seat's player.
 */
export function callerKey(room, seatId, now = Date.now()) {
  const crew = crewFor(room, seatId);
  if (!crew) return keyOf(room, seatId);
  const size = crew.members.length;
  const nominal = crew.calls % size;
  let fallback;
  for (let step = 0; step < size; step++) {
    const key = keyOf(room, crew.members[(nominal + step) % size]);
    if (!key) continue;
    fallback ??= key;
    if (isConnected(room, key, now)) return key;
  }
  return fallback;
}

/** Whether anyone who can act for this seat is still here (a crew counts as here while any member is). */
export function seatConnected(room, seatId, now = Date.now()) {
  const crew = crewFor(room, seatId);
  if (!crew) return isConnected(room, keyOf(room, seatId), now);
  return crew.members.some(id => {
    const key = keyOf(room, id);
    return key !== undefined && isConnected(room, key, now);
  });
}

/** The seat an authenticated room key plays for: its crew's seat, or its own player ID without crews. */
export function seatOfKey(room, key) {
  const player = room.players.get(key);
  if (!player) return undefined;
  return hasCrews(room) ? crewOfPlayer(room, player.id)?.id : player.id;
}

/** Pass the call to the next member of the seat's crew. */
export function passCall(room, seatId) {
  const crew = crewFor(room, seatId);
  if (crew) crew.calls++;
}

/** Room player IDs that share a seat's result (the crew's members, or the seat's own player). */
export const membersOf = (room, seatId) => crewFor(room, seatId)?.members ?? [seatId];

/** Expand a seat-keyed Map of places (or scores) to every member's player ID. */
export function expandToMembers(room, bySeat) {
  if (!hasCrews(room)) return bySeat;
  const out = new Map();
  for (const [seatId, value] of bySeat) for (const id of membersOf(room, seatId)) out.set(id, value);
  return out;
}

const names = (room, ids) => {
  const byId = new Map([...room.players.values()].map(player => [player.id, player.name]));
  return ids.map(id => ({id, name:byId.get(id) ?? 'Away'}));
};

/**
 * Public crew rosters for the TV and phones: who is in each crew and who is calling. Names are already public
 * in the room; nothing private (hands, decks, votes) is ever stored here.
 */
export function publicCrews(room, activeSeatId, now = Date.now()) {
  if (!hasCrews(room)) return undefined;
  return crewList(room).map(crew => {
    const caller = room.players.get(callerKey(room, crew.id, now));
    return {id:crew.id, name:crew.name, members:names(room, crew.members),
      ...(crew.id === activeSeatId && caller && {callerId:caller.id, callerName:caller.name})};
  });
}

/** This phone's own crew: its seat, its crewmates and whether it holds the call now. */
export function viewerCrew(room, key, activeSeatId, now = Date.now()) {
  const player = room.players.get(key);
  const crew = player && crewOfPlayer(room, player.id);
  if (!crew) return undefined;
  const callerId = room.players.get(callerKey(room, crew.id, now))?.id;
  const nextId = crew.members[(crew.calls + 1) % crew.members.length];
  return {seatId:crew.id, name:crew.name, members:names(room, crew.members), callerId,
    callerName:names(room, [callerId])[0].name, isCaller:callerId === player.id,
    active:crew.id === activeSeatId, nextCallerName:crew.members.length > 1 ? names(room, [nextId])[0].name : undefined};
}
