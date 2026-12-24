// Who has which mascot in a room. A phone may ask for one by id (public/mascots.js); the room settles clashes, so
// two people have the same mascot only when all of them are in use. No picture is ever sent, stored or served.
import { randomInt } from 'node:crypto';
import { MASCOTS, MASCOT_COLOURS, isMascot, mascotColour, mascotOf, mascotUrl } from './public/mascots.js';

const everyone = room => [room.players, room.waiting, room.computerBench].flatMap(holder => [...holder?.values() ?? []]);

/** The mascots in use, for the join form. Ids only: never who has them. */
export const takenMascots = room => [...new Set(everyone(room).map(player => mascotOf(player.avatar)).filter(Boolean))];

/**
 * The avatar address for a new player: the mascot they asked for if it is free, or the next free one along.
 * With no (valid) choice, a random free one. Once all are in use they are shared out evenly, each time in front of a
 * colour that mascot does not have yet, so that nobody in a full room of 300 looks the same.
 */
export function seatMascot(room, wanted) {
  const uses = new Map(MASCOTS.map(({ id }) => [id, []]));
  for (const player of everyone(room)) uses.get(mascotOf(player.avatar))?.push(mascotColour(player.avatar));
  const fewest = Math.min(...[...uses.values()].map(colours => colours.length));
  const from = isMascot(wanted) ? MASCOTS.findIndex(({ id }) => id === wanted) : randomInt(MASCOTS.length);
  const order = [...MASCOTS.slice(from), ...MASCOTS.slice(0, from)].filter(({ id }) => uses.get(id).length === fewest);
  const { id } = isMascot(wanted) ? order[0] : order[randomInt(order.length)];
  const colours = Array.from({ length: MASCOT_COLOURS }, (_, index) => index + 1);
  const worn = colour => uses.get(id).filter(used => used === colour).length;
  return mascotUrl(id, colours.reduce((best, colour) => worn(colour) < worn(best) ? colour : best));
}

/**
 * A room sealed before photos were removed can still name them (or the old robot picture). Everyone without a
 * mascot is given one, and every copy of the old address in scores, results and phase snapshots follows.
 */
export function giveMascots(room) {
  delete room.avatars;
  const fresh = new Map();
  for (const player of everyone(room)) {
    if (mascotOf(player.avatar)) continue;
    player.avatar = seatMascot(room);
    fresh.set(player.id, player.avatar);
  }
  if (!fresh.size) return;
  const seen = new Set();
  const visit = value => {
    if (!value || typeof value !== 'object' || seen.has(value) || Buffer.isBuffer(value)) return;
    seen.add(value);
    if (value instanceof Map || value instanceof Set) { for (const item of value.values()) visit(item); return; }
    if (!Array.isArray(value) && ![Object.prototype, null].includes(Object.getPrototypeOf(value))) return;
    if (Object.hasOwn(value, 'avatar') && !mascotOf(value.avatar)) {
      const mascot = fresh.get(value.id);
      if (mascot) value.avatar = mascot; else delete value.avatar;
    }
    for (const item of Object.values(value)) visit(item);
  };
  visit(room);
}
