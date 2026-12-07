import test from 'node:test';
import assert from 'node:assert/strict';
import { bloodmoonView } from '../public/bloodmoon-view.js';
import { bloodmoonBeat } from '../public/moment-calls.js';
import { publicPrompt } from '../public/public-prompt.js';
import { bloodmoonCalls } from '../public/duo-scripts.js';
import { createPromptReader } from '../public/prompt-reader.js';

test('Blood Moon TV rendering and narration ignore even a phone snapshot containing findings, secret votes and ciphers', t => {
  const privateFlag = 'PRIVATE-FOR-THIS-PLAYER';
  const you = {
    role: 'oracle', name: privateFlag, brief: privateFlag, team: 'village', alive: true, ready: true,
    pick: privateFlag, ballot: privateFlag, findings: [{ night:1, name:privateFlag, vampire:true }],
    mates: [{ id:privateFlag, name:privateFlag }], nightCipher: { prompt: privateFlag, options: [privateFlag], locked:true, correct:true },
  };
  const party = {
    type:'bloodmoon', night:1, seats:[{ id:'1', name:'Ada', alive:true }], counts:{ vampire:1, oracle:1, warden:1, villager:2 },
    aliveCount:5, expected:5, done:1, hiding:1, dawn:{ victim:null }, verdict:{ tally:[], banished:null },
    winner:'village', prompt:privateFlag, question:{ prompt:privateFlag, options:[privateFlag] }, you,
  };
  const cases = [['blood-roles','roles'],['blood-night','night'],['blood-dawn','safe'],['blood-day','day'],
    ['blood-vote','vote'],['blood-verdict','nobody'],['finished','village']];
  const heard = [], logged = [];
  const reader = createPromptReader({speak: (...args) => heard.push(args), stop() {}});
  for(const name of ['log','warn','error','info','debug']) t.mock.method(console,name,(...args)=>logged.push(args));
  for (const [phase,expected] of cases) {
    const snapshot = { game:1, index:0, mode:'bloodmoon', phase, party, question:{ prompt:privateFlag }, player:{id:privateFlag} };
    const html = bloodmoonView(snapshot,{ host:true, canControl:false, escape:String, icons:() => '' });
    assert.ok(!html.includes(privateFlag), phase+' host screen');
    const prompt = publicPrompt(snapshot);
    assert.equal(prompt, undefined, phase+' is never a public question');
    reader.update(prompt,{enabled:true});
    const kind = bloodmoonBeat({phase:'lobby'},snapshot);
    assert.equal(kind,expected);
    assert.ok(bloodmoonCalls[kind].every(([host,text])=>host==='vesper' && !text.includes(privateFlag)));
    assert.equal(bloodmoonBeat(snapshot,snapshot),undefined, 'cipher submissions within this phase create no cue');
  }
  assert.deepEqual(heard,[]);
  assert.deepEqual(logged,[]);
});

test('safe dawn and a vampire victory never claim a private night action or a numerical majority', () => {
  const lines = kind => bloodmoonCalls[kind].map(([,text])=>text).join(' ');
  assert.doesNotMatch(lines('safe'),/guard|oracle|voted|cipher/i);
  assert.doesNotMatch(lines('vampires'),/more of us|outnumber/i);
  const state = {mode:'bloodmoon',phase:'finished',party:{winner:'unrecognised result'}};
  assert.equal(bloodmoonBeat({phase:'blood-verdict'},state),undefined);
});
