import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import test from 'node:test';
import {modes, questionCounts} from '../public/game-config.js';
import {partySettings, queuedSettings} from '../public/game-night.js';

test('party and quick-play presets use supported counts and preserve their different rules',()=>{
  for(const [mode] of modes) for(const build of [partySettings,queuedSettings]) {
    const settings=build(mode,'club');
    assert.ok(questionCounts(mode,settings.format,settings.category).includes(settings.count),mode);
  }
  for(const mode of ['soclose','wayoff']) for(const build of [partySettings,queuedSettings]) {
    const settings=build(mode,'club');
    assert.equal(settings.format,'estimate');
    assert.equal(settings.difficulty,'standard');
  }
  assert.equal(queuedSettings('classic','club').difficulty,'family');
  assert.equal(queuedSettings('classic','club').count,5);
  assert.equal(partySettings('classic','club').count,10);
  assert.equal(partySettings('classic','club').format,'mixed');
  assert.equal(partySettings('board','club').count,12);
  assert.equal(queuedSettings('showdown','club').privateQuestions,true);
  assert.equal(queuedSettings('tracks','club').teamCount,2);
  assert.equal(queuedSettings('board','club').playStyle,'teams');
  assert.equal(queuedSettings('board','club').teamCount,4);
  assert.equal(queuedSettings('rare','club').rareScoring,'panel');
  for(const mode of ['rare','topanswers']) assert.equal(queuedSettings(mode,'club').count,3);
});

test('an unavailable queued show can be replaced without consuming the game or losing a waiting phone',async t=>{
  // Retire a catalogue entry only in this server, after its queue is saved.
  const bootstrap = `
    import {modes} from './public/game-config.js';
    process.once('message',mode=>{
      modes.splice(modes.findIndex(([id])=>id===mode),1);
      process.send('removed');
    });
    await import('./server.js');`;
  const server=spawn(process.execPath,['--input-type=module','--eval',bootstrap],{
    cwd:new URL('../',import.meta.url),env:{...process.env,PORT:'0',PUBLIC_URL:''},stdio:['ignore','pipe','inherit','ipc'],
  });
  t.after(()=>server.kill());
  const [line]=await once(server.stdout,'data');
  const origin=String(line).match(/http:\/\/localhost:\d+/)[0];
  async function request(path,key,data,expected=200) {
    const response=await fetch(origin+'/api/rooms'+path,{
      method:data===undefined?'GET':'POST',
      headers:{'content-type':'application/json',...(key&&{'x-game-key':key})},
      body:data===undefined?undefined:JSON.stringify(data),
    });
    const result=response.status===204 ? undefined : await response.json();
    assert.equal(response.status,expected,JSON.stringify(result));
    return result;
  }
  const {code,host}=await request('',undefined,{
    mode:'classic',category:'mixed',count:1,seconds:0,
    customQuiz:{title:'One round',questions:[{type:'boolean',prompt:'A triangle has three sides.',correct:0}]},
  },201);
  const path='/'+code;
  const state=(key=host)=>request(path,key);
  async function advance() {
    const {game,index,phase,lobbyVersion}=await state();
    await request(path+'/advance',host,{game,index,phase,lobbyVersion},204);
  }
  await Promise.all(['Mina','Ro','Casey'].map(name=>request(path+'/join',undefined,{name},201)));
  const lobby=await state();
  await request(path+'/playlist',host,{game:lobby.game,version:lobby.night.version,queue:['bluff']},204);
  await advance();
  const late=await request(path+'/join',undefined,{name:'Late arrival'},201);
  await advance(); await advance();
  const finished=await state();
  assert.equal(finished.phase,'finished');
  const removed=once(server,'message');
  server.send('bluff');
  await removed;
  const head={game:finished.game,version:finished.night.version};
  const error=await request(path+'/playlist/next',host,head,409);
  assert.match(error.error,/edit the playlist/i);
  const stillHere=await state();
  assert.deepEqual(stillHere.night,finished.night);
  assert.deepEqual(stillHere.roster,finished.roster);
  assert.equal(stillHere.game,finished.game);
  assert.equal(stillHere.phase,'finished');
  assert.equal((await state(late.key)).phase,'waiting');
  await request(path+'/playlist',host,{...head,queue:['classic']},204);
  const edited=await state();
  await request(path+'/playlist/next',host,{game:edited.game,version:edited.night.version},204);
  const next=await state(late.key);
  assert.equal(next.phase,'lobby');
  assert.equal(next.player.name,'Late arrival');
  assert.equal(next.playerCount,4);
});
