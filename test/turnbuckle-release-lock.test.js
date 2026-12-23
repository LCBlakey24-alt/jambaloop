import {cupPresets, queuedSettings} from '../public/night-settings.js';
import {flatViewsOnly, isComingSoon, isOpenGame, modes, openGameIds} from '../public/game-config.js';
import {homeLauncherModes, launcherRoute} from '../public/home-launcher.js';
import {carouselInfo} from '../public/game-carousel.js';
import {cupSetup, presetLineup} from '../public/game-night.js';
import {groupLabel, pickerPhone} from '../public/lobby-picker.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

const settings = {category:'mixed', count:5, seconds:20, format:'choice'};

async function launch(t, preview, more = {}) {
  const env = {...process.env, PORT:'0', PUBLIC_URL:'', RENDER_EXTERNAL_URL:'', ...more};
  delete env.NODE_TEST_CONTEXT;
  delete env.JAMBALOOP_TURNBUCKLE_PREVIEW;
  if (preview) env.JAMBALOOP_TURNBUCKLE_PREVIEW = 'on';
  const server = spawn(process.execPath,['server.js'],{env,stdio:['ignore','pipe','inherit']});
  t.after(() => server.kill());
  const [line] = await once(server.stdout,'data');
  return String(line).match(/http:\/\/localhost:\d+/)[0];
}

function client(site) {
  return (path, data, key) => fetch(site + '/api/rooms' + path, {
    method:data === undefined ? 'GET' : 'POST',
    headers:{'content-type':'application/json', ...(key ? {'x-game-key':key} : {})},
    body:data === undefined ? undefined : JSON.stringify(data),
  });
}

test('the public release opens the question games and refuses every other game, by any route', {timeout:30000}, async t => {
  const site = await launch(t,false);
  const html = await (await fetch(site + '/?turnbuckle=preview')).text();
  assert.match(html, /<meta name="jambaloop-coming-soon" content="on">/);
  const call = client(site);
  const waiting = modes.map(([id]) => id).filter(id => !isOpenGame(id));
  assert.equal(openGameIds.length + waiting.length, modes.length, 'every open game is a real game');
  for (const mode of waiting) {
    const made = await call('',queuedSettings(mode,'club'));
    assert.equal(made.status,409,mode + ' cannot be hosted');
    assert.match((await made.json()).error,/ is coming soon\. Choose another game\./);
  }
  for (const mode of openGameIds) assert.equal((await call('',queuedSettings(mode,'club'))).status,201,mode + ' is open');
  assert.equal((await call('',{marblePreview:true})).status,409,'Marble Race waits too');
  const marble = await fetch(site + '/marble-preview/room.html?host=1',{redirect:'manual'});
  assert.equal(marble.status,302,'and its own page leads back to the games');

  const room = await (await call('',{...settings,mode:'classic',picker:true})).json();
  const path = '/' + room.code;
  for (const name of ['Ada','Bo','Cy']) assert.equal((await call(path+'/join',{name})).status,201);
  const {game,night} = await (await call(path,undefined,room.host)).json();
  assert.equal((await call(path+'/cup',{action:'start',game,preset:'custom',modes:['classic','punchline']},room.host)).status,409);
  assert.equal((await call(path+'/browse',{game,open:true,skipIntro:true},room.host)).status,204);
  assert.equal((await call(path+'/browse',{game,mode:'slamdeck'},room.host)).status,204,'captain can browse the locked tile');
  assert.equal((await call(path+'/marble/enter',{game},room.host)).status,409);
  for (const mode of ['slamdeck','tracks','cards']) {
    assert.equal((await call(path+'/configure',{...settings,mode,game},room.host)).status,409);
    assert.equal((await call(path+'/playlist',{queue:[mode],version:night.version,game},room.host)).status,409);
  }
  assert.equal((await call(path+'/configure',{...settings,mode:'classic',game},room.host)).status,204,'the carousel remains usable');
});

test('a playlist from before a game was put away names that game, and stays put', {timeout:30000}, async t => {
  const kept = {ROOM_SEAL_KEY:'a'.repeat(64), ROOM_HANDOVER_URL:'', JAMBALOOP_QUESTION_LEAD_MS:'0'};
  const before = client(await launch(t,true,kept));
  const room = await (await before('',{...settings,format:'boolean',seconds:0,mode:'classic'})).json();
  const path = '/' + room.code;
  for (const name of ['Ada','Bo','Cy']) assert.equal((await before(path+'/join',{name})).status,201);
  const state = async call => (await call(path,undefined,room.host)).json();
  let at = await state(before);
  assert.equal((await before(path+'/playlist',{queue:['punchline'],version:at.night.version,game:at.game},room.host)).status,204);
  for (let step = 0; step < 60 && at.phase !== 'finished'; step++) {
    await before(path+'/advance',{game:at.game,phase:at.phase,index:at.index,lobbyVersion:at.lobbyVersion},room.host);
    at = await state(before);
  }
  assert.equal(at.phase,'finished');
  const copy = await (await before(path+'/keep',undefined,room.host)).json();

  const after = client(await launch(t,false,kept));
  assert.equal((await after('/restore',{room:copy.room,faces:copy.faces},room.host)).status,201);
  at = await state(after);
  assert.deepEqual(at.night.queue,['punchline']);
  const refused = await after(path+'/playlist/next',{game:at.game,version:at.night.version},room.host);
  assert.equal(refused.status,409);
  assert.equal((await refused.json()).error,'Punchline Party is coming soon. Remove it from the playlist to continue.');
  assert.deepEqual((await state(after)).night.queue,['punchline'],'nothing else is lost');
});

test('the Cup presets need only open games', () => {
  for (const preset of cupPresets) assert.deepEqual(preset.modes.filter(mode => !isOpenGame(mode)), [], preset.name);
});

test('in the public page the waiting games are last, marked Coming Soon and cannot be entered', async () => {
  globalThis.document = {querySelector:selector => selector.includes('jambaloop-coming-soon') ? {} : null};
  try {
    const list = homeLauncherModes().map(([id]) => id);
    assert.deepEqual([...list.slice(0,openGameIds.length)].sort(), [...openGameIds].sort());
    assert.deepEqual(list.slice(openGameIds.length).sort(), [...modes.map(([id]) => id).filter(id => !isOpenGame(id)),'marble'].sort());
    assert.equal(launcherRoute('marble'),undefined);
    for (const id of list.slice(openGameIds.length)) {
      assert.ok(isComingSoon(id));
      assert.match(carouselInfo(homeLauncherModes().find(([mode]) => mode === id)), /COMING SOON/);
      assert.doesNotMatch(carouselInfo(homeLauncherModes().find(([mode]) => mode === id)), /Host a|data-launcher-route/);
      assert.equal(groupLabel(id,4),'Coming Soon');
    }
    assert.equal(flatViewsOnly(),true);
    assert.deepEqual([15,30,60].flatMap(minutes => presetLineup(minutes,6)).filter(id => !isOpenGame(id)),[]);
    assert.doesNotMatch(pickerPhone({picker:{mode:'classic'},players:[],playerCount:3},{escape:String,canDrive:true}),/After Hours/);
    assert.doesNotMatch(cupSetup(String,4),/Punchline Party|Coming Soon/);
  } finally { delete globalThis.document; }
  assert.equal(isComingSoon('tracks'),false,'previews and tests keep every game');
});

test('operator-controlled preview keeps every game and the 3D testing path', {timeout:15000}, async t => {
  const site = await launch(t,true);
  assert.match(await (await fetch(site)).text(), /<meta name="jambaloop-coming-soon" content="off">/);
  assert.equal((await client(site)('',queuedSettings('slamdeck','club'))).status,201);
  assert.equal((await fetch(site + '/marble-preview/room.html',{redirect:'manual'})).status,200);
});
