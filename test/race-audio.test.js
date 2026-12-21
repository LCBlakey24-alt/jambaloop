import test from 'node:test';
import {equal as eq} from 'node:assert/strict';
import {createRaceSound} from '../public/race-audio.js';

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
