import assert from 'node:assert/strict';
import test from 'node:test';
import { compareFinishes, gameNightRecapView } from '../public/game-night-recap.js';
import { posterData } from '../public/game-night-poster.js';
import { publicNightResults, recordNightResult } from '../game-night-results.js';

const players = new Map(['Ada', 'Bo', '<Cal&>'].map((name,i) => ['PRIVATE_KEY_' + i, {
  id: 'PRIVATE_ID_' + i, name, avatar: '/api/rooms/123456/avatar/PRIVATE_ID_' + i,
}]));
const seated = () => ({players, phase:'finished', code:'123456', mode:'classic', game:0});
const result = (room, mode, kind, places) => {
  room.mode = mode;
  room.game++;
  recordNightResult(room, { ranks:new Map(places.map((p,i)=>['PRIVATE_ID_'+i,p])), outcome:{kind} });
};
const view = room => publicNightResults(room, {full:true});

test('individual matchups compare placings only when both people competed, with no effect on the ledger', () => {
  const room = seated();
  result(room,'classic','individual',[1,2,3]);
  result(room,'bank','individual',[3,2,1]);
  result(room,'classic','shared',[1,1,3]);
  result(room,'classic','individual',[null,1,2]);
  result(room,'showdown','team',[1,2,1]);
  result(room,'board','shared-team',[1,1,1]);
  result(room,'bloodmoon','faction',[2,1,2]);
  result(room,'dontlook','cooperative',[1,1,1]);
  result(room,'potato','unscored',[null,null,null]);
  const night=view(room);
  const before=structuredClone(night);
  const [a,b,c]=[...players.values()].map(p=>p.id);
  assert.deepEqual(compareFinishes(night.results,a,b),{left:1,right:1,ties:1});
  assert.deepEqual(compareFinishes(night.results,c,b),{left:1,right:3,ties:0});
  assert.deepEqual(compareFinishes(night.results,c,c),{left:0,right:0,ties:0});
  const html=gameNightRecapView({night});
  assert.match(html,/Head to head/);
  assert.match(html,/&lt;Cal&amp;&gt;<\/option>/);
  assert.doesNotMatch(html,/<Cal&>/);
  assert.deepEqual(night,before);
});

test('team-only and practice-only nights never fabricate individual rivalries or practice titles', () => {
  const room = seated();
  room.potatoSeconds=0;
  result(room,'potato','unscored',[null,null,null]);
  assert.doesNotMatch(gameNightRecapView({night:view(room)}),/night-export|night-duel/);
  assert.throws(()=>posterData(view(room)),/No scored podium/);
  result(room,'showdown','team',[1,1,2]);
  assert.doesNotMatch(gameNightRecapView({night:view(room)}),/night-duel/);
});

test('poster whitelists public podium and known covers without exporting IDs, photos, hidden fields or raw room text', () => {
  const room = seated();
  result(room,'classic','shared',[1,1,3]);
  result(room,'bank','shared',[1,1,3]);
  result(room,'../../PRIVATE_PATH','shared',[1,1,3]);
  const night = view(room);
  night.recap.participants[0].answer = 'PRIVATE_ANSWER';
  night.recap.completedIsLowerBound = true;
  const poster = posterData(night);
  assert.equal(poster.played,'At least 3 games');
  assert.deepEqual(poster.podium.map(p=>p.rank),[1,3]);
  assert.equal(poster.podium[0].name,'Ada & Bo');
  assert.equal(poster.podium[0].detail,'9 stars · 3 wins each');
  assert.match(poster.games[0].cover,/^\/covers\/classic-small\.webp/);
  assert.deepEqual(poster.games[2],{title:'Game'});
  assert.doesNotMatch(JSON.stringify(poster),/PRIVATE_|123456|avatar|secret/);
});

test('a large shared title is counted, the latest three games are labeled and no one is promoted by alphabetical order', () => {
  const room = seated();
  for(const mode of ['bank','classic','shade','classic'])result(room,mode,'shared',[1,1,1]);
  const night = view(room);
  const poster = posterData(night);
  assert.equal(poster.recent,true);
  assert.equal(poster.games.length,3);
  assert.equal(poster.podium[0].name,'3 players tied');
  assert.equal(poster.podium.length,1);
  assert.equal(poster.podium[0].detail,'12 stars · 4 wins each');
});
