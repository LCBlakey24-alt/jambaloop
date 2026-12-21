import assert from 'node:assert/strict';
import test from 'node:test';
import {revealFrames} from '../public/ceremony.js';
import {winnerBanner} from '../public/result-highlights.js';

test('TV reveal preserves authoritative survival places despite different scores', () => {
  const players = [
    {id:'winner',name:'Winner',rank:1,lives:1,score:100},
    {id:'later-a',name:'Later A',rank:2,lives:0,score:0},
    {id:'later-b',name:'Later B',rank:2,lives:0,score:200},
    {id:'earlier',name:'Earlier',rank:4,lives:0,score:500},
  ];
  const revealed = revealFrames(players).flatMap(frame=>frame.rows);
  assert.deepEqual(Object.fromEntries(revealed.map(row=>[row.player.id,row.rank])),
    {earlier:4,'later-b':2,'later-a':2,winner:1});
});

test('TV reveal does not merge a genuine speed tiebreak into equal first places', () => {
  const players = [{id:'a',name:'Ada',score:100,pace:1000,rank:1},{id:'b',name:'Bo',score:100,pace:1500,rank:2}];
  assert.deepEqual(revealFrames(players).flatMap(frame=>frame.rows).map(row=>row.rank),[2,1]);
});

test('winner banner follows authoritative shared winners rather than comparing score labels', () => {
  const players = [{id:'a',name:'Ada',score:100,rank:1},{id:'b',name:'Bo',score:200,rank:1},{id:'c',name:'Cy',score:100,rank:3}];
  const banner = winnerBanner({phase:'finished',mode:'classic',playStyle:'individual',players},String);
  assert.match(banner,/SHARED VICTORY/);
  assert.match(banner,/Ada · Bo/);
  assert.doesNotMatch(banner,/Cy/);
});

test('older result payloads still support the existing points and pace fallback', () => {
  const players = [{id:'a',name:'Ada',score:100,pace:1000},{id:'b',name:'Bo',score:100,pace:1500}];
  const banner = winnerBanner({mode:'classic',players},String);
  assert.match(banner,/GAME WINNER/);
  assert.match(banner,/Ada/);
  assert.doesNotMatch(banner,/>Bo</);
  assert.match(banner,/won on speed/);
  assert.deepEqual(revealFrames([{id:'a',score:0},{id:'b',score:0}]).flatMap(frame=>frame.rows).map(row=>row.rank),[1,1]);
});

test('joint survival winners keep their own scores, with one decorative cup for the group', () => {
  const players = [{name:'Alex',score:400,rank:1}, {name:'Bryn',score:600,rank:1}];
  const banner = winnerBanner({mode:'knockout',players},String);
  assert.match(banner,/SHARED VICTORY/);
  assert.match(banner,/Alex · Bryn/);
  assert.doesNotMatch(banner,/400 points|600 points|won on speed/);
  assert.equal(banner.match(/class="night-cup"/g)?.length,1);
  assert.match(banner,/class="night-cup" aria-hidden="true"/);
  assert.doesNotMatch(banner,/\.glb|champion\.webp/);
  assert.equal(winnerBanner({mode:'classic',players:[]},String),'');
});
