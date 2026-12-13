import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {chromium} from 'playwright';
const root=fileURLToPath(new URL('../public/', import.meta.url));
const screenshots=fileURLToPath(new URL('../browser-screenshots/', import.meta.url));
await mkdir(screenshots, {recursive:true});
let info={supportEmail:'support@example.test',privacyContactEmail:'privacy@example.test',operatorName:'Test operator',roomIdleMinutes:240,recoveryEnabled:true};
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain'};
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/api/public-info'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(info));return;}
 const route={'/privacy':'/privacy.html','/support':'/support.html','/terms':'/terms.html','/licences':'/licences.html','/':'/index.html'}[url.pathname]||url.pathname;
 try{const body=await readFile(path.join(root,route));res.setHeader('Content-Type',mime[path.extname(route)]||'application/octet-stream');res.end(body);}catch{res.statusCode=404;res.end('Not found');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const problems=[];
try {
 for(const [width,height,tv] of [[320,640,false],[390,844,false],[1280,720,true],[1920,1080,true]]) {
  const context=await browser.newContext({viewport:{width,height},...(tv?{userAgent:'Mozilla/5.0 (Linux; Android 9; AFT) JambaloopTV/1.4'}:{})});
  const page=await context.newPage();page.on('pageerror',error=>problems.push(error.message));
  // Terms and licences (13 December 2026) share the same reading layout; licences has no contact block.
  for(const route of ['/privacy','/terms','/licences','/support']) {
   await page.goto(base+route,{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);
   if(route!=='/licences'){
    assert.equal(await page.locator('[data-contact-address]').first().textContent(),route==='/privacy'?'privacy@example.test':'support@example.test');
    assert.equal(await page.locator('[data-contact-email]').first().isVisible(),!tv);
   }
   for(const other of ['/privacy','/terms','/licences'].filter(item=>item!==route))assert.ok(await page.locator(`.service-nav a[href="${other}"]`).isVisible(),`${route} header reaches ${other}`);
   const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
   assert.ok(layout.scroll<=layout.width+1,`${width} ${route} horizontal overflow ${JSON.stringify(layout)}`);
   if(width===390||width===1280)await page.screenshot({path:path.join(screenshots,`service-${route.slice(1)}-${width}.png`),fullPage:width===390});
  }
  if(tv){
   await page.keyboard.press('ArrowDown');
   assert.ok(await page.evaluate(()=>document.activeElement!==document.body),'Remote sets focus');
   await page.locator('.service-toc a[href="#fix-a-problem"]').focus();
   await page.keyboard.press('Enter');
   await page.waitForFunction(()=>document.activeElement.id==='fix-a-problem');
   const before=await page.evaluate(()=>scrollY);
   await page.keyboard.press('ArrowDown');
   assert.ok(await page.evaluate(()=>scrollY)>before,'Remote scrolls long information instead of skipping it');
   await page.keyboard.press('ArrowLeft');
   assert.ok(await page.evaluate(()=>Boolean(document.activeElement.closest('.service-toc'))),'Remote returns to sections');
   await page.locator('.service-toc a[href="#fix-a-problem"]').focus();
   await page.keyboard.press('Enter');
   await page.waitForFunction(()=>document.activeElement.id==='fix-a-problem');
   await page.keyboard.press('ArrowRight');
   assert.equal(await page.evaluate(()=>document.activeElement.tagName),'SUMMARY','Remote enters section controls');
   await page.keyboard.press('ArrowLeft');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'fix-a-problem','Remote returns to reading');
   // A second remote action can arrive before an anchor's queued animation frame.
   // Exercise that ordering deterministically: a delayed focus must not take the
   // highlight back after the user has already entered the section's controls.
   const rapidFocus=await page.evaluate(()=>{
    const frames=[];
    const requestFrame=window.requestAnimationFrame;
    window.requestAnimationFrame=callback=>{frames.push(callback);return frames.length;};
    try {
     const link=document.querySelector('.service-toc a[href="#fix-a-problem"]');
     link.focus();link.click();
     document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
     const beforeFrame=document.activeElement.tagName;
     for(const callback of frames.splice(0))callback(performance.now());
     return {beforeFrame,afterFrame:document.activeElement.tagName};
    } finally {window.requestAnimationFrame=requestFrame;}
   });
   assert.equal(rapidFocus.beforeFrame,'SUMMARY','A rapid remote press enters the section controls');
   assert.equal(rapidFocus.afterFrame,'SUMMARY','A pending section focus cannot override the next remote action');
   // The licences page is the longest: the remote can open a section, read down it and reach its links.
   await page.goto(base+'/licences',{waitUntil:'networkidle'});
   await page.locator('.service-toc a[href="#fonts"]').focus();
   await page.keyboard.press('Enter');
   await page.waitForFunction(()=>document.activeElement.id==='fonts');
   await page.keyboard.press('ArrowRight');
   assert.match(await page.evaluate(()=>document.activeElement.getAttribute('href')||''),/^\/fonts\/.+-OFL\.txt$/,'Remote reaches a typeface licence link');
   await page.goto(base+'/terms',{waitUntil:'networkidle'});
   await page.locator('.service-toc a[href="#hosts"]').focus();
   await page.keyboard.press('Enter');
   await page.waitForFunction(()=>document.activeElement.id==='hosts');
   await page.keyboard.press('ArrowLeft');
   assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('href')),'#hosts','Remote returns to the terms sections');
  }
  await context.close();
 }
 const page=await browser.newPage({viewport:{width:390,height:844}});page.on('pageerror',error=>problems.push(error.message));
 await page.goto(base+'/privacy',{waitUntil:'networkidle'});
 await page.evaluate(()=>{
  for(const store of [localStorage,sessionStorage])for(const key of ['quizmas-session','quiz-club-room-history','jambaloop-tv-app-room','jambaloop-room-keep','quiz-club-library','quiz-club-theme','unrelated-key'])store.setItem(key,'kept');
 });
 await page.locator('[data-forget-start]').click();await page.locator('[data-forget-cancel]').click();
 assert.equal(await page.evaluate(()=>localStorage.getItem('quizmas-session')),'kept');
 await page.locator('[data-forget-start]').click();await page.locator('[data-forget-accept]').click();
 const keys=await page.evaluate(()=>[localStorage,sessionStorage].map(store=>Object.keys(store)));
 for(const kept of keys){assert.ok(!kept.includes('quizmas-session'));assert.ok(!kept.includes('quiz-club-room-history'));assert.ok(!kept.includes('jambaloop-tv-app-room'));assert.ok(!kept.includes('jambaloop-room-keep'));assert.ok(kept.includes('quiz-club-library'));assert.ok(kept.includes('quiz-club-theme'));assert.ok(kept.includes('unrelated-key'));}
 assert.match(await page.locator('[data-forget-status]').textContent(),/have been forgotten/);
 info={supportEmail:null,privacyContactEmail:null,operatorName:null,roomIdleMinutes:240,recoveryEnabled:false};
 await page.goto(base+'/privacy',{waitUntil:'networkidle'});
 assert.ok(await page.locator('[data-contact-unavailable="privacy"]').isVisible());
 assert.ok(!await page.locator('[data-contact="privacy"]').isVisible());
 assert.match(await page.locator('[data-recovery-status]').textContent(),/not enabled/);
 await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError');}}));
 await page.reload({waitUntil:'networkidle'});
 await page.locator('[data-forget-start]').click();await page.locator('[data-forget-accept]').click();
 assert.match(await page.locator('[data-forget-status]').textContent(),/did not allow/);
 assert.deepEqual(problems,[]);
 console.log('PASS: 16 responsive phone/TV renders (privacy, help, terms, licences); native contact fallback; remote reading/navigation; confirmed/cancelled scoped room clearing; blocked-storage fallback; no JS errors.');
} finally {await browser.close();server.close();}
