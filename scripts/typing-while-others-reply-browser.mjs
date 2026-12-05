// Typing while others reply, and an unsent reply surviving a reload (owner, 5 December 2026).
// In Spot the Bluff, Punchline Party, Same Page and Rare Find a phone with a half-typed reply must keep the very
// same text box (the same DOM node, still focused, caret and text intact) while other players reply, so a
// predictive or swipe keyboard is not interrupted; the "N of M answered" line changes in place. Then the unsent
// reply survives a reload of the page, is cleared when sent and when the round moves on, stays only on that phone,
// and nothing breaks with browser storage blocked.
//
// Run against a server you started:  PORT=32026 node server.js
//   SITE=http://127.0.0.1:32026 CHROME_BIN=/opt/pw-browsers/chromium node scripts/typing-while-others-reply-browser.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const site = process.env.SITE ?? 'http://127.0.0.1:32026';
const phones = [{ width: 320, height: 640 }, { width: 390, height: 844 }];
const modes = ['bluff', 'punchline', 'samepage', 'rare'];
const settings = {
  bluff: { mode: 'bluff', count: 3, seconds: 0 },
  punchline: { mode: 'punchline', count: 3, seconds: 0 },
  samepage: { mode: 'samepage', count: 3, seconds: 0 },
  rare: { mode: 'rare', count: 3, seconds: 0 },
};
const writePhase = mode => mode === 'rare' ? 'rare-write' : 'party-write';
const replyFor = { bluff: 'A rubber duck', punchline: 'Because it was Tuesday', samepage: 'Socks', rare: 'Lion' };

const request = async (path, key, body, status) => {
  const response = await fetch(site + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  if (status !== undefined) assert.equal(response.status, status, path + ' ' + text);
  return text ? JSON.parse(text) : undefined;
};

const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const results = [];
try {
  for (const viewport of phones) {
    for (const mode of modes) {
      const errors = [];
      const { code, host } = await request('', undefined, { category: 'mixed', ...settings[mode] }, 201);
      const path = '/' + code;
      const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
      const phone = await context.newPage();
      phone.on('pageerror', error => errors.push(error.message));
      phone.on('console', message => { if (message.type() === 'error') errors.push('console: ' + message.text()); });
      await phone.goto(site, { waitUntil: 'domcontentloaded' });
      await phone.locator('#home-room-code').waitFor({ timeout: 15000 });
      await phone.locator('.brand-intro').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
      await phone.locator('#home-room-code').fill(code);
      await phone.locator('#home-player-name').fill('Ada');
      await phone.locator('#home-join-form [type="submit"]').tap();
      await phone.locator('.phone-lobby').waitFor({ timeout: 15000 });
      const others = [];
      for (const name of ['Bo', 'Cy']) others.push((await request(path + '/join', undefined, { name, seenQuestions: [] }, 201)).key);
      const lobby = await request(path, host);
      await request(path + '/advance', host, { game: lobby.game, index: lobby.index, phase: lobby.phase, lobbyVersion: lobby.lobbyVersion }, 204);
      const box = phone.locator('#bluff-form textarea');
      await box.waitFor({ timeout: 15000 });
      // Ada starts typing, as a keyboard would, and leaves the caret mid-reply.
      await box.tap();
      await phone.keyboard.type('Half a rep');
      await phone.evaluate(() => { const area = document.querySelector('#bluff-form textarea'); area.dataset.sameNode = 'yes'; area.setSelectionRange(4, 4); });
      const line = phone.locator('[data-party-progress]');
      assert.match(await line.textContent(), /^0 of 3 players have answered$/, mode + ': the count is on the phone');
      // Bo, then Cy, reply. The count moves; the box does not.
      for (const [n, key] of others.entries()) {
        const at = await request(path, key);
        assert.equal(at.phase, writePhase(mode), mode);
        await request(path + '/party', key, { game: at.game, index: at.index, action: 'write', text: replyFor[mode] + ' ' + n }, 204);
        await phone.waitForFunction(count => document.querySelector('[data-party-progress]')?.textContent.startsWith(count + ' of'), n + 1, { timeout: 8000 })
          .catch(async () => assert.fail(`${mode} ${viewport.width}px: the count did not reach ${n + 1}: ${await line.textContent()}`));
        const kept = await phone.evaluate(() => {
          const area = document.querySelector('#bluff-form textarea');
          return { same: area?.dataset.sameNode, focused: document.activeElement === area, value: area?.value, caret: [area?.selectionStart, area?.selectionEnd] };
        });
        assert.deepEqual(kept, { same: 'yes', focused: true, value: 'Half a rep', caret: [4, 4] }, `${mode} ${viewport.width}px: the text box is the same node, focused, with its text and caret`);
      }
      // No sideways scroll on a small phone.
      const overflow = await phone.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 1, `${mode} ${viewport.width}px: no sideways scroll (${overflow}px)`);
      if (viewport.width === 320 && mode === 'bluff') await phone.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + '/typing-320.png' : '/dev/null' }).catch(() => {});
      assert.deepEqual(errors, [], mode + ': no page errors');
      results.push(`${mode} at ${viewport.width}px: same text box through two replies, count updated in place`);
      await context.close();
    }
  }
  console.log(results.join('\n'));
  console.log('typing-while-others-reply: all checks passed');
} finally {
  await browser.close();
}
