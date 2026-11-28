import * as THREE from '/vendor/three.module.js';
import { GLTFLoader } from '/three-addons/GLTFLoader.js';
import { boostGates } from './heat.js';

// Distances follow the centre of the actual channel. The same frame deforms
// the Kenney straight, seats each pylon and places each marble on its lane.
const radius = 1.42;
const segments = [7.2, Math.PI * radius, 6.2, Math.PI * radius, 6.9];
const length = segments.reduce((sum, value) => sum + value, 0);
const raceDistance = progress => 0.32 + progress * (length - 0.64);
const lanes = [-0.54, -0.18, 0.18, 0.54];
const models = ['straight-wide','support-color-single-bottom','support-color-single-middle','support-color-single-top','banner-hanging-double','tree','marble-center-butterfly-low'];
function frame(distance) {
  const d = THREE.MathUtils.clamp(distance, 0, length);
  let k = d, x, z, dx, dz;
  if (k <= segments[0]) { x = -4 + k; z = -2 * radius; dx = 1; dz = 0; }
  else if ((k -= segments[0]) <= segments[1]) {
    const a = k / radius;
    x = 3.2 + radius * Math.sin(a); z = -radius - radius * Math.cos(a); dx = Math.cos(a); dz = Math.sin(a);
  } else if ((k -= segments[1]) <= segments[2]) { x = 3.2 - k; z = 0; dx = -1; dz = 0; }
  else if ((k -= segments[2]) <= segments[3]) {
    const a = k / radius;
    x = -3 - radius * Math.sin(a); z = radius - radius * Math.cos(a); dx = -Math.cos(a); dz = Math.sin(a);
  } else { k -= segments[3]; x = -3 + k; z = 2 * radius; dx = 1; dz = 0; }
  return { x, z, dx, dz, y: 2.2 - 1.78 * d / length };
}
function place(f, side, height) {
  return [f.x + f.dz * side, f.y + height, f.z - f.dx * side];
}
// Cross section of straight-wide.glb: a flat centre and two shallow shoulders.
function floorHeight(side) {
  return 0.25 + Math.max(0, Math.min(0.375, Math.abs(side) - 0.2)) / 6
    + Math.max(0, Math.abs(side) - 0.575) * 1.5;
}
function channel(source) {
  const input = source.geometry, pos = input.attributes.position, normal = input.attributes.normal;
  const positions = [], normals = [], colors = [], indices = [];
  const bed = new THREE.Color('#485260'), shoulder = new THREE.Color('#647083');
  const wall = new THREE.Color('#695c94'), edge = new THREE.Color('#a99bc1'), accent = new THREE.Color('#e2bc70');
  const sections = Math.ceil(length / 0.37);
  const index = i => input.index ? input.index.getX(i) : i;
  for (let n = 0; n < sections; n++) {
    for (let i = 0; i < pos.count; i++) {
      const f = frame((n + pos.getZ(i) + 0.5) * length / sections);
      positions.push(...place(f, pos.getX(i), pos.getY(i)));
      const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
      normals.push(f.dz * nx + f.dx * nz, ny, -f.dx * nx + f.dz * nz);
      // The original toy channel has a bright yellow running surface. Its
      // competition livery gives gold boost arrows and glass racers contrast.
      const rim = Math.abs(pos.getX(i)) > 0.69;
      const color = ny < 0.15 ? wall : rim && ny > .95 ? (n % 7 < 2 ? accent : edge) : ny > .99 ? bed : shoulder;
      colors.push(color.r,color.g,color.b);
    }
    for (let i = 0; i < (input.index?.count ?? pos.count); i += 3) {
      const a = index(i), b = index(i + 1), c = index(i + 2);
      const z = pos.getZ(a), endCap = Math.abs(z) > 0.499 && pos.getZ(b) === z && pos.getZ(c) === z;
      if (endCap && (z < 0 ? n !== 0 : n !== sections - 1)) continue;
      indices.push(n * pos.count + a, n * pos.count + b, n * pos.count + c);
    }
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  mesh.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  mesh.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  mesh.setIndex(indices);
  return new THREE.Mesh(mesh, new THREE.MeshStandardMaterial({vertexColors:true, roughness:.78}));
}
function paintedLines(scene) {
  const vertices = [], colors = [];
  function quad(from, to, left, right, color, chevron = 0) {
    const shade = new THREE.Color(color);
    const point = (d, x) => place(frame(d + chevron * (1 - Math.abs(x / 0.59))), x, floorHeight(x) + 0.011);
    const corners = [point(from,left), point(to,left), point(to,right), point(from,right)];
    for (const i of [0,1,2,0,2,3]) {
      vertices.push(...corners[i]);
      colors.push(shade.r,shade.g,shade.b);
    }
  }
  for (let d=.55;d<length-.65;d+=0.67) {
    for (const side of [-0.36,0,0.36]) quad(d,d+0.22,side-.010,side+.010,'#84929a');
  }
  for (const gate of boostGates) for (const delta of [-0.11, 0.08]) {
    for (const [a,b] of [[-0.57,0],[0,0.57]]) quad(raceDistance(gate) + delta, raceDistance(gate) + delta + 0.09, a, b, '#ffce59', 0.19);
  }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) {
    const left = -0.60 + i * 0.15;
    quad(length - 0.39 + j * 0.15,length - 0.24 + j * 0.15,left,left+0.15,(i+j)%2 ? '#1e2536' : '#fff7de');
  }
  for (const side of lanes) quad(0.14,0.23,side - 0.13,side + 0.13,'#e1fff6');
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  scene.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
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
function badge(text, background, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(128 * width / height); canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background;
  ctx.beginPath();
  const r = Math.min(40,canvas.width/2);
  ctx.moveTo(r,0);ctx.arcTo(canvas.width,0,canvas.width,128,r);ctx.arcTo(canvas.width,128,0,128,r);
  ctx.arcTo(0,128,0,0,r);ctx.arcTo(0,0,canvas.width,0,r);ctx.closePath();ctx.fill();
  ctx.fillStyle = '#fff9e9'; ctx.textAlign = 'center';ctx.textBaseline = 'middle';
  ctx.font = '900 80px system-ui,sans-serif';ctx.fillText(text,canvas.width/2,67);
  const map = new THREE.CanvasTexture(canvas);map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({map,depthWrite:false,transparent:true}));
  sprite.scale.set(width,height,1);
  return sprite;
}
function scenery(scene, kit) {
  const posts = [[],[],[]];
  const signs = [], trees = [];
  for (let i = 0; i < 19; i++) {
    const f = frame(0.3 + i * (length - 0.6) / 18);
    const n = Math.max(0,Math.ceil((f.y - 1.2) / 0.5)), sy = f.y / (1.2 + n * 0.5), yaw = Math.atan2(f.dx,f.dz);
    posts[0].push(transform(f.x,0,f.z,yaw,0.88,sy,0.88));
    for (let m = 0; m < n; m++) posts[1].push(transform(f.x,(m+1)*0.5*sy,f.z,yaw,0.88,sy,0.88));
    posts[2].push(transform(f.x,(n+1)*0.5*sy,f.z,yaw,1.25,sy,0.9));
  }
  ['bottom','middle','top'].forEach((name,i)=>instances(scene,kit['support-color-single-'+name],posts[i]));
  for (const [p, word] of [[0,'START'],[1,'FINISH']]) {
    const f=frame(p*length), side=p ? 1.00 : -1.00;
    const [x,y,z]=place(f,side,0.25);
    signs.push(transform(x,y,z,Math.PI/4,1.25));
    const label=badge(word,'#1b3640',1.15,0.37);
    label.position.set(x,y+0.84,z);scene.add(label);
  }
  instances(scene,kit['banner-hanging-double'],signs);
  for (const [x,z,s] of [[-4.65,-2.55,0.8],[-4.70,-3.15,0.64],[-4.92,-2.95,0.60],[4.7,2.72,.83],[4.97,2.3,.60],[3.88,1.6,.55],[-3.15,3.57,.42]]) {
    trees.push(transform(x,0,z,x, s));
  }
  // Keep the sculpted pine silhouettes; use a cool canopy so the shoreline
  // reads against the plinth under both hemispheres of light.
  kit.tree.traverse(node=>{
    if(node.isMesh) {
      node.material.color.set('#8cc8a2');
      node.material.emissive.set('#2f5a44');
      node.material.emissiveIntensity=.40;
    }
  });
  instances(scene,kit.tree,trees);
  const base = new THREE.Shape(), w=5.62,h=4.10,r=.60;
  base.moveTo(-w+r,-h);base.lineTo(w-r,-h);base.quadraticCurveTo(w,-h,w,-h+r);
  base.lineTo(w,h-r);base.quadraticCurveTo(w,h,w-r,h);base.lineTo(-w+r,h);base.quadraticCurveTo(-w,h,-w,h-r);
  base.lineTo(-w,-h+r);base.quadraticCurveTo(-w,-h,-w+r,-h);
  const g=new THREE.ExtrudeGeometry(base,{depth:0.21,bevelEnabled:true,bevelThickness:.055,bevelSize:.065,bevelSegments:1,curveSegments:5});
  g.rotateX(-Math.PI/2);
  const board=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:'#28535a',roughness:0.95}));
  board.position.y=-0.29;scene.add(board);
}
function makeRacer(scene, model, racer) {
  const head = new THREE.Group(), ball = model.clone(true), tone = new THREE.Color(racer.color);
  ball.traverse(node => {
    if (!node.isMesh) return;
    const glass = node.material.name === 'glass';
    node.material = new THREE.MeshStandardMaterial({
      color:glass ? tone.clone().lerp(new THREE.Color(0xffffff),0.18) : tone,
      roughness:glass ? 0.17 : 0.45, metalness:0.10, transparent:glass, opacity:glass ? 0.35 : 1,
      emissive:tone, emissiveIntensity:glass ? .07 : .19, depthWrite:!glass, side:glass ? THREE.FrontSide : THREE.DoubleSide,
    });
  });
  ball.scale.setScalar(0.88);
  const core=new THREE.Mesh(new THREE.SphereGeometry(.153,14,10),new THREE.MeshStandardMaterial({color:tone,emissive:tone,emissiveIntensity:.13,roughness:.4}));
  ball.add(core); head.add(ball);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.15,.224,20),new THREE.MeshBasicMaterial({color:tone,side:THREE.DoubleSide,toneMapped:false}));
  ring.rotation.x=-Math.PI/2;ring.position.y=-.153;head.add(ring);
  const num=badge(racer.name.slice(0,1).toUpperCase(),'#1b2a38',.245,.245);
  num.position.set(0,.30,0);head.add(num);
  scene.add(head);return {head,ball};
}
function release(scene, sources, renderer) {
  const geometries=new Set(), materials=new Set(), textures=new Set();
  for (const object of [scene,...sources]) object.traverse(node=>{
    if (node.isInstancedMesh) node.dispose();
    if (node.geometry) geometries.add(node.geometry);
    if (node.material) for (const m of [].concat(node.material)) {
      materials.add(m);
      for (const value of Object.values(m)) if (value?.isTexture) textures.add(value);
    }
  });
  for(const g of geometries)g.dispose();
  for(const m of materials)m.dispose();
  const images=new Set();
  for(const t of textures){images.add(t.source?.data);t.dispose();}
  for(const i of images)i?.close?.();
  renderer.dispose();
  renderer.domElement.remove();
  if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
}

/** Lazily mount only the preview canvas. The heat owns time and calls draw. */
export async function mountCourse(element) {
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  const scene=new THREE.Scene(), camera=new THREE.OrthographicCamera(-6,6,4,-4,0.1,64), sources=[];
  let dead=false, observer, visibility, inView=true, width=0, height=0, lastPaint=-Infinity;
  const canvas=renderer.domElement;
  function dispose() {
    if(dead)return;
    dead=true;observer?.disconnect();visibility?.disconnect();canvas.removeEventListener('webglcontextlost',lost);
    release(scene,sources,renderer);
  }
  function lost(event) {
    event.preventDefault();
    dispose();
    element.dispatchEvent(new Event('marble-context-lost'));
  }
  try {
    renderer.setClearColor(0x000000,0);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    const loader=new GLTFLoader();
    const loads=await Promise.allSettled(models.map(name=>loader.loadAsync(new URL('./assets/'+name+'.glb',import.meta.url).href)));
    const kit={};
    for(let i=0;i<loads.length;i++)if(loads[i].status==='fulfilled'){
      kit[models[i]]=loads[i].value.scene;sources.push(loads[i].value.scene);
    }
    if(loads.some(item=>item.status==='rejected'))throw new Error('The marble kit could not be loaded.');
    if(renderer.getContext().isContextLost())throw new Error('WebGL became unavailable.');
    canvas.addEventListener('webglcontextlost',lost);
    const track=kit['straight-wide'].getObjectByProperty('isMesh',true);
    scene.add(channel(track));paintedLines(scene);scenery(scene,kit);
    // Bake just this static set's shadows once. Heat frames render the colour
    // pass only; each moving marble has its own inexpensive contact ring.
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    scene.traverse(node=>{if(node.isMesh){node.castShadow=true;node.receiveShadow=true;}});
    scene.add(new THREE.HemisphereLight(0xf1fff9,0x7998a2,1.4));
    const sun = new THREE.DirectionalLight(0xffe4c0,2.0);
    sun.position.set(-4,9,6);sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.5,far:24});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(512,512);sun.shadow.bias=-.0012;sun.shadow.normalBias=.025;
    scene.add(sun);
    const rim=new THREE.DirectionalLight(0xa5dfff,1.15);rim.position.set(4,4,-4);scene.add(rim);
    camera.position.set(1.55,7.8,15.4);camera.lookAt(0,0.86,0);camera.updateMatrixWorld();
    canvas.setAttribute('aria-hidden','true');
    element.append(canvas);
    const runners=new Map();
    let latest=[];
    // Fit the full plinth and the elevated start for both TV and narrow phones.
    const points=[];
    for(const x of [-5.65,5.65])for(const z of [-4.12,4.12])points.push(new THREE.Vector3(x,-.3,z));
    for(let d=0;d<=length;d+=.5)for(const side of [-1,1])points.push(new THREE.Vector3(...place(frame(d),side,.92)));
    const projected=points.map(p=>p.applyMatrix4(camera.matrixWorldInverse));
    const minX=Math.min(...projected.map(p=>p.x)),maxX=Math.max(...projected.map(p=>p.x));
    const minY=Math.min(...projected.map(p=>p.y)),maxY=Math.max(...projected.map(p=>p.y));
    const middleX=(minX+maxX)/2,middleY=(minY+maxY)/2;
    function resize(){
      if(dead)return;
      width=element.clientWidth;height=element.clientHeight;
      if(!width||!height)return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25,Math.sqrt(640000/(width*height))));
      renderer.setSize(width,height,false);
      const aspect=width/height, halfY=Math.max((maxY-minY)/2,(maxX-minX)/2/aspect)*1.035;
      camera.left=middleX-halfY*aspect;camera.right=middleX+halfY*aspect;
      camera.top=middleY+halfY;camera.bottom=middleY-halfY;camera.updateProjectionMatrix();
      paint(true);
    }
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    function paint(force){
      const now=performance.now();
      if(dead||!width||!height||!inView||document.hidden||(!force&&now-lastPaint<(reduced.matches?100:1000/30)))return;
      lastPaint=now;
      for(const racer of latest){
        if(!Number.isInteger(racer.id)||racer.id<0||racer.id>=lanes.length)continue;
        const entry=runners.get(racer.id)??makeRacer(scene,kit['marble-center-butterfly-low'],racer);
        runners.set(racer.id,entry);
        const p=THREE.MathUtils.clamp(Number(racer.progress)||0,0,1), d=raceDistance(p);
        const f=frame(d),lane=lanes[racer.id];
        entry.head.position.set(...place(f,lane,floorHeight(lane)+.162));
        entry.head.rotation.y=Math.atan2(f.dx,f.dz);
        entry.ball.rotation.x=d/.164+racer.id;
      }
      renderer.render(scene,camera);
    }
    function draw(racers){
      const first=latest.length!==racers.length;
      const terminal=racers.some((r,i)=>r.progress===1&&latest[i]?.progress!==1);
      latest=racers;
      paint(first||terminal);
    }
    observer=new ResizeObserver(resize);observer.observe(element);
    if(typeof IntersectionObserver==='function'){
      visibility=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;if(inView)paint(true);});
      visibility.observe(element);
    }
    resize();
    return {draw,dispose};
  } catch(error){dispose();throw error;}
}
