// Big groups (19 December 2026): thirty players in Spotlight Wheel, Grid Gambit and Floor Time (Debate).
// For each game: a 720p TV and a 320px phone in the same room, the phone's play-along or vote at the
// key moment, then the whole game driven through the API to the finish, where the TV must list all
// thirty names on one screen at 720p and 1080p without clipping or dropping below the legibility floor.
// Bloodmoon (scripts/bloodmoon-capacity-check.mjs), Symbol Dash (quiz-race-crowd-browser.mjs) and
// Pinfall Party (strike-crowd-browser.mjs) have their own scripts.
import { fullResults } from './settings-helpers.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const size = Number(process.env.SIZE || 30);
const games = (process.env.GAMES || 'spotlight,gridgambit,debate').split(',');
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage']});
await mkdir('browser-screenshots',{recursive:true});

async function room(api, settings) {
  const created = await api.request.post(site+'/api/rooms',{data:{category:'mixed',format:'choice',seconds:0,...settings}});
  assert.equal(created.status(),201,await created.text());
  const {code,host} = await created.json();
  const url = site+'/api/rooms/'+code;
  const seats = [];
  for (let n = 0; n < size; n++) {
    const joined = await api.request.post(url+'/join',{data:{name: n % 7 === 0 ? 'Maximiliana '+(n+1) : 'Guest '+(n+1)}});
    assert.equal(joined.status(),201);
    seats.push(await joined.json());
  }
  const get = async key => (await api.request.get(url,{headers:{'x-game-key':key}})).json();
  const post = (path,key,data) => api.request.post(url+path,{headers:{'x-game-key':key},data});
  const advance = async () => { const s = await get(host); return post('/advance',host,{game:s.game,index:s.index,phase:s.phase,lobbyVersion:s.lobbyVersion}); };
  const ids = new Map();
  for (const seat of seats) ids.set((await get(seat.key)).player.id, seat.key);
  return {code,host,url,seats,get,post,advance,ids};
}

async function screens(code, host, phoneKey) {
  const tvContext = await browser.newContext({viewport:{width:1280,height:720}});
  await tvContext.addInitScript(s=>{sessionStorage.setItem('quizmas-session',JSON.stringify(s));sessionStorage.setItem('jambaloop-welcomed',s.code);sessionStorage.setItem('jambaloop-screen','tv');},{code,key:host,host:true});
  const tv = await tvContext.newPage();
  const phoneContext = await browser.newContext({viewport:{width:320,height:640},isMobile:true,hasTouch:true});
  await phoneContext.addInitScript(s=>sessionStorage.setItem('quizmas-session',JSON.stringify(s)),{code,key:phoneKey,host:false});
  const phone = await phoneContext.newPage();
  const errors = [];
  for (const page of [tv, phone]) { page.on('pageerror',e=>errors.push(e.message)); await page.goto(site,{waitUntil:'domcontentloaded'}); }
  return {tv, phone, errors, close: () => Promise.all([tvContext.close(), phoneContext.close()])};
}

/** Every listed name on the TV result: on screen, unclipped and at least the legibility floor. */
async function checkFinale(tv, game, selector) {
  const results = {};
  await tv.waitForTimeout(4000); // past the final-round card
  // A big group's result opens on the top ten; "Full standings" lists everybody.
  if (selector.startsWith('.full-standings') && size > 12) {
    assert.equal(await tv.locator('.results > .ranking > li').count(),10,game+': the top ten come first');
    await tv.locator('.full-standings > summary').click();
  }
  for (const [width,height] of [[1280,720],[1920,1080]]) {
    await tv.setViewportSize({width,height});
    await tv.waitForTimeout(700);
    const shot = await tv.evaluate(sel=>{
      const rows = [...document.querySelectorAll(sel)];
      const box = r => r.getBoundingClientRect();
      const names = rows.map(r=>[...r.querySelectorAll('*')].find(el=>[...el.childNodes].some(n=>n.nodeType===3&&/Guest|Maximiliana/.test(n.textContent)))).filter(Boolean);
      // Off screen, or hidden inside a clipped or scrolling list (a TV cannot scroll).
      const clippedBy = r => { for (let el = r.parentElement; el; el = el.parentElement) { const o = getComputedStyle(el).overflowY;
        if (o !== 'visible' && box(r).bottom > box(el).bottom + 1) return true; } return false; };
      return {rows:rows.length, offscreen:rows.filter(r=>box(r).bottom>innerHeight+1||box(r).right>innerWidth+1||clippedBy(r)).length,
        clipped:names.filter(n=>n.scrollWidth>n.clientWidth+1).length,
        minFont:Math.min(...names.map(n=>parseFloat(getComputedStyle(n).fontSize))),
        overflowX:document.documentElement.scrollWidth>innerWidth+1};
    },selector);
    console.log(game,'finale',width+'x'+height,JSON.stringify(shot));
    await tv.screenshot({path:`browser-screenshots/big-${game}-${size}-finale-${height}.png`});
    assert.equal(shot.rows,size,game+': every player is in the TV result');
    assert.equal(shot.offscreen,0,game+': nobody falls off the TV');
    assert.ok(shot.clipped <= Math.ceil(size/7),game+': only the longest names are shortened');
    assert.ok(shot.minFont >= Math.max(16,.022*height)-.5,game+': names meet the TV legibility floor');
    assert.equal(shot.overflowX,false);
    results[height] = shot;
  }
  await tv.setViewportSize({width:1280,height:720});
  return results;
}
const phoneFits = phone => phone.evaluate(()=>({overflowX:document.documentElement.scrollWidth>innerWidth+1}));

try {
  if (games.includes('spotlight')) {
    const api = await browser.newContext();
    const r = await room(api,{mode:'spotlight',count:1});
    const streams = new AbortController();
    await r.advance();
    let s = await r.get(r.host);
    await r.advance(); // spin: contestant and expert chosen
    s = await r.get(r.host);
    assert.equal(s.phase,'spotlight-expert');
    const busy = new Set([r.ids.get(s.party.contestant.id), r.ids.get(s.party.expert.id)]);
    const watcher = r.seats.find(seat=>!busy.has(seat.key));
    await keepTestSeatsOnline(site,r.code,r.seats.filter(seat=>seat!==watcher),streams.signal);
    const view = await screens(r.code,r.host,watcher.key);
    const along = view.phone.locator('[data-action="spotlight-along"]');
    await along.first().waitFor({timeout:20000});
    await view.phone.waitForTimeout(1500);
    assert.equal(await along.count(),4,'the watching phone gets the four play-along answers');
    assert.equal((await phoneFits(view.phone)).overflowX,false);
    await view.phone.screenshot({path:`browser-screenshots/big-spotlight-${size}-phone-along.png`});
    await along.nth(1).tap();
    await view.phone.locator('.spotlight-playbill li[data-mine]').waitFor({timeout:10000});
    await view.tv.waitForFunction(()=>/1 playing along/.test(document.querySelector('.spotlight-stage-note')?.textContent ?? ''),null,{timeout:10000});
    await view.tv.screenshot({path:`browser-screenshots/big-spotlight-${size}-tv-expert.png`});
    console.log('PASS spotlight: the phone plays along privately and the TV shows only the count');
    for (let guard = 0; guard < size*5+5; guard++) { if ((await r.get(r.host)).phase === 'finished') break; await r.advance(); }
    await fullResults(view.tv);
    await checkFinale(view.tv,'spotlight',size > 12 ? '.full-standings .ranking > li' : '.results > .ranking > li');
    assert.deepEqual(view.errors,[]);
    streams.abort(); await view.close(); await api.close();
  }

  if (games.includes('gridgambit')) {
    const api = await browser.newContext();
    const r = await room(api,{mode:'gridgambit',count:36});
    const streams = new AbortController();
    await r.advance();
    let s = await r.get(r.host);
    assert.equal(s.phase,'grid-pick');
    const activeKey = r.ids.get(s.party.active.id);
    const watcher = r.seats.find(seat=>seat.key!==activeKey);
    await keepTestSeatsOnline(site,r.code,r.seats.filter(seat=>seat!==watcher),streams.signal);
    const view = await screens(r.code,r.host,watcher.key);
    await view.tv.locator('.game[data-mode="gridgambit"]').waitFor({timeout:20000});
    const playTurn = async (alongKey) => {
      let now = await r.get(r.host);
      const key = r.ids.get(now.party.active.id);
      const own = await r.get(key);
      const tile = own.party.board.flatMap(column=>column.tiles ?? column).find(t=>t && !t.used && t.id !== undefined);
      assert.ok(tile,'a tile is left to pick');
      assert.equal((await r.post('/party',key,{game:now.game,index:now.index,turn:now.party.turn,action:'pick',tile:tile.id})).status(),204);
      now = await r.get(r.host);
      if (alongKey) return {key, tile, now};
      assert.equal((await r.post('/party',key,{game:now.game,index:now.index,turn:now.party.turn,action:'answer',tile:tile.id,option:0})).status(),204);
      return {key, tile, now};
    };
    const first = await playTurn(true);
    const along = view.phone.locator('[data-action="grid-along"]');
    await along.first().waitFor({timeout:20000});
    await view.phone.waitForTimeout(1500);
    assert.equal((await phoneFits(view.phone)).overflowX,false);
    await view.phone.screenshot({path:`browser-screenshots/big-gridgambit-${size}-phone-along.png`});
    await along.first().tap();
    await view.phone.locator('[data-gg-mine]').waitFor({timeout:10000});
    await view.tv.waitForFunction(()=>/1 playing along/.test(document.body.textContent),null,{timeout:10000});
    await view.tv.screenshot({path:`browser-screenshots/big-gridgambit-${size}-tv-question.png`});
    const now = await r.get(r.host);
    assert.equal((await r.post('/party',first.key,{game:now.game,index:now.index,turn:now.party.turn,action:'answer',tile:first.tile.id,option:0})).status(),204);
    console.log('PASS gridgambit: the phone plays along privately and the TV shows only the count');
    for (let guard = 0; guard < size*4+5; guard++) {
      const state = await r.get(r.host);
      if (state.phase === 'finished') break;
      if (state.phase === 'grid-pick') await playTurn(false); else await r.advance();
    }
    await fullResults(view.tv);
    await checkFinale(view.tv,'gridgambit',size > 12 ? '.full-standings .ranking > li' : '.results > .ranking > li');
    assert.deepEqual(view.errors,[]);
    streams.abort(); await view.close(); await api.close();
  }

  if (games.includes('debate')) {
    const api = await browser.newContext();
    const r = await room(api,{mode:'debate',count:1});
    const streams = new AbortController();
    const watcher = r.seats[3];
    await keepTestSeatsOnline(site,r.code,r.seats.filter(seat=>seat!==watcher),streams.signal);
    const view = await screens(r.code,r.host,watcher.key);
    await view.phone.waitForTimeout(1500);
    await r.advance();
    let s = await r.get(r.host);
    assert.equal(s.total,size>12?Math.ceil(size/2):size,'thirty speak once each: fifteen debates');
    await view.tv.waitForTimeout(5000); // past the entrance
    await view.tv.screenshot({path:`browser-screenshots/big-debate-${size}-tv-first.png`});
    // Votes from everyone but the speakers, then on to the next debate, to the end.
    for (let guard = 0; guard < size*6; guard++) {
      s = await r.get(r.host);
      if (s.phase === 'finished') break;
      if (s.phase === 'debate-vote') {
        const speakers = new Set((s.party.speakers ?? []).map(p=>p.id));
        for (const seat of r.seats) {
          const me = await r.get(seat.key);
          if (speakers.has(me.player.id)) continue;
          await r.post('/party',seat.key,{game:s.game,index:s.index,action:'vote',option:me.player.id.charCodeAt(0)%2});
        }
        if (s.index === 0) {
          await view.phone.waitForTimeout(1200);
          assert.equal((await phoneFits(view.phone)).overflowX,false);
          await view.phone.screenshot({path:`browser-screenshots/big-debate-${size}-phone-vote.png`});
        }
        const after = await r.get(r.host);
        if (after.phase === 'debate-vote') await r.advance();
      } else await r.advance();
    }
    await view.tv.waitForFunction(()=>document.querySelector('.game')?.dataset.phase==='finished',null,{timeout:20000});
    await view.tv.waitForTimeout(1500);
    // Floor Time's TV finale is the shared party winner banner (as for every party game), not a full list.
    await view.tv.waitForTimeout(4000);
    const banner = await view.tv.evaluate(()=>({text:document.querySelector('.debate-stage')?.textContent ?? '', overflowX:document.documentElement.scrollWidth>innerWidth+1}));
    assert.match(banner.text,/Final verdict/);
    assert.equal(banner.overflowX,false);
    await view.tv.screenshot({path:`browser-screenshots/big-debate-${size}-finale-720.png`});
    assert.deepEqual(view.errors,[]);
    streams.abort(); await view.close(); await api.close();
  }
  if (games.includes('shade')) {
    // Shade already took 20; at 30 the TV board carries 29 guessers' markers (three each by the last word).
    const api = await browser.newContext();
    const r = await room(api,{mode:'shade',count:1});
    const streams = new AbortController();
    await r.advance();
    let s = await r.get(r.host);
    const giverKey = r.ids.get(s.party.giver.id);
    const watcher = r.seats.find(seat=>seat.key!==giverKey);
    await keepTestSeatsOnline(site,r.code,r.seats.filter(seat=>seat!==watcher),streams.signal);
    const view = await screens(r.code,r.host,watcher.key);
    for (let clue = 1; clue <= 3; clue++) {
      s = await r.get(r.host);
      for (const [n, seat] of r.seats.entries()) {
        if (seat.key === giverKey) continue;
        const square = [(n * 7 + clue * 5) % 30, (n * 3 + clue) % 16];
        await r.post('/party',seat.key,{game:s.game,action:'guess',step:s.party.step,square});
      }
      const after = await r.get(r.host);
      if (after.phase === s.phase) await r.advance();
      if (clue === 3) break;
    }
    await view.tv.waitForTimeout(3000);
    s = await r.get(r.host);
    console.log('shade phase after three words',s.phase,'guessers',s.party.guesses.length);
    const shot = await view.tv.evaluate(()=>({overflowX:document.documentElement.scrollWidth>innerWidth+1,
      board:document.querySelector('.shade-board')?.getBoundingClientRect().bottom <= innerHeight+1}));
    await view.tv.screenshot({path:`browser-screenshots/big-shade-${size}-tv-reveal.png`});
    assert.equal(s.party.guesses.length,size-1,'every guesser is on the board');
    assert.equal(shot.overflowX,false);
    assert.ok(shot.board,'the board stays on the TV');
    assert.equal((await phoneFits(view.phone)).overflowX,false);
    await view.phone.screenshot({path:`browser-screenshots/big-shade-${size}-phone.png`});
    // The TV used to drop every player after tenth place and name just one winner in a tie.
    // Close the remaining words as host. A match has at most eight rounds of four steps.
    for (let step=0;step<32 && s.phase!=='finished';step++) {
      assert.equal((await r.advance()).status(),204);
      s = await r.get(r.host);
    }
    assert.equal(s.phase,'finished');
    await checkFinale(view.tv,'shade','.shade-final li');
    assert.equal(await view.tv.locator('.shade-final li[value="1"]').count(),s.players.filter(p=>p.rank===1).length);
    const own = await r.get(watcher.key);
    await view.phone.locator('.shade-final').waitFor();
    assert.ok((await view.phone.locator('.shade-note').innerText()).includes('Rank '+own.rank+' of '+size));
    assert.equal((await phoneFits(view.phone)).overflowX,false);
    assert.deepEqual(view.errors,[]);
    streams.abort(); await view.close(); await api.close();
  }
  console.log('PASS big groups:',games.join(', '),'with',size,'players');
} finally {
  await browser.close();
}
