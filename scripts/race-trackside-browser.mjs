// Exercise the actual TV renderer with and without the new assets. The test
// uses a same-origin isolated fixture; production routes and actual WebGL
// model-loader requests are unchanged. SwiftShader counts are diagnostic,
// not physical Fire Stick timings.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const fireTv = 'Mozilla/5.0 (Linux; Android 9; AFTKA) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 Chrome/120.0.6099.230 Safari/537.36';
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('browser-screenshots',{recursive:true});
try {
  for (const reduced of [false,true]) {
    const measurements=[];
    for (const failed of [true,false]) {
      const context = await browser.newContext({viewport:{width:1280,height:720},userAgent:fireTv,
        reducedMotion:reduced?'reduce':'no-preference'});
      try {
        const page = await context.newPage(), errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.route(site+'/race-trackside-fixture',route=>route.fulfill({contentType:'text/html',
          body:'<html><body style="margin:0"><div id="stage" style="width:100vw;height:100vh"></div></body></html>'}));
        if (failed) await page.route('**/models/racing/barrier-white.glb',route=>route.fulfill({status:404}));
        await page.addInitScript(()=>{
          window.tracksideDraws=0;
          for (const proto of [WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype])
            for (const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']) {
              const original=proto[method];
              if (original) proto[method]=function(...args) {
                if (this.canvas?.classList?.contains('race-3d-canvas')) window.tracksideDraws++;
                return original.apply(this,args);
              };
            }
        });
        await page.goto(site+'/race-trackside-fixture');
        const requests = ['barrier-red','barrier-white'].map(name => page.waitForResponse(response =>
          response.url().endsWith('/models/racing/'+name+'.glb')));
        await page.evaluate(async reduce=>{
          const {mountRace3D}=await import('/race-3d.js');
          window.track = mountRace3D({key:'trackside',course:'long',track:'neon',reducedMotion:reduce});
          window.track.attach(document.querySelector('#stage'));
          window.racers = [{id:'a',marker:1,color:'#ff4b68',distance:40,speed:0},{id:'b',marker:2,color:'#43dbdc',distance:50,speed:0}];
          window.track.update(window.racers,100,0,reduce,1);
        },reduced);
        const responses = await Promise.all(requests);
        assert.equal(responses[0].status(),200);
        assert.equal(responses[1].status(),failed?404:200);
        // Wait for all lazy assets to settle so both draw counts include the
        // same number of other circuit props and both cars.
        await page.waitForLoadState('networkidle');
        await page.waitForFunction(expected=>document.querySelector('.race-3d-canvas')?.dataset.raceTrackside===expected,
          failed?'tyres':'barriers');
        await page.waitForTimeout(250);
        const drawing = await page.evaluate(reduce=>{
          window.tracksideDraws=0;
          const result=window.track.update(window.racers,100,0,reduce,2000);
          const canvas=document.querySelector('.race-3d-canvas');
          return {result,draws:window.tracksideDraws,width:canvas.width,height:canvas.height};
        },reduced);
        assert.equal(drawing.result,true);
        assert.ok(drawing.draws>0 && drawing.width>600 && drawing.height>300);
        assert.deepEqual(errors,[]);
        await page.screenshot({path:`browser-screenshots/race-trackside-${reduced?'reduced':'normal'}-${failed?'tyres':'barriers'}.png`,timeout:60000});
        console.log(JSON.stringify({reduced,failed,...drawing}));
        measurements.push(drawing.draws);
        await page.evaluate(()=>window.track.dispose());
      } finally { await context.close(); }
    }
    assert.ok(measurements[1]<=measurements[0], 'two instanced barrier meshes may not add draws over the three tyre batches');
  }
} finally { await browser.close(); }
