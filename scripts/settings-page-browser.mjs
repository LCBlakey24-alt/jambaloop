// The settings page before every game (owner, 22 December 2026): choosing a game on the captain's phone or the TV
// opens that game's settings, full screen, on the device that chose it. Back changes nothing; the big button chooses
// the game with those settings; the TV only says who is choosing.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { keepTestSeatsOnline } from './keep-test-seats.mjs';
import { playWithSettings, settingsPage, showMoreOptions, startParty } from './settings-helpers.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
await mkdir('browser-screenshots', { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  // GitHub's machines have no graphics card, and Chrome no longer draws 3D in software unless it is asked to.
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const seats = new AbortController();

async function call(path, body, key) {
  const response = await fetch(site + '/api/rooms' + path, { method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', ...(key && { 'x-game-key': key }) }, ...(body && { body: JSON.stringify(body) }) });
  if (response.status === 204) return null;
  const value = await response.json();
  if (!response.ok) throw Object.assign(new Error(path + ': ' + value.error), { status: response.status });
  return value;
}
/** A room whose lobby is showing the game carousel, with two people in it. */
async function pickerRoom() {
  const room = await call('', { mode: 'classic', category: 'mixed', count: 10, seconds: 30, format: 'mixed', picker: true });
  const alex = await call('/' + room.code + '/join', { name: 'Alex' });
  const sam = await call('/' + room.code + '/join', { name: 'Sam' });
  await keepTestSeatsOnline(site, room.code, [alex, sam], seats.signal);
  await call('/' + room.code + '/browse', { open: true, skipIntro: true, game: 1 }, room.host);
  return { ...room, alex, sam, state: (key = room.host) => call('/' + room.code, undefined, key) };
}
async function screen(room, key, { width, height, tv = false }) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...(tv ? {} : { isMobile: true, hasTouch: true }) });
  await context.addInitScript(({ code, key, host }) => {
    if (code) sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host }));
    if (host) localStorage.setItem('jambaloop-screen', 'tv');
    localStorage.setItem('jambaloop-onscreen-brief-v2', 'seen');
  }, { code: room?.code, key, host: tv });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
  await page.goto(site, { waitUntil: 'domcontentloaded' });
  return page;
}
const until = async (check, message) => {
  for (const end = Date.now() + 15000; ;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) assert.fail(message);
    await new Promise(resolve => setTimeout(resolve, 100));
  }
};
const browseTo = async (page, mode) => page.locator(`.game :is(.carousel-card,.picker-tile)[aria-current="true"][data-mode="${mode}"]`).waitFor({ state: 'attached', timeout: 15000 });
const picked = (page, name) => page.locator(`.settings-page [name="${name}"] + .setting-choices [aria-pressed="true"]`).getAttribute('data-setting-value');
const pick = (page, name, value) => page.locator(`.settings-page [name="${name}"] + .setting-choices [data-setting-value="${value}"]`).click();
/** What the room would play: only a chosen game or changed settings alter this. */
const chosen = state => JSON.stringify([Boolean(state.picker), state.mode, state.total, state.seconds, state.questionDifficulty, state.playStyle, state.lobbyVersion]);

try {
  // 1. The captain's phone: Play opens the page, the TV says who is choosing, and Back changes nothing.
  const room = await pickerRoom();
  const tv = await screen(room, room.host, { width: 1280, height: 720, tv: true });
  const captain = await screen(room, room.alex.key, { width: 390, height: 844 });
  const guest = await screen(room, room.sam.key, { width: 390, height: 844 });
  await call('/' + room.code + '/browse', { mode: 'dice', game: 1 }, room.host);
  for (const page of [tv, captain, guest]) await browseTo(page, 'dice');
  const before = chosen(await room.state());
  await captain.locator('[data-action="picker-play"]').click();
  await settingsPage(captain);
  assert.equal(await captain.locator('.settings-page .settings-head h2').innerText(), 'Dice Rally');
  for (const page of [tv, guest]) {
    const line = page.locator('[data-setting-up].is-setting-up');
    await line.waitFor({ timeout: 10000 });
    assert.equal(await line.innerText(), 'Alex is choosing the settings', 'the other screens say who is choosing, and nothing else');
  }
  assert.equal(await tv.locator('dialog[open]').count(), 0, 'the page opens only on the device that chose the game');
  assert.equal(chosen(await room.state()), before, 'the game is not chosen while the page is open');
  await tv.screenshot({ path: 'browser-screenshots/settings-page-tv-note.png' });
  await captain.screenshot({ path: 'browser-screenshots/settings-page-captain.png' });
  await pick(captain, 'questionDifficulty', 'hard');
  await captain.locator('[data-settings-back]').click();
  await captain.locator('#dialog[open]').waitFor({ state: 'detached', timeout: 5000 });
  await browseTo(captain, 'dice');
  await tv.locator('[data-setting-up].is-setting-up').waitFor({ state: 'detached', timeout: 10000 });
  assert.equal(chosen(await room.state()), before, 'Back returns to choosing a game without changing anything');
  console.log("PASS: the page opens on the captain's phone, the TV says who is choosing, and Back changes nothing");

  // 2. The big button at the end chooses the game with those settings, and every lobby shows them in one line.
  await captain.locator('[data-action="picker-play"]').click();
  await settingsPage(captain);
  assert.equal(await picked(captain, 'questionDifficulty'), 'mixed', 'the usual choice is already picked again');
  await pick(captain, 'questionDifficulty', 'hard');
  await pick(captain, 'count', '5');
  await pick(captain, 'seconds', '60');
  await captain.locator('.settings-page .play-style-options label', { hasText: 'Teams' }).click();
  await playWithSettings(captain);
  await captain.locator('[data-action="configure"]').waitFor({ timeout: 15000 });
  const state = await room.state();
  assert.deepEqual([state.picker ?? null, state.mode, state.total, state.seconds, state.questionDifficulty, state.playStyle], [null, 'dice', 5, 60, 'hard', 'teams']);
  assert.equal(state.settingUp, undefined, 'nobody is still choosing');
  for (const page of [tv, captain, guest]) {
    const line = page.locator('.lobby-settings-line');
    await line.waitFor({ timeout: 10000 });
    assert.equal(await line.innerText(), `Mixed Bag · Hard · 5 questions · 60s each · ${state.teamCount} teams`);
  }
  for (const page of [tv, captain]) assert.equal(await page.locator('[data-action="configure"]:visible', { hasText: 'Settings' }).count(), 1, 'the TV and the captain can change them');
  assert.equal(await guest.locator('[data-action="configure"]').count(), 0, 'other players cannot');
  assert.equal(await tv.locator('.lobby-detail:visible').count(), 0, 'the TV keeps the rest behind the scenes');
  await tv.screenshot({ path: 'browser-screenshots/settings-page-tv-lobby.png' });
  await captain.screenshot({ path: 'browser-screenshots/settings-page-captain-lobby.png' });
  console.log('PASS: the big button chooses the game with those settings and the lobby shows them');

  // 3. Change settings opens the same page on what was chosen; a change is saved, the TV can do it too.
  await captain.locator('[data-action="configure"]').click();
  await settingsPage(captain);
  assert.deepEqual([await picked(captain, 'questionDifficulty'), await picked(captain, 'count'), await picked(captain, 'seconds')], ['hard', '5', '60']);
  await tv.locator('[data-setting-up].is-setting-up', { hasText: 'Alex is choosing the settings' }).waitFor({ timeout: 10000 });
  // Someone else changing the game closes the page with a short reason, not a silent overwrite.
  await tv.locator('[data-action="configure"]').click();
  await playWithSettings(tv, async () => {
    await pick(tv, 'count', '15');
    await tv.locator('.settings-page .play-style-options label', { hasText: 'Individual' }).click();
  });
  const note = captain.locator('.settings-closed-note');
  await note.waitFor({ timeout: 10000 });
  assert.match(await note.innerText(), /changed on another screen/);
  assert.equal(await captain.locator('#dialog[open]').count(), 0);
  assert.equal((await room.state()).total, 15);
  await note.click();
  assert.equal(await captain.locator('.settings-closed-note').count(), 0, 'a tap puts the note away');
  console.log('PASS: Change settings opens on the chosen settings, on the phone and on the TV');

  // 4. The captain changes while the page is open: the old page closes with a note and the new captain can open it.
  await captain.locator('[data-action="configure"]').click();
  await settingsPage(captain);
  const settled = chosen(await room.state());
  const sam = (await room.state(room.sam.key)).player.id;
  await call('/' + room.code + '/captain', { player: sam, game: 1 }, room.host);
  await captain.locator('#dialog[open]').waitFor({ state: 'detached', timeout: 10000 });
  assert.match(await captain.locator('.settings-closed-note').innerText(), /Sam is the captain now/);
  await tv.locator('[data-setting-up].is-setting-up').waitFor({ state: 'detached', timeout: 10000 });
  await captain.screenshot({ path: 'browser-screenshots/settings-page-captain-changed.png' });
  await guest.locator('[data-action="configure"]').click();
  await settingsPage(guest);
  await tv.locator('[data-setting-up].is-setting-up', { hasText: 'Sam is choosing the settings' }).waitFor({ timeout: 10000 });
  assert.equal(chosen(await room.state()), settled, 'changing the captain changes no setting');
  // The TV starting the game closes the page for whoever had it.
  await tv.locator('[data-action="advance"]').click();
  await guest.locator('#dialog[open]').waitFor({ state: 'detached', timeout: 10000 });
  console.log('PASS: a new captain can open the page, and the old one closes with a note');
  for (const page of [tv, captain, guest]) await page.context().close();

  // 5. Every size: nothing clipped, nothing sideways, every control can be brought clear of the bars, and the big
  // button is always on the screen.
  const sizes = [
    ['phone 320x568', 320, 568], ['phone 390x844', 390, 844], ['phone 844x390', 844, 390], ['phone 568x320', 568, 320],
    ['TV 1280x720', 1280, 720, true], ['TV 960x540', 960, 540, true]];
  const wide = await pickerRoom();
  for (const [name, width, height, isTv = false] of sizes) {
    const page = await screen(wide, isTv ? wide.host : wide.alex.key, { width, height, tv: isTv });
    for (const mode of ['classic', 'board', 'potato', 'quizrace', 'edge']) {
      await call('/' + wide.code + '/browse', { mode, game: 1 }, wide.host);
      await browseTo(page, mode);
      await page.locator('[data-action="picker-play"]').click();
      await settingsPage(page);
      await showMoreOptions(page);
      const report = await page.evaluate(() => {
        const groups = document.querySelector('.settings-page .settings-groups'), dialog = document.querySelector('#dialog');
        const problems = [], list = groups.getBoundingClientRect(), frame = dialog.getBoundingClientRect();
        if (Math.abs(frame.width - innerWidth) > 1 || Math.abs(frame.height - innerHeight) > 1) problems.push(`the page is ${frame.width}x${frame.height}`);
        if (groups.scrollWidth > groups.clientWidth || document.documentElement.scrollWidth > innerWidth) problems.push('sideways scroll');
        const submit = dialog.querySelector('.settings-foot [type="submit"]').getBoundingClientRect();
        if (submit.top < list.bottom - 1 || submit.bottom > innerHeight || submit.height < 44) problems.push('the big button is not clear of the list');
        for (const control of dialog.querySelectorAll('button, select, .play-style-options span, .switch-row, .format-picks-grid label')) {
          if (control.closest('.is-merged') || control.matches('.is-buttons') || !control.getClientRects().length) continue;
          const name = (control.textContent || control.name).trim().slice(0, 30);
          if (groups.contains(control)) groups.scrollTop += control.getBoundingClientRect().top - list.top - list.height / 2 + control.offsetHeight / 2;
          const box = control.getBoundingClientRect();
          if (box.height < 43.5) problems.push(`${name} is ${Math.round(box.height)}px high`);
          if (box.left < 0 || box.right > innerWidth + .5) problems.push(`${name} runs off the side`);
          if (control.scrollWidth > control.clientWidth + 1) problems.push(`${name} is clipped`);
          if (groups.contains(control) && (box.top < list.top - 1 || box.bottom > list.bottom + 1)) problems.push(`${name} cannot be brought into view`);
          if (control.matches('.setting-choice')) for (const text of control.children) {
            const inner = text.getBoundingClientRect();
            if (inner.left < box.left || inner.right > box.right || inner.top < box.top || inner.bottom > box.bottom) problems.push(`${name}: its words do not fit`);
          }
        }
        if (dialog.scrollTop || dialog.querySelector('#dialog-content').scrollTop) problems.push('the page itself has scrolled');
        return problems;
      });
      assert.deepEqual(report, [], `${name}, ${mode}`);
      await page.evaluate(() => { document.querySelector('.settings-groups').scrollTop = 0; });
      if (mode === 'classic') await page.screenshot({ path: `browser-screenshots/settings-page-${name.replace(' ', '-')}.png` });
      await page.locator('[data-settings-back]').click();
      await page.locator('#dialog[open]').waitFor({ state: 'detached', timeout: 5000 });
    }
    await page.context().close();
  }
  console.log('PASS: the page fits every phone and TV size with nothing clipped');

  // 6. A TV with only a remote: arrows and OK reach every row and the button at the end.
  for (const [width, height] of [[1280, 720], [960, 540]]) {
    const night = await pickerRoom();
    const page = await screen(night, night.host, { width, height, tv: true });
    await call('/' + night.code + '/browse', { mode: 'dice', game: 1 }, night.host);
    await browseTo(page, 'dice');
    const focus = () => page.evaluate(() => {
      const on = document.activeElement, box = on.getBoundingClientRect(), row = on.closest('fieldset') ?? on.closest('label');
      const target = on.matches('input[type="radio"]') ? on.nextElementSibling : on;
      return { inPage: Boolean(on.closest('.settings-page')), submit: on.matches('[type="submit"]'), more: on.matches('[data-more-settings]'),
        name: (on.closest('label')?.querySelector('.setting-name') ?? row?.querySelector('legend') ?? on).textContent.trim(), value: on.dataset.settingValue,
        ring: parseFloat(getComputedStyle(target).outlineWidth), top: box.top, bottom: box.bottom, height: innerHeight };
    });
    // The remote starts on nothing: the first press highlights the centre game, and ↓ reaches Play.
    await page.locator('[data-action="picker-play"]').focus();
    await page.keyboard.press('Enter');
    await settingsPage(page);
    const rows = [];
    let on = await focus();
    for (let press = 0; press < 40 && !on.submit; press++) {
      assert.ok(on.inPage && on.ring >= 3, `the remote can see where it is: ${JSON.stringify(on)}`);
      assert.ok(on.top >= 0 && on.bottom <= on.height, `${on.name} is on the screen when it is highlighted`);
      if (rows.at(-1) !== on.name) rows.push(on.name);
      await page.keyboard.press('ArrowDown');
      on = await focus();
    }
    assert.ok(on.submit, `the arrows reach the big button, after ${rows.join(' > ')}`);
    for (const name of ['Topic', 'Question difficulty', 'Questions', 'Time per question', 'How are you playing?', 'Rules', 'More options']) assert.ok(rows.some(row => row.startsWith(name)), `the remote passes ${name}: ${rows}`);
    // Back up to Questions, one to the side, OK, and down again to the button.
    for (let press = 0; press < 40 && on.name !== 'Questions'; press++) { await page.keyboard.press('ArrowUp'); on = await focus(); }
    assert.equal(on.name, 'Questions', 'the arrows go back up the list');
    for (let press = 0; press < 3; press++) await page.keyboard.press('ArrowRight');
    on = await focus();
    assert.equal(on.name, 'Questions');
    const value = on.value;
    await page.keyboard.press('Enter');
    assert.equal(await picked(page, 'count'), value, 'OK picks the highlighted choice');
    assert.equal((await focus()).value, value, 'the highlight stays on it');
    for (let press = 0; press < 40 && !(await focus()).submit; press++) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.locator('[data-action="configure"]').waitFor({ timeout: 15000 });
    const result = await night.state();
    assert.deepEqual([result.mode, String(result.total)], ['dice', value]);
    // Escape (the remote's Back in some browsers) closes the page too, changing nothing.
    const kept = chosen(result);
    await page.locator('[data-action="configure"]').focus();
    await page.keyboard.press('Enter');
    await settingsPage(page);
    await page.keyboard.press('Escape');
    await page.locator('#dialog[open]').waitFor({ state: 'detached', timeout: 5000 });
    assert.equal(chosen(await night.state()), kept);
    await page.context().close();
  }
  // The page counts the questions these settings leave. However long that takes, the remote still reaches the button,
  // and pressing it early plays as soon as the count is in: the press is neither lost nor sent before its time.
  {
    const night = await pickerRoom();
    const page = await screen(night, night.host, { width: 1280, height: 720, tv: true });
    let answer; const counted = new Promise(resolve => { answer = resolve; });
    await page.route('**/api/settings-options', async route => { await counted; await route.continue(); });
    await call('/' + night.code + '/browse', { mode: 'dice', game: 1 }, night.host);
    await browseTo(page, 'dice');
    await page.locator('[data-action="picker-play"]').focus();
    await page.keyboard.press('Enter');
    const form = await settingsPage(page);
    assert.equal(await form.locator('[data-supply-note]').innerText(), 'Checking available questions…');
    const onButton = () => page.evaluate(() => document.activeElement.matches('.settings-foot [type="submit"]'));
    for (let press = 0; press < 40 && !await onButton(); press++) await page.keyboard.press('ArrowDown');
    assert.ok(await onButton(), 'the remote reaches the big button while the questions are still being counted');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    assert.ok((await night.state()).picker, 'nothing is chosen until the count is in');
    answer();
    await page.locator('[data-action="configure"]').waitFor({ timeout: 15000 });
    assert.equal((await night.state()).mode, 'dice', 'the early press chooses the game');
    await page.context().close();
  }
  console.log('PASS: a TV remote reaches every setting and the button at the end, however slowly the questions are counted');

  // 7. Host a party on a game's own tile: the page comes first, Back opens no room, and the room then plays that game.
  const home = await screen(undefined, undefined, { width: 1280, height: 720 });
  await home.locator('#game-carousel .carousel-card, .game-tile').first().waitFor({ timeout: 15000 });
  if (await home.locator('[data-action="carousel-view"]').isVisible()) await home.locator('[data-action="carousel-view"]').click();
  await home.locator('.game-tile[data-mode="brain"]').click();
  const host = home.locator('#game-preview [data-action="party"]');
  await host.click();
  await settingsPage(home);
  assert.equal(await home.locator('.settings-page .settings-head h2').innerText(), 'Brain Ladder');
  await home.locator('[data-settings-back]').click();
  assert.equal(await home.evaluate(() => sessionStorage.getItem('quizmas-session')), null, 'Back opens no room');
  await host.click();
  await playWithSettings(home, () => pick(home, 'count', '7'));
  await home.locator('[data-gather-tv]').waitFor({ timeout: 15000 });
  const own = JSON.parse(await home.evaluate(() => sessionStorage.getItem('quizmas-session')));
  await call('/' + own.code + '/join', { name: 'Kit' });
  await startParty(home);
  await home.locator('.lobby-settings-line', { hasText: /7/ }).waitFor({ timeout: 20000 });
  const opened = await call('/' + own.code, undefined, own.key);
  assert.deepEqual([opened.picker ?? null, opened.mode, opened.total], [null, 'brain', 7], 'the room opens on the game and settings from the tile');
  await home.context().close();
  console.log("PASS: a game's own Host button opens its settings page before the room");

  // 8. Games with written 18+ prompts keep their labelled tick box, off.
  const { afterHoursModes, isComingSoon } = await import('../public/game-config.js');
  const adult = afterHoursModes.find(mode => !isComingSoon(mode));
  if (adult) {
    const late = await pickerRoom();
    const page = await screen(late, late.alex.key, { width: 390, height: 844 });
    await call('/' + late.code + '/browse', { mode: adult, game: 1 }, late.host);
    await browseTo(page, adult);
    await page.locator('[data-action="picker-play"]').click();
    await settingsPage(page);
    const tick = page.locator('.settings-page [name="afterDark"]');
    assert.equal(await tick.isChecked(), false, 'After Hours is off unless someone switches it on');
    assert.match(await page.locator('.settings-page #after-dark-field').innerText(), /adults only \(18\+\)/);
    await page.context().close();
  }
  // 9. If the page's layout cannot be fetched, choosing a game still works: the same form opens plain.
  {
    const weak = await pickerRoom();
    const page = await screen(weak, weak.alex.key, { width: 390, height: 844 });
    await page.route(/settings-page[^/]*\.js/, route => route.abort());
    await page.reload({ waitUntil: 'domcontentloaded' });
    await call('/' + weak.code + '/browse', { mode: 'wheel', game: 1 }, weak.host);
    await browseTo(page, 'wheel');
    await page.locator('[data-action="picker-play"]').click();
    const plain = page.locator('#dialog[open] #configure-form');
    await plain.waitFor({ timeout: 15000 });
    assert.equal(await page.locator('#dialog.settings-page').count(), 0);
    await plain.locator('[name="count"]').selectOption('5');
    await plain.locator('[type="submit"]').click();
    await page.locator('.lobby-settings-line', { hasText: /5/ }).waitFor({ timeout: 15000 });
    const chosen = await call('/' + weak.code, undefined, weak.host);
    assert.deepEqual([chosen.mode, chosen.total], ['wheel', 5]);
    await page.context().close();
  }
  assert.deepEqual(errors, []);
  console.log('PASS: settings page');
} finally {
  seats.abort();
  await browser.close();
}
