// "Report a problem" for invited testers (13 December 2026): validation, scrubbing, the rate limit and its bound,
// the single log line (no IP, no full browser string), and the form's choices and entry points.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import express from 'express';
import {
  FEEDBACK_PATH, LOG_PREFIX, cleanText, createFeedbackHandler, feedbackBudget, feedbackLogLine, readFeedback, scrubText, uaFamily,
} from '../tester-feedback.js';
import { FEEDBACK_TEXT_MAX, feedbackDeviceIds, feedbackGameIds, playAgainIds } from '../public/feedback-options.js';
import { PRIVACY_LINE, THANKS_LINE, feedbackFormView, guessDevice, missingAnswer, sendFeedback } from '../public/tester-feedback.js';
import { releasedGameIds } from '../released-games.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const valid = { game: 'bank', device: 'phone', didWhat: 'Pressed Higher on my phone.', whatHappened: 'The card did not turn over.', playAgain: 'yes' };
const androidChrome = 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A.240805.005) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.135 Mobile Safari/537.36';
const fireTv = 'Mozilla/5.0 (Linux; Android 9; AFTKA Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 JambaloopTV/1.4';

test('the form offers every released game, Marble Race, Home / joining and Other, and fixed device and play-again choices', () => {
  assert.deepEqual(feedbackGameIds, ['home', ...releasedGameIds, 'marble', 'other']);
  assert.deepEqual(feedbackDeviceIds, ['phone', 'tablet', 'tv', 'laptop', 'other']);
  assert.deepEqual(playAgainIds, ['yes', 'maybe', 'no']);
  assert.equal(FEEDBACK_TEXT_MAX, 500);
});

test('a good report passes with only the five known fields', () => {
  assert.deepEqual(readFeedback(valid), { report: valid });
  // Anything else a caller sends is dropped, never logged.
  const { report } = readFeedback({ ...valid, name: 'Sam', email: 'sam@example.com', code: '123456', key: 'a'.repeat(36), ip: '203.0.113.9', __proto__: { polluted: true } });
  assert.deepEqual(Object.keys(report).sort(), ['device', 'didWhat', 'game', 'playAgain', 'whatHappened']);
  assert.equal(JSON.stringify(report).includes('Sam'), false);
  // Play again is optional.
  for (const playAgain of [undefined, null, '']) assert.equal(readFeedback({ ...valid, playAgain }).report.playAgain, null);
});

test('unknown choices, missing answers and non-text answers are refused with a clear message', () => {
  const cases = [
    [undefined, /form/], [null, /form/], [[valid], /form/], ['text', /form/],
    [{ ...valid, game: 'poker' }, /which game/], [{ ...valid, game: undefined }, /which game/], [{ ...valid, game: ['bank'] }, /which game/],
    [{ ...valid, device: 'fridge' }, /which device/], [{ ...valid, device: 'PHONE' }, /which device/],
    [{ ...valid, didWhat: '   ' }, /what you were doing/], [{ ...valid, whatHappened: '' }, /what happened/],
    [{ ...valid, whatHappened: { text: 'x' } }, /words/], [{ ...valid, didWhat: 42 }, /words/],
    [{ ...valid, playAgain: 'definitely' }, /yes, maybe or no/],
  ];
  for (const [body, message] of cases) {
    const result = readFeedback(body);
    assert.equal(result.report, undefined, JSON.stringify(body));
    assert.match(result.error, message, JSON.stringify(body));
  }
});

test('contact details, room codes, handles and keys are replaced with [removed]; ordinary numbers stay', () => {
  const removed = [
    'mail me at sam.smith+test@example.co.uk please', 'call 07700 900123', 'or +44 (0)20 7946 0958', 'room 123456 froze',
    'code 123 456 again', 'room １２３４５６', 'my insta is @sam_plays', 'key 0f1e2d3c4b5a69788796a5b4c3d2e1f00f1e2d3c',
  ];
  for (const text of removed) {
    const clean = cleanText(text);
    assert.match(clean, /\[removed\]/, text);
    assert.doesNotMatch(clean, /\d{6}|@\w|example\.co|0f1e2d/, text);
  }
  for (const text of ['I had 3 lives at level 5', 'At 10:30pm on round 2 of 10', 'scored 1,250 points', 'the TV said 45%', 'me @ home']) {
    assert.equal(cleanText(text), text);
  }
  assert.equal(scrubText('Join 654321 now'), 'Join [removed] now');
});

test('text is trimmed, kept on one line, stripped of control and invisible characters and capped at 500 characters', () => {
  assert.equal(cleanText('  first\nsecond\r\n\tthird  '), 'first second third');
  assert.equal(cleanText('a\u0000b\u0007c‮d​e﻿f g'), 'abcdef g');
  assert.equal(cleanText(undefined), '');
  assert.equal(cleanText(7), undefined);
  const long = cleanText('😀'.repeat(800));
  assert.equal(Array.from(long).length, FEEDBACK_TEXT_MAX);
  assert.equal(Array.from(cleanText('word '.repeat(300))).length <= FEEDBACK_TEXT_MAX, true);
});

test('the log line is one JSON line with the report, build and a browser family, and never an IP or the full browser string', () => {
  const line = feedbackLogLine(readFeedback({ ...valid, whatHappened: 'froze\nagain "quoted"' }).report, { build: 'abc123def456', userAgent: androidChrome, now: Date.UTC(2026, 11, 13, 20, 15) });
  assert.ok(line.startsWith(LOG_PREFIX));
  assert.equal(line.includes('\n'), false);
  const entry = JSON.parse(line.slice(LOG_PREFIX.length));
  assert.deepEqual(Object.keys(entry), ['at', 'game', 'device', 'didWhat', 'whatHappened', 'playAgain', 'build', 'browser']);
  assert.equal(entry.at, '2026-12-13T20:15:00.000Z');
  assert.equal(entry.whatHappened, 'froze again "quoted"');
  assert.equal(entry.build, 'abc123def456');
  assert.equal(entry.browser, 'Android phone · Chrome');
  for (const part of ['Mozilla', 'Pixel 8', 'AP2A', '131.0', 'AppleWebKit']) assert.equal(line.includes(part), false, part);
  assert.equal(uaFamily(fireTv), 'Jambaloop TV app · Chrome');
  assert.equal(uaFamily('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'), 'iPhone · Safari');
  assert.equal(uaFamily('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0'), 'Windows · Firefox');
  assert.equal(uaFamily('<script>alert(1)</script> made-up agent 203.0.113.9'), 'Unknown device · Other browser');
  assert.equal(uaFamily(undefined), 'Unknown device · Other browser');
});

async function feedbackApp(t, options) {
  const lines = [];
  const app = express();
  app.set('trust proxy', true);
  app.post(FEEDBACK_PATH, express.json({ limit: '4kb' }), createFeedbackHandler({ build: 'test-build', log: line => lines.push(line), ...options }));
  const server = app.listen(0);
  await once(server, 'listening');
  t.after(() => server.close());
  const origin = `http://127.0.0.1:${server.address().port}`;
  const post = (body, { ip = '203.0.113.9', type = 'application/json', agent = androidChrome } = {}) => fetch(origin + FEEDBACK_PATH, {
    method: 'POST', headers: { 'content-type': type, 'x-forwarded-for': ip, 'user-agent': agent }, body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { lines, post };
}

test('the endpoint thanks the tester, logs one line without the IP, and refuses non-JSON and bad reports', async t => {
  const { lines, post } = await feedbackApp(t);
  const ok = await post({ ...valid, roomCode: '482913', name: 'Sam' });
  assert.equal(ok.status, 200);
  assert.match((await ok.json()).message, /Thank you/);
  assert.equal(ok.headers.get('cache-control'), 'no-store');
  assert.equal(lines.length, 1);
  assert.ok(lines[0].startsWith(LOG_PREFIX));
  for (const secret of ['203.0.113.9', '482913', 'Sam', 'Pixel', 'roomCode']) assert.equal(lines[0].includes(secret), false, secret);
  const entry = JSON.parse(lines[0].slice(LOG_PREFIX.length));
  assert.equal(entry.build, 'test-build');
  assert.equal(entry.game, 'bank');

  const plain = await post('game=bank', { type: 'text/plain', ip: '198.51.100.1' });
  assert.equal(plain.status, 400);
  assert.match((await plain.json()).error, /Report a problem form/);
  const wrong = await post({ ...valid, device: 'toaster' }, { ip: '198.51.100.1' });
  assert.equal(wrong.status, 400);
  assert.match((await wrong.json()).error, /which device/);
  const list = await post([valid], { ip: '198.51.100.1' });
  assert.equal(list.status, 400);
  assert.equal(lines.length, 1, 'nothing refused is logged');
});

test('each sender may send five reports in ten minutes, then waits', async t => {
  const { lines, post } = await feedbackApp(t);
  for (let i = 0; i < 5; i++) assert.equal((await post(valid, { ip: '192.0.2.10' })).status, 200);
  const limited = await post(valid, { ip: '192.0.2.10' });
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get('retry-after')) > 500);
  assert.match((await limited.json()).error, /wait a few minutes/);
  assert.equal((await post(valid, { ip: '192.0.2.11' })).status, 200, 'another sender is not held up');
  assert.equal(lines.length, 6);
});

test('the sender counter is bounded: it never remembers more senders than its limit', async t => {
  const budget = feedbackBudget({ senders: 3 });
  const { lines, post } = await feedbackApp(t, { budget });
  for (const ip of ['192.0.2.1', '192.0.2.2', '192.0.2.3']) assert.equal((await post(valid, { ip })).status, 200);
  for (const ip of ['192.0.2.4', '192.0.2.5', '192.0.2.6', '192.0.2.7']) assert.equal((await post(valid, { ip })).status, 429, ip);
  assert.equal(budget.size(), 3);
  assert.equal(lines.length, 3);
  // Once the window has passed, old senders are swept out and room is made again.
  const later = feedbackBudget({ senders: 2, windowMs: 1000 });
  later.retryIn('a', 0); later.retryIn('b', 0);
  assert.ok(later.retryIn('c', 500) > 0);
  assert.equal(later.retryIn('c', 1500), 0);
  assert.equal(later.size(), 1);
});

test('on the real server: the build id is logged, a big body is refused and the global game parser is bypassed', async t => {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, PORT: '0', PUBLIC_URL: '', RENDER_EXTERNAL_URL: '', ROOM_SEAL_KEY: '', RENDER_GIT_COMMIT: 'feedc0ffee1234567890', NODE_OPTIONS: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  t.after(() => child.kill('SIGTERM'));
  let output = '';
  child.stdout.on('data', chunk => { output += chunk; });
  child.stderr.on('data', chunk => { output += chunk; });
  while (!/localhost:\d+/.test(output)) {
    if (child.exitCode !== null) throw new Error('server exited: ' + output);
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  const origin = output.match(/http:\/\/localhost:\d+/)[0];
  const post = body => fetch(origin + FEEDBACK_PATH, { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': fireTv }, body });
  const ok = await post(JSON.stringify({ ...valid, device: 'tv', game: 'home' }));
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('x-jambaloop-build'), 'feedc0ffee12');
  const big = await post(JSON.stringify({ ...valid, whatHappened: 'x'.repeat(6000) }));
  assert.equal(big.status, 413);
  const broken = await post('{"game":');
  assert.equal(broken.status, 400);
  for (let i = 0; i < 40 && !output.includes(LOG_PREFIX); i++) await new Promise(resolve => setTimeout(resolve, 25));
  const lines = output.split('\n').filter(line => line.startsWith(LOG_PREFIX));
  assert.equal(lines.length, 1);
  const entry = JSON.parse(lines[0].slice(LOG_PREFIX.length));
  assert.equal(entry.build, 'feedc0ffee12');
  assert.equal(entry.browser, 'Jambaloop TV app · Chrome');
  assert.equal(entry.device, 'tv');
  assert.equal(lines[0].includes('127.0.0.1') || lines[0].includes('::1') || lines[0].includes('AFTKA'), false);
});

test('the form asks only the agreed questions and says not to include names, contact details or room codes', () => {
  assert.equal(PRIVACY_LINE, 'Please don’t include names, contact details or room codes.');
  const html = feedbackFormView({ game: 'bank', device: 'tv' });
  assert.ok(html.includes(PRIVACY_LINE));
  const names = [...new Set([...html.matchAll(/\sname="([^"]+)"/g)].map(match => match[1]))].sort();
  assert.deepEqual(names, ['device', 'didWhat', 'game', 'playAgain', 'whatHappened']);
  assert.doesNotMatch(html, /type="(?:file|email|tel)"|capture=|<img|name="(?:name|code|room|email|phone)"/);
  assert.equal([...html.matchAll(/maxlength="500"/g)].length, 2);
  assert.match(html, /<option value="bank" selected>Bank<\/option>/);
  assert.match(html, /value="tv" checked/);
  for (const id of feedbackGameIds) assert.ok(html.includes(`<option value="${id}"`), id);
  // Labels for every control.
  for (const id of ['feedback-game', 'feedback-didWhat', 'feedback-whatHappened']) assert.match(html, new RegExp(`<label for="${id}">`));
  assert.equal([...html.matchAll(/<legend>/g)].length, 2);
  // Text typed earlier comes back escaped.
  assert.match(feedbackFormView({ values: { didWhat: '<b>hi</b>' } }), /&lt;b&gt;hi&lt;\/b&gt;<\/textarea>/);
});

test('the form checks answers before sending and keeps the text when sending fails', async () => {
  assert.deepEqual(missingAnswer({ device: 'phone', didWhat: 'a', whatHappened: 'b' })[0], 'game');
  assert.deepEqual(missingAnswer({ game: 'bank', didWhat: 'a', whatHappened: 'b' })[0], 'device');
  assert.deepEqual(missingAnswer({ game: 'bank', device: 'phone', whatHappened: 'b' })[0], 'didWhat');
  assert.deepEqual(missingAnswer({ game: 'bank', device: 'phone', didWhat: 'a' })[0], 'whatHappened');
  assert.equal(missingAnswer(valid), undefined);
  let sent;
  assert.equal(await sendFeedback(valid, { fetcher: async (url, init) => { sent = [url, init]; return new Response('{}', { status: 200 }); } }), THANKS_LINE);
  assert.equal(sent[0], '/api/feedback');
  assert.equal(sent[1].method, 'POST');
  assert.equal(sent[1].headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(sent[1].body), valid);
  await assert.rejects(sendFeedback(valid, { fetcher: async () => { throw new TypeError('Failed to fetch'); }, online: false }), /offline.*still here/);
  await assert.rejects(sendFeedback(valid, { fetcher: async () => { throw new TypeError('Failed to fetch'); }, online: true }), /still here/);
  await assert.rejects(sendFeedback(valid, { fetcher: async () => Response.json({ error: 'Please wait a few minutes, then try again.' }, { status: 429 }) }), /wait a few minutes/);
  await assert.rejects(sendFeedback(valid, { fetcher: async () => new Response('<html>', { status: 502 }) }), /still here/);
});

test('the device is guessed from the browser and can be changed', () => {
  const env = (userAgent, { touch = 5, fine = false, width = 400, height = 800 } = {}) => ({
    navigator: { userAgent, maxTouchPoints: touch }, screen: { width, height }, location: { search: '' },
    matchMedia: query => ({ matches: query.includes('fine') ? fine : query.includes('coarse') }),
  });
  assert.equal(guessDevice(env(fireTv, { touch: 0, width: 1920, height: 1080 })), 'tv');
  assert.equal(guessDevice(env(androidChrome)), 'phone');
  assert.equal(guessDevice(env('Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 Chrome/131 Safari/537.36')), 'tablet');
  assert.equal(guessDevice(env('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) Safari/604.1')), 'tablet');
  assert.equal(guessDevice(env('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', { touch: 0, fine: true, width: 1440, height: 900 })), 'laptop');
});

test('entry points: phone home, How to play, room safety and the Help page; loaded only when opened', () => {
  assert.match(read('public/phone-home.js'), /data-action="report-problem">Report a problem<\/button>/);
  // The phone home stays one screen: the link gives way where there is no spare line.
  assert.match(read('public/player-experience.css'), /@media \(max-height: 480px\) \{\n  html\.mobile-deck \.phone-home \.phone-home-report \{ display: none; \}\n\}/);
  // The TV and laptop home: How to play, beside Help and support at the foot of the guide (the page footer is
  // hidden on every screen, and a header link pushed Host a party out of the remote's reach).
  assert.match(read('public/site-guide.js'), /data-action="report-problem">Report a problem<\/button>/);
  assert.match(read('public/room-safety.js'), /data-action="report-problem">Report a problem<\/button>/);
  const support = read('public/support.html');
  assert.match(support, /data-report-problem hidden>Report a problem<\/button>/);
  assert.match(support, /Please don’t include names, contact details or room codes\./);
  assert.match(read('public/service-pages.js'), /import\('\.\/tester-feedback\.js'\)/);
  const app = read('public/app.js');
  assert.match(app, /if \(action === 'report-problem'\)/);
  assert.match(app, /onDemand\.module\('tester-feedback'\)\?\.openTesterFeedback\(\{game:feedbackGame\(\), trigger\}\)/);
  assert.doesNotMatch(app, /from '\.\/tester-feedback\.js'/);
  assert.match(read('public/view-loader.js'), /'tester-feedback': \(\) => import\('\.\/tester-feedback\.js'\)/);
  // The service worker leaves every POST (and so every report) to the network, uncached.
  const worker = read('public/sw.js');
  assert.match(worker, /if \(request\.mode !== 'navigate' \|\| request\.method !== 'GET'\) return;/);
  assert.doesNotMatch(worker, /feedback/);
});
