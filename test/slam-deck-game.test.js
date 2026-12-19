// Turnbuckle Tussle rules engine: roster, deal, strike order, the fixed special order, charges, endings,
// privacy of the public view and authority over actions. Pure functions with injected time and randomness.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ROSTER, STATS, STAT_BUDGET, wrestlerOf} from '../public/slam-deck-roster.js';
import {portraitIds, portraitSvg} from '../public/slam-deck-art.js';
import {IMPLEMENTED_SPECIALS, MATCH_BOUTS, RING_EDGE, TIMING, act, advance, chargeCost, createGame, deckFor, publicView, ranks,
  resolveBout, ringEdge, specialApplies, strikeOrder} from '../slam-deck-game.js';
import {simulate} from '../scripts/slam-deck-balance.mjs';
import {edgeLine, prizeBreakdown} from '../public/slam-deck-view.js';

const first = () => 0;
const question = {prompt:'Which is right?', options:['Right', 'Wrong', 'Nope', 'No'], correct:0, category:'general', difficulty:1};
const drawQuestion = () => ({...question});
const all = state => new Set(state.players.map(player => player.id));
const card = id => id + '.1';
const finals = result => Object.fromEntries(result.cards.map(row => [row.playerId, row.final]));
/** A roster stat, so the rules tests follow the balanced numbers instead of copying them. */
const s = (id, stat) => wrestlerOf(id).stats[stat];
/** The ring-size edge a wrestler gets in a bout of `count`: a Guard for each rival of the chooser, or First strike. */
const edgeFor = (count, isChooser) => isChooser ? ringEdge(count).strike ?? 0 : ringEdge(count).guard ?? 0;
let actions = 0;

function newGame(names = ['a', 'b'], options = {}) {
  return createGame({gameId:'g', players:names.map(id => ({id, name:id.toUpperCase()})), ...options}, {randomInt:first, now:0});
}

/** A game opened at bout 1's bell with chosen piles (first card is the bout card). */
function bell(piles, {match = 'timed', bell: bellMode = 'standard', seatOrder} = {}) {
  let state = newGame(Object.keys(piles), {match, bell:bellMode});
  state.players.forEach(player => { player.pile = piles[player.id].map(id => id.includes('.') ? id : card(id)); });
  state.ringside = [];
  if (seatOrder) state.seatOrder = seatOrder;
  state = advance(state, TIMING.standard.deal, {randomInt:first, drawQuestion, present:all(state)}).state;
  assert.equal(state.phase, 'bell');
  return state;
}

const send = (state, playerId, type, extra = {}, now = 4500, present) => act(state, {role:'player', playerId},
  {gameId:state.gameId, boutId:state.boutId, actionId:'t' + (++actions), type, ...extra}, {now, randomInt:first, drawQuestion, present:present ?? all(state)});

function play(state, playerId, type, extra, now, present) {
  const result = send(state, playerId, type, extra, now, present);
  assert.equal(result.ok, true, result.error?.message);
  return result.state;
}

/** Answer (choice 0 is right) at the given receipt times; null skips a player. */
function answers(state, times, choices = {}) {
  for (const [id, at] of Object.entries(times)) if (at !== null) state = play(state, id, 'answer', {choice:choices[id] ?? 0}, at);
  return state;
}

/** Resolve a bout directly at a stat with chosen Signature uses, in strike order. The chooser is the first striker,
 *  or else the first pile listed (as if they were the last winner), unless `chooser` says otherwise. */
function bout(piles, {stat, use = [], times = {}, choices = {}, ringside = [], charges = {}, lastWinnerId = null, chooser} = {}) {
  const state = bell(piles);
  state.ringside = ringside.map(card);
  state.lastWinnerId = lastWinnerId;
  for (const [id, at] of Object.entries(times)) state.answers[id] = {choice:choices[id] ?? 0, at};
  Object.assign(state, strikeOrder(state));
  state.chooserId = chooser ?? state.strike[0] ?? Object.keys(piles)[0];
  state.stat = stat;
  for (const player of state.players) player.charges = charges[player.id] ?? 1;
  for (const id of use) state.signatures[id] = true;
  return {state, result:resolveBout(state, first)};
}

test('the roster is the brief’s 20 original wrestlers, each totalling 350, with every special implemented and drawn', () => {
  assert.equal(ROSTER.length, 20);
  assert.equal(new Set(ROSTER.map(item => item.name)).size, 20);
  assert.equal(new Set(ROSTER.map(item => item.id)).size, 20);
  for (const item of ROSTER) {
    assert.equal(STATS.reduce((sum, stat) => sum + item.stats[stat], 0), STAT_BUDGET, item.name);
    for (const stat of STATS) assert.ok(item.stats[stat] >= 30 && item.stats[stat] <= 99, item.name + ' ' + stat);
    assert.ok(item.gimmick.length > 10 && item.special.name && item.special.text);
    assert.ok(IMPLEMENTED_SPECIALS.includes(item.special.id), item.special.id + ' has an implementation');
    assert.match(portraitSvg(item.id, {label:item.name}), /^<svg[^>]+viewBox="0 0 200 200"/);
  }
  assert.deepEqual([...IMPLEMENTED_SPECIALS].sort(), ROSTER.map(item => item.special.id).sort(), 'one special per wrestler, none spare');
  assert.deepEqual([...portraitIds].sort(), ROSTER.map(item => item.id).sort(), 'one original portrait per wrestler');
  // Spot checks against the brief's table (balanced on 13 December 2026), and the balance cap of 95.
  assert.deepEqual(ROSTER[0].stats, {power:95, speed:55, agility:48, stamina:89, crowd:63});
  assert.deepEqual(wrestlerOf('sir-scone.2').stats, {power:61, speed:90, agility:67, stamina:37, crowd:95});
  assert.ok(ROSTER.every(item => STATS.every(stat => item.stats[stat] <= 95)));
  assert.equal(wrestlerOf('turbo-tortoise').stats.speed, Math.min(...ROSTER.map(item => item.stats.speed)), 'still the slowest');
  // Crowd Roar and Rain Delay cost two charges; every other special costs one.
  assert.deepEqual(ROSTER.filter(item => item.special.cost === 2).map(item => item.special.id).sort(), ['crowd-roar', 'rain-delay']);
  assert.ok(ROSTER.every(item => item.special.cost === 2 ? /Costs 2 charges/.test(item.special.text) : item.special.cost === 1));
});

test('deals 20 cards for 2–4 players and 40 for 5–8, face down and evenly, with the rest ringside', () => {
  const expected = {2:[10, 0], 3:[6, 2], 4:[5, 0], 5:[8, 0], 6:[6, 4], 7:[5, 5], 8:[5, 0]};
  for (const [count, [each, ringside]] of Object.entries(expected)) {
    const state = newGame(Array.from({length:Number(count)}, (_, index) => 'p' + index));
    assert.deepEqual(state.players.map(player => player.pile.length), Array(Number(count)).fill(each));
    assert.equal(state.ringside.length, ringside);
    const dealt = [...state.players.flatMap(player => player.pile), ...state.ringside];
    assert.deepEqual(dealt.sort(), deckFor(Number(count)).sort());
    assert.ok(state.players.every(player => player.charges === 1));
  }
  assert.throws(() => newGame(['solo']));
  assert.throws(() => newGame(Array.from({length:9}, (_, index) => 'p' + index)));
});

test('the fastest correct answer by server receipt strikes first; a photo finish favours fewer cards, then seat order', () => {
  let state = bell({a:['granite-gran', 'sir-scone'], b:['polite-yeti'], c:['dot-dynamo', 'sir-scone', 'thunderwool']}, {seatOrder:['c', 'b', 'a']});
  // b answers 200 ms after a: inside the 250 ms band, and b has fewer cards, so b strikes first. c is outside.
  state = answers(state, {a:5000, b:5200, c:5600});
  assert.equal(state.phase, 'choose', 'everyone here has answered, so the bell closes at once');
  assert.deepEqual(state.strike, ['b', 'a', 'c']);
  assert.equal(state.chooserId, 'b');
  assert.equal(state.chooserReason, 'fastest');
  // Equal cards inside the band: the seat order shuffled at the start decides.
  state = bell({a:['granite-gran'], b:['polite-yeti']}, {seatOrder:['b', 'a']});
  state = answers(state, {a:5000, b:5100});
  assert.deepEqual(state.strike, ['b', 'a']);
  // Outside the band, time alone decides; wrong and missing answers never strike.
  state = bell({a:['granite-gran'], b:['polite-yeti'], c:['dot-dynamo']});
  state = answers(state, {a:5300, b:5000, c:5010}, {c:2});
  assert.deepEqual(state.strike, ['b', 'a']);
  // Relaxed bell widens the photo finish to a second.
  state = bell({a:['granite-gran', 'sir-scone'], b:['polite-yeti']}, {bell:'relaxed'});
  state = answers(state, {a:5000, b:5900});
  assert.deepEqual(state.strike, ['b', 'a']);
  assert.equal(TIMING.relaxed.bell, 15000);
  assert.equal(TIMING.standard.band, 250);
});

test('nobody right: the last winner chooses, or a random seat on the first bout; a slow chooser gets their highest stat', () => {
  let state = bell({a:['granite-gran'], b:['polite-yeti']});
  state.lastWinnerId = 'b';
  state = answers(state, {a:5000, b:5100}, {a:1, b:2});
  assert.equal(state.chooserId, 'b');
  assert.equal(state.chooserReason, 'last-winner');
  state = bell({a:['granite-gran'], b:['polite-yeti']});
  state = answers(state, {a:5000, b:5100}, {a:1, b:2});
  assert.equal(state.chooserReason, 'random');
  // The chooser lets the six seconds run out: the server picks their card's highest stat.
  const timedOut = advance(state, state.deadline, {randomInt:first, drawQuestion, present:all(state)}).state;
  assert.equal(timedOut.stat, 'power');
  assert.equal(timedOut.statBy, 'timeout');
  // An away chooser is never waited for.
  state = bell({a:['iron-pudding'], b:['polite-yeti']});
  state = play(state, 'a', 'answer', {choice:0}, 5000, new Set(['b']));
  state = advance(state, state.deadline, {randomInt:first, drawQuestion, present:new Set(['b'])}).state;
  assert.equal(state.stat, 'stamina');
  assert.equal(state.statBy, 'away');
});

test('a wrong answer stuns that wrestler by 10; no answer has no effect; the highest value takes every card and the ringside pile', () => {
  const {state, result} = bout({a:['banjo-bouncer'], b:['kettlebell-kai'], c:['granite-gran']},
    {stat:'power', times:{a:5000, b:5100}, choices:{a:1}, ringside:['sir-scone']});
  // Banjo is stunned; Kai struck first and chose; Gran did not answer, so no stun. Rivals of the chooser get Guard +5.
  const guard = edgeFor(3, false);
  assert.deepEqual(finals(result), {a:s('banjo-bouncer', 'power') - 10 + guard, b:s('kettlebell-kai', 'power'), c:s('granite-gran', 'power') + guard});
  assert.equal(result.winnerId, 'c');
  assert.equal(result.won, 4, 'three bout cards and the ringside card');
  assert.equal(state.players.find(player => player.id === 'c').pile.length, 4);
  assert.deepEqual(state.ringside, []);
  assert.deepEqual(result.prize, {bout:3, ringside:1, loot:0});
  assert.equal(prizeBreakdown(result), '3 from the bout + 1 from ringside');
});

test('a three-player deal leaves two cards ringside, so the first winner takes 5: the headline explains the extra two', () => {
  // Owner screenshot check: "wins 5 cards" with three cards in the bout and piles of 10/5/5 afterwards.
  let state = newGame(['a', 'b', 'c']);
  assert.deepEqual(state.players.map(player => player.pile.length), [6, 6, 6]);
  assert.equal(state.ringside.length, 2);
  state = advance(state, TIMING.standard.deal, {randomInt:first, drawQuestion, present:all(state)}).state;
  state = answers(state, {a:4100, b:4800, c:5400});
  assert.equal(state.phase, 'choose');
  state = play(state, 'a', 'choose', {stat:'power'}, 5500);
  if (state.phase === 'signature') state = advance(state, state.deadline, {randomInt:first, drawQuestion, present:new Set()}).state;
  const {result} = state;
  assert.ok(result.winnerId, 'this deal has a clear winner');
  assert.equal(result.won, 5);
  assert.deepEqual(result.prize, {bout:3, ringside:2, loot:0});
  assert.equal(prizeBreakdown(result), '3 from the bout + 2 from ringside');
  assert.deepEqual(state.players.map(player => player.pile.length).sort((x, y) => y - x), [10, 5, 5]);
  // Without a ringside pile or Loot Drop, the headline needs no breakdown.
  assert.equal(prizeBreakdown({...result, prize:{bout:3, ringside:0, loot:0}}), '');
});

test('ties: After You wins a tie, otherwise the earliest striker; a tie with no correct answer is a stand-off feeding the ringside pile', () => {
  // Granite Gran and Polite Yeti have the same Power. Four wrestlers, so there is no ring-size edge to break the tie.
  assert.equal(s('granite-gran', 'power'), s('polite-yeti', 'power'));
  assert.deepEqual(ringEdge(4), {});
  const four = {a:['granite-gran'], b:['polite-yeti'], c:['pixel-pirate'], d:['moonbeam-mabel']};
  let {result} = bout(four, {stat:'power', times:{a:5000, b:5400}});
  assert.equal(result.winnerId, 'a');
  assert.equal(result.decidedBy, 'strike');
  ({result} = bout(four, {stat:'power', times:{a:5000, b:5400}, use:['b']}));
  assert.equal(result.winnerId, 'b');
  assert.equal(result.decidedBy, 'after-you');
  const standOff = bout(four, {stat:'power'});
  assert.equal(standOff.result.standOff, true);
  assert.deepEqual(standOff.state.ringside.sort(), ['granite-gran.1', 'moonbeam-mabel.1', 'pixel-pirate.1', 'polite-yeti.1']);
  assert.equal(standOff.state.lastWinnerId, null);
});

test('specials resolve in the brief’s fixed order: Shh!, stat changes, reversals, bonuses and stun, compare, result effects', () => {
  // (a) Shh! cancels every other special, and cancelled specials still spend their charge.
  let {state, result} = bout({a:['masked-librarian'], b:['glitter-goliath'], c:['dot-dynamo']}, {stat:'agility', use:['a', 'b', 'c'], charges:{b:2}});
  assert.equal(result.stat, 'agility');
  assert.deepEqual(Object.fromEntries(result.cards.map(row => [row.playerId, row.special.status])), {a:'used', b:'cancelled', c:'cancelled'});
  assert.ok(state.players.every(player => player.charges === 0), 'Crowd Roar spent both its charges even though it was cancelled');
  assert.deepEqual(finals(result), {a:s('masked-librarian', 'agility'), b:s('glitter-goliath', 'agility') + 5, c:s('dot-dynamo', 'agility') + 5});
  assert.equal(result.winnerId, 'c', 'Dot Dynamo’s Agility with Guard +5 beats the choosing Librarian');
  // Two copies of the same special (five or more players) are named once in the Shh! step.
  ({result} = bout({a:['masked-librarian'], b:['thunderwool.1'], c:['thunderwool.2']}, {stat:'power', use:['a', 'b', 'c']}));
  assert.ok(result.steps.includes('Shh! cancels Stampede'), result.steps.join(' | '));
  // (b) Competing stat changes: the earliest striker's change applies.
  ({result} = bout({a:['glitter-goliath'], b:['dot-dynamo']}, {stat:'power', use:['a', 'b'], times:{b:5000, a:5400}, charges:{a:2}}));
  assert.equal(result.stat, 'agility');
  assert.equal(result.cards.find(row => row.playerId === 'a').special.status, 'no-effect');
  ({result} = bout({a:['glitter-goliath'], b:['dot-dynamo']}, {stat:'power', use:['a', 'b'], times:{a:5000, b:5400}, charges:{a:2}}));
  assert.equal(result.stat, 'crowd');
  assert.equal(result.winnerId, 'a');
  // Rain Delay to Stamina.
  ({result} = bout({a:['duchess-drizzle'], b:['iron-pudding']}, {stat:'speed', use:['a'], charges:{a:2}}));
  assert.equal(result.stat, 'stamina');
  // (c) Reversal with stun: lowest wins, but a stun still hurts (it raises the value under a reversal).
  ({result} = bout({a:['moonbeam-mabel'], b:['turbo-tortoise'], c:['jetpack-juno']},
    {stat:'speed', use:['a'], times:{a:5000, b:5100}, choices:{b:1}}));
  assert.equal(result.lowestWins, true);
  // Under a reversal a stun adds 10 and the Guard takes 5 off, both counted as the advantage they are.
  assert.equal(result.cards.find(row => row.playerId === 'b').final, s('turbo-tortoise', 'speed') + 10 - edgeFor(3, false));
  assert.equal(result.winnerId, 'b', 'still the lowest Speed');
  // Slow and Steady only works on Speed.
  ({result} = bout({a:['turbo-tortoise'], b:['jetpack-juno']}, {stat:'speed', use:['a']}));
  assert.equal(result.winnerId, 'a');
  assert.equal(specialApplies({...bout({a:['turbo-tortoise'], b:['jetpack-juno']}, {stat:'power'}).state, boutCards:{a:card('turbo-tortoise'), b:card('jetpack-juno')}}, 'a', 'power'), false);
  // A stat change happens before a reversal: Ramp Rocket to Agility, then Topsy-Turvy.
  ({result} = bout({a:['dot-dynamo'], b:['moonbeam-mabel'], c:['iron-pudding']}, {stat:'power', use:['a', 'b'], times:{a:5000}}));
  assert.equal(result.stat, 'agility');
  assert.equal(result.winnerId, 'c', 'Iron Pudding’s 55 Agility is the lowest');
});

test('bonuses and penalties: Night Flight, Afterburner, Not on the List, Stampede, Second Wind, Tag Partner, Cold Snap and Knot Trick', () => {
  // Two wrestlers: the first pile chooses, the rival gets Guard +15.
  const guard2 = edgeFor(2, false);
  const mine = result => result.cards.find(row => row.playerId === 'a').final;
  let {result} = bout({a:['neon-nightjar'], b:['dot-dynamo']}, {stat:'agility', use:['a']});
  assert.equal(mine(result), s('neon-nightjar', 'agility') + 15);
  assert.equal(result.cards.find(row => row.playerId === 'b').final, s('dot-dynamo', 'agility') + guard2);
  assert.equal(result.winnerId, 'a');
  // Afterburner: +12 on Speed or Agility (balance pass), nothing on Power.
  ({result} = bout({a:['jetpack-juno'], b:['hailstorm-hattie']}, {stat:'speed', use:['a']}));
  assert.equal(mine(result), s('jetpack-juno', 'speed') + 12);
  ({result} = bout({a:['jetpack-juno'], b:['hailstorm-hattie']}, {stat:'agility', use:['a']}));
  assert.equal(mine(result), s('jetpack-juno', 'agility') + 12);
  assert.equal(specialApplies(bout({a:['jetpack-juno'], b:['hailstorm-hattie']}, {stat:'power'}).state, 'a', 'power'), false);
  ({result} = bout({a:['banjo-bouncer'], b:['kettlebell-kai']}, {stat:'power', use:['a']}));
  assert.equal(mine(result), s('banjo-bouncer', 'power') + 12);
  ({result} = bout({a:['thunderwool'], b:['banjo-bouncer']}, {stat:'stamina', use:['a']}));
  assert.equal(mine(result), s('thunderwool', 'stamina') + 10);
  // Second Wind needs the fewest (or equal fewest) cards.
  ({result} = bout({a:['captain-compost'], b:['iron-pudding', 'sir-scone']}, {stat:'stamina', use:['a']}));
  assert.equal(mine(result), s('captain-compost', 'stamina') + 20);
  assert.equal(result.winnerId, mine(result) > s('iron-pudding', 'stamina') + guard2 ? 'a' : 'b');
  // Tag Partner adds a quarter of the next card's bout stat, rounded down.
  ({result} = bout({a:['kettlebell-kai', 'granite-gran'], b:['banjo-bouncer']}, {stat:'power', use:['a']}));
  assert.equal(mine(result), s('kettlebell-kai', 'power') + Math.floor(s('granite-gran', 'power') / 4));
  // Cold Snap: every rival −8 (three wrestlers, so the chooser's rivals also have Guard +5).
  const guard3 = edgeFor(3, false);
  ({result} = bout({a:['hailstorm-hattie'], b:['jetpack-juno'], c:['pixel-pirate']}, {stat:'speed', use:['a']}));
  assert.deepEqual(finals(result), {a:s('hailstorm-hattie', 'speed'), b:s('jetpack-juno', 'speed') - 8 + guard3, c:s('pixel-pirate', 'speed') - 8 + guard3});
  assert.equal(result.winnerId, 'a');
  // Knot Trick: the rival with the best bout value loses 12. Dot struck first, so Pretzel and Nightjar have the Guard.
  ({result} = bout({a:['professor-pretzel'], b:['neon-nightjar'], c:['dot-dynamo']}, {stat:'agility', use:['a'], times:{c:5000}}));
  assert.deepEqual(finals(result), {a:s('professor-pretzel', 'agility') + guard3, b:s('neon-nightjar', 'agility') + guard3 - 12, c:s('dot-dynamo', 'agility')});
  assert.equal(result.winnerId, 'a');
});

test('the ring-size edge: rivals get a Guard in two- and three-wrestler bouts, the chooser First strike in six or more', () => {
  assert.deepEqual(RING_EDGE, {2:{guard:15}, 3:{guard:5}, 4:{}, 5:{}, 6:{strike:3}, 7:{strike:5}, 8:{strike:8}});
  assert.deepEqual(ringEdge(1), ringEdge(2), 'a lone wrestler never happens, but would read as two');
  // Two wrestlers: the rival's Guard shows as a note and decides a close bout.
  let {result} = bout({a:['granite-gran'], b:['thunderwool']}, {stat:'power', times:{a:5000}});
  assert.deepEqual(result.cards.find(row => row.playerId === 'b').notes, ['Guard +15']);
  assert.deepEqual(result.cards.find(row => row.playerId === 'a').notes, []);
  assert.equal(result.winnerId, 'b', 'Gran chose her best stat, but Thunderwool’s Power with Guard +15 beats it');
  // Six wrestlers: only the chooser gets First strike +3.
  const six = Object.fromEntries(['iron-pudding', 'granite-gran', 'polite-yeti', 'banjo-bouncer', 'thunderwool', 'sir-scone'].map((id, index) => ['p' + index, [id]]));
  ({result} = bout(six, {stat:'power', times:{p5:5000}}));
  assert.deepEqual(result.cards.find(row => row.playerId === 'p5').notes, ['First strike +3']);
  assert.ok(result.cards.filter(row => row.playerId !== 'p5').every(row => row.notes.length === 0));
  // The TV and phones are told the edge for the bout in words.
  assert.equal(edgeLine({edge:{guard:15}}), 'Small ring: every rival gets Guard +15');
  assert.equal(edgeLine({edge:{strike:8}, chooserId:'p', players:[{id:'p', name:'Pat'}]}), 'Big ring: Pat gets First strike +8');
  assert.equal(edgeLine({edge:{}}), '');
});

test('result effects: Wobble forces a stand-off, Cuppa Break keeps Gran, Loot Drop takes a card, Jam Tomorrow gains a charge', () => {
  let {state, result} = bout({a:['iron-pudding'], b:['banjo-bouncer']}, {stat:'speed', use:['a'], times:{b:5000}});
  assert.equal(result.standOff, true);
  assert.equal(result.decidedBy, 'wobble');
  assert.equal(state.ringside.length, 2);
  ({state, result} = bout({a:['granite-gran', 'sir-scone'], b:['banjo-bouncer']}, {stat:'power', use:['a']}));
  assert.equal(result.winnerId, 'b');
  assert.deepEqual(state.players.find(player => player.id === 'a').pile, ['sir-scone.1', 'granite-gran.1']);
  assert.equal(state.players.find(player => player.id === 'b').pile.length, 1);
  ({state, result} = bout({a:['pixel-pirate'], b:['granite-gran'], c:['sir-scone', 'thunderwool', 'dot-dynamo']}, {stat:'agility', use:['a'], times:{a:5000}}));
  assert.equal(result.winnerId, 'a');
  assert.deepEqual(result.loot, {fromId:'c', cardId:'dot-dynamo.1'});
  assert.equal(state.players.find(player => player.id === 'a').pile.length, 4);
  assert.deepEqual(result.prize, {bout:3, ringside:0, loot:1});
  assert.equal(prizeBreakdown(result), '3 from the bout + 1 by Loot Drop');
  ({state, result} = bout({a:['sir-scone'], b:['banjo-bouncer']}, {stat:'power', use:['a'], charges:{a:1}}));
  assert.equal(result.winnerId, 'b');
  assert.equal(state.players.find(player => player.id === 'a').charges, 2, 'the spent charge comes back plus one');
  ({state} = bout({a:['sir-scone'], b:['granite-gran']}, {stat:'speed', use:['a'], charges:{a:2}}));
  assert.equal(state.players.find(player => player.id === 'a').charges, 1, 'winning with Jam Tomorrow just spends the charge');
});

test('Signature charges: start with 1, gain 1 for every 3 correct answers, hold at most 2; the window only offers usable specials', () => {
  let state = bell({a:Array(8).fill('glitter-goliath').map((id, index) => id + '.' + (index % 2 + 1)), b:Array(8).fill('dot-dynamo.1')});
  assert.equal(state.players[0].charges, 1);
  for (let round = 1; round <= 6; round++) {
    const t = state.phaseStarted;
    state = answers(state, {a:t + 500, b:t + 600}, {b:1});
    assert.equal(state.players[0].correct, round);
    assert.equal(state.players[0].charges, round >= 3 ? 2 : 1, 'round ' + round);
    assert.equal(state.chooserId, 'a', `round ${round}: ${state.phase} ${JSON.stringify(state.strike)}`);
    if (state.phase === 'choose') state = play(state, 'a', 'choose', {stat:'power'}, t + 700);
    // Dot's Ramp Rocket (one charge) applies; Goliath's Crowd Roar costs two, so it is offered only from the third bout.
    if (state.phase === 'signature') {
      assert.deepEqual(state.eligible.sort(), round >= 3 ? ['a', 'b'] : ['b'], 'round ' + round);
      assert.equal(chargeCost(state.boutCards.a), 2);
      for (const id of state.eligible) state = play(state, id, 'signature', {use:false}, t + 800);
    }
    assert.equal(state.phase, 'reveal');
    state = advance(state, state.deadline, {randomInt:first, drawQuestion, present:all(state)}).state;
    if (state.phase !== 'bell') break;
  }
  // A special that cannot apply is not offered: Afterburner or Slow and Steady on a Power bout.
  state = bell({a:['jetpack-juno'], b:['turbo-tortoise']});
  state = answers(state, {a:5000, b:5400});
  state = play(state, 'a', 'choose', {stat:'power'}, 5200);
  assert.deepEqual(state.eligible, []);
  assert.equal(state.phase, 'reveal', 'with no usable special the bout resolves at once');
});

test('Curious Cat lets the first striker privately peek before choosing; only that phone sees it until the reveal', () => {
  let state = bell({a:['marmalade-max'], b:['banjo-bouncer'], c:['sir-scone']});
  state = answers(state, {a:5000, b:5400, c:5800});
  assert.equal(publicView(state, 'a').me.canPeek, true);
  assert.equal(send(state, 'b', 'peek', {targetId:'c'}).error.code, 'WRONG_PHASE');
  assert.equal(send(state, 'a', 'peek', {targetId:'a'}).error.code, 'INVALID_TARGET');
  assert.equal(send(state, 'a', 'peek', {targetId:'toString'}).error.code, 'INVALID_TARGET');
  state = play(state, 'a', 'peek', {targetId:'b'}, 5900);
  assert.equal(publicView(state, 'a').me.peek.card.id, 'banjo-bouncer');
  for (const viewer of [null, 'c']) assert.doesNotMatch(JSON.stringify(publicView(state, viewer)), /banjo-bouncer/);
  assert.equal(publicView(state, 'b').me.peek, undefined, 'the peeked player is not told');
  assert.equal(state.players[0].charges, 1, 'the charge is spent at the reveal, so the TV cannot tell yet');
  state = play(state, 'a', 'choose', {stat:'agility'}, 6000);
  for (const id of state.eligible) state = play(state, id, 'signature', {use:false}, 6100);
  assert.equal(state.phase, 'reveal');
  assert.equal(state.players[0].charges <= 1, true);
  assert.deepEqual(state.result.peek, {byId:'a', targetId:'b'});
});

test('the Timed match ends after its last bout with most cards winning; the Title match plays on until one player holds every card', () => {
  const run = (match, maxGuard = 400) => {
    let state = newGame(['a', 'b', 'c'], {match});
    let now = 0;
    for (let guard = 0; guard < maxGuard && state.phase !== 'finished'; guard++) {
      now += 500;
      state = advance(state, now, {randomInt:first, drawQuestion, present:all(state)}).state;
      if (state.phase === 'bell') state = answers(state, Object.fromEntries(Object.keys(state.boutCards).map((id, index) => [id, now + index * 300])));
    }
    return state;
  };
  const timed = run('timed');
  assert.equal(timed.phase, 'finished');
  assert.ok(timed.bout <= MATCH_BOUTS.timed);
  const order = ranks(timed);
  assert.equal(order[0].rank, 1);
  assert.ok(order.every((row, index) => index === 0 || row.cards <= order[index - 1].cards || row.pinnedAt !== null));
  const title = run('title', 1500);
  assert.equal(title.phase, 'finished');
  const holders = title.players.filter(player => player.pile.length > 0);
  assert.ok(holders.length === 1 || title.bout === MATCH_BOUTS.title, 'one player holds every card, or the 25-bout cap ends it');
  if (holders.length === 1) assert.equal(holders[0].pile.length + title.ringside.length, 20);
  assert.ok(title.players.filter(player => player.pile.length === 0).every(player => player.pinnedAt !== null), 'players out of cards are pinned');
});

test('pinned players watch, are placed by the bout they were pinned in, and equal card counts share a place', () => {
  const state = newGame(['a', 'b', 'c', 'd']);
  state.players[0].pile = ['granite-gran.1', 'sir-scone.1'];
  state.players[1].pile = ['polite-yeti.1', 'dot-dynamo.1'];
  state.players[2].pile = [];
  state.players[2].pinnedAt = 3;
  state.players[3].pile = [];
  state.players[3].pinnedAt = 5;
  assert.deepEqual(ranks(state).map(row => [row.id, row.rank]), [['a', 1], ['b', 1], ['d', 3], ['c', 4]]);
});

test('the public view is a whitelist: no other hand, deck order, answers or Signature choices before the reveal', () => {
  let state = bell({a:['granite-gran', 'sir-scone'], b:['polite-yeti', 'dot-dynamo'], c:['marmalade-max']});
  const leaks = (view, allowed) => ROSTER.map(item => item.id).filter(id => JSON.stringify(view).includes(id) && !allowed.includes(id));
  for (const [viewer, own] of [[null, []], ['a', ['granite-gran']], ['b', ['polite-yeti']]]) {
    const view = publicView(state, viewer);
    assert.deepEqual(leaks(view, own), [], 'bell view for ' + viewer);
    assert.equal(view.question.correct, undefined, 'no answer key during the bell');
    assert.equal(view.answers, undefined);
    for (const key of ['receipts', 'boutCards', 'signatures', 'eligible', 'peek']) assert.equal(view[key], undefined);
    for (const seat of view.players) assert.equal(seat.pile, undefined);
  }
  state = play(state, 'a', 'answer', {choice:2}, 5000);
  assert.equal(publicView(state, 'b').players.find(player => player.id === 'a').answered, true);
  assert.doesNotMatch(JSON.stringify(publicView(state, 'b')), /"choice"/);
  assert.equal(publicView(state, 'a').me.answer, 2, 'a phone sees its own answer');
  state = answers(state, {b:5100, c:5500});
  state = play(state, 'b', 'choose', {stat:'power'}, 5600);
  if (state.phase === 'signature') {
    for (const id of state.eligible) state = play(state, id, 'signature', {use:true}, 5700);
  }
  const revealed = publicView(state, null);
  assert.equal(revealed.phase, 'reveal');
  assert.deepEqual(revealed.result.cards.map(row => row.wrestlerId).sort(), ['granite-gran', 'marmalade-max', 'polite-yeti']);
  assert.deepEqual(leaks(revealed, ['granite-gran', 'marmalade-max', 'polite-yeti']), [], 'unplayed cards stay hidden');
});

test('authority: stale bouts, duplicate and reused action ids, answers after the bell, a second answer and the wrong chooser', () => {
  let state = bell({a:['granite-gran'], b:['polite-yeti']});
  assert.equal(send({...state}, 'a', 'answer', {choice:0, boutId:'g:9'}).error.code, 'STALE_ACTION');
  const command = {gameId:state.gameId, boutId:state.boutId, actionId:'same', type:'answer', choice:0};
  const once = act(state, {role:'player', playerId:'a'}, command, {now:5000, randomInt:first, drawQuestion, present:all(state)});
  const again = act(once.state, {role:'player', playerId:'a'}, command, {now:5100, randomInt:first, drawQuestion, present:all(state)});
  assert.equal(again.duplicate, true);
  assert.equal(again.state, once.state);
  assert.equal(act(once.state, {role:'player', playerId:'a'}, {...command, choice:1}, {now:5100, randomInt:first, present:all(state)}).error.code, 'ACTION_ID_REUSED');
  assert.equal(send(once.state, 'a', 'answer', {choice:1}, 5200).error.code, 'ALREADY_ANSWERED');
  assert.equal(send(once.state, 'b', 'answer', {choice:9}, 5200).error.code, 'INVALID_CHOICE');
  // The deadline has passed even if the timer has not fired: too late.
  assert.equal(send(once.state, 'b', 'answer', {choice:0}, once.state.deadline).error.code, 'WINDOW_CLOSED');
  assert.equal(act(state, {role:'host'}, {...command, actionId:'host'}, {now:5000}).error.code, 'FORBIDDEN');
  assert.equal(act(state, {role:'player', playerId:'zz'}, command, {now:5000}).error.code, 'FORBIDDEN');
  state = answers(state, {a:5000, b:5400});
  assert.equal(send(state, 'b', 'choose', {stat:'speed'}).error.code, 'NOT_CHOOSER');
  assert.equal(send(state, 'a', 'choose', {stat:'luck'}).error.code, 'INVALID_STAT');
  assert.equal(send(state, 'a', 'answer', {choice:0}).error.code, 'WINDOW_CLOSED');
  assert.equal(send(state, 'a', 'signature', {use:true}).error.code, 'WRONG_PHASE');
});

test('an away player’s card still enters every bout; the bell does not wait for them and play never stalls', () => {
  let state = bell({a:['banjo-bouncer'], b:['sir-scone'], c:['polite-yeti']});
  const here = new Set(['a', 'b']);
  state = play(state, 'a', 'answer', {choice:0}, 5000, here);
  assert.equal(state.phase, 'bell');
  state = play(state, 'b', 'answer', {choice:1}, 5100, here);
  assert.equal(state.phase, 'choose', 'everyone present has answered');
  assert.ok(Object.hasOwn(state.boutCards, 'c'), 'the away card is in the bout');
  state = play(state, 'a', 'choose', {stat:'power'}, 5200, here);
  if (state.phase === 'signature') state = advance(state, state.deadline, {randomInt:first, drawQuestion, present:here}).state;
  assert.equal(state.phase, 'reveal');
  assert.ok(state.result.cards.some(row => row.playerId === 'c'));
  assert.equal(state.result.cards.find(row => row.playerId === 'c').stunned, false, 'no answer, no stun');
  // Nobody present at all: the bell simply runs to its deadline.
  let empty = bell({a:['banjo-bouncer'], b:['sir-scone']});
  const none = new Set();
  assert.equal(advance(empty, empty.deadline - 1, {randomInt:first, drawQuestion, present:none}).changed, false);
  empty = advance(empty, empty.deadline, {randomInt:first, drawQuestion, present:none}).state;
  assert.notEqual(empty.phase, 'bell');
});

test('the host can withdraw a player: their pile goes ringside and they leave the placings', () => {
  let state = bell({a:['banjo-bouncer', 'dot-dynamo'], b:['sir-scone'], c:['polite-yeti']});
  const result = act(state, {role:'host'}, {gameId:state.gameId, boutId:state.boutId, actionId:'w', type:'withdraw', playerId:'c'}, {now:5000, randomInt:first, present:all(state)});
  assert.equal(result.ok, true);
  state = result.state;
  assert.equal(state.players[2].withdrawn, true);
  assert.deepEqual(state.ringside, ['polite-yeti.1']);
  assert.equal(Object.hasOwn(state.boutCards, 'c'), false);
  assert.deepEqual(ranks(state).map(row => row.id).includes('c'), false);
  assert.equal(act(state, {role:'player', playerId:'a'}, {gameId:state.gameId, boutId:state.boutId, actionId:'w2', type:'withdraw', playerId:'b'}, {now:5000}).error.code, 'FORBIDDEN');
  const last = act(state, {role:'host'}, {gameId:state.gameId, boutId:state.boutId, actionId:'w3', type:'withdraw', playerId:'b'}, {now:5000, randomInt:first, present:all(state)}).state;
  assert.equal(last.phase, 'finished', 'one player left ends the match');
});

test('balance: every card stays in the target band at 2, 4 and 8 players, and the chooser wins about 60% at every size', () => {
  // Targets (owner review, 13 December 2026): cards 42–58% at 2 and 4 players, 35–65% at 8; chooser 55–65%.
  // Seeded and repeatable. 100,000 bouts keep this test quick; it allows one point for sampling, and the build
  // record holds the 300,000-bout figures (scripts/slam-deck-balance.mjs).
  for (const [players, low, high] of [[2, .41, .59], [4, .41, .59], [8, .34, .66]]) {
    const run = simulate({players, rules:'full', bouts:100000});
    assert.ok(run.min >= low && run.max <= high, `${players} players: card win rates ${run.min}–${run.max} (${run.rates[0].name} lowest, ${run.rates.at(-1).name} highest)`);
    assert.ok(run.chooserRate >= .54 && run.chooserRate <= .66, `${players} players: the chooser wins ${run.chooserRate}`);
  }
});

test('TV reveal fit: names never break mid-word, text keeps the TV floor, and the fit pass runs after the legibility pass', async () => {
  const {readFileSync} = await import('node:fs');
  const css = readFileSync(new URL('../public/slam-deck.css', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const tvBlock = css.slice(css.indexOf('@media (min-width: 900px) and (min-height: 560px)'));
  assert.ok(tvBlock.length > 0, 'a TV reveal block sized in --sd-u');
  // Names wrap only between words, and every reveal text size is at least 16u (the floor is 16px at 720p, 24px at 1080p).
  assert.match(tvBlock, /\.sd-card-title h3[^{]*\{[^}]*overflow-wrap: normal; word-break: keep-all; hyphens: none;/);
  const sizes = [...tvBlock.matchAll(/font-size: calc\((\d+) \* var\(--sd-u\)\)/g)].map(match => Number(match[1]));
  assert.ok(sizes.length > 10 && sizes.every(size => size >= 16), `reveal text sizes ${sizes}`);
  assert.doesNotMatch(tvBlock, /\b(zoom|scale)\s*[:(]/, 'the fit never zooms or scales the cards');
  // After each draw and on resize, once text has been raised to the floor.
  assert.match(app, /enforceTvLegibility\(app\.querySelector\('section\.game'\)\);[\s\S]{0,400}fitSlamReveal\(app\.querySelector\('\.sd-stage'\)\)/);
  assert.match(app, /enforceTvLegibility\(game\);\n  fitHostQuestion\(app\);\n  fitSlamReveal\(game\.querySelector\('\.sd-stage'\)\);/);
  const {fitSlamReveal, SLAM_FIT_STEPS} = await import('../public/slam-deck-view.js');
  assert.equal(fitSlamReveal(null), 0, 'nothing to fit without a stage');
  for (let step = 1; step <= SLAM_FIT_STEPS; step++) assert.match(css, step === 1 ? /\.sd-reveal\[data-sd-fit\] / : new RegExp(`data-sd-fit="${step}"`), `fit step ${step} is styled`);
});

test('a stable\'s answer counts at its members\' average time, clamped inside the bell (big groups, 19 December 2026)', () => {
  const state = bell({a:['iron-pudding'], b:['iron-pudding.2']});
  const opened = state.phaseStarted;
  const at = (answerAt, now) => act(state, {role:'player', playerId:'a'}, {gameId:state.gameId, boutId:state.boutId, actionId:'avg' + (++actions),
    type:'answer', choice:0}, {now, answerAt, randomInt:first, drawQuestion, present:all(state)}).state.answers.a.at;
  assert.equal(at(opened + 1200, opened + 3000), opened + 1200, 'the mean, not the moment the last member answered');
  assert.equal(at(opened - 50, opened + 3000), opened, 'never before the bell opened');
  assert.equal(at(opened + 9000, opened + 3000), opened + 3000, 'never after the vote was played');
  assert.equal(at(undefined, opened + 3000), opened + 3000, 'one player answers at their own time');
});
