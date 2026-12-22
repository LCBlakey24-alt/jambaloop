// New instrumentals: real TV toggle, HTMLAudioElement and three live rooms.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';
import {questionCounts} from '../public/game-config.js';
const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage']});
try {
  for (const mode of ['strike','offer','edge']) {
    const tvctx=await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
    const streams=new AbortController();
    try {
      const req=async (url,data,key)=>tvctx.request.fetch(site+'/api/rooms'+url,{
        method:data?'POST':'GET',...(data?{data}:{}), ...(key?{headers:{'x-game-key':key}}:{})
      });
      const made=await req('',{mode,format:'choice',category:'mixed',count:questionCounts(mode,'choice','mixed')[0],seconds:0,playStyle:'individual'});
      assert.equal(made.status(),201,await made.text());
      const {code,host}=await made.json(), base='/'+code;
      const seats=[];
      for(const name of ['Alex','Morgan','Parker']) {
        const joined=await req(base+'/join',{name}); assert.equal(joined.status(),201,await joined.text());seats.push(await joined.json());
      }
      await keepTestSeatsOnline(site,code,seats,streams.signal);
      await tvctx.addInitScript(({code,host})=>{
        sessionStorage.setItem('quizmas-session',JSON.stringify({code,key:host,host:true}));
        const native=window.Audio;
        window.roomAudio=[];
        window.Audio=function(...args){
          const sound=new native(...args);window.roomAudio.push(sound);return sound;
        };
        window.Audio.prototype=native.prototype;
      },{code,host});
      const tv=await tvctx.newPage();
      await tv.goto(site,{waitUntil:'domcontentloaded'});
      const sound=tv.locator('[data-action="sound"]');
      await sound.waitFor();
      assert.equal(await sound.getAttribute('aria-pressed'),'false');
      assert.ok(await tv.evaluate(()=>window.roomAudio.every(a=>a.paused)),'silent before a user gesture');
      await sound.click();
      await tv.waitForFunction(()=>window.roomAudio.some(a=>a.currentTime>0&&!a.paused&&a.loop),null,{timeout:12000});
      const s=await (await req(base,null,host)).json();
      const go=await req(base+'/advance',{game:s.game,phase:s.phase,index:s.index,lobbyVersion:s.lobbyVersion},host);
      assert.equal(go.status(),204,await go.text());
      try {
        await tv.waitForFunction(expected=>window.roomAudio.some(a=>new URL(a.src).pathname.endsWith(expected)&&a.currentTime>0&&!a.paused&&a.volume<=0.17),`/game-${mode}.mp3`,{timeout:12000});
      } catch(error) {
        console.error(mode, await tv.evaluate(()=>({phase:document.querySelector('.game')?.dataset.phase,
          audio:window.roomAudio.map(a=>({url:a.src,t:a.currentTime,paused:a.paused,volume:a.volume,error:a.error?.message}))
        })));
        throw error;
      }
      await sound.focus();
      await tv.keyboard.press('Enter');
      await tv.waitForFunction(()=>window.roomAudio.every(a=>a.paused),null,{timeout:8000});
      console.log('PASS',mode,'sound opt-in, dedicated bed in room, quiet in game, sound off stops the track');
    } finally {streams.abort();await tvctx.close();}
  }
} finally {await browser.close();}
