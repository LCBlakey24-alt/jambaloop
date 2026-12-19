import {phaseSeconds} from './public/play-controls.js';
import {randomInt} from 'node:crypto';
import {connectedPlayers,isConnected} from './room-presence.js';
import {clockExpired,stopDeadline,watchDeadline} from './room-clock.js';

import {debateScenarios} from './debate-scenarios.js';
import {afterHoursDebates} from './after-hours.js';
import {questionHistoryId} from './public/question-history.js';

const scenarioKey = id => 'debate:scene:'+id;
const buildMatchups = scenarios => scenarios.map(scenario => {
  const pairs = [];
  for (let left=0; left<scenario.choices.length; left++) {
    for (let right=left+1; right<scenario.choices.length; right++) {
      const key='debate:pair:'+scenario.id+':'+left+'-'+right;
      pairs.push({key, historyId:questionHistoryId(key), left, right});
    }
  }
  return {scenario, pairs};
});
// The family debates, and the adults-only After Hours debates (after-hours.js), used only when the host
// switches After Hours on for the room. The two are never mixed in one game.
const matchups = buildMatchups(debateScenarios);
const afterHoursMatchups = buildMatchups(afterHoursDebates);
const legacyTopics = new Map(matchups.filter(({scenario}) => scenario.legacy)
  .map(item => ['debate:'+item.scenario.legacy, item]));

const deviceMatchups = new Map([...matchups, ...afterHoursMatchups].flatMap(({scenario, pairs}) =>
  pairs.map(pair => [pair.historyId, {scenario:scenarioKey(scenario.id), pair:pair.key}])));

function remember(seen, key) {
  seen.delete(key);
  seen.add(key);
}

export function drawDebateScenario(seen, played, afterDark = false) {
  // Room history survives rematches and playlist changes. Each opaque ID
  // identifies one unordered pair and its scene, regardless of speaker order.
  const recency = new Map();
  let turn = 0;
  for (const key of seen) {
    const device = deviceMatchups.get(key);
    if (device) {
      recency.set(device.pair, ++turn);
      recency.set(device.scenario, turn);
      continue;
    }
    if (!key.startsWith('debate:')) continue;
    recency.set(key, ++turn);
    const old = legacyTopics.get(key);
    if (old) {
      recency.set(scenarioKey(old.scenario.id), turn);
      recency.set(old.pairs[0].key, turn);
    }
  }
  const available = (afterDark ? afterHoursMatchups : matchups)
    .filter(({scenario}) => !played.has(scenario.id) && !played.has(scenario.legacy))
    .map(({scenario, pairs}) => ({
      scenario, pairs,
      fresh: pairs.filter(pair => !recency.has(pair.key)).length,
      last: recency.get(scenarioKey(scenario.id)) ?? 0,
    }));
  // Prefer scenes with the largest share of unseen pairs. Among equally
  // fresh scenes sample from the older half so rematches change order.
  const best = Math.max(...available.map(item => item.fresh / item.pairs.length));
  const ranked = available.filter(item => item.fresh / item.pairs.length === best)
    .sort((a,b) => a.last-b.last);
  const cutoff = ranked[Math.floor((ranked.length-1)/2)].last;
  const pool = ranked.filter(item => item.last<=cutoff);
  const {scenario, pairs} = pool[randomInt(pool.length)];
  const oldest = Math.min(...pairs.map(pair => recency.get(pair.key) ?? 0));
  const fresh = pairs.filter(pair => (recency.get(pair.key) ?? 0) === oldest);
  const pair = fresh[randomInt(fresh.length)];
  const choices = [scenario.choices[pair.left], scenario.choices[pair.right]];
  if (randomInt(2)) choices.reverse();
  played.add(scenario.id);
  remember(seen, pair.historyId);
  return {id:scenario.id, premise:scenario.premise, choices, historyId:pair.historyId};
}

function openPitch(room,phase,publish){
  room.clockVersion=(room.clockVersion??0)+1;
 room.phase=phase;
 room.opened=Date.now();
 const seconds=phaseSeconds(room,'speech',60);
 room.ends=seconds?room.opened+seconds*1000:0;
 watchDeadline(room,()=>expireDebate(room,publish));
 publish(room);
}

// Up to twelve speakers, everyone speaks twice (twelve debates at most). A bigger group (up to 30 since
// 19 December 2026) speaks once each in pairs, so 30 players take 15 debates rather than 30. With an odd number the
// last speaker is paired with the first, who returns as a guest speaker whose side scores no points: everyone
// still has exactly one speech that can score.
export const DEBATE_TWICE_UP_TO = 12;
export function debatePlan(seats){
 const offsets=Array.from({length:seats},(_,i)=>i);
 if(seats<=DEBATE_TWICE_UP_TO)return {order:offsets.filter(i=>i%2===0).concat(offsets.filter(i=>i%2===1)),guestAt:-1};
 return {order:offsets.filter(i=>i%2===0),guestAt:seats%2?seats-1:-1};
}

export function startDebate(room,publish){
 if(room.index===0){
   room.debateSeats=connectedPlayers(room);
   for(let i=room.debateSeats.length-1;i>0;i--){
     const j=randomInt(i+1);
     [room.debateSeats[i],room.debateSeats[j]]=[room.debateSeats[j],room.debateSeats[i]];
   }
   room.debateTopics=new Set();
   const plan=debatePlan(room.debateSeats.length);
   room.debateOrder=plan.order;
   room.debateGuestAt=plan.guestAt;
   room.count=room.debateOrder.length;
 }
 const seats=room.debateSeats;
 const start=room.debateOrder[room.index];
 const scenario = drawDebateScenario(room.seen, room.debateTopics, Boolean(room.afterDark));
 room.party={type:'debate',scenario,speakers:[seats[start],seats[(start+1)%seats.length]],votes:new Map(),
   // The second speaker of an odd big group's last debate has already had their scoring speech.
   ...(start===room.debateGuestAt?{guest:1}:{})};
 openPitch(room,'debate-first',publish);
}

export function advanceDebate(room,publish){
 const p=room.party;
 if(room.phase==='debate-first')return openPitch(room,'debate-second',publish);
 if(room.phase==='debate-second'){
   stopDeadline(room);
   room.ends=0;
   room.phase='debate-vote';
 }else if(room.phase==='debate-vote'){
   const counts=[0,0];
   for(const side of p.votes.values())counts[side]++;
   p.counts=counts;
   const margin=Math.abs(counts[0]-counts[1]);
   const side=counts[0]>counts[1]?0:1;
   if(margin&&p.guest!==side){
     const winner=room.players.get(p.speakers[side]);
     winner.score+=margin;
     winner.wins++;
   }
   room.phase='debate-reveal';
 }else if(room.phase==='debate-reveal'){
   if(room.index+1<room.count){room.index++;return startDebate(room,publish);}
   room.phase='finished';
 }else return;
 publish(room);
}

export function expireDebate(room,publish){
 if(['debate-first','debate-second'].includes(room.phase)&&clockExpired(room))advanceDebate(room,publish);
}
export function debateReady(room,publish){
 if(room.phase!=='debate-vote'||!room.party.votes.size)return false;
 const p=room.party;
 for(const key of room.players.keys()){
   if(!p.speakers.includes(key)&&isConnected(room,key)&&!p.votes.has(key))return false;
 }
 advanceDebate(room,publish);
 return true;
}
export function voteDebate(room,key,data,publish){
 if(room.party?.type!=='debate')return [409,'The debate has not started.'];
 if(!room.players.has(key)||room.party.speakers.includes(key))return [403,'Only the audience votes.'];
 if(data?.game!==room.game||data.index!==room.index||room.phase!=='debate-vote'||room.party.votes.has(key))return [409,'This ballot is closed.'];
 if(data.action!=='vote'||![0,1].includes(data.option))return [400,'Choose one speaker.'];
 room.party.votes.set(key,data.option);
 if(!debateReady(room,publish))publish(room);
 return [204];
}
export function publicDebate(room,key){
 const p=room.party;
 if(p?.type!=='debate')return;
 // Older room snapshots store a three-string topic. Keep that wire format
 // alongside the named fields while restricting both to the actual draw.
 const {historyId,...scenario}=p.scenario ?? {premise:p.topic[0],choices:p.topic.slice(1,3),
   historyId:legacyTopics.get('debate:'+p.topic[0])?.pairs[0].historyId};
 return {type:p.type,scenario,historyId,topic:[scenario.premise,...scenario.choices],speakers:p.speakers.map(k=>room.players.get(k).name),
   mySide:p.speakers.indexOf(key),locked:p.votes.has(key),voted:p.votes.size,counts:p.counts,guest:p.guest};
}
