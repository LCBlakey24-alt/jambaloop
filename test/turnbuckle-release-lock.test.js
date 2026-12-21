import {queuedSettings} from '../public/night-settings.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

const settings = {category:'mixed', count:5, seconds:20, format:'choice'};

async function launch(t, preview) {
  const env = {...process.env, PORT:'0', PUBLIC_URL:'', RENDER_EXTERNAL_URL:''};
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

test('the default public release shows the lock and refuses Turnbuckle entry points', {timeout:15000}, async t => {
  const site = await launch(t,false);
  const html = await (await fetch(site + '/?turnbuckle=preview')).text();
  assert.match(html, /<meta name="jambaloop-lock-turnbuckle" content="on">/);
  const call = client(site);
  const made = await call('',{...settings,mode:'slamdeck'});
  assert.equal(made.status,409);
  assert.match((await made.json()).error,/coming soon/i);

  const relic = await call('',queuedSettings('relicriot','club'));
  assert.equal(relic.status,201,'other games are still playable');
  const room = await (await call('',{...settings,mode:'classic',picker:true})).json();
  const path = '/' + room.code;
  const {game,night} = await (await call(path,undefined,room.host)).json();
  assert.equal((await call(path+'/browse',{game,open:true,skipIntro:true},room.host)).status,204);
  assert.equal((await call(path+'/browse',{game,mode:'slamdeck'},room.host)).status,204,'captain can browse the locked tile');
  assert.equal((await call(path+'/configure',{...settings,mode:'slamdeck',game},room.host)).status,409);
  assert.equal((await call(path+'/playlist',{queue:['slamdeck'],version:night.version,game},room.host)).status,409);
  assert.equal((await call(path+'/configure',{...settings,mode:'classic',game},room.host)).status,204,'the carousel remains usable');
});

test('operator-controlled preview preserves the 3D testing path', {timeout:15000}, async t => {
  const site = await launch(t,true);
  assert.match(await (await fetch(site)).text(), /<meta name="jambaloop-lock-turnbuckle" content="off">/);
  assert.equal((await client(site)('',queuedSettings('slamdeck','club'))).status,201);
});
