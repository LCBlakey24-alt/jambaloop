// Exercise both ways of steering a real race. Only the phone orientation sensor
// is simulated. Tapping symbols against the clock has separate browser checks.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({
  headless:true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage','--disable-webgl'],
});
const errors = [];
const request = async (route, key, data, expected) => {
  const response = await fetch(site+'/api/rooms'+route,{
    method:data?'POST':'GET',
    headers:{'content-type':'application/json',...(key?{'x-game-key':key}:{})},
    body:JSON.stringify(data),
  });
  assert.equal(response.status,expected??200);
  if(response.status===200||response.status===201)return response.json();
};

async function play(raceDifficulty){
  const {code, host} = await request('', null, {mode:'quizrace', category:'mixed', format:'choice', count:5,
    seconds:0, raceLength:'long', raceDifficulty, raceQuestionSeconds:0},201);
  const base = '/'+code;
  const driver = await request(base+'/join', null, {name:'Mae'},201);
  const other = await request(base+'/join', null, {name:'Kit'},201);
  const presence = new AbortController();
  const phone = await browser.newContext({isMobile:true,hasTouch:true,reducedMotion:'reduce',viewport:{width:390,height:844}});
  try {
    const stream = await fetch(site+'/api/rooms'+base+'/live',{headers:{'x-game-key':other.key},signal:presence.signal});
    assert.equal(stream.status,200);
    await phone.addInitScript(({code,key})=>{
      sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false}));
      window.permissionCalls=0;
      window.allowSensor=true;
      Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:class extends Event {
        static async requestPermission(){window.permissionCalls++;return window.allowSensor?'granted':'denied';}
        constructor(value){super('deviceorientation');this.gamma=value;this.beta=value;}
      }});
    },{code,key:driver.key});
    const page = await phone.newPage();
    page.on('pageerror', error=>errors.push(error.message));
    const commands=[];
    page.on('request',req=>{if(req.url().endsWith('/race-steer'))commands.push(req.postDataJSON());});
    await page.goto(site,{waitUntil:'domcontentloaded'});
    await page.locator('.game.player-only').waitFor();
    const {game,phase,index,lobbyVersion}=await request(base,host);
    await request(base+'/advance',host,{game,phase,index,lobbyVersion},204);
    const tilt=page.locator('[data-motion="tilt"]');
    await tilt.waitFor();
    await page.waitForFunction(()=>!!document.querySelector('[data-motion="tilt"]')?.onclick);
    await request(base+'/race-steer',host,{game,raceRound:0,steer:-1},403);
    await request(base+'/race-steer',driver.key,{game,raceRound:5,steer:1},409);
    const command=async direction=>{
      await page.waitForFunction(d=>
        Number(document.querySelector('[data-steer][aria-pressed="true"]')?.dataset.steer??0)===d,direction,{timeout:8000});
      const {race} = await request(base,host);
      assert.equal(race.own, undefined);
      assert.equal(race.racers.find(r=>r.name==='Mae').steer??0,direction);
      assert.equal(race.racers.find(r=>r.name==='Kit').steer,undefined);
    };
    const lean=async value=>page.evaluate(v=>window.dispatchEvent(new DeviceOrientationEvent(v)),value);
    await lean(30);
    assert.equal(await page.evaluate(()=>window.permissionCalls),0);
    assert.equal(commands.length,0);
    await tilt.tap();
    await lean(10); // neutral is the user's grip
    await page.waitForFunction(()=>document.querySelector('[data-motion="tilt"]').textContent.includes('✓'));
    await lean(28);
    await command(1);
    await lean(-9);
    await command(-1);
    await lean(11);
    await command(0);
    await tilt.tap();
    assert.equal(await tilt.getAttribute('aria-pressed'),'false');
    await page.evaluate(()=>window.allowSensor=false);
    await tilt.tap();
    await page.waitForFunction(()=>document.querySelector('[data-motion="tilt"]')?.getAttribute('aria-pressed')==='false');
    await lean(90);
    assert.equal(await page.evaluate(()=>window.permissionCalls),2);
    const right = page.locator('[data-steer="1"]');
    await right.tap();
    await command(1);
    await right.tap();
    await command(0);
    assert.ok(commands.every(body=>Object.keys(body).sort().join(',')==='game,raceRound,steer'));
    const {race}=await request(base,driver.key);
    assert.equal(race.own.correct+race.own.wrong+race.own.passed,0);
    for (const [width,height] of [[390,844],[320,568],[844,390],[568,320]]) {
      await page.setViewportSize({width,height});
      await page.waitForTimeout(400);
      await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height]);
      const sizes=await page.locator('.race-steering button').evaluateAll(buttons=>buttons.map(b=>{
        const {left,top,width,height,bottom,right}=b.getBoundingClientRect();
        return [Math.round(width),Math.round(height),left>=0&&top>=0&&bottom<=innerHeight+1&&right<=innerWidth+1&&b.contains(document.elementFromPoint(left+width/2,top+height/2))];
      }));
      assert.equal(sizes.length,3);
      assert.ok(sizes.every(([w,h,visible])=>w>=44&&h>=44&&visible),raceDifficulty+' '+width+'x'+height+' '+JSON.stringify(sizes));
      {
        const tiles=page.locator('.race-symbol-tile');
        await tiles.first().waitFor();
        const usable=await tiles.evaluateAll(nodes=>nodes.every(node=>{
          const {left,top,width,height,bottom,right}=node.getBoundingClientRect();
          return width>=44&&height>=44&&left>=0&&top>=0&&bottom<=innerHeight+1&&right<=innerWidth+1;
        }));
        assert.ok(usable,'Check symbol hit areas at '+width+'x'+height);
      }
      await page.screenshot({path:'browser-screenshots/race-steer-'+raceDifficulty+'-'+width+'.png',mask:[page.locator('.game-top')],maskColor:'#12142a'});
    }
    console.log('PASS: '+raceDifficulty+' steering, opt-in, tilt calibration, refusal, tap and small screens');
  } finally {
    presence.abort();
    await phone.close();
  }
}
try{
  await mkdir('browser-screenshots',{recursive:true});
  for(const raceDifficulty of ['medium','expert'])await play(raceDifficulty);
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
