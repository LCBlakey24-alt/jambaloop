// Plays whole games on a real TV page with Sound on, and lists every sound the TV starts and every audio or video file it
// asks for. The players are moved through the ordinary API, as their phones would move them.
//   SITE=http://127.0.0.1:PORT node scripts/sound-check-browser.mjs [mode ... | all] [--out=file.json] [--quick] [--report] [--together=1]
// With no names it plays one game of each kind; "all" plays every open game and Fork in the Tracks (about 20 minutes).
// Two games are played at a time, which keeps it inside GitHub's time limit. --quick leaves out the wait for a clock to run down. --report prints what is wrong instead of failing.
// It also measures how loud the TV is, ten times a second, and says how long it was ever quiet, and how long only the
// music played (owner, 23 December 2026: "avoid any long pauses with no noise … anytime something happens, a sound effect").
// It fails if a voice or a film is asked for, if the device's own voice is used, or if a moment every game has is silent.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { openGameIds } from '../public/game-config.js';
import { queuedSettings } from '../public/night-settings.js';
import { timerFieldsFor } from '../public/play-controls.js';
import { gameMoments, tableEntry } from '../public/sound-plan.js';
import { keepTestSeatsOnline } from './keep-test-seats.mjs';
import { rollKeys } from './wheel-spinners.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const flags = process.argv.slice(2).filter(arg => arg.startsWith('--'));
const only = process.argv.slice(2).filter(arg => !arg.startsWith('--'));
const quick = flags.includes('--quick'), report = flags.includes('--report');
const file = flags.find(flag => flag.startsWith('--out='))?.slice(6);
const pause = ms => new Promise(done => setTimeout(done, ms));

async function request(path, { body, key } = {}) {
  const response = await fetch(site + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key ? { 'x-game-key': key } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
}

// Runs in the TV page before anything else: every way the page can make a sound writes a line in window.heard.
function listen() {
  window.heard = [];
  const names = new WeakMap(), note = (kind, name, more = {}) => window.heard.push({ t: Date.now(), kind, name, ...more });
  const from = url => { try { return new URL(url, location.href).pathname.replace(/^\/audio\//, ''); } catch { return String(url); } };
  const readBytes = Response.prototype.arrayBuffer;
  Response.prototype.arrayBuffer = async function () { const data = await readBytes.call(this); names.set(data, from(this.url)); return data; };
  const decode = BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData = async function (data, ...rest) {
    const name = names.get(data), buffer = await decode.call(this, data, ...rest);
    if (name) names.set(buffer, name);
    return buffer;
  };
  // A sound made in code has no file, so it is known by the function that made it.
  const maker = () => new Error().stack.split('\n').map(line => /at (?:async )?(?:Object\.)?([\w$.]+) \(/.exec(line)?.[1])
    .filter(name => name && !/^(maker|start|listen|AudioScheduledSourceNode|OscillatorNode|AudioBufferSourceNode)/.test(name)).find(name => /^(play|quizRace|roll|land|crash|tone)/i.test(name)) ?? 'tone';
  // Several notes started together are one sound.
  const together = new Set();
  for (const type of [AudioBufferSourceNode, OscillatorNode]) {
    const start = type.prototype.start;
    type.prototype.start = function (at = 0, ...rest) {
      const recorded = this.buffer && names.get(this.buffer), tune = this.context.playing;
      const name = recorded ? recorded.replace('sfx/', '').replace('.mp3', '') : tune ? '@' + tune : '~' + maker();
      if (recorded || !together.has(name)) note(recorded ? 'effect' : 'made', name, { wait: Math.max(0, Math.round((at - this.context.currentTime) * 1000)) });
      if (!recorded) { if (!together.size) queueMicrotask(() => together.clear()); together.add(name); }
      return start.call(this, at, ...rest);
    };
  }
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { hearTune(this); note('media', from(this.currentSrc || this.src), { volume: Math.round(this.volume * 100) / 100 }); return play.call(this); };
  if (window.speechSynthesis) speechSynthesis.speak = () => note('speech', 'device voice');
  // How loud it is: the effects as they leave the page, and the music at the volume it is played.
  const meters = new Map(), connect = AudioNode.prototype.connect, volumeOf = meter => { meter.getFloatTimeDomainData(meter.wave ??= new Float32Array(meter.fftSize)); return Math.sqrt(meter.wave.reduce((sum, value) => sum + value * value, 0) / meter.fftSize); };
  const meterFor = context => { if (!meters.has(context)) { const meter = context.createAnalyser(); meter.fftSize = 4096; meters.set(context, meter); } return meters.get(context); };
  AudioNode.prototype.connect = function (target, ...rest) { if (target instanceof AudioDestinationNode) connect.call(this, meterFor(this.context)); return connect.call(this, target, ...rest); };
  const tunes = new Map(); let ear;
  const hearTune = element => { if (tunes.has(element)) return; tunes.set(element, undefined); element.addEventListener('playing', () => { try { ear ??= new AudioContext(); const stream = element.captureStream(), meter = ear.createAnalyser(); meter.fftSize = 4096; connect.call(ear.createMediaStreamSource(stream), meter); tunes.set(element, meter); } catch {} }); };
  window.levels = [];
  setInterval(() => {
    let effects = 0, music = 0;
    for (const [context, meter] of meters) if (context.state === 'running') effects = Math.max(effects, volumeOf(meter));
    for (const [element, meter] of tunes) if (meter && !element.paused) music = Math.max(music, volumeOf(meter) * (element.muted ? 0 : element.volume));
    window.levels.push([Date.now(), Math.round(effects * 1e5) / 1e5, Math.round(music * 1e5) / 1e5]);
  }, 100);
  window.media = () => document.querySelectorAll('video').length;
  let last;
  setInterval(() => {
    const game = document.querySelector('section.game'), now = game ? game.dataset.phase : document.querySelector('.picker') ? 'picker' : 'home';
    if (now !== last) { last = now; note('page', now); }
  }, 25);
}

// ---- One move in each game, as its players or host would make it -------------------------------------------
const longest = list => list.reduce((best, item, index) => String(item).length > String(list[best]).length ? index : best, 0);
const submit = async (c, waiting, body) => {
  let sent = 0;
  for (const [seat, p] of c.ps.entries()) if (waiting(p, seat)) { sent++; await c.act('locks in', () => c.party(seat, body(p, seat))); await pause(450); }
  if (!sent) await c.next();
};
const quizMove = async c => {
  const { s } = c;
  if (s.phase === 'ready') {
    const body = { game: s.game, index: s.index };
    return c.act('rolls', async () => {
      let rolled;
      for (const key of await rollKeys(site, c.code, c.host, c.keys, s)) rolled = await c.post('/roll', key, body);
      if (rolled.status === 409) { await c.post('/board-path', c.host, { ...body, path: 'power' }); await c.post('/roll', c.host, body); }
    }).then(() => pause(2500));
  }
  if (s.phase === 'question') {
    for (const [seat, p] of c.ps.entries()) {
      const question = p.question ?? {};
      if (p.locked || p.answer !== undefined && p.answer !== null) continue;
      const option = question.type === 'estimate' ? Math.round(((question.min ?? 0) + (question.max ?? 100)) / 2) + seat * 7
        : question.type === 'order' ? question.options.map((_, index) => index) : (seat + s.index) % (question.options?.length || 4);
      await c.act('locks in', () => c.post('/answer', c.keys[seat], { option, index: p.index, game: p.game, questionVersion: p.questionVersion ?? 0 }));
      await pause(450);
    }
    if ((await c.state()).phase === 'question') await c.next();
    return;
  }
  if (['rolling', 'hearts'].includes(s.phase)) return pause(1200);
  if (s.phase === 'score-break') return pause(4500).then(() => c.next());
  await pause(isClosest(c.mode) ? 9000 : 6500); // the answer, and what follows it, have played out
  return c.next();
};
const isClosest = mode => ['soclose', 'wayoff'].includes(mode);
const quiz = settings => ({ act: quizMove, settings });
const games = {
  classic: quiz(), wheel: quiz(), board: quiz(), dice: quiz(), knockout: quiz(), showdown: quiz(), soclose: quiz(), wayoff: quiz(),
  potato: { settings: { potatoSeconds: 60, potatoRounds: 3 }, async act(c) {
    const { s, ps } = c, holder = ps.findIndex(p => p.party?.holding);
    if (s.phase !== 'party-potato') return pause(2500).then(() => c.next());
    const key = 'moves' + s.index;
    c.memo[key] = (c.memo[key] ?? 0) + 1;
    if (s.party.passes >= 2 || c.memo[key] > 24 || holder < 0) return quick || s.index ? c.next() : pause(1000);
    return c.act('answers', () => c.party(holder, { action: 'answer', step: ps[holder].party.step, option: c.memo[key] % 4 })).then(() => pause(500));
  } },
  tracks: { settings: { count: 3 }, players: 5, async act(c) {
    const { s, ps } = c;
    if (s.phase === 'party-build') return submit(c, p => p.party.hand && !p.party.voted, p => ({ action: 'card', step: p.party.step, option: longest(p.party.hand) }));
    if (s.phase === 'party-judge') return pause(800).then(() => c.act('judges', () => c.party(ps.findIndex(p => p.party.judge), { action: 'judge', track: s.index % 2 })));
    await pause(3000);
    return c.next();
  } },
  rare: { settings: {}, async act(c) {
    const answers = ['An exceptionally obscure answer', 'Quartz', 'quartz', 'Moonlit obsidian'], { s } = c;
    if (s.phase === 'rare-write') return submit(c, p => !p.party.answered, (p, seat) => ({ action: 'write', text: answers[seat % 4] }));
    if (s.phase === 'rare-review') {
      const row = s.party.reviews?.find(review => !review.decision);
      if (row) return c.act('judges', () => c.post('/party', c.host, { game: s.game, index: s.index, action: 'review', token: row.token, decision: s.party.reviews.indexOf(row) % 2 ? 'reject' : 'approve' })).then(() => pause(500));
      const voter = c.ps.findIndex(p => p.party?.reviews?.some(review => !review.decision && !review.mine && !review.vote));
      if (voter >= 0 && c.once('panel' + s.index)) for (const [seat, p] of c.ps.entries()) for (const review of p.party?.reviews ?? []) await c.party(seat, { action: 'review', token: review.token, decision: 'approve' });
    }
    await pause(2500);
    return c.next();
  } },
  moreless: { act: async c => c.s.phase === 'moreless-vote' ? submit(c, p => !p.party.watching && !p.party.locked, (p, seat) => ({ action: 'vote', option: seat % 2 })) : pause(2500).then(() => c.next()) },
  gridgambit: { players: 3, async act(c) {
    const { s, ps } = c, active = ps.findIndex(p => p.party.isActive);
    if (s.phase === 'grid-pick') {
      const tile = s.party.board.flatMap(column => column.tiles).filter(tile => !tile.used)[0];
      return c.act('picks', () => c.party(active, { action: 'pick', tile: tile.id, turn: s.party.turn }));
    }
    if (s.phase === 'grid-question') return pause(700).then(() => c.act('locks in', () => c.party(active, { action: 'answer', tile: s.party.selected.id, option: s.party.turn % 4, turn: s.party.turn })));
    await pause(1500);
    return c.next();
  } },
  brain: { act: async c => c.s.phase === 'brain-question' ? submit(c, p => p.party.canAnswer && !p.party.answered, (p, seat) => ({ action: 'answer', option: (seat + c.s.index) % 4 })) : pause(2500).then(() => c.next()) },
  // With a turn for each side, the second is also the last.
  catchup: { unheard: ['next-round'], async act(c) {
    const { s, ps } = c;
    if (s.phase !== 'catch-leg') return pause(1500).then(() => c.next());
    const leg = 'leg' + s.party.leg;
    c.memo[leg] = (c.memo[leg] ?? 0) + 1;
    const seat = ps.findIndex(p => p.party.canAnswer);
    if (seat < 0 || c.memo[leg] > 6) return s.party.leg === 1 && !quick ? pause(1000) : c.next();
    if (ps[seat].party.frozenFor) await pause(ps[seat].party.frozenFor + 150);
    return c.act('answers', () => c.party(seat, { action: 'answer', step: s.party.step, option: c.memo[leg] % 4 })).then(() => pause(400));
  } },
  spotlight: { async act(c) {
    const { s, ps } = c;
    if (s.phase === 'spotlight-expert') { const expert = ps.findIndex(p => p.party.expertTurn); return expert < 0 ? c.next() : pause(700).then(() => c.act('advises', () => c.party(expert, { action: 'advice', option: 0 }))); }
    if (s.phase === 'spotlight-answer') return pause(700).then(() => c.act('locks in', () => c.party(ps.findIndex(p => p.party.contestantTurn), { action: 'answer', option: s.index % 2 })));
    await pause(2500);
    return c.next();
  } },
  edge: { async act(c) {
    const { s, ps } = c;
    if (s.phase === 'edge-question') return submit(c, p => p.party.you && !p.party.answered && c.memo['q' + s.index + p.player.id] === undefined, (p, seat) => { c.memo['q' + s.index + p.player.id] = 1; return { action: 'answer', option: seat % 4 }; });
    if (s.phase === 'edge-drop') {
      const seat = ps.findIndex(p => p.party.yourDrop);
      return seat < 0 ? pause(500) : c.act('drops', () => c.party(seat, { action: 'drop', dropId: 'sound-' + c.step + '-' + seat, drop: ps[seat].party.drop, chute: ps[seat].party.chutes[(c.step + seat) % 4].id }));
    }
    if (['edge-watch', 'edge-verdict'].includes(s.phase)) return pause(800);
    await pause(1500);
    return c.next();
  } },
  // Everyone taps the matching symbol, the last of them only now and then, so the others are home first and wait.
  quizrace: { settings: { raceLength: 'short' }, async act(c) {
    for (const [seat, p] of c.ps.entries()) {
      const question = p.race?.own?.question;
      if (!question?.symbols || c.memo[seat + 'q'] === question.id) continue;
      c.memo[seat + 'q'] = question.id;
      if (seat === c.ps.length - 1 && question.id % 3) continue;
      await c.act('answers', () => c.post('/race-answer', c.keys[seat], { game: p.game, raceRound: p.league?.round ?? 0, questionId: question.id, option: question.symbols.tiles.indexOf(question.symbols.target) }));
    }
    return pause(300);
  } },
  // One bowls at a time in Classic, so nobody locks in: that belongs to the ways to play where everyone throws at once.
  strike: { players: 2, settings: { strikeFrames: 3 }, unheard: ['lock-in'], async act(c) {
    const seat = c.ps.findIndex(p => p.strike?.phase === 'aim' && p.strike.active?.id === p.player.id);
    if (seat < 0) return pause(500);
    const { throwId, zoneCentre } = c.ps[seat].strike.active;
    // A good ball, then one that finds the gutter.
    const wide = c.memo.balls = (c.memo.balls ?? 0) + 1;
    return c.act('throws', () => c.post('/strike', c.keys[seat], { game: c.s.game, throwId, aim: wide % 4 ? 0 : 1, power: zoneCentre ?? 0.6, style: 'standard' })).then(() => pause(500));
  } },
};

const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const results = [], wrong = [];

async function playGame(mode) {
  const game = games[mode], context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), streams = new AbortController();
  const files = new Map(), marks = [];
  const mark = label => { marks.push({ t: Date.now(), kind: 'mark', name: label }); if (flags.includes('--verbose')) console.log(new Date().toISOString().slice(14, 23), mode, label); };
  try {
    const made = await request('', { body: { ...queuedSettings('classic', 'club'), picker: true } });
    assert.equal(made.status, 201, JSON.stringify(made.body));
    const { code, host } = made.body, keys = [];
    await context.addInitScript(({ code, key }) => { sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: true })); localStorage.setItem('jambaloop-screen', 'tv'); }, { code, key: host });
    await context.addInitScript(listen);
    const tv = await context.newPage();
    tv.on('request', asked => { const { pathname } = new URL(asked.url()); if (/^\/(audio|videos)\//.test(pathname) || /\.(mp3|mp4|webm|vtt|m4a|ogg)$/.test(pathname)) files.set(pathname, (files.get(pathname) ?? 0) + 1); });
    tv.on('pageerror', error => wrong.push(`${mode}: the page threw ${error.message}`));
    await tv.goto(site + '/?tv');
    await tv.locator('section.game').waitFor();
    mark('first press');
    await tv.keyboard.press('ArrowDown');
    await tv.waitForFunction(() => document.querySelector('[data-action="sound"]')?.getAttribute('aria-pressed') === 'true', null, { timeout: 8000 }).catch(() => wrong.push(mode + ': sound did not start with the first press'));
    await pause(1200);
    const c = { mode, code, host, keys, memo: {}, step: 0,
      state: async (key = host) => (await request('/' + code, { key })).body,
      post: (path, key, body) => request('/' + code + path, { key, body }),
      once: name => c.memo['once' + name] ? false : c.memo['once' + name] = true,
      party: (seat, body) => c.post('/party', keys[seat], { game: c.s.game, index: c.s.index, ...body }),
      act: (label, move) => { mark(label); return move(); },
      next: () => { mark('next'); return c.post('/advance', host, { game: c.s.game, phase: c.s.phase, index: c.s.index }); } };
    for (const name of ['Ada', 'Bo', 'Cy', 'Di', 'Eve'].slice(0, game.players ?? 4)) {
      mark('a player joins');
      const joined = await c.post('/join', undefined, { name, seenQuestions: [] });
      keys.push(joined.body.key);
      await keepTestSeatsOnline(site, code, [joined.body], streams.signal);
      await pause(500);
    }
    mark('start the party');
    await tv.locator('[data-action="party-start"]').click();
    await pause(2500);
    let s = await c.state();
    if (s.welcome || s.gathering) await c.post('/browse', host, { open: true, skipIntro: true, game: s.game });
    await pause(500);
    mark('browse with the remote');
    for (let i = 0; i < 2; i++) { await tv.keyboard.press('ArrowRight'); await pause(700); }
    mark('the captain browses');
    await c.post('/browse', keys[0], { mode, game: s.game });
    await pause(1500);
    mark('settings page');
    await tv.locator('[data-action="picker-play"]').click();
    await tv.locator('#dialog.settings-page[open]').waitFor({ timeout: 6000 }).catch(() => {});
    await pause(600);
    mark('a setting');
    await tv.locator('#dialog.settings-page[open] .settings-form').locator('button:visible, label:visible').first().click({ timeout: 2000 }).catch(() => {});
    await pause(600);
    // Every optional clock is on, so the last ten seconds can be heard once.
    s = await c.state();
    const base = queuedSettings(mode, 'club');
    const settings = { ...base, ...(Array.isArray(base.count) ? { count: base.count[0] } : {}), privateQuestions: false,
      phaseTimers: Object.fromEntries(timerFieldsFor(mode).filter(field => field.optional).map(field => [field.id, 30])), ...game.settings };
    mark('game picked');
    const chosen = await c.post('/configure', host, { ...settings, game: s.game });
    assert.ok(chosen.status < 300, mode + ' configure ' + JSON.stringify(chosen.body));
    await pause(3000);
    s = await c.state();
    if (s.briefing) await c.post('/briefing', host, { action: 'skip', game: s.game });
    await pause(600);
    for (const [seat, key] of keys.entries()) { mark(seat === keys.length - 1 ? 'everyone ready' : 'a player is ready'); await c.post('/ready', key, { ready: true, lobbyVersion: s.lobbyVersion }); await pause(500); }
    await pause(1200);
    s = await c.state();
    mark('game starts');
    const started = await c.post('/advance', host, { game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion });
    assert.equal(started.status, 204, mode + ' start ' + JSON.stringify(started.body));
    await pause(2500);
    let moves = 0;
    for (; c.step < 400; c.step++) {
      c.s = s = await c.state();
      if (s.phase === 'finished') break;
      // The question stands alone first (public/question-lead.js): nobody can answer yet.
      if (s.opened > s.now + 100 && s.phase !== 'finished') { c.memo.led = true; await pause(s.opened - s.now + 300); c.s = s = await c.state(); }
      c.ps = await Promise.all(keys.map(key => c.state(key)));
      // Once in each game nobody answers, so the clock is heard running out.
      if (!quick && !c.memo.timed && s.ends && s.phase !== 'party-potato' && /question|vote|write|build|leg|answer|expert|review/.test(s.phase) && ++moves > 0) {
        c.memo.timed = true;
        mark('the clock runs out');
        const { phase, index } = s;
        for (let i = 0; i < 80 && (s = await c.state()).phase === phase && s.index === index; i++) await pause(1000);
        await pause(1500);
        continue;
      }
      await game.act(c);
      await pause(350);
    }
    s = await c.state();
    if (s.phase !== 'finished') wrong.push(`${mode}: did not finish (${s.phase})`);
    const ceremony = s.ceremony ? Math.max(0, (s.ceremony.ends ?? s.ceremony.starts + (s.ceremony.steps?.at(-1) ?? 20000)) - s.now) : 5000;
    await pause(Math.min(60000, ceremony) + 2500);
    mark('leaves the TV');
    const { heard, levels } = await tv.evaluate(() => ({ heard: window.heard, levels: window.levels }));
    return { mode, led: Boolean(c.memo.led), sounds: [...heard, ...marks].sort((a, b) => a.t - b.t), files: Object.fromEntries(files), finished: s.phase, levels };
  } finally { streams.abort(); await context.close(); }
}

/** The longest stretches in which `quiet` held, each with where the game was: [seconds, what was on]. */
function stretches(levels, sounds, quiet, from, least) {
  const found = [];
  let since;
  for (const [t, effects, music] of [...levels, [Infinity, 1, 1]]) {
    if (t >= from && t !== Infinity && quiet(effects, music)) { since ??= t; found.end = t; continue; }
    if (since && found.end - since >= least) { const on = sounds.findLast(sound => sound.t <= since + 200 && sound.kind === 'page')?.name, last = sounds.findLast(sound => sound.t <= since + 200 && sound.kind === 'mark')?.name; found.push([Math.round((found.end - since) / 100) / 10, `${on} after “${last}”`]); }
    since = undefined;
  }
  return found.sort((a, b) => b[0] - a[0]);
}

function summarise({ mode, led, sounds, files, levels }) {
  const lines = ['== ' + mode];
  let line, seen, page = '';
  const flush = () => { if (line && seen.size) lines.push('  ' + line.padEnd(34) + [...seen].map(([name, count]) => name + (count > 1 ? ' x' + count : '')).join(', ')); };
  for (const sound of sounds) {
    if (sound.kind === 'page' || sound.kind === 'mark') { flush(); if (sound.kind === 'page') page = sound.name; line = page + (sound.kind === 'mark' ? ' · ' + sound.name : ''); seen = new Map(); continue; }
    if (!seen) continue;
    const name = sound.kind === 'media' ? sound.name + '@' + sound.volume : sound.name;
    seen.set(name, (seen.get(name) ?? 0) + 1);
  }
  flush();
  const voices = Object.keys(files).filter(path => /^\/videos\/|^\/audio\/(?!sfx\/|music\/)/.test(path));
  lines.push('  files: ' + Object.keys(files).length + ' (' + voices.length + ' voices or films)' + (voices.length ? ' ' + voices.slice(0, 6).join(' ') : ''));
  if (voices.length) wrong.push(`${mode}: ${voices.length} voice or film files were asked for`);
  if (sounds.some(sound => sound.kind === 'speech')) wrong.push(mode + ': the device voice was used');
  // The plan (sound-plan.js) against what was heard. A twist or somebody going out depends on the luck of the game, so
  // only the moments every game reaches must be heard.
  const names = new Set(sounds.map(sound => sound.name));
  const silent = Object.keys(gameMoments).filter(moment => {
    const { none, by, sounds: planned } = tableEntry(mode, moment);
    if (none) return false;
    if (by === 'createRaceSound') return !names.has('~tone');
    // The alley's sounds are recordings that the picture times (bowling-sound.js).
    if (by === 'playBowling') return ![...names].some(name => name?.startsWith('bowl-'));
    return !(by ? names.has('~' + by) : planned.length && names.has(planned.at(-1)[0]));
  });
  lines.push('  not heard in this game: ' + (silent.join(', ') || 'nothing'));
  const always = ['picked', 'all-ready', 'start', 'next-round', 'lock-in', 'build-up', 'reveal', 'finish', 'podium', 'winner', 'award', ...(led ? ['lead', 'answers-in'] : []), ...(quick ? [] : ['clock-10', 'clock-5'])];
  // When three or more share first place, or everybody does, each gets the winner's fanfare and no lower step is left to climb.
  if (sounds.filter(sound => sound.name === '@winner').length >= Math.min(3, games[mode].players ?? 4)) silent.splice(silent.indexOf('podium') >>> 0, 1);
  // One person answers in Spotlight and Grid Gambit, so their answer is also the last one in.
  for (const moment of silent.filter(moment => always.includes(moment) && !games[mode].unheard?.includes(moment) && !(moment === 'lock-in' && names.has('@allin')))) wrong.push(`${mode}: ${gameMoments[moment].toLowerCase()} was silent`);
  // Quieter than this and nobody in a living room hears it.
  const HEARD = 0.002, from = sounds.find(sound => sound.name === 'game starts')?.t ?? 0;
  const silence = stretches(levels, sounds, (effects, music) => effects < HEARD && music < HEARD, from, 1000), alone = stretches(levels, sounds, effects => effects < HEARD, from, 5000);
  const say = list => list.slice(0, 5).map(([seconds, where]) => `${seconds}s (${where})`).join('; ') || 'none';
  lines.push('  no sound at all: ' + say(silence), '  only the music: ' + say(alone));
  if (silence[0]?.[0] > 3) wrong.push(`${mode}: ${silence[0][0]} seconds without any sound (${silence[0][1]})`);
  console.log('\n' + lines.join('\n'));
}

const waiting = only.includes('all') ? [...openGameIds, 'tracks'] : only.length ? only : ['classic', 'knockout', 'soclose', 'rare', 'edge'];
async function playInTurn() {
  for (let mode; (mode = waiting.shift());) {
    try { const played = await playGame(mode); results.push(played); summarise(played); } catch (error) { wrong.push(`${mode}: ${error.message}`); }
    if (file) await writeFile(file, JSON.stringify(results));
  }
}
await Promise.all(Array.from({ length: Number(flags.find(flag => flag.startsWith('--together='))?.slice(11)) || 2 }, playInTurn));
await browser.close();
if (report) for (const item of wrong) console.log('NOTE', item);
else assert.deepEqual(wrong, [], 'every game plays with sound, and without a voice or a film');
if (!wrong.length) console.log('PASS: ' + results.map(result => result.mode).join(', '));
