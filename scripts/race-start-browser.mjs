// Race startup: real room, delayed 3D module, no SVG flash; recover on
// unsupported or lost WebGL. Spy on the renderer's real update arguments
// only in this test, so countdown interpolation can be verified precisely.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  for(const fail of [false,true]){
    const presence=new AbortController(),ctx=await browser.newContext({viewport:{width:1280,height:720}}),errors=[];
    try{
      const made=await ctx.request.post(site+'/api/rooms',{data:{mode:'quizrace',raceStyle:'symbols',category:'mixed',count:5,seconds:0,format:'choice',raceLength:'long'}});
      assert.equal(made.status(),201);const {code,host}=await made.json(),url=site+'/api/rooms/'+code;
      for(const name of ['Ada','Bo']){
        const joined=await ctx.request.post(url+'/join',{data:{name}});assert.equal(joined.status(),201);const p=await joined.json();
        const live=await fetch(url+'/live',{headers:{'x-game-key':p.key},signal:presence.signal});assert.equal(live.status,200);
      }
      await ctx.addInitScript(({code,host})=>{
        sessionStorage.setItem('quizmas-session',JSON.stringify({code,key:host,host:true}));
        sessionStorage.setItem('jambaloop-welcomed',code);
        sessionStorage.setItem('jambaloop-screen','tv');
        window.raceFrames=[];
      },{code,host});
      let release,requested=false;
      const gate=new Promise(resolve=>{release=resolve;});
      await ctx.route(/\/race-3d\.js(?:\?|$)/,async route=>{
        requested=true;
        await gate;
        if(fail)return route.abort();
        const response=await route.fetch();
        let body=await response.text();
        assert.ok(body.includes('export function mountRace3D('));
        body=body.replace('export function mountRace3D(','function actualMountRace3D(')+
          '\nexport function mountRace3D(options){const r=actualMountRace3D(options);const update=r.update.bind(r);r.update=(...args)=>{window.raceFrames.push({ahead:args[2],sim:args[4],distances:args[0].map(p=>p.distance),phase:document.querySelector(".game")?.dataset.phase});return update(...args);};return r;}\n';
        await route.fulfill({response,body});
      });
      const tv=await ctx.newPage();tv.on('pageerror',e=>errors.push(e.message));
      await tv.goto(site,{waitUntil:'domcontentloaded'});
      await tv.locator('.game[data-mode="quizrace"]').waitFor({timeout:15000});
      const lobby=await (await ctx.request.get(url,{headers:{'x-game-key':host}})).json();
      const start=await ctx.request.post(url+'/advance',{headers:{'x-game-key':host},data:{game:lobby.game,phase:lobby.phase,index:lobby.index,lobbyVersion:lobby.lobbyVersion}});
      assert.equal(start.status(),204);
      const stage=tv.locator('.race-track-wrap');
      await tv.locator('.race-track-wrap[data-race-visual="loading"]').waitFor({timeout:10000});
      assert.equal(await stage.locator('.quiz-race-scene').evaluate(n=>getComputedStyle(n).visibility),'hidden');
      assert.equal(await stage.locator('.race-track-loading').isVisible(),true);
      // Let two animation frames pass with the genuine dynamic import stalled.
      await tv.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      assert.equal(await stage.locator('.quiz-race-svg').isVisible(),false);
      release();
      if(fail){
        await tv.locator('.race-track-wrap[data-race-visual="fallback"]').waitFor({timeout:15000});
        assert.equal(await stage.locator('.quiz-race-svg').isVisible(),true);
        assert.equal(await stage.locator('.race-track-loading').isVisible(),false);
        await tv.locator('.race-racer').first().waitFor({timeout:10000});
        console.log('PASS genuine failed 3D load opens the playable 2D recovery track');
      }else{
        await tv.locator('.race-track-wrap[data-race-visual="ready"][data-race3d="ready"]').waitFor({timeout:20000});
        assert.equal(await stage.locator('.race-track-loading').isVisible(),false);
        assert.equal(await stage.locator('.race-3d-canvas').isVisible(),true);
        assert.equal(await stage.locator('.quiz-race-svg').isVisible(),false);
        await tv.waitForFunction(()=>window.raceFrames.some(f=>f.phase==='race'&&f.ahead>0),null,{timeout:20000});
        const frames=await tv.evaluate(()=>window.raceFrames);
        const grid=frames.filter(f=>f.phase==='race-countdown');
        assert.ok(grid.length>=1,'actual 3D countdown was sampled');
        assert.ok(grid.every(f=>f.ahead===0&&f.distances.every(d=>d===0)),'no predicted motion on the starting grid');
        console.log('PASS loading avoids the 2D flash; all '+grid.length+' sampled countdown frames are stationary; live interpolation resumes');
        const lost=await tv.locator('.race-3d-canvas').evaluate(canvas=>{
          const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');const ext=gl?.getExtension('WEBGL_lose_context');if(!ext)return false;ext.loseContext();return true;
        });
        if(lost){
          await tv.locator('.race-track-wrap[data-race-visual="fallback"]').waitFor({timeout:15000});
          assert.equal(await stage.locator('.quiz-race-svg').isVisible(),true);
          assert.equal(await stage.locator('.race-3d-canvas').isVisible(),false);
          console.log('PASS context loss restores the visible 2D recovery track');
        }
      }
      assert.equal(requested,true);assert.deepEqual(errors,[]);
    }finally{presence.abort();await ctx.close();}
  }
}finally{await browser.close();}
