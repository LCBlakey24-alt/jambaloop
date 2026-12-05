// Connection reliability for the card tables (1 December 2026): Bank, Relic Riot and Colour Circuit.
// A phone that sleeps and returns before or after the presence grace, a turn player who leaves for good,
// a reload, a late joiner, the TV going away, late and repeated presses, and a sealed-copy restart
// mid-turn. Every check runs against the real server and the real engines; no rule is changed.
// The record is docs/CONNECTION_RELIABILITY_2026-12-01_ROOMS.md.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { get } from 'node:http';
import { setTimeout as pause } from 'node:timers/promises';
import { test } from 'node:test';
import { openKept, sealingKey } from '../room-handover.js';
import { reconnectWindow } from '../room-presence.js';

// A key for these tests only. The live key is never read or printed.
const secret = 'reliability-cards-test-seal-key-2026';
const sealKey = sealingKey(secret);
const tables = ['bank', 'relicriot', 'colourcircuit'];
// The extra reconnect time everyone is given after a restart (restoreGraceMs in server.js).
const restoreGrace = 30_000;

async function startServer(t) {
  const child = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, PORT: '0', PUBLIC_URL: '', ROOM_SEAL_KEY: secret, ROOM_HANDOVER_URL: '', RENDER_EXTERNAL_URL: '',
      RENDER_GIT_COMMIT: '', ROOMS_PER_MINUTE: '5000', JOINS_PER_ROOM_PER_MINUTE: '5000' },
    stdio: ['ignore', 'pipe', 'pipe'] });
  let errors = '';
  child.stderr.on('data', chunk => { errors += String(chunk); });
  const [line] = await Promise.race([once(child.stdout, 'data'),
    once(child, 'exit').then(([status]) => { throw new Error('server exited ' + status + ': ' + errors); })]);
  child.stdout.resume();
  const origin = String(line).match(/http:\/\/localhost:\d+/)[0];
  let stopping;
  const stop = () => stopping ??= (async () => {
    if (child.exitCode !== null || child.signalCode) return;
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  })();
  t.after(stop);
  const call = async (path, key, body) => {
    const response = await fetch(origin + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
      headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(10000) });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : undefined };
  };
  const ok = async (path, key, body, status = body === undefined ? 200 : 204) => {
    const result = await call(path, key, body);
    assert.equal(result.status, status, path + ': ' + JSON.stringify(result.body));
    return result.body;
  };
  return { origin, call, ok, stop };
}

function openLive(t, server, code, key) {
  const lines = [];
  const request = get(server.origin + '/api/rooms/' + code + '/live', { headers: { 'x-game-key': key } });
  request.on('error', () => {});
  t.after(() => request.destroy());
  const ready = once(request, 'response').then(([response]) => {
    response.setEncoding('utf8');
    let buffer = '';
    response.on('data', chunk => {
      buffer += chunk;
      let newline;
      while ((newline = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (line) lines.push(JSON.parse(line));
      }
    });
    response.on('error', () => {});
    return response.statusCode;
  });
  return { lines, ready, close: () => request.destroy() };
}

async function until(check, what, timeout = 8000) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) assert.fail('Timed out waiting for ' + what);
    await pause(50);
  }
}

const tableOf = state => state.bank ?? state.cardTable;
const names = ['Alex', 'Sam', 'Robin', 'Kit'];

/** A started table. `ids` maps each phone key to its public player id, read once so a phone can then go quiet. */
async function startTable(server, mode, players = 3) {
  const { code, host } = await server.ok('', undefined, { mode, category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual' }, 201);
  const path = '/' + code;
  const keys = [];
  for (const name of names.slice(0, players)) keys.push((await server.ok(path + '/join', undefined, { name }, 201)).key);
  const ids = new Map();
  for (const key of keys) ids.set((await server.ok(path, key)).player.id, key);
  const lobby = await server.ok(path, host);
  await server.ok(path + '/advance', keys[0], { game: lobby.game, phase: 'lobby', index: 0, lobbyVersion: lobby.lobbyVersion });
  if (mode === 'relicriot') {
    // Relic Riot opens with its character pick (covered in card-table-http.test.js); here the TV deals at once.
    const pick = (await server.ok(path, host)).cardTable;
    await server.ok(path + '/card-table', host, { game: lobby.game, gameId: pick.gameId, turnId: pick.turnId, revision: pick.revision, actionId: 'reliability-deal', type: 'deal' });
  }
  const room = { mode, code, path, host, keys, ids, captain: keys[0], server };
  room.view = (key = host) => room.server.ok(path, key);
  room.activeKey = async () => ids.get(tableOf(await room.view()).currentPlayerId);
  return room;
}

let sequence = 0;
const tokens = state => {
  const table = tableOf(state);
  return { game: state.game, gameId: table.gameId, turnId: table.turnId, revision: table.revision, actionId: 'reliability-' + (++sequence) };
};

/** One legal move for the phone whose own view this is. */
function move(state) {
  if (state.bank) {
    const bank = state.bank;
    if (bank.availableActions.includes('bank')) return { ...tokens(state), type: 'bank' };
    if (bank.currentCard.suit === 'joker') return { ...tokens(state), type: 'replace' };
    if (bank.phase === 'opening') return { ...tokens(state), type: 'keep' };
    return { ...tokens(state), type: 'predict', direction: bank.currentCard.rank <= 7 ? 'higher' : 'lower' };
  }
  const table = state.cardTable;
  const legal = new Set(table.legalCardIds);
  const card = table.hand.find(entry => legal.has(entry.id));
  if (!card) return { ...tokens(state), type: table.canKeep ? 'keep' : table.canEnd ? 'end' : 'draw' };
  return { ...tokens(state), type: 'play', cardId: card.id,
    ...(card.requiresTarget ? { targetId: table.targetIds[0] } : {}),
    ...(['wild', 'draw4'].includes(card.kind) ? { colour: 'teal' } : {}) };
}

const actionPath = room => room.path + (room.mode === 'bank' ? '/bank' : '/card-table');
const passPath = room => room.path + (room.mode === 'bank' ? '/bank-pass' : '/card-table-pass');
const pass = async (room, key = room.host) => room.server.call(passPath(room), key, { ...tokens(await room.view()), type: 'pass', confirm: true });

/** Bank shows each turn's result until the TV or captain moves on; the other tables go straight to the next player. */
async function moveOnFromResult(room, key = room.host) {
  const state = await room.view();
  if (state.phase !== 'bank-result') return;
  await room.server.ok(room.path + '/advance', key, { game: state.game, phase: state.phase, index: state.index });
}

/** Phones that are present play until it is `stopAt`'s turn (or the game ends). Returns the turns they took. */
async function playUntilTurnOf(room, stopAt, limit = 400) {
  let turns = 0;
  for (let step = 0; step < limit; step++) {
    await moveOnFromResult(room);
    const state = await room.view();
    if (state.phase === 'finished') return turns;
    const active = room.ids.get(tableOf(state).currentPlayerId);
    if (active === stopAt) return turns;
    const own = await room.view(active);
    const before = tableOf(own).turnId;
    await room.server.ok(actionPath(room), active, move(own));
    const after = await room.view();
    if (after.phase === 'bank-result' || after.phase === 'finished' || tableOf(after).turnId !== before) turns++;
  }
  assert.fail(room.mode + ': the table did not come round to the next player');
}

/** Nothing private: no session key, no draw pile or receipts, and only the viewer's own hand. */
function assertPrivate(room, state, ownerKey) {
  const text = JSON.stringify(state);
  for (const key of [room.host, ...room.keys]) assert.ok(!text.includes(key), room.mode + ': a session key is never in a view');
  const table = tableOf(state);
  if (!table) return;
  for (const hidden of ['deck', 'cursor', 'discard', 'receipts', 'activeIndex']) assert.equal(table[hidden], undefined, room.mode + ': ' + hidden + ' stays on the server');
  assert.ok(table.players.every(player => !('hand' in player) && !('deck' in player)), room.mode + ': no hand in the public seats');
  if (room.mode !== 'bank' && !ownerKey) assert.equal(table.hand?.length ?? 0, 0, room.mode + ': the TV holds no hand');
}

test('a turn player whose phone sleeps: nothing is lost before the grace, and only the TV can end the turn after it', { timeout: 120_000 }, async t => {
  const server = await startServer(t);
  // Two tables of each game: in one the turn player comes back, in the other they have left for good.
  const rooms = [];
  for (const mode of tables) for (const fate of ['returns', 'gone']) rooms.push({ fate, ...(await startTable(server, mode, 3)) });
  for (const room of rooms) {
    room.view = (key = room.host) => server.ok(room.path, key);
    room.away = await room.activeKey();
    room.own = await room.view(room.away);          // The away phone's last screen, before it goes quiet.
    room.oldMove = move(room.own);
    room.start = tableOf(await room.view());
    room.tv = openLive(t, server, room.code, room.host);
    assert.equal(await room.tv.ready, 200);
  }
  const quietSince = Date.now();

  // Before the grace: the turn is untouched and cannot be passed, by anyone.
  await pause(6000);
  for (const room of rooms) {
    const state = await room.view();
    const table = tableOf(state);
    assert.equal(table.canPass, false, room.mode + ': no pass during the grace');
    assert.equal(table.activeConnected, true);
    assert.equal(table.revision, room.start.revision, room.mode + ': a quiet phone costs nothing');
    assert.equal((await pass(room)).status, 409, room.mode + ': the TV cannot pass a turn inside the grace');
  }

  // After the grace: the TV is offered the pass (and told on its live stream, without asking).
  await pause(Math.max(0, quietSince + reconnectWindow + 400 - Date.now()));
  for (const room of rooms) {
    const state = await room.view();
    const table = tableOf(state);
    assert.equal(table.activeConnected, false, room.mode);
    assert.equal(table.canPass, true, room.mode + ': the TV may now end the turn');
    assert.ok(table.passWarning, room.mode + ': the TV is told what passing costs');
    assert.equal(table.revision, room.start.revision, room.mode + ': going away alone changes nothing');
    assert.equal(table.currentPlayerId, room.start.currentPlayerId);
    await until(() => room.tv.lines.some(line => tableOf(line)?.canPass === true), room.mode + ': the TV stream to offer the pass', 5000);
    // Nobody else can end it: not the captain, not another phone.
    for (const key of room.keys.filter(key => key !== room.away)) {
      assert.equal((await pass(room, key)).status, 403, room.mode + ': only the TV passes a disconnected turn');
      assert.equal(tableOf(await room.view(key)).canPass, false);
    }
  }

  for (const room of rooms.filter(room => room.fate === 'returns')) {
    // The phone wakes up after the grace, before the TV has done anything: same seat, same turn, same cards.
    const back = await room.view(room.away);
    assert.equal(back.player.id, room.own.player.id, room.mode);
    assert.deepEqual(tableOf(back), { ...tableOf(room.own), activeConnected: true }, room.mode + ': the returning phone sees exactly its own turn');
    assertPrivate(room, back, room.away);
    const state = await room.view();
    assert.equal(tableOf(state).canPass, false, room.mode + ': a returned player cannot be passed');
    assert.equal((await pass(room)).status, 409, room.mode);
    await server.ok(actionPath(room), room.away, room.oldMove);
    assert.equal(tableOf(await room.view()).revision, room.start.revision + 1, room.mode + ': the move they were about to make still works');
  }

  for (const room of rooms.filter(room => room.fate === 'gone')) {
    // The TV ends the turn. A second press of the same button changes nothing more.
    const request = { ...tokens(await room.view()), type: 'pass', confirm: true };
    assert.equal((await server.call(passPath(room), room.host, { ...request, confirm: false })).status, 400, room.mode + ': the TV must confirm');
    await server.ok(passPath(room), room.host, request);
    const passed = await room.view();
    await server.ok(passPath(room), room.host, request);
    assert.equal(tableOf(await room.view()).revision, tableOf(passed).revision, room.mode + ': a double press passes once');
    if (room.mode === 'bank') {
      assert.equal(passed.phase, 'bank-result');
      assert.equal(passed.bank.latestEvent.reason, 'disconnected');
      // The captain may move a finished turn on, as for any other result.
      const captain = room.captain === room.away ? room.host : room.captain;
      await moveOnFromResult(room, captain);
    }
    const next = await room.view();
    assert.notEqual(tableOf(next).currentPlayerId, room.start.currentPlayerId, room.mode + ': the turn moved to the next player');
    assert.equal(tableOf(next).activeConnected, true);
    // The others keep playing. When the table comes round to the absent player the TV is offered the
    // pass at once (no second wait), so the game is never stuck while the TV is there.
    for (let lap = 0; lap < 2; lap++) {
      const turns = await playUntilTurnOf(room, room.away);
      const state = await room.view();
      if (state.phase === 'finished') break;
      assert.ok(turns >= 1, room.mode + ': the present players had their turns');
      assert.equal(tableOf(state).canPass, true, room.mode + ': the absent player can be passed again straight away');
      assert.equal((await pass(room)).status, 204, room.mode);
    }
    // Much later the absent phone wakes up showing its old turn and presses the old button.
    await moveOnFromResult(room);
    const before = await room.view();
    assert.equal((await server.call(actionPath(room), room.away, room.oldMove)).status, 409, room.mode + ': a play from a turn that has passed is refused');
    assert.equal(tableOf(await room.view()).revision, tableOf(before).revision, room.mode + ': and changes nothing');
    const back = await room.view(room.away);
    assert.equal(back.player.id, room.own.player.id, room.mode + ': they still have their seat');
    assert.equal(back.phase, before.phase);
    if (room.mode !== 'bank' && back.phase !== 'finished') assert.ok(back.cardTable.hand.length > 0, room.mode + ': and their own hand');
    assertPrivate(room, back, room.away);
  }
});

for (const mode of tables) {
  test(`${mode}: reloads, a late joiner and a TV that goes away mid-turn`, async t => {
    const server = await startServer(t);
    const room = await startTable(server, mode, 3);
    const tv = openLive(t, server, room.code, room.host);
    assert.equal(await tv.ready, 200);
    const active = await room.activeKey();
    const waitingPlayer = room.keys.find(key => key !== active);
    // A reload is just asking again: twice gives the same screen, with the phone's own cards and nobody else's.
    for (const key of room.keys) {
      const first = await room.view(key), second = await room.view(key);
      assert.deepEqual(tableOf(second), tableOf(first), mode + ': a reload shows the same turn');
      assertPrivate(room, first, key);
      const own = tableOf(first);
      if (mode === 'bank') assert.equal(own.availableActions.length > 0, key === active, mode + ': only the turn player has buttons');
      else {
        assert.ok(own.hand.length > 0, mode + ': a reload brings back the hand');
        assert.equal(own.legalCardIds.length > 0 || own.canDraw === true, key === active, mode + ': only the turn player can act');
        for (const other of room.keys.filter(other => other !== key)) {
          const theirs = tableOf(await room.view(other)).hand.map(card => card.id);
          // Relic Riot heroes each hold their own named cards; Colour Circuit shares one pack.
          assert.ok(theirs.every(id => !own.hand.some(card => card.id === id)), mode + ': no card is in two hands');
        }
      }
    }
    assertPrivate(room, await room.view());
    // A late joiner waits for the next game and is shown none of this one.
    const late = await server.call(room.path + '/join', undefined, { name: 'Late Lee' });
    {
      assert.equal(late.status, 201);
      const waiting = await server.ok(room.path, late.body.key);
      assert.equal(waiting.phase, 'waiting');
      assert.equal(waiting.bank, undefined);
      assert.equal(waiting.cardTable, undefined);
      assert.equal((await server.call(actionPath(room), late.body.key, move(await room.view(active)))).status, 403);
    }
    // A phone that is not on turn presses a button from an old screen, twice.
    const offTurn = { ...move(await room.view(active)) };
    for (let press = 0; press < 2; press++) assert.equal((await server.call(actionPath(room), waitingPlayer, offTurn)).status, 403, mode);
    // The TV goes away for good while everyone is connected: play carries on from the phones.
    tv.close();
    const before = tableOf(await room.view(active));
    const first = move(await room.view(active));
    const both = await Promise.all([server.call(actionPath(room), active, first), server.call(actionPath(room), active, { ...first, actionId: first.actionId + '-double' })]);
    assert.deepEqual(both.map(result => result.status).sort(), [204, 409], mode + ': a double tap plays one card');
    assert.equal(tableOf(await room.view(active)).revision, before.revision + 1);
    assert.equal((await server.call(actionPath(room), active, first)).status, 204, mode + ': a repeat of the accepted request is acknowledged');
    assert.equal(tableOf(await room.view(active)).revision, before.revision + 1, mode + ': and does nothing more');
    // The TV comes back (a refresh): it is sent the table as it is now, with no hand and no draw pile.
    const again = openLive(t, server, room.code, room.host);
    assert.equal(await again.ready, 200);
    await until(() => again.lines.length > 0, 'the refreshed TV to be sent the table');
    assert.equal(tableOf(again.lines[0]).revision, before.revision + 1);
    assertPrivate(room, again.lines[0]);
    // Just after the TV has gone (inside its own reconnect grace) the captain still cannot end another player's turn;
    // only once the TV has been gone past the grace may the captain cover the pass (test/stuck-rooms-cover.test.js).
    again.close();
    assert.equal((await pass(room, room.captain)).status, 403, mode + ': the pass stays with the TV');
  });
}

test('a restart mid-turn: every seat, hand and private pile comes back, an absent player keeps the restart grace, then the TV can pass', { timeout: 150_000 }, async t => {
  const first = await startServer(t);
  const rooms = [];
  for (const mode of tables) rooms.push(await startTable(first, mode, 3));
  for (const room of rooms) {
    // One move, so the copy holds an action receipt as well as hands and piles. Bank is left on a result.
    let active = await room.activeKey();
    room.firstMove = move(await room.view(active));
    await first.ok(actionPath(room), active, room.firstMove);
    room.firstPlayer = active;
    if (room.mode === 'bank') {
      for (let step = 0; step < 60 && (await room.view()).phase === 'bank-turn'; step++) {
        active = await room.activeKey();
        await first.ok(actionPath(room), active, move(await room.view(active)));
      }
      assert.equal((await room.view()).phase, 'bank-result', 'Bank is waiting on its result step');
    }
    room.before = new Map();
    for (const key of [room.host, ...room.keys]) room.before.set(key, await room.view(key));
    room.copy = await first.ok(room.path + '/keep', room.host);
    const sealedText = room.copy.room;
    const held = openKept(sealKey, room.copy.room, room.copy.faces).room;
    const privateTable = held.bank ?? held.cardTable;
    assert.ok(privateTable.receipts.length > 0, room.mode + ': the copy holds the receipts');
    assert.ok(!sealedText.includes(privateTable.gameId), room.mode + ': the TV cannot read its copy');
    room.privateBefore = privateTable;
  }
  await first.stop();
  const second = await startServer(t);
  for (const room of rooms) {
    room.server = second;
    assert.equal((await second.call(room.path, room.keys[0])).status, 503, room.mode + ': phones are told to wait');
    assert.equal((await second.call('/restore', room.keys[0], { room: room.copy.room, faces: room.copy.faces })).status, 403);
    await second.ok('/restore', room.host, { room: room.copy.room, faces: room.copy.faces }, 201);
  }
  const restoredAt = Date.now();
  for (const room of rooms) {
    // Only the TV and the two phones that come back ask; the turn player's phone never returns.
    const state = await room.view();
    room.away = room.mode === 'bank' ? undefined : room.ids.get(tableOf(state).currentPlayerId);
    for (const key of [room.host, ...room.keys].filter(key => key !== room.away)) {
      const after = await room.view(key);
      assert.equal(after.phase, room.before.get(key).phase, room.mode + ': the same step');
      assert.deepEqual(tableOf(after), tableOf(room.before.get(key)), room.mode + ': the same table, hand and buttons');
      assert.equal(after.player?.id, room.before.get(key).player?.id);
      assertPrivate(room, after, key === room.host ? undefined : key);
    }
    // The accepted move, sent again by a phone that never saw the reply, is acknowledged and does nothing.
    if (room.firstPlayer !== room.away) {
      await second.ok(actionPath(room), room.firstPlayer, room.firstMove);
      assert.equal(tableOf(await room.view()).revision, tableOf(room.before.get(room.host)).revision, room.mode + ': a retry after the restart changes nothing');
    }
    const again = await second.ok(room.path + '/keep', room.host);
    const held = openKept(sealKey, again.room, again.faces).room;
    assert.deepEqual(held.bank ?? held.cardTable, room.privateBefore, room.mode + ': the private piles and receipts are exactly as they were');
    assert.equal((await second.call(room.path + '/keep', room.keys[0])).status, 404, room.mode + ': still only the TV holds the copy');
  }
  // Bank: the result step moves on from an old phone key and the next turn is dealt from a fresh private deck.
  const bank = rooms.find(room => room.mode === 'bank');
  await moveOnFromResult(bank, bank.captain);
  const turn = await bank.view();
  assert.equal(turn.phase, 'bank-turn');
  assert.equal(turn.bank.turnNumber, tableOf(bank.before.get(bank.host)).turnNumber + 1);
  assertPrivate(bank, turn);
  bank.away = bank.ids.get(turn.bank.currentPlayerId);
  bank.passFrom = turn;

  // Straight after a restart nobody is counted as gone, so no turn can be passed yet.
  for (const room of rooms) {
    const state = await room.view();
    assert.equal(tableOf(state).canPass, false, room.mode + ': everyone has the restart grace');
    assert.equal((await pass(room)).status, 409, room.mode);
    for (const key of room.keys.filter(key => key !== room.away)) await room.view(key);
  }
  // Once the restart grace and the usual grace have both run out, the absent player can be passed.
  await pause(Math.max(0, restoredAt + restoreGrace + reconnectWindow + 500 - Date.now()));
  for (const room of rooms) {
    const state = await room.view();
    const table = tableOf(state);
    assert.equal(table.currentPlayerId, [...room.ids].find(([, key]) => key === room.away)[0], room.mode + ': still the absent player’s turn');
    assert.equal(table.canPass, true, room.mode + ': the grace ends after a restart too');
    assert.equal((await pass(room, room.captain === room.away ? room.keys[1] : room.captain)).status, 403, room.mode);
    assert.equal((await pass(room)).status, 204, room.mode + ': the TV passes the turn on the new server');
    await moveOnFromResult(room);
    const next = await room.view();
    assert.notEqual(tableOf(next).currentPlayerId, table.currentPlayerId, room.mode + ': play moves on');
    assertPrivate(room, next);
    const active = room.ids.get(tableOf(next).currentPlayerId);
    await second.ok(actionPath(room), active, move(await room.view(active)));
  }
});
