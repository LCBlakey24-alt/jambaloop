import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32006';
const browser = await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors = [];
await mkdir('browser-screenshots',{recursive:true});
const jpeg = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAACAAIDAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAAB//EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAVAQEBAAAAAAAAAAAAAAAAAAAGCP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AFAwQU//2Q==';
const base = {mode:'classic',category:'mixed',format:'choice',count:5,seconds:0};

async function call(path, key, data, status = data === undefined ? 200 : 204) {
  const response = await fetch(site + '/api/rooms' + path, {method:data === undefined ? 'GET' : 'POST',
    headers:{'content-type':'application/json',...(key ? {'x-game-key':key} : {})},body:JSON.stringify(data)});
  assert.equal(response.status,status,`${path}: ${await response.clone().text()}`);
  return status === 204 ? undefined : response.json();
}

async function member(session, {width=390,height=844,tv=false,url='/'}={}) {
  const context = await browser.newContext({viewport:{width,height},...(tv ? {userAgent:'Mozilla/5.0 (Linux; Android 9; AFT) AppleWebKit/537.36 Chrome/120 Safari/537.36 JambaloopTV/1.4'} : {isMobile:true,hasTouch:true})});
  if (session) await context.addInitScript(value => sessionStorage.setItem('quizmas-session',JSON.stringify(value)),session);
  const page = await context.newPage();
  page.on('pageerror',error => errors.push(error.message));
  await page.goto(site + url,{waitUntil:'domcontentloaded'});
  return page;
}

async function dialogFits(page, selector) {
  const fit = await page.locator(selector).evaluate(node => {
    const rect=node.getBoundingClientRect();
    return {left:rect.left,top:rect.top,right:rect.right,bottom:rect.bottom,width:innerWidth,height:innerHeight,scroll:node.scrollWidth,client:node.clientWidth};
  });
  assert.ok(fit.left>=-1 && fit.top>=-1 && fit.right<=fit.width+1 && fit.bottom<=fit.height+1,JSON.stringify(fit));
  assert.ok(fit.scroll<=fit.client+1,'Dialog must not overflow horizontally: '+JSON.stringify(fit));
}

try {
  const created = await call('',undefined,{...base,picker:true},201);
  const path = '/' + created.code;
  const state = () => call(path,created.host);
  const people = [];
  for (const name of ['Alex','Blair','Casey']) people.push(await call(path+'/join',undefined,{name,...(name==='Blair' ? {avatar:'data:image/jpeg;base64,'+jpeg} : {})},201));
  const tv = await member({code:created.code,key:created.host,host:true},{width:1280,height:720,tv:true});
  const phone = await member({code:created.code,key:people[2].key,host:false},{width:320,height:568});
  await tv.locator('[data-action="room-safety"]').waitFor();
  await phone.locator('[data-action="room-safety"]').waitFor();
  const blair = (await state()).players.find(player => player.name==='Blair');
  await tv.waitForFunction(()=>Boolean(document.querySelector('#app img.player-avatar[src^="blob:"]')));
  await tv.locator('[data-action="room-safety"]').focus();
  await tv.keyboard.press('Enter');
  await tv.locator('.safety-review').waitFor();
  assert.equal(await tv.locator('[data-report-id]').count(),0,'The manager panel begins without reports');
  await phone.locator('[data-action="room-safety"]').click();
  await phone.locator('.safety-report-form').waitFor();
  await phone.locator('.safety-report-form [name=target]').selectOption('player:'+blair.id);
  await phone.locator('.safety-report-form [name=reason]').selectOption('image');
  await phone.locator('.safety-report-form button[type=submit]').click();
  await phone.waitForFunction(()=>document.querySelector('.safety-message')?.textContent.includes('Reported to'));
  assert.equal(await phone.locator('.safety-review').count(),0,'Ordinary reporters cannot see controller reports');
  await dialogFits(phone,'.room-safety-panel');
  await phone.screenshot({path:'browser-screenshots/appstore-report-phone-320.png'});

  assert.equal(await tv.locator('[data-safety-action="remove-photo"]').count(),0,'The open panel can refresh a report that arrives later');
  await tv.locator('[data-safety-refresh]').focus();
  await tv.keyboard.press('Enter');
  await tv.locator('[data-safety-action="remove-photo"]').waitFor();
  await tv.waitForFunction(()=>document.activeElement?.matches('[data-safety-refresh]:enabled'));
  assert.match(await tv.locator('[data-report-context]').textContent(),/Game 1 · round 1/);
  await dialogFits(tv,'.room-safety-panel');
  await tv.screenshot({path:'browser-screenshots/appstore-room-safety-tv.png'});
  await tv.locator('[data-safety-action="remove-photo"]').click();
  await tv.waitForFunction(()=>document.querySelector('.safety-message')?.textContent.includes('photo was removed'));
  await tv.waitForFunction(()=>!document.querySelector('#app img.player-avatar[src^="blob:"]'));
  const image = await fetch(site+blair.avatar,{headers:{'x-game-key':people[2].key}});
  assert.equal(image.status,404,'Removed photo cannot be retrieved');
  assert.equal((await state()).players.find(player=>player.id===blair.id).avatar,undefined);
  console.log('PASS: a phone reports privately while the TV panel is open; Refresh preserves remote focus and the TV removes the actual image and already-rendered face');

  await tv.locator('.safety-report-form [name=target]').selectOption('room');
  await tv.locator('.safety-report-form button[type=submit]').click();
  await tv.locator('[data-safety-action="clear-game"]').waitFor();
  const game = (await state()).game;
  const reportToClear = (await call(path+'/content-safety',created.host)).contentSafety.reports[0].id;
  const clearButton = tv.locator(`[data-report-id="${reportToClear}"] [data-safety-action="clear-game"]`);
  // Leave a second report unresolved so its original game/round remains clear
  // after another controller action has moved the room to a new game.
  await call(path+'/content-report',people[2].key,{game,target:'room',reason:'personal-info'},201);
  await clearButton.click();
  await tv.locator('.safety-confirmation [data-safety-cancel]').click();
  assert.equal((await state()).game,game,'Cancelling does not erase the game');
  await clearButton.click();
  await tv.keyboard.press('ArrowRight');
  assert.equal(await tv.evaluate(()=>document.activeElement?.textContent),'Clear current game and reset','D-pad stays within the top confirmation dialog');
  await tv.keyboard.press('Enter');
  await tv.waitForFunction(()=>document.querySelector('.safety-message')?.textContent.includes('back in a family lobby'));
  const cleared = await state();
  assert.equal(cleared.game,game+1);
  assert.equal(cleared.phase,'lobby');
  assert.equal(cleared.players.length,3);
  assert.equal(cleared.night.queue.length,0);
  assert.equal(cleared.contentSafety.adultConfirmed,false);
  const priorContext = await tv.locator('[data-report-context]').textContent();
  assert.ok(priorContext.includes(`Game ${game} · round 1`) && priorContext.includes(`current game: ${cleared.game}`),priorContext);
  await tv.locator('[data-safety-action="clear-game"]').click();
  assert.match(await tv.locator('.safety-confirmation .safety-content > p').textContent(),new RegExp(`ends current game ${cleared.game}`));
  await tv.locator('.safety-confirmation [data-safety-cancel]').click();
  assert.equal((await state()).game,cleared.game,'Reviewing an older report does not reset the current game without confirmation');
  await tv.locator('.room-safety-panel .safety-close').click();
  await phone.locator('.room-safety-panel .safety-close').click();
  console.log('PASS: reset is explicitly confirmed, keeps other players and returns the shared room to family play; older reports keep their context and identify the current reset target');

  await call(path+'/after-hours',created.host,{game:cleared.game,on:true,adultConfirmed:true});
  const entrant = await member(undefined,{url:'/?join='+created.code});
  await entrant.locator('#join-form').waitFor();
  await entrant.locator('#join-form [name=name]').fill('Dana');
  await entrant.locator('#join-form button[type=submit]').click();
  await entrant.locator('.safety-confirmation').waitFor();
  await dialogFits(entrant,'.safety-confirmation');
  await entrant.screenshot({path:'browser-screenshots/appstore-adult-declaration-phone.png'});
  await entrant.locator('.safety-confirmation [data-safety-cancel]').click();
  assert.equal((await state()).players.length,3,'Declining never adds the entrant');
  await entrant.locator('#join-form button[type=submit]').click();
  await entrant.locator('.safety-confirmation input[type=checkbox]').check();
  await entrant.locator('.safety-confirmation button[type=submit]').click();
  await entrant.locator('[data-action="room-safety"]').waitFor();
  assert.equal((await state()).players.length,4);
  console.log('PASS: joining an adult room requires an explicit declaration and cancellation leaves it unchanged');

  let now = await state();
  await call(path+'/configure',created.host,{...base,seconds:30,game:now.game,lobbyVersion:now.lobbyVersion});
  now = await state();
  await call(path+'/advance',created.host,{game:now.game,index:now.index,phase:now.phase,lobbyVersion:now.lobbyVersion});
  await tv.locator('[data-action="clock"]').first().waitFor();
  const mediaKey = () => tv.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{key:'MediaPlayPause',bubbles:true,cancelable:true})));
  await mediaKey();
  await tv.waitForFunction(()=>document.querySelector('.game')?.dataset.paused==='true');
  assert.ok((await state()).pausedAt);
  await mediaKey();
  await tv.waitForFunction(()=>document.querySelector('.game')?.dataset.paused==='false');
  assert.ok(!(await state()).pausedAt);
  console.log('PASS: the TV Play/Pause key uses the existing shared timer controls');

  const race = await call('',undefined,{...base,marblePreview:true},201);
  await call('/'+race.code+'/join',undefined,{name:'Race Player'},201);
  const marble = await member({code:race.code,key:race.host,host:true},{width:1280,height:720,tv:true,url:'/marble-preview/room.html'});
  await marble.locator('#room-safety').waitFor({state:'visible'});
  await marble.locator('#room-safety').click();
  await marble.locator('.safety-report-form').waitFor();
  await marble.locator('.safety-report-form button[type=submit]').click();
  await marble.locator('[data-safety-action="clear-game"]').waitFor();
  await marble.screenshot({path:'browser-screenshots/appstore-marble-safety-tv.png'});
  await marble.locator('[data-safety-action="clear-game"]').click();
  await marble.locator('.safety-confirmation button[type=submit]').click();
  await marble.waitForURL(site+'/');
  await marble.locator('[data-action="room-safety"]').waitFor();
  assert.equal((await call('/'+race.code,race.host)).phase,'lobby');
  console.log('PASS: reporting/removal also works during Marble Race and returns to the main family lobby');
  assert.deepEqual(errors,[],'No uncaught browser errors');
} finally { await browser.close(); }
