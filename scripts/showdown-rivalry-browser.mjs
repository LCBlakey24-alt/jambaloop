// A real four-side private game, a refreshed phone, a silent controller,
// and the recorded captain exchange on the TV.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { soundOn } from './sound-on.mjs';
import { chromium } from 'playwright';
import { keepTestSeatsOnline } from './keep-test-seats.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const out = process.env.OUT || 'browser-screenshots/showdown-rivalry';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'],
});
await mkdir(out, {recursive:true});
const streams = new AbortController();
try {
  const api = await browser.newContext();
  const post = async (path, data, key, status = 204) => {
    const response = await api.request.post(site + '/api/rooms' + path, {data, headers:key ? {'x-game-key':key} : {}});
    assert.equal(response.status(), status, await response.text());
    if (status !== 204) return response.json();
  };
  const {code, host} = await post('', {mode:'showdown', category:'mixed', count:5, seconds:0, teamCount:4, privateQuestions:true}, undefined, 201);
  const path = '/' + code;
  const players = [];
  for (const name of ['Ada','Bo','Cy','Dee','Eli','Fran','Gil','Hope']) players.push(await post(path+'/join',{name},undefined,201));
  // Keep the simulated seats online while Chromium loads on slow CI runners.
  // The fourth seat uses a real phone and opens its own stream below.
  await keepTestSeatsOnline(site, code, players.filter((_,index) => index !== 3), streams.signal);
  const state = async key => (await api.request.get(site+'/api/rooms'+path,{headers:{'x-game-key':key}})).json();
  const advance = async () => {
    const {game, phase, index, lobbyVersion} = await state(host);
    await post(path + '/advance', {game, phase, index, lobbyVersion}, host);
  };
  const errors = [], sources = new Map();
  const open = async (key, isHost, viewport) => {
    const ctx = await browser.newContext({viewport, reducedMotion:'reduce', isMobile:!isHost, hasTouch:!isHost});
    await ctx.addInitScript(session => sessionStorage.setItem('quizmas-session', JSON.stringify(session)), {code,key,host:isHost});
    // Even a browser that once asked for subtitles is shown none.
    if (isHost) await ctx.addInitScript(() => localStorage.setItem('jambaloop-subtitles','1'));
    const page = await ctx.newPage(), calls = [];
    sources.set(page, calls);
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', req => { const path = new URL(req.url()).pathname; if (path.startsWith('/audio/')) calls.push(path); });
    await page.goto(site,{waitUntil:'domcontentloaded'});
    return page;
  };
  const phase = (page, name) => page.locator('.game[data-phase="'+name+'"]').waitFor();
  const fits = async (locator, label) => {
    const inside = await locator.evaluate(el => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.x >= -1 && rect.y >= -1 && rect.right <= innerWidth+1 && rect.bottom <= innerHeight+1;
    });
    assert.ok(inside, label);
  };
  const tv = await open(host, true, {width:1280,height:720});
  await phase(tv, 'lobby');
  await soundOn(tv);
  const phone = await open(players[3].key, false, {width:390,height:844});
  await phase(phone, 'lobby');
  await advance();
  await phase(tv, 'question');
  await phase(phone, 'question');
  const privateStates = await Promise.all(players.map(p => state(p.key)));
  const own = privateStates[3], prompts = privateStates.map(p => p.question.prompt);
  assert.equal(new Set(prompts).size,players.length);
  const hostState = await state(host);
  assert.equal(hostState.question,undefined);
  assert.ok(privateStates.every(p => p.question.correct === undefined));
  for (const p of prompts) assert.ok(!(await tv.locator('.game').innerText()).includes(p));
  await phone.getByText(own.question.prompt, {exact:true}).first().waitFor();
  const badge = phone.locator('.your-team');
  await badge.filter({hasText:'Captain Clive'}).waitFor();
  const panels = tv.locator('.showdown-captains');
  assert.deepEqual(await panels.locator('li small').allTextContents(), ['Captain Max','Captain Poppy','Captain Baz','Captain Clive']);
  for (const size of [{width:1280,height:720},{width:1920,height:1080},{width:1024,height:768}]) {
    await tv.setViewportSize(size);
    await fits(panels.locator('li').last(), 'captain four visible at '+size.width);
    await fits(tv.locator('.round-footer [data-action="advance"]'), 'TV advance visible at '+size.width);
  }
  await tv.setViewportSize({width:1280,height:720});
  await tv.screenshot({path:out+'/tv-captains.png'});
  await phone.screenshot({path:out+'/phone-controller.png'});
  await fits(phone.locator('[data-action="answer"]').last(), 'last answer fits on the controller');
  await phone.locator('[data-action="answer"]').first().click();
  await phone.locator('.answer.selected').waitFor();
  await phone.reload({waitUntil:'domcontentloaded'});
  await phone.locator('.answer.selected').waitFor();
  assert.match(await badge.innerText(),/Captain Clive/);
  // Deliberately give nobody a response in the next round, irrespective of
  // which random question this first phone received.
  await advance();
  await phase(tv, 'reveal');
  await advance();
  await phase(tv, 'question');
  await advance();
  await phase(tv, 'reveal');
  await phase(phone, 'reveal');
  // The round's verdict is on the plate the question stands on, over the teams' podiums.
  await tv.locator('.question-panel').getByText('No correct answers · no round point').waitFor();
  assert.equal(await panels.locator('li[data-round]').count(),0,'no team rises when nobody was right');
  await phone.getByText('No correct answers · no round point', {exact:true}).first().waitFor();
  // Voices are off (23 December 2026): the moment has its sound, and nobody talks over it.
  await tv.waitForTimeout(1500);
  assert.equal(await tv.locator('.duo-caption').count(),0,'no spoken line, so no caption');
  assert.deepEqual(sources.get(tv).filter(path=>/\/audio\/(duo|narrator|prompts|debate)\//.test(path)),[],'no recorded voice is fetched');
  assert.ok(sources.get(tv).length>0,'the TV still plays its music and effects');
  assert.deepEqual(sources.get(phone), []);
  await tv.screenshot({path:out+'/tv-round-result.png'});
  for (let step = 0; step < 10 && (await state(host)).phase !== 'finished'; step++) await advance();
  const end = await state(host);
  assert.equal(end.phase, 'finished');
  await phase(tv, 'finished');
  await phase(phone, 'finished');
  const finalTeams = tv.locator('#post-ceremony .team-scoreboard');
  await finalTeams.waitFor();
  const board = await finalTeams.innerText();
  for (const team of end.teams) assert.ok(board.includes('Captain ' + team.captain));
  for (const team of end.teams.filter(t => end.teamWinners.includes(t.id)).slice(0,3)) {
    assert.ok((await tv.locator('.results-winner-banner').innerText()).includes('Team '+team.name));
  }
  await fits(finalTeams.locator('li').last(), 'fourth team visible in final standings');
  const clipped = await finalTeams.evaluate(list => {
    const bottom = list.closest('.results').getBoundingClientRect().bottom;
    return [...list.children].some(row => row.getBoundingClientRect().bottom > bottom + 1);
  });
  assert.equal(clipped, false, 'final team rows stay inside the results panel at 720p');
  await tv.screenshot({path:out+'/tv-final.png'});
  assert.deepEqual(errors, []);
  console.log('PASS: four captains, private questions, phone reconnect, three TV sizes, recorded captions and silent controllers');
} finally { streams.abort(); await browser.close(); }
