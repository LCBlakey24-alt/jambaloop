// Turnbuckle Tussle · Card Clash (22 December 2026): the public face of every card. Names, styles, rarity tiers and
// move names only. **No rating is in this file.** Ratings live on the server (card-clash-cards.js) and only reach the
// phone (or stable) that holds the card. Build record: docs/TURNBUCKLE_CARD_CLASH_2026-12-22.md.
//
// The cards re-use the cleared Main Event roster (public/main-event-roster.js): the 20 Showstoppers (the existing
// Turnbuckle Tussle wrestlers) and the 6 Hall of Fame veterans, with their own named Signature and Finisher. The 12
// Contenders stay out until their name check is written up, as before. Basic move names are generic wrestling terms.
import {SHOWSTOPPERS, HALL_OF_FAME} from './main-event-roster.js';

/** The four basic moves every card has, in card order. Generic names; ratings differ per card. */
export const BASICS = Object.freeze([
  Object.freeze({id:'clothesline', name:'Clothesline', anim:'clothesline'}),
  Object.freeze({id:'dropkick', name:'Dropkick', anim:'dropkick'}),
  Object.freeze({id:'top-rope', name:'Top-Rope Dive', anim:'elbow'}),
  Object.freeze({id:'suplex', name:'Suplex', anim:'suplex'}),
]);
export const MOVE_IDS = Object.freeze([...BASICS.map(move => move.id), 'signature', 'finisher']);
/** Hit points a landed move takes (owner's rule, 22 December 2026). */
export const DAMAGE = Object.freeze({basic:1, signature:2, finisher:3});
/** Landed hits that unlock the Signature. Landing the Signature unlocks the Finisher. */
export const HITS_FOR_SIGNATURE = 3;

/**
 * Rarity tiers. Commons are the 20 Showstoppers and can be picked; Foil is a shiny Showstopper and Hall of Fame a
 * veteran: both come only from Random, and both carry a small edge on every rating (card-clash-cards.js).
 */
export const RARITIES = Object.freeze({
  common:Object.freeze({label:'Common', face:'standard'}),
  foil:Object.freeze({label:'Foil Rare', face:'foil'}),
  legend:Object.freeze({label:'Hall of Fame', face:'prism'}),
});

const top = stats => Object.entries({power:stats.power, speed:stats.speed, agility:stats.agility, stamina:stats.stamina, crowd:stats.crowd})
  .sort((a, b) => b[1] - a[1])[0][0];
const STYLE = Object.freeze({power:'Powerhouse', speed:'Speedster', agility:'High-flyer', stamina:'Iron jaw', crowd:'Showboat'});

const face = (wrestler, tier) => Object.freeze({
  id:wrestler.id, name:wrestler.name, set:wrestler.set, no:wrestler.no, tier, style:STYLE[top(wrestler.stats)],
  gimmick:wrestler.gimmick, colours:Object.freeze([...wrestler.colours]),
  signature:wrestler.moves.find(move => move.tier === 'signature').name,
  finisher:wrestler.moves.find(move => move.tier === 'finisher').name,
  signatureAnim:wrestler.moves.find(move => move.tier === 'signature').anim,
  finisherAnim:wrestler.moves.find(move => move.tier === 'finisher').anim,
});

/** Every card a match can deal: the Showstoppers (common, or foil from Random) and the Hall of Fame (Random only). */
export const CARDS = Object.freeze([...SHOWSTOPPERS.map(item => face(item, 'showstopper')), ...HALL_OF_FAME.map(item => face(item, 'legend'))]);
export const cardById = new Map(CARDS.map(card => [card.id, card]));
/** The cards a player may pick by name (commons). */
export const PICKABLE = Object.freeze(CARDS.filter(card => card.tier === 'showstopper').map(card => card.id));
export const LEGENDS = Object.freeze(CARDS.filter(card => card.tier === 'legend').map(card => card.id));

/** A move's public name on a given card (the Signature and Finisher are the card's own). */
export function moveName(cardId, moveId) {
  const basic = BASICS.find(move => move.id === moveId);
  if (basic) return basic.name;
  const card = cardById.get(cardId);
  return moveId === 'signature' ? card?.signature ?? 'Signature' : moveId === 'finisher' ? card?.finisher ?? 'Finisher' : moveId;
}
export const moveTier = moveId => moveId === 'signature' || moveId === 'finisher' ? moveId : 'basic';
