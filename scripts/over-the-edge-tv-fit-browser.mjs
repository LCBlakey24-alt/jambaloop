// A six-player room reproduces the TV layout pressure from #318. A full room of twelve used to stop at seventh place.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';
import {choiceRowsForAudit} from '../questions.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({ headless: true,
  executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox','--disable-dev-shm-usage'] });
const streams = new AbortController();
await mkdir('browser-screenshots', {recursive:true});

async function viewFit(page, phase, tag, width, height, seats = 6) {
  await page.setViewportSize({width,height});
  const layout = page.locator(`.edge-tv[data-edge="${phase}"]`);
  await layout.waitFor();
  await page.evaluate(async () => { await document.fonts.ready; await new Promise(requestAnimationFrame); });
  const measured = await layout.evaluate(el => {
    const box = node => { const r = node.getBoundingClientRect(); return [r.left,r.top,r.right,r.bottom]; };
    const one = selector => { const node = el.querySelector(selector); return node ? box(node) : null; };
    return {width:innerWidth,height:innerHeight,tray:one('.edge-stage'),strip:one('.edge-strip'),
      rows:[...el.querySelectorAll('.edge-board li')].map(box),scoreList:one('.edge-board ol'),
      action:one('.edge-actions button'),scrollWidth:document.documentElement.scrollWidth};
  });
  const fits = box => box && box[0] >= -1 && box[1] >= -1 && box[2] <= measured.width + 1 && box[3] <= measured.height + 1;
  assert.ok(measured.scrollWidth <= measured.width + 1, tag + ': no sideways page scroll');
  assert.ok(fits(measured.strip) && fits(measured.tray), tag + ': full question and tray are visible ' + JSON.stringify(measured));
  assert.ok(measured.tray[3]-measured.tray[1] >= 180, tag + ': tray remains large enough to watch');
  assert.equal(measured.rows.length,seats);
  assert.ok(measured.rows.every(row => fits(row) && row[3] <= measured.scoreList[3]+1), tag + ': all ' + seats + ' scores visible ' + JSON.stringify(measured));
  if(measured.action) {
    assert.ok(fits(measured.action),tag + ': action fits');
    const [l,t,r,b]=measured.action;
    for (const [name,[x,y,w,h]] of [['tray',measured.tray],['question',measured.strip]]) {
      assert.ok(r<=x+1||l>=w-1||b<=y+1||t>=h-1,tag + ': action does not cover '+name);
    }
  }
  await page.screenshot({path:`browser-screenshots/edge-fit-${tag}.png`,timeout:15000});
  console.log('PASS',tag,JSON.stringify({tray:measured.tray,lastScore:measured.rows.at(-1),action:measured.action}));
}
async function openRoom(names, settings = {}) {
  const ctx = await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  let code,host;
  const req = async (suffix, key, data, status = 200) => {
    const response = await ctx.request.fetch(site+'/api/rooms'+(code?'/'+code:'')+suffix,{
      method:data?'POST':'GET',headers:key?{'x-game-key':key}:{}, ...(data?{data}:{})
    });
    assert.equal(response.status(),status,await response.text());
    return status===204?null:response.json();
  };
  ({code,host}=await req('',null,{mode:'edge',category:'mixed',format:'choice',count:6,seconds:20,playStyle:'individual',...settings},201));
  const players=[];
  for(const name of names)
    players.push(await req('/join',null,{name},201));
  await keepTestSeatsOnline(site,code,players,streams.signal);
  await ctx.addInitScript(session=>sessionStorage.setItem('quizmas-session',JSON.stringify(session)),{code,key:host,host:true});
  const tv=await ctx.newPage();
  await tv.goto(site,{waitUntil:'domcontentloaded'});
  const advance=async()=>{const s=await req('',host);return req('/advance',host,{game:s.game,phase:s.phase,index:s.index,lobbyVersion:s.lobbyVersion},204);};
  await advance();
  return {ctx,tv,host,players,req,advance};
}
async function answerAll({req,host,players}) {
  const round=await req('',host);
  for (let i=0;i<players.length;i++) await req('/party',players[i].key,{game:round.game,index:round.index,action:'answer',option:i%4},204);
}
const six=['Alex Thompson','Morgan Ellis','Parker Jones','Sam Campbell','Jamie Fraser','Taylor Woods'];
// One long question with its own answers, so the result never depends on which question the room happened to draw.
const stress=el=>{
  el.textContent='Which Spanish region, with its historic cities and famous outdoor festivals, is considered the traditional heartland of flamenco music, song and dance?';
  [...el.closest('.edge-tv').querySelectorAll('.edge-options li span')].forEach((node,i)=>{node.textContent=['Andalusia','Castile and León','Catalonia','Basque Country'][i];});
};
const library=choiceRowsForAudit().map(({row})=>({prompt:row[0],options:row.slice(1,5).map(String)})).filter(q=>q.options.length===4);
// The stage is drawn to scale, so one 16:9 size checks every question; the longest five hundred are checked at the others too.
const heaviest=[...library].sort((a,b)=>weight(b)-weight(a)).slice(0,500);
function weight(q){ return q.prompt.length/2+Math.max(...q.options.map(option=>option.length+2*Math.max(...option.split(' ').map(word=>word.length)))); }
/** Every question in the library, on the stage the TV is showing, sized as the game sizes it: the plate holds the whole
    question, every podium holds its whole answer in letters a room can read, and nothing reaches the floor bar. */
async function everyQuestionFits(page, phase) {
  await page.locator(`.edge-tv[data-edge="${phase}"]`).waitFor();
  // The page is measured as it stands: a redraw part-way through would swap the panel being measured.
  await page.evaluate(async () => { await document.fonts.ready; Object.defineProperty(document.querySelector('#app'),'innerHTML',{configurable:true,set(){},get(){return '';}}); });
  for (const [width,height,questions] of [[1280,720,library],[960,540,heaviest],[1024,768,heaviest]]) {
    await page.setViewportSize({width,height});
    const measured=await page.evaluate(async questions => {
      const {fitHostQuestion,spills}=await import('/question-fit.js');
      await new Promise(requestAnimationFrame);
      const root=document.querySelector('#app'), el=root.querySelector('.edge-tv'), words=el.querySelector('.edge-question');
      const podiums=[...el.querySelectorAll('.edge-options > li')], options=podiums.map(node=>node.querySelector('span'));
      // The tallest result there is: a wrong answer, the longest line about the pot, and somebody playing along.
      const line=el.querySelector('.edge-verdict-line');
      if(line){
        line.textContent='Not this time! The 12 counters and the Lighthouse token in Bartholomew Featherstone’s pot go back on the tray.';
        podiums.forEach((node,i)=>{node.dataset.correct=String(i===0);if(i===1)node.dataset.chosen='true';else delete node.dataset.chosen;});
      }
      // Podiums rise and fall over most of a second in play; here they are measured where they end up.
      for(const node of podiums) node.style.transition='none';
      let least=1e9, letters=1e9; const over=[];
      for (const q of questions) {
        words.textContent=q.prompt; options.forEach((node,i)=>{node.textContent=q.options[i];});
        fitHostQuestion(root);
        const spill=[words,...podiums].filter(spills).length, room=Math.min(...podiums.map(node=>node.getBoundingClientRect().top))-(line??words).getBoundingClientRect().bottom;
        const size=Math.min(...[words,...options].map(node=>parseFloat(getComputedStyle(node).fontSize)));
        least=Math.min(least,room); letters=Math.min(letters,size);
        if(spill||room<0||size<15*Math.min(innerHeight/720,innerWidth/1280)) over.push(`${spill} too full, ${Math.round(room)}px clear, letters ${size.toFixed(1)}px: ${q.prompt}`);
      }
      return {over,least,letters};
    },questions);
    assert.deepEqual(measured.over.slice(0,5),[],`${phase} ${width}x${height}: ${measured.over.length} of ${questions.length} questions run past their space`);
    console.log('PASS',phase,`${width}x${height}`,questions.length,'questions, least room',Math.round(measured.least)+'px, smallest letters',measured.letters.toFixed(1)+'px');
  }
}
/** Below 1000 px the top bar shows pictures instead of words, so a button with neither would be blank. */
async function topBarReads(page) {
  await page.locator('.edge-tv').waitFor();
  await page.setViewportSize({width:960,height:540});
  const buttons=await page.locator('.game-top .button').evaluateAll(nodes=>nodes.filter(node=>node.offsetWidth).map(node=>({
    name:node.getAttribute('aria-label')||node.innerText.trim(), width:node.offsetWidth,
    shows:[...node.querySelectorAll('svg,i,img,.host-compact-icon')].some(part=>part.getBoundingClientRect().width>8)||Boolean(node.innerText.trim())})));
  assert.ok(buttons.length>=5,'the top bar has its buttons');
  for(const button of buttons) assert.ok(button.shows&&button.name&&button.width>=44,'a top-bar button is blank, nameless or tiny: '+JSON.stringify(button));
  const last=page.locator('.game-top .button').last();
  await page.keyboard.press('Tab'); await last.focus();
  assert.ok(await page.locator('.game-top').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&[...el.querySelectorAll('.button')].every(node=>node.getBoundingClientRect().right<=innerWidth)),'the button the remote is on shows its words without pushing the others off');
  console.log('PASS top bar',buttons.map(button=>button.name).join(', '));
}
try {
  const {tv,host,players,req}=await openRoom(six);
  await topBarReads(tv);
  const question=tv.locator('.edge-tv[data-edge="question"] .edge-question');
  await question.waitFor();
  await viewFit(tv,'question','720-question',1280,720);
  // Stress text wrapping on the same real room without changing answer state.
  await question.evaluate(stress);
  await viewFit(tv,'question','720-long-question',1280,720);
  await viewFit(tv,'question','540-question',960,540);
  await viewFit(tv,'question','1080-question',1920,1080);
  await answerAll({req,host,players});
  await viewFit(tv,'reveal','720-reveal',1280,720);
  const go=tv.locator('.edge-actions [data-action="advance"]');
  await go.focus(); await tv.keyboard.press('Enter');
  await viewFit(tv,'drop','720-drop',1280,720);

  const full=await openRoom([...six,'Bartholomew Featherstone','Persephone Wyndham-Hayes','Jo','Christopher Wainwrights','Al','Montgomery Tattersall']);
  for(const [width,height] of [[1280,720],[960,540],[1920,1080]]) await viewFit(full.tv,'question',height+'-twelve-question',width,height,12);
  await answerAll(full);
  await viewFit(full.tv,'reveal','720-twelve-reveal',1280,720,12);
  await full.advance();
  for(const [width,height] of [[1280,720],[1920,1080]]) await viewFit(full.tv,'drop',height+'-twelve-drop',width,height,12);

  // The shortest TV with every name long enough to wrap. Which question is drawn changes the room left for the list,
  // so a six-player list with two wrapped names used to lose its last row only some of the time.
  for(const seats of [5,6,8]) {
    const long=await openRoom(['Bartholomew Featherstone','Persephone Wyndham-Hayes','Christopher Wainwrights','Montgomery Tattersall','Anastasia Bellweather','Maximilian Ashworth-Reid','Gwendolyn Fairweather','Theodora Blackwood-Hale'].slice(0,seats));
    const words=long.tv.locator('.edge-tv[data-edge="question"] .edge-question');
    await words.waitFor();
    await words.evaluate(stress);
    await viewFit(long.tv,'question',`540-${seats}-long-names`,960,540,seats);
  }
  const read=await openRoom(['Ada','Bo']);
  const second=await read.tv.context().newPage(); await second.goto(site,{waitUntil:'domcontentloaded'});
  await everyQuestionFits(read.tv,'question');
  await answerAll(read);
  await everyQuestionFits(second,'reveal');
  // Pot mode puts the pot above the question, so the same words have less room.
  const pot=await openRoom(['Ada','Bo'],{edgeStyle:'pot'});
  let drops=0;
  const playTo=async phase=>{
    for(let guard=0;guard<80;guard++){
      const now=await pot.req('',pot.host);
      if(now.phase==='edge-'+phase&&!(phase==='verdict'&&now.party.verdict.empty)) return;
      const seats=await Promise.all(pot.players.map(async player=>({player,party:(await pot.req('',player.key)).party})));
      if(now.phase==='edge-drop'){const {player,party}=seats.find(seat=>seat.party.yourDrop);await pot.req('/party',player.key,{game:now.game,index:now.index,action:'drop',chute:1+drops%4,drop:party.drop,dropId:'tray-fit-'+(++drops)},204);}
      else if(now.phase==='edge-pot'){const {player}=seats.find(seat=>seat.party.canAnswer);await pot.req('/party',player.key,{game:now.game,index:now.index,action:'answer',option:0},204);}
      else await pot.advance();
    }
    assert.fail('pot mode never reached '+phase);
  };
  const verdict=await pot.tv.context().newPage(); await verdict.goto(site,{waitUntil:'domcontentloaded'});
  await playTo('pot'); await everyQuestionFits(pot.tv,'pot');
  await playTo('verdict'); await everyQuestionFits(verdict,'verdict');
} finally {
  streams.abort();
  await browser.close();
}
