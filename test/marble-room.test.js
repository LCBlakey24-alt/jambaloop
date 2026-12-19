import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import test from 'node:test';
import { marbleAction, marbleSnapshot, marbleWinners, newMarbleRoom } from '../marble-room.js';
import { createHeat, heatCutoffAfterMs, houseMarbles, marbles, resolveCourse, standings } from '../public/marble-preview/heat.js';
import { marbleRaceCapacity } from '../public/marble-preview/layout.js';

function seeded(value = 17) {
  return () => ((value = Math.imul(value, 1664525) + 1013904223 >>> 0) / 4294967296);
}

// Every phone at this table has its live stream open, so presence never depends on the wall clock here.
// Phones that leave are covered in marble-abandoned-picks.test.js.
const everyoneHere = {get:() => ({destroyed:false, writableEnded:false})};
function table() {
  return {code:'543210', host:'tv', captain:'a', players:new Map(['a','b','c','d','e'].map(key => [key,{name:key.toUpperCase()}])),
    lastSeen:new Map(), liveConnections:everyoneHere, marble:newMarbleRoom(7)};
}

test('four drivers can race high-ID skins while a fifth phone watches', () => {
  const room = table();
  const ids = marbles.slice(-4).map(m => m.id);
  assert.ok(ids[0] >= 4, 'skin id is separate from a starting grid slot');
  const act = (key,action,body) => marbleAction(room,key,action,{heat:7,...body},100);
  assert.equal(act('tv','pick',{id:ids[0]})[0],403);
  assert.equal(act('a','pick',{id:'1'})[0],400);
  assert.equal(act('tv','start',{})[0],409);
  assert.equal(act('a','pick',{id:ids[0]}),undefined);
  assert.equal(act('b','pick',{id:ids[0]})[0],409);
  assert.equal(act('a','pick',{id:ids[1]})[0],409);
  for (const [index,key] of ['b','c','d'].entries()) assert.equal(act(key,'pick',{id:ids[index+1]}),undefined);
  assert.equal(act('c','start',{})[0],403);
  assert.equal(act('a','start',{}),undefined);
  assert.equal(act('a','start',{})[0],409);
  // Gravity edition (6 December 2026): no phone, driver or not, can steer the heat.
  for (const key of ['a','e']) for (const verb of ['boost','jump']) assert.equal(act(key,verb,{remaining:3})[0],400);
  const view = marbleSnapshot(room,'a',100);
  assert.deepEqual(view.picks,ids.map((id,i) => ({id,player:'ABCD'[i]})));
  assert.equal(view.own,ids[0]); assert.equal(marbleSnapshot(room,'e',100).own,null);
  assert.deepEqual(view.racers.map(r => r.slot).sort(), [0,1,2,3]);
  assert.ok(view.racers.every(r => !('finish' in r)));
});

test('one authoritative simulation agrees with practice physics, ignores race commands, and runs remaining marbles after first place', () => {
  const room = table(), ids = [marbles.at(-1).id,marbles[1].id,marbles[2].id];
  for (const [i,key] of ['a','b','c'].entries()) marbleAction(room,key,'pick',{heat:7,id:ids[i]},0);
  // The default Random course draws once before the grid, exactly as the server does; with three players the
  // house marbles are drawn next (Fill the grid, on by default) and race as the last three slots.
  const draw = seeded(), course = resolveCourse('random',draw), house = houseMarbles(ids,draw);
  assert.equal(house.length,3);
  const reference = createHeat(draw,[...ids,...house],course,{house});
  marbleAction(room,'tv','start',{heat:7},1000,seeded());
  const at = ms => marbleSnapshot(room,'tv',1000+ms);
  const publicValues = rows => rows.map(({id,progress,finished,finish,recovering,lateral,velocity}) =>
    ({id,progress,finished,finish:finished?finish:null,recovering,lateral,velocity}));
  let rows = at(500).racers;
  assert.deepEqual(publicValues(rows),publicValues(standings(reference,500)));
  for (const action of ['boost','jump']) assert.equal(marbleAction(room,'a',action,{heat:7,remaining:3},1500)[0],400);
  assert.deepEqual(publicValues(at(750).racers),publicValues(standings(reference,750)),'a rejected command leaves the shared world alone');
  assert.deepEqual(at(1250).racers,marbleSnapshot(room,'b',2250).racers,'two viewers observe exactly the same world at one instant');
  assert.deepEqual(at(1250).racers,marbleSnapshot(room,'a',2250).racers,'reconnecting does not create another racer');
  let sawFirst = false;
  for (let ms = 2000; ms <= 300000; ms += 250) {
    const s = at(ms);
    const expected = standings(reference,ms);
    assert.deepEqual(publicValues(s.racers),publicValues(expected));
    assert.ok(s.racers.every(r => r.finished || !('finish' in r)));
    if (s.winners.length && s.phase === 'racing') sawFirst = true;
    if (s.phase === 'finished') break;
  }
  assert.equal(room.marble.phase,'finished');
  assert.ok(sawFirst,'the other drivers continue after first place');
  const final = at(300000);
  assert.deepEqual(final,at(301000),'later reconnect sees the same final clock and results');
  assert.equal(marbleAction(room,'a','rematch',{heat:7},310000),undefined);
  assert.equal(room.marble.heat,8);
  assert.equal(marbleAction(room,'a','pick',{heat:7,id:0},310000)[0],409);
  assert.deepEqual(at(310000).picks,[]);
});

test('24 drivers draw physical grid positions independently of marble choice order', () => {
  function lineup(seed) {
    const room = table();
    for (const {id} of marbles) {
      const key = 'driver'+id;
      room.players.set(key,{name:key});
      assert.equal(marbleAction(room,key,'pick',{heat:7,id},0),undefined);
    }
    assert.equal(marbleAction(room,'tv','start',{heat:7},0,seeded(seed)),undefined);
    return marbleSnapshot(room,'tv',0).racers.sort((a,b)=>a.id-b.id)
      .map(r=>[r.stationMeters,r.lateralMeters]);
  }
  const grid = lineup(7);
  assert.deepEqual(grid,lineup(7),'a seed can reproduce a heat for review');
  assert.notDeepEqual(grid,lineup(19),'choosing first does not reserve a particular spot');
  assert.deepEqual([...grid].sort(),lineup(19).sort(),'both heats occupy the same valid grid cells');
});

test('only observed crossings count as winners, including exact ties', () => {
  assert.deepEqual(marbleWinners([{id:1,finished:false,finish:0}]),[]);
  assert.deepEqual(marbleWinners([{id:8,finished:true,finish:1490},{id:3,finished:true,finish:1400},{id:5,finished:true,finish:1400}]),[3,5]);
});

async function startServer(t, controlPhysicsClock = false, env = {}) {
  // Only this isolated HTTP test process uses a controllable simulation clock.
  // Actual requests and room membership go through the unmodified application.
  const harness = `let now=0;
    Object.defineProperty(performance,'now',{value:()=>now});
    const readTime=Date.now;
    process.on('message',value=>{
      if (typeof value === 'number') now=value;
      else Date.now=()=>readTime()+value.wallOffset;
      process.send(value);
    });`;
  const flags = controlPhysicsClock ? ['--import','data:text/javascript,'+encodeURIComponent(harness)] : [];
  const processServer = spawn(process.execPath,[...flags,'server.js'],{cwd:new URL('../',import.meta.url),
    env:{...process.env,PORT:'0',PUBLIC_URL:'https://games.example',...env},stdio:['ignore','pipe','pipe','ipc']});
  t.after(() => { processServer.kill(); });
  const [banner] = await once(processServer.stdout,'data',{signal:AbortSignal.timeout(20_000)});
  const port = String(banner).match(/localhost:(\d+)/)[1];
  const base = 'http://127.0.0.1:'+port+'/api/rooms';
  const api = async (url, key, body, extraHeaders = {}) => {
    const response = await fetch(base+url,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json',...(key?{'x-game-key':key}:{}),...extraHeaders},...(body===undefined?{}:{body:JSON.stringify(body)})});
    return {status:response.status,encoding:response.headers.get('content-encoding'),body:response.status===204 ? null : await response.json()};
  };
  async function clock(at) {
    const ack = once(processServer,'message',{signal:AbortSignal.timeout(3000)});
    processServer.send(at);
    const [received] = await ack;
    assert.deepEqual(received,at);
  }
  return {api,clock};
}

test('the shared carousel enters Marble with captain authorization and exact selection freshness', async t => {
  const {api} = await startServer(t);
  const created = await api('', null, {mode:'classic', category:'mixed', count:5, seconds:0, picker:true});
  assert.equal(created.status, 201);
  const {code, host} = created.body;
  const call = (suffix, key, body) => api('/' + code + suffix, key, body);
  const captain = (await call('/join', null, {name:'Maya'})).body.key;
  const guest = (await call('/join', null, {name:'Oliver'})).body.key;
  const before = (await call('', host)).body;
  const browse = key => call('/browse', key, {mode:'marble', skipIntro:true, game:before.game});
  assert.equal((await browse(guest)).status, 403);
  assert.equal((await browse(captain)).status, 204);
  const selected = (await call('', host)).body;
  assert.equal(selected.picker.mode, 'marble');
  assert.equal(selected.mode, 'classic', 'browsing does not manufacture a registered game mode');
  const entry = {game:selected.game, lobbyVersion:selected.lobbyVersion, pickerVersion:selected.picker.version};
  assert.equal((await call('/marble/enter', guest, entry)).status, 403);
  assert.equal((await call('/marble/enter', captain, {...entry, pickerVersion:entry.pickerVersion - 1})).status, 409);
  assert.equal((await call('/marble/enter', captain, {...entry, game:entry.game + 1})).status, 409);
  assert.equal((await call('/browse', host, {mode:'dice', game:entry.game})).status, 204);
  assert.equal((await call('/marble/enter', captain, entry)).status, 409, 'a changed selection cannot open Marble');
  assert.equal((await browse(captain)).status, 204);
  const latest = (await call('', captain)).body;
  const entered = await call('/marble/enter', captain, {...entry, pickerVersion:latest.picker.version});
  assert.equal(entered.status, 200);
  assert.equal(entered.body.canControl, true);
  assert.equal(entered.body.code, code);
  assert.equal(entered.body.phase, 'lobby');
  const during = (await call('', host)).body;
  assert.equal(during.marblePreview, true, 'existing room clients receive the route transition');
  assert.deepEqual(during.players.map(player => player.id).sort(), before.players.map(player => player.id).sort());
  assert.deepEqual(during.night, before.night, 'Marble does not invent playlist results or stars');
  assert.equal((await call('/browse', host, {mode:'classic', game:entry.game})).status, 409);
  assert.equal((await call('/marble/pick', guest, {heat:entered.body.heat, id:1})).status, 200);
  assert.equal((await call('/marble/exit', captain, {heat:entered.body.heat})).status, 200);
  const returned = (await call('', guest)).body;
  assert.equal(returned.player.name, 'Oliver');
  assert.equal(returned.phase, 'lobby');
  assert.equal(returned.marblePreview, undefined);
});

test('shared room API uses existing membership, trusted QR and private controls and returns the same party to its lobby', async t => {
  const {api} = await startServer(t);
  const {status,body:{code,host}} = await api('',null,{mode:'classic',category:'mixed',seconds:0,count:1,marblePreview:true,customQuiz:{title:'One round',questions:[{type:'boolean',prompt:'A square has four sides.',correct:0}]}});
  assert.equal(status,201);
  const call = (suffix,key,body) => api('/'+code+suffix,key,body);
  assert.equal((await call('/marble')).status,403);
  const {body:{key:a}} = await call('/join',null,{name:'A'});
  const {body:{key:b}} = await call('/join',null,{name:'B'});
  const {body:{key:c}} = await call('/join',null,{name:'C'});
  const ordinary = (await call('',a)).body;
  assert.equal(ordinary.marblePreview,true);
  assert.equal((await call('/advance',host,{game:ordinary.game,phase:'lobby',index:0,lobbyVersion:ordinary.lobbyVersion})).status,409);
  const invite = (await call('/marble',host)).body;
  assert.equal(invite.joinUrl,'https://games.example/marble-preview/room.html?room='+code);
  assert.match(invite.qr,/^data:image\/png;base64,/);
  const heat = invite.heat;
  const own = (await call('/marble',a)).body;
  assert.equal(own.canControl,true); assert.equal(own.qr,undefined);
  assert.equal((await call('/marble/pick',a,{heat,id:0})).status,200);
  assert.equal((await call('/marble/pick',b,{heat,id:1})).status,200);
  assert.equal((await call('/marble/start',b,{heat})).status,403);
  assert.equal((await call('/marble/start',a,{heat})).status,200);
  const racingTV = (await call('/marble',host)).body;
  assert.equal(racingTV.qr,undefined); assert.equal(racingTV.joinUrl,undefined);
  // Gravity edition: the old boost/jump routes are refused for spectators and drivers alike.
  assert.equal((await call('/marble/boost',c,{heat,remaining:3})).status,400);
  assert.equal((await call('/marble/boost',b,{heat,id:0,remaining:3})).status,400);
  assert.equal((await call('/marble/jump',b,{heat,remaining:3})).status,400);
  const again = (await call('/marble',b)).body;
  // Two players: Fill the grid (on by default) brings four house marbles, labelled as such.
  assert.equal(again.own,1); assert.equal(again.racers.length,6);
  assert.deepEqual(again.racers.filter(r=>!r.house).map(r=>r.id).sort(),[0,1]);
  assert.ok(again.racers.every(r=>!('finish' in r)));
  assert.equal((await call('/marble/exit',b,{heat})).status,403);
  assert.equal((await call('/marble/exit',host,{heat})).status,200);
  assert.equal((await call('/marble',a)).body.active,false);
  const resumed = (await call('',a)).body;
  assert.equal(resumed.phase,'lobby'); assert.equal(resumed.marblePreview,undefined); assert.equal(resumed.player.id,ordinary.player.id);
  assert.equal((await call('/marble/enter',b,{game:resumed.game,lobbyVersion:resumed.lobbyVersion})).status,403);
  assert.equal((await call('/marble/enter',a,{game:resumed.game,lobbyVersion:ordinary.lobbyVersion})).status,409);
  const reentered = await call('/marble/enter',a,{game:resumed.game,lobbyVersion:resumed.lobbyVersion});
  assert.equal(reentered.status,200);
  assert.equal((await call('/marble/pick',a,{heat,id:0})).status,409);
  assert.equal((await call('/marble/exit',a,{heat:reentered.body.heat})).status,200);
  const advance = async () => {
    const current = (await call('',host)).body;
    assert.equal((await call('/advance',host,{game:current.game,index:current.index,phase:current.phase,lobbyVersion:current.lobbyVersion})).status,204);
  };
  await advance();
  const late = (await call('/join',null,{name:'Late arrival'})).body.key;
  const active = (await call('',a)).body;
  assert.equal(active.phase,'question');
  assert.equal((await call('/marble/enter',host,{game:active.game,lobbyVersion:active.lobbyVersion})).status,409);
  assert.equal((await call('/answer',a,{game:active.game,index:active.index,option:0})).status,204);
  await advance(); await advance();
  const finished = (await call('',host)).body;
  assert.equal(finished.phase,'finished');
  assert.ok(finished.night.standings.length);
  const afterQuiz = await call('/marble/enter',host,{game:finished.game,lobbyVersion:finished.lobbyVersion});
  assert.equal(afterQuiz.status,200);
  assert.equal((await call('/marble/pick',late,{heat:afterQuiz.body.heat,id:0})).status,200,'waiting player is admitted with the original token');
  await call('/marble/exit',a,{heat:afterQuiz.body.heat});
  const back = (await call('',host)).body;
  assert.equal(back.phase,'lobby');
  assert.deepEqual(back.night.standings,finished.night.standings,'entering from finished retains game night results');
  assert.equal(back.playerCount,4);
});

// Colour Circuit seats 30 from 19 December 2026 (crews; docs/BIG_GROUPS_CARD_TABLES_2026-12-19.md), so the smaller
// game here is Turnbuckle Tussle, which keeps eight.
test('a Marble lobby opened from a thirty-seat game keeps its limit, with drivers, spectators and computer players', async t => {
  // Until 19 December 2026 this opened from an eight-seat game and checked Marble widened it to 24 drivers and a
  // spectator. Every game now seats at least thirty at the door, so Marble keeps the bigger game's limit.
  const {api} = await startServer(t);
  const {body:{code,host}} = await api('',null,{mode:'slamdeck',category:'mixed',format:'choice',count:1,seconds:0,playStyle:'individual'});
  const call = (suffix,key,body) => api('/'+code+suffix,key,body);
  const join = name => call('/join',null,{name});
  const captain = (await join('Ada')).body.key;
  for (let i=0;i<7;i++) assert.equal((await call('/computer',host,{game:1,action:'add',level:'medium'})).status,204);
  const lobby = (await call('',host)).body;
  assert.equal(lobby.playerCount,8);
  const entry = await call('/marble/enter',captain,{game:lobby.game,lobbyVersion:lobby.lobbyVersion});
  assert.equal(entry.status,200);
  const {heat} = entry.body;
  // The game's computer seats may yield to people once the lobby fills.
  for (let i=1;i<=22;i++) assert.equal((await join('Driver '+i)).status,201);
  assert.equal((await call('/marble',host)).body.playerCount,30);
  assert.equal((await join('Ada')).status,409);
  assert.equal((await call('/join',null,{name:'Bad avatar',avatar:'bad'})).status,400);
  assert.equal((await call('/join',null,{name:'Bad history',seenQuestions:[false]})).status,400);
  assert.equal((await call('/marble',host)).body.playerCount,30,'a rejected join cannot remove a computer player');
  for (let i=23;i<=29;i++) assert.equal((await join('Driver '+i)).status,201);
  assert.equal((await join('One too many')).status,409);
  assert.equal((await call('/marble/exit',host,{heat})).status,200);
  const back = (await call('',host)).body;
  assert.equal(back.playerCount,30);
  assert.equal(back.computers.benched,7);
  assert.equal((await join('Extra')).status,409,'the game keeps its own seat limit after Marble');
});

test('24 authenticated drivers can run the physical course and an extra phone spectates', async t => {
  const {api,clock} = await startServer(t,true);
  const created = await api('',null,{mode:'potato',category:'mixed',seconds:20,count:5,marblePreview:true});
  const {code,host} = created.body;
  assert.equal(created.status,201);
  const call = (suffix,key,body) => api('/'+code+suffix,key,body);
  const heat = (await call('/marble',host)).body.heat;
  assert.equal(marbleRaceCapacity,24);
  const keys = [];
  for (let i=0; i<=marbleRaceCapacity; i++) {
    const joined = await call('/join',null,{name:'Driver '+(i+1)});
    assert.equal(joined.status,201);
    keys.push(joined.body.key);
    if (i<marbleRaceCapacity) assert.equal((await call('/marble/pick',keys[i],{heat,id:marbles[i].id})).status,200);
  }
  const fan = keys.at(-1);
  assert.equal((await call('/marble/pick',fan,{heat,id:0})).status,409);
  const fanLobby = (await call('/marble',fan)).body;
  assert.equal(fanLobby.capacity,24); assert.equal(fanLobby.spectating,true); assert.equal(fanLobby.canPick,false);
  const start = await call('/marble/start',host,{heat});
  assert.equal(start.status,200);
  assert.equal(start.encoding,'gzip','large grids are compressed for clients accepting gzip');
  const plain = await api('/'+code+'/marble',host,undefined,{'accept-encoding':'identity'});
  assert.equal(plain.encoding,null);
  assert.deepEqual(plain.body,start.body,'negotiation preserves every physics observation');
  const grid = start.body.racers;
  assert.equal(grid.length,24);
  assert.deepEqual(grid.map(r=>r.id).sort((a,b)=>a-b),marbles.map(m=>m.id));
  for (let i=0;i<grid.length;i++) {
    for (let j=0;j<i;j++) {
      const a=grid[i], b=grid[j];
      const distance=Math.hypot(a.stationMeters-b.stationMeters,a.lateralMeters-b.lateralMeters);
      assert.ok(distance >= a.radius+b.radius, 'the starting spheres for '+a.id+' and '+b.id+' overlap');
    }
  }
  await clock(650);
  const snapshots = await Promise.all(keys.map(key=>call('/marble',key)));
  for (const [i,{body}] of snapshots.entries()) {
    assert.deepEqual(body.racers,snapshots[0].body.racers);
    assert.equal(body.own,i<24?marbles[i].id:null);
    assert.equal(body.spectating,i===24);
  }
  assert.equal((await call('/marble/boost',keys[23],{heat,remaining:3})).status,400);
  assert.equal((await call('/marble/jump',fan,{heat,remaining:3})).status,400);
  await clock(30_000);
  const back = (await call('/marble',keys[23])).body;
  assert.equal(back.own,marbles[23].id);
  assert.deepEqual(Object.keys(back.racers.find(r=>r.id===back.own)).filter(k=>/boost|jump/i.test(k)),[],'no charge counts in the snapshot');
  assert.ok(back.racers.every(r=>r.finished || !('finish' in r)));
  await clock(300_000);
  const finish = (await call('/marble',fan)).body;
  assert.equal(finish.phase,'finished'); assert.equal(finish.racers.length,24);
  // The heat ends at the cut-off after the winner (17 December 2026): finishers first, in time order, then any
  // marble still rolling, by distance, with no time.
  const crossed = finish.racers.filter(r=>r.finished);
  assert.ok(crossed.length >= 1 && crossed.every(r=>Number.isFinite(r.finish)));
  assert.deepEqual(finish.racers.slice(0,crossed.length),crossed,'every finisher is placed above every marble still rolling');
  for (const r of finish.racers.slice(crossed.length)) assert.ok(!('finish' in r) && r.progress < 1);
  assert.ok(finish.elapsed <= crossed[0].finish + heatCutoffAfterMs + 17);
  assert.ok(Math.abs(finish.endsAt - Math.ceil((crossed[0].finish + heatCutoffAfterMs)*60/1000 - 1e-9)*1000/60) < 1e-6);
  assert.deepEqual(finish.winners,finish.racers.filter(r=>r.finish===finish.racers[0].finish).map(r=>r.id));
  assert.equal((await call('/marble/rematch',host,{heat})).status,200);
  assert.equal((await call('/marble/pick',fan,{heat:heat+1,id:marbles[23].id})).status,200,'spectator may reserve a marble next race');
});

test('sealed marble grids, coupled heats and finish results resume on a new server clock', async t => {
  const env = {ROOM_SEAL_KEY:randomBytes(32).toString('hex')};
  const old = await startServer(t, true, env);
  const fresh = await startServer(t, true, env);

  async function grid() {
    const {body:{code,host}} = await old.api('',null,{mode:'classic',category:'mixed',count:5,seconds:20,marblePreview:true});
    const path = '/' + code;
    const members = [];
    for (const [id,name] of [[6,'Iris'],[10,'Rowan'],[2,'Jude']]) {
      const {body:{key}} = await old.api(path+'/join',null,{name});
      assert.equal((await old.api(path+'/marble/pick',key,{heat:1,id})).status,200);
      members.push(key);
    }
    return {code,path,host,members};
  }

  async function carry(room) {
    const {path,host,members} = room;
    const firstCopy = await old.api(path+'/keep',host);
    assert.equal(firstCopy.status,200);
    const {faces,digest} = firstCopy.body;
    let copy = firstCopy.body;
    // A presence update can publish between HTTP requests even with physics held.
    // Follow an explicitly newer revision, just as the TV does, then require a cache hit.
    for (let poll=0; ; poll++) {
      for (const key of [host,...members]) assert.ok(!JSON.stringify(copy).includes(key));
      const conditional = await old.api(path+'/keep?revision='+copy.revision+'&faces='+digest,host);
      if (conditional.status === 204) break;
      assert.equal(conditional.status,200);
      assert.ok(conditional.body.revision > copy.revision,'replacement copy must be newer');
      assert.equal(conditional.body.digest,digest);
      assert.equal(conditional.body.faces,undefined,'unchanged portraits stay cached');
      assert.ok(poll < 2,'the settled room must return 204 for its current revision');
      copy = conditional.body;
    }
    const sealed = copy.room;
    assert.equal((await old.api(path+'/keep',members[0])).status,404);
    assert.equal((await fresh.api(path+'/marble',members[1])).body.restoring,true);
    assert.equal((await fresh.api('/restore',members[0],{room:sealed,faces})).status,403);
    assert.equal((await fresh.api('/restore',host,{room:sealed,faces})).status,201);
    assert.equal((await fresh.api('/restore',host,{room:sealed,faces})).body.restored,false);
  }

  const lobby = await grid();
  await carry(lobby);
  const queued = (await fresh.api(lobby.path+'/marble',lobby.host)).body;
  assert.deepEqual(queued.picks.map(p=>p.id),[6,10,2]);
  assert.ok(queued.joinUrl.endsWith('room='+lobby.code) && queued.qr.startsWith('data:image/png'));
  assert.equal((await fresh.api(lobby.path+'/marble/start',lobby.members[1],{heat:1})).status,403);
  assert.equal((await fresh.api(lobby.path+'/marble/start',lobby.host,{heat:1})).status,200);

  const heat = await grid();
  const path = heat.path+'/marble', [driver] = heat.members;
  await old.clock(9000);
  await old.api(path+'/start',heat.host,{heat:1});
  assert.equal((await old.api(path+'/boost',driver,{heat:1,remaining:3})).status,400);
  const initial = (await old.api(heat.path+'/keep',heat.host)).body;
  await old.clock(32013);
  const continuing = await old.api(heat.path+'/keep?revision='+initial.revision+'&faces='+initial.digest,heat.host);
  assert.equal(continuing.status,200,'the rolling field earns a fresh checkpoint without another input');
  assert.equal(continuing.body.faces,undefined,'unchanged portraits are not resent');
  const before = (await old.api(path,driver)).body;
  await fresh.clock(241);
  await carry(heat);
  const resumed = (await fresh.api(path,driver)).body;
  assert.equal(resumed.heat,before.heat);
  assert.equal(resumed.own,6);
  assert.equal(resumed.elapsed,before.elapsed);
  assert.ok(resumed.clockVersion>before.clockVersion);
  assert.deepEqual(resumed.racers,before.racers);
  for (const [server,time] of [[old,37229],[fresh,5457]]) {
    await server.clock(time);
    assert.equal((await server.api(path+'/jump',driver,{heat:1,remaining:2})).status,400);
  }
  await old.clock(220000);
  await fresh.clock(188228);
  const firstFinish = (await old.api(path,driver)).body;
  const secondFinish = (await fresh.api(path,driver)).body;
  assert.equal(secondFinish.phase,'finished');
  assert.deepEqual(secondFinish.racers,firstFinish.racers,'same crossings, placements and collisions after resuming');
  assert.deepEqual(secondFinish.winners,firstFinish.winners);

  const final = await grid();
  await old.api(final.path+'/marble/start',final.host,{heat:1});
  await old.clock(420000);
  const complete = (await old.api(final.path+'/marble',final.host)).body;
  await carry(final);
  const restored = (await fresh.api(final.path+'/marble',final.host)).body;
  assert.equal(restored.phase,'finished');
  assert.deepEqual(restored.racers,complete.racers);
  const next = (await fresh.api(final.path+'/marble/rematch',final.host,{heat:1})).body;
  assert.equal(next.heat,2);
  assert.deepEqual(next.picks,[]);
  assert.equal((await fresh.api(final.path+'/marble/pick',final.members[1],{heat:1,id:3})).status,409);
  assert.equal((await fresh.api(final.path+'/marble/pick',final.members[1],{heat:2,id:3})).body.own,3);

  const quiet = await grid();
  const held = (await old.api(quiet.path+'/keep',quiet.host)).body;
  await old.clock({wallOffset:11*60000});
  const renewed = await old.api(quiet.path+'/keep?revision='+held.revision+'&faces='+held.digest,quiet.host);
  assert.equal(renewed.status,200,'the open TV refreshes a quiet starting grid before the copy expires');
  await fresh.clock({wallOffset:21*60000});
  assert.equal((await fresh.api('/restore',quiet.host,{room:held.room,faces:held.faces})).status,410);
  assert.equal((await fresh.api('/restore',quiet.host,{room:renewed.body.room,faces:held.faces})).status,201);
});

// The heat cut-off (17 December 2026) across the sealed room handover: a heat that is between the winner
// finishing and the cut-off resumes on a new server, counts down to the same instant and ends with the same
// finishers, the same marbles still rolling and the same order as the old server would have given.
test('a heat sealed between the winner and the cut-off resumes and ends with the same result', async t => {
  const env = {ROOM_SEAL_KEY:randomBytes(32).toString('hex')};
  const old = await startServer(t, true, env);
  const fresh = await startServer(t, true, env);
  const {body:{code,host}} = await old.api('',null,{mode:'classic',category:'mixed',count:5,seconds:20,marblePreview:true});
  const path = '/' + code;
  const members = [];
  for (const marble of marbles) {
    const {body:{key}} = await old.api(path+'/join',null,{name:'Racer '+marble.id});
    assert.equal((await old.api(path+'/marble/pick',key,{heat:1,id:marble.id})).status,200);
    members.push(key);
  }
  await old.clock(1000);
  assert.equal((await old.api(path+'/marble/start',host,{heat:1})).status,200);
  let view;
  for (let ms = 38000; ; ms += 3000) {
    await old.clock(1000 + ms);
    view = (await old.api(path+'/marble',members[0])).body;
    if (view.winners.length) break;
    assert.ok(ms < 150000,'someone finishes');
  }
  assert.equal(view.phase,'racing','the field is still rolling inside the countdown');
  assert.ok(Number.isFinite(view.endsAt) && view.endsAt > view.elapsed);
  await old.clock(1000 + view.elapsed + 4000);
  const before = (await old.api(path+'/marble',members[3])).body;
  assert.equal(before.phase,'racing');
  const copy = (await old.api(path+'/keep',host)).body;
  await fresh.clock(500);
  assert.equal((await fresh.api('/restore',host,{room:copy.room,faces:copy.faces})).status,201);
  const resumed = (await fresh.api(path+'/marble',members[3])).body;
  assert.equal(resumed.phase,'racing');
  assert.equal(resumed.endsAt,before.endsAt,'the same cut-off instant after the handover');
  assert.deepEqual(resumed.racers,before.racers);
  await old.clock(500000);
  await fresh.clock(500000);
  const oldEnd = (await old.api(path+'/marble',members[5])).body;
  const freshEnd = (await fresh.api(path+'/marble',members[5])).body;
  assert.equal(freshEnd.phase,'finished');
  // The grid is drawn at random here, so in some heats every marble crosses inside the countdown; the heat then
  // ends at the last finish. Otherwise it ends exactly at the cut-off. (Stragglers placed by distance are
  // covered with fixed seeds in test/marble-heat-finish.test.js.)
  if (freshEnd.racers.some(row => !row.finished)) assert.equal(freshEnd.elapsed,freshEnd.endsAt,'ended at the cut-off');
  else assert.ok(freshEnd.elapsed <= freshEnd.endsAt,'everyone crossed before the cut-off, so the heat ended at the last finish');
  assert.equal(freshEnd.elapsed,oldEnd.elapsed,'both servers end the heat at the same instant');
  assert.deepEqual(freshEnd.racers,oldEnd.racers,'same finishers, same stragglers, same order');
  assert.deepEqual(freshEnd.winners,oldEnd.winners);
});
