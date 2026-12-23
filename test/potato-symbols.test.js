// Hot Potato, "How to pass: Find the symbol" (owner, 22 December 2026): the holder's phone names one symbol and shows
// a grid; tapping the match passes the potato, a wrong tap covers a new grid for a moment. The server deals and checks.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { advanceParty, expireParty, potatoFreezeMs, publicParty, rescuePotato, startParty, submitParty } from '../party-games.js';
import { setClockPaused, stopDeadline } from '../room-clock.js';
import { encodeRoom, decodeRoom } from '../room-handover.js';
import { defaultPotatoStyle, potatoCallsAllowed, potatoGridSize, potatoStyles } from '../public/play-controls.js';
import { tileName } from '../public/race-symbols.js';
import { partyView } from '../public/party-views.js';
import { lobbyView } from '../public/game-views.js';
import { nightSettingsSummary, queuedSettings } from '../public/night-settings.js';
import { guideForRoom, guideScenes, hasRecordedGuide } from '../public/guide-show.js';
import { practicePlan } from '../public/learning.js';
import { momentCalls } from '../public/duo-scripts.js';
import { gameViews } from '../public/view-loader.js';
await gameViews.loadAll();

const quiet = () => {};
function table(t, size = 4, more = {}) {
  const keys = Array.from({ length: size }, (_, i) => 'k' + i);
  const room = { mode: 'potato', host: 'tv', index: 0, game: 1, count: 1, potatoSeconds: 300, potatoStyle: 'symbols', seen: new Set(),
    players: new Map(keys.map((key, i) => [key, { id: 'id-' + i, name: 'Player ' + (i + 1), score: 0 }])),
    lastSeen: new Map(keys.map(key => [key, Date.now()])), liveConnections: new Map(), ...more };
  t.after(() => stopDeadline(room));
  startParty(room, quiet);
  return { room, keys };
}
const tap = (room, option, more = {}) => submitParty(room, more.key ?? room.party.holder, { game: 1, index: 0, action: 'answer', step: room.party.step, option, ...more }, quiet);
// What a player does: look for the target among the tiles on their own phone. Nothing else says where it is.
const find = room => { const { target, tiles } = publicParty(room, room.party.holder).symbols; return tiles.indexOf(target); };
const thaw = room => { room.party.frozenUntil = Date.now() - 1; };

test('questions stay the way to pass unless the host picks symbols, and a room without the field asks questions', t => {
  assert.equal(defaultPotatoStyle, 'questions');
  assert.deepEqual(potatoStyles.map(([id]) => id), ['questions', 'symbols']);
  for (const potatoStyle of [undefined, 'questions']) {
    const { room } = table(t, 3, { potatoStyle });
    const phone = publicParty(room, room.party.holder);
    assert.ok(phone.question.prompt && phone.question.options.length);
    assert.equal(phone.symbols, undefined);
    assert.equal(phone.frozenFor, undefined);
    assert.equal(submitParty(room, room.party.holder, { game: 1, index: 0, action: 'skip', step: room.party.step }, quiet)[0], 204, 'a question can still be skipped');
    assert.equal(room.party.frozenUntil, undefined, 'and is never frozen');
  }
});

test('only the holder gets the grid, with the symbol to find and never which square it is', t => {
  const { room, keys } = table(t);
  const holder = room.party.holder;
  const phone = publicParty(room, holder);
  assert.deepEqual(Object.keys(phone.symbols).sort(), ['target', 'tiles']);
  assert.equal(phone.symbols.tiles.length, 6);
  assert.equal(new Set(phone.symbols.tiles).size, 6);
  assert.equal(phone.symbols.tiles.filter(tile => tile === phone.symbols.target).length, 1);
  assert.equal(phone.question, undefined);
  assert.doesNotMatch(JSON.stringify(phone), /"correct"/);
  for (const key of ['tv', ...keys.filter(other => other !== holder)]) {
    const view = JSON.stringify(publicParty(room, key));
    assert.doesNotMatch(view, /shape:|num:|let:|"tiles"|"target"|"correct"/, key + ' learns nothing about the grid');
    assert.doesNotMatch(view, /frozenFor/);
  }
  assert.ok(phone.symbols.tiles.every(tile => tileName(tile) !== 'symbol'), 'every tile has a drawing and a name');
});

test('the match passes the potato, the grid grows with the passes, and the same symbol is never asked twice running', t => {
  assert.deepEqual([0, 3, 4, 9, 10, 40].map(potatoGridSize), [6, 6, 9, 9, 12, 12]);
  const { room } = table(t);
  let previous, step = room.party.step;
  for (let passes = 0; passes < 24; passes++) {
    const holder = room.party.holder;
    const { target, tiles } = publicParty(room, holder).symbols;
    assert.equal(tiles.length, potatoGridSize(passes));
    assert.notEqual(target, previous);
    previous = target;
    assert.deepEqual(tap(room, find(room)), [204]);
    assert.notEqual(room.party.holder, holder);
    assert.equal(room.party.passes, passes + 1);
    assert.deepEqual(room.party.last, { id: room.players.get(holder).id, result: 'pass' });
    assert.equal(room.party.step, ++step);
    assert.equal(publicParty(room, room.party.holder).frozenFor, 0, 'the next holder starts straight away');
  }
});

test('a wrong tap keeps the potato, deals a new grid and is refused again until the freeze has passed', t => {
  const { room } = table(t);
  const holder = room.party.holder;
  const before = publicParty(room, holder).symbols;
  assert.deepEqual(tap(room, (find(room) + 1) % 6), [204]);
  assert.equal(room.party.holder, holder);
  assert.equal(room.party.passes, 0);
  assert.equal(room.party.last.result, 'miss');
  const frozen = publicParty(room, holder);
  assert.notEqual(frozen.symbols.target, before.target);
  assert.ok(frozen.frozenFor > potatoFreezeMs - 200 && frozen.frozenFor <= potatoFreezeMs);
  // The right square, tapped too soon, changes nothing: not the holder, the grid or the end of the freeze.
  const until = room.party.frozenUntil;
  const [status, message] = tap(room, find(room));
  assert.equal(status, 409);
  assert.match(message, /Wait a moment/);
  assert.equal(room.party.holder, holder);
  assert.equal(room.party.frozenUntil, until);
  assert.deepEqual(publicParty(room, holder).symbols, frozen.symbols);
  thaw(room);
  assert.equal(publicParty(room, holder).frozenFor, 0);
  assert.deepEqual(tap(room, find(room)), [204]);
  assert.notEqual(room.party.holder, holder);
  assert.equal(room.party.frozenUntil, undefined);
});

test('somebody else, an old grid, a square that is not there, a skip and a paused clock are all refused', t => {
  const { room, keys } = table(t);
  const other = keys.find(key => key !== room.party.holder);
  assert.equal(tap(room, find(room), { key: other })[0], 409);
  assert.equal(tap(room, find(room), { step: room.party.step - 1 })[0], 409);
  for (const option of [-1, 6, 1.5, '0', undefined]) assert.equal(tap(room, option)[0], 400);
  assert.equal(tap(room, undefined, { action: 'skip' })[0], 400);
  setClockPaused(room, true);
  assert.equal(tap(room, find(room))[0], 409);
  setClockPaused(room, false);
  assert.deepEqual([room.party.step, room.party.passes, room.party.last], [1, 0, undefined], 'nothing above moved the game on');
  assert.deepEqual(tap(room, find(room)), [204]);
});

test('with nobody else connected the holder keeps the potato, unfrozen, and plays on', t => {
  const { room, keys } = table(t, 2);
  const holder = room.party.holder;
  room.lastSeen.set(keys.find(key => key !== holder), 0);
  assert.deepEqual(tap(room, find(room)), [204]);
  assert.equal(room.party.holder, holder);
  assert.equal(room.party.last.result, 'alone');
  assert.equal(publicParty(room, holder).frozenFor, 0);
});

test('covering for a holder who has gone gives someone else a fresh grid with no freeze', t => {
  const { room } = table(t, 3);
  const gone = room.party.holder;
  tap(room, (find(room) + 1) % 6);
  const grid = publicParty(room, gone).symbols;
  room.lastSeen.set(gone, 0);
  assert.equal(publicParty(room, 'tv').canRescue, true);
  assert.deepEqual(rescuePotato(room, quiet), [204]);
  const next = publicParty(room, room.party.holder);
  assert.notEqual(room.party.holder, gone);
  assert.notEqual(next.symbols.target, grid.target);
  assert.equal(next.frozenFor, 0);
  assert.equal(publicParty(room, gone).symbols, undefined);
});

test('each potato starts small again and counts one catch, and untimed practice never counts one', t => {
  const { room } = table(t, 3, { count: 3 });
  for (let i = 0; i < 5; i++) tap(room, find(room));
  assert.equal(publicParty(room, room.party.holder).symbols.tiles.length, 9);
  room.ends = Date.now() - 1;
  expireParty(room, quiet);
  assert.equal(room.phase, 'potato-break');
  assert.equal(publicParty(room, room.party.holder).symbols, undefined, 'the grid goes with the potato');
  assert.equal(tap(room, 0)[0], 409);
  advanceParty(room, quiet);
  assert.equal(publicParty(room, room.party.holder).symbols.tiles.length, 6);
  assert.equal([...room.party.catches.values()].reduce((sum, n) => sum + n, 0), 1);

  const practice = table(t, 3, { potatoSeconds: 0 }).room;
  assert.equal(practice.ends, 0);
  assert.deepEqual(tap(practice, find(practice)), [204]);
  advanceParty(practice, quiet);
  assert.equal(practice.phase, 'finished');
  assert.equal(practice.party.catches.size, 0);
});

test('a room handed to a new server keeps the grid, the freeze and the way to pass', t => {
  const { room } = table(t);
  for (let i = 0; i < 4; i++) tap(room, find(room));
  tap(room, (find(room) + 1) % 9);
  const holder = room.party.holder, before = publicParty(room, holder);
  const sealed = encodeRoom(room), back = decodeRoom(sealed.data, sealed.images);
  t.after(() => stopDeadline(back));
  back.liveConnections = new Map();
  back.lastSeen = new Map([...back.players.keys()].map(key => [key, Date.now()]));
  assert.equal(back.potatoStyle, 'symbols');
  assert.equal(back.party.holder, holder);
  assert.deepEqual(publicParty(back, holder).symbols, before.symbols);
  assert.ok(publicParty(back, holder).frozenFor > 0);
  assert.equal(tap(back, find(back))[0], 409);
  thaw(back);
  assert.deepEqual(tap(back, find(back)), [204]);
});

// ---- What each screen shows ----
const escape = value => String(value).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
const avatarView = seat => `<span class="player-avatar">${escape(seat.name[0])}</span>`;
const plain = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const screen = (room, key) => partyView({ mode: 'potato', phase: room.phase, index: room.index, total: room.count, potatoSeconds: room.potatoSeconds, potatoStyle: room.potatoStyle, night: { queue: [] },
  player: key === 'tv' ? undefined : { id: room.players.get(key).id }, party: publicParty(room, key) }, { host: key === 'tv', canControl: key === 'tv', escape, reply: '', icons: () => '', avatarView });

test('the holder\'s phone names the symbol and gives every square a name; the other screens show no grid', t => {
  const { room, keys } = table(t);
  const holder = room.party.holder, { target, tiles } = publicParty(room, holder).symbols;
  const phone = screen(room, holder);
  assert.ok(phone.includes(`aria-label="Find the ${tileName(target)}"`));
  assert.deepEqual([...phone.matchAll(/<button[^>]*class="potato-tile"[^>]*data-option="(\d+)"[^>]*aria-label="([^"]+)"/g)].map(match => match[2]), tiles.map(tileName));
  assert.doesNotMatch(phone, /potato-skip|Skip question|disabled|data-frozen/);
  for (const key of ['tv', ...keys.filter(other => other !== holder)]) assert.doesNotMatch(screen(room, key), /potato-tile|potato-find|race-symbol/);
  assert.match(plain(screen(room, keys.find(key => key !== holder))), /Your symbols appear here when the potato reaches you/);

  tap(room, (find(room) + 1) % 6);
  const frozen = screen(room, holder);
  assert.match(frozen, /data-frozen/);
  assert.equal(frozen.match(/class="potato-tile"[^>]* disabled/g).length, 6);
  assert.match(plain(frozen), /Wrong symbol! You still have the potato\./);
  assert.doesNotMatch(plain(frozen), /Incorrect|question/i);
  thaw(room);
  assert.doesNotMatch(screen(room, holder), /data-frozen|disabled|Wrong symbol/);
  tap(room, find(room));
  assert.match(plain(screen(room, holder)), /Got it! You passed the potato\./);
});

test('the lobby, playlist, guide and spoken calls describe the version being played', () => {
  const lobby = (potatoStyle, host = true, page = host ? 'more' : 'how') => lobbyView({ code: '123456', game: 1, mode: 'potato', potatoStyle, total: 3, potatoSeconds: 300, seconds: 0, connected: 4, playerCount: 4, readyCount: 0, isCaptain: true,
    playStyle: 'individual', teamCount: 2, format: 'choice', questionDifficulty: 'mixed', players: [], teamPreview: [], player: { name: 'Ada', ready: false }, captainName: 'Ada', joinUrl: 'https://example.test/?join=123456', qr: '' },
  { host, page, escape, icons: () => '', modeName: () => 'Hot Potato' });
  assert.match(lobby('symbols'), /Find the symbol to pass it · 3 potatoes · 5 minutes each · fewest catches wins/);
  for (const host of [true, false]) assert.doesNotMatch(lobby('symbols', host), /levels 1–6|Facts checked|Question bank updated|receives questions/);
  assert.match(lobby('symbols', false), /names a symbol above a grid of symbols/);
  for (const style of ['questions', undefined]) {
    assert.match(lobby(style), /levels 1–6/);
    assert.match(lobby(style), /Facts checked/);
    assert.doesNotMatch(lobby(style), /Find the symbol to pass it/);
  }
  const summary = settings => nightSettingsSummary({ mode: 'potato', settings });
  assert.match(summary({ potatoStyle: 'symbols', potatoRounds: 3 }), /3 potatoes · 5 minutes each · Find the symbol/);
  assert.doesNotMatch(summary({ potatoStyle: 'symbols' }), /difficulty/);
  assert.doesNotMatch(summary({}), /Find the symbol/);
  assert.match(summary({}), /Mixed difficulty/);
  assert.equal(queuedSettings('potato').potatoStyle, undefined, 'a new playlist entry asks questions');

  const guide = guideForRoom({ mode: 'potato', playerCount: 4, connected: 4, potatoStyle: 'symbols' });
  assert.ok(guide.illustrated, 'written rules, not the recorded question guide');
  assert.equal(hasRecordedGuide(guide.recordingKey, guide.script), false);
  assert.match(guide.script.map(([, text]) => text).join(' '), /names a symbol.*Tap the match.*wrong tap freezes/);
  assert.ok(guide.script.every(([, , scene]) => guideScenes.includes(scene)));
  assert.equal(guideForRoom({ mode: 'potato', playerCount: 4, connected: 4, potatoStyle: 'questions' }).recordingKey, 'guide-potato');
  assert.equal(practicePlan({ mode: 'potato', potatoStyle: 'symbols' }), undefined, 'the practice round is a question');
  assert.equal(practicePlan({ mode: 'potato', potatoStyle: 'questions' }).demo, true);

  for (const [kind, lines] of Object.entries(momentCalls.potato)) {
    const allowed = potatoCallsAllowed(lines, 'symbols');
    assert.ok(allowed.some(Boolean), kind + ' still has a line to say');
    lines.forEach((line, i) => assert.equal(allowed[i], !/answer/i.test(JSON.stringify(line)), JSON.stringify(line)));
    assert.ok(potatoCallsAllowed(lines, 'questions').every(Boolean));
  }
});

test('every spoken call on the TV goes through that check, whichever moment asked for it', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const say = app.slice(app.indexOf('function sayReaction('), app.indexOf('function hostReaction('));
  const run = (potatoStyle, variants, allowed, voicesOn = true) => {
    const heard = [];
    const context = vm.createContext({ voicesOn, soundEnabled: true, narrationPlaying: () => false, reactionTurn: {}, state: { potatoStyle }, potatoCallsAllowed, playScript: (key, take) => heard.push(take[0][1]) });
    vm.runInContext(say, context);
    for (let i = 0; i < 4; i++) context.sayReaction('react-test', variants, allowed ? { allowed } : {});
    return heard;
  };
  const lines = [['max', 'Answer fast!'], ['max', 'It is getting hot.'], ['max', 'Tick tock.']];
  assert.deepEqual(run('symbols', lines), ['It is getting hot.', 'Tick tock.', 'It is getting hot.', 'Tick tock.']);
  assert.deepEqual(run('questions', lines), ['Answer fast!', 'It is getting hot.', 'Tick tock.', 'Answer fast!']);
  assert.deepEqual(run(undefined, lines, [true, false, true]), ['Answer fast!', 'Tick tock.', 'Answer fast!', 'Tick tock.']);
  assert.deepEqual(run('symbols', lines.slice(0, 1)), [], 'nothing left to say is silence, not a loop');
  assert.deepEqual(run('questions', lines, undefined, false), [], 'and with the voices off (voices.js) nothing is said at all');
});
