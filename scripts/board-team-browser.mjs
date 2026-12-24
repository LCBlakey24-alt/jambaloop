// End-to-end preview of board/team options in the actual browser.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';
import {settingsPage,startParty} from './settings-helpers.mjs';
const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({
  headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader'],
});
await mkdir('browser-screenshots',{recursive:true});
// What can go wrong with the painted board on the TV: no picture, a sign over a space or with words that do not fit, a
// piece off the board, and a heading that breaks a word.
const boardFaults=page=>page.evaluate(()=>{
  const rect=node=>node.getBoundingClientRect(),shown=node=>node&&getComputedStyle(node).display!=='none';
  const words=node=>{const range=document.createRange();range.selectNodeContents(node);return range.getBoundingClientRect()};
  const faults=[],board=document.querySelector('.board-map'),stage=document.querySelector('#board-stage');
  if(!board)return ['no board'];
  const art=board.querySelector('.board-art');if(!art.complete||!art.naturalWidth)faults.push('the board has no picture');
  // The sign and the lanes' posts stand clear of every space, and their words fit.
  const spaces=[...board.querySelectorAll('.board-space')],signs=[...board.querySelectorAll('.board-sign,.board-roll,.board-post')];
  const near=(box,at)=>Math.hypot(Math.max(box.left-at.x,0,at.x-box.right),Math.max(box.top-at.y,0,at.y-box.bottom));
  for(const space of spaces){const box=rect(space),at={x:(box.left+box.right)/2,y:(box.top+box.bottom)/2};
    if(box.width<30)faults.push(space.title+': a space '+Math.round(box.width)+'px wide');
    for(const sign of signs)if(near(rect(sign),at)<box.width*.42)faults.push((sign.textContent||'the sign').trim().slice(0,20)+' covers '+space.title);}
  for(const sign of signs)for(const part of sign.querySelectorAll('b,strong,small,li')){const at=words(part),box=rect(sign);
    if(at.width&&(at.left<box.left||at.right>box.right||at.top<box.top||at.bottom>box.bottom||part.scrollWidth>part.clientWidth+1))faults.push('does not fit its sign: '+part.textContent);
    if(at.width&&parseFloat(getComputedStyle(part).fontSize)<16)faults.push('too small to read: '+part.textContent);}
  for(const piece of board.querySelectorAll('.board-piece > i')){const at=rect(piece),box=rect(board);
    if(at.left<box.left-3||at.right>box.right+3||at.top<box.top-3||at.bottom>box.bottom+3)faults.push('a piece is off the board');}
  const heading=document.querySelector('.turn-copy h1');
  if(heading){const lines=Math.round(rect(heading).height/parseFloat(getComputedStyle(heading).lineHeight));
    if(lines>heading.textContent.trim().split(/[\s-]+/).length)faults.push('the heading breaks a word: '+heading.textContent);}
  for(const part of document.querySelectorAll('.stage-set .turn-copy > :not(.button)')){const at=rect(part);
    if(shown(part)&&at.height&&(at.top<innerHeight*.09||at.bottom>innerHeight*.926))faults.push('off the stage: '+(part.className||part.tagName)+' '+Math.round(at.top)+'–'+Math.round(at.bottom)+' of '+innerHeight);}
  return faults;
});
try {
  for(const [width,height,style,players,groups] of [
    [1366,768,'teams',4,2],
    [1920,1080,'individual',3,3],
    [1024,768,'teams',3,3],
  ]) {
    const context=await browser.newContext({viewport:{width,height}});
    const page=await context.newPage();
    page.on('pageerror',error=>console.error('Browser runtime error:',error.message));
    await page.goto(site,{waitUntil:'networkidle',timeout:30000});
    // Big screens open on the game shelf; this workflow starts from the tile gallery.
    await page.locator('#game-carousel .carousel-card, .game-tile').first().waitFor({timeout:15000});
    if(await page.locator('[data-action="carousel-view"]').isVisible())await page.locator('[data-action="carousel-view"]').click();
    await page.locator('[data-action="preview-mode"][data-mode="board"]').click();
    await page.locator('#game-preview [data-action="party"]').click();
    // Its settings page opens before the room.
    const form=await settingsPage(page);
    await form.locator('input[name="playStyle"][value="'+style+'"]').check();
    if(style==='teams')await form.locator('select[name="teamCount"]').selectOption(String(groups));
    await form.locator('button[type="submit"]').click();
    await page.locator('.room-code').waitFor({timeout:15000});
    const code=(await page.locator('.room-code').innerText()).trim();
    assert.match(code,/^\d{6}$/);
    const seats=[];
    for(let i=0;i<players;i++) {
      // One long double-barrelled name: playing as individuals it is a piece's name, on the board's heading and its roll banner.
      const joined=await context.request.post(site+'/api/rooms/'+code+'/join',{data:{name:i?'Browser '+i:'Persephone Wyndham-Hayes'}});
      assert.equal(joined.status(),201,'Board player joins');
      seats.push(await joined.json());
    }
    // A screenshot can outlast join grace on a software GPU. Keep real streams open.
    const streams = new AbortController();
    context.once('close', () => streams.abort());
    await keepTestSeatsOnline(site,code,seats,streams.signal);
    await startParty(page);
    await page.locator('[data-action="configure"]').waitFor({timeout:15000});
    await page.waitForFunction(n=>document.querySelectorAll('.ready-tv .ready-name').length===n,
      players,{timeout:15000});
    // Teams are shown as teams; everyone for themselves is one row of faces.
    assert.equal(await page.locator('.ready-tv .ready-teams > section:visible').count(),style==='teams'?groups:0,'Balanced team preview');
    await page.screenshot({path:`browser-screenshots/board-${style}-lobby-${width}x${height}.png`});
    await page.locator('.ready-tv [data-action="advance"]').click();
    // The lane is chosen at the junction, not at the start: the first turn goes straight to the roll.
    await page.locator('.turn-copy [data-action="roll"]').waitFor({timeout:15000});
    assert.equal(await page.locator('.board-path-picker').count(),0,'no lane choice before the piece reaches the junction');
    // The page slides in: measure it once it has stopped (the ambient loops never do, and are not waited for).
    await page.waitForFunction(()=>!document.getAnimations().some(motion=>motion.playState==='running'&&Number.isFinite(motion.effect?.getComputedTiming().endTime)),null,{timeout:10000});
    assert.deepEqual(await boardFaults(page),[],'the board before the roll, '+style+' at '+width+'×'+height);
    // Where the piece stands on the board, whatever else on the page has moved.
    const standing=()=>page.evaluate(()=>{const piece=document.querySelector('.board-piece[data-turn] > i').getBoundingClientRect(),
      board=document.querySelector('#board-stage .board-map').getBoundingClientRect();return {x:(piece.x-board.x)/board.width,y:(piece.y-board.y)/board.height};});
    const before=await standing();
    await page.locator('.turn-copy [data-action="roll"]').click();
    // The piece hops from where it stood, and the topic is told when it lands. A slow machine draws too few pictures to
    // watch it go, so: a hop is seen under way (looking by the clock, not by the picture), and it ends on another space.
    await page.waitForFunction(()=>document.querySelector('#board-stage')?.dataset.ride==='move'&&document.querySelector('.board-piece[data-turn]').getAnimations().some(({playState})=>playState==='running'),null,{polling:40,timeout:15000});
    await page.locator('#board-stage[data-ride="land"] .stage-score').waitFor({timeout:15000});
    // The landing may take over from the hop before the hop is done, so wait for the piece to be at rest, not for one movement.
    await page.waitForFunction(()=>!document.querySelector('.board-piece[data-turn]').getAnimations({subtree:true}).some(({playState,effect})=>playState==='running'&&Number.isFinite(effect.getComputedTiming().endTime)),null,{polling:40,timeout:15000});
    const landed=await standing(),away=Math.hypot(landed.x-before.x,landed.y-before.y);
    assert.ok(away>.02,'the piece moved along the board ('+away.toFixed(3)+' of its width)');
    assert.deepEqual(await boardFaults(page),[],'the board during the roll, '+style+' at '+width+'×'+height);
    await page.locator('#board-stage').waitFor({timeout:15000});
    const layout=await page.evaluate(()=>{
      const pageRoot=document.scrollingElement;
      const stage=document.querySelector('#board-stage')?.getBoundingClientRect();
      const controls=document.querySelector('.turn-copy')?.getBoundingClientRect();
      return {pageHeight:pageRoot.scrollHeight,pageWidth:pageRoot.scrollWidth,
        width:innerWidth,height:innerHeight,
        stageHeight:stage?.height,stageBottom:stage?.bottom,
        controlsBottom:controls?.bottom};
    });
    assert.ok(layout.pageHeight<=height+2, 'TV page scroll at '+width+'×'+height+' '+JSON.stringify(layout));
    assert.ok(layout.pageWidth<=width+2, 'TV horizontal page overflow '+JSON.stringify(layout));
    assert.ok(layout.stageHeight>175 && layout.stageBottom<=height+2,
      '3D Board stage outside TV '+JSON.stringify(layout));
    assert.ok(layout.controlsBottom<=height+2,
      'Board controls outside TV '+JSON.stringify(layout));
    await page.screenshot({path:`browser-screenshots/board-${style}-playing-${width}x${height}.png`});
    console.log(`PASS: Board ${style}, ${players} players, ${groups} groups, ${width}×${height} — no page scroll`);
    await context.close();
  }
} finally {await browser.close();}
