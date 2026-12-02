// A browser with cookies and site data blocked throws when a page so much as reads window.localStorage or
// window.sessionStorage; a full or private-mode store throws on every write. Neither may stop Jambaloop:
// the phone must open, join from its home screen, answer a question and see the result, and the big
// screen must open its launcher. (Code sweep, 1 December 2026: app.js used to stop loading altogether.)
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright';

const server=spawn(process.execPath,['server.js'],{
  cwd:new URL('..',import.meta.url).pathname,
  env:{...process.env,PORT:'0',PUBLIC_URL:''},
  stdio:['ignore','pipe','inherit'],
});
let browser;
try {
  const [line]=await once(server.stdout,'data');
  const site=String(line).match(/http:\/\/localhost:\d+/)?.[0];
  assert.ok(site,'The fixture server provides its address');
  const request=async(path,key,body,status=200)=>{
    const response=await fetch(site+'/api/rooms'+path,{
      method:body===undefined?'GET':'POST',
      headers:{'content-type':'application/json',...(key?{'x-game-key':key}:{})},
      body:body===undefined?undefined:JSON.stringify(body),
    });
    assert.equal(response.status,status,await response.clone().text());
    return response.status===204?undefined:response.json();
  };
  browser=await chromium.launch({headless:true,
    executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
    args:['--no-sandbox','--disable-dev-shm-usage'],
  });
  // 'denied': reading either store throws (site data blocked). 'full': reads work, every write throws.
  const block=kind=>{
    const refuse=()=>{throw new DOMException('The operation is insecure.','SecurityError');};
    if(kind==='denied')for(const name of ['localStorage','sessionStorage'])Object.defineProperty(window,name,{get:refuse,configurable:true});
    else Storage.prototype.setItem=()=>{throw new DOMException('The quota has been exceeded.','QuotaExceededError');};
  };
  for(const kind of ['denied','full']){
    const errors=[];
    const watch=(page,label)=>{
      page.on('pageerror',error=>errors.push(label+': '+error.message));
      page.on('console',message=>{if(message.type()==='error')errors.push(label+' console: '+message.text());});
      return page;
    };
    const {code,host}=await request('',undefined,{mode:'classic',category:'mixed',count:1,seconds:0,
      customQuiz:{title:'One round',questions:[{type:'boolean',prompt:'A triangle has three sides.',correct:0}]}},201);
    const path='/'+code;

    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    await context.addInitScript(block,kind);
    const phone=watch(await context.newPage(),kind+' phone');
    await phone.goto(site,{waitUntil:'domcontentloaded'});
    await phone.locator('.phone-home #home-room-code').waitFor({timeout:15000});
    await phone.locator('.brand-intro').waitFor({state:'detached',timeout:8000});
    await phone.locator('#home-room-code').fill(code);
    await phone.locator('#home-player-name').fill('Ada');
    await phone.locator('#home-join-form [type="submit"]').tap();
    await phone.locator('.phone-lobby').waitFor({timeout:15000}).catch(async error=>{
      assert.fail(kind+': the phone did not reach the lobby. '+JSON.stringify(errors)+' '+(await phone.locator('body').innerText()).slice(0,300)+' '+error.message.split('\n')[0]);
    });
    const lobby=await request(path,host);
    assert.deepEqual(lobby.players.map(player=>player.name),['Ada'],kind+': the phone joined without browser storage');

    await request(path+'/advance',host,{game:lobby.game,index:lobby.index,phase:lobby.phase,lobbyVersion:lobby.lobbyVersion},204);
    await phone.locator('.answers button, [data-action="answer"]').first().waitFor({timeout:15000});
    await phone.locator('.answers button, [data-action="answer"]').first().tap();
    const answered=async()=>(await request(path,host)).answered;
    for(let tries=0;tries<50&&await answered()!==1;tries++)await phone.waitForTimeout(100);
    assert.equal(await answered(),1,kind+': the answer reached the room');
    const question=await request(path,host);
    await request(path+'/advance',host,{game:question.game,index:question.index,phase:question.phase},204);
    await phone.getByText(/Correct answer!|Round complete/).first().waitFor({timeout:15000});

    // Choosing a look writes a preference: a refused write must not stop the look changing.
    const big=await browser.newContext({viewport:{width:1280,height:720}});
    await big.addInitScript(block,kind);
    const tv=watch(await big.newPage(),kind+' big screen');
    await tv.goto(site,{waitUntil:'domcontentloaded'});
    await tv.locator('[data-home-shell]').waitFor({timeout:15000});
    await tv.waitForTimeout(600);
    assert.deepEqual(errors,[],kind+': no page errors with browser storage '+kind);
    await context.close();
    await big.close();
  }
  console.log('Blocked and full browser storage: the phone joins, answers and sees the result; the big screen opens.');
} finally {
  await browser?.close();
  server.kill();
}
