import test from 'node:test';
import {equal,ok} from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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
    const sound = createMarbleSound({play() {}, silence() {}}); // the recorded tracks: test/music-in-every-game.test.js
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

// The handover rule for every TV sound: lazy, TV-only and opt-in. A static import put this module on every phone.
test('the room page fetches the sound module only on the TV\'s Sound press', () => {
  const client = readFileSync(new URL('../public/marble-preview/room-client.js', import.meta.url), 'utf8');
  ok(!/^import[^;]*room-audio\.js/m.test(client), 'room-audio.js must not be a static import');
  const press = client.slice(client.indexOf("soundButton.addEventListener('click'"));
  const guard = press.indexOf('if (!soundAvailable()) return;'), off = press.indexOf('if (!soundOptIn) return;');
  const resume = press.indexOf('marbleContext().resume()'), load = press.indexOf('loadMarbleSound(');
  ok(guard > 0 && guard < off && off < resume && resume < load, 'host only, then opt-in, then resume inside the press, then load');
  equal(client.split("import('./room-audio.js')").length - 1, 1, 'one place loads the module');
  equal(client.split('loadMarbleSound(').length - 1, 3, 'called by the press and by Sound carried over from the lobby');
  ok(client.includes('if (soundAvailable() && soundWanted()) wakeSound('), 'carried over on the TV only, and only when somebody chose it');
  ok(!/marbleAudio\.(update|stop)\(/.test(client), 'every call tolerates the module not being loaded yet');
});
