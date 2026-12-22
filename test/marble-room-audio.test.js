import test from 'node:test';
import {equal,ok} from 'node:assert/strict';
import {marbleCue,createMarbleSound} from '../public/marble-preview/room-audio.js';

function testSound(test, eq, ok) {
  const lobby = {phase:'lobby',heat:0};
  const racing = {phase:'racing',heat:1};
  const finished = {phase:'finished',heat:1};
  test('cue decisions use only phase and heat and do not replay after reconnect', () => {
    eq(marbleCue(lobby,racing),'start');
    eq(marbleCue(racing,finished),'finish');
    eq(marbleCue(racing,{phase:'finished',heat:2}),null);
    eq(marbleCue(null,racing),null);
    eq(marbleCue(racing,racing),null);
  });
  test('one lobby source, clean start/finish and immediate bus cut on mute', () => {
    const sound = createMarbleSound();
    const sources=[], tones=[], buses=[];
    const node = () => ({connect(next){return next}, disconnect(){this.disconnected=true}, start(){}, stop(){this.stopped=true}});
    const p = () => ({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});
    const ctx = {state:'running',currentTime:1,sampleRate:48000,destination:{},createBuffer(_, frames){ const a=new Float32Array(frames); return {getChannelData:()=>a}; },
      createBufferSource(){const n=node();sources.push(n);return n;},createOscillator(){const n={...node(),frequency:p()};tones.push(n);return n;},
      createGain(){const n={...node(),gain:p()};buses.push(n);return n;}};
    sound.update(null,null,lobby);
    eq(sources.length,0);
    sound.update(ctx,null,lobby);
    sound.update(ctx,lobby,lobby);
    eq(sources.length,1);
    const data=sources[0].buffer.getChannelData();
    ok(data.length < 112000 && data.some(x=>Math.abs(x)>.001));
    ok(data[0] === 0 && data.at(-1) === 0);
    sound.update(ctx,lobby,racing);
    eq(sources[0].stopped,true);
    eq(tones.length,2);
    sound.update(ctx,racing,racing);
    eq(tones.length,2);
    sound.update(ctx,racing,finished);
    eq(tones.length,6);
    sound.update(null,finished,finished);
    eq(buses[0].disconnected,true);
  });
}

testSound(test, equal, ok);
