// Relic Riot fights look test: writes events.js from the REAL rules engine (relic-riot-game.js, read only).
// Every fight in the look test is drawn from an event the engine produced, so the caption is the game's own wording
// and the animation only shows a result the rules have already settled. Nothing here changes the game.
// Run from the repository root:  node prototypes/relic-riot-fights/build-events.mjs
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createGame, act, publicView, movesFor, CHARACTERS} from '../../relic-riot-game.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const NAMES = ['Sam', 'Priya', 'Jonah', 'Ada', 'Femi', 'Rosa', 'Kit', 'Mo'];

function seeded(seed) {
  let s = seed >>> 0;
  return n => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s % n; };
}

// A dealt game with the chosen characters in the chosen seats (seat order is otherwise shuffled by the deal).
function table(chars, {mode = 'ffa', seed = 7} = {}) {
  const randomInt = seeded(seed);
  const players = chars.map((_, i) => ({id:`p${i + 1}`, name:NAMES[i]}));
  let state = createGame({gameId:`look-${seed}`, players, mode}, {randomInt});
  chars.forEach((characterId, i) => {
    const result = act(state, {role:'player', playerId:`p${i + 1}`}, {actionId:`pick-${i}`, type:'pick', gameId:state.gameId, turnId:state.turnId, characterId}, {randomInt});
    if (!result.ok) throw new Error(result.error.message);
    state = result.state;
  });
  state.players = players.map(p => state.players.find(q => q.id === p.id));
  if (mode === 'teams') {
    const firstOf = side => state.players.findIndex(p => p.side === side);
    state.sideSeats = {heroes:firstOf('heroes') - 1 + state.players.length, monsters:firstOf('monsters') - 1 + state.players.length};
  }
  // No storm unless a scenario asks for one; past the first lap unless it asks for the first lap.
  Object.assign(state, {round:3, lapTurns:0, lapLength:99});
  for (const p of state.players) { p.health = 12; p.maxHealth = 12; p.shield = 0; p.guard = false; }
  return {state, randomInt};
}

const seats = state => publicView(state).players.map(p => ({id:p.id, name:p.name, heroId:p.heroId, side:p.side}));
const snapshot = state => publicView(state).players.map(p => ({id:p.id, health:p.health, maxHealth:p.maxHealth, shield:p.shield, guard:p.guard, handCount:p.handCount, eliminated:p.eliminated}));

// The acting player plays one of their own cards (put into their hand for the scenario) through the real act().
function play(t, actorId, key, targetId = null, {cardsPlayed = 0} = {}) {
  const {state} = t;
  const actor = state.players.find(p => p.id === actorId);
  const cardId = `${actor.characterId}-${key}-1`;
  for (const pile of ['hand', 'deck', 'discard']) actor[pile] = actor[pile].filter(id => id !== cardId);
  actor.hand.unshift(cardId);
  while (actor.hand.length > 5) actor.deck.push(actor.hand.pop());
  state.activeIndex = state.players.indexOf(actor);
  state.currentPlayerId = actorId;
  state.cardsPlayed = cardsPlayed;
  state.playsRemaining = 1;
  const before = snapshot(state);
  const result = act(state, {role:'player', playerId:actorId}, {actionId:`a${state.revision}`, type:'play', gameId:state.gameId, turnId:state.turnId, revision:state.revision, cardId, targetId}, {randomInt:t.randomInt});
  if (!result.ok) throw new Error(`${key}: ${result.error.message}`);
  t.state = result.state;
  const played = [...result.state.log].reverse().find(e => e.type === 'played');
  return {before, played, after:snapshot(result.state), state:result.state};
}

const set = (t, id, values) => Object.assign(t.state.players.find(p => p.id === id), values);
const step = (r, extra = {}) => ({event:r.played, before:r.before, after:r.after, ...extra});

// One scenario per kind of targeted play (and a few non-attacks for contrast). Seat 1 is Sam, 2 Priya, 3 Jonah, 4 Ada.
const scenarios = {};
function scenario(name, chars, build, options) {
  const t = table(chars, options);
  const result = build(t);
  scenarios[name] = {name, mode:options?.mode ?? 'ffa', round:t.state.round, seats:seats(t.state), steps:[].concat(result)};
}

scenario('strike', ['troll', 'lantern', 'slime', 'wizard'], t => step(play(t, 'p1', 'rattle', 'p2')));
scenario('jab', ['kite', 'slime', 'golem', 'spore'], t => step(play(t, 'p1', 'jab', 'p2')));
scenario('lunge', ['lantern', 'troll', 'moth', 'cloud'], t => step(play(t, 'p1', 'lunge', 'p2')));
scenario('bolt', ['wizard', 'moth', 'brass', 'goblin'], t => step(play(t, 'p1', 'wand', 'p2')));
scenario('pierce', ['lantern', 'golem', 'kite', 'ghost'], t => { set(t, 'p2', {shield:3}); return step(play(t, 'p1', 'marsh', 'p2')); });
scenario('slam', ['golem', 'cloud', 'goblin', 'kite'], t => { set(t, 'p1', {shield:4}); return step(play(t, 'p1', 'landslide', 'p2')); });
scenario('dive', ['kite', 'troll', 'spore', 'slime'], t => step(play(t, 'p1', 'dive', 'p2', {cardsPlayed:2})));
scenario('steal', ['goblin', 'brass', 'lantern', 'moth'], t => { set(t, 'p2', {shield:3}); return step(play(t, 'p1', 'snatch', 'p2')); });
scenario('pickpocket', ['goblin', 'spore', 'cloud', 'troll'], t => step(play(t, 'p1', 'pocket', 'p2')));
scenario('vanish', ['wizard', 'kite', 'ghost', 'golem'], t => step(play(t, 'p1', 'vanish', 'p2')));
scenario('chains', ['ghost', 'brass', 'lantern', 'slime'], t => { set(t, 'p2', {shield:4}); return step(play(t, 'p1', 'chains', 'p2')); });
scenario('sides', ['troll', 'lantern', 'cloud', 'kite', 'spore'], t => step(play(t, 'p1', 'stomp')));
scenario('shield', ['lantern', 'golem', 'goblin', 'wizard'], t => { set(t, 'p2', {shield:2}); return step(play(t, 'p1', 'rattle', 'p2')); });
scenario('block', ['troll', 'brass', 'cloud', 'ghost'], t => { set(t, 'p2', {guard:true}); return step(play(t, 'p1', 'rattle', 'p2')); });
scenario('dodge', ['kite', 'ghost', 'golem', 'lantern'], t => { set(t, 'p2', {guard:true}); return step(play(t, 'p1', 'loop', 'p2')); });
scenario('first-lap', ['lantern', 'goblin', 'moth', 'spore'], t => { t.state.round = 1; t.state.turnDamage = []; return step(play(t, 'p1', 'lunge', 'p2')); });
scenario('knockout', ['lantern', 'slime', 'wizard', 'troll'], t => { set(t, 'p2', {health:3}); return step(play(t, 'p1', 'lunge', 'p2')); });
scenario('support', ['golem', 'lantern', 'troll', 'cloud'], t => step(play(t, 'p1', 'behind', 'p3')), {mode:'teams'});
scenario('guard-up', ['brass', 'troll', 'kite', 'moth'], t => step(play(t, 'p1', 'trellis')));
scenario('storm', ['cloud', 'troll', 'spore', 'ghost'], t => {
  const {state} = t;
  Object.assign(state, {round:state.table.stormStart, lapLength:4, lapTurns:3});
  [9, 5, 7, 4].forEach((health, i) => set(t, `p${i + 1}`, {health}));
  const before = snapshot(state);
  const r = play(t, 'p1', 'mend');
  const storm = [...r.state.log].reverse().find(e => e.type === 'storm');
  return [step(r), {event:storm, before:r.after, after:snapshot(r.state)}];
});

// A full table: a real game played out by a simple policy, so the look test can show 3 to 8 seats with ordinary plays.
function runTable(count, seed) {
  const chars = ['lantern', 'troll', 'wizard', 'slime', 'kite', 'ghost', 'golem', 'goblin'].slice(0, count);
  const randomInt = seeded(seed);
  const players = chars.map((_, i) => ({id:`p${i + 1}`, name:NAMES[i]}));
  let state = createGame({gameId:`table-${count}`, players}, {randomInt});
  chars.forEach((characterId, i) => {
    state = act(state, {role:'player', playerId:`p${i + 1}`}, {actionId:`pick-${i}`, type:'pick', gameId:state.gameId, turnId:state.turnId, characterId}, {randomInt}).state;
  });
  const fixedSeats = seats(state);
  const steps = [];
  for (let guard = 0; state.phase === 'playing' && guard < 2000; guard++) {
    const moves = movesFor(state);
    const view = publicView(state);
    const me = state.currentPlayerId;
    const health = id => view.players.find(p => p.id === id).health;
    const hitter = moves.hand.filter(c => c.hit || c.hitSides || c.stealShield || c.discard).sort((a, b) => (b.hit ?? b.hitSides ?? 0) - (a.hit ?? a.hitSides ?? 0))[0];
    let command;
    if (state.cardsPlayed > 0 && state.playsRemaining > 0 && !moves.hand.some(c => c.again) && randomInt(3) === 0) command = {type:'end'};
    else if (hitter && (hitter.hitSides || moves.targetIds.length)) {
      const target = hitter.hitSides ? null : [...moves.targetIds].sort((a, b) => health(a) - health(b))[randomInt(Math.min(2, moves.targetIds.length))];
      command = {type:'play', cardId:hitter.id, targetId:target};
    } else if (moves.hand.length) {
      const card = moves.hand[randomInt(moves.hand.length)];
      if ((card.hit || card.stealShield || card.discard) && !moves.targetIds.length) command = {type:'end'};
      else command = {type:'play', cardId:card.id, targetId:card.friendHeal || card.friendShield ? me : null};
    } else command = {type:'end'};
    if (command.type === 'end' && state.cardsPlayed < 1) command = {type:'play', cardId:moves.hand[0].id, targetId:moves.targetIds[0] ?? null};
    const before = snapshot(state);
    const lastId = state.latestEvent?.id;
    const result = act(state, {role:'player', playerId:me}, {actionId:`t${state.revision}`, gameId:state.gameId, turnId:state.turnId, revision:state.revision, ...command}, {randomInt});
    if (!result.ok) throw new Error(result.error.message);
    state = result.state;
    const cut = state.log.findIndex(e => e.id === lastId);
    let prior = before;
    for (const event of state.log.slice(cut + 1)) {
      if (event.type !== 'played' && event.type !== 'storm') continue;
      steps.push({event, before:prior, after:snapshot(state), round:event.round});
      prior = snapshot(state);
    }
  }
  // Choose seven steps in a row after the first lap that show the most different things, ideally a knock-out.
  const score = window => {
    const kinds = new Set(window.map(s => s.event.type === 'storm' ? 'storm' : s.event.card.key));
    let value = kinds.size;
    for (const s of window) {
      if (s.event.eliminatedIds?.length) value += 3;
      for (const e of s.event.effects ?? []) value += (e.guarded ? 2 : 0) + (e.blocked ? 1 : 0) + (e.shieldLost ? 2 : 0) + (e.discarded ? 1 : 0);
      if (s.event.card?.icons?.sides) value += 1;
    }
    return value;
  };
  let best = null;
  for (let i = 0; i + 7 <= steps.length; i++) {
    const window = steps.slice(i, i + 7);
    if (window[0].round < 2 || state.phase !== 'finished') continue;
    if (window.some(s => s.event.type === 'finished')) continue;
    const value = score(window);
    if (!best || value > best.value) best = {value, window};
  }
  return {name:`table-${count}`, mode:'ffa', seats:fixedSeats, steps:best.window, totalSteps:steps.length};
}

const tables = {};
for (let count = 3; count <= 8; count++) tables[count] = runTable(count, 100 + count);

const characters = CHARACTERS.map(c => ({id:c.id, side:c.side, name:c.name, title:c.title, colour:c.colour, style:c.style,
  cards:c.own.map(card => ({key:card.key, label:card.label}))}));

const header = `// Generated by build-events.mjs from the real rules engine (relic-riot-game.js). Do not edit by hand.
// Public data only: what publicView() and the public event log already show on the TV. No hands, no deck order.
`;
const data = {generated:'2026-12-16', rulesVersion:'original-2026-12-05', characters, scenarios, tables};
await writeFile(new URL('events.js', import.meta.url), `${header}window.RRF_DATA = ${JSON.stringify(data)};\n`);
console.log('scenarios', Object.keys(scenarios).length, 'tables', Object.entries(tables).map(([n, t]) => `${n}:${t.steps.length}/${t.totalSteps}`).join(' '));
for (const s of Object.values(scenarios)) for (const st of s.steps) console.log(s.name.padEnd(11), st.event.message);
for (const t of Object.values(tables)) for (const st of t.steps) console.log(t.name.padEnd(11), st.event.message);
void here;
