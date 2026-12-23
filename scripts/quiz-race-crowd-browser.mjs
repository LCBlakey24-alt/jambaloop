// Symbol Dash with a big group (19 December 2026): thirty karts on the TV and a 320px phone.
// Counts WebGL draw calls per frame on the 3D circuit (Fire TV user agent, SwiftShader) for
// a field of SIZES (default "12,30"), checks that every name in the standings stays on screen
// and readable at 720p and 1080p, and that the phone's sixteen symbols fit without sideways scrolling.
// SwiftShader frame times are diagnostic only, not device performance numbers.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const sizes = (process.env.SIZES || '12,30').split(',').map(Number);
const fireTv = 'Mozilla/5.0 (Linux; Android 9; AFTKA) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 Chrome/120.0.6099.230 Safari/537.36';
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('browser-screenshots',{recursive:true});
const results = [];
try {
  for (const size of sizes) {
    const streams = new AbortController();
    const api = await browser.newContext();
    const created = await api.request.post(site+'/api/rooms',{data:{mode:'quizrace',category:'mixed',count:5,seconds:0,format:'choice',raceLength:'long',raceDifficulty:'expert',raceQuestionSeconds:0}});
    assert.equal(created.status(),201);
    const {code,host} = await created.json();
    const url = site+'/api/rooms/'+code;
    const players = [];
    for (let n = 0; n < size; n++) {
      const joined = await api.request.post(url+'/join',{data:{name: n % 5 === 0 ? 'Alexandra-Louise '+(n+1) : 'Racer '+(n+1)}});
      assert.equal(joined.status(),201);
      players.push(await joined.json());
    }
    // The real phone owns the second seat's stream. A simulated connection
    // for that same key would cause a 409 and leave feedback stuck on screen.
    await keepTestSeatsOnline(site,code,players.filter((_, i) => i !== 1),streams.signal);
    const tvContext = await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1.5,userAgent:fireTv,reducedMotion:process.env.REDUCED?'reduce':'no-preference'});
    await tvContext.addInitScript(session=>{
      sessionStorage.setItem('quizmas-session',JSON.stringify(session));
      sessionStorage.setItem('jambaloop-welcomed',session.code);
      sessionStorage.setItem('jambaloop-screen','tv');
      window.raceDraws = {current:0, frames:[]};
      const count = function(original){ return function(...args){
        if (this.canvas?.classList?.contains('race-3d-canvas')) window.raceDraws.current++;
        return original.apply(this,args);
      }; };
      for (const proto of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype])
        for (const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])
          if (proto[name]) proto[name] = count(proto[name]);
      const frame = window.requestAnimationFrame.bind(window);
      let last = performance.now();
      const tick = time => {
        if (window.raceDraws.current) {
          // Read the drawing buffer now, before resizing the TV.
          const canvas = document.querySelector('.race-3d-canvas');
          const scale = canvas?.clientWidth ? Math.round(100 * canvas.width / canvas.clientWidth) / 100 : null;
          window.raceDraws.frames.push({calls:window.raceDraws.current, ms:time-last, scale});
        }
        window.raceDraws.current = 0; last = time; frame(tick);
      };
      frame(tick);
    },{code,key:host,host:true});
    const tv = await tvContext.newPage();
    const errors = [];
    tv.on('pageerror',error=>errors.push(error.message));
    await tv.goto(site,{waitUntil:'domcontentloaded'});
    await tv.locator('.game[data-mode="quizrace"]').waitFor({timeout:30000});
    // A 320px phone in the same race.
    const phoneContext = await browser.newContext({viewport:{width:320,height:640},isMobile:true,hasTouch:true});
    await phoneContext.addInitScript(session=>sessionStorage.setItem('quizmas-session',JSON.stringify(session)),{code,key:players[1].key,host:false});
    const phone = await phoneContext.newPage();
    phone.on('pageerror',error=>errors.push(error.message));
    const connected = phone.waitForResponse(response => new URL(response.url()).pathname === '/api/rooms/'+code+'/live');
    await phone.goto(site,{waitUntil:'domcontentloaded'});
    assert.equal((await connected).status(),200,'the phone receives live updates before the race starts');
    const lobby = await (await api.request.get(url,{headers:{'x-game-key':host}})).json();
    const start = await api.request.post(url+'/advance',{headers:{'x-game-key':host},data:{game:lobby.game,phase:lobby.phase,index:lobby.index,lobbyVersion:lobby.lobbyVersion}});
    assert.equal(start.status(),204);
    await tv.locator('.race-3d-canvas').waitFor({timeout:60000});
    await tv.waitForFunction(()=>document.querySelector('.game')?.dataset.phase==='race',null,{timeout:30000});
    await phone.locator('.race-phone').first().waitFor({timeout:20000});
    await phone.waitForTimeout(2500); // past the opening splash
    // The next grid can replace this one between waiting for the first symbol
    // and measuring the last. Sample one live grid atomically.
    const readButtons = requireAnswers => {
      const buttons = [...document.querySelectorAll('.race-answer')];
      if (requireAnswers && buttons.length !== 16) return false;
      return {overflowX:document.documentElement.scrollWidth>innerWidth+1,
        answers:buttons.filter(button => {
          const box = button.getBoundingClientRect();
          return box.width>0 && box.height>0 && box.left>=-1 && box.right<=innerWidth+1;
        }).length};
    };
    const phoneLayout = await (await phone.waitForFunction(readButtons,!process.env.FINISH,{timeout:30000})).jsonValue();
    await phone.screenshot({path:`browser-screenshots/quiz-race-crowd-${size}-phone320.png`});
    // Let the kart models load, then measure five seconds of racing.
    await tv.waitForTimeout(4000);
    await tv.evaluate(()=>{ window.raceDraws.frames = []; });
    // A third of the field answers so karts spread out down the track.
    for (const player of players.filter((_,i)=>i%3===0)) {
      const seen = await (await api.request.get(url,{headers:{'x-game-key':player.key}})).json();
      const q = seen.race?.own?.question;
      if (q) await api.request.post(url+'/race-answer',{headers:{'x-game-key':player.key},data:{game:seen.game,questionId:q.id,pass:true}});
    }
    await tv.waitForTimeout(5000);
    // Rendering can take longer than the sample window under software WebGL.
    if (!process.env.FINISH) await tv.waitForFunction(() => window.raceDraws.frames.length > 0, null, {timeout:30000});
    const draws = await tv.evaluate(()=>window.raceDraws.frames.slice());
    const calls = draws.map(f=>f.calls).sort((a,b)=>a-b);
    const times = draws.map(f=>f.ms).sort((a,b)=>a-b);
    const pick = (list,q)=>list[Math.min(list.length-1,Math.floor(q*list.length))];
    const layout = async () => tv.evaluate(()=>{
      const rows = [...document.querySelectorAll('.quiz-race-standings .race-rank-row')].filter(r=>!r.hasAttribute('data-off'));
      const box = r => r.getBoundingClientRect();
      const names = rows.map(r=>r.querySelector('.race-rank-name'));
      return {rows:rows.length, more:document.querySelector('.race-rank-more')?.textContent ?? '', bottom:Math.max(...rows.map(r=>box(r).bottom)), height:innerHeight, width:innerWidth,
        offscreen:rows.filter(r=>box(r).bottom>innerHeight+1||box(r).right>innerWidth+1).length,
        // The rows lie over the 3D circuit. Without a dark backing a pale building behind them washes the names out.
        backing:Math.min(...rows.map(r=>{ const colour = getComputedStyle(r).backgroundColor.match(/[\d.]+/g).map(Number); return colour[3] ?? 1; })),
        minFont:Math.min(...names.map(n=>parseFloat(getComputedStyle(n).fontSize))),
        canvasHeight:document.querySelector('.race-3d-canvas')?.getBoundingClientRect().height ?? 0,
        overflowX:document.documentElement.scrollWidth>innerWidth+1};
    });
    const at720 = await layout();
    await tv.screenshot({timeout:60000,path:`browser-screenshots/quiz-race-crowd-${size}-720.png`});
    await tv.setViewportSize({width:1920,height:1080});
    await tv.waitForTimeout(800);
    const at1080 = await layout();
    await tv.screenshot({timeout:60000,path:`browser-screenshots/quiz-race-crowd-${size}-1080.png`});
    const scales = [...new Set(draws.map(f => f.scale))];
    if (!process.env.FINISH) assert.ok(scales.length && scales.every(v => v >= .74 && v <= 1.51),
      'the live TV track rendered within its dynamic resolution limits');
    const row = {size, scales, frames:draws.length, drawCallsMedian:pick(calls,.5), drawCallsP90:pick(calls,.9), drawCallsMax:calls.at(-1),
      frameMsMedian:Math.round(pick(times,.5)), frameMsP95:Math.round(pick(times,.95)),
      tv720:at720, tv1080:at1080, phone:phoneLayout};
    results.push(row);
    console.log(JSON.stringify(row));
    // With FINISH the race is shortened and may end mid-measurement, so only the results are checked.
    if (!process.env.FINISH) for (const shot of [at720, at1080]) {
      // Twelve or fewer: everyone is listed live. A bigger field lists the top eight and how many more.
      assert.equal(shot.rows,size > 12 ? 8 : size,'the live TV standings');
      if (size > 12) assert.match(shot.more,new RegExp('\\+'+(size-8)+' more racing'));
      assert.equal(shot.offscreen,0,'no standings row falls off the TV');
      assert.ok(shot.minFont >= Math.max(16, .022*shot.height) - .5,'standings names meet the TV legibility floor');
      assert.ok(shot.backing >= .85,`the standings have a dark backing over the circuit (${shot.backing})`);
      assert.equal(shot.overflowX,false);
      assert.ok(shot.canvasHeight >= shot.height*.33,'the circuit keeps at least a third of the screen');
    }
    assert.equal(phoneLayout.overflowX,false,'no sideways scroll on a 320px phone');
    if (!process.env.FINISH) assert.equal(phoneLayout.answers,16,'all sixteen symbols fit across a 320px phone');
    // FINISH=1 (with the server started with a short RACE_LENGTH_SCALE): the TV results list every racer on one screen.
    if (process.env.FINISH) {
      await tv.setViewportSize({width:1280,height:720});
      await tv.waitForFunction(()=>document.querySelector('.game')?.dataset.phase==='finished',null,{timeout:240000});
      const done = await (await api.request.get(url,{headers:{'x-game-key':host}})).json();
      if (done.raceReplay) await api.request.post(url+'/race-replay',{headers:{'x-game-key':host},data:{game:done.game,action:'skip'}});
      await tv.locator('.race-finish-panel .race-results').waitFor({timeout:30000});
      await tv.waitForTimeout(800);
      for (const [width,height] of [[1280,720],[1920,1080]]) {
        await tv.setViewportSize({width,height});
        await tv.waitForTimeout(600);
        const finish = await tv.evaluate(()=>{
          const rows=[...document.querySelectorAll('.race-finish-panel .race-results > div')];
          const box=r=>r.getBoundingClientRect();
          return {rows:rows.length, offscreen:rows.filter(r=>box(r).bottom>innerHeight+1||box(r).right>innerWidth+1).length,
            clipped:rows.filter(r=>r.querySelector('strong').scrollWidth>r.querySelector('strong').clientWidth+1).length,
            minFont:Math.min(...rows.map(r=>parseFloat(getComputedStyle(r.querySelector('strong')).fontSize))), height:innerHeight,
            canvasHeight:document.querySelector('.race-3d-canvas, .quiz-race-svg')?.getBoundingClientRect().height ?? 0};
        });
        console.log('finish',size,width+'x'+height,JSON.stringify(finish));
        await tv.screenshot({timeout:60000,path:`browser-screenshots/quiz-race-crowd-${size}-finish-${height}.png`});
        assert.equal(finish.rows,size,'every racer is in the TV results');
        assert.equal(finish.offscreen,0,'no result falls off the TV');
        assert.ok(finish.clipped <= Math.ceil(size/5),'only the longest names are shortened');
        assert.ok(finish.minFont >= Math.max(16,.022*height)-.5,'results meet the TV legibility floor');
        row['finish'+height] = finish;
      }
    }
    assert.deepEqual(errors,[]);
    streams.abort();
    await Promise.all([api.close(),tvContext.close(),phoneContext.close()]);
  }
  console.log('PASS Symbol Dash crowd:',results.map(r=>`${r.size} karts ${r.drawCallsMedian} draw calls (max ${r.drawCallsMax})`).join(', '));
} finally {
  await browser.close();
}
