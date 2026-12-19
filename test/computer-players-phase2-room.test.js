// Computer players, phase 2, through the real server: each new game played to the end by one person and two bots,
// with the bots acting only through the validated submit paths (answer, Danger pass, Dice Rally choice, the party
// submit). Also the lobby's separate people and computer counts, privacy of bot choices and a handover mid-plan.
// COMPUTER_TIME_SCALE shortens bot waits for these runs only. The record is docs/COMPUTER_PLAYERS_BUILD_2026-12-13.md.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openKept, sealingKey } from '../room-handover.js';
import { openLive, secret, startServer, until } from './stuck-rooms-helpers.js';

const fast = { COMPUTER_TIME_SCALE: '0.05' };
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function lobby(t, server, settings) {
  const { code, host } = await server.ok('', undefined, settings, 201);
  const path = '/' + code;
  const tv = openLive(t, server, code, host);
  await tv.ready;
  const phone = (await server.ok(path + '/join', undefined, { name: 'Ada' }, 201)).key;
  const live = openLive(t, server, code, phone);
  await live.ready;
  return { code, host, path, phone, tv, live };
}
const add = (server, room, level = 'medium') => server.call(room.path + '/computer', room.host, { game: 1, action: 'add', level });
const start = async (server, room) => {
  const state = await server.ok(room.path, room.host);
  return server.call(room.path + '/advance', room.host, { game: state.game, phase: 'lobby', index: 0, lobbyVersion: state.lobbyVersion });
};
const advance = (server, room, state) => server.call(room.path + '/advance', room.host, { game: state.game, phase: state.phase, index: state.index });
const botIds = state => new Set(state.roster.filter(entry => entry.computer).map(entry => entry.id));

/**
 * Plays any phase 2 game as the one person (Ada): answers her own questions, takes her own Grid Gambit turns and
 * moves the reveals on from the TV. Returns what was seen on the way, for the per-game checks.
 */
async function play(server, room, { onState } = {}) {
  const seen = { botLocks: 0, diceChosen: 0, gridBotTurns: 0, phases: new Set() };
  let last;
  for (let step = 0; step < 4000; step++) {
    const state = last = await server.ok(room.path, room.phone);
    seen.phases.add(state.phase);
    // No bot key or plan ever reaches a phone.
    const text = JSON.stringify(state);
    assert.ok(!text.includes('computer:') && !text.includes('computerPlans') && !text.includes('computerSeed'), 'no bot key or plan in a phone state');
    await onState?.(state, seen);
    if (state.phase === 'finished') return { state, seen };
    const party = state.party;
    const body = { game: state.game, index: state.index };
    if (state.phase === 'ready' && ['wheel', 'dice'].includes(state.mode)) {
      if (state.mode === 'dice') {
        await server.call(room.path + '/dice-choice', room.phone, { ...body, choice: 'bank' });
        // Give the bots their own choice before the TV rolls, then check none of them is shown to Ada's phone.
        const tv = await until(async () => { const view = await server.ok(room.path, room.host); return view.twist?.chosen >= 3 && view; }, 'the bots to choose bank or ride', 15_000);
        seen.diceChosen = Math.max(seen.diceChosen, tv.twist.chosen);
      }
      await server.call(room.path + '/roll', room.host, body);
    } else if (state.phase === 'question' && state.selection === undefined && state.player.lives !== 0 && !state.twist?.passed) {
      const option = state.question.type === 'estimate' ? 100 : state.question.type === 'order' ? state.question.options.map((_, index) => index) : 0;
      await server.call(room.path + '/answer', room.phone, { option, ...body, questionVersion: state.questionVersion });
    } else if (state.phase === 'reveal') {
      const tv = await server.ok(room.path, room.host);
      assert.ok(!JSON.stringify(tv).includes('computer:'), 'no bot key in the TV state');
      seen.botLocks += (tv.lockIns ?? []).filter(lock => botIds(state).has(lock.id)).length;
      if (state.estimateStage && state.estimateStage !== 'results') await server.call(room.path + '/estimate-reveal-skip', room.host, body);
      await advance(server, room, state);
    } else if (['score-break', 'moreless-reveal', 'brain-reveal', 'grid-reveal'].includes(state.phase)) {
      if (state.phase === 'grid-reveal' && botIds(state).has(party.active.id)) seen.gridBotTurns++;
      await advance(server, room, state);
    } else if (state.phase === 'moreless-vote' && !party.locked && !party.watching) {
      await server.call(room.path + '/party', room.phone, { ...body, action: 'vote', option: 0 });
    } else if (state.phase === 'brain-question' && party.canAnswer && !party.answered) {
      await server.call(room.path + '/party', room.phone, { ...body, action: 'answer', option: 0 });
    } else if (state.phase === 'grid-pick' && party.isActive) {
      const tile = party.board.flatMap(column => column.tiles).find(entry => !entry.used);
      await server.call(room.path + '/party', room.phone, { ...body, turn: party.turn, action: 'pick', tile: tile.id });
    } else if (state.phase === 'grid-question' && party.isActive) {
      await server.call(room.path + '/party', room.phone, { ...body, turn: party.turn, action: 'answer', tile: party.selected.id, option: 0 });
    }
    await pause(40);
  }
  assert.fail('the game did not finish: ' + JSON.stringify({ phase: last?.phase, index: last?.index }));
}

async function practiceRecorded(server, room) {
  const recap = await server.ok(room.path + '/recap', room.host);
  assert.deepEqual(recap.night.results.at(-1).outcome, { kind: 'unscored', practice: true }, 'one person and bots is practice');
  assert.deepEqual(recap.night.standings, [], 'no bot (and nobody) earns stars from practice');
}

test('Spin the Wheel: one person and two bots play to the end; on Danger a bot answers or passes through the validated path', { timeout: 180_000 }, async t => {
  const server = await startServer(t, { ...fast, TEST_WHEEL_TWISTS: 'danger,steal,double,danger,danger' });
  const room = await lobby(t, server, { mode: 'wheel', category: 'mixed', format: 'choice', count: 5, seconds: 20, autoReveal: true });
  await add(server, room, 'easy'); await add(server, room, 'hard');
  assert.equal((await start(server, room)).status, 204);
  const { state, seen } = await play(server, room);
  assert.equal(state.phase, 'finished');
  assert.equal(seen.botLocks, 10, 'both bots locked in (an answer or a Danger pass) on every question');
  await practiceRecorded(server, room);
});

test('Dice Rally: the bots choose bank or ride privately before each roll, then answer', { timeout: 180_000 }, async t => {
  const server = await startServer(t, fast);
  const room = await lobby(t, server, { mode: 'dice', category: 'mixed', format: 'choice', count: 5, seconds: 20, autoReveal: true });
  await add(server, room, 'medium'); await add(server, room, 'hard');
  assert.equal((await start(server, room)).status, 204);
  const { state, seen } = await play(server, room, {
    onState: (view) => {
      // Ada's phone only ever knows its own choice.
      if (['ready', 'question'].includes(view.phase)) assert.ok(Object.keys(view.twist ?? {}).every(field => ['rules', 'chosen', 'own', 'stake'].includes(field)), 'only a count and its own choice');
    },
  });
  assert.equal(state.phase, 'finished');
  assert.equal(seen.diceChosen, 3, 'all three seats chose before the roll');
  assert.equal(seen.botLocks, 10);
  await practiceRecorded(server, room);
});

test('So Close: the bots lock in whole-number guesses, shown on the TV\'s live board like anyone\'s, never on Ada\'s phone', { timeout: 180_000 }, async t => {
  const server = await startServer(t, fast);
  const room = await lobby(t, server, { mode: 'soclose', category: 'mixed', count: 5, seconds: 30, autoReveal: true });
  await add(server, room, 'easy'); await add(server, room, 'hard');
  assert.equal((await start(server, room)).status, 204);
  let liveRows = 0;
  const { state } = await play(server, room, {
    onState: async view => {
      if (view.phase !== 'question') return;
      assert.equal(view.liveGuesses, undefined, 'a phone never sees other guesses');
      const tv = await server.ok(room.path, room.host);
      for (const row of tv.liveGuesses?.rows ?? []) if (botIds(view).has(row.id)) { assert.ok(Number.isSafeInteger(row.value)); liveRows++; }
    },
  });
  assert.equal(state.phase, 'finished');
  assert.ok(liveRows > 0, 'the TV showed bot guesses on its live board');
  await practiceRecorded(server, room);
});

test('Way Off: one person and two bots play until one is left (or the round limit)', { timeout: 180_000 }, async t => {
  const server = await startServer(t, fast);
  const room = await lobby(t, server, { mode: 'wayoff', category: 'mixed', count: 5, seconds: 30, autoReveal: true });
  await add(server, room, 'medium'); await add(server, room, 'easy');
  assert.equal((await start(server, room)).status, 204, 'one person and two bots meet Way Off\'s minimum of three');
  const { state } = await play(server, room);
  assert.equal(state.phase, 'finished');
  await practiceRecorded(server, room);
});

test('More or Less (points and elimination): the bots vote through the party path and the game finishes', { timeout: 180_000 }, async t => {
  for (const moreLessStyle of ['points', 'elimination']) {
    const server = await startServer(t, fast);
    const room = await lobby(t, server, { mode: 'moreless', moreLessStyle, category: 'mixed', format: 'choice', count: 5, seconds: 0 });
    await add(server, room, 'hard'); await add(server, room, 'easy');
    assert.equal((await start(server, room)).status, 204);
    let botVotes = 0;
    const { state } = await play(server, room, {
      onState: view => { if (view.phase === 'moreless-reveal') botVotes = Math.max(botVotes, view.party.counts[0] + view.party.counts[1]); },
    });
    assert.equal(state.phase, 'finished', moreLessStyle);
    assert.ok(botVotes >= 2, moreLessStyle + ': the bots voted');
    await practiceRecorded(server, room);
  }
});

test('Brain Ladder: the bots answer each rung and lose lives like anyone', { timeout: 180_000 }, async t => {
  const server = await startServer(t, fast);
  const room = await lobby(t, server, { mode: 'brain', category: 'mixed', count: 5, seconds: 0 });
  await add(server, room, 'easy'); await add(server, room, 'medium');
  assert.equal((await start(server, room)).status, 204);
  let botOutcomes = 0;
  const { state } = await play(server, room, {
    onState: view => {
      if (view.phase !== 'brain-reveal') return;
      const bots = botIds(view);
      botOutcomes += view.party.outcomes.filter(outcome => bots.has(outcome.id) && outcome.answered).length;
    },
  });
  assert.equal(state.phase, 'finished');
  assert.ok(botOutcomes >= 2, 'the bots answered');
  await practiceRecorded(server, room);
});

test('Grid Gambit: the bots pick squares and answer on their own turns; the board runs out', { timeout: 240_000 }, async t => {
  const server = await startServer(t, fast);
  const room = await lobby(t, server, { mode: 'gridgambit', category: 'mixed', format: 'choice', count: 36, seconds: 0 });
  await add(server, room, 'easy'); await add(server, room, 'hard');
  assert.equal((await start(server, room)).status, 204);
  const { state, seen } = await play(server, room, {
    onState: view => {
      // Ada may play along with a bot's question (19 December 2026), as the TV shows it, but never sees its answer early.
      if (view.phase === 'grid-question' && !view.party.isActive) {
        assert.equal(view.party.result, undefined);
        assert.equal(view.party.question?.correct, undefined);
      }
    },
  });
  assert.equal(state.phase, 'finished');
  assert.equal(seen.gridBotTurns, 24, 'two thirds of the 36 squares were the bots\' turns');
  await practiceRecorded(server, room);
});

test('the lobby counts people and computer players apart', { timeout: 60_000 }, async t => {
  const server = await startServer(t, fast);
  const room = await lobby(t, server, { mode: 'moreless', moreLessStyle: 'points', category: 'mixed', format: 'choice', count: 3, seconds: 0 });
  await add(server, room); await add(server, room);
  const state = await server.ok(room.path, room.host);
  assert.equal(state.connected, 3, 'bots still count towards the minimum');
  assert.equal(state.computerCount, 2, 'and are counted on their own for the lobby');
  assert.ok(state.computers.modes.includes('moreless') && state.computers.modes.includes('gridgambit'), 'the lobby can name the games bots play');
});

test('a sealed handover while a bot is choosing a Grid Gambit square brings the plan back', { timeout: 90_000 }, async t => {
  const env = { COMPUTER_TIME_SCALE: '1' };
  const first = await startServer(t, env);
  const room = await lobby(t, first, { mode: 'gridgambit', category: 'mixed', format: 'choice', count: 36, seconds: 0 });
  await add(first, room, 'medium');
  assert.equal((await start(first, room)).status, 204);
  // Hand Ada's first turn over (if it is hers) so the bot is choosing.
  let state = await first.ok(room.path, room.phone);
  if (state.party.isActive) {
    const tile = state.party.board[0].tiles[0];
    await first.call(room.path + '/party', room.phone, { game: state.game, index: state.index, turn: state.party.turn, action: 'pick', tile: tile.id });
    state = await first.ok(room.path, room.phone);
    await first.call(room.path + '/party', room.phone, { game: state.game, index: state.index, turn: state.party.turn, action: 'answer', tile: tile.id, option: 0 });
    await advance(first, room, await first.ok(room.path, room.host));
  }
  state = await first.ok(room.path, room.host);
  assert.equal(state.phase, 'grid-pick');
  assert.ok(botIds(state).has(state.party.active.id), 'the bot is choosing');
  const kept = await first.ok(room.path + '/keep', room.host);
  const sealed = openKept(sealingKey(secret), kept.room, kept.faces).room;
  const plan = [...sealed.computerPlans.values()][0];
  assert.equal(plan.kind, 'grid', 'the plan is plain data in the sealed copy');
  assert.equal(sealed.computerTimer, undefined);
  await first.stop();
  const second = await startServer(t, env);
  assert.equal((await second.call('/restore', room.host, { room: kept.room, faces: kept.faces })).status, 201);
  const live = openLive(t, second, room.code, room.phone);
  await live.ready;
  const picked = await until(async () => { const view = await second.ok(room.path, room.host); return view.phase === 'grid-question' && view; }, 'the restored bot to pick', 20_000);
  assert.ok(botIds(picked).has(picked.party.active.id));
  await until(async () => (await second.ok(room.path, room.host)).phase === 'grid-reveal', 'the restored bot to answer', 30_000);
});
