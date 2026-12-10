import assert from 'node:assert/strict';
import {test} from 'node:test';
import {makeQuestions} from '../questions.js';
import {triviaFactId} from '../related-trivia-facts.js';
import {readQuestionHistory, rememberQuestion, questionHistoryLimit} from '../public/question-history.js';
import {createQuizRace, advanceQuizRace, submitRaceAnswer, publicRaceState} from '../quiz-race.js';
import {startCatchUp, advanceCatchUp, submitCatchUp, publicCatchUp} from '../catch-up.js';
import {decodeRoom, encodeRoom, openKept, sealingKey} from '../room-handover.js';
import {startServer, makeRoom, roomOn} from './fair-absent-helpers.js';

const secret = 'history-regression-seal-key-only-for-tests';
const catalogue = (category, format = 'choice', band = 'easy') =>
  makeQuestions(category, 10000, new Set(), format, false, 'standard', band)
    .sort((a, b) => triviaFactId(a.prompt).localeCompare(triviaFactId(b.prompt)));
const idsFor = rows => rows.map(row => triviaFactId(row.prompt));
const expectStatus = (response, status, label) => assert.equal(response.status, status, label);
async function makeHistoryRoom(server, settings, names, history) {
  // Each device sends the existing bounded format. Splitting across the group
  // lets this regression keep working as the catalogue grows beyond one phone.
  assert.ok(history.length <= questionHistoryLimit*(names.length+1),'Fixture fits the group history budget');
  const created=await server.call('',{body:{...settings,seenQuestions:history.slice(0,questionHistoryLimit)}});
  expectStatus(created,201,'Create history-seeded room');
  const {code,host}=created.body,keys=[];
  for(let i=0;i<names.length;i++) {
    const joined=await server.call('/'+code+'/join',{body:{name:names[i],
      seenQuestions:history.slice((i+1)*questionHistoryLimit,(i+2)*questionHistoryLimit)}});
    expectStatus(joined,201,'Join history-seeded room'); keys.push(joined.body.key);
  }
  return roomOn(server,{code,host,keys});
}
const publicQuestion = state => {
  assert.ok(state.question, 'An issued question is visible to its intended player');
  assert.equal(state.question.correct, undefined, 'Answer key stays private until reveal');
  assert.equal(state.question.source, undefined, 'Source stays private until reveal');
  return state.question;
};

test('an exhausted quiz refreshes only issued facts through a complete game, sealed restart and rematch', {timeout:60000}, async t => {
  const rows = catalogue('animals'), history = idsFor(rows);
  assert.ok(history.length > 10);
  const first = await startServer({ROOM_SEAL_KEY:secret});
  const streams = [];
  t.after(async () => { streams.forEach(stream => stream.close()); await first.stop(); });
  const g = await makeRoom(first, {mode:'classic', category:'animals', format:'choice', questionDifficulty:'easy',
    count:5, seconds:0, autoReveal:false, phoneView:'full', seenQuestions:history}, ['History A', 'History B', 'History C']);
  streams.push(...[g.host, ...g.keys].map(key => g.live(key)));
  assert.deepEqual(await Promise.all(streams.map(stream => stream.ready)), [200,200,200,200]);
  const before = await g.state();
  assert.equal(before.question, undefined, 'Building a lobby does not publish its queued questions');
  const sealedLobby = await g.post('/keep',g.host,undefined); expectStatus(sealedLobby,200,'Host keeps lobby');
  assert.deepEqual([...openKept(sealingKey(secret),sealedLobby.body.room,sealedLobby.body.faces).room.seen],history,
    'Preparing the quiz must not mark its unissued deck as recently played');
  expectStatus(await g.press(),204,'Start quiz');
  const played = [];
  for (let index=0; index<5; index++) {
    const tv = await g.state(), question = publicQuestion(tv);
    assert.equal(tv.phase,'question'); assert.equal(tv.index,index);
    assert.equal(question.historyId,history[index],'The oldest eligible fact is issued next');
    assert.ok(question.difficulty >= 1 && question.difficulty <= 2,'Exhaustion never raises the selected difficulty');
    played.push(question.historyId);
    for (const key of g.keys) {
      const phone = await g.state(key); assert.equal(publicQuestion(phone).historyId,question.historyId);
      expectStatus(await g.answer(key,0,phone),204,'Phone locks an answer');
    }
    expectStatus(await g.press(),204,'Reveal answered question');
    assert.equal((await g.state()).phase,'reveal');
    expectStatus(await g.press(),204,'Next question or final results');
  }
  const finished = await g.state(); assert.equal(finished.phase,'finished');
  const keep = await g.post('/keep',g.host,undefined); expectStatus(keep,200,'Host keeps finished game');
  const kept = openKept(sealingKey(secret),keep.body.room,keep.body.faces).room;
  assert.deepEqual([...kept.seen], [...history.slice(5),...played], 'Actual plays move to the newest end exactly once');
  expectStatus(await g.post('/keep',g.keys[0],undefined),404,'Phones cannot inspect sealed history');
  streams.forEach(stream => stream.close()); await first.stop();
  const next = await startServer({ROOM_SEAL_KEY:secret}); t.after(() => next.stop());
  expectStatus(await next.call('/restore',{key:g.host,body:keep.body}),201,'Restore the same game');
  const resumed = roomOn(next,g);
  assert.equal((await resumed.state()).phase,'finished');
  expectStatus(await resumed.post('/rematch',g.host,{game:finished.game,sameGame:true}),204,'Same-room rematch');
  expectStatus(await resumed.press(),204,'Start restored rematch');
  const rematch = await resumed.state();
  assert.equal(publicQuestion(rematch).historyId,history[5], 'A restored rematch continues with the next-oldest fact');
  assert.deepEqual(rematch.roster.map(player=>player.id).sort(),finished.roster.map(player=>player.id).sort(),'Original seats survive');
});

test('private Showdown chooses the oldest fact families across both formats before random player assignment', {timeout:60000}, async t => {
  const rows = catalogue('mixed','choice+boolean','hard'), history = idsFor(rows);
  assert.ok(history.length > 20);
  const server = await startServer(); t.after(() => server.stop());
  const g = await makeHistoryRoom(server,{mode:'showdown',category:'mixed',format:'choice',questionDifficulty:'hard',
    privateQuestions:true,phoneView:'full',count:5,seconds:0,autoReveal:false},
    ['Private A','Private B','Private C','Private D','Private E','Private F'],history);
  expectStatus(await g.press(),204,'Start private Showdown');
  for(let round=0;round<2;round++) {
    const tv=await g.state(), phones=await Promise.all(g.keys.map(key=>g.state(key)));
    assert.equal(tv.question,undefined,'The neutral TV never receives a private prompt');
    const dealt=phones.map(phone=>publicQuestion(phone));
    assert.deepEqual(dealt.map(q=>q.historyId).sort(),history.slice(round*6,round*6+6).sort(),
      'The eligible batch is chosen by fact recency, independently of random seat assignment');
    assert.equal(new Set(dealt.map(q=>q.historyId)).size,6,'Reviewed rewordings cannot occupy two private seats');
    assert.ok(dealt.every(q=>q.difficulty >= 5 && q.difficulty <= 6),'Private hard questions remain hard');
    for(let i=0;i<phones.length;i++) {
      for(let j=0;j<dealt.length;j++) if(i!==j)
        assert.equal(JSON.stringify(phones[i]).includes(dealt[j].prompt),false,'Other players cannot see this private question');
      assert.equal(JSON.stringify(tv).includes(dealt[i].prompt),false,'The neutral TV cannot see the question');
      expectStatus(await g.answer(g.keys[i],0,phones[i]),204,'Private answer is accepted');
    }
    expectStatus(await g.press(),204,'Reveal private results');
    expectStatus(await g.press(),204,'Next private round');
  }
});

test('Quiz Race tracks latest issuance order when a racer circles its finite pool, and serializes that order', () => {
  const pool=['A','B','C'].map(letter=>({type:'choice',category:'general',prompt:'History fixture '+letter,
    options:['One','Two','Three','Four'],correct:0,difficulty:1}));
  const race=createQuizRace([['a',{id:'a',name:'A'}],['b',{id:'b',name:'B'}]],pool,{length:'long',questionSeconds:0});
  advanceQuizRace(race,3100);
  assert.deepEqual([...race.issued],pool.slice(0,2).map(q=>q.prompt));
  for(const now of [5000,7000]) {
    const q=race.racers.get('b').question;
    assert.equal(submitRaceAnswer(race,'b',{questionId:q.id,pass:true},race.time).status,204);
    advanceQuizRace(race,now);
  }
  assert.deepEqual([...race.issued],[pool[1].prompt,pool[2].prompt,pool[0].prompt],
    'Reissued fact moves to the newest position for the next game');
  const encoded=encodeRoom({race});
  assert.deepEqual(encoded.skipped,[]);
  const restored=decodeRoom(encoded.data,encoded.images);
  assert.deepEqual([...restored.race.issued],[...race.issued]);
  assert.equal(publicRaceState(race,'host',true).own,undefined,'Host receives no private race question');
  assert.equal(publicRaceState(race,'b',false).own.question.correct,undefined,'Racer receives no answer key');
});

test('Catch Up consumes the oldest-first pool without reshuffling it and refreshes only displayed facts', t => {
  const rows=catalogue('animals'), history=idsFor(rows);
  const room={mode:'catchup',game:1,phase:'lobby',category:'animals',questionDifficulty:'easy',phaseTimers:{turn:0},
    includeChristmas:false,seen:new Set(history),players:new Map(),lastSeen:new Map(),liveConnections:new Map(),waiting:new Map(),host:'host',pausedAt:0,ends:0};
  for(let i=0;i<4;i++) {room.players.set('k'+i,{id:'p'+i,name:'Player '+i,score:0,wins:0});room.lastSeen.set('k'+i,Date.now());}
  t.after(()=>clearTimeout(room.deadline));
  startCatchUp(room,()=>{}); advanceCatchUp(room,()=>{});
  for(let i=0;i<3;i++) {
    assert.equal(triviaFactId(room.party.question.prompt),history[i],'Catch Up keeps eligible history ordering');
    assert.deepEqual([...room.seen],[...history.slice(i+1),...history.slice(0,i+1)],'Unused pool stays old');
    assert.equal(publicCatchUp(room,'host').question.correct,undefined);
    assert.equal(publicCatchUp(room,'host').question.historyId,history[i],'Catch Up provides the shared opaque history ID');
    const key=room.party.sides[0].keys[0];
    assert.deepEqual(submitCatchUp(room,key,{game:1,action:'answer',step:room.party.step,option:room.party.question.correct},()=>{}),[204]);
  }
});

test('Catch Up HTTP views remember only the public current question and reject a stale answer', {timeout:30000}, async t => {
  const rows=catalogue('mixed'), history=idsFor(rows);
  const server=await startServer(); t.after(()=>server.stop());
  const g=await makeHistoryRoom(server,{mode:'catchup',category:'mixed',format:'choice',questionDifficulty:'easy',
    count:1,seconds:0,phaseTimers:{turn:0}},['Chaser A','Chaser B','Chaser C','Chaser D'],history);
  expectStatus(await g.press(),204,'Start Catch Up');
  assert.equal((await g.state()).phase,'catch-ready');
  expectStatus(await g.press(),204,'Start first leg');
  const tv=await g.state(), phones=await Promise.all(g.keys.map(key=>g.state(key)));
  for(const view of [tv,...phones]) {
    assert.equal(view.party.question.historyId,history[0],'Only the public issued question supplies a history ID');
    assert.equal(view.party.question.correct,undefined);
    assert.equal(view.party.question.source,undefined);
    assert.equal(JSON.stringify(view).includes(history[1]),false,'The queued next history ID stays private');
    assert.equal(JSON.stringify(view).includes(rows[1].prompt),false,'The queued next prompt stays private');
  }
  const playerIndex=phones.findIndex(view=>view.party.canAnswer); assert.ok(playerIndex>=0);
  const old=phones[playerIndex], author=rows.find(row=>triviaFactId(row.prompt)===history[0]);
  const option=old.party.question.options.indexOf(author.options[author.correct]); assert.ok(option>=0);
  const answer={action:'answer',step:old.party.step,option};
  expectStatus(await g.party(g.keys[playerIndex],answer,old),204,'Active side answers the question');
  assert.equal((await g.state()).party.question.historyId,history[1],'The next public question follows recency order');
  expectStatus(await g.party(g.keys[playerIndex],answer,old),409,'A stale answer cannot consume the next fact');
});

test('saved browser history keeps replay recency through a fresh read and ignores repeated live updates', () => {
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const history=idsFor(catalogue('animals')).slice(0,8); let saved=JSON.stringify(history), writes=0;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>saved,setItem:(_key,value)=>{saved=value;writes++;}}});
  try {
    rememberQuestion(history[0]); rememberQuestion(history[0]);
    rememberQuestion(history[1]); rememberQuestion(history[1]);
    assert.deepEqual(JSON.parse(saved),[...history.slice(2),history[0],history[1]]);
    assert.deepEqual(readQuestionHistory(),JSON.parse(saved),'A separate visit reads the same canonical IDs and order');
    assert.equal(writes,2,'Presence/count updates do not churn history storage');
  } finally {
    if(descriptor) Object.defineProperty(globalThis,'localStorage',descriptor); else delete globalThis.localStorage;
  }
});
