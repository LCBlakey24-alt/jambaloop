import {randomInt} from 'node:crypto';
import {captainCovers, isConnected} from './room-presence.js';
import {roomTask} from './room-clock.js';

// Each round is told in small steps (owner, 23 December 2026):
//   party-teams   who is on which track, with time to go and sit together
//   party-build   both teams pick a card, or write their own, for the same place in the sentence
//   party-placed  the TV shows one new prompt at a time: Track A's, then Track B's
//   party-judge   the Driver pulls the lever
//   party-reveal  the track that was hit
// How long each new prompt has the TV to itself.
export const FORK_REVEAL_MS = 7000;
// A player's own prompt: at most this many characters, and one each for every placement.
export const FORK_OWN_LENGTH = 70;
import {forkGoodCards, forkBadCards, forkScenes, forkStages} from './public/fork-cards.js';
import {forkSentenceDecks, forkSentenceStages, variedForkOffer} from './fork-sentence-cards.js';
import {v2ForkGood,v2ForkBad} from './creative-expansion-v2.js';
import {forkGoodV4,forkBadV4} from './creative-expansion-v4.js';
import {forkGoodV5,forkBadV5} from './creative-expansion-v5.js';
import {forkGoodV6,forkBadV6} from './creative-expansion-v6.js';
import {familyReplayForkGood, familyReplayForkBad} from './family-replay-expansion.js';
import {forkDepthFamilyGood, forkDepthFamilyBad} from './fork-depth-2026-11-30.js';
import {familyPartyDepthForkGood, familyPartyDepthForkBad} from './family-party-depth-2026-12-01.js';
import {forkDepth9FamilyGood, forkDepth9FamilyBad} from './fork-depth-2026-12-09.js';
import {afterDarkScenes, afterDarkGood, afterDarkBad, afterDarkStages} from './fork-after-dark.js';

const familyGood = Object.freeze([...forkGoodCards, ...v2ForkGood, ...forkGoodV4, ...forkGoodV5, ...forkGoodV6, ...familyReplayForkGood, ...forkDepthFamilyGood, ...familyPartyDepthForkGood, ...forkDepth9FamilyGood]);
const familyBad = Object.freeze([...forkBadCards, ...v2ForkBad, ...forkBadV4, ...forkBadV5, ...forkBadV6, ...familyReplayForkBad, ...forkDepthFamilyBad, ...familyPartyDepthForkBad, ...forkDepth9FamilyBad]);
export {familyGood as familyForkGoodCards, familyBad as familyForkBadCards};

// The adults-only After Dark deck replaces the family deck when the host has switched it on.
// A sealed room may already be halfway through an older noun-phrase round.
// Finish that sentence in the same grammar. The next round starts a new chain.
const stagesFor = room => room.party.sentenceChain ? forkSentenceStages
  : room.afterDark ? afterDarkStages : forkStages;
const scenesFor = room => room.afterDark ? afterDarkScenes : forkScenes;

// Each round has a new player Trolley Driver; all other players are
// randomly dealt into two balanced teams by the authoritative room server.
function deal(room, kind) {
  const edition = room.afterDark ? 'afterDark' : 'family';
  const bank = forkSentenceDecks[edition][kind] ?? (room.afterDark
    ? kind === 'bad' ? afterDarkBad : afterDarkGood
    : kind === 'bad' ? familyBad : familyGood);
  room.forkUsed ??= Object.create(null);
  room.forkUsed[kind] ??= new Set();
  const used = room.forkUsed[kind];
  let available = bank.filter(value => !used.has(value));
  const remaining = available.length < 6 ? available : [];
  if (available.length < 6) {
    used.clear();
    available = [...bank];
  }
  for(let i=available.length-1;i>0;i--) {
    const j=randomInt(i+1);
    [available[i],available[j]]=[available[j],available[i]];
  }
  const cards=variedForkOffer(available, remaining);
  for(const card of cards) used.add(card);
  return [cards.slice(0,3),cards.slice(3,6)];
}

function assignRoundRoles(room) {
  room.forkDriverOrder ??= [...room.players.keys()];
  const driverKey = room.forkDriverOrder[room.index % room.forkDriverOrder.length];
  for (const team of room.teams) {
    team.members = [];
    team.size = 0;
    team.roundPoints = 0;
    // Teams are reshuffled every round, so only individual points carry forward.
    team.score = 0;
  }
  delete room.players.get(driverKey).team;
  const competitors = [...room.players].filter(([key]) => key !== driverKey);
  for (let i=competitors.length-1;i>0;i--) {
    const j = randomInt(i+1);
    [competitors[i],competitors[j]] = [competitors[j],competitors[i]];
  }
  competitors.forEach(([key,player],index) => {
    const teamId = index % 2;
    player.team = teamId;
    const team = room.teams[teamId];
    team.size++;
    team.members.push({id:player.id,name:player.name});
  });
  return driverKey;
}

const ideasOf = (party, teamId) => party.ideas?.[teamId] ?? [];

const smallWord = /^(?:it|its|it[’']s|the|a|an|they|they[’']re|he|she|we|you|your|his|her|their|there|there[’']s|this|that|these|those|all|every|everyone|everything|everybody|nobody|nothing|no|none|only|one|some|someone|most|my|our|inside|now|on|in|at)(?=\s)/iu;

/**
 * A prompt typed by a player, made to fit its place in the track's sentence: "but" and "although" join it on, as they
 * do on the dealt cards, whether or not the player typed them. Returns '' when there is nothing to use.
 */
export function ownPrompt(text, slot) {
  if (typeof text !== 'string') return '';
  let words = text.normalize('NFKC').replace(/[\p{Cf}\p{Cc}]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (words.length > FORK_OWN_LENGTH) return '';
  if (slot) words = words.replace(/^[,;.\s]*(?:(?:and|but|although|though)(?=[\s,]|$)[\s,]*)+/iu, '');
  words = words.replace(/^[,;:.!?\s]+|[,;:.!?\s]+$/gu, '');
  if (!/[\p{L}\p{N}]/u.test(words)) return '';
  // A phone's keyboard puts a capital on the first word, which would land in the middle of the sentence.
  if (slot) return (slot === 1 ? ', but ' : ', although ') + words.replace(smallWord, word => word.toLowerCase());
  return words.replace(/^\p{Ll}(?=[^\s\p{Lu}]*(?:\s|$))/u, letter => letter.toLocaleUpperCase('en-GB'));
}

function eligibleVoters(room, votes) {
  let count = 0;
  for (const key of room.players.keys()) {
    if (key === room.party?.driverKey) continue;
    if (votes.has(key) || isConnected(room, key)) count++;
  }
  return count;
}

export function startForkRound(room, publish) {
  if (room.mode !== 'tracks' || room.teams.length !== 2) throw new Error('Fork in the Tracks requires two teams.');
  const driverKey = assignRoundRoles(room);
  const driverPlayer = room.players.get(driverKey);
  room.party = {
    type:'fork', sentenceChain:true, driverKey, driver:{id:driverPlayer.id,name:driverPlayer.name},
    step:0, placements:[[null,null,null],[null,null,null]],
    hands:deal(room,'opening'), ideas:[[],[]], votes:new Map(), judgeChoice:null, winner:null,
    scene:scenesFor(room)[room.index % scenesFor(room).length],
  };
  room.phase='party-teams';
  publish(room);
}

// Every option a team can vote for: its three dealt cards, then the prompts its own players wrote.
const optionsFor = (party, teamId) => [...party.hands[teamId], ...ideasOf(party,teamId).map(idea=>idea.text)];

function winningCard(votes, teamId, party, room) {
  const options=optionsFor(party,teamId);
  const choices=options.map(()=>0);
  let first=null;
  for(const [key,option] of votes) {
    if(room.players.get(key)?.team !== teamId)continue;
    if(first===null) first=option;
    choices[option]++;
  }
  const largest=Math.max(...choices);
  // In a tie the team's own writing beats a dealt card, then the first vote counts; if nobody is
  // connected, permit the host to keep the round moving using card 1.
  const written=largest ? choices.findIndex((count,index)=>index>2 && count===largest) : -1;
  const pick=written>2 ? written : first!==null && choices[first]===largest
    ? first : choices.indexOf(largest);
  return options[pick];
}

function lockPlacement(room, publish) {
  const party=room.party;
  if (!party || room.phase!=='party-build') return false;
  const slot=party.step;
  for(const team of room.teams) {
    const chosen=winningCard(party.votes,team.id,party,room);
    const destination=slot===1 ? 1-team.id : team.id;
    party.placements[destination][slot]=chosen;
  }
  party.votes=new Map();
  party.ideas=[[],[]];
  // Reveal beat: the new prompts take the TV one at a time; nobody picks again until
  // the host moves on or the beat times out.
  party.placedSlot=slot;
  party.showing=0;
  room.phase='party-placed';
  party.placedAt=Date.now();
  armForkReveal(room,publish);
  publish(room);
  return true;
}

// The reveal beat moves on by itself. Also re-armed when a room is brought back after a restart.
export function armForkReveal(room,publish) {
  const party=room.party;
  clearTimeout(room.forkTimer);
  if(!party||room.phase!=='party-placed')return;
  const game=room.game,index=room.index,slot=party.placedSlot,showing=party.showing;
  const left=Math.max(0,(party.placedAt??Date.now())+FORK_REVEAL_MS-Date.now());
  room.forkTimer=setTimeout(()=>roomTask(room,'fork reveal',()=>{
    if(room.game===game&&room.index===index&&room.party===party&&party.placedSlot===slot&&party.showing===showing)continuePlacement(room,publish);
  }),left);
  room.forkTimer.unref?.();
}

function continuePlacement(room, publish) {
  const party=room.party;
  if(!party || room.phase!=='party-placed') return false;
  clearTimeout(room.forkTimer);
  if(party.showing===0) {
    // Track A's prompt has been read: Track B's is next.
    party.showing=1;
    party.placedAt=Date.now();
    armForkReveal(room,publish);
    publish(room);
    return true;
  }
  if(party.placedSlot===2) {
    room.phase='party-judge';
  }else {
    party.step++;
    party.hands=deal(room,stagesFor(room)[party.step].kind);
    room.phase='party-build';
  }
  publish(room);
  return true;
}

export function forkReadyToLock(room) {
  if(room.phase!=='party-build' || !room.party?.votes?.size) return false;
  const votes=room.party.votes;
  if (votes.size < eligibleVoters(room,votes)) return false;
  // If a whole team is missing, don't auto-select on their behalf.
  return room.teams.every(team=>[...votes.keys()].some(key=>room.players.get(key)?.team===team.id));
}

export function advanceForkWhenReady(room,publish) {
  if(!forkReadyToLock(room))return false;
  return lockPlacement(room,publish);
}

export function advanceFork(room,publish) {
  if(room.phase==='party-teams') {
    // Everyone is sitting with their team, or the time to move is up.
    room.phase='party-build';
    publish(room);
    return true;
  }
  if(room.phase==='party-build') {
    // The host may close a placement even when a phone disconnects.
    if(lockPlacement(room,publish))return true;
  }
  if(room.phase==='party-placed') return continuePlacement(room,publish);
  if(room.phase==='party-reveal') {
    if(room.index+1<room.count) {
      room.index++;
      startForkRound(room,publish);
    }else {
      room.phase='finished';
      publish(room);
    }
    return true;
  }
  // During judging the host must choose a track to hit; no accidental skip.
  return false;
}

// The TV gives the verdict for a Trolley Driver who has gone; while the TV is gone too, the captain may
// (owner, 5 December 2026).
const mayJudgeForDriver=(room,key)=>key===room.host||captainCovers(room,key);

export function submitFork(room,key,data,publish) {
  const party=room.party;
  if(!party || party.type!=='fork')return [409,'The fork game has not started.'];
  if(data?.index !== room.index)return [409,'This round has already moved on.'];
  if(data.action==='card' && room.phase==='party-build') {
    const player=room.players.get(key);
    if(!player || ![0,1].includes(player.team))return [403,'Join one of the two teams to place a card.'];
    if(data.step!==party.step)return [409,'That placement has already ended.'];
    if(!Number.isInteger(data.option)||data.option<0||data.option>=optionsFor(party,player.team).length)
      return [400,'Select one of the cards.'];
    // A vote can be changed until the placement closes, so a team can come round to a prompt someone wrote.
    if(party.votes.get(key)===data.option)return [204];
    party.votes.delete(key);
    party.votes.set(key,data.option);
    if(!advanceForkWhenReady(room,publish))publish(room,true);
    return [204];
  }
  // A player's own prompt: only their team sees it until it is on the track, and it counts as their vote.
  if(data.action==='write' && room.phase==='party-build') {
    const player=room.players.get(key);
    if(!player || ![0,1].includes(player.team))return [403,'Join one of the two teams to write a prompt.'];
    if(data.step!==party.step)return [409,'That placement has already ended.'];
    party.ideas??=[[],[]];
    const ideas=party.ideas[player.team];
    if(ideas.some(idea=>idea.id===player.id))return [409,'You have already written one for this placement.'];
    const text=ownPrompt(data.text,party.step);
    if(!text)return [400,`Write a few words, up to ${FORK_OWN_LENGTH} letters.`];
    ideas.push({id:player.id,name:player.name,text});
    party.votes.delete(key);
    party.votes.set(key,2+ideas.length);
    if(!advanceForkWhenReady(room,publish))publish(room,true);
    return [204];
  }
  if(data.action==='judge' && room.phase==='party-judge') {
    if(key!==party.driverKey && !(mayJudgeForDriver(room,key) && !isConnected(room, party.driverKey)))
      return [403,'Only the current Trolley Driver can pull the lever.'];
    if(!Number.isInteger(data.track) || ![0,1].includes(data.track))
      return [400,'Choose Track A or Track B.'];
    const hit=data.track;
    const saved=1-hit;
    party.judgeChoice=hit;
    party.winner=saved;
    room.teams[saved].score+=1;
    room.teams[saved].roundPoints=1;
    room.teams[hit].roundPoints=0;
    for(const player of room.players.values()){
      if(player.team===saved){player.score+=100;player.wins++;}
    }
    room.phase='party-reveal';
    publish(room);
    return [204];
  }
  return [409,'This action is not available during the current trolley phase.'];
}

/** Votes so far for each of a team's options, in the order they are shown. */
function teamTally(room, team) {
  const counts=optionsFor(room.party,team).map(()=>0);
  for(const [key,option] of room.party.votes) if(room.players.get(key)?.team===team && option<counts.length) counts[option]++;
  return counts;
}
/** How many of a team are here and still to choose. */
const teamWaiting=(room,team)=>[...room.players].filter(([key,player])=>player.team===team && !room.party.votes.has(key) && isConnected(room,key)).length;

export function publicFork(room,key) {
  const party=room.party;
  if(!party || party.type!=='fork')return undefined;
  const player=room.players.get(key);
  const team=player?.team;
  const choosing=room.phase==='party-build' && [0,1].includes(team);
  const placing=room.phase==='party-placed';
  // Track B's new prompt is not in anyone's state until the TV gets to it. (A copy from before 23 December 2026 has
  // no `showing`: it shows both, as it did then.)
  const held=placing && party.showing===0 ? party.placedSlot : -1;
  const mates=side=>[...room.players.values()].filter(entry=>entry.team===side).map(entry=>({id:entry.id,name:entry.name,avatar:entry.avatar}));
  return {
    type:'fork', sentenceChain:Boolean(party.sentenceChain),
    scene:party.scene,
    step:party.step,
    placed:placing ? party.placedSlot : undefined,
    showing:placing ? party.showing : undefined,
    sides:room.phase==='party-teams' ? [mates(0),mates(1)] : undefined,
    stage:room.phase==='party-build' ? stagesFor(room)[party.step] : null,
    afterDark:Boolean(room.afterDark),
    placements:party.placements.map((arr,track)=>arr.map((card,slot)=>track===1 && slot===held ? null : card)),
    // Private to the player's own team: its cards, the prompts it wrote and how its vote stands.
    hand:choosing ? [...party.hands[team]] : undefined,
    ideas:choosing ? ideasOf(party,team).map(({id,name,text})=>({id,name,text})) : undefined,
    tally:choosing ? teamTally(room,team) : undefined,
    waitingFor:choosing ? teamWaiting(room,team) : undefined,
    pick:choosing ? party.votes.get(key) : undefined,
    wrote:choosing ? ideasOf(party,team).some(idea=>idea.id===player.id) : undefined,
    ownLength:choosing ? FORK_OWN_LENGTH : undefined,
    voted:party.votes.has(key),
    submissions:party.votes.size,
    responseTarget:room.phase==='party-build' ? eligibleVoters(room,party.votes) : 0,
    driver:party.driver,
    driverTurn:key===party.driverKey,
    driverConnected:isConnected(room,party.driverKey),
    canJudge:key===party.driverKey || (mayJudgeForDriver(room,key) && !isConnected(room,party.driverKey)),
    judge:key===party.driverKey,
    team,
    hit:party.judgeChoice,
    saved:party.winner,
    revealMs:FORK_REVEAL_MS,
    allPlaced:room.phase==='party-judge'||room.phase==='party-reveal'||room.phase==='finished',
  };
}
