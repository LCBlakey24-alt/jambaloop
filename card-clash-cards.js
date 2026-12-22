// Turnbuckle Tussle · Card Clash: every card's private ratings (22 December 2026). SERVER ONLY.
// This file must never be served to a browser, put in a room view, a stream or a log. A rating leaves the server only
// inside `me.card` for the phone (or the stable) that holds that card (card-clash-game.js publicView).
//
// Each card has an attack and a defence rating for every move: four basics plus its own Signature and Finisher.
// The order of a card's basic ratings comes from the wrestler's existing stats, so a card plays like its character:
//   Clothesline   attack by Power    defence by Stamina   (a heavy hitter, and a body that soaks it up)
//   Dropkick      attack by Speed    defence by Agility   (fast feet, and a nimble dodge)
//   Top-Rope Dive attack by Agility  defence by Speed     (a flyer, and getting out of the way)
//   Suplex        attack by Stamina  defence by Power     (grinding grapples, and being too heavy to lift)
// The values themselves are one ladder shared by every card (RATING.attack and RATING.defence): a card's strongest
// stat gets the top rung, its weakest the bottom. So every common card has exactly the same set of numbers, only on
// different moves, and no card can be higher than another on every rating ("no card strictly best"). A first version
// scaled each card's own stats; flat cards then lost badly to spiky ones (Captain Compost 0.62 of an even share, Pixel
// Pirate 1.27), because the attacker always chooses its best move. The ladder took that spread away.
// The Signature and Finisher ratings are the same for every common card (their names are each card's own).
// Rares carry a small edge on every rating (RATING.edge), tuned with scripts/card-clash-sim.mjs.
import {BASICS, CARDS, cardById} from './public/card-clash-roster.js';
import {wrestlerById} from './main-event-roster.js';

export const RATING = Object.freeze({
  /** Basic attack rungs, best to worst. */
  attack:Object.freeze([60, 54, 48, 42]),
  /** Basic defence rungs, best to worst: a little above the attacks, so a fair share of attacks is blocked. */
  defence:Object.freeze([66, 60, 54, 48]),
  signature:Object.freeze({attack:60, defence:46}),
  finisher:Object.freeze({attack:64, defence:45}),
  /** Added to a rare card's attack and defence ratings (every move). */
  edge:Object.freeze({common:Object.freeze({attack:0, defence:0}), foil:Object.freeze({attack:1, defence:0}), legend:Object.freeze({attack:1, defence:1})}),
});

const ATTACK = Object.freeze({clothesline:'power', dropkick:'speed', 'top-rope':'agility', suplex:'stamina'});
const DEFENCE = Object.freeze({clothesline:'stamina', dropkick:'agility', 'top-rope':'speed', suplex:'power'});

/** The ladder's rungs onto the four basics, by the card's own stat for each (ties keep card order). */
function ladderRow(stats, map, ladder) {
  const order = BASICS.map((move, index) => ({index, value:stats[map[move.id]]})).sort((a, b) => b.value - a.value || a.index - b.index);
  const row = Array(BASICS.length);
  order.forEach((item, rank) => { row[item.index] = ladder[rank]; });
  return row;
}

function baseRatings(cardId) {
  const stats = wrestlerById.get(cardId)?.stats;
  if (!stats) throw new RangeError('Unknown card ' + cardId);
  const attack = ladderRow(stats, ATTACK, RATING.attack);
  const defence = ladderRow(stats, DEFENCE, RATING.defence);
  const rows = {};
  BASICS.forEach((move, index) => { rows[move.id] = {attack:attack[index], defence:defence[index]}; });
  rows.signature = {...RATING.signature};
  rows.finisher = {...RATING.finisher};
  return rows;
}

const BASE = new Map(CARDS.map(card => [card.id, baseRatings(card.id)]));

/** A card's ratings at a rarity, as a fresh plain object {moveId:{attack, defence}}. */
export function ratingsFor(cardId, rarity = 'common') {
  const base = BASE.get(cardId);
  if (!base) throw new RangeError('Unknown card ' + cardId);
  const edge = RATING.edge[rarity] ?? RATING.edge.common;
  return Object.fromEntries(Object.entries(base).map(([move, row]) => [move, {attack:row.attack + edge.attack, defence:row.defence + edge.defence}]));
}

/** One rating: the attack or defence a card has for a move. */
export const rating = (cardId, rarity, moveId, side) => ratingsFor(cardId, rarity)[moveId][side];

export {cardById};
