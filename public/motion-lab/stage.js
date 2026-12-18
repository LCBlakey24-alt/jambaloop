import {games, target, onBeat} from './engine.js';

// Original line illustrations. These double as the emblems in the game HUD.
const glyphs = {
  steady:'M5 41L59 29 M25 53L33 36L43 53Z M40 20a10 10 0 1 0 .01 0 M12 23l-4-5 M17 15v-5',
  shake:'M38 4L10 36H28L25 60L55 24H37Z M8 20l10-12 M47 52l9-11',
  dodge:'M16 26a21 21 0 1 0 4-6 M16 26q20-5 20 27 M22 15q2 19 31 23 M5 44l-3 4 M15 54l-6 5',
  sound:'M7 28v8 M16 17v30 M26 9v46 M36 23v18 M46 13v38 M56 25v14',
  turbo:'M9 48l-3-6v-9l8-14h36l8 14v9l-3 6Z M10 30h44 M15 39h6 M43 39h6 M15 49v5 M49 49v5 M30 8h14 M17 8h2',
  slalom:'M8 42q20 27 46 1 M17 21a16 16 0 1 0 30 0a16 16 0 0 0-30 0 M25 26q0-6 8-8 M6 50l4 5 M54 56l5-8',
};
export const emblem = id => '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="'+glyphs[id]+'" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function stage(canvas,id) {
  const ctx=canvas.getContext('2d');
  if(!ctx) return null;
  const accent=games[id][3], reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const white='#f6f8ff', dark='#101830';
  let w,h,unit,backdrop;
  function size() {
    const scale=Math.min(window.devicePixelRatio||1,2);
    w=canvas.clientWidth; h=canvas.clientHeight;
    unit=Math.min(w,h);
    canvas.width=Math.round(w*scale); canvas.height=Math.round(h*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    backdrop=ctx.createLinearGradient(0,0,0,h);
    backdrop.addColorStop(0,'#1c2541');backdrop.addColorStop(.45,'#131b33');backdrop.addColorStop(1,'#0b0f22');
  }
  size();
  const observer=new ResizeObserver(size);
  observer.observe(canvas);
  function rect(x,y,width,height,colour){
    ctx.fillStyle=colour;ctx.fillRect(x,y,width,height);
  }
  function circle(x,y,r,colour,stroke=0){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
    if (stroke) {ctx.strokeStyle=colour;ctx.lineWidth=stroke;ctx.stroke();}
    else {ctx.fillStyle=colour;ctx.fill();}
  }
  function marble(x,y,r,colour) {
    circle(x,y+r*.25,r*1.06,'#060921aa');circle(x,y,r,colour);
    circle(x-r*.28,y-r*.31,r*.26,'#ffffffb0');circle(x,y,r,white,2);
  }
  function label(text,x,y,size,colour=white) {
    ctx.fillStyle=colour;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='800 '+size+'px "House Sans",sans-serif';
    ctx.fillText(text,x,y,w*.93);
  }
  function kart(x,y,r){
    ctx.save();ctx.translate(x,y);ctx.scale(r/24,r/24);
    for(const side of [-1,1]){
      for(const fy of [-12,9]) rect(side*19-5,fy,10,14,'#080b17');
      rect(side*12-5,-9,10,25,accent);rect(side*12-5,9,10,3,white);
    }
    rect(-23,-21,46,6,accent);rect(-9,-17,18,38,white);
    rect(-20,15,40,8,accent);rect(-7,15,14,8,dark);
    marble(0,-1,10,'#fda24e');rect(-8,-6,16,6,dark);
    ctx.restore();
  }
  function draw(s,device) {
    const goal=target(s), mid=w/2;
    const move=reduced?0:s.time;
    rect(0,0,w,h,backdrop);
    for(let i=0;i<32;i++)rect((i*138.71)%w,(i*41.3+move*12)%h,2,2,'#ffffff32');
    if(id!=='steady'&&!goal.complete){
      label('FINISH',mid,h*.44,unit*.1,accent);
      label(s.flash?s.message:Math.floor(s.score)+' points',mid,h*.61,unit*.064);
      return;
    }
    if(id==='steady'){
      const x=mid+s.x*w*.35, y=h*.57, r=unit*.08;
      circle(mid,y,unit*.36,accent+'19');circle(mid,y,unit*.36,accent+'40',2);
      rect(w*.06,y-4,w*.88,8,'#354464');rect(mid-w*.126,y-5,w*.252,10,accent);
      for(let i=-8;i<=8;i++) rect(mid+i*w*.05-1,y+11,2,i%4?5:11,'#8191be');
      circle(mid,y,w*.126,accent,3);
      marble(x,y,r,Math.abs(s.x)<.36?accent:'#ff977d');
      label(Math.abs(s.x)<.36?'STEADY':'BACK TO CENTRE',mid,h*.18,unit*.068);
      label('Balance in the mint zone',mid,h*.87,Math.max(12,unit*.047));
    }else if(id==='shake'||id==='sound'){
      const active=onBeat(s)&&!s.used;
      const y=h*.5, r=unit*.25;
      for(let i=0;i<24;i++){
        const a=i/24*Math.PI*2;
        circle(mid+Math.cos(a)*r*1.42,y+Math.sin(a)*r*1.42,3,i/24<goal.progress?accent:'#404f78');
      }
      circle(mid,y,r,active?accent:dark);circle(mid,y,r,accent,3);
      if(!reduced)circle(mid,y,r*(1.26-.42*goal.progress),accent+'75',3);
      label(s.used?'NEXT':active?(device?(id==='shake'?'SHAKE':'CLAP'):'TAP'):'WAIT',mid,y,unit*.088,active?dark:white);
      label(s.flash?s.message:'One action per beat',mid,h*.92,Math.max(12,unit*.054),s.flash?accent:white);
    }else{
      const dodging=id==='dodge', racing=id==='turbo';
      const pos=(lane,y)=>mid+lane*w*(.19+.11*y);
      for(let i=-1;i<=1;i++){
        ctx.beginPath();ctx.moveTo(pos(i-.47,0),0);ctx.lineTo(pos(i+.47,0),0);
        ctx.lineTo(pos(i+.47,1),h);ctx.lineTo(pos(i-.47,1),h);ctx.closePath();
        ctx.fillStyle=i===0?'#2a3656':'#202a47';ctx.fill();
      }
      for(let i=0;i<10;i++){
        const d=(i*.1+move*.41)%1;
        for(const side of [-1,1])rect(pos(side*1.5,d)-2,d*h,4,.055*h,accent);
      }
      const y=.1+.7*goal.progress,x=pos(goal.lane,y),r=unit*(.044+y*.038);
      if (dodging) {
        const aim=pos(goal.next,.16);
        circle(aim,h*.16,r,'#ffe169',4);circle(aim,h*.16,r*.4,'#ffe169');
        marble(x,h*y,r,'#fd505e');
        if(s.used)rect(pos(s.x,.8)-1,h*.25,2,h*.5,'#ffdf595c');
      } else if(racing){
        for(const side of [-1,1]){
          const post=x+side*r*1.4;
          rect(post-3,y*h-r,6,r*1.55,white);
          for(let i=0;i<3;i++)rect(post-3,y*h-r+i*r*.5,6,r*.21,'#f45476');
        }
        rect(x-r*1.4,y*h-r,2.8*r,4,accent);
      } else { circle(x,h*y,r*1.25,accent,4);circle(x,h*y,r*1.6,accent+'77',2); }
      if(!dodging)label('NEXT '+['←','•','→'][goal.next+1],mid,18,14);
      const px=pos(s.x,.8);
      if (racing)kart(px,h*.8,unit*.08);
      else marble(px,h*.8,unit*.065,dodging?'#70ddff':accent);
      label(s.flash?s.message:dodging?'Throw at gold · dodge red':racing?'Line up with the gate':'Roll through the ring',mid,h*.94,Math.max(12,unit*.045));
    }
  }
  return {draw, close:()=>observer.disconnect()};
}
