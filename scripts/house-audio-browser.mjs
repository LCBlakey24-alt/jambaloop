// New instrumentals: real TV toggle, HTMLAudioElement and three live rooms.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';
import {openMore,closeMore} from './settings-helpers.mjs';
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
      const looping=()=>tv.waitForFunction(()=>window.roomAudio.some(a=>a.currentTime>0&&!a.paused&&a.loop),null,{timeout:12000});
      await tv.locator('.ready-tv').waitFor();
      assert.equal(await sound.getAttribute('aria-pressed'),'false');
      assert.ok(await tv.evaluate(()=>window.roomAudio.every(a=>a.paused)),'silent before a user gesture');
      // The ready screen has no Sound button of its own: the TV's first press brings the sound on, and More has the switch.
      await openMore(tv);
      await tv.waitForFunction(()=>document.querySelector('[data-action="sound"]')?.getAttribute('aria-pressed')==='true');
      await looping();
      await sound.click();
      await tv.waitForFunction(()=>window.roomAudio.every(a=>a.paused),null,{timeout:8000});
      assert.equal(await sound.getAttribute('aria-pressed'),'false','the switch on More turns the sound off');
      await sound.click();
      await looping();
      await closeMore(tv);
      const s=await (await req(base,null,host)).json();
      const go=await req(base+'/advance',{game:s.game,phase:s.phase,index:s.index,lobbyVersion:s.lobbyVersion},host);
      assert.equal(go.status(),204,await go.text());
      try {
        await tv.waitForFunction(expected=>window.roomAudio.some(a=>new URL(a.src).pathname.endsWith(expected)&&a.currentTime>0&&!a.paused&&a.volume>=0.4),`/game-${mode}.mp3`,{timeout:12000});
      } catch(error) {
        console.error(mode, await tv.evaluate(()=>({phase:document.querySelector('.game')?.dataset.phase,
          audio:window.roomAudio.map(a=>({url:a.src,t:a.currentTime,paused:a.paused,volume:a.volume,error:a.error?.message}))
        })));
        throw error;
      }
      if (mode === 'strike') {
        // Sound lasts for the visit. This browser wants a press on a refreshed page before it plays anything, and any
        // press will do: nobody has to find the Sound button again.
        await tv.reload({waitUntil:'domcontentloaded'});
        await tv.locator('[data-action="sound"]').waitFor();
        await tv.waitForTimeout(500);
        await tv.keyboard.press('ArrowDown');
        await tv.waitForFunction(()=>window.roomAudio.some(a=>new URL(a.src).pathname.endsWith('/game-strike.mp3')&&a.currentTime>0&&!a.paused&&a.volume>=0.4),null,{timeout:12000});
        await tv.waitForFunction(()=>document.querySelector('[data-action="sound"]')?.getAttribute('aria-pressed')==='true');
        console.log('PASS a refreshed TV keeps its music');
      }
      await sound.focus();
      await tv.keyboard.press('Enter');
      await tv.waitForFunction(()=>window.roomAudio.every(a=>a.paused),null,{timeout:8000});
      console.log('PASS',mode,'sound opt-in, dedicated bed in room, clearly audible in game, sound off stops the track');
    } finally {streams.abort();await tvctx.close();}
  }
  // Marble Race is a page of its own: Sound carries over from the lobby, and the race has music.
  const context=await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  try {
    const send=(url,data,key)=>context.request.fetch(site+'/api/rooms'+url,{method:'POST',data,...(key?{headers:{'x-game-key':key}}:{})});
    const read=async(code,key)=>(await context.request.fetch(site+'/api/rooms/'+code+'/marble',{headers:{'x-game-key':key}})).json();
    await context.addInitScript(()=>{const native=window.Audio;window.roomAudio=[];
      window.Audio=function(...args){const sound=new native(...args);window.roomAudio.push(sound);return sound;};window.Audio.prototype=native.prototype;});
    const tv=await context.newPage();
    await tv.goto(site+'/marble-preview/room.html',{waitUntil:'domcontentloaded'});
    await tv.locator('#host-room').click();
    await tv.locator('#room:not([hidden]) #qr').waitFor();
    const session=await tv.evaluate(()=>JSON.parse(sessionStorage.getItem('quizmas-session')));
    await tv.evaluate(()=>sessionStorage.setItem('jambaloop-sound','1'));
    await tv.reload({waitUntil:'domcontentloaded'});
    await tv.locator('#room:not([hidden]) #qr').waitFor();
    await tv.keyboard.press('ArrowDown');
    await tv.waitForFunction(()=>document.querySelector('#marble-sound')?.getAttribute('aria-pressed')==='true',null,{timeout:12000});
    const racer=await (await send('/'+session.code+'/join',{name:'Alex'})).json();
    const {heat}=await read(session.code,session.key);
    assert.ok((await send('/'+session.code+'/marble/pick',{heat,id:0},racer.key)).ok());
    await tv.waitForFunction(()=>!document.querySelector('#start').disabled);
    await tv.locator('#start').click();
    await tv.waitForFunction(()=>window.roomAudio.some(a=>new URL(a.src).pathname.endsWith('/game-quizrace.mp3')&&a.currentTime>0&&!a.paused&&a.volume>=0.4),null,{timeout:15000});
    await tv.locator('#marble-sound').click();
    await tv.waitForFunction(()=>window.roomAudio.every(a=>a.paused),null,{timeout:8000});
    await tv.reload({waitUntil:'domcontentloaded'});
    await tv.locator('#marble-sound').waitFor();
    await tv.keyboard.press('ArrowDown');
    await tv.waitForTimeout(1000);
    assert.equal(await tv.locator('#marble-sound').getAttribute('aria-pressed'),'false','Sound off is remembered too');
    console.log('PASS Marble Race: Sound carries over, the race has music, Sound off stays off');
  } finally {await context.close();}
} finally {await browser.close();}
