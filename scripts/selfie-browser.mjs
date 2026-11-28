// A selfie on the TV is sharp and never squashed: a phone joins with a portrait photo through the real
// selfie buttons (Take a selfie and Choose photo), and the TV (a 1080p screen, so the 1280 layout at 1.5x) shows a 320 px square, drawn with
// object-fit: cover and never blown up beyond its own pixels in the lobby. (Owner report, 28 November 2026:
// selfies stretched on the TV and became pixelated; they used to be 96 px.)
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
try{
  // A synthetic 1080x1440 portrait "photo" with fine detail, made in the browser (no real face is stored).
  const maker=await browser.newPage();
  const photo=Buffer.from(await maker.evaluate(()=>{const c=document.createElement('canvas');c.width=1080;c.height=1440;const g=c.getContext('2d');
    for(let y=0;y<1440;y+=12)for(let x=0;x<1080;x+=12){g.fillStyle=`hsl(${(x+y)%360} 70% ${((x*y)%50)+25}%)`;g.fillRect(x,y,12,12);}
    g.fillStyle='#fff';g.beginPath();g.arc(540,720,300,0,7);g.fill();return c.toDataURL('image/jpeg',.9).split(',')[1];}),'base64');
  await maker.close();
  const {code,host}=await (await fetch(site+'/api/rooms',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({mode:'classic',category:'mixed',count:5,seconds:20,format:'choice'})})).json();
  const tvContext=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1.5});
  await tvContext.addInitScript(({code,key})=>{sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:true}));sessionStorage.setItem('jambaloop-welcomed',code);},{code,key:host});
  const tv=await tvContext.newPage(); tv.on('pageerror',e=>errors.push('tv: '+e.message));
  await tv.goto(site+'/?tv');
  const phone=await (await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})).newPage();
  phone.on('pageerror',e=>errors.push('phone: '+e.message));
  await phone.goto(site+'/?join='+code);
  await phone.locator('#join-form').waitFor();
  await phone.locator('#join-form input[name="name"]').fill('Ada');
  // "Take a selfie" (the camera input) and "Choose photo" share one path: check both, and that only the real
  // photo is offered (there is no cartoon version).
  const takeSelfie=phone.locator('#join-form input[data-selfie][capture="user"]');
  assert.equal(await takeSelfie.count(),1,'there is a Take a selfie button');
  await phone.locator('#join-form input[data-selfie]:not([capture])').setInputFiles({name:'photo.jpg',mimeType:'image/jpeg',buffer:photo});
  await phone.waitForFunction(()=>document.querySelector('#selfie-preview')?.src.startsWith('data:image/jpeg'));
  const chosen=await phone.evaluate(async()=>{const i=new Image();i.src=document.querySelector('#selfie-preview').src;await i.decode();return [i.naturalWidth,i.naturalHeight];});
  assert.deepEqual(chosen,[320,320],'a chosen photo becomes a 320 px square');
  await phone.locator('[data-action="clear-selfie"]').click();
  await takeSelfie.setInputFiles({name:'selfie.jpg',mimeType:'image/jpeg',buffer:photo});
  await phone.waitForFunction(()=>document.querySelector('#selfie-preview')?.src.startsWith('data:image/jpeg'));
  const sent=await phone.evaluate(async()=>{const i=new Image();i.src=document.querySelector('#selfie-preview').src;await i.decode();return {w:i.naturalWidth,h:i.naturalHeight,length:i.src.length};});
  assert.deepEqual([sent.w,sent.h],[320,320],'a selfie taken with the camera becomes a 320 px square too');
  assert.equal(await phone.locator('[data-action="cartoon-selfie"], button:has-text("cartoon")').count(),0,'no cartoon option');
  await phone.locator('#join-form button[type="submit"]').first().click();
  await phone.locator('.game.player-only').first().waitFor({timeout:15000});
  const tile=tv.locator('img.player-avatar').first();
  await tile.waitFor({timeout:15000});
  const shown=await tile.evaluate(img=>{const r=img.getBoundingClientRect();return {natural:[img.naturalWidth,img.naturalHeight],fit:getComputedStyle(img).objectFit,
    width:r.width,height:r.height,magnify:Math.max(r.width,r.height)*devicePixelRatio/img.naturalWidth};});
  assert.deepEqual(shown.natural,[320,320],'the TV receives the sharp picture');
  assert.equal(shown.fit,'cover','the TV fills the tile without squashing the photo');
  assert.ok(shown.magnify<=1,`the lobby never blows the picture up beyond its own pixels (${shown.magnify.toFixed(2)}x)`);
  await tv.screenshot({path:'browser-screenshots/selfie-tv-lobby.png'});
  // Every photo face the TV draws keeps the square photo's shape: cover or contain, never fill.
  const squashed=await tv.evaluate(()=>[...document.querySelectorAll('img.player-avatar')].filter(i=>!['cover','contain'].includes(getComputedStyle(i).objectFit)).length);
  assert.equal(squashed,0,'no photo face is stretched to its box');
  assert.deepEqual(errors,[],'no page errors');
  console.log(`PASS: a selfie reaches the TV as a sharp ${sent.w}px square (${Math.round(sent.length/1024)} KB), shown with cover at ${shown.magnify.toFixed(2)}x`);
}finally{await browser.close();}
