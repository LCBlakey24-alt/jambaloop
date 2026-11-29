import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {test} from 'node:test';
import {makeQuestions} from '../questions.js';
import {questionHistoryId} from '../public/question-history.js';
import {requestBudget} from '../room-http.js';
import {drawDebateScenario} from '../debate.js';
import {debateScenarios} from '../debate-scenarios.js';

const jpeg = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAACAAIDAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAAB//EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAVAQEBAAAAAAAAAAAAAAAAAAAGCP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AFAwQU//2Q==';
const settings = {mode: 'classic', category: 'mixed', count: 5, seconds: 0};

async function start(t, overrides = {}, clock = false) {
  // Only the idle-room test advances this isolated server's wall clock and sweep.
  const preload = `import {mock} from 'node:test';
    mock.timers.enable({apis:['Date', 'setInterval'], now:Date.now()});
    process.on('message', ms => { mock.timers.tick(ms); process.send(ms); });`;
  const args = clock ? ['--import', 'data:text/javascript,' + encodeURIComponent(preload), 'server.js'] : ['server.js'];
  const stdio = ['ignore', 'pipe', 'inherit'];
  if (clock) stdio.push('ipc');
  const server = spawn(process.execPath, args, {
    env: {...process.env, PUBLIC_URL: '', TRUST_PROXY: '', PORT: '0', ...overrides}, stdio,
  });
  t.after(() => server.kill());
  const origin = await Promise.race([
    once(server.stdout, 'data').then(([chunk]) => String(chunk).match(/http:\/\/localhost:\d+/)?.[0]),
    once(server, 'exit').then(([code]) => assert.fail('Server exited with code ' + code)),
  ]);
  assert.ok(origin);
  const post = (path, body, headers) => fetch(origin + path, {
    method: 'POST', headers: {'Content-Type': 'application/json', ...headers}, body: JSON.stringify(body),
  });
  return {
    origin, post,
    async advance(ms) {
      const reply = once(server, 'message', {signal:AbortSignal.timeout(15000)});
      server.send(ms);
      assert.equal((await reply)[0], ms);
    },
    async room() {
      const response = await post('/api/rooms', settings);
      assert.equal(response.status, 201, await response.clone().text());
      const {code, host} = await response.json();
      const path = '/api/rooms/' + code;
      return {code, host, path, state: () => fetch(origin + path, {headers: {'x-game-key': host}}).then(res => res.json())};
    },
  };
}

test('photo reads require room membership and disguised non-images are rejected', async t => {
  const {origin, post, room} = await start(t);
  const current = await room();
  const other = await room();
  const invalid = await post(current.path + '/join', {name: 'Fake Photo', avatar: 'data:image/jpeg;base64,QUJD', seenQuestions: []});
  assert.equal(invalid.status, 400);
  const joined = await post(current.path + '/join', {name: 'Real Photo', avatar: 'data:image/jpeg;base64,' + jpeg, seenQuestions: []});
  assert.equal(joined.status, 201);
  const {key} = await joined.json();
  const {players: [{avatar}]} = await current.state();
  for (const outsider of [undefined, other.host]) {
    const response = await fetch(origin + avatar, {headers: outsider ? {'x-game-key': outsider} : undefined});
    assert.equal(response.status, 403);
  }
  for (const member of [current.host, key]) {
    const response = await fetch(origin + avatar, {headers: {'x-game-key': member}});
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /^image\/jpeg/);
    assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin');
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), Buffer.from(jpeg, 'base64'));
  }
});

test('nicknames reject controls and compare equivalent Unicode spellings', async t => {
  const {post, room} = await start(t);
  const {path} = await room();
  assert.equal((await post(path + '/join', {name: 'A\nB', seenQuestions: []})).status, 400);
  assert.equal((await post(path + '/join', {name: 'Cafe\u0301', seenQuestions: []})).status, 201);
  assert.equal((await post(path + '/join', {name: 'CAFÉ', seenQuestions: []})).status, 409);
});

test('room creation and repeated joins have independent bounded budgets', async t => {
  const {post, room} = await start(t, {ROOMS_PER_MINUTE: '2', JOINS_PER_ROOM_PER_MINUTE: '2'});
  const {path} = await room();
  await room();
  const rejected = await post('/api/rooms', settings);
  assert.equal(rejected.status, 429);
  assert.ok(Number(rejected.headers.get('retry-after')) >= 1);
  assert.equal((await post(path + '/join', {name: 'Guest One', seenQuestions: []})).status, 201);
  assert.equal((await post(path + '/join', {name: 'Guest Two', seenQuestions: []})).status, 201);
  assert.equal((await post(path + '/join', {name: 'Guest Three', seenQuestions: []})).status, 429);
});

test('anonymous requests cannot extend an idle room and expiry frees capacity', async t => {
  const idleMs = 1000;
  const {origin, post, room, advance} = await start(t, {ROOM_IDLE_MS: String(idleMs), MAX_ROOMS: '1'}, true);
  const {path, host} = await room();
  assert.equal((await post('/api/rooms', settings)).status, 503);
  await advance(idleMs - 1);
  assert.equal((await fetch(origin + path)).status, 403, 'an anonymous request just before expiry');
  await advance(1);
  assert.equal((await fetch(origin + path, {headers: {'x-game-key': host}})).status, 404);
  await room();
});

test('malformed and oversized JSON return concise API errors', async t => {
  const {origin} = await start(t);
  for (const [body, status] of [['{', 400], [JSON.stringify({padded: 'a'.repeat(130 * 1024)}), 413]]) {
    const response = await fetch(origin + '/api/rooms', {method: 'POST', headers: {'Content-Type': 'application/json'}, body});
    assert.equal(response.status, status);
    assert.deepEqual(Object.keys(await response.json()), ['error']);
  }
});

test('new shared-TV quiz rooms default to answer-only phones with a full-text fallback', async t => {
  const {post, room, origin} = await start(t);
  const current = await room();
  assert.equal((await current.state()).phoneView, 'answers');

  const joined = await post(current.path + '/join', {name:'TV Player'});
  assert.equal(joined.status,201);
  const {key}=await joined.json();
  const playerState = () => fetch(origin + current.path,{headers:{'x-game-key':key}}).then(response=>response.json());
  assert.equal((await playerState()).phoneView,'answers');
  const lobby = await current.state();
  const started = await post(current.path + '/advance', {
    game:lobby.game,index:lobby.index,phase:lobby.phase,lobbyVersion:lobby.lobbyVersion,
  },{'x-game-key':current.host});
  assert.equal(started.status,204,await started.text());
  const hostQuestion = await current.state();
  const phoneQuestion = await playerState();
  assert.equal(hostQuestion.phase,'question');
  assert.ok(hostQuestion.question.prompt, 'TV host still sees full question');
  assert.equal(phoneQuestion.question.prompt,undefined, 'phone sees controls, not duplicate TV question');
  assert.deepEqual(phoneQuestion.question.options,hostQuestion.question.options);

  // A host may explicitly enable full mobile questions for remote/accessible play.
  const full = await post('/api/rooms',{...settings,phoneView:'full'});
  assert.equal(full.status,201,await full.clone().text());
  const {code,host} = await full.json();
  const fullState = await fetch(origin+'/api/rooms/'+code,{headers:{'x-game-key':host}});
  assert.equal((await fullState.json()).phoneView,'full');
});

test('budget buckets expire without evicting active addresses', () => {
  const budget = requestBudget(1, 60_000, 2);
  assert.equal(budget.retryIn('one', 0), 0);
  assert.equal(budget.retryIn('two', 1), 0);
  assert.equal(budget.retryIn('three', 1), 60);
  assert.equal(budget.retryIn('one', 59_999), 1);
  assert.equal(budget.retryIn('three', 60_000), 0);
});

test('new Floor Time rooms honour a returning TV or phone’s anonymous matchup history', async t => {
  const {origin, post} = await start(t);
  const history = new Set(), candidates = [];
  const total = debateScenarios.reduce((n, scene) => n+scene.choices.length*(scene.choices.length-1)/2, 0);
  let played;
  for (let i=0; i<total; i++) {
    if (i%12===0) played = new Set();
    const draw = drawDebateScenario(history, played);
    if (draw.id==='long-weekend' && candidates.length<2) candidates.push(draw.historyId);
  }
  const previous = [...history].filter(id => !candidates.includes(id));
  assert.equal(previous.length, total-2);
  async function firstRound(tvHistory, phoneHistory) {
    const made = await post('/api/rooms', {mode:'debate', category:'mixed', count:1, seconds:0, seenQuestions:tvHistory});
    assert.equal(made.status, 201);
    const {code, host} = await made.json();
    const path = '/api/rooms/'+code;
    const headers = {'x-game-key':host};
    for (const [index, name] of ['Alex','Jo','Morgan','Sam'].entries()) {
      const joined = await post(path+'/join', {name, seenQuestions:index===0?phoneHistory:[]});
      assert.equal(joined.status, 201);
    }
    const state = () => fetch(origin+path, {headers}).then(r=>r.json());
    const lobby = await state();
    const started = await post(path+'/advance', {phase:'lobby', game:lobby.game, index:0, lobbyVersion:lobby.lobbyVersion}, headers);
    assert.equal(started.status, 204);
    const {party} = await state();
    assert.equal(party.scenario.choices.length, 2);
    assert.equal(party.scenario.id, 'long-weekend');
    assert.match(party.historyId, /^q1-[0-9a-f]{8}$/);
    return party.historyId;
  }
  const first = await firstRound(previous, []);
  assert.ok(candidates.includes(first));
  const expected = candidates.find(id => id!==first);
  const returning = [...previous, first];
  assert.equal(await firstRound([], returning), expected, 'returning phone supplied the other 239 pairs');
  assert.equal(await firstRound(returning, []), expected, 'returning TV supplied the other 239 pairs');
  const invalid = await post('/api/rooms', {...settings, seenQuestions:['A theme park']});
  assert.equal(invalid.status, 400);
});


test('a returning TV and new phones start a quiz with an unseen question', async t => {
  const {origin, post} = await start(t);
  const pool = makeQuestions('space', 2000, new Set(), 'choice');
  const [fresh, ...previous] = pool;
  assert.ok(previous.length > 10);
  const created = await post('/api/rooms', {...settings, category:'space', format:'choice', seenQuestions:previous.map(q=>questionHistoryId(q.prompt))});
  assert.equal(created.status, 201);
  const {host, code} = await created.json();
  const path = '/api/rooms/'+code;
  const headers = {'x-game-key': host};
  assert.equal((await post(path+'/join', {name:'New player'})).status, 201);
  const state = () => fetch(origin+path, {headers}).then(response=>response.json());
  const lobby = await state();
  assert.equal((await post(path+'/advance', {phase:lobby.phase, index:lobby.index, game:lobby.game, lobbyVersion:lobby.lobbyVersion}, headers)).status, 204);
  assert.equal((await state()).question.prompt, fresh.prompt);
});
