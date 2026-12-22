import test from 'node:test';
import assert from 'node:assert/strict';
import {brainReplayPuzzles} from '../brain-replay-expansion.js';
import {brainPuzzleBank} from '../brain-ladder.js';

test('new Brain Ladder answers satisfy their written constraints, including independently counted routes and codes',()=>{
  const families=new Set();
  for(const puzzle of brainReplayPuzzles){
    families.add(puzzle.family);
    const n=[...puzzle.prompt.matchAll(/\d+/g)].map(match=>Number(match[0]));
    let accepts;
    if(puzzle.family==='missing-spaces') accepts=answer=>Number(answer)+n[1]===n[0];
    if(puzzle.family==='equal-sharing') accepts=answer=>Number(answer)*n[0]===n[1];
    if(puzzle.family==='clock-journey'){
      const departure=new Date(Date.UTC(2026,0,1,n[0],n[1]));
      const arrival=new Date(departure.getTime()+n[2]*60000).toISOString().slice(11,16);
      accepts=answer=>answer===arrival;
    }
    if(puzzle.family==='second-largest') accepts=answer=>n.filter(value=>value>Number(answer)).length===1&&n.includes(Number(answer));
    if(puzzle.family==='rectangle-width') accepts=answer=>2*n[1]+2*Number(answer)===n[0];
    if(puzzle.family==='age-total') accepts=answer=>Number(answer)+Number(answer)+n[0]===n[1];
    if(puzzle.family==='symbol-chain') accepts=answer=>Array.from({length:100},(_,square)=>square)
      .some(square=>square+square===n[0]&&square+(n[2]-Number(answer))===n[1]);
    if(puzzle.family==='grid-routes'){
      // Dynamic path counting, independent of the generator's combination formula.
      const grid=Array.from({length:n[0]+1},()=>Array(n[1]+1).fill(0));
      grid[0][0]=1;
      for(let x=0;x<=n[0];x++)for(let y=0;y<=n[1];y++){
        if(x)grid[x][y]+=grid[x-1][y];
        if(y)grid[x][y]+=grid[x][y-1];
      }
      accepts=answer=>Number(answer)===grid[n[0]][n[1]];
    }
    if(puzzle.family==='wheel-count'){
      const possible=[];
      for(let bikes=0;bikes<=n[0];bikes++)for(let trikes=0;trikes<=n[0];trikes++){
        if(bikes+trikes===n[0]&&2*bikes+3*trikes===n[1])possible.push(trikes);
      }
      assert.equal(possible.length,1,puzzle.id);
      accepts=answer=>Number(answer)===possible[0];
    }
    if(puzzle.family==='restricted-code'){
      const max=Number(puzzle.prompt.match(/digits 0 to (\d+)/)[1]);
      const parity=puzzle.prompt.includes('must be even')?0:1;
      let count=0;
      for(let a=0;a<=max;a++)for(let b=0;b<=max;b++)for(let c=0;c<=max;c++){
        if(a%2===parity&&a!==b&&a!==c&&b!==c)count++;
      }
      accepts=answer=>Number(answer)===count;
    }
    assert.ok(accepts,puzzle.family);
    assert.deepEqual(puzzle.options.filter(accepts),[puzzle.answer],puzzle.prompt);
    assert.ok(brainPuzzleBank[puzzle.level-1].some(row=>row.id===puzzle.id),puzzle.id);
  }
  assert.equal(families.size,10,'ten additional structures, not just new numeric seeds');
  for(let level=1;level<=10;level++){
    assert.equal(brainReplayPuzzles.filter(p=>p.level===level).length,12);
    assert.deepEqual(brainPuzzleBank[level-1].slice(0,24).map(p=>p.id),
      Array.from({length:24},(_,variant)=>`brain-v1-${level}-${variant}`),'old IDs and positions remain stable');
  }
});

test('a puzzle never calls numbers square when they are not, or relies on shape characters a TV may draw as empty boxes',()=>{
  // The owner, 22 December 2026: "square question is wrong". 3, 6, 11, 18 was introduced as a "square-number pattern".
  for(const puzzle of Object.values(brainPuzzleBank).flat(2)){
    assert.doesNotMatch(puzzle.prompt,/square[- ]number/i,puzzle.prompt);
    assert.doesNotMatch(puzzle.prompt,/[\u2190-\u21ff\u2300-\u23ff\u25a0-\u27bf\u2b00-\u2bff]/u,puzzle.prompt);
  }
});

test('the growing-jumps puzzle continues its own pattern and its explanation adds up',()=>{
  const growing=Object.values(brainPuzzleBank).flat(2).filter(puzzle=>/^What number comes next\? /.test(puzzle.prompt)&&/2 bigger/.test(puzzle.explanation));
  assert.ok(growing.length>=20);
  for(const puzzle of growing){
    const shown=puzzle.prompt.match(/\d+/g).map(Number), next=Number(puzzle.answer), jumps=[...shown,next].slice(1).map((value,i)=>value-shown[i]);
    assert.ok(jumps.every((jump,i)=>!i||jump-jumps[i-1]===2),puzzle.prompt);
    assert.deepEqual([...puzzle.explanation.matchAll(/\+(\d+)/g)].map(match=>Number(match[1])),jumps,puzzle.explanation);
  }
});
