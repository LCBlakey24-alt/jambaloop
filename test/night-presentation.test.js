import test from 'node:test';
import assert from 'node:assert/strict';
import {gameNightView,nightLeaders} from '../public/game-night.js';
import {gameNightRecapView} from '../public/game-night-recap.js';

const options = {host:true,canControl:true,icons:()=>'',escape:s=>s.replaceAll('<','&lt;').replaceAll('>','&gt;')};
const first = {name:'Alex',rank:1,stars:5,wins:1};
const other = {name:'Bailey',rank:2,stars:5,wins:0};
const state = (queue=[],phase='finished',standings=[first,other]) =>
  ({phase,playerCount:4,night:{queue,standings,played:1,completed:2}});

test('a loaded lobby is not a completed playlist, and only the host requests a known compact poster',()=>{
  const lobby=gameNightView(state([],'lobby'),options);
  assert.doesNotMatch(lobby,/lineup is complete|data-night-champions/i);
  assert.match(lobby,/No more games queued/);
  const queued=state(['bank']);
  const html=gameNightView(queued,options);
  assert.match(html,/\/covers\/bank\.svg/);
  assert.doesNotMatch(html,/data-night-champions/);
  assert.doesNotMatch(gameNightView(queued,{...options,host:false}),/night-cover/);
  assert.doesNotMatch(gameNightView(state(['../untrusted']),options),/untrusted|night-cover/);
});

test('the evening award uses the server rank, even with equal stars and different wins',()=>{
  assert.deepEqual(nightLeaders([first,other]),{shared:false,title:'Alex',detail:'5 stars · 1 win'});
  const html=gameNightView(state(),options);
  assert.match(html,/GAME NIGHT WINNER/);
  assert.equal(html.match(/data-night-first/g).length,1);
  assert.doesNotMatch(gameNightView(state([], 'finished',[]),options),/data-night-champions/);
  assert.equal(nightLeaders([{...first,stars:0}]),null);
});

test('joint first is explicit and escaped, including ties extending beyond the compact five places',()=>{
  const two=[first,{...first,name:'<Bo>'}];
  for(const html of [gameNightView(state([],'finished',two),options),gameNightRecapView(state([],'finished',two))]){
    assert.match(html,/&lt;Bo&gt;/);
    assert.doesNotMatch(html,/<Bo>/);
    assert.match(html,/5 stars · 1 win each/);
  }
  const many=state([],'finished',Array.from({length:8},(_,i)=>({...first,name:'Player '+i})));
  assert.match(gameNightView(many,options),/8 players tied/);
  const recap=gameNightRecapView(many);
  assert.match(recap,/8 players tied/);
  assert.match(recap,/Player 7/);
});

test('when a game ends the TV names the next game on its button, and the winner of the night beside the stars', () => {
  assert.match(gameNightView(state(['dice']), options), /data-action="night-next"[^>]*>Next: Dice Rally/);
  assert.doesNotMatch(gameNightView(state(['dice']), options), /night-crown/);
  assert.match(gameNightView(state(), options), /class="night-crown">.*Winner of the night: Alex</);
  const two = [first, { ...first, name: '<Bo>' }];
  assert.match(gameNightView(state([], 'finished', two), options), /Joint winners: Alex & &lt;Bo&gt;/);
});
