// Every player is on the TV's final screen, however big the room is. Nobody can scroll a TV, but nine games listed the
// whole room in a box that had to be scrolled: with 24 players Top Answers showed 6 of them. Nothing looked broken in a
// small test room, so this check plays each game to its end with a middling and a full room.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {maximumPlayers, questionCounts} from '../public/game-config.js';
import {queuedSettings} from '../public/night-settings.js';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';

const site=process.env.SITE||'http://127.0.0.1:32000';
// The finals that list everybody. Quizzes show a top ten with a "Full standings" button, checked separately below.
const everybody=['debate','samepage','tracks','topanswers','sketch','punchline','cards','bluff'];
const topTen=['classic','knockout','soclose','wayoff','showdown','brain','rare','spotlight'];
const modes=process.env.FINAL_MODES?.split(',')??[...everybody,...topTen];
const names=['Bartholomew','Gwendolyn','Persephone','Maximilian','Ada','Jo','Christopher','Alexandria'];
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage']});
await mkdir('browser-screenshots',{recursive:true});

async function playToTheEnd(api,mode,count,signal,teams) {
  let code;
  const call=async(suffix,key,body)=>{
    const response=await api.request.fetch(site+'/api/rooms'+(code?'/'+code:'')+suffix,{
      method:body?'POST':'GET',headers:key?{'x-game-key':key}:{},...(body?{data:body}:{})});
    const text=await response.text();
    assert.ok(response.ok(),`${mode} ${suffix||'state'}: ${response.status()} ${text.slice(0,200)}`);
    return text?JSON.parse(text):null;
  };
  const settings={...queuedSettings(mode,'club',count),mode,seconds:0,seenQuestions:[],...(teams?{playStyle:'teams'}:{})};
  settings.count=Math.min(...questionCounts(mode,settings.format,settings.category));
  const room=await call('',null,settings);
  code=room.code;
  const seats=[];
  for(let i=0;i<count;i++) seats.push(await call('/join',null,{name:names[i%names.length]+' '+(i+1)}));
  await keepTestSeatsOnline(site,code,seats,signal);
  for(let step=0,last='';step<400;step++) {
    const state=await call('',room.host),stage=[state.phase,state.index,state.party?.stage].join();
    // Spot the Bluff counts its votes on a timer that cannot be skipped.
    if(stage===last) await new Promise(done=>setTimeout(done,150));
    last=stage;
    if(state.phase==='finished') return {code,host:room.host,players:state.players.map(player=>player.name)};
    if(state.phase==='question') {
      // Answers earn the honours strip, which takes room from the standings.
      for(const [i,seat] of seats.entries()) {
        const own=await call('',seat.key),question=own.question;
        if(!question||own.selection!==undefined||own.player?.out) continue;
        const option=question.type==='estimate'?Math.round(((question.min??0)+(question.max??100))/2)+i:question.type==='order'?question.options.map((_,index)=>index):i%question.options.length;
        await api.request.post(site+'/api/rooms/'+code+'/answer',{headers:{'x-game-key':seat.key},data:{option,index:own.index,game:own.game,questionVersion:own.questionVersion??0}});
      }
      if((await call('',room.host)).phase!=='question') continue;
    }
    if(state.phase==='party-judge') {
      // Fork in the Tracks waits for its driver, who is whichever seat may pull the lever.
      let pulled=false;
      for(const seat of seats) {
        const own=await call('',seat.key);
        if(!own.party?.canJudge) continue;
        await call('/party',seat.key,{action:'judge',game:state.game,phase:state.phase,index:state.index,track:0});
        pulled=true; break;
      }
      assert.ok(pulled,mode+': somebody can pull the lever');
      continue;
    }
    await call('/advance',room.host,{game:state.game,phase:state.phase,index:state.index,lobbyVersion:state.lobbyVersion});
  }
  throw Error(mode+' never finished');
}

/** Which of these names can be read whole-row on the TV, and which rows are cut by a box or the screen edge. */
const readRows=wanted=>{
  const shown=new Set(),cut=[],small=[];
  for(const row of document.querySelectorAll('.host-screen :is(ol,ul) > li, .host-screen .fork-individual-results > div')) {
    if(row.closest('.night-panel,details:not([open])')) continue;
    // Each piece of text on its own: "Bartholomew 1" beside "0 points" must not read as "Bartholomew 10 points".
    const words=document.createTreeWalker(row,NodeFilter.SHOW_TEXT),pieces=[];
    while(words.nextNode()) pieces.push(words.currentNode.data.replace(/\s+/g,' ').trim());
    const text=pieces.filter(Boolean).join(' · ')+' ';
    const name=wanted.find(value=>text.includes(value+' ')||text.includes(value)&&!wanted.some(other=>other!==value&&other.startsWith(value)&&text.includes(other)));
    const box=row.getBoundingClientRect();
    if(!name||!box.height) continue;
    let top=0,bottom=innerHeight,left=0,right=innerWidth;
    for(let parent=row.parentElement;parent&&parent!==document.documentElement;parent=parent.parentElement) {
      const style=getComputedStyle(parent),edge=parent.getBoundingClientRect();
      // A wrapper laid out as if it were not there has no edges to cut with.
      if(style.display==='contents') continue;
      if(style.overflowY!=='visible'){top=Math.max(top,edge.top);bottom=Math.min(bottom,edge.bottom);}
      if(style.overflowX!=='visible'){left=Math.max(left,edge.left);right=Math.min(right,edge.right);}
    }
    if(box.top<top-2||box.bottom>bottom+2||box.left<left-2||box.right>right+2) cut.push(name); else shown.add(name);
    for(const part of row.querySelectorAll('span,strong')) if(part.childElementCount===0&&part.textContent.trim()&&!part.matches('.player-avatar,.player-avatar *')&&part.getBoundingClientRect().height) {
      const size=parseFloat(getComputedStyle(part).fontSize);
      if(size<15.9*innerHeight/720) small.push(name+' '+size+'px');
    }
  }
  const buttons=[...document.querySelectorAll('.host-screen .actions button')].filter(button=>button.getBoundingClientRect().height).map(button=>{
    const box=button.getBoundingClientRect(),x=box.left+box.width/2,y=box.top+box.height/2,hit=document.elementFromPoint(x,y);
    return {label:button.textContent.trim(),reachable:box.top>=0&&box.bottom<=innerHeight&&!!hit&&button.contains(hit)};
  });
  // The icon files are black; a button either leaves one as it is or flips it to white. Either must show up on its button.
  const light=([r,g,b])=>[r,g,b].map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
  const lostIcons=[...document.querySelectorAll('.host-screen .button img[src*="/icons/"]')].filter(icon=>icon.getBoundingClientRect().height).flatMap(icon=>{
    const ink=getComputedStyle(icon).filter.includes('invert(1)')?1:0;
    for(let box=icon.parentElement;box;box=box.parentElement) {
      const colour=getComputedStyle(box).backgroundColor.match(/[\d.]+/g).map(Number);
      if(colour.length===4&&colour[3]<.85) continue;
      const paper=light(colour),contrast=(Math.max(ink,paper)+.05)/(Math.min(ink,paper)+.05);
      return contrast<3?[icon.closest('.button').textContent.trim()+' '+contrast.toFixed(1)+':1']:[];
    }
    return [];
  });
  return {shown:[...shown],cut,small:small.slice(0,4),buttons,lostIcons};
};

async function check(mode,count,teams=false) {
  const streams=new AbortController();
  const context=await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  try {
    const game=await playToTheEnd(context,mode,count,streams.signal,teams);
    await context.addInitScript(session=>{
      sessionStorage.setItem('quizmas-session',JSON.stringify(session));
      sessionStorage.setItem('jambaloop-welcomed',session.code);
    },{code:game.code,key:game.host,host:true});
    const tv=await context.newPage();
    await tv.goto(site+'/?tv',{waitUntil:'domcontentloaded'});
    await tv.locator('.host-screen[data-phase="finished"]').waitFor();
    // Quizzes list up to twelve, then the top ten. With teams the TV shows the teams, and one button shows every player.
    const teamsFirst=await tv.locator('.results > .team-scoreboard').count()>0;
    const quiz=topTen.includes(mode),expected=teamsFirst?[]:quiz&&count>12?game.players.slice(0,10):game.players;
    for(const [width,height] of [[1280,720],[1920,1080]]) {
      await tv.setViewportSize({width,height});
      const where=`${mode}${teams?' in teams':''}, ${count} players, ${width}x${height}`;
      let seen;
      // Text sizes settle a frame or two after a resize, and a button's colour fades in behind its icon, so give the
      // page a moment (two seconds at most) before judging it.
      for(let tries=0;tries<20;tries++) {
        seen=await tv.evaluate(readRows,game.players);
        if(!seen.cut.length&&!seen.small.length&&!seen.lostIcons.length&&expected.every(name=>seen.shown.includes(name))) break;
        await tv.waitForTimeout(100);
      }
      if(process.env.FINAL_SCREENSHOTS||seen.cut.length) await tv.screenshot({path:`browser-screenshots/crowded-final-${mode}-${count}-${width}.png`});
      assert.deepEqual(seen.cut,[],where+': no player is cut off');
      assert.deepEqual(expected.filter(name=>!seen.shown.includes(name)),[],where+': every player is listed');
      assert.deepEqual(seen.small,[],where+': the rows can be read across a room');
      // The left column holds the teams and both drawers: none may be below the panel's edge. (Some games draw their own final.)
      const below=await tv.evaluate(()=>{ const panel=document.querySelector('.results')?.getBoundingClientRect(); return !panel?[]:[...document.querySelectorAll('.results > .team-scoreboard > li, .results > details > summary')].filter(item=>item.getBoundingClientRect().bottom>panel.bottom-1).map(item=>item.textContent.replace(/\s+/g,' ').trim().slice(0,40)); });
      assert.deepEqual(below,[],where+': the teams and drawers are on the panel');
      if(teamsFirst) assert.equal(await tv.locator('.results > .team-scoreboard > li').count()>1&&await tv.locator('.results > .team-scoreboard > li').first().isVisible(),true,where+': the teams are on the page');
      if(teams) assert.equal(await tv.locator('.full-standings .ranking > li .team-tag i').count(),count,where+': every row says which team');
      assert.ok(seen.buttons.length>=2,where+': the next choices are offered');
      assert.deepEqual(seen.lostIcons,[],where+': every button icon can be seen');
      assert.deepEqual(seen.buttons.filter(button=>!button.reachable),[],where+': every button can be reached');
      if(!teamsFirst&&(!quiz||count<=12)) continue;
      const drawer=tv.locator('.full-standings > summary');
      await drawer.click();
      const all=await tv.evaluate(readRows,game.players);
      if(process.env.FINAL_SCREENSHOTS||all.cut.length) await tv.screenshot({path:`browser-screenshots/crowded-final-${mode}-${count}-${width}-open.png`});
      assert.deepEqual(all.cut,[],where+', full standings: no player is cut off');
      assert.deepEqual(game.players.filter(name=>!all.shown.includes(name)),[],where+', full standings: every player is listed');
      assert.deepEqual(all.small,[],where+', full standings: the rows can be read across a room');
      assert.deepEqual(all.buttons.filter(button=>!button.reachable),[],where+', full standings: every button can be reached');
      await drawer.click();
      assert.equal(await tv.locator(teamsFirst?'.results > .team-scoreboard':'.results > .ranking').isVisible(),true,where+': closing it brings the first list back');
    }
    console.log(`PASS ${mode}${teams?' in teams':''} with ${count}`);
  } finally {
    streams.abort();
    await context.close();
  }
}

try {
  const jobs=modes.flatMap(mode=>(topTen.includes(mode)?[12,30]:[10,30]).map(count=>[mode,Math.min(count,maximumPlayers(mode))]));
  if(modes.includes('classic')) jobs.push(['classic',12,true],['classic',30,true]);
  // A few games at a time: each is mostly waiting for the server.
  await Promise.all(Array.from({length:4},async()=>{ while(jobs.length) await check(...jobs.shift()); }));
  console.log('Crowded finals: every player and every button fits on the TV, and every icon can be seen');
} finally {
  await browser.close();
}
