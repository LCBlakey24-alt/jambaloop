import test from 'node:test';
import {deepEqual, equal as eq} from 'node:assert/strict';
import {createRaceCalls, createRaceSound} from '../public/race-audio.js';
import {closingCall} from '../public/dash-lanes.js';

const racer = (power=null) => ({id:'driver',speed:1.3,power});
const race = (phase, options={}) => ({code:'ABC123',game:1,mode:'quizrace',phase,race:{racers:[racer(options.power)]}, ...options});
function mockAudio() {
  const parameter = () => ({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
  const buses = [], oscillators = [];
  const node = () => ({disconnected:false, connect(next){return next},disconnect(){this.disconnected=true}});
  return {state:'running',currentTime:1,destination:{},buses,oscillators,
    createGain(){const n={...node(),gain:parameter()};buses.push(n);return n;},
    createOscillator(){const n={...node(),frequency:parameter(),start(){this.started=true},stop(when){this.stopAt=when;this.stopped=true;}};oscillators.push(n);return n;}};
}
test('sound requires the TV context and an active race', () => {
  const audio=mockAudio(), sound=createRaceSound();
  sound.update(null,null,race('race'));
  sound.update(audio,null,race('race-countdown'));
  audio.state='suspended';
  sound.update(audio,null,race('race'));
  eq(audio.oscillators.length,0);
});
test('one engine, fresh boost rev only, pause and mute cut the bus', () => {
  const audio=mockAudio(), sound=createRaceSound();
  const live=race('race'), boosted=race('race',{power:'boost'});
  sound.update(audio,null,live);
  sound.update(audio,live,live);
  eq(audio.oscillators.length,1);
  sound.update(audio,live,boosted);
  sound.update(audio,boosted,boosted);
  eq(audio.oscillators.length,2);
  sound.update(audio,boosted,race('race',{pausedAt:1000}));
  eq(audio.buses[0].disconnected,true); eq(audio.oscillators[0].stopped,true);
  sound.update(audio,null,live); eq(audio.oscillators.length,3);
  sound.update(null,live,live); eq(audio.buses[3].disconnected,true);
});
test('finish cue plays once on the transition; replay does not start a motor', () => {
  const audio=mockAudio(), sound=createRaceSound();
  const live=race('race'), finish=race('finished',{raceReplay:{playing:true}});
  sound.update(audio,null,live);
  sound.update(audio,live,finish);
  sound.update(audio,finish,finish);
  eq(audio.oscillators.length,4);
  eq(audio.oscillators[0].stopped,true);
  sound.update(audio,finish,{mode:'classic',phase:'question'});
  eq(audio.buses[0].disconnected,true);
});

test('the TV calls the moments of a race: a new leader once clear, fire, the sprint, each racer home', () => {
  const call=createRaceCalls(), at=(racers,more={})=>({code:'ABC123',game:1,race:{length:100,racers,...more}});
  const run=(id,distance,more={})=>({id,distance,hits:0,...more});
  deepEqual(call(at([run('a',10),run('b',5)]),0),[],'joining a race already under way is silent');
  deepEqual(call(at([run('b',20),run('a',19.5)]),3),[],'side by side is not a new leader');
  deepEqual(call(at([run('b',22),run('a',20)]),4),['twist']);
  deepEqual(call(at([run('a',25),run('b',23)]),5),[],'the lead cannot change hands every second');
  deepEqual(call(at([run('b',30),run('a',27)]),8),['twist']);
  deepEqual(call(at([run('b',31,{fire:true,hits:5}),run('a',28)]),9),['points'],'a big moment stands in for the tap');
  deepEqual(call(at([run('b',32,{fire:true,hits:6}),run('a',28)]),10),['lock-in']);
  deepEqual(call(at([run('b',33,{fire:true,hits:7}),run('a',28,{hits:1})]),10.1),[],'taps close together are one sound');
  deepEqual(call(at([run('b',86,{hits:7}),run('a',60,{hits:1})],{finalSprint:true}),20),['final-round']);
  deepEqual(call(at([run('b',100,{hits:7,finishedAt:21000}),run('a',70,{hits:1})],{finalSprint:true}),21),['safe'],'the first home has the bell');
  deepEqual(call(at([run('b',100,{hits:7,finishedAt:21000}),run('a',100,{hits:1,finishedAt:25000})],{finalSprint:true}),25),['right']);
  deepEqual(call({...at([run('a',5),run('b',1)]),game:2},30),[],'a new race starts afresh');
});
test('the engine module hands its moments to the page, and none when Sound is off', () => {
  const audio=mockAudio(), sound=createRaceSound();
  const live=hits=>race('race',{race:{length:100,racers:[{id:'driver',speed:1,distance:hits,hits}]}});
  deepEqual(sound.update(audio,null,live(0)),[]);
  deepEqual(sound.update(audio,live(0),live(1)),['lock-in']);
  deepEqual(sound.update(null,live(1),live(2)),[]);
});
test('the others are counted in once somebody is home', () => {
  eq(closingCall(10),'10 seconds to get home!'); eq(closingCall(1),'1 second to get home!'); eq(closingCall(0),'Time\u2019s up!');
});
