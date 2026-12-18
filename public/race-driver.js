// A low-detail seat camera using the TV's circuit, grid offsets and live snapshots.
// All geometry is local; the controller never waits for kart models or textures.
import * as THREE from '/vendor/three.module.js';
import { courseCurve, kartPlacement, ROAD_HALF, themes } from './race-world.js';

/** Batch solid-colour faces into a single GPU draw. Local x is forward, z is across the kart. */
function shapes(material) {
  const positions = [], colors = [], indices = [], palette = new Map();
  function quad(a, b, c, d, colour, shade = 1) {
    const key = colour + '/' + shade;
    if (!palette.has(key)) palette.set(key, new THREE.Color(colour).multiplyScalar(shade).toArray());
    const tint = palette.get(key);
    const first = positions.length / 3;
    for (const p of [a,b,c,d]) { positions.push(...p); colors.push(...tint); }
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  function box(x, y, z, length, height, width, colour) {
    const x0 = x - length / 2, x1 = x + length / 2, z0 = z - width / 2, z1 = z + width / 2, y0 = y - height / 2, y1 = y + height / 2;
    const a = [x0,y0,z0], b = [x0,y0,z1], c = [x1,y0,z1], d = [x1,y0,z0];
    const A = [x0,y1,z0], B = [x0,y1,z1], C = [x1,y1,z1], D = [x1,y1,z0];
    quad(A,B,C,D,colour); quad(a,b,B,A,colour,.56); quad(d,D,C,c,colour,.78);
    quad(a,A,D,d,colour,.7); quad(b,c,C,B,colour,.84); quad(a,d,c,b,colour,.5);
  }
  // Loft an oval through horizontal or axle-aligned rings for helmets, tyres, bonnets and trees.
  function rings(x, y, z, profile, colour, axle = false, sides = 12) {
    const point = ([height,rx,rz], a) => axle
      ? [x+rx*Math.cos(a), y+rz*Math.sin(a), z+height]
      : [x+rx*Math.cos(a), y+height, z+rz*Math.sin(a)];
    for(let r=1;r<profile.length;r++) for(let i=0;i<sides;i++){
      const a=2*Math.PI*i/sides, b=2*Math.PI*(i+1)/sides;
      const shade=.7 + .18*Math.cos(a-.8) + .10*r/(profile.length-1);
      quad(point(profile[r-1],a),point(profile[r-1],b),point(profile[r],b),point(profile[r],a),colour,shade);
    }
  }
  function mesh() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    return new THREE.Mesh(geometry, material);
  }
  return { quad, box, rings, mesh };
}

function courseSet(curve, theme, track, material) {
  const g = shapes(material), roadHalf = ROAD_HALF, total = 240;
  const sections = Array.from({length: total + 1}, (_, i) => {
    const t = curve.getTangentAt(i/total), p = curve.getPointAt(i/total);
    const n = new THREE.Vector3(-t.z, 0, t.x).normalize();
    return (offset, height) => [p.x + n.x * offset, p.y + height, p.z + n.z * offset];
  });
  const barrier = track === 'neon' || track === 'space' ? '#48ecd9' : theme.edge;
  const flag = theme.kerb || '#ac6aff';
  for (let i = 0; i < total; i++) {
    const a = sections[i], b = sections[i+1];
    const strip = (left,right,y,paint) => g.quad(a(left,y),b(left,y),b(right,y),a(right,y),paint);
    strip(-roadHalf,roadHalf,.015,theme.road);
    if (i % 8 < 3) strip(-.025,.025,.021,theme.line);
    for (const side of [-1,1]) {
      const inside = side * roadHalf, outside = side * (roadHalf + .24), rail = side * (roadHalf + .38);
      strip(inside - .055*side,inside,.023,theme.edge);
      strip(inside,outside,.027,i % 8 < 4 ? flag : theme.edge);
      g.quad(a(outside,.027),b(outside,.027),b(outside,-.17),a(outside,-.17),theme.verge);
      // Sections of open rail leave sightlines across the infield and through the bridge.
      if (i % 48 < 31 || a(0,0)[1] > .35) {
        g.quad(a(rail,.10),b(rail,.10),b(rail,.21),a(rail,.21),barrier,.8);
        if (i % 5 === 0) {
          const [x,y,z] = a(rail,.04);
          g.box(x,y,z,.1,.36,.1,'#27364d');
        }
      }
    }
    if (i % 16 === 0) {
      const side = i % 32 ? 1 : -1;
      const [x,y,z] = a(side*(roadHalf+1.15),0);
      g.box(x,y+.85,z,.1,1.7,.1,'#425169');
      g.box(x,y+1.68,z,.32,.1,.24,'#ffedbd');
    }
  }
  // The chequered stripe, upright gantry and signal lamps straddle the same start line as the TV.
  for (let row=0; row<2; row++) {
    const a=sections[row], b=sections[row+1];
    for (let col=0; col<12; col++) {
      const left = -roadHalf + col*roadHalf/6, right = left + roadHalf/6;
      g.quad(a(left,.032),b(left,.032),b(right,.032),a(right,.032),(row+col)%2?'#263044':'#f9f5ee');
    }
  }
  const gate = sections[0], span = roadHalf + .52;
  for (const side of [-1,1]) {
    const [x,y,z] = gate(side*span,1.15);
    g.box(x,y,z,.17,2.3,.17,'#728295');
  }
  g.quad(gate(-span,2.10),gate(span,2.10),gate(span,2.50),gate(-span,2.50),'#15253b');
  for (let i=0;i<9;i++) {
    const [x,y,z]=gate((i-4)*.32,2.25); g.box(x,y,z,.28,.11,.21,'#9affb8');
  }
  // A near bank of stands and a distant skyline provide parallax even on the slow opening straight.
  for (let i=0; i<48; i++) {
    const a = i*Math.PI/24, distance = 36+3*Math.cos(i*9);
    const x = Math.sin(a)*distance, z = Math.cos(a)*distance, h = 1.8 + 5*(.5+.5*Math.sin(i*16));
    const night = track === 'space' || track === 'neon';
    if (night) {
      g.box(x,h/2-.4,z,2.8+i%3,h,2.3,i%3?'#2e476a':'#444b75');
      g.box(x,h-.43,z,3,.09,2.4,i%4?'#72a8cc':'#f17fb8');
      for(let row=0;row<Math.floor(h);row++)g.box(x,row+.35,z,2.2,.08,2.33,'#9baac2');
    } else if(track==='desert') {
      g.rings(x,0,z,[[0,5,4],[h*.32,4,3],[h*.36,3.5,2.8],[h*.7,2.2,1.7],[h*.71,0,0]],i%3?'#a75b41':'#c8754d',false,7);
    } else {
      g.box(x,.7,z,.35,1.4,.35,'#5a4c44');
      g.rings(x,.7,z,[[0,1.6,1.7],[h*.45,.6,.5],[h*.48,1,1],[h,0,0]],track==='snow'?'#668893':'#32754d',false,8);
      if(track==='snow')g.rings(x,.7,z,[[h*.65,.69,.69],[h,0,0]],'#e6eff3',false,8);
    }
  }
  for (const [from,to] of [[.04,.13],[.46,.53],[.73,.80]]) {
    const begin = Math.floor(total*from), end = Math.floor(total*to);
    for(let i=begin;i<end;i++) for(let tier=0;tier<4;tier++) {
      const a=sections[i],b=sections[i+1], z=roadHalf+1.3+tier*.5, y=.24+tier*.23;
      g.quad(a(z,y),b(z,y),b(z+.55,y),a(z+.55,y),tier%2?theme.edge:flag);
      g.quad(a(z,y-.2),b(z,y-.2),b(z,y),a(z,y),theme.verge);
    }
  }
  return g.mesh();
}

// A painted race number on the rear wing can be read even when kart colours look alike.
const numerals=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
const strokes=[
  [0,.039,.042,.009],[.022,.020,.009,.033],[.022,-.020,.009,.033],
  [0,-.039,.042,.009],[-.022,-.020,.009,.033],[-.022,.020,.009,.033],[0,0,.042,.009]
];
function rearNumber(g, marker) {
  const digits=String(marker);
  g.box(-.587,.347,0,.010,.112,.165,'#162036');
  for(let i=0;i<digits.length;i++) for(const segment of numerals[Number(digits[i])]){
    const [z,y,width,height]=strokes[segment.charCodeAt(0)-97];
    const offset=(i-(digits.length-1)/2)*.068;
    g.quad([-.594,.347+y-height/2,offset+z-width/2],[-.594,.347+y+height/2,offset+z-width/2],
      [-.594,.347+y+height/2,offset+z+width/2],[-.594,.347+y-height/2,offset+z+width/2],'#fff4cc');
  }
}

function kart(paint, marker, driver, material) {
  const g = shapes(material);
  const dark='#192133', tyres='#202333', steel='#9baec0';
  g.box(0,.12,0,1.15,.12,.47,dark);
  // A sloping nose cone and highlight stripe, between exposed front tyres.
  g.quad([-.04,.27,-.18],[-.04,.27,.18],[.65,.148,.11],[.65,.148,-.11],paint);
  for (const side of [-1,1]) g.quad([-.04,.14,side*.20],[-.04,.27,side*.18],[.65,.148,side*.11],[.65,.12,side*.13],paint,.75);
  g.quad([-.04,.274,-.022],[-.04,.274,.022],[.64,.151,.017],[.64,.151,-.017],'#fff5d5');
  g.box(.05,.19,.26,.64,.13,.09,paint); g.box(.05,.19,-.26,.64,.13,.09,paint);
  for (const x of [-.39,.41]) for (const z of [-.29,.29]) {
    g.rings(x,.132,z,[[-.067,0,0],[-.060,.115,.115],[-.044,.13,.13],[.044,.13,.13],[.060,.115,.115],[.067,0,0]],tyres,true);
    const edge=Math.sign(z)*.070; g.rings(x,.132,z,[[edge,.068,.068],[edge*1.02,0,0]],steel,true,8);
  }
  if(driver) {
    // The steering wheel, gloved hands and bonnet sit in the same moving coordinate system as the camera.
    const x=.075, y=.375, rim=.142, thickness=.026;
    for(let i=0;i<14;i++){
      const a=i*2*Math.PI/14, b=(i+1)*2*Math.PI/14;
      g.quad([x,y+rim*Math.sin(a),rim*Math.cos(a)],[x,y+rim*Math.sin(b),rim*Math.cos(b)],
        [x,y+(rim-thickness)*Math.sin(b),(rim-thickness)*Math.cos(b)],[x,y+(rim-thickness)*Math.sin(a),(rim-thickness)*Math.cos(a)],i===3?'#ffca52':dark);
    }
    g.box(x,y-.012,0,.023,.029,.26,steel);
    g.box(x-.023,y-.008,0,.03,.061,.08,dark);
    g.box(x-.04,y+.001,0,.009,.014,.041,'#56edc9');
    for(const side of [-1,1]) {g.box(x-.018,y+.018,.129*side,.06,.056,.056,paint);g.box(x-.044,y+.023,.129*side,.012,.019,.047,'#ffefd4');}
  } else {
    g.box(-.12,.265,0,.30,.22,.25,dark);
    const helmet=[[-.13,.09,.09],[-.10,.14,.11],[-.04,.15,.137],[.045,.15,.137],[.095,.115,.112],[.13,.056,.058],[.135,.001,.001]];
    g.rings(-.13,.442,0,helmet,paint);
    // The dark wraparound visor only covers the leading half of the helmet.
    for(let i=-3;i<3;i++){
      const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
      const visor=(angle,h)=>[-.13+.154*Math.cos(angle),h,.143*Math.sin(angle)];
      g.quad(visor(a,.425),visor(b,.425),visor(b,.49),visor(a,.49),'#1f3348');
    }
    g.rings(-.13,.442,0,[[.055,.146,.135],[.071,.136,.125]],'#fff5df');
    g.box(-.52,.35,0,.13,.043,.58,paint); g.box(-.49,.25,0,.06,.18,.05,dark);
    for(const side of [-1,1])g.box(-.51,.36,side*.295,.15,.09,.027,paint);
    g.box(-.56,.19,0,.03,.038,.28,'#ff5864');
    rearNumber(g,marker);
  }
  const mesh=g.mesh(); mesh.rotation.order='YXZ'; return mesh;
}

function horizonColour(theme) {
  const canvas=document.createElement('canvas'); canvas.width=2; canvas.height=128;
  const ctx=canvas.getContext('2d'), grad=ctx.createLinearGradient(0,0,0,128);
  grad.addColorStop(0,theme.sky); grad.addColorStop(.56,new THREE.Color(theme.sky).lerp(new THREE.Color('#bedbe6'),.34).getStyle()); grad.addColorStop(1,theme.ground);
  ctx.fillStyle=grad; ctx.fillRect(0,0,2,128);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}

export function mountRaceDriver({key,track,course,playerId,reducedMotion}) {
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(1.25,window.devicePixelRatio||1));
  const canvas=renderer.domElement;
  canvas.className='race-driver-canvas'; canvas.setAttribute('aria-hidden','true');
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(54,2,.035,85);
  const theme=themes[track]??themes.neon, curve=courseCurve(course), courseLength=curve.getLength();
  const sky=horizonColour(theme); scene.background=sky; scene.fog=new THREE.Fog(theme.sky,26,68);
  const material=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(170,170),new THREE.MeshBasicMaterial({color:theme.ground}));
  floor.rotation.x=-Math.PI/2; floor.position.y=-.22; scene.add(floor,courseSet(curve,theme,track,material));
  const cars=new Map(), p=new THREE.Vector3(), t=new THREE.Vector3(), side=new THREE.Vector3(), target=new THREE.Vector3();
  let container, observer, lost=false, disposed=false, drawn=false;
  let width=0, height=0, lastFrame=-Infinity, lastSimulation;

  function resize(){
    if(!container?.clientWidth||!container.clientHeight)return;
    if(container.clientWidth===width && container.clientHeight===height)return;
    width=container.clientWidth;height=container.clientHeight;
    camera.aspect=width/height;camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);lastFrame=-Infinity;lastSimulation=undefined;
  }
  const onLost=e=>{e.preventDefault();lost=true;drawn=false;if(container)delete container.dataset.race3d;};
  const onRestored=()=>{lost=false;lastFrame=-Infinity;lastSimulation=undefined;};
  canvas.addEventListener('webglcontextlost',onLost);
  canvas.addEventListener('webglcontextrestored',onRestored);
  return {
    key,
    attach(next){
      if(!next||next===container)return;
      observer?.disconnect();
      container=next;container.append(canvas);
      // Keep the last frame on screen when the answer grid has been replaced.
      if(drawn)container.dataset.race3d='ready';
      observer=new ResizeObserver(resize);observer.observe(container);resize();
    },
    update(racers,length,ahead,reduced,sim){
      if(disposed||lost||!container?.isConnected)return false;
      const now=performance.now();
      if(document.hidden||sim===lastSimulation||now-lastFrame<(reduced||reducedMotion?125:1000/30))return true;
      lastFrame=now;
      let found=false;
      for(const r of racers){
        const own=r.id===playerId;
        let car=cars.get(r.id);
        if(!car){car=kart(r.color,r.marker,own,material);cars.set(r.id,car);scene.add(car);}
        const {u,lane,scale}=kartPlacement(r,racers.length,length,courseLength,ahead,racers);
        curve.getPointAt(u,p); curve.getTangentAt(u,t); side.set(-t.z,0,t.x).normalize();
        car.position.copy(p).addScaledVector(side,lane);car.scale.setScalar(scale);
        car.rotation.y=Math.atan2(-t.z,t.x);car.rotation.z=Math.asin(t.y);
        if(!own)continue;
        found=true;
        camera.position.copy(car.position).addScaledVector(t,-.36*scale);
        camera.position.y+=.66*scale;
        // Road grade and the actual bend set the sightline; no head bob or camera shake.
        const look=(u+2.3/courseLength)%1;
        curve.getPointAt(look,target);curve.getTangentAt(look,side);
        side.set(-side.z,0,side.x).normalize();target.addScaledVector(side,lane);target.y+=.12*scale;
        camera.lookAt(target);
      }
      if(!found)return false;
      renderer.render(scene,camera);
      lastSimulation=sim;
      if(!drawn){drawn=true;container.dataset.race3d='ready';}
      return true;
    },
    dispose(){
      disposed=true; observer?.disconnect();canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestored);
      scene.traverse(o=>o.geometry?.dispose());material.dispose();floor.material.dispose();sky.dispose();cars.clear();renderer.dispose();renderer.forceContextLoss();
      canvas.remove();if(container)delete container.dataset.race3d;
    }
  };
}
