// A deploy or restart no longer ends a game (issue #41). A real TV page and a real phone page are mid-question
// when the server stops; a new server starts on the same address; the TV gives back its sealed copy of the
// room and both screens carry on with the same question, the phone's answer still in, and nobody rejoins.
// A completed Game Night result and a queued game's chosen settings/private quiz survive the same handover.
// Starts its own server (it has to stop and start it). Run: CHROME_BIN=... node scripts/room-restore-browser.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as pause } from 'node:timers/promises';
import { chromium } from 'playwright';

const port = Number(process.env.RESTORE_PORT) || 32140;
const site = 'http://127.0.0.1:' + port;
const env = { ...process.env, PORT: String(port), PUBLIC_URL: '', ROOM_SEAL_KEY: 'browser-check-room-seal-key-01' };
async function startServer(build) {
  const child = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url).pathname,
    env:{...env, RENDER_GIT_COMMIT:build}, stdio: ['ignore', 'pipe', 'inherit'] });
  await once(child.stdout, 'data');
  child.stdout.resume();
  return child;
}
const stop = async child => { if (child.exitCode === null) { child.kill('SIGTERM'); await once(child, 'exit'); } };

const firstBuild = 'aaaaaaaaaaaa';
let server = await startServer(firstBuild);
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const errors = [];
try {
  const { code, host } = await (await fetch(site + '/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mode: 'classic', category: 'mixed', count: 1, seconds: 0, format: 'choice', autoReveal: false,
      customQuiz: {title: 'Game Night warm-up', questions: [{type: 'boolean', prompt: 'The warm-up is ready.', correct: 0}]} }) })).json();
  const read = async (suffix = '', key = host) => {
    const response = await fetch(site + '/api/rooms/' + code + suffix, {headers: {'x-game-key': key}});
    assert.equal(response.status, 200, await response.clone().text());
    return response.json();
  };
  const post = async (suffix, body, key = host) => {
    const response = await fetch(site + '/api/rooms/' + code + suffix, {method: 'POST',
      headers: {'content-type': 'application/json', 'x-game-key': key}, body: JSON.stringify(body)});
    assert.equal(response.status, 204, await response.text());
  };
  const advance = async () => {
    const {game, phase, index, lobbyVersion} = await read();
    await post('/advance', {game, phase, index, lobbyVersion});
  };
  const tvContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await tvContext.addInitScript(({ code, key }) => {
    if (!sessionStorage.getItem('quizmas-session')) sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: true }));
    sessionStorage.setItem('jambaloop-welcomed', code);
  }, { code, key: host });
  const tv = await tvContext.newPage();
  tv.on('pageerror', error => errors.push('tv: ' + error.message));
  await tv.goto(site + '/?tv');
  const phone = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  phone.on('pageerror', error => errors.push('phone: ' + error.message));
  await phone.goto(site + '/?join=' + code);
  await phone.locator('#join-form input[name="name"]').fill('Ada');
  await phone.locator('#join-form button[type="submit"]').first().click();
  await phone.locator('.game.player-only').first().waitFor({ timeout: 15000 });

  const firstLobby = await read();
  const savedPrompt = 'This saved question belongs to the queued game.';
  await post('/playlist', {game: firstLobby.game, version: firstLobby.night.version, pace: 'game', entries: [
    {id: 'restart-current', mode: 'classic', settings: {category: 'mixed', count: 5, seconds: 45,
      format: 'choice', autoReveal: false, difficulty: 'standard', questionDifficulty: 'easy', phoneView: 'full'}},
    {id: 'restart-saved-quiz', mode: 'classic', settings: {category: 'mixed', seconds: 30, format: 'choice',
      autoReveal: false, phoneView: 'answers', scoring: {base: 250, bonus: 0, doubles: 'off'},
      customQuiz: {title: 'Saved after restart', questions: [{type: 'boolean', prompt: savedPrompt, correct: 0}]}}},
  ]});
  // Finish one real game before the interruption: an empty history would not
  // detect lost participant snapshots, standings or completion counters.
  await advance();
  await phone.locator('[data-action="answer"]').first().waitFor({timeout: 15000});
  const warmupAnswer = phone.waitForResponse(response => response.url().endsWith('/answer') && response.status() === 204);
  await phone.locator('[data-action="answer"]').first().click();
  await warmupAnswer;
  await advance();
  await advance();
  const warmup = await read();
  assert.equal(warmup.phase, 'finished');
  assert.equal(warmup.night.completed, 1);
  assert.equal(warmup.night.standings[0].stars, 3);
  await post('/playlist/next', {game: warmup.game, version: warmup.night.version});
  await phone.locator('.game.player-only[data-phase="lobby"]').waitFor();

  const lobby = await read();
  assert.equal(lobby.seconds, 45, 'the first queued game uses its saved timer');
  assert.equal(lobby.questionDifficulty, 'easy');
  assert.equal(lobby.night.entries[0].id, 'restart-saved-quiz');
  const started = await fetch(site + '/api/rooms/' + code + '/advance', { method: 'POST', headers: { 'content-type': 'application/json', 'x-game-key': host },
    body: JSON.stringify({ game: lobby.game, phase: lobby.phase, index: lobby.index, lobbyVersion: lobby.lobbyVersion }) });
  assert.equal(started.status, 204);
  await phone.locator('[data-action="answer"]').first().waitFor({ timeout: 15000 });
  const locked = phone.waitForResponse(response => response.url().endsWith('/answer') && response.status() === 204);
  await phone.locator('[data-action="answer"]').first().click();
  await locked;
  const prompt = await tv.evaluate(() => document.body.innerText);
  const before = await read();
  assert.equal(before.answered, 1);
  const seat = await phone.evaluate(() => JSON.parse(sessionStorage.getItem('quizmas-session')).key);
  const beforeRecap = (await read('/recap', seat)).night;
  assert.equal(beforeRecap.results.length, 1);
  assert.equal(beforeRecap.results[0].participants[0].name, 'Ada');
  assert.equal(beforeRecap.recap.participants[0].stars, 3);
  assert.equal(before.night.entries[0].hasQuiz, true);
  assert.ok(!JSON.stringify(before.night).includes(savedPrompt), 'queued question bodies stay out of live state');
  // Wait for this revision, not merely any earlier copy made in the lobby.
  // The sealed TV copy must include the answer, completed result and settings.
  await tv.waitForFunction(revision => {
    const kept = JSON.parse(sessionStorage.getItem('jambaloop-room-keep') ?? 'null');
    return kept?.room && kept.revision >= revision;
  }, before.revision, {timeout: 15000});

  await stop(server);
  await pause(1500);
  // A restart of the same revision keeps the page and its closed Join dialog.
  // Only a request sent after the first server stopped can satisfy this gate.
  const reconnected = phone.waitForResponse(response => response.url() === site+'/api/rooms/'+code+'/live' &&
    response.status() === 200 && response.headers()['content-type']?.startsWith('application/x-ndjson') &&
    response.request().headers()['x-game-key'] === seat, {timeout:30000}).then(() => true, () => false);
  server = await startServer(firstBuild);

  // The old DOM can still look connected. Wait for the replacement server to
  // confirm that the TV's own client returned this room. Only read from here.
  const limit = AbortSignal.timeout(30000);
  let after;
  do {
    const resumed = await fetch(site + '/api/rooms/' + code, {headers:{'x-game-key':host}, signal:limit});
    const body = await resumed.json();
    if (resumed.status === 200) { after = body; break; }
    assert.equal(resumed.status, 503);
    assert.equal(body.restoring, true);
    await pause(150, undefined, {signal:limit});
  } while (!after);
  await tv.locator('.game.host-screen[data-phase="question"]').waitFor();
  assert.equal(after.phase, 'question', 'still on the same question');
  assert.equal(after.index, before.index);
  assert.equal(after.answered, 1, "the phone's answer is still in");
  assert.deepEqual(after.night.entries, before.night.entries, 'queued settings and quiz identity survived the sealed handover');
  assert.deepEqual(after.night.queue, before.night.queue);
  assert.equal(after.night.pace, before.night.pace);
  assert.equal(after.night.version, before.night.version);
  assert.deepEqual(after.night.standings, before.night.standings, 'Game Night awards survive without duplication');
  assert.deepEqual((await read('/recap', seat)).night, beforeRecap, 'authenticated full recap retains its exact completed game and participant snapshot');
  // The phone found the room again by itself, still Ada, still with her answer locked in.
  assert.ok(await reconnected, 'the original seated phone reopened its live stream on the replacement server');
  await phone.locator('.game.player-only[data-phase="question"][data-result="locked"]').waitFor();
  assert.equal(await phone.locator('#join-form').isVisible(), false, 'the phone did not ask Ada to join again');
  const retained = await phone.evaluate(({code,seat}) => {
    const current = JSON.parse(sessionStorage.getItem('quizmas-session'));
    return current?.code === code && current.key === seat && !current.host;
  }, {code,seat});
  assert.ok(retained, 'the same controller retained its original authenticated seat');
  const players = await (await fetch(site + '/api/rooms/' + code, { headers: { 'x-game-key': host } })).json();
  assert.equal(players.connected, 1, 'the phone is connected to the new server');
  assert.ok(prompt.length > 0);
  await tv.screenshot({ path: 'browser-screenshots/room-restore-tv.png' });
  await phone.screenshot({ path: 'browser-screenshots/room-restore-phone.png' });

  // The original captain can still operate the game on the replacement server.
  const advanced = phone.waitForResponse(response =>
    response.url() === site+'/api/rooms/'+code+'/advance' && response.status() === 204);
  await phone.getByRole('button',{name:'Reveal answer'}).tap();
  await advanced;
  await Promise.all([tv,phone].map(page => page.locator('.game[data-phase="reveal"]').waitFor()));
  assert.equal((await (await fetch(site + '/api/rooms/' + code, { headers: { 'x-game-key': host } })).json()).phase, 'reveal');
  // Finish the interrupted game and launch the saved quiz to prove its sealed
  // private source, as well as the public settings, was retained and is usable.
  for (let step = 0; step < 12 && (await read()).phase !== 'finished'; step++) await advance();
  const finished = await read();
  assert.equal(finished.phase, 'finished');
  const finishedRecap = (await read('/recap', seat)).night;
  assert.equal(finishedRecap.completed, 2, 'the completed warm-up was not counted twice after recovery');
  assert.equal(finishedRecap.results.length, 2);
  assert.deepEqual(finishedRecap.results[0], beforeRecap.results[0]);
  await post('/playlist/next', {game: finished.game, version: finished.night.version}, seat);
  const restoredQueueGame = await read();
  assert.equal(restoredQueueGame.quizTitle, 'Saved after restart');
  assert.equal(restoredQueueGame.seconds, 30);
  assert.equal(restoredQueueGame.phoneView, 'answers');
  assert.deepEqual(restoredQueueGame.scoring, {base: 250, bonus: 0, doubles: 'off'});
  assert.deepEqual(restoredQueueGame.night.entries, []);
  await advance();
  assert.equal((await read()).question.prompt, savedPrompt, 'the queued private quiz still launches after restart');
  assert.deepEqual(errors, [], 'no page errors');
  console.log('PASS: TV and phone rode through a server restart mid-question; same question, answer kept, nobody rejoined');
  console.log('PASS: Game Night queue settings, saved quiz and full recap survived recovery and the captain launched the saved game');
  await tvContext.close();
  await phone.context().close();

  // The marble controller lives outside the normal app. Both pages must
  // independently find their existing session on the new build.
  const raceTV = await browser.newPage({viewport:{width:1280,height:720}, reducedMotion:'reduce'});
  const driver = await browser.newPage({viewport:{width:390,height:844}, isMobile:true, hasTouch:true, reducedMotion:'reduce'});
  for (const page of [raceTV,driver]) page.on('pageerror', error => errors.push(error.message));
  await raceTV.goto(site+'/marble-preview/room.html');
  const finalStream = raceTV.waitForResponse(response => response.url().endsWith('/live') && response.ok());
  await raceTV.locator('#host-room').click();
  await raceTV.locator('#invite').waitFor();
  await finalStream;
  const raceHost = await raceTV.evaluate(() => JSON.parse(sessionStorage.getItem('quizmas-session')));
  const roomPath = site+'/api/rooms/'+raceHost.code;
  const invite = new URL(await raceTV.locator('#invite').getAttribute('href'));
  await driver.goto(site+invite.pathname+invite.search);
  await driver.locator('#join-name').fill('Sky');
  await driver.locator('#join-room').tap();
  await driver.locator('[data-pick="1"]').tap();
  const session = await driver.evaluate(() => JSON.parse(sessionStorage.getItem('quizmas-session')));
  const other = await (await fetch(roomPath+'/join', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Ash'})})).json();
  assert.equal((await fetch(roomPath+'/marble/pick',{method:'POST',headers:{'content-type':'application/json','x-game-key':other.key},
    body:JSON.stringify({heat:1,id:7})})).status,200);
  await raceTV.locator('#start').click();
  await driver.locator('#boost').tap();
  await driver.waitForFunction(() => document.querySelector('#boost span')?.textContent === '2');
  assert.equal(await driver.evaluate(() => sessionStorage.getItem('jambaloop-room-keep')),null);
  const recovered = raceTV.waitForResponse(response => response.url().endsWith('/api/rooms/restore') && response.status()===201);
  await stop(server);
  server = await startServer('bbbbbbbbbbbb');
  await recovered;
  await driver.locator('#jump:enabled').tap();
  await driver.waitForFunction(() => document.querySelector('#jump span')?.textContent === '2');
  const readRace = async key => (await fetch(roomPath+'/marble',{headers:{'x-game-key':key}})).json();
  const recoveredRace = await readRace(session.key);
  assert.equal(recoveredRace.clockVersion > 0,true);
  assert.equal(recoveredRace.own,1);
  assert.equal(recoveredRace.heat,1);
  assert.deepEqual(recoveredRace.picks,[{id:1,player:'Sky'},{id:7,player:'Ash'}]);
  const row = recoveredRace.racers.find(r=>r.id===1);
  assert.equal(row.boostsLeft,2);
  assert.equal(row.jumpsLeft,2);
  await raceTV.waitForFunction(code => document.getElementById('code')?.textContent===code &&
    document.querySelector('main')?.dataset.phase==='racing' && !document.getElementById('notice')?.textContent, raceHost.code);
  assert.equal((await readRace(other.key)).own,7);
  await raceTV.screenshot({path:'browser-screenshots/marble-restore-tv.png'});
  await driver.screenshot({path:'browser-screenshots/marble-restore-phone.png'});
  assert.deepEqual(errors,[]);
  console.log('PASS: an open marble TV recovered its running heat after restart; phones kept their marbles and could spend their remaining charges.');
} finally {
  await browser.close();
  await stop(server);
}
