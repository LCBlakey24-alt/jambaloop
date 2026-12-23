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
  if (settings.mode === 'tracks') assert.equal((await press(host, await state())).status, 204, 'tracks: everyone is with their team');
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

// ---- Duplicate, late and stale requests ----

const start = (mode, players, extra = {}) => game({ ...base(mode), ...extra }, players);
const status = async sent => (await sent).status;
const scores = async g => (await g.state()).players.map(player => player.score).sort((a, b) => a - b);
// A Next that was pressed on an earlier step and arrives now: accepted quietly, and it moves nothing.
async function staleNext(g, old, what) {
  const before = await g.state();
  assert.notDeepEqual([old.phase, old.index], [before.phase, before.index]);
  for (const key of [g.host, g.keys[0]]) assert.equal((await g.press(key, old)).status, 204, what);
  const now = await g.state();
  assert.deepEqual([now.phase, now.index, now.party], [before.phase, before.index, before.party], what + ': nothing moved');
}

const repeats = {
  async punchline() {
    const g = await start('punchline', 3, { count: 3 });
    const [a, b, c] = g.keys;
    const writing = await g.state();
    assert.equal(await status(g.party(a, { action: 'write', text: 'first thought' })), 204);
    assert.equal(await status(g.party(a, { action: 'write', text: 'second thought' })), 204, 'a second send is acknowledged');
    assert.equal((await g.state()).party.submissions, 1, 'but one entry stands');
    for (const key of [b, c]) await g.party(key, { action: 'write', text: 'entry ' + key.slice(0, 5) });
    const ballot = (await g.state(a)).party.ballot;
    assert.deepEqual(ballot.filter(entry => entry.yours).map(entry => entry.text), ['first thought']);
    const [mine, first, second] = [ballot.find(entry => entry.yours), ...ballot.filter(entry => !entry.yours)];
    assert.equal(await status(g.party(a, { action: 'vote', id: mine.id })), 400, 'no voting for yourself');
    assert.equal(await status(g.party(a, { action: 'write', text: 'too late' })), 409, 'an entry arriving in the vote is refused');
    assert.equal(await status(g.party(a, { action: 'vote', id: first.id })), 204);
    assert.equal(await status(g.party(a, { action: 'vote', id: second.id })), 204);
    assert.equal(await status(g.send(b, { game: writing.game, index: 4, action: 'vote', id: first.id })), 409, 'a vote for another round is refused');
    for (const key of [b, c]) await g.party(key, { action: 'vote', id: (await g.state(key)).party.ballot.find(entry => !entry.yours).id });
    const shown = await g.state();
    assert.equal(shown.phase, 'party-reveal');
    assert.equal(shown.party.ballot.reduce((sum, entry) => sum + entry.votes, 0), 3, 'three voters, three votes');
    assert.equal(shown.party.ballot.find(entry => entry.id === second.id).votes + shown.party.ballot.find(entry => entry.id === first.id).votes >= 1, true);
    assert.equal((await scores(g)).reduce((sum, score) => sum + score, 0), 300, 'each vote scores once');
    assert.equal(await status(g.party(a, { action: 'vote', id: second.id })), 409, 'a vote after the reveal is refused');
    await staleNext(g, writing, 'punchline');
  },
  async cards() {
    const g = await start('cards', 3, { count: 3 });
    const [a] = g.keys;
    assert.equal(await status(g.party(a, { action: 'redraw' })), 204);
    assert.equal(await status(g.party(a, { action: 'redraw' })), 409, 'one redraw');
    assert.equal(await status(g.party(a, { action: 'card', option: 0, handVersion: 0 })), 409, 'a card from the hand that was swapped away is refused');
    const hand = (await g.state(a)).party.hand;
    assert.equal(await status(g.party(a, { action: 'card', option: 1, handVersion: 1 })), 204);
    assert.equal(await status(g.party(a, { action: 'card', option: 2, handVersion: 1 })), 204);
    assert.equal(await status(g.party(a, { action: 'redraw' })), 409, 'no redraw once a card is played');
    for (const key of g.keys.slice(1)) await g.party(key, { action: 'card', option: 0, handVersion: 0 });
    assert.equal((await g.state(a)).party.ballot.find(entry => entry.yours).text, hand[1], 'the first card played stands');
  },
  async samepage() {
    const g = await start('samepage', 3, { count: 3 });
    assert.equal(await status(g.party(g.keys[0], { action: 'write', text: 'kettle' })), 204);
    assert.equal(await status(g.party(g.keys[0], { action: 'write', text: 'toaster' })), 409);
    assert.equal((await g.state(g.keys[0])).party.ownAnswer, 'kettle');
    assert.equal(await status(g.send(g.keys[1], { game: 1, index: 3, action: 'write', text: 'kettle' })), 409, 'an answer for another round is refused');
  },
  async bluff() {
    const g = await start('bluff', 3, { count: 3 });
    const [a, b, c] = g.keys;
    const ids = await Promise.all(g.keys.map(async key => (await g.state(key)).player.id));
    for (const key of g.keys) await g.party(key, { action: 'write', text: 'reply ' + g.keys.indexOf(key) });
    assert.equal(await status(g.party(a, { action: 'vote', id: ids[0] })), 400, 'no voting for yourself');
    assert.equal(await status(g.party(a, { action: 'vote', id: ids[1] })), 204);
    assert.equal(await status(g.party(a, { action: 'vote', id: ids[2] })), 204);
    await g.party(b, { action: 'vote', id: ids[2] });
    await g.party(c, { action: 'vote', id: ids[0] });
    const count = await g.state();
    assert.deepEqual([count.phase, count.party.stage, count.party.liarId], ['party-reveal', 'count', undefined]);
    for (const key of [g.host, a]) assert.equal((await g.press(key, count)).status, 204);
    assert.deepEqual([(await g.state()).phase, (await g.state()).index], ['party-reveal', 0], 'Next cannot skip the unmasking');
    await until(async () => (await g.state()).party.stage === 'unmask', 'the unmasking');
    // Each first vote stood (a's second was ignored), and the bluffer's own ballot is cover, not counted (6 December 2026).
    const liar = (await g.state()).party.liarId;
    const firstVotes = [[ids[0], ids[1]], [ids[1], ids[2]], [ids[2], ids[0]]].filter(([voter]) => voter !== liar);
    assert.deepEqual(count.party.replies.map(reply => reply.votes), ids.map(id => firstVotes.filter(([, target]) => target === id).length), 'the first vote stood');
    const settled = await scores(g);
    assert.deepEqual(settled, [0, 100, 150]);
    assert.equal(await status(g.party(b, { action: 'vote', id: ids[0] })), 409, 'a vote after the count is refused');
    await pause(300);
    assert.deepEqual(await scores(g), settled, 'the points land once');
  },
  async tracks() {
    const g = await start('tracks', 3);
    const driver = await g.who(view => view.party.driverTurn);
    const members = g.keys.filter(key => key !== driver);
    const building = await g.state();
    assert.equal(await status(g.party(members[0], { action: 'card', step: 0, option: 1 })), 204);
    assert.equal(await status(g.party(members[0], { action: 'card', step: 0, option: 2 })), 204, 'a vote can be changed while the placement is open');
    assert.equal((await g.state()).party.submissions, 1, 'and still counts once');
    assert.equal(await status(g.party(members[1], { action: 'card', step: 2, option: 0 })), 409, 'a vote for another placement is refused');
    assert.equal(await status(g.party(driver, { action: 'card', step: 0, option: 0 })), 403, 'the driver holds no hand');
    assert.equal(await status(g.party(driver, { action: 'judge', track: 0 })), 409, 'no verdict before the cards are down');
    assert.equal(await status(g.party(members[1], { action: 'card', step: 0, option: 0 })), 204);
    for (let step = 1; step < 3; step++) {
      for (const showing of [0, 1]) await g.press(g.host, await g.state(), { showing });
      for (const key of members) assert.equal(await status(g.party(key, { action: 'card', step, option: 0 })), 204);
    }
    for (const showing of [0, 1]) await g.press(g.host, await g.state(), { showing });
    assert.equal((await g.state()).phase, 'party-judge');
    assert.equal(await status(g.party(members[0], { action: 'judge', track: 0 })), 403);
    assert.equal(await status(g.party(driver, { action: 'judge', track: 1 })), 204);
    assert.equal(await status(g.party(driver, { action: 'judge', track: 0 })), 409, 'one verdict');
    assert.deepEqual(await scores(g), [0, 0, 100]);
    await staleNext(g, building, 'tracks');
  },
  async bloodmoon() {
    const g = await start('bloodmoon', 5, { phaseTimers: { roles: 0, night: 0, discussion: 0, vote: 0 } });
    assert.equal(await status(g.party(g.keys[0], { action: 'ready' })), 204);
    assert.equal(await status(g.party(g.keys[0], { action: 'ready' })), 204);
    assert.equal((await g.state()).party.done, 1, 'ready counts once');
    assert.equal(await status(g.party(g.keys[0], { action: 'vote', night: 0, id: 'abstain' })), 409, 'no ballot outside the vote');
    for (const key of g.keys.slice(1)) await g.party(key, { action: 'ready' });
    const villager = await g.who(view => view.party.you.role === 'villager');
    const view = await g.state(villager);
    const [first, second] = view.party.seats.filter(seat => seat.id !== view.player.id);
    assert.equal(await status(g.party(villager, { action: 'ready' })), 409, 'a late "ready" is refused');
    assert.equal(await status(g.party(villager, { action: 'night', night: 0, id: first.id })), 409, 'a choice for another night is refused');
    assert.equal(await status(g.party(villager, { action: 'night', night: 1, id: view.player.id })), 400, 'not yourself');
    assert.equal(await status(g.party(villager, { action: 'night', night: 1, id: first.id })), 204);
    assert.equal(await status(g.party(villager, { action: 'night', night: 1, id: second.id })), 204);
    assert.equal((await g.state(villager)).party.you.pick, first.id, 'the first choice stands');
    assert.equal((await g.state()).party.done, 1);
    // On to the vote: a ballot is cast once, never for yourself.
    for (let step = 0; step < 3; step++) await g.press(g.host, await g.state());
    assert.equal((await g.state()).phase, 'blood-vote');
    const voter = (await g.who(v => v.party.you.alive));
    const mine = await g.state(voter);
    const other = mine.party.seats.find(seat => seat.alive && seat.id !== mine.player.id);
    assert.equal(await status(g.party(voter, { action: 'vote', night: 1, id: mine.player.id })), 400);
    assert.equal(await status(g.party(voter, { action: 'vote', night: 1, id: other.id })), 204);
    assert.equal(await status(g.party(voter, { action: 'vote', night: 1, id: 'abstain' })), 204);
    assert.equal((await g.state(voter)).party.you.ballot, other.id, 'the first ballot stands');
    assert.equal((await g.state()).party.done, 1);
  },
  async potato() {
    const g = await start('potato', 3, { potatoRounds: 3, potatoSeconds: 180 });
    const holder = await g.who(view => view.party.holding);
    const step = (await g.state()).party.step;
    assert.equal(await status(g.party(g.keys.find(key => key !== holder), { action: 'skip', step })), 409, 'only the holder plays');
    assert.equal(await status(g.party(holder, { action: 'skip', step: step + 1 })), 409);
    assert.equal(await status(g.party(holder, { action: 'skip', step })), 204);
    assert.equal(await status(g.party(holder, { action: 'skip', step })), 409, 'a double tap skips one question');
    assert.equal((await g.state()).party.step, step + 1);
  },
  async shade() {
    const g = await start('shade', 3);
    const giver = await g.who(view => view.party.giving);
    const [a] = g.keys.filter(key => key !== giver);
    assert.equal(await status(g.party(giver, { action: 'guess', step: 1, square: [2, 2] })), 403);
    assert.equal(await status(g.party(a, { action: 'guess', step: 0, square: [2, 2] })), 409, 'a guess for another round is refused');
    assert.equal(await status(g.party(a, { action: 'guess', step: 1, square: [2, 2] })), 204);
    assert.equal(await status(g.party(a, { action: 'guess', step: 1, square: [2, 2] })), 409);
    assert.equal(await status(g.party(a, { action: 'guess', step: 1, square: [5, 5] })), 409, 'one guess per clue');
    assert.deepEqual((await g.state(a)).party.mine, [[2, 2]]);
  },
  async dontlook() {
    const g = await start('dontlook', 4);
    const guesser = await g.who(view => view.party.guessing);
    const mate = await g.who(view => !view.party.guessing && view.party.team === view.party.active);
    const rival = await g.who(view => view.party.team !== view.party.active);
    const ready = await g.state();
    assert.equal(await status(g.party(mate, { action: 'start' })), 403);
    assert.equal(await status(g.party(guesser, { action: 'start' })), 204);
    assert.equal(await status(g.party(guesser, { action: 'start' })), 409, 'a turn starts once');
    const step = (await g.state()).party.step;
    assert.equal(await status(g.party(guesser, { action: 'mark', step, result: 'correct' })), 403);
    assert.equal(await status(g.party(rival, { action: 'mark', step, result: 'correct' })), 403);
    assert.equal(await status(g.party(mate, { action: 'mark', step, result: 'correct' })), 204);
    assert.equal(await status(g.party(mate, { action: 'mark', step, result: 'correct' })), 409, 'a double tap marks one word');
    assert.equal((await g.state()).party.count, 1);
    assert.equal((await g.state(mate)).player.score, 10);
    await staleNext(g, ready, 'dontlook');
  },
  async sketch() {
    const g = await start('sketch', 3, { count: 3 });
    const artist = await g.who(view => view.party.drawing);
    const guesser = g.keys.find(key => key !== artist);
    const answer = (await g.state(artist)).party.prompt;
    assert.equal(await status(g.party(artist, { action: 'guess', text: answer })), 403);
    assert.equal(await status(g.party(guesser, { action: 'stroke', colour: '#17223d', weight: 4, points: [[1, 1], [9, 9]] })), 403);
    assert.equal(await status(g.party(guesser, { action: 'guess', text: answer })), 204);
    assert.equal(await status(g.party(guesser, { action: 'guess', text: answer })), 204);
    assert.equal((await g.state(guesser)).player.score, 150, 'a correct guess scores once');
    assert.equal(await status(g.send(guesser, { game: 1, index: 2, action: 'guess', text: answer })), 409, 'a guess for another round is refused');
  },
  async debate() {
    const g = await start('debate', 4, { phaseTimers: { speech: 0, vote: 0 } });
    const speaker = await g.who(view => view.party.mySide === 0);
    const voter = await g.who(view => view.party.mySide < 0);
    const speech = await g.state();
    assert.equal(await status(g.party(voter, { action: 'vote', option: 0 })), 409, 'no ballot during a speech');
    await g.press(g.host, await g.state());
    await g.press(g.host, await g.state());
    assert.equal(await status(g.party(speaker, { action: 'vote', option: 0 })), 403, 'speakers do not vote');
    assert.equal(await status(g.send(voter, { game: speech.game, index: 2, action: 'vote', option: 0 })), 409);
    assert.equal(await status(g.party(voter, { action: 'vote', option: 1 })), 204);
    assert.equal(await status(g.party(voter, { action: 'vote', option: 0 })), 409, 'one ballot');
    assert.equal((await g.state()).party.voted, 1);
    await staleNext(g, speech, 'debate');
  },
};

test('double taps, late votes, self-votes and stale presses are refused or ignored, and nothing scores twice', async () => {
  const failures = [];
  for (const [mode, run] of Object.entries(repeats)) {
    try { await run(); } catch (error) { failures.push(mode + ': ' + error.message); }
  }
  assert.deepEqual(failures, []);
});

// ---- The TV drops or refreshes ----

test('the TV drops mid-turn: the clock runs on, the TV comes back to the right screen, and two presses move one step', async () => {
  const g = await start('dontlook', 4);
  const guesser = await g.who(view => view.party.guessing);
  const mate = await g.who(view => !view.party.guessing && view.party.team === view.party.active);
  const tv = g.live();
  const phone = g.live(mate);
  await Promise.all([tv.first, phone.first]);
  assert.equal((await g.party(guesser, { action: 'start' })).status, 204);
  const turn = await g.state();
  assert.equal((await g.party(mate, { action: 'mark', step: turn.party.step, result: 'correct' })).status, 204);
  assert.equal((await g.state(g.keys[0])).tvAway, undefined);
  tv.close();
  await pause(200);
  assert.equal((await g.state(g.keys[0])).tvAway, true, 'the captain\'s phone is told the TV has gone');
  // Nobody asks anything now: the phone only listens. The five-second turn must end by itself.
  await until(() => phone.last().phase === 'look-result', 'the turn to end on the server clock with the TV away', 9000);
  const refreshed = g.live();
  const shown = await refreshed.first;
  assert.deepEqual([shown.phase, shown.index, shown.party.result.correct], ['look-result', 0, 1], 'the TV returns to the result, with the same count');
  assert.equal(shown.party.card, undefined, 'and no word from the turn that has ended');
  // The refreshed TV still has its old "End turn" press in flight; then TV and captain both press Next.
  assert.equal((await g.press(g.host, turn)).status, 204);
  assert.deepEqual([(await g.state()).phase, (await g.state()).index], ['look-result', 0], 'an old press moves nothing');
  const both = await Promise.all([g.press(g.host, shown), g.press(g.keys[0], shown)]);
  assert.deepEqual(both.map(reply => reply.status), [204, 204]);
  const next = await g.state();
  assert.deepEqual([next.phase, next.index, next.party.turn], ['look-ready', 1, 1], 'two presses on the same step move one turn on');
  for (const stream of [phone, refreshed]) stream.close();
});

test('the TV drops during the Spot the Bluff count: it returns to the count without the name, and the unmasking still lands once', async () => {
  const g = await start('bluff', 3, { count: 3 });
  const tv = g.live();
  await tv.first;
  const ids = await Promise.all(g.keys.map(async key => (await g.state(key)).player.id));
  for (const key of g.keys) await g.party(key, { action: 'write', text: 'reply ' + g.keys.indexOf(key) });
  for (const [i, key] of g.keys.entries()) await g.party(key, { action: 'vote', id: ids[(i + 1) % 3] });
  tv.close();
  const refreshed = g.live();
  const shown = await refreshed.first;
  assert.deepEqual([shown.phase, shown.party.stage, shown.party.liarId, shown.party.liarName, shown.party.prompt], ['party-reveal', 'count', undefined, undefined, undefined],
    'a refreshed TV is still on the count and is not sent the bluffer or the prompt early');
  assert.ok(shown.players.every(player => player.score === 0), 'and no score has moved');
  const unmasked = await until(() => refreshed.lines.find(line => line.party?.stage === 'unmask'), 'the unmasking on the refreshed TV');
  assert.ok(unmasked.party.liarId && unmasked.party.prompt);
  await pause(300);
  assert.equal(refreshed.lines.filter(line => line.party?.stage === 'unmask' && line.phase === 'party-reveal').length >= 1, true);
  assert.deepEqual(await scores(g), [0, 100, 150], 'scored once');
  refreshed.close();
});
