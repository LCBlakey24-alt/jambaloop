// Treat the Fire TV user agent as a way to exercise the rendering policy.
// SwiftShader timings are diagnostic only, not device performance numbers.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const streams = new AbortController();
try {
  const tv = await browser.newPage({viewport:{width:1280,height:720}, deviceScaleFactor:1.5,
    userAgent:'Mozilla/5.0 (Linux; Android 9; AFTKA) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 Chrome/120.0.6099.230 Safari/537.36'});
  const errors = [];
  tv.on('pageerror',error=>errors.push(error.message));
  const created = await tv.request.post(site+'/api/rooms',{data:{
    mode:'strike', category:'mixed', format:'choice', count:1, seconds:0, playStyle:'individual', strikeFrames:3, strikeAlley:process.env.ALLEY || 'frosty' // the busiest alley to draw
  }});
  assert.equal(created.status(),201);
  const {code,host} = await created.json();
  const url = site+'/api/rooms/'+code;
  const players = [];
  for (const name of ['Riley','Jules']) {
    const joined = await tv.request.post(url+'/join',{data:{name}});
    assert.equal(joined.status(),201);
    players.push(await joined.json());
  }
  await keepTestSeatsOnline(site,code,players,streams.signal);
  await tv.addInitScript(session=>{
    sessionStorage.setItem('quizmas-session',JSON.stringify(session));
    sessionStorage.setItem('jambaloop-welcomed',session.code);
    sessionStorage.setItem('jambaloop-screen','tv');
    const frame = window.requestAnimationFrame.bind(window);
    window.alleyFrames = 0;
    window.pinInstances = [];
    const gl = WebGL2RenderingContext.prototype;
    const draw = gl.drawElementsInstanced;
    gl.drawElementsInstanced = function(...args) {
      if (this.canvas.classList.contains('strike-alley-canvas')) window.pinInstances.push(args[4]);
      return draw.apply(this,args);
    };
    window.requestAnimationFrame = fn => {
      if (fn.name === 'tvTick') window.alleyFrames++;
      return frame(fn);
    };
  },{code,key:host,host:true});
  const start = await tv.request.post(url+'/advance',{headers:{'x-game-key':host},data:{game:1,phase:'lobby',index:0}});
  assert.equal(start.status(),204);
  const started = Date.now();
  await tv.goto(site,{waitUntil:'domcontentloaded'});
  const canvas = tv.locator('[data-strike3d="ready"] .strike-alley-canvas');
  await canvas.waitFor({timeout:60000});
  const read = () => canvas.evaluate(c=>({width:c.width,height:c.height,displayWidth:c.clientWidth,displayHeight:c.clientHeight,
    ticks:window.alleyFrames, pins:window.pinInstances.at(-1)}));
  const first = await read();
  console.log('First ready canvas',first,'elapsed ms',Date.now()-started);
  await mkdir('browser-screenshots',{recursive:true});
  await tv.screenshot({path:'browser-screenshots/strike-budget.png'});
  let settled = await read();
  assert.equal(settled.pins,10,'only ten pin instances for a full Classic rack');
  assert.ok(settled.ticks > 0,'observed the initial TV frame');
  assert.ok(settled.width * settled.height <= 960 * 540);
  // A late snapshot may redraw the alley once, so the quiet spell can start again; a loop would never give one.
  let idle;
  for (let spell = 0; spell < 3; spell++) {
    if (idle) settled = idle;
    await tv.waitForTimeout(1600);
    idle = await read();
    console.log('Idle frame requests over 1.6s',idle.ticks-settled.ticks);
    if (idle.ticks === settled.ticks) break;
  }
  assert.equal(idle.ticks,settled.ticks,'no alley loop while awaiting the next ball');
  await tv.setViewportSize({width:1920,height:1080});
  await tv.waitForFunction(w=>document.querySelector('.strike-alley-canvas')?.clientWidth>w,first.displayWidth);
  await tv.waitForFunction(t=>window.alleyFrames > t,idle.ticks);
  const resized = await read();
  console.log('After resize',resized);
  assert.ok(resized.width*resized.height <= 960*540);
  assert.ok(Math.abs(resized.width/resized.height-resized.displayWidth/resized.displayHeight)<0.01);
  await canvas.evaluate(c => c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await tv.locator('.bowl-canvas').waitFor({state:'visible'});
  await tv.waitForFunction(t=>window.alleyFrames > t,resized.ticks);
  assert.equal(await canvas.count(),0,'lost WebGL gives way to the flat lane');
  assert.deepEqual(errors,[]);
  console.log('PASS compact TV render, idle sleep, resize and context loss');
} finally {
  streams.abort();
  await browser.close();
}
