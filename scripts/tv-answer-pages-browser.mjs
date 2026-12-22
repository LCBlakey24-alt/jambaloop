// A room of thirty writes more answers than a TV can hold. The TV used to say "Scroll to see every choice", which
// nobody on a sofa can do: with 30 players Spot the Bluff, Punchline Party, Fill the Blank and Same Page hid most of
// what people had written. The TV now turns through them in pages. This check reads every page.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {questionCounts} from '../public/game-config.js';
import {queuedSettings} from '../public/night-settings.js';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';

const site=process.env.SITE||'http://127.0.0.1:32000';
const modes=process.env.PAGE_MODES?.split(',')??['bluff','punchline','cards','samepage'];
const names=['Bartholomew Featherstone','Persephone Wyndham-Hayes','Maximilian','Ada','Jo','Christopher Wainwright'];
// Different lengths up to the hundred characters a player may type.
const lines=['A wonderfully over-engineered answer that uses very nearly every one of the hundred characters','Marmalade',
  'Seventeen penguins in a trench coat pretending to be the regional sales manager','Short one'];
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage']});
await mkdir('browser-screenshots',{recursive:true});

/** The page now showing: its answers, its label, and anything cut off, too small or out of reach. */
const readPage=()=>{
  const grid=document.querySelector('.host-screen [data-answer-pages]'),faults=[];
  if(!grid) return {faults:['no answers on the TV'],answers:[],all:0};
  const cards=[...grid.children],shown=cards.filter(card=>!card.hidden),edge=grid.getBoundingClientRect(),floor=16*innerHeight/720;
  for(const card of shown) {
    const box=card.getBoundingClientRect(),name=card.textContent.replace(/\s+/g,' ').trim().slice(0,40);
    if(box.top<edge.top-1||box.bottom>edge.bottom+1||box.right>edge.right+1||box.bottom>innerHeight) faults.push('cut off: '+name);
    for(const part of card.querySelectorAll('p,strong')) if(part.childElementCount===0&&parseFloat(getComputedStyle(part).fontSize)<floor-.2) faults.push('too small: '+name);
  }
  const button=document.querySelector('.host-screen .actions [data-action="advance"]'),box=button?.getBoundingClientRect();
  if(box&&(box.bottom>innerHeight||!button.contains(document.elementFromPoint(box.left+box.width/2,box.top+box.height/2)))) faults.push('the next button cannot be reached');
  const note=document.querySelector('.host-screen [data-answer-page-note]');
  return {faults,all:cards.length,answers:shown.map(card=>cards.indexOf(card)),first:shown[0]?.textContent.replace(/\s+/g,' ').trim()??'',
    note:note&&!note.hidden?note.textContent:'',phase:document.querySelector('.host-screen').dataset.phase};
};

async function check(mode,count) {
  const streams=new AbortController();
  const context=await browser.newContext({viewport:{width:1280,height:720},reducedMotion:count===30?'no-preference':'reduce'});
  const phones=await browser.newContext({viewport:{width:375,height:740},hasTouch:true,isMobile:true});
  let code;
  try {
    const call=async(suffix,key,body)=>{
      const response=await context.request.fetch(site+'/api/rooms'+(code?'/'+code:'')+suffix,{method:body?'POST':'GET',headers:key?{'x-game-key':key}:{},...(body?{data:body}:{})});
      const text=await response.text();
      assert.ok(response.ok(),`${mode} ${suffix||'state'}: ${response.status()} ${text.slice(0,200)}`);
      return text?JSON.parse(text):null;
    };
    const settings={...queuedSettings(mode,'club',count),mode,seconds:0,seenQuestions:[],...(mode==='bluff'?{bluffDiscussion:true}:{})};
    settings.count=Math.min(...questionCounts(mode,settings.format,settings.category));
    const room=await call('',null,settings); code=room.code;
    const seats=[];
    for(let i=0;i<count;i++) seats.push(await call('/join',null,{name:names[i%names.length].slice(0,21)+' '+(i+1)}));
    await keepTestSeatsOnline(site,code,seats,streams.signal);
    const advance=async()=>{ const s=await call('',room.host); await call('/advance',room.host,{game:s.game,phase:s.phase,index:s.index,lobbyVersion:s.lobbyVersion}); };
    for(let i=0;i<6&&(await call('',room.host)).phase!=='party-write';i++) await advance();
    for(const [i,seat] of seats.entries()) {
      const own=await call('',seat.key),base={game:own.game,phase:own.phase,index:own.index};
      // Same Page: pairs of people give the same answer, so thirty players make fifteen matches.
      const text=mode==='samepage'?'Answer number '+Math.floor(i/2):lines[i%lines.length]+' '+(i+1);
      await call('/party',seat.key,own.party.hand?{...base,action:'card',option:0,handVersion:own.party.handVersion??0}:{...base,action:'write',text});
    }
    if(mode==='samepage'&&(await call('',room.host)).phase==='party-write') await advance();
    await context.addInitScript(session=>{ sessionStorage.setItem('quizmas-session',JSON.stringify(session)); sessionStorage.setItem('jambaloop-welcomed',session.code); },{code,key:room.host,host:true});
    const tv=await context.newPage();
    // The page's own clock, so a turn of the page need not be waited for.
    await tv.clock.install();
    await tv.goto(site+'/?tv',{waitUntil:'domcontentloaded'});

    const readAll=async(phase,where)=>{
      if((await call('',room.host)).phase!==phase) await advance();
      await tv.locator(`.host-screen[data-phase="${phase}"] [data-answer-pages]`).waitFor();
      for(const [width,height] of [[1280,720],[1920,1080]]) {
        await tv.setViewportSize({width,height});
        // The new size is laid out a frame later; read only once the page has stopped changing.
        for(let last='',same=0;same<3;) { const now=JSON.stringify((await tv.evaluate(readPage)).answers); same=now===last?same+1:0; last=now; await tv.waitForTimeout(80); }
        const at=`${mode}, ${count} players, ${where}, ${width}x${height}`,seen=new Set(),turns=[];
        for(let turn=0;turn<20;turn++) {
          let page;
          // Text settles a frame or two after a resize or a redraw.
          for(let tries=0;tries<30;tries++) { page=await tv.evaluate(readPage); if(!page.faults.length) break; await tv.waitForTimeout(60); }
          if(page.faults.length||process.env.PAGE_SCREENSHOTS) await tv.screenshot({path:`browser-screenshots/answer-page-${mode}-${count}-${where.replaceAll(' ','-')}-${width}-${turn}.png`});
          assert.deepEqual(page.faults,[],at+', page '+(turn+1));
          if(turns.length&&page.answers[0]===turns[0].answers[0]) break;
          turns.push(page);
          for(const answer of page.answers) { assert.ok(!seen.has(answer),at+': no answer is on two pages'); seen.add(answer); }
          if(seen.size<page.all) assert.match(page.note,new RegExp(`^Showing ${page.answers[0]+1}–${page.answers.at(-1)+1} of ${page.all} · page ${turn+1} of `),at);
          if(page.answers.length===page.all) break;
          await tv.clock.fastForward(14500);
          await tv.waitForFunction(from=>[...document.querySelector('.host-screen [data-answer-pages]').children].findIndex(card=>!card.hidden)!==from,page.answers[0]);
        }
        assert.equal(seen.size,turns[0].all,at+': every answer has its turn');
        if(count===30&&mode!=='samepage') assert.ok(turns.length>1&&turns.every((page,i)=>i===turns.length-1||page.answers.length>=6),at+': pages are full: '+turns.map(page=>page.answers.length));
      }
      return tv.evaluate(readPage);
    };

    if(mode==='samepage') { await readAll('party-reveal','matches'); console.log(`PASS ${mode} with ${count}`); return; }
    if(mode==='bluff') await readAll('bluff-discuss','discussion');
    const before=await readAll('party-vote','voting');
    // A vote redraws the TV; it must not turn the page or start it again.
    await tv.clock.fastForward(14500);
    await tv.waitForFunction(from=>[...document.querySelector('.host-screen [data-answer-pages]').children].findIndex(card=>!card.hidden)!==from||document.querySelector('[data-answer-pages] > :not([hidden]) ~ :last-child:not([hidden])'),before.answers[0]);
    const page=await tv.evaluate(readPage);
    const voter=await call('',seats[0].key),ballot=voter.party.ballot??voter.party.replies;
    const choice=ballot.find(entry=>!entry.yours&&entry.id!==voter.player.id);
    await call('/party',seats[0].key,{game:voter.game,phase:voter.phase,index:voter.index,action:'vote',id:choice.id});
    await tv.getByText(new RegExp(`1 of ${count} vote`)).first().waitFor();
    assert.deepEqual((await tv.evaluate(readPage)).answers,page.answers,`${mode}: a vote leaves the page where it was`);

    // The phone keeps the whole list: that is where people choose.
    const phone=await phones.newPage();
    await phone.addInitScript(session=>{ sessionStorage.setItem('quizmas-session',JSON.stringify(session)); sessionStorage.setItem('jambaloop-welcomed',session.code); },{code,key:seats[1].key,host:false});
    await phone.goto(site,{waitUntil:'domcontentloaded'});
    await phone.locator('.party-vote-card').first().waitFor();
    assert.equal(await phone.locator('.party-vote-card:visible').count(),ballot.length,`${mode}: the phone lists every answer`);
    assert.equal(await phone.locator('[data-answer-pages],[data-answer-page-note]').count(),0,`${mode}: the phone never turns pages`);

    if(mode==='bluff') {
      await advance();
      let result=await call('',room.host);
      if(result.party.stage==='count') assert.equal(result.party.liarId,undefined,'the bluffer is not named while the votes are counted');
      // The count lasts a few seconds and then the server unmasks the bluffer.
      for(let tries=0;tries<100&&!result.party.liarId;tries++) { await new Promise(done=>setTimeout(done,150)); result=await call('',room.host); }
      await tv.locator('.host-screen [data-unmasked]').waitFor();
      await readAll('party-reveal','result');
      assert.match(await tv.locator('.host-screen [data-answer-pages] > :first-child').innerText(),/THE BLUFF/,'the unmasked bluffer leads the first page');
    } else await readAll('party-reveal','result');
    console.log(`PASS ${mode} with ${count}`);
  } finally {
    streams.abort();
    await phones.close();
    await context.close();
  }
}

try {
  const jobs=modes.flatMap(mode=>[12,30].map(count=>[mode,count]));
  await Promise.all(Array.from({length:3},async()=>{ while(jobs.length) await check(...jobs.shift()); }));
  console.log('TV answer pages: every answer is shown in full, a page at a time');
} finally { await browser.close(); }
