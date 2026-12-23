// Pinfall Party with a big group (19 December 2026): Pin Storm and Last Pin Standing with SIZE bowlers
// (default 30) all throwing at once. Counts WebGL draw calls per frame on the alley (Fire TV user agent,
// SwiftShader) while the balls roll, checks that the TV's lock-in bar and standings keep every name on
// screen and readable at 720p and 1080p, and screenshots the roll. SwiftShader timings are diagnostic only.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {fullResults} from './settings-helpers.mjs';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const size = Number(process.env.SIZE || 30);
const fireTv = 'Mozilla/5.0 (Linux; Android 9; AFTKA) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 Chrome/120.0.6099.230 Safari/537.36';
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('browser-screenshots',{recursive:true});
const summary = [];
try {
  for (const strikeMode of (process.env.MODES || 'storm,lastpin').split(',')) {
    const streams = new AbortController();
    const api = await browser.newContext();
    const created = await api.request.post(site+'/api/rooms',{data:{mode:'strike',category:'mixed',format:'choice',count:1,seconds:0,playStyle:'individual',strikeMode,strikeFrames:3}});
    assert.equal(created.status(),201,await created.text());
    const {code,host} = await created.json();
    const url = site+'/api/rooms/'+code;
    const seats = [];
    for (let n = 0; n < size; n++) {
      const joined = await api.request.post(url+'/join',{data:{name: n % 6 === 0 ? 'Bartholomew '+(n+1) : 'Bowler '+(n+1)}});
      assert.equal(joined.status(),201);
      seats.push(await joined.json());
    }
    await keepTestSeatsOnline(site,code,seats,streams.signal);
    const tvContext = await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1.5,userAgent:fireTv});
    await tvContext.addInitScript(session=>{
      sessionStorage.setItem('quizmas-session',JSON.stringify(session));
      sessionStorage.setItem('jambaloop-welcomed',session.code);
      sessionStorage.setItem('jambaloop-screen','tv');
      window.alleyDraws = {current:0, frames:[]};
      const count = original => function(...args){
        if (this.canvas?.classList?.contains('strike-alley-canvas')) window.alleyDraws.current++;
        return original.apply(this,args);
      };
      for (const proto of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype])
        for (const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])
          if (proto[name]) proto[name] = count(proto[name]);
      const frame = window.requestAnimationFrame.bind(window);
      const tick = () => { if (window.alleyDraws.current) window.alleyDraws.frames.push(window.alleyDraws.current); window.alleyDraws.current = 0; frame(tick); };
      frame(tick);
    },{code,key:host,host:true});
    const tv = await tvContext.newPage();
    const errors = [];
    tv.on('pageerror',error=>errors.push(error.message));
    await tv.goto(site,{waitUntil:'domcontentloaded'});
    const lobby = await (await api.request.get(url,{headers:{'x-game-key':host}})).json();
    const start = await api.request.post(url+'/advance',{headers:{'x-game-key':host},data:{game:lobby.game,phase:lobby.phase,index:lobby.index,lobbyVersion:lobby.lobbyVersion}});
    assert.equal(start.status(),204,await start.text());
    await tv.locator('.strike-stage.strike-tv').waitFor({timeout:30000});
    await tv.waitForTimeout(2500);
    const layout = () => tv.evaluate(()=>{
      const stage = document.querySelector('.strike-stage.strike-tv');
      const texts = [...stage.querySelectorAll('*')].filter(el=>[...el.childNodes].some(n=>n.nodeType===3&&/Bowler|Bartholomew/.test(n.textContent)));
      const box = el => el.getBoundingClientRect();
      const visible = texts.filter(el=>box(el).width>0&&getComputedStyle(el).visibility!=='hidden');
      const bar = document.querySelector('.strike-stage.strike-tv');
      return {names:new Set(visible.map(el=>(el.textContent.match(/(Bowler|Bartholomew) \d+/)||[''])[0])).size,
        boardRows:document.querySelectorAll('.strike-board-list li:not(.strike-board-more)').length,
        boardMore:document.querySelector('.strike-board-more')?.textContent ?? '',
        offscreen:visible.filter(el=>box(el).bottom>innerHeight+1||box(el).right>innerWidth+1||box(el).left< -1).length,
        minFont:Math.min(...visible.map(el=>parseFloat(getComputedStyle(el).fontSize))), height:innerHeight,
        overflowX:document.documentElement.scrollWidth>innerWidth+1};
    });
    const waiting = await layout();
    await tv.screenshot({path:`browser-screenshots/strike-crowd-${strikeMode}-${size}-aim.png`});
    // Everyone locks in through the API, as their phones would.
    const before = await tv.evaluate(()=>Number(document.querySelector('.strike-stage')?.dataset.strikeRevision ?? -1));
    for (const [index, seat] of seats.entries()) {
      const own = await (await api.request.get(url,{headers:{'x-game-key':seat.key}})).json();
      const throwId = own.strike?.volley?.throwId;
      assert.ok(throwId, 'bowler '+index+' holds a throw ID');
      const res = await api.request.post(url+'/strike',{headers:{'x-game-key':seat.key},data:{game:own.game,throwId,aim:((index*7)%9-4)/5,power:.55+(index%5)/10,style:'standard'}});
      assert.equal(res.status(),200,await res.text());
    }
    await tv.waitForFunction(revision=>Number(document.querySelector('.strike-stage')?.dataset.strikeRevision ?? -1)!==revision,before,{timeout:30000});
    await tv.evaluate(()=>{ window.alleyDraws.frames = []; });
    await tv.waitForTimeout(3500);
    const rolling = await tv.evaluate(()=>window.alleyDraws.frames.slice().sort((a,b)=>a-b));
    await tv.screenshot({path:`browser-screenshots/strike-crowd-${strikeMode}-${size}-roll-720.png`});
    await tv.setViewportSize({width:1920,height:1080});
    await tv.waitForTimeout(800);
    const at1080 = await layout();
    await tv.screenshot({path:`browser-screenshots/strike-crowd-${strikeMode}-${size}-roll-1080.png`});
    const pick = q => rolling[Math.min(rolling.length-1,Math.floor(q*rolling.length))];
    const row = {strikeMode,size,frames:rolling.length,drawCallsMedian:pick(.5),drawCallsMax:rolling.at(-1),waiting720:waiting,roll1080:at1080};
    console.log(JSON.stringify(row));
    summary.push(row);
    assert.equal(waiting.names,size,'every bowler is named on the TV while the throw is open');
    assert.equal(waiting.boardRows,size > 10 ? 9 : size,'the board beside the lane lists the leaders');
    if (size > 10) assert.match(waiting.boardMore,new RegExp('\\+'+(size-9)+' more'));
    // FULL=1: play the match out and check the final standings list everyone on one screen.
    if (process.env.FULL) {
      await tv.setViewportSize({width:1280,height:720});
      for (let guard = 0; guard < 12; guard++) {
        const now = await (await api.request.get(url,{headers:{'x-game-key':host}})).json();
        if (now.phase === 'finished') break;
        if (now.strike?.volley) {
          for (const [index, seat] of seats.entries()) {
            const own = await (await api.request.get(url,{headers:{'x-game-key':seat.key}})).json();
            const throwId = own.strike?.volley?.throwId;
            if (throwId) await api.request.post(url+'/strike',{headers:{'x-game-key':seat.key},data:{game:own.game,throwId,aim:((index*5+guard)%9-4)/5,power:.6,style:'standard'}});
          }
        } else if (now.strike?.canSkip !== undefined) {
          await api.request.post(url+'/advance',{headers:{'x-game-key':host},data:{game:now.game,phase:now.phase,index:now.index}}).catch(()=>{});
        }
        await tv.waitForTimeout(4000);
      }
      await tv.locator('.host-screen[data-phase="finished"]').waitFor({timeout:120000});
      await fullResults(tv);
      for (const [width,height] of [[1280,720],[1920,1080]]) {
        await tv.setViewportSize({width,height});
        await tv.waitForTimeout(700);
        const finale = await tv.evaluate(()=>{
          const rows=[...document.querySelectorAll('.strike-results > .ranking > li')];
          const box=r=>r.getBoundingClientRect();
          return {rows:rows.length, offscreen:rows.filter(r=>box(r).bottom>innerHeight+1||box(r).right>innerWidth+1).length,
            minFont:Math.min(...rows.map(r=>parseFloat(getComputedStyle(r.querySelector('span')).fontSize)))};
        });
        console.log('finale',strikeMode,width+'x'+height,JSON.stringify(finale));
        await tv.screenshot({path:`browser-screenshots/strike-crowd-${strikeMode}-${size}-finale-${height}.png`});
        assert.equal(finale.rows,size);
        assert.equal(finale.offscreen,0,'every bowler fits on the final standings');
        assert.ok(finale.minFont >= Math.max(16,.022*height)-.5);
      }
    }
    for (const shot of [waiting, at1080]) {
      assert.equal(shot.offscreen,0,'no name falls off the TV');
      assert.ok(shot.minFont >= Math.max(16,.022*shot.height)-.5,'names meet the TV legibility floor');
      assert.equal(shot.overflowX,false);
    }
    assert.deepEqual(errors,[]);
    streams.abort();
    await Promise.all([api.close(),tvContext.close()]);
  }
  console.log('PASS Pinfall crowd:',summary.map(r=>`${r.strikeMode} ${r.size} balls ${r.drawCallsMedian} draw calls (max ${r.drawCallsMax})`).join(', '));
} finally {
  await browser.close();
}
