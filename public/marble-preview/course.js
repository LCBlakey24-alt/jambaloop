import * as THREE from '/vendor/three.module.js';
import { GLTFLoader } from '/three-addons/GLTFLoader.js';
import { boostGates, hazards, sectors } from './layout.js';
import { courseLength as length, roadPlan, roadProfile, floorAt, shoulder, approach, overGap as gapAt, lip, lipRun, lipRise, railHeight } from './course-profile.js';
import { cameraSubjects, fitBroadcast } from './camera-fit.js';

const models = ['straight-wide','ramp-start-c','fan-standing-four','support-color-single-bottom',
  'support-color-single-middle','support-color-single-top','banner-hanging-double','tree','marble-center-butterfly-low'];
const gaps = hazards.filter(hazard => hazard.kind === 'gap');
const colors = { bed:'#465c68',open:'#496873',bank:'#556579',wall:'#655581',curb:'#d9ddc9',stripe:'#d78847' };
const clamp = THREE.MathUtils.clamp;
const smooth = (a,b,x) => THREE.MathUtils.smoothstep(x,a,b);
function frame(p) {
  const plan=roadPlan(p), surface=roadProfile(p);
  return {...plan, y:surface.elevation-.25, bank:surface.bank,open:surface.open,scale:surface.width/1.4};
}
function place(f,side,height) {
  return [f.x+f.dz*side,f.y+height+side*f.bank,f.z-f.dx*side];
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
  const boundaries=new Set([-.007,1.009]);
  for(let i=0;i<=Math.ceil(length/.60);i++)boundaries.add(i/Math.ceil(length/.60));
  for(const g of gaps) for(const p of [g.from-lipRun,g.from,g.to])boundaries.add(p);
  for(const h of hazards.filter(h=>h.kind==='bumps'))for(let i=0;i<=24;i++)boundaries.add(h.from+i*(h.to-h.from)/24);
  const cuts=[...boundaries].sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++){
    const from=cuts[i-1],to=cuts[i],middle=(from+to)/2;
    if(gapAt(middle)||approach(middle))continue;
    section(straight,from,to,false,i===1||i===cuts.length-1||gaps.some(g=>Math.abs(from-g.to)<1e-6));
  }
  for(const g of gaps)section(ramp,g.from-lipRun,g.from,true,true);
  scene.add(builder.result(litVertices()));
}
function edgeGuards(scene) {
  const rail=meshBuilder(), posts=[];
  const enamel=new THREE.Color('#abc6bf'),outer=new THREE.Color('#5a807e');
  const radius=.17, cuts=new Set([-.007,1.009]);
  for(let i=0;i<=Math.ceil(length/.6);i++)cuts.add(i/Math.ceil(length/.6));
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
        if(i%4===0){
          const bottom=floorAt(p,side*next.edge),h=Math.max(.025,next.elevation-bottom);
          posts.push(transform(next.top[0],next.elevation-h/2,next.top[2],Math.atan2(next.f.dx,next.f.dz),.042,h,.048));
        }
      }
      last=next;
    }
  }
  scene.add(rail.result(litVertices()));
  const uprights=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
    new THREE.MeshStandardMaterial({color:'#76948f',roughness:.69}),posts.length);
  posts.forEach((m,i)=>uprights.setMatrixAt(i,m));uprights.computeBoundingSphere();scene.add(uprights);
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
  // Only edge lines on open sections: there are no four racing lanes.
  for(let i=0;i<Math.ceil(length/.92);i++){
    const p=i*.92/length,q=p+.60/length;
    if(gaps.some(h=>p<h.to&&q>h.from))continue;
    for(const side of [-.56,.56])quad(p,q,side-.014,side+.014,'#b6d2d1');
  }
  for(const gate of boostGates)for(const delta of [-.21,0,.21]){
    for(const [a,b] of [[-.49,0],[0,.49]])quad(gate+delta/length,gate+(delta+.105)/length,a,b,'#ffc94b',.19);
  }
  for(const h of hazards){
    const p=h.from-(h.kind==='gap'?lipRun:0);
    for(let i=0;i<9;i++){
      const tint=i%2?'#232d39':'#ff9a69';
      quad(p-.11/length,p-.045/length,-.60+i*.133,-.60+(i+1)*.133,tint);
    }
  }
  for(let i=0;i<10;i++)for(let j=0;j<2;j++)
    quad(1+(j-1)*.15/length,1+j*.15/length,-.63+i*.126,-.63+(i+1)*.126,(i+j)%2?'#1b2732':'#fff2ce');
  scene.add(g.result(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
}
const transform = (x, y, z, yaw, sx, sy = sx, sz = sx) => new THREE.Matrix4().compose(
  new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw),new THREE.Vector3(sx,sy,sz));
function instances(scene, model, transforms) {
  if (!transforms.length) return;
  model.updateMatrixWorld(true);
  model.traverse(node => {
    if (!node.isMesh) return;
    const group = new THREE.InstancedMesh(node.geometry,node.material,transforms.length);
    transforms.forEach((matrix,i) => group.setMatrixAt(i,new THREE.Matrix4().multiplyMatrices(matrix,node.matrixWorld)));
    group.computeBoundingSphere();
    scene.add(group);
  });
}
function badge(text, background, width, height, accent) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(128 * width / height); canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background;
  ctx.beginPath();
  const r = Math.min(40,canvas.width/2);
  ctx.moveTo(r,0);ctx.arcTo(canvas.width,0,canvas.width,128,r);ctx.arcTo(canvas.width,128,0,128,r);
  ctx.arcTo(0,128,0,0,r);ctx.arcTo(0,0,canvas.width,0,r);ctx.closePath();ctx.fill();
  if(accent){ctx.save();ctx.clip();ctx.fillStyle=accent;ctx.fillRect(0,112,canvas.width,16);ctx.restore();}
  ctx.fillStyle = '#fff9e9'; ctx.textAlign = 'center';ctx.textBaseline = 'middle';
  ctx.font = '900 80px system-ui,sans-serif';ctx.fillText(text,canvas.width/2,67);
  const map = new THREE.CanvasTexture(canvas);map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({map,depthWrite:false,transparent:true}));
  sprite.scale.set(width,height,1);
  return sprite;
}
const ridgeAnchors=Array.from({length:201},(_,i)=>{
  const p=i/200;
  return {...roadPlan(p),height:roadProfile(p).elevation,drop:gaps.some(g=>Math.abs(g.at-p)<.041)?6.8:2.8};
});
function terrainY(x,z){
  const peak=(a,b,sx,sz,h)=>h*Math.exp(-(((x-a)/sx)**2+((z-b)/sz)**2));
  const slope=1-smooth(-39,34,z);
  const natural=-1.25+25*slope+peak(-48,-41,18,12,12.4)+peak(-14,-47,17,12,10.0)
    +peak(46,-40,15,12,13.0)+peak(-51,2,16,14,3.0)
    +.79*Math.sin(x*.24)*Math.cos(z*.19);
  let ground=natural;
  for(const a of ridgeAnchors){
    const d=Math.hypot(a.x-x,a.z-z);
    if(d<9)ground=Math.min(ground,a.height-a.drop+Math.max(0,d-3)*.68);
  }
  return ground;
}
// A painted, seamless mountain horizon adds depth to downhill POV without
// scattering distant meshes or animating another background scene.
function skyline(){
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=256;
  const ctx=sheet.getContext('2d'),sky=ctx.createLinearGradient(0,0,0,256);
  sky.addColorStop(0,'#5594ad');sky.addColorStop(.42,'#9ccbd2');
  sky.addColorStop(.55,'#d6e0cf');sky.addColorStop(1,'#b1c7b5');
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
  makeRidge(117,9,.7,'#97b6b9');makeRidge(126,8,1.9,'#7b9fa4');
  const map=new THREE.CanvasTexture(sheet);map.colorSpace=THREE.SRGBColorSpace;
  map.mapping=THREE.EquirectangularReflectionMapping;
  return map;
}
function landscape(scene,kit) {
  const mesh=meshBuilder(),palette=['#244950','#2e5358','#375d5f','#426766','#3a575c','#526d67'];
  const color=palette.map(c=>new THREE.Color(c));
  const rng=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n);};
  const countX=64,countZ=50,coords=[];
  for(let j=0;j<=countZ;j++)for(let i=0;i<=countX;i++){
    const x=-76+i*2.4+(rng(i,j)-.5)*.65,z=-64+j*2.6+(rng(j+3,i)-.5)*.65;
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
  const water=new THREE.Mesh(new THREE.PlaneGeometry(160,143),new THREE.MeshStandardMaterial({color:'#257a82',emissive:'#082b32',roughness:.52,metalness:.1}));
  water.rotation.x=-Math.PI/2;water.position.y=-.54;scene.add(water);
  const trees=[],rocks=[];
  for(let i=0;i<800;i++){
    const x=-67+134*rng(i,22),z=-53+106*rng(42,i),y=terrainY(x,z);
    if(y<-.2)continue;
    let clear=true;
    for(let p=0;p<=1;p+=.008){
      const where=roadPlan(p);
      if(Math.hypot(where.x-x,where.z-z)<2.4 && floorAt(p,0)-y<4.1){clear=false;break;}
    }
    if(!clear)continue;
    const size=.88+2.2*rng(i+101,33);
    if(i%4)trees.push(transform(x,y-.05,z,rng(i,81)*6,size,size*(.8+rng(i,55)*.55),size));
    else rocks.push(transform(x,y,z,rng(i,11)*6,size*1.3,size*.85,size));
  }
  kit.tree.traverse(node=>{if(node.isMesh){node.material.color.set('#98caaa');node.material.emissive.set('#254e39');node.material.emissiveIntensity=.45;}});
  instances(scene,kit.tree,trees);
  const outcrops=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:'#617375',roughness:1,flatShading:true}),rocks.length);
  rocks.forEach((m,i)=>outcrops.setMatrixAt(i,m));outcrops.computeBoundingSphere();scene.add(outcrops);
}
function fixtures(scene,kit) {
  const posts=[[],[],[]], flags=[],spin=[],flaps=[];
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
    const f=frame(p),side=(p===1?1:-1)*(f.scale*.85+.50);
    const [x,y,z]=place(f,side,.15);flags.push(transform(x,y,z,Math.atan2(f.dx,f.dz)+Math.PI/4,1.1));
    const text=badge(word,tint,word.length*.18+.47,.37);
    text.position.set(x,y+1.12,z);scene.add(text);
  }
  label(0,'START','#17635e');label(1,'FINISH','#7b422c');
  for(let d=.1;d<length;d+=4.3){
    const p=d/length;
    if(gaps.some(h=>Math.abs(p-h.at)<.017))continue;
    const f=frame(p),bottom=Math.max(-.75,terrainY(f.x,f.z)-.15),h=Math.max(.6,f.y-bottom),yaw=Math.atan2(f.dx,f.dz);
    const n=Math.max(0,Math.ceil((h-1.2)/2.2)),sy=h/(1.2+n*.5);
    posts[0].push(transform(f.x,bottom,f.z,yaw,.95,sy,.95));
    for(let j=0;j<n;j++)posts[1].push(transform(f.x,bottom+(1+j)*.5*sy,f.z,yaw,.82,sy,.82));
    posts[2].push(transform(f.x,bottom+(1+n)*.5*sy,f.z,yaw,1.44*f.scale,sy,.92));
  }
  ['bottom','middle','top'].forEach((key,i)=>instances(scene,kit['support-color-single-'+key],posts[i]));
  for(const h of hazards){
    const f=frame(h.at),w=f.scale*.7;
    if(h.kind==='gap'){
      // Suspended trusses stand outside the running surface. The open mouth
      // has a clearly visible catch net below it rather than an invisible road.
      const l=frame(h.from),r=frame(h.to);
      for(const side of [-1,1]){
        const start=frame(h.from-.029),end=frame(h.to+.029);
        rod(place(start,side*(w+.15),-.21),place(l,side*(w+.15),-.21),.085,'#cd9565');
        rod(place(r,side*(w+.15),-.21),place(end,side*(w+.15),-.21),.085,'#cd9565');
        for(const anchor of [start,end]) {
          const top=place(anchor,side*(w+.20),.88);
          box(anchor,side*(w+.2),.29,.11,1.18,.16,'#d8ad7d');
          const to=anchor===start?l:r;
          rod(top,place(to,side*(w+.15),-.15),.035,'#c6dce0');
        }
      }
      for(let i=0;i<=7;i++){
        const t=i/7;
        rod(place(l,(t-.5)*w*2,-.88),place(r,(t-.5)*w*2,-.87),.018,'#8ab5ad');
      }
      for(let i=0;i<=4;i++){
        const cross=frame(h.from+(h.to-h.from)*i/4);
        rod(place(cross,-w,-.89),place(cross,w,-.89),.018,'#91b9b1');
      }
      continue;
    }
    if(h.kind==='bumps'){
      for(let i=0;i<3;i++){
        const crest=frame(h.from+(i+.5)*(h.to-h.from)/3);
        for(const side of [-1,1])box(crest,side*crest.scale*.60,.36,.13,.14,.10,'#f5aa59');
      }
      continue;
    }
    const top=h.kind==='barrier'?.47:.39;
    const axle=new THREE.Group(), hinge=new THREE.Group();
    axle.position.set(f.x,f.y+.25,f.z);axle.rotation.y=Math.atan2(f.dx,f.dz);
    axle.rotation.z=Math.atan(f.bank);axle.add(hinge);scene.add(axle);flaps.push(hinge);
    for(let parity=0;parity<2;parity++){
      const shade=parity?'#292a40':h.kind==='barrier'?'#ff7966':'#ffc56d';
      const stripes=new THREE.InstancedMesh(cubes,new THREE.MeshStandardMaterial({color:shade,roughness:.5}),6);
      for(let j=0;j<6;j++){
        const i=2*j+parity,side=-w+(i+.5)*2*w/12;
        stripes.setMatrixAt(j,transform(side,top-.055+shoulder(side/f.scale,f.open),0,0,2*w/12+.005,.11,.11));
      }
      stripes.computeBoundingSphere();hinge.add(stripes);
    }
    for(const side of [-1,1]) {
      const linkage=new THREE.Mesh(cubes,new THREE.MeshStandardMaterial({color:'#b8c4c4',roughness:.56}));
      linkage.scale.set(.075,top,.07);linkage.position.set(side*w,top/2,0);hinge.add(linkage);
      box(f,side*(w+.06),.28,.115,.22,.19,'#e2bf94');
    }
    if(h.kind==='barrier') for(const s of [-1,1]){
      const fan=kit['fan-standing-four'].clone(true);
      fan.position.set(...place(f,s*(w+.71),.05));fan.rotation.y=Math.atan2(f.dx,f.dz)-s*Math.PI/2;
      fan.scale.setScalar(1.30);scene.add(fan);spin.push(fan.getObjectByName('fan'));
    }
  }
  for(const s of sectors.slice(1)){
    const f=frame(s.from);
    for(const side of [-1,1]) {
      const x=side*(f.scale*.83+.12);
      box(f,x,.61,.10,1.08,.095,'#98c7bd');box(f,x,.97,.20,.27,.12,'#eb9560');
    }
  }
  instances(scene,kit['banner-hanging-double'],flags);
  for(const {geometry,mat,parts} of batches.values()){
    const obj=new THREE.InstancedMesh(geometry,mat,parts.length);
    parts.forEach((m,i)=>obj.setMatrixAt(i,m));obj.computeBoundingSphere();scene.add(obj);
  }
  return {spin:spin.filter(Boolean),flaps};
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
  const pattern=racer.id%12;
  if(pattern===0||pattern===4){
    for(let y=12;y<185;y+=45){
      const line=Array.from({length:81},(_,i)=>[i*4, y+(pattern===0?Math.sin(i*Math.PI/12)*8:[-8,3,10,2][Math.floor(i/3)%4])]);
      stroke(line,13,shade);stroke(line,4,shine);
    }
  }else if(pattern===1){
    for(let x=-180;x<380;x+=58){stroke([[x,0],[x+110,160]],19,shade);stroke([[x+11,0],[x+121,160]],5,shine);}
  }else if(pattern===5||pattern===9){
    for(let y=17;y<165;y+=39){stroke([[0,y],[320,y]],pattern===5?10:4,shade);stroke([[0,y+7],[320,y+7]],3,shine);}
    if(pattern===9)for(let x=0;x<350;x+=32)stroke([[x,75],[x+12,55]],6,shine);
  }else{
    const glyphs=['','','✦','●','','','♨','❄','◆','','✿','♣'];
    ctx.font='bold 34px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    for(let j=0;j<4;j++)for(let i=-1;i<7;i++){
      const x=i*64+(j%2?32:0),y=j*45+13;
      ctx.fillStyle=shade;ctx.fillText(glyphs[pattern],x+2,y+2);
      ctx.fillStyle=shine;ctx.fillText(glyphs[pattern],x,y);
    }
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;return map;
}
function makeRacer(scene, model, racer, view) {
  const head=new THREE.Group(),ball=model.clone(true),tone=new THREE.Color(racer.color);
  ball.traverse(node=>{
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
  const material=new THREE.MeshStandardMaterial({map:marbleTexture(racer),metalness:racer.id%3===2?.29:.08,roughness:racer.id%3===1?.43:.24});
  const core=new THREE.Mesh(new THREE.SphereGeometry(.185,24,16),material);
  ball.add(core);head.add(ball);
  const broadcast=view==='tv',widthRatio=broadcast?2.35:1;
  const badgeTop=badge(racer.name.slice(0,broadcast?3:1).toUpperCase(),'#142631',widthRatio*.23,.23,racer.color);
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
  const ring=new THREE.Mesh(new THREE.RingGeometry(radius*.83,radius*1.24,22),new THREE.MeshBasicMaterial({color:tone,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide}));
  ring.rotation.x=-Math.PI/2;scene.add(ring);
  return {head,ball,ring,material,badgeTop,tether,widthRatio,radius,position:new THREE.Vector3()};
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

/** The supplied heat owns every position, contact and finishing order. */
export async function mountCourse(element, options={}) {
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  const scene=new THREE.Scene(), tv=new THREE.OrthographicCamera(-6,6,4,-4,.2,390);
  const pov=new THREE.PerspectiveCamera(66,1,.045,135);
  const cameraView=options.view==='pov'?'pov':'tv';
  let follow=options.marbleId??options.focusId??0;
  let dead=false,observer,visibility,inView=true,width=0,height=0,lastPaint=-Infinity;
  const canvas=renderer.domElement,sources=[];
  function dispose(){
    if(dead)return;
    dead=true;observer?.disconnect();visibility?.disconnect();canvas.removeEventListener('webglcontextlost',lost);
    release(scene,sources,renderer);
  }
  function lost(event){event.preventDefault();dispose();element.dispatchEvent(new Event('marble-context-lost'));}
  try{
    renderer.setClearColor(0x8bb4bd,1);renderer.outputColorSpace=THREE.SRGBColorSpace;
    const loader=new GLTFLoader();
    const loads=await Promise.allSettled(models.map(name=>loader.loadAsync(new URL('./assets/'+name+'.glb',import.meta.url).href)));
    const kit={};
    for(let i=0;i<loads.length;i++)if(loads[i].status==='fulfilled'){
      kit[models[i]]=loads[i].value.scene;sources.push(loads[i].value.scene);
    }
    if(loads.some(item=>item.status==='rejected'))throw new Error('The marble kit could not be loaded.');
    if(renderer.getContext().isContextLost())throw new Error('WebGL became unavailable.');
    canvas.addEventListener('webglcontextlost',lost);
    runningSurface(scene,kit['straight-wide'].getObjectByProperty('isMesh',true),kit['ramp-start-c'].getObjectByProperty('isMesh',true));
    paintRoad(scene);edgeGuards(scene);landscape(scene,kit);
    if(cameraView==='pov')scene.background=skyline();
    const furniture=fixtures(scene,kit);
    renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
    scene.traverse(node=>{if(node.isMesh){node.castShadow=true;node.receiveShadow=true;}});
    scene.fog=new THREE.FogExp2(0x98b6bd,cameraView==='pov'?.018:.002);
    scene.add(new THREE.HemisphereLight(0xe4fff7,0x99b0b1,1.65));
    const sun=new THREE.DirectionalLight(0xffe2b2,2.15);
    sun.position.set(-41,98,44);sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-82,right:82,top:81,bottom:-81,near:1,far:205});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);
    sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;scene.add(sun);
    const rim=new THREE.DirectionalLight(0xa3dfff,1.05);rim.position.set(8,7,-5);scene.add(rim);
    tv.position.set(24,112,94);tv.lookAt(0,16,0);tv.updateMatrixWorld();
    // A roller shell peeks into the bottom of the driver's view like a kart nose;
    // its centre is otherwise clear and the camera never rotates with the ball.
    // The flattened outline belongs to the still outer group; only the round
    // sphere inside it turns with the marble. Turning the flattened shape itself
    // made its outline swell, shrink and tip as the ball rolled: a wobble.
    const hood=new THREE.Group();
    const hoodBall=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),new THREE.MeshStandardMaterial({color:'#55d9c5',roughness:.25}));
    hoodBall.frustumCulled=false;hood.add(hoodBall);
    hood.scale.set(.31,.20,.25);hood.position.set(0,-.48,-.62);hood.visible=false;
    pov.add(hood);scene.add(pov);
    canvas.setAttribute('aria-hidden','true');canvas.dataset.view=cameraView;element.append(canvas);
    const runners=new Map(), projected=new THREE.Vector3(), target=new THREE.Vector3(), eye=new THREE.Vector3();
    let latest=[],previousFit=null;
    function resize(){
      if(dead)return;
      width=element.clientWidth;height=element.clientHeight;if(!width||!height)return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25,Math.sqrt(620000/(width*height))));
      renderer.setSize(width,height,false);
      pov.aspect=width/height;pov.fov=pov.aspect<.92?77:64;pov.updateProjectionMatrix();previousFit=null;paint(true);
    }
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    function tvFrame(leaders,dt) {
      hood.visible=false;
      if(canvas.dataset.follow!==undefined)delete canvas.dataset.follow;
      const points=[];
      function point(x,y,z,pad){
        projected.set(x,y,z).applyMatrix4(tv.matrixWorldInverse);
        points.push({x:projected.x,y:projected.y,pad});
      }
      for(const row of leaders){
        const m=runners.get(row.id);if(m)point(m.position.x,m.position.y+.17,m.position.z,.67);
      }
      const first=leaders[0];
      if(first){
        const train=frame(first.progress+(first.progress>=1-1e-9?-.004:.008));
        point(train.x,train.y+.45,train.z,.8);
      }else{
        for(const offset of [0,.02]){const f=frame(offset);point(f.x,f.y+.6,f.z,1.1);}
      }
      const fit=fitBroadcast(points,width/height,previousFit,1-Math.exp(-dt*5.2));
      if(!fit)return;
      previousFit=fit;
      tv.left=fit.x-fit.halfX*1.045;tv.right=fit.x+fit.halfX*1.045;
      tv.top=fit.y+fit.halfY*1.045;tv.bottom=fit.y-fit.halfY*1.045;tv.updateProjectionMatrix();
      const pixel=(tv.top-tv.bottom)/height, labelH=Math.max(.22,19*pixel),placed=[];
      for(const row of leaders){
        const m=runners.get(row.id);
        if(!m)continue;
        const label=m.badgeTop,w=labelH*m.widthRatio;
        projected.copy(m.position).applyMatrix4(tv.matrixWorldInverse);
        const x=clamp(projected.x,tv.left+w*.54,tv.right-w*.54);
        const y=clamp(projected.y+Math.max(.35,23*pixel),tv.bottom+labelH*.58,tv.top-labelH*.58);
        let position=y;
        for(const offset of [0,1,-1,2,-2,3,-3]){
          const candidate=clamp(y+offset*labelH*1.16,tv.bottom+labelH*.58,tv.top-labelH*.58);
          if(placed.every(other=>Math.abs(x-other.x)>w*1.04||Math.abs(candidate-other.y)>labelH*1.04)){position=candidate;break;}
        }
        placed.push({x,y:position});
        label.scale.set(w,labelH,1);label.visible=true;
        label.position.set(x,position,projected.z).applyMatrix4(tv.matrixWorld);
        target.set(x,position+(projected.y<position?-1:1)*labelH*.48,projected.z).applyMatrix4(tv.matrixWorld);
        if(m.tether){
          const line=m.tether.geometry.attributes.position;
          line.setXYZ(0,m.position.x,m.position.y,m.position.z);line.setXYZ(1,target.x,target.y,target.z);
          line.needsUpdate=true;m.tether.visible=true;
        }
      }
      const ids=leaders.map(r=>r.id).join(',');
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
        const h=Math.min(.24,depth*pixelScale*16);
        m.badgeTop.visible=true;m.badgeTop.scale.set(h,h,1);
        m.badgeTop.position.copy(m.position);m.badgeTop.position.y+=m.radius+h*.8;
      }
      hood.visible=true;hoodBall.rotation.x=entry.ball.rotation.x;hoodBall.rotation.z=entry.ball.rotation.z;
      if(hoodBall.material!==entry.material){if(!hoodBall.userData.shared)hoodBall.material.dispose();hoodBall.material=entry.material;hoodBall.userData.shared=true;}
      if(canvas.dataset.follow!==String(owner.id))canvas.dataset.follow=String(owner.id);
      renderer.render(scene,pov);
    }
    function paint(force){
      const now=performance.now();
      if(dead||!width||!height||!inView||document.hidden||(!force&&now-lastPaint<(reduced.matches?100:1000/30)))return;
      const dt=Number.isFinite(lastPaint)?Math.min(.7,(now-lastPaint)/1000):1;
      lastPaint=now;
      for(const entry of runners.values()){
        entry.head.visible=false;entry.ring.visible=false;entry.badgeTop.visible=false;
        if(entry.tether)entry.tether.visible=false;
      }
      const owner=latest.find(r=>r.id===follow);
      for(const racer of latest){
        if(!Number.isInteger(racer.id)||!Number.isFinite(racer.progress))continue;
        let entry=runners.get(racer.id);
        if(!entry){entry=makeRacer(scene,kit['marble-center-butterfly-low'],racer,cameraView);runners.set(racer.id,entry);}
        const p=Number.isFinite(racer.stationMeters)?Math.min(1,racer.stationMeters/length):clamp(racer.progress,0,1);
        const f=frame(p),side=Number(racer.lateralMeters)||0,r=Number(racer.radius)||.17;
        const surface=floorAt(p,side),air=Number(racer.height)||0;
        entry.surface=surface;
        entry.position.set(f.x+f.dz*side,surface+r+air,f.z-f.dx*side);
        entry.head.position.copy(entry.position);entry.head.rotation.y=Math.atan2(f.dx,f.dz);
        entry.head.visible=cameraView!=='pov'||racer.id!==follow;
        entry.ball.rotation.x=(p*length/r)%(2*Math.PI);
        entry.ball.rotation.z=-side/r;
        entry.ring.visible=entry.head.visible&&!gapAt(p);
        entry.ring.position.set(entry.position.x,surface+.013,entry.position.z);
        entry.ring.material.opacity=clamp(.77-air*.45,.17,.77);
      }
      const flaps=latest.find(r=>r.gateAngles)?.gateAngles??[];
      furniture.flaps.forEach((hinge,i)=>{hinge.rotation.x=Number(flaps[i])||0;});
      const lead=Math.max(0,...latest.map(r=>r.progress));
      for(const rotor of furniture.spin)rotor.rotation.z=lead*158;
      if(cameraView==='pov'&&owner)driverFrame(owner);else tvFrame(cameraSubjects(latest,'tv'),dt);
    }
    function draw(rows,marbleId){
      const nextId=Number.isInteger(marbleId)?marbleId:follow;
      const changed=latest.length!==rows.length||nextId!==follow||rows.some(r=>r.progress===1&&!latest.some(o=>o.id===r.id&&o.progress===1));
      follow=nextId;latest=rows;paint(changed);
    }
    observer=new ResizeObserver(resize);observer.observe(element);
    if(typeof IntersectionObserver==='function'){visibility=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;if(inView)paint(true);});visibility.observe(element);}
    resize();return {draw,dispose};
  }catch(error){dispose();throw error;}
}
