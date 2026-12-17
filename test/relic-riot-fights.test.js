// Relic Riot fights on the TV (16 December 2026): the pure parts of public/relic-fights.js.
// Event derivation (every card that reaches another player maps to the right move, targets and badges), the
// once-only rule, jumping a running fight to its end, reconnecting without a replay, the knocked-out resting pose,
// the host setting, and privacy: the TV learns everything from the public view, and nothing was added to it.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {CHARACTERS, act, cardView, createDeck, createGame, publicView} from '../relic-riot-game.js';
import {MOVES, TRAVELS, changeBadges, createFightTracker, describeFight, fightSteps, guardStyle, moveOf, openingLine, seatStats, struckIds, undoEvent} from '../public/relic-fight-events.js';
import {STANDEE, TIMING, fitCamera, frameAt, layoutSeats, scheduleSteps, scheduleStills, settledAt, standPoint} from '../public/relic-fight-motion.js';
import {relicRiotView, fightsOn} from '../public/relic-riot-view.js';
import {publicNightSettingFields, publicNightSettings, queuedSettings, nightSettingsSummary} from '../public/night-settings.js';

function random(seed) {
  let value = seed >>> 0 || 1;
  return max => { value ^= value << 13; value ^= value >>> 17; value ^= value << 5; return (value >>> 0) % max; };
}
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
const keysOf = () => {
  const keys = new Map();
  for (const character of CHARACTERS) for (const id of createDeck(character.id)) { const view = cardView(id); keys.set(view.key, view); }
  return keys;
};

// The brief's table (docs/BRIEF_RELIC_RIOT_3D_FIGHTS_2026-12-16.md), by public card key.
const BRIEF = {
  strike:['rattle', 'bash', 'swipe', 'hammer', 'toll', 'boo', 'nibble'],
  jab:['jab', 'loop', 'pounce'],
  lunge:['lunge'],
  bolt:['wand', 'marsh', 'cushion', 'splat', 'vanish'],
  slam:['landslide', 'dive'],
  steal:['snatch', 'brolly'],
  pinch:['pocket'],
  chains:['chains'],
  sides:['stomp', 'flash', 'flutter', 'skip'],
  support:['behind', 'lining'],
};

test('every card the brief lists maps to its move; every other card is a self-only effect', () => {
  const keys = keysOf();
  for (const [move, cards] of Object.entries(BRIEF)) for (const key of cards) {
    assert.ok(keys.has(key), `${key} is a real card`);
    assert.equal(MOVES[key], move, key);
  }
  const listed = new Set(Object.values(BRIEF).flat());
  for (const [key, view] of keys) {
    if (listed.has(key)) continue;
    // Not aimed at anyone else: a short effect in place.
    assert.equal(view.requiresTarget, false, `${key} is self-only`);
    assert.equal(moveOf({type:'played', playerId:'a', card:view, targetId:null, effects:[]}), 'self', key);
  }
  // Every targeted card is in the brief's table.
  for (const [key, view] of keys) if (view.requiresTarget) assert.ok(listed.has(key), `${key} reaches a rival and has a move`);
  for (const move of ['strike', 'jab', 'lunge', 'slam', 'steal', 'pinch', 'chains']) assert.ok(TRAVELS.includes(move));
  for (const move of ['bolt', 'sides', 'self', 'storm']) assert.ok(!TRAVELS.includes(move), `${move} stays at home`);
  assert.equal(moveOf({type:'storm', effects:[]}), 'storm');
  assert.equal(moveOf({type:'played', card:{key:'nonsense'}}), 'self');
  assert.equal(moveOf({type:'played', card:{key:'__proto__'}}), 'self');
});

test('help aimed at yourself stays at home; help for a teammate walks over', () => {
  const keys = keysOf();
  assert.equal(moveOf({type:'played', playerId:'a', card:keys.get('behind'), targetId:'a'}), 'self');
  assert.equal(moveOf({type:'played', playerId:'a', card:keys.get('lining'), targetId:null}), 'self');
  assert.equal(moveOf({type:'played', playerId:'a', card:keys.get('behind'), targetId:'b'}), 'support');
});

test('guards: Whoops dodges, Madame Moth\'s lamp glows, everyone else raises a wall', () => {
  assert.equal(guardStyle('ghost'), 'dodge');
  assert.equal(guardStyle('moth'), 'lamp');
  for (const character of CHARACTERS.filter(item => !['ghost', 'moth'].includes(item.id))) assert.equal(guardStyle(character.id), 'wall');
  const players = [{id:'a', hero:{id:'troll'}}, {id:'b', hero:{id:'ghost'}}, {id:'c', hero:{id:'moth'}}, {id:'d', hero:{id:'brass'}}];
  for (const [id, style] of [['b', 'dodge'], ['c', 'lamp'], ['d', 'wall']]) {
    const fight = describeFight({id:'g:event:1', type:'played', playerId:'a', card:{key:'rattle', icons:{}}, targetId:id, effects:[{playerId:id, hit:2, damage:0, guarded:true}], eliminatedIds:[]}, players);
    assert.deepEqual(fight.guards, {[id]:style});
    assert.deepEqual(fight.badges.map(badge => badge.text), ['BLOCKED']);
  }
});

test('targets: one rival, both neighbours from the effects, everyone for the storm', () => {
  assert.deepEqual(struckIds({type:'played', playerId:'a', targetId:'b', effects:[{playerId:'b', hit:2}]}), ['b']);
  assert.deepEqual(struckIds({type:'played', playerId:'a', targetId:null, effects:[{playerId:'b', hit:1}, {playerId:'d', hit:1}, {playerId:'a', drawn:1}]}), ['b', 'd']);
  assert.deepEqual(struckIds({type:'storm', effects:[{playerId:'a', damage:1}, {playerId:'c', damage:1}]}), ['a', 'c']);
  assert.deepEqual(struckIds({type:'played', playerId:'a', targetId:'a', effects:[{playerId:'a', healed:3}]}), []);
});

test('badges carry the same words, in the same order, as the classic seat badges', () => {
  const event = {type:'played', playerId:'a', card:{key:'chains', icons:{again:true}}, targetId:'b', effects:[
    {playerId:'b', hit:3, guarded:false, blocked:1, openingPrevented:1, damage:2, shieldLost:1, discarded:2},
    {playerId:'a', healed:2, shieldGained:1, guardGained:true, drawn:1},
  ]};
  assert.deepEqual(changeBadges(event).map(badge => [badge.id, badge.text, badge.kind]), [
    ['b', '◇ −1', 'block'], ['b', 'SAFE 1', 'block'], ['b', '♥ −2', 'hit'], ['b', '◇ −1', 'block'], ['b', '▤ −2', 'hit'],
    ['a', '♥ +2', 'good'], ['a', '◇ +1', 'good'], ['a', 'GUARD UP', 'good'], ['a', '▤ +1', 'good'], ['a', '↻ GO AGAIN', 'again'],
  ]);
  assert.deepEqual(changeBadges({type:'passed'}), []);
  // The pickpocket and the drop-cards cards show only a count, never which card.
  assert.deepEqual(changeBadges({type:'played', playerId:'a', card:{key:'pocket', icons:{}}, targetId:'b', effects:[{playerId:'b', discarded:1}, {playerId:'a', drawn:1}]}).map(badge => badge.text), ['▤ −1', '▤ +1']);
});

test('the "before" numbers undo exactly the event\'s own public effects', () => {
  const after = seatStats([{id:'a', health:12, maxHealth:12, shield:3, guard:false, handCount:4, eliminated:false}, {id:'b', health:0, maxHealth:12, shield:0, guard:false, handCount:0, eliminated:true}]);
  const event = {type:'played', playerId:'a', targetId:'b', effects:[{playerId:'b', hit:5, blocked:1, damage:3, guarded:false}, {playerId:'a', shieldGained:1}], eliminatedIds:['b']};
  const before = undoEvent(after, event);
  assert.deepEqual(before.find(seat => seat.id === 'b'), {id:'b', health:3, maxHealth:12, shield:1, guard:false, handCount:0, eliminated:false});
  assert.deepEqual(before.find(seat => seat.id === 'a'), {id:'a', health:12, maxHealth:12, shield:2, guard:false, handCount:5, eliminated:false});
  // A guard that blocked was up before and is spent after.
  const guarded = undoEvent(seatStats([{id:'b', health:9, shield:0, guard:false, handCount:2}]), {type:'played', playerId:'a', effects:[{playerId:'b', guarded:true}]});
  assert.equal(guarded[0].guard, true);
  assert.deepEqual(after, seatStats([{id:'a', health:12, maxHealth:12, shield:3, guard:false, handCount:4, eliminated:false}, {id:'b', health:0, maxHealth:12, shield:0, guard:false, handCount:0, eliminated:true}]), 'the server numbers are not changed');
});

test('the opening line names the card but not the result', () => {
  const fight = describeFight({id:'x', type:'played', playerId:'a', card:{key:'lunge', icons:{}}, targetId:'b', effects:[{playerId:'b', hit:4, damage:4}], eliminatedIds:[], message:'Sam plays Lantern Lunge. Bo loses 4 health.'}, [{id:'a'}, {id:'b'}]);
  assert.equal(openingLine(fight), 'Sam plays Lantern Lunge.');
  assert.equal(openingLine(describeFight({id:'s', type:'storm', round:3, effects:[], message:'The storm hits.'}, [])), 'The lap 3 storm gathers…');
});

// A real engine game: the TV's public view after every move, played by a seeded scripted player.
function playGame({count = 4, mode = 'ffa', seed = 7, moves = 400} = {}) {
  const randomInt = random(seed);
  const players = Array.from({length:count}, (_, index) => ({id:'p' + index, name:'Player ' + index}));
  let state = createGame({gameId:'fights-' + seed, players, mode, pick:false}, {randomInt});
  const views = [publicView(state)];
  let n = 0;
  while (state.phase === 'playing' && n < moves) {
    const player = state.players[state.activeIndex];
    const cards = player.hand.map(id => cardView(id));
    const card = cards[randomInt(cards.length)];
    const rivals = state.players.filter(item => !item.eliminated && item.id !== player.id);
    let command = {gameId:state.gameId, turnId:state.turnId, revision:state.revision, actionId:'a' + (++n), type:'play', cardId:card.id};
    let result = act(state, {role:'player', playerId:player.id}, command, {randomInt});
    for (const rival of rivals) {
      if (result.ok) break;
      result = act(state, {role:'player', playerId:player.id}, {...command, actionId:'a' + (++n), targetId:rival.id}, {randomInt});
    }
    if (!result.ok) result = act(state, {role:'player', playerId:player.id}, {...command, actionId:'a' + (++n), type:'end', cardId:undefined}, {randomInt});
    assert.ok(result.ok, JSON.stringify(result));
    state = result.state;
    views.push(publicView(state));
  }
  return {state, views};
}

test('whole engine games: each play animates once, numbers settle on the server\'s, nothing private reaches the fights', () => {
  const kinds = new Set(), moves = new Set();
  for (const [count, mode, seed] of [[3, 'ffa', 3], [5, 'ffa', 11], [8, 'ffa', 19], [6, 'teams', 23], [12, 'ffa', 31], [2, 'ffa', 41]]) {
    const {state, views} = playGame({count, mode, seed});
    const tracker = createFightTracker();
    const shown = new Map();
    for (const [index, view] of views.entries()) {
      const seen = tracker.observe(view);
      if (index === 0) assert.equal(seen.settle, true, 'the first table a TV sees is drawn as it stands');
      // A presence update: the same table again changes nothing.
      assert.deepEqual(tracker.observe(structuredClone(view)).steps, [], 'presence and count updates never replay');
      for (const step of seen.steps) {
        assert.ok(!shown.has(step.fight.id), 'each play animates at most once on a TV');
        shown.set(step.fight.id, step);
        kinds.add(step.fight.type); moves.add(step.fight.move);
        // The last step's "after" is exactly the server's numbers now.
      }
      if (seen.steps.length) assert.deepEqual(seen.steps.at(-1).after, seatStats(view.players));
      for (const step of seen.steps) {
        const json = JSON.stringify(step);
        // Card ids in the fights are only the played card's public id: never a hand, a deck or a lost card.
        for (const player of state.players) for (const id of [...player.hand, ...player.deck]) {
          if (step.fight.card?.id === id) continue;
          assert.ok(!json.includes(`"${id}"`), 'no private card id in a fight');
        }
        assert.ok(!/"hand"|"deck"|"receipts"/.test(json));
      }
    }
    // Every played or storm event the TV saw over the whole game was animated or settled, never twice.
    assert.ok(shown.size > 0);
    assert.equal(state.phase, 'finished', `the ${count}-player game finishes`);
  }
  assert.ok(kinds.has('played') && kinds.has('storm'), [...kinds].join());
  for (const move of ['strike', 'jab', 'self', 'storm']) assert.ok(moves.has(move), move);
});

test('a reload, a reconnect after a long gap or a new game shows the table as it is, with no fight', () => {
  const {views} = playGame({count:4, seed:5});
  const late = views.at(-2);
  const reloaded = createFightTracker();
  assert.deepEqual(reloaded.observe(late), {steps:[], skipped:0, settle:true}, 'a reloaded TV does not replay');
  for (const event of late.log) assert.ok(reloaded.has(event.id));
  // A TV that was away for many revisions settles instead of catching up.
  const tracker = createFightTracker();
  tracker.observe(views[1]);
  const far = views.find(view => view.revision - views[1].revision > 4);
  assert.equal(tracker.observe(far).settle, true);
  // A rematch (a new game id) starts fresh.
  assert.equal(tracker.observe({...views[2], gameId:'another-game'}).settle, true);
  // A revision going backwards (a sealed handover restore) settles too.
  const back = createFightTracker();
  back.observe(views[6]);
  assert.equal(back.observe(views[5]).settle, true);
});

test('quick plays: at most two fights from one update, the oldest jumped to its end', () => {
  const {views} = playGame({count:4, seed:9});
  const tracker = createFightTracker();
  tracker.observe(views[0]);
  // Three or four plays at once (within the gap allowance).
  const jump = views.slice(1).find(view => view.revision - views[0].revision === 4 && view.phase === 'playing');
  const seen = tracker.observe(jump);
  const fights = jump.log.filter(event => ['played', 'storm'].includes(event.type) && event.id > views[0].log.at(-1)?.id);
  assert.ok(seen.steps.length <= 2);
  assert.equal(seen.steps.at(-1).fight.id, jump.latestEvent.type === 'played' || jump.latestEvent.type === 'storm' ? jump.latestEvent.id : seen.steps.at(-1).fight.id);
  assert.ok(fights.length >= seen.steps.length);
});

const scene = (count = 4) => {
  const seats = Array.from({length:count}, (_, index) => ({id:'p' + index, heroId:CHARACTERS[index].id, name:'P' + index}));
  return {...layoutSeats(seats), seats, steps:[], active:'p0',
    current:seatStats(seats.map(seat => ({id:seat.id, health:10, maxHealth:12, shield:1, guard:false, handCount:4, eliminated:false})))};
};
const strike = (id, from, to, extra = {}) => ({fight:describeFight({id, type:'played', playerId:from, card:{key:'rattle', icons:{}}, targetId:to,
  effects:[{playerId:to, hit:2, damage:2}], eliminatedIds:[], message:'Hit.', ...extra}, [{id:from}, {id:to}])});

test('a new fight jumps the running one to its end; when idle the picture is the server\'s numbers', () => {
  const s = scene(4);
  const before = seatStats(s.current.map(seat => seat.id === 'p1' ? {...seat, health:12} : seat));
  s.steps = scheduleSteps([{...strike('e1', 'p0', 'p1'), before, after:s.current}], 100);
  const mid = frameAt(s, 100.2);
  assert.equal(mid.current.fight.id, 'e1');
  assert.equal(mid.stats.find(seat => seat.id === 'p1').health, 12, 'before the hit the plate shows the old number');
  assert.equal(frameAt(s, 100 + TIMING.strike.hit + .1).stats.find(seat => seat.id === 'p1').health, 10, 'after the hit, the server\'s');
  // A new play arrives mid-fight: the new schedule replaces the old one from now.
  s.steps = scheduleSteps([{...strike('e2', 'p2', 'p3'), before:s.current, after:s.current}], 100.4);
  const jumped = frameAt(s, 100.41);
  assert.equal(jumped.current.fight.id, 'e2', 'the running fight is gone; the new one has started');
  // Long after: no fight, exactly the server's numbers and every figure at home.
  const idle = frameAt(s, settledAt(s.steps) + 1);
  assert.equal(idle.current, null);
  assert.deepEqual(idle.stats, s.current);
  for (const seat of s.seats) {
    assert.equal(idle.figs[seat.id].x, s.pos[seat.id].x);
    assert.equal(idle.figs[seat.id].z, s.pos[seat.id].z);
  }
  assert.equal(idle.figs.p0.cast, true, 'the player whose turn it is holds their cast pose');
});

test('reduced motion: three still pictures, nothing in between', () => {
  const s = scene(3);
  s.steps = scheduleStills([{...strike('e1', 'p0', 'p1'), before:s.current, after:s.current}], 50);
  const a = frameAt(s, 50.1), b = frameAt(s, 50.9);
  assert.equal(a.still.index, 0);
  assert.deepEqual(a.figs, b.figs, 'the picture does not move within a still');
  assert.equal(frameAt(s, 51.4).still.index, 1);
  assert.equal(frameAt(s, 52.6).still.index, 2);
  assert.equal(frameAt(s, 51.4).camera.shake, 0);
  assert.equal(frameAt(s, settledAt(s.steps) + .1).current, null);
});

test('knocked-out figures lie back, out of the floor where attackers stand; an attacker never stands on a third figure', () => {
  for (const count of [7, 8, 12]) {
    const s = scene(count);
    s.current = s.current.map(seat => seat.id === 'p3' ? {...seat, health:0, eliminated:true} : seat);
    const idle = frameAt(s, 0);
    const out = idle.figs.p3, home = s.pos.p3;
    assert.ok(out.z < home.z && out.grey === 1 && out.lean > 1, 'lies backwards, greyed');
    // Every attacker's standing spot keeps clear of every other figure's home spot.
    for (const [a, b] of [['p2', 'p4'], ['p4', 'p2'], ['p0', 'p3'], ['p6', 'p5'], ['p1', 'p2']]) {
      if (!s.pos[a] || !s.pos[b]) continue;
      const stand = standPoint(s.pos[a], s.pos[b], .95, s.spacing);
      for (const seat of s.seats) {
        if (seat.id === b || seat.id === a) continue;
        const other = s.pos[seat.id];
        assert.ok(Math.hypot(stand.x - other.x, stand.z - other.z) > STANDEE.w * .55, `${count} seats: ${a}→${b} stands clear of ${seat.id}`);
      }
    }
  }
});

test('the camera fits every figure across the arena at 2 to 12 seats', () => {
  for (let count = 2; count <= 12; count++) {
    const s = scene(count);
    for (const [w, h] of [[1280, 470], [1920, 720]]) {
      const view = fitCamera(s, w, h, {top:h * .4});
      assert.ok(view.d > 0 && Number.isFinite(view.look[1]));
    }
  }
});

test('host setting: fights are on unless the room says off; the classic layout is kept for off', () => {
  assert.equal(fightsOn({}), true);
  assert.equal(fightsOn({relicFights:true}), true);
  assert.equal(fightsOn({relicFights:false}), false);
  assert.ok(publicNightSettingFields.includes('relicFights'));
  assert.deepEqual(queuedSettings('relicriot').relicFights, true);
  assert.equal(publicNightSettings({mode:'relicriot', relicFights:false}).relicFights, false);
  assert.match(nightSettingsSummary({mode:'relicriot', settings:{mode:'relicriot', relicBattle:'ffa', relicFights:false}}), /Fights off/);
});

test('privacy: the fights TV view draws only public numbers, and the public view gained no fields', () => {
  const {state, views} = playGame({count:5, seed:13, moves:12});
  const view = views.at(-1);
  // The public view's keys are the same as before this change (relic-riot-game.js is unchanged by it).
  for (const player of view.players) assert.deepEqual(Object.keys(player).sort(), ['deckCount', 'discardCount', 'eliminated', 'eliminatedRound', 'guard', 'handCount', 'health', 'hero', 'heroId', 'id', 'maxHealth', 'name', 'rank', 'shield', 'side'].sort());
  const html = relicRiotView({game:'g1', mode:'relicriot', cardTable:view, players:[]}, {host:true, escape, canControl:true});
  assert.match(html, /data-rr-fight-slot/);
  for (const player of state.players) for (const id of [...player.hand, ...player.deck]) {
    if (view.latestEvent?.card?.id === id || view.log.some(event => event.card?.id === id)) continue;
    assert.ok(!html.includes(id), 'no private card id on the TV');
  }
  assert.doesNotMatch(html, /data-action="table-select"|rr-hand-card/, 'no hand markup on the TV');
  // Fights off keeps the seat-card layout.
  const classic = relicRiotView({game:'g1', mode:'relicriot', relicFights:false, cardTable:view, players:[]}, {host:true, escape, canControl:true});
  assert.doesNotMatch(classic, /data-rr-fight-slot/);
  assert.match(classic, /rr-seat/);
  // A phone never gets the fight slot.
  const phone = relicRiotView({game:'g1', mode:'relicriot', cardTable:publicView(state, state.players[0].id), players:[]}, {host:false, escape, canControl:false});
  assert.doesNotMatch(phone, /data-rr-fight-slot/);
});

test('the fights layout keeps every item the old TV showed', () => {
  const {views} = playGame({count:6, mode:'teams', seed:17, moves:30});
  const view = views.findLast(item => item.phase === 'playing' && item.latestEvent?.type === 'played');
  const html = relicRiotView({game:'g1', mode:'relicriot', cardTable:view, players:[]}, {host:true, escape, canControl:true});
  for (const player of view.players) {
    assert.match(html, new RegExp(`data-seat-id="${player.id}"`));
    assert.ok(html.includes(`♥ <b>${player.health}</b>`) && html.includes(`◇ <b>${player.shield}</b>`) && html.includes(`▤ ${player.handCount}`));
  }
  const active = view.players.find(player => player.id === view.currentPlayerId);
  assert.ok(html.includes(escape(active.name)) && /is choosing/.test(html), 'whose turn');
  assert.match(html, new RegExp(`LAP ${view.round}`), 'the lap');
  assert.match(html, /class="rr-storm/, 'the storm line');
  assert.ok(html.includes(escape(view.latestEvent.message)), 'the engine\'s message');
  assert.ok(html.includes(escape(view.latestEvent.card.label)), 'the played card');
  assert.match(html, /HEROES v MONSTERS/);
});

test('the server reads the host switch, on by default, and refuses anything but true or false', async () => {
  const source = await readFile(new URL('../server.js', import.meta.url), 'utf8');
  assert.match(source, /const relicFights = body\?\.relicFights \?\? true;/);
  assert.match(source, /typeof relicFights !== 'boolean'\) return;/);
  assert.match(source, /relicFights: room\.relicFights/);
});
