// Shared metric geometry for the live simulation, the 3D mesh and both cameras.
// Station p is horizontal centreline arc distance / courseLength. At each
// station +lateral metres follows (dz, -dx). Y is height above sea level.
//
// Switchback Circuit (gravity edition, 6 December 2026): a compact run of four
// tight rows stacked down one hillside, joined by two hairpins and a helix, so
// the whole course fits one TV view. Every feature is placed in layout.js.
//
// Several courses (7 December 2026): buildProfile(course) builds the same
// geometry for any course definition in courses.js. The module's own exports
// are Switchback Circuit's, for callers that do not name a course.
import { buildLayout } from './layout.js';
import { switchback } from './courses.js';

const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
function smooth(a,b,v){const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);}
export function shoulder(localSide,open) {
  const x=Math.abs(localSide);
  return (1-open*.92)*(Math.max(0,Math.min(.375,x-.2))/6+Math.max(0,Math.min(.125,x-.575))*1.5);
}
export const lipRise=.64;
export const railHeight=.31;
const rampSamples=[[0,0],[.272,.056],[.496,.208],[.684,.432],[.848,.704],[1,1]];
export function lip(t){
  const i=rampSamples.findIndex(([x])=>x>=t);
  if(i<0)return lipRise;if(i===0)return 0;
  const [a,y]=rampSamples[i-1],[b,z]=rampSamples[i];
  return lipRise*(y+(z-y)*(t-a)/(b-a));
}
const built=new WeakMap();

export function buildProfile(course) {
if(built.has(course))return built.get(course);
const {drops, hazards, pinches, planSegments, splits} = buildLayout(course);
const road = course.road;
const origin = course.origin;
const raw=[{x:origin.x,z:origin.z,d:0}];
const segmentStarts=[];
{
  let heading=course.heading??0, x=origin.x, z=origin.z, d=0;
  for (const segment of planSegments) {
    segmentStarts.push(d);
    if (segment.kind==='line') {
      const steps=Math.ceil(segment.length/.05);
      for (let i=1;i<=steps;i++) {
        const t=segment.length/steps;
        x+=Math.cos(heading)*t; z+=Math.sin(heading)*t; d+=t; raw.push({x,z,d});
      }
    } else if (segment.kind==='spiral') {
      // A funnel: the radius tightens steadily through the sweep.
      const sweep=segment.degrees*Math.PI/180, [r0,r1]=segment.radius, steps=Math.ceil(sweep*(r0+r1)/2/.05), turn=sweep/steps;
      for (let i=1;i<=steps;i++) {
        const r=r0+(r1-r0)*(i-.5)/steps, mid=heading+segment.turn*turn/2;
        x+=Math.cos(mid)*r*turn; z+=Math.sin(mid)*r*turn; d+=r*turn;
        heading+=segment.turn*turn; raw.push({x,z,d});
      }
    } else {
      const sweep=segment.degrees*Math.PI/180, length=sweep*segment.radius, steps=Math.ceil(length/.05);
      const cx=x-Math.sin(heading)*segment.radius*segment.turn, cz=z+Math.cos(heading)*segment.radius*segment.turn;
      const start=heading;
      for (let i=1;i<=steps;i++) {
        heading=start+segment.turn*sweep*i/steps;
        x=cx+Math.sin(heading)*segment.radius*segment.turn; z=cz-Math.cos(heading)*segment.radius*segment.turn;
        d+=length/steps; raw.push({x,z,d});
      }
    }
  }
  segmentStarts.push(d);
}
// Sample uniformly, then fair the joins between rows and turns so curvature
// rises smoothly into each bend instead of stepping at the tangent point.
const spacing=.12, rawLength=raw.at(-1).d, points=Math.ceil(rawLength/spacing);
const uniform=[];
let segment=1;
for(let i=0;i<=points;i++){
  const d=rawLength*i/points;
  while(segment<raw.length-1&&raw[segment].d<d)segment++;
  const a=raw[segment-1],b=raw[segment],t=(d-a.d)/(b.d-a.d||1);
  uniform.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
}
const sigma=.55, extent=Math.ceil(3*sigma/spacing);
const weights=Array.from({length:extent*2+1},(_,i)=>Math.exp(-.5*((i-extent)*spacing/sigma)**2));
const weight=weights.reduce((a,b)=>a+b,0);
const samples=[];
let measured=0;
for(let i=0;i<uniform.length;i++){
  let x=0,z=0;
  for(let j=-extent;j<=extent;j++){
    // Extrapolate the terminal tangent so start and finish stay in place.
    const k=i+j,n=clamp(k,0,points),a=uniform[n],b=uniform[clamp(n+(k<0?1:-1),0,points)];
    const overshoot=Math.abs(k-n),w=weights[j+extent];
    x+=(a.x+(a.x-b.x)*overshoot)*w;
    z+=(a.z+(a.z-b.z)*overshoot)*w;
  }
  x/=weight;z/=weight;
  if(i)measured+=Math.hypot(x-samples[i-1].x,z-samples[i-1].z);
  samples.push({x,z,d:measured});
}
const courseLength=measured;
/** Fraction of the course at the start of each plan segment (and the end). */
const segmentAt=segmentStarts.map(d=>d/rawLength);
for(let i=0;i<samples.length;i++){
  const a=samples[Math.max(0,i-1)],b=samples[Math.min(samples.length-1,i+1)];
  const mag=Math.hypot(b.x-a.x,b.z-a.z);
  Object.assign(samples[i],{dx:(b.x-a.x)/mag,dz:(b.z-a.z)/mag});
}
for(let i=0;i<samples.length;i++){
  const a=samples[Math.max(0,i-1)],b=samples[Math.min(samples.length-1,i+1)];
  samples[i].curvature=(b.dx*a.dz-a.dx*b.dz)/(b.d-a.d);
}
function roadPlan(p) {
  const distance=p*courseLength;
  if(distance<0||distance>=courseLength){
    const f=distance<0?samples[0]:samples.at(-1),offset=distance-f.d;
    return {x:f.x+f.dx*offset,z:f.z+f.dz*offset,dx:f.dx,dz:f.dz,curvature:f.curvature};
  }
  let lo=0,hi=samples.length-1;
  while(hi-lo>1){const m=(lo+hi)>>1;if(samples[m].d>distance)hi=m;else lo=m;}
  const a=samples[lo],b=samples[hi],t=(distance-a.d)/(b.d-a.d);
  const lerp=(x,y)=>x+(y-x)*t;
  const dx=lerp(a.dx,b.dx),dz=lerp(a.dz,b.dz),mag=Math.hypot(dx,dz);
  return {x:lerp(a.x,b.x),z:lerp(a.z,b.z),dx:dx/mag,dz:dz/mag,curvature:lerp(a.curvature,b.curvature)};
}
// The gravity courses have no jump gaps. The helpers stay so a later course
// can add one without changing the simulator's interface.
const gaps=hazards.filter(h=>h.kind==='gap');
const bumps=hazards.filter(h=>h.kind==='bumps');
const lipRun=2.10/courseLength;
function overGap(p){return gaps.find(h=>p>=h.from&&p<h.to);}
function approach(p){return gaps.find(h=>p>=h.from-lipRun&&p<h.from);}
// The road is a dished trough that gathers the pack, except on the flat
// open floors of the peg fields: a trough would roll a ball straight back
// onto a centre peg after it glanced off.
const pegZones=hazards.filter(h=>h.kind==='pegs'||h.open);
function openness(p){
  const d=p*courseLength;
  let open=0;
  for(const z of pegZones){
    const a=z.from*courseLength,b=z.to*courseLength;
    open=Math.max(open,smooth(a-1.6,a-.3,d)*(1-smooth(b+.3,b+1.6,d)));
  }
  return open;
}
// Heights at the start of each plan segment, metres above sea level.
const heights=course.heights;
function baseElevation(p){
  const at=segmentAt;
  if(p<=0)return heights[0]+(at[1]?(heights[0]-heights[1])/at[1]*-p:0);
  let i=0;while(i<at.length-2&&p>at[i+1])i++;
  const t=(p-at[i])/(at[i+1]-at[i]);
  return heights[i]+(heights[i+1]-heights[i])*t;
}
const dropRun=.30;
function centreHeight(p){
  const r=approach(p),g=overGap(p);
  const raise=r?lip(1+(p-r.from)/lipRun):g?lipRise*(g.to-p)/(g.to-g.from):0;
  const h=bumps.find(h=>p>=h.from&&p<=h.to);
  const rumble=h ? .09*Math.sin(Math.PI*(h.count??4)*(p-h.from)/(h.to-h.from))**2 : 0;
  let fall=0;
  for(const drop of drops)fall+=drop.height*smooth(drop.at,drop.at+dropRun/courseLength,p);
  return baseElevation(p)+.25+raise+rumble-fall;
}
// Road width in metres: a wide hopper funnels into the first row, splits widen
// for two lanes and pinches squeeze the pack down to two or three abreast.
const flares=hazards.filter(h=>h.kind==='funnel'||h.kind==='bowl');
const bowls=hazards.filter(h=>h.bank);
// A berm raises only the outside half of a bend: a fast marble climbs it on
// the long line, a slow one keeps the short inside line, and the inside of
// the road stays level so nothing is trapped where the bend ends.
const berms=hazards.filter(h=>h.berm);
// Slalom slants tip the whole road one way, then the other.
const tilts=hazards.filter(h=>h.kind==='slant'||h.kind==='chicane');
function tiltAt(d){
  let tilt=0;
  for(const t of tilts){
    const a=t.from*courseLength,b=t.to*courseLength;
    if(d<a-1||d>b+1)continue;
    const ease=smooth(a-1,a,d)*(1-smooth(b,b+1,d));
    tilt+=t.tilt*ease*Math.sin(Math.PI*(t.waves??2)*clamp((d-a)/(b-a),0,1));
  }
  return tilt;
}
const spinnerZones=hazards.filter(h=>h.kind==='spinner'&&h.widen);
function roadWidth(p){
  const d=p*courseLength;
  let width=road.width+road.hopper*(1-smooth(1.0,7.5,d));
  for(const s of splits){
    const a=s.from*courseLength,b=s.to*courseLength;
    width+=(s.widen??.55)*smooth(a-2.2,a-.4,d)*(1-smooth(b+.2,b+2,d));
  }
  // A spinner's straight is widened so the bar's tips leave room at the curbs.
  for(const s of spinnerZones){
    const a=s.from*courseLength,b=s.to*courseLength;
    width+=s.widen*smooth(a-2,a-.3,d)*(1-smooth(b+.3,b+2,d));
  }
  for(const n of pinches){
    const a=n.from*courseLength,b=n.to*courseLength;
    width-=(road.width-n.width)*smooth(a-2.4,a,d)*(1-smooth(b,b+1.6,d));
  }
  // A funnel or bowl runs from a wide mouth down to its neck.
  for(const f of flares){
    const a=f.from*courseLength,b=f.to*courseLength;
    const target=f.mouth+(f.neck-f.mouth)*smooth(a,b,d);
    width+=(target-road.width)*smooth(a-2,a,d)*(1-smooth(b,b+1.4,d));
  }
  return width;
}
function roadProfile(p) {
  const u=clamp(p,0,1),curvature=roadPlan(u).curvature,open=openness(u),delta=.012/courseLength;
  // A real berm rolls into/out of a bend over a short distance. Averaging
  // neighbourhood curvature avoids snapping its shoulder up at a tangent.
  const span=.9/courseLength, before=roadPlan(u-span),after=roadPlan(u+span);
  const mean=Math.atan2(after.dx*before.dz-before.dx*after.dz,after.dx*before.dx+after.dz*before.dz)/1.8;
  const width=roadWidth(u);
  let bank=clamp(-mean*road.bankGain,-road.bankMax,road.bankMax);
  if(tilts.length)bank+=tiltAt(u*courseLength);
  // A funnel's bowl is banked far more steeply than an ordinary berm, so a
  // slow marble drops to the short inside line while a fast one rides high.
  for(const f of bowls){
    const d=u*courseLength,a=f.from*courseLength,b=f.to*courseLength;
    if(d<a-2||d>b+2)continue;
    const steep=clamp(-mean*f.bankGain,-f.bank,f.bank),w=smooth(a-2,a,d)*(1-smooth(b,b+2,d));
    bank+=(steep-bank)*w;
  }
  const result={width,open,elevation:centreHeight(p),grade:(centreHeight(p+delta)-centreHeight(p-delta))/(2*.012),bank,curvature};
  if(berms.length){
    let berm=0;
    for(const f of berms){
      const d=u*courseLength,a=f.from*courseLength,b=f.to*courseLength;
      if(d<a-2||d>b+2)continue;
      berm+=clamp(-mean*f.bermGain,-f.berm,f.berm)*smooth(a-2,a,d)*(1-smooth(b,b+2,d));
    }
    result.berm=berm;
  }
  return result;
}
function floorAt(p,lateralMeters=0) {
  const f=roadProfile(p);
  const h=f.elevation+f.bank*lateralMeters+shoulder(lateralMeters/(f.width/1.4),f.open);
  return f.berm?h+Math.max(0,f.berm*lateralMeters):h;
}
const profile={bermed:berms.length>0,course,planSegments,courseLength,segmentAt,roadPlan,roadProfile,floorAt,openness,overGap,approach,lipRun,lipRise,railHeight,lip,shoulder};
built.set(course,profile);
return profile;
}

// Switchback Circuit stays the default for every caller that names no course.
const standard=buildProfile(switchback);
export const {planSegments,courseLength,segmentAt,roadPlan,roadProfile,floorAt,openness,overGap,approach,lipRun}=standard;
