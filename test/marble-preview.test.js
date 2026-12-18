// Gravity edition (6 December 2026). The boost, jump, gate and gap tests were
// replaced by determinism, fairness, stuck-marshal and recovery tests; the
// physics, privacy and separation coverage is kept.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as heat from '../public/marble-preview/heat.js';
import {
  advanceHeat, createHeat, createHeatWorld, finishTime, hazards, marbleRaceCapacity,
  marbles, practiceFieldIds, progressAt, sectorAt, sectors, seededRandom, standings, stepMs,
} from '../public/marble-preview/heat.js';
import {courseLength, floorAt, roadPlan, roadProfile} from '../public/marble-preview/course-profile.js';
import {crosswind, stuckCapMs, stuckMs} from '../public/marble-preview/dynamics.js';

const randomSeed = seededRandom;
// Keep the original twelve-racer seeds and course fingerprints independent of catalogue growth.
const allIds = marbles.slice(0, 12).map(marble => marble.id);
// Physics checks run every marble to the line: the heat cut-off (17 December 2026) is tested in marble-heat-finish.test.js.
const noCutoff = {cutoffAfterMs:null};

test('all 24 distinct designs work in rooms; practice randomly seats three other racers', () => {
  assert.equal(marbleRaceCapacity, 24);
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
  assert.deepEqual(createHeat(randomSeed(359),[11,-1,6,11,4,24,2]).map(r=>r.id),[11,6,4,2]);
  assert.equal(createHeat(randomSeed(9)).length,4);
  assert.deepEqual(standings(createHeat(randomSeed(20),[]),0),[]);
});

test('all 24 designs are cosmetic through the finish on every course', () => {
  // Exercise every crossing, including marbles that a timed room would place by distance at the cut-off.
  const ids = marbles.map(marble => marble.id);
  for (const course of heat.courseIds) {
    const results = skins => {
      const racers = createHeat(randomSeed(28761), skins, course, noCutoff);
      const rows = standings(racers, 300_000);
      assert.equal(rows.length, 24);
      assert.ok(rows.every(row => row.finished && Number.isFinite(row.finish)), course);
      return rows.map(row => [row.slot, row.finish]);
    };
    assert.deepEqual(results(ids), results([...ids].reverse()), course + ': changing designs must not change who wins or when');
  }
});

test('physical starting grid fits all 12 on one line without overlap; the design is mechanically cosmetic', () => {
  const a = createHeat(randomSeed(72),allIds);
  const b = createHeat(randomSeed(72),[...allIds].reverse());
  const c = createHeat(randomSeed(678),allIds);
  assert.notDeepEqual(a.map(r=>[r.body.s,r.body.x]),c.map(r=>[r.body.s,r.body.x]));
  // One start line, with the outside cells staggered up to .15 m forward (8 December 2026).
  assert.ok(a.every(r=>r.body.s>=0 && r.body.s<=.15+1e-9),'one common start line');
  assert.ok(Math.min(...a.map(r=>r.body.s))<.02,'the centre cells stand on the line');
  for (const [i,{body}] of a.entries()) {
    for (const {body:other} of a.slice(i+1)) {
      assert.ok(Math.hypot(body.s-other.s,body.x-other.x) >= body.radius+other.radius);
    }
  }
  for (const field of [a,b]) advanceHeat(field,6800);
  const stateBySlot = field=>field.map(({body})=>[body.s,body.x,body.y,body.vs,body.vx,body.vy,body.marbleContacts]);
  assert.deepEqual(stateBySlot(a),stateBySlot(b));
});

test('gravity edition: there are no controls, charges or computer plans anywhere in a heat', () => {
  for (const name of ['useBoost','useJump','planOpponents','boostGates','inGate','charges','jumpWindowMs'])
    assert.equal(name in heat,false,name+' is gone');
  const [row]=standings(createHeat(randomSeed(3),[0,1]),1000);
  for (const key of ['boostsLeft','jumpsLeft','canBoost','canJump','boosting','jumping','jumpHeight'])
    assert.equal(key in row,false,key+' is not in the public snapshot');
});

test('a fixed seed always gives the same finishing order and times, whatever the frame rate or reconnect gaps', () => {
  function run(seed,mode) {
    const world=createHeatWorld(randomSeed(seed),allIds,undefined,noCutoff);
    if (mode==='dense') for (let t=0;t<120000;t+=16.7) standings(world.racers,t);
    else if (mode==='gaps') for (const t of [450,9000,9001,31234,60000,90000]) advanceHeat(world.racers,t);
    const rows=standings(world.racers,120000);
    assert.ok(rows.every(r=>r.finished),'every marble finishes');
    return rows.map(r=>[r.id,r.finish]);
  }
  for (const seed of [11,2026]) {
    const once=run(seed,'skip');
    assert.deepEqual(run(seed,'skip'),once);
    assert.deepEqual(run(seed,'dense'),once);
    assert.deepEqual(run(seed,'gaps'),once);
  }
  assert.notDeepEqual(run(11,'skip').map(r=>r[0]),run(2026,'skip').map(r=>r[0]),'different seeds give different races');
});

test('a fair start: every grid cell wins and places alike over many twelve-marble heats', () => {
  const heats=72, wins=new Array(12).fill(0), place=new Array(12).fill(0);
  for (let seed=1;seed<=heats;seed++) {
    const world=createHeatWorld(randomSeed(seed*104729),allIds,undefined,noCutoff);
    standings(world.racers,130000);
    const order=[...world.racers].sort((a,b)=>a.body.finish-b.body.finish);
    assert.ok(order.every(r=>r.body.finish!=null));
    assert.equal(new Set(world.racers.map(r=>r.body.cell)).size,12,'one marble per cell');
    wins[order[0].body.cell]++;
    order.forEach((r,i)=>{place[r.body.cell]+=i+1;});
  }
  // Expected: 6 wins and a mean place of 6.5 per cell. The bounds are loose so
  // only a real bias (the old two-row grid won 83% from the front) fails.
  assert.ok(Math.max(...wins)<=16,'no cell dominates: '+wins);
  for (const total of place) assert.ok(total/heats>4.6 && total/heats<8.4,'mean place by cell: '+place.map(v=>(v/heats).toFixed(2)));
});

test('the stuck marshal returns a trapped marble to an open lane further on; nobody is eliminated', () => {
  assert.ok(stuckMs<stuckCapMs);
  const world=createHeatWorld(randomSeed(5),[3,7],undefined,noCutoff);
  const {body}=world.racers[0];
  // Hold the marble still in the first peg field, as if wedged in a pocket.
  const pocket=hazards.find(h=>h.kind==='pegs').from*courseLength+.4;
  let t=0;
  while (!body.recoveries && t<stuckCapMs+2000) {
    Object.assign(body,{s:pocket,x:.21,vs:0,vx:0,vy:0,y:0});
    t+=stepMs;
    advanceHeat(world.racers,t);
  }
  assert.equal(body.recoveries,1);
  assert.equal(body.lastRecovery.reason,'stuck');
  assert.ok(t>=stuckMs && t<=stuckMs+500,'released soon after '+stuckMs+' ms, at '+t.toFixed(0));
  assert.ok(body.s>pocket && body.s<pocket+1,'placed a little further on');
  assert.ok(Math.abs(body.x)<=roadProfile(body.s/courseLength).width/2-body.radius,'placed on the road');
  assert.ok(body.vs>0 && body.finish===null);
  assert.ok(standings(world.racers,130000).every(r=>r.finished),'the trapped marble still finishes');
});

test('a marble knocked off the track is put back on the road and keeps racing', () => {
  const world=createHeatWorld(randomSeed(8),[2,4],undefined,noCutoff);
  const {body}=world.racers[0];
  const s=40, half=roadProfile(s/courseLength).width/2;
  Object.assign(body,{s,furthest:s,x:half+.5,vx:1,vs:3,y:-.3,vy:-2,grounded:false});
  let t=0, sawRecovering=false;
  while (!body.recoveries && t<3000) {
    t+=50;
    const row=standings(world.racers,t).find(r=>r.id===2);
    sawRecovering ||= row.recovering;
  }
  assert.ok(sawRecovering,'the snapshot says the marble is coming back');
  assert.equal(body.lastRecovery.reason,'fall');
  assert.ok(body.s>=s && Math.abs(body.x)<=roadProfile(body.s/courseLength).width/2);
  assert.ok(standings(world.racers,130000).every(r=>r.finished));
});

test('crosswind fans blow the pack both ways on a clock every viewer shares', () => {
  const fan=hazards.find(h=>h.kind==='fan'), mid=(fan.from+fan.to)/2*courseLength;
  assert.equal(crosswind(fan.from*courseLength-1,500),0);
  const quarter=fan.period/4;
  assert.ok(crosswind(mid,quarter)>2 && crosswind(mid,3*quarter)<-2);
  assert.ok(Math.abs(crosswind(mid,quarter)-crosswind(mid,quarter+fan.period))<1e-9);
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
  assert.equal(progressAt(first,stepMs),1);
  assert.deepEqual(standings(field,125000),result);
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

test('a curb rebounds an outward-moving ball; a swinging bar is a real obstacle that a rolling ball pushes open', () => {
  const rail=createHeat(randomSeed(91),[5]);
  const {body}=rail[0];
  body.s=50;
  body.x=roadProfile(body.s/courseLength).width/2-body.radius-.001;
  body.vx=2;
  advanceHeat(rail,stepMs);
  assert.ok(body.vx<0 && body.railContacts===1);
  assert.equal(body.lastCollision.type,'rail');

  const bar=hazards.find(h=>h.kind==='hurdle'), index=hazards.indexOf(bar);
  const field=createHeat(randomSeed(90),[5]);
  Object.assign(field[0].body,{s:bar.at*courseLength-1.6,vs:4,x:0,vx:0,vy:0,nextFeature:index,furthest:bar.at*courseLength-1.6});
  let angle=0, receipt;
  for (let t=0;t<1800;t+=16) {
    const [row]=standings(field,t);
    angle=Math.max(angle,row.gateAngles?.[0]??0);
    if (row.lastHazard?.id===bar.id) receipt=row.lastHazard;
  }
  assert.equal(receipt.outcome,'hit');
  assert.ok(angle>.05,'the bar swung');
  assert.ok(field[0].body.s>bar.at*courseLength,'the ball got through');
});

test('step drops throw marbles into the air and they land back on the road', () => {
  const drop=hazards.find(h=>h.kind==='drop'), index=hazards.indexOf(drop);
  const field=createHeat(randomSeed(52),[8]), {body}=field[0];
  Object.assign(body,{s:drop.from*courseLength-1.2,x:0,vs:4.5,vx:0,vy:0,nextFeature:index,furthest:drop.from*courseLength-1.2});
  let airborne=false, receipt;
  for (let t=0;t<=3000;t+=16) {
    const [row]=standings(field,t);
    if (!row.grounded && row.height>.02) airborne=true;
    if (row.lastHazard?.id===drop.id) {receipt=row.lastHazard;break;}
  }
  assert.ok(airborne,'the ball left the floor');
  assert.equal(receipt.outcome,'cleared');
  assert.equal(body.recoveries,0,'no marshal was needed');
});

test('the road never folds over an inside curb and a twelve-marble pack remains separated through the first hairpin', () => {
  for (let i=0;i<=4000;i++) {
    const {width,curvature}=roadProfile(i/4000);
    assert.ok(Math.abs(curvature)*width/2 < 1, 'inside edge must still run forwards');
  }
  const field=createHeat(randomSeed(41),allIds);
  for (let t=6000;t<=16000;t+=50) {
    const rows=standings(field,t);
    const centres=rows.map(row=>{
      const p=row.stationMeters/courseLength, frame=roadPlan(p);
      return [frame.x+frame.dz*row.lateralMeters, frame.z-frame.dx*row.lateralMeters,
        floorAt(p,row.lateralMeters)+row.radius+row.height];
    });
    for (let i=1;i<rows.length;i++) for (let j=0;j<i;j++) {
      const distance=Math.hypot(...centres[i].map((v,k)=>v-centres[j][k]));
      assert.ok(distance>=(rows[i].radius+rows[j].radius)*.985,'marbles intersected in world space');
    }
  }
});

test('seeded twelve-marble heats: 40–75 s winners, every sector and obstacle, contact, recoveries and lead changes', () => {
  assert.ok(courseLength>140 && courseLength<190,'a compact course: '+courseLength.toFixed(1));
  let changes=0;
  for (let seed=1;seed<=4;seed++) {
    const field=createHeat(randomSeed(seed),allIds,undefined,noCutoff), visited=new Set(), receipts=new Set();
    let done=false, leader=null;
    for (let t=0;t<=130000;t+=200) {
      const rows=standings(field,t);
      for (const row of rows) {
        assert.ok(Number.isFinite(row.height) && Number.isFinite(row.velocity.forward));
        visited.add(row.sector.name);
        if (row.lastHazard) receipts.add(row.lastHazard.id);
        if (!row.finished) assert.equal(row.finish,null);
      }
      if (t>3000 && !rows[0].finished && rows[0].id!==leader) {if (leader!==null) changes++; leader=rows[0].id;}
      if (rows.every(row=>row.finished)) {done=true;break;}
    }
    assert.ok(done,'every marble finishes');
    const winner=Math.min(...field.map(r=>r.body.finish));
    assert.ok(winner>40000 && winner<75000,'winner in '+(winner/1000).toFixed(1)+' s');
    assert.equal(visited.size,sectors.length);
    // Every racer passes every feature in order. A feature nested inside another (pegs in a fork lane, a
    // shortcut gate in its split) can be passed within one 200 ms sample, so receipts may skip one or two.
    assert.ok(field.every(r=>r.body.nextFeature===hazards.length),'every feature passed');
    assert.ok(receipts.size>=hazards.length-3,'receipts '+receipts.size+' of '+hazards.length);
    assert.ok(field.reduce((n,r)=>n+r.body.marbleContacts,0)>20,'the pack collides');
    assert.ok(field.some(r=>r.body.pegContacts>0));
    assert.ok(field.some(r=>r.body.railContacts>0));
  }
  assert.ok(changes>=4,'the lead changes hands: '+changes+' in four heats');
});
