// Pinfall Party's 3D bowling alley for the TV. Purely presentational: it draws the playback that strike-view.js
// works out from the server's stored throw (the same deterministic simulation, re-run), and at rest it shows the
// server's stored pins. If WebGL is missing or the context is lost, the flat lane underneath stays in view.
//
// Stage 2: the main lane can be extra wide (Pin Storm, Last Pin Standing, Final Pin), with bumper rails in Last Pin
// Standing; pins are one instanced mesh (up to 128, so a hundred-pin rack is a single draw call on a Fire TV) and
// any number of balls, each in its bowler's or team's colour.
//
// Eight alleys (23 December 2026): strike-alleys.js says what each looks like and strike-scenery.js draws it. The
// lane, the pins, the camera and the pace are the same in all of them.
import {alleyBuffer, compactAlley, CLASSIC_REPLAY_EYE, PIN_PROFILE, pinPose, pinTumble} from './strike-render.js';
import * as THREE from '/vendor/three.module.js';
import {frameAt, LANE, laneFor, BALL_RADIUS} from './strike-sim.js';
import {strikeAlleys} from './strike-options.js';
import {alleyLook} from './strike-alleys.js';
import {canvasTexture, celebration, drifting, laneSurface, sceneryMeshes, WALL, wallPicture} from './strike-scenery.js';

const LANE_GAP = LANE.halfWidth * 2 + LANE.gutterWidth * 2 + 0.16; // one lane to the next, centre to centre
const MAX_PINS = 128;
let LANE_END = laneFor(4).deckEnd;
let MAIN_HALF = LANE.halfWidth;

function laneTexture(half, compact, lane) {
  return canvasTexture(half > LANE.halfWidth ? 512 : 256, compact ? 2048 : 4096, (ctx, w, h) => laneSurface(ctx, w, h, {half, regular: LANE.halfWidth, end: LANE_END, headY: LANE.headY, lane}));
}

function approachTexture({approach, lane}) {
  return canvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = approach; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(60,30,20,0.12)';
    for (let i = 0; i < 39; i++) ctx.fillRect(i * w / 39, 0, 1, h);
    ctx.fillStyle = lane.mark;
    for (const row of [0.25, 0.55]) for (const board of [-15, -10, -5, 0, 5, 10, 15]) {
      ctx.beginPath(); ctx.arc(w / 2 + board * w / 39, h * row, 3, 0, Math.PI * 2); ctx.fill();
    }
  });
}

// A pin's outline (radius against height) for the lathe, close to the regulation shape.
function pinGeometry(compact) {
  return new THREE.LatheGeometry(PIN_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), compact ? 14 : 20);
}

function pinTexture([body, stripe]) {
  // Lathe UVs run up the outline: two neck stripes near the top, in the alley's colour.
  return canvasTexture(8, 256, (ctx, w, h) => {
    ctx.fillStyle = body; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = stripe;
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

/** The painted sign over the pins, with the alley's own name on it. */
function maskTexture({back, dots, ink}, name) {
  return canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = back; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = dots[i % 2];
      ctx.beginPath(); ctx.arc((i * 151) % w, 20 + ((i * 89) % (h - 40)), 2 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = ink; ctx.font = 'italic 900 88px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(name.toUpperCase(), w / 2, 158, w * 0.94);
  });
}

/** A soft round shadow, so pins and balls stand on the lane instead of floating over it. */
const shadowTexture = () => canvasTexture(64, 64, (ctx, w) => {
  const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, 'rgba(20,8,24,.62)'); g.addColorStop(0.45, 'rgba(20,8,24,.4)'); g.addColorStop(1, 'rgba(20,8,24,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, w);
});

const RACK_MS = 620; // a new set of pins coming down

const FOV = 38, AIM_FOV = 29; // degrees

/**
 * @param {{key:string, lane?:object, alley?:string, wake?:Function}} options
 * @returns {{key:string, attach(container:HTMLElement):void, draw(play:object, view:object):boolean, dispose():void}}
 */
export function mountStrikeAlley({key, lane: mainLane = laneFor(4), alley, wake = () => {}}) {
  const look = alleyLook(alley), name = (strikeAlleys.find(([id]) => id === alley) ?? strikeAlleys[0])[0];
  LANE_END = mainLane.deckEnd;
  MAIN_HALF = mainLane.halfWidth;
  const wide = MAIN_HALF > LANE.halfWidth + 1e-9;
  const compact = compactAlley();
  const renderer = new THREE.WebGLRenderer({antialias: !compact, alpha: false, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(look.sky);
  const canvas = renderer.domElement;
  canvas.className = 'strike-alley-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(look.sky, ...look.fog);
  const camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.05, 80);

  // Light: the room, two coloured lamps, and bright ones over the pins.
  scene.add(new THREE.HemisphereLight(...look.hemi));
  const sun = new THREE.DirectionalLight(...look.sun);
  sun.position.set(1.5, 6, 4); scene.add(sun);
  for (const z of [-17.6, -19]) { const lamp = new THREE.PointLight('#fff6e8', 6, 6, 1.6); lamp.position.set(0, 1.6, z); scene.add(lamp); }
  const neon = new THREE.PointLight(look.accents[0], 3, 12, 1.4); neon.position.set(-2.4, 2.4, -6); scene.add(neon);
  const neon2 = new THREE.PointLight(look.accents[1], 3, 12, 1.4); neon2.position.set(2.4, 2.4, -2); scene.add(neon2);

  const laneMap = laneTexture(LANE.halfWidth, compact, look.lane);
  const mainMap = wide ? laneTexture(MAIN_HALF, compact, look.lane) : laneMap;
  // On a computer the pins and balls show faintly in the polish: the lane is let through a little, over a mirror image.
  const mirror = compact ? 0 : look.lane.mirror;
  const laneMaterial = new THREE.MeshStandardMaterial({map: mainMap, roughness: look.lane.gloss, metalness: 0.05, transparent: mirror > 0, opacity: 1 - mirror});
  const sideLaneMaterial = new THREE.MeshStandardMaterial({map: laneMap, roughness: Math.min(1, look.lane.gloss + 0.1), color: '#d2c6ba'});
  const gutterMaterial = new THREE.MeshStandardMaterial({color: look.gutter.colour, roughness: 0.35, metalness: look.gutter.metal, side: THREE.DoubleSide, ...(look.gutter.glow ? {emissive: look.gutter.glow, emissiveIntensity: 0.9} : {})});
  const capMaterial = new THREE.MeshStandardMaterial({color: look.cap, roughness: 0.6, ...(look.capGlow ? {emissive: look.cap, emissiveIntensity: 0.55} : {})});
  const darkMaterial = new THREE.MeshStandardMaterial({color: '#0d0716', roughness: 0.9});
  const approachMaterial = new THREE.MeshStandardMaterial({map: approachTexture(look), roughness: 0.5});

  // Every lane has the same painted sign.
  const sign = maskTexture(look.sign, strikeAlleys.find(([id]) => id === name)[1]);
  const signMaterial = new THREE.MeshStandardMaterial({map: sign, emissive: '#ffffff', emissiveIntensity: 0.35, emissiveMap: sign, roughness: 0.7});
  function addLane(offset, main) {
    const half = main ? MAIN_HALF : LANE.halfWidth;
    const length = main ? LANE_END : laneFor(4).deckEnd;
    const group = new THREE.Group();
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, length), main ? laneMaterial : sideLaneMaterial);
    lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0, -length / 2); group.add(lane);
    if (main && mirror) { // what the reflections stand on, the colour of the lane itself
      const under = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, length), new THREE.MeshLambertMaterial({color: `rgb(${look.lane.base})`}));
      under.rotation.x = -Math.PI / 2; under.position.set(0, -0.42, -length / 2); group.add(under);
    }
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
  // The main lane in the middle and ordinary (empty) lanes either side of it.
  const sideStart = MAIN_HALF + LANE.gutterWidth * 2 + 0.16 + LANE.halfWidth;
  addLane(0, true);
  for (const side of [-1, 1]) for (let step = 0; step < look.sideLanes; step++) addLane(side * (sideStart + step * LANE_GAP), false);

  // Back of the room: floor, ball return and benches.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14 + MAIN_HALF * 4, 10), new THREE.MeshStandardMaterial({color: look.ground, roughness: 0.95}));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.01, 9.4); scene.add(floor);
  // The painted wall, bigger for the wide lanes (their camera stands further back), and the ground beside the lanes.
  const far = 1 + (MAIN_HALF - LANE.halfWidth) * 0.22;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(WALL.w * far, WALL.h * far), new THREE.MeshBasicMaterial({map: wallPicture(name), fog: false, toneMapped: false}));
  back.position.set(0, WALL.top * far - WALL.h * far / 2 - (far - 1) * 0.6, -LANE_END - 1.6); scene.add(back);
  const edge = sideStart + (look.sideLanes - 1) * LANE_GAP + LANE.halfWidth + LANE.gutterWidth + 0.08;
  const groundMaterial = new THREE.MeshStandardMaterial({color: look.ground, roughness: 1});
  for (const side of [-1, 1]) {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(WALL.w * far / 2 - edge, LANE_END + 6.2), groundMaterial);
    ground.rotation.x = -Math.PI / 2; ground.position.set(side * (edge + WALL.w * far / 2) / 2, -0.25, (4.6 - LANE_END - 1.6) / 2); scene.add(ground);
  }
  for (const mesh of sceneryMeshes(name, {edge, end: LANE_END, half: MAIN_HALF})) scene.add(mesh);
  const air = look.drift ? drifting(look.drift, {compact, width: edge * 2 + 9, end: LANE_END}) : undefined;
  if (air) scene.add(air.points);
  const party = celebration(look.burst, compact, wide ? 1.8 : 1);
  scene.add(party.paper);
  const hood = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.5, 6, 12), new THREE.MeshStandardMaterial({color: look.accents[0], roughness: 0.3, metalness: 0.4}));
  hood.rotation.x = Math.PI / 2; hood.position.set(sideStart / 2, 0.32, 5.2); scene.add(hood);
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 1.2), capMaterial);
  rack.position.set(sideStart / 2, 0.2, 5.9); scene.add(rack);
  const spareBall = new THREE.SphereGeometry(BALL_RADIUS, 16, 10); // the house balls, waiting on the ball return
  look.burst.slice(0, 4).forEach((colour, index) => { const waiting = new THREE.Mesh(spareBall, new THREE.MeshStandardMaterial({color: colour, roughness: 0.2})); waiting.position.set(sideStart / 2, 0.26 + BALL_RADIUS, 5.45 + index * 0.27); scene.add(waiting); });
  const seat = new THREE.MeshStandardMaterial({color: look.accents[1], roughness: 0.6});
  for (const x of [-1.6, -0.9, 0.9, 1.6].map(x => x * Math.max(1, MAIN_HALF / LANE.halfWidth * 0.6))) {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.5), seat);
    chair.position.set(x, 0.22, 7.2); scene.add(chair);
    const rest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.08), seat);
    rest.position.set(x, 0.6, 7.45); scene.add(rest);
  }
  // Pins (one instanced mesh) and the balls.
  const pinGeo = pinGeometry(compact);
  const pinMaterial = new THREE.MeshStandardMaterial({map: pinTexture(look.pin), roughness: 0.25, metalness: 0.02});
  const pinSet = new THREE.InstancedMesh(pinGeo, pinMaterial, MAX_PINS);
  pinSet.frustumCulled = false;
  scene.add(pinSet);
  // Their shadows, and (on a computer) their reflections, follow the same pins.
  const shadowMaterial = new THREE.MeshBasicMaterial({map: shadowTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2});
  const pinShadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shadowMaterial, MAX_PINS);
  pinShadows.frustumCulled = false; pinShadows.position.y = 0.004; pinShadows.renderOrder = 1; scene.add(pinShadows);
  const reflection = new THREE.Group();
  reflection.scale.y = -1;
  let pinMirror;
  if (mirror) { pinMirror = new THREE.InstancedMesh(pinGeo, pinMaterial, MAX_PINS); pinMirror.instanceMatrix = pinSet.instanceMatrix; pinMirror.frustumCulled = false; reflection.add(pinMirror); scene.add(reflection); }
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < MAX_PINS; i++) { pinSet.setMatrixAt(i, hidden); pinShadows.setMatrixAt(i, hidden); }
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
      const shadow = new THREE.Mesh(pinShadows.geometry, shadowMaterial);
      shadow.scale.setScalar(0.36); shadow.renderOrder = 1; scene.add(shadow);
      mesh.userData.shadow = shadow;
      if (mirror) { mesh.userData.image = new THREE.Mesh(ballGeo); reflection.add(mesh.userData.image); }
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
  /** What follows a ball: its shadow on the boards, and its reflection. */
  function settleBalls() {
    for (const mesh of balls) {
      const {shadow, image} = mesh.userData, {x, y, z} = mesh.position;
      shadow.visible = mesh.visible && y >= BALL_RADIUS - 0.01; shadow.position.set(x, z > 0 ? 0.007 : 0.005, z);
      if (image) { image.visible = shadow.visible && z < 0; image.position.copy(mesh.position); image.quaternion.copy(mesh.quaternion); image.material = mesh.material; }
    }
  }
  function placePin(n, x, y, down, tilt, fx, fy, ticks = Infinity, kick = 0, drop = 0) {
    const slot = slotOf(n);
    shown.add(slot);
    if (y >= LANE_END + 0.2) { pinSet.setMatrixAt(slot, hidden); pinShadows.setMatrixAt(slot, hidden); return; }
    // Standing pins have a small round shadow; a fallen one's is long, under the whole pin.
    holder.rotation.set(0, down ? Math.atan2(fx, -fy) : 0, 0); holder.scale.set(0.24, 1, down ? 0.24 + 0.24 * tilt : 0.24);
    place(holder, x + (down ? fx * 0.15 * tilt : 0), y + (down ? fy * 0.15 * tilt : 0)); holder.updateMatrix(); pinShadows.setMatrixAt(slot, holder.matrix);
    holder.scale.set(1, 1, 1);
    place(holder, x, y, drop);
    if (down) {
      const {pitch, yaw, lift} = pinPose(tilt, fx, fy), {hop, slew, roll, dx, dy} = pinTumble(ticks, kick, n, fx, fy);
      holder.rotation.set(pitch, yaw + slew, 0, 'YXZ');
      holder.rotateY(roll);
      place(holder, x + dx, y + dy, lift + hop);
    } else holder.rotation.set(0, 0, 0);
    holder.updateMatrix();
    pinSet.setMatrixAt(slot, holder.matrix);
  }

  const cameraPosition = new THREE.Vector3(0, 1.3, 3.4);
  const cameraTarget = new THREE.Vector3(0, 0.2, -18);
  const wantPosition = new THREE.Vector3();
  const wantTarget = new THREE.Vector3();
  let cameraReady = false;
  let wantFov = FOV;
  let lastThrow;
  let container;
  let observer;
  let lost = false;
  let lastTime = 0;
  let drawnKey = '';
  let displayWidth, displayHeight;
  let lastDrawn;
  let racked = '', rackedAt = 0, busy = false, cheered, airTimer = 0;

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
    // The scores stand over the right of the picture: a wide lane moves over, so no pin is hidden behind them.
    if (wide && width > height) camera.setViewOffset(width, height, width * 0.12, 0, width, height); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    drawnKey = '';
    // A new size wipes the picture. Draw it again now, in the same moment, or the lane flashes black.
    if (lastDrawn) draw(...lastDrawn);
    wake();
  }

  function showBalls(count) { for (let i = 0; i < balls.length; i++) balls[i].visible = i < count; }

  // Camera targets for the regulation lane (Classic) and for the wide lanes (everything else).
  function aimCamera(spot) {
    // A longer lens from a step further back: the ball and its lane still fit, and the pins stand a third taller.
    if (!wide) { wantFov = AIM_FOV; wantPosition.set(spot * 0.5, 0.95, 3.7); wantTarget.set(spot * 0.15, 0.2, -14); return; }
    wantFov = AIM_FOV; wantPosition.set(0, 2 + MAIN_HALF * 0.75, 7 + MAIN_HALF * 1.2); wantTarget.set(0, 0, -15);
  }

  function draw(play, view) {
    if (lost || !container?.isConnected) return false;
    lastDrawn = [play, view];
    const time = performance.now();
    const dt = Math.min(0.1, (time - (lastTime || time)) / 1000);
    lastTime = time;
    const throwId = play.last?.throwId;
    if (throwId !== lastThrow) { lastThrow = throwId; cheered = undefined; drawnKey = ''; for (const mesh of balls) mesh.userData.lastY = 0; }
    shown.clear();
    wantFov = FOV;
    if (play.stage === 'aim' || play.stage === 'idle') {
      const setup = play.setup ?? {pins: [], balls: []};
      // A new set of pins comes down row by row, with a little bounce.
      const rack = setup.pins.map(pin => pin.n).join() + (throwId ?? '');
      if (rack !== racked) { racked = rack; rackedAt = time; }
      for (const pin of setup.pins) {
        const t = Math.max(0, Math.min(1, (time - rackedAt - (pin.y - LANE.headY) * 130) / (RACK_MS - 260)));
        placePin(pin.n, pin.x, pin.y, false, 0, 0, 0, Infinity, 0, t < 0.72 ? 0.62 * (1 - (t / 0.72) ** 2) : 0.045 * Math.sin((t - 0.72) / 0.28 * Math.PI));
      }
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
        placePin(pin.n, x, y, Boolean(down), tilt, (stored ?? result).fx, (stored ?? result).fy,
          stored ? Infinity : play.tick - play.sim.down[index], play.sim.kicks[index]);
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
      if (!final && play.stage === 'live') cheer(play, time);
      // The photo finish shows the moment before the touch, from close beside the pin: no paper in the way.
      if (play.stage === 'replay') party.stop();
      const headY = play.last.before.length === 1 ? play.last.before[0].y : LANE.headY;
      const pinX = play.last.before.length === 1 ? play.last.before[0].x : 0;
      if (!wide) {
        if (play.stage === 'replay') { wantPosition.fromArray(CLASSIC_REPLAY_EYE); wantTarget.set(0, 0.15, -LANE.headY - 0.35); }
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
    settleBalls();
    for (const slot of pinSlots.values()) if (!shown.has(slot)) { pinSet.setMatrixAt(slot, hidden); pinShadows.setMatrixAt(slot, hidden); }
    // The buffer can hold a hundred-pin volley, but most games use just ten.
    pinShadows.count = pinSet.count = Math.min(MAX_PINS, pinSlots.size);
    if (pinMirror) pinMirror.count = pinSet.count;
    pinSet.instanceMatrix.needsUpdate = pinShadows.instanceMatrix.needsUpdate = true;
    if (!cameraReady) { cameraPosition.copy(wantPosition); cameraTarget.copy(wantTarget); camera.fov = wantFov; camera.updateProjectionMatrix(); cameraReady = true; }
    // A still scene (waiting to bowl, or the pins at rest) is not redrawn once the camera has arrived.
    const still = play.stage === 'aim' || play.stage === 'rest' || play.stage === 'idle';
    const stillKey = still ? [play.stage, throwId, play.setupKey, renderer.domElement.width, renderer.domElement.height].join('/') : '';
    const falling = party.update(time), racking = (play.stage === 'aim' || play.stage === 'idle') && time - rackedAt < RACK_MS + 60;
    // Snow and fireflies drift on, slowly, while we wait. A TV stick rests instead: there they only move with the ball.
    if (air) { air.update(time / 1000); if (still && !compact) { clearTimeout(airTimer); airTimer = setTimeout(() => { drawnKey = ''; wake(); }, 45); } }
    // The last picture of a drop or a burst is always drawn, however slow the pictures before it were.
    if (falling || racking) busy = true; else if (busy) { busy = false; drawnKey = ''; }
    const moving = () => falling || racking || cameraPosition.distanceToSquared(wantPosition) >= 1e-6 || cameraTarget.distanceToSquared(wantTarget) >= 1e-6 || camera.fov !== wantFov;
    if (still && stillKey === drawnKey && !moving()) return false;
    drawnKey = stillKey;
    const ease = 1 - Math.exp(-dt * (play.stage === 'live' ? 7 : 3.5));
    cameraPosition.lerp(wantPosition, ease);
    cameraTarget.lerp(wantTarget, ease);
    if (camera.fov !== wantFov) {
      camera.fov = Math.abs(camera.fov - wantFov) < 0.02 ? wantFov : camera.fov + (wantFov - camera.fov) * ease;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(cameraPosition);
    camera.lookAt(cameraTarget);
    renderer.render(scene, camera);
    return moving();
  }

  /** The burst: on a strike or a spare, on the touch that wins Last Pin Standing, and when most of a big rack goes down. */
  function cheer(play, time) {
    if (cheered === play.last?.throwId) return;
    const down = play.sim.down.filter(Number.isFinite), before = play.last.before;
    if (!down.length || down.length < before.length * (before.length > 10 ? 0.6 : 1)) return;
    if (play.tick < Math.max(...down) + 6) return;
    cheered = play.last.throwId;
    const one = before.length === 1 ? before[0] : undefined;
    party.go(time, {x: one?.x ?? 0, z: -(one?.y ?? LANE.headY + 0.4), spread: one ? 0.15 : MAIN_HALF, strength: play.last.call === 'spare' ? 0.7 : 1});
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
      clearTimeout(airTimer);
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
