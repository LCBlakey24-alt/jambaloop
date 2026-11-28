// Board Race's New Question power must clear the phone draft even on the same
// turn. Late successful or rejected answers must not lock or alarm the new card.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright';

const server=spawn(process.execPath,['server.js'],{
  cwd:new URL('..',import.meta.url).pathname,
  env:{...process.env,PORT:'0',PUBLIC_URL:'',BOARD_START_POWERS:'3'},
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
  const {code,host}=await request('',undefined,{
    mode:'board',category:'mixed',count:12,seconds:0,autoReveal:false,
    format:'estimate',playStyle:'teams',teamCount:2,
  },201);
  const path='/'+code;
  const ada=await request(path+'/join',undefined,{name:'Ada'},201);
  const bo=await request(path+'/join',undefined,{name:'Bo'},201);
  const state=key=>request(path,key??host);
  const lobby=await state();
  await request(path+'/advance',host,{game:lobby.game,index:lobby.index,phase:lobby.phase,lobbyVersion:lobby.lobbyVersion},204);
  const ready=await state();
  await request(path+'/roll',host,{game:ready.game,index:ready.index},204);

  browser=await chromium.launch({headless:true,
    executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
    args:['--no-sandbox','--disable-dev-shm-usage'],
  });
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await context.addInitScript(room=>sessionStorage.setItem('quizmas-session',JSON.stringify(room)),{code,key:ada.key,host:false});
  const phone=await context.newPage();
  const errors=[];
  phone.on('pageerror',error=>errors.push(error.message));
  await phone.goto(site,{waitUntil:'domcontentloaded'});
  const endpoint='**/api/rooms/'+code+'/answer';
  const answerResponse=version=>phone.waitForResponse(response=>response.request().method()==='POST'
    &&response.url().endsWith(path+'/answer')&&response.request().postDataJSON().questionVersion===version);

  // First delay a real successful response; then delay a request until the
  // server can reject it. Both use actual envelopes captured from the phone.
  for(const [version,accepted] of [[0,true],[2,false]]){
    if(version){
      const previous=await state();
      await request(path+'/board-power',bo.key,{game:previous.game,power:'skip'},204);
    }
    const panel=phone.locator('.question-panel[data-question-version="'+version+'"]');
    await panel.waitFor({timeout:20000});
    const value=987654+version;
    const [draftResponse]=await Promise.all([
      phone.waitForResponse(response=>response.request().method()==='POST'&&response.url().endsWith(path+'/draft')),
      panel.locator('[data-number]').fill(String(value)),
    ]);
    assert.equal(draftResponse.status(),204);
    assert.equal(draftResponse.request().postDataJSON().questionVersion,version,'Live wheel updates carry the displayed version');
    assert.equal((await state()).liveGuesses.rows[0].value,value);
    let release;
    let record;
    let releaseNew;
    let recordNew;
    const blocked=new Promise(resolve=>{release=resolve;});
    const captured=new Promise(resolve=>{record=resolve;});
    const newBlocked=new Promise(resolve=>{releaseNew=resolve;});
    const newCaptured=new Promise(resolve=>{recordNew=resolve;});
    await phone.route(endpoint,async route=>{
      const body=route.request().postDataJSON();
      if(body.questionVersion===version+1){
        recordNew(body);
        await newBlocked;
        return route.continue();
      }
      const response=accepted?await route.fetch():undefined;
      record({body,status:response?.status()});
      await blocked;
      if(response)await route.fulfill({response});
      else await route.continue();
    });
    try{
      await panel.locator('[data-action="submit-special"]').click();
      const old=await captured;
      assert.equal(old.body.questionVersion,version);
      assert.equal(old.body.option,value);
      if(accepted)assert.equal(old.status,204,'The delayed success was really accepted for the old question');
      const before=await state();
      await request(path+'/board-power',bo.key,{game:before.game,power:'skip'},204);
      const replacement=await state();
      assert.equal(replacement.game,old.body.game);
      assert.equal(replacement.index,old.body.index);
      assert.equal(replacement.questionVersion,version+1);
      const fresh=phone.locator('.question-panel[data-question-version="'+(version+1)+'"]');
      await fresh.waitFor();
      assert.equal(await fresh.locator('[data-number]').inputValue(),'0','The new card starts with a fresh estimate draft');
      const newValue=123+version;
      await fresh.locator('[data-number]').fill(String(newValue));
      await fresh.locator('[data-action="submit-special"]').click();
      const newer=await Promise.race([newCaptured,phone.waitForTimeout(2500).then(()=>{throw new Error('The replacement tap was blocked by the old pending answer');})]);
      assert.equal(newer.option,newValue,'The replacement can be answered before the old response arrives');
      assert.equal(newer.questionVersion,version+1);
      const delivered=answerResponse(version);
      release();
      const response=await delivered;
      assert.equal(response.status(),accepted?204:409);
      await response.finished();
      // Allow the fetch continuation and its render to settle before inspecting
      // whether the old response has changed the replacement's UI.
      await phone.waitForTimeout(100);
      assert.equal(await fresh.locator('[data-feedback="sending"]').isVisible(),true,'An old response cannot clear the newer pending answer');
      assert.equal(await fresh.locator('[data-action="submit-special"]').count(),0,'The newer pending answer stays locked against duplicate taps');
      assert.equal(await phone.locator('#game-error').textContent(),'','A late rejection cannot alarm the replacement');
      assert.equal((await state(ada.key)).selection,undefined);
      const newDelivered=answerResponse(version+1);
      releaseNew();
      assert.equal((await newDelivered).status(),204,'The replacement answer works normally');
      assert.equal((await state(ada.key)).selection,newValue);
    }finally{
      release();
      releaseNew();
      await phone.unroute(endpoint);
    }
  }
  assert.deepEqual(errors,[],'No browser runtime errors');
  console.log('PASS: Board Race replacement resets the phone draft, ignores late success/error responses, and accepts the new answer');
}finally{
  await browser?.close();
  server.kill();
}
