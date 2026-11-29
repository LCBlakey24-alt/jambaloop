import assert from 'node:assert/strict';
import test from 'node:test';
import {estimateScale, rulerPosition, rulerModel, markerLabels, estimateRulerView} from '../public/so-close-scale.js';
import {revealPlan, revealFrame, presentationFrame, needleBeat} from '../public/so-close-reveal.js';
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
