import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {brainPuzzleBank, drawBrainPuzzle} from '../brain-ladder.js';

const all=brainPuzzleBank.flat();
// The rank-balance figures below were measured on the 360 puzzles that existed before
// the 10 December 2026 depth pack; that pack has its own balance test.
const puzzles=all.filter(puzzle=>!puzzle.id.startsWith('brain-v3-'));
const value=option=>/^\d{2}:\d{2}$/.test(option)
  ? Number(option.slice(0,2))*60+Number(option.slice(3)) : Number(option);
const quantitative=puzzles.filter(puzzle=>puzzle.options.every(option=>Number.isFinite(value(option))));
const rankOf=puzzle=>[...puzzle.options].sort((a,b)=>value(a)-value(b)).indexOf(puzzle.answer);
const histogram=rows=>rows.reduce((counts,puzzle)=>{counts[rankOf(puzzle)]++;return counts;},[0,0,0,0]);

test('distractor repair and rewording preserve all 360 existing puzzles, solutions, levels and choices',()=>{
  const digest=rows=>createHash('sha256').update(JSON.stringify(rows)).digest('hex');
  // Reworded on 22 December 2026: "square-number pattern" described numbers that were not square, and □ △ ○ can look
  // alike on a TV. Only the words of these 60 changed. A device may meet one of them again once, as a new question.
  const reworded=puzzle=>/^brain-v1-[67]-/.test(puzzle.id)||puzzle.family==='symbol-chain';
  assert.equal(puzzles.length,360);
  assert.equal(puzzles.filter(reworded).length,60);
  // Both digests were taken from the bank before the rewording. Saved device
  // histories of the other 300 and every real puzzle solution must survive intact.
  assert.equal(digest(puzzles.map(({id,level,variant,family,answer,options})=>({id,level,variant,family,answer,options}))),
    '71e6f7b13fad29e002aba1c48d0c4654ff6181533677e1401e3b85d49e88aa9d');
  assert.equal(digest(puzzles.filter(puzzle=>!reworded(puzzle)).map(({id,level,variant,family,prompt,answer,explanation,historyId})=>
    ({id,level,variant,family,prompt,answer,explanation,historyId}))),
    'a053f77fc31a80e0d367361e767a484d09fde77b03b84fe8ea4c9954e1068fc6');
});

test('each unrestricted numeric/clock family balances all four answer ranks instead of exposing a second-smallest key',()=>{
  assert.equal(quantitative.length,312,'the other 48 questions use weekdays or colours');
  const families=new Map();
  for(const puzzle of quantitative){
    const key=puzzle.family??`original-level-${puzzle.level}`;
    if(!families.has(key))families.set(key,[]);
    families.get(key).push(puzzle);
  }
  for(const [family,rows]of families){
    if(family==='second-largest'){
      assert.deepEqual(histogram(rows),[0,0,6,6],'listed card values permit only these two honest ranks');
    }else{
      assert.deepEqual(histogram(rows),Array(4).fill(rows.length/4),family);
    }
  }
  const counts=histogram(quantitative);
  assert.deepEqual(counts,[75,75,81,81]);
  assert.ok(counts[1]/quantitative.length<=0.25,'second-smallest was correct on 300/312; it must not exceed chance');
  assert.ok(Math.max(...counts)/quantitative.length<0.27,'the fix must not move the shortcut to another fixed rank');
});

test('always choosing the second-smallest displayed answer wins only 75 of all 312 real draws',()=>{
  let wins=0;
  for(const puzzle of quantitative){
    const seen=new Set(brainPuzzleBank[puzzle.level-1].filter(row=>row.id!==puzzle.id).map(row=>row.historyId));
    const drawn=drawBrainPuzzle(puzzle.level,seen);
    assert.equal(drawn.id,puzzle.id,'force the sole unseen puzzle, then use its actually shuffled buttons');
    const answer=[...drawn.options].sort((a,b)=>value(a)-value(b))[1];
    if(drawn.options.indexOf(answer)===drawn.correct)wins++;
  }
  assert.equal(wins,75);
  assert.ok(wins<=quantitative.length/4);
});

test('every option remains distinct and bounded, with positive dimensions, actual listed cards and valid times',()=>{
  for(const puzzle of all){
    assert.equal(puzzle.options.length,4,puzzle.id);
    assert.equal(new Set(puzzle.options).size,4,puzzle.id);
    assert.equal(puzzle.options.filter(option=>option===puzzle.answer).length,1,puzzle.id);
    assert.equal(puzzle.choiceSpec,undefined,'construction metadata is not puzzle content');
    const numbers=[...puzzle.prompt.matchAll(/\d+/g)].map(match=>Number(match[0]));
    if(puzzle.family==='clock-journey'){
      for(const option of puzzle.options){
        assert.match(option,/^(?:[01]\d|2[0-3]):[0-5]\d$/,puzzle.id);
        assert.ok(value(option)>numbers[0]*60+numbers[1],puzzle.id+' cannot arrive before departure');
      }
      continue;
    }
    if(!puzzle.options.every(option=>/^\d+$/.test(option)))continue;
    const choices=puzzle.options.map(Number);
    assert.ok(choices.every(Number.isSafeInteger),puzzle.id);
    if(['missing-spaces','wheel-count'].includes(puzzle.family)){
      assert.ok(choices.every(number=>number>=0&&number<=numbers[0]),puzzle.id);
    }else{
      assert.ok(choices.every(number=>number>0),puzzle.id+' needs positive choices');
    }
    if(puzzle.family==='rectangle-width')assert.ok(choices.every(number=>number<=numbers[1]),puzzle.id);
    if(puzzle.family==='age-total')assert.ok(choices.every(number=>2*number<numbers[1]),puzzle.id+' asks for the younger age');
    if(puzzle.family==='equal-sharing')assert.ok(choices.every(number=>number<=numbers[1]),puzzle.id);
    if(puzzle.family==='second-largest')assert.ok(choices.every(number=>numbers.includes(number)),puzzle.id+' options must be actual card values');
    if(puzzle.id.startsWith('brain-v1-9-'))assert.ok(choices.every(number=>number%2===1),puzzle.id+' asks for an odd number');
  }
});

test('numeric distractors vary their gaps and cyclic categories no longer identify the answer by the same omitted neighbour',()=>{
  const numeric=puzzles.filter(puzzle=>puzzle.options.every(option=>/^\d+$/.test(option)));
  const regular=numeric.filter(puzzle=>{
    const values=puzzle.options.map(Number).sort((a,b)=>a-b);
    return values[1]-values[0]===values[2]-values[1]&&values[2]-values[1]===values[3]-values[2];
  });
  assert.ok(regular.length<numeric.length/3,'a fixed equally-spaced window must not become the new answer key');
  const colours=['Red','Blue','Green','Yellow','Purple'];
  const colourRows=puzzles.filter(puzzle=>puzzle.id.startsWith('brain-v1-8-'));
  let omittedPredecessorWins=0;
  for(const puzzle of colourRows){
    assert.ok(puzzle.options.every(option=>colours.includes(option)));
    const missing=colours.find(colour=>!puzzle.options.includes(colour));
    if(colours[(colours.indexOf(missing)+1)%colours.length]===puzzle.answer)omittedPredecessorWins++;
  }
  assert.equal(omittedPredecessorWins,6,'old colour shortcut solved 24/24; the same rule now wins at chance');
  const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const dayRows=puzzles.filter(puzzle=>puzzle.id.startsWith('brain-v1-3-'));
  const cyclicWindows=dayRows.filter(puzzle=>days.some((_,start)=>
    [0,1,2,3].every(offset=>puzzle.options.includes(days[(start+offset)%days.length]))));
  assert.ok(cyclicWindows.length<dayRows.length/3,'weekday choices must not always form the four-day answer-started window');
  assert.ok(dayRows.every(puzzle=>puzzle.options.every(option=>days.includes(option))));
});
