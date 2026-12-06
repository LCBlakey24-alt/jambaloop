// Big-group suggestions in the lobby (owner, 6 December 2026). With 8 or more players seated, the settings for
// Spot the Bluff and Hot Potato suggest a 5-round or 5-potato match, with a one-tap control. Nothing changes until
// it is tapped, the suggestion goes once the setting is already 5 or more, and a group of 7 never sees it.
// Checks the captain's settings on a 320×568 phone and the TV's settings at 1280×720 and 1920×1080: the line and the
// button fit, the button is at least 44px, no sideways scroll, and Save keeps the chosen length.
// Run against a server: SITE=http://127.0.0.1:32041 CHROME_BIN=… node scripts/big-group-tips-browser.mjs
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:3000';
const shots = process.env.SHOTS || 'browser-screenshots';
await mkdir(shots, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const errors = [];
const api = async (path, key, data) => {
  const response = await fetch(site + '/api/rooms' + path, { method: data === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) }, body: data === undefined ? undefined : JSON.stringify(data) });
  assert.ok(response.ok, path + ': ' + await response.clone().text());
  return response.status === 204 ? null : response.json();
};
async function screen(room, key, host, viewport) {
  const page = await browser.newPage({ viewport, isMobile: !host, hasTouch: !host, reducedMotion: 'reduce' });
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(({ code, key, host }) => { sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host })); sessionStorage.setItem('jambaloop-welcomed', code); }, { code: room.code, key, host });
  await page.goto(site + '/?room=' + room.code);
  await page.locator('.game[data-phase="lobby"]').waitFor({ timeout: 15000 });
  return page;
}
async function roomFor(settings, players) {
  const room = await api('', null, settings);
  room.path = '/' + room.code;
  room.seats = [];
  for (let i = 0; i < players; i++) room.seats.push(await api(room.path + '/join', null, { name: 'Player ' + (i + 1) }));
  room.state = () => api(room.path, room.host);
  return room;
}
async function settings(page) {
  await page.locator('[data-action="configure"]').first().click();
  const form = page.locator('#configure-form');
  await form.waitFor();
  return form;
}
const close = async page => { await page.keyboard.press('Escape'); await page.locator('#configure-form').waitFor({ state: 'hidden' }); };
async function fits(page, selector, label) {
  const result = await page.locator(selector).evaluate(tip => {
    tip.scrollIntoView({ block: 'center' });
    const button = tip.querySelector('button').getBoundingClientRect();
    const line = tip.getBoundingClientRect();
    return { line: [line.left, line.right], button: [button.left, button.right, button.top, button.bottom, button.height],
      width: innerWidth, height: innerHeight, scroll: document.scrollingElement.scrollWidth, text: tip.innerText };
  });
  const [left, right, top, bottom, height] = result.button;
  assert.ok(result.scroll <= result.width + 1, label + ': no sideways scroll');
  assert.ok(result.line[0] >= 0 && result.line[1] <= result.width + 1, label + ': the suggestion fits across');
  assert.ok(height >= 44 && left >= 0 && right <= result.width + 1 && top >= 0 && bottom <= result.height + 1, label + ': the button is 44px and on screen');
  return result.text;
}
const shown = (form, game) => form.locator(`[data-group-tip="${game}"]`).isVisible();

try {
  // Spot the Bluff with 8 seated: the captain's phone at 320×568.
  const bluff = await roomFor({ mode: 'bluff', category: 'mixed', format: 'choice', count: 3, seconds: 0, playStyle: 'individual' }, 8);
  const captain = await screen(bluff, bluff.seats[0].key, false, { width: 320, height: 568 });
  let form = await settings(captain);
  assert.equal(await form.locator('[name="count"]').inputValue(), '3', 'the default is left alone');
  assert.ok(await shown(form, 'bluff'), 'the Bluff suggestion shows with 8 seated');
  assert.equal(await shown(form, 'potato'), false);
  const bluffText = await fits(captain, '[data-group-tip="bluff"]', 'bluff 320');
  assert.match(bluffText, /With 8 or more, 5 or 7 rounds give more people a turn as the bluffer/);
  assert.match(bluffText, /Use 5 rounds/);
  await captain.screenshot({ path: `${shots}/big-group-tip-bluff-phone-320.png` });
  await form.locator('[data-use-five="count"]').tap();
  assert.equal(await form.locator('[name="count"]').inputValue(), '5');
  assert.equal(await shown(form, 'bluff'), false, 'gone once the setting is 5');
  await form.locator('[name="count"]').selectOption('7');
  assert.equal(await shown(form, 'bluff'), false, 'and at 7');
  await form.locator('[name="count"]').selectOption('5');
  await form.getByRole('button', { name: 'Save settings', exact: true }).click();
  await form.waitFor({ state: 'hidden' });
  assert.equal((await bluff.state()).total, 5, 'Save keeps 5 rounds');
  form = await settings(captain);
  assert.equal(await shown(form, 'bluff'), false, 'no nagging once the room plays 5 rounds');
  await close(captain);

  // The TV's settings, at 1280×720 and 1920×1080.
  const tvRoom = await roomFor({ mode: 'bluff', category: 'mixed', format: 'choice', count: 3, seconds: 0, playStyle: 'individual' }, 9);
  const tv = await screen(tvRoom, tvRoom.host, true, { width: 1280, height: 720 });
  form = await settings(tv);
  assert.ok(await shown(form, 'bluff'));
  await fits(tv, '[data-group-tip="bluff"]', 'bluff TV 1280');
  await tv.screenshot({ path: `${shots}/big-group-tip-bluff-tv-1280.png` });
  await tv.setViewportSize({ width: 1920, height: 1080 });
  await fits(tv, '[data-group-tip="bluff"]', 'bluff TV 1920');

  // Hot Potato with 8 seated: one potato by default; the suggestion offers five.
  const potato = await roomFor({ mode: 'potato', category: 'mixed', count: 5, seconds: 0, potatoRounds: 1, potatoSeconds: 60 }, 8);
  const holder = await screen(potato, potato.seats[0].key, false, { width: 320, height: 568 });
  form = await settings(holder);
  assert.ok(await shown(form, 'potato'), 'the Hot Potato suggestion shows with 8 seated');
  const potatoText = await fits(holder, '[data-group-tip="potato"]', 'potato 320');
  assert.match(potatoText, /With 8 or more, a 5-potato match spreads the catches out/);
  assert.match(potatoText, /Use 5 potatoes/);
  await holder.screenshot({ path: `${shots}/big-group-tip-potato-phone-320.png` });
  await form.locator('[name="potatoRounds"]').selectOption('3');
  assert.ok(await shown(form, 'potato'), 'three potatoes still gets the suggestion');
  await form.locator('[data-use-five="potatoRounds"]').tap();
  assert.equal(await form.locator('[name="potatoRounds"]').inputValue(), '5');
  assert.equal(await shown(form, 'potato'), false);
  await form.getByRole('button', { name: 'Save settings', exact: true }).click();
  await form.waitFor({ state: 'hidden' });
  assert.equal((await potato.state()).total, 5, 'Save keeps five potatoes');

  // Seven seated: never shown.
  const small = await roomFor({ mode: 'potato', category: 'mixed', count: 5, seconds: 0, potatoRounds: 1, potatoSeconds: 60 }, 7);
  const smallPhone = await screen(small, small.seats[0].key, false, { width: 320, height: 568 });
  form = await settings(smallPhone);
  assert.equal(await shown(form, 'potato'), false, '7 players: no suggestion');
  await close(smallPhone);

  assert.deepEqual(errors, [], 'no page errors');
  console.log('Big-group suggestions: shown with 8 or more for Spot the Bluff and Hot Potato, one tap sets 5, gone at 5 or more, never with 7; fits at 320px, 1280 and 1920.');
} finally {
  await browser.close();
}
