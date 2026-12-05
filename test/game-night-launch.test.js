// Exercise the same settings and room endpoints used by the TV and the captain.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { releasedGameIds } from '../released-games.js';
import { partySettings } from '../public/game-night.js';
import { cardTableModes, minimumPlayers, maximumPlayers } from '../public/game-config.js';

let server;
let origin;
before(async () => {
  server = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: '0', PUBLIC_URL: '', ROOMS_PER_MINUTE: '5000', MAX_ROOMS: '5000', JOINS_PER_ROOM_PER_MINUTE: '5000' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const [output] = await once(server.stdout, 'data');
  origin = String(output).match(/http:\/\/localhost:\d+/)[0];
});
after(() => server?.kill());

async function request(path, key, body, expected = 200) {
  const response = await fetch(origin + '/api/rooms' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...(key && { 'x-game-key': key }) },
    body: JSON.stringify(body),
  });
  const data = response.status === 204 ? undefined : await response.json();
  assert.equal(response.status, expected, path + ' ' + JSON.stringify(data));
  return data;
}

// A catalogue can contain both small tables and larger groups: no single
// roster size is eligible for every game (Relic Riot 2–4, Bloodmoon 5–16).
const rosterSize = mode => {
  const settings = partySettings(mode);
  return Math.min(maximumPlayers(mode, settings.playStyle), Math.max(2, minimumPlayers(mode), settings.playStyle === 'teams' ? settings.teamCount : 0));
};
async function createRoom(settings, playerCount = 5) {
  const room = await request('', undefined, { mode: 'classic', category: 'mixed', count: 5, seconds: 0, ...settings }, 201);
  const path = '/' + room.code;
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0xff, 0xd9]);
  const captain = await request(path + '/join', undefined, { name: 'Morgan', avatar: 'data:image/jpeg;base64,' + jpeg.toString('base64') }, 201);
  const guests = await Promise.all(['Jo', 'Val', 'Sam', 'Kit'].slice(0, playerCount - 1).map(name =>
    request(path + '/join', undefined, { name }, 201)));
  return { ...room, path, captain: captain.key, guest: guests[0].key, jpeg, playerCount,
    state: (key = room.host) => request(path, key) };
}

function advance(room, key, snapshot) {
  const { game, phase, index, lobbyVersion } = snapshot;
  return request(room.path + '/advance', key, { game, phase, index, lobbyVersion }, 204);
}

for (const controller of ['host', 'captain']) {
  test(controller + ' can browse and select every released game from the party carousel', async t => {
    for (const mode of releasedGameIds) {
      await t.test(mode, async () => {
        const room = await createRoom({ picker: true }, rosterSize(mode));
        const { game } = await room.state();
        const key = room[controller];
        await request(room.path + '/browse', key, { open: true, skipIntro: true, game }, 204);
        await request(room.path + '/browse', key, { game, mode }, 204);
        const browsing = await room.state(room.guest);
        assert.equal(browsing.picker.mode, mode);
        await request(room.path + '/configure', key, {
          ...partySettings(mode, browsing.theme), game, lobbyVersion: browsing.lobbyVersion,
        }, 204);
        const selected = await room.state(room.guest);
        assert.equal(selected.mode, mode);
        assert.equal(selected.picker, undefined);
        assert.equal(selected.phase, 'lobby');
        assert.equal(selected.playerCount, room.playerCount);
      });
    }
  });
}

const oneQuestion = { title: 'Game night warm-up', questions: [
  { type: 'boolean', prompt: 'A triangle has three sides.', correct: 0 },
] };

for (const [index, mode] of releasedGameIds.entries()) {
  test('a finished game hands off to a playable ' + mode + ' without losing phones or standings', async () => {
    const room = await createRoom({ customQuiz: oneQuestion }, rosterSize(mode));
    const lobby = await room.state();
    const key = index % 2 ? room.captain : room.host;
    const later = mode === 'classic' ? 'wheel' : 'classic';
    await request(room.path + '/playlist', key, {
      queue: [mode, later], version: lobby.night.version, game: lobby.game,
    }, 204);
    await advance(room, key, lobby);
    const question = await room.state();
    await request(room.path + '/answer', room.captain, { game: question.game, index: question.index, option: 0 }, 204);
    await advance(room, key, question);
    await advance(room, key, await room.state());
    const finished = await room.state();
    assert.equal(finished.phase, 'finished');
    assert.equal(finished.night.standings.length, room.playerCount);
    assert.equal(finished.night.standings[0].name, 'Morgan');
    assert.equal(finished.night.standings[0].stars, 3);
    assert.equal(finished.night.standings[0].wins, 1);

    const handoff = { game: finished.game, version: finished.night.version };
    await request(room.path + '/playlist/next', room.guest, handoff, 403);
    await request(room.path + '/playlist/next', key, handoff, 204);
    await request(room.path + '/playlist/next', key, handoff, 204); // a double press is ignored
    const next = await room.state();
    assert.equal(next.mode, mode);
    assert.equal(next.game, finished.game + 1);
    assert.equal(next.phase, 'lobby');
    assert.equal(next.captainId, lobby.captainId);
    assert.deepEqual(next.roster, lobby.roster);
    assert.deepEqual(next.night.queue, [later]);
    assert.equal(next.night.played, finished.night.played + 1);
    assert.deepEqual(next.night.standings, finished.night.standings);
    const reconnected = await room.state(room.captain);
    assert.ok(reconnected.isCaptain);
    assert.equal(reconnected.player.id, lobby.captainId);
    assert.deepEqual(reconnected.night.standings, finished.night.standings);
    const photo = await fetch(origin + reconnected.player.avatar, { headers: { 'x-game-key': room.guest } });
    assert.equal(photo.status, 200);
    assert.deepEqual(Buffer.from(await photo.arrayBuffer()), room.jpeg);
    await advance(room, key, next);
    let live = await room.state(room.guest);
    assert.equal(live.mode, mode);
    assert.ok(!['lobby','finished','waiting'].includes(live.phase), mode + ' landed in ' + live.phase);
    if (cardTableModes.includes(mode)) {
      assert.equal(live.phase, 'card-table');
      assert.equal(live.cardTable.mode, mode);
      assert.equal(live.cardTable.players.length, room.playerCount);
      if (mode === 'relicriot') {
        // Relic Riot opens with its character pick; the cards are dealt when the TV or captain says so.
        assert.equal(live.cardTable.phase, 'picking');
        assert.equal(live.cardTable.hand.length, 0);
        const at = live.cardTable;
        await request(room.path + '/card-table', key, {game:live.game, gameId:at.gameId, turnId:at.turnId, revision:at.revision, actionId:'deal-the-characters', type:'deal'}, 204);
        live = await room.state(room.guest);
        assert.equal(live.cardTable.phase, 'playing');
      }
      assert.ok(live.cardTable.hand.length > 0, 'the joined phone receives its own playable table hand');
      assert.equal(live.party, undefined);
      assert.equal(live.question, undefined);
    }
    assert.equal(live.night.played, next.night.played);
    assert.deepEqual(live.night.standings, next.night.standings);
  });
}
