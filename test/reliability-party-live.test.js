// Connection reliability sweep for the party and social games, 1 December 2026: a real server with live
// streams. A phone sleeping for a moment, a reload, a late joiner, the TV dropping, and duplicate or stale
// requests. See docs/CONNECTION_RELIABILITY_2026-12-01_PARTY.md for the record.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { get } from 'node:http';
import { setTimeout as pause } from 'node:timers/promises';
import { after, before, test } from 'node:test';
import { partySettings } from '../public/game-night.js';

const base = mode => ({ ...partySettings(mode), seconds: 0 });
let server;
let origin;
before(async () => {
  server = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, PORT: '0', PUBLIC_URL: '', ROOMS_PER_MINUTE: '5000', MAX_ROOMS: '5000', JOINS_PER_ROOM_PER_MINUTE: '5000',
      BLUFF_UNMASK_MS: '1200', DONT_LOOK_SECONDS: '5' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const [output] = await Promise.race([once(server.stdout, 'data'), once(server, 'exit').then(([code]) => assert.fail('server exited before listening: ' + code))]);
  server.stdout.resume();
  origin = String(output).match(/http:\/\/localhost:\d+/)[0];
});
after(() => server?.kill());

async function call(path, key, data) {
  const response = await fetch(origin + '/api/rooms' + path, { method: data === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }), signal: AbortSignal.timeout(10000) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null, retryAfter: response.headers.get('retry-after') };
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

// A live stream as a phone or the TV holds it. `first` resolves with the state the server sends on connecting.
function live(path, key) {
  const lines = [];
  let buffer = '';
  const request = get(origin + '/api/rooms' + path + '/live', { headers: { 'x-game-key': key } });
  request.on('error', () => {});
  const ready = once(request, 'response').then(([response]) => {
    response.setEncoding('utf8');
    response.on('error', () => {});
    response.on('data', chunk => {
      buffer += chunk;
      let newline;
      while ((newline = buffer.indexOf('\n')) !== -1) {
        const text = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (text) lines.push(JSON.parse(text));
      }
    });
    return response;
  });
  const first = ready.then(() => until(() => lines[0], 'the first state on a new stream'));
  return { lines, ready, first, last: () => lines.at(-1), close: () => request.destroy() };
}

// A started game. `state(key)` is what that phone gets on a reload; with no key it is the TV's view.
async function game(settings, players) {
  const made = await call('', undefined, settings);
  assert.equal(made.status, 201, JSON.stringify(made.body));
  const path = '/' + made.body.code, host = made.body.host, keys = [];
  for (let i = 0; i < players; i++) {
    const joined = await call(path + '/join', undefined, { name: 'Player ' + (i + 1) });
    assert.equal(joined.status, 201, JSON.stringify(joined.body));
    keys.push(joined.body.key);
  }
  const state = async (key = host) => (await call(path, key)).body;
  const press = (key, at, extra = {}) => call(path + '/advance', key, { game: at.game, phase: at.phase, index: at.index, ...extra });
  const send = (key, data) => call(path + '/party', key, data);
  const party = async (key, data) => { const at = await state(key); return send(key, { game: at.game, index: at.index, ...data }); };
  const lobby = await state();
  assert.equal((await press(host, lobby, { lobbyVersion: lobby.lobbyVersion })).status, 204, settings.mode + ' starts');
  const who = async wanted => { for (const key of keys) if (wanted(await state(key))) return key; assert.fail(settings.mode + ': nobody has that role'); };
  const views = () => Promise.all(keys.map(key => state(key)));
  return { path, host, keys, state, press, party, send, who, views, live: (key = host) => live(path, key), post: (sub, key, data) => call(path + sub, key, data) };
}

// One mid-phase moment per game: the player who holds the special role (or has something submitted) at that
// moment, and what only that player's phone should hold.
const moments = {
  punchline: { players: 3, reach: async g => { assert.equal((await g.party(g.keys[0], { action: 'write', text: 'zebra crossing guard' })).status, 204); return g.keys[0]; },
    own: v => [v.party.wrote, v.party.voted] },
  cards: { players: 3, reach: async g => { assert.equal((await g.party(g.keys[0], { action: 'redraw' })).status, 204); return g.keys[0]; },
    own: v => [v.party.hand, v.party.handVersion, v.party.redrawAvailable] },
  samepage: { players: 3, reach: async g => { assert.equal((await g.party(g.keys[0], { action: 'write', text: 'Quokka' })).status, 204); return g.keys[0]; },
    own: v => [v.party.ownAnswer, v.party.answered] },
  bluff: { players: 3, reach: g => g.who(v => v.party.bluffing), own: v => [v.party.bluffing, v.party.hint, v.party.prompt] },
  tracks: { players: 3, reach: g => g.who(v => v.party.driverTurn), own: v => [v.party.driverTurn, v.party.team, v.party.hand] },
  bloodmoon: { players: 5, reach: g => g.who(v => v.party.you.role === 'vampire'), own: v => [v.party.you.role, v.party.you.mates, v.party.you.ready] },
  potato: { players: 3, settings: { potatoRounds: 3, potatoSeconds: 60 }, reach: g => g.who(v => v.party.holding), own: v => [v.party.holding, v.party.question, v.party.step] },
  shade: { players: 3, reach: g => g.who(v => v.party.giving), own: v => [v.party.giving, v.party.target] },
  dontlook: { players: 4, reach: async g => { const guesser = await g.who(v => v.party.guessing); assert.equal((await g.party(guesser, { action: 'start' })).status, 204); return guesser; },
    own: v => [v.party.guessing, v.party.card, v.party.canMark] },
  sketch: { players: 3, reach: g => g.who(v => v.party.drawing), own: v => [v.party.drawing, v.party.prompt, v.party.clearsLeft] },
  debate: { players: 4, reach: g => g.who(v => v.party.mySide === 0), own: v => [v.party.mySide] },
};
const reach = async mode => {
  const g = await game({ ...base(mode), ...moments[mode].settings }, moments[mode].players);
  return { g, holder: await moments[mode].reach(g), own: moments[mode].own };
};

test('a phone that sleeps for a moment comes back to the same step with its own role, hand, submission and clock, and holds nobody up', async () => {
  for (const mode of Object.keys(moments)) {
    const { g, holder, own } = await reach(mode);
    const tv = g.live();
    const phone = g.live(holder);
    const [, held] = await Promise.all([tv.first, phone.first]);
    const tvBefore = await g.state();
    // One phone holds one stream: a second attempt is told when to try again, and the app polls meanwhile.
    const second = await call(g.path + '/live', holder);
    assert.equal(second.status, 409, mode + ': one stream per phone');
    assert.ok(Number(second.retryAfter) > 0, mode + ': with a time to try again');
    // The screen locks: the stream drops.
    phone.close();
    await pause(300);
    const tvDuring = await g.state();
    assert.deepEqual([tvDuring.phase, tvDuring.index, tvDuring.connected, tvDuring.ends, tvDuring.clockVersion],
      [tvBefore.phase, tvBefore.index, tvBefore.connected, tvBefore.ends, tvBefore.clockVersion], mode + ': within the grace nothing moves and nobody is counted out');
    assert.deepEqual(tvDuring.party, tvBefore.party, mode + ': the TV shows the same step');
    // The phone wakes and reconnects.
    const again = g.live(holder);
    const back = await again.first;
    assert.deepEqual([back.phase, back.index, back.game, back.ends, back.clockVersion], [held.phase, held.index, held.game, held.ends, held.clockVersion], mode + ': the same step and the same clock');
    assert.deepEqual(own(back), own(held), mode + ': its own role, hand or submission is back');
    assert.deepEqual(back.party, held.party, mode + ': the whole private view is unchanged');
    for (const stream of [tv, again]) stream.close();
  }
});

// What must never reach a screen that should not have it, at the moment `reach` stops at.
const secrets = {
  async punchline(g, holder, everyone) {
    for (const [name, view] of everyone) assert.ok(!JSON.stringify(view).includes('zebra crossing guard'), `punchline: no entry text reaches ${name} while others are still writing`);
    for (const key of g.keys.slice(1)) assert.equal((await g.party(key, { action: 'write', text: 'entry by ' + key.slice(0, 6) })).status, 204);
    const tv = await g.state();
    assert.equal(tv.phase, 'party-vote');
    assert.ok(tv.party.ballot.every(entry => entry.name === undefined && entry.votes === undefined && entry.yours === false), 'punchline: the TV ballot is anonymous');
    for (const key of g.keys) {
      const { ballot } = (await g.state(key)).party;
      assert.ok(ballot.every(entry => entry.name === undefined && entry.votes === undefined), 'punchline: no author or count before the reveal');
      assert.equal(ballot.filter(entry => entry.yours).length, 1, 'punchline: a phone can tell only its own entry');
    }
    assert.equal((await g.state(holder)).party.ballot.find(entry => entry.yours).text, 'zebra crossing guard');
  },
  async cards(g, holder, everyone) {
    const mine = everyone.get('the player').party.hand;
    assert.equal(mine.length, 6);
    for (const name of ['another player', 'the TV', 'a late joiner']) {
      for (const card of mine) assert.ok(!(everyone.get(name).party?.hand ?? []).includes(card), `cards: ${name} does not hold or see another hand`);
    }
    assert.equal(everyone.get('the TV').party.hand, undefined, 'cards: the TV is dealt no hand');
  },
  async samepage(g, holder, everyone) {
    for (const [name, view] of everyone) assert.equal(JSON.stringify(view).includes('Quokka'), name === 'the player', `samepage: the answer is on its own phone only (${name})`);
  },
  async bluff(g, holder, everyone) {
    const prompt = everyone.get('another player').party.prompt;
    assert.ok(prompt?.length > 8, 'bluff: the other players have the prompt');
    for (const [name, view] of everyone) {
      const text = JSON.stringify(view);
      assert.ok(!/liarId|liarName|"caught"|"escaped"/.test(text), `bluff: nothing names the bluffer to ${name}`);
      if (name !== 'another player') assert.ok(!text.includes(JSON.stringify(prompt).slice(1, -1)), `bluff: ${name} never gets the prompt`);
    }
    const bluffer = everyone.get('the player');
    assert.equal(bluffer.party.bluffing, true);
    assert.ok(bluffer.party.hint, 'bluff: the bluffer gets only the hint');
    for (const key of g.keys.filter(key => key !== holder)) { const view = await g.state(key); assert.deepEqual([view.party.bluffing, view.party.hint], [false, undefined]); }
  },
  async tracks(g, holder, everyone) {
    const hands = [];
    for (const key of g.keys) { const view = await g.state(key); if (key !== holder) hands[view.party.team] = view.party.hand; }
    assert.equal(hands.length, 2);
    assert.ok(hands[0].every(card => !hands[1].includes(card)), 'tracks: each team holds its own hand');
    for (const name of ['the player', 'the TV', 'a late joiner']) {
      const text = JSON.stringify(everyone.get(name));
      for (const card of hands.flat()) assert.ok(!text.includes(JSON.stringify(card).slice(1, -1)), `tracks: ${name} sees neither team's hand`);
    }
  },
  async bloodmoon(g, holder, everyone) {
    const { you, counts, seconds, ...shared } = everyone.get('the TV').party;
    assert.equal(you, undefined);
    assert.ok(!/vampire|oracle|warden|villager/.test(JSON.stringify(shared)), 'bloodmoon: the TV names no role');
    for (const key of g.keys) {
      const view = await g.state(key);
      assert.ok(view.party.seats.every(seat => seat.role === undefined), 'bloodmoon: no seat shows a role while its owner is in');
      assert.equal(view.party.you.mates.length, 0, 'bloodmoon: five players have one vampire, so nobody is shown a mate');
      if (key !== holder) assert.notEqual(view.party.you.role, 'vampire');
    }
  },
  async potato(g, holder, everyone) {
    for (const [name, view] of everyone) {
      if (name === 'a late joiner') continue;
      assert.equal(view.party.question !== undefined, name === 'the player', `potato: only the holder has the question (${name})`);
      assert.ok(!('correct' in (view.party.question ?? {})), 'potato: and never its answer');
    }
  },
  async shade(g, holder, everyone) {
    for (const [name, view] of everyone) assert.equal(view.party?.target !== undefined, name === 'the player', `shade: only the clue-giver has the target (${name})`);
  },
  async dontlook(g, holder, everyone) {
    for (const [name, view] of everyone) {
      if (name === 'a late joiner') continue;
      assert.equal(view.party.card === undefined, name === 'the player', `dontlook: everyone but the guesser has the word (${name})`);
    }
  },
  async sketch(g, holder, everyone) {
    for (const [name, view] of everyone) {
      assert.equal(view.party?.prompt !== undefined, name === 'the player', `sketch: only the artist has the prompt (${name})`);
      assert.equal(view.party?.answer, undefined);
    }
  },
  async debate(g, holder, everyone) {
    for (const [, view] of everyone) assert.equal(view.party?.counts, undefined, 'debate: no count before the verdict');
  },
};

// Everything a phone that is not playing this game might send. None of it may land.
const intrusions = step => [
  { action: 'write', text: 'intruder' }, { action: 'vote', id: 'abstain', option: 0, night: 1 }, { action: 'card', option: 0, step, handVersion: 0 },
  { action: 'redraw' }, { action: 'judge', track: 0 }, { action: 'ready' }, { action: 'night', night: 1, id: 'x' }, { action: 'answer', option: 0, step },
  { action: 'skip', step }, { action: 'guess', step, square: [1, 1], text: 'intruder' }, { action: 'start' }, { action: 'mark', step, result: 'correct' },
  { action: 'stroke', colour: '#17223d', weight: 4, points: [[1, 1], [9, 9]] }, { action: 'clear' },
];

test('a reload gives each phone its own secrets and nobody else\'s; a late joiner waits, sees nothing and changes nothing', async () => {
  for (const mode of Object.keys(moments)) {
    const { g, holder } = await reach(mode);
    const before = { tv: await g.state(), views: await g.views() };
    // Someone arrives mid-phase.
    const joined = await call(g.path + '/join', undefined, { name: 'Latecomer' });
    assert.equal(joined.status, 201, mode + ': a late joiner is let in');
    const late = joined.body.key;
    const waiting = await g.state(late);
    assert.equal(waiting.phase, 'waiting', mode + ': they wait for the next game');
    for (const field of ['party', 'whoIsIn', 'roster', 'question', 'bank', 'cardTable', 'lockIns', 'liveGuesses', 'qr']) assert.equal(waiting[field], undefined, `${mode}: a late joiner gets no ${field}`);
    assert.deepEqual(waiting.players, [], mode + ': and no standings');
    const tv = await g.state();
    assert.deepEqual([tv.waitingCount, tv.playerCount, tv.connected, tv.phase, tv.index, tv.total, tv.ends],
      [1, before.tv.playerCount, before.tv.connected, before.tv.phase, before.tv.index, before.tv.total, before.tv.ends], mode + ': counts, turn order and the clock are untouched');
    assert.deepEqual(tv.party, before.tv.party, mode + ': the TV shows the same game');
    const views = await g.views();
    assert.deepEqual(views.map(view => view.party), before.views.map(view => view.party), mode + ': every phone has what it had, as after a reload');
    // Neither the late joiner nor the TV's own key can act as a player.
    for (const data of intrusions(tv.party.step)) {
      for (const key of [late, g.host]) {
        const refused = await g.send(key, { game: tv.game, index: tv.index, ...data });
        assert.ok([400, 403, 409].includes(refused.status), `${mode}: ${data.action} from ${key === late ? 'a late joiner' : 'the TV key'} is refused (${refused.status})`);
      }
    }
    assert.deepEqual((await g.state()).party, before.tv.party, mode + ': nothing they sent changed the game');
    const everyone = new Map([['the player', await g.state(holder)], ['another player', await g.state(g.keys.find(key => key !== holder))], ['the TV', await g.state()], ['a late joiner', await g.state(late)]]);
    await secrets[mode](g, holder, everyone);
    assert.equal((await call(g.path, 'not-a-key')).status, 403, mode + ': a stranger gets nothing');
  }
});
