// Code sweep, 1 December 2026: play every game with markup-shaped player names and replies while a TV page and a
// phone page watch. Fails if any of that text becomes markup on either screen, if a page throws, or if a screen
// cannot draw a room update. Also reports console warnings and the longest tasks on a CPU-throttled TV
// (THROTTLE=6 by default, to imitate a streaming stick; headless Chromium draws 3D in software, so the 3D
// screens read far slower here than on a TV with a graphics chip).
// Run: CHROME_BIN=/opt/pw-browsers/chromium node scripts/hostile-text-browser.mjs [mode,mode]   (starts its own server)
import {chromium} from 'playwright';
import {setTimeout as delay} from 'node:timers/promises';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import { rollKeys } from './wheel-spinners.mjs';
const repo = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const only = process.argv[2]?.split(',');
const server = spawn(process.execPath, ['server.js'], {cwd: repo, env: {...process.env, PORT: '0', PUBLIC_URL: '', ROOMS_PER_MINUTE: '100000', JOINS_PER_ROOM_PER_MINUTE: '100000',
  BLUFF_UNMASK_MS: '300', RACE_LENGTH_SCALE: '.05', KNOCKOUT_PER_LEVEL: '1'}, stdio: ['ignore', 'pipe', 'inherit']});
const [line] = await once(server.stdout, 'data');
const site = String(line).match(/http:\/\/localhost:\d+/)[0];
const throttle = Number(process.env.THROTTLE ?? 6);
const {modes, minimumPlayers} = await import(repo + '/public/game-config.js');
const {queuedSettings} = await import(repo + '/public/game-night.js');

const names = ['<img src onerror=__x=1>', '"><b id=xq>x', "'><b id=xs>x", '"onclick=__x=4 a="', "'onclick=__x=5 a='", 'Zo & <i id=xi>Co</i>'];
const text = '<img src=x onerror="window.__x=9"><b id=xr>r</b>"\'';
async function call(path, key, body, method = 'POST') {
  const response = await fetch(site + '/api/rooms' + path, {method, headers: {'content-type': 'application/json', ...(key ? {'x-game-key': key} : {})}, body: method === 'GET' ? undefined : JSON.stringify(body)});
  const raw = await response.text();
  let data; try { data = JSON.parse(raw); } catch { data = raw; }
  return {status: response.status, data};
}
const stamps = state => {
  const party = state.party ?? {};
  return {game: state.game, index: state.index, phase: state.phase, step: party.step, lobbyVersion: state.lobbyVersion, clockVersion: state.clockVersion, questionVersion: state.questionVersion,
    version: party.version, round: party.round, raceRound: state.league?.round, punchlineVersion: party.show?.version, questionId: state.race?.own?.question?.id, night: party.night, handVersion: party.handVersion, turn: party.turn};
};
const idsIn = value => {
  const found = [];
  const walk = item => { if (!item || typeof item !== 'object') return; if (Array.isArray(item)) return item.forEach(walk); if (typeof item.id === 'string') found.push(item.id); Object.values(item).forEach(walk); };
  walk(value);
  return [...new Set(found)];
};

const browser = await chromium.launch({headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage']});
const report = {xss: [], errors: new Map(), long: []};
const noteError = (where, message) => { const key = message.slice(0, 220); const entry = report.errors.get(key) ?? {count: 0, where: new Set()}; entry.count++; entry.where.add(where); report.errors.set(key, entry); };

async function open(kind, session, mode, tagRef) {
  const context = await browser.newContext(kind === 'tv' ? {viewport: {width: 1280, height: 720}} : {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  await context.addInitScript(saved => {
    sessionStorage.setItem('quizmas-session', JSON.stringify(saved));
    window.__long = [];
    try { new PerformanceObserver(list => { for (const entry of list.getEntries()) window.__long.push(Math.round(entry.duration)); }).observe({type: 'longtask', buffered: true}); } catch {}
  }, session);
  const page = await context.newPage();
  page.on('pageerror', error => noteError(`${kind} ${mode} ${tagRef.tag}`, 'pageerror: ' + error.message + ' ' + (error.stack ?? '').split('\n').slice(1, 3).join(' | ')));
  page.on('console', message => { if (['error', 'warning'].includes(message.type())) noteError(`${kind} ${mode} ${tagRef.tag}`, message.type() + ': ' + message.text() + ' ' + (message.location()?.url ?? '').replace(site, '')); });
  page.on('requestfailed', request => { const failure = request.failure()?.errorText ?? ''; if (!/ERR_ABORTED/.test(failure)) noteError(`${kind} ${mode} ${tagRef.tag}`, 'requestfailed: ' + request.url().replace(site, '') + ' ' + failure); });
  page.on('response', response => { if (response.status() >= 400 && !/\/api\//.test(response.url())) noteError(`${kind} ${mode} ${tagRef.tag}`, 'http ' + response.status() + ' ' + response.url().replace(site, '')); });
  if (kind === 'tv' && throttle > 1) { const cdp = await context.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', {rate: throttle}); }
  await page.goto(site, {waitUntil: 'domcontentloaded'});
  return {page, context};
}
async function inspect(kind, page, mode, tag) {
  let result;
  try {
    result = await page.evaluate(() => {
      const hits = [...document.querySelectorAll('#xq, #xs, #xi, #xr, [onclick*="__x"], img[onerror], [a]')].map(el => el.outerHTML.slice(0, 160) + ' IN ' + (el.parentElement?.className || el.parentElement?.tagName));
      const long = window.__long.splice(0);
      return {x: window.__x, hits, long, text: document.querySelector('#app')?.innerText.length ?? 0};
    });
  } catch (error) { noteError(`${kind} ${mode} ${tag}`, 'evaluate failed: ' + error.message.split('\n')[0]); return; }
  if (result.x || result.hits.length) report.xss.push(`${kind} ${mode} ${tag}: __x=${result.x} ${result.hits.slice(0, 3).join(' || ')}`);
  if (result.long.length) report.long.push({kind, mode, tag, max: Math.max(...result.long), sum: result.long.reduce((a, b) => a + b, 0), count: result.long.length});
  if (!result.text) noteError(`${kind} ${mode} ${tag}`, 'blank #app');
}

async function playMode(mode) {
  const settings = {...queuedSettings(mode, 'club')};
  if (mode === 'board') Object.assign(settings, {playStyle: 'individual'});
  const created = await call('', undefined, settings);
  if (created.status !== 201) { console.log('CREATE FAIL', mode, JSON.stringify(created.data)); return; }
  const {code, host} = created.data;
  const path = '/' + code;
  const keys = [];
  const need = Math.min(names.length, Math.max(4, minimumPlayers(mode) + 1));
  for (let i = 0; i < need; i++) {
    const joined = await call(path + '/join', undefined, {name: names[i], ...(settings.afterDark ? {adultConfirmed: true} : {})});
    if (joined.status === 201) keys.push(joined.data.key); else console.log('JOIN FAIL', mode, names[i], JSON.stringify(joined.data));
  }
  const tagRef = {tag: 'lobby'};
  const tv = await open('tv', {code, key: host, host: true}, mode, tagRef);
  const phone = await open('phone', {code, key: keys[0], host: false}, mode, tagRef);
  await delay(1500);
  const seen = new Set();
  let stuck = 0;
  for (let step = 0; step < 45; step++) {
    const hostState = (await call(path, host, undefined, 'GET')).data;
    if (!hostState?.phase) break;
    tagRef.tag = hostState.phase + (hostState.party?.stage ? ':' + hostState.party.stage : '');
    seen.add(tagRef.tag);
    await delay(450);
    await inspect('tv', tv.page, mode, tagRef.tag);
    await inspect('phone', phone.page, mode, tagRef.tag);
    const before = hostState.revision + ':' + hostState.phase + ':' + hostState.index;
    if (hostState.phase === 'lobby') {
      if (hostState.picker || hostState.gathering) { await call(path + '/browse', host, {game: hostState.game, open: true, skipIntro: true}); await call(path + '/configure', host, {...settings, game: hostState.game}); }
      if (hostState.welcome) await call(path + '/welcome', host, {game: hostState.game, action: 'end'});
      if (hostState.briefing) await call(path + '/briefing', host, {game: hostState.game, action: 'skip'});
    }
    for (const key of keys) {
      const state = (await call(path, key, undefined, 'GET')).data;
      if (!state?.phase) continue;
      const s = stamps(state);
      const others = idsIn(state.party).filter(id => id !== state.player?.id);
      const other = others[Math.floor(Math.random() * others.length)];
      if (state.phase === 'question' && state.question) {
        const q = state.question;
        const option = q.type === 'estimate' ? Math.floor(Math.random() * 100) : q.type === 'order' ? q.options.map((_, i) => i) : Math.floor(Math.random() * (q.options?.length ?? 2));
        await call(path + '/answer', key, {...s, option});
      } else if (state.phase === 'ready') {
        await call(path + '/predict', key, {...s, guess: 'high'});
      } else if (state.phase?.startsWith('race') && state.race?.own?.question) {
        await call(path + '/race-answer', key, {...s, option: Math.floor(Math.random() * 4)});
      } else if (state.bank) {
        await call(path + '/bank', key, {...s, type: 'keep'});
        await call(path + '/bank', key, {...s, type: 'predict', direction: 'higher'});
      } else if (state.phase !== 'lobby' && state.phase !== 'finished') {
        for (const body of [{action: 'write', text}, {action: 'card', option: 0}, {action: 'poll', option: 0}, {action: 'guess', option: 0}, {action: 'guess', text}, {action: 'vote', id: other}, {action: 'vote', option: 0}, {action: 'ready'},
          {action: 'night', id: other}, {action: 'answer', option: 0}, {action: 'advice', option: 0}, {action: 'start'}, {action: 'result', result: 'correct'}, {action: 'judge', track: 0}, {action: 'pick', tile: state.party?.tiles?.find?.(tile => !tile.used)?.id},
          {action: 'stroke', colour: '#17223d', weight: 4, points: [[10, 10], [500, 500]]}, {text}]) {
          await call(path + '/party', key, {...s, ...body});
        }
      }
    }
    const after = (await call(path, host, undefined, 'GET')).data;
    if (after?.phase === 'ready') for (const key of await rollKeys(site, code, host, keys, after)) await call(path + '/roll', key, stamps(after));
    else if (after?.phase === 'finished') { await delay(600); await inspect('tv', tv.page, mode, 'finished'); await inspect('phone', phone.page, mode, 'finished'); await call(path + '/ceremony', host, {game: after.game}); await delay(900); tagRef.tag = 'finished:results'; await inspect('tv', tv.page, mode, tagRef.tag); await inspect('phone', phone.page, mode, tagRef.tag); break; }
    else await call(path + '/advance', host, stamps(after));
    // The wheel spins for several seconds and then holds up its result.
    await delay(after?.phase === 'rolling' && mode === 'wheel' ? 3000 : after?.phase === 'rolling' || after?.phase?.startsWith('race') ? 900 : 60);
    const end = (await call(path, host, undefined, 'GET')).data;
    stuck = end?.revision + ':' + end?.phase + ':' + end?.index === before ? stuck + 1 : 0;
    if (stuck > 3) break;
  }
  console.log(mode.padEnd(14), [...seen].join(' '));
  await tv.context.close();
  await phone.context.close();
}

for (const [mode] of modes) {
  if (only && !only.includes(mode)) continue;
  try { await playMode(mode); } catch (error) { console.log('MODE FAIL', mode, error.message.split('\n')[0]); }
}
console.log('\n=== INJECTED MARKUP', report.xss.length);
for (const row of report.xss) console.log(row);
console.log('\n=== ERRORS AND WARNINGS', report.errors.size);
for (const [message, {count, where}] of report.errors) console.log(count + 'x', message, '\n     at:', [...where].slice(0, 6).join('; '));
console.log('\n=== LONG TASKS (TV throttled ' + throttle + 'x), worst 25 by max');
for (const row of report.long.filter(row => row.kind === 'tv').sort((a, b) => b.max - a.max).slice(0, 25)) console.log(String(row.max).padStart(6) + 'ms max', String(row.sum).padStart(6) + 'ms total', row.count + ' tasks', row.mode, row.tag);
console.log('\n=== LONG TASKS (phone, unthrottled), worst 10');
for (const row of report.long.filter(row => row.kind === 'phone').sort((a, b) => b.max - a.max).slice(0, 10)) console.log(String(row.max).padStart(6) + 'ms max', row.mode, row.tag);
await browser.close();
server.kill();
const faults = [...report.errors.keys()].filter(message => /^pageerror|could not draw a room update|blank #app|evaluate failed/.test(message));
if (report.xss.length || faults.length) { console.error('FAIL: ' + report.xss.length + ' injected markup finding(s), ' + faults.length + ' page fault(s).'); process.exit(1); }
console.log('PASS: no player text became markup and no page fault on the TV or a phone' + (only ? ' in ' + only.join(', ') : ' in every game') + '.');
