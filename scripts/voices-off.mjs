// The voices and the films are off (owner, 23 December 2026: no voice-overs and no explanation videos). The checks that
// listen to them still run, and while `voicesOn` in public/voices.js is false each one proves the opposite here, in a
// real browser: in the place where that voice or film used to be, none is offered, none is fetched and nothing waits
// for one. When the voices come back, set voicesOn to true and every one of those scripts runs in full again.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { voicesOn } from '../public/voices.js';
import { modes } from '../public/game-config.js';
import { launcherCopy } from '../public/home-launcher.js';
import { keepTestSeatsOnline } from './keep-test-seats.mjs';
import { chooseGame, closeMore, openMore, startParty } from './settings-helpers.mjs';
import { soundOn } from './sound-on.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const pause = ms => new Promise(done => setTimeout(done, ms));
/** Anything recorded that speaks, any film, and the scripts that would play them. */
const spoken = /^\/(videos\/|audio\/(?!sfx\/|music\/)|(narrator|voice-controls|guide-show|guide-scripts|duo-|public-prompt|host-calls|prompt-recordings|debate-recordings|film-|game-film)[^/]*\.js$)|\.(mp4|webm|vtt)$/;
/** Every button, picture and line of text a voice or a film ever had on a screen. */
const offers = ['[data-action="carousel-voice"]', '[data-action="narrator-toggle"]', '[data-action="read-aloud"]', '[data-action="subtitles"]',
  '[data-action="preview-film"]', '[data-action^="guide-"]', '[data-action^="welcome-"]',
  '[data-action="trailer"]', '.duo-caption', '.narrator-script', '.guide-show', '.guide-film', '.welcome-show', 'video', 'track'].join(', ');

async function studio() {
  const browser = await chromium.launch({ ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}),
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'] });
  const errors = [], asked = [], seats = new AbortController();
  async function open(path, { width = 1280, height = 720, tv = true, session, reducedMotion = 'no-preference' } = {}) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion, ...(tv ? { userAgent: 'JambaloopTV' } : { isMobile: true, hasTouch: true }) });
    await context.addInitScript(saved => {
      if (saved) sessionStorage.setItem('quizmas-session', JSON.stringify(saved));
      // A screen that once asked for subtitles and for questions to be read still shows and says nothing.
      localStorage.setItem('jambaloop-subtitles', '1');
      localStorage.setItem('jambaloop-read-aloud', '1');
      window.heard = { spoken: [], played: [] };
      const speech = window.speechSynthesis;
      if (speech) speech.speak = line => { window.heard.spoken.push(line.text); };
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () { window.heard.played.push(this.currentSrc || this.src); return play.call(this); };
    }, session);
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { const { pathname } = new URL(request.url()); if (spoken.test(pathname)) asked.push(pathname); });
    await page.goto(site + path, { waitUntil: 'domcontentloaded' });
    return page;
  }
  /** Nothing on this screen offers, shows or says anything. */
  async function quiet(page, where) {
    assert.deepEqual(await page.locator(offers).evaluateAll(all => all.map(one => one.tagName + ' ' + (one.dataset.action ?? one.className))), [], where + ': no voice or film is offered');
    const heard = await page.evaluate(() => window.heard);
    assert.deepEqual(heard.spoken, [], where + ': the device says nothing');
    assert.deepEqual(heard.played.map(source => new URL(source, 'http://x').pathname).filter(path => spoken.test(path)), [], where + ': no recording plays');
    return heard.played;
  }
  const call = async (path, key, body) => {
    const response = await fetch(site + '/api/rooms' + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) }, body: body && JSON.stringify(body) });
    const text = await response.text();
    assert.ok(response.ok, `${path} ${response.status} ${text.slice(0, 200)}`);
    return text ? JSON.parse(text) : undefined;
  };
  /** A room with people in it, their phones on, and its TV. */
  async function room(settings, names = ['Ada', 'Bo', 'Cy']) {
    const { code, host } = await call('', undefined, settings);
    const people = [];
    for (const name of names) people.push(await call(`/${code}/join`, undefined, { name }));
    await keepTestSeatsOnline(site, code, people, seats.signal);
    const state = (key = host) => call('/' + code, key);
    const advance = async () => { const now = await state(); await call(`/${code}/advance`, host, { game: now.game, phase: now.phase, index: now.index, lobbyVersion: now.lobbyVersion }); };
    const tv = await open('/?tv', { session: { code, key: host, host: true } });
    await tv.locator('.host-screen[data-phase="lobby"]').waitFor();
    return { code, host, people, state, advance, tv, post: (path, body, key = host) => call(`/${code}${path}`, key, body) };
  }
  async function close() {
    seats.abort();
    await browser.close();
    assert.deepEqual(asked, [], 'no voice, film, caption or player was asked for');
    assert.deepEqual(errors, [], 'no page errors');
  }
  return { browser, open, quiet, call, room, close };
}

/** Host a party on the TV the way a host does, with people in the waiting room. */
async function party(s, names = ['Ada', 'Bo', 'Cy']) {
  const tv = await s.open('/');
  await tv.locator('[data-action="party"]').first().click();
  await tv.locator('[data-gather-tv]').waitFor({ timeout: 15000 });
  const { code, key: host } = JSON.parse(await tv.evaluate(() => sessionStorage.getItem('quizmas-session')));
  const people = [], seats = new AbortController();
  for (const name of names) people.push(await s.call(`/${code}/join`, undefined, { name }));
  await keepTestSeatsOnline(site, code, people, seats.signal);
  return { tv, code, host, people, end: () => seats.abort(), state: () => s.call('/' + code, host), post: (path, body) => s.call(`/${code}${path}`, host, body) };
}
const pickGame = async (p, mode) => {
  const now = await p.state();
  if (!now.picker) await p.post('/browse', { open: true, game: now.game });
  await p.post('/browse', { mode, game: (await p.state()).game });
  await p.tv.locator(`[data-picker-tv] .carousel-card[aria-current="true"][data-mode="${mode}"]`).waitFor({ timeout: 8000 });
  await chooseGame(p.tv);
  await p.tv.locator(`.host-screen[data-mode="${mode}"][data-phase="lobby"]`).waitFor({ timeout: 8000 });
};

const checks = {
  // Starting the party used to play the hosts' welcome. Now the shelf of games is simply there.
  async 'welcome-show'(s) {
    const p = await party(s);
    await soundOn(p.tv);
    const phone = await s.open('/', { tv: false, width: 390, height: 844, session: { code: p.code, key: p.people[0].key, host: false } });
    await phone.locator('[data-action="party-start"]').waitFor();
    await s.quiet(p.tv, 'the waiting room');
    const started = Date.now();
    await phone.locator('[data-action="party-start"]').tap();
    await p.tv.locator('[data-picker-tv] .carousel-card').first().waitFor({ timeout: 5000 });
    await phone.locator('.picker-remote, [data-picker-phone], [data-action="picker-play"]').first().waitFor({ timeout: 5000 });
    assert.ok(Date.now() - started < 5000, 'the games are there at once, with nothing to skip');
    assert.equal((await p.state()).welcome, undefined, 'no welcome runs on the server either');
    // A page from before the change can still ask for the welcome: the room answers and nothing plays.
    await p.post('/welcome', { action: 'start', game: (await p.state()).game });
    await pause(1500);
    await s.quiet(p.tv, 'the shelf of games');
    await s.quiet(phone, 'the captain’s phone');
    assert.ok((await p.tv.evaluate(() => window.heard.played)).some(path => /\/audio\/(music|sfx)\//.test(path)), 'the music and effects still play');
    p.end();
    return 'the party opens straight on the games, on the TV and the captain’s phone';
  },
  // Nobody right, somebody right and the last question each had a line from the hosts.
  async 'host-reactions'(s) {
    const quiz = { title: 'Reactions', questions: [1, 2, 3].map(n => ({ type: 'boolean', prompt: 'Reaction question ' + n, correct: 0 })) };
    const r = await s.room({ mode: 'classic', category: 'mixed', count: 3, seconds: 0, customQuiz: quiz });
    await soundOn(r.tv);
    for (let question = 0; question < 3; question++) {
      while ((await r.state()).phase !== 'question') await r.advance();
      await r.tv.locator('.host-screen[data-phase="question"]').waitFor();
      const now = await r.state();
      for (const person of r.people) await r.post('/answer', { game: now.game, index: now.index, option: question === 1 ? 0 : 1 }, person.key);
      if ((await r.state()).phase === 'question') await r.advance();
      await r.tv.locator('.host-screen[data-phase="reveal"]').waitFor();
      await pause(2500);
      await s.quiet(r.tv, `question ${question + 1}’s answer`);
    }
    await r.advance();
    await r.tv.locator('.host-screen[data-phase="finished"]').waitFor();
    await pause(2000);
    assert.ok((await s.quiet(r.tv, 'the results')).some(path => /\/audio\/(music|sfx)\//.test(path)), 'the music and effects still play');
    return 'wrong answers, right answers, the last question and the results have their sounds and no hosts';
  },
  // A lobby's spoken introduction once followed the TV into the next two games.
  async 'stale-narration'(s) {
    const p = await party(s);
    await startParty(p.tv);
    await soundOn(p.tv);
    for (const mode of ['bluff', 'gridgambit', 'soclose']) {
      await pickGame(p, mode);
      await pause(2500);
      await s.quiet(p.tv, mode + '’s ready screen');
      for (let i = 0; i < 2; i++) { const now = await p.state(); await p.post('/advance', { game: now.game, phase: now.phase, index: now.index, lobbyVersion: now.lobbyVersion }); if (i === 0) await p.tv.locator(`.host-screen[data-mode="${mode}"]:not([data-phase="lobby"])`).waitFor({ timeout: 8000 }); if (mode !== 'soclose') break; }
      await pause(1500);
      await s.quiet(p.tv, mode + ' under way');
      // Nothing lies over the TV's own buttons, which is what the stray caption did.
      const covered = await p.tv.locator('.host-screen button.primary:visible').evaluateAll(buttons => buttons.filter(button => {
        const box = button.getBoundingClientRect(), top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return box.bottom <= innerHeight && !button.contains(top);
      }).map(button => button.textContent.trim()));
      assert.deepEqual(covered, [], mode + ': every main button can be pressed');
      await p.post('/end-game', { game: (await p.state()).game, confirm: true });
      await p.tv.locator('.host-screen[data-phase="lobby"]').waitFor({ timeout: 8000 });
      await s.quiet(p.tv, mode + ' ended early');
    }
    p.end();
    return 'three games in a row have no introduction that could follow the room into the next one';
  },
  // Subtitles were a switch on every TV page. There is nothing to write out, so there is no switch.
  async subtitles(s) {
    const home = await s.open('/');
    await home.locator('.carousel-card').first().waitFor();
    await s.quiet(home, 'the home page');
    assert.doesNotMatch(await home.locator('body').innerText(), /subtitles|captions/i);
    const r = await s.room({ mode: 'classic', category: 'mixed', format: 'choice', count: 5, seconds: 30 });
    await soundOn(r.tv);
    await s.quiet(r.tv, 'the ready screen');
    await openMore(r.tv);
    await s.quiet(r.tv, 'More');
    assert.doesNotMatch(await r.tv.locator('.more-tv').innerText(), /subtitles|captions|read (it |questions )?aloud/i);
    await closeMore(r.tv);
    while ((await r.state()).phase !== 'question') await r.advance();
    await r.tv.locator('.host-screen[data-phase="question"]').waitFor();
    await pause(2500);
    await s.quiet(r.tv, 'a question');
    assert.doesNotMatch(await r.tv.locator('.host-screen').innerText(), /subtitles|read questions/i);
    // The screens still say in words what is happening, for people who cannot hear the sounds.
    assert.ok(await r.tv.locator('.host-screen [role="status"], .host-screen [aria-live]').count(), 'the TV keeps its written status');
    return 'no page offers subtitles or questions read aloud, even to a TV that once had them on';
  },
  // A game chosen in a room used to play its guide on the TV while the phones waited.
  async 'game-guide'(s) {
    const p = await party(s);
    await startParty(p.tv);
    await soundOn(p.tv);
    const phone = await s.open('/', { tv: false, width: 390, height: 844, session: { code: p.code, key: p.people[0].key, host: false } });
    for (const mode of ['classic', 'wheel', 'potato', 'tracks']) {
      await pickGame(p, mode);
      // The phone hears of the new game in its own time: the last game's page looks the same until then.
      await phone.locator(`.game.player-only[data-mode="${mode}"] .hand-lobby`).waitFor({ timeout: 8000 });
      const state = await p.state();
      assert.equal(state.briefing ?? state.guide, undefined, 'no guide runs on the server');
      await pause(1200);
      await s.quiet(p.tv, mode + ' chosen');
      await s.quiet(phone, mode + ' on the captain’s phone');
      assert.doesNotMatch(await phone.locator('.hand-lobby').innerText(), /skip|watch the (guide|film|tv)/i, 'the captain has nothing to skip');
      assert.equal(await phone.locator('.hand-lobby [data-action="advance"]').isEnabled(), true, mode + ' can start at once');
      // The rules are written: in one line on the TV, and step by step on the phone.
      assert.ok((await p.tv.locator('.ready-tv .ready-how').innerText()).length > 20, mode + ' says how it is played');
      await phone.locator('[data-action="lobby-page"][data-page="how"]').click();
      const plain = html => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
      const page = plain(await phone.locator('.hand-lobby').innerText());
      for (const step of launcherCopy(mode).steps) assert.ok(page.includes(plain(step)), `${mode}: the phone has the step "${plain(step)}"`);
      await phone.locator('.hand-done').click();
    }
    // An old page asking for the guide is answered, and nothing plays.
    await p.post('/briefing', { action: 'replay', game: (await p.state()).game });
    await pause(1000);
    await s.quiet(p.tv, 'an old page asking for a guide');
    p.end();
    return 'a chosen game shows its written rules, plays no guide and can start at once';
  },
  // Baz and Clive called Knockout, and Vince called Symbol Dash.
  async commentators(s) {
    const quiz = { title: 'Commentary', questions: [1, 2, 3, 4, 5].map(n => ({ type: 'boolean', prompt: 'Commentary question ' + n, correct: 0 })) };
    const knockout = await s.room({ mode: 'knockout', category: 'mixed', format: 'choice', count: 5, seconds: 0, customQuiz: quiz });
    await soundOn(knockout.tv);
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < 8 && (await knockout.state()).phase !== 'question'; i++) { await knockout.advance(); await pause(100); }
      const now = await knockout.state();
      for (const [seat, person] of knockout.people.entries()) await knockout.post('/answer', { game: now.game, index: now.index, option: seat === 1 ? 1 : 0 }, person.key);
      if ((await knockout.state()).phase === 'question') await knockout.advance();
      await knockout.tv.locator('.hearts-show:not([data-stage="hold"]) .hearts-told').waitFor({ timeout: 10000 });
      await s.quiet(knockout.tv, `Knockout round ${round + 1}`);
    }
    assert.match(await knockout.tv.locator('.hearts-told').innerText(), /Bo is knocked out/, 'the TV writes the news it used to say');
    const race = await s.room({ mode: 'quizrace', category: 'mixed', count: 10, seconds: 0 });
    await soundOn(race.tv);
    await race.advance();
    await race.tv.locator('.host-screen[data-phase="race"]').waitFor({ timeout: 20000 });
    for (let i = 0; i < 6; i++) {
      for (const [seat, person] of race.people.entries()) {
        const own = await race.state(person.key), question = own.race?.question;
        if (question) await fetch(`${site}/api/rooms/${race.code}/race-answer`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-game-key': person.key }, body: JSON.stringify({ game: own.game, questionId: question.id, option: seat }) });
      }
      await pause(900);
    }
    assert.ok((await s.quiet(race.tv, 'Symbol Dash')).some(path => /\/audio\/(music|sfx)\//.test(path)), 'the race still has its music and effects');
    return 'Knockout and Symbol Dash play without a commentator, and Knockout writes who is out';
  },
  // Every game's preview had a film to watch and a voice to listen to.
  async 'film-library'(s) {
    for (const [name, size, tv] of [['TV', { width: 1280, height: 720 }, true], ['phone', { width: 390, height: 844 }, false]]) {
      const page = await s.open('/', { ...size, tv, reducedMotion: 'reduce' });
      if (tv) { await page.locator('[data-action="carousel-view"]').click(); } else await page.locator('[data-action="phone-browse"]').tap();
      const seen = new Set();
      for (let turn = 0; turn < 40 && seen.size < modes.length; turn++) {
        await page.locator('.game-tile').first().waitFor();
        // Marble Race, when it is open, is a link to a page of its own, with nothing to preview.
        for (const mode of await page.locator('.game-tile:not(a)').evaluateAll(tiles => tiles.map(tile => tile.dataset.mode))) {
          if (seen.has(mode)) continue;
          seen.add(mode);
          await page.locator(`.game-tile[data-mode="${mode}"]`).click();
          const preview = page.locator('#game-preview');
          await preview.waitFor();
          await s.quiet(page, `${mode} on a ${name}`);
          const words = await preview.innerText();
          assert.doesNotMatch(words, /watch the|listen|transcript|subtitles|coming soon to the film/i, `${mode} on a ${name} mentions no film or voice`);
          assert.match(words, /how to play/i, `${mode} on a ${name} has written rules`);
          await page.locator('#game-preview [data-action="close-preview"]').click();
        }
        const next = page.locator('#mode-pager [data-direction="1"]');
        if (seen.size < modes.length && await next.isVisible()) await next.click();
      }
      assert.deepEqual(modes.map(([id]) => id).filter(id => !seen.has(id)), [], `every game was opened on a ${name}`);
    }
    return `all ${modes.length} games have written rules and no film or voice, on a TV and a phone`;
  },
  // The films had still pictures of their own; the shelf's moving cards must not fetch those either.
  async 'film-picture'(s) {
    const page = await s.open('/');
    await page.locator('.carousel-card[aria-current="true"]').waitFor();
    const at = () => page.locator('.carousel-card[aria-current="true"]').getAttribute('data-mode');
    const first = await at(), seen = new Set([first]);
    for (let i = 0; i < modes.length + 2 && seen.size < modes.length; i++) {
      const before = await at();
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(mode => document.querySelector('.carousel-card[aria-current="true"]')?.dataset.mode !== mode, before, { timeout: 5000 }).catch(() => {});
      seen.add(await at());
      await pause(120);
    }
    assert.ok(seen.size >= modes.length - 1, `the shelf was walked: ${seen.size} of ${modes.length}`);
    await s.quiet(page, 'the shelf of games');
    assert.equal(await page.locator('img[src*="/videos/"], canvas.film-picture, .film-picture').count(), 0, 'no film still is on the page');
    return 'the whole shelf goes by without a film or one of its pictures';
  },
  // The site guide had a trailer beside its steps.
  async trailer(s) {
    for (const [name, size, tv] of [['TV', { width: 1280, height: 720 }, true], ['tablet', { width: 1024, height: 768 }, true], ['phone', { width: 390, height: 844 }, false], ['small phone', { width: 320, height: 568 }, false]]) {
      const page = await s.open('/', { ...size, tv });
      const help = page.locator((tv ? '.header' : '.phone-home') + ' [data-action="help"]');
      await help.waitFor();
      await page.locator('.brand-intro').waitFor({ state: 'detached' });
      await help.click();
      const guide = page.locator('#dialog[open] .site-guide-steps');
      await guide.waitFor();
      assert.ok((await guide.locator('li').count()) >= 3, name + ': the guide is written');
      await s.quiet(page, 'the site guide on a ' + name);
      assert.doesNotMatch(await page.locator('#dialog').innerText(), /trailer|\bfilms?\b|video|watch the (guide|film|trailer)/i, name + ' mentions no trailer');
    }
    return 'the site guide is written steps on a TV, a tablet and phones, with no trailer';
  },
};

/** Run `name`'s quiet check and stop there, while the voices are off. With them on, go on to the script itself. */
export async function whileVoicesAreOff(name) {
  if (voicesOn) return;
  assert.ok(checks[name], 'a quiet check for ' + name);
  const s = await studio();
  let result;
  try { result = await checks[name](s); } catch (error) { await s.browser.close(); throw error; }
  await s.close();
  console.log(`PASS (voices off) ${name}: ${result}`);
  process.exit(0);
}
