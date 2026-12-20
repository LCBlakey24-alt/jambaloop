// Inspect the three material proofs using the real game renderer. No live room,
// preview route, extra production textures or additional shipping shaders.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';

const output = process.env.SCREENSHOT_DIR || 'browser-screenshots/marble-course';
const site = process.env.SITE || 'http://127.0.0.1:32000';
await mkdir(output, {recursive:true});
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || undefined,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage({viewport:{width:1200,height:550}});
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.route('**/__finishes', route => route.fulfill({contentType:'text/html',body:`
    <!doctype html><title>Marble Race · Finish studio</title>
    <link rel="stylesheet" href="/marble-preview/brand.css">
    <style>
      body.marble-game{margin:0;text-align:center;overflow:hidden;font:800 30px var(--display);
        background:radial-gradient(ellipse at top,#24544e,#06282f 75%);height:100vh}
      h1{margin:0;padding:34px 0 8px;font-size:44px}
      canvas{display:block;cursor:grab;touch-action:none}
      main{display:grid;grid-template-columns:repeat(3,1fr)}
      b{grid-row:1}small{font:800 16px var(--display);letter-spacing:.1em;color:var(--marble-mint);margin-top:10px}
    </style>
    <body class="marble-game"><h1>Marble Race</h1><canvas tabindex="0" aria-label="Rotate marbles with left and right"></canvas>
    <main><b>Lagoon</b><b>Apricot</b><b>Onyx</b><small>RIBBON GLASS</small><small>GLAZED CERAMIC</small><small>FLECKED STONE</small></main>`}));
  await page.goto(site+'/__finishes');
  const inventory = await page.evaluate(async () => {
    const THREE = await import('/vendor/three.module.js');
    const {marbles} = await import('/marble-preview/layout.js');
    const {marbleMaterial} = await import('/marble-preview/course.js');
    const canvas = document.querySelector('canvas');
    const renderer = new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
    renderer.setSize(1200,360);
    const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-3,3,.9,-.9,.1,12);
    camera.position.z = 5;
    const geo = new THREE.SphereGeometry(.75,64,40);
    const balls = [0,1,8].map((id,i) => {
      const marble = marbles.find(item => item.id === id);
      const ball = new THREE.Mesh(geo,marbleMaterial(marble));
      ball.position.x = (i-1)*2;
      scene.add(ball);
      return ball;
    });
    const sun = new THREE.DirectionalLight('#fff4db',2.2), rim = new THREE.DirectionalLight('#98eeff',2.8);
    sun.position.set(-3,5,4);
    rim.position.set(3,2,-2);
    scene.add(sun,rim,new THREE.HemisphereLight('#fffdf8','#8acde3',1.8));
    let rotation = 0;
    window.draw = angle => {
      rotation = angle;
      for (const ball of balls) ball.rotation.set(.24, angle, -.21, 'ZXY');
      renderer.render(scene,camera);
    };
    canvas.onpointerdown = e => canvas.setPointerCapture(e.pointerId);
    canvas.onpointermove = e => { if(canvas.hasPointerCapture(e.pointerId)) window.draw(rotation+e.movementX*.012); };
    canvas.onkeydown = e => {
      if(e.key === 'ArrowRight' || e.key === 'ArrowLeft') window.draw(rotation+(e.key === 'ArrowRight' ? .3 : -.3));
    };
    window.draw(0);
    window.dispose = () => {
      for (const ball of balls) {ball.material.map.dispose();ball.material.dispose();}
      geo.dispose();
      renderer.dispose();
    };
    return {calls:renderer.info.render.calls, textures:new Set(balls.map(ball=>ball.material.map)).size,
      geometries:renderer.info.memory.geometries, maps:balls.map(({material:m})=>[m.map.image.width,m.map.image.height])};
  });
  assert.deepEqual(inventory,{calls:3,textures:3,geometries:1,maps:[[320,160],[320,160],[320,160]]});
  await page.evaluate(()=>document.fonts.ready);
  const shots = new Set();
  for (const i of [0,1,2,3]) {
    await page.evaluate(n => window.draw(n*Math.PI/2),i);
    const bytes = await page.screenshot({path:join(output,'finishes-'+i+'.png')});
    shots.add(bytes.toString('base64'));
  }
  assert.equal(shots.size,4,'each quarter turn is distinct');
  await page.evaluate(()=>window.dispose());
  assert.deepEqual(errors,[]);
  console.log('PASS: three original finishes on a single shared sphere in four orientations');
} finally {
  await browser.close();
}
