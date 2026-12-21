// Regression for a TV clipped by Way Off's elimination banner and crowded guess labels.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';
const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage']});
try {
  for (const [mode,n] of [['wayoff',12],['soclose',12],['soclose',18]]) {
    const streams=new AbortController();
    const tvContext=await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
    const phoneContext=await browser.newContext({viewport:{width:360,height:640},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    try {
      let code,host;
      const api=async(suffix,key,body,status)=>{
        const r=await tvContext.request.fetch(site+'/api/rooms'+(code?'/'+code:'')+suffix,{
          method:body?'POST':'GET',headers:key?{'x-game-key':key}:{},...(body?{data:body}:{})
        });
        assert.equal(r.status(),status,await r.text());return status===204?null:r.json();
      };
      ({code,host}=await api('',null,{mode,category:'mixed',format:'estimate',count:5,seconds:0},201));
      const seats=[];
      for(let i=1;i<=n;i++) seats.push(await api('/join',null,{name:`Player ${i} Greenfield`},201));
      await keepTestSeatsOnline(site,code,seats,streams.signal);
      const open=async(ctx,key,isHost)=>{
        await ctx.addInitScript(value=>sessionStorage.setItem('quizmas-session',JSON.stringify(value)),{code,key,host:isHost});
        const p=await ctx.newPage();await p.goto(site,{waitUntil:'domcontentloaded'});return p;
      };
      const [tv,phone]=await Promise.all([open(tvContext,host,true),open(phoneContext,seats[0].key,false)]);
      const advance=async()=>{const s=await api('',host,null,200);await api('/advance',host,{phase:s.phase,game:s.game,index:s.index,lobbyVersion:s.lobbyVersion},204);};
      await advance();
      const q=await api('',host,null,200);
      assert.equal(q.phase,'question');
      for(let i=0;i<n;i++) await api('/answer',seats[i].key,{game:q.game,index:q.index,questionVersion:q.questionVersion??0,option:i===n-1?2_000_000:i===n-2?0:215+i},204);
      if((await api('',host,null,200)).phase==='question') await advance();
      await tv.locator('#so-close-frame').waitFor();
      await tv.locator('[data-action="estimate-reveal-skip"]').click({timeout:8000});
      for(const page of [tv,phone]) await page.locator('#so-close-frame[data-frame^="winner/"]').waitFor();
      const nextSelector='.so-close-reveal-actions [data-action="advance"]:not([hidden])';
      const visible=async(page,selector)=>page.locator(selector).evaluate(el=>{
        const r=el.getBoundingClientRect();
        return r.left>=-1&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;
      });
      for(const [width,height] of [[1280,720],[1920,1080]]) {
        await tv.setViewportSize({width,height});await tv.evaluate(async()=>{await document.fonts.ready;await new Promise(requestAnimationFrame);});
        assert.ok(await visible(tv,nextSelector),`${mode} ${n} seats: Next fits ${width}×${height}`);
        assert.ok(await visible(tv,'.estimate-ruler'),`${mode} ${n} seats: whole ruler fits`);
        assert.equal(await tv.locator('.ruler-marker').count(),n,'no guess lost from the true ruler');
        assert.equal(await tv.locator('.so-close-guesses li').count(),n,'exact guess list keeps every player');
        const collisionAndSizes=await tv.locator('.ruler-label').evaluateAll(nodes=>{
          const boxes=nodes.map(el=>el.getBoundingClientRect());
          const pairs=boxes.flatMap((a,i)=>boxes.slice(i+1).filter(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)).length;
          return {pairs,sizes:nodes.map(el=>parseFloat(getComputedStyle(el).fontSize))};
        });
        assert.equal(collisionAndSizes.pairs,0,'label boxes remain separate');
        if(n<=12) {
          assert.equal(collisionAndSizes.sizes.length,n);
          assert.ok(collisionAndSizes.sizes.every(x=>x>=16),'720p-sized readable labels, or larger');
        }
      }
      if(mode==='wayoff') {
        for(const [width,height] of [[360,640],[320,568],[568,320],[844,390]]) {
          await phone.setViewportSize({width,height});
          const action=phone.locator(nextSelector);
          await phone.waitForFunction(selector=>{
            const el=document.querySelector(selector);
            if(!el) return false;
            const r=el.getBoundingClientRect();
            return r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1
              && el.contains(document.elementFromPoint(r.left+r.width*.5,r.bottom-3));
          },nextSelector,{timeout:6000});
          assert.ok(await action.isEnabled(),`captain can advance at ${width}×${height}`);
        }
        await phone.locator(nextSelector).tap();
      } else await tv.locator(nextSelector).click();
      await tv.locator('.game[data-phase="question"]').waitFor({timeout:10000});
      console.log(`PASS ${mode} ${n} seats: legible 720p/1080p results and next question`);
    } finally {streams.abort();await tvContext.close();await phoneContext.close();}
  }
}finally{await browser.close();}
