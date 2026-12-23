// Optional browser acceptance test for the responsive one-screen Jambaloop launcher.
// Run via the GitHub Actions browser workflow; Playwright is not a runtime dependency.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {homeLauncherModes} from '../public/home-launcher.js';

const modes = homeLauncherModes();

const base = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage']
});
const sizes=[
  [1280,720,modes.length],[1366,768,modes.length],[1920,1080,modes.length],
  [1024,768,8],[800,768,6],[390,844,4]
];
await mkdir('browser-screenshots',{recursive:true});
// Big screens open on the game shelf: a 3D carousel whose centred game themes
// the page. It must fit, respond to a remote's arrow keys, swipes and clicks,
// keep the voice guide opt-in, then hand over to the tile grid on request.
async function checkCarousel(page,width,height,posters){
  const cards=page.locator('#game-carousel .carousel-card');
  await cards.first().waitFor({timeout:15000});
  // Raw keyboard/pointer events do not auto-wait for a modal as locator.click
  // does. Let the real publisher ident finish before exercising the shelf.
  await page.locator('.brand-intro').waitFor({state:'detached'});
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await cards.count(),modes.length,'Every game sits on the shelf');
  const centre=()=>page.locator('.carousel-card[aria-current="true"]').getAttribute('data-mode');
  assert.equal(await centre(),modes[0][0]);
  if(width===1280){
    assert.ok(posters.includes('/covers/classic.svg'),'The selected game loads its symbol');
    assert.equal(posters.length,await page.locator('.carousel-card:not([aria-hidden="true"])').count(), 'Only the cards in reach request illustrations');
    await page.clock.fastForward(26000);
    assert.equal(await centre(),modes[0][0],'The shelf stays on the chosen game while idle');
  }
  const fit=await page.evaluate(()=>({info:document.querySelector('.carousel-info').getBoundingClientRect().bottom,
    track:document.querySelector('.carousel-track').getBoundingClientRect().bottom,doc:document.scrollingElement.scrollHeight,
    shell:document.querySelector('[data-home-shell]').dataset.homeView}));
  assert.ok(fit.info<=height+1&&fit.doc<=height+1&&fit.shell==='carousel','Shelf fits at '+width+'×'+height+': '+JSON.stringify(fit));
  await page.keyboard.press('ArrowRight');
  assert.equal(await centre(),modes[1][0],'Remote right arrow turns the shelf');
  // The home backdrop keeps the Jambaloop look for every game (owner, 29 November 2026); the centred game's
  // details panel carries its identity.
  assert.equal(await page.locator('.carousel-theme').evaluate(el=>getComputedStyle(el).getPropertyValue('--id-display').trim()),'','Backdrop keeps the home look');
  assert.equal(await page.locator('.carousel-info').evaluate(el=>getComputedStyle(el).getPropertyValue('--id-display').trim()),"'Show Wheel'",'The details panel has the centred game identity');
  assert.equal(await page.locator('.stage-3d').count(),0);
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('/vendor/three'))),false,'Browsing games never requests Three.js');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await centre(),modes[0][0]);
  if(width===1920){
    const track=await page.locator('.carousel-track').boundingBox();
    await page.mouse.move(track.x+track.width*.7,track.y+track.height/2);await page.mouse.down();
    await page.mouse.move(track.x+track.width*.3,track.y+track.height/2,{steps:6});await page.mouse.up();
    assert.equal(await centre(),modes[1][0],'Swiping left brings the next game in');
    // A light "paper" show no longer re-colours the home screen: browsing keeps the Jambaloop look for every
    // game (owner, 29 November 2026); the show's own design starts when it is opened.
    const homeInk=await page.locator('.home-intro h1').evaluate(el=>getComputedStyle(el).color);
    const cardsAt=modes.findIndex(([id])=>id==='cards');
    for(let i=1;i<cardsAt;i++) await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(800);
    assert.equal(await centre(),'cards');
    assert.equal(await page.locator('[data-home-shell]').getAttribute('data-carousel-scheme'),'dark');
    const ink=await page.locator('.home-intro h1').evaluate(el=>getComputedStyle(el).color);
    assert.equal(ink,homeInk,'Home title keeps the home colours behind a paper show');
    await page.screenshot({path:'browser-screenshots/carousel-cards-1920x1080.png'});
    // Voice guide: nothing downloads until it is switched on.
    const early=await page.evaluate(()=>performance.getEntriesByType('resource').filter(e=>e.name.includes('/audio/duo/')).length);
    assert.equal(early,0,'The voice guide is opt-in');
    const audio=page.waitForRequest(request=>new URL(request.url()).pathname.endsWith('/audio/duo/cards.mp3'),{timeout:8000});
    await page.locator('[data-action="carousel-voice"]').click();
    await audio;
    assert.equal(await page.locator('[data-action="carousel-voice"]').getAttribute('aria-pressed'),'true');
    await page.locator('[data-action="carousel-voice"]').click();
    const raceAt=modes.findIndex(([id])=>id==='quizrace');
    for(let i=cardsAt;i<raceAt;i++) await page.keyboard.press('ArrowRight');
    assert.equal(await centre(),'quizrace');
    await page.screenshot({path:'browser-screenshots/carousel-quizrace-1920x1080.png'});
    // The landing page is a showcase: the centre card opens that game's details,
    // and the only way to play is to host a party (which starts on that game).
    await page.locator('.carousel-card[aria-current="true"]').click();
    await page.locator('#game-preview').waitFor();
    assert.match(await page.locator('#game-preview').innerText(),/Symbol Dash/);
    assert.doesNotMatch(await page.locator('#game-preview').innerText(),/quiz|question|answer/i,'the race is Symbol Dash everywhere');
    assert.equal(await page.locator('#game-preview [data-action="party"]').getAttribute('data-mode'),'quizrace');
    await page.locator('#game-preview [data-action="close-preview"]').click();
    console.log('PASS: shelf swipe, remote arrows, paper theme, opt-in voice and details from the centre card');
  }
  await page.screenshot({path:`browser-screenshots/carousel-${width}x${height}.png`,fullPage:false});
  await page.locator('[data-action="carousel-view"]').click();
  assert.equal(await page.locator('#game-carousel').isVisible(),false,'Tile view replaces the shelf');
  console.log(`PASS: game shelf at ${width}×${height}`);
}

async function checkSmallPhoneDetails() {
  const page = await browser.newPage({ viewport:{width:320,height:568}, reducedMotion:'reduce' });
  try {
    await page.goto(base);
    await page.locator('[data-action="phone-browse"]').click();
    const reviewed = new Set();
    const next = page.locator('#mode-pager [data-direction="1"]');
    do {
      const tiles = page.locator('.game-tile[data-action="preview-mode"]');
      const ids = await tiles.evaluateAll(buttons => buttons.map(button => button.dataset.mode));
      for (const id of ids) {
        await page.locator(`.game-tile[data-mode="${id}"]`).click();
        const card = page.locator('.game-preview');
        await card.waitFor();
        await page.evaluate(() => document.fonts.ready);
        // Some long rules put the actions beyond a card with overflow:hidden;
        // bounding boxes alone still report those buttons as visible.
        const usable = await card.evaluate(panel =>
          [...panel.querySelectorAll('.preview-actions button,.narrator-toggle')].every(button => {
            const r=button.getBoundingClientRect();
            const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
            return r.width >= 44 && r.height >= 44 && hit?.closest('button') === button;
          }));
        assert.ok(usable,id + ' preview actions must be reachable at 320×568');
        await card.locator('[data-action="close-preview"]').click();
        assert.equal(await page.evaluate(() => document.activeElement.dataset.mode),id,'Back restores the originating tile');
        reviewed.add(id);
      }
      if (!await next.isEnabled()) break;
      await next.click();
    } while (true);
    assert.equal(reviewed.size,modes.filter(([id]) => id !== 'marble').length);
    console.log('PASS: touch and return focus in all ' + reviewed.size + ' game previews at 320×568');
  } finally { await page.close(); }
}

async function checkQueuedVoiceCancellation() {
  const page = await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  // The hosts' words are only on screen with subtitles on; these checks read them there.
  await page.addInitScript(()=>localStorage.setItem('jambaloop-subtitles','1'));
  const requests = [];
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/audio/duo/')) requests.push(path);
  });
  // Control only time: controls, narration, media and their native play events
  // remain real. Pausing lets each cancellation happen inside the 700ms window.
  await page.clock.install({time:new Date('2026-01-01T12:00:00Z')});
  await page.goto(base,{waitUntil:'networkidle'});
  await page.locator('.carousel-card').first().waitFor();
  await page.clock.pauseAt(new Date('2026-01-01T12:01:00Z'));
  await page.locator('[data-action="carousel-voice"]').click();
  // The narrator adds this caption from the real audio's playing/timeupdate
  // events; seeing it proves that playback works before testing cancellation.
  await page.locator('.duo-caption').waitFor();
  assert.ok(requests.includes('/audio/duo/classic.mp3'));
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.carousel-card[aria-current="true"]').getAttribute('data-mode'),'wheel');
  await page.clock.runFor(200);
  await page.locator('[data-action="carousel-voice"]').click();
  assert.equal(await page.locator('[data-action="carousel-voice"]').getAttribute('aria-pressed'),'false');
  await page.clock.runFor(1000);
  await page.waitForLoadState('networkidle');
  assert.ok(!requests.includes('/audio/duo/wheel.mp3'),'Voice off cancels the pending introduction before it even downloads');
  assert.equal(await page.locator('.duo-caption').count(),0,'Voice off stays silent after the pending deadline');

  await page.locator('[data-action="carousel-voice"]').click();
  await page.locator('.duo-caption').waitFor();
  assert.ok(requests.includes('/audio/duo/wheel.mp3'));
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.carousel-card[aria-current="true"]').getAttribute('data-mode'),'board');
  await page.clock.runFor(200);
  await page.locator('.home-tabs [data-action="home-tab"][data-tab="topics"]').click();
  assert.ok(await page.locator('[data-home-panel="topics"]').isVisible());
  await page.clock.runFor(1000);
  await page.waitForLoadState('networkidle');
  assert.ok(!requests.includes('/audio/duo/board.mp3'),'Topics cancels the pending shelf introduction');
  assert.equal(await page.locator('.duo-caption').count(),0,'The hidden games panel cannot restart speech');

  await page.locator('.home-tabs [data-action="home-tab"][data-tab="games"]').click();
  await page.keyboard.press('ArrowLeft');
  await page.clock.runFor(701);
  await page.locator('.duo-caption').waitFor();
  assert.ok(await page.locator('.carousel-info').isVisible(),'Returning to the visible shelf still allows opted-in speech');
  await page.locator('[data-action="carousel-voice"]').click();
  await page.close();
  console.log('PASS: Voice off and Topics cancel queued shelf speech; returning to the shelf preserves explicit voice choice.');
}

try {
  for(const [width,height,count] of sizes) {
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
    const posters=[];
    page.on('request',request=>{
      const path=new URL(request.url()).pathname;
      if(path.startsWith('/covers/')) posters.push(path);
    });
    if(width===1280) await page.clock.install();
    await page.goto(base,{waitUntil:'networkidle',timeout:30000});
    if(width>=1000&&height>=600) await checkCarousel(page,width,height,posters);
    // A phone opens on its own simple Join screen (28 November 2026, phone-home-browser.mjs checks it); the launcher
    // checked here is the one behind its "See the games" link.
    if(width<=760) await page.locator('[data-action="phone-browse"]').click();
    await page.locator('.game-tile').first().waitFor({timeout:15000});
    await page.evaluate(()=>document.fonts.ready);
    assert.match(await page.title(),/Jambaloop.*Rookie Quest Games/);
    const publisher = page.locator('.home-publisher');
    assert.equal(await publisher.isVisible(),true,'The publisher should be credited without taking over the Jambaloop home screen');
    assert.match(await publisher.innerText(),/ROOKIE QUEST GAMES/);
    const layout=await page.evaluate(()=>{
      const tiles=[...document.querySelectorAll('.game-tile')];
      const visible=tiles.filter(tile=>{
        const r=tile.getBoundingClientRect();
        return r.width>30 && r.height>30 &&
          r.top>=0 && r.bottom<=innerHeight+2 && r.left>=0 && r.right<=innerWidth+2;
      });
      const scrollRoot=document.scrollingElement;
      return {
        documentHeight:scrollRoot.scrollHeight,
        viewportHeight:innerHeight,
        documentWidth:scrollRoot.scrollWidth,
        viewportWidth:innerWidth,
        cards:tiles.length,
        visibleCards:visible.length,
        badCovers:visible.filter(tile=>{
          const art=tile.querySelector('.tile-art');
          const wordmark=art.querySelector('.tile-wordmark');
          const poster=getComputedStyle(art,'::before').backgroundImage;
          const caption=getComputedStyle(wordmark);
          const box=tile.getBoundingClientRect();
          return !poster.includes('/covers/'+tile.dataset.mode+'.svg') ||
            [...wordmark.children].some(line=>{
              const range=document.createRange(); range.selectNodeContents(line);
              const parts=[...range.getClientRects()];
              return parts.length!==1 || parts[0].left<box.left || parts[0].right>box.right || parts[0].bottom>box.bottom;
            }) ||
            !caption.fontFamily.includes(caption.getPropertyValue('--id-display').trim().replaceAll("'",''));
        }).map(tile=>tile.dataset.mode),
        logoWhite:getComputedStyle(document.querySelector('.site-logo-white')).display!=='none',
        accent:getComputedStyle(document.body).getPropertyValue('--home-accent').trim(),
        background:getComputedStyle(document.body).backgroundColor,
        firstFont:getComputedStyle(tiles[0].querySelector('.tile-wordmark')).fontFamily,
        pager:document.querySelector('#mode-page-output').textContent
      };
    });
    assert.ok(layout.documentHeight<=height+1,`Unexpected homepage page scroll at ${width}×${height}: ${JSON.stringify(layout)}`);
    assert.ok(layout.documentWidth<=width+1,`Unexpected horizontal page scroll at ${width}×${height}`);
    assert.equal(layout.cards,count,`Wrong page size for ${width}×${height}`);
    assert.equal(layout.visibleCards,count,`Game tiles clipped at ${width}×${height}: ${JSON.stringify(layout)}`);
    assert.deepEqual(layout.badCovers,[],'Each tile has its own symbol, and its whole name in its own typeface');
    assert.equal(layout.logoWhite,true,'Light-on-dark Jambaloop logo should be used');
    assert.match(layout.background,/rgb\(16, 18, 38\)|rgb\(16, 18, 38\)/);
    await page.screenshot({path:`browser-screenshots/home-${width}x${height}.png`,fullPage:false});
    console.log(`PASS: homepage ${width}×${height} fits with ${count} tiles — ${layout.firstFont}`);

    if(width===1366) {
      assert.equal(await page.locator('#mode-pager').isVisible(),false,'Desktop should show every game without pagination');
      const shown=await page.locator('.game-tile').evaluateAll(tiles=>tiles.map(tile=>tile.dataset.mode));
      assert.deepEqual(shown,modes.map(mode=>mode[0]),'All games must be immediately accessible in desktop order');
      await page.locator('.game-tile[data-mode="quizrace"]').click();
      assert.equal(await page.locator('#game-preview').isVisible(),true,'Expanded preview missing');
      assert.equal(await page.locator('#mode-list').isVisible(),false,'Grid should hide while preview is expanded');
      assert.match(await page.locator('#game-preview').innerText(),/How to play/i);
      assert.match(await page.locator('#game-preview').innerText(),/Cross|line first|finish/i);
      assert.equal(await page.locator('#game-preview [data-action="narrator-toggle"]').count(),1);
      const recordings=() => page.evaluate(() =>
        performance.getEntriesByType('resource').map(entry=>new URL(entry.name).pathname).filter(path=>/\/audio\/(duo|narrator)\/.+\.mp3$/.test(path)));
      // Symbol Dash has no recording yet: the earlier ones name the question race, so Listen reads the current words.
      assert.match(await page.locator('.narrator-script').textContent(),/Welcome to Symbol Dash!/,'Transcript is the current script');
      assert.match(await page.locator('#game-preview [data-narrator-status]').textContent(),/Device read-aloud/);
      await page.locator('#game-preview [data-action="narrator-toggle"]').click();
      await page.waitForTimeout(400);
      assert.deepEqual(await recordings(),[],'The withdrawn race recordings never play');
      await page.screenshot({path:'browser-screenshots/preview-quizrace.png'});
      await page.locator('[data-action="close-preview"]').click();
      await page.locator('.game-tile[data-mode="cards"]').click();
      assert.match(await page.locator('.narrator-script').textContent(),/Max:.*Poppy:|Poppy:.*Max:/s,'Transcript shows the two-host exchange');
      assert.deepEqual(await recordings(),[],'Audio should never download before the user taps Listen');
      const audioRequest=page.waitForRequest(request=>new URL(request.url()).pathname.endsWith('/audio/duo/cards.mp3'),{timeout:8000});
      await page.locator('#game-preview [data-action="narrator-toggle"]').click();
      await audioRequest;
      console.log('PASS: narrator is opt-in, a recording starts downloading on Listen, and Symbol Dash plays no withdrawn recording');
      await page.locator('[data-action="close-preview"]').click();
      assert.equal(await page.locator('.game-tile[data-mode="quizrace"]').isVisible(),true);
      await page.locator('.game-tile[data-mode="quizrace"]').click();
      // The landing page only starts parties; this one would open on Symbol Dash.
      assert.equal(await page.locator('#game-preview [data-action="party"]').getAttribute('data-mode'),'quizrace','Host a party starts on the chosen game');
      assert.equal(await page.locator('#game-preview [data-action="host"]').count(),0,'No direct game setup from the landing page');
      await page.locator('[data-action="close-preview"]').click();
      await page.locator('[data-action="home-tab"][data-tab="topics"]').first().click();
      assert.equal(await page.locator('[data-home-panel="topics"]').isVisible(),true,'Topic browser did not open');
      assert.equal(await page.locator('[data-home-panel="games"]').isVisible(),false,'Game panel not hidden');
      await page.locator('#topic-search').fill('sports');
      assert.match((await page.locator('#category-list').innerText()).toLowerCase(),/sports/);
      await page.locator('[data-action="home-tab"][data-tab="games"]').first().click();
      assert.equal(await page.locator('[data-home-panel="games"]').isVisible(),true,'Game tab did not return');
      console.log('PASS: page navigation, Symbol Dash preview, setup dialogue and topic browser');
    }
    if(width===390){
      await page.locator('[data-action="mode-page"][data-direction="1"]').click();
      assert.equal(await page.locator('.game-tile').count(),4,'Phone retains clear four-game pagination');
      await page.locator('[data-action="mode-page"][data-direction="-1"]').click();
      assert.equal(await page.locator('.game-tile').count(),4);
    }
    if (await page.locator('#game-preview').isVisible()) {
      await page.locator('#game-preview [data-action="close-preview"]').click();
    }
    await page.locator('.game-tile').first().click();
    const previewFit=await page.evaluate(() => {
      const shell=document.querySelector('#game-preview');
      const actions=shell?.querySelector('.preview-actions');
      const intro=shell?.querySelector('[data-action="narrator-toggle"]');
      const r=actions?.getBoundingClientRect(), p=shell?.getBoundingClientRect();
      const a=intro?.getBoundingClientRect();
      return {previewBottom:p?.bottom,actionsBottom:r?.bottom,actionsWidth:r?.width,
        introBottom:a?.bottom,viewportHeight:innerHeight};
    });
    assert.ok(previewFit.actionsWidth>60 && previewFit.actionsBottom<=height+2 &&
      previewFit.actionsBottom<=previewFit.previewBottom+2 &&
      previewFit.introBottom<=previewFit.previewBottom+2,
      'Expanded preview buttons clipped at '+width+'×'+height+': '+JSON.stringify(previewFit));
    await page.screenshot({path:`browser-screenshots/intro-${width}x${height}.png`,fullPage:false});
    console.log('PASS: narrator, instructions and Setup buttons fit the '+width+'×'+height+' preview');
    if([1366,390].includes(width)) {
      await page.locator('#game-preview [data-action="close-preview"]').click();
      await page.locator('.home-actions [data-action="join"]').click();
      assert.equal(await page.locator('#dialog').evaluate(el=>el.open),true,'Player join should open as a dialog');
      assert.equal(await page.locator('#join-room-code').getAttribute('inputmode'),'numeric');
      assert.equal(await page.locator('#join-player-name').getAttribute('required'),'');
      assert.equal(await page.locator('#join-form input[name="mascot"]:checked').count(),1,'A mascot is already chosen');
      assert.equal(await page.locator('#join-form input[type="file"]').count(),0,'No photo can be added');
      const fit=await page.evaluate(()=>{
        const box=document.querySelector('#dialog').getBoundingClientRect();
        return {left:box.left,right:box.right,top:box.top,bottom:box.bottom};
      });
      assert.ok(fit.left>=0&&fit.right<=width+2&&fit.top>=0&&fit.bottom<=height+2,
        'Player join dialog must fit the viewport: '+JSON.stringify(fit));
      await page.screenshot({path:`browser-screenshots/player-join-${width}x${height}.png`,fullPage:false});
      await page.locator('#dialog [data-action="close"]').click();
      console.log('PASS: accessible, responsive player join dialog at '+width+'×'+height);
    }
    await page.close();
  }
  await checkSmallPhoneDetails();
  await checkQueuedVoiceCancellation();
  const audioPage=await browser.newPage();
  for(const id of ['classic','board','quizrace']) {
    const response=await audioPage.request.get(base+'/audio/narrator/'+id+'.mp3');
    assert.equal(response.status(),200,'Missing committed recording '+id);
    assert.ok((await response.body()).length>6000,'Empty recorded audio for '+id);
  }
  await audioPage.close();
  console.log('PASS: all three pre-recorded ElevenLabs MP3 files are bundled and served');
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  await page.goto(base,{waitUntil:'networkidle',timeout:30000});
  await page.locator('.carousel-card').first().waitFor();
  assert.equal(await page.locator('.carousel-card').first().evaluate(el=>getComputedStyle(el).transitionDuration),'0s','Reduce motion stops the shelf gliding');
  await page.locator('[data-action="carousel-view"]').click();
  await page.locator('.game-tile').first().waitFor();
  const animation=await page.locator('.game-tile .tile-art').first().evaluate(el=>getComputedStyle(el).animationName);
  assert.equal(animation,'none','Reduce motion must disable card animations');
  console.log('PASS: reduced-motion disables decorative card animation');
  await page.close();
} finally { await browser.close(); }
