// Shared metric geometry for the live simulation, the 3D mesh and both cameras.
// Station p is horizontal centreline arc distance / courseLength. At each
// station +lateral metres follows (dz, -dx). Y is height above sea level.
import { hazards } from './layout.js';

const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
function smooth(a,b,v){const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);}
const knots = [[-10,-7.5],[-7.3,-8.05],[-3.2,-8.15],[1,-7.5],[5.7,-7.1],[6.7,-6.5],[7.55,-6.68],[8.7,-5.8],
  [9.1,-3.7],[7.5,-2.3],[4.3,-2.7],[1.5,-4],[-1.1,-4.3],[-4.2,-3.1],[-5.1,-2.92],[-5.85,-3.19],[-6.65,-2.93],[-7.8,-2.1],
  [-9.75,-.5],[-9.15,1.6],[-6.7,2.6],[-3.3,2.0],[-.7,.6],[2.8,.6],[6.2,1.9],
  [8.7,3.6],[8.2,5.75],[5.3,6.6],[1.9,6.05],[1.1,6.25],[.23,5.76],[-.9,5.5],[-4.1,6.3],[-7.7,7.6]];
const worldScale = 4.80;
function station(i,t){
  const [a,b,c,d]=[i-1,i,i+1,i+2].map(k=>knots[clamp(k,0,knots.length-1)]);
  const at=k=>worldScale*.5*(2*b[k]+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t);
  return {x:at(0),z:at(1)};
}
const raw=[];
let measured=0;
for(let i=0;i<knots.length-1;i++)for(let k=0;k<=64;k++){
  if(i&&k===0)continue;
  const point=station(i,k/64), previous=raw.at(-1);
  if(previous)measured+=Math.hypot(point.x-previous.x,point.z-previous.z);
  raw.push({...point,d:measured});
}
// Sample uniformly before fairing the bends. Uniform distance matters here:
// the hand-built control knots are intentionally much closer together in the
// chicanes. A sharp centreline would fold the inside rail back on itself.
const spacing=.18, points=Math.ceil(measured/spacing), sourceLength=measured;
const uniform=[];
let segment=1;
for(let i=0;i<=points;i++){
  const d=sourceLength*i/points;
  while(segment<raw.length-1&&raw[segment].d<d)segment++;
  const a=raw[segment-1],b=raw[segment],t=(d-a.d)/(b.d-a.d);
  uniform.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
}
const sigma=1.65, extent=Math.ceil(3*sigma/spacing);
const weights=Array.from({length:extent*2+1},(_,i)=>Math.exp(-.5*((i-extent)*spacing/sigma)**2));
const weight=weights.reduce((a,b)=>a+b,0);
const samples=[];
measured=0;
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
export const courseLength=measured;
for(let i=0;i<samples.length;i++){
  const a=samples[Math.max(0,i-1)],b=samples[Math.min(samples.length-1,i+1)];
  const mag=Math.hypot(b.x-a.x,b.z-a.z);
  Object.assign(samples[i],{dx:(b.x-a.x)/mag,dz:(b.z-a.z)/mag});
}
for(let i=0;i<samples.length;i++){
  const a=samples[Math.max(0,i-1)],b=samples[Math.min(samples.length-1,i+1)];
  samples[i].curvature=(b.dx*a.dz-a.dx*b.dz)/(b.d-a.d);
}
export function roadPlan(p) {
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
const gaps=hazards.filter(h=>h.kind==='gap');
const bumps=hazards.filter(h=>h.kind==='bumps');
export const lipRun=2.10/courseLength;
export const lipRise=.64;
export const railHeight=.31;
export function overGap(p){return gaps.find(h=>p>=h.from&&p<h.to);}
export function approach(p){return gaps.find(h=>p>=h.from-lipRun&&p<h.from);}
const rampSamples=[[0,0],[.272,.056],[.496,.208],[.684,.432],[.848,.704],[1,1]];
export function lip(t){
  const i=rampSamples.findIndex(([x])=>x>=t);
  if(i<0)return lipRise;if(i===0)return 0;
  const [a,y]=rampSamples[i-1],[b,z]=rampSamples[i];
  return lipRise*(y+(z-y)*(t-a)/(b-a));
}
export function openness(p){
  return Math.max(smooth(.065,.12,p)*(1-smooth(.22,.31,p)),
    smooth(.38,.44,p)*(1-smooth(.59,.65,p)),smooth(.78,.83,p)*(1-smooth(.91,.98,p)));
}
function baseElevation(p){return 43.2-17.0*p-7.7*smooth(.05,.17,p)-6.5*smooth(.31,.40,p)-5.8*smooth(.63,.77,p)-4.8*smooth(.857,.972,p);}
function centreHeight(p){
  const r=approach(p),g=overGap(p);
  const raise=r?lip(1+(p-r.from)/lipRun):g?lipRise*(g.to-p)/(g.to-g.from):0;
  const h=bumps.find(h=>p>=h.from&&p<=h.to);
  const rumble=h ? .105*Math.sin(Math.PI*3*(p-h.from)/(h.to-h.from))**2 : 0;
  return baseElevation(p)+.25+raise+rumble;
}
export function roadProfile(p) {
  const u=clamp(p,0,1),curvature=roadPlan(u).curvature,open=openness(u),delta=.012/courseLength;
  // A real berm rolls into/out of a bend over several metres. Averaging
  // neighbourhood curvature avoids snapping its shoulder up at a spline knot.
  const span=1.45/courseLength, before=roadPlan(u-span),after=roadPlan(u+span);
  const mean=Math.atan2(after.dx*before.dz-before.dx*after.dz,after.dx*before.dx+after.dz*before.dz)/2.9;
  const width=1.4*(1.73+1.03*open),bank=clamp(-mean*.46,-.22,.22);
  return {width,open,elevation:centreHeight(p),grade:(centreHeight(p+delta)-centreHeight(p-delta))/(2*.012),bank,curvature};
}
export function shoulder(localSide,open) {
  const x=Math.abs(localSide);
  return (1-open*.92)*(Math.max(0,Math.min(.375,x-.2))/6+Math.max(0,Math.min(.125,x-.575))*1.5);
}
export function floorAt(p,lateralMeters=0) {
  const f=roadProfile(p);
  return f.elevation+f.bank*lateralMeters+shoulder(lateralMeters/(f.width/1.4),f.open);
}
