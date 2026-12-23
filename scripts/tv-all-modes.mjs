// Snapshot the actual game-start TV stage for every Jambaloop mode.
// Diagnostic audit: old modes with layout warnings still produce screenshots.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {modes,minimumPlayers,isEstimateShow,questionCounts} from '../public/game-config.js';
import {liveArtFamily,onStage} from '../public/live-art.js';

// The question games are drawn on one stage in their own colours, with no pictures (live-art/stage.css, 23 December
// 2026). The other games keep their painted sets.
const artOf=mode=>onStage(mode)?'stage':liveArtFamily(mode);
// Not scenery: Hot Potato's flying spud is the thing being passed, and Spotlight Wheel's phones show its presenter
// while the next contestant steps up.
const gamePieces=['/live-art/spud-in-flight.webp','/live-art/spotlight-presenter.webp'];

const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({
  headless:true, executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage',...(process.argv.includes('--no-webgl') ? ['--disable-webgl'] : [])],
});
await mkdir('browser-screenshots',{recursive:true});
const report=[];
const phonesOnly=process.argv.includes('--phones-only');

// Check the same room on an ordinary player's phone, including a real
// session restore. Decorative TV sets should never use phone bandwidth.
async function checkPhone(code,key,mode) {
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try {
    await context.addInitScript(({code,key})=>{
      sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false}));
      sessionStorage.setItem('jambaloop-welcomed',code);
    },{code,key});
    const page=await context.newPage(), errors=[], resources=new Set();
    page.on('pageerror',e=>errors.push(e.message));
    const plates = new Set();
    page.on('request',r=>resources.add(r.url()));
    page.on('response',response=>{
      const path=new URL(response.url()).pathname;
      if (response.ok() && path.startsWith('/live-art/phone/')) plates.add(path);
    });
    await page.goto(site,{waitUntil:'domcontentloaded'});
    const staged=onStage(mode);
    await page.waitForFunction(({mode,staged})=>{
      const game=document.querySelector('.game.player-only');
      if(game?.dataset.mode!==mode)return false;
      const style=getComputedStyle(game);
      if(staged)return document.querySelector('link[data-live-art]')?.dataset.liveArt==='stage' && Boolean(style.getPropertyValue('--st-trim').trim()) &&
        getComputedStyle(game.querySelector(':scope > .scene-backdrop')).backgroundImage.includes('conic-gradient');
      return style.getPropertyValue('--live-set').includes('url(') && Boolean(style.getPropertyValue('--hand-mark').trim());
    },{mode,staged},{timeout:15000});
    if (phonesOnly && (mode === 'soclose' || mode === 'wayoff')) {
      const ten = page.locator('[data-precision="10"]');
      await ten.tap();
      assert.equal(await ten.getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('[data-precision][aria-pressed="true"]').count(), 1);
      await ten.focus();
      assert.equal(await ten.evaluate(el => document.activeElement === el), true);
      const key = await ten.boundingBox();
      assert.ok(key.height >= 44, mode + ' chooser needs a full-height target');
    }
    if (mode === 'punchline') {
      const lock=page.locator('#bluff-form button[type="submit"]');
      await lock.tap({trial:true});
      const box=await lock.boundingBox();
      assert.ok(box && box.height>=44 && box.y+box.height<=844,'the reply button fits and has a full-height tap target');
    }
    if (phonesOnly && mode === 'bloodmoon') {
      const brief = page.locator('.blood-role-card');
      assert.equal(await brief.evaluate(el=>el.open), false);
      assert.equal(await brief.locator('h2').isVisible(), false);
      await brief.locator('summary').tap();
      assert.equal(await brief.locator('h2').isVisible(), true);
      await brief.locator('summary').tap();
      assert.equal(await brief.locator('h2').isVisible(), false);
    }
    const metrics=await page.evaluate(()=>{
      const game=document.querySelector('.game.player-only');
      const url=getComputedStyle(game).getPropertyValue('--live-set').match(/url\(["']?([^'")]+)["']?\)/)?.[1];
      return {mainSet:url && new URL(url,location.href).href, width:document.scrollingElement.scrollWidth};
    });
    await page.screenshot({path:`browser-screenshots/phone-${mode}-390x844.png`});
    assert.deepEqual(errors,[],mode+' phone JavaScript errors');
    if(staged){
      assert.deepEqual([...resources].filter(url=>/\/live-art\/.*\.(?:webp|png|jpe?g|avif)/.test(url)&&!gamePieces.includes(new URL(url).pathname)),[],mode+' is drawn, so its phone fetches no scenery');
      assert.equal(await page.locator('link[data-controller-art]').count(),0,mode+' leaves the painted phone sheet alone');
    }else{
      assert.deepEqual([...plates],['/live-art/phone/'+mode+'.webp'],mode+' should load just its own compact scene');
      assert.equal(resources.has(metrics.mainSet),false,mode+' fetched the full TV background on a phone');
    }
    assert.ok(metrics.width<=391,mode+' phone has horizontal document overflow');
    if (phonesOnly) {
      for (const [width, height] of [[320,568], [844,390]]) {
        await page.setViewportSize({width, height});
        await page.waitForFunction(w => window.innerWidth === w, width);
        const layout = await page.evaluate(() => ({
          width: document.scrollingElement.scrollWidth,
          header: document.querySelector('.game.player-only .game-top').getBoundingClientRect().toJSON()
        }));
        assert.ok(layout.width <= width + 1, mode+' has horizontal overflow at '+width+'×'+height);
        assert.ok(layout.header.width > 0 && layout.header.right <= width + 1, mode+' header is clipped');
        if (width === 320 || ['bloodmoon','cards','rare','soclose'].includes(mode)) {
          await page.screenshot({path:`browser-screenshots/phone-${mode}-${width}x${height}.png`});
        }
      }
    }
    console.log('PASS: Phone '+mode+' · '+(phonesOnly ? '390×844, 320×568 and 844×390' : '390×844')+' · session, stage and asset loading');
  } finally {await context.close();}
}

async function stageFor(mode,width,height) {
  const format=isEstimateShow(mode)?'estimate':'choice';
  const category='mixed';
  const setup={mode,format,category,
    count:questionCounts(mode,format,category)[0],
    seconds:phonesOnly || ['quizrace','tracks','samepage','debate'].includes(mode) ? 0 : 20,
    ...(mode==='board'||mode==='tracks'||mode==='showdown'?{playStyle:'teams',teamCount:2}:{playStyle:'individual'}),
  };
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
  try {
    const created=await context.request.post(site+'/api/rooms',{data:setup});
    assert.equal(created.status(),201,mode+' setup returned '+await created.text());
    const {code,host:hostKey}=await created.json();
    const number=Math.max(3,minimumPlayers(mode));
    let phoneKey;
    for(let i=0;i<number;i++){
      const joined=await context.request.post(site+'/api/rooms/'+code+'/join',{data:{name:'Audience '+i}});
      assert.equal(joined.status(),201,mode+' player '+i+' could not join: '+await joined.text());
      if (i===1) phoneKey=(await joined.json()).key;
    }
    async function startGame() {
      const started = await context.request.post(site+'/api/rooms/'+code+'/advance', {
        headers:{'x-game-key':hostKey},data:{phase:'lobby',index:0,game:1}
      });
      assert.equal(started.status(), 204, mode+' could not start: '+await started.text());
    }
    if (phonesOnly) {
      await startGame();
      return await checkPhone(code, phoneKey, mode);
    }
    await context.addInitScript(({code,key})=>{
      sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:true}));
    },{code,key:hostKey});
    const page=await context.newPage();
    const javascriptErrors=[];
    const liveImages=new Set();
    page.on('pageerror',err=>javascriptErrors.push(err.message));
    page.on('response',response=>{
      const path=new URL(response.url()).pathname;
      if (path.startsWith('/live-art/') && path.endsWith('.webp') && response.ok()) liveImages.add(path);
    });
    await page.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
    await page.locator('.game.host-screen').waitFor({timeout:15000});
    assert.equal(liveImages.size,0,mode+' downloaded gameplay scenery in the lobby');
    await startGame();
    await page.waitForFunction(()=>document.querySelector('section.game')?.dataset.phase!=='lobby',undefined,{
      timeout:15000,
    });
    // The card tables paint the set on their physical table. Other stages
    // use the outer TV backdrop; the lobby should have loaded neither.
    const staged=onStage(mode);
    const tableSet=['relicriot','colourcircuit'].includes(mode) ? '/live-art/'+mode+'-set.webp' : null;
    await page.waitForFunction(({family,tableSet,staged})=>{
      const host=document.querySelector('.game.host-screen.immersive');
      const layer=host?.querySelector(tableSet ? '.ct-stage.ct-tv' : ':scope > .scene-backdrop');
      return layer && document.querySelector('link[data-live-art]')?.dataset.liveArt === family &&
        getComputedStyle(layer).backgroundImage.includes(tableSet ?? (staged ? 'conic-gradient' : '/live-art/'));
    },{family:artOf(mode),tableSet,staged},{timeout:15000});
    if(tableSet){
      const margin=page.locator('.game.host-screen.immersive > .scene-backdrop');
      assert.equal(await margin.evaluate(el=>getComputedStyle(el).backgroundImage),'none',
        mode+' must paint its table only once');
    }
    if (isEstimateShow(mode)) {
      const stake=await page.locator('.question-panel .round-value').innerText();
      assert.match(stake,mode==='soclose' ? /Closest four: 100, 75, 50, 25.*exact: 200/ : /avoiding the furthest guess/);
      assert.doesNotMatch(stake,/base points|for speed/,mode+' must show the rules that decide its round');
    }
    if (mode==='quizrace') {
      // A room update can replace the panel between locator resolution and evaluation.
      // Read the currently attached track in one browser task, before any animation waits.
      const opacity=await page.evaluate(()=>{
        const panel=document.querySelector('.race-broadcast');
        return panel && getComputedStyle(panel).opacity;
      });
      assert.equal(opacity,'1','The race track must be visible as soon as the show opens');
    }
    await page.evaluate(()=>document.fonts.ready);
    // Measure the settled layout: finite entrance animations move panels with transforms.
    await page.evaluate(()=>Promise.race([
      Promise.all(document.getAnimations().filter(a=>a.effect?.getComputedTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{}))),
      new Promise(resolve=>setTimeout(resolve,2500)),
    ]));
    const metrics=await page.evaluate(()=>{
      const root=document.querySelector('section.game');
      const panels=[...root.querySelectorAll('.game-panel')].map(panel=>{
        const rect=panel.getBoundingClientRect();
        return {width:Math.round(rect.width),height:Math.round(rect.height),
          left:Math.round(rect.left),right:Math.round(rect.right),
          bottom:Math.round(rect.bottom)};
      });
      return {
        phase:root.dataset.phase,
        scrollWidth:document.scrollingElement.scrollWidth,
        scrollHeight:document.scrollingElement.scrollHeight,
        gameBottom:Math.round(root.getBoundingClientRect().bottom),
        panels,
      };
    });
    const warning=[];
    if(metrics.scrollWidth>width+2)warning.push('horizontal document overflow');
    if(metrics.scrollHeight>height+2)warning.push('vertical document overflow');
    if(metrics.gameBottom>height+3)warning.push('game stage exceeds viewport');
    if(javascriptErrors.length)warning.push('JavaScript errors: '+javascriptErrors.join('; '));
    const file=`browser-screenshots/tv-${mode}-${width}x${height}.png`;
    await page.screenshot({path:file,fullPage:false});
    if(staged)assert.deepEqual([...liveImages].filter(path=>!gamePieces.includes(path)),[],mode+' plays on the drawn stage and fetches no painted set');
    else assert.ok(liveImages.size>0,mode+' needs a successful live-stage artwork request');
    if(tableSet)assert.ok(liveImages.has(tableSet),mode+' must fetch the set painted on its table');
    assert.deepEqual(javascriptErrors,[],mode+' host JavaScript errors');
    report.push({mode,width,height,...metrics,warning,file});
    console.log(`${warning.length?'REVIEW':'PASS'}: TV ${mode} ${width}x${height} · ${metrics.phase}${warning.length?' · '+warning.join(', '):''}`);
    if (width===1280) await checkPhone(code,phoneKey,mode);
  } finally {await context.close();}
}

try {
  for(const [width,height] of (phonesOnly ? [[1280,720]] : [[1280,720],[1920,1080]])) {
    for(const [mode] of modes) await stageFor(mode,width,height);
  }
} finally {
  if (!phonesOnly) await writeFile('browser-screenshots/tv-all-modes-audit.json',JSON.stringify(report,null,2));
  await browser.close();
}
if (phonesOnly) {
  console.log('PASS: '+modes.length+' playable phone controllers');
} else {
  const sketch=report.filter(x=>x.mode==='sketch');
  assert.equal(sketch.length,2,'Sketch Sprint must be captured at both TV resolutions');
  assert.ok(sketch.every(x=>!x.warning.length),'Sketch Sprint TV must fit 720p and 1080p: '+JSON.stringify(sketch));
  const samePage=report.filter(x=>x.mode==='samepage');
  assert.equal(samePage.length,2);
  assert.ok(samePage.every(x=>!x.warning.length),
    'New Same Page TV layout must fit 720p and 1080p without JS errors: '+JSON.stringify(samePage));

  const soClose=report.filter(x=>x.mode==='soclose');
  assert.equal(soClose.length,2,'So Close must be captured at both TV resolutions');
  assert.ok(soClose.every(x=>!x.warning.length),'So Close TV must fit 720p and 1080p: '+JSON.stringify(soClose));
}
