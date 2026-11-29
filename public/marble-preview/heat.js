// The TV, practice controller and multiplayer server advance this same coupled
// world. The race clock and actions use milliseconds since the starting gun.
import {boostGates, gateRadius, hazards, marbleRaceCapacity, marbles, sectors} from './layout.js';
import {courseLength, roadProfile} from './course-profile.js';
import {boostBody, boostDurationMs, canBoostBody, canJumpBody, jumpBody, jumpDurationMs, makeBody, stepWorld} from './dynamics.js';
export {boostDurationMs, boostGates, gateRadius, hazards, jumpDurationMs, marbleRaceCapacity, marbles, sectors};

export const charges = 3;
export const jumpWindowMs = {min:170, max:850};
export const stepMs = 1000/60;
const worlds = new WeakMap();
const jumpPriority = {gap:.7, barrier:.45, hurdle:.4, bumps:.3};
const clamp = value => Math.max(0,Math.min(1,value));

export function sectorAt(progress) {
  return sectors.find(sector => progress < sector.to) ?? sectors[sectors.length-1];
}

export function inGate(progress) {
  return boostGates.some(gate => Math.abs(progress-gate)<=gateRadius);
}

function shuffle(values, random) {
  const copy = [...values];
  for (let i=copy.length-1; i>0; i--) {
    const j = Math.min(i,Math.floor(random()*(i+1)));
    [copy[i],copy[j]] = [copy[j],copy[i]];
  }
  return copy;
}

export function practiceFieldIds(selectedId=0, random=Math.random) {
  const selected = marbles.some(marble=>marble.id===selectedId) ? selectedId : 0;
  const others = marbles.filter(marble=>marble.id!==selected).map(marble=>marble.id);
  return [selected,...shuffle(others,random).slice(0,3)];
}

export function createHeatWorld(random=Math.random, ids=[0,1,2,3]) {
  const field = [...new Set(ids)].map(id=>marbles.find(marble=>marble.id===id)).filter(Boolean).slice(0,marbleRaceCapacity);
  // Registration order, colour and CPU status confer no preferred starting cell.
  const grid = shuffle(field.map((_,slot)=>slot),random);
  const racers = field.map((skin,slot) => {
    const body = makeBody(grid[slot],field.length,random);
    body.id = skin.id;
    body.slot = slot;
    return {...skin,slot,body,boosts:[],jumps:[]};
  });
  const world = {racers,bodies:racers.map(racer=>racer.body),tick:0,latestMs:0,plans:new Map()};
  attachHeatWorld(world);
  return world;
}

// Room handover preserves all physical bodies, their references and the exact
// fixed-step clock. Reconnect the decoded objects to the engine's local index.
export function attachHeatWorld(world) {
  worlds.set(world.racers,world);
  for (const racer of world.racers) worlds.set(racer,world);
}

export function createHeat(random, ids) {
  return createHeatWorld(random, ids).racers;
}

const progressOf = body => body.finish!=null ? 1 : clamp(body.s/courseLength);

function tryAction(racer, action, now) {
  const body = racer.body;
  const history = action==='boost' ? racer.boosts : racer.jumps;
  if (history.length>=charges || body.finish!=null || body.stunUntil>now) return false;
  if (action==='boost') {
    const distance = Math.min(...boostGates.map(gate=>Math.abs(progressOf(body)-gate)));
    const gain = clamp(1-distance/gateRadius);
    if (!boostBody(body,now,gain)) return false;
    history.push({at:now,gain});
  } else {
    if (!jumpBody(body,now)) return false;
    history.push({at:now});
  }
  return true;
}

function driveComputer(racer, plan, now) {
  const {body} = racer;
  if (body.finish!=null) return;
  const progress = progressOf(body);
  const boost = plan.boosts[plan.boostIndex];
  if (boost!==undefined && progress>=boost && tryAction(racer,'boost',now)) plan.boostIndex++;
  // Never predict a collision result. React to distance and actual current
  // approach speed, exactly the information the player has in their HUD.
  let jump = plan.jumps[plan.jumpIndex];
  while (jump && progress >= jump.at) jump=plan.jumps[++plan.jumpIndex];
  if (jump && body.vs>0 && (jump.at*courseLength-body.s)/body.vs*1000<=jump.lead &&
      tryAction(racer,'jump',now)) plan.jumpIndex++;
}

export function planOpponents(racers, random=Math.random, humanIds=[0]) {
  const world = worlds.get(racers) ?? worlds.get(racers[0]);
  if (!world || world.tick>0) return;
  const human = new Set(typeof humanIds==='number' ? [humanIds] : humanIds);
  for (const racer of racers) {
    if (human.has(racer.id) || world.plans.has(racer.id)) continue;
    const boosts = shuffle(boostGates,random).slice(0,charges)
      .map(gate=>gate+(random()-.5)*.06).sort((a,b)=>a-b);
    const jumps = hazards.map(hazard=>({hazard,priority:random()+jumpPriority[hazard.kind]}))
      .sort((a,b)=>b.priority-a.priority).slice(0,charges)
      .map(({hazard})=>({at:hazard.at,lead:140+random()*800})).sort((a,b)=>a.at-b.at);
    world.plans.set(racer.id,{boosts,jumps,boostIndex:0,jumpIndex:0});
  }
}

function advanceWorld(world, elapsed) {
  if (!Number.isFinite(elapsed) || elapsed<0) return;
  const target = Math.floor(elapsed*60/1000+1e-9);
  // Counting integer ticks avoids a different number of collision solves when
  // the caller renders at 30/60/120 Hz, or skips directly to a reconnect.
  while (world.tick<target && world.bodies.some(body=>body.finish==null)) {
    const now = world.tick*stepMs;
    for (const racer of world.racers) {
      const plan=world.plans.get(racer.id);
      if (plan) driveComputer(racer,plan,now);
    }
    stepWorld(world.bodies,now,stepMs);
    world.tick++;
  }
  world.latestMs = Math.max(world.latestMs,elapsed);
}

export function advanceHeat(racers, elapsed) {
  const world=worlds.get(racers) ?? worlds.get(racers[0]);
  if (world) advanceWorld(world,elapsed);
}

function control(racer, elapsed, action) {
  const world=worlds.get(racer);
  if (!world || !Number.isFinite(elapsed) || elapsed<world.latestMs) return false;
  advanceWorld(world,elapsed);
  // Human and CPU commands take effect on the current fixed-step boundary.
  return tryAction(racer,action,world.tick*stepMs);
}

export const useBoost = (racer,elapsed) => control(racer,elapsed,'boost');
export const useJump = (racer,elapsed) => control(racer,elapsed,'jump');
export const finishTime = racer => racer.body.finish ?? null;

export function progressAt(racer, elapsed) {
  const world=worlds.get(racer);
  if (world) advanceWorld(world,elapsed);
  return progressOf(racer.body);
}

function snapshot(racer,now) {
  const {body,id,name,color,pattern,mark,slot} = racer;
  const progress = progressOf(body);
  const finished = body.finish!=null;
  const width = roadProfile(progress).width;
  const lastHazard = body.lastHazard ?? null;
  const next = finished ? undefined : hazards.find(hazard=>hazard.at>progress && hazard.id!==lastHazard?.id);
  const distance = next ? Math.max(0,next.at-progress) : 0;
  const holdMs = Math.max(0,(body.stunUntil??0)-now);
  const boost = racer.boosts[racer.boosts.length-1];
  const jump = racer.jumps[racer.jumps.length-1];
  return {
    id,name,color,pattern,mark,slot,progress,finished,finish:body.finish??null,sector:sectorAt(progress),
    boostsLeft:charges-racer.boosts.length,jumpsLeft:charges-racer.jumps.length,
    canBoost:racer.boosts.length<charges && canBoostBody(body,now),
    canJump:racer.jumps.length<charges && canJumpBody(body,now),
    boosting:!finished && !!boost && now<boost.at+boostDurationMs,
    jumping:!finished && !!jump && !body.grounded && now<jump.at+jumpDurationMs,
    stunned:!finished && holdMs>0,
    lateral:Math.max(-1,Math.min(1,body.x/Math.max(body.radius,width/2-body.radius))),
    stationMeters:body.s,lateralMeters:body.x,height:body.y,radius:body.radius,grounded:body.grounded,
    jumpHeight:clamp(body.y/1.6),velocity:{forward:body.vs,lateral:body.vx,vertical:body.vy},
    ...(slot===0 && body.gateAngles ? {gateAngles:[...body.gateAngles]} : {}),
    lastCollision:body.lastCollision ? {...body.lastCollision} : null,
    lastHazard:lastHazard ? {...lastHazard} : null,
    nextHazard:next ? {...next,distance,etaMs:holdMs+distance*courseLength/Math.max(1,body.vs)*1000} : null,
  };
}

export function standings(racers, elapsed) {
  const world=worlds.get(racers) ?? worlds.get(racers[0]);
  if (!world) return [];
  advanceWorld(world,elapsed);
  const now=world.tick*stepMs;
  return racers.map(racer=>snapshot(racer,now)).sort((a,b)=>
    b.progress-a.progress || (a.finished && b.finished ? a.finish-b.finish : 0) || a.slot-b.slot);
}
