import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceHeat, boostGates, charges, createHeat, finishTime, hazards, inGate, marbleRaceCapacity,
  marbles, planOpponents, practiceFieldIds, progressAt, sectorAt, sectors, standings, stepMs, useBoost, useJump,
} from '../public/marble-preview/heat.js';
import {courseLength, floorAt, roadPlan, roadProfile} from '../public/marble-preview/course-profile.js';

function randomSeed(seed) {
  return () => ((seed = (Math.imul(1664525,seed) + 1013904223) >>> 0) / 4294967296);
}

const allIds = marbles.map(marble => marble.id);

test('all twelve distinct designs work in rooms; practice randomly seats three other racers', () => {
  assert.equal(marbleRaceCapacity, 12);
  for (const key of ['id','mark','pattern','color','name']) {
    assert.equal(new Set(marbles.map(marble => marble[key])).size, marbleRaceCapacity);
  }
  for (const {id} of marbles) {
    const ids = practiceFieldIds(id,randomSeed(859));
    assert.equal(ids[0],id);
    assert.equal(ids.length,4);
    assert.equal(new Set(ids).size,4);
    assert.deepEqual(createHeat(randomSeed(144),ids).map(racer => racer.id),ids);
  }
  assert.deepEqual(createHeat(randomSeed(359),[11,-1,6,11,4,12,2]).map(r=>r.id),[11,6,4,2]);
  assert.equal(createHeat(randomSeed(9)).length,4);
  assert.deepEqual(standings(createHeat(randomSeed(20),[]),0),[]);
});

test('physical starting grid fits all 12 without overlap; the design is mechanically cosmetic', () => {
  const a = createHeat(randomSeed(72),allIds);
  const b = createHeat(randomSeed(72),[...allIds].reverse());
  const c = createHeat(randomSeed(678),allIds);
  assert.notDeepEqual(a.map(r=>[r.body.s,r.body.x]),c.map(r=>[r.body.s,r.body.x]));
  for (const [i,{body}] of a.entries()) {
    for (const {body:other} of a.slice(i+1)) {
      assert.ok(Math.hypot(body.s-other.s,body.x-other.x) >= body.radius+other.radius);
    }
  }
  for (const field of [a,b]) advanceHeat(field,6800);
  const stateBySlot = field=>field.map(({body})=>[body.s,body.x,body.y,body.vs,body.vx,body.vy,body.marbleContacts]);
  assert.deepEqual(stateBySlot(a),stateBySlot(b));
});

test('three independent charges of each kind respect cooldowns, contact and eligibility feedback', () => {
  const field = createHeat(randomSeed(27),[9]), [racer] = field;
  const view = t=>standings(field,t)[0];
  const fresh = view(0);
  assert.deepEqual([fresh.canBoost,fresh.canJump,fresh.boostsLeft,fresh.jumpsLeft],[true,true,3,3]);
  for (const invalid of [NaN,-1,Infinity]) {
    assert.equal(useBoost(racer,invalid),false);
    assert.equal(useJump(racer,invalid),false);
  }
  assert.ok(useBoost(racer,0));
  assert.ok(useJump(racer,0));
  assert.equal(useJump(racer,0),false);
  assert.equal(useBoost(racer,0),false);
  const airborne = view(220);
  assert.ok(airborne.height>.2 && airborne.jumping && airborne.boosting && !airborne.grounded);
  assert.equal(airborne.canJump,false);
  assert.equal(airborne.canBoost,false);
  assert.equal(useBoost(racer,219),false); // stale command
  for (let t=250;t<=11000;t+=50) {
    const row = view(t);
    if (row.canBoost) assert.ok(useBoost(racer,t));
    if (row.canJump) assert.ok(useJump(racer,t));
  }
  assert.equal(racer.boosts.length,charges);
  assert.equal(racer.jumps.length,charges);
  assert.deepEqual([view(11000).canJump,view(11000).canBoost],[false,false]);
  assert.equal(useBoost(racer,11000),false);
  assert.equal(useJump(racer,11000),false);
  assert.deepEqual(standings(createHeat(randomSeed(27),[9]),0),[fresh]);
});

test('boost gates amplify thrust only where the racer actually activates it', () => {
  const onGate = createHeat(randomSeed(45),[0]);
  const offGate = createHeat(randomSeed(45),[0]);
  assert.equal(inGate(0),false);
  assert.equal(inGate(boostGates[0]),true);
  onGate[0].body.s = boostGates[0]*courseLength;
  assert.ok(useBoost(onGate[0],0));
  assert.ok(useBoost(offGate[0],0));
  assert.ok(onGate[0].body.boostPower>offGate[0].body.boostPower);
  assert.equal(onGate[0].boosts[0].gain,1);
  assert.equal(offGate[0].boosts[0].gain,0);
});

test('the same inputs yield identical coupled observations across frame rates and reconnect gaps', () => {
  function run(dense) {
    const random = randomSeed(760);
    const field = createHeat(random,[11,2,8,4]);
    planOpponents(field,random,new Set([11,8]));
    const actions = [[0,useJump],[230,useBoost],[3000,useJump],[4550,useBoost],[8300,useJump],[9000,useBoost]];
    let previous = 0;
    for (const [now,act] of actions) {
      if (dense) for (let t=previous; t<now; t+=16.7) standings(field,t);
      act(field[0],now);
      previous = now;
    }
    if (dense) for (let t=previous; t<125000; t+=47) advanceHeat(field,t);
    const rows = standings(field,125000);
    assert.ok(rows.every(r=>r.finished));
    assert.deepEqual(rows.map(r=>r.finish),[...rows].map(r=>r.finish).sort((a,b)=>a-b));
    assert.equal(field[2].boosts.length+field[2].jumps.length,0);
    const bots=[field[1],field[3]];
    assert.ok(bots.every(r=>r.boosts.length===charges && r.jumps.length>0 && r.jumps.length<=charges));
    return {rows,actions:field.map(r=>[r.boosts,r.jumps])};
  }
  assert.deepEqual(run(true),run(false));
});

test('pending future outcomes stay private and finish is recorded once at a physical crossing', () => {
  const field = createHeat(randomSeed(77),[4,9]);
  const [first,second] = field;
  assert.equal(finishTime(first),null);
  const row = standings(field,0)[0];
  assert.equal(row.lastCollision,null);
  assert.equal(row.lastHazard,null);
  assert.equal(row.finish,null);
  assert.equal(row.nextHazard.id,hazards[0].id);
  assert.equal(row.sector,sectorAt(0));
  assert.equal('outcome' in row.nextHazard,false);
  Object.assign(first.body,{s:courseLength-.025,vs:5});
  Object.assign(second.body,{s:courseLength-.06,vs:5,x:1});
  const result = standings(field,stepMs);
  assert.deepEqual(result.map(r=>r.id),[4,9]);
  assert.ok(result[0].finish>0 && result[0].finish<result[1].finish && result[1].finish<stepMs);
  assert.equal(result[0].nextHazard,null);
  assert.equal(result[0].canJump,false);
  assert.equal(result[0].canBoost,false);
  assert.equal(progressAt(first,stepMs),1);
  assert.deepEqual(standings(field,125000),result);
  assert.equal(useBoost(first,125000),false);
});

test('solid marbles exchange momentum on contact and airborne marbles can pass over each other', () => {
  function meet(verticalSeparation) {
    const field=createHeat(randomSeed(302),[9,1]), [left,right]=field;
    Object.assign(left.body,{s:4,x:-.165,y:verticalSeparation,vs:4,vx:1.6,vy:0,grounded:!verticalSeparation});
    Object.assign(right.body,{s:4,x:.165,y:0,vs:4,vx:-1.6,vy:0,grounded:true});
    advanceHeat(field,stepMs);
    return [left.body,right.body];
  }
  const [left,right]=meet(0);
  assert.ok(left.vx<0 && right.vx>0);
  assert.equal(left.lastCollision.type,'marble');
  assert.equal(left.lastCollision.otherId,1);
  assert.equal(right.lastCollision.otherId,9);
  assert.equal(left.marbleContacts,1);
  const [over,under]=meet(1);
  assert.equal(over.marbleContacts+under.marbleContacts,0);
  assert.ok(over.y>.95 && over.vx>0 && under.vx<0);
});

test('a curb rebounds an outward-moving ball; jumping can physically clear a swinging hurdle', () => {
  const rail=createHeat(randomSeed(91),[5]);
  const {body}=rail[0];
  body.s=3;
  body.x=roadProfile(body.s/courseLength).width/2-body.radius-.001;
  body.vx=2;
  advanceHeat(rail,stepMs);
  assert.ok(body.vx<0 && body.railContacts===1);
  assert.equal(body.lastCollision.type,'rail');

  function approach(jump) {
    const field=createHeat(randomSeed(90),[5]);
    Object.assign(field[0].body,{s:hazards[0].at*courseLength-1.6,vs:5.5,x:0,vx:0,vy:0});
    if (jump) assert.ok(useJump(field[0],0));
    let angle=0;
    let receipt;
    for (let t=0;t<1800;t+=16) {
      const [row]=standings(field,t);
      angle=Math.max(angle,row.gateAngles?.[0]??0);
      if (row.lastHazard) receipt=row.lastHazard;
    }
    return {angle,receipt};
  }
  const grounded=approach(false), airborne=approach(true);
  assert.equal(grounded.receipt.outcome,'hit');
  assert.ok(grounded.angle>.05);
  assert.equal(airborne.receipt.outcome,'cleared');
  assert.equal(airborne.angle,0);
});

test('an open gap uses actual approach speed, air time, and recovery', () => {
  const index=hazards.findIndex(h=>h.kind==='gap'), gap=hazards[index];
  function cross(speed,jump) {
    const field=createHeat(randomSeed(52),[8]);
    Object.assign(field[0].body,{s:gap.from*courseLength-1.85,x:0,vs:speed,vx:0,vy:0,nextFeature:index});
    if (jump) assert.ok(useJump(field[0],0));
    let lowest=0;
    for (let t=0;t<=4000;t+=20) {
      const [row]=standings(field,t);
      lowest=Math.min(lowest,row.height);
      if (row.lastHazard?.id===gap.id) return {row,lowest,t};
    }
    assert.fail('the first gap remained unresolved');
  }
  const miss=cross(4,false), cleared=cross(4,true), fast=cross(6,false);
  assert.equal(miss.row.lastHazard.outcome,'hit');
  assert.ok(miss.lowest<-.2);
  assert.ok(miss.row.grounded && miss.row.stationMeters>=gap.to*courseLength);
  assert.equal(cleared.row.lastHazard.outcome,'cleared');
  assert.equal(fast.row.lastHazard.outcome,'cleared');
  assert.ok(miss.t>cleared.t);
});

test('the road never folds over an inside curb and a twelve-marble pack remains separated in the first chicane', () => {
  for (let i=0;i<=4000;i++) {
    const {width,curvature}=roadProfile(i/4000);
    assert.ok(Math.abs(curvature)*width/2 < 1, 'inside edge must still run forwards');
  }
  // A field from this seed previously passed through itself near station 82 m,
  // despite looking separated when comparing centreline stations alone.
  const field=createHeat(randomSeed(41),allIds);
  for (let t=12500;t<=17000;t+=50) {
    const rows=standings(field,t);
    const centres=rows.map(row=>{
      const p=row.stationMeters/courseLength, frame=roadPlan(p);
      return [frame.x+frame.dz*row.lateralMeters, frame.z-frame.dx*row.lateralMeters,
        floorAt(p,row.lateralMeters)+row.radius+row.height];
    });
    for (let i=1;i<rows.length;i++) for (let j=0;j<i;j++) {
      const distance=Math.hypot(...centres[i].map((v,k)=>v-centres[j][k]));
      assert.ok(distance>=(rows[i].radius+rows[j].radius)*.90,'marbles substantially intersected in world space');
    }
  }
});

test('seeded live twelve-racer heats reach all nine sectors and seven obstacles with genuine contact', () => {
  assert.ok(courseLength>380);
  for (let seed=1;seed<=4;seed++) {
    const field=createHeat(randomSeed(seed),allIds), visited=new Set(), receipts=new Set();
    let done=false;
    for (let t=0;t<=130000;t+=200) {
      const rows=standings(field,t);
      for (const row of rows) {
        assert.ok(Number.isFinite(row.height) && Number.isFinite(row.velocity.forward));
        visited.add(row.sector.name);
        if (row.lastHazard) receipts.add(row.lastHazard.id);
        if (!row.finished) assert.equal(row.finish,null);
      }
      if (rows.every(row=>row.finished)) {done=true;break;}
    }
    assert.ok(done);
    assert.equal(visited.size,sectors.length);
    assert.equal(receipts.size,hazards.length);
    assert.ok(field.some(r=>r.body.marbleContacts>0));
    assert.ok(field.some(r=>r.body.railContacts>0));
    assert.ok(field.every(r=>r.boosts.length+r.jumps.length===0)); // no implicit AI in rooms
  }
});
