import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const site = process.env.SITE ?? 'http://127.0.0.1:32000';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN ?? '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage']
});
const api = await browser.newContext();
const errors = [];
await mkdir('browser-screenshots', {recursive: true});

async function openClient(code, key, host) {
  const context = await browser.newContext({reducedMotion: 'reduce',
    viewport: host ? {width: 1280, height: 720} : {width: 390, height: 844},
    isMobile: !host, hasTouch: !host});
  await context.addInitScript(session => sessionStorage.setItem('quizmas-session', JSON.stringify(session)), {code, key, host});
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(site, {waitUntil: 'domcontentloaded'});
  return page;
}

async function check(privacy) {
  const privateTeam = privacy === 'private-team';
  const created = await api.request.post(site+'/api/rooms', {data: {
    mode: privateTeam ? 'showdown' : 'classic', category:'general', format:'choice', count:5, seconds:0,
    playStyle: privateTeam ? 'teams' : 'individual', teamCount:2, privateQuestions:privateTeam,
    phoneView: privacy === 'full' ? 'full' : 'answers'
  }});
  assert.equal(created.status(), 201, await created.text());
  const {code, host} = await created.json();
  const url = site+'/api/rooms/'+code;
  const keys = [];
  for (const name of ['Robin', 'Finch']) {
    const res = await api.request.post(url+'/join', {data:{name}});
    assert.equal(res.status(), 201, await res.text());
    keys.push((await res.json()).key);
  }
  const snapshot = async key => (await api.request.get(url, {headers:{'x-game-key':key}})).json();
  for (let i = 0; i < 4; i++) {
    const state = await snapshot(host);
    if (state.phase === 'question') break;
    const next = await api.request.post(url+'/advance', {headers:{'x-game-key':host}, data:{
      game:state.game, index:state.index, phase:state.phase, lobbyVersion:state.lobbyVersion
    }});
    assert.ok(next.ok(), await next.text());
  }
  const tv = await snapshot(host);
  const player = await snapshot(keys[0]);
  assert.equal(player.phase, 'question');
  assert.ok(Number.isInteger(player.question.difficulty));
  assert.equal(player.question.correct, undefined);
  assert.equal(player.question.source, undefined);
  if (privateTeam) {
    assert.equal(tv.question, undefined, 'neutral TV lacks private team prompts and levels');
    const other = await snapshot(keys[1]);
    assert.notEqual(other.question.prompt, player.question.prompt);
  } else {
    assert.equal(tv.question.difficulty, player.question.difficulty);
    assert.equal(player.question.prompt, privacy === 'full' ? tv.question.prompt : undefined);
  }
  for (const [isHost, key] of [[true,host],[false,keys[0]]]) {
    const page = await openClient(code, key, isHost);
    try {
      await page.locator('.game[data-phase="question"]').waitFor({timeout:20000});
      const badge = page.locator('.question-difficulty');
      if (privateTeam && isHost) {
        assert.equal(await badge.count(), 0);
        assert.ok(!(await page.locator('body').innerText()).includes(player.question.prompt));
        continue;
      }
      // The level is on the phones only: the TV keeps to the question (owner, 22 December 2026).
      if (isHost) {
        assert.equal(await badge.count(), 0, 'no level badge on the TV');
        if (privacy === 'answers') await page.screenshot({path:'browser-screenshots/question-level-tv.png', animations:'disabled'});
        continue;
      }
      await badge.waitFor();
      assert.equal(await badge.innerText(), 'Level '+player.question.difficulty);
      const rect = await badge.boundingBox();
      const {width, height} = page.viewportSize();
      assert.ok(rect && rect.x >= 0 && rect.y >= 0 && rect.x+rect.width <= width+1 && rect.y+rect.height <= height+1);
      const answer = page.locator('[data-action="answer"]').first();
      await answer.waitFor();
      const last = await page.locator('[data-action="answer"]').last().boundingBox();
      assert.ok(last && last.y + last.height <= height + 1, 'all choices fit above the bottom edge');
      if (privacy === 'answers') await page.screenshot({path:'browser-screenshots/question-level-phone.png', animations:'disabled'});
    } finally { await page.context().close(); }
  }
  console.log('PASS: '+privacy+' level, privacy and layout');
}

try {
  for (const privacy of ['answers', 'full', 'private-team']) await check(privacy);
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
