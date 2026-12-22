// Code sweep, 1 December 2026: send malformed, mistyped, oversized and out-of-turn bodies to every room route,
// in every game and at each step of it, from the TV, players, a stranger and a wrong key. No request may
// produce a 5xx reply, a dropped connection, a logged room fault or a stopped server.
// Run: node scripts/route-fuzz.mjs [mode,mode]   (starts its own server; takes several minutes for every game)
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
const repo = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const only = process.argv[2]?.split(',');
const {modes, minimumPlayers} = await import(repo + '/public/game-config.js');
const {queuedSettings} = await import(repo + '/public/game-night.js');

const server = spawn(process.execPath, ['server.js'], {cwd: repo, env: {...process.env, PORT: '0', PUBLIC_URL: '', ROOMS_PER_MINUTE: '100000', JOINS_PER_ROOM_PER_MINUTE: '100000', MAX_ROOMS: '100000',
  RACE_LENGTH_SCALE: '.05', BLUFF_UNMASK_MS: '0', KNOCKOUT_PER_LEVEL: '1'}, stdio: ['ignore', 'pipe', 'pipe']});
let stderr = '';
server.stderr.on('data', chunk => { stderr += chunk; });
let exited = false;
server.on('exit', code => { exited = true; console.log('SERVER EXIT', code); });
const [line] = await once(server.stdout, 'data');
const origin = String(line).match(/http:\/\/localhost:\d+/)[0];

const findings = new Map();
async function call(path, key, body, method = 'POST') {
  const raw = typeof body === 'string';
  let response;
  try {
    response = await fetch(origin + '/api/rooms' + path, {method, headers: {'content-type': 'application/json', ...(key ? {'x-game-key': key} : {})},
      body: method === 'GET' ? undefined : raw ? body : JSON.stringify(body)});
  } catch (error) { return {status: 0, error: String(error)}; }
  const text = await response.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return {status: response.status, data};
}
const junk = [null, undefined, true, false, 0, -1, 1, 2, 3, 1.5, 1e308, -1e308, 2 ** 53, '', 'x', '0', '1', '__proto__', 'constructor', 'toString', 'length', 'x'.repeat(5000), '<img src=x onerror=alert(1)>',
  [], [0], [1, 2, 3, 0], ['a'], [[0]], {}, {a: 1}, {length: 3}, {id: 'x'}, [null], [0, 0, 0, 0], 'low', 'high', 'a', 'b', 'yes', 'no', 'skip', 'play', 'end', 'again', 'correct', 'pass', 'write', 'vote', 'answer', 'skip', 'pick', 'start', 'boost', 'jump', 'rematch', 'exit', 'draw', 'higher', 'lower', 'bank', 'keep', 'play', 'discard'];
const fields = ['game', 'index', 'lobbyVersion', 'action', 'queue', 'type', 'target', 'raceRound', 'picker', 'confirm', 'text', 'step', 'questionId', 'punchlineVersion', 'power', 'player', 'pickerVersion', 'phase', 'path', 'pass', 'pace',
  'origin', 'option', 'name', 'kind', 'clockVersion', 'mode', 'entries', 'value', 'questionVersion', 'guess', 'ready', 'paused', 'on', 'open', 'version', 'vote', 'choice', 'answer', 'drawing', 'strokes', 'card', 'cards', 'pick', 'x', 'y',
  'cell', 'tile', 'word', 'clue', 'colour', 'color', 'row', 'col', 'side', 'role', 'reason', 'reportId', 'playerId', 'round', 'id', 'ids', 'order', 'rank', 'ranks', 'position', 'move', 'from', 'to', 'count', 'amount', 'bet', 'lane', 'seat', 'slot', 'event', 'stage', 'sameGame', 'useRoomQuiz', 'settings', 'reveal', 'skipIntro', 'adultConfirmed', 'heat', 'remaining', 'id', 'voter', 'targetId', 'cardId', 'colour', 'direction', 'prediction', 'hero', 'tileId', 'topic', 'value'];
const routes = ['join', 'ready', 'potato-rescue', 'bank', 'bank-pass', 'card-table', 'card-table-pass', 'party', 'punchline-show', 'board-path', 'board-power', 'roll', 'pause', 'estimate-reveal-skip', 'race-answer', 'race-replay', 'race-power',
  'draft', 'answer', 'predict', 'ceremony', 'playlist', 'configure', 'briefing', 'welcome', 'browse', 'after-hours', 'captain', 'content-report', 'content-resolve', 'invite', 'marble/enter', 'marble/pick', 'marble/start', 'marble/charge', 'marble/exit', 'marble/x', 'marble/boost', 'marble/jump', 'marble/rematch', 'party', 'party', 'party', 'bank', 'card-table', 'answer'];
const pick = list => list[Math.floor(Math.random() * list.length)];
// Field names each engine reads, discovered from the state it shows that player.
function stamps(state) {
  const party = state.party ?? {};
  return {game: state.game, index: state.index, phase: state.phase, step: party.step, lobbyVersion: state.lobbyVersion, clockVersion: state.clockVersion, questionVersion: state.questionVersion,
    version: party.version ?? state.night?.version, round: party.round, raceRound: state.league?.round, punchlineVersion: party.show?.version, questionId: state.race?.own?.question?.id,
    turn: party.turn ?? state.bank?.turn ?? state.cardTable?.turn, revision: state.bank?.revision ?? state.cardTable?.revision};
}
function fuzzBody(state) {
  const body = {...stamps(state)}; if (Math.random() < .5) body.heat = 1 + Math.floor(Math.random() * 3);
  const extra = 1 + Math.floor(Math.random() * 4);
  for (let i = 0; i < extra; i++) body[pick(fields)] = pick(junk);
  if (Math.random() < .25) body[pick(Object.keys(body))] = pick(junk);
  if (Math.random() < .03) return pick([[], [1], 'null', '"x"', '{"a":', '[', '{"__proto__":{"x":1}}']);
  return body;
}
function note(mode, phase, route, who, body, result) {
  const id = `${route} [${mode}/${phase}/${who}] ${result.status} ${JSON.stringify(result.data ?? result.error).slice(0, 80)}`;
  const key = route + '|' + mode + '|' + phase;
  if (!findings.has(key)) findings.set(key, {id, body: JSON.stringify(body).slice(0, 300)});
}

async function playMode(mode) {
  const settings = queuedSettings(mode, 'club');
  const created = await call('', undefined, settings);
  if (created.status !== 201) { console.log('CREATE FAIL', mode, created.status, JSON.stringify(created.data)); return; }
  const {code, host} = created.data;
  const path = '/' + code;
  const keys = [];
  const need = Math.max(4, minimumPlayers(mode) + 1);
  for (let i = 0; i < need; i++) {
    const joined = await call(path + '/join', undefined, {name: 'P' + i, ...(settings.afterDark ? {adultConfirmed: true} : {})});
    if (joined.status === 201) keys.push(joined.data.key);
  }
  // Keep everyone "connected" by reading state.
  const phasesSeen = new Set();
  let stuck = 0;
  for (let step = 0; step < 60 && !exited; step++) {
    const hostState = (await call(path, host, undefined, 'GET')).data;
    if (!hostState?.phase) { console.log('STATE FAIL', mode, JSON.stringify(hostState).slice(0, 200)); break; }
    const tag = hostState.phase + ':' + (hostState.party?.stage ?? hostState.party?.phase ?? '');
    const fresh = !phasesSeen.has(tag);
    phasesSeen.add(tag);
    if (fresh) {
      for (const [who, key] of [['host', host], ['p0', keys[0]], ['p1', keys[1]], ['anon', undefined], ['bad', 'nope']]) {
        const state = key && key !== 'nope' ? (await call(path, key, undefined, 'GET')).data : hostState;
        for (let n = 0; n < (who === 'anon' || who === 'bad' ? 25 : 90); n++) {
          let route = pick(routes);
          if (hostState.phase === 'lobby' && step === 0 && ['configure', 'playlist', 'browse', 'marble/enter', 'content-resolve'].includes(route) && Math.random() < .8) route = pick(['party', 'answer', 'ready', 'bank', 'card-table']);
          if (route === 'content-resolve' || route.startsWith('marble/') || route === 'configure' || route === 'playlist' || route === 'join') { if (Math.random() < .7) continue; }
          const body = fuzzBody(state?.phase ? state : hostState);
          const result = await call(path + '/' + route, key, body);
          if (result.status >= 500 || result.status === 0) note(mode, tag, route, who, body, result);
        }
      }
      // GET routes
      for (const get of ['', '/recap', '/content-safety', '/race-replay', '/keep', '/avatar/x', '/avatar/__proto__', '/marble', '/live?x=1']) {
        if (get.startsWith('/live')) continue;
        for (const key of [host, keys[0], undefined]) {
          const result = await call(path + get, key, undefined, 'GET');
          if (result.status >= 500 || result.status === 0) note(mode, tag, 'GET ' + get, key === host ? 'host' : key ? 'p0' : 'anon', {}, result);
        }
      }
    }
    // Make progress: players act plausibly, then host advances.
    const before = hostState.revision + ':' + hostState.phase + ':' + hostState.index;
    const now = (await call(path, host, undefined, 'GET')).data;
    if (!now?.phase) break;
    if (now.marblePreview) { const m = (await call(path + '/marble', host, undefined, 'GET')).data; await call(path + '/marble/exit', host, {heat: m?.heat}); }
    if (now.phase === 'lobby') {
      if (now.picker || now.gathering) { await call(path + '/browse', host, {game: now.game, open: true, skipIntro: true}); await call(path + '/configure', host, {...settings, game: now.game}); }
      if (now.welcome) await call(path + '/welcome', host, {game: now.game, action: 'end'});
      if (now.briefing) await call(path + '/briefing', host, {game: now.game, action: 'skip'});
    }
    if (now.pausedAt) await call(path + '/pause', host, {...stamps(now), paused: false});
    for (const key of keys) {
      const state = (await call(path, key, undefined, 'GET')).data;
      if (!state?.phase) continue;
      const s = stamps(state);
      if (state.phase === 'question' && state.question) {
        const q = state.question;
        const option = q.type === 'estimate' ? Math.floor(Math.random() * 100) : q.type === 'order' ? q.options.map((_, i) => i) : Math.floor(Math.random() * (q.options?.length ?? 2));
        await call(path + '/answer', key, {...s, option});
      } else if (state.phase === 'ready') {
        await call(path + '/roll', key, s);
      } else if (state.phase?.startsWith('race') && state.race?.own?.question) {
        await call(path + '/race-answer', key, {...s, option: Math.floor(Math.random() * 4)});
      } else {
        for (const body of [{text: 'A reply ' + Math.random().toString(36).slice(2, 7)}, {option: Math.floor(Math.random() * 3)}, {vote: 0}, {option: 0}, {option: 1}, {action: 'correct'}, {action: 'pass'}, {choice: 'higher'}, {pick: 0}]) {
          await call(path + '/party', key, {...s, ...body});
        }
        await call(path + '/bank', key, {...s, action: pick(['draw', 'higher', 'lower', 'bank', 'keep'])});
      }
    }
    const after = (await call(path, host, undefined, 'GET')).data;
    if (after?.phase === 'ready') await call(path + '/roll', host, stamps(after));
    else { const moved = await call(path + "/advance", host, {...stamps(after)}); if (moved.status >= 400 && stuck > 4) console.log("ADVANCE", mode, after.phase, moved.status, JSON.stringify(moved.data)); }
    await delay(after?.phase === 'rolling' && mode === 'wheel' ? 3000 : after?.phase === 'rolling' || after?.phase?.startsWith('race') ? 700 : 30);
    const end = (await call(path, host, undefined, 'GET')).data;
    const moved = end?.revision + ':' + end?.phase + ':' + end?.index;
    stuck = moved === before ? stuck + 1 : 0;
    if (stuck > 6) break;
    if (end?.phase === 'finished' && phasesSeen.has('finished:')) {
      // fuzz rematch / playlist-next at the end
      for (let n = 0; n < 40; n++) {
        const route = pick(['rematch', 'playlist/next', 'ceremony', 'race-replay']);
        if (route === 'rematch' && Math.random() < .6) continue;
        const body = fuzzBody(end);
        const result = await call(path + '/' + route, pick([host, keys[0]]), body);
        if (result.status >= 500 || result.status === 0) note(mode, 'finished', route, 'ctl', body, result);
      }
      break;
    }
  }
  console.log(mode.padEnd(14), [...phasesSeen].join(' '));
}

for (const [mode] of modes) {
  if (only && !only.includes(mode)) continue;
  await playMode(mode);
  if (exited) break;
}
console.log('\n=== FINDINGS', findings.size);
for (const {id, body} of findings.values()) console.log(id, '\n   ', body);
console.log('\n=== STDERR (unique lines)');
const lines = new Map();
for (const row of stderr.split('\n')) if (row.trim()) lines.set(row, (lines.get(row) ?? 0) + 1);
for (const [row, count] of [...lines].slice(0, 80)) console.log(count, row.slice(0, 300));
server.kill();
if (findings.size || exited || lines.size) { console.error('FAIL: the fuzz found a server fault.'); process.exit(1); }
console.log('PASS: no 5xx reply, server fault or exit from fuzzed requests' + (only ? ' in ' + only.join(', ') : ' in every game') + '.');
