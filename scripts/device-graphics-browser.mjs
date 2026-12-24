// Every game but the bowling is a flat picture on every TV: one with WebGL, one without it, and one that still
// remembers the old 3D setting. The dice on the board and in Dice Rally are compared with the server's.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {boardMap} from '../public/board-maps.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
// CI runners have no GPU, so ask for software WebGL explicitly: the first pass is a TV that could draw 3D.
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const context = await browser.newContext({viewport: {width: 1280, height: 720}});
const page = await context.newPage();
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

try {
  await mkdir('browser-screenshots',{recursive:true});
  // What a TV that used the old switch still has saved.
  await page.addInitScript(()=>localStorage.setItem('jambaloop-2d-graphics','0'));
  await page.goto(site,{waitUntil:'domcontentloaded'});
  const flat = async label => assert.deepEqual(await page.evaluate(() => performance.getEntriesByType('resource')
    .map(entry => entry.name).filter(name => /three|\.glb/i.test(name))), [], label + ': no 3D files fetched');
  for (const webgl of [true,false]) {
    const on = webgl ? 'with WebGL' : 'without WebGL';
    if (!webgl) await page.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args) {
        return /^webgl|experimental-webgl/i.test(type) ? null : original.call(this,type,...args);
      };
    });
    for (const mode of ['board','dice']) {
      const room=await game(mode);
      await page.locator('#board-stage').waitFor();
      if (webgl && mode==='board') await page.screenshot({path:'browser-screenshots/board-show-table.png'});
      await page.locator('.turn-copy [data-action="roll"]').click();
      const stage=page.locator('.game[data-phase="rolling"] #board-stage');
      await stage.waitFor();
      const label=await stage.getAttribute('aria-label');
      const state=await request('/'+room.code,room.host);
      if(mode==='board'){
        assert.ok(await stage.locator('.board-space[data-landing="true"]').count());
        assert.equal(label,'Race board, '+boardMap(state.boardLength).name+', rolled '+state.motion.die+', landing on space '+state.motion.to);
      } else {
        assert.equal(label,'Rolled '+state.motion.dice.join(' and '));
      }
      assert.ok(await stage.locator('.die-badge').first().isVisible());
      assert.equal(await stage.locator('canvas').count(),0,'the flat picture has no canvas');
      await flat(mode);
      console.log('PASS: '+mode+' shows the rolled value '+on);
    }
    await game('quizrace');
    await page.locator('.dash-lanes').waitFor();
    await page.waitForFunction(()=>{ const box=document.querySelector('.dash-lanes').getBoundingClientRect(); return box.width>innerWidth*.6 && box.height>innerHeight*.3; });
    await flat('quizrace');
    console.log('PASS: Symbol Dash shows its lanes '+on);
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}
