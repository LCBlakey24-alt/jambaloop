// Real later-phase controllers: reload the TV and freeze an offline phone while
// the room moves on. This simulates suspension; physical phone sleep still needs
// a device playtest. Each edition keeps its ordinary server-side age gate.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {partySettings} from '../public/game-night.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const out = 'browser-screenshots/party-reconnect';
await mkdir(out, {recursive:true});
const browser = await chromium.launch({headless:true,
  executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
const errors = [];
async function api(path, key, body, expected = body === undefined ? 200 : 204) {
  const response = await fetch(site + '/api/rooms' + path, {
    method:body === undefined ? 'GET' : 'POST',
    headers:{'content-type':'application/json', ...(key ? {'x-game-key':key} : {})},
    ...(body === undefined ? {} : {body:JSON.stringify(body)}), signal:AbortSignal.timeout(10000),
  });
  assert.equal(response.status, expected, path + ': ' + await response.clone().text());
  return response.status === 204 ? undefined : response.json();
}
async function phase(page, value) {
  await page.locator('.game[data-phase="' + value + '"]').waitFor({timeout:15000});
}
async function settled(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(350);
}
async function fit(page, label, host) {
  await settled(page);
  const report = await page.evaluate(isHost => {
    const root = document.scrollingElement;
    const shown = element => {
      const r = element.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && !element.closest('[hidden],[aria-hidden="true"]');
    };
    const clipped = [...document.querySelectorAll('.game-panel h1, .debate-side, .fork-card-pick, .fork-slot.filled')]
      .filter(shown).filter(element => {
        const r = element.getBoundingClientRect(), style = getComputedStyle(element);
        return r.left < -1 || r.right > innerWidth + 1 ||
          isHost && (r.top < -1 || r.bottom > innerHeight + 1) ||
          ['hidden','clip'].includes(style.overflowY) && element.scrollHeight > element.clientHeight + 2;
      }).map(element => element.textContent.trim());
    return {sideways:root.scrollWidth > innerWidth + 1, clipped};
  }, host);
  assert.deepEqual(report, {sideways:false, clipped:[]}, label);
  await page.screenshot({path:out + '/' + label + '.png'});
}
async function reachable(button) {
  await button.scrollIntoViewIfNeeded();
  assert.ok(await button.evaluate(element => {
    const r = element.getBoundingClientRect();
    return r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1 &&
      element.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  }), 'the complete control is reachable and uncovered');
}
async function openScreen(code, key, host, viewport) {
  const context = await browser.newContext({viewport, isMobile:!host, hasTouch:!host, reducedMotion:'reduce'});
  await context.addInitScript(({code,key,host}) => {
    if (!sessionStorage.getItem('quizmas-session')) sessionStorage.setItem('quizmas-session', JSON.stringify({code,key,host}));
    sessionStorage.setItem('jambaloop-welcomed', code);
    if (host) localStorage.setItem('jambaloop-screen', 'tv');
  }, {code,key,host});
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(site + (host ? '/?tv' : '/'));
  await phase(page, 'lobby');
  return {page,context,key};
}
async function suspend(phone) {
  const cdp = await phone.context.newCDPSession(phone.page);
  await phone.context.setOffline(true);
  await cdp.send('Page.setWebLifecycleState', {state:'frozen'});
  return async expectedPhase => {
    const wakeAt = Date.now();
    // Chromium can keep a streaming socket alive during emulated offline mode.
    // Require a new authenticated update after wake, whether from the stream
    // or the app's immediate room refresh, instead of demanding a new socket.
    const updated = phone.page.waitForResponse(response => /\/api\/rooms\/\d+(?:\/live)?$/.test(response.url()) &&
      response.status() === 200 && response.request().headers()['x-game-key'] === phone.key &&
      response.request().timing().startTime >= wakeAt,
    {timeout:15000});
    await cdp.send('Page.setWebLifecycleState', {state:'active'});
    await phone.context.setOffline(false);
    await updated;
    await phase(phone.page, expectedPhase);
    assert.equal(await phone.page.locator('#join-form').isVisible(), false, 'waking does not ask the player to join again');
    const session = await phone.page.evaluate(() => JSON.parse(sessionStorage.getItem('quizmas-session')));
    assert.equal(session.key, phone.key, 'the original phone seat survives suspension');
    await cdp.detach();
  };
}
async function room(mode, afterDark) {
  const edition = afterDark ? 'after-hours' : 'family';
  const {code,host} = await api('', undefined, {...partySettings(mode, 'club'),
    ...(afterDark ? {afterDark:true,adultConfirmed:true} : {})}, 201);
  const path = '/' + code;
  const tv = await openScreen(code, host, true, {width:1280,height:720});
  const phones = [];
  for (const [index,name] of ['Ada','Bo','Cy','Di'].entries()) {
    const {key} = await api(path + '/join', undefined, {name, ...(afterDark ? {adultConfirmed:true} : {})}, 201);
    phones.push({...await openScreen(code,key,false,index % 2 ? {width:568,height:320} : {width:320,height:568}),name});
  }
  const state = (key = host) => api(path,key);
  const advance = async () => {
    const s = await state();
    await api(path + '/advance',host,{game:s.game,index:s.index,phase:s.phase,lobbyVersion:s.lobbyVersion});
  };
  const party = async (phone, action) => {
    const s = await state(phone.key);
    await api(path + '/party',phone.key,{game:s.game,index:s.index,...action});
  };
  const tvFit = async label => {
    for (const viewport of [{width:1280,height:720},{width:1920,height:1080}]) {
      await tv.page.setViewportSize(viewport);
      await fit(tv.page, mode + '-' + edition + '-' + label + '-tv' + viewport.width, true);
    }
    await tv.page.setViewportSize({width:1280,height:720});
  };
  return {code,path,host,tv,phones,state,advance,party,tvFit,edition,
    close:() => Promise.all([tv,...phones].map(screen => screen.context.close()))};
}

async function debate(afterDark) {
  const r = await room('debate',afterDark);
  try {
    await r.advance();
    await phase(r.tv.page,'debate-first');
    await r.tvFit('pitch');
    await r.advance(); await r.advance();
    await phase(r.tv.page,'debate-vote');
    const s = await r.state();
    const audience = r.phones.filter(phone => !s.party.speakers.includes(phone.name));
    for (const phone of audience) {
      await phase(phone.page,'debate-vote');
      for (const button of await phone.page.locator('[data-action="debate-vote"]').all()) await reachable(button);
      await fit(phone.page,'debate-' + r.edition + '-ballot-' + phone.page.viewportSize().width,false);
    }
    await audience[0].page.locator('[data-action="debate-vote"][data-option="0"]').tap();
    await audience[0].page.getByText('Vote locked',{exact:true}).waitFor();
    assert.equal((await r.state()).party.voted,1);
    assert.equal((await r.state()).party.counts,undefined,'individual ballot choices stay private');
    const wake = await suspend(audience[0]);
    await r.tv.page.reload();
    await phase(r.tv.page,'debate-vote');
    assert.equal((await r.state()).party.voted,1,'TV refresh retains the first private vote');
    await audience[1].page.locator('[data-action="debate-vote"][data-option="1"]').tap();
    await phase(r.tv.page,'debate-reveal');
    const result = await r.state();
    assert.deepEqual(result.party.counts,[1,1]);
    assert.ok(result.players.every(player => player.score === 0),'a tied debate awards zero points');
    await r.tvFit('tied-reveal');
    await r.advance();
    await wake('debate-first');
    assert.equal((await r.state(audience[0].key)).index,1);
    assert.equal(await audience[0].page.locator('[data-action="debate-vote"]').count(),0,'old ballot controls do not survive waking into a new debate');
    await fit(audience[0].page,'debate-' + r.edition + '-woken',false);
    console.log('PASS: Floor Time ' + r.edition + ' keeps a private ballot across TV refresh, scores a tie fairly and wakes the phone into the next debate.');
  } finally {await r.close();}
}

async function fork(afterDark) {
  const r = await room('tracks',afterDark);
  try {
    await r.advance();
    await phase(r.tv.page,'party-teams');
    await r.tvFit('teams');
    await r.advance();
    await phase(r.tv.page,'party-build');
    const seats = await Promise.all(r.phones.map(async phone => ({...phone,state:await r.state(phone.key)})));
    const driver = seats.find(phone => phone.state.party.driverTurn);
    const pickers = seats.filter(phone => !phone.state.party.driverTurn);
    for (const phone of pickers) {
      await phase(phone.page,'party-build');
      for (const button of await phone.page.locator('[data-action="fork-card"]').all()) await reachable(button);
      await fit(phone.page,'tracks-' + r.edition + '-hand-' + phone.page.viewportSize().width,false);
    }
    await r.tvFit('build');
    await pickers[0].page.locator('[data-action="fork-card"]').first().tap();
    await pickers[0].page.locator('.fork-locked').waitFor();
    const wake = await suspend(pickers[0]);
    await r.tv.page.reload();
    await phase(r.tv.page,'party-build');
    assert.equal((await r.state(pickers[0].key)).party.voted,true,'TV refresh retains the vote');
    assert.equal((await r.state()).party.hand,undefined,'the neutral TV has no hand');
    assert.equal((await r.state(driver.key)).party.hand,undefined,'the driver has no team hand');
    for (const phone of pickers.slice(1)) await r.party(phone,{action:'card',step:0,option:0});
    await phase(r.tv.page,'party-placed');
    for (const track of ['A','B']) await r.advance(); // one prompt at a time
    await wake('party-build');
    assert.equal((await r.state(pickers[0].key)).party.step,1);
    await pickers[0].page.locator('[data-action="fork-card"][data-fork-step="1"]').first().waitFor();
    assert.equal(await pickers[0].page.locator('[data-action="fork-card"][data-fork-step="0"]').count(),0);
    for (let step = 1; step < 3; step++) {
      for (const phone of pickers) await r.party(phone,{action:'card',step,option:0});
      await phase(r.tv.page,'party-placed');
      for (const track of ['A','B']) await r.advance();
    }
    await phase(driver.page,'party-judge');
    const lever = driver.page.locator('[data-action="fork-judge"]').first();
    await reachable(lever);
    await lever.tap();
    await phase(r.tv.page,'party-reveal');
    const result = await r.state();
    const scores = result.players.map(({id,score}) => ({id,score}));
    assert.ok(scores.some(player => player.score === 100),'the spared team earns its points');
    await r.tv.page.reload();
    await phase(r.tv.page,'party-reveal');
    assert.deepEqual((await r.state()).players.map(({id,score}) => ({id,score})),scores,'refresh does not award the round twice');
    await r.tvFit('result');
    await r.advance();
    await phase(pickers[0].page,'party-teams');
    assert.equal((await r.state()).index,1);
    console.log('PASS: Fork ' + r.edition + ' keeps a vote across TV refresh, wakes into sabotage, preserves private hands and continues after scoring once.');
  } finally {await r.close();}
}

try {
  for (const afterDark of [false,true]) {await debate(afterDark); await fork(afterDark);}
  assert.deepEqual(errors,[],'no browser errors during later-phase reconnect checks');
} finally {await browser.close();}
