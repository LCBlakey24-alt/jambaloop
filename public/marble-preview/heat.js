// The TV, practice screen and multiplayer server advance this same coupled
// world. The race clock uses milliseconds since the starting gun.
//
// Gravity edition (6 December 2026): there are no player or computer controls.
// Once the gun goes, gravity, the course and collisions decide every place.
// A heat is fully determined by the random draws made when it is created, so
// the server's world (kept across reconnects and the sealed room handover)
// gives every viewer the same race.
//
// Several courses (7 December 2026): a heat names its course (world.course, a
// plain id that survives the sealed handover). A world without one is a heat
// from before courses existed and runs on Switchback Circuit.
import {buildLayout, hazards, marbleRaceCapacity, marbles, sectors} from './layout.js';
import {buildProfile} from './course-profile.js';
import {buildDynamics} from './dynamics.js';
import {courseIds, courseInfo, defaultCourseId, isCourseId} from './courses.js';
export {hazards, marbleRaceCapacity, marbles, sectors};
export {courseIds, defaultCourseId};

const models = new Map();
/** Everything one course needs, built once: its layout, geometry and world. */
export function courseModel(id) {
  const key = isCourseId(id) ? id : defaultCourseId;
  if (!models.has(key)) {
    const def = courseInfo(key);
    models.set(key, {id:key, name:def.name, def, layout:buildLayout(def), profile:buildProfile(def), dynamics:buildDynamics(def)});
  }
  return models.get(key);
}

/** A lobby choice of 'random' (or anything unknown) draws one course. */
export function resolveCourse(choice, random=Math.random) {
  if (isCourseId(choice)) return choice;
  return courseIds[Math.min(courseIds.length-1, Math.floor(random()*courseIds.length))];
}

export const stepMs = 1000/60;
const worlds = new WeakMap();
const clamp = value => Math.max(0,Math.min(1,value));

export function sectorAt(progress, list=sectors) {
  return list.find(sector => progress < sector.to) ?? list[list.length-1];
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

// The heat ends a set time after the winner (17 December 2026). Once the first
// marble crosses the line the world runs on for heatCutoffAfterMs, rounded up to
// the next physics tick, and then stops: marbles still rolling keep the place
// they had reached at that instant. The cut-off is a property of the heat,
// worked out from the winner's finish time inside this shared simulation, so
// the server, every TV and phone, a late joiner and a restored room all agree.
// The length is kept in the world (world.cutoffAfterMs, a plain number) so a
// heat keeps the rule it started with across the sealed room handover; a heat
// created before the cut-off existed has none and runs until every marble
// finishes, as it always did. Pass {cutoffAfterMs:null} for a heat with no
// cut-off (physics checks that need every marble to finish).
// The figure comes from seeded heats on every course and field size: see
// docs/MARBLE_HEAT_FINISH_2026-12-17.md.
export const heatCutoffAfterMs = 15000;

// Small fields get a pack (17 December 2026; a separate change that can be
// dropped). When fewer than houseFill.below players race, house marbles join
// until houseFill.to marbles are on the grid. They are ordinary catalogue
// marbles nobody picked, drawn from the heat's own random draws, entered after
// the players (so they take the next slots), and obey the same physics.
export const houseFill = {below:4, to:6};

/** The house marbles a field of player marbles `ids` gets: none at four players or more. */
export function houseMarbles(ids, random=Math.random, {below=houseFill.below, to=houseFill.to}={}) {
  const taken = new Set(ids);
  if (taken.size >= below) return [];
  const free = marbles.map(marble=>marble.id).filter(id=>!taken.has(id));
  return shuffle(free,random).slice(0,Math.max(0,to-taken.size));
}

export function createHeatWorld(random=Math.random, ids=[0,1,2,3], course=defaultCourseId, {cutoffAfterMs=heatCutoffAfterMs, house=[]}={}) {
  const model = courseModel(course);
  const field = [...new Set(ids)].map(id=>marbles.find(marble=>marble.id===id)).filter(Boolean).slice(0,marbleRaceCapacity);
  // Registration order and colour confer no preferred starting cell: the grid
  // is shuffled for every heat.
  const grid = shuffle(field.map((_,slot)=>slot),random);
  const racers = field.map((skin,slot) => {
    const body = model.dynamics.makeBody(grid[slot],field.length,random);
    body.id = skin.id;
    body.slot = slot;
    body.cell = grid[slot];
    return house.includes(skin.id) ? {...skin,slot,house:true,body} : {...skin,slot,body};
  });
  // Preserve the exact collision rules of a running heat across server
  // handover. Older sealed heats lack the version and use the original solver.
  const world = {course:model.id,racers,bodies:racers.map(racer=>racer.body),tick:0,latestMs:0,physicsVersion:2,
    cutoffAfterMs:Number.isFinite(cutoffAfterMs) && cutoffAfterMs>=0 ? cutoffAfterMs : null};
  // The second launch deck puts many more marbles through each gate.
  // Its latch travels with the shared hinges on body zero. Small fields
  // and existing sealed heats have no latch and keep cycling as before.
  if (racers.length > 12) world.bodies[0].clearedThrough = 0;
  attachHeatWorld(world);
  return world;
}

// Room handover preserves all physical bodies, their references and the exact
// fixed-step clock. Reconnect the decoded objects to the engine's local index.
export function attachHeatWorld(world) {
  worlds.set(world.racers,world);
  for (const racer of world.racers) worlds.set(racer,world);
}

export function createHeat(random, ids, course, options) {
  return createHeatWorld(random, ids, course, options).racers;
}

/** The course id a heat runs on. */
export function heatCourse(racers) {
  const world=worlds.get(racers) ?? worlds.get(racers?.[0]);
  return courseModel(world?.course).id;
}

const progressOf = (body, courseLength) => body.finish!=null ? 1 : clamp(body.s/courseLength);

// The tick at which the heat stops: the winner's finish plus the cut-off,
// rounded up to a whole tick. Tick k advances the race from k to k+1 steps and
// a finish in it is timed inside that step, so every crossing timed at or before
// the cut-off instant is counted and none after it. Null until someone finishes
// (or for a heat with no cut-off).
function cutoffTick(world) {
  if (world.cutoffAfterMs==null) return null;
  // In a filled grid the countdown starts when the first *player* crosses, so a house marble never cuts a
  // player's race short (17 December 2026). Without house marbles this is every marble, as before.
  const players = world.racers?.some(racer=>racer.house) ? world.racers.filter(racer=>!racer.house).map(racer=>racer.body) : world.bodies;
  let first = Infinity;
  for (const body of players) if (body.finish!=null && body.finish<first) first = body.finish;
  return Number.isFinite(first) ? Math.ceil((first+world.cutoffAfterMs)/stepMs-1e-9) : null;
}

function advanceWorld(world, elapsed) {
  if (!Number.isFinite(elapsed) || elapsed<0) return;
  const target = Math.floor(elapsed*60/1000+1e-9);
  // Counting integer ticks avoids a different number of collision solves when
  // the caller renders at 30/60/120 Hz, or skips directly to a reconnect.
  let stop = cutoffTick(world);
  const legacy = (world.physicsVersion ?? 1) < 2;
  while (world.tick<target && (stop==null || world.tick<stop) && world.bodies.some(body=>body.finish==null)) {
    courseModel(world.course).dynamics.stepWorld(world.bodies,world.tick*stepMs,stepMs,legacy);
    world.tick++;
    stop ??= cutoffTick(world);
  }
  world.latestMs = Math.max(world.latestMs,elapsed);
}

/**
 * When the heat ends, as far as the world has been advanced: cutoffMs is the
 * cut-off instant once a marble has finished (null before, or with no
 * cut-off); endMs is the race time the heat ended at (the last finish when
 * every marble crossed in time, otherwise the cut-off instant), or null while
 * it is still running. Call it after standings() or advanceHeat().
 */
export function heatClock(racers) {
  const world=worlds.get(racers) ?? worlds.get(racers?.[0]);
  if (!world) return {cutoffMs:null, endMs:null};
  const stop = cutoffTick(world);
  const cutoffMs = stop==null ? null : stop*stepMs;
  if (world.bodies.every(body=>body.finish!=null)) return {cutoffMs, endMs:Math.max(...world.bodies.map(body=>body.finish))};
  return {cutoffMs, endMs:stop!=null && world.tick>=stop ? cutoffMs : null};
}

export function advanceHeat(racers, elapsed) {
  const world=worlds.get(racers) ?? worlds.get(racers[0]);
  if (world) advanceWorld(world,elapsed);
}

export const finishTime = racer => racer.body.finish ?? null;

export function progressAt(racer, elapsed) {
  const world=worlds.get(racer);
  if (world) advanceWorld(world,elapsed);
  return progressOf(racer.body, courseModel(world?.course).profile.courseLength);
}

function snapshot(racer,now,model) {
  const {body,id,name,color,pattern,mark,slot,house} = racer;
  const {courseLength, roadProfile} = model.profile, {hazards, sectors} = model.layout;
  const progress = progressOf(body, courseLength);
  const finished = body.finish!=null;
  const width = roadProfile(progress).width;
  const lastHazard = body.lastHazard ?? null;
  const next = finished ? undefined : hazards.find(hazard=>hazard.at>progress && hazard.id!==lastHazard?.id);
  const distance = next ? Math.max(0,next.at-progress) : 0;
  return {
    id,name,color,pattern,mark,slot,...(house ? {house:true} : {}),progress,finished,finish:body.finish??null,sector:sectorAt(progress, sectors),
    recovering:!finished && body.nextRecoveryAt!=null,
    lateral:Math.max(-1,Math.min(1,body.x/Math.max(body.radius,width/2-body.radius))),
    stationMeters:body.s,lateralMeters:body.x,height:body.y,radius:body.radius,grounded:body.grounded,
    velocity:{forward:body.vs,lateral:body.vx,vertical:body.vy},
    ...(slot===0 && body.gateAngles ? {gateAngles:[...body.gateAngles]} : {}),
    // The renderers see the same clock and clearance as the simulation.
    ...(slot===0 && model.dynamics.clockGates.length ? {gates:model.dynamics.clockGates.map(gate=>({id:gate.id,block:model.dynamics.gateBlock(gate,now,body.clearedThrough)}))} : {}),
    // Spinners turn on the race clock too: their angles (radians, 0 along the road) ride on the first row.
    ...(slot===0 && model.dynamics.spinners.length ? {spinners:model.dynamics.spinners.map(spinner=>({id:spinner.id,angle:model.dynamics.spinnerAngle(spinner,now)}))} : {}),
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
  const model=courseModel(world.course);
  return racers.map(racer=>snapshot(racer,now,model)).sort((a,b)=>
    b.progress-a.progress || (a.finished && b.finished ? a.finish-b.finish : 0) || a.slot-b.slot);
}
