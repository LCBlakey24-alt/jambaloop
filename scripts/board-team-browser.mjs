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
// What can go wrong with the flat board on the TV: a name wider than its square, a marker outside its square or on top
// of the square's own words, the board off its stage, the roll banner over a square, and a heading that breaks a word.
const boardFaults=page=>page.evaluate(()=>{
  const rect=node=>node.getBoundingClientRect(),shown=node=>node&&getComputedStyle(node).display!=='none';
  const words=node=>{const range=document.createRange();range.selectNodeContents(node);return range.getBoundingClientRect()};
  const hit=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
  const faults=[],board=document.querySelector('.board-fallback'),stage=document.querySelector('#board-stage');
  if(!board)return ['no board'];
  for(const tile of board.querySelectorAll('.fallback-tile')){
    const box=rect(tile),name=tile.querySelector('small'),number=tile.querySelector('strong'),markers=[...tile.querySelectorAll('i')];
    if(shown(name)&&(words(name).left<box.left-1||words(name).right>box.right+1))faults.push(tile.title+': name wider than its square');
    for(const marker of markers){const at=rect(marker);if(at.left<box.left-1||at.right>box.right+1||at.top<box.top-1||at.bottom>box.bottom+1)faults.push(tile.title+': marker outside its square');}
    for(const text of [name,number])if(shown(text)&&markers.some(marker=>hit(words(text),rect(marker))))faults.push(tile.title+': marker over its '+(text===name?'name':'number'));
  }
  if(Math.abs(rect(board).top-rect(stage).top)>3||Math.abs(rect(board).bottom-rect(stage).bottom)>3)faults.push('the board is off its stage');
  const banner=stage.querySelector(':scope > .stage-score');
  if(banner)for(const tile of board.querySelectorAll('.fallback-tile'))if(hit(rect(banner),rect(tile))){faults.push('the roll banner covers '+tile.title);break;}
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
    await page.locator('.turn-copy [data-action="roll"]').click();
    await page.locator('#board-stage > .stage-score').waitFor({timeout:15000});
    await page.waitForTimeout(600);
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
