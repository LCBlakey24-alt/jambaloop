// After Hours is labelled 18+ on every screen during play (CLAUDE.md). On the TV the top bar and its tag slide
// out of view while a game is on, so the TV keeps a small 18+ badge in its corner. For each After Hours game:
// the badge is on the TV during play, nothing readable or pressable sits under it, phones show their tag, and
// a family room shows neither.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {partySettings} from '../public/game-night.js';
const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const api=async(path,key,data)=>{const r=await fetch(site+'/api/rooms'+path,{method:data?'POST':'GET',headers:{'content-type':'application/json',...(key&&{'x-game-key':key})},body:data&&JSON.stringify(data)});
  if(!r.ok)throw new Error(path+' '+r.status+' '+await r.text());return r.status===204?null:r.json();};
const errors=[];
const games=['tracks','punchline','cards','bluff','samepage','debate','dontlook'];
async function checkTagContrast(page,selector,mode,surfaceSelector) {
  const ratio = await page.locator(selector).first().evaluate((tag,surfaceSelector)=>{
    const luminance = color=>{
      const [r,g,b] = color.match(/[\d.]+/g).slice(0,3).map(value=>{
        const channel = Number(value)/255;
        return channel<=.04045 ? channel/12.92 : ((channel+.055)/1.055)**2.4;
      });
      return .2126*r+.7152*g+.0722*b;
    };
    const css=getComputedStyle(tag);
    const surface=surfaceSelector ? tag.closest(surfaceSelector) : tag;
    if(!surface)throw new Error('Missing contrast surface: '+surfaceSelector);
    const background=getComputedStyle(surface).backgroundColor;
    if(surfaceSelector) {
      const channels=background.match(/[\d.]+/g).map(Number);
      if(channels.length>3 && channels[3]!==1)throw new Error('The timer strip must have an opaque background');
    }
    const ink=luminance(css.webkitTextFillColor || css.color), paper=luminance(background);
    return (Math.max(ink,paper)+.05)/(Math.min(ink,paper)+.05);
  },surfaceSelector);
  assert.ok(ratio>=4.5,`${mode} ${selector} text contrast is ${ratio.toFixed(2)}:1`);
}

const measureTvBadge=page=>page.evaluate(()=>{const b=document.querySelector('.tv-after-hours-badge');if(!b)return null;const r=b.getBoundingClientRect();
      // Anything with its own text, or anything pressable, under the badge.
      const under=[...document.querySelectorAll('.game *')].filter(n=>n!==b&&!b.contains(n)&&n.checkVisibility?.({opacityProperty:true,visibilityProperty:true})).filter(n=>{
        const q=n.getBoundingClientRect();if(q.width<1||q.height<1||q.right<=r.left||q.left>=r.right||q.bottom<=r.top||q.top>=r.bottom)return false;
        const ownText=[...n.childNodes].some(c=>c.nodeType===3&&c.textContent.trim());return ownText||n.matches('button,a,input,select,[data-action]');})
        .filter(n=>!n.closest('.game-top')||n.getBoundingClientRect().bottom>0).map(n=>n.tagName+'.'+[...n.classList].join('.')+': '+(n.textContent||'').trim().slice(0,30));
      return {text:b.textContent,inView:r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.width>0,under};});

try{
  for(const mode of games)for(const afterDark of [true,false]){
    const timed=mode==='punchline'&&!afterDark;
    const made=await api('',null,{...partySettings(mode),seconds:0,...(afterDark&&{afterDark,adultConfirmed:true}),...(timed&&{phaseTimers:{write:180}})});
    const keys=[];for(const name of ['Ada','Bo','Cy','Di'])keys.push((await api('/'+made.code+'/join',null,{name,adultConfirmed:afterDark})).key);
    const ctx=await browser.newContext({viewport:{width:1280,height:720}});
    await ctx.addInitScript(({code,key})=>{sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:true}));sessionStorage.setItem('jambaloop-welcomed',code);},{code:made.code,key:made.host});
    const tv=await ctx.newPage();tv.on('pageerror',e=>errors.push(mode+': '+e.message));
    await tv.goto(site+'/?tv');await tv.locator('.host-screen').first().waitFor({timeout:15000});
    const s=await api('/'+made.code,made.host);
    await api('/'+made.code+'/advance',made.host,{game:s.game,index:s.index,phase:s.phase,lobbyVersion:s.lobbyVersion});
    await tv.waitForFunction(()=>document.querySelector('.game')?.dataset.phase!=='lobby',null,{timeout:15000});
    await tv.waitForTimeout(6000); // past the title card and scene transition
    const badge=await measureTvBadge(tv);
    if(mode==='tracks'){
      // Fork in the Tracks labels itself in its heading on the TV, so it has no corner badge.
      assert.equal(badge,null,'Fork has no corner badge');
      const own=await tv.evaluate(()=>{const t=document.querySelector('.fork-after-dark');if(!t)return null;const r=t.getBoundingClientRect();return {text:t.textContent,inView:r.width>0&&r.top>=0&&r.bottom<=innerHeight};});
      assert.equal(own?.text??null,afterDark?'AFTER HOURS 18+':null,'Fork labels its own heading 18+ only in After Hours');
      if(afterDark)assert.ok(own.inView,'Fork’s own 18+ label is on screen');
      if(afterDark)await tv.screenshot({path:`browser-screenshots/after-hours-${mode}-tv.png`});
    }else if(afterDark){
      assert.ok(badge,`${mode}: the TV shows the 18+ badge during play`);
      assert.equal(badge.text,'AFTER HOURS 18+');
      assert.ok(badge.inView,`${mode}: the badge is on screen`);
      assert.deepEqual(badge.under,[],`${mode}: the badge covers nothing readable or pressable`);
      await tv.screenshot({path:`browser-screenshots/after-hours-${mode}-tv.png`});
    }else assert.equal(badge,null,`${mode}: a family room has no 18+ badge`);
    const phone=await (await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})).newPage();
    await phone.addInitScript(({code,key})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false})),{code:made.code,key:keys[1]});
    await phone.goto(site);await phone.locator('.game.player-only').first().waitFor({timeout:15000});await phone.waitForTimeout(800);
    const phoneTag=await phone.evaluate(()=>{const t=[...document.querySelectorAll('.after-hours-tag, .fork-after-dark')].find(n=>{const r=n.getBoundingClientRect();return r.width>0&&r.bottom>0&&r.top<innerHeight;});if(!t)return false;const r=t.getBoundingClientRect();return r.width>0&&r.bottom>0&&r.top<innerHeight;});
    assert.equal(phoneTag,afterDark,`${mode}: the phone ${afterDark?'shows':'has no'} 18+ tag`);
    if(afterDark) {
      await checkTagContrast(tv,mode==='tracks'?'.fork-after-dark':'.tv-after-hours-badge',mode);
      await checkTagContrast(phone,'.after-hours-tag',mode);
    }
    const timerText=['.phase-timer-bar > span:not(.timer)','.phase-timer-bar > strong','.phase-timer-bar > .timer'];
    for(const selector of timerText) {
      const text=tv.locator(selector);
      if(mode==='punchline' || mode==='cards') {
        const expected=selector.endsWith('> .timer')?Number(timed):selector.endsWith('> strong')?Number(!timed):1;
        assert.equal(await text.count(),expected,`${mode}: the selected timer status stays present`);
      }
      // Fork is played on the shared stage, which shows a running clock and leaves the "No timer" words out.
      if(mode==='tracks' && !selector.endsWith('> .timer')) continue;
      if(await text.count()) {
        assert.ok(await text.first().isVisible(),`${mode}: ${selector} stays visible`);
        await checkTagContrast(tv,selector,mode,selector.endsWith('> .timer')?undefined:'.phase-timer-bar');
      }
    }
    if(afterDark && mode!=='tracks') {
      // The TV legibility pass enlarges this badge to 24px at 1080p. Reopen
      // the real room at that size so the clock's clearance must scale too.
      await tv.setViewportSize({width:1920,height:1080});
      await tv.reload({waitUntil:'domcontentloaded'});
      await tv.locator('.host-screen .tv-after-hours-badge').waitFor();
      await tv.waitForTimeout(6000);
      const fullHd=await measureTvBadge(tv);
      assert.ok(fullHd?.inView,`${mode}: the badge fits at 1080p`);
      assert.deepEqual(fullHd.under,[],`${mode}: the enlarged badge covers no content at 1080p`);
    }
    if (mode === 'punchline' || mode === 'cards') {
      const {party} = await api('/'+made.code, made.host);
      for (const device of [tv, phone]) {
        await device.waitForFunction(id =>
          JSON.parse(localStorage.getItem('jambaloop-question-history-v1') || '[]').includes(id), party.historyId);
      }
    }
    await ctx.close();await phone.context().close();
    if(afterDark)console.log(`PASS: ${mode} labels After Hours 18+ on the TV and phones without covering anything`);
  }
  assert.deepEqual(errors,[],'no page errors');
  console.log('PASS: family rooms show no 18+ labels');
}finally{await browser.close();}
