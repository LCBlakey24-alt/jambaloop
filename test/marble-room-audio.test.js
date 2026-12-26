import test from 'node:test';
import {equal,ok} from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {marbleCue,createMarbleSound} from '../public/marble-preview/room-audio.js';
import {raceEvents,rollOf,createRaceNoises} from '../public/marble-preview/race-sounds.js';
import {createHeat,standings,seededRandom,courseModel} from '../public/marble-preview/heat.js';
import {courseIds} from '../public/marble-preview/courses.js';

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

// What a race sounds like (24 December 2026): it is read from the snapshots every screen is sent, near the front only.
const row = (id, stationMeters, more = {}) => ({id, stationMeters, finished:false, velocity:{forward:3}, lastCollision:null, lastHazard:null, ...more});
const shot = (elapsed, racers, phase = 'racing') => ({heat:1, phase, elapsed, racers});
const kinds = list => list.map(event => event.kind);

test('one knock between two marbles is one click, at the moment it happened', () => {
  const hit = other => ({lastCollision:{type:'marble', timeMs:5120, impulse:1.5, otherId:other}});
  const events = raceEvents(shot(5000, [row(1, 20), row(2, 19.7)]), shot(5200, [row(1, 21, hit(2)), row(2, 20.7, hit(1))]), [], {leader:1});
  equal(events.length, 1);
  equal(events[0].kind, 'click');
  equal(events[0].after, 120);
  equal(events[0].force, .5);
  // The same receipt stays on the row until the next knock: it is not heard again.
  equal(raceEvents(shot(5200, [row(1, 21, hit(2))]), shot(5400, [row(1, 22, hit(2))]), [], {leader:1}).length, 0);
});

test('only the front of the race is heard, and a crowd never becomes a rattle', () => {
  const hit = (type, impulse, timeMs = 5100) => ({lastCollision:{type, timeMs, impulse}});
  const before = shot(5000, Array.from({length:24}, (_, i) => row(i, 40 - i)));
  const next = shot(5200, Array.from({length:24}, (_, i) => row(i, 40.5 - i, hit(['peg','rail','track'][i % 3], 1 + i / 10))));
  const events = raceEvents(before, next, [], {leader:0});
  equal(events.length, 2, 'the two hardest knocks, of different kinds');
  ok(new Set(kinds(events)).size === 2);
  equal(raceEvents(shot(5000, [row(0, 40), row(1, 20)]), shot(5200, [row(0, 40.5), row(1, 20.4, hit('peg', 3))]), [], {leader:0}).length, 0, 'far behind the picture');
});

test('gates, drops, a new leader and every marble home are always heard', () => {
  const gates = [{id:'lock', s:21}, {id:'far', s:90}], at = (lock, far) => ({gates:[{id:'lock', block:lock}, {id:'far', block:far}]});
  equal(kinds(raceEvents(shot(5000, [row(1, 20, at('all', null))]), shot(5200, [row(1, 20, at(null, 'all'))]), gates, {})).join(), 'gate-open');
  equal(kinds(raceEvents(shot(5000, [row(1, 20, at(null, null))]), shot(5200, [row(1, 20, at(-1, null))]), gates, {})).join(), 'gate-shut');
  equal(kinds(raceEvents(shot(5000, [row(1, 20)]), shot(5200, [row(1, 20.6, {lastHazard:{kind:'drop', timeMs:5150}})]), [], {})).join(), 'drop');
  const memory = {};
  raceEvents(shot(4800, [row(1, 20), row(2, 19)]), shot(5000, [row(1, 20.5), row(2, 20)]), [], memory);
  equal(kinds(raceEvents(shot(5000, [row(1, 20.5), row(2, 20)]), shot(5200, [row(2, 21), row(1, 20.8)]), [], memory)).join(), 'lead');
  equal(raceEvents(shot(5200, [row(2, 21), row(1, 20.8)]), shot(5400, [row(1, 21.5), row(2, 21.4)]), [], memory).length, 0, 'swapping straight back is one scramble');
  const home = raceEvents(shot(60000, [row(1, 150), row(2, 149)]), shot(60200, [row(1, 158, {finished:true, finish:60110}), row(2, 150)]), [], memory);
  equal(kinds(home).join(), 'home');
  equal(home[0].after, 110);
  equal(home[0].force, 1, 'first home rings highest');
});

test('a screen that was away, another heat and the lobby replay nothing', () => {
  const hit = {lastCollision:{type:'peg', timeMs:5100, impulse:2}};
  equal(raceEvents(null, shot(5200, [row(1, 20, hit)])).length, 0);
  equal(raceEvents(shot(1000, [row(1, 5)]), shot(5200, [row(1, 20, hit)])).length, 0);
  equal(raceEvents({...shot(5000, [row(1, 20)]), heat:0}, shot(5200, [row(1, 20, hit)])).length, 0);
  equal(raceEvents(shot(0, [], 'lobby'), shot(200, [row(1, 1, hit)])).length, 0);
  equal(rollOf(shot(0, [row(1, 1)], 'finished')), 0);
  equal(rollOf(shot(0, [row(1, 1)])), .5);
});

test('a real heat on every course is never silent for long and never a wall of noise', () => {
  for (const course of courseIds) for (const field of [3, 24]) {
    const racers = createHeat(seededRandom(9), Array.from({length:field}, (_, i) => i), course), gates = courseModel(course).dynamics.clockGates, memory = {}, times = [];
    let before = shot(0, standings(racers, 0));
    for (let t = 200; t <= 40000; t += 200) {
      const next = shot(t, standings(racers, t));
      for (const event of raceEvents(before, next, gates, memory)) times.push(before.elapsed + event.after);
      ok(rollOf(next) > 0, 'the roll runs underneath the whole race');
      before = next;
    }
    ok(times.length / 40 > 1 && times.length / 40 < 9, `${course} with ${field}: ${times.length / 40} a second`);
    ok(times.every((time, i) => !i || time - times[i - 1] < 6000), `${course} with ${field} has a long gap`);
  }
});

test('the race noises play through one roll and stop at once', () => {
  const made = [], param = () => ({value:0, setTargetAtTime(value) { this.value = value; }});
  const node = extra => { const item = {connect:next => next, disconnect() { this.cut = true; }, start() { this.started = true; }, stop() { this.stopped = true; }, ...extra}; made.push(item); return item; };
  const ctx = {currentTime:0, sampleRate:44100, destination:{}, createBuffer:(_, frames) => ({data:new Float32Array(frames), getChannelData() { return this.data; }}),
    createBufferSource:() => node({source:true, playbackRate:param()}), createGain:() => node({gain:param()})};
  const noises = createRaceNoises(ctx, ctx.destination), sources = () => made.filter(item => item.source);
  noises.update([], .5); noises.update([], .6);
  equal(sources().length, 1, 'one roll, however many snapshots');
  const roll = sources()[0].buffer.data;
  ok(roll.every(Number.isFinite) && Math.abs(roll[0] - roll.at(-1)) < .1, 'the loop joins');
  noises.update([{kind:'click', after:50, force:.5}, {kind:'lead', after:100, force:1}], .6);
  equal(sources().length, 3);
  for (const {buffer} of sources().slice(1)) ok(Math.max(...buffer.data) <= 1 && Math.abs(buffer.data.at(-1)) < 1e-6, 'no sound ends in a click');
  noises.stop();
  ok(sources()[0].stopped);
  noises.update([], 0);
  equal(sources().length, 3, 'nothing rolls when nothing is racing');
});
