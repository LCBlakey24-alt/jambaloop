// Exercise the real TV-held sealed handover with Bank's private future deck.
// Starts its own two successive servers; no test-only gameplay endpoint.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {setTimeout as pause} from 'node:timers/promises';
import {chromium} from 'playwright';
import {openKept, sealingKey} from '../room-handover.js';

const port = Number(process.env.BANK_RESTORE_PORT) || 32142;
const site = 'http://127.0.0.1:' + port;
const testSeal = 'bank-browser-test-seal-not-a-production-secret';
const env = {...process.env, PORT:String(port), PUBLIC_URL:'', ROOM_SEAL_KEY:testSeal};
const errors = [];
let server, browser;

async function startServer(build) {
  const child = spawn(process.execPath, ['server.js'], {
    cwd:new URL('..', import.meta.url).pathname,
    env:{...env, RENDER_GIT_COMMIT:build}, stdio:['ignore','pipe','inherit'],
  });
  const [output] = await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(([status]) => {throw Error('Bank restore server exited with ' + status);}),
  ]);
  assert.match(String(output), /http:\/\/localhost:/);
  child.stdout.resume();
  return child;
}
async function stopServer() {
  if (server && server.exitCode === null) {server.kill('SIGTERM'); await once(server, 'exit');}
}
async function api(path, key, body, expected = 200) {
  const response = await fetch(site + '/api/rooms' + path, {
    method:body === undefined ? 'GET' : 'POST',
    headers:{'content-type':'application/json', ...(key ? {'x-game-key':key} : {})},
    ...(body === undefined ? {} : {body:JSON.stringify(body)}), signal:AbortSignal.timeout(10000),
  });
  assert.equal(response.status, expected, path + ' returned ' + response.status);
  return expected === 204 ? undefined : response.json();
}
async function waitUntil(read, accepts, message, timeout = 30000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    const value = await read();
    if (accepts(value)) return value;
    await pause(150);
  }
  throw Error(message);
}

try {
  await mkdir('browser-screenshots', {recursive:true});
  server = await startServer('bank11111111');
  browser = await chromium.launch({headless:true,
    executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
    args:['--no-sandbox','--disable-dev-shm-usage'],
  });
  const {code, host} = await api('', null, {mode:'bank', category:'mixed', format:'choice',
    count:1, seconds:0, playStyle:'individual', bankTarget:20, bankJokerCount:2}, 201);
  const roomPath = '/' + code;
  const state = key => api(roomPath, key);
  const tvContext = await browser.newContext({viewport:{width:1280,height:720}, reducedMotion:'reduce'});
  await tvContext.addInitScript(({code,key}) => {
    if (!sessionStorage.getItem('quizmas-session')) sessionStorage.setItem('quizmas-session', JSON.stringify({code,key,host:true}));
    sessionStorage.setItem('jambaloop-welcomed', code);
  }, {code,key:host});
  const tv = await tvContext.newPage();
  tv.on('pageerror', error => errors.push('TV: ' + error.message));
  await tv.goto(site + '/?tv');
  const phones = [];
  for (const name of ['Ada Bank', 'Sam Bank']) {
    const context = await browser.newContext({viewport:{width:390,height:844}, isMobile:true, hasTouch:true, reducedMotion:'reduce'});
    const phone = await context.newPage();
    phone.on('pageerror', error => errors.push('Phone: ' + error.message));
    await phone.goto(site + '/?join=' + code);
    await phone.locator('#join-form input[name="name"]').fill(name);
    await phone.locator('#join-form button[type="submit"]').first().tap();
    await phone.locator('.game.player-only').first().waitFor();
    const session = await phone.evaluate(() => JSON.parse(sessionStorage.getItem('quizmas-session')));
    phones.push({page:phone,key:session.key,id:(await state(session.key)).player.id});
  }
  const lobby = await waitUntil(() => state(host), s => s.connected === 2, 'Phones did not connect');
  await api(roomPath + '/advance', host, {game:lobby.game,phase:lobby.phase,index:lobby.index,lobbyVersion:lobby.lobbyVersion}, 204);
  let sequence = 0, lastCommand, lastActor;
  const move = (key, s, type, direction) => {
    lastActor = key;
    lastCommand = {game:s.game, gameId:s.bank.gameId, turnId:s.bank.turnId, revision:s.bank.revision,
      actionId:'restore-' + (++sequence), type, ...(direction ? {direction} : {})};
    return api(roomPath + '/bank', key, lastCommand, 204);
  };

  // Obtain an actual earned run using ordinary public decisions. The bound is
  // generous enough for shuffled cards; no future card is consulted here.
  let before;
  for (let attempt = 0; attempt < 80; attempt++) {
    const current = await state(host);
    if (current.phase === 'bank-turn' && current.bank.run > 0) {before = current; break;}
    if (current.phase === 'bank-result') {
      await api(roomPath + '/advance', host, {game:current.game,phase:current.phase,index:current.index}, 204);
      continue;
    }
    const active = phones.find(phone => phone.id === current.bank.currentPlayerId);
    assert.ok(active);
    if (current.bank.currentCard.suit === 'joker') await move(active.key, current, 'replace');
    else await move(active.key, current, 'predict', current.bank.currentCard.rank < 7 ? 'higher' : 'lower');
  }
  assert.ok(before, 'An ordinary run was not reached within the shuffled-match bound');
  const active = phones.find(phone => phone.id === before.bank.currentPlayerId);
  // A keep has its own revision after private-only changes. Decode this test
  // fixture outside the browser and wait for the actual Bank turn and draw.
  const held = await waitUntil(async () => {
    const copy = await tv.evaluate(() => JSON.parse(sessionStorage.getItem('jambaloop-room-keep') ?? 'null'));
    if (!copy?.room) return undefined;
    const saved = openKept(sealingKey(testSeal), copy.room, copy.faces).room;
    return saved.revision >= before.revision && saved.bank.gameId === before.bank.gameId &&
      saved.bank.turnId === before.bank.turnId && saved.bank.revision === before.bank.revision &&
      saved.bank.run === before.bank.run ? copy : undefined;
  }, Boolean, 'The TV did not keep the actual earned Bank run', 15000);
  // Test-process inspection under its own test-only sealing key proves the
  // private draw survived. The browser never receives this decrypted object.
  const privateBefore = openKept(sealingKey(testSeal), held.room, held.faces).room.bank;
  assert.equal(privateBefore.run, before.bank.run);
  const expectedNextCard = privateBefore.deck[privateBefore.cursor].id;
  for (const phone of phones) assert.equal(await phone.page.evaluate(() => sessionStorage.getItem('jambaloop-room-keep')), null);
  for (const key of [host, ...phones.map(phone => phone.key)]) {
    const publicBank = (await state(key)).bank;
    for (const field of ['deck','cursor','receipts']) assert.equal(publicBank[field], undefined, field + ' must remain private');
  }

  await stopServer();
  const replacementBuild = 'bank22222222';
  // The changed build reloads each page. A restore can reach the server while
  // that reload cancels its 201 response, so observe the replacement room and
  // each original authenticated live stream instead of that one response.
  const reconnected = [{page:tv,key:host,label:'TV'}, ...phones.map((phone,index) => ({...phone,label:'Phone ' + (index + 1)}))]
    .map(({page,key,label}) => ({label, connected:page.waitForResponse(response =>
      response.url() === site + '/api/rooms' + roomPath + '/live' && response.status() === 200 &&
      response.headers()['content-type']?.startsWith('application/x-ndjson') &&
      response.headers()['x-jambaloop-build'] === replacementBuild &&
      response.request().headers()['x-game-key'] === key,
    {timeout:30000}).then(() => true, () => false)}));
  server = await startServer(replacementBuild);
  const after = await waitUntil(async () => {
    const response = await fetch(site + '/api/rooms' + roomPath, {headers:{'x-game-key':host}});
    assert.equal(response.headers.get('x-jambaloop-build'), replacementBuild);
    const body = await response.json();
    if (response.status === 200) return body;
    assert.equal(response.status, 503);
    assert.equal(body.restoring, true);
    return null;
  }, s => s?.connected === 2 && s?.phase === 'bank-turn', 'Bank did not restore both phone connections');
  // Restored seats have a reconnect grace period; connected === 2 alone does
  // not prove either phone has reopened its stream on the replacement server.
  for (const connection of reconnected) assert.ok(await connection.connected,
    connection.label + ' did not reopen its authenticated live stream on the replacement server');
  for (const field of ['gameId','turnId','revision','currentPlayerId','bank','run','combined']) {
    assert.equal(after.bank[field], before.bank[field], 'Bank retained ' + field);
  }
  assert.deepEqual(after.bank.currentCard, before.bank.currentCard);
  assert.equal(after.game, before.game);
  await api(roomPath + '/bank', lastActor, lastCommand, 204);
  const retried = await state(host);
  assert.equal(retried.bank.revision, before.bank.revision, 'The restored receipt prevents a duplicate draw');
  assert.deepEqual(retried.bank.currentCard, before.bank.currentCard);
  for (const phone of phones) {
    await phone.page.locator('.game.player-only[data-phase="bank-turn"]').waitFor();
    assert.equal(await phone.page.locator('#join-form').isVisible(), false);
    const resumedSeat = await phone.page.evaluate(() => JSON.parse(sessionStorage.getItem('quizmas-session')));
    assert.equal(resumedSeat.key, phone.key);
    assert.equal(resumedSeat.code, code);
  }
  await tv.locator('.game.host-screen[data-phase="bank-turn"]').waitFor();
  // The next normal action draws the exact next private card from the saved
  // deck, whether that outcome is correct, wrong, a pair or a Joker.
  await move(active.key, after, 'predict', after.bank.currentCard.rank < 7 ? 'higher' : 'lower');
  const continued = await state(host);
  assert.equal(continued.bank.currentCard.id, expectedNextCard);
  assert.equal(continued.bank.revision, before.bank.revision + 1);
  await tv.screenshot({path:'browser-screenshots/bank-restore-tv.png'});
  await active.page.screenshot({path:'browser-screenshots/bank-restore-phone.png'});
  assert.deepEqual(errors, []);
  console.log('PASS: Bank survived a changed-build server restart; both phones kept their seats, bank/run/card/retries were retained and the next private draw stayed correct.');
} finally {
  await browser?.close();
  await stopServer();
}
