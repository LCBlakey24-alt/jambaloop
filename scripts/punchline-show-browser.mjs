import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage']});
const errors = [];
const presence = new AbortController();
await mkdir('browser-screenshots', {recursive: true});
try {
  const hostContext = await browser.newContext({viewport: {width: 1280, height: 720}});
  const phoneContext = await browser.newContext({viewport: {width: 320, height: 568}, isMobile: true, hasTouch: true});
  const request = hostContext.request;
  const api = async (path, key, data, expected = 200) => {
    const response = await request[data === undefined ? 'get' : 'post'](site + '/api/rooms' + path,
      {headers: key ? {'x-game-key': key} : {}, ...(data === undefined ? {} : {data})});
    assert.equal(response.status(), expected, await response.text());
    return expected === 204 ? undefined : response.json();
  };
  const {code, host} = await api('', undefined, {mode: 'punchline', category: 'mixed', format: 'choice', count: 3, seconds: 0}, 201);
  const path = '/' + code;
  const keys = [];
  for (let i = 0; i < 12; i++) keys.push((await api(path + '/join', undefined, {name: 'Writer ' + (i + 1)}, 201)).key);
  await Promise.all(keys.slice(1).map(key => fetch(site + '/api/rooms' + path + '/live', {headers: {'x-game-key': key}, signal: presence.signal})));
  let state = await api(path, host);
  const advance = async () => {
    const current = await api(path, host);
    await api(path + '/advance', host, {game: current.game, index: current.index, phase: current.phase, punchlineVersion: current.party?.show?.version}, 204);
  };
  await advance();
  await hostContext.addInitScript(session => sessionStorage.setItem('quizmas-session', JSON.stringify(session)), {code, key: host, host: true});
  await phoneContext.addInitScript(session => sessionStorage.setItem('quizmas-session', JSON.stringify(session)), {code, key: keys[0], host: false});
  const tv = await hostContext.newPage();
  const phone = await phoneContext.newPage();
  for (const page of [tv, phone]) page.on('pageerror', error => errors.push(error.message));
  await Promise.all([tv.goto(site, {waitUntil: 'domcontentloaded'}), phone.goto(site, {waitUntil: 'domcontentloaded'})]);
  await phone.locator('textarea[name="reply"]').waitFor();
  await phone.locator('textarea[name="reply"]').fill('A penguin with an extremely important clipboard. Round 1, entry 1.');
  await tv.getByRole('button', {name: 'Use TV spotlights', exact: true}).click();
  await tv.getByRole('button', {name: 'Use gallery and instant results'}).waitFor();
  assert.equal(await phone.locator('textarea[name="reply"]').inputValue(), 'A penguin with an extremely important clipboard. Round 1, entry 1.', 'presentation controls preserve an unfinished phone reply');
  await phone.getByRole('button', {name: 'Lock in reply', exact: true}).click();

  const textFor = (round, i) => `A penguin with an extremely important clipboard. Round ${round + 1}, entry ${i + 1}.`;
  async function writeOthers(round, first = 0) {
    const current = await api(path, host);
    for (let i = first; i < keys.length; i++) await api(path + '/party', keys[i], {game: current.game, index: round, action: 'write', text: textFor(round, i)}, 204);
  }
  await writeOthers(0, 1);
  await tv.locator('.punchline-spotlight').waitFor();
  await phone.locator('.party-vote-card').first().waitFor();
  assert.equal(await phone.locator('.party-vote-card').count(), 12, 'every phone gets the complete ballot during TV spotlights');
  state = await api(path, host);
  assert.ok(state.party.ballot.every(entry => entry.name === undefined && entry.votes === undefined));
  // A keyboard presenter can keep pressing Enter after each server update.
  await tv.getByRole('button', {name: 'Next entry', exact: true}).focus();
  for (const entryNumber of [2, 3]) {
    await tv.keyboard.press('Enter');
    await tv.waitForFunction(number => document.querySelector('.punchline-entry-number')?.textContent === `Entry ${number} of 12`, entryNumber);
    await tv.waitForFunction(() => document.activeElement?.matches('[data-show-action="next"]:enabled'));
  }
  assert.equal(await phone.locator('.party-vote-card').count(), 12);
  await tv.getByRole('button', {name: 'Show all entries', exact: true}).click();
  await tv.locator('.punchline-gallery').waitFor();
  assert.equal(await tv.locator('.party-vote-card').count(), 12);
  assert.equal((await api(path, host)).party.show.enabled, true, 'gallery does not turn off the staged results');

  async function checkTv(label, width = 1280, height = 720) {
    await tv.setViewportSize({width, height});
    await tv.locator('.punchline-round').evaluate(async element => {await document.fonts.ready; await Promise.allSettled(element.getAnimations({subtree: true}).map(animation => animation.finished));});
    // Let the existing on-demand TV toolbar hide naturally before checking the
    // audience's settled view. Mouse/keyboard activity intentionally reveals it.
    await tv.waitForFunction(() => {
      const title = document.querySelector('.punchline-round > h1');
      if (!title || document.body.classList.contains('tv-chrome-visible')) return false;
      const toolbar = document.querySelector('.game.immersive > .game-top');
      if (toolbar?.getBoundingClientRect().bottom > 0) return false;
      const box = title.getBoundingClientRect();
      return box.top >= 0 && title.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    });
    const layout = await tv.evaluate(() => ({width: innerWidth, height: innerHeight,
      bodyWidth: document.documentElement.scrollWidth, bodyHeight: document.documentElement.scrollHeight,
      actions: [...document.querySelectorAll('.punchline-round button:not(:disabled)')].filter(button => button.getClientRects().length).map(button => {
        const box = button.getBoundingClientRect(); return {label: button.textContent, top: box.top, bottom: box.bottom, right: box.right};}),
      cardText: [...document.querySelectorAll('.punchline-gallery .party-vote-card p')].map(p => parseFloat(getComputedStyle(p).fontSize))}));
    assert.ok(layout.bodyHeight <= height + 1 && layout.bodyWidth <= width + 1, 'TV stays on one screen: ' + JSON.stringify(layout));
    assert.ok(layout.actions.every(button => button.top >= 0 && button.bottom <= height + 1 && button.right <= width + 1), 'TV controls stay visible: ' + JSON.stringify(layout));
    assert.ok(layout.cardText.every(size => size >= 16), 'full-gallery text stays readable');
    await tv.screenshot({path: `browser-screenshots/punchline-${label}-${width}x${height}.png`});
  }
  await checkTv('gallery');
  await checkTv('gallery', 1920, 1080);
  await tv.setViewportSize({width: 1280, height: 720});
  await tv.getByRole('button', {name: 'Use TV spotlights', exact: true}).click();
  await tv.locator('.punchline-spotlight').waitFor();
  await checkTv('spotlight');
  await checkTv('spotlight', 1024, 768);
  await tv.setViewportSize({width: 1280, height: 720});

  // The phone remains a single scrollable ballot at both narrow portrait and landscape.
  for (const [width, height] of [[320, 568], [844, 390]]) {
    await phone.setViewportSize({width, height});
    const last = phone.locator('.party-vote-button').last();
    await last.scrollIntoViewIfNeeded();
    const tappable = await last.evaluate(button => {
      const box = button.getBoundingClientRect();
      return {height: box.height, right: box.right, visible: button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)), width: innerWidth};
    });
    assert.ok(tappable.height >= 44 && tappable.right <= tappable.width + 1 && tappable.visible, 'last ballot option remains tappable: ' + JSON.stringify(tappable));
    assert.equal(await phone.locator('.party-vote-card').count(), 12);
    await phone.screenshot({path: `browser-screenshots/punchline-phone-ballot-${width}x${height}.png`});
  }
  await phone.setViewportSize({width: 320, height: 568});
  state = await api(path, host);
  const target = state.party.ballot.find(entry => entry.text === textFor(0, 1));
  await phone.locator(`[data-action="bluff-vote"][data-id="${target.id}"]`).click();
  await phone.locator('.party-vote-confirmation').waitFor();
  async function voteOthers(round, first = 0) {
    const current = await api(path, host);
    for (let i = first; i < keys.length; i++) {
      const target = current.party.ballot.find(entry => entry.text === textFor(round, (i + 1) % keys.length));
      await api(path + '/party', keys[i], {game: current.game, index: round, action: 'vote', id: target.id}, 204);
    }
  }
  await voteOthers(0, 1);
  await tv.getByRole('button', {name: 'Reveal first result', exact: true}).waitFor();
  assert.equal(await tv.locator('.punchline-result').count(), 0);
  await phone.getByRole('button', {name: 'Reveal first result', exact: true}).focus();
  await phone.keyboard.press('Enter');
  await tv.locator('.punchline-result').waitFor();
  await phone.waitForFunction(() => document.activeElement?.matches('[data-show-action="reveal"]:enabled'));
  state = await api(path, host);
  assert.equal(state.party.show.revealed, 1);
  assert.ok(state.players.every(player => player.score === 0));
  assert.ok(state.party.ballot.slice(1).every(entry => entry.name === undefined && entry.votes === undefined));
  await checkTv('first-result');
  await tv.reload({waitUntil: 'domcontentloaded'});
  await tv.locator('.punchline-result').waitFor();
  assert.equal((await api(path, host)).party.show.revealed, 1, 'refresh resumes the current result');
  await tv.emulateMedia({reducedMotion: 'reduce'});
  for (let revealed = 2; revealed <= keys.length; revealed++) {
    await phone.keyboard.press('Enter');
    if (revealed < keys.length) {
      await phone.waitForFunction(count => document.querySelector('.punchline-progress')?.textContent.startsWith(count + ' of '), revealed);
      await phone.waitForFunction(() => document.activeElement?.matches('[data-show-action="reveal"]:enabled'));
    } else {
      await phone.locator('.punchline-favourites').waitFor();
      await phone.waitForFunction(() => document.activeElement?.matches('.punchline-round [data-action="advance"]:enabled'));
    }
  }
  await tv.locator('.punchline-favourites').waitFor();
  assert.match(await tv.locator('.punchline-favourites').innerText(), /12 joint round favourites/);
  assert.equal(await tv.locator('.punchline-favourite-entry').count(), 12);
  await checkTv('joint-favourites');
  await phone.locator('.punchline-favourites').waitFor();
  await phone.screenshot({path: 'browser-screenshots/punchline-phone-results-320x568.png'});
  const captain = await api(path, keys[0]);
  assert.equal(captain.isCaptain, true);
  const advanceButton = phone.locator('.punchline-round [data-action="advance"]');
  assert.equal(await advanceButton.count(), 1, JSON.stringify({phase: captain.phase, show: captain.party.show, buttons: await phone.locator('.punchline-round button').allTextContents()}));
  await advanceButton.click();
  await phone.locator('textarea[name="reply"]').waitFor();
  assert.equal((await api(path, host)).party.show.enabled, true);
  for (const round of [1, 2]) {
    await writeOthers(round);
    await voteOthers(round);
    await tv.getByRole('button', {name: 'Skip to all results', exact: true}).waitFor();
    await tv.getByRole('button', {name: 'Skip to all results', exact: true}).focus();
    await tv.keyboard.press('Enter');
    await tv.locator('.punchline-favourites').waitFor();
    await tv.waitForFunction(() => document.activeElement?.matches('.punchline-round [data-action="advance"]:enabled'));
    await advance();
  }
  state = await api(path, host);
  assert.equal(state.phase, 'finished');
  assert.ok(state.players.every(player => player.score === 400), 'ordinary and double-point final rounds score once');
  assert.deepEqual(errors, []);
  console.log('PASS: Punchline gallery/spotlights, full phone ballots, staged private results, captain/keyboard controls, ties, refresh, reduced motion and complete match');
} finally {
  presence.abort();
  await browser.close();
}
