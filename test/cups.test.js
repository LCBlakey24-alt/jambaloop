import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { before, after, test } from 'node:test';
import { createCup, cupLineup, publicCup, recordCupResult } from '../cup-results.js';
import { cupModes, cupPresets } from '../public/night-settings.js';
import { encodeRoom, decodeRoom } from '../room-handover.js';
import { nightAward } from '../result-ranks.js';

test('warm-up, duplicate publish, other games, ties and recovery', () => {
  const entrants = ['A','B','C'].map(id => ({id,name:id}));
  let room = {game:2,phase:'finished',cup:createCup(cupLineup({preset:'party'}),entrants,2)};
  const result = (game,mode,order) => ({game,mode,scored:true,
    participants:order.map((id,i)=>({id,...nightAward(i+1)}))});
  assert.equal(recordCupResult(room,result(1,'classic',['A','B','C'])),false);
  for (const [i, mode] of ['classic','punchline','soclose'].entries()) {
    room.cup.current=i;
    room.game = room.cup.slots[i].game = i+2;
    const finish = result(room.game,mode,['ABC','BCA','CAB'][i].split(''));
    assert.equal(recordCupResult(room,finish),true);
    room = decodeRoom(encodeRoom(room).data);
    assert.equal(recordCupResult(room,finish),false);
  }
  const publicResult = publicCup(room);
  assert.equal(publicResult.status,'complete');
  assert.deepEqual(publicResult.standings.map(p=>[p.name,p.stars,p.wins,p.rank]),
    [['A',6,1,1],['B',6,1,1],['C',6,1,1]]);
  assert.equal(publicCup({...room,game:room.game+1}),undefined);
  room.cup=createCup(cupLineup({preset:'party'}),entrants,room.game);
  assert.deepEqual(publicCup(room).standings.map(p=>p.stars),[0,0,0]);
});

let server, origin;
before(async () => {
  server = spawn(process.execPath, ['server.js'], {env:{...process.env,PORT:'0',PUBLIC_URL:'',
    ROOMS_PER_MINUTE:'1000',JOINS_PER_ROOM_PER_MINUTE:'1000'},stdio:['ignore','pipe','inherit']});
  const [line] = await once(server.stdout,'data');
  origin=String(line).match(/http:\/\/localhost:\d+/)[0];
});
after(() => server?.kill());

async function api(path,key,data,status=200) {
  const r = await fetch(origin+'/api/rooms'+path,{method:data===undefined?'GET':'POST',
    headers:{'content-type':'application/json',...(key&&{'x-game-key':key})},body:JSON.stringify(data)});
  const body=await r.text();
  assert.equal(r.status,status,path+' '+body);
  return body?JSON.parse(body):undefined;
}

async function roomWith(count=3) {
  const r=await api('',null,{mode:'classic',category:'mixed',count:5,seconds:0,picker:true},201);
  const path='/'+r.code;
  const users=[];
  for(let i=0;i<count;i++) users.push((await api(path+'/join',null,{name:'Player '+i},201)).key);
  return {get:(key=r.host)=>api(path,key),post:(route,data,status=204,key=r.host)=>api(path+route,key,data,status),users};
}

test('every supported game and every preset loads for a fitting group', async () => {
  for (const mode of cupModes) {
    const r=await roomWith();
    await r.post('/cup',{action:'start',game:1,preset:'custom',modes:[mode,'classic']});
    const s=await r.get();
    assert.equal(s.mode,mode);
    assert.equal(s.afterDark,undefined);
    assert.equal(s.playStyle,'individual');
    assert.equal(s.cup.slots[0].mode,mode);
  }
  for (const preset of cupPresets) {
    const r=await roomWith();
    await r.post('/cup',{action:'start',game:1,preset:preset.id},204,r.users[0]);
    const s=await r.get();
    assert.equal(s.cup.name,preset.name);
    assert.deepEqual(s.cup.slots.map(p=>p.mode),preset.modes);
  }
});

test('cannot start a partial Cup or replace a scheduled mode', async () => {
  const r=await roomWith(2);
  await r.post('/cup',{action:'start',game:1,preset:'party'},409);
  await r.post('/cup',{action:'start',game:1,preset:'custom',modes:['classic','tracks']},400);
  await r.post('/cup',{action:'start',game:1,preset:'quickfire'},403,r.users[1]);
  assert.equal((await r.get()).cup,undefined);
  await r.post('/cup',{action:'start',game:1,preset:'quickfire'});
  await r.post('/configure',{game:2},409);
  await r.post('/playlist/next',{game:2},409);
  await r.post('/rematch',{game:2},409);
});

test('complete two games in the same room; late seats wait and a second Cup starts clean', async () => {
  const r=await roomWith();
  await r.post('/playlist',{game:1,version:0,queue:['board']});
  const start=(game)=>r.post('/cup',{action:'start',preset:'custom',modes:['classic','classic'],game});
  await start(1);
  let s=await r.get();
  const late=(await r.post('/join',{name:'Late'},201,null)).key;
  assert.equal((await r.get(late)).phase,'waiting');
  assert.deepEqual(s.cup.standings.map(p=>p.stars),[0,0,0]);
  const finish=async () => {
    for (let i=0;i<50;i++) {
      const {game,phase,index,lobbyVersion}=await r.get();
      if (phase==='finished') return r.get();
      await r.post('/advance',{game,phase,index,lobbyVersion});
    }
    assert.fail('Game failed to reach the final result');
  };
  s=await finish();
  assert.deepEqual(s.cup.standings.map(p=>p.stars),[3,3,3]);
  assert.equal(s.cup.status,'active');
  const next={action:'next',game:s.game,id:s.cup.id};
  await r.post('/cup',next,403,r.users[1]);
  await r.post('/cup',next);
  await r.post('/cup',next); // A repeated TV/captain tap cannot consume another slot.
  assert.equal((await r.get(late)).phase,'waiting');
  s=await finish();
  assert.equal(s.cup.status,'complete');
  assert.deepEqual(s.cup.standings.map(p=>p.stars),[6,6,6]);
  assert.deepEqual(s.night.queue,['board']);
  assert.equal(s.night.completed,2);
  assert.equal((await r.get(r.users[0])).cup.id,s.cup.id);
  await start(s.game);
  const newCup=(await r.get()).cup;
  assert.notEqual(newCup.id,s.cup.id);
  assert.deepEqual(newCup.standings.map(p=>p.stars),[0,0,0,0]);
  assert.equal((await r.get(late)).phase,'lobby');
});

test('presets offer distinct 3, 4, 5 and 8-game lineups, and Ultimate scores every slot once', () => {
  assert.deepEqual([...new Set(cupPresets.map(p => p.modes.length))], [3,4,5,8]);
  const plan = cupLineup({preset:'ultimate'});
  assert.equal(plan.modes.length,8);
  assert.equal(new Set(plan.modes).size,8);
  const entrants = ['A','B'].map(id => ({id,name:id}));
  const room = {game:42,phase:'finished',cup:createCup(plan,entrants,42)};
  for(const [i,slot] of room.cup.slots.entries()) {
    room.cup.current=i;
    room.game=slot.game=42+i;
    const result={game:room.game,mode:slot.mode,scored:true,participants:[{id:'A',...nightAward(1)},{id:'B',...nightAward(2)}]};
    assert.equal(recordCupResult(room,result),true);
    assert.equal(recordCupResult(room,result),false);
    assert.equal(publicCup(room).standings[0].stars,(i+1)*3);
  }
  const results=publicCup(room);
  assert.equal(results.status,'complete');
  assert.deepEqual(results.standings.map(p=>p.stars),[24,16]);
});
