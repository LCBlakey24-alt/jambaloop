import test from 'node:test';
import assert from 'node:assert/strict';
import {brainDepthDecember10} from '../brain-depth-2026-12-10.js';
import {brainPuzzleBank, drawBrainPuzzle} from '../brain-ladder.js';

const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
const numbersIn=prompt=>[...prompt.matchAll(/\d+/g)].map(match=>Number(match[0]));

// Each checker solves the puzzle its own way (brute force or a different method),
// not by repeating the generator's formula.
const checkers={
  'count-back':n=>answer=>Number(answer)===n[3]-(n[0]-n[1]),
  'bus-passengers':n=>answer=>Number(answer)===n[0]+n[1],
  'halving':n=>answer=>Number(answer)*2===n[3],
  'leg-count':n=>answer=>{
    let legs=0;
    for(let hen=0;hen<n[0];hen++)legs+=2;
    for(let sheep=0;sheep<n[1];sheep++)legs+=4;
    return Number(answer)===legs;
  },
  'month-offset':(n,prompt)=>answer=>{
    let month=months.findIndex(name=>prompt.includes(name+' now'));
    for(let step=0;step<n[0];step++)month=(month+1)%12;
    return answer===months[month];
  },
  'change-from-pound':n=>answer=>Number(answer)+n[0]===100,
  'sharing-remainder':n=>answer=>{
    let left=n[0];
    while(left>=n[1])left-=n[1];
    return Number(answer)===left;
  },
  'inclusive-days':n=>answer=>{
    let days=0;
    for(let day=n[0];day<=n[1];day++)days++;
    return Number(answer)===days;
  },
  'add-last-two':n=>answer=>Number(answer)===n[3]+n[4],
  'rectangle-length':n=>answer=>Number(answer)*n[1]===n[0],
  'mean-missing':n=>answer=>(n[1]+n[2]+Number(answer))/3===n[0],
  'percent-of':n=>answer=>Number(answer)*100===n[0]*n[1],
  'packs-needed':n=>answer=>{
    let packs=0;
    while(packs*n[0]<n[1])packs++;
    return Number(answer)===packs;
  },
  'bells-together':n=>answer=>{
    let minute=1;
    while(minute%n[0]||minute%n[1])minute++;
    return Number(answer)===minute;
  },
  'growing-gaps':n=>answer=>{
    const gaps=[1,2,3,4].map(i=>n[i]-n[i-1]);
    assert.deepEqual(gaps.slice(1).map((gap,i)=>gap-gaps[i]),[1,1,1]);
    return Number(answer)===n[4]+gaps[3]+1;
  },
  'four-in-a-row':n=>answer=>{
    const found=[];
    for(let start=0;start<n[0];start++)if(start+start+1+start+2+start+3===n[0])found.push(start);
    return found.length===1&&Number(answer)===found[0];
  },
  'page-digits':(n,prompt)=>answer=>{
    const last=Number(prompt.match(/from 1 to (\d+)/)[1]);
    let digits=0;
    for(let page=1;page<=last;page++)digits+=String(page).length;
    return Number(answer)===digits;
  },
  'ages-later':n=>answer=>{
    const jo=Number(answer);
    return jo>0&&jo+n[0]+n[1]===2*(jo+n[1]);
  },
  'taps-together':n=>answer=>{
    // Work in tiny time steps: both taps' combined fill reaches one bath exactly at the answer.
    const minutes=Number(answer);
    return Math.abs(minutes/n[0]+minutes/n[1]-1)<1e-9;
  },
  'squares-in-grid':n=>answer=>{
    let squares=0;
    for(let size=1;size<=n[0];size++)
      for(let x=0;x+size<=n[0];x++)for(let y=0;y+size<=n[0];y++)squares++;
    return Number(answer)===squares;
  },
};

test('the 10 December pack adds 240 puzzles from twenty new structures, two at every level', () => {
  assert.equal(brainDepthDecember10.length, 240);
  const families=new Set(brainDepthDecember10.map(puzzle=>puzzle.family));
  assert.equal(families.size, 20);
  assert.deepEqual([...families].sort(), Object.keys(checkers).sort());
  for(let level=1;level<=10;level++){
    const rows=brainDepthDecember10.filter(puzzle=>puzzle.level===level);
    assert.equal(rows.length, 24, 'level '+level);
    assert.equal(new Set(rows.map(puzzle=>puzzle.family)).size, 2, 'level '+level);
  }
  // Older structures keep their families too, so no new family repeats an old one.
  const older=new Set(brainPuzzleBank.flat().filter(puzzle=>!puzzle.id.startsWith('brain-v3-')).map(puzzle=>puzzle.family).filter(Boolean));
  for(const family of families)assert.ok(!older.has(family), family);
});

test('every new puzzle has exactly one option that its independent checker accepts', () => {
  for(const puzzle of brainDepthDecember10){
    const accepts=checkers[puzzle.family](numbersIn(puzzle.prompt), puzzle.prompt);
    assert.deepEqual(puzzle.options.filter(accepts), [puzzle.answer], puzzle.prompt);
    assert.equal(puzzle.options.length, 4, puzzle.id);
    assert.equal(new Set(puzzle.options).size, 4, puzzle.id);
    assert.ok(puzzle.explanation.length > 16, puzzle.id);
    assert.ok(puzzle.prompt.length <= 160, puzzle.id + ' fits the TV');
    if(puzzle.family!=='month-offset')assert.ok(puzzle.options.every(option=>/^\d+$/.test(option)&&Number(option)>0), puzzle.id);
    else assert.ok(puzzle.options.every(option=>months.includes(option)), puzzle.id);
  }
});

test('new puzzles join the ladder after every older puzzle, keeping old IDs and positions', () => {
  for(let level=1;level<=10;level++){
    const tier=brainPuzzleBank[level-1];
    assert.equal(tier.length, 60);
    assert.deepEqual(tier.slice(0,24).map(puzzle=>puzzle.id), Array.from({length:24},(_,v)=>`brain-v1-${level}-${v}`));
    assert.deepEqual(tier.slice(24,36).map(puzzle=>puzzle.id), Array.from({length:12},(_,v)=>`brain-v2-${level}-${v}`));
    assert.deepEqual(tier.slice(36).map(puzzle=>puzzle.id), Array.from({length:24},(_,v)=>`brain-v3-${level}-${v}`));
  }
  const prompts=brainPuzzleBank.flat().map(puzzle=>puzzle.prompt);
  assert.equal(new Set(prompts).size, prompts.length);
});

test('the right answer is spread evenly over the four sorted positions in every numeric family', () => {
  const families=new Map();
  for(const puzzle of brainDepthDecember10.filter(puzzle=>puzzle.family!=='month-offset')){
    if(!families.has(puzzle.family))families.set(puzzle.family, [0,0,0,0]);
    const rank=[...puzzle.options].sort((a,b)=>Number(a)-Number(b)).indexOf(puzzle.answer);
    families.get(puzzle.family)[rank]++;
  }
  for(const [family,counts] of families)assert.deepEqual(counts, [3,3,3,3], family);
});

test('a returning group sees every new puzzle at a level before any repeats', () => {
  for(let level=1;level<=10;level++){
    const tier=brainPuzzleBank[level-1];
    const seen=new Set(tier.filter(puzzle=>!puzzle.id.startsWith('brain-v3-')).map(puzzle=>puzzle.historyId));
    const drawn=new Set();
    for(let i=0;i<24;i++){
      const puzzle=drawBrainPuzzle(level, seen);
      assert.ok(puzzle.id.startsWith('brain-v3-'), puzzle.id);
      drawn.add(puzzle.id);
      seen.add(puzzle.historyId);
    }
    assert.equal(drawn.size, 24);
  }
});
