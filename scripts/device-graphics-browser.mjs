// Choose lightweight graphics in the real TV screen check, then start all three games.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const context = await browser.newContext({viewport: {width: 1280, height: 720}});
const page = await context.newPage();
const requested = new Set();
page.on('request', request => requested.add(new URL(request.url()).pathname));
const errors = [];
page.on('pageerror', error => errors.push(error.message));

async function request(path, key, data) {
  const url = site + '/api/rooms' + path;
  const headers = key ? {'x-game-key': key} : {};
  const response = data ? await context.request.post(url, {headers, data}) : await context.request.get(url, {headers});
  if (!response.ok()) assert.fail(path+' returned '+response.status()+': '+await response.text());
  return response.status() === 204 ? undefined : response.json();
}

async function game(mode) {
  const room = await request('', null, {mode, category:'mixed', format:'choice', count:mode==='board'?12:5, seconds:0, ...(mode==='board' ? {playStyle:'teams', teamCount:2} : {})});
  const path = '/' + room.code;
  for (const name of ['Mia','Sam','Rowan']) await request(path+'/join', null, {name});
  await request(path+'/advance', room.host, {phase:'lobby',index:0,game:1});
  await page.evaluate(({code,host}) => {
    sessionStorage.setItem('quizmas-session', JSON.stringify({code, key:host, host:true}));
    sessionStorage.setItem('jambaloop-welcomed', code);
  }, room);
  await page.goto(site, {waitUntil:'domcontentloaded'});
  await page.locator('.host-screen[data-mode="'+mode+'"]').waitFor();
  return room;
}

async function screenCheck() {
  await page.goto(site+'/?device', {waitUntil:'domcontentloaded'});
  const choice=page.getByRole('checkbox',{name:/Use 2D boards and racing/});
  await choice.waitFor();
  return choice;
}

try {
  let choice=await screenCheck();
  assert.equal(await choice.isChecked(), false);
  await choice.focus();
  await page.keyboard.press('Enter');
  choice=await screenCheck();
  assert.equal(await choice.isChecked(), true, 'saved choice survives navigation');
  assert.equal(await page.evaluate(()=>localStorage.getItem('jambaloop-screen')), null);

  for (const mode of ['board','dice']) {
    const room=await game(mode);
    await page.locator('#board-stage[data-flat="true"]').waitFor();
    assert.equal(await page.locator('#board-stage canvas').count(),0);
    const roll=page.locator('.turn-copy [data-action="roll"]');
    await roll.click();
    await page.locator('.game[data-phase="rolling"] #board-stage[data-flat]').waitFor();
    const label=await page.locator('#board-stage[data-flat="true"]').getAttribute('aria-label');
    const state=await request('/'+room.code, room.host);
    if(mode==='board'){
      assert.ok(await page.locator('.board-fallback .fallback-tile[data-landing="true"]').count());
      assert.equal(label,'Race board, rolled '+state.motion.die+', landing on space '+state.motion.to);
    } else {
      assert.equal(label,'Rolled '+state.motion.dice.join(' and '));
    }
    assert.ok(await page.locator('#board-stage .die-badge').first().isVisible(),mode+' die is visible');
    console.log('PASS: '+mode+' 2D board and server roll');
  }
  await game('quizrace');
  await page.locator('.race-track-wrap .race-racer').first().waitFor();
  await page.waitForFunction(()=>/\d+:\d*[1-9]/.test(document.querySelector('[data-race-clock]')?.textContent || ''));
  assert.equal(await page.locator('.race-track-wrap canvas').count(),0);
  for (const file of ['/board.js','/race-3d.js','/vendor/three.module.js']) assert.ok(!requested.has(file),file+' was fetched in 2D mode');
  console.log('PASS: 2D race runs without fetching either 3D renderer or Three.js');

  choice=await screenCheck();
  await choice.uncheck();
  assert.equal(await (await screenCheck()).isChecked(),false);
  for (const [mode,file] of [['board','/board.js'],['quizrace','/race-3d.js']]) {
    const fetched=page.waitForResponse(r=>new URL(r.url()).pathname===file && r.ok());
    await game(mode);
    await fetched;
    const supportsWebGL=await page.evaluate(() => {
      const gl=document.createElement('canvas').getContext('webgl2');
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      return Boolean(gl);
    });
    const renderer = mode==='board' ? '#board-stage[data-rendered="true"] canvas' : '.race-track-wrap[data-race3d="ready"] canvas';
    const fallback = mode==='board' ? '.board-fallback' : '.quiz-race-svg';
    await page.locator(supportsWebGL ? renderer : fallback).waitFor({timeout:30000});
    console.log('PASS: '+mode+' drew the '+(supportsWebGL?'3D scene':'no-WebGL fallback'));
    console.log('PASS: '+mode+' resumes its automatic renderer after disabling the preference');
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}
