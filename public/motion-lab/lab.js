import { motionInput } from '../handset-input.js';
import { games, makeHeat, sensorType, duration, advance, strike, onBeat, target, standings } from './engine.js';
import { stage, emblem } from './stage.js';

const main=document.getElementById('lab'), sound=document.getElementById('sound');
const sensor=motionInput();
const buzz=document.getElementById('buzz');
let buzzOn=false;
buzz.hidden=typeof navigator.vibrate!=='function';
buzz.onclick=()=>{
  buzzOn=!buzzOn;
  buzz.setAttribute('aria-pressed',String(buzzOn));
  buzz.textContent=buzzOn?'Buzz on':'Buzz off';
  navigator.vibrate(buzzOn?20:0);
};
let id, count=1, scores=[], seed, run, audio, soundOn=false;
const controls={mic:'Use microphone',tilt:'Use tilt',shake:'Use shake'};
const tips={
  mic:'Optional mic. Claps are detected here on your phone. Nothing is recorded or uploaded. Background sounds can count.',
  tilt:'Hold your phone comfortably as you start. This sets the centre. Rotate the phone to switch back to buttons.',
  shake:'Keep a firm grip and use small movements. Play with taps if you prefer.',
};

function audioDevice(){
  const Device=window.AudioContext||window.webkitAudioContext;
  if(!Device)return;
  try { audio??=new Device(); } catch { return; }
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  return audio;
}
function cue(pitch) {
  if(!soundOn||!audio||audio.state!=='running')return;
  const o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime;
  o.frequency.value=pitch;
  g.gain.setValueAtTime(.07,now);g.gain.exponentialRampToValueAtTime(.001,now+.14);
  o.connect(g);g.connect(audio.destination);
  o.start();o.stop(now+.15);
}
sound.onclick=()=>{
  if(!soundOn&&!audioDevice())return;
  soundOn=!soundOn;
  sound.textContent=soundOn?'Sound on':'Sound off';
  sound.setAttribute('aria-pressed',String(soundOn));cue(540);
};
function screen(markup){
  const navigating=!!main.querySelector('h1');
  main.innerHTML=markup;
  const heading=main.querySelector('h1');
  heading.tabIndex=-1;
  if(navigating)heading.focus({preventScroll:true});
}
function menu() {
  stop();
  document.body.style.removeProperty('--accent');
  screen('<div class="row"><h1>Motion Lab</h1><label>Players <select id="seats">'+
    Array.from({length:6},(_,n)=>'<option '+(count===n+1?'selected':'')+'>'+(n+1)+'</option>').join('')+
    '</select></label></div><p class="menu-copy">15-second trials · Play solo or pass one phone.</p><div class="tiles">'+
    Object.entries(games).map(([key,[title,tag,,accent]])=>'<button data-pick="'+key+'" style="--accent:'+accent+'">'+emblem(key)+'<small>'+tag+'</small><b>'+title+'</b></button>').join('')+'</div>'+
    '<p class="notice">Try the controls here. Room scores stay separate.</p>');
  main.querySelector('select').onchange=e=>count=Number(e.target.value);
  for(const choice of main.querySelectorAll('[data-pick]')) choice.onclick=()=>{
    id=choice.dataset.pick;
    restart();
  };
}
function restart(){
  scores=[];seed=crypto.getRandomValues(new Uint32Array(1))[0];setup();
}
function setup(fallback=''){
  stop();
  const [title,,rules,accent]=games[id], type=sensorType(id);
  document.body.style.setProperty('--accent',accent);
  const offer=window.isSecureContext && (type==='mic'?navigator.mediaDevices?.getUserMedia&&(window.AudioContext||window.webkitAudioContext)
    :type==='tilt'?window.DeviceOrientationEvent:window.DeviceMotionEvent);
  screen('<section class="setup"><div class="row"><button class="back">‹ Games</button><small>15 seconds</small></div>'+
    '<h1>'+title+'</h1><p>'+rules+'</p>'+
    '<div class="choice"><small>'+(scores.length?'Pass to ':'Ready · ')+'Player '+(scores.length+1)+' of '+count+'</small>'+
    '<button class="primary" id="tap">Play with buttons</button>'+
    (offer?'<button id="enable">'+controls[type]+'</button>':'')+
    '<p role="status" class="note">'+(fallback||(offer?tips[type]:'Device input unavailable here. Buttons work for the full round.'))+'</p></div></section>');
  main.querySelector('.back').onclick=menu;
  main.querySelector('#tap').onclick=()=>begin(false);
  if(offer)main.querySelector('#enable').onclick=()=>begin(true);
}
function stop(){
  const previous=run;
  if(!previous)return;
  run=null;
  cancelAnimationFrame(previous.frame);
  clearTimeout(previous.timeout);
  sensor.stop();
  previous.stage?.close();
  previous.source?.disconnect();
  previous.stream?.getTracks().forEach(track=>track.stop());
}
function finish(r){
  const score=Math.floor(r.state.score);
  scores.push(score);
  stop();
  cue(780);
  if(scores.length<count)return setup('Player '+scores.length+' scored '+score+'. '+tips[sensorType(id)]);
  const ranked=standings(scores);
  const top=ranked.filter(p=>p.rank===1);
  screen('<section class="setup"><small>'+games[id][0]+' · Results</small><h1>'+
    (count===1?'Score '+score:top.length>1?'Shared win!':'Player '+top[0].player+' wins!')+'</h1>'+
    '<ol>'+ranked.map(p=>'<li class="'+(p.rank===1?'win':'')+'"><span>'+p.rank+' · Player '+p.player+'</span> <b>'+p.score+'</b></li>').join('')+
    '</ol><div class="choice"><button id="again" class="primary">Play again</button><button class="back">More trials</button></div></section>');
  main.querySelector('#again').onclick=restart;
  main.querySelector('.back').onclick=menu;
}
async function listen(r){
  const ctx=audioDevice();
  if(!ctx)throw Error('Audio unavailable');
  const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
  if(run!==r){stream.getTracks().forEach(track=>track.stop());return;}
  r.stream=stream;
  const analyser=ctx.createAnalyser();
  r.source=ctx.createMediaStreamSource(stream);
  r.source.connect(analyser); // Deliberately no connection to speakers.
  analyser.fftSize=1024;
  const values=new Float32Array(analyser.fftSize);
  let quiet=true;
  r.clap=()=>{
    analyser.getFloatTimeDomainData(values);
    let energy=0;
    for(const x of values)energy+=x*x;
    const level=Math.sqrt(energy/values.length);
    if(quiet&&level>.15){quiet=false;strike(r.state);}
    if(level<.045)quiet=true;
  };
  stream.getAudioTracks()[0]?.addEventListener('ended',()=>{if(run===r)setup('Microphone stopped. Try buttons.');});
  play(r);
}
function begin(device) {
  stop();
  const r=run={state:makeHeat(id,seed),device, type:sensorType(id)};
  if(!device)return play(r);
  const failed=()=>{if(run===r)setup('No sensor input. Play the same trial with buttons.');};
  main.querySelector('#enable').disabled=true;
  main.querySelector('.note').textContent='Waiting for access… You can still choose buttons.';
  r.timeout=setTimeout(failed,15000);
  if(r.type==='mic')return listen(r).catch(failed);
  sensor.start(r.type,{
    valid:()=>run===r,repeat:true,
    ready:()=>{if(run===r)play(r);},
    action:x=>{if(run===r){if(r.type==='tilt')r.state.lane=x;else strike(r.state);}},
    done:()=>{
      if(run!==r)return;
      if(!r.stage)return failed();
      r.state.lane=0;r.device=false;
      main.querySelector('.notice').textContent='Motion stopped. Use the buttons.';
    },
  });
}
function play(r){
  clearTimeout(r.timeout);
  const s=r.state;
  const lean=r.type==='tilt', steady=id==='steady', dodge=id==='dodge';
  const held=dir=>'<button data-dir="'+dir+'">'+(dir<0?'← Left':dir>0?'Right →':'Centre')+'</button>';
  screen('<section class="play"><div class="row"><h1>'+games[id][0]+'</h1><button class="back">Stop</button></div>'+
    '<div class="readout"><small>Player '+(scores.length+1)+'</small><span id="time"></span><b id="value"></b></div>'+
    '<canvas role="img" aria-label="'+games[id][2]+'"></canvas>'+
    '<div class="controls">'+(lean?held(-1)+(steady?'':held(0))+held(1):'')+
    (!lean?'<button class="primary" data-hit>Tap on cue</button>':'')+'</div>'+
    (dodge?'<div class="controls"><button data-hit class="primary">Throw</button></div>':'')+
    '<p class="notice" role="status">'+(r.device?(r.type==='mic'?'● Microphone on · Local clap detection':r.type==='tilt'?'Tilt on · Tap a button to take over':'Shake on · Small movements only'):(steady?'Hold left or right to balance.':lean?'Tap a lane or use the arrow keys.':'Tap when the circle lights up.'))+'</p></section>');
  const canvas=main.querySelector('canvas');
  r.stage=stage(canvas,id);
  if(!r.stage)return setup('This browser needs canvas support for trials.');
  const time=main.querySelector('#time'),value=main.querySelector('#value');
  main.querySelector('.back').onclick=()=>setup();
  const buttons=[...main.querySelectorAll('[data-dir]')];
  const direct=x=>{if(run!==r)return;if(r.device)sensor.stop();s.lane=x;};
  for(const b of buttons){
    const dir=Number(b.dataset.dir);
    if(!steady)b.onclick=()=>direct(dir);
    else {
      b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);direct(dir);};
      // The old button can blur after pointerdown has already changed sides.
      const release=()=>{if(s.lane===dir)direct(0);};
      b.onlostpointercapture=release;
      b.onkeydown=e=>{if([' ','Enter'].includes(e.key))direct(dir);};
      b.onkeyup=b.onblur=release;
    }
  }
  const hit=main.querySelector('[data-hit]');
  if(hit)hit.onclick=()=>strike(s);
  if(dodge){
    let origin;
    canvas.onpointerdown=e=>{origin=e.clientY;canvas.setPointerCapture(e.pointerId);};
    canvas.onpointerup=e=>{if(origin-e.clientY>40)strike(s);};
  }
  const start=performance.now();
  let score=-1,remaining=-1,direction;
  function frame(now){
    if(run!==r)return;
    const next=Math.min(duration,(now-start)/1000);
    advance(s,next-s.time);
    if(s.time>=duration-1e-6)return finish(r);
    r.clap?.();
    if(hit&&!hit.disabled&&!target(s).complete){
      hit.disabled=true;
      hit.textContent='Finish';
    }
    if(hit&&!hit.disabled&&!dodge){
      const lit=onBeat(s)&&!s.used;
      const prompt=lit?'Tap now':s.used?'Next beat…':'Tap on cue';
      if(hit.textContent!==prompt){
        hit.textContent=prompt;
        hit.classList.toggle('on-beat',lit);
      }
    }
    if(score!==Math.floor(s.score)){
      if(score>=0&&id!=='steady'){
        if(id!=='sound')cue(640);
        if(buzzOn)navigator.vibrate(18);
      }
      score=Math.floor(s.score);value.textContent=score+(score===1?' pt':' pts');
    }
    if(remaining!==Math.ceil(duration-s.time)){
      remaining=Math.ceil(duration-s.time);time.textContent=remaining+'s';
    }
    if(direction!==s.lane){
      direction=s.lane;
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.dir)===direction)));
    }
    r.stage.draw(s,r.device);
    r.frame=requestAnimationFrame(frame);
  }
  r.frame=requestAnimationFrame(frame);
}
document.addEventListener('keydown',e=>{
  if(!run?.stage||run.type!=='tilt'||!['ArrowLeft','ArrowRight','ArrowDown'].includes(e.key))return;
  e.preventDefault();if(run.device)sensor.stop();
  run.state.lane=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
});
document.addEventListener('keyup',e=>{if(run?.stage&&id==='steady'&&e.key.startsWith('Arrow'))run.state.lane=0;});
window.addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&run)setup('Round stopped while away. Try again.');});
window.addEventListener('pageshow',e=>{if(e.persisted)menu();});
menu();
