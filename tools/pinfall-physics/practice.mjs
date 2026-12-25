// Operator-only Classic practice. The public Pinfall Party room never imports this.
import {randomBytes} from 'node:crypto';
import {rackPins, LANE} from '../../public/strike-sim.js';
import {AIM_SPREAD, IDEAL_SPEED, shotFor, zoneFor} from '../../public/strike-meters.js';
import {scoreCard} from '../../public/strike-score.js';
import {simulateWeightedThrow, PHYSICS} from './simulate.mjs';

const finiteBetween=(n,min,max)=>typeof n==='number' && Number.isFinite(n) && n>=min && n<=max;
export function practiceLaunch({spot,aim,power,zone}) {
  if (!finiteBetween(spot,-LANE.halfWidth,LANE.halfWidth)||!finiteBetween(aim,-1,1)||!finiteBetween(power,0,1)||
      !zone||!finiteBetween(zone.lo,0,1)||!finiteBetween(zone.hi,zone.lo,1)) throw new TypeError('Invalid practice release');
  // A power miss BELOW the zone bends left, a miss ABOVE bends right. A clean
  // release goes along the selected aim. This lateral acceleration approximates
  // the lane hook; it is not a calibrated spin/oil model. Ball mass remains fixed.
  const early=power<zone.lo?(zone.lo-power)/Math.max(0.12,zone.lo):0;
  const late=power>zone.hi?(power-zone.hi)/Math.max(0.12,1-zone.hi):0;
  const speed=IDEAL_SPEED-3.5*early+0.8*late;
  const dx=aim*AIM_SPREAD, d=Math.hypot(dx,LANE.headY);
  const drift=0.28*late-0.24*early;
  return {x:spot,y:0,vx:dx/d*speed,vy:LANE.headY/d*speed,drift,
    speed,perfect:early===0&&late===0,early,late};
}
const rejected=(status,error)=>({status,error});
const copyRack=pins=>pins.map(({n,x,y})=>({n,x,y}));
// A single local operator session. All scoring, rack, seeded meters and accepted
// revision numbers belong to the server. No client poses/pin count are accepted.
export function createPractice({seed=randomBytes(4).readUInt32LE(),frameCount=3,run=simulateWeightedThrow}={}) {
  if (![3,5,10].includes(frameCount)) throw new TypeError('Unsupported frame count');
  let revision=0, rolls=[], pins=rackPins(), pending=false, last=null;
  const setup=card=>card.next&&(()=>{const shot=shotFor(seed,card.next.frame,card.next.ball);
    return {...shot,zone:zoneFor(shot.zoneCentre)};})();
  const snapshot=()=>{const card=scoreCard(rolls,frameCount);
    return {revision,card,setup:setup(card),rack:copyRack(pins),last,pending,hz:PHYSICS.hz};};
  async function bowl(input) {
    if (!input||!Number.isSafeInteger(input.revision)||!finiteBetween(input.aim,-1,1)||!finiteBetween(input.power,0,1)) return rejected(400,'Invalid release');
    if (pending) return rejected(409,'A throw is in progress');
    // A lost response may safely be retried; return the authoritative snapshot
    // without simulating or adding the same ball again.
    if (last?.request.revision===input.revision && last.request.aim===input.aim && last.request.power===input.power)
      return {status:200,state:snapshot(),duplicate:true};
    if (input.revision!==revision) return rejected(409,'Stale release; refresh the practice state');
    const before=scoreCard(rolls,frameCount);
    if (before.complete) return rejected(409,'Practice complete');
    const launch=practiceLaunch({...setup(before),aim:input.aim,power:input.power});
    const rack=copyRack(pins);
    pending=true;
    try {
      const result=await run({launch,pins:rack,recordEvery:4});
      const expected=new Set(rack.map(p=>p.n));
      // Fail closed on time cap, malformed results, missing poses or a different
      // rack. Never substitute legacy scoring or a guessed pinfall.
      if (!result?.settled || !Array.isArray(result.pins) || result.pins.length!==rack.length ||
          new Set(result.pins.map(p=>p.n)).size!==rack.length ||
          !result.pins.every(p=>expected.has(p.n)&&typeof p.down==='boolean'&&Number.isFinite(p.x)&&Number.isFinite(p.y)) ||
          !Number.isInteger(result.knocked)||result.knocked!==result.pins.filter(p=>p.down).length ||
          !Array.isArray(result.frames)||result.frames.length<2||result.frames.length>302||
          result.frames[0]?.t!==0||result.frames.at(-1)?.t!==result.ticks||
          !result.frames.every((f,i)=>Number.isInteger(f.t)&&f.t>=0&&f.t<=PHYSICS.maxTicks&&(!i||f.t>result.frames[i-1].t)&&
            Array.isArray(f.ball)&&f.ball.length===7&&f.ball.every(Number.isFinite)&&
            Array.isArray(f.pins)&&f.pins.length===rack.length&&f.pins.every(p=>Array.isArray(p)&&p.length===7&&p.every(Number.isFinite))))
        return rejected(422,'Physics did not settle or returned an invalid result; no score recorded');
      const afterRolls=[...rolls,result.knocked], after=scoreCard(afterRolls,frameCount);
      // Keep the ACTUAL settled standing positions on a second ball, even
      // after a zero-fall delivery moved an upright pin. Reset only on a new
      // frame or a genuine clear rack with a bonus delivery remaining.
      const remainder=copyRack(result.pins.filter(p=>!p.down));
      const nextRack=after.complete?[]:after.next.frame!==before.next.frame||remainder.length===0?rackPins():remainder;
      if (after.next&&nextRack.length!==after.next.standing) return rejected(422,'Rack mismatch; no score recorded');
      const round=a=>a.map(n=>Math.round(n*10000)/10000);
      const replay=result.frames.map(f=>({t:f.t,ball:round(f.ball),pins:f.pins.map(round)}));
      rolls=afterRolls; pins=nextRack; revision++;
      last={request:{revision:input.revision,aim:input.aim,power:input.power},
        frame:before.next.frame,ball:before.next.ball,launch,knocked:result.knocked,gutter:result.gutter,
        pinOrder:rack.map(p=>p.n),down:result.pins.filter(p=>p.down).map(p=>p.n),replay};
      return {status:200,state:{...snapshot(),pending:false}};
    } catch { return rejected(422,'Physics failed; no score recorded'); }
    finally {pending=false;}
  }
  function reset(input) {
    if (pending||input?.revision!==revision) return rejected(409,'Stale reset or throw in progress');
    revision++;rolls=[];pins=rackPins();last=null;
    return {status:200,state:snapshot()};
  }
  return {snapshot,bowl,reset};
}
