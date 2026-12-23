import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startParty, submitParty, publicParty, advanceParty, expireParty } from '../party-games.js';
import { stopDeadline } from '../room-clock.js';
import { momentCalls } from '../public/duo-scripts.js';
import { duoRecordings } from '../public/duo-recordings.js';
import { encodeRoom, decodeRoom } from '../room-handover.js';
import { clockWords, defaultPotatoSeconds, potatoDurations } from '../public/play-controls.js';
import { nightSettingsSummary } from '../public/night-settings.js';
import { potatoFinish } from '../potato-results.js';
import { playerFinish } from '../public/result-highlights.js';

const quiet = () => {};
function potatoRoom(t, count, duration) {
  const keys = ['a', 'b', 'c'];
  const room = { mode:'potato', host:'tv', index:0, game:1, count, potatoSeconds:duration, seen:new Set(),
    players:new Map(keys.map(key=>[key,{id:'id-'+key,name:key,score:0}])),
    lastSeen:new Map(keys.map(key=>[key,Date.now()])), liveConnections:new Map() };
  t.after(()=>stopDeadline(room));
  startParty(room,quiet);
  return room;
}
// Owner, 22 December 2026: "Hot potato needs 5 minutes."
test('a potato lasts five minutes unless the host picks another time', t => {
  assert.equal(defaultPotatoSeconds, 300);
  const room = potatoRoom(t, 1, undefined);
  assert.equal(room.ends - room.opened, 300000);
  assert.deepEqual(potatoDurations.map(clockWords), ['1 minute', '90 seconds', '2 minutes', '3 minutes', '5 minutes']);
  const summary = potatoSeconds => nightSettingsSummary({ mode: 'potato', settings: { potatoSeconds } });
  assert.match(summary(undefined), /1 potato.*5 minutes each/);
  assert.match(summary(90), /90 seconds each/);
  assert.match(summary(0), /Untimed practice/);
});
const expire = room => { room.ends = Date.now()-1; expireParty(room,quiet); };

test('five potatoes draw starts fairly, count a single catch at each deadline and preserve ties', t=>{
  const room=potatoRoom(t,5,180);
  const starters=new Set();
  for (let i=0;i<5;i++) {
    assert.equal(room.ends-room.opened,180000);
    if (i<3) starters.add(room.party.holder);
    const key=room.party.holder;
    const step=room.party.step;
    assert.equal(publicParty(room,'tv').match,true);
    assert.equal(publicParty(room,'tv').question,undefined);
    assert.equal(publicParty(room,key).question.correct,undefined);
    expire(room);
    assert.equal(publicParty(room,key).question,undefined);
    assert.equal(room.phase,i===4?'finished':'potato-break');
    expireParty(room,quiet);
    assert.equal([...room.party.catches.values()].reduce((a,b)=>a+b,0),i+1);
    assert.equal(submitParty(room,key,{game:1,action:'skip',step},quiet)[0],409);
    if (i<4) {
      advanceParty(room,quiet);
      assert.equal(room.index,i+1);
      assert.ok(room.party.step>step);
      assert.equal(submitParty(room,room.party.holder,{game:1,action:'skip',step},quiet)[0],409);
    }
  }
  assert.equal(starters.size,3);
  assert.deepEqual([...room.party.catches.values()].sort(),[1,2,2]);
  advanceParty(room,quiet);
  assert.equal(room.phase,'finished');
});

test('correct passes reach every connected phone, a skip keeps the holder and a break waits for reconnect',t=>{
  const room=potatoRoom(t,3,60);
  const visited=new Set([room.party.holder]);
  const deadline=room.ends;
  for (let i=0;i<2;i++) {
    const old=room.party.holder;
    assert.equal(submitParty(room,old,{game:1,action:'skip',step:room.party.step},quiet)[0],204);
    assert.equal(room.party.holder,old);
    assert.equal(submitParty(room,old,{game:1,action:'answer',option:room.party.question.correct,step:room.party.step},quiet)[0],204);
    visited.add(room.party.holder);
  }
  assert.equal(visited.size,3);
  assert.equal(room.ends,deadline);
  assert.equal(room.party.passes,2);
  expire(room);
  room.lastSeen.clear();
  advanceParty(room,quiet);
  assert.equal(room.phase,'potato-break');
  // Resume a saved intermission with a phone that reconnects and its turn history intact.
  const {data,images}=encodeRoom(room);
  const restored=decodeRoom(data,images);
  t.after(()=>stopDeadline(restored));
  for (const key of ['a','b']) restored.lastSeen.set(key,Date.now());
  advanceParty(restored,quiet);
  assert.equal(restored.phase,'party-potato');
  assert.equal(restored.index,1);
  assert.equal(restored.party.passes,0);
  assert.equal(restored.party.catches.size,1);
  assert.equal(restored.ends-restored.opened,60000);
});

test('all recorded Hot Potato start and minute calls fit the one-, two- and three-minute clocks', () => {
  for (const kind of ['start','minute']) {
    for (const [i, [, line]] of momentCalls.potato[kind].entries()) {
      const key = `react-potato-${kind}-${i+1}`;
      assert.ok(duoRecordings[key]?.length, key + ' has recorded caption timings');
      assert.doesNotMatch(line, /\b(halfway|half.way|two minutes|two-minute|120 seconds)\b/i, key);
    }
  }
});

test('results say how often each player was caught, never a score of nothing', t => {
  const words = room => [...room.players.values()].map(player => potatoFinish(room, player));
  const match = potatoRoom(t, 3, 60);
  match.party.catches = new Map([['id-a', 2], ['id-b', 1]]);
  assert.deepEqual(words(match), ['2 catches', '1 catch', '0 catches']);
  match.party.entrants.delete('id-c');
  assert.equal(words(match)[2], 'Watched');
  const single = potatoRoom(t, 1, 60);
  single.party.holder = 'b';
  assert.deepEqual(words(single), ['Safe', 'Caught', 'Safe']);
  assert.deepEqual(words(potatoRoom(t, 1, 0)), [undefined, undefined, undefined], 'practice has no result');

  const card = finish => playerFinish({ rank: 1, playerCount: 3, player: { score: 0, finish } }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(card('0 catches'), /YOU WERE CAUGHT 0 times/);
  assert.match(card('1 catch'), /YOU WERE CAUGHT 1 time /);
  assert.match(card('Safe'), /YOUR POTATO Safe this time/);
  for (const finish of ['0 catches', 'Safe']) assert.doesNotMatch(card(finish), /points|SCORE/);
});
