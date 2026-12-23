import assert from 'node:assert/strict';
import test from 'node:test';
import {estimateScale, rulerPosition, rulerModel, markerLabels, estimateRulerView} from '../public/so-close-scale.js';
import {revealPlan, revealFrame, presentationFrame, phoneFrame, untilAnswer, needleBeat, estimateRevealVersion} from '../public/so-close-reveal.js';
import {createRulerTickTracker, needleSample} from '../public/so-close-ruler.js';
import {soCloseRevealView} from '../public/so-close-view.js';
import {encodeRoom, decodeRoom} from '../room-handover.js';

const state = (guesses = [10, 100, 2_000_000], extra = {}) => ({
  code:'123456', game:1, index:0, question:{min:0,max:1000,unit:'metres',correct:917},
  estimateReveal:{starts:1000,count:guesses.length,version:2,stage:'guesses'},
  estimateGuesses:guesses.map((guess,index) => ({id:'p'+index,name:'Player '+index,guess})),
  ...extra,
});

test('the numeric ruler fits all guesses without clamping outliers together', () => {
  const values = [0, 537, 2_000_000, 4_000_000];
  const scale = estimateScale(values);
  assert.ok(scale.min <= 0 && scale.max >= 4_000_000);
  const positions = values.map(value => rulerPosition(value, scale));
  assert.ok(positions.every(value => value >= 0 && value <= 100));
  assert.equal(new Set(positions).size, values.length);
  assert.ok(positions[3] > positions[2] + 20, 'Large outliers keep different numeric positions');
  const majors = scale.ticks.filter(tick => tick.major);
  assert.ok(majors.length >= 4 && majors.length <= 8);
  assert.ok(scale.ticks.some(tick => !tick.major));
  for (let i=1;i<majors.length;i++) assert.equal(majors[i].value-majors[i-1].value,scale.step);
  for (const tick of scale.ticks) assert.equal(tick.position,rulerPosition(tick.value,scale));
});

test('empty, singleton, equal, negative and very large values get a finite useful scale', () => {
  for (const values of [[], [0], [100,100,100], [-10,0,3], [999_999_999_998,999_999_999_999]]) {
    const scale = estimateScale(values);
    assert.ok(Number.isFinite(scale.min) && Number.isFinite(scale.max) && scale.max > scale.min);
    assert.ok(scale.ticks.length < 60);
    assert.ok(values.every(value => rulerPosition(value,scale) >= 0 && rulerPosition(value,scale) <= 100));
    const labels = scale.ticks.filter(tick => tick.major).map(tick => tick.label);
    assert.equal(new Set(labels).size, labels.length, 'Compact notation must not repeat the same label for distinct ticks');
  }
});

test('close and equal guesses get distinct labels while their x positions remain exact', () => {
  const rows = Array.from({length:12}, (_,i) => ({id:'p'+i,guess:i<10?100:1_000_000}));
  const scale = estimateScale(rows.map(row => row.guess));
  const labels = markerLabels(rows,scale);
  assert.equal(labels.length,12);
  assert.equal(new Set(labels.map(label => label.lane+'/'+label.labelPosition)).size,12);
  for (const label of labels) {
    assert.ok(label.labelPosition >= 8 && label.labelPosition <= 92);
    assert.equal(label.position,rulerPosition(rows.find(row => row.id===label.id).guess,scale));
  }
  for (let lane=0;lane<3;lane++) {
    const positions=labels.filter(label=>label.lane===lane).map(label=>label.labelPosition);
    for(let i=1;i<positions.length;i++) assert.ok(positions[i]-positions[i-1]>=21.99);
  }
  assert.equal(new Set(labels.slice(0,10).map(label=>label.position)).size,1,'Equal guesses retain one truthful numeric position');
});

test('withheld answers cannot influence guess-stage bounds, ticks, labels or markup', () => {
  const before = state();
  const other = {...before,question:{...before.question,min:-9e12,max:9e12,correct:8e11}};
  const frame = {kind:'guesses',shown:2,from:1};
  assert.deepEqual(rulerModel(before,frame).scale,rulerModel(other,frame).scale);
  assert.equal(estimateRulerView(before,frame,String),estimateRulerView(other,frame,String));
  assert.equal(soCloseRevealView(before,frame,true,String),soCloseRevealView(other,frame,true,String));
  const ahead = soCloseRevealView(before,{kind:'winner',shown:3},true,String);
  assert.doesNotMatch(ahead,/data-actual-value|THE ACTUAL ANSWER|wins the round|data-nearest=/);
  assert.equal(rulerModel(before,{kind:'actual',shown:3}).actual,false,'A caller cannot bypass the server stage');
});

test('answer release can expand the scale, including an actual answer of zero', () => {
  const before = state([100,120]);
  const held = rulerModel(before,{kind:'suspense',shown:2});
  const released = {...before,question:{...before.question,correct:5000},estimateReveal:{...before.estimateReveal,stage:'answer'}};
  const answer = rulerModel(released,{kind:'actual',shown:2});
  assert.ok(answer.scale.max >= 5000 && answer.scale.max > held.scale.max);
  assert.ok(answer.visible.every(row => rulerPosition(row.guess,answer.scale)>=0 && rulerPosition(row.guess,answer.scale)<=100));
  assert.equal(answer.final,false);
  const zero = rulerModel({...released,question:{...released.question,correct:0}},{kind:'actual',shown:2});
  assert.equal(zero.actual,true);
  assert.equal(zero.correct,0);
  assert.equal(zero.scale.min,0);
});

test('new plans reveal one player at a time with a readable normal-room beat and bounded large-room pacing', () => {
  for (const count of [1,2,12,13,50,300]) {
    const reveal = {starts:1000,count,version:2,stage:'guesses'};
    const plan = revealPlan(reveal);
    assert.equal(plan.batch,1);
    assert.equal(plan.groups,count);
    assert.ok(plan.step >= 120);
    if(count<=12)assert.equal(plan.step,1200);
    for (let index=0;index<count;index++) {
      assert.deepEqual(revealFrame(reveal,reveal.starts+plan.opening+index*plan.step),
        {kind:'guesses',shown:index+1,from:index});
    }
    assert.ok(plan.duration <= 45_000);
  }
  assert.equal(revealPlan({count:0,version:2}).groups,0);
  assert.equal(revealFrame({starts:0,count:0,version:2},1000).kind,'suspense');
});

test('kept rooms retain their plan version and versionless rooms finish on the legacy clock', () => {
  const old = {estimateReveal:{starts:1000,count:30,skipped:false}};
  const fresh = {estimateReveal:{...old.estimateReveal,version:2}};
  for (const room of [old,fresh]) {
    const encoded = encodeRoom(room);
    const restored = decodeRoom(encoded.data,encoded.images);
    assert.deepEqual(restored,room);
    assert.deepEqual(revealPlan(restored.estimateReveal),revealPlan(room.estimateReveal));
  }
  assert.equal(revealPlan(old.estimateReveal).batch,3);
  assert.equal(revealPlan(fresh.estimateReveal).batch,1);
  assert.equal(revealPlan(old.estimateReveal).step,900);
});

test('the needle travels and settles at each exact guess, then waits for the server answer', () => {
  const s=state([100,500]);
  const plan=revealPlan(s.estimateReveal);
  const start=s.estimateReveal.starts+plan.opening;
  const model=rulerModel(s,{kind:'guesses',shown:1,from:0});
  const initial=needleSample(s,model,start);
  const middle=needleSample(s,model,start+plan.travel/2);
  const settled=needleSample(s,model,start+plan.travel);
  assert.equal(initial.value,model.scale.min);
  assert.ok(middle.value>initial.value && middle.value<100);
  assert.equal(settled.value,100);
  assert.equal(settled.progress,1);
  const next=needleBeat(s.estimateReveal,start+plan.step);
  assert.equal(next.from,1);
  assert.equal(next.progress,0);
  const ahead=needleSample(s,rulerModel(s,{kind:'suspense',shown:2}),1e8);
  assert.equal(ahead.kind,'suspense');
  assert.equal(ahead.value,500,'Client clock cannot move toward the withheld actual answer');
});

test('reduced motion gives static permitted stages and Skip finishes only after server release', () => {
  const reveal={starts:1000,count:3,version:2,stage:'guesses'};
  assert.deepEqual(presentationFrame(reveal,1001,true),{kind:'suspense',shown:3,static:true});
  assert.equal(presentationFrame({...reveal,stage:'answer'},1001,true).kind,'actual');
  assert.equal(presentationFrame({...reveal,stage:'results'},1001,true).kind,'winner');
  assert.equal(presentationFrame({...reveal,skipped:true},1001).kind,'suspense');
  assert.equal(presentationFrame({...reveal,skipped:true,stage:'results'},1001).kind,'winner');
});

test('ruler ticks are rate limited, ignore repeated state, respect mute and seek silently after reconnect', () => {
  const tracker=createRulerTickTracker();
  tracker.sample({segment:'opening',kind:'opening',visible:false,progress:1},0);
  tracker.sample({segment:'guess/0',kind:'guesses',visible:true,division:0,progress:0},16);
  const played=[];
  for(let i=1;i<=60;i++){
    const at=16+i*16;
    const sample={segment:'guess/0',kind:'guesses',visible:true,division:i,progress:i/60};
    if(tracker.sample(sample,at,true))played.push(at);
    assert.equal(tracker.sample(sample,at,true),null,'Same state cannot replay a click');
  }
  assert.ok(played.length>2 && played.length<=12);
  for(let i=1;i<played.length;i++)assert.ok(played[i]-played[i-1]>=85);
  const resumed={segment:'guess/2',kind:'guesses',visible:true,division:20,progress:.4};
  assert.equal(tracker.sample(resumed,5000,true),null);
  assert.equal(tracker.sample({...resumed,division:25,progress:.7},5100,true),null,'Seek does not resume the current card’s past ticks');
  tracker.sample({...resumed,segment:'guess/3',division:25,progress:0},5200,true);
  assert.ok(tracker.sample({...resumed,segment:'guess/3',division:26,progress:.2},5300,true));
  assert.equal(tracker.sample({...resumed,segment:'guess/3',division:27,progress:.4},5400,false),null,'Muted TV stays silent');
});

/* The slower reveal (owner, 23 December 2026): plan version 3. */
const slow = (guesses, extra = {}) => state(guesses, {estimateReveal:{starts:1000,count:guesses.length,version:3,stage:'guesses'}, ...extra});

test('the slower reveal gives each player time in an ordinary group and still ends in good time in a big one', () => {
  assert.equal(estimateRevealVersion, 3);
  for (const count of [1, 2, 6, 8, 12, 13, 50, 300]) {
    const plan = revealPlan({count, version:3}), before = revealPlan({count, version:2});
    assert.equal(plan.groups, count, 'one player at a time');
    assert.ok(plan.travel < plan.step, 'each tag stops before the next one sets off');
    if (count <= 12) assert.ok(plan.step > before.step, count + ' players get longer each than before');
    assert.ok(plan.suspense >= 3000 && plan.actual - plan.sweep >= 1500, 'a held breath, then time to read the answer');
    assert.ok(plan.duration <= 45_000, `${count} players take ${plan.duration} ms`);
  }
});

test('a phone never shows the answer before the marker has reached it on the TV', () => {
  const reveal = {starts:0, count:4, version:3, stage:'answer'};
  const plan = revealPlan(reveal), setsOff = plan.duration - plan.actual, lands = setsOff + plan.sweep;
  assert.equal(presentationFrame(reveal, setsOff + 10).kind, 'actual', 'the TV is already on its way');
  for (const reduced of [false, true]) {
    assert.equal(phoneFrame(reveal, setsOff + 10, reduced).kind, 'suspense');
    assert.equal(phoneFrame(reveal, lands - 1, reduced).kind, 'suspense');
    assert.equal(phoneFrame(reveal, lands, reduced).kind, 'actual');
  }
  assert.equal(untilAnswer(reveal, setsOff), plan.sweep);
  assert.equal(untilAnswer({...reveal, skipped:true}, setsOff), 0, 'Skip does not wait');
  assert.equal(phoneFrame({...reveal, version:2}, 1e6).kind, 'actual', 'a room kept from before is not held back');
});

test('the marker runs to the answer from the far end of the ruler, past the players', () => {
  const plan = revealPlan({count:3, version:3});
  const at = 1000 + plan.duration - plan.actual;
  const first = correct => {
    const s = slow([400, 500, 600], {question:{unit:'metres', correct}, estimateReveal:{starts:1000, count:3, version:3, stage:'answer'}});
    const model = rulerModel(s, {kind:'actual', shown:3});
    return {model, start:needleSample(s, model, at).value, end:needleSample(s, model, at + plan.sweep).value};
  };
  const low = first(410), high = first(590);
  assert.equal(low.start, low.model.scale.max); assert.equal(low.end, 410);
  assert.equal(high.start, high.model.scale.min); assert.equal(high.end, 590);
});

test('every player up to twelve has a tag with their name and number; a bigger room tags the people in the points', () => {
  const rows = count => Array.from({length:count}, (_, i) => ({id:'p'+i, name:'Player '+i, guess:100 + i * 7, distance:i, won:i === 0, points:[100, 75, 50, 25][i] ?? 0}));
  const final = (count, extra = {}) => {
    const s = slow([], {estimateGuesses:rows(count), question:{unit:'metres', correct:100}, estimateReveal:{starts:0, count, version:3, stage:'results'}, ...extra});
    return {s, model:rulerModel(s, {kind:'winner', shown:count}), html:estimateRulerView(s, {kind:'winner', shown:count}, String)};
  };
  for (const [count, lanes] of [[3, 1], [6, 2], [12, 3]]) {
    const {model, html} = final(count);
    assert.equal(model.labels.length, count); assert.equal(model.lanes, lanes);
    for (const row of rows(count)) assert.ok(html.includes(`<b>${row.name}</b>`), row.name + ' is named');
    for (const label of model.labels) assert.ok(label.labelPosition >= 11 && label.labelPosition <= 89, 'the whole tag stays on the screen');
  }
  assert.deepEqual(final(18).model.labels.map(label => label.id), ['p0', 'p1', 'p2', 'p3']);
  const during = slow(Array.from({length:18}, (_, i) => i));
  assert.equal(rulerModel(during, {kind:'suspense', shown:18}).labels.length, 0);
  // Way Off is about who goes out, not about points.
  const wayOff = final(4, {mode:'wayoff', wayOut:[{id:'p3', name:'Player 3'}]}).html;
  assert.match(wayOff, /is-out[^>]*data-ruler-id="p3"/); assert.match(wayOff, /<em>OUT<\/em>/); assert.doesNotMatch(wayOff, /<em>\+/);
});

test('Way Off names who is out only with the results, on the TV and on each phone', () => {
  const base = {mode:'wayoff', stillIn:2, question:{unit:'yards', correct:22}, player:{id:'b', name:'Bo'}, selection:900,
    estimateGuesses:[{id:'a', name:'Ada', guess:20, distance:2, won:true, points:100}, {id:'b', name:'Bo', guess:900, distance:878, won:false, points:0}]};
  const at = stage => ({...base, estimateReveal:{starts:0, count:2, version:3, stage}, wayOut:stage === 'results' ? [{id:'b', name:'Bo'}] : undefined});
  for (const host of [true, false]) {
    assert.doesNotMatch(soCloseRevealView(at('answer'), {kind:'actual', shown:2}, host, String), /way-out|Way off!/);
    assert.match(soCloseRevealView(at('results'), {kind:'winner', shown:2}, host, String), /Way off![\s\S]*1 out[\s\S]*Bo/);
  }
  assert.match(soCloseRevealView(at('results'), {kind:'winner', shown:2}, true, String), /Ada was closest!/);
  assert.match(soCloseRevealView(at('results'), {kind:'winner', shown:2}, false, String), /You’re out!/);
  assert.match(soCloseRevealView({...at('results'), player:{id:'c'}, selection:30}, {kind:'winner', shown:2}, false, String), /You’re still in!/);
  assert.match(soCloseRevealView({...at('results'), wayOut:[], wayLevel:true}, {kind:'winner', shown:2}, true, String), /Nobody is out[\s\S]*equally far/);
});
