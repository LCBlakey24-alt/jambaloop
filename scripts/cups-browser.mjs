import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const site=process.env.SITE ?? 'http://127.0.0.1:32000';
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN ?? '/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
async function api(path,key,data,status=200){
  const r=await fetch(site+'/api/rooms'+path,{method:data===undefined?'GET':'POST',
    headers:{'content-type':'application/json',...(key&&{'x-game-key':key})},body:JSON.stringify(data)});
  const body=await r.text();assert.equal(r.status,status,body);return body?JSON.parse(body):null;
}
async function pageFor(session,size){
  const c=await browser.newContext({viewport:size,reducedMotion:'reduce'});
  await c.addInitScript(v=>sessionStorage.setItem('quizmas-session',JSON.stringify(v)),session);
  const p=await c.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(site);
  return p;
}
try{
  const a=await api('',null,{mode:'classic',category:'mixed',count:5,seconds:0},201);
  const path='/'+a.code;
  const key=await api(path+'/join',null,{name:'First guest'},201);
  const third=await api(path+'/join',null,{name:'Second guest'},201);
  await api(path+'/join',null,{name:'Third guest'},201);
  const host=await pageFor({code:a.code,key:a.host,host:true},{width:1280,height:720});
  const phone=await pageFor({code:a.code,key:key.key,host:false},{width:390,height:844});
  const guest=await pageFor({code:a.code,key:third.key,host:false},{width:390,height:844});
  await phone.getByRole('button',{name:'Settings',exact:true}).click();
  await phone.getByRole('button',{name:'Jambaloop Cups',exact:true}).click();
  await phone.getByRole('heading',{name:'Pick a tournament'}).waitFor();
  assert.equal(await phone.getByRole('button',{name:'Start Party Cup',exact:true}).isEnabled(),true);
  assert.equal(await phone.getByRole('button',{name:'Start Quickfire Cup',exact:true}).isEnabled(),true);
  assert.equal(await phone.getByRole('button',{name:'Start Estimation Cup',exact:true}).isEnabled(),true);
  for (const name of ['Variety Cup','Main Event Cup','Ultimate Cup']) assert.equal(await phone.getByRole('button',{name:'Start '+name,exact:true}).isEnabled(),true);
  await phone.getByLabel('Game 2',{exact:true}).selectOption('classic');
  await phone.getByRole('button',{name:'Start Custom Cup',exact:true}).click();
  await host.getByText('GAME 1 OF 2',{exact:true}).waitFor();
  await guest.getByText('GAME 1 OF 2',{exact:true}).waitFor();
  assert.equal(await guest.getByRole('button',{name:'Leave Cup',exact:true}).count(),0);
  async function finish(){
    for(let i=0;i<40;i++){
      const {game,phase,index,lobbyVersion}=await api(path,a.host);
      if(phase==='finished') return;
      await api(path+'/advance',a.host,{game,phase,index,lobbyVersion},204);
    }
    assert.fail('did not finish');
  }
  await finish();
  const next=host.getByRole('button',{name:'Load next Cup game'});
  await next.waitFor();
  await phone.reload();
  await phone.getByRole('button',{name:'Load next Cup game'}).waitFor();
  await next.focus();
  await host.keyboard.press('Enter');
  await guest.getByText('GAME 2 OF 2',{exact:true}).waitFor();
  await finish();
  await host.getByText('JOINT CUP WINNERS',{exact:true}).waitFor();
  await guest.getByText('JOINT CUP WINNERS',{exact:true}).waitFor();
  assert.equal(await host.locator('[data-cup-standings] li').filter({hasText:'6 ★'}).count(),3);
  assert.deepEqual(errors,[]);
  console.log('Cup browser smoke passed: phone captain setup, TV keyboard next, reload, final podium on both screens');
}finally{await browser.close()}
