// The TV, practice screen and multiplayer server advance this same coupled
// world. The race clock uses milliseconds since the starting gun.
//
// Gravity edition (6 December 2026): there are no player or computer controls.
// Once the gun goes, gravity, the course and collisions decide every place.
// A heat is fully determined by the random draws made when it is created, so
// the server's world (kept across reconnects and the sealed room handover)
// gives every viewer the same race.
import {hazards, marbleRaceCapacity, marbles, sectors} from './layout.js';
import {courseLength, roadProfile} from './course-profile.js';
import {makeBody, stepWorld} from './dynamics.js';
export {hazards, marbleRaceCapacity, marbles, sectors};

export const stepMs = 1000/60;
const worlds = new WeakMap();
const clamp = value => Math.max(0,Math.min(1,value));

export function sectorAt(progress) {
  return sectors.find(sector => progress < sector.to) ?? sectors[sectors.length-1];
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

/** A small, fast seeded generator for tests and replays (not for secrets). */
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => ((state = (Math.imul(1664525,state) + 1013904223) >>> 0) / 4294967296);
}

export function createHeatWorld(random=Math.random, ids=[0,1,2,3]) {
  const field = [...new Set(ids)].map(id=>marbles.find(marble=>marble.id===id)).filter(Boolean).slice(0,marbleRaceCapacity);
  // Registration order and colour confer no preferred starting cell: the grid
  // is shuffled for every heat.
  const grid = shuffle(field.map((_,slot)=>slot),random);
  const racers = field.map((skin,slot) => {
    const body = makeBody(grid[slot],field.length,random);
    body.id = skin.id;
    body.slot = slot;
    body.cell = grid[slot];
    return {...skin,slot,body};
  });
  const world = {racers,bodies:racers.map(racer=>racer.body),tick:0,latestMs:0};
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

function advanceWorld(world, elapsed) {
  if (!Number.isFinite(elapsed) || elapsed<0) return;
  const target = Math.floor(elapsed*60/1000+1e-9);
  // Counting integer ticks avoids a different number of collision solves when
  // the caller renders at 30/60/120 Hz, or skips directly to a reconnect.
  while (world.tick<target && world.bodies.some(body=>body.finish==null)) {
    stepWorld(world.bodies,world.tick*stepMs,stepMs);
    world.tick++;
  }
  world.latestMs = Math.max(world.latestMs,elapsed);
}

export function advanceHeat(racers, elapsed) {
  const world=worlds.get(racers) ?? worlds.get(racers[0]);
  if (world) advanceWorld(world,elapsed);
}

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
  return {
    id,name,color,pattern,mark,slot,progress,finished,finish:body.finish??null,sector:sectorAt(progress),
    recovering:!finished && body.nextRecoveryAt!=null,
    lateral:Math.max(-1,Math.min(1,body.x/Math.max(body.radius,width/2-body.radius))),
    stationMeters:body.s,lateralMeters:body.x,height:body.y,radius:body.radius,grounded:body.grounded,
    velocity:{forward:body.vs,lateral:body.vx,vertical:body.vy},
    ...(slot===0 && body.gateAngles ? {gateAngles:[...body.gateAngles]} : {}),
    lastCollision:body.lastCollision ? {...body.lastCollision} : null,
    lastHazard:lastHazard ? {...lastHazard} : null,
    nextHazard:next ? {...next,distance,etaMs:distance*courseLength/Math.max(1,body.vs)*1000} : null,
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
