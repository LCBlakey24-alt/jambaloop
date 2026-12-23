// Computer players, phase 1 (owner approval 13 December 2026), through the real server: the lobby control, the
// reserved keys, labelling, minimum players, Game Night, awards and every phase-1 game played to the end by one
// person and two bots. COMPUTER_TIME_SCALE shortens bot think times for these runs only. The record is
// docs/COMPUTER_PLAYERS_BUILD_2026-12-13.md.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mascotOf } from '../public/mascots.js';
import { openKept, sealingKey } from '../room-handover.js';
import { reconnectWindow } from '../room-presence.js';
import { openLive, secret, startServer, until } from './stuck-rooms-helpers.js';

const fast = { COMPUTER_TIME_SCALE: '0.05' };
const quiz = { category: 'mixed', format: 'choice', count: 5, seconds: 20, autoReveal: true };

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
const add = (server, room, level = 'medium', key = room.host) => server.call(room.path + '/computer', key, { game: 1, action: 'add', level });
const start = async (server, room) => {
  const state = await server.ok(room.path, room.host);
  return server.call(room.path + '/advance', room.host, { game: state.game, phase: 'lobby', index: 0, lobbyVersion: state.lobbyVersion });
};

/** Plays a question game as the one person: answers each question, lets the bots answer, and moves on. */
async function playQuestions(server, room, { answer = () => 0 } = {}) {
  let last;
  for (let step = 0; step < 3000; step++) {
    const state = last = await server.ok(room.path, room.phone);
    if (state.phase === 'finished') return state;
    if (state.phase === 'question' && state.selection === undefined && state.player.lives !== 0) {
      const option = state.question.type === 'estimate' ? 100 : state.question.type === 'order' ? state.question.options.map((_, index) => index) : answer(state);
      await server.call(room.path + '/answer', room.phone, { option, index: state.index, game: state.game, questionVersion: state.questionVersion });
    } else if (state.phase === 'reveal' || state.phase === 'score-break') {
      await server.call(room.path + '/advance', room.host, { game: state.game, phase: state.phase, index: state.index });
    } else if (state.phase === 'ready' && state.mode === 'board') {
      const host = await server.ok(room.path, room.host);
      const team = host.teams[host.activeTeam];
      if (team && team.members.some(member => member.id === state.player.id)) {
        const choose = await server.call(room.path + '/roll', room.phone, { game: state.game, index: state.index });
        if (choose.status === 409) await server.call(room.path + '/board-path', room.phone, { game: state.game, index: state.index, path: 'power' });
      }
    }
    await new Promise(resolve => setTimeout(resolve, 60));
  }
  assert.fail('the game did not finish: ' + JSON.stringify({ phase: last?.phase, index: last?.index }));
}

test('bot keys are refused at the HTTP boundary and bots are seated, labelled and removable in the lobby', { timeout: 60_000 }, async t => {
  const server = await startServer(t, fast);
  const room = await lobby(t, server, { mode: 'classic', ...quiz });
  assert.equal((await add(server, room, 'medium', room.phone)).status, 204, 'the captain (first phone) may add a bot');
  assert.equal((await add(server, room, 'hard')).status, 204, 'the TV host may add a bot');
  assert.equal((await add(server, room, 'impossible')).status, 400);
  const tvState = await server.ok(room.path, room.host);
  const bots = tvState.computers.players;
  assert.deepEqual(bots.map(bot => [bot.name, bot.level]), [['Bolt', 'medium'], ['Widget', 'hard']]);
  assert.equal(tvState.playerCount, 3);
  assert.ok(tvState.roster.filter(entry => entry.computer).every(entry => mascotOf(entry.avatar)));
  const phoneState = await server.ok(room.path, room.phone);
  assert.equal(phoneState.roster.filter(entry => entry.computer).length, 2, 'every phone sees who is a computer');
  assert.ok(phoneState.computers, 'the captain gets the control');
  // A second person who is not the captain sees no control.
  const other = (await server.ok(room.path + '/join', undefined, { name: 'Bea' }, 201)).key;
  assert.equal((await server.ok(room.path, other)).computers, undefined);
  assert.equal((await server.call(room.path + '/computer', other, { game: 1, action: 'add', level: 'easy' })).status, 403);
  // Nobody can act as a bot: a reserved key is refused before it reaches any game rule.
  for (const forged of ['computer:' + bots[0].id, 'computer:anything']) {
    assert.equal((await server.call(room.path, forged)).status, 403);
    assert.equal((await server.call(room.path + '/answer', forged, { option: 0, index: 0, game: 1 })).status, 403);
    assert.equal((await server.call(room.path + '/bank', forged, { game: 1, type: 'bank' })).status, 403);
  }
  // A bot cannot be made captain.
  assert.equal((await server.call(room.path + '/captain', room.host, { game: 1, player: bots[0].id })).status, 400);
  // No bot plan or key is ever in a state.
  assert.ok(!JSON.stringify(tvState).includes('computer:'), 'no reserved key in the TV state');
  assert.ok(!JSON.stringify(phoneState).includes('computerPlans'));
  // Remove.
  assert.equal((await server.call(room.path + '/computer', room.host, { game: 1, action: 'remove', player: bots[0].id })).status, 204);
  assert.deepEqual((await server.ok(room.path, room.host)).computers.players.map(bot => bot.name), ['Widget']);
});

test('the cap of seven, each game\'s maximum, and a person joining a full lobby takes a bot\'s seat', { timeout: 60_000 }, async t => {
  const server = await startServer(t, fast);
  // Turnbuckle Tussle seats thirty (from 19 December 2026, stables from nine players): one person, seven bots and 22 more
  // people fill it. (Colour Circuit and an eight-seat Turnbuckle Tussle took this role before big groups.)
  const room = await lobby(t, server, { mode: 'slamdeck', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual' });
  for (let index = 0; index < 7; index++) assert.equal((await add(server, room)).status, 204);
  assert.equal((await add(server, room)).status, 409, 'at most seven bots in a room');
  let state = await server.ok(room.path, room.host);
  assert.equal(state.playerCount, 8);
  assert.equal(state.computers.canAdd, false);
  for (let index = 0; index < 22; index++) assert.equal((await server.call(room.path + '/join', undefined, { name: 'Guest ' + index })).status, 201);
  state = await server.ok(room.path, room.host);
  assert.equal(state.playerCount, 30);
  // One more person still gets in: the latest bot waits on the bench.
  const bea = await server.call(room.path + '/join', undefined, { name: 'Bea' });
  assert.equal(bea.status, 201);
  state = await server.ok(room.path, room.host);
  assert.equal(state.playerCount, 30);
  assert.equal(state.computers.players.length, 6);
  assert.equal(state.computers.benched, 1);
  assert.equal((await add(server, room)).status, 409, 'still seven bots in the room, counting the bench');
  // Classic seats far more people; the bench comes back, and the seventh cap still holds.
  await server.ok(room.path + '/configure', room.host, { mode: 'classic', ...quiz, game: 1, lobbyVersion: state.lobbyVersion });
  state = await server.ok(room.path, room.host);
  assert.equal(state.computers.players.length, 7);
  assert.equal(state.computers.benched, 0);
  assert.equal((await add(server, room)).status, 409);
});

test('an unsupported game sets the bots aside with a clear lobby state, and they return for a supported game', { timeout: 60_000 }, async t => {
  const server = await startServer(t, fast);
  const room = await lobby(t, server, { mode: 'classic', ...quiz });
  await add(server, room); await add(server, room);
  let state = await server.ok(room.path, room.host);
  await server.ok(room.path + '/configure', room.host, { mode: 'bluff', category: 'mixed', format: 'choice', count: 3, seconds: 0, game: 1, lobbyVersion: state.lobbyVersion });
  state = await server.ok(room.path, room.host);
  assert.equal(state.mode, 'bluff');
  assert.equal(state.playerCount, 1, 'bots do not sit in Spot the Bluff');
  assert.deepEqual({ supported: state.computers.supported, benched: state.computers.benched, canAdd: state.computers.canAdd }, { supported: false, benched: 2, canAdd: false });
  assert.equal((await add(server, room)).status, 409);
  assert.ok(!state.roster.some(entry => entry.computer));
  await server.ok(room.path + '/configure', room.host, { mode: 'bank', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual', game: 1, lobbyVersion: state.lobbyVersion });
  state = await server.ok(room.path, room.host);
  assert.equal(state.playerCount, 3, 'back for Bank');
  assert.equal(state.computers.benched, 0);
});

// Integration of 13 December 2026: the four games added that day benched the bots until phase 3 (16 December 2026),
// which taught them to play. Each one now seats the bots, offers the add control, and keeps them for a supported game.
test('Pinfall Party, The Night Broker, Tumble Tray and Turnbuckle Tussle seat the bots (phase 3)', { timeout: 90_000 }, async t => {
  const server = await startServer(t, fast);
  const room = await lobby(t, server, { mode: 'classic', ...quiz });
  await add(server, room); await add(server, room);
  const individual = { category: 'mixed', format: 'choice', seconds: 0, playStyle: 'individual' };
  const setups = { strike: { ...individual, count: 1 }, offer: { ...individual, count: 1 }, edge: { ...individual, count: 6 }, slamdeck: { ...individual, count: 1 } };
  for (const [mode, settings] of Object.entries(setups)) {
    let state = await server.ok(room.path, room.host);
    await server.ok(room.path + '/configure', room.host, { mode, ...settings, game: 1, lobbyVersion: state.lobbyVersion });
    state = await server.ok(room.path, room.host);
    assert.equal(state.mode, mode);
    assert.equal(state.playerCount, 3, 'bots sit in ' + mode);
    assert.deepEqual({ supported: state.computers.supported, benched: state.computers.benched, canAdd: state.computers.canAdd }, { supported: true, benched: 0, canAdd: true }, mode);
    assert.equal(state.roster.filter(entry => entry.computer).length, 2, mode);
  }
  const state = await server.ok(room.path, room.host);
  await server.ok(room.path + '/configure', room.host, { mode: 'classic', ...quiz, game: 1, lobbyVersion: state.lobbyVersion });
  assert.equal((await server.ok(room.path, room.host)).playerCount, 3, 'still seated for Classic');
});

test('bots count towards the minimum, but a room needs one connected person to start', { timeout: 90_000 }, async t => {
  const server = await startServer(t, fast);
  const { code, host } = await server.ok('', undefined, { mode: 'bank', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual' }, 201);
  const path = '/' + code;
  const tv = openLive(t, server, code, host);
  await tv.ready;
  // The phone joins but never opens a live stream, so it stops counting as here after the reconnect grace.
  const phone = (await server.ok(path + '/join', undefined, { name: 'Ada' }, 201)).key;
  const room = { code, host, path, phone };
  assert.equal((await start(server, room)).status, 409, 'Bank needs two players');
  await add(server, room);
  let state = await server.ok(path, host);
  assert.equal(state.connected, 2, 'the bot counts as connected');
  // The captain is ready by pressing Start, so nobody waits for them (23 December 2026).
  assert.equal(state.readyCount, 2, 'the bot is always ready, and the captain is never waited for');
  await until(async () => (await server.ok(path, host)).connected === 1, 'the quiet phone to stop counting', reconnectWindow + 8000);
  state = await server.ok(path, host);
  const refused = await server.call(path + '/advance', host, { game: state.game, phase: 'lobby', index: 0, lobbyVersion: state.lobbyVersion });
  assert.equal(refused.status, 409);
  assert.match(refused.body.error, /At least one person/);
  // The person comes back (any request touches the seat) and the game starts with the bot making up the numbers.
  await server.ok(path, phone);
  assert.equal((await start(server, room)).status, 204);
  assert.equal((await server.ok(path, host)).bank.players.length, 2);
});

test('Classic: one person and two bots play to the end; bots answer through the validated path, no stars, no awards, practice', { timeout: 120_000 }, async t => {
  const server = await startServer(t, fast);
  const room = await lobby(t, server, { mode: 'classic', ...quiz });
  await add(server, room, 'hard'); await add(server, room, 'easy');
  assert.equal((await start(server, room)).status, 204);
  const finished = await playQuestions(server, room);
  const tvState = await server.ok(room.path, room.host);
  assert.equal(finished.phase, 'finished');
  const bots = tvState.players.filter(player => player.computer);
  assert.equal(bots.length, 2, 'both bots are on the final standings, labelled');
  assert.ok(bots.every(bot => bot.rounds === undefined && bot.wins >= 0), 'bots answered as players');
  assert.equal(tvState.review.length, 5);
  // Awards are people only.
  for (const award of tvState.awards) assert.deepEqual(award.names, ['Ada']);
  // Game Night: practice, and no bot anywhere in the ledger.
  const recap = await server.ok(room.path + '/recap', room.host);
  const result = recap.night.results.at(-1);
  assert.deepEqual(result.outcome, { kind: 'unscored', practice: true });
  assert.deepEqual(result.participants.map(player => player.name), ['Ada']);
  assert.deepEqual(recap.night.standings, []);
  assert.ok(!recap.night.recap.participants.some(player => ['Bolt', 'Widget'].includes(player.name)));
});

test('two people and a bot: stars go to the people placed among people only', { timeout: 120_000 }, async t => {
  const server = await startServer(t, fast);
  const room = await lobby(t, server, { mode: 'classic', ...quiz });
  const bea = (await server.ok(room.path + '/join', undefined, { name: 'Bea' }, 201)).key;
  const beaLive = openLive(t, server, room.code, bea);
  await beaLive.ready;
  await add(server, room, 'hard');
  assert.equal((await start(server, room)).status, 204);
  // Ada answers 0, Bea always passes on answering (no answer): Ada can only tie or beat Bea.
  for (let step = 0; step < 400; step++) {
    const state = await server.ok(room.path, room.phone);
    if (state.phase === 'finished') break;
    if (state.phase === 'question' && state.selection === undefined) {
      await server.call(room.path + '/answer', room.phone, { option: state.question.correct ?? 0, index: state.index, game: state.game, questionVersion: state.questionVersion });
      await server.call(room.path + '/answer', bea, { option: 0, index: state.index, game: state.game, questionVersion: state.questionVersion });
    } else if (state.phase === 'reveal' || state.phase === 'score-break') {
      await server.call(room.path + '/advance', room.host, { game: state.game, phase: state.phase, index: state.index });
    }
    await new Promise(resolve => setTimeout(resolve, 60));
  }
  const recap = await server.ok(room.path + '/recap', room.host);
  const result = recap.night.results.at(-1);
  assert.notEqual(result.outcome.kind, 'unscored');
  const placings = result.participants.map(player => player.placing).sort();
  assert.deepEqual(result.participants.map(player => player.name).sort(), ['Ada', 'Bea']);
  assert.ok(placings[0] === 1, 'someone among the people is first, whatever the bot scored');
  assert.ok(recap.night.standings.every(entry => ['Ada', 'Bea'].includes(entry.name)));
});

test('Knockout: one person and two bots play to the end', { timeout: 180_000 }, async t => {
  const server = await startServer(t, { ...fast, KNOCKOUT_PER_LEVEL: '1' });
  const room = await lobby(t, server, { mode: 'knockout', category: 'mixed', format: 'choice', count: 60, seconds: 20, autoReveal: true });
  await add(server, room, 'easy'); await add(server, room, 'easy');
  assert.equal((await start(server, room)).status, 204);
  const finished = await playQuestions(server, room, { answer: () => 3 });
  assert.equal(finished.phase, 'finished');
});

test('Board Race (individual): one person and two bots; the bots roll their own pieces and choose a lane', { timeout: 180_000 }, async t => {
  const server = await startServer(t, fast);
  const room = await lobby(t, server, { mode: 'board', category: 'mixed', format: 'choice', count: 12, seconds: 20, autoReveal: true, playStyle: 'individual', boardLength: 24 });
  await add(server, room, 'medium'); await add(server, room, 'hard');
  assert.equal((await start(server, room)).status, 204);
  const finished = await playQuestions(server, room);
  assert.equal(finished.phase, 'finished');
  const tvState = await server.ok(room.path, room.host);
  const botPieces = tvState.teams.filter(team => ['Bolt', 'Widget'].includes(team.name));
  assert.equal(botPieces.length, 2);
  assert.ok(botPieces.every(team => team.position > 0), 'each bot moved its own piece');
});

test('Symbol Dash: one person and two bots race to the finish, at the smallest grid and the largest', { timeout: 180_000 }, async t => {
  for (const raceDifficulty of ['easy', 'expert']) {
    const server = await startServer(t, { ...fast, RACE_LENGTH_SCALE: '0.12' });
    const room = await lobby(t, server, { mode: 'quizrace', category: 'mixed', format: 'choice', count: 10, seconds: 0, raceDifficulty, raceLength: 'short' });
    await add(server, room, 'hard'); await add(server, room, 'medium');
    assert.equal((await start(server, room)).status, 204);
    const done = await until(async () => {
      const state = await server.ok(room.path, room.host);
      return state.phase === 'finished' && state;
    }, raceDifficulty + ' race to finish', 120_000);
    const racers = done.race.racers;
    const bots = racers.filter(racer => ['Bolt', 'Widget'].includes(racer.name));
    assert.ok(bots.every(racer => racer.distance > 0), raceDifficulty + ': both bots moved by matching symbols');
    const recap = await server.ok(room.path + '/recap', room.host);
    assert.deepEqual(recap.night.results.at(-1).outcome, { kind: 'unscored', practice: true });
  }
});

test('Bank: one person and two bots play to a winner; bots act only on their own turns', { timeout: 180_000 }, async t => {
  const server = await startServer(t, fast);
  const room = await lobby(t, server, { mode: 'bank', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual', bankTarget: 20, bankJokerCount: 1 });
  await add(server, room, 'hard'); await add(server, room, 'easy');
  assert.equal((await start(server, room)).status, 204);
  let botTurns = 0;
  for (let step = 0; step < 3000; step++) {
    const state = await server.ok(room.path, room.phone);
    if (state.phase === 'finished') break;
    const bank = state.bank;
    if (bank.phase === 'turn-result') {
      if (!state.roster.find(entry => entry.id === bank.currentPlayerId)?.computer) {} else botTurns++;
      await server.call(room.path + '/advance', room.host, { game: state.game, phase: state.phase, index: state.index });
    } else if (bank.currentPlayerId === state.player.id) {
      const action = bank.availableActions.includes('keep') ? { type: 'keep' } : bank.availableActions.includes('bank') && bank.run >= 2 ? { type: 'bank' }
        : { type: 'predict', direction: bank.currentCard.rank < 7 ? 'higher' : 'lower' };
      await server.call(room.path + '/bank', room.phone, { game: state.game, gameId: bank.gameId, turnId: bank.turnId, revision: bank.revision, actionId: 'ada-' + bank.revision, ...action });
    }
    await new Promise(resolve => setTimeout(resolve, 30));
  }
  const final = await server.ok(room.path, room.host);
  assert.equal(final.phase, 'finished');
  assert.ok(botTurns > 0, 'the bots took turns');
});

test('Colour Circuit: one person and two bots play to a winner', { timeout: 180_000 }, async t => {
  const server = await startServer(t, fast);
  const room = await lobby(t, server, { mode: 'colourcircuit', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual' });
  await add(server, room, 'hard'); await add(server, room, 'medium');
  assert.equal((await start(server, room)).status, 204);
  for (let step = 0; step < 5000; step++) {
    const state = await server.ok(room.path, room.phone);
    if (state.phase === 'finished') break;
    const table = state.cardTable;
    if (table.currentPlayerId === state.player.id && table.phase === 'playing') {
      const cardId = table.legalCardIds[0];
      const card = table.hand.find(item => item.id === cardId);
      const action = cardId ? { type: 'play', cardId, ...(['wild', 'draw4'].includes(card.kind) ? { colour: 'teal' } : {}) } : table.canKeep ? { type: 'keep' } : { type: 'draw' };
      await server.call(room.path + '/card-table', room.phone, { game: state.game, gameId: table.gameId, turnId: table.turnId, revision: table.revision, actionId: 'ada-' + table.revision, ...action });
    }
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  const final = await server.ok(room.path, room.host);
  assert.equal(final.phase, 'finished');
  assert.ok(final.cardTable.results.length === 3);
  const recap = await server.ok(room.path + '/recap', room.host);
  assert.deepEqual(recap.night.results.at(-1).outcome, { kind: 'unscored', practice: true });
});

test('a bot thinks at least 1.8 seconds after the question appears (no speed-up)', { timeout: 60_000 }, async t => {
  const server = await startServer(t);
  const room = await lobby(t, server, { mode: 'classic', ...quiz, seconds: 20 });
  await add(server, room, 'hard');
  assert.equal((await start(server, room)).status, 204);
  const opened = (await until(async () => { const state = await server.ok(room.path, room.host); return state.phase === 'question' && state; }, 'question')).opened;
  const locked = await until(async () => { const state = await server.ok(room.path, room.host); return state.lockCount >= 1 && state; }, 'bot to lock in', 20_000);
  assert.ok(locked.now - opened >= 1800, 'the bot locked in no sooner than 1.8 s after the question opened');
});

test('a sealed handover mid-think brings the bot\'s plan back and re-arms it', { timeout: 90_000 }, async t => {
  const env = { COMPUTER_TIME_SCALE: '1' };
  const first = await startServer(t, env);
  const room = await lobby(t, first, { mode: 'classic', ...quiz, seconds: 30 });
  await add(first, room, 'easy');
  assert.equal((await start(first, room)).status, 204);
  const question = await until(async () => { const state = await first.ok(room.path, room.host); return state.phase === 'question' && state; }, 'question');
  const kept = await first.ok(room.path + '/keep', room.host);
  const sealed = openKept(sealingKey(secret), kept.room, kept.faces).room;
  const plan = sealed.computerPlans.get([...sealed.players.keys()].find(key => key.startsWith('computer:')));
  assert.equal(plan.kind, 'answer', 'the bot\'s plan travels in the sealed copy as plain data');
  assert.ok(plan.due >= question.opened + 1800);
  assert.equal(sealed.computerTimer, undefined, 'its process timer does not');
  await first.stop();
  const second = await startServer(t, env);
  const restored = await second.call('/restore', room.host, { room: kept.room, faces: kept.faces });
  assert.equal(restored.status, 201);
  const live = openLive(t, second, room.code, room.phone);
  await live.ready;
  const locked = await until(async () => { const state = await second.ok(room.path, room.host); return state.lockCount >= 1 && state; }, 'the restored bot to answer', 20_000);
  assert.equal(locked.phase, 'question');
});


test('fill gives a solo captain a medium opponent without adding duplicates, then reaches results', { timeout: 60000 }, async t => {
  const server = await startServer(t, fast);
  const room = await lobby(t, server, { mode: 'classic', ...quiz });
  const fill = (key, game = 1) => server.call(room.path + '/computer', key, { game, action: 'fill' });
  assert.equal((await server.ok(room.path, room.phone)).computers.canFill, true);
  assert.equal((await fill(room.phone)).status, 204);
  assert.equal((await fill(room.host)).status, 204);
  let view = await server.ok(room.path, room.host);
  assert.deepEqual(view.computers.players.map(bot => bot.level), ['medium']);
  assert.equal(view.computers.canFill, false);
  assert.equal((await fill(room.host, 0)).status, 409);
  assert.equal((await start(server, room)).status, 204);
  assert.equal((await fill(room.host)).status, 409);
  assert.equal((await playQuestions(server, room)).phase, 'finished');
});
