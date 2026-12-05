// Relic Riot, rule by rule (docs/RELIC_RIOT_RULES_2026-12-05.md, rules version original-2026-12-05).
// Each test names the rule it holds the engine to. Card numbers are read from the published cast,
// so a re-tuned number changes the card's sentence and this test together, never one without the other.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {cardView, createDeck, createGame, movesFor, publicView, secondShields, stormDamageAt, stormRisesAt, tableRules, CHARACTERS, MODES} from '../relic-riot-game.js';
import {chooseMove} from '../scripts/relic-riot-sim.mjs';
import {HOST, asPlayer, attempt, cardWith, cast, dealt, invariants, keyOf, move, ownCard, ownerOf, pass, play, random, refused, roster, seat, setHand, stage} from './relic-riot-helpers.js';

const others = id => ['troll', 'slime', 'ghost', 'kite'].filter(other => other !== id);
/** A three-character free-for-all with `id` on turn after the opening lap, holding `keys`. */
const trio = (id, keys, options) => stage(dealt([id, ...others(id).slice(0, 2)]), id, keys, options);
const effectOn = (state, id) => state.log.at(-1).effects?.find(effect => effect.playerId === id && effect.hit !== undefined);
const lastPlay = state => [...state.log].reverse().find(entry => entry.type === 'played');

test('rule: a hit takes health; the card goes to its owner’s discard pile and the turn passes on', () => {
  const state = trio('lantern', ['rattle', 'mend']);
  const [me, rival] = [seat(state, 'lantern'), seat(state, 'troll')];
  const next = play(state, 'rattle', rival.id);
  assert.equal(seat(next, 'troll').health, 7);
  assert.deepEqual(lastPlay(next).effects, [{playerId:rival.id, hit:3, damage:3, blocked:0, guarded:false, openingPrevented:0}]);
  assert.deepEqual(seat(next, 'lantern').discard.map(keyOf), ['rattle']);
  assert.equal(seat(next, 'lantern').hand.length, 1);
  assert.notEqual(next.currentPlayerId, me.id);
  assert.equal(next.turnNumber, state.turnNumber + 1);
  assert.match(lastPlay(next).message, /^Player \d plays Relic Rattle\. Player \d loses 3 health\.$/);
  invariants(next);
});

test('rule: shield soaks up a hit before health does, and never passes five', () => {
  const state = trio('lantern', ['rattle', 'lunge']);
  seat(state, 'troll').shield = 2;
  const hit = play(state, 'rattle', seat(state, 'troll').id);
  assert.deepEqual([seat(hit, 'troll').shield, seat(hit, 'troll').health], [0, 9]);
  assert.deepEqual([effectOn(hit, seat(state, 'troll').id).blocked, effectOn(hit, seat(state, 'troll').id).damage], [2, 1]);
  const warder = ownerOf('ward');
  const full = trio(warder, ['ward', 'rattle']);
  seat(full, warder).shield = 4;
  const warded = play(full, 'ward');
  assert.equal(seat(warded, warder).shield, 5);
  assert.equal(lastPlay(warded).effects[0].shieldGained, 1, 'only the shield actually gained is reported');
  const capped = trio(warder, ['ward', 'rattle']);
  seat(capped, warder).shield = 5;
  assert.deepEqual(lastPlay(play(capped, 'ward')).effects, [], 'a wasted card is still played, with nothing to report');
});

test('rule: healing never passes the character’s starting health and cannot bring anyone back', () => {
  const healer = ownerOf('mend');
  for (const [health, healed] of [[9, 2], [11, 1], [12, 0]]) {
    const state = trio(healer, ['mend', 'rattle']);
    seat(state, healer).health = health;
    const next = play(state, 'mend');
    assert.equal(seat(next, healer).health, health + healed);
    assert.deepEqual(lastPlay(next).effects, healed ? [{playerId:seat(state, healer).id, healed}] : []);
  }
});

test('rule: Go again gives one more play, three cards a turn is the limit, and you may stop early after the first', () => {
  const loop = ownCard('kite', 'loop');
  assert.equal(loop.again, true);
  const state = trio('kite', ['loop', 'loop', 'loop', 'rattle', 'rattle']);
  const rival = seat(state, 'troll').id;
  assert.equal(refused(state, 'end'), 'PLAY_REQUIRED');
  const one = play(state, 'loop', rival);
  assert.deepEqual([one.currentPlayerId, one.cardsPlayed, one.playsRemaining, one.turnId], [state.currentPlayerId, 1, 1, state.turnId]);
  assert.equal(publicView(one, state.currentPlayerId).canEnd, true);
  const two = play(one, 'loop', rival);
  assert.deepEqual([two.cardsPlayed, two.playsRemaining], [2, 1]);
  const three = play(two, 'loop', rival);
  assert.notEqual(three.currentPlayerId, state.currentPlayerId, 'the third card ends the turn even though it says Go again');
  assert.equal(seat(three, 'troll').health, 10 - 3 * loop.hit);
  assert.equal(seat(three, 'kite').hand.length, 2);
  const stopped = move(one, 'end');
  assert.notEqual(stopped.currentPlayerId, state.currentPlayerId);
  assert.deepEqual([stopped.log.at(-1).type, stopped.log.at(-1).reason], ['ended', 'chain-ended']);
  const plain = play(trio('kite', ['rattle', 'loop']), 'rattle', rival);
  assert.notEqual(plain.currentPlayerId, state.currentPlayerId, 'a card without Go again ends the turn');
  const last = play(trio('kite', ['loop']), 'loop', rival);
  assert.notEqual(last.currentPlayerId, state.currentPlayerId, 'a turn ends when the hand is empty');
});

test('rule: each turn starts by drawing one card; a hand stops at seven; an empty draw pile is the shuffled discard pile', () => {
  const state = trio('spore', ['rattle']);
  const next = seat(state, state.players[(state.activeIndex + 1) % 3].characterId);
  const before = next.hand.length;
  const after = play(state, 'rattle', next.id);
  assert.equal(after.players[after.activeIndex].hand.length, before + 1);
  const drawer = cardWith('draw');
  const spare = CHARACTERS.find(item => item.id === drawer.characterId).own.filter(card => card.key !== drawer.key).flatMap(card => Array(card.copies).fill(card.key));
  const full = trio(drawer.characterId, [drawer.key, 'rattle', 'rattle', 'rattle', ...spare]);
  assert.equal(seat(full, drawer.characterId).hand.length, 7);
  const filled = play(full, drawer.key, drawer.card.hit ? seat(full, others(drawer.characterId)[0]).id : undefined);
  assert.equal(seat(filled, drawer.characterId).hand.length, 7, 'drawing stops at seven');
  const recycle = trio('spore', ['delivery', 'rattle']);
  const me = seat(recycle, 'spore');
  me.discard = me.deck.splice(0);
  const recycled = play(recycle, 'delivery');
  assert.equal(seat(recycled, 'spore').hand.length, 1 + ownCard('spore', 'delivery').draw);
  assert.deepEqual(seat(recycled, 'spore').discard.map(keyOf), ['delivery'], 'the card being played is not shuffled back into its own draw');
  invariants(recycled);
  const nothing = trio('spore', ['delivery']);
  seat(nothing, 'spore').deck = [];
  const dry = play(nothing, 'delivery');
  assert.deepEqual([seat(dry, 'spore').hand.length, dry.phase], [0, 'playing'], 'with nothing left to draw the card simply draws nothing');
});

test('rule: a guard blocks the next hit completely, once, and does not stack', () => {
  const {characterId, key, card} = cardWith('guard');
  const state = trio(characterId, [key, 'rattle']);
  const me = seat(state, characterId);
  me.shield = 2;
  let next = play(state, key);
  assert.equal(seat(next, characterId).guard, true);
  assert.equal(publicView(next).players.find(player => player.id === me.id).guard, true, 'everyone can see the guard');
  if (card.again) next = move(next, 'end');
  const attacker = next.players[next.activeIndex];
  setHand(attacker, ['rattle', 'rattle']);
  Object.assign(next, {round:2, lapTurns:0});
  next = play(next, 'rattle', me.id);
  assert.deepEqual([seat(next, characterId).guard, seat(next, characterId).health, seat(next, characterId).shield], [false, 10, 2], 'no health and no shield is lost');
  assert.deepEqual(effectOn(next, me.id), {playerId:me.id, hit:3, damage:0, blocked:0, guarded:true, openingPrevented:0});
  assert.match(lastPlay(next).message, /guard blocks it completely/);
  const second = next.players[next.activeIndex];
  setHand(second, ['rattle']);
  next = play(next, 'rattle', me.id);
  assert.deepEqual([seat(next, characterId).health, seat(next, characterId).shield], [9, 0], 'the next hit lands as usual');
  const twice = trio(characterId, [key, 'rattle']);
  seat(twice, characterId).guard = true;
  assert.equal(lastPlay(play(twice, key)).effects.some(effect => effect.guardGained), false, 'a second guard adds nothing');
});

test('rule: a hit that shield cannot stop goes straight to health and leaves the shield where it was', () => {
  const {characterId, key, card} = cardWith('pierce');
  const state = trio(characterId, [key, 'rattle']);
  const rival = seat(state, others(characterId)[0]);
  rival.shield = 3;
  const next = play(state, key, rival.id);
  assert.deepEqual([seat(next, rival.characterId).shield, seat(next, rival.characterId).health], [3, 10 - card.hit]);
});

test('rule: “the nearest rival on each side” hits the living neighbours only, once each', () => {
  const {characterId, key, card} = cardWith('hitSides');
  const five = stage(dealt([characterId, ...others(characterId), 'wizard'].slice(0, 5)), characterId, [key, 'rattle']);
  const index = five.activeIndex;
  const at = offset => five.players[(index + offset + 5) % 5];
  let next = play(five, key);
  const healthOf = (state, player) => state.players.find(item => item.id === player.id).health;
  assert.deepEqual([1, 2, 3, 4].map(offset => healthOf(next, at(offset))), [10 - card.hitSides, 10, 10, 10 - card.hitSides]);
  assert.equal(publicView(five, at(0).id).targetIds.length, 4, 'a card that names one rival may still choose anyone at a small table');
  const gap = structuredClone(five);
  Object.assign(gap.players[(index + 1) % 5], {health:0, eliminated:true, rank:5});
  next = play(gap, key);
  assert.deepEqual([2, 3, 4].map(offset => healthOf(next, at(offset))), [10 - card.hitSides, 10, 10 - card.hitSides], 'a knocked-out neighbour is skipped');
  const duel = stage(dealt([characterId, others(characterId)[0]]), characterId, [key, 'rattle']);
  next = play(duel, key);
  assert.equal(seat(next, others(characterId)[0]).health, 10 - card.hitSides, 'with one rival left it is hit once, not twice');
  assert.equal(lastPlay(next).effects.length, 1);
});

test('rule: Hedge Hammer grows one shield only when Bramble-8 has none', () => {
  const state = trio('brass', ['hammer', 'rattle']);
  const rival = seat(state, 'troll').id;
  assert.equal(seat(play(state, 'hammer', rival), 'brass').shield, 1);
  seat(state, 'brass').shield = 2;
  const next = play(state, 'hammer', rival);
  assert.deepEqual([seat(next, 'brass').shield, seat(next, 'troll').health], [2, 7]);
});

test('rule: a card that makes a rival lose cards moves them to that rival’s own discard pile at random', () => {
  const {characterId, key, card} = cardWith('discard');
  const state = trio(characterId, [key, 'rattle']);
  const rival = seat(state, others(characterId)[0]);
  setHand(rival, ['rattle', 'jab', 'mend']);
  const next = play(state, key, rival.id);
  const after = seat(next, rival.characterId);
  assert.equal(after.hand.length, 3 - card.discard + (next.currentPlayerId === rival.id ? 1 : 0));
  assert.ok(after.discard.length >= card.discard);
  invariants(next);
  const empty = trio(characterId, [key, 'rattle']);
  seat(empty, rival.characterId).hand = [];
  seat(empty, rival.characterId).deck = createDeck(rival.characterId);
  assert.equal(lastPlay(play(empty, key, rival.id)).effects.some(effect => effect.discarded), false, 'an empty hand loses nothing');
});

test('rule: taking a rival’s shield gives it to you up to five; breaking a shield just removes it; then the hit lands', () => {
  const steal = cardWith('stealShield');
  let state = trio(steal.characterId, [steal.key, 'rattle']);
  let rival = seat(state, others(steal.characterId)[0]);
  rival.shield = 3;
  seat(state, steal.characterId).shield = 4;
  let next = play(state, steal.key, rival.id);
  assert.deepEqual([seat(next, rival.characterId).shield, seat(next, steal.characterId).shield, seat(next, rival.characterId).health], [0, 5, 10 - steal.card.hit]);
  const breaker = cardWith('breakShield');
  state = trio(breaker.characterId, [breaker.key, 'rattle']);
  rival = seat(state, others(breaker.characterId)[0]);
  rival.shield = 4;
  next = play(state, breaker.key, rival.id);
  assert.deepEqual([seat(next, rival.characterId).shield, seat(next, breaker.characterId).shield, seat(next, rival.characterId).health], [0, 0, 10 - breaker.card.hit]);
  assert.equal(lastPlay(next).effects[0].shieldLost, 4);
});

test('rule: Dive Bomb adds one for each card already played this turn; Landslide adds one for each shield held', () => {
  const combo = cardWith('combo');
  assert.equal(combo.characterId, 'kite');
  const loop = ownCard('kite', 'loop');
  const state = trio('kite', ['loop', 'loop', combo.key]);
  const rival = seat(state, 'troll').id;
  assert.equal(seat(play(state, combo.key, rival), 'troll').health, 10 - combo.card.hit, 'played first it has no bonus');
  const third = play(play(play(state, 'loop', rival), 'loop', rival), combo.key, rival);
  assert.equal(seat(third, 'troll').health, Math.max(0, 10 - 2 * loop.hit - (combo.card.hit + 2)));
  const wall = cardWith('hitPerShield');
  const built = trio(wall.characterId, [wall.key, 'rattle']);
  seat(built, wall.characterId).shield = 3;
  const landed = play(built, wall.key, seat(built, others(wall.characterId)[0]).id);
  assert.equal(seat(landed, others(wall.characterId)[0]).health, 10 - (wall.card.hit + 3));
  assert.equal(seat(landed, wall.characterId).shield, 3, 'the shield is counted, not spent');
});

test('rule: Return to Sender takes back the top card of your own discard pile', () => {
  const {characterId, key} = cardWith('returnLast');
  const state = trio(characterId, [key, 'rattle']);
  const me = seat(state, characterId);
  me.discard.push(me.deck.pop());
  const wanted = me.discard.at(-1);
  const next = play(state, key);
  assert.ok(seat(next, characterId).hand.includes(wanted));
  assert.equal(next.currentPlayerId, me.id, 'and goes again');
  const none = play(trio(characterId, [key, 'rattle']), key);
  assert.equal(seat(none, characterId).hand.length, 1, 'with an empty discard pile nothing comes back');
  invariants(next);
});

test('regression: a card brought back by Return to Sender can be played again the same turn, and the log keeps both plays apart', () => {
  const {characterId, key} = cardWith('returnLast');
  const state = trio(characterId, ['jab', key]);
  const [first, second] = others(characterId).slice(0, 2).map(id => seat(state, id).id);
  const jab = seat(state, characterId).hand.find(id => keyOf(id) === 'jab');
  let next = play(state, 'jab', first);
  next = play(next, key);
  assert.ok(seat(next, characterId).hand.includes(jab), 'the same Quick Jab is back in hand');
  next = move(next, 'play', {cardId:jab, targetId:second});
  const plays = next.log.filter(entry => entry.type === 'played' && entry.card.id === jab && entry.turnNumber === state.turnNumber);
  assert.deepEqual(plays.map(entry => entry.targetId), [first, second], 'two separate entries, oldest first');
  invariants(next);
});

test('rule: in a free-for-all a “yourself or a teammate” card helps only yourself, and “every teammate” means you', () => {
  for (const field of ['friendHeal', 'friendShield', 'teamHeal', 'teamShield']) {
    const {characterId, key, card} = cardWith(field);
    const state = trio(characterId, [key, 'rattle'], {health:6});
    const me = seat(state, characterId), rival = seat(state, others(characterId)[0]);
    if (field.startsWith('friend')) assert.equal(refused(state, 'play', {cardId:me.hand[0], targetId:rival.id}), 'INVALID_TARGET');
    else assert.equal(refused(state, 'play', {cardId:me.hand[0], targetId:me.id}), 'INVALID_TARGET', 'a team card takes no target');
    const next = play(state, key, field.startsWith('friend') ? me.id : undefined);
    const gain = field.endsWith('Heal') ? seat(next, characterId).health - 6 : seat(next, characterId).shield;
    assert.equal(gain, card[field], `${card.label} helps its owner`);
    assert.deepEqual(next.players.filter(player => player.id !== me.id).map(player => [player.health, player.shield]), [[6, 0], [6, 0]], 'no rival is helped');
    assert.deepEqual(publicView(state, me.id).friendIds, [me.id]);
  }
});

test('team battle: allies cannot be attacked; named cards can heal or shield an ally; team cards reach every ally still standing', () => {
  const four = (id, keys) => {
    const item = CHARACTERS.find(entry => entry.id === id);
    const ally = CHARACTERS.find(entry => entry.side === item.side && entry.id !== id).id;
    const foes = CHARACTERS.filter(entry => entry.side !== item.side).slice(0, 2).map(entry => entry.id);
    return {ally, foes, state:stage(dealt([id, foes[0], ally, foes[1]], {mode:'teams'}), id, keys, {health:6})};
  };
  {
    const healer = CHARACTERS.find(item => item.side === 'heroes' && item.mix.mend > 0).id;
    const {ally, foes, state} = four(healer, ['rattle', 'mend']);
    const me = seat(state, healer);
    assert.deepEqual(publicView(state, me.id).targetIds.sort(), foes.map(id => seat(state, id).id).sort(), 'only the other side can be chosen');
    assert.deepEqual(publicView(state, me.id).friendIds.sort(), [me.id, seat(state, ally).id].sort());
    assert.equal(refused(state, 'play', {cardId:me.hand[0], targetId:seat(state, ally).id}), 'INVALID_TARGET');
    assert.equal(refused(state, 'play', {cardId:me.hand[1], targetId:seat(state, ally).id}), 'INVALID_TARGET', 'an ordinary heal card is for yourself only');
  }
  for (const field of ['friendHeal', 'friendShield']) {
    const {characterId, key, card} = cardWith(field);
    const {ally, foes, state} = four(characterId, [key, 'rattle']);
    assert.equal(refused(state, 'play', {cardId:seat(state, characterId).hand[0], targetId:seat(state, foes[0]).id}), 'INVALID_TARGET');
    const next = play(state, key, seat(state, ally).id);
    const helped = seat(next, ally);
    assert.equal(field === 'friendHeal' ? helped.health - 6 : helped.shield, card[field]);
    assert.deepEqual([seat(next, characterId).health, seat(next, characterId).shield], [6, 0], 'the ally is helped instead of the owner');
    const self = play(state, key);
    assert.equal(field === 'friendHeal' ? seat(self, characterId).health - 6 : seat(self, characterId).shield, card[field], 'with nobody named it helps its owner');
  }
  for (const field of ['teamHeal', 'teamShield']) {
    const {characterId, key, card} = cardWith(field);
    const {ally, foes, state} = four(characterId, [key, 'rattle']);
    const next = play(state, key);
    for (const id of [characterId, ally]) assert.equal(field === 'teamHeal' ? seat(next, id).health - 6 : seat(next, id).shield, card[field]);
    for (const id of foes) assert.deepEqual([seat(next, id).health, seat(next, id).shield], [6, 0]);
    const alone = structuredClone(state);
    Object.assign(seat(alone, ally), {health:0, eliminated:true, rank:2});
    assert.equal(seat(play(alone, key), ally).health, 0, 'a knocked-out ally stays out');
  }
  {
    const sides = cardWith('hitSides');
    const {ally, foes, state} = four(sides.characterId, [sides.key, 'rattle']);
    const next = play(state, sides.key);
    assert.equal(seat(next, ally).health, 6, 'allies are never caught by a both-sides hit');
    for (const id of foes) assert.equal(seat(next, id).health, 6 - sides.card.hitSides);
  }
});

test('rule: in the opening lap one rival’s turn can take at most 2 health from you, chains included', () => {
  const loop = ownCard('kite', 'loop');
  const state = trio('kite', ['loop', 'loop', 'rattle'], {round:1, health:12});
  const [a, b] = others('kite').slice(0, 2).map(id => seat(state, id).id);
  let next = play(state, 'loop', a);
  assert.equal(seat(next, 'troll').health, 12 - Math.min(2, loop.hit));
  next = play(next, 'loop', a);
  assert.equal(seat(next, 'troll').health, 10);
  next = play(next, 'rattle', a);
  assert.equal(seat(next, 'troll').health, 10, 'a third hit in the same turn takes nothing more');
  assert.deepEqual([effectOn(next, a).damage, effectOn(next, a).openingPrevented], [0, 3]);
  assert.match(lastPlay(next).message, /protected in the first lap/);
  const split = play(play(state, 'loop', a), 'rattle', b);
  assert.deepEqual([seat(split, 'troll').health, seat(split, 'slime').health], [12 - Math.min(2, loop.hit), 10], 'the limit is per rival, so another rival can still lose 2');
  const big = play(trio('kite', ['rattle', 'loop'], {round:1, health:12}), 'rattle', a);
  assert.deepEqual([seat(big, 'troll').health, effectOn(big, a).openingPrevented], [10, 1]);
  assert.equal(publicView(state).openingProtection, true);
  const shielded = trio('kite', ['rattle', 'loop'], {round:1, health:12});
  seat(shielded, 'troll').shield = 2;
  const after = play(shielded, 'rattle', a);
  assert.deepEqual([seat(after, 'troll').shield, seat(after, 'troll').health], [0, 11], 'shield is spent first, then the limit applies to health');
  const later = play(trio('kite', ['rattle', 'loop'], {round:2, health:12}), 'rattle', a);
  assert.equal(seat(later, 'troll').health, 9, 'after the opening lap a hit lands in full');
  assert.equal(publicView(later).openingProtection, false);
});

test('rule: at tables of five or more nobody can be attacked below 6 health in the opening lap', () => {
  assert.deepEqual([2, 3, 4, 5, 8, 12].map(count => tableRules('ffa', count).openingFloor), [0, 0, 0, 6, 6, 6]);
  assert.deepEqual([4, 5, 12].map(count => tableRules('teams', count).openingFloor), [0, 6, 6]);
  const state = stage(dealt(cast(6)), 'lantern', ['rattle', 'jab'], {round:1, health:7});
  const rival = publicView(state, seat(state, 'lantern').id).targetIds[0];
  const next = play(state, 'rattle', rival);
  assert.equal(next.players.find(player => player.id === rival).health, 6);
  const floor = stage(dealt(cast(6)), 'lantern', ['rattle', 'jab'], {round:1, health:6});
  const held = play(floor, 'rattle', rival);
  assert.equal(held.players.find(player => player.id === rival).health, 6);
  let lap = dealt(cast(12));
  const mind = random(3);
  while (lap.round === 1) {
    const {cardId, targetId} = chooseMove(lap, mind);
    lap = move(lap, 'play', {cardId, ...(targetId ? {targetId} : {})});
  }
  assert.ok(lap.players.every(player => player.health >= 6 && player.turnsTaken >= 1), 'everyone had a first turn and kept at least half their health');
});

test('rule: at a free-for-all of seven or more you can only attack the two nearest rivals on each side', () => {
  assert.deepEqual([2, 6, 7, 12].map(count => tableRules('ffa', count).reach), [0, 0, 2, 2]);
  assert.deepEqual([8, 12].map(count => tableRules('teams', count).reach), [0, 0], 'a team battle has no reach limit');
  const state = stage(dealt(cast(9)), 'lantern', ['rattle', 'jab']);
  const index = state.activeIndex;
  const at = offset => state.players[(index + offset + 9) % 9];
  assert.deepEqual(publicView(state, at(0).id).targetIds.sort(), [1, 2, -1, -2].map(offset => at(offset).id).sort());
  assert.equal(publicView(state).reach, 2);
  assert.equal(refused(state, 'play', {cardId:at(0).hand[0], targetId:at(4).id}), 'INVALID_TARGET');
  assert.equal(play(state, 'rattle', at(2).id).players.find(player => player.id === at(2).id).health, 7);
  const thinned = structuredClone(state);
  for (const offset of [1, 2]) Object.assign(thinned.players[(index + offset) % 9], {health:0, eliminated:true, rank:9});
  assert.deepEqual(publicView(thinned, at(0).id).targetIds.sort(), [3, 4, -1, -2].map(offset => at(offset).id).sort(), 'reach skips the knocked-out and finds the next two standing');
  const six = stage(dealt(cast(6)), 'lantern', ['rattle']);
  assert.equal(publicView(six, seat(six, 'lantern').id).targetIds.length, 5, 'at six or fewer anyone can be chosen');
});

test('rule: laps are counted in turns; after lap one a lap is one turn longer than the characters standing, so the storm creeps round the table', () => {
  assert.deepEqual([2, 3, 4, 12].map(count => tableRules('ffa', count).creep), [0, 1, 1, 1]);
  let state = dealt(cast(4));
  const rounds = [];
  for (let turn = 0; turn < 14; turn++) { rounds.push(state.round); state = pass(state); }
  assert.deepEqual(rounds, [1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3], 'four turns, then five at a time');
  assert.equal(publicView(state).lapTurnsLeft, 5);
  let duel = dealt(cast(2));
  const duelRounds = [];
  for (let turn = 0; turn < 6; turn++) { duelRounds.push(duel.round); duel = pass(duel); }
  assert.deepEqual(duelRounds, [1, 1, 2, 2, 3, 3], 'a duel simply alternates');
  const order = [];
  let round = dealt(cast(5));
  for (let turn = 0; turn < 10; turn++) { order.push(round.activeIndex); round = pass(round); }
  assert.deepEqual(order, [0, 1, 2, 3, 4, 0, 1, 2, 3, 4], 'seats always play in order');
});

/** [first lap, first damage and each rise, laps between rises] for 2–12 players (owner's decision, 5 December 2026). */
const STORM_TABLE = {
  ffa:[[9, 1, 1], [6, 1, 1], [6, 1, 1], [6, 1, 3], [6, 1, 3], [6, 1, 3], [6, 1, 3], [5, 1, 3], [5, 1, 3], [4, 1, 3], [3, 1, 3]],
  teams:[[9, 1, 1], [8, 1, 1], [7, 1, 1], [5, 1, 3], [4, 1, 3], [4, 1, 3], [2, 1, 3], [2, 1, 3], [2, 1, 2], [3, 2, 2], [3, 2, 2]],
};
const SIZES = Array.from({length:11}, (_, index) => index + 2);
/** The storm before 5 December: lap 9 in a duel, then earlier at bigger tables, rising every lap (by 2 above 8). */
const EARLIER = {ffa:[9, 6, 6, 5, 5, 4, 4, 3, 3, 3, 3], teams:[9, 7, 7, 4, 4, 4, 4, 3, 3, 3, 3]};
const nineLaps = rules => Array.from({length:9}, (_, lap) => stormDamageAt(rules, rules.stormStart + lap)).reduce((sum, damage) => sum + damage, 0);

test('rule: the storm starts later or grows more slowly at every table size, from one table of numbers', () => {
  for (const mode of MODES) assert.deepEqual(SIZES.map(count => {
    const rules = tableRules(mode, count);
    return [rules.stormStart, rules.stormStep, rules.stormEvery];
  }), STORM_TABLE[mode], mode);
  for (const mode of MODES) SIZES.forEach((count, index) => {
    const rules = tableRules(mode, count);
    const earlier = {stormStart:EARLIER[mode][index], stormStep:count > 8 ? 2 : 1, stormEvery:1};
    // A team battle of 8 to 10 cannot wait (a long game tips towards the Heroes), so there it starts early but weak.
    if (!(mode === 'teams' && count >= 8 && count <= 10)) assert.ok(rules.stormStart >= earlier.stormStart, `${mode} ${count} starts no earlier`);
    assert.ok(nineLaps(rules) <= nineLaps(earlier), `${mode} ${count}: its first nine storms add up to no more than before`);
    for (let lap = 1; lap <= 12; lap++) assert.ok(stormDamageAt(rules, lap) <= Math.max(stormDamageAt(earlier, lap), rules.stormStep), `${mode} ${count} lap ${lap} hits no harder`);
  });
});

test('rule: storm damage follows its schedule, and the next rise is always the next lap that hits harder', () => {
  const slow = {stormStart:6, stormStep:1, stormEvery:3};
  assert.deepEqual([1, 5, 6, 7, 8, 9, 11, 12, 15].map(round => stormDamageAt(slow, round)), [0, 0, 1, 1, 1, 2, 2, 3, 4]);
  assert.deepEqual([1, 5, 6, 8, 9, 12].map(round => stormRisesAt(slow, round)), [6, 6, 9, 9, 12, 15]);
  const big = {stormStart:3, stormStep:2, stormEvery:2};
  assert.deepEqual([2, 3, 4, 5, 6, 7].map(round => stormDamageAt(big, round)), [0, 2, 2, 4, 4, 6]);
  assert.deepEqual([8, 9, 10, 11].map(round => stormDamageAt({stormStart:9, stormStep:1}, round)), [0, 1, 2, 3],
    'a table saved without stormEvery (a game sealed before the change) still rises every lap');
  for (const mode of MODES) for (const count of SIZES) {
    const rules = tableRules(mode, count);
    for (let round = 1; round < rules.stormStart + 12; round++) {
      const rise = stormRisesAt(rules, round);
      assert.ok(rise > round || round < rules.stormStart, `${mode} ${count} lap ${round}`);
      assert.ok(stormDamageAt(rules, rise) > stormDamageAt(rules, round), `${mode} ${count}: lap ${rise} hits harder than lap ${round}`);
      for (let between = round + 1; between < rise; between++) assert.equal(stormDamageAt(rules, between), stormDamageAt(rules, round));
    }
  }
});

test('rule: the storm starts on its lap, hits everyone standing on schedule, and ignores shield and guard', () => {
  for (const [count, mode] of [[3, 'ffa'], [8, 'ffa'], [12, 'ffa'], [4, 'teams'], [10, 'teams'], [12, 'teams']]) {
    const rules = tableRules(mode, count);
    let state = dealt(cast(count), {mode});
    while (state.round < rules.stormStart - 1) state = pass(state);
    for (const player of state.players) Object.assign(player, {health:12, maxHealth:12, shield:3, guard:true});
    const view = publicView(state);
    assert.deepEqual([view.stormStartsRound, view.stormStep, view.stormEvery, view.stormDamage, view.nextStormDamage, view.stormRisesRound],
      [rules.stormStart, rules.stormStep, rules.stormEvery, 0, rules.stormStep, rules.stormStart]);
    while (state.round < rules.stormStart) state = pass(state);
    const first = state.log.find(entry => entry.type === 'storm');
    assert.equal(first.damage, rules.stormStep);
    assert.match(first.message, /Shield cannot stop it\.$/);
    assert.deepEqual(state.players.map(player => [player.health, player.shield, player.guard]), Array(count).fill([12 - rules.stormStep, 3, true]));
    assert.equal(publicView(state).stormRisesRound, rules.stormStart + rules.stormEvery);
    // Keep everyone standing, then check each later storm against the schedule.
    for (let lap = rules.stormStart + 1; lap <= rules.stormStart + rules.stormEvery; lap++) {
      for (const player of state.players) player.health = 12;
      while (state.round < lap) state = pass(state);
      assert.deepEqual(state.players.map(player => player.health), Array(count).fill(12 - stormDamageAt(rules, lap)), `${mode} ${count} lap ${lap}`);
      assert.equal(publicView(state).stormDamage, stormDamageAt(rules, lap));
    }
    assert.equal(publicView(state).stormDamage, 2 * rules.stormStep, `${mode} ${count}: it rises after ${rules.stormEvery} lap(s)`);
  }
});

test('the rules document lists when the storm begins and how it grows at every table, as the engine plays it', () => {
  const doc = readFileSync(new URL('../docs/RELIC_RIOT_RULES_2026-12-05.md', import.meta.url), 'utf8');
  const growth = rules => rules.stormEvery === 1 ? `${rules.stormStep}, then ${2 * rules.stormStep}, ${3 * rules.stormStep}…`
    : `${rules.stormStep}, rising by ${rules.stormStep} every ${rules.stormEvery} laps`;
  for (const mode of MODES) for (const count of SIZES) {
    if (mode === 'teams' && count === 2) continue;
    const rules = tableRules(mode, count);
    const battle = count === 2 ? 'Duel (either battle)' : mode === 'ffa' ? 'Free-for-all' : `Heroes v Monsters (${Math.ceil(count / 2)} v ${Math.floor(count / 2)})`;
    const row = `| ${count} | ${battle} | ${rules.stormStart} | ${growth(rules)} |`;
    assert.ok(doc.split('\n').some(line => line.startsWith(row)), `the table row starts “${row}”`);
  }
});

test('rule: if the storm knocks out everyone left, whoever went in with the most health wins; equal health shares the win', () => {
  const ready = healths => {
    let state = dealt(cast(3));
    while (state.round < 5) state = pass(state);
    state = structuredClone(state);
    state.lapTurns = state.lapLength - 1;
    state.players.forEach((player, index) => Object.assign(player, healths[index] ? {health:healths[index]} : {health:0, eliminated:true, rank:3, eliminatedRound:2}));
    if (state.players[state.activeIndex].eliminated) {
      state.activeIndex = state.players.findIndex(player => !player.eliminated);
      state.currentPlayerId = state.players[state.activeIndex].id;
    }
    return state;
  };
  const single = pass(ready([1, 1, 0]));
  assert.deepEqual([single.phase, single.finishReason, single.winnerIds.length], ['finished', 'storm-draw', 2]);
  assert.match(single.latestEvent.message, /share the win after the final storm/);
  assert.deepEqual(publicView(single).results.map(row => row.rank), [1, 1, 3]);
  let four = dealt(cast(4));
  while (four.round < 6) four = pass(four);
  four = structuredClone(four);
  four.round = 7;
  four.lapTurns = four.lapLength - 1;
  four.players.forEach((player, index) => { player.health = [3, 2, 3, 1][index]; });
  const end = pass(four);
  assert.equal(end.phase, 'finished', 'a storm of 3 clears the table');
  assert.equal(end.finishReason, 'storm-draw');
  assert.deepEqual(end.winnerIds.sort(), [four.players[0].id, four.players[2].id].sort(), 'the two who went in with most health share it');
  assert.deepEqual(publicView(end).results.map(row => row.rank), [1, 1, 3, 3]);
  four.players[0].health = 4;
  const sole = pass(four);
  assert.deepEqual([sole.phase, sole.finishReason, sole.winnerIds], ['finished', 'last-standing', [four.players[0].id]], 'the one survivor of a storm wins outright');
  four.players[0].health = 3;
  four.players[2].health = 2;
  const one = pass(four);
  assert.deepEqual([one.finishReason, one.winnerIds], ['storm-last', [four.players[0].id]]);
  assert.deepEqual(publicView(one).results.map(row => row.rank), [1, 2, 2, 2]);
});

test('rule: a knockout is immediate, the knocked-out are skipped, and places follow the order people fell', () => {
  let state = stage(dealt(['lantern', 'troll', 'slime', 'ghost']), 'lantern', ['lunge', 'rattle']);
  const victim = state.players[(state.activeIndex + 1) % 4];
  victim.health = 3;
  state = play(state, 'lunge', victim.id);
  const fallen = state.players.find(player => player.id === victim.id);
  assert.deepEqual([fallen.eliminated, fallen.health, fallen.rank, fallen.eliminatedRound], [true, 0, 4, 2]);
  assert.deepEqual(lastPlay(state).eliminatedIds, [victim.id]);
  assert.match(lastPlay(state).message, /is knocked out!$/);
  assert.notEqual(state.currentPlayerId, victim.id, 'their turn is skipped');
  assert.equal(publicView(state, victim.id).legalCardIds.length, 0);
  assert.equal(publicView(state, victim.id).hand.length, fallen.hand.length, 'they can still look at their cards');
  for (let turn = 0; turn < 6; turn++) { assert.notEqual(state.currentPlayerId, victim.id); state = pass(state); }
  // Two neighbours fall to one both-sides hit and share a place.
  const sides = cardWith('hitSides');
  let both = stage(dealt([sides.characterId, ...others(sides.characterId), 'wizard'].slice(0, 4)), sides.characterId, [sides.key, 'rattle']);
  const index = both.activeIndex;
  for (const offset of [1, 3]) both.players[(index + offset) % 4].health = 1;
  both = play(both, sides.key);
  assert.deepEqual([1, 3].map(offset => both.players[(index + offset) % 4].rank), [3, 3], 'they share third place');
  assert.equal(both.phase, 'playing');
  const last = both.players[(index + 2) % 4];
  let end = stage(both, sides.characterId, ['rattle']);
  end.players.find(player => player.id === last.id).health = 2;
  end = play(end, 'rattle', last.id);
  assert.deepEqual([end.phase, end.finishReason, end.winnerIds], ['finished', 'last-standing', [both.players[index].id]]);
  assert.deepEqual(publicView(end).results.map(row => row.rank), [1, 2, 3, 3]);
  assert.equal(refused(end, 'play', {cardId:'x', turnId:end.turnId}, {actor:asPlayer(end.winnerIds[0])}), 'GAME_FINISHED');
  assert.equal(refused(end, 'pass', {}, {actor:HOST, allowDisconnectedPass:true}), 'GAME_FINISHED');
});

test('team battle: seats and turns alternate between the sides, and a side with fewer characters left has each of them act more often', () => {
  for (const count of [4, 6, 8, 12]) for (let seed = 1; seed <= 6; seed++) {
    const state = createGame({gameId:'teams', players:roster(count), mode:'teams', pick:false}, {randomInt:random(seed)});
    assert.deepEqual(state.players.map(player => player.side), Array.from({length:count}, (_, index) => state.players[index % 2].side), 'seats alternate');
    assert.notEqual(state.players[0].side, state.players[1].side);
    const second = state.players[1].side;
    const shareOut = secondShields(tableRules('teams', count).secondShield, count / 2);
    let seatOnSide = 0;
    assert.deepEqual(state.players.map(player => player.shield), state.players.map(player => player.side === second ? shareOut[seatOnSide++] : 0),
      'the side that moves second starts with its stated shield, shared out from its first seat');
    assert.equal(state.players.reduce((sum, player) => sum + player.shield, 0), tableRules('teams', count).secondShield);
    let next = state;
    const turns = [];
    for (let turn = 0; turn < count * 2; turn++) { turns.push(next.players[next.activeIndex]); next = pass(next); }
    assert.deepEqual(turns.map(player => player.side), turns.map((_, index) => turns[index % 2].side), 'turns alternate');
    assert.deepEqual(turns.slice(0, count).map(player => player.id), state.players.map(player => player.id), 'the first lap goes round the table');
    assert.equal(next.round, 2, 'lap one is a turn for everyone; lap two is one turn longer');
  }
  let state = stage(dealt(['lantern', 'troll', 'brass', 'slime'], {mode:'teams'}), 'lantern', ['rattle']);
  Object.assign(seat(state, 'brass'), {health:0, eliminated:true, rank:2});
  const sequence = [];
  for (let turn = 0; turn < 8; turn++) { sequence.push(state.players[state.activeIndex].characterId); state = pass(state); }
  assert.equal(sequence.filter(id => id === 'lantern').length, 4, 'the last Hero takes every Heroes turn');
  assert.deepEqual([sequence.filter(id => id === 'troll').length, sequence.filter(id => id === 'slime').length], [2, 2]);
  assert.equal(sequence.includes('brass'), false);
});

test('team battle: uneven sides — the smaller side moves first and each of its characters starts with the stated extra health', () => {
  for (const count of [3, 5, 7, 9, 11]) for (let seed = 1; seed <= 5; seed++) {
    const rules = tableRules('teams', count);
    assert.ok(rules.smallHealth > 0);
    const state = createGame({gameId:'uneven', players:roster(count), mode:'teams', pick:false}, {randomInt:random(seed)});
    const sizes = {heroes:state.players.filter(player => player.side === 'heroes').length};
    sizes.monsters = count - sizes.heroes;
    assert.equal(Math.abs(sizes.heroes - sizes.monsters), 1);
    const small = sizes.heroes < sizes.monsters ? 'heroes' : 'monsters';
    assert.equal(state.players[0].side, small, 'the smaller side has the first turn');
    // The smaller side's shield is shared out one at a time from its first seat.
    const shareOut = secondShields(rules.smallShield, Math.min(sizes.heroes, sizes.monsters));
    let seatOnSide = 0;
    for (const player of state.players) {
      assert.deepEqual([player.health, player.maxHealth, player.shield], player.side === small ? [12 + rules.smallHealth, 12 + rules.smallHealth, shareOut[seatOnSide++]] : [12, 12, 0]);
    }
    assert.equal(state.players.reduce((sum, player) => sum + player.shield, 0), rules.smallShield);
    assert.equal(publicView(state).players.find(player => player.side === small).maxHealth, 12 + rules.smallHealth, 'the TV can show the bigger health bar');
    let next = state;
    const sides = [];
    for (let turn = 0; turn < count + 3; turn++) { sides.push(next.players[next.activeIndex].side); next = pass(next); }
    assert.deepEqual(sides, sides.map((_, index) => index % 2 ? (small === 'heroes' ? 'monsters' : 'heroes') : small), 'the sides still alternate strictly');
    invariants(next);
  }
  assert.deepEqual([4, 12].map(count => [tableRules('teams', count).smallHealth, tableRules('ffa', count + 1).smallHealth]), [[0, 0], [0, 0]]);
});

test('team battle: the side with a character still standing wins together; a storm that clears both sides goes to the healthier side or is drawn', () => {
  let state = stage(dealt(['lantern', 'troll', 'brass', 'slime'], {mode:'teams'}), 'lantern', ['lunge', 'rattle']);
  Object.assign(seat(state, 'slime'), {health:0, eliminated:true, rank:2});
  seat(state, 'troll').health = 4;
  Object.assign(seat(state, 'brass'), {health:0, eliminated:true, rank:2});
  const won = play(state, 'lunge', seat(state, 'troll').id);
  assert.deepEqual([won.phase, won.finishReason, won.winningSide], ['finished', 'last-side', 'heroes']);
  assert.deepEqual(won.winnerIds.sort(), [seat(state, 'lantern').id, seat(state, 'brass').id].sort(), 'a knocked-out teammate still wins with their side');
  assert.equal(won.latestEvent.message, 'The Heroes win Relic Riot!');
  const view = publicView(won);
  assert.deepEqual(view.results.map(row => [row.side, row.rank]), [['heroes', 1], ['heroes', 1], ['monsters', 2], ['monsters', 2]]);
  assert.equal(view.winningSide, 'heroes');
  const stormy = healths => {
    let table = dealt(['lantern', 'troll', 'brass', 'slime'], {mode:'teams'});
    while (table.round < 8) table = pass(table);
    table = structuredClone(table);
    table.lapTurns = table.lapLength - 1;
    for (const [id, health] of Object.entries(healths)) seat(table, id).health = health;
    return pass(table);
  };
  const healthier = stormy({lantern:2, brass:1, troll:1, slime:1});
  assert.deepEqual([healthier.phase, healthier.finishReason, healthier.winningSide], ['finished', 'storm-last', 'heroes']);
  const level = stormy({lantern:2, brass:1, troll:1, slime:2});
  assert.deepEqual([level.phase, level.finishReason, level.winningSide, level.winnerIds.length], ['finished', 'storm-draw', null, 4]);
  assert.match(level.latestEvent.message, /It is a draw\.$/);
  assert.deepEqual(publicView(level).results.map(row => row.rank), [1, 1, 1, 1]);
});

test('whole seeded games at every table from 2 to 12, both modes: every card accounted for, limits kept, nobody out before a first turn, and a finish', () => {
  for (const mode of MODES) for (let count = 2; count <= 12; count++) for (let seed = 1; seed <= 4; seed++) {
    const rules = random(seed * 977 + count * 31 + (mode === 'teams' ? 5 : 0)), mind = random(seed + count);
    let state = createGame({gameId:`whole-${count}`, players:roster(count), mode, pick:false}, {randomInt:rules});
    let actions = 0;
    while (state.phase === 'playing') {
      assert.ok(++actions < 1500, 'the game ends');
      const active = state.players[state.activeIndex];
      const view = publicView(state, active.id);
      const moves = movesFor(state);
      assert.deepEqual(view.targetIds, moves.targetIds);
      assert.ok(view.targetIds.every(id => !state.players.find(player => player.id === id).eliminated && id !== active.id));
      if (mode === 'teams') assert.ok(view.targetIds.every(id => state.players.find(player => player.id === id).side !== active.side));
      const {cardId, targetId} = chooseMove(state, mind);
      state = move(state, 'play', {cardId, ...(targetId ? {targetId} : {})}, {randomInt:rules});
      invariants(state);
      for (const player of state.players) if (player.eliminated) assert.ok(player.turnsTaken > 0, 'nobody is knocked out before their first turn');
    }
    assert.equal(state.phase, 'finished');
    assert.ok(state.winnerIds.length >= 1);
    const results = publicView(state).results;
    assert.equal(results.length, count);
    assert.ok(results.every(row => Number.isInteger(row.rank) && row.rank >= 1 && row.rank <= count));
    assert.deepEqual(results.filter(row => row.rank === 1).map(row => row.id).sort(), [...state.winnerIds].sort());
    if (mode === 'teams' && state.winningSide) assert.ok(results.every(row => (row.rank === 1) === (row.side === state.winningSide)));
  }
});

test('the rules document lists every character, deck and card exactly as the engine plays them', () => {
  const doc = readFileSync(new URL('../docs/RELIC_RIOT_RULES_2026-12-05.md', import.meta.url), 'utf8');
  assert.match(doc, /Rules version:\*\* `original-2026-12-05`/);
  const shared = {rattle:'Relic Rattle', jab:'Quick Jab', ward:'Pocket Ward', mend:'Campfire Snack', idea:'Bright Idea', bash:'Shield Bash', swipe:'Cheeky Swipe'};
  for (const item of CHARACTERS) {
    assert.ok(doc.includes(`### ${item.name} — ${item.title}`), `${item.name} has a section`);
    for (const line of [item.style, item.description, item.reason, item.limit]) assert.ok(doc.includes(line), `${item.name}: “${line}”`);
    for (const card of item.own) assert.ok(doc.includes(`| ${card.copies} | **${card.label}** | ${card.text} |`), `${card.label} is listed with its copies and sentence`);
    const mix = Object.entries(shared).filter(([key]) => item.mix[key]).map(([key, label]) => `${item.mix[key]} ${label}`).join(', ');
    assert.ok(doc.includes(`Icon cards (18): ${mix}.`), `${item.name}’s icon cards: ${mix}`);
  }
  for (const id of createDeck('lantern').filter(id => !cardView(id).power)) assert.ok(doc.includes(cardView(id).description), `icon card sentence: ${cardView(id).description}`);
});
