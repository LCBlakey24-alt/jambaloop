// Test the live renderer, not a mocked scene. WebGL primitive counts are
// diagnostic only; actual frame rates vary by GPU and TV hardware.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  for (const reduced of [false,true]) {
    const context = await browser.newContext({viewport:{width:1280,height:720},
      reducedMotion:reduced?'reduce':'no-preference', userAgent:'Mozilla/5.0 (Linux; Android 9; AFTKA) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 Chrome/120.0.6099.230 Safari/537.36'});
    try {
      const page = await context.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route(site+'/race-scenery-fixture',route=>route.fulfill({contentType:'text/html',
         body:'<html><body style="margin:0"><div id="stage" style="width:100vw;height:100vh"></div></body></html>'}));
      await page.addInitScript(()=>{
        window.raceStats = {calls:0,triangles:0,largeInstances:0};
        for (const proto of [WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype])
          for (const method of ['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced']) {
            const original=proto[method]; if (!original) continue;
            proto[method]=function(...args) {
              if (this.canvas?.classList?.contains('race-3d-canvas')) {
                const indexed=method.startsWith('drawElements');
                const count=indexed?args[1]:args[2];
                const instances=method.endsWith('Instanced')?args[indexed?4:3]:1;
                window.raceStats.calls++;
                if (args[0]===this.TRIANGLES) window.raceStats.triangles+=count*instances/3;
                if (instances>500) window.raceStats.largeInstances+=instances;
              }
              return original.apply(this,args);
            };
          }
      });
      await page.goto(site+'/race-scenery-fixture');
      await page.evaluate(async reduce=>{
        const {mountRace3D}=await import('/race-3d.js');
        window.track=mountRace3D({key:'scenery-budget',course:'long',track:'neon',reducedMotion:reduce});
        window.track.attach(document.querySelector('#stage'));
        window.racers=Array.from({length:12},(_, i)=>({id:'r'+i,marker:i+1,color:'#43dbdc',distance:20+i*3,speed:1}));
        window.track.update(window.racers,100,0,reduce,1);
      },reduced);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(300);
      const stats=await page.evaluate(reduce=>{
        window.raceStats={calls:0,triangles:0,largeInstances:0};
        const rendered=window.track.update(window.racers,100,0,reduce,2000);
        const canvas=document.querySelector('.race-3d-canvas');
        return {...window.raceStats,rendered,width:canvas.width,height:canvas.height};
      },reduced);
      console.log(JSON.stringify({reduced,...stats}));
      assert.equal(stats.rendered,true); assert.ok(stats.calls>0&&stats.triangles>0);
      assert.ok(stats.width>=600&&stats.height>=300);
      if (!process.env.BASELINE) assert.equal(stats.largeInstances,0,'the decorative crowd no longer draws thousands of instances');
      assert.deepEqual(errors,[]);
      await page.evaluate(()=>window.track.dispose());
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
