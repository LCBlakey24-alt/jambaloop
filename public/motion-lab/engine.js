// A short, local, pass-the-phone tournament. All players in a heat receive
// the same sequence. Raw inputs and results never enter a multiplayer room.
export const games = {
  steady: ['Steady Hands','Balance','Keep the pearl inside the centre ring. Hold an arrow or tilt against the drift.','#55efd0'],
  shake: ['Shake Off','Timing','Give one gentle shake or tap when the lightning bolt lights up. Keep a firm grip.','#ffc955'],
  dodge: ['Dodgeball','Dodge','Avoid the red balls. Throw when the gold target is in your lane for an extra point.','#ff865d'],
  sound: ['Sound Check','Rhythm','Clap once or tap on each bright beat. Listen locally with the mic, or use touch.','#caa2ff'],
  turbo: ['Turbo Tilt','Race','Steer your kart through the striped gates. Tap a side, tap Centre or tilt.','#73dcff'],
  slalom: ['Marble Slalom','Inertia','Guide your marble through the rings. Start turning early to allow for momentum.','#ff91cf'],
};
export const duration = 15;
export const sensorType = id => id === 'sound' ? 'mic' : id === 'shake' ? 'shake' : 'tilt';
export const makeHeat = (id,seed) => {
  if (!Object.hasOwn(games,id)) throw Error('Unknown challenge');
  let last = 0;
  const sequence = Array.from({length:20},()=> {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return last = [-1,0,1].filter(x=>x!==last)[seed>>>31];
  });
  return {id, sequence, time:0, score:0, x:0, v:0, lane:0, used:false, flash:0, message:''};
};
const clamp=x=>Math.max(-1.18,Math.min(1.18,x));
export function target(s) {
  const period = s.id === 'shake' ? 1.45 : s.id === 'sound' ? 1.2 : 1.14;
  const phase = s.time/period;
  const index = Math.floor(phase);
  return {index, progress:phase%1, lane:s.sequence[index], next:s.sequence[index+1], complete:(index+1)*period<=duration};
}
export const onBeat = s => {
  const p = target(s).progress;
  return p >= .53 && p < .95;
};
function feedback(s,note,points) {
  s.score += points;
  s.flash = .38;
  s.message = note;
}
export function strike(s) {
  if (s.time >= duration || s.used || !['dodge','sound','shake'].includes(s.id)) return;
  const goal = target(s);
  // A partial target at the buzzer would give a very short bonus window.
  if(!goal.complete || (s.id === 'dodge' && goal.progress < .08)) return;
  s.used = true;
  if(s.id === 'dodge') {
    const hit = Math.abs(s.x-goal.next)<.43;
    feedback(s,hit?'Bullseye +1':'Miss',hit ? 1 : 0);
  } else if (onBeat(s)) feedback(s,'Perfect +1',1);
  else feedback(s,'Off beat',0);
}
export function advance(s, elapsed) {
  // Integrate in small steps so a slow phone cannot skip an obstacle.
  while(elapsed>0 && s.time<duration) {
    const dt=Math.min(1/90,elapsed,duration-s.time);
    const goal=target(s);
    if(s.id === 'steady'){
      const breeze=Math.sin(s.time*2.9)*1.3+goal.lane*2.9;
      s.v+=(breeze+6*s.lane-2.3*s.v)*dt;
      s.x=clamp(s.x+s.v*dt);
      if(Math.abs(s.x)<.36)s.score+=dt*10;
    } else if(s.id==='slalom'){
      s.v+=((s.lane-s.x)*28-6*s.v)*dt;
      s.x=clamp(s.x+s.v*dt);
    } else {
      s.x+=(s.lane-s.x)*Math.min(1,15*dt);
    }
    elapsed-=dt;
    s.time+=dt;
    s.flash=Math.max(0,s.flash-dt);
    if(target(s).index!==goal.index){
      if (['dodge','turbo','slalom'].includes(s.id)){
        const aligned=Math.abs(goal.lane-s.x)<.43;
        const point=s.id==='dodge'?!aligned:aligned;
        feedback(s,point ? (s.id==='dodge'?'Dodged +1':'Clean +1') : 'Miss',point?1:0);
      }
      s.used=false;
    }
  }
}
export function standings(points) {
  const sorted = points.map((score,i)=>({score,player:i+1})).sort((a,b)=>b.score-a.score);
  return sorted.map(row=>({...row,rank:sorted.findIndex(x=>x.score===row.score)+1}));
}
