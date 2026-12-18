// Local-only controller trial. Synthetic orientation and an audio graph with
// no mic input exercise opt-in, cancellation and cleanup without real devices.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[], unwanted=[];
await mkdir('browser-screenshots',{recursive:true});
try {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{
    if(r.method()!=='GET'||!r.url().startsWith(site+'/')||r.url().includes('/api/'))unwanted.push(r.method()+' '+r.resourceType());
  });
  page.setDefaultTimeout(6000);
  // Freeze the page clock between actions. Taking a screenshot on a busy
  // runner must never consume the short scoring window.
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'));
  await page.addInitScript(()=>{
    window.inputs={audio:0,tilt:0,buzz:0};
    navigator.vibrate=()=>{inputs.buzz++;return true;};
    DeviceOrientationEvent.requestPermission=async()=>{inputs.tilt++;return window.deny?'denied':'granted';};
    navigator.mediaDevices.getUserMedia=async()=>{
      inputs.audio++;
      if(window.deny)throw new Error('denied');
      const stream=new AudioContext().createMediaStreamDestination().stream;
      window.track=stream.getAudioTracks()[0];
      if(window.defer)await new Promise(resolve=>window.accept=resolve);
      return stream;
    };
  });
  await page.goto(site+'/motion-lab/');
  await page.locator('#seats').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  const shot=name=>page.screenshot({path:'browser-screenshots/motion-'+name+'.png'});
  const tap=selector=>page.locator(selector).tap();
  const pick=id=>tap('[data-pick="'+id+'"]');
  const finish=async()=>{await page.clock.fastForward(15500);await page.locator('canvas').waitFor({state:'detached'});};
  const check=async label=>{
    const out=await page.evaluate(()=>{
      const d=document.scrollingElement;
      const problems=[...document.querySelectorAll('button,a,select,canvas')].filter(el=>{
        const b=el.getBoundingClientRect();
        return b.height && (b.height<44||b.width<44||b.bottom>innerHeight+1||b.top<0||b.left<0||b.right>innerWidth+1||el.scrollWidth>el.clientWidth+1);
      }).map(el=>el.textContent||el.tagName);
      return [d.scrollWidth-innerWidth,d.scrollHeight-innerHeight,problems];
    });
    assert.deepEqual(out,[0,0,[]],label+' '+JSON.stringify(out));
  };
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
  for(const [width,height] of [[390,844],[320,568],[568,320],[844,390],[1024,768]]){
    await page.setViewportSize({width,height});
    await page.clock.runFor(40);
    const tag=width+'x'+height;
    await check(tag+' menu');
    if(width===390||width===568)await shot('home-'+tag);
    const ids=await page.locator('[data-pick]').evaluateAll(list=>list.map(x=>x.dataset.pick));
    assert.equal(ids.length,6);
    for(const id of ids){
      await pick(id);
      await check(tag+' '+id+' instructions');
      await tap('#tap');
      await page.clock.runFor(90);
      await check(tag+' '+id+' play');
      if(id==='steady'&&width===390){
        // Pointerdown on the second button precedes blur on the first.
        for(const side of [-1,1]){
          const paddle=page.locator('[data-dir="'+side+'"]');
          await paddle.hover();
          await page.mouse.down();
          await page.clock.runFor(40);
          assert.equal(await paddle.getAttribute('aria-pressed'),'true','hold side '+side);
          await page.mouse.up();
          await page.clock.runFor(40);
          assert.equal(await paddle.getAttribute('aria-pressed'),'false');
        }
      }
      const action=['shake','sound'].includes(id)?'[data-hit]':'[data-dir="1"]';
      if(action==='[data-hit]'){
        await page.clock.fastForward(780);
        assert.equal(await page.locator(action).textContent(),'Tap now');
        if(width===390)await shot(id+'-cue-'+tag);
      }
      await tap(action);
      if(id==='dodge')await tap('[data-hit]');
      await page.clock.runFor(45);
      if(action==='[data-hit]')assert.equal(await page.locator('#value').textContent(),'1 pt');
      if(width===390||width===568&&id==='dodge'){
        await page.clock.runFor(360);
        await shot(id+'-'+tag);
      }
      await finish();
      await check(tag+' '+id+' results');
      assert.equal(await page.locator('.win').count(),1);
      await tap('.back');
    }
  }
  assert.deepEqual(await page.evaluate(()=>inputs),{audio:0,tilt:0,buzz:0});
  await page.setViewportSize({width:320,height:568});
  await tap('#buzz');
  assert.equal(await page.evaluate(()=>inputs.buzz),1);
  await tap('#buzz');
  await page.selectOption('#seats','6');
  await pick('shake');
  for(let i=1;i<=6;i++){
    assert.match(await page.locator('.choice small').innerText(),new RegExp('player '+i+' of 6','i'));
    await tap('#tap');
    await finish();
  }
  await check('six people');
  assert.equal(await page.locator('.win').count(),6);
  await tap('#again');
  assert.match(await page.locator('.choice small').innerText(),/player 1 of 6/i);
  await tap('.back');
  await page.selectOption('#seats','1');
  await pick('turbo');
  await page.evaluate(()=>window.deny=true);
  await tap('#enable');
  assert.match(await page.locator('.note').innerText(),/buttons/);
  await page.evaluate(()=>window.deny=false);
  await tap('#enable');
  const tilt=gamma=>page.evaluate(gamma=>dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:0,gamma})),gamma);
  await tilt(4);await tilt(24);
  await page.clock.runFor(40);
  assert.equal(await page.locator('[data-dir="1"]').getAttribute('aria-pressed'),'true');
  await tap('[data-dir="-1"]');
  await tilt(-18);await tilt(24);await page.clock.runFor(40);
  assert.equal(await page.locator('[data-dir="-1"]').getAttribute('aria-pressed'),'true');
  await tap('.back');await tap('.back');
  await pick('sound');
  await page.evaluate(()=>window.deny=true);
  await tap('#enable');
  await page.getByText(/No sensor input/).waitFor();
  await page.evaluate(()=>window.deny=false);
  const trackState=()=>page.evaluate(()=>window.track.readyState);
  for(const reason of ['stop','finish','hide','late']){
    await page.evaluate(late=>window.defer=late,reason==='late');
    await tap('#enable');
    if(reason==='late'){
      await tap('#tap');
      await page.evaluate(()=>window.accept());
      await tap('.back');
    }else{
      await page.locator('canvas').waitFor();
      assert.equal(await trackState(),'live');
      if(reason==='stop')await tap('.back');
      if(reason==='finish'){await finish();await tap('#again');}
      if(reason==='hide')await page.evaluate(()=>{
        Object.defineProperty(document,'hidden',{configurable:true,value:true});
        document.dispatchEvent(new Event('visibilitychange'));
        delete document.hidden;
      });
    }
    assert.equal(await trackState(),'ended',reason);
  }
  assert.deepEqual(unwanted,[]);
  assert.deepEqual(errors,[]);
  console.log('PASS: six trials × five layouts, six-way tie, replay, opt-in, denial, tilt takeover, four mic exits and no room requests');
} finally { await browser.close(); }
