import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {estimates} from '../extra-questions.js';
import {soCloseBank,soCloseAudit,soCloseSourceFor} from '../so-close-bank.js';
import {makeSoCloseQuestions,questionCategories} from '../questions.js';
import {modes,minimumPlayers} from '../public/game-config.js';
import {queuedSettings} from '../public/game-night.js';
import {revealPlan,revealFrame,stageFrame} from '../public/so-close-reveal.js';
import {soCloseRevealView,soCloseView,guessRows} from '../public/so-close-view.js';
import {soClosePoints} from '../so-close-scoring.js';
import {lobbyView} from '../public/game-views.js';

test('So Close picker handles bounds and hides actual number while guessing',()=>{
  assert.ok(modes.some(([id])=>id==='soclose'));
  assert.equal(minimumPlayers('soclose'),2);
  assert.equal(queuedSettings('soclose','club').format,'estimate');
  assert.equal(queuedSettings('soclose','club').difficulty,'standard');
  // No range while guessing: rows step by the chosen precision and stop at zero.
  assert.deepEqual(guessRows(0),[2,1,0,null,null]);
  assert.deepEqual(guessRows(10,10),[30,20,10,0,null]);
  assert.deepEqual(guessRows(1500,1000),[3500,2500,1500,500,null]);
  const question={min:0,max:1000,unit:'metres',correct:917};
  const phone=soCloseView(question,{draft:500},String);
  assert.match(phone,/data-so-close-rows/);
  assert.match(phone,/data-number/);
  assert.match(phone,/data-precision="1000"/,'step-size chips');
  assert.doesNotMatch(phone,/data-range/);
  assert.doesNotMatch(phone,/917/);
  const tv=soCloseView({unit:'metres',correct:917},{host:true},String);
  assert.doesNotMatch(tv,/917|1,000|RANGE</);
  assert.match(tv,/Answer in metres/);
  const locked=soCloseView(question,{selection:500},String);
  assert.match(locked,/GUESS LOCKED/);
  assert.doesNotMatch(locked,/submit-special/);
});

test('So Close server keeps guesses private and awards exact and tied closest points',async t=>{
  const server=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0',PUBLIC_URL:''},stdio:['ignore','pipe','inherit']});
  t.after(()=>server.kill());
  const [output]=await once(server.stdout,'data');
  const origin=String(output).match(/http:\/\/localhost:\d+/)[0];
  async function request(path,key,body,status=200){
    const response=await fetch(origin+'/api/rooms'+path,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json',...(key?{'x-game-key':key}:{})},body:JSON.stringify(body)});
    const result=response.status===204?undefined:await response.json();
    assert.equal(response.status,status,JSON.stringify(result));
    return result;
  }
  const settings={mode:'soclose',category:'mixed',format:'estimate',count:5,seconds:0};
  await request('',undefined,{...settings,format:'choice'},400);
  await request('',undefined,{...settings,privateQuestions:true},400);
  const {code,host}=await request('',undefined,settings,201);
  const path='/'+code;
  const a=await request(path+'/join',undefined,{name:'A Player'},201);
  const b=await request(path+'/join',undefined,{name:'B Player'},201);
  const state=(key=host)=>request(path,key);
  async function advance(){
    const {game,index,phase}=await state();
    await request(path+'/advance',host,{game,index,phase},204);
  }
  await advance();
  const answerBank=new Map([...Object.values(estimates).flat().map(row=>[row[0],row[1]]),...soCloseBank.map(row=>[row.prompt,row.answer])]);
  for(let round=0;round<2;round++){
    const {question,game,index}=await state();
    assert.equal(question.type,'estimate');
    assert.equal(question.correct,undefined);
    const correct=answerBank.get(question.prompt);
    assert.ok(Number.isSafeInteger(correct));
    // The range stays on the server until the reveal; any whole number >= 0 is a fair guess.
    assert.equal(question.min,undefined);
    assert.equal(question.max,undefined);
    const nearby=correct+1;
    const optionA=round===0?correct:nearby;
    await request(path+'/answer',a.key,{game,index,option:-1},400);
    await request(path+'/answer',a.key,{game,index,option:1e13},400);
    await request(path+'/answer',a.key,{game,index,option:1.5},400);
    await request(path+'/answer',a.key,{game,index,option:optionA},204);
    await request(path+'/answer',a.key,{game,index,option:nearby},204);
    assert.equal((await state()).estimateGuesses,undefined);
    assert.equal((await state(b.key)).selection,undefined);
    assert.equal((await state(a.key)).selection,optionA);
    await request(path+'/answer',b.key,{game,index,option:nearby},204);
    const scoresBefore=(await state()).players.map(({id,score})=>({id,score}));
    await advance();
    // Guess stage: names and numbers only. No actual value, outcome, points,
    // distances or updated standings can leak through any client's state.
    const reveal=await state();
    assert.equal(reveal.estimateReveal.stage,'guesses');
    assert.equal(reveal.question.correct,undefined);
    assert.equal(reveal.question.source,undefined);
    assert.equal(reveal.question.min,undefined,'Authored answer bounds stay private through the guesses');
    assert.equal(reveal.question.max,undefined);
    assert.equal(reveal.closest,undefined);
    assert.equal(reveal.estimateGuesses.length,2);
    for(const row of reveal.estimateGuesses)assert.deepEqual(Object.keys(row).sort(),['guess','id','name']);
    assert.deepEqual(reveal.players.map(({id,score})=>({id,score})),scoresBefore);
    const phoneA=await state(a.key);
    assert.equal(phoneA.answerCorrect,undefined);
    assert.equal(phoneA.earned,undefined);
    assert.equal(phoneA.question.correct,undefined);
    assert.equal(phoneA.question.min,undefined);
    assert.equal(phoneA.question.max,undefined);
    assert.equal(phoneA.player.score,scoresBefore.find(row=>row.id===phoneA.player.id).score);
    assert.equal(phoneA.selection,optionA);
    assert.equal((await state(b.key)).estimateGuesses,undefined);
    assert.deepEqual((await state(b.key)).estimateReveal,reveal.estimateReveal);
    assert.equal(reveal.estimateReveal.count,2);
    assert.equal(reveal.estimateReveal.before,undefined);
    await request(path+'/estimate-reveal-skip',b.key,{game,index},403);
    await request(path+'/estimate-reveal-skip',host,{game,index:index+1},409);
    if(round===0)await request(path+'/estimate-reveal-skip',host,{game,index},204);
    else{
      // A premature Next completes the reveal rather than skipping past it.
      await advance();
      assert.equal((await state()).index,index);
      assert.equal((await state()).phase,'reveal');
    }
    const results=await state();
    assert.equal((await state(b.key)).estimateReveal.skipped,true);
    assert.equal(results.estimateReveal.stage,'results');
    assert.equal(results.question.correct,correct);
    assert.deepEqual(results.estimateGuesses.map(row=>row.points),round===0?[200,75]:[100,100]);
    assert.equal((await state(a.key)).earned,round===0?200:100);
    assert.equal((await state(a.key)).answerCorrect,true);
    // Second place scores without counting as winning the round.
    assert.equal((await state(b.key)).earned,round===0?75:100);
    assert.equal((await state(b.key)).answerCorrect,round===1);
    assert.deepEqual(results.players.map(row=>row.score).sort((x,y)=>x-y),round===0?[75,200]:[175,300]);
    await advance();
  }
});

test('So Close server releases the actual answer and results on schedule',{timeout:20000},async t=>{
  const server=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0',PUBLIC_URL:''},stdio:['ignore','pipe','inherit']});
  t.after(()=>server.kill());
  const [output]=await once(server.stdout,'data');
  const origin=String(output).match(/http:\/\/localhost:\d+/)[0];
  const call=async(path,key,body)=>{
    const response=await fetch(origin+'/api/rooms'+path,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json',...(key?{'x-game-key':key}:{})},body:JSON.stringify(body)});
    return response.status===204?undefined:response.json();
  };
  const {code,host}=await call('',undefined,{mode:'soclose',category:'mixed',format:'estimate',count:5,seconds:0});
  const a=await call('/'+code+'/join',undefined,{name:'Ada'});
  await call('/'+code+'/join',undefined,{name:'Bo'});
  const next=async()=>{const {game,index,phase}=await call('/'+code,host);await call('/'+code+'/advance',host,{game,index,phase});};
  await next();
  const {game,index,question}=await call('/'+code,host);
  await call('/'+code+'/answer',a.key,{game,index,option:0});
  await next();
  const {estimateReveal}=await call('/'+code,host);
  assert.equal(estimateReveal.version,2,'New rounds use the individual reveal plan');
  const plan=revealPlan(estimateReveal);
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,Math.max(0,estimateReveal.starts+ms-Date.now())));
  await wait(plan.duration-plan.actual+150);
  const answerStage=await call('/'+code,a.key);
  assert.equal(answerStage.estimateReveal.stage,'answer');
  assert.ok(Number.isFinite(answerStage.question.correct));
  assert.equal(answerStage.answerCorrect,undefined);
  assert.equal(answerStage.earned,undefined);
  await wait(plan.duration+150);
  const resultStage=await call('/'+code,a.key);
  assert.equal(resultStage.estimateReveal.stage,'results');
  assert.equal(resultStage.answerCorrect,true);
});

test('reveal shows each guess before answer and winner, and groups large rooms',()=>{
  const reveal={starts:10000,count:2,skipped:false};
  assert.deepEqual(revealFrame(reveal,10000),{kind:'opening',shown:0});
  assert.deepEqual(revealFrame(reveal,11000),{kind:'guesses',shown:1,from:0});
  assert.deepEqual(revealFrame(reveal,11900),{kind:'guesses',shown:2,from:1});
  assert.equal(revealFrame(reveal,12800).kind,'suspense');
  assert.equal(revealFrame(reveal,14600).kind,'actual');
  assert.equal(revealFrame(reveal,16300).kind,'winner');
  assert.equal(revealFrame({...reveal,skipped:true},10000).kind,'winner');
  assert.ok(revealPlan(300).groups<=10);
  assert.ok(revealPlan(300).duration<=14000);
  assert.equal(revealFrame({...reveal,count:0},11000).kind,'suspense');
  const state={estimateReveal:reveal,question:{correct:917,min:0,max:1000,unit:'metres'},estimateGuesses:[
    {id:'a',name:'Winner',guess:920,won:true,points:100,distance:3},
    {id:'b',name:'Other',guess:800,won:false,points:0,distance:117}
  ]};
  const guess=soCloseRevealView(state,{kind:'guesses',from:0,shown:1},true,String);
  assert.match(guess,/Other/);
  assert.doesNotMatch(guess,/917|Winner|100 pts/);
  const actual=soCloseRevealView(state,{kind:'actual',shown:2},true,String);
  assert.match(actual,/917/);
  assert.doesNotMatch(actual,/wins the round|share the win|100 pts|data-nearest=/,'Public player names are allowed; outcomes and points remain hidden');
  const finish=soCloseRevealView(state,{kind:'winner',shown:2},true,String);
  assert.match(finish,/Winner wins the round/);
  assert.match(finish,/Other/);
  const phone=soCloseRevealView({...state,selection:920,answerCorrect:true,earned:100},{kind:'suspense',shown:2},false,String);
  assert.doesNotMatch(phone,/917|100 pts|You win/);
});

test('clients hold the previous frame until the server releases that stage',()=>{
  const actual={kind:'actual',shown:3}, winner={kind:'winner',shown:3};
  assert.deepEqual(stageFrame(actual,{count:3,stage:'guesses'}),{kind:'suspense',shown:3});
  assert.deepEqual(stageFrame(winner,{count:3,stage:'guesses'}),{kind:'suspense',shown:3});
  assert.deepEqual(stageFrame(winner,{count:3,stage:'answer'}),{kind:'actual',shown:3});
  assert.deepEqual(stageFrame(winner,{count:3,stage:'results'}),winner);
  assert.deepEqual(stageFrame({kind:'guesses',shown:1,from:0},{count:3,stage:'guesses'}),{kind:'guesses',shown:1,from:0});
});

test('So Close measurement bank is structurally sound, sourced and preferred',()=>{
  assert.deepEqual(soCloseAudit(),[]);
  assert.ok(soCloseBank.length>=70,'At least seventy dedicated measurement prompts');
  for(const row of soCloseBank){
    assert.ok(questionCategories.includes(row.category),row.category);
    assert.equal(soCloseSourceFor(row.prompt),row.source);
    assert.equal(row.status,'sourced','Do not claim verification without a second check');
  }
  const prompts=new Set(soCloseBank.map(row=>row.prompt));
  const mixed=makeSoCloseQuestions('mixed',15,new Set());
  assert.equal(mixed.length,15);
  assert.equal(new Set(mixed.map(q=>q.prompt)).size,15,'No repeats in one match');
  assert.ok(mixed.every(q=>prompts.has(q.prompt)),'Mixed Bag uses the measurement bank');
  assert.ok(new Set(mixed.map(q=>q.category)).size>=8,'Mixed Bag spreads across subjects');
  for(const q of mixed)assert.ok(q.type==='estimate'&&q.min<q.correct&&q.correct<q.max);
  // Unseen prompts come first; a thin category tops up from the estimate bank without repeats.
  const seen=new Set(soCloseBank.filter(row=>row.category==='space').slice(0,3).map(row=>row.prompt));
  const space=makeSoCloseQuestions('space',5,seen);
  assert.ok(space.slice(0,2).every(q=>!seen.has(q.prompt)));
  const art=makeSoCloseQuestions('art',5,new Set());
  assert.equal(art.length,5);
  assert.equal(new Set(art.map(q=>q.prompt)).size,5);
  assert.ok(art.some(q=>prompts.has(q.prompt)));
});

test('estimate steps use the chosen precision and never go below zero', async () => {
  const {closestStep,setEstimatePrecision,precisionSteps,createDraft}=await import('../public/answer-controls.js');
  const question={type:'estimate'};
  assert.equal(createDraft(question),0,'no midpoint hint');
  assert.deepEqual(precisionSteps,[1,10,100,1000,10000,100000,1000000]);
  setEstimatePrecision(100);
  assert.equal(closestStep(question,50,2),250);
  assert.equal(closestStep(question,50,-1),0);
  assert.equal(setEstimatePrecision(7),100,'only listed step sizes');
  setEstimatePrecision(1);
  assert.equal(closestStep(question,41,1),42);
});

test('the ruler wheel: a ruler, the numbers beside it, and extra rows to scroll into view', async () => {
  const { rulerWheel, numberWheelRows } = await import('../public/answer-controls.js');
  const wheel = rulerWheel({ type: 'estimate', unit: 'metres' }, 50);
  assert.match(wheel, /class="ruler-wheel" data-ruler/);
  assert.match(wheel, /class="ruler-ticks" aria-hidden="true"/);
  assert.match(wheel, /data-so-close-rows aria-hidden="true"/);
  const rows = numberWheelRows({ type: 'estimate', unit: 'metres' }, 50).match(/<span class="so-close-number[^>]*>[^<]*<\/span>/g);
  assert.equal(rows.length, 9, 'four spare rows above and below the centre');
  assert.match(rows[4], /current">50 metres</, 'the centre row carries the unit');
  const longUnit = {type:'estimate',unit:'dot positions'};
  assert.match(numberWheelRows(longUnit, 0), /current">0<\/span>/, 'a long unit leaves the full number on the dial');
  assert.match(numberWheelRows(longUnit, 999_999_999_999), /current" style="--ruler-chars:15">999,999,999,999<\/span>/);
  assert.match(rows[0], />54</, 'larger numbers sit above');
  assert.match(numberWheelRows({ type: 'estimate' }, 0), /&nbsp;/, 'nothing below the floor');
  const css = readFileSync(new URL('../public/so-close.css', import.meta.url), 'utf8');
  assert.match(css, /\.ruler-wheel \{[^}]*mask-image: linear-gradient\(to bottom, transparent 0/, 'fades at the top and bottom');
  assert.match(css, /\.host-screen \.ruler-wheel \{ display: none; \}/, 'never on the TV');
});

test('So Close points: exact 200, then 100, 75, 50 and 25, with ties sharing a place',()=>{
  assert.deepEqual(soClosePoints([]),[]);
  assert.deepEqual(soClosePoints([7]),[100],'a lone guess is the closest');
  assert.deepEqual(soClosePoints([9,1,4,2,30]),[25,100,50,75,0],'in the order the guesses came, not by place');
  assert.deepEqual(soClosePoints([0,1,2,3,4]),[200,75,50,25,0],'an exact guess takes first place');
  assert.deepEqual(soClosePoints([0,0,5]),[200,200,50],'two exact guesses use up first and second');
  assert.deepEqual(soClosePoints([3,3,8,8,9]),[100,100,50,50,0],'above and below by the same amount is a tie');
  assert.deepEqual(soClosePoints([6,6,6,6,7]),[100,100,100,100,0]);
  assert.deepEqual(soClosePoints([1,2,2,2,3]),[100,75,75,75,0]);
});

test('So Close results name each phone’s place and show every scorer on the TV',()=>{
  const question={correct:100,unit:'metres'};
  const base={question,estimateReveal:{starts:0,count:3,skipped:true,stage:'results',version:2}};
  const phone=(selection,earned,answerCorrect=false)=>soCloseRevealView({...base,selection,earned,answerCorrect},{kind:'winner',shown:3},false,String);
  assert.match(phone(100,200,true),/Bang on! Exact answer!/);
  assert.match(phone(104,75),/Second closest![\s\S]*\+75 pts/);
  assert.match(phone(110,50),/Third closest!/);
  assert.match(phone(150,25),/Fourth closest!/);
  assert.match(phone(900,0),/Round complete[\s\S]*\+0 pts/);
  const rows=[['a','Ada',100,200],['b','Bo',104,75],['c','Cy',90,50]].map(([id,name,guess,points])=>({id,name,guess,points,distance:Math.abs(guess-100),won:points===200}));
  const tv=soCloseRevealView({...base,estimateGuesses:rows},{kind:'winner',shown:3},true,String);
  assert.match(tv,/Spot on · \+200 pts/);
  assert.match(tv,/4 metres away · \+75 pts/);
  assert.match(tv,/10 metres away · \+50 pts/);
  assert.doesNotMatch(tv,/\b0 metres away/);
});

test('the lobby states how So Close and Way Off are decided, not a flat points value',()=>{
  const lobby=mode=>lobbyView({mode,phase:'lobby',joinUrl:'http://127.0.0.1/?join=123456',code:'123456',players:[],teams:[],playerCount:3,seconds:20,total:5,types:['estimate'],format:'estimate',category:'mixed',
    scoring:{base:100,bonus:0,doubles:'none'},scoreInterval:1,phoneView:'answers',playStyle:'individual'},{host:true,page:'more',escape:String,icons:()=>'',modeName:String});
  assert.match(lobby('soclose'),/Closest four: 100, 75, 50, 25 · exact: 200/);
  assert.match(lobby('wayoff'),/avoiding the furthest guess/);
  for(const mode of ['soclose','wayoff']) assert.doesNotMatch(lobby(mode),/100 base pts/);
  assert.match(lobby('classic'),/100 base pts/);
});
