// Pinfall Party's 3D bowling alley for the TV. Purely presentational: it draws the playback that strike-view.js
// works out from the server's stored throw (the same deterministic simulation, re-run), and at rest it shows the
// server's stored pins. If WebGL is missing or the context is lost, the flat lane underneath stays in view.
//
// Stage 2: the main lane can be extra wide (Pin Storm, Last Pin Standing, Final Pin), with bumper rails in Last Pin
// Standing; pins are one instanced mesh (up to 128, so a hundred-pin rack is a single draw call on a Fire TV) and
// any number of balls, each in its bowler's or team's colour.
import {alleyBuffer, compactAlley} from './strike-render.js';
import * as THREE from '/vendor/three.module.js';
import {frameAt, LANE, laneFor, BALL_RADIUS, PIN_RADIUS} from './strike-sim.js';

const PIN_HEIGHT = 0.381;
const LANE_GAP = LANE.halfWidth * 2 + LANE.gutterWidth * 2 + 0.16; // one lane to the next, centre to centre
const MAX_PINS = 128;
let LANE_END = laneFor(4).deckEnd;
let MAIN_HALF = LANE.halfWidth;

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// The lane's maple boards, with the target arrows, the guide dots and the foul line. Drawn once, original art.
function laneTexture(half, compact) {
  return canvasTexture(half > LANE.halfWidth ? 512 : 256, compact ? 2048 : 4096, (ctx, w, h) => {
    const boards = Math.round(39 * half / LANE.halfWidth);
    for (let i = 0; i < boards; i++) {
      const shade = 0.86 + ((i * 37) % 11) / 90;
      ctx.fillStyle = `rgb(${Math.round(226 * shade)},${Math.round(176 * shade)},${Math.round(116 * shade)})`;
      ctx.fillRect(i * w / boards, 0, w / boards + 1, h);
      ctx.fillStyle = 'rgba(90,52,20,0.18)';
      ctx.fillRect(i * w / boards, 0, 1, h);
    }
    // The pin deck is lighter (the far end of the texture is the far end of the lane).
    const deckFrom = h * (1 - (LANE_END - (LANE.headY - 0.35)) / LANE_END);
    ctx.fillStyle = 'rgba(255,240,215,0.32)';
    ctx.fillRect(0, 0, w, h - deckFrom);
    const yAt = metres => h - metres / LANE_END * h;
    ctx.fillStyle = '#5a1f12';
    const arrowBoards = half > LANE.halfWidth ? Array.from({length: 2 * Math.floor(boards / 10) + 1}, (_, i) => (i - Math.floor(boards / 10)) * 5) : [-15, -10, -5, 0, 5, 10, 15];
    for (const board of arrowBoards) {
      const x = w / 2 + board * w / boards;
      const y = yAt(4.6 + Math.abs(board) * 0.06);
      ctx.beginPath(); ctx.moveTo(x, y - 44 * h / 4096); ctx.lineTo(x - 7, y + 12 * h / 4096); ctx.lineTo(x + 7, y + 12 * h / 4096); ctx.closePath(); ctx.fill();
    }
    for (const board of [-15, -10, -5, 5, 10, 15]) {
      ctx.beginPath(); ctx.arc(w / 2 + board * w / boards, yAt(2.1), 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#20141f';
    ctx.fillRect(0, h - h / 410, w, h / 410);
  });
}

function approachTexture() {
  return canvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e8c48c'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(90,52,20,0.12)';
    for (let i = 0; i < 39; i++) ctx.fillRect(i * w / 39, 0, 1, h);
    ctx.fillStyle = '#5a1f12';
    for (const row of [0.25, 0.55]) for (const board of [-15, -10, -5, 0, 5, 10, 15]) {
      ctx.beginPath(); ctx.arc(w / 2 + board * w / 39, h * row, 3, 0, Math.PI * 2); ctx.fill();
    }
  });
}

// A pin's outline (radius against height) for the lathe, close to the regulation shape.
function pinGeometry(compact) {
  const profile = [[0, 0], [0.026, 0], [0.04, 0.03], [0.058, 0.1], [0.0605, 0.14], [0.055, 0.18], [0.034, 0.25],
    [0.022, 0.285], [0.024, 0.31], [0.03, 0.34], [0.031, 0.355], [0.026, 0.372], [0.012, 0.38], [0, PIN_HEIGHT]];
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), compact ? 14 : 20);
}

function pinTexture() {
  // Lathe UVs run up the outline: two red neck stripes near the top.
  return canvasTexture(8, 256, (ctx, w, h) => {
    ctx.fillStyle = '#fbf8f2'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d92a3a';
    ctx.fillRect(0, h * 0.2, w, h * 0.05);
    ctx.fillRect(0, h * 0.29, w, h * 0.05);
  });
}

function ballTexture(colour) {
  return canvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = colour; ctx.fillRect(0, 0, w, h);
    // A little swirl so the roll is visible, and three finger holes.
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 6;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(w * (0.2 + i * 0.22), h * 0.5, 30 + i * 6, 0.4, 2.6); ctx.stroke(); }
    ctx.fillStyle = '#120a1c';
    for (const [x, y] of [[0.19, 0.27], [0.28, 0.27], [0.235, 0.43]]) { ctx.beginPath(); ctx.arc(w * x, h * y, 5, 0, Math.PI * 2); ctx.fill(); }
  });
}

function boardTexture(lines) {
  return canvasTexture(1024, 256, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#2f1a4c'); gradient.addColorStop(1, '#140a24');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ff8a4c'; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#5fe0ff'; ctx.font = '700 44px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(lines[0], w / 2, 82);
    ctx.fillStyle = '#fff4ea'; ctx.font = '900 92px system-ui, sans-serif';
    ctx.fillText(lines[1], w / 2, 190);
  });
}

// One panoramic mural. The perspective lines point back towards the
// pin deck, keeping the centre quiet for the score and the moving balls.
function wallTexture() {
  return canvasTexture(2048, 512, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#140a24'); gradient.addColorStop(0.48, '#482674');
    gradient.addColorStop(0.78, '#21113f'); gradient.addColorStop(1, '#10091f');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 510; i++) {
      ctx.fillStyle = i % 6 === 0 ? '#5fe0ff' : i % 9 === 0 ? '#ff8a4c' : '#fff4ea';
      ctx.globalAlpha = 0.28 + (i % 5) / 8;
      const x = (i * 263) % w, y = (i * 151) % 388;
      ctx.beginPath(); ctx.arc(x, y, 0.7 + (i % 3) * 0.52, 0, Math.PI * 2); ctx.fill();
      if (i % 19 === 0) {
        ctx.fillRect(x - 6, y - 0.6, 12, 1.2); ctx.fillRect(x - 0.6, y - 8, 1.2, 16);
      }
    }
    ctx.globalAlpha = 1;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(w / 2, 0); ctx.scale(side, 1);
      for (let line = 0; line < 3; line++) {
        ctx.strokeStyle = ctx.shadowColor = ['#ff8a4c','#ffc666','#5fe0ff'][line];
        ctx.shadowBlur = 10; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, 385 + 10 * line);
        ctx.lineTo(340, 385 + 10 * line); ctx.lineTo(560, 258 + 10 * line);
        ctx.lineTo(w / 2, 258 + 10 * line); ctx.stroke();
      }
      ctx.restore();
    }
  });
}

function maskTexture() {
  return canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#22123a'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(95,224,255,0.75)' : 'rgba(255,138,76,0.75)';
      ctx.beginPath(); ctx.arc((i * 151) % w, 20 + ((i * 89) % (h - 40)), 2 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff4ea'; ctx.font = 'italic 900 88px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('STARLIGHT LANES', w / 2, 158);
  });
}

/**
 * @param {{key:string, lane?:object, wake?:Function}} options
 * @returns {{key:string, attach(container:HTMLElement):void, draw(play:object, view:object):boolean, dispose():void}}
 */
export function mountStrikeAlley({key, lane: mainLane = laneFor(4), wake = () => {}}) {
  LANE_END = mainLane.deckEnd;
  MAIN_HALF = mainLane.halfWidth;
  const wide = MAIN_HALF > LANE.halfWidth + 1e-9;
  const compact = compactAlley();
  const renderer = new THREE.WebGLRenderer({antialias: !compact, alpha: false, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor('#140a24');
  const canvas = renderer.domElement;
  canvas.className = 'strike-alley-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#140a24', 26, 44);
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.05, 80);

  // Light: a warm room, cool neon, and bright lamps over the pins.
  scene.add(new THREE.HemisphereLight('#ffe6cc', '#2a1440', 1.1));
  const sun = new THREE.DirectionalLight('#fff1dd', 1.4);
  sun.position.set(1.5, 6, 4); scene.add(sun);
  for (const z of [-17.6, -19]) { const lamp = new THREE.PointLight('#fff6e8', 6, 6, 1.6); lamp.position.set(0, 1.6, z); scene.add(lamp); }
  const neon = new THREE.PointLight('#5fe0ff', 3, 12, 1.4); neon.position.set(-2.4, 2.4, -6); scene.add(neon);
  const neon2 = new THREE.PointLight('#ff8a4c', 3, 12, 1.4); neon2.position.set(2.4, 2.4, -2); scene.add(neon2);

  const laneMap = laneTexture(LANE.halfWidth, compact);
  const mainMap = wide ? laneTexture(MAIN_HALF, compact) : laneMap;
  const laneMaterial = new THREE.MeshStandardMaterial({map: mainMap, roughness: 0.32, metalness: 0.05});
  const sideLaneMaterial = new THREE.MeshStandardMaterial({map: laneMap, roughness: 0.4, color: '#c9b49a'});
  const gutterMaterial = new THREE.MeshStandardMaterial({color: '#3a3346', roughness: 0.35, metalness: 0.6, side: THREE.DoubleSide});
  const capMaterial = new THREE.MeshStandardMaterial({color: '#2f1a4c', roughness: 0.6});
  const darkMaterial = new THREE.MeshStandardMaterial({color: '#0d0716', roughness: 0.9});
  const approachMaterial = new THREE.MeshStandardMaterial({map: approachTexture(), roughness: 0.5});

  // All five masking panels carry the same painted sign.
  const sign = maskTexture();
  const signMaterial = new THREE.MeshStandardMaterial({map: sign, emissive: '#ffffff', emissiveIntensity: 0.35, emissiveMap: sign, roughness: 0.7});
  function addLane(offset, main) {
    const half = main ? MAIN_HALF : LANE.halfWidth;
    const length = main ? LANE_END : laneFor(4).deckEnd;
    const group = new THREE.Group();
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, length), main ? laneMaterial : sideLaneMaterial);
    lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0, -length / 2); group.add(lane);
    for (const side of [-1, 1]) {
      // A half-pipe gutter each side, and a capping board between lanes.
      const gutter = new THREE.Mesh(new THREE.CylinderGeometry(LANE.gutterWidth / 2, LANE.gutterWidth / 2, length, 14, 1, true, -Math.PI / 2, Math.PI), gutterMaterial);
      gutter.rotation.x = Math.PI / 2; gutter.rotation.y = 0;
      gutter.rotation.z = Math.PI;
      gutter.position.set(side * (half + LANE.gutterWidth / 2), 0, -length / 2);
      group.add(gutter);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, length + 4.6), capMaterial);
      cap.position.set(side * (half + LANE.gutterWidth + 0.04), 0.01, -length / 2 + 2.3);
      group.add(cap);
      // Kickback walls beside the pin deck.
      const kick = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.75, 2.2), capMaterial);
      kick.position.set(side * (half + LANE.gutterWidth + 0.03), 0.37, -length + 0.9);
      group.add(kick);
    }
    const approach = new THREE.Mesh(new THREE.PlaneGeometry(half * 2 + LANE.gutterWidth * 2, 4.6), approachMaterial);
    approach.rotation.x = -Math.PI / 2; approach.position.set(0, 0.002, 2.3); group.add(approach);
    // The pit behind the deck and the masking panel above it.
    const pit = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + LANE.gutterWidth * 2, 0.6, 0.9), darkMaterial);
    pit.position.set(0, -0.31, -length - 0.45); group.add(pit);
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(half * 2 + LANE.gutterWidth * 2, 0.7), darkMaterial);
    curtain.position.set(0, 0.35, -length - 0.85); group.add(curtain);
    const mask = new THREE.Mesh(new THREE.PlaneGeometry(half * 2 + LANE.gutterWidth * 2 + 0.2, 0.55), signMaterial);
    mask.position.set(0, 1.0, -length + 0.2); group.add(mask);
    if (main && mainLane.bumpers) {
      // Bumper rails along both edges (Last Pin Standing): balls bounce off them and stay on the lane.
      const railMaterial = new THREE.MeshStandardMaterial({color: '#5fe0ff', emissive: '#1f6f80', emissiveIntensity: 0.8, roughness: 0.3});
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, length), railMaterial);
        rail.position.set(side * (half + 0.03), 0.07, -length / 2);
        group.add(rail);
      }
    }
    group.position.x = offset;
    scene.add(group);
    return group;
  }
  // The main lane in the middle and two ordinary (empty) lanes either side of it.
  const sideStart = MAIN_HALF + LANE.gutterWidth * 2 + 0.16 + LANE.halfWidth;
  addLane(0, true);
  for (const side of [-1, 1]) for (const step of [0, 1]) addLane(side * (sideStart + step * LANE_GAP), false);

  // Back of the room: floor, ball return, benches and the overhead scoreboard.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14 + MAIN_HALF * 4, 10), new THREE.MeshStandardMaterial({color: '#2a1644', roughness: 0.95}));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.01, 9.4); scene.add(floor);
  const wall = wallTexture();
  const back = new THREE.Mesh(new THREE.PlaneGeometry(68 + MAIN_HALF * 4, 13), new THREE.MeshStandardMaterial({map: wall, emissiveMap: wall, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 1}));
  back.position.set(0, 3.35, -LANE_END - 1.2); scene.add(back);
  const hood = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.5, 6, 12), new THREE.MeshStandardMaterial({color: '#5fe0ff', roughness: 0.3, metalness: 0.4}));
  hood.rotation.x = Math.PI / 2; hood.position.set(sideStart / 2, 0.32, 5.2); scene.add(hood);
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 1.2), capMaterial);
  rack.position.set(sideStart / 2, 0.2, 5.9); scene.add(rack);
  const seat = new THREE.MeshStandardMaterial({color: '#ff8a4c', roughness: 0.6});
  for (const x of [-1.6, -0.9, 0.9, 1.6].map(x => x * Math.max(1, MAIN_HALF / LANE.halfWidth * 0.6))) {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.5), seat);
    chair.position.set(x, 0.22, 7.2); scene.add(chair);
    const rest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.08), seat);
    rest.position.set(x, 0.6, 7.45); scene.add(rest);
  }
  let boardLines = ['', ''];
  const boardMaterial = new THREE.MeshBasicMaterial({map: boardTexture(['STARLIGHT LANES', 'READY'])});
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), boardMaterial);
  board.position.set(0, wide ? 3.95 : 2.2, -3.2); board.rotation.x = 0.18; scene.add(board);

  // Pins (one instanced mesh) and the balls.
  const pinGeo = pinGeometry(compact);
  const pinMaterial = new THREE.MeshStandardMaterial({map: pinTexture(), roughness: 0.25, metalness: 0.02});
  const pinSet = new THREE.InstancedMesh(pinGeo, pinMaterial, MAX_PINS);
  pinSet.frustumCulled = false;
  scene.add(pinSet);
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < MAX_PINS; i++) pinSet.setMatrixAt(i, hidden);
  const pinSlots = new Map(); // pin number → instance index
  const shown = new Set();
  const holder = new THREE.Object3D();
  const slotOf = n => {
    if (!pinSlots.has(n)) pinSlots.set(n, pinSlots.size % MAX_PINS);
    return pinSlots.get(n);
  };
  const ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 32, 20);
  const ballMaterials = new Map();
  const balls = [];
  function ballMesh(index) {
    while (balls.length <= index) {
      const mesh = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({roughness: 0.18, metalness: 0.1}));
      mesh.userData = {roll: 0, lastY: 0};
      scene.add(mesh);
      balls.push(mesh);
    }
    return balls[index];
  }
  function ballColour(mesh, colour) {
    if (!ballMaterials.has(colour)) ballMaterials.set(colour, new THREE.MeshStandardMaterial({map: ballTexture(colour), roughness: 0.15, metalness: 0.15}));
    mesh.material = ballMaterials.get(colour);
  }

  // Sim space → world: x across the lane, y down the lane (into the screen).
  const place = (object, x, y, lift = 0) => object.position.set(x, lift, -y);
  function placePin(n, x, y, down, tilt, fx, fy) {
    const slot = slotOf(n);
    shown.add(slot);
    if (y >= LANE_END + 0.2) { pinSet.setMatrixAt(slot, hidden); return; }
    place(holder, x, y);
    holder.rotation.set(0, 0, 0);
    holder.rotation.order = 'XYZ';
    if (down) {
      // Fall away along the direction it was struck.
      const length = Math.hypot(fx, fy) || 1;
      const dx = fx / length, dy = fy / length;
      holder.rotation.order = 'YXZ';
      holder.rotation.y = Math.atan2(dx, dy);
      holder.rotation.x = -tilt * Math.PI / 2 * 0.96;
      holder.position.y = PIN_RADIUS * 0.7 * tilt;
    }
    holder.updateMatrix();
    pinSet.setMatrixAt(slot, holder.matrix);
  }

  const cameraPosition = new THREE.Vector3(0, 1.3, 3.4);
  const cameraTarget = new THREE.Vector3(0, 0.2, -18);
  const wantPosition = new THREE.Vector3();
  const wantTarget = new THREE.Vector3();
  let cameraReady = false;
  let lastThrow;
  let container;
  let observer;
  let lost = false;
  let lastTime = 0;
  let drawnKey = '';
  let displayWidth, displayHeight;

  function resize() {
    if (!container) return;
    const {clientWidth: width, clientHeight: height} = container;
    if (!width || !height) return;
    const buffer = alleyBuffer(width, height, window.devicePixelRatio, compact);
    if (width === displayWidth && height === displayHeight &&
        canvas.width === buffer.width && canvas.height === buffer.height) return;
    displayWidth = width;
    displayHeight = height;
    renderer.setSize(buffer.width, buffer.height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    drawnKey = '';
    wake();
  }

  function scoreboard(lines) {
    if (!lines || (lines[0] === boardLines[0] && lines[1] === boardLines[1])) return;
    boardLines = [...lines];
    boardMaterial.map.dispose();
    boardMaterial.map = boardTexture(boardLines);
    boardMaterial.needsUpdate = true;
  }

  function showBalls(count) { for (let i = 0; i < balls.length; i++) balls[i].visible = i < count; }

  // Camera targets for the regulation lane (Classic) and for the wide lanes (everything else).
  function aimCamera(spot) {
    if (!wide) { wantPosition.set(spot * 0.5, 0.92, 2.95); wantTarget.set(spot * 0.15, 0.2, -14); return; }
    wantPosition.set(0, 2.2 + MAIN_HALF * 0.7, 3.6 + MAIN_HALF * 0.6);
    wantTarget.set(0, 0, -15);
  }

  function draw(play, view) {
    if (lost || !container?.isConnected) return false;
    const time = performance.now();
    const dt = Math.min(0.1, (time - (lastTime || time)) / 1000);
    lastTime = time;
    scoreboard(view.board);
    const throwId = play.last?.throwId;
    if (throwId !== lastThrow) { lastThrow = throwId; drawnKey = ''; for (const mesh of balls) mesh.userData.lastY = 0; }
    shown.clear();
    if (play.stage === 'aim' || play.stage === 'idle') {
      const setup = play.setup ?? {pins: [], balls: []};
      for (const pin of setup.pins) placePin(pin.n, pin.x, pin.y, false, 0, 0, 0);
      setup.balls.forEach((entry, index) => {
        const mesh = ballMesh(index);
        ballColour(mesh, view.colourOf(entry.id));
        // Present the grip towards the bowler before each delivery.
        mesh.rotation.set(0, 0, 0);
        mesh.userData.roll = 0;
        place(mesh, entry.x, -0.15, BALL_RADIUS);
      });
      showBalls(setup.balls.length);
      aimCamera(setup.balls.length === 1 ? setup.balls[0].x : 0);
    } else if (play.sim) {
      const final = play.stage === 'rest';
      const frame = final ? null : frameAt(play.sim.frames, play.tick);
      const after = play.last.after;
      play.last.before.forEach((pin, index) => {
        const stored = final ? after[index] : null;
        const result = play.sim.pins[index];
        const [x, y, down] = stored ? [stored.x, stored.y, stored.down] : frame.pins[index];
        const tilt = stored ? 1 : down ? Math.min(1, (play.tick - play.sim.down[index]) / 50) : 0;
        // A Final Pin rack sweeps fallen pins away once the ball has settled.
        if (final && down && play.sweep) return;
        placePin(pin.n, x, y, Boolean(down), tilt, (stored ?? result).fx, (stored ?? result).fy);
      });
      const ids = play.ballIds;
      let lead = 0, leadX = 0;
      ids.forEach((id, index) => {
        const mesh = ballMesh(index);
        const [bx, by] = final ? [play.sim.balls[index].x, play.sim.balls[index].y] : frame.balls[index];
        const gutter = Math.abs(bx) > MAIN_HALF;
        ballColour(mesh, view.colourOf(id));
        place(mesh, bx, by, gutter ? BALL_RADIUS - 0.06 : BALL_RADIUS);
        mesh.visible = by < LANE_END + 0.3;
        mesh.userData.roll += (by - mesh.userData.lastY) / BALL_RADIUS;
        mesh.userData.lastY = by;
        mesh.rotation.set(-mesh.userData.roll, 0, 0);
        if (by > lead) { lead = by; leadX = bx; }
      });
      for (let i = ids.length; i < balls.length; i++) balls[i].visible = false;
      const headY = play.last.before.length === 1 ? play.last.before[0].y : LANE.headY;
      const pinX = play.last.before.length === 1 ? play.last.before[0].x : 0;
      if (!wide) {
        if (play.stage === 'replay') { wantPosition.set(1.05, 0.42, -LANE.headY + 1.6); wantTarget.set(-0.05, 0.15, -LANE.headY - 0.35); }
        else if (final) { wantPosition.set(0.0, 1.35, -LANE.headY + 2.2); wantTarget.set(0, 0.05, -LANE.headY - 0.4); }
        else if (lead < LANE.headY - 4.5) { wantPosition.set(leadX * 0.5, 0.75, -lead + 2.4); wantTarget.set(leadX * 0.3, 0.1, -lead - 6); }
        else { wantPosition.set(0.55, 0.85, -LANE.headY + 2.6); wantTarget.set(0, 0.15, -LANE.headY - 0.3); }
      } else if (play.stage === 'replay') {
        // Last Pin Standing's photo finish: low and close beside the pin.
        wantPosition.set(pinX + 0.9, 0.38, -headY + 1.5); wantTarget.set(pinX - 0.1, 0.12, -headY - 0.1);
      } else if (final) {
        wantPosition.set(0, 1.6 + MAIN_HALF * 0.9, -headY + 3.2 + MAIN_HALF * 0.5); wantTarget.set(0, 0, -headY - 1.4);
      } else if (lead < headY - 5) {
        wantPosition.set(0, 1.5 + MAIN_HALF * 0.5, -lead + 3 + MAIN_HALF * 0.6); wantTarget.set(0, 0, -lead - 7);
      } else {
        wantPosition.set(0, 1.4 + MAIN_HALF * 0.7, -headY + 3.6 + MAIN_HALF * 0.5); wantTarget.set(0, 0, -headY - 1.2);
      }
    }
    for (const slot of pinSlots.values()) if (!shown.has(slot)) pinSet.setMatrixAt(slot, hidden);
    // The buffer can hold a hundred-pin volley, but most games use just ten.
    pinSet.count = Math.min(MAX_PINS, pinSlots.size);
    pinSet.instanceMatrix.needsUpdate = true;
    if (!cameraReady) { cameraPosition.copy(wantPosition); cameraTarget.copy(wantTarget); cameraReady = true; }
    // A still scene (waiting to bowl, or the pins at rest) is not redrawn once the camera has arrived.
    const still = play.stage === 'aim' || play.stage === 'rest' || play.stage === 'idle';
    const stillKey = still ? [play.stage, throwId, play.setupKey, boardLines.join('|'), renderer.domElement.width, renderer.domElement.height].join('/') : '';
    const moving = () => cameraPosition.distanceToSquared(wantPosition) >= 1e-6 || cameraTarget.distanceToSquared(wantTarget) >= 1e-6;
    if (still && stillKey === drawnKey && !moving()) return false;
    drawnKey = stillKey;
    const ease = 1 - Math.exp(-dt * (play.stage === 'live' ? 7 : 3.5));
    cameraPosition.lerp(wantPosition, ease);
    cameraTarget.lerp(wantTarget, ease);
    camera.position.copy(cameraPosition);
    camera.lookAt(cameraTarget);
    renderer.render(scene, camera);
    return moving();
  }

  const onLost = event => { event.preventDefault(); lost = true; if (container) delete container.dataset.strike3d; wake(); };
  canvas.addEventListener('webglcontextlost', onLost);

  return {
    key,
    attach(next) {
      if (!next) return;
      if (container !== next) {
        observer?.disconnect();
        container = next;
        container.append(canvas);
        observer = new ResizeObserver(resize);
        observer.observe(container);
        resize();
      }
      if (!lost) container.dataset.strike3d = 'ready';
      drawnKey = '';
    },
    draw,
    dispose() {
      observer?.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      scene.traverse(object => {
        object.geometry?.dispose?.();
        const materials = Array.isArray(object.material) ? object.material : object.material ? [object.material] : [];
        for (const material of materials) { material.map?.dispose(); material.dispose(); }
      });
      for (const material of ballMaterials.values()) { material.map?.dispose(); material.dispose(); }
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      if (container) delete container.dataset.strike3d;
      container = undefined;
    },
  };
}
