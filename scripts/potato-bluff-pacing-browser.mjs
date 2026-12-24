// Party Games 2.0 phase 2 (issue #40): play Hot Potato and Spot the Bluff through at 4 and 8 players with a real
// TV page (1280x720, then 1920x1080) and two real phones (390x844 and 320x568). The other seats play over HTTP with
// live streams open. The server runs as a child on PORT (default 32033) with a clock that this script can move on,
// so a full potato countdown does not take a real minute. The app still enforces its own deadlines.
//   CHROME_BIN=/opt/pw-browsers/chromium PLAYERS=4 node scripts/potato-bluff-pacing-browser.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { keepTestSeatsOnline } from './keep-test-seats.mjs';

const sizes = (process.env.PLAYERS ?? '4,8').split(',').map(Number);
const games = (process.env.GAMES ?? 'potato,bluff').split(',');
const port = process.env.PORT ?? '32033';
const clock = `const now = Date.now.bind(Date); let offset = 0;
Date.now = () => now() + offset;
process.on('message', ms => { offset += ms; process.send('advanced'); });`;
const child = spawn(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(clock), 'server.js'], {
  env: { ...process.env, PORT: port, PUBLIC_URL: '' }, stdio: ['ignore', 'pipe', 'inherit', 'ipc'],
});
const tick = async ms => { const done = once(child, 'message'); child.send(ms); await done; };
const shots = 'browser-screenshots/pacing';
let browser;
const connections = new AbortController();
const faults = [];
try {
  const [message] = await once(child.stdout, 'data');
  const base = String(message).match(/http:\/\/localhost:\d+/)[0];
  const api = async (path, key, data, status = 200) => {
    const response = await fetch(base + '/api/rooms' + path, {
      method: data === undefined ? 'GET' : 'POST',
      headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    if (response.status !== status) assert.fail(path + ': ' + response.status + ' ' + await response.text());
    return status === 204 ? undefined : response.json();
  };
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  await mkdir(shots, { recursive: true });
  async function screen(code, key, host, width, height) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', isMobile: !host, hasTouch: !host });
    await context.addInitScript(session => sessionStorage.setItem('quizmas-session', JSON.stringify(session)), { code, key, host });
    const page = await context.newPage();
    page.on('pageerror', err => faults.push(`${host ? 'TV' : 'phone ' + width}: ${err.message}`));
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    return page;
  }
  const noSideways = async (page, label) => {
    const fit = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, v: innerWidth }));
    assert.ok(fit.w <= fit.v + 2, `${label}: no sideways scroll (${fit.w} > ${fit.v})`);
  };
  const text = page => page.locator('#app').innerText().then(t => t.replace(/\s+/g, ' ').trim().slice(0, 400));
  async function room(settings, size) {
    const { code, host } = await api('', undefined, settings, 201);
    const keys = [];
    for (let i = 0; i < size; i++) keys.push((await api('/' + code + '/join', undefined, { name: 'Player ' + (i + 1) }, 201)).key);
    await keepTestSeatsOnline(base, code, keys.slice(2).map(key => ({ key })), connections.signal);
    const tv = await screen(code, host, true, 1280, 720);
    const phones = [await screen(code, keys[0], false, 390, 844), await screen(code, keys[1], false, 320, 568)];
    const state = key => api('/' + code, key ?? host);
    const advance = async () => { const s = await state(); await api('/' + code + '/advance', host, { game: s.game, index: s.index, phase: s.phase, clockVersion: s.clockVersion }, 204); };
    return { code, host, keys, tv, phones, state, advance };
  }
  const log = [];
  const note = (game, size, step, value) => { log.push({ game, size, step, ...value }); console.log(`[${game} ${size}p] ${step}: ${JSON.stringify(value)}`); };

  for (const size of sizes) {
    // ---- Hot Potato: three one-minute potatoes ----
    if (games.includes('potato')) {
    const p = await room({ mode: 'potato', category: 'mixed', count: 5, seconds: 0, potatoRounds: 3, potatoSeconds: 60 }, size);
    await p.state();
    await Promise.all(p.keys.slice(0, 2).map(p.state));
    await p.advance();
    for (let potato = 0; potato < 3; potato++) {
      await p.tv.locator('.potato-ring').waitFor();
      let passes = 0;
      for (let move = 0; move < 2 * size; move++) {
        const s = await p.state();
        const holder = p.keys.findIndex((_, i) => s.party.seats[i]?.id === s.party.holder.id);
        const before = s.party.holder.id;
        if (holder < 2) {
          const phone = p.phones[holder];
          await phone.locator('.potato-choice').first().waitFor();
          await noSideways(phone, `potato phone ${holder}`);
          await phone.locator('.potato-choice').nth(move % 4).click();
          for (let wait = 0; wait < 40 && (await p.state()).party.step === s.party.step; wait++) await phone.waitForTimeout(50);
        } else {
          const mine = await p.state(p.keys[holder]);
          await fetch(base + '/api/rooms/' + p.code + '/party', { method: 'POST', headers: { 'content-type': 'application/json', 'x-game-key': p.keys[holder] },
            body: JSON.stringify({ game: mine.game, action: 'answer', option: move % mine.party.question.options.length, step: mine.party.step }) });
        }
        if ((await p.state()).party.holder.id !== before) passes++;
      }
      const live = await p.state();
      const holders = live.party.seats.map(seat => seat.id === live.party.holder.id);
      await p.tv.waitForTimeout(300);
      if (potato !== 1) {
        await p.tv.screenshot({ path: `${shots}/potato-${size}p-live-${potato + 1}-tv.png` });
        await p.phones[0].screenshot({ path: `${shots}/potato-${size}p-live-${potato + 1}-phone-390.png` });
        await p.phones[1].screenshot({ path: `${shots}/potato-${size}p-live-${potato + 1}-phone-320.png` });
      }
      note('potato', size, `potato ${potato + 1} live`, { passes: live.party.passes, tv: await text(p.tv), phone390: await text(p.phones[0]), phone320: await text(p.phones[1]), holderSeat: holders.indexOf(true) });
      await tick(61000);
      // The real deadline timer still waits for real time; any play request makes the server notice the moved clock.
      await fetch(base + '/api/rooms/' + p.code + '/party', { method: 'POST', headers: { 'content-type': 'application/json', 'x-game-key': p.keys[2] },
        body: JSON.stringify({ game: live.game, action: 'skip', step: -1 }) });
      // Between potatoes the game shows its own page; the last one goes to the results every game shares.
      const after = potato < 2 ? '.potato-match-result' : '.game[data-phase="finished"]';
      await p.tv.locator(after).waitFor();
      await p.phones[1].locator(after).waitFor();
      for (const [i, phone] of p.phones.entries()) await noSideways(phone, `potato break phone ${i}`);
      await noSideways(p.tv, 'potato break tv');
      await p.tv.screenshot({ path: `${shots}/potato-${size}p-after-${potato + 1}-tv.png` });
      await p.phones[0].screenshot({ path: `${shots}/potato-${size}p-after-${potato + 1}-phone-390.png` });
      await p.phones[1].screenshot({ path: `${shots}/potato-${size}p-after-${potato + 1}-phone-320.png` });
      note('potato', size, `after potato ${potato + 1}`, { tv: await text(p.tv), phone390: await text(p.phones[0]), phone320: await text(p.phones[1]) });
      if (potato < 2) {
        await p.tv.getByRole('button', { name: /next potato/i }).click();
        if (potato === 0) await p.tv.setViewportSize({ width: 1920, height: 1080 });
      }
    }
    const final = await p.state();
    note('potato', size, 'final', { phase: final.phase, catches: final.party.seats.map(s => s.catches), ranks: (await Promise.all(p.keys.map(p.state))).map(s => s.rank) });

    }
    // ---- Spot the Bluff: three rounds with table talk ----
    if (games.includes('bluff')) {
    const b = await room({ mode: 'bluff', category: 'mixed', format: 'choice', count: 3, seconds: 0, playStyle: 'individual', bluffDiscussion: true }, size);
    await Promise.all(b.keys.slice(0, 2).map(b.state));
    await b.advance();
    for (let round = 0; round < 3; round++) {
      await b.tv.locator('.bluff-game[data-bluff-phase="party-write"]').waitFor();
      const views = await Promise.all(b.keys.map(b.state));
      const liar = views.findIndex(s => s.party.bluffing);
      const prompt = views.find(s => !s.party.bluffing).party.prompt;
      assert.ok(!(await b.tv.locator('#app').innerText()).includes(prompt), 'TV never shows the prompt while writing');
      for (const [i, key] of b.keys.entries()) {
        if (i < 2) {
          await b.phones[i].locator('.bluff-show-entry textarea').fill(i === liar ? 'A sock' : 'A spoon');
          await b.phones[i].locator('.bluff-show-entry button').click();
        } else await api('/' + b.code + '/party', key, { game: views[i].game, index: round, action: 'write', text: 'Answer ' + (i + 1) }, 204);
      }
      await b.tv.locator('.bluff-game[data-bluff-phase="bluff-discuss"]').waitFor();
      if (round === 0) for (const [i, page] of [b.tv, ...b.phones].entries()) await page.screenshot({ path: `${shots}/bluff-${size}p-discuss-${['tv', 'phone-390', 'phone-320'][i]}.png` });
      note('bluff', size, `round ${round + 1} discuss`, { tv: await text(b.tv), phone390: await text(b.phones[0]), phone320: await text(b.phones[1]) });
      await b.tv.getByRole('button', { name: 'Open the vote' }).click();
      await b.tv.locator('.bluff-game[data-bluff-phase="party-vote"]').waitFor();
      for (const [i, phone] of b.phones.entries()) await noSideways(phone, `bluff vote phone ${i}`);
      if (round === 0) for (const [i, page] of [b.tv, ...b.phones].entries()) await page.screenshot({ path: `${shots}/bluff-${size}p-vote-${['tv', 'phone-390', 'phone-320'][i]}.png` });
      const liarId = views[liar].player.id;
      for (const [i, key] of b.keys.entries()) {
        const target = i === liar ? views[(i + 1) % size].player.id : (i % 2 ? liarId : views[(liar + 1) % size].player.id === views[i].player.id ? views[(liar + 2) % size].player.id : views[(liar + 1) % size].player.id);
        if (i < 2) {
          const phone = b.phones[i];
          await phone.locator(`[data-action="bluff-vote"][data-id="${target}"]`).click();
          await phone.locator('.party-vote-confirmation').waitFor();
        } else await api('/' + b.code + '/party', key, { game: views[i].game, index: round, action: 'vote', id: target }, 204);
      }
      const counted = Date.now();
      await b.tv.locator('.bluff-show-unmask').waitFor({ timeout: 15000 });
      note('bluff', size, `round ${round + 1} unmask`, { waitMs: Date.now() - counted, tv: await text(b.tv), phone390: await text(b.phones[0]) });
      await noSideways(b.tv, 'bluff tv reveal');
      if (round === 0) for (const [i, page] of [b.tv, ...b.phones].entries()) await page.screenshot({ path: `${shots}/bluff-${size}p-reveal-${['tv', 'phone-390', 'phone-320'][i]}.png` });
      if (round === 0) await b.tv.setViewportSize({ width: 1920, height: 1080 });
      await b.tv.getByRole('button', { name: /Next secret round|Show final standings/ }).click();
    }
    await b.tv.locator('.bluff-show-finale').waitFor();
    for (const [i, page] of [b.tv, ...b.phones].entries()) await page.screenshot({ path: `${shots}/bluff-${size}p-final-${['tv', 'phone-390', 'phone-320'][i]}.png` });
    note('bluff', size, 'final', { tv: await text(b.tv), phone390: await text(b.phones[0]) });
    }
  }
  assert.deepEqual(faults, []);
  console.log('PASS: Hot Potato and Spot the Bluff played through at ' + sizes.join(' and ') + ' players');
} finally {
  connections.abort();
  await browser?.close();
  child.kill();
}
