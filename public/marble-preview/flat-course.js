import {boostGates, hazards, marbles} from './layout.js';
import {roadPlan, roadProfile} from './course-profile.js';

function svg(name, attributes, parent) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key,value] of Object.entries(attributes)) element.setAttribute(key, value);
  parent.append(element);
  return element;
}

// Project the same centreline and changing road width used by the physics. The
// broadcast map widens the road for legible markers on small phone displays.
const road = Array.from({length:401}, (_, i) => {
  const distance = i / 400;
  return {...roadPlan(distance),width:roadProfile(distance).width * 5 + 6};
});
const left = Math.min(...road.map(p => p.x)), right = Math.max(...road.map(p => p.x));
const top = Math.min(...road.map(p => p.z)), bottom = Math.max(...road.map(p => p.z));
// Three sheet sizes keep the entire route in frame while making the racers
// legible in a tall portrait viewport and on a wide television.
const projections = new Map();
function projection(sheetWidth) {
  if (projections.has(sheetWidth)) return projections.get(sheetWidth);
  const edge = sheetWidth < 900 ? 31 : 48;
  const xScale = (sheetWidth-2*edge)/(right-left), yScale = 296/(bottom-top);
  const samples = road.map(point => {
    const dx = point.dx*xScale, dy = point.dz*yScale, norm = Math.hypot(dx,dy);
    return {x:edge+(point.x-left)*xScale, y:37+(point.z-top)*yScale,
      nx:dy/norm,ny:-dx/norm,width:point.width,angle:Math.atan2(dy,dx)*180/Math.PI};
  });
  function pointAt(progress) {
    const scaled = Math.min(400,Math.max(0,progress*400));
    const i = Math.min(399,Math.floor(scaled)), t = scaled-i, a = samples[i], b = samples[i+1];
    return {x:a.x+(b.x-a.x)*t, y:a.y+(b.y-a.y)*t, nx:a.nx+(b.nx-a.nx)*t, ny:a.ny+(b.ny-a.ny)*t,
      width:a.width+(b.width-a.width)*t,angle:a.angle};
  }
  const bank = side => samples.map(pt => (pt.x+pt.nx*pt.width*side).toFixed(1)+','+(pt.y+pt.ny*pt.width*side).toFixed(1));
  const model = {pointAt,centre:'M'+bank(0).join('L'),edge:'M'+bank(1).concat(bank(-1).reverse()).join('L')+'Z'};
  projections.set(sheetWidth,model);
  return model;
}
function feature(parent,checkPattern,point,kind,name) {
  const mark = svg('g', {transform:`translate(${point.x} ${point.y}) rotate(${point.angle}) scale(1 ${point.width/25})`, 'data-kind':kind}, parent);
  svg('title',{},mark).textContent = name;
  if (kind === 'finish') {
    svg('rect',{x:-5,y:-27,width:10,height:54,fill:'url(#' + checkPattern + ')'},mark);
  } else if (kind === 'gate') {
    svg('path',{d:'M-11 -23l8 10 -8 10 M-11 3l8 10 -8 10 M0 -23l8 10 -8 10 M0 3l8 10 -8 10',fill:'none',stroke:'#ffd277','stroke-width':3.5},mark);
  } else {
    const water = kind === 'gap';
    svg('rect',{x:-9,y:-24,width:18,height:48,rx:3,fill:water?'#3c8eae':'#9a6049',stroke:water?'#9ae5ef':'#f3ad87','stroke-width':2},mark);
    const d = water ? 'M-5 -17q9 3 0 7t0 7t0 7t0 7t0 7' : kind === 'bumps' ? 'M-5 -19v38 M0 -19v38 M5 -19v38' : 'M-6 -18L6 -7 M-6 -5L6 6 M-6 8L6 19';
    svg('path',{d,fill:'none',stroke:water?'#e1f6ec':'#ffe0ad','stroke-width':3},mark);
  }
}

function marker(parent,marble) {
  const lane = svg('g', {class:'map-lane', 'data-ball':marble.id}, parent);
  const impact = svg('circle',{r:13,fill:'none',stroke:'#ffd277','stroke-width':2,visibility:'hidden'},lane);
  const shadow = svg('ellipse',{cx:0,cy:3,rx:8,ry:4,fill:'#071a21',opacity:'.75'},lane);
  const sprite = svg('g',{},lane);
  const halo = svg('circle',{r:10,fill:'none',stroke:'#fff3b9','stroke-width':2},sprite);
  svg('circle',{r:7,fill:marble.color,stroke:'#11242d','stroke-width':1.5},sprite);
  const livery = svg('text',{x:0,y:2.8,fill:'#182b31','text-anchor':'middle','font-size':'8','font-family':'system-ui','font-weight':'bold'},sprite);
  livery.textContent = marble.mark;
  return {lane,shadow,sprite,halo,impact};
}

let instances = 0;
export function mountFlatCourse(container) {
  const scope = 'switchback-flat-' + (++instances);
  container.innerHTML = `<svg width="100%" height="100%" aria-hidden="true" viewBox="0 0 900 370" preserveAspectRatio="xMidYMid meet">
  <defs>
    <pattern id="${scope}-terrain" width="70" height="42" patternUnits="userSpaceOnUse"><path d="M0 18 Q18 4 38 18 T78 18 M-8 30 Q14 15 35 30 T78 30" fill="none" stroke="#73a79b" stroke-width="1" opacity=".22"/></pattern>
    <pattern id="${scope}-finish-check" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fff2c5"/><path d="M0 0h4v4H0zm4 4h4v4H4z" fill="#17232c"/></pattern>
    <path id="${scope}-route"/>
    <path id="${scope}-road-edge"/>
    <g id="${scope}-pine"><path d="M-2 1h4v7h-4z" fill="#9b8664"/><path d="m0-13 8 15H-8z" fill="#537c63"/><path d="m0-16 6 12H-6z" fill="#7d9d72"/></g>
  </defs>
  <g class="map-terrain">
  <rect x="0" y="0" width="900" height="370" fill="url(#${scope}-terrain)"/>
  <path fill="#345d64" stroke="#557971" stroke-width="2" d="M904 268c-47-19-82 12-75 40 9 27-41 37-36 64h115zM-8 16c36 2 81 18 78 48-3 19-44 29-78 25z"/>
  <g opacity=".82"><use href="#${scope}-pine" x="38" y="131"/><use href="#${scope}-pine" x="49" y="147"/><use href="#${scope}-pine" x="33" y="148"/><use href="#${scope}-pine" x="706" y="104"/><use href="#${scope}-pine" x="717" y="111"/><use href="#${scope}-pine" x="743" y="106"/><use href="#${scope}-pine" x="440" y="256"/><use href="#${scope}-pine" x="427" y="252"/><use href="#${scope}-pine" x="48" y="315"/><use href="#${scope}-pine" x="60" y="324"/><use href="#${scope}-pine" x="40" y="327"/></g>
  </g>
  <use href="#${scope}-road-edge" fill="#07191f" stroke="#07191f" stroke-width="7" transform="translate(0,3)" stroke-linejoin="round"/>
  <use href="#${scope}-road-edge" fill="#304750" stroke="#94a999" stroke-width="2.8" stroke-linejoin="round"/>
  <use href="#${scope}-route" fill="none" stroke="#9ab3a4" stroke-width="1.5" stroke-dasharray="14 13" opacity=".52"/>
  <g class="map-features"></g>
  <g class="map-lanes"></g>
</svg>`;
  const root = container.firstElementChild;
  const features = root.querySelector('.map-features'), check = scope+'-finish-check';
  const layer = root.querySelector('.map-lanes'), sprites = new Map();
  let current, latest = [], selected, elapsed;
  function fit() {
    const width = container.clientWidth, height = container.clientHeight;
    if (!width || !height) return;
    const aspect = width/height;
    const sheetWidth = aspect < 1.43 ? 480 : aspect < 1.95 ? 650 : 900;
    const model = projection(sheetWidth);
    if (current === model) return;
    current = model;
    root.setAttribute('viewBox',`0 0 ${sheetWidth} 370`);
    root.querySelector('.map-terrain').setAttribute('transform',`scale(${sheetWidth/900} 1)`);
    root.querySelector('#'+scope+'-route').setAttribute('d',model.centre);
    root.querySelector('#'+scope+'-road-edge').setAttribute('d',model.edge);
    features.replaceChildren();
    for (const at of boostGates) feature(features,check,model.pointAt(at),'gate','Boost gate');
    for (const hazard of hazards) feature(features,check,model.pointAt(hazard.at),hazard.kind,hazard.name);
    feature(features,check,model.pointAt(.995),'finish','Finish line');
    draw(latest,selected,elapsed);
  }
  function draw(rows,selectedId=null,elapsedMs=Infinity) {
    latest = rows; selected = selectedId; elapsed = elapsedMs;
    if (!current) return;
    for (const [id,view] of sprites) {
      if (!rows.some(row => row.id === id)) { view.lane.remove(); sprites.delete(id); }
    }
    for (const row of rows) {
      let view = sprites.get(row.id);
      if (!view) {
        const skin = marbles.find(marble => marble.id === row.id);
        if (!skin) continue;
        view = marker(layer,skin);
        sprites.set(row.id,view);
      }
      const {lane,sprite,shadow,impact,halo} = view;
      halo.setAttribute('visibility',row.id === selectedId ? 'visible' : 'hidden');
      const at = current.pointAt(row.progress ?? 0);
      const offset = (row.lateral ?? 0) * (at.width - 6);
      const height = Math.min(26,Math.max(0,row.height ?? 0) * 12);
      const behindStart = Math.min(0,row.stationMeters ?? 0)*22;
      const size = rows.length > 6 ? .71 : 1;
      lane.setAttribute('transform',`translate(${at.x+at.nx*offset-at.ny*behindStart} ${at.y+at.ny*offset+at.nx*behindStart}) scale(${size})`);
      lane.dataset.jumping = String(row.grounded === false);
      lane.dataset.stunned = String(Boolean(row.stunned));
      const contact = row.lastCollision;
      const bump = contact?.type === 'marble' && contact.impulse >= .15 && elapsedMs-contact.timeMs < 450;
      impact.setAttribute('visibility',bump ? 'visible' : 'hidden');
      const fallScale = Math.max(.45,1 + Math.min(0,row.height ?? 0)*.5);
      sprite.setAttribute('transform',`translate(0 ${-height}) scale(${fallScale})`);
      shadow.setAttribute('rx',String(Math.max(3,8 - height * .15)));
    }
    const owner = sprites.get(selectedId);
    if (owner && layer.lastElementChild !== owner.lane) layer.append(owner.lane);
  }
  fit();
  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
  if (resize) resize.observe(container);
  else window.addEventListener('resize',fit);
  return {draw,dispose() {
    resize?.disconnect();
    window.removeEventListener('resize',fit);
    root.remove();
    sprites.clear();
  }};

}
