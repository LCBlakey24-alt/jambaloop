// Real server/TV/phone regression for the adaptive So Close ruler. No fixture
// endpoints or client state overrides: guesses and reveal stages use the API.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {makeSoCloseQuestions} from '../questions.js';
import {triviaFactId} from '../related-trivia-facts.js';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';

const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,
  executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
const streams=new AbortController();
const errors=[];
await mkdir('browser-screenshots',{recursive:true});

function observe(page){
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error'&&!/Failed to load resource/.test(message.text()))errors.push(message.text());});
}

async function assertFit(page,label,control){
  const geometry=await page.evaluate(selector=>{
    const stage=document.querySelector('.so-close-broadcast');
    const button=selector&&document.querySelector(selector);
    const rect=stage?.getBoundingClientRect();
    const b=button?.getBoundingClientRect();
    const hit=b&&document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
    return {width:innerWidth,scroll:document.documentElement.scrollWidth,height:innerHeight,
      bottom:rect?.bottom,button:b&&{top:b.top,bottom:b.bottom,reachable:button.contains(hit)}};
  },control);
  if(control&&(!geometry.button?.reachable||geometry.button.bottom>geometry.height))
    await page.screenshot({path:'browser-screenshots/so-close-ruler-layout-failure.png'});
  assert.ok(geometry.scroll<=geometry.width+1,label+' horizontal fit: '+JSON.stringify(geometry));
  if(geometry.width>=900)assert.ok(geometry.bottom<=geometry.height+1,label+' TV stage fit: '+JSON.stringify(geometry));
  if(control)assert.ok(geometry.button?.top>=0&&geometry.button.bottom<=geometry.height&&geometry.button.reachable,
    label+' control is immediately reachable: '+JSON.stringify(geometry));
}

try{
  const api=await browser.newContext();
  const created=await api.request.post(site+'/api/rooms',{data:{mode:'soclose',category:'mixed',format:'estimate',count:5,seconds:0}});
  assert.equal(created.status(),201,await created.text());
  const {code,host}=await created.json();
  const players=[];
  for(const name of ['Ada','Bo','Cy','Dee','Eli','Faye','Gus','Harper Longname','Indi','Jo','Kai','Lee']){
    const response=await api.request.post(site+'/api/rooms/'+code+'/join',{data:{name}});
    assert.equal(response.status(),201,await response.text());
    players.push({name,...await response.json()});
  }
  await keepTestSeatsOnline(site,code,players.slice(1),streams.signal);
  const snap=async(key=host)=>(await api.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':key}})).json();
  const post=async(path,key,data)=>{
    const response=await api.request.post(site+'/api/rooms/'+code+path,{headers:{'x-game-key':key},data});
    assert.equal(response.status(),204,await response.text());
  };
  const advance=async()=>{const {game,index,phase}=await snap();await post('/advance',host,{game,index,phase});};
  const open=async(key,isHost,viewport,roomCode=code)=>{
    const context=await browser.newContext({viewport,...(!isHost?{isMobile:true,hasTouch:true}:{})});
    await context.addInitScript(({code,key,host})=>{
      sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host}));
      // This TV starts with Sound off, to check that the reveal is silent until it is turned on.
      sessionStorage.setItem('jambaloop-sound','0');
      window.rulerObservations={cards:[],samples:[],clicks:[]};
      // Observe the actual short triangle click emitted by production sound
      // code. Other melodies, speech and music do not match this oscillator.
      const proto=window.AudioContext?.prototype;
      if(proto){
        const original=proto.createOscillator;
        proto.createOscillator=function(...args){
          const oscillator=original.apply(this,args);
          let initial,finish;
          const set=oscillator.frequency.setValueAtTime.bind(oscillator.frequency);
          const ramp=oscillator.frequency.exponentialRampToValueAtTime.bind(oscillator.frequency);
          oscillator.frequency.setValueAtTime=function(value,...rest){initial=value;return set(value,...rest);};
          oscillator.frequency.exponentialRampToValueAtTime=function(value,...rest){finish=value;return ramp(value,...rest);};
          const start=oscillator.start.bind(oscillator);
          oscillator.start=function(...startArgs){
            if(oscillator.type==='triangle'&&[1050,1450].includes(initial)&&finish===650)
              window.rulerObservations.clicks.push(performance.now());
            return start(...startArgs);
          };
          return oscillator;
        };
      }
      let lastCard,lastValue;
      function sample(){
        const cards=[...document.querySelectorAll('[data-guess-id]')];
        const id=cards[0]?.dataset.guessId;
        if(id&&id!==lastCard){window.rulerObservations.cards.push({id,count:cards.length,at:performance.now()});lastCard=id;}
        const needle=document.querySelector('[data-ruler-needle]');
        const value=needle?.dataset.needleValue;
        if(needle&&!needle.hidden&&value!==lastValue){
          window.rulerObservations.samples.push({value:Number(value),segment:needle.dataset.needleSegment,progress:Number(needle.dataset.needleProgress)});
          lastValue=value;
        }
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    },{code:roomCode,key,host:isHost});
    const page=await context.newPage();observe(page);
    await page.goto(site,{waitUntil:'domcontentloaded'});
    return {context,page};
  };
  const tv=await open(host,true,{width:1280,height:720});
  const phone=await open(players[0].key,false,{width:390,height:844});
  await tv.page.locator('.ready-tv').waitFor();
  await advance();
  await phone.page.locator('.so-close-editor').waitFor();
  const round=await snap();
  const guesses=[10,100,100,537,2_000_000,3_000_000,4_000_000,5_000_000,6_000_000,7_000_000,8_000_000,9_000_000];
  await phone.page.locator('[data-number]').fill(String(guesses[0]));
  await phone.page.locator('[data-number]').press('Enter');
  await phone.page.getByText('GUESS LOCKED').waitFor();
  for(let i=1;i<players.length;i++)await post('/answer',players[i].key,{game:round.game,index:round.index,option:guesses[i]});
  await advance();
  await tv.page.locator('[data-estimate-ruler]').waitFor();
  const early=await snap();
  assert.equal(early.estimateReveal.version,3);
  assert.equal(early.estimateReveal.stage,'guesses');
  assert.equal(early.question.correct,undefined);
  assert.equal(early.question.min,undefined);
  assert.equal(early.question.max,undefined);
  assert.equal(early.estimateGuesses.some(row=>'won'in row||'distance'in row||'points'in row),false);
  assert.equal((await snap(players[0].key)).estimateGuesses,undefined,'Other guesses stay off phones');
  const scale=await tv.page.locator('[data-estimate-ruler]').evaluate(element=>({
    min:Number(element.dataset.rulerMin),max:Number(element.dataset.rulerMax),
    majors:element.querySelectorAll('[data-tick-label]').length,
    ticks:element.querySelectorAll('[data-tick]').length,
  }));
  assert.ok(scale.min<=10&&scale.max>=9_000_000,'All locked guesses determine the domain');
  assert.ok(scale.majors>=4&&scale.ticks>scale.majors,'Numeric major and minor ticks');
  await tv.page.evaluate(()=>{
    window.originalRuler=document.querySelector('[data-estimate-ruler]');
    window.originalNeedle=document.querySelector('[data-ruler-needle]');
  });
  await tv.page.waitForFunction(()=>Number(document.querySelector('[data-estimate-ruler]')?.dataset.rulerLabelCount)>=5);
  // Each tag names its player, and only the players shown so far have one.
  const tags=await tv.page.locator('[data-ruler-labels]').evaluate(element=>[...element.children].map(tag=>({name:tag.querySelector('b').textContent,face:Boolean(tag.querySelector('.player-avatar'))})));
  assert.ok(tags.length<12&&tags.every(tag=>tag.face&&players.some(player=>player.name===tag.name)),'Every tag carries a mascot and a name: '+JSON.stringify(tags));
  assert.equal(await tv.page.locator('[data-actual-value]').count(),0);
  assert.equal(await tv.page.locator('.so-close-round-winner').count(),0);
  assert.equal(await tv.page.evaluate(()=>rulerObservations.clicks.length),0,'A TV with Sound off clicks silently');
  await assertFit(tv.page,'individual reveal','[data-action="estimate-reveal-skip"]');
  await tv.page.screenshot({path:'browser-screenshots/so-close-ruler-guesses-1280x720.png'});
  // The existing sound button deliberately rerenders the room. The ruler and
  // moving needle must survive that same-round render with no restart.
  await tv.page.locator('[data-action="sound"]').evaluate(button=>button.click());
  await tv.page.waitForFunction(()=>rulerObservations.clicks.length>=2,null,{timeout:10000});
  assert.equal(await tv.page.evaluate(()=>originalRuler===document.querySelector('[data-estimate-ruler]')&&originalNeedle===document.querySelector('[data-ruler-needle]')),true,
    'The instrument and needle persist through step/SSE/setting renders');
  await tv.page.waitForFunction(()=>Number(document.querySelector('[data-estimate-ruler]')?.dataset.rulerLabelCount)>=8);
  const observations=await tv.page.evaluate(()=>rulerObservations);
  assert.ok(observations.cards.length>=6&&observations.cards.every(card=>card.count===1),'One player at a time');
  assert.equal(new Set(observations.cards.map(card=>card.id)).size,observations.cards.length,'No player entrance replay');
  assert.ok(observations.samples.some(sample=>sample.segment==='guess/4'&&sample.progress>0&&sample.progress<1),'Needle has intermediate numeric positions');
  for(let i=1;i<observations.clicks.length;i++)assert.ok(observations.clicks[i]-observations.clicks[i-1]>=75,'Clicks remain rate limited');
  const shownBefore=await tv.page.locator('[data-estimate-ruler]').getAttribute('data-ruler-label-count');
  await tv.page.reload({waitUntil:'domcontentloaded'});
  await tv.page.locator('[data-estimate-ruler]').waitFor();
  assert.ok(Number(await tv.page.locator('[data-estimate-ruler]').getAttribute('data-ruler-label-count'))>=Number(shownBefore),'Reload seeks the current individual reveal');
  assert.equal(await tv.page.evaluate(()=>rulerObservations.clicks.length),0,'Reconnect emits no missed clicks');
  // All twelve tags, with the last one off the needle and settled in its own place.
  await tv.page.waitForFunction(()=>document.querySelectorAll('[data-ruler-labels] [data-ruler-id]').length===12&&!document.querySelector('.ruler-label[data-ruler-active]:not([data-landed])'));
  const markers=await tv.page.locator('[data-ruler-markers]').evaluate(element=>[...element.children].map(marker=>({
    value:Number(marker.dataset.rulerValue),position:Number.parseFloat(marker.style.getPropertyValue('--position')),
  })));
  assert.equal(markers.length,12);
  assert.ok(markers.every(marker=>marker.position>=0&&marker.position<=100));
  assert.equal(new Set(markers.filter(marker=>marker.value>=2_000_000).map(marker=>marker.position)).size,8,'Outliers occupy their own numeric positions');
  const labels=await tv.page.locator('[data-ruler-labels]').evaluate(element=>[...element.children].map(label=>({
    text:label.innerText,lane:label.style.getPropertyValue('--lane'),position:label.style.getPropertyValue('--label-position'),
  })));
  assert.equal(new Set(labels.map(label=>label.lane+'/'+label.position)).size,12,'Equal guesses have separate linked labels');
  assert.equal(labels.filter(label=>/\b100\b/.test(label.text)).length,2);
  // The answer: the needle travels first, and no phone shows the number until it has landed on the TV.
  await tv.page.locator('#so-close-frame[data-frame^="actual/"]').waitFor({timeout:20000});
  const travelling=await tv.page.locator('[data-estimate-ruler]').evaluate(element=>({answered:'answered'in element.dataset,segment:element.querySelector('[data-ruler-needle]').dataset.needleSegment}));
  assert.deepEqual(travelling,{answered:false,segment:'actual'},'The needle sets off before the answer is pinned');
  assert.equal(await phone.page.locator('.so-close-answer').count(),0,'The phone waits for the needle');
  await tv.page.locator('[data-estimate-ruler][data-answered]').waitFor({timeout:6000});
  await phone.page.locator('.so-close-answer').waitFor({timeout:4000});
  assert.equal(await phone.page.locator('.so-close-round-winner').count(),0,'The answer has its own moment before the result');
  await tv.page.screenshot({path:'browser-screenshots/so-close-ruler-answer-1280x720.png'});
  await tv.page.locator('.so-close-round-winner').waitFor({timeout:15000});
  assert.equal((await snap()).estimateReveal.stage,'results');
  // Two players chose 100, so a question close to that has two winners.
  const winners=(await snap()).estimateGuesses.filter(row=>row.won).map(row=>row.id);
  assert.deepEqual(await tv.page.locator('.ruler-label.nearest').evaluateAll(tags=>tags.map(tag=>tag.dataset.rulerId).sort()),winners.sort(),'Whoever won stands out on the ruler');
  assert.equal(await tv.page.locator('.so-close-faces .player-avatar').count(),winners.length);
  assert.equal(await tv.page.locator('.so-close-guesses li').count(),12);
  await assertFit(tv.page,'12-player final','[data-action="advance"]:not([hidden])');
  const tickFit=await tv.page.locator('[data-ruler-numbers]').evaluate(element=>[...element.children].every(tick=>{
    const box=tick.getBoundingClientRect();
    return box.height<=element.getBoundingClientRect().height&&box.left>=element.getBoundingClientRect().left-1&&box.right<=element.getBoundingClientRect().right+1;
  }));
  assert.equal(tickFit,true,'The edge tick labels keep their full horizontal number');
  await tv.page.screenshot({path:'browser-screenshots/so-close-ruler-results-1280x720.png'});
  await tv.page.setViewportSize({width:1920,height:1080});
  await assertFit(tv.page,'1080p final','[data-action="advance"]:not([hidden])');
  await tv.page.screenshot({path:'browser-screenshots/so-close-ruler-results-1920x1080.png'});
  const captain=(await snap(players[0].key)).isCaptain;
  for(const viewport of [{width:320,height:640},{width:390,height:844},{width:844,height:390}]){
    await phone.page.setViewportSize(viewport);
    await phone.page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await assertFit(phone.page,'phone result '+viewport.width,captain?'[data-action="advance"]:not([hidden])':undefined);
    if(viewport.width===390)await phone.page.screenshot({path:'browser-screenshots/so-close-ruler-results-phone-390x844.png'});
  }
  assert.equal(await phone.page.locator('[data-action="advance"]').count(),captain?1:0,
    'Existing captain remote progression is preserved');
  console.log('PASS: exact full-guess ruler, 12 individual turns, opt-in clicks, persistent needle, quiet reload and responsive results');

  // Pin the long, two-line regression prompt through normal replay history.
  // This uses the real question selector, room API, TV and reveal clock.
  await Promise.all([tv.context.close(),phone.context.close()]);
  {
  const prompt='How tall is the wooden panel the Mona Lisa is painted on, to the nearest centimetre?';
  const pool=makeSoCloseQuestions('art',10_000);
  const target=pool.find(question=>question.prompt===prompt);
  assert.ok(target,'The regression prompt must remain in the authored art bank');
  const targetId=triviaFactId(prompt);
  const seenQuestions=[...new Set(pool.map(question=>triviaFactId(question.prompt)))].filter(id=>id!==targetId);
  const created=await api.request.post(site+'/api/rooms',{data:{
    mode:'soclose',category:'art',format:'estimate',questionDifficulty:'mixed',count:5,seconds:0,seenQuestions,
  }});
  assert.equal(created.status(),201,await created.text());
  const {code,host}=await created.json();
  const players=[];
  for(const name of ['Ada','Bo','Cy']){
    const response=await api.request.post(site+'/api/rooms/'+code+'/join',{data:{name}});
    assert.equal(response.status(),201,await response.text());
    players.push({name,...await response.json()});
  }
  await keepTestSeatsOnline(site,code,players,streams.signal);
  const snap=async()=>(await api.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':host}})).json();
  const post=async(path,key,data)=>{
    const response=await api.request.post(site+'/api/rooms/'+code+path,{headers:{'x-game-key':key},data});
    assert.equal(response.status(),204,await response.text());
  };
  const advance=async()=>{const {game,index,phase}=await snap();await post('/advance',host,{game,index,phase});};
  const tv=await open(host,true,{width:1280,height:720},code);
  await tv.page.locator('.ready-tv').waitFor();
  await advance();
  const next=await snap();
  assert.equal(next.question.prompt,prompt,'Replay history deterministically selects the long prompt');
  const actual=target.correct;
  assert.ok(Number.isSafeInteger(actual));
  const nearby=[actual+10,actual+11,actual+12];
  for(let i=0;i<nearby.length;i++)await post('/answer',players[i].key,{game:next.game,index:next.index,option:nearby[i]});
  await tv.page.setViewportSize({width:1280,height:720});
  await tv.page.emulateMedia({reducedMotion:'reduce'});
  await advance();
  await tv.page.locator(".so-close-static-guesses").waitFor({state:"attached"});
  // Up to twelve players each have a tag on the ruler; the written list is there for a screen reader.
  const staticLayout=await tv.page.evaluate(()=>{
    const geometry=node=>{
      const box=node.getBoundingClientRect();
      const range=document.createRange();range.selectNodeContents(node);
      const text=range.getBoundingClientRect();
      return {top:box.top,bottom:box.bottom,left:box.left,right:box.right,clientHeight:node.clientHeight,scrollHeight:node.scrollHeight,
        textTop:text.top,textBottom:text.bottom,size:parseFloat(getComputedStyle(node).fontSize)};
    };
    return {width:innerWidth,height:innerHeight,prompt:geometry(document.querySelector('.so-close-reveal-prompt')),
      tags:[...document.querySelectorAll('.ruler-label')].map(tag=>({...geometry(tag),name:tag.querySelector('b').textContent,guess:Number(tag.querySelector('strong').textContent.replaceAll(',',''))})),
      headTop:document.querySelector('.so-close-reveal-head').getBoundingClientRect().top};
  });
  for(const [label,box] of [['long question',staticLayout.prompt],...staticLayout.tags.map(tag=>[tag.name+' tag',tag])]){
    assert.ok(box.clientHeight>0&&box.scrollHeight<=box.clientHeight+1,label+' is fully readable: '+JSON.stringify(box));
    assert.ok(box.textTop>=box.top-2&&box.textBottom<=box.bottom+2,label+' text fits its own box: '+JSON.stringify(box));
    assert.ok(box.top>=0&&box.bottom<=staticLayout.height&&box.left>=0&&box.right<=staticLayout.width,label+' stays on screen: '+JSON.stringify(box));
    assert.ok(box.size>=16,label+' is large enough for a TV');
  }
  assert.ok(staticLayout.prompt.textBottom<=staticLayout.headTop+1,'The full question does not overlap the reveal heading');
  assert.deepEqual(staticLayout.tags.map(tag=>[tag.guess,tag.name]),nearby.map((guess,i)=>[guess,players[i].name]),'Every locked guess remains readable');
  const labels=await tv.page.locator('.so-close-static-guesses li').evaluateAll(items=>items.map(item=>[Number(item.querySelector('b').textContent.replaceAll(',','')),item.querySelector('span').textContent]));
  assert.deepEqual(labels,nearby.map((guess,i)=>[guess,players[i].name]),'A screen reader is given every locked guess');
  await tv.page.screenshot({path:'browser-screenshots/so-close-ruler-static-guesses-1280x720.png'});
  const before=await tv.page.locator('[data-estimate-ruler]').evaluate(element=>({min:Number(element.dataset.rulerMin),max:Number(element.dataset.rulerMax)}));
  assert.ok(before.min>actual,'Hidden actual cannot determine the guess-only scale');
  assert.equal(await tv.page.locator('[data-actual-value]').count(),0);
  assert.equal(await tv.page.locator('[data-ruler-needle]:not([hidden])').count(),0,'Reduced motion uses a static ruler');
  assert.equal(await tv.page.locator('[data-guess-id]').count(),0,'Reduced motion does not cycle the player cards');
  await assertFit(tv.page,'reduced-motion guesses','[data-action="estimate-reveal-skip"]');
  await tv.page.locator('[data-actual-value]').waitFor({timeout:12000});
  const released=await snap();
  assert.equal(released.estimateReveal.stage,'answer');
  assert.equal(released.estimateGuesses.some(row=>'won'in row||'points'in row),false,'Answer stage still withholds outcomes');
  const after=await tv.page.locator('[data-estimate-ruler]').evaluate(element=>({min:Number(element.dataset.rulerMin),max:Number(element.dataset.rulerMax)}));
  assert.ok(after.min<=actual&&after.max>=nearby.at(-1)&&after.min<before.min,'Only released actual expands the domain');
  assert.equal(await tv.page.locator('.so-close-round-winner').count(),0);
  await tv.page.screenshot({path:'browser-screenshots/so-close-ruler-static-answer-1280x720.png'});
  await tv.page.locator('.so-close-round-winner').waitFor();
  await advance();
  const last=await snap();
  for(let i=0;i<2;i++)await post('/answer',players[i].key,{game:last.game,index:last.index,option:i+1});
  await advance();
  await tv.page.locator('[data-action="estimate-reveal-skip"]').click();
  await tv.page.locator('.so-close-round-winner').waitFor();
  assert.equal((await snap()).estimateReveal.skipped,true,'TV Skip advances the authoritative reveal');
  assert.equal(await tv.page.locator('[data-ruler-needle]:not([hidden])').count(),0);
  }
  assert.deepEqual(errors,[],'No browser exceptions');
  console.log('PASS: answer-stage privacy, adaptive domain release, reduced motion and TV Skip');
}finally{
  streams.abort();
  await browser.close();
}
