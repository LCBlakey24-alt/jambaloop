// Play the entire board from the game gallery with a real TV and three seated phones.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {setTimeout as wait} from 'node:timers/promises';
import {chromium} from 'playwright';
import {gridQuestionCatalogue} from '../grid-gambit-bank.js';
import {categories} from '../public/game-config.js';
import {questionHistoryLimit} from '../public/question-history.js';
import {phaseSeconds} from '../public/play-controls.js';
import {playWithSettings, fullResults, startParty} from './settings-helpers.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.GRID_SCREENSHOTS || 'browser-screenshots';
// A real returning group's shared history makes these six long-label topics unseen.
// Entertainment must always be exercised, rather than relying on a random board.
const longTopics = ['entertainment','general','space','science','language','books'];
const seedHistory = gridQuestionCatalogue.filter(question => !longTopics.includes(question.category)).map(question => question.historyId);
assert.ok(seedHistory.length <= questionHistoryLimit * 4, 'the host and three phones can seed the normal bounded history');
const browser = await chromium.launch({
  executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
await mkdir(output,{recursive:true});
const errors = [];
const stage = (page,phase) => page.locator(`.gg-stage[data-gg-phase="${phase}"]`);
const action = (page,name) => page.locator(`[data-action="${name}"]:visible`).first();
const session = page => page.evaluate(()=>JSON.parse(sessionStorage.getItem('quizmas-session')));
const capture = (page,name) => page.screenshot({animations:'disabled',path:`${output}/grid-gambit-${name}.png`});

async function screen(width,height,mobile=false,history=[]) {
  const context = await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,
    reducedMotion:mobile && width===320?'reduce':'no-preference'});
  await context.addInitScript(({history,origin}) => {
    if (location.origin !== origin) return; // The disconnect rehearsal visits about:blank.
    const key = 'jambaloop-question-history-v1';
    if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(history));
  },{history,origin:new URL(site).origin});
  const page = await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  return page;
}

async function send(page,button,endpoint,touch=false) {
  const [response] = await Promise.all([
    page.waitForResponse(res=>res.request().method()==='POST' && new URL(res.url()).pathname.endsWith('/'+endpoint)),
    touch ? button.tap() : button.click(),
  ]);
  assert.ok(response.ok(),endpoint+' returned '+response.status());
}

// Playwright can finish resizing before mobile-deck's animation frame applies
// the visual viewport to #app. Synchronize on that measurement before checking
// the actual button geometry, including when returning to the original phone.
async function resizePhone(page, viewport) {
  await page.setViewportSize(viewport);
  await page.waitForFunction(({width,height}) => {
    const root = getComputedStyle(document.documentElement);
    return innerWidth === width && innerHeight === height
      && parseFloat(root.getPropertyValue('--phone-height')) === Math.round(visualViewport.height)
      && parseFloat(root.getPropertyValue('--phone-top')) === Math.round(visualViewport.offsetTop);
  }, viewport, {timeout:5000});
}

async function fit(page,selector,interactive=false) {
  await page.evaluate(()=>document.fonts.ready);
  // Measure each target at rest. Entrance transforms briefly change its box.
  await page.evaluate(async()=>{
    const game = document.querySelector('.gg-stage')?.closest('.game');
    const entering = game?.getAnimations({subtree:true}).filter(animation=>{
      const timing = animation.effect?.getComputedTiming();
      return timing && timing.endTime <= 1200;
    }) || [];
    await Promise.allSettled(entering.map(animation=>animation.finished));
  });
  const outlook = await page.evaluate(({selector,interactive})=>{
    const {innerWidth:width,innerHeight:height} = window;
    const root = document.scrollingElement;
    const metrics = [...document.querySelectorAll(selector)].filter(el=>el.getClientRects().length).map(el=>{
      const {x,y,right,bottom,width:w,height:h} = el.getBoundingClientRect();
      const clipped = [];
      for (let parent=el.parentElement; parent; parent=parent.parentElement) {
        const box=parent.getBoundingClientRect();
        const css=getComputedStyle(parent);
        const left=box.left+parent.clientLeft;
        const top=box.top+parent.clientTop;
        if ((/(hidden|clip|auto|scroll)/.test(css.overflowX) && (x<left-1 || right>left+parent.clientWidth+1)) ||
            (/(hidden|clip|auto|scroll)/.test(css.overflowY) && (y<top-1 || bottom>top+parent.clientHeight+1))) {
          clipped.push(parent.className);
        }
      }
      return {x,y,right,bottom,w,h,clipped,label:el.getAttribute('aria-label')||el.textContent.slice(0,36)};
    });
    return {width,height,scroll:root.scrollWidth>width+1 || root.scrollHeight>height+1,
      count:metrics.length,bad:metrics.filter(m=>m.x < -1 || m.y < -1 || m.right > width+1 ||
        m.bottom > height+1 || m.clipped.length || (interactive && (m.w<43.5 || m.h<43.5)))};
  },{selector,interactive});
  assert.ok(outlook.count>0 && !outlook.scroll && !outlook.bad.length,selector+' layout '+JSON.stringify(outlook));
}

async function topicWords(page) {
  const splitWords = await page.locator('.gg-topic strong').evaluateAll(labels => labels.flatMap(label => {
    const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
    const broken = [];
    for (let node; (node = walker.nextNode());) {
      for (const match of node.textContent.matchAll(/\p{L}{4,}/gu)) {
        const range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        if (range.getClientRects().length > 1) broken.push(match[0]);
      }
    }
    return broken;
  }));
  assert.deepEqual(splitWords, [], 'topic names remain whole words on narrow controllers');
  const clipped = await page.locator('.gg-topic strong').evaluateAll(labels => labels.flatMap(label => {
    const box = label.getBoundingClientRect(), button = label.closest('button').getBoundingClientRect();
    const range = document.createRange(); range.selectNodeContents(label);
    const outside = [...range.getClientRects()].some(rect => rect.left < box.left - 1 || rect.right > Math.min(box.right,button.right) + 1);
    return outside ? [label.textContent] : [];
  }));
  assert.deepEqual(clipped, [], 'whole topic names also fit inside their buttons');
}

try {
  const tv = await screen(1280,720,false,seedHistory.slice(0,questionHistoryLimit));
  await tv.goto(site,{waitUntil:'domcontentloaded'});
  await tv.locator('#game-carousel .carousel-card, #mode-list .game-tile').first().waitFor();
  if (await action(tv,'carousel-view').isVisible()) await action(tv,'carousel-view').click();
  await tv.locator('#mode-list [data-mode="gridgambit"]').click();
  // Its settings page opens before the room; the TV chooses Grid Gambit with them once the party has started.
  await tv.locator('#game-preview [data-action="party"]').click();
  await playWithSettings(tv);
  await tv.locator('[data-gather-tv]').waitFor();
  const host = await session(tv);
  const url = site+'/api/rooms/'+host.code;
  async function snapshot(key=host.key) {
    const reply = await tv.request.get(url,{headers:{'x-game-key':key}});
    assert.equal(reply.status(),200);
    return reply.json();
  }
  async function denied(key,payload) {
    const reply = await tv.request.post(url+'/party',{headers:{'x-game-key':key},data:payload});
    assert.ok([403,409].includes(reply.status()),'out-of-turn or stale input must be rejected, got '+reply.status());
  }

  const phones = new Map();
  for (const [name,width,height] of [['Ada',390,844],['Bo',320,568],['Cy',844,390]]) {
    const page = await screen(width,height,true,seedHistory.slice((phones.size+1)*questionHistoryLimit,(phones.size+2)*questionHistoryLimit));
    await page.goto(site+'/?join='+host.code,{waitUntil:'domcontentloaded'});
    const form = page.locator('#join-form');
    await form.locator('input[name="name"]').fill(name);
    await send(page,form.locator('button[type="submit"]').first(),'join',true);
    if (!phones.size) {
      // The first player in is the captain; the TV starts the party and the game chosen from the tile is loaded.
      await page.locator('[data-gather-phone]').waitFor();
      await startParty(tv);
      await action(tv,'configure').waitFor();
    }
    await page.locator('.hand-lobby').waitFor();
    const seat = await session(page);
    phones.set(name,{name,page,key:seat.key});
  }
  const configured = await snapshot();
  assert.equal(configured.mode,'gridgambit','the room was configured for the selected game');
  assert.equal(phaseSeconds(configured,'answer'),30,'the gallery uses the standard question clock');
  // This complete-board rehearsal exercises a disconnected driver's grace and manual
  // skip. The separate timed server test covers expiry instead of racing that grace.
  const captain = phones.get('Ada').page;
  await action(captain,'configure').tap();
  const options = captain.locator('#configure-form');
  await options.waitFor();
  assert.equal(await options.locator('[name="phase-answer-seconds"]').inputValue(),'30');
  await options.locator('[name="phase-answer-enabled"]').selectOption('off');
  await send(captain,options.getByRole('button',{name:'Save settings',exact:true}),'configure',true);
  await options.waitFor({state:'hidden'});
  assert.equal((await snapshot()).phaseTimers.answer,0);
  await send(tv,action(tv,'advance'),'advance');
  await stage(tv,'grid-pick').waitFor();
  console.log('Three phones joined through the gallery room and reached the board.');
  const scores = new Map([...phones.keys()].map(name=>[name,0]));
  const used = new Set();
  const firstTurns = [];
  const prompts = new Set();
  let game;
  for (let round=0; round<36; round++) {
    await stage(tv,'grid-pick').waitFor();
    const state = await snapshot();
    const {party} = state;
    game = state.game;
    const cells = party.board.flatMap((topic,column)=>topic.tiles.map(tile=>({...tile,column})));
    assert.equal(cells.length,36);
    assert.deepEqual(new Set(cells.filter(tile=>tile.used).map(tile=>tile.id)),used);
    assert.equal(party.remaining,36-used.size);
    assert.equal(await tv.locator('[data-gg-board] [data-gg-tile]').count(),36);
    const shownUsed = await tv.locator('[data-gg-board] [data-gg-used]').evaluateAll(tiles=>tiles.map(tile=>tile.dataset.ggTile));
    assert.deepEqual(new Set(shownUsed),used,'the TV board agrees with the room about the consumed values');
    const driver = phones.get(party.active.name);
    assert.ok(driver,'the current turn belongs to a seated phone');
    if (round<3) firstTurns.push(driver.name);
    const watcher = [...phones.values()].find(phone=>phone!==driver);
    await driver.page.locator('[data-action="grid-topic"]').first().waitFor();
    await watcher.page.locator('[data-gg-follow]').waitFor();
    assert.equal(await watcher.page.locator('[data-action="grid-topic"]:visible').count(),0);
    const open = cells.filter(tile=>!tile.used);
    const pick = open[(round*7)%open.length];
    const version = {game,index:state.index,turn:party.turn};
    if (round===0) {
      assert.deepEqual(new Set(party.board.map(topic => topic.category)),new Set(longTopics),'the live room deterministically includes Entertainment and the longest multi-word topics');
      const expected = party.board.map(topic => categories.find(([id]) => id === topic.category)[3]);
      for (const marks of [tv.locator('.gg-column-label .gg-topic-mark'), driver.page.locator('.gg-topic .gg-topic-mark')]) {
        const drawn = await marks.evaluateAll(nodes => nodes.map(el => {
          const mask = getComputedStyle(el).maskImage;
          return mask.match(/\/icons\/([a-z0-9-]+)\.svg/)?.[1];
        }));
        assert.deepEqual(drawn, expected, 'topic symbols follow the board actually drawn for this room');
      }
      // The opening title overlays the board without changing its layout.
      await tv.locator('.show-sting').waitFor({state:'hidden'});
      for (const [width,height] of [[1280,720],[1920,1080],[1024,768]]) {
        await tv.setViewportSize({width,height});
        await fit(tv,'[data-gg-board] [data-gg-tile]');
        await capture(tv,`board-${width}x${height}`);
      }
      await tv.setViewportSize({width:1280,height:720});
      await denied(watcher.key,{...version,action:'pick',tile:pick.id});
      const originalViewport = driver.page.viewportSize();
      try {
        for (const [width,height] of [[320,568],[390,844],[568,320],[844,390]]) {
          await resizePhone(driver.page, {width,height});
          await fit(driver.page,'[data-action="grid-topic"]',true);
          await topicWords(driver.page);
          await capture(driver.page,`long-topics-${width}x${height}`);
        }
      } finally { await resizePhone(driver.page, originalViewport); }

    }
    const topic = driver.page.locator(`[data-action="grid-topic"][data-gg-topic="${pick.column}"]`);
    if (round<3) {
      await fit(driver.page,'[data-action="grid-topic"]',true);
      await topicWords(driver.page);
      const badge = driver.page.locator('.game-top .screen-mode-icon');
      const handsetViewport = driver.page.viewportSize();
      const compactHeader = handsetViewport.width <= 359;
      try {
        // Live compact headers deliberately reserve space for the full title and
        // controls. Check that treatment, then exercise the same badge at 390px.
        if (compactHeader) {
          assert.equal(await badge.isVisible(), false, 'the compact live header hides its decorative badge');
          await resizePhone(driver.page, {...handsetViewport, width:390});
        }
        await badge.waitFor({state:'visible'});
        const source = await badge.evaluate(async el=>{
          const image = new Image();
          image.src = getComputedStyle(el).backgroundImage.match(/url\(["']?([^"')]+)["']?\)/)?.[1] || '';
          await image.decode();
          return new URL(image.src).pathname;
        });
        assert.equal(source,'/scenes/gridgambit-mark.svg');
        const painted = await badge.screenshot({animations:'disabled'});
        const empty = await badge.screenshot({animations:'disabled',
          style:'html body.playing .game.player-only[data-mode="gridgambit"] .game-top .screen-mode-icon { background-image:none !important; }'});
        assert.ok(!painted.equals(empty),'the studio mark must paint pixels inside the handset badge');
      } finally {
        if (compactHeader) await resizePhone(driver.page, handsetViewport);
      }
      if (compactHeader) await fit(driver.page,'[data-action="grid-topic"]',true);
      await capture(driver.page,'picker-'+driver.page.viewportSize().width);
      await topic.tap();
      await driver.page.locator('[data-gg-topics-back]:visible').tap();
    }
    await topic.tap();
    const value = driver.page.locator(`[data-action="grid-pick"][data-gg-tile="${pick.id}"]`);
    if (round<3) await fit(driver.page,'[data-action="grid-pick"]:enabled',true);
    await send(driver.page,value,'party',true);
    await stage(tv,'grid-question').waitFor();
    const questionState = await snapshot();
    const q = questionState.party.question;
    assert.equal(questionState.party.selected.id,pick.id);
    assert.equal(questionState.party.selected.points,pick.level*100);
    assert.equal(prompts.has(q.prompt),false,'a board should not repeat a clue');
    prompts.add(q.prompt);
    assert.equal(q.correct,undefined);
    assert.equal(q.answer,undefined);
    assert.equal(questionState.party.result,undefined);
    const privateView = await snapshot(watcher.key);
    // Play-along (19 December 2026): waiting phones see the clue and its options to lock a guess that scores
    // nothing, but never the answer or the result before the reveal.
    assert.deepEqual(Object.keys(privateView.party.question ?? {}).filter(key => !['prompt','options','historyId'].includes(key)), [],
      'waiting phones see only the clue and its options');
    assert.equal(privateView.party.question?.correct,undefined,'waiting phones cannot read the answer');
    assert.equal(privateView.party.question?.answer,undefined,'waiting phones cannot read the answer');
    assert.equal(privateView.party.result,undefined);
    assert.equal(await watcher.page.locator('[data-action="grid-answer"]:visible').count(),0);
    if (round===0) {
      await driver.page.reload({waitUntil:'domcontentloaded'});
      await stage(driver.page,'grid-question').waitFor();
      assert.ok((await session(driver.page)).key===driver.key,'refresh retained the original seat');
      await denied(watcher.key,{...version,action:'answer',tile:pick.id,option:0});
      await fit(tv,'.gg-stage');
      await capture(tv,'question-tv');
    }
    const reference = gridQuestionCatalogue.find(entry=>entry.prompt===q.prompt);
    assert.ok(reference,'the displayed clue has an independent entry in the approved server catalogue');
    const correct = q.options.indexOf(reference.answer);
    assert.ok(correct>=0);
    let earned = 0;
    if (round===3) {
      // Real navigation closes the connection without destroying this phone's saved seat.
      await driver.page.goto('about:blank');
      await denied(host.key,{...version,action:'skip',tile:pick.id});
      const grace = AbortSignal.timeout(40000);
      while (!(await snapshot()).party.canSkip) await wait(250,undefined,{signal:grace});
      const skip = action(tv,'grid-skip');
      await skip.waitFor({timeout:40000});
      await send(tv,skip,'party');
      await driver.page.goto(site,{waitUntil:'domcontentloaded'});
      await stage(driver.page,'grid-reveal').waitFor();
      assert.ok((await session(driver.page)).key===driver.key,'the returning driver kept their seat');
    } else {
      const right = round%3!==1;
      const option = right ? correct : (correct+1)%q.options.length;
      await stage(driver.page,'grid-question').waitFor();
      if (round<3) {
        await fit(driver.page,'[data-action="grid-answer"]',true);
        await capture(driver.page,'answer-'+driver.page.viewportSize().width);
      }
      await send(driver.page,driver.page.locator(`[data-action="grid-answer"][data-gg-option="${option}"]`),'party',true);
      earned = right ? pick.points : 0;
      if (round===0) await denied(driver.key,{...version,action:'answer',tile:pick.id,option});
    }
    await tv.locator('[data-gg-verdict]').waitFor();
    const revealed = await snapshot();
    assert.equal(revealed.party.result.correct,correct);
    assert.equal(revealed.party.result.points,earned);
    if (round===3) assert.equal(revealed.party.result.skipped,true);
    used.add(pick.id);
    scores.set(driver.name,scores.get(driver.name)+earned);
    if (round===3) console.log('The host passed a disconnected driver; the same phone returned for the reveal.');
    if (used.size%6===0) console.log('Scored and checked '+used.size+' of 36 squares.');
    if (round===0 || round===1) await capture(tv,round===0?'correct-tv':'incorrect-tv');
    await send(tv,action(tv,'advance'),'advance');
    if (round===0) await denied(driver.key,{...version,action:'pick',tile:pick.id});
  }
  assert.equal(new Set(firstTurns).size,phones.size,'each player received a turn before the rotation repeated');
  await fullResults(tv);
  const result = await snapshot();
  assert.equal(result.phase,'finished');
  assert.equal(used.size,36);
  const actualScores = new Map(result.players.map(player=>[player.name,player.score]));
  assert.deepEqual(actualScores,scores,'final standings match every independently scored answer');
  await fit(tv,'.results');
  await capture(tv,'final-tv');
  await send(tv,action(tv,'quick-replay'),'rematch');
  for (const phone of phones.values()) {
    await phone.page.locator('.game.player-only[data-phase="lobby"]').waitFor();
    const returned = await session(phone.page);
    assert.ok(returned.code===host.code && returned.key===phone.key,'rematch retained '+phone.name);
  }
  await send(tv,action(tv,'advance'),'advance');
  await stage(tv,'grid-pick').waitFor();
  const rematch = await snapshot();
  assert.ok(rematch.game>game);
  assert.equal(rematch.party.remaining,36);
  assert.ok(rematch.party.board.every(topic=>topic.tiles.every(tile=>!tile.used)));
  assert.deepEqual(errors,[]);
  console.log('PASS: Grid Gambit gallery, three live phones, all 36 tiles, correct/wrong scoring, private clues, host skip, refresh, final scores and same-room rematch.');
} finally {
  await browser.close();
}
