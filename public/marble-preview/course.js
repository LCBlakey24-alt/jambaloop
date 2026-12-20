import * as THREE from '/vendor/three.module.js';
import { GLTFLoader } from '/three-addons/GLTFLoader.js';
import { shoulder, lip, lipRise, railHeight } from './course-profile.js';
import { courseModel } from './heat.js';
import { broadcastOrder, broadcastPack, fitBroadcast, followShot, plateName, shotLimits } from './camera-fit.js';

// Kenney Marble Kit 2.0 pieces (CC0). Every model shares the kit's Variation B
// colormap (yellow rails, blue-violet track), stored as Textures/colormap.png.
const trackModels = ['straight-wide','fan-standing-four','support-color-single-bottom','support-color-single-middle',
  'support-color-single-top','banner-hanging-double','banner-high','funnel','tree','tree-tall'];
const driverShell = 'marble-center-butterfly-low';
// Yellow and violet, matched to the kit's Variation B colormap.
const colors = { bed:'#5157b8',open:'#5d64c6',bank:'#474ea8',wall:'#3a2f7d',curb:'#ffc244',stripe:'#ff8a3d' };
const clamp = THREE.MathUtils.clamp;
const smooth = (a,b,x) => THREE.MathUtils.smoothstep(x,a,b);
function place(f,side,height) {
  // A berm (7 December 2026) raises only the outside of a bend, as floorAt does.
  return [f.x+f.dz*side,f.y+height+side*f.bank+Math.max(0,(f.berm||0)*side),f.z-f.dx*side];
}
function profile(side,open){return .25+shoulder(side,open);}
function height(p,side,f){return profile(side/f.scale,f.open);}
function meshBuilder() {
  const positions=[],colors=[],indices=[];
  function vertex(point,color) {
    positions.push(...point);colors.push(color.r,color.g,color.b);
    return positions.length/3-1;
  }
  function result(material) {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry,material);
  }
  return {vertex,indices,result};
}
const litVertices = () => new THREE.MeshStandardMaterial({vertexColors:true,roughness:.83,side:THREE.DoubleSide});
const transform = (x, y, z, yaw, sx, sy = sx, sz = sx) => new THREE.Matrix4().compose(
  new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw),new THREE.Vector3(sx,sy,sz));
// One InstancedMesh per kit mesh: a repeated piece costs one draw call
// however many copies stand around the course.
function instances(scene, model, transforms, skip) {
  if (!transforms.length) return;
  model.updateMatrixWorld(true);
  model.traverse(node => {
    if (!node.isMesh || skip?.(node)) return;
    const group = new THREE.InstancedMesh(node.geometry,node.material,transforms.length);
    transforms.forEach((matrix,i) => group.setMatrixAt(i,new THREE.Matrix4().multiplyMatrices(matrix,node.matrixWorld)));
    group.computeBoundingSphere();
    scene.add(group);
  });
}
function badge(text, background, width, height, accent, ink = '#fff9e9') {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(128 * width / height); canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background;
  ctx.beginPath();
  const r = Math.min(40,canvas.width/2);
  ctx.moveTo(r,0);ctx.arcTo(canvas.width,0,canvas.width,128,r);ctx.arcTo(canvas.width,128,0,128,r);
  ctx.arcTo(0,128,0,0,r);ctx.arcTo(0,0,canvas.width,0,r);ctx.closePath();ctx.fill();
  if(accent){ctx.save();ctx.clip();ctx.fillStyle=accent;ctx.fillRect(0,112,canvas.width,16);ctx.restore();}
  ctx.fillStyle = ink; ctx.textAlign = 'center';ctx.textBaseline = 'middle';
  ctx.font = '900 80px system-ui,sans-serif';ctx.fillText(text,canvas.width/2,67);
  const map = new THREE.CanvasTexture(canvas);map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({map,depthWrite:false,transparent:true}));
  sprite.scale.set(width,height,1);
  return sprite;
}
// A nameplate as wide as its words (quality pass, 16 December 2026): a dark
// pill with the marble's colour along the bottom, sized from the measured text.
function plate(text, background, accent, ink = '#fff9e9') {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  const font = '800 76px system-ui,sans-serif';
  ctx.font = font;
  // Resizing a canvas resets its context, so measure first and set the font again.
  const measured = ctx.measureText(text).width;
  canvas.height = 128; canvas.width = Math.max(128, Math.ceil(measured + 74));
  ctx.font = font;
  ctx.fillStyle = background;
  ctx.beginPath();
  const r = 40, w = canvas.width;
  ctx.moveTo(r,0);ctx.arcTo(w,0,w,128,r);ctx.arcTo(w,128,0,128,r);ctx.arcTo(0,128,0,0,r);ctx.arcTo(0,0,w,0,r);ctx.closePath();ctx.fill();
  if (accent) { ctx.save();ctx.clip();ctx.fillStyle = accent;ctx.fillRect(0,108,w,20);ctx.restore(); }
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text,w/2,60);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({map,depthWrite:false,transparent:true}));
  sprite.userData.ratio = w/128;
  return sprite;
}
// All three finishes use the existing 320 × 160 colour map. The wide camera
// needs one legible motif, the phone hood also shows the edge work. Shapes
// meet at the longitude seam. No lighting pass, per-frame paint or random draw.
function lagoon(ctx,stroke,colour) {
  const glass=ctx.createLinearGradient(0,0,0,160);
  for(const [stop,ink] of [[0,'#035961'],[.22,colour],[.48,'#009fae'],[.77,'#22e1cb'],[1,'#004b69']])glass.addColorStop(stop,ink);
  ctx.fillStyle=glass;ctx.fillRect(0,0,320,160);
  for(const mid of [23,80,137]){
    const wave=offset=>Array.from({length:83},(_,i)=>{
      const x=(i-1)*4, a=x*Math.PI/80;
      return [x,mid+16*Math.sin(a)+5*Math.sin(a*2)+offset];
    });
    stroke(wave(0),25,'#044160');
    stroke(wave(-2),17,'#087e9f');
    stroke(wave(-6),6,'#92ffe2');
    stroke(wave(7),3,'#29e1ce');
    for(let i=0;i<4;i++){
      const x=i*80+38,y=mid+28+(i%2?-16:14);
      ctx.beginPath();ctx.arc(x,y,3,0,2*Math.PI);
      ctx.fillStyle='#cdfff4';ctx.fill();
    }
  }
}

function apricot(ctx,stroke) {
  for(let x=-160;x<=400;x+=80){
    const stripe=(offset,width,ink)=>stroke([[x+offset,0],[x+offset+104,160]],width,ink);
    stripe(0,33,'#b74119');
    stripe(0,26,'#fff1cb');
    stripe(2,16,'#ff6c2d');
    stripe(8,3,'#f9bd49');
    stripe(32,3,'#fff5d7');
  }
}

function onyx(ctx) {
  ctx.fillStyle='#273346';ctx.fillRect(0,0,320,160);
  // Fixed mineral flecks, identical after a reconnect.
  for(let i=1;i<=96;i++){
    ctx.fillStyle=['#91a2b6','#495c70','#111925'][i%3];
    ctx.fillRect(5+i*83%310, i*53%156, i%3+2, i%4+1);
  }
  for(let row=0;row<3;row++)for(let i=0;i<=5;i++){
    const x=64*i+32*(row%2),y=24+56*row;
    const facet=(w,h,ink)=>{
      ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(x,y-h);ctx.lineTo(x+w,y);
      ctx.lineTo(x,y+h);ctx.lineTo(x-w,y);ctx.closePath();ctx.fill();
    };
    facet(26,25,'#0c1426');
    facet(22,21,'#cbdbe3');
    facet(15,15,'#536883');
    facet(8,9,'#162335');
  }
}

function marbleTexture(racer) {
  const canvas=document.createElement('canvas');canvas.width=320;canvas.height=160;
  const ctx=canvas.getContext('2d'), colour=new THREE.Color(racer.color);
  const shade=colour.clone().multiplyScalar(.23).getStyle();
  const shine=colour.clone().lerp(new THREE.Color('#fff8e5'),.67).getStyle();
  ctx.fillStyle=racer.color;ctx.fillRect(0,0,320,160);
  const stroke=(points,width,ink)=>{
    ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.lineJoin='round';ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
  };
  const pattern=racer.id;
  if(pattern===0)lagoon(ctx,stroke,racer.color);
  else if(pattern===1)apricot(ctx,stroke);
  else if(pattern===8)onyx(ctx);
  else if(pattern===4){
    for(let y=12;y<185;y+=45){
      const line=Array.from({length:81},(_,i)=>[i*4, y+[-8,3,10,2][Math.floor(i/3)%4]]);
      stroke(line,13,shade);stroke(line,4,shine);
    }
  }else if(pattern===5||pattern===9){
    for(let y=17;y<165;y+=39){stroke([[0,y],[320,y]],pattern===5?10:4,shade);stroke([[0,y+7],[320,y+7]],3,shine);}
    if(pattern===9)for(let x=0;x<350;x+=32)stroke([[x,75],[x+12,55]],6,shine);
  }else{
    const glyphs=['','','✦','●','','','♨','❄','◆','','✿','♣'];
    ctx.font='bold 34px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    for(let j=0;j<4;j++)for(let i=-1;i<7;i++){
      const x=i*64+(j%2?32:0),y=j*45+13;
      ctx.fillStyle=shade;ctx.fillText(racer.mark || glyphs[pattern],x+2,y+2);
      ctx.fillStyle=shine;ctx.fillText(racer.mark || glyphs[pattern],x,y);
    }
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;return map;
}
// The studio proof and live racer share the exact same material.
export function marbleMaterial(racer) {
  const finish = racer.id === 0 ? {roughness:.15, metalness:.08}
    : racer.id === 1 ? {roughness:.32, metalness:.02}
    : racer.id === 8 ? {roughness:.76, metalness:.04}
    : {roughness:racer.id%3===1?.43:.24, metalness:racer.id%3===2?.29:.08};
  return new THREE.MeshStandardMaterial({map:marbleTexture(racer), ...finish});
}

function makeRacer(scene, model, coreGeometry, racer, view, mine=false) {
  // The whole-course shot only shows the patterned core. Keep its rotation
  // parent but skip the hidden glass shell and its materials on that view.
  const broadcast=view==='tv';
  const head=new THREE.Group(),ball=broadcast?new THREE.Group():model.clone(true),tone=new THREE.Color(racer.color);
  if(!broadcast)ball.traverse(node=>{
    if(!node.isMesh)return;
    const glass=node.material.name==='glass';
    node.material=new THREE.MeshStandardMaterial({
      color:glass?tone.clone().lerp(new THREE.Color(0xffffff),.55):tone,
      roughness:glass?.12:.43,metalness:glass?.19:.12,transparent:glass,opacity:glass?.17:1,
      emissive:tone,emissiveIntensity:glass?.028:.13,depthWrite:!glass,side:glass?THREE.FrontSide:THREE.DoubleSide,
    });
  });
  const radius=Number(racer.radius)||.17;
  ball.scale.setScalar(radius/.20);
  const material=marbleMaterial(racer);
  const core=new THREE.Mesh(coreGeometry,material);
  ball.add(core);head.add(ball);
  // A phone watching the race sees its own marble labelled YOU, on cream, with
  // a wider ring. Everyone else carries a first-name plate on the TV and three
  // letters in a driver's view.
  const badgeTop=mine&&broadcast?plate('YOU','#fff2ce',racer.color,'#2a2160'):
    plate(broadcast?plateName(racer.name):[...String(racer.name)].slice(0,3).join('').toUpperCase(),'#142631',racer.color);
  const widthRatio=badgeTop.userData.ratio;
  badgeTop.material.depthTest=!broadcast;badgeTop.renderOrder=12;scene.add(badgeTop,head);
  let tether;
  if(broadcast){
    // For a stretched pack the real sphere may project to less than a pixel.
    // A coloured locator connects its actual centre to a readable nameplate.
    const line=new THREE.BufferGeometry();
    line.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,0,0,0],3));
    tether=new THREE.Line(line,new THREE.LineBasicMaterial({color:racer.color,depthTest:false,depthWrite:false}));
    tether.frustumCulled=false;tether.renderOrder=11;scene.add(tether);
  }
  // The locator is one flat annulus. Both faces remain visible from the
  // broadcast and driver cameras without a second transparent draw per ball.
  const ring=new THREE.Mesh(new THREE.RingGeometry(radius*.83,radius*(mine&&broadcast?2.1:1.24),22),new THREE.MeshBasicMaterial({color:tone,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true}));
  ring.rotation.x=-Math.PI/2;scene.add(ring);
  return {head,ball,core,ring,material,badgeTop,tether,widthRatio,radius,mine,position:new THREE.Vector3()};
}
function release(scene, sources, renderer) {
  const geometries=new Set(), materials=new Set(), textures=new Set();
  for (const object of [scene,...sources]) object.traverse(node=>{
    if (node.isInstancedMesh) node.dispose();
    if (node.isLight && node.shadow) node.shadow.dispose();
    if (node.geometry) geometries.add(node.geometry);
    if (node.material) for (const m of [].concat(node.material)) {
      materials.add(m);
      for (const value of Object.values(m)) if (value?.isTexture) textures.add(value);
    }
  });
  if(scene.background?.isTexture)textures.add(scene.background);
  for(const g of geometries)g.dispose();
  for(const m of materials)m.dispose();
  const images=new Set();
  for(const t of textures){images.add(t.source?.data);t.dispose();}
  for(const i of images)i?.close?.();
  renderer.dispose();
  renderer.domElement.remove();
  if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
}

// Several courses (7 December 2026): everything that depends on a course's
// geometry, hazards or look is built here from its model, once per course.
const sceneParts = new Map();
function courseScene(model) {
  if (sceneParts.has(model.id)) return sceneParts.get(model.id);
  const {dividerHalfWidth, fans, hazards, pegRadius, pegs, sectors, splits} = model.layout;
  const {courseLength:length, roadPlan, roadProfile, floorAt, approach, overGap:gapAt, lipRun} = model.profile;
  const look = model.def.look;
  const gaps = hazards.filter(hazard => hazard.kind === 'gap');
  function frame(p) {
    const plan=roadPlan(p), surface=roadProfile(p);
    return {...plan, y:surface.elevation-.25, bank:surface.bank,berm:surface.berm??0,open:surface.open,scale:surface.width/1.4};
  }
  function runningSurface(scene, straight, ramp) {
    const builder=meshBuilder(), paint=Object.fromEntries(Object.entries(colors).map(([k,v])=>[k,new THREE.Color(v)]));
    function section(source,start,end,isRamp,endFaces) {
      const geo=source.geometry,pos=geo.attributes.position,normals=geo.attributes.normal;
      const inputIndex=i=>geo.index?geo.index.getX(i):i;
      let offset;
      for(let i=0;i<pos.count;i++){
        const t=pos.getZ(i)+.5, p=start+t*(end-start), f=frame(p);
        const side=pos.getX(i)*(isRamp?1.7:1), rawY=pos.getY(i), ny=normals.getY(i);
        const stripe=Math.floor(p*length*1.4)%5<2;
        const color=ny<.14?paint.wall:Math.abs(side)>.69&&ny>.85?(stripe?paint.stripe:paint.curb):
          isRamp?paint.bank:f.open>.55?paint.open:paint.bed;
        let up=rawY;
        if(isRamp){
          // The original Kenney lip goes from a .25 floor to .75. Keep its
          // sectional curvature and bearings while adapting it to the broad road.
          // frame.y already includes the centreline rise from the physical model.
          up=rawY-.5*lip(t)/lipRise;
        }else if(ny>=.14 || rawY>.15){
          up=rawY+(profile(side,f.open)-profile(side,0));
        }
        const idx=builder.vertex(place(f,side*f.scale,up),color);
        if(!i)offset=idx;
      }
      for(let i=0;i<(geo.index?.count??pos.count);i+=3){
        const a=inputIndex(i),b=inputIndex(i+1),c=inputIndex(i+2),z=pos.getZ(a);
        const cap=Math.abs(z)>.499&&pos.getZ(b)===z&&pos.getZ(c)===z;
        if(cap&&!endFaces)continue;
        builder.indices.push(offset+a,offset+b,offset+c);
      }
    }
    const boundaries=new Set([-.007,1.004]);
    for(let i=0;i<=Math.ceil(length/.60);i++)boundaries.add(i/Math.ceil(length/.60));
    for(const g of gaps) for(const p of [g.from-lipRun,g.from,g.to])boundaries.add(p);
    // Short sections where the floor changes quickly: bumps, steps and pinches.
    for(const h of hazards){
      const fine=h.kind==='bumps'?24:h.kind==='drop'?8:0;
      if(fine)for(let i=0;i<=fine;i++)boundaries.add(h.from+i*(h.to-h.from)/fine);
    }
    const cuts=[...boundaries].sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i++){
      const from=cuts[i-1],to=cuts[i],middle=(from+to)/2;
      if(gapAt(middle)||approach(middle))continue;
      section(straight,from,to,false,i===1||i===cuts.length-1||gaps.some(g=>Math.abs(from-g.to)<1e-6));
    }
    if(ramp)for(const g of gaps)section(ramp,g.from-lipRun,g.from,true,true);
    scene.add(builder.result(litVertices()));
  }
  function edgeGuards(scene) {
    const rail=meshBuilder(), posts=[];
    const enamel=new THREE.Color('#ffd166'),outer=new THREE.Color('#c77d22');
    const radius=.17, cuts=new Set([-.007,1.004]);
    for(let i=0;i<=Math.ceil(length/.3);i++)cuts.add(i/Math.ceil(length/.3));
    for(const gap of gaps){cuts.add(gap.from);cuts.add(gap.to);}
    const sorted=[...cuts].sort((a,b)=>a-b);
    function section(p,side){
      const f=frame(p), edge=.7*f.scale, lane=side*(edge-radius);
      // The simulator tests clearance at the centre of the sphere when its
      // shell meets the outside edge. The rail top follows that same height.
      const elevation=floorAt(p,lane)+railHeight;
      const at=(distance,dy)=>[f.x+f.dz*(side*edge+distance),elevation+dy,f.z-f.dx*(side*edge+distance)];
      return {f,edge,elevation,top:at(0,0),outside:at(side*.032,-.012),bottom:at(side*.032,-.054)};
    }
    function face(a,b,c,d,color){
      const points=[a,b,c,d].map(point=>rail.vertex(point,color));
      rail.indices.push(points[0],points[1],points[2],points[0],points[2],points[3]);
    }
    for(const side of [-1,1]){
      let last=section(sorted[0],side);
      for(let i=1;i<sorted.length;i++){
        const p=sorted[i],next=section(p,side),mid=(p+sorted[i-1])/2;
        if(!gapAt(mid)){
          face(last.top,next.top,next.outside,last.outside,enamel);
          face(last.outside,next.outside,next.bottom,last.bottom,outer);
          if(i%8===0){
            const bottom=floorAt(p,side*next.edge),h=Math.max(.025,next.elevation-bottom);
            posts.push(transform(next.top[0],next.elevation-h/2,next.top[2],Math.atan2(next.f.dx,next.f.dz),.042,h,.048));
          }
        }
        last=next;
      }
    }
    scene.add(rail.result(litVertices()));
    const uprights=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
      new THREE.MeshStandardMaterial({color:'#e3a33a',roughness:.69}),posts.length);
    posts.forEach((m,i)=>uprights.setMatrixAt(i,m));uprights.computeBoundingSphere();scene.add(uprights);
  }
  // Split dividers and peg fields are real obstacles in the simulation, so they
  // are drawn from the same layout numbers, never placed by eye.
  function obstacles(scene) {
    const wall=meshBuilder(), top=new THREE.Color('#ffd166'), side=new THREE.Color('#f08a2c');
    const rise=railHeight-.02;
    for(const split of splits)for(const offset of split.dividers??[0]){
      const a=split.from*length,b=split.to*length,steps=Math.ceil((b-a)/.25);
      const ring=d=>{
        const p=d/length,f=frame(p),nose=Math.min(1,Math.max(.25,(d-a)/.35));
        const w=dividerHalfWidth*nose,floor=floorAt(p,offset);
        const at=(x,y)=>[f.x+f.dz*(offset+x),floor+y,f.z-f.dx*(offset+x)];
        return [at(-w-.02,-.02),at(-w,rise),at(w,rise),at(w+.02,-.02)];
      };
      let last=ring(a);
      const cap=last.map(v=>wall.vertex(v,side));wall.indices.push(cap[0],cap[1],cap[2],cap[0],cap[2],cap[3]);
      for(let i=1;i<=steps;i++){
        const next=ring(a+(b-a)*i/steps);
        for(const [j,k,c] of [[0,1,side],[1,2,top],[2,3,side]]){
          const q=[last[j],next[j],next[k],last[k]].map(v=>wall.vertex(v,c));
          wall.indices.push(q[0],q[1],q[2],q[0],q[2],q[3]);
        }
        last=next;
      }
    }
    scene.add(wall.result(litVertices()));
    if(!pegs.length)return;
    // Bumpers (7 December 2026) are fatter, livelier posts: the same instanced
    // mesh, widened to their simulated radius and tinted orange.
    const posts=new THREE.InstancedMesh(new THREE.CylinderGeometry(pegRadius*.92,pegRadius,.36,10),
      new THREE.MeshStandardMaterial({color:'#ffffff',emissive:'#5a2d00',emissiveIntensity:.35,roughness:.42}),pegs.length);
    const pegTint=new THREE.Color('#ffb52e'),bumperTint=new THREE.Color('#ff7a3d');
    pegs.forEach((peg,i)=>{
      const f=roadPlan(peg.at),wide=(peg.r??pegRadius)/pegRadius;
      posts.setMatrixAt(i,transform(f.x+f.dz*peg.x,floorAt(peg.at,peg.x)+.17,f.z-f.dx*peg.x,0,wide,1,wide));
      posts.setColorAt(i,peg.r?bumperTint:pegTint);
    });
    posts.computeBoundingSphere();scene.add(posts);
  }
  function paintRoad(scene) {
    const g=meshBuilder(),point=(p,x)=>{
      const f=frame(p);return place(f,x*f.scale,height(p,x*f.scale,f)+.018);
    };
    function quad(a,b,left,right,tint,chevron=0) {
      const color=new THREE.Color(tint), at=(p,x)=>point(p+chevron*(1-Math.abs(x/.58))/length,x);
      const corners=[at(a,left),at(b,left),at(b,right),at(a,right)].map(v=>g.vertex(v,color));
      g.indices.push(corners[0],corners[1],corners[2],corners[0],corners[2],corners[3]);
    }
    // Edge lines only; the field races in one pack, not lanes.
    for(let i=0;i<Math.ceil(length/.92);i++){
      const p=i*.92/length,q=p+.60/length;
      if(gaps.some(h=>p<h.to&&q>h.from))continue;
      for(const side of [-.56,.56])quad(p,q,side-.014,side+.014,'#ffe7a3');
    }
    // A yellow and violet warning band before each feature; drops and pinches
    // get chevrons pointing down the course.
    for(const h of hazards){
      if(['helix','funnel','bowl','slant'].includes(h.kind))continue;
      const p=h.from-(h.kind==='gap'?lipRun:0);
      for(let i=0;i<9;i++){
        const tint=i%2?'#2a2160':'#ffb12e';
        quad(p-.11/length,p-.045/length,-.60+i*.133,-.60+(i+1)*.133,tint);
      }
      if(h.kind==='drop'||h.kind==='pinch')for(const delta of [-.62,-.42])
        for(const [a,b] of [[-.49,0],[0,.49]])quad(h.from+delta/length,h.from+(delta+.1)/length,a,b,'#ffd34d',.19);
    }
    for(let i=0;i<10;i++)for(let j=0;j<2;j++)
      quad(1+(j-1)*.15/length,1+j*.15/length,-.63+i*.126,-.63+(i+1)*.126,(i+j)%2?'#1d1745':'#fff2ce');
    scene.add(g.result(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
  }
  const ridgeAnchors=Array.from({length:321},(_,i)=>{
    const p=i/320;
    return {...roadPlan(p),height:Math.min(roadProfile(p).elevation,floorAt(p,-1.2),floorAt(p,1.2)),drop:1.05};
  });
  // Plan-view box of the whole course, used by the terrain and the TV camera.
  const bounds=ridgeAnchors.reduce((b,a)=>({minX:Math.min(b.minX,a.x),maxX:Math.max(b.maxX,a.x),minZ:Math.min(b.minZ,a.z),maxZ:Math.max(b.maxZ,a.z)}),
    {minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity});
  const centre={x:(bounds.minX+bounds.maxX)/2,z:(bounds.minZ+bounds.maxZ)/2};
  function terrainY(x,z){
    const peak=(a,b,sx,sz,h)=>h*Math.exp(-(((x-a)/sx)**2+((z-b)/sz)**2));
    // One hillside falls towards the TV under the stacked rows, rises into
    // hills behind the hopper and runs out into a lake below the finish.
    const hillside=6.2-.62*clamp(z,-16,9)+11*(1-smooth(-42,-15,z))-7.4*smooth(8,15,z);
    let ground=hillside+peak(-40,-30,16,11,9)+peak(-6,-38,15,10,7)+peak(34,-30,13,11,10)
      +peak(-42,6,11,13,3)+peak(40,4,12,12,3.5)+.55*Math.sin(x*.31)*Math.cos(z*.23);
    for(const a of ridgeAnchors){
      const d=Math.hypot(a.x-x,a.z-z);
      if(d<6)ground=Math.min(ground,a.height-a.drop+Math.max(0,d-2.1)*.55);
    }
    return ground;
  }
  // A painted, seamless dusk horizon adds depth to the downhill POV without
  // scattering distant meshes or animating another background scene.
  function skyline(){
    const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=256;
    const ctx=sheet.getContext('2d'),sky=ctx.createLinearGradient(0,0,0,256);
    look.horizon.forEach((colour,i)=>sky.addColorStop([0,.40,.55,1][i],colour));
    ctx.fillStyle=sky;ctx.fillRect(0,0,1024,256);
    const makeRidge=(base,amplitude,offset,color)=>{
      ctx.beginPath();ctx.moveTo(0,256);
      for(let i=0;i<=128;i++){
        const angle=i*Math.PI/64;
        const y=base-amplitude*(.49*Math.sin(3*angle+offset)+.24*Math.sin(7*angle-offset)
          +.19*Math.cos(11*angle+offset)+.08*Math.sin(24*angle));
        ctx.lineTo(8*i,y);
      }
      ctx.lineTo(1024,256);ctx.closePath();ctx.fillStyle=color;ctx.fill();
    };
    makeRidge(117,9,.7,look.ridges[0]);makeRidge(126,8,1.9,look.ridges[1]);
    const map=new THREE.CanvasTexture(sheet);map.colorSpace=THREE.SRGBColorSpace;
    map.mapping=THREE.EquirectangularReflectionMapping;
    return map;
  }
  // Scenery is kept out of the TV camera's sight lines to the road, and well
  // clear of the road itself for the phone's driver view.
  function screensRoad(x,y,z,top,view) {
    for(let i=0;i<=200;i++){
      const p=i/200,f=roadPlan(p),road=floorAt(p,0);
      const t=((x-f.x)*view.x+(z-f.z)*view.z)/(view.x**2+view.z**2);
      if(t<=0)continue;
      const across=Math.hypot(f.x+view.x*t-x,f.z+view.z*t-z);
      if(across<1.3&&road+.2+view.y*t<y+top)return true;
    }
    return false;
  }
  function landscape(scene,kit,view) {
    const mesh=meshBuilder(),palette=look.ground;
    const color=palette.map(c=>new THREE.Color(c));
    const rng=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n);};
    const countX=56,countZ=44,coords=[];
    for(let j=0;j<=countZ;j++)for(let i=0;i<=countX;i++){
      const x=centre.x-56+i*2+(rng(i,j)-.5)*.5,z=centre.z-50+j*2.1+(rng(j+3,i)-.5)*.5;
      coords.push([x,terrainY(x,z),z]);
    }
    for(let j=0;j<countZ;j++)for(let i=0;i<countX;i++){
      const a=j*(countX+1)+i,b=a+1,c=a+countX+1,d=c+1;
      for(const tri of [[a,c,b],[b,c,d]]){
        const col=color[Math.floor(rng(tri[0],tri[2])*color.length)];
        for(const h of tri)mesh.indices.push(mesh.vertex(coords[h],col));
      }
    }
    const floor=mesh.result(litVertices());scene.add(floor);
    const water=new THREE.Mesh(new THREE.PlaneGeometry(130,110),new THREE.MeshStandardMaterial({color:look.water,emissive:'#130f3a',roughness:.45,metalness:.12}));
    water.rotation.x=-Math.PI/2;water.position.set(centre.x,-.54,centre.z);scene.add(water);
    const short=[],tall=[],rocks=[];
    for(let i=0;i<700;i++){
      const x=centre.x-48+96*rng(i,22),z=centre.z-44+84*rng(42,i),y=terrainY(x,z);
      if(y<-.2)continue;
      let clear=true;
      for(let p=0;p<=1;p+=.003){
        const where=roadPlan(p);
        if(Math.hypot(where.x-x,where.z-z)<2.2 && floorAt(p,0)-y<4.5){clear=false;break;}
      }
      if(!clear)continue;
      const size=.8+1.6*rng(i+101,33),isTall=i%3===0,top=size*(isTall?2.43:1.43);
      if(i%5&&screensRoad(x,y,z,top,view))continue;
      if(i%5===0){if(!screensRoad(x,y,z,size*.9,view))rocks.push(transform(x,y,z,rng(i,11)*6,size*1.2,size*.8,size));}
      else (isTall?tall:short).push(transform(x,y-.05,z,rng(i,81)*6,size,size*(.85+rng(i,55)*.4),size));
    }
    // Golden trees against the violet ground; one plain material for both
    // (the kit paints its trees near-black).
    const leaves=kit.tree.getObjectByProperty('isMesh',true).material.clone();
    leaves.map=null;leaves.color.set(look.leaves);leaves.emissive.set('#6b3a00');leaves.emissiveIntensity=.3;
    for(const model of [kit.tree,kit['tree-tall']])model.traverse(node=>{if(node.isMesh)node.material=leaves;});
    instances(scene,kit.tree,short);instances(scene,kit['tree-tall'],tall);
    const outcrops=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:'#6d5d93',roughness:1,flatShading:true}),rocks.length);
    rocks.forEach((m,i)=>outcrops.setMatrixAt(i,m));outcrops.computeBoundingSphere();scene.add(outcrops);
  }
  // True when another stretch of road passes beneath this point (the helix):
  // a trestle there would stand on the lower road.
  function overRoad(p,x,z,y) {
    for(let i=0;i<=480;i++){
      const q=i/480;
      if(Math.abs(q-p)*length<3.2)continue;
      const f=roadPlan(q);
      if(Math.hypot(f.x-x,f.z-z)<roadProfile(q).width/2+.75&&floorAt(q,0)<y-.3)return true;
    }
    return false;
  }
  function fixtures(scene,kit) {
    const posts=[[],[],[]], flags=[],gates=[],fanFrames=[],flaps=[];
    const cubes=new THREE.BoxGeometry(1,1,1), bolts=new THREE.CylinderGeometry(.055,.055,1,6);
    const mats=new Map(), batches=new Map();
    function add(geometry,color,matrix){
      if(!mats.has(color))mats.set(color,new THREE.MeshStandardMaterial({color,roughness:.62}));
      const key=geometry.uuid+color;
      if(!batches.has(key))batches.set(key,{geometry,mat:mats.get(color),parts:[]});
      batches.get(key).parts.push(matrix);
    }
    function rod(start,end,thick,color) {
      const a=new THREE.Vector3(...start),b=new THREE.Vector3(...end),delta=b.clone().sub(a);
      const turn=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());
      const m=new THREE.Matrix4().compose(a.lerp(b,.5),turn,new THREE.Vector3(thick/.055,delta.length(),thick/.055));
      add(bolts,color,m);
    }
    function box(f,side,level,wide,tall,deep,color){
      const [x,y,z]=place(f,side,level);
      add(cubes,color,transform(x,y,z,Math.atan2(f.dx,f.dz),wide,tall,deep));
    }
    function label(p,word,tint){
      const f=frame(p),side=(p===1?1:-1)*(f.scale*.85+.45);
      const [x,y,z]=place(f,side,.15);flags.push(transform(x,y,z,Math.atan2(f.dx,f.dz)+Math.PI/4,1.05));
      const text=badge(word,tint,word.length*.18+.47,.37);
      text.position.set(x,y+1.12,z);scene.add(text);
    }
    label(0,'START','#3c2f8f');label(1,'FINISH','#b5561c');
    // Kit banner frames stand either side of the start and finish lines.
    for(const p of [.004,1]){
      const f=frame(p);
      for(const s of [-1,1]){const [x,y,z]=place(f,s*(f.scale*.7+.42),.2);gates.push(transform(x,y,z,Math.atan2(f.dx,f.dz)+Math.PI/2,1.15));}
    }
    // Leave the flat and raised lips clear of the funnel mouth.
    {
      const f=frame(-3.35/length),[x,y,z]=place(f,0,.45);
      const hopper=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(-.16,Math.atan2(f.dx,f.dz)+Math.PI/2,0,'YXZ')),new THREE.Vector3(3.2,2.2,2.4));
      instances(scene,kit.funnel,[hopper]);
    }
    // Kit trestles under the road wherever nothing lies below it, plus one tall
    // column up the middle of the helix.
    function trestle(x,z,top,bottom,yaw,width){
      const h=Math.max(.6,top-bottom),n=Math.max(0,Math.ceil((h-1.2)/2.2)),sy=h/(1.2+n*.5);
      posts[0].push(transform(x,bottom,z,yaw,.95,sy,.95));
      for(let j=0;j<n;j++)posts[1].push(transform(x,bottom+(1+j)*.5*sy,z,yaw,.82,sy,.82));
      posts[2].push(transform(x,bottom+(1+n)*.5*sy,z,yaw,width,sy,.92));
    }
    for(let d=.6;d<length;d+=3.1){
      const p=d/length,f=frame(p);
      if(overRoad(p,f.x,f.z,f.y))continue;
      const bottom=Math.max(-.75,terrainY(f.x,f.z)-.15);
      trestle(f.x,f.z,f.y,bottom,Math.atan2(f.dx,f.dz),1.4*f.scale);
    }
    const helix=hazards.find(h=>h.kind==='helix');
    if(helix){
      const a=roadPlan(helix.from),b=roadPlan(helix.from+(helix.to-helix.from)/3);
      const cx=(a.x+b.x)/2,cz=(a.z+b.z)/2,top=roadProfile(helix.from).elevation+.4;
      trestle(cx,cz,top,Math.max(-.75,terrainY(cx,cz)-.15),0,1.3);
    }
    ['bottom','middle','top'].forEach((key,i)=>instances(scene,kit['support-color-single-'+key],posts[i]));
    // Crosswind fans: kit standing fans either side, facing across the road.
    // Their rotors turn with the leader's progress, so every screen agrees.
    const rotors=[];
    for(const fan of fans){
      for(let i=0;i<3;i++){
        const p=fan.from+(i+.5)*(fan.to-fan.from)/3,f=frame(p);
        for(const s of [-1,1]){
          const [x,y,z]=place(f,s*(f.scale*.7+.55),.02);
          fanFrames.push(transform(x,y,z,Math.atan2(f.dx,f.dz)-s*Math.PI/2,1.05));
        }
      }
    }
    instances(scene,kit['fan-standing-four'],fanFrames,node=>node.name==='fan');
    const rotor=kit['fan-standing-four'].getObjectByName('fan');
    if(rotor&&fanFrames.length){
      kit['fan-standing-four'].updateMatrixWorld(true);
      const spinning=new THREE.InstancedMesh(rotor.geometry,rotor.material,fanFrames.length);
      fanFrames.forEach((m,i)=>{rotors.push(new THREE.Matrix4().multiplyMatrices(m,rotor.matrixWorld));spinning.setMatrixAt(i,rotors[i]);});
      spinning.computeBoundingSphere();scene.add(spinning);
      const turn=new THREE.Matrix4(),next=new THREE.Matrix4();
      rotors.spin=angle=>{
        turn.makeRotationZ(angle);
        rotors.forEach((m,i)=>spinning.setMatrixAt(i,next.multiplyMatrices(m,turn)));
        spinning.instanceMatrix.needsUpdate=true;
      };
    }
    for(const h of hazards){
      const f=frame(h.at),w=f.scale*.7;
      if(h.kind==='bumps'){
        for(let i=0;i<3;i++){
          const crest=frame(h.from+(i+.5)*(h.to-h.from)/3);
          for(const side of [-1,1])box(crest,side*crest.scale*.74,.36,.13,.14,.10,'#ffb12e');
        }
        continue;
      }
      if(h.kind!=='hurdle'&&h.kind!=='barrier')continue;
      const top=h.kind==='barrier'?.47:.39;
      const axle=new THREE.Group(), hinge=new THREE.Group();
      axle.position.set(f.x,f.y+.25,f.z);axle.rotation.y=Math.atan2(f.dx,f.dz);
      axle.rotation.z=Math.atan(f.bank);axle.add(hinge);scene.add(axle);flaps.push(hinge);
      for(let parity=0;parity<2;parity++){
        const shade=parity?'#2a2160':h.kind==='barrier'?'#ff7a3d':'#ffc94b';
        const stripes=new THREE.InstancedMesh(cubes,new THREE.MeshStandardMaterial({color:shade,roughness:.5}),6);
        for(let j=0;j<6;j++){
          const i=2*j+parity,side=-w+(i+.5)*2*w/12;
          stripes.setMatrixAt(j,transform(side,top-.055+shoulder(side/f.scale,f.open),0,0,2*w/12+.005,.11,.11));
        }
        stripes.computeBoundingSphere();hinge.add(stripes);
      }
      for(const side of [-1,1]) {
        const linkage=new THREE.Mesh(cubes,new THREE.MeshStandardMaterial({color:'#e9d7ff',roughness:.56}));
        linkage.scale.set(.075,top,.07);linkage.position.set(side*w,top/2,0);hinge.add(linkage);
        box(f,side*(w+.06),.28,.115,.22,.19,'#ffcf73');
      }
    }
    // Sector posts: violet stems with a yellow cap at each new row or turn.
    for(const s of sectors.slice(1)){
      const f=frame(s.from);
      for(const side of [-1,1]) {
        const x=side*(f.scale*.83+.12);
        box(f,x,.61,.10,1.08,.095,'#7b6bd6');box(f,x,.97,.20,.27,.12,'#ffc244');
      }
    }
    // Clock gates (7 December 2026): yellow posts either side and a panel for
    // each half of the road. A closed half stands up; an open half lies flat as
    // a slot in the road. The state comes from the heat (row.gates), so every
    // screen shows the gate the simulation is using.
    const clock=hazards.filter(h=>h.kind==='lock'||h.kind==='shutter');
    let panels=null;
    const panel=new THREE.Matrix4();
    if(clock.length){
      panels=new THREE.InstancedMesh(cubes,new THREE.MeshStandardMaterial({color:'#ff8a3d',emissive:'#5a1d00',emissiveIntensity:.3,roughness:.5}),clock.length*2);
      panels.frustumCulled=false;
      for(const g of clock){
        const f=frame(g.at),w=f.scale*.7;
        for(const s of [-1,1]){box(f,s*(w+.05),.42,.09,.5,.09,'#ffc244');box(f,s*(w+.05),.69,.14,.08,.12,'#2a2160');}
      }
      scene.add(panels);
    }
    function setGates(states){
      if(!panels)return;
      clock.forEach((g,i)=>{
        const f=frame(g.at),w=f.scale*.7,block=states?.find(state=>state.id===g.id)?.block??null,yaw=Math.atan2(f.dx,f.dz);
        [-1,1].forEach((s,j)=>{
          const shut=block==='all'||block===s,x=s*w/2,tall=shut?.3:.012;
          panel.copy(transform(f.x+f.dz*x,floorAt(g.at,x)+tall/2,f.z-f.dx*x,yaw,w-.02,tall,shut?.06:.1));
          panels.setMatrixAt(2*i+j,panel);
        });
      });
      panels.instanceMatrix.needsUpdate=true;
    }
    setGates([]);
    // Spinners (8 December 2026): a striped bar turning about a violet post,
    // one instanced bar and one instanced post for the whole course. The angle
    // comes from the heat (row.spinners) on the race clock, so every screen
    // shows the sweep the simulation is using.
    const turning=hazards.filter(h=>h.kind==='spinner');
    let bars=null;
    const barMatrix=new THREE.Matrix4();
    if(turning.length){
      // Alternating colour bands make the sweep easy to follow. They are
      // baked into one geometry, so all spinners still share a single draw.
      const segmentedBar=new THREE.BoxGeometry(1,1,1,8,1,1);
      const stripedBar=segmentedBar.toNonIndexed();
      segmentedBar.dispose();
      const positions=stripedBar.getAttribute('position');
      const colors=new Float32Array(positions.count*3);
      const bands=[new THREE.Color('#ffc244'),new THREE.Color('#3a2f7d')];
      for(let vertex=0;vertex<positions.count;vertex+=3){
        const centre=(positions.getX(vertex)+positions.getX(vertex+1)+positions.getX(vertex+2))/3;
        const band=Math.min(7,Math.max(0,Math.floor((centre+.5)*8)));
        const tint=bands[band%2];
        for(let corner=0;corner<3;corner++)colors.set([tint.r,tint.g,tint.b],(vertex+corner)*3);
      }
      stripedBar.setAttribute('color',new THREE.BufferAttribute(colors,3));
      bars=new THREE.InstancedMesh(stripedBar,new THREE.MeshStandardMaterial({vertexColors:true,emissive:'#5a2d00',emissiveIntensity:.3,roughness:.45}),turning.length);
      bars.frustumCulled=false;
      const hubs=new THREE.InstancedMesh(new THREE.CylinderGeometry(.075,.09,.34,12),new THREE.MeshStandardMaterial({color:'#3a2f7d',roughness:.5}),turning.length);
      turning.forEach((h,i)=>{const f=roadPlan(h.at),x=h.x??0;hubs.setMatrixAt(i,transform(f.x+f.dz*x,floorAt(h.at,x)+.17,f.z-f.dx*x,0,1));});
      hubs.computeBoundingSphere();scene.add(bars,hubs);
    }
    function setSpinners(states){
      if(!bars)return;
      turning.forEach((h,i)=>{
        const f=roadPlan(h.at),x=h.x??0,angle=Number(states?.find(state=>state.id===h.id)?.angle)||0;
        const wx=Math.cos(angle)*f.dx+Math.sin(angle)*f.dz,wz=Math.cos(angle)*f.dz-Math.sin(angle)*f.dx;
        barMatrix.copy(transform(f.x+f.dz*x,floorAt(h.at,x)+.2,f.z-f.dx*x,Math.atan2(-wz,wx),2*(h.arm??.6),.13,2*(h.thick??.045)));
        bars.setMatrixAt(i,barMatrix);
      });
      bars.instanceMatrix.needsUpdate=true;
    }
    setSpinners([]);
    instances(scene,kit['banner-hanging-double'],flags);
    instances(scene,kit['banner-high'],gates);
    for(const {geometry,mat,parts} of batches.values()){
      const obj=new THREE.InstancedMesh(geometry,mat,parts.length);
      parts.forEach((m,i)=>obj.setMatrixAt(i,m));obj.computeBoundingSphere();scene.add(obj);
    }
    return {spin:rotors.spin??(()=>{}),flaps,setGates,setSpinners};
  }
  const parts = {length, roadPlan, roadProfile, floorAt, gapAt, frame, centre, look,
    runningSurface, paintRoad, edgeGuards, obstacles, landscape, skyline, fixtures};
  sceneParts.set(model.id, parts);
  return parts;
}


/** The supplied heat owns every position, contact and finishing order. */
export async function mountCourse(element, options={}) {
  // options.course names the heat's course; anything else draws Switchback.
  const model=courseModel(options.course);
  const {length, roadProfile, floorAt, gapAt, frame, centre, look, runningSurface, paintRoad, edgeGuards, obstacles, landscape, skyline, fixtures}=courseScene(model);
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  const scene=new THREE.Scene(), tv=new THREE.OrthographicCamera(-6,6,4,-4,.2,390);
  const pov=new THREE.PerspectiveCamera(66,1,.045,135);
  const cameraView=options.view==='pov'?'pov':'tv';
  let follow=options.marbleId??options.focusId??0;
  // Only a viewer with a marble (a phone or solo practice) gets YOU on the TV view.
  const highlight=cameraView==='tv'&&Number.isInteger(options.marbleId);
  let dead=false,observer,visibility,inView=true,width=0,height=0,lastPaint=-Infinity;
  const canvas=renderer.domElement,sources=[];
  function dispose(){
    if(dead)return;
    dead=true;observer?.disconnect();visibility?.disconnect();canvas.removeEventListener('webglcontextlost',lost);
    release(scene,sources,renderer);
  }
  function lost(event){event.preventDefault();dispose();element.dispatchEvent(new Event('marble-context-lost'));}
  try{
    renderer.setClearColor(look.sky,1);renderer.outputColorSpace=THREE.SRGBColorSpace;
    const loader=new GLTFLoader();
    const models=cameraView==='pov'?[...trackModels,driverShell]:trackModels;
    const loads=await Promise.allSettled(models.map(name=>loader.loadAsync(new URL('./assets/'+name+'.glb',import.meta.url).href)));
    const kit={};
    for(let i=0;i<loads.length;i++)if(loads[i].status==='fulfilled'){
      kit[models[i]]=loads[i].value.scene;sources.push(loads[i].value.scene);
    }
    if(loads.some(item=>item.status==='rejected'))throw new Error('The marble kit could not be loaded.');
    if(renderer.getContext().isContextLost())throw new Error('WebGL became unavailable.');
    canvas.addEventListener('webglcontextlost',lost);
    // Each model file carries its own copy of the shared colormap. Keep one
    // material and texture for the whole kit and free the duplicates now.
    let colormap;
    for(const model of Object.values(kit))model.traverse(node=>{
      if(!node.isMesh||node.material?.name!=='colormap')return;
      if(!colormap){colormap=node.material;return;}
      if(node.material!==colormap){node.material.map?.dispose();node.material.dispose();node.material=colormap;}
    });
    // The TV looks down the hillside from in front of the finish, high enough
    // to see every row at once.
    const top=roadProfile(0).elevation,low=roadProfile(1).elevation,mid=(top+low)/2;
    tv.position.set(centre.x+7,mid+58,centre.z+46);tv.lookAt(centre.x,mid,centre.z);tv.updateMatrixWorld();
    const view=tv.position.clone().sub(new THREE.Vector3(centre.x,mid,centre.z)).normalize();
    runningSurface(scene,kit['straight-wide'].getObjectByProperty('isMesh',true),null);
    paintRoad(scene);edgeGuards(scene);obstacles(scene);landscape(scene,kit,view);
    if(cameraView==='pov')scene.background=skyline();
    const furniture=fixtures(scene,kit);
    renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
    scene.traverse(node=>{if(node.isMesh){node.castShadow=true;node.receiveShadow=true;}});
    scene.fog=new THREE.FogExp2(look.fog,cameraView==='pov'?.02:.002);
    scene.add(new THREE.HemisphereLight(...look.hemisphere));
    const sun=new THREE.DirectionalLight(...look.sun);
    sun.position.set(centre.x-30,70,centre.z+32);sun.target.position.set(centre.x,0,centre.z);scene.add(sun.target);sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-46,right:46,top:44,bottom:-44,near:1,far:170});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);
    sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;scene.add(sun);
    const rim=new THREE.DirectionalLight(...look.rim);rim.position.set(8,7,-5);scene.add(rim);
    // A roller shell peeks into the bottom of the driver's view like a kart nose;
    // its centre is otherwise clear and the camera never rotates with the ball.
    // The flattened outline belongs to the still outer group; only the round
    // sphere inside it turns with the marble. Turning the flattened shape itself
    // made its outline swell, shrink and tip as the ball rolled: a wobble.
    const hood=new THREE.Group();
    // The hood belongs to the camera. Draw it last, in the same pass, so a
    // nearby guardrail cannot cut through it. Only its colour map is shared:
    // rivals in the race still test depth against the actual world.
    const hoodFinish=new THREE.MeshStandardMaterial({
      depthTest:false,depthWrite:false,transparent:true,blending:THREE.NoBlending,
    });
    const hoodBall=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),hoodFinish);
    hood.renderOrder=100;
    hoodBall.frustumCulled=false;hood.add(hoodBall);
    hood.scale.set(.31,.20,.25);hood.position.set(0,-.48,-.62);hood.visible=false;
    pov.add(hood);scene.add(pov);
    canvas.setAttribute('aria-hidden','true');canvas.dataset.view=cameraView;canvas.dataset.course=model.id;element.append(canvas);
    // One geometry per mounted scene. release() deduplicates the final disposal.
    const coreGeometry=new THREE.SphereGeometry(.185,24,16);
    const runners=new Map(), projected=new THREE.Vector3(), target=new THREE.Vector3(), eye=new THREE.Vector3();
    let latest=[],previousFit=null;
    // The whole course outline, in TV camera space: the shot when there are
    // no marbles to follow. The camera's direction never changes; only its
    // window moves and zooms.
    const outline=[];
    for(let i=0;i<=96;i++){
      const p=i/96,f=frame(p);
      for(const side of [-1,1]){
        projected.set(...place(f,side*(f.scale*.8),.5)).applyMatrix4(tv.matrixWorldInverse);
        outline.push({x:projected.x,y:projected.y,pad:.45});
      }
    }
    function resize(){
      if(dead)return;
      width=element.clientWidth;height=element.clientHeight;if(!width||!height)return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25,Math.sqrt(620000/(width*height))));
      renderer.setSize(width,height,false);
      pov.aspect=width/height;pov.fov=pov.aspect<.92?77:64;pov.updateProjectionMatrix();previousFit=null;paint(true);
    }
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    // The race leader's gold "1" beside its plate on the TV (one sprite).
    const crown=cameraView==='tv'?plate('1','#ffc244',null,'#2a2160'):null;
    if(crown){crown.material.depthTest=false;crown.renderOrder=13;crown.visible=false;scene.add(crown);}
    let shot={};
    // The bottom of the broadcast picture carries the caption strip and the
    // course map (room screens), so the subjects are framed above it.
    const reserve=clamp(Number(options.reserve)||0,0,.4);
    function wholeCourse(){
      return fitBroadcast(outline,width/height,null,1);
    }
    // Quality pass (16 December 2026): a broadcast camera. It frames the
    // leading group (or this screen's own marble while it races), as tight as
    // a marble about 25 pixels across and never wider than a fixed limit;
    // whoever does not fit is on the course map in the corner. The leader (or
    // the focus marble) is always wholly in the picture.
    function tvFrame(rows,dt) {
      hood.visible=false;
      if(canvas.dataset.follow!==undefined)delete canvas.dataset.follow;
      const aspect=width/height,limits=shotLimits(aspect);
      const order=broadcastOrder(rows,highlight?follow:undefined).filter(row=>runners.has(row.id));
      const marblePoint=row=>{
        const m=runners.get(row.id);
        projected.set(m.position.x,m.position.y+.17,m.position.z).applyMatrix4(tv.matrixWorldInverse);
        return {x:projected.x,y:projected.y,pad:.75,crossed:row.progress>=1};
      };
      let fit;
      const marbles=order.map(marblePoint);
      if(marbles.length){
        // Lead room: the road a few metres ahead of the leading subject comes
        // second, so a long pack gives way before the view ahead does.
        const lead=order[0],list=[{...marbles[0],label:true}];
        if(lead.progress<1){
          const ahead=frame(Math.min(1,(Number(lead.stationMeters)||lead.progress*length)/length+3/length));
          projected.set(ahead.x,ahead.y+.42,ahead.z).applyMatrix4(tv.matrixWorldInverse);
          list.push({x:projected.x,y:projected.y,pad:.5});
        }
        list.push(...marbles.slice(1).map(p=>({...p,label:true})));
        const pack=broadcastPack(list,aspect,limits.most);
        // Room above each marble for its plate.
        const framed=pack.flatMap(p=>p.label?[p,{x:p.x,y:p.y+1.05,pad:.5}]:[p]);
        fit=followShot(framed,framed.slice(0,2),aspect,previousFit,dt,limits.least,reserve);
      }else fit=wholeCourse();
      if(!fit)return;
      // The empty overview can be tens of metres wider than the race. Cut
      // straight to the first populated shot so a stationary starting grid
      // is readable even when no further frame is due. Ease between race shots.
      previousFit=marbles.length ? fit : null;
      tv.left=fit.x-fit.halfX;tv.right=fit.x+fit.halfX;
      tv.top=fit.y+fit.halfY;tv.bottom=fit.y-fit.halfY;tv.updateProjectionMatrix();
      const pixel=(tv.top-tv.bottom)/height, px=clamp(height*.058,18,46), labelH=px*pixel, placed=[];
      const finishers=rows.filter(row=>row.progress>=1).sort((a,b)=>(a.finish??0)-(b.finish??0)).slice(0,3).map(row=>row.id);
      const mineRow=highlight?rows.find(row=>row.id===follow):undefined;
      const priority=mineRow?[mineRow,...rows.filter(row=>row!==mineRow)]:rows;
      const leaderId=rows[0]?.id;
      if(crown)crown.visible=false;
      // A wide TV sees both lips almost edge-on. Fan the names out to
      // either side for the first metres, leaving the actual pack visible.
      const grid=new Map();
      if(marbles.length>12 && aspect>=1.5 && reserve<=.24 && rows[0].stationMeters<2){
        const byLip=marbles.map((point,i)=>({...point,id:order[i].id,height:order[i].height})).sort((a,b)=>b.height-a.height);
        const half=Math.floor(byLip.length/2);
        for(const side of [-1,1]){
          const edge=side*Math.max(...marbles.map(p=>p.x*side));
          const column=side<0?byLip.slice(0,half):byLip.slice(half);
          const middle=tv.top-fit.halfY*(1-reserve);
          column.sort((a,b)=>b.y-a.y).forEach((p,i)=>grid.set(p.id,{
            side, edge:edge+side*.7, y:middle+((column.length-1)/2-i)*labelH*1.08,
          }));
        }
      }
      const labels=[];
      for(const row of priority){
        const m=runners.get(row.id);
        if(!m)continue;
        // A finished marble keeps its plate only on the podium places.
        if(row.progress>=1&&!finishers.includes(row.id)&&row!==mineRow)continue;
        projected.copy(m.position).applyMatrix4(tv.matrixWorldInverse);
        const inside=projected.x>tv.left-.1&&projected.x<tv.right+.1&&projected.y>tv.bottom-.1&&projected.y<tv.top+.1;
        if(!inside)continue;
        const label=m.badgeTop,w=labelH*m.widthRatio,key=row===mineRow||row.id===leaderId;
        const cell=grid.get(row.id);
        const x=clamp(cell?cell.edge+cell.side*w/2:projected.x,tv.left+w*.54,tv.right-w*.54);
        const y=cell?.y ?? clamp(projected.y+Math.max(.4,24*pixel),tv.bottom+labelH*.58,tv.top-labelH*.58);
        let position=null;
        for(const offset of [0,1,-1,2,-2,3]){
          const candidate=clamp(y+offset*labelH*1.12,tv.bottom+labelH*.58,tv.top-labelH*.58);
          if(placed.every(other=>Math.abs(x-other.x)>(w+other.w)/2*1.04||Math.abs(candidate-other.y)>labelH*1.04)){position=candidate;break;}
        }
        // Rather than stack one plate over another, a minor plate waits for
        // room; this screen's own marble and the leader always show.
        if(position===null){if(!key)continue;position=y;}
        placed.push({x,y:position,w});
        label.scale.set(w,labelH,1);label.visible=true;
        label.position.set(x,position,projected.z).applyMatrix4(tv.matrixWorld);
        if(cell)target.set(x-cell.side*w*.48,position,projected.z);
        else target.set(x,position+(projected.y<position?-1:1)*labelH*.48,projected.z);
        target.applyMatrix4(tv.matrixWorld);
        if(m.tether){
          const line=m.tether.geometry.attributes.position;
          line.setXYZ(0,m.position.x,m.position.y,m.position.z);line.setXYZ(1,target.x,target.y,target.z);
          line.needsUpdate=true;m.tether.visible=true;
        }
        if(crown&&!cell&&row.id===leaderId){
          crown.scale.set(labelH*crown.userData.ratio*.82,labelH*.82,1);crown.visible=true;
          crown.position.set(x-w/2-labelH*crown.userData.ratio*.46,position,projected.z).applyMatrix4(tv.matrixWorld);
        }
        labels.push({id:row.id,x,y:position,w,h:labelH});
      }
      const toScreen=(x,y)=>({x:(x-tv.left)/(tv.right-tv.left)*width,y:(tv.top-y)/(tv.top-tv.bottom)*height});
      shot={view:'tv',width,height,required:order[0]?.id??null,
        marbles:order.map(row=>{
          const m=runners.get(row.id);
          const diameter=2*m.core.geometry.parameters.radius*m.ball.scale.x/pixel;
          projected.copy(m.position).applyMatrix4(tv.matrixWorldInverse);
          return {id:row.id,diameter,...toScreen(projected.x,projected.y)};
        }),
        labels:labels.map(l=>{const c=toScreen(l.x,l.y);return {id:l.id,left:c.x-l.w/pixel/2,right:c.x+l.w/pixel/2,top:c.y-l.h/pixel/2,bottom:c.y+l.h/pixel/2};})};
      const ids=rows.map(r=>r.id).join(',');
      if(canvas.dataset.leaders!==ids)canvas.dataset.leaders=ids;
      renderer.render(scene,tv);
    }
    function driverFrame(owner) {
      const entry=runners.get(owner.id),p=owner.progress,f=frame(p),side=Number(owner.lateralMeters)||0;
      const speed=Math.max(0,owner.velocity?.forward??0), ahead=clamp(4.9+speed*.39,4.9,9.3);
      const near=frame(p+2.4/length),far=frame(p+ahead/length);
      const y=entry.position.y;
      eye.set(entry.position.x,y+.34,entry.position.z);
      // Choose the upcoming bend and gradient from the road, not a spinning
      // sphere normal. This preserves a level horizon over banking and impacts.
      target.set(far.x+far.dz*side*.34,far.y+.56+Math.min(0,(y-entry.surface)*.10),far.z-far.dx*side*.34);
      const aimX=near.dx*.18+f.dx*.09,aimZ=near.dz*.18+f.dz*.09;
      target.x+=aimX;target.z+=aimZ;
      pov.position.copy(eye);pov.up.set(0,1,0);pov.lookAt(target);pov.updateMatrixWorld();
      const pixelScale=2*Math.tan(THREE.MathUtils.degToRad(pov.fov/2))/height;
      for(const m of runners.values()){
        if(!m.head.visible)continue;
        const depth=-projected.copy(m.position).applyMatrix4(pov.matrixWorldInverse).z;
        // Neighbours can touch the camera. A nameplate must never fill the
        // screen while two spheres make contact or pass one another.
        if(depth<1.10||depth>10)continue;
        const h=Math.min(.2,depth*pixelScale*16);
        m.badgeTop.visible=true;m.badgeTop.scale.set(h*m.widthRatio,h,1);
        m.badgeTop.position.copy(m.position);m.badgeTop.position.y+=m.radius+h*.8;
      }
      hood.visible=true;hoodBall.rotation.x=entry.ball.rotation.x;hoodBall.rotation.z=entry.ball.rotation.z;
      if(hoodFinish.map!==entry.material.map){
        const {map,metalness,roughness}=entry.material;
        hoodFinish.setValues({map,metalness,roughness});
      }
      if(canvas.dataset.follow!==String(owner.id))canvas.dataset.follow=String(owner.id);
      renderer.render(scene,pov);
    }
    // Larger fields fire from two levels of the hopper. The upper tray ends
    // exactly where the airborne marbles leave it. Sample the outer launch
    // point without drawing from the heat's RNG. One mesh for the whole lip.
    let upperTray;
    function makeTray(){
      const exit=model.dynamics.makeBody(23,24,()=>.5);
      const tray=meshBuilder(), enamel=new THREE.Color(colors.curb), rim=new THREE.Color(colors.stripe);
      const bed=new THREE.Color(colors.open), wall=new THREE.Color(colors.wall);
      const face=(a,b,c,d,color)=>{
        const i=tray.vertex(a,color);
        tray.vertex(b,color);tray.vertex(c,color);tray.vertex(d,color);
        tray.indices.push(i,i+1,i+2,i,i+2,i+3);
      };
      let last;
      for(let i=0;i<=24;i++){
        const side=(i/12-1)*(exit.x+exit.radius);
        const p=exit.s*Math.abs(side/exit.x)/length, f=frame(p);
        const top=floorAt(p,side)+exit.y;
        const point=(back,down)=>[f.x+f.dz*side-f.dx*back,top-down,f.z-f.dx*side-f.dz*back];
        const strip={end:point(0,0),mark:point(.29,.035),base:point(.95,.11),bottom:point(0,.12)};
        if(last){
          face(last.end,strip.end,strip.mark,last.mark,i%2?enamel:rim);
          face(last.mark,strip.mark,strip.base,last.base,bed);
          face(last.bottom,strip.bottom,strip.end,last.end,wall);
        }
        last=strip;
      }
      const mesh=tray.result(litVertices());
      scene.add(mesh);
      return mesh;
    }
    function paint(force){
      const now=performance.now();
      if(dead||!width||!height||!inView||document.hidden||(!force&&now-lastPaint<(reduced.matches?100:1000/30)))return;
      const dt=Number.isFinite(lastPaint)?Math.min(.7,(now-lastPaint)/1000):1;
      lastPaint=now;
      if(latest.length>12 && !upperTray)upperTray=makeTray();
      if(upperTray)upperTray.visible=latest.length>12;
      for(const entry of runners.values()){
        entry.head.visible=false;entry.ring.visible=false;entry.badgeTop.visible=false;
        if(entry.tether)entry.tether.visible=false;
      }
      const owner=latest.find(r=>r.id===follow);
      for(const [place,racer] of latest.entries()){
        if(!Number.isInteger(racer.id)||!Number.isFinite(racer.progress))continue;
        let entry=runners.get(racer.id);
        const mine=highlight&&racer.id===follow;
        if(entry&&entry.mine!==mine){
          // The chosen marble changed before the gun: rebuild both labels.
          // Materials are private. Core, shell geometry and sprite quad are shared.
          const parts=[entry.head,entry.ring,entry.badgeTop,entry.tether].filter(Boolean);
          scene.remove(...parts);
          for(const part of parts)part.traverse(node=>{for(const m of [].concat(node.material??[])){m.map?.dispose();m.dispose();}});
          for(const g of [entry.ring.geometry,entry.tether?.geometry])g?.dispose();
          runners.delete(racer.id);entry=undefined;
        }
        if(!entry){entry=makeRacer(scene,kit[driverShell],coreGeometry,racer,cameraView,mine);runners.set(racer.id,entry);}
        const p=Number.isFinite(racer.stationMeters)?Math.min(1,racer.stationMeters/length):clamp(racer.progress,0,1);
        const f=frame(p),side=Number(racer.lateralMeters)||0,r=Number(racer.radius)||.17;
        const surface=floorAt(p,side),air=Number(racer.height)||0;
        entry.surface=surface;
        entry.position.set(f.x+f.dz*side,surface+r+air,f.z-f.dx*side);
        entry.head.position.copy(entry.position);entry.head.rotation.y=Math.atan2(f.dx,f.dz);
        entry.head.visible=cameraView!=='pov'||racer.id!==follow;
        entry.ball.rotation.x=(p*length/r)%(2*Math.PI);
        entry.ball.rotation.z=-side/r;
        // Keep every marble and its nameplate; limit decorative rings on a crowded TV grid.
        entry.ring.visible=entry.head.visible&&!gapAt(p)&&(cameraView!=='tv'||latest.length<=12||place<6||mine);
        entry.ring.position.set(entry.position.x,surface+.013,entry.position.z);
        entry.ring.material.opacity=clamp(.77-air*.45,.17,.77);
      }
      const flaps=latest.find(r=>r.gateAngles)?.gateAngles??[];
      furniture.flaps.forEach((hinge,i)=>{hinge.rotation.x=Number(flaps[i])||0;});
      furniture.setGates(latest.find(r=>r.gates)?.gates);
      furniture.setSpinners(latest.find(r=>r.spinners)?.spinners);
      const lead=Math.max(0,...latest.map(r=>r.progress));
      furniture.spin(lead*158);
      if(cameraView==='pov'&&owner)driverFrame(owner);else tvFrame(latest,dt);
    }
    function draw(rows,marbleId){
      const nextId=Number.isInteger(marbleId)?marbleId:follow;
      const changed=latest.length!==rows.length||nextId!==follow||rows.some(r=>r.progress===1&&!latest.some(o=>o.id===r.id&&o.progress===1));
      follow=nextId;latest=rows;paint(changed);
    }
    observer=new ResizeObserver(resize);observer.observe(element);
    if(typeof IntersectionObserver==='function'){visibility=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;if(inView)paint(true);});visibility.observe(element);}
    // For the browser checks: what the last TV frame framed and labelled, in CSS pixels.
    const inspect=()=>JSON.parse(JSON.stringify(shot));
    resize();return {draw,dispose,inspect};
  }catch(error){dispose();throw error;}
}
