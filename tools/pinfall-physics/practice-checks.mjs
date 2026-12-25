import assert from 'node:assert/strict';
import {test} from 'node:test';
import {once} from 'node:events';
import {createPractice,practiceLaunch} from './practice.mjs';
import {makePreview} from './practice-server.mjs';
import {simulateWeightedThrow,PHYSICS} from './simulate.mjs';
import {rackPins} from '../../public/strike-sim.js';
import {zoneFor} from '../../public/strike-meters.js';

const zone=zoneFor(.7);
test('perfect release stays straight, early bends left, late bends right monotonically for every spot',()=>{
  for(const spot of [-.38,0,.38]){
    const get=power=>practiceLaunch({spot,aim:.15,power,zone});
    assert.equal(get(zone.lo).drift,0);assert.equal(get(zone.hi).drift,0);
    assert.equal(get(.7).drift,0);assert.equal(get(.7).perfect,true);
    assert.ok(get(.2).drift<get(.5).drift&&get(.5).drift<0);
    assert.ok(get(1).drift>get(.9).drift&&get(.9).drift>0);
    assert.ok(get(.2).vy<get(.7).vy&&get(1).vy>get(.7).vy);
    assert.throws(()=>get(1.1));
  }
  assert.equal(PHYSICS.ballMass,6.35);assert.equal(PHYSICS.pinMass,1.59);
});
const fake=(pins,knocked,{settled=true,move=false}={})=>{
  const out=pins.map((p,i)=>({...p,x:p.x+(move&&i===0?.001:0),down:i<knocked}));
  const pose=[0,.1085,0,0,0,0,1];
  const frame={t:0,ball:pose,pins:pins.map(p=>[p.x,0,p.y,0,0,0,1])};
  return {settled,ticks:1,knocked,gutter:knocked===0,pins:out,frames:[frame,{...frame,t:1,pins:out.map(p=>[p.x,0,p.y,0,0,0,1])}]};
};
test('server counts once, keeps standing pins on the spare delivery and resolves existing scoring bonuses',async()=>{
  const hits=[7,3,10,9,1,10];
  const p=createPractice({seed:12,run:async({pins})=>fake(pins,hits.shift())});
  const input={revision:0,aim:0,power:.7,knocked:10};
  const first=await p.bowl(input);assert.equal(first.status,200);assert.equal(first.state.last.knocked,7);
  assert.deepEqual(first.state.rack.map(pin=>pin.n),[8,9,10]);
  const repeat=await p.bowl(input);assert.equal(repeat.duplicate,true);assert.equal(repeat.state.revision,1);
  assert.equal((await p.bowl({...input,aim:.1})).status,409);
  assert.equal((await p.bowl({revision:1,aim:1.1,power:.7})).status,400);
  for(let i=1;i<=5;i++){const r=await p.bowl({revision:i,aim:0,power:.7});assert.equal(r.status,200);}
  const s=p.snapshot();assert.equal(s.card.complete,true);assert.equal(s.card.total,60);assert.equal(s.rack.length,0);
  assert.equal((await p.bowl({revision:6,aim:0,power:.7})).status,409);
  assert.equal(p.reset({revision:6}).state.card.total,0);
  assert.equal(p.snapshot().revision,7);
});
test('a zero-fall ball preserves a nudged standing rack, and rejected physics never changes the score',async()=>{
  let attempts=0;
  const p=createPractice({seed:1,run:async({pins})=>{attempts++;return fake(pins,0,{settled:attempts!==1,move:true});}});
  const initial=p.snapshot();
  assert.equal((await p.bowl({revision:0,aim:0,power:0})).status,422);
  assert.equal(p.snapshot().revision,0);
  assert.deepEqual(p.snapshot().rack,initial.rack);
  const r=await p.bowl({revision:0,aim:0,power:0});assert.equal(r.status,200);
  assert.equal(r.state.card.next.standing,10);
  assert.ok(r.state.rack[0].x!==initial.rack[0].x);
});
test('concurrent bowl or reset cannot mutate a pending throw',async()=>{
  let settle;
  const p=createPractice({seed:3,run:({pins})=>new Promise(resolve=>settle=()=>resolve(fake(pins,6)))});
  const first=p.bowl({revision:0,aim:0,power:.7});
  assert.equal(p.snapshot().pending,true);
  assert.equal((await p.bowl({revision:0,aim:0,power:.7})).status,409);
  assert.equal(p.reset({revision:0}).status,409);
  settle();assert.equal((await first).status,200);
  assert.equal(p.snapshot().pending,false);
});
test('HTTP practice is explicit, same-origin and cannot submit client scoring',async()=>{
  const p=createPractice({seed:1,run:async({pins})=>fake(pins,4)});
  const server=makePreview({practice:p});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const post=(origin,body)=>fetch(base+'/api/bowl',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
  try {
    const page=await fetch(base+'/');assert.equal(page.status,200);assert.match(await page.text(),/Physics practice/);
    assert.equal((await fetch(base+'/practice-ui.mjs')).status,200);
    assert.equal((await fetch(base+'/public/strike-meters.js')).status,200);
    assert.equal((await fetch(base+'/api/state')).status,200);
    assert.equal((await post('https://example.invalid',{revision:0,aim:0,power:.7})).status,403);
    const shot=await post(base,{revision:0,aim:0,power:.7,pins:10});
    assert.equal(shot.status,200);const body=await shot.json();assert.equal(body.last.knocked,4);
    assert.equal((await post(base,{revision:0,aim:0,power:.7})).status,200);
    assert.equal((await (await fetch(base+'/api/state')).json()).revision,1);
  } finally {server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
test('actual Rapier preview uses authoritative poses and score through the second ball',async()=>{
  const p=createPractice({seed:8});
  for(let i=0;i<2;i++){
    const s=p.snapshot(),aim=Math.max(-1,Math.min(1,(.095-s.setup.spot)/.5));
    const r=await p.bowl({revision:s.revision,aim,power:s.setup.zone.centre});
    assert.equal(r.status,200,r.error);
    assert.equal(r.state.last.replay[0].t,0);assert.ok(r.state.last.replay.length>1);
    assert.equal(r.state.last.down.length,r.state.last.knocked);
    assert.ok(r.state.card.next?.standing===r.state.rack.length);
  }
});
test('physical miss sweep settles and avoids an all-strike result',async()=>{
  const got=[],groups={};
  for(const spot of [-.2,0,.2])for(const power of [.3,.7,1])for(const target of [-.32,0,.095,.32]){
    const aim=Math.max(-1,Math.min(1,(target-spot)/.5));
    const r=await simulateWeightedThrow({launch:practiceLaunch({spot,aim,power,zone})});
    assert.equal(r.settled,true,JSON.stringify({spot,power,target,ticks:r.ticks}));
    const g=groups[power]??={shots:0,strikes:0,gutters:0};
    g.shots++;g.strikes+=Number(r.knocked===10);g.gutters+=Number(r.gutter);got.push(r.knocked);
  }
  assert.ok(new Set(got).size>=3);assert.ok(got.some(n=>n<10));assert.ok(got.some(n=>n===0));
  console.log('Weighted preview 36-shot synthetic grid:',JSON.stringify(groups));
});
