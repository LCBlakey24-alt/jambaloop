import {aimAt,powerAt} from '/public/strike-meters.js';
import {LANE} from '/public/strike-sim.js';
const $=id=>document.getElementById(id);
const canvas=$('lane'), ctx=canvas.getContext('2d'), W=canvas.width,H=canvas.height;
let state, stage='idle', busy=false, animating=false, stageAt=0, replayAt=0, frameIndex=0, rAF=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const x=p=>W/2+p*180;
// The lane is long but the pin deck is expanded for readable tiny pins.
const y=p=>p<17?H-26-p*(H-178)/17:152-(p-17)*43;
function draw(ball,pins) {
  ctx.clearRect(0,0,W,H);ctx.fillStyle='#3a4654';ctx.fillRect(x(-.75),14,270,H-25);
  ctx.fillStyle='#b9854e';ctx.fillRect(x(-LANE.halfWidth),14,190,H-25);
  ctx.strokeStyle='#e3be87';ctx.lineWidth=2;
  for(let i=-4;i<=4;i++){ctx.beginPath();ctx.moveTo(x(i*.11),14);ctx.lineTo(x(i*.11),H-12);ctx.stroke();}
  ctx.fillStyle='#e8cfa0';ctx.fillRect(x(-.53),162,190,2);
  for(const p of pins){
    const [px,h,pz,qx,,qz]=p;
    if(h<-.32||Math.abs(px)>1||pz>20.8)continue;
    const up=Math.max(-1,1-2*(qx*qx+qz*qz));
    ctx.save();ctx.translate(x(px),y(pz)-Math.max(0,h)*22);
    ctx.rotate(Math.atan2(qx,qz));ctx.fillStyle='#f5f7fa';ctx.beginPath();
    ctx.ellipse(0,0,9+20*(1-Math.max(0,up)),6,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#c53943';
    ctx.lineWidth=2;ctx.stroke();ctx.restore();
  }
  if(ball&&ball[1]>-.45&&Math.abs(ball[0])<1){
    ctx.fillStyle='#374fd5';ctx.beginPath();ctx.arc(x(ball[0]),y(ball[2])-Math.max(0,ball[1]-.1085)*30,19,0,Math.PI*2);ctx.fill();
  }
}
function drawRack(){draw(state?.setup?[state.setup.spot,.109,0,0,0,0,1]:null,(state?.rack??[]).map(p=>[p.x,0,p.y,0,0,0,1]));}
function values(){$('aimValue').value=Number($('aim').value).toFixed(2);$('powerValue').value=Math.round(Number($('power').value)*100)+'%';}
function controls(){
  const ready=Boolean(state?.setup)&&!busy&&!animating;
  $('timed').disabled=!ready || reduced; $('bowl').disabled=!ready||stage!=='idle';
  $('aim').disabled=!ready||stage!=='idle';$('power').disabled=!ready||stage!=='idle';
  $('reset').disabled=!state||busy||animating||stage!=='idle';
  $('replay').disabled=!state?.last||!ready&&Boolean(state?.setup)||stage!=='idle'||busy||animating;
  $('skip').disabled=!animating;
  $('timed').textContent=stage==='aim'?'Lock aim':stage==='power'?'Release ball':'Start timed aim';
}
function render(){
  if(!state)return;
  const {setup,card,last}=state;
  $('shot').textContent=setup?`Frame ${card.next.frame}, ball ${card.next.ball} · ${card.next.standing} pins · start ${setup.spot.toFixed(2)} m`:'Practice complete';
  if(setup){$('zone').style.left=100*setup.zone.lo+'%';$('zone').style.width=100*(setup.zone.hi-setup.zone.lo)+'%';}
  else {$('zone').style.width='0';}
  $('scores').replaceChildren(...card.frames.map((f,i)=>{const tr=document.createElement('tr');for(const val of [i+1,f.marks.join(' '),f.score??'–']){const td=document.createElement('td');td.textContent=val;tr.append(td);}return tr;}));
  $('total').textContent='Settled total: '+card.total;
  if(!animating){$('status').textContent=last?`Last throw: ${last.knocked} pin${last.knocked===1?'':'s'}${last.gutter?' (gutter)':''}.`:'Ready to bowl';drawRack();}
  controls();values();
}
async function api(path,body){
  const reply=await fetch('/api/'+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const payload=await reply.json(); if(!reply.ok)throw new Error(payload.error||'Request failed');return payload;
}
function cancelFrames(){cancelAnimationFrame(rAF);rAF=0;}
function stopReplay(){cancelFrames();animating=false;render();}
function replay(){
  if(!state?.last?.replay?.length)return;
  cancelFrames();animating=true;frameIndex=0;replayAt=performance.now();$('status').textContent='Playing recorded physical poses…';controls();
  if(reduced){const f=state.last.replay.at(-1);draw(f.ball,f.pins);stopReplay();return;}
  const renderFrame=now=>{
    const frames=state.last.replay,t=(now-replayAt)*state.hz/1000;
    while(frameIndex+1<frames.length&&frames[frameIndex+1].t<=t)frameIndex++;
    const f=frames[frameIndex],n=frames[frameIndex+1]||f;
    const u=n.t===f.t?0:Math.max(0,Math.min(1,(t-f.t)/(n.t-f.t)));
    const blend=(a,b)=>a.map((v,i)=>v+(b[i]-v)*u);
    draw(blend(f.ball,n.ball),f.pins.map((p,i)=>blend(p,n.pins[i])));
    if(frameIndex>=frames.length-1&&t>=f.t+state.hz*.7){stopReplay();return;}
    rAF=requestAnimationFrame(renderFrame);
  };
  rAF=requestAnimationFrame(renderFrame);
}
async function bowl(){
  if(!state?.setup||busy||animating)return;
  cancelFrames();stage='idle';busy=true;controls();$('status').textContent='Calculating collision replay…';
  try {state=await api('bowl',{revision:state.revision,aim:Number($('aim').value),power:Number($('power').value)});busy=false;render();replay();}
  catch(err){busy=false;render();$('status').textContent=err.message;try{const latest=await api('state');if(latest.revision!==state.revision){state=latest;render();}}catch{/* retain error */}}
}
function timedFrame(now){if(stage==='aim')$('aim').value=aimAt(now-stageAt);else if(stage==='power')$('power').value=powerAt(now-stageAt);else return;values();rAF=requestAnimationFrame(timedFrame);}
$('timed').addEventListener('click',()=>{if(busy||animating||!state?.setup)return;
  const now=performance.now();
  if(stage==='idle'){stage='aim';stageAt=now;controls();timedFrame(now);}
  else if(stage==='aim'){$('aim').value=aimAt(now-stageAt);cancelFrames();stage='power';stageAt=now;controls();timedFrame(now);}
  else{$('power').value=powerAt(now-stageAt);values();bowl();}
});
$('bowl').onclick=bowl;$('replay').onclick=replay;$('skip').onclick=stopReplay;
$('reset').onclick=async()=>{if(busy||animating||stage!=='idle')return;busy=true;controls();
  try{state=await api('reset',{revision:state.revision});busy=false;render();}
  catch(err){busy=false;render();$('status').textContent=err.message;}};
$('aim').oninput=$('power').oninput=values;
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(animating)stopReplay();else if(stage!=='idle'){cancelFrames();stage='idle';controls();}}});
controls();api('state').then(s=>{state=s;$('power').value=s.setup?.zone.centre??.7;render();}).catch(e=>$('status').textContent=e.message);
