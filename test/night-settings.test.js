import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {after, before, test} from 'node:test';
import {
  applyNightPace, cloneNightEntries, currentNightEntry, nightEntryIssue,
  nightSettingsSummary, publicNightSettings, queuedSettings,
} from '../public/night-settings.js';
import {playlistEditor, gameNightView} from '../public/game-night.js';
import {publicNight} from '../game-night-settings.js';
import {releasedGameIds} from '../released-games.js';
import {cardTableModes, minimumPlayers, maximumPlayers} from '../public/game-config.js';

const sealSecret = 'night-settings-test-seal-2026-11-30';
let running;
let origin;

async function startServer() {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: {...process.env, PORT: '0', PUBLIC_URL: '', ROOM_SEAL_KEY: sealSecret,
      ROOMS_PER_MINUTE: '5000', MAX_ROOMS: '5000', JOINS_PER_ROOM_PER_MINUTE: '5000'},
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const [line] = await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(([code]) => assert.fail('Server exited before listening: ' + code)),
  ]);
  child.stdout.resume();
  return {child, origin: String(line).match(/http:\/\/localhost:\d+/)[0], stop() { child.kill(); }};
}

before(async () => { running = await startServer(); origin = running.origin; });
after(() => running?.stop());

async function request(path, key, body, expected = 200, target = origin) {
  const response = await fetch(target + '/api/rooms' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {'content-type': 'application/json', ...(key ? {'x-game-key': key} : {})},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const value = response.status === 204 ? undefined : await response.json();
  assert.equal(response.status, expected, path + ': ' + JSON.stringify(value));
  return value;
}

const quiz = title => ({title, questions: [{type: 'boolean', prompt: title + ' private question sentinel.', correct: 0}]});

async function roomWithPlayers(count = 4, settings = {}) {
  const created = await request('', undefined, {
    mode: 'classic', category: 'mixed', format: 'choice', count: 5, seconds: 0,
    autoReveal: false, scoreInterval: 0, customQuiz: quiz('Warm-up'), ...settings,
  }, 201);
  const path = '/' + created.code;
  const keys = [];
  for (let i = 0; i < count; i++) keys.push((await request(path + '/join', undefined, {name: 'Player ' + (i + 1)}, 201)).key);
  return {...created, path, keys, captain: keys[0], guest: keys[1], state: (key = created.host) => request(path, key)};
}

async function save(room, entries, pace = 'game', key = room.host) {
  const state = await room.state();
  await request(room.path + '/playlist', key, {game: state.game, version: state.night.version,
    entries, queue: entries.map(entry => entry.mode), pace}, 204);
  return room.state();
}

async function advance(room, target = origin) {
  const state = await request(room.path, room.host, undefined, 200, target);
  await request(room.path + '/advance', room.host, {
    game: state.game, phase: state.phase, index: state.index, lobbyVersion: state.lobbyVersion,
  }, 204, target);
}

async function finishWarmup(room) {
  for (let i = 0; i < 5; i++) {
    const state = await room.state();
    if (state.phase === 'finished') return state;
    await advance(room);
  }
  assert.fail('Warm-up did not finish');
}

test('draft copies keep independent settings and current Potato round counts', () => {
  const entries = cloneNightEntries(['punchline', 'punchline']);
  assert.notEqual(entries[0].id, entries[1].id);
  entries[0].settings.phaseTimers = {write: 90};
  const copied = cloneNightEntries(entries);
  copied[0].settings.phaseTimers.write = 30;
  assert.equal(entries[0].settings.phaseTimers.write, 90);
  assert.equal(copied[0].id, entries[0].id);
  assert.equal(entries[1].settings.phaseTimers, undefined);
  const potato = currentNightEntry({mode: 'potato', total: 3, potatoSeconds: 90, lobbyVersion: 7, afterDark: false});
  assert.equal(potato.settings.potatoRounds, 3);
  assert.equal(potato.settings.count, 5);
  assert.equal(potato.sourceLobbyVersion, 7);
  assert.equal(potato.source, 'current');
});

test('night pace overrides optional timers without changing stored choices or game rules', () => {
  const writing = {...queuedSettings('punchline'), count: 7, phaseTimers: {write: 120, vote: 90}};
  assert.deepEqual(applyNightPace(writing, 'relaxed').phaseTimers, {write: 0, vote: 0});
  assert.deepEqual(applyNightPace(writing, 'brisk').phaseTimers, {write: 60, vote: 30});
  assert.deepEqual(writing.phaseTimers, {write: 120, vote: 90});
  assert.equal(applyNightPace(writing, 'brisk').count, 7);
  assert.deepEqual(applyNightPace(writing, 'game'), writing);
  const debate = {...queuedSettings('debate'), phaseTimers: {speech: 180, vote: 120}};
  assert.deepEqual(applyNightPace(debate, 'relaxed').phaseTimers, {speech: 180, vote: 0});
  for (const mode of ['bank', 'potato']) {
    const settings = {...queuedSettings(mode), potatoSeconds: 120};
    assert.deepEqual(applyNightPace(settings, 'relaxed'), settings, mode);
  }
  assert.equal(applyNightPace(queuedSettings('gridgambit'), 'relaxed').phaseTimers.answer, 0);
  assert.equal(applyNightPace(queuedSettings('gridgambit'), 'brisk').phaseTimers.answer, 15);
  assert.equal(applyNightPace({...queuedSettings('quizrace'), raceQuestionSeconds: 60}, 'relaxed').raceQuestionSeconds, 0);
  assert.equal(applyNightPace({...queuedSettings('quizrace'), raceStyle: 'symbols'}, 'brisk').raceQuestionSeconds, 4);
});

test('public projection explicitly excludes private quiz content and unrelated room data', () => {
  const settings = {...queuedSettings('classic'), customQuiz: quiz('SECRET'),
    roles: {captain: 'vampire'}, scoring: {base: 500, bonus: 0, doubles: 'off', answer: 'hidden'}};
  const projected = publicNight({theme: 'paper', night: {queue: ['classic'], played: 0, version: 1,
    entries: [{id: 'one', mode: 'classic', settings}], secret: 'private-room-state', results: [{private: true}]}});
  assert.deepEqual(Object.keys(projected).sort(), ['entries', 'pace', 'played', 'queue', 'version']);
  assert.equal(projected.entries[0].hasQuiz, true);
  assert.equal(projected.entries[0].quizTitle, 'SECRET');
  const encoded = JSON.stringify(projected);
  for (const privateText of ['private question sentinel', 'questions', 'correct', 'vampire', 'private-room-state', 'answer']) assert.ok(!encoded.includes(privateText), privateText);
  assert.deepEqual(publicNightSettings({mode: 'punchline', phaseTimers: {write: 60, role: 'vampire'}}).phaseTimers, {write: 60});
});

test('playlist UI uses saved team requirements and exposes settings, pace and recap controls', () => {
  const solo = {mode: 'board', settings: {...queuedSettings('board'), playStyle: 'individual'}};
  const team = {mode: 'board', settings: {...queuedSettings('board'), teamCount: 2}};
  assert.equal(nightEntryIssue(solo, 9), 'Up to 8 players');
  assert.equal(nightEntryIssue(team, 2), '');
  const html = playlistEditor([team], value => String(value), () => '', 2,
    {pace: 'relaxed', currentMode: 'classic', canAddCurrent: true});
  assert.match(html, /data-night-edit="settings"/);
  assert.match(html, /data-night-edit="current"/);
  assert.match(html, /name="nightPace"/);
  assert.match(html, /2 teams/);
  assert.match(nightSettingsSummary(team, 'relaxed'), /No answer timer/);
  const recap = gameNightView({phase: 'lobby', night: {queue: [], played: 0, completed: 1,
    standings: [{name: 'A', rank: 1, stars: 3, wins: 1}, {name: 'B', rank: 1, stars: 3, wins: 1}]}},
  {canControl: false, escape: value => value, icons: () => ''});
  assert.match(recap, /data-action="night-recap"/);
  assert.equal((recap.match(/<b>1<\/b>/g) ?? []).length, 2);
});

test('real server retains duplicate game settings, applies pace on launch and rejects stale controls', async () => {
  const room = await roomWithPlayers();
  const entries = cloneNightEntries(['classic', 'classic']);
  Object.assign(entries[0].settings, {difficulty: 'standard', questionDifficulty: 'hard', seconds: 45,
    playStyle: 'teams', teamCount: 2, phoneView: 'full', scoreInterval: 5,
    scoring: {base: 250, bonus: 100, doubles: 'off'}});
  Object.assign(entries[1].settings, {difficulty: 'standard', questionDifficulty: 'easy', seconds: 0, format: 'estimate'});
  const before = await room.state();
  const body = {game: before.game, version: before.night.version, entries, pace: 'game'};
  await request(room.path + '/playlist', room.guest, body, 403);
  await request(room.path + '/playlist', room.captain, body, 204);
  await request(room.path + '/playlist', room.host, body, 409);
  let state = await room.state();
  assert.deepEqual(state.night.entries.map(entry => entry.id), entries.map(entry => entry.id));
  assert.deepEqual(state.night.entries.map(entry => entry.settings.questionDifficulty), ['hard', 'easy']);
  state = await save(room, [...state.night.entries].reverse(), 'brisk');
  assert.deepEqual(state.night.entries.map(entry => entry.id), entries.map(entry => entry.id).reverse());
  state = await save(room, [...state.night.entries].reverse(), 'relaxed');
  assert.equal(state.night.entries[0].settings.seconds, 45, 'pace does not overwrite saved timer');
  const finished = await finishWarmup(room);
  const nextBody = {game: finished.game, version: finished.night.version};
  await request(room.path + '/playlist/next', room.guest, nextBody, 403);
  await request(room.path + '/playlist/next', room.captain, nextBody, 204);
  await request(room.path + '/playlist/next', room.host, nextBody, 204); // the second press is ignored
  const next = await room.state();
  assert.equal(next.mode, 'classic');
  assert.equal(next.questionDifficulty, 'hard');
  assert.equal(next.seconds, 0);
  assert.deepEqual(next.scoring, {base: 250, bonus: 0, doubles: 'off'});
  assert.equal(next.playStyle, 'teams');
  assert.equal(next.teamCount, 2);
  assert.equal(next.phoneView, 'full');
  assert.equal(next.scoreInterval, 5);
  assert.deepEqual(next.night.entries.map(entry => entry.id), [entries[1].id]);
});

test('saved quizzes stay private for every role and remain attached to their entry after reorder', async () => {
  const privateQuiz = quiz('Saved family quiz');
  const localQuiz = quiz('Authored on this browser');
  const room = await roomWithPlayers(3, {customQuiz: privateQuiz});
  const current = currentNightEntry(await room.state());
  const local = cloneNightEntries(['classic'])[0];
  local.settings.customQuiz = localQuiz;
  delete local.settings.difficulty; // The setup form disables the bank-source field for an authored quiz.
  let state = await save(room, [current, local]);
  assert.equal(state.night.entries[0].quizTitle, privateQuiz.title);
  assert.equal(state.night.entries[1].quizTitle, localQuiz.title);
  state = await save(room, [...state.night.entries].reverse());
  assert.equal(state.night.entries[0].id, local.id);
  assert.equal(state.night.entries[0].quizTitle, localQuiz.title);
  assert.equal(state.night.entries[1].id, current.id);
  await advance(room);
  const waiting = (await request(room.path + '/join', undefined, {name: 'Waiting player'}, 201)).key;
  for (const key of [room.host, room.captain, room.guest, waiting]) {
    const night = (await room.state(key)).night;
    const json = JSON.stringify(night);
    for (const secret of [privateQuiz.questions[0].prompt, localQuiz.questions[0].prompt, '"customQuiz"', '"questions"', '"correct"']) assert.ok(!json.includes(secret), secret);
    assert.equal(night.entries[0].hasQuiz, true);
  }
  const other = await roomWithPlayers(3);
  const otherState = await other.state();
  await request(other.path + '/playlist', other.host, {game: otherState.game, version: otherState.night.version,
    entries: [state.night.entries[0]]}, 409, origin);
  await finishWarmup(room);
  const done = await room.state();
  await request(room.path + '/playlist/next', room.host, {game: done.game, version: done.night.version}, 204);
  const loaded = await room.state();
  assert.equal(loaded.quizTitle, localQuiz.title);
  await advance(room);
  assert.equal((await room.state()).question.prompt, localQuiz.questions[0].prompt);
});

test('current-game capture refuses a changed lobby and a saved quiz can be explicitly cleared', async () => {
  const room = await roomWithPlayers(2);
  const old = await room.state();
  const current = currentNightEntry(old);
  await request(room.path + '/configure', room.host, {...queuedSettings('classic'), difficulty: 'standard',
    game: old.game, lobbyVersion: old.lobbyVersion, seconds: 30}, 204);
  await request(room.path + '/playlist', room.host, {game: old.game, version: old.night.version, entries: [current]}, 409);
  assert.equal((await room.state()).night.queue.length, 0);
  const entry = cloneNightEntries(['classic'])[0];
  entry.settings.customQuiz = quiz('Can clear');
  delete entry.settings.difficulty;
  const saved = await save(room, [entry]);
  const cleared = {...saved.night.entries[0], clearQuiz: true,
    settings: {...saved.night.entries[0].settings, count: 5, difficulty: 'standard'}};
  const result = await save(room, [cleared]);
  assert.equal(result.night.entries[0].hasQuiz, false);
  assert.equal(result.night.entries[0].quizTitle, undefined);
});

test('current-game capture round-trips every released mode through the real validator', async () => {
  for (const mode of releasedGameIds) {
    const defaults = queuedSettings(mode);
    const count = Math.min(maximumPlayers(mode, defaults.playStyle), Math.max(2, minimumPlayers(mode), defaults.playStyle === 'teams' ? defaults.teamCount : 0));
    const room = await roomWithPlayers(count);
    let state = await room.state();
    await request(room.path + '/configure', room.host, {...queuedSettings(mode, state.theme),
      game: state.game, lobbyVersion: state.lobbyVersion}, 204);
    state = await room.state();
    const copied = currentNightEntry(state);
    const saved = await save(room, [copied]);
    assert.equal(saved.night.entries[0].mode, mode);
    assert.equal(saved.night.entries[0].settings.seconds, state.seconds, mode);
    assert.equal(saved.night.entries[0].settings.playStyle, state.playStyle, mode);
    if (mode === 'potato') assert.equal(saved.night.entries[0].settings.potatoRounds, state.total);
    if (cardTableModes.includes(mode)) {
      assert.equal(state.playStyle, 'individual');
      assert.equal(saved.night.entries[0].settings.seconds, 0);
      await advance(room);
      let playing = await room.state(room.captain);
      assert.equal(playing.phase, 'card-table');
      assert.equal(playing.cardTable.mode, mode);
      assert.equal(playing.cardTable.players.length, count);
      if (mode === 'relicriot') {
        // Relic Riot opens with its character pick; the cards are dealt when the TV or captain says so.
        assert.equal(playing.cardTable.phase, 'picking');
        assert.equal(playing.cardTable.hand.length, 0);
        const at = playing.cardTable;
        await request(room.path + '/card-table', room.captain, {game:playing.game, gameId:at.gameId, turnId:at.turnId, revision:at.revision, actionId:'deal-the-characters', type:'deal'}, 204);
        playing = await room.state(room.captain);
        assert.equal(playing.cardTable.phase, 'playing');
      }
      assert.ok(playing.cardTable.hand.length > 0);
      if (mode === 'relicriot') assert.equal(saved.night.entries[0].settings.relicBattle, 'ffa');
      assert.equal(playing.party, undefined);
      assert.equal(playing.question, undefined);
    }
  }
});

test('real configured team capacity is checked on save and launch without consuming a blocked entry', async () => {
  const crowded = await roomWithPlayers(9);
  const solo = cloneNightEntries(['board'])[0];
  solo.settings.playStyle = 'individual';
  const crowdedState = await crowded.state();
  await request(crowded.path + '/playlist', crowded.host, {game: crowdedState.game, version: crowdedState.night.version, entries: [solo]}, 409);
  assert.deepEqual((await crowded.state()).night.queue, []);
  const room = await roomWithPlayers(2);
  const teams = cloneNightEntries(['board'])[0];
  teams.settings.teamCount = 4;
  await save(room, [teams]);
  const done = await finishWarmup(room);
  await request(room.path + '/playlist/next', room.host, {game: done.game, version: done.night.version}, 409);
  const blocked = await room.state();
  assert.equal(blocked.game, done.game);
  assert.equal(blocked.night.version, done.night.version);
  assert.equal(blocked.night.entries[0].id, teams.id);
  for (const name of ['Joiner three', 'Joiner four']) await request(room.path + '/join', undefined, {name}, 201);
  await request(room.path + '/playlist/next', room.host, {game: done.game, version: done.night.version}, 204);
  const next = await room.state();
  assert.equal(next.teamCount, 4);
  assert.equal(next.playStyle, 'teams');
  assert.equal(next.playerCount, 4);
});

test('After Hours explicit Off and restored inheritance remain distinct with a night pace', async () => {
  for (const inherit of [false, true]) {
    const room = await roomWithPlayers(4);
    const entry = cloneNightEntries(['punchline'])[0];
    entry.settings.afterDark = false;
    entry.settings.phaseTimers = {write: 120, vote: 90};
    let state = await save(room, [entry], 'brisk');
    if (inherit) state = await save(room, [{...state.night.entries[0], inheritAfterHours: true}], 'brisk');
    await request(room.path + '/after-hours', room.host, {on: true, adultConfirmed: true, game: state.game}, 204);
    const done = await finishWarmup(room);
    await request(room.path + '/playlist/next', room.host, {game: done.game, version: done.night.version}, 204);
    const next = await room.state();
    assert.equal(Boolean(next.afterDark), inherit);
    assert.deepEqual(next.phaseTimers, {write: 60, vote: 30});
  }
});

test('malformed playlist settings are rejected atomically by the real settings validator', async () => {
  const room = await roomWithPlayers();
  const entry = cloneNightEntries(['classic'])[0];
  await save(room, [entry]);
  const state = await room.state();
  const invalid = [
    [{...entry, settings: {...entry.settings, count: 9}}],
    [{...entry, settings: {...entry.settings, privateRoles: {one: 'vampire'}}}],
    [{...entry, settings: {...entry.settings, phaseTimers: {secret: 60}}}],
    [{...entry, settings: {...entry.settings, customQuiz: {title: 'Missing questions'}}}],
    [{...entry, mode: 'marble', settings: {mode: 'marble'}}],
    [entry, entry],
  ];
  for (const entries of invalid) {
    await request(room.path + '/playlist', room.host, {game: state.game, version: state.night.version, entries}, 400);
    assert.deepEqual((await room.state()).night.entries, state.night.entries);
  }
  await request(room.path + '/playlist', room.host, {game: state.game, version: state.night.version, entries: [entry], pace: 'instant'}, 400);
  await request(room.path + '/playlist', room.host, {game: state.game, version: state.night.version, entries: [entry], queue: ['potato']}, 409);
  assert.equal((await room.state()).night.version, state.night.version);
});

test('sealed recovery retains queued custom quizzes privately and launches their saved settings', async t => {
  const room = await roomWithPlayers(2, {customQuiz: quiz('Survives restart')});
  const entry = currentNightEntry(await room.state());
  entry.settings.seconds = 45;
  await save(room, [entry], 'relaxed');
  const done = await finishWarmup(room);
  const kept = await request(room.path + '/keep', room.host);
  assert.ok(!kept.room.includes('Survives restart'));
  const restoredServer = await startServer();
  t.after(() => restoredServer.stop());
  await request('/restore', room.host, {room: kept.room, faces: kept.faces}, 201, restoredServer.origin);
  const recovered = await request(room.path, room.guest, undefined, 200, restoredServer.origin);
  assert.equal(recovered.night.entries[0].id, entry.id);
  assert.equal(recovered.night.entries[0].quizTitle, 'Survives restart');
  assert.ok(!JSON.stringify(recovered.night).includes('private question sentinel'));
  await request(room.path + '/playlist/next', room.host, {game: done.game, version: done.night.version}, 204, restoredServer.origin);
  const next = await request(room.path, room.host, undefined, 200, restoredServer.origin);
  assert.equal(next.quizTitle, 'Survives restart');
  assert.equal(next.seconds, 0);
  await advance(room, restoredServer.origin);
  assert.equal((await request(room.path, room.host, undefined, 200, restoredServer.origin)).question.prompt, 'Survives restart private question sentinel.');
});

test('a 30-phone party can choose and start Tumble Tray and Pinfall from the shelf', async () => {
  const {partySettings} = await import('../public/game-night.js');
  for (const mode of ['edge', 'strike']) {
    const room = await roomWithPlayers(30);
    const state = await room.state();
    await request(room.path + '/configure', room.captain, {
      ...partySettings(mode, state.theme, state.playerCount), game: state.game, lobbyVersion: state.lobbyVersion,
    }, 204);
    await advance(room);
    const playing = await room.state();
    assert.notEqual(playing.phase, 'lobby');
    assert.equal(playing.playerCount, 30);
    assert.equal(mode === 'strike' ? playing.strikeMode : playing.playStyle, mode === 'strike' ? 'storm' : 'teams');
  }
});

test('only new lineup entries adapt, including the cutovers at 9 bowlers and 13 pushers', async () => {
  const small = cloneNightEntries(['strike', 'edge'], undefined, 8);
  assert.equal(small[0].settings.strikeMode ?? 'classic', 'classic');
  assert.equal(small[1].settings.playStyle, 'individual');
  assert.equal(cloneNightEntries(['strike'], undefined, 9)[0].settings.strikeMode, 'storm');
  assert.equal(cloneNightEntries(['edge'], undefined, 12)[0].settings.playStyle, 'individual');
  assert.equal(cloneNightEntries(['edge'], undefined, 13)[0].settings.playStyle, 'teams');
  assert.deepEqual(cloneNightEntries(small, undefined, 30), small);
  assert.match(nightEntryIssue(small[0], 30), /Classic takes up to 8/);
  assert.match(nightEntryIssue(small[1], 30), /Up to 12/);
  assert.equal(nightEntryIssue('edge', 30), '');
  assert.equal(nightEntryIssue('strike', 30), '');
  const room = await roomWithPlayers(30);
  const fresh = cloneNightEntries(['strike', 'edge'], undefined, 30);
  const saved = await save(room, fresh);
  assert.equal(saved.night.entries[0].settings.strikeMode, 'storm');
  assert.equal(saved.night.entries[1].settings.playStyle, 'teams');
  const result = await request(room.path + '/playlist', room.host, {
    game: saved.game, version: saved.night.version, entries: [small[0]],
  }, 409);
  assert.match(result.error, /Classic takes up to 8/);
  assert.deepEqual((await room.state()).night.entries, saved.night.entries);
});
