// Bloodmoon end to end: six players, a TV and two phones. Plays a night, a
// day and a vote, checks that the TV never renders a living player's role,
// and that each phone only shows its own.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { checkBloodmoonCapacity } from './bloodmoon-capacity-check.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const out = process.env.OUT || 'browser-screenshots/bloodmoon';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
await mkdir(out, { recursive: true });
const errors = [];
const presence = new AbortController();
try {
  const api = await browser.newContext();
  const created = await api.request.post(site + '/api/rooms', { data: { mode: 'bloodmoon', category: 'mixed', count: 1, seconds: 0, playStyle: 'individual' } });
  assert.equal(created.status(), 201, await created.text());
  const { code, host } = await created.json();
  const players = [];
  for (const name of ['Maya', 'Oliver', 'Priya', 'Sam', 'Tess', 'Uma']) {
    const joined = await api.request.post(`${site}/api/rooms/${code}/join`, { data: { name } });
    assert.equal(joined.status(), 201, await joined.text());
    players.push({ name, ...await joined.json() });
  }
  const snap = async key => (await api.request.get(`${site}/api/rooms/${code}`, { headers: { 'x-game-key': key } })).json();
  const advance = async () => {
    const s = await snap(host);
    const response = await api.request.post(`${site}/api/rooms/${code}/advance`, { headers: { 'x-game-key': host }, data: { game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion } });
    assert.ok(response.ok(), await response.text());
  };
  const act = async (player, data) => {
    const s = await snap(player.key);
    return api.request.post(`${site}/api/rooms/${code}/party`, { headers: { 'x-game-key': player.key }, data: { game: s.game, index: s.index, night: s.party.night, ...data } });
  };
  const open = async (key, isHost, options) => {
    const context = await browser.newContext(options);
    await context.addInitScript(({ code, key, isHost }) => sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: isHost })), { code, key, isHost });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(site, { waitUntil: 'domcontentloaded', timeout: 30000 });
    return page;
  };
  const phase = (page, name) => page.locator(`.game[data-phase="${name}"] .blood-game`).waitFor({ timeout: 15000 });
  const shot = async (page, name) => { await page.waitForTimeout(900); await page.screenshot({ path: `${out}/${name}.png` }); };
  const secret = /\b(Vampire|Oracle|Warden|Villager)\b/;
  const tvIsNeutral = async label => {
    const text = await tv.locator('.blood-village').innerText();
    assert.ok(!secret.test(text), `${label}: the TV roster names no living role (${text.replace(/\s+/g, ' ').slice(0, 120)})`);
    assert.equal(await tv.locator('.blood-role-card').count(), 0, `${label}: no role card on the TV`);
  };

  const tv = await open(host, true, { viewport: { width: 1280, height: 720 } });
  await tv.locator('.game.host-screen').waitFor({ timeout: 15000 });
  await advance();
  await phase(tv, 'blood-roles');
  // The full village introduction takes more than one line on a sofa-sized TV.
  // The host still needs the entire first-night button inside the clipped set.
  for (const [width, height] of [[1920, 1080], [1024, 768], [1280, 720]]) {
    await tv.setViewportSize({ width, height });
    await tv.evaluate(() => document.fonts.ready);
    const bounds = await tv.locator('.blood-actions button').evaluate(button => {
      const action = button.getBoundingClientRect();
      const panel = button.closest('.blood-game').getBoundingClientRect();
      return { top: action.top, bottom: action.bottom, height: action.height,
        visibleTop: Math.max(0, panel.top), visibleBottom: Math.min(innerHeight, panel.bottom) };
    });
    assert.ok(bounds.height >= 44 && bounds.top >= bounds.visibleTop && bounds.bottom <= bounds.visibleBottom + 1,
      `Start the first night is clipped at ${width}×${height}: ${JSON.stringify(bounds)}`);
  }
  for (const player of players) { const own = await snap(player.key); player.role = own.party.you.role; player.id = own.player.id; }
  const vampire = players.find(player => player.role === 'vampire');
  const oracle = players.find(player => player.role === 'oracle');
  const warden = players.find(player => player.role === 'warden');
  const villagers = players.filter(player => player.role === 'villager');
  assert.equal(villagers.length, 3, 'six players: one vampire, Oracle, Warden and three villagers');
  // These four play through the API but must remain present throughout the night.
  for (const player of players.filter(member => member !== vampire && member !== villagers[0])) {
    const stream = await fetch(site + '/api/rooms/' + code + '/live', {
      headers: { 'x-game-key': player.key }, signal: presence.signal,
    });
    assert.equal(stream.status, 200);
  }
  const vampirePhone = await open(vampire.key, false, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const villagerPhone = await open(villagers[0].key, false, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await phase(vampirePhone, 'blood-roles');
  await phase(villagerPhone, 'blood-roles');
  await tvIsNeutral('deal');
  for (const [phone, expected] of [[vampirePhone, 'Vampire'], [villagerPhone, 'Villager']]) {
    const brief = phone.locator('.blood-role-card');
    assert.equal(await brief.locator('h2').isVisible(), false, 'role is sealed on first deal');
    await brief.locator('summary').click();
    assert.equal(await brief.locator('h2').innerText(), expected);
    assert.equal(await brief.locator('.blood-peek-close').isVisible(), true);
    await brief.locator('summary').click();
    assert.equal(await brief.locator('h2').isVisible(), false);
  }
  assert.ok(!/Vampire/.test(await villagerPhone.locator('.blood-game').innerText()), 'a villager\'s phone names no vampire');
  await shot(tv, 'tv-1-roles'); await shot(vampirePhone, 'phone-vampire-1-role'); await shot(villagerPhone, 'phone-villager-1-role');
  console.log('PASS: roles are dealt to phones only');

  // Everyone taps ready; night falls on its own.
  await vampirePhone.locator('[data-action="blood-ready"]').click();
  await villagerPhone.locator('[data-action="blood-ready"]').click();
  for (const player of players.filter(p => p !== vampire && p !== villagers[0])) assert.equal((await act(player, { action: 'ready' })).status(), 204);
  await phase(tv, 'blood-night');
  await phase(vampirePhone, 'blood-night');
  await phase(villagerPhone, 'blood-night');
  await tvIsNeutral('night');
  assert.equal(await tv.locator('.blood-village button').count(), 0, 'nothing to tap on the TV');
  assert.equal(await vampirePhone.locator('.blood-seat[data-action="blood-pick"]').count(), 5, 'the vampire can pick any of the five others');
  assert.equal(await villagerPhone.locator('.blood-seat[data-action="blood-pick"]').count(), 5, 'a villager\'s phone looks just as busy');
  // At a glance the two phones look alike: same heading, same closed role card.
  const glance = page => page.evaluate(() => [
    document.querySelector('.blood-head h1').textContent,
    document.querySelector('.blood-head p').textContent,
    document.querySelector('.blood-role-card').innerText,
    getComputedStyle(document.querySelector('.blood-role-card')).borderColor,
    document.querySelector('.blood-role-card').open,
    [...document.querySelectorAll('.blood-night-seats button')].map(button => {
      return [button.offsetWidth, button.offsetHeight];
    }),
  ]);
  assert.deepEqual(await glance(vampirePhone), await glance(villagerPhone), 'night screens give no role away at a glance');
  for (const phone of [vampirePhone, villagerPhone]) {
    assert.doesNotMatch(await phone.locator('.blood-game').innerText(), /vampire|villager|bite|guard|hunch|partner|oracle/i);
  }
  const assertViewportContains = async (page, selector, label) => {
    const geometry = await page.evaluate(selector => {
      const measure = el => {
        const rect = el.getBoundingClientRect();
        return { node: el.tagName.toLowerCase(), className: el.className, action: el.dataset.action,
          left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height };
      };
      return { viewport: { width: innerWidth, height: innerHeight }, phase: document.querySelector('.game')?.dataset.phase,
        missing: selector.split(',').filter(part => !document.querySelector(part)),
        elements: [...document.querySelectorAll(selector)].map(measure),
        layout: [...document.querySelectorAll('.blood-game,.blood-head,.blood-stage,.phase-timer-bar')].map(measure) };
    }, selector);
    const fits = !geometry.missing.length && geometry.elements.every(rect => rect.width > 0 && rect.height > 0
      && rect.left >= -1 && rect.top >= 0 && rect.right <= geometry.viewport.width + 1 && rect.bottom <= geometry.viewport.height + 1);
    if (!fits) await page.screenshot({ path: `${out}/layout-failure-${label.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png` });
    assert.ok(fits, `${label}: ${JSON.stringify(geometry)}`);
  };
  assert.equal(await tv.locator('#timer').count(), 1, 'one native Bloodmoon clock');
  assert.equal(await tv.locator('.phase-timer-bar').count(), 0, 'no extra row above the fixed stage');
  assert.equal(await tv.locator('.blood-head [data-action="clock"]').count(), 1, 'Pause stays beside the native clock');
  await assertViewportContains(tv, '.blood-village,.blood-chronicle,[data-action="advance"],.blood-head [data-action="clock"]', '720p map and host controls in view');
  await tv.locator('.blood-head [data-action="clock"]').click();
  await tv.locator('.round-break').waitFor();
  assert.ok((await snap(host)).pausedAt > 0, 'native Pause still stops the phase clock');
  await tv.locator('.round-break [data-action="clock"]').click();
  await phase(tv, 'blood-night');
  await phase(vampirePhone, 'blood-night');
  await phase(villagerPhone, 'blood-night');
  assert.equal((await snap(host)).pausedAt, undefined, 'Resume returns to the same night');
  await assertViewportContains(tv, '.blood-village,.blood-chronicle,[data-action="advance"],.blood-head [data-action="clock"]', '720p resumed map and host controls in view');
  await villagerPhone.setViewportSize({ width: 360, height: 640 });
  await villagerPhone.emulateMedia({ reducedMotion: 'reduce' });
  await assertViewportContains(villagerPhone, '.blood-game > .blood-night-seats,.blood-role-card > summary,.blood-cipher > summary', 'night choices and cipher fit small phone');
  await shot(villagerPhone, 'phone-360-reduced-motion');
  await villagerPhone.setViewportSize({ width: 390, height: 844 });
  const overflow = await vampirePhone.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 1, 'no sideways scroll on the phone');
  const tap = await vampirePhone.locator('.blood-seat[data-action="blood-pick"]').first().boundingBox();
  assert.ok(tap.height >= 44 && tap.width >= 44, 'big tap targets');
  await shot(tv, 'tv-2-night'); await shot(vampirePhone, 'phone-vampire-2-night'); await shot(villagerPhone, 'phone-villager-2-night');

  // Each living phone has an optional cipher that never appears on the TV.
  const cipher = vampirePhone.locator('.blood-cipher');
  const initialCipher = (await snap(vampire.key)).party.you.nightCipher;
  assert.equal(initialCipher.locked, false);
  assert.equal(initialCipher.solution, undefined);
  assert.equal(await tv.locator('.blood-cipher').count(), 0);
  await cipher.locator('summary').click();
  const choices = cipher.locator('[data-action="blood-cipher"]');
  assert.deepEqual(await choices.allTextContents(), initialCipher.options);
  await shot(vampirePhone, 'phone-night-cipher');
  await choices.first().tap();
  await cipher.locator('.blood-cipher-outcome').waitFor();
  const submitted = (await snap(vampire.key)).party.you.nightCipher;
  assert.equal(submitted.correct, submitted.solution === initialCipher.options[0]);
  assert.equal((await snap(villagers[0].key)).party.you.nightCipher.locked, false);
  assert.equal((await snap(host)).phase, 'blood-night');
  await vampirePhone.reload({ waitUntil: 'domcontentloaded' });
  await phase(vampirePhone, 'blood-night');
  assert.equal(await cipher.locator('[data-action="blood-cipher"]').count(), 0);
  assert.equal((await snap(vampire.key)).party.you.nightCipher.locked, true);
  console.log('PASS: private night cipher submits once, survives reload, and leaves name choices open');

  // The vampire bites a villager; the Warden guards someone else.
  const victim = villagers[1];
  await vampirePhone.locator(`.blood-seat[data-id="${victim.id}"]`).click();
  await vampirePhone.locator('.blood-locked').waitFor({ timeout: 5000 });
  const privateBrief = villagerPhone.locator('.blood-role-card');
  await privateBrief.locator('summary').click();
  assert.match(await privateBrief.innerText(), /private hunch/);
  await privateBrief.locator('summary').focus();
  const refreshed = villagerPhone.waitForFunction(previous => document.querySelector('.blood-role-card') !== previous, await privateBrief.elementHandle());
  assert.equal((await act(oracle, { action: 'night', id: vampire.id })).status(), 204);
  await refreshed;
  assert.equal(await privateBrief.evaluate(el => el.open && el.querySelector('summary') === document.activeElement), true, 'another phone’s choice preserves this brief and focus');
  await villagerPhone.locator(`.blood-seat[data-id="${vampire.id}"]`).click();
  await villagerPhone.locator('.blood-game[data-night-choice] .blood-locked').waitFor();
  assert.equal(await privateBrief.evaluate(el => el.open), false, 'locking the name seals the brief');
  assert.equal(await vampirePhone.locator('.blood-locked').innerText(), await villagerPhone.locator('.blood-locked').innerText(), 'identical receipt across different roles');
  await shot(villagerPhone, 'phone-choice-received');
  assert.equal((await act(warden, { action: 'night', id: villagers[2].id })).status(), 204);
  assert.equal((await act(villagers[2], { action: 'night', id: vampire.id })).status(), 204);
  assert.equal((await snap(host)).phase, 'blood-night', 'the night waits for everyone');
  assert.equal((await act(victim, { action: 'night', id: vampire.id })).status(), 204);
  await phase(tv, 'blood-dawn');
  assert.match(await tv.locator('.blood-news').innerText(), new RegExp(victim.name + ' was bitten'));
  const oracleView = await snap(oracle.key);
  assert.deepEqual(oracleView.party.you.findings.map(f => [f.name, f.vampire]), [[vampire.name, true]], 'only the Oracle learns the result');
  assert.equal((await snap(host)).party.you, undefined);
  await phase(villagerPhone, 'blood-dawn');
  assert.doesNotMatch(await villagerPhone.locator('.blood-game').innerText(), /you suspected/i);
  await villagerPhone.locator('.blood-role-card summary').click();
  assert.match(await villagerPhone.locator('.blood-role-body').innerText(), new RegExp('You suspected ' + vampire.name));
  assert.doesNotMatch(await tv.locator('.blood-game').innerText(), /hunch|you suspected|vision|cipher/i);
  await shot(tv, 'tv-3-dawn');
  console.log('PASS: night resolves, the TV announces the bite, the Oracle\'s finding stays private');

  await advance();
  await phase(tv, 'blood-day');
  await phase(vampirePhone, 'blood-day');
  await tvIsNeutral('day');
  await shot(tv, 'tv-4-day'); await shot(vampirePhone, 'phone-vampire-4-day');
  // Abstain for one day to give the bitten player's phone a second night.
  await advance();
  await phase(tv, 'blood-vote');
  const living = players.filter(p => p !== victim);
  for (const p of living) assert.equal((await act(p, { action:'vote', id:'abstain' })).status(), 204);
  await phase(tv, 'blood-verdict');
  await advance();
  await phase(tv, 'blood-night');
  const fallenPhone = await open(victim.key, false, { viewport:{width:360,height:640}, isMobile:true, hasTouch:true, reducedMotion:'reduce' });
  await phase(fallenPhone,'blood-night');
  let posts = 0;
  fallenPhone.on('request', request => { if (request.method() === 'POST' && request.url().endsWith('/party')) posts++; });
  assert.equal(await fallenPhone.locator('[data-action="blood-predict"]').count(),living.length + 1);
  assert.equal(await tv.locator('.blood-prediction').count(),0);
  assert.equal(await vampirePhone.locator('.blood-prediction').count(),0);
  const progressBefore = (await snap(host)).party.done;
  await fallenPhone.locator('[data-action="blood-predict"][data-id="nobody"]').tap();
  await fallenPhone.getByText('Prediction saved on this phone.', {exact:false}).waitFor();
  assert.equal((await snap(host)).party.done,progressBefore);
  assert.equal(posts,0,'a fallen prediction sends no ballot to the server');
  await fallenPhone.reload({waitUntil:'domcontentloaded'});
  await fallenPhone.getByText('Prediction saved on this phone.', {exact:false}).waitFor();
  // The Warden protected villagers[2] on the first night; they may protect the Oracle here.
  for (const p of living) {
    const target = p === vampire || p === warden ? oracle : vampire;
    assert.equal((await act(p,{ action:'night',id:target.id })).status(),204);
  }
  await phase(fallenPhone,'blood-dawn');
  await fallenPhone.getByText('You predicted it!',{exact:true}).waitFor();
  assert.equal((await snap(host)).party.dawn.victim,null);
  assert.doesNotMatch(await tv.locator('.blood-game').innerText(),/prediction/i);
  await shot(fallenPhone,'phone-fallen-prediction');
  await advance();
  await phase(tv, 'blood-day');
  console.log('PASS: fallen phone prediction survives reload and reflects only the public dawn');

  await advance();
  await phase(tv, 'blood-vote');
  await phase(villagerPhone, 'blood-vote');
  await shot(villagerPhone, 'phone-villager-5-vote');
  await villagerPhone.locator(`.blood-seat[data-id="${vampire.id}"]`).click();
  await villagerPhone.locator('.blood-locked').waitFor({ timeout: 5000 });
  assert.equal(await tv.locator('.blood-tally').count(), 0, 'no tally before the vote closes');
  await shot(tv, 'tv-5-vote');
  for (const player of [oracle, warden, villagers[2]]) assert.equal((await act(player, { action: 'vote', id: vampire.id })).status(), 204);
  assert.equal((await act(victim, { action: 'vote', id: vampire.id })).status(), 403, 'the bitten player has no vote');
  await vampirePhone.locator('[data-action="blood-vote"][data-id="abstain"]').click();
  await phase(tv, 'blood-verdict');
  assert.match(await tv.locator('.blood-news').innerText(), new RegExp(vampire.name + ' is banished'));
  await shot(tv, 'tv-6-verdict');
  await advance();
  await tv.locator('.game[data-phase="finished"] .blood-finished').waitFor({ timeout: 15000 });
  assert.match(await tv.locator('.blood-head h1').innerText(), /Hollowmere is saved/i);
  assert.equal(await tv.locator('.blood-cast li').count(), 6, 'every role is shown at the end');
  await vampirePhone.locator('.blood-finished').waitFor({ timeout: 15000 });
  await shot(tv, 'tv-7-finished'); await shot(vampirePhone, 'phone-vampire-7-finished');
  assert.deepEqual(errors, [], 'no page errors');
  console.log('PASS: vote, verdict and village win');
  await checkBloodmoonCapacity(browser, site, out);
} finally {
  presence.abort();
  await browser.close();
}
