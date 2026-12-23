import {defaultPotatoSeconds,phaseTimerField,phaseSeconds,potatoGridSize} from './public/play-controls.js';
import {advanceGridGambit, expireGridQuestion, publicGridGambit, startGridGambit, submitGridGambit} from './grid-gambit.js';
import {startMoreLess,advanceMoreLess,voteMoreLess,publicMoreLess,moreLessReady} from './more-less.js';
import { clockExpired, stopDeadline, watchDeadline, questionLead } from './room-clock.js';
import { hasLead } from './public/question-lead.js';
import { captainCovers, connectedPlayers, holdUnlessReady, holdWhileShortHanded, isConnected, responseTarget, shortHandedCount } from './room-presence.js';
import { lockPotatoEntrants, potatoContenders, potatoEntrant } from './potato-results.js';
import { randomInt } from 'node:crypto';
import { makeQuestions } from './questions.js';
import { symbolRound } from './quiz-race.js';
import { rememberTriviaFact } from './related-trivia-facts.js';
import {v2Bluff} from './creative-expansion-v2.js';
import {bluffV4} from './creative-expansion-v4.js';
import {bluffV5} from './creative-expansion-v5.js';
import {bluffV6} from './bluff-prompts-v6.js';
import {bluffV7} from './bluff-prompts-v7.js';
import {bluffV8} from './bluff-prompts-v8.js';
import {familyReplayBluffs} from './family-replay-expansion.js';
import {familyDepthBluffs} from './family-depth-2026-12-01.js';
import {questionHistoryId} from './public/question-history.js';
import {bluffHint} from './bluff-hints.js';
import {afterHoursBluffs} from './after-hours.js';

import { partyModes, socialModes } from './public/game-config.js';
import { startSocialRound, advanceSocial, submitSocial, publicSocial, advanceSocialWhenReady } from './social-games.js';
import {startForkRound, advanceFork, submitFork, publicFork, advanceForkWhenReady} from './fork-game.js';
import {startSamePageRound, advanceSamePage, submitSamePage, publicSamePage, advanceSamePageWhenReady} from './same-page.js';
import {startSpotlightGame,advanceSpotlight,submitSpotlight,publicSpotlight,spotlightWhenReady} from './spotlight-wheel.js';
import {startBrainGame,advanceBrain,advanceBrainWhenReady,submitBrain,publicBrain} from './brain-ladder.js';
import {startTopAnswersRound,advanceTopAnswers,advanceTopAnswersWhenReady,submitTopAnswers,publicTopAnswers} from './top-answers.js';
import {startRareRound,advanceRare,advanceRareWhenReady,submitRare,publicRare} from './rare-find.js';
import {startShade,advanceShade,advanceShadeWhenReady,submitShade,publicShade} from './shade-game.js';
import {startLook,advanceLook,expireLook,submitLook,publicLook} from './dont-look.js';
import {startCatchUp,advanceCatchUp,expireCatchUp,submitCatchUp,publicCatchUp} from './catch-up.js';
import {startBloodmoon,advanceBloodmoon,expireBloodmoon,submitBloodmoon,publicBloodmoon,bloodmoonWhenReady} from './bloodmoon.js';
import {startSketchRound,advanceSketch,expireSketch,submitSketch,publicSketch,sketchReady} from './sketch-sprint.js';
import {startDebate,advanceDebate,expireDebate,voteDebate,publicDebate,debateReady} from './debate.js';
import {startEdge,advanceEdge,expireEdge,submitEdge,publicEdge,edgeReady} from './edge-room.js';
export { partyModes };
const prompts = Object.freeze([
  'Name something you might find under a sofa.',
  'Name a strange thing to bring to a picnic.',
  'What would you buy first if you won a small lottery prize?',
  'Name something you would hate to drop in a swimming pool.',
  'Name a food that is difficult to eat neatly.',
  'What might you find at the bottom of a school bag?',
  'Name something people forget to pack for a holiday.',
  'What would make a bad alarm clock sound?',
  'Name something you might borrow from a neighbour.',
  'Name an awkward thing to carry on a bus.',
  'What would you bring to a power cut?',
  'Name something a dog might steal.',
  'Name something you would not want to find in your cereal.',
  'What would make a terrible prize at a school fair?',
  'Name something you could accidentally leave on a train.',
  'What would be an odd thing to keep in a desk drawer?',
  'Name something a pirate might bring to a birthday party.',
  'What is a ridiculous reason to cancel a picnic?',
  'Name something you would be embarrassed to drop in a shop.',
  'What might a magician keep in their kitchen?',
  'Name a strange thing to put on top of a birthday cake.',
  'What would make an awkward present for your neighbour?',
  'Name a silly thing to wear to a job interview.',
  'What might be hidden inside a mysterious parcel?',
  'Name something that could interrupt a wedding ceremony.',
  'What would be an unusual object to find in a library?',
  'Name a terrible item to use as a bookmark.',
  'What might a superhero forget to take to work?',
  ...v2Bluff,
  ...bluffV4,
  ...bluffV5,
  ...bluffV6,
  ...bluffV7,
  ...familyReplayBluffs,
  ...familyDepthBluffs,
  ...bluffV8,
]);
export {prompts as familyBluffPrompts};
export const bluffPromptCount = prompts.length;
// How long the TV shows the vote count before the bluffer is unmasked. The server holds the name back until then.
const BLUFF_UNMASK_MS = process.env.BLUFF_UNMASK_MS === undefined ? 5000 : Math.max(0, Number(process.env.BLUFF_UNMASK_MS) || 0);
// The bluffer's points for fooling players are capped at three players' worth (owner, 1 December 2026: no
// massive advantage). Rooms of up to four players are unchanged; in a ten-player room the bluffer's best round
// is 250 rather than 550 against 100 for a correct voter, and every guide line stays true up to the cap.
export const bluffScores = Object.freeze({ spotted: 100, escaped: 100, fooled: 50, fooledCap: 150 });

const random = list => list[randomInt(list.length)];

/**
 * Spot the Bluff replies are tidied the same way for everyone before they go on the TV, so how somebody types
 * (a capital letter, a closing full stop, double spaces, a pasted invisible character) never marks out a writer.
 * The words are kept: only the first letter is raised (not in a first word like "iPhone"), and one closing full
 * stop is dropped ("..." stays).
 */
export function bluffReply(text) {
  if (typeof text !== 'string') return '';
  const tidy = text.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/\s+/g, ' ').trim().replace(/(?<!\.)\.$/u, '').trimEnd();
  // A first word that already has a capital inside it ("iPhone", "eBay") is a name: leave it as typed.
  return tidy.replace(/^\p{Ll}(?=[^\s\p{Lu}]*(?:\s|$))/u, letter => letter.toLocaleUpperCase('en-GB'));
}

// Keep only a short queue in the room. Every queued option and answer key
// travels in each sealed recovery snapshot. The normal history-aware dealer
// refills it as needed, even during an unusually long practice game.
const potatoBatchSize = 96;
/** Find the symbol: how long the grid is covered after a wrong tap. The server refuses taps until it has passed. */
export const potatoFreezeMs = 1500;
const findsSymbols = room => room.potatoStyle === 'symbols';
/** What the holder has to do next: a question, or a fresh grid of symbols (the Symbol Dash set, never the same target twice running). */
function potatoQuestion(room) {
  room.party.frozenUntil = undefined;
  if (findsSymbols(room)) {
    room.party.question = symbolRound(potatoGridSize(room.party.passes), room.party.question?.target);
    room.party.step++;
    return;
  }
  if (!room.party.pool.length) room.party.pool = makeQuestions('mixed', potatoBatchSize, room.seen, 'choice', room.includeChristmas, 'standard', room.questionDifficulty);
  room.party.question = room.party.pool.shift();
  rememberTriviaFact(room.seen, room.party.question.prompt);
  room.party.step++;
}

function shuffleBluffRoles(keys) {
  const order=[...keys];
  for(let i=order.length-1;i>0;i--){
    const j=randomInt(i+1);
    [order[i],order[j]]=[order[j],order[i]];
  }
  return order;
}

// Build each immutable prompt index once, lazily. No room or player input
// enters the cache, and After Hours is never mixed into the family deck.
const bluffDecks=new WeakMap();
function bluffDeck(bank) {
  if(!bluffDecks.has(bank)){
    const cards=bank.map(prompt=>({prompt,id:questionHistoryId(prompt),hint:bluffHint(prompt)}));
    const byHistory=new Map();
    for(const card of cards){
      byHistory.set(card.prompt,card);
      byHistory.set(card.id,card);
    }
    bluffDecks.set(bank,{cards,byHistory});
  }
  return bluffDecks.get(bank);
}

function startBluffRound(room,publish) {
  const keys=connectedPlayers(room);
  if(keys.length<3){
    // This round cannot be fair with fewer than three active seats.
    room.phase='finished';
    publish(room);
    return;
  }
  if(room.index===0)room.bluffStats=new Map();
  // The first queued player who is here bluffs. Someone briefly away keeps their place, and the
  // queue carries into a rematch, so players who have not bluffed yet go first in the next match.
  const queue=(room.bluffQueue??[]).filter(key=>room.players.has(key));
  if(!queue.some(key=>keys.includes(key))){
    const cycle=shuffleBluffRoles(keys);
    // The last person in the old cycle shouldn't immediately bluff again.
    // Swap with a random other seat, preserving one turn per person.
    if(cycle.length>1&&room.players.get(cycle[0]).id===room.previousBlufferId){
      const other=randomInt(1,cycle.length);
      [cycle[0],cycle[other]]=[cycle[other],cycle[0]];
    }
    queue.push(...cycle);
  }
  room.bluffQueue=queue;
  const liar=queue.splice(queue.findIndex(key=>keys.includes(key)),1)[0];
  room.previousBlufferId=room.players.get(liar).id;
  const {cards,byHistory}=bluffDeck(room.afterDark?afterHoursBluffs:prompts);
  const fresh=cards.filter(card=>!room.seen.has(card.prompt)&&!room.seen.has(card.id));
  let next;
  if(fresh.length){
    // Vary the kind of answer the bluffer has to fake, keeping fresh prompts first.
    const different=fresh.filter(item=>item.hint!==room.previousBluffHint);
    next=random(different.length?different:fresh);
  }else{
    // Recycle the oldest prompt. Old rooms can hold text and returning devices use IDs.
    for(const id of room.seen)if(byHistory.has(id)){next=byHistory.get(id);break;}
  }
  const {id,prompt,hint}=next;
  room.previousBluffHint=hint;
  room.seen.delete(prompt);
  room.seen.delete(id);
  room.seen.add(id);
  room.party={liar,prompt,replies:new Map(),votes:new Map(),earned:new Map()};
  room.phase='party-write';
  publish(room);
}

// Points are worked out when the vote closes but only added at the unmasking: a score that jumped
// during the count would tell the room who the bluffer is.
function settleBluff(room) {
  const party=room.party;
  if(!party?.earned||party.settled||party.unmaskAt===undefined||Date.now()<party.unmaskAt)return;
  party.settled=true;
  for(const [key,points] of party.earned){const player=room.players.get(key);if(player)player.score+=points;}
}

// The unmasking lands by itself. Also re-armed when a room is brought back after a restart.
export function armBluffUnmask(room,publish) {
  const party=room.party;
  if(BLUFF_UNMASK_MS<=0||room.mode!=='bluff'||room.phase!=='party-reveal'||!party||party.settled||party.unmaskAt===undefined)return;
  setTimeout(()=>{if(room.party===party&&room.phase==='party-reveal'){settleBluff(room);publish(room);}},Math.max(0,party.unmaskAt-Date.now())+60).unref();
}

// Players still expected to vote: everyone who has voted, plus each connected player who has someone
// else's reply to vote for. A player whose own reply is the only one has no legal vote to cast.
function bluffVoteTarget(room) {
  const party=room.party;
  let total=0;
  for(const key of room.players.keys()){
    if(party.votes.has(key)||(isConnected(room,key)&&[...party.replies.keys()].some(other=>other!==key)))total++;
  }
  return total;
}

function advanceBluff(room,publish) {
  const party=room.party;
  if(!party)return;
  // With no replies there is nothing to discuss or vote on: count the (empty) vote straight away.
  if(['party-write','bluff-discuss'].includes(room.phase)&&!party.replies.size)room.phase='party-vote';
  if(room.phase==='party-write'){
    room.phase=room.bluffDiscussion ? 'bluff-discuss' : 'party-vote';
  }else if(room.phase==='bluff-discuss'){
    room.phase='party-vote';
  }else if(room.phase==='party-vote'){
    // The bluffer votes too, so the room cannot tell who has not voted, but that ballot is cover: it is not
    // counted. Otherwise the bluffer could tie the vote on someone else and escape when most of the room
    // spotted them (playthrough, 6 December 2026: 4 of 7 voters right, bluffer escaped with the maximum).
    const totals=new Map();
    for(const [key,vote] of party.votes)if(key!==party.liar)totals.set(vote,(totals.get(vote)??0)+1);
    const liarId=room.players.get(party.liar).id;
    const liarVotes=totals.get(liarId)??0;
    party.caught=liarVotes>0&&[...totals].every(([id,count])=>id===liarId||count<liarVotes);
    party.totals=totals;
    party.correctVotes=0;
    for(const [key,vote] of party.votes){
      if(vote!==liarId)continue;
      const player=room.players.get(key);
      party.earned.set(key,bluffScores.spotted);
      party.correctVotes++;
    }
    party.escaped=!party.caught&&totals.size>0&&party.replies.has(party.liar);
    // The bluffer scores for every player they fooled, and a bonus for getting away with it.
    party.fooled=party.replies.has(party.liar)?[...party.votes].filter(([key,vote])=>key!==party.liar&&vote!==liarId).length:0;
    const bluffPoints=Math.min(party.fooled*bluffScores.fooled,bluffScores.fooledCap)+(party.escaped?bluffScores.escaped:0);
    party.bluffPoints=bluffPoints;
    if(bluffPoints){
      party.earned.set(party.liar,(party.earned.get(party.liar)??0)+bluffPoints);
    }
    // Whoever drew the most votes: the room's suspect, shown before the truth.
    const most=Math.max(0,...totals.values());
    party.suspects=most?[...totals].filter(([,count])=>count===most).map(([id])=>id):[];
    // Running records for the end-of-game titles.
    const stats=room.bluffStats??=new Map();
    const record=key=>{if(!stats.has(key))stats.set(key,{spotted:0,fooled:0,escapes:0});return stats.get(key);};
    for(const [key,vote] of party.votes)if(vote===liarId)record(key).spotted++;
    record(party.liar).fooled+=party.fooled;
    if(party.escaped)record(party.liar).escapes++;
    party.unmaskAt=Date.now()+BLUFF_UNMASK_MS;
    room.phase='party-reveal';
    settleBluff(room);
    armBluffUnmask(room,publish);
  }else if(room.phase==='party-reveal'){
    // Nobody can skip past the unmasking: the next round waits for it.
    if(party.unmaskAt!==undefined&&!party.settled)return;
    if(room.index+1<room.count){
      if(holdWhileShortHanded(room,party,3)){publish(room);return;}
      room.index++;
      return startBluffRound(room,publish);
    }
    room.phase='finished';
  }else return;
  publish(room);
}

export function startParty(room, publish) {
  if (room.mode === 'edge') return startEdge(room, publish);
  if (room.mode === 'gridgambit') return startGridGambit(room, publish);
  if(room.mode === 'moreless') return startMoreLess(room,publish);
  if(room.mode==='debate')return startDebate(room,publish);
  if(room.mode==='catchup')return startCatchUp(room,publish);
  if(room.mode==='dontlook')return startLook(room,publish);
  if(room.mode==='shade')return startShade(room,publish);
  if(room.mode==='bloodmoon')return startBloodmoon(room,publish);
  if(room.mode==='sketch')return startSketchRound(room,publish);
  if (room.mode === 'rare') return startRareRound(room,publish);
  if (room.mode === 'topanswers') return startTopAnswersRound(room,publish);
  if (room.mode === 'brain') return startBrainGame(room,publish);
  if (room.mode === 'spotlight') return startSpotlightGame(room,publish);
  if (room.mode === 'samepage') return startSamePageRound(room, publish);
  if (room.mode === 'tracks') return startForkRound(room,publish);
  if (room.mode === 'bluff') return startBluffRound(room,publish);
  if (socialModes.includes(room.mode)) return startSocialRound(room, publish);
  // The entrants are locked as the first potato starts (potato-results.js): only they hold, place or earn stars.
  room.party = { pool: [], step: 0, rescues: 0, starts: new Map(), catches: new Map(), turns: new Map(), entrants: lockPotatoEntrants(room) };
  startPotato(room, publish);
}

// Random among the least-used connected seats. Rejoining preserves a player's turn count. `avoid` (the player just
// caught) is passed over when someone else is equally due, so nobody is caught and then handed the next potato.
function nextHolder(keys, counts, avoid) {
  const minimum = Math.min(...keys.map(key => counts.get(key) ?? 0));
  const due = keys.filter(key => (counts.get(key) ?? 0) === minimum);
  const holder = random(due.length > 1 ? due.filter(key => key !== avoid) : due);
  counts.set(holder, minimum + 1);
  return holder;
}

function startPotato(room, publish) {
  room.clockVersion=(room.clockVersion??0)+1;
  const party = room.party;
  // Before the first potato there is no holder yet; after it, `holder` is still whoever held it at the end.
  party.holder = nextHolder(potatoContenders(room), party.starts, party.holder);
  party.turns.set(party.holder, (party.turns.get(party.holder) ?? 0) + 1);
  party.passes = 0;
  party.last = undefined;
  potatoQuestion(room);
  room.opened = Date.now();
  room.ends = room.potatoSeconds === 0 ? 0 : room.opened + (room.potatoSeconds ?? defaultPotatoSeconds) * 1000;
  room.phase = 'party-potato';
  watchDeadline(room, () => expireParty(room, publish));
  publish(room);
}

/**
 * Host-only recovery when a holder has genuinely dropped off after the reconnect grace.
 * No one can use this to bypass an active holder, paused game, or expired timer.
 */
export function rescuePotato(room, publish) {
  if(room.mode!=='potato'||room.phase!=='party-potato'||!room.party) return [409,'Hot Potato is not active.'];
  if(room.pausedAt) return [409,'Resume the timer before moving the potato.'];
  if(clockExpired(room)){expireParty(room,publish);return [409,'Hot Potato has ended.'];}
  const oldHolder=room.party.holder;
  if(isConnected(room,oldHolder))return [409,'The holder is still connected or within their reconnection grace period.'];
  const recipients=potatoContenders(room).filter(key=>key!==oldHolder);
  if(!recipients.length)return [409,'No other connected players are available.'];
  room.party.holder=nextHolder(recipients, room.party.turns ??= new Map());
  room.party.rescues=(room.party.rescues??0)+1;
  room.party.last={id:room.players.get(oldHolder).id,result:'rescue'};
  potatoQuestion(room);
  publish(room);
  return [204];
}

// Phase clocks are armed once on entry, never restarted by answers or presence updates.
export function syncPartyTimer(room, publish) {
  const field=phaseTimerField(room.mode,room.phase);
  if(!field?.optional) {
    if(room.phaseClock){
      delete room.phaseClock;
      // Native phase entry has already installed its own clock before publish.
      if(!field){stopDeadline(room);room.ends=0;room.pausedAt=0;}
    }
    return;
  }
  const marker=[room.game,room.index,room.phase,room.party?.step??'',room.party?.turn??''].join('/');
  if(room.phaseClock===marker)return;
  stopDeadline(room);
  room.phaseClock=marker;
  room.pausedAt=0;
  room.clockVersion=(room.clockVersion??0)+1;
  room.opened=Date.now()+(hasLead(room.phase)?questionLead():0);
  const seconds=phaseSeconds(room,field.id);
  room.ends=seconds?room.opened+seconds*1000:0;
  watchDeadline(room,()=>expireParty(room,publish));
}

export function expireParty(room, publish) {
  if(phaseTimerField(room.mode,room.phase)?.optional && clockExpired(room)){
    if(room.mode==='gridgambit')return expireGridQuestion(room,publish);
    return advanceParty(room,publish);
  }
  if(room.mode==='edge')return expireEdge(room,publish);
  if(room.mode==='debate')return expireDebate(room,publish);
  if(room.mode==='catchup')return expireCatchUp(room,publish);
  if(room.mode==='dontlook')return expireLook(room,publish);
  if(room.mode==='bloodmoon')return expireBloodmoon(room,publish);
  if(room.mode==='sketch')return expireSketch(room,publish);
  if (room.phase === 'party-potato' && clockExpired(room)) {
    const catches = room.party.catches ??= new Map();
    const id = room.players.get(room.party.holder).id;
    catches.set(id, (catches.get(id) ?? 0) + 1);
    room.phase = room.index + 1 < room.count ? 'potato-break' : 'finished';
    stopDeadline(room);
    publish(room);
  }
}

export function advanceParty(room, publish) {
  if(room.mode==='potato' && room.potatoSeconds===0 && room.phase==='party-potato'){
    room.phase=room.index+1<room.count?'potato-break':'finished';
    room.ends=0;stopDeadline(room);publish(room);return;
  }
  if (room.mode === 'gridgambit') return advanceGridGambit(room, publish);
  if (room.mode === 'edge') return advanceEdge(room, publish);
  if (room.mode === 'potato' && room.phase === 'potato-break') {
    // A potato never starts with one player. The first press waits for a second phone; if nobody comes back,
    // a deliberate second press ends the match on the catches so far, so the room is never stuck at the break.
    // Only entrants count: a seat that was away when the match started watches it (potato-results.js).
    if (holdUnlessReady(room.party, potatoContenders(room).length >= 2)) return;
    if (potatoContenders(room).length < 2) { room.phase = 'finished'; publish(room); return; }
    room.index++;
    return startPotato(room, publish);
  }
  if(room.mode === 'moreless') return advanceMoreLess(room,publish);
  if(room.mode==='debate')return advanceDebate(room,publish);
  if(room.mode==='catchup')return advanceCatchUp(room,publish);
  if(room.mode==='dontlook')return advanceLook(room,publish);
  if(room.mode==='shade')return advanceShade(room,publish);
  if(room.mode==='bloodmoon')return advanceBloodmoon(room,publish);
  if(room.mode==='sketch')return advanceSketch(room,publish);
  if (room.mode === 'rare') return advanceRare(room,publish);
  if (room.mode === 'topanswers') return advanceTopAnswers(room,publish);
  if (room.mode === 'brain') return advanceBrain(room,publish);
  if (room.mode === 'spotlight') return advanceSpotlight(room,publish);
  if (room.mode === 'samepage') return advanceSamePage(room, publish);
  if (room.mode === 'tracks') return advanceFork(room,publish);
  if (room.mode === 'bluff') return advanceBluff(room,publish);
  if (socialModes.includes(room.mode)) return advanceSocial(room, publish);
}

export function submitParty(room, key, data, publish, notify) {
  if(room.pausedAt)return [409,'The timer is paused. Resume before playing.'];
  if(clockExpired(room)){expireParty(room,publish);return [409,'Time is up.'];}
  if (room.mode === 'gridgambit') return submitGridGambit(room, key, data, publish);
  if (room.mode === 'edge') return submitEdge(room, key, data, publish);
  if(room.mode === 'moreless') return voteMoreLess(room,key,data,publish);
  if(room.mode==='debate')return voteDebate(room,key,data,publish);
  if(room.mode==='catchup')return submitCatchUp(room,key,data,publish);
  if(room.mode==='dontlook')return submitLook(room,key,data,publish);
  if(room.mode==='shade')return submitShade(room,key,data,publish);
  if(room.mode==='bloodmoon')return submitBloodmoon(room,key,data,publish,notify);
  if(room.mode==='sketch')return submitSketch(room,key,data,publish);
  expireParty(room, publish);
  if (room.mode === 'rare') {
    if (data?.game !== room.game) return [409,'This game has moved on.'];
    return submitRare(room,key,data,publish);
  }
  if (room.mode === 'tracks') {
    if (data?.game !== room.game) return [409,'This game has moved on.'];
    return submitFork(room,key,data,publish);
  }
  if (!room.players.has(key)) return [403, 'Join as a player to take a turn.'];
  if (data?.game !== room.game) return [409, 'This game has moved on.'];
  if (room.mode === 'topanswers') return submitTopAnswers(room,key,data,publish);
  if (room.mode === 'brain') return submitBrain(room,key,data,publish);
  if (room.mode === 'spotlight') return submitSpotlight(room,key,data,publish);
  if (room.mode === 'samepage') return submitSamePage(room, key, data, publish);
  if (socialModes.includes(room.mode) && room.party) return submitSocial(room, key, data, publish);
  const party = room.party;
  if (room.mode === 'bluff' && data.index !== room.index) return [409, 'This Bluff round has moved on.'];
  if (room.phase === 'party-write' && data.action === 'write') {
    const reply = bluffReply(data.text);
    if (!reply || reply.length > 100) return [400, 'Enter a reply of 1 to 100 characters.'];
    if (!party.replies.has(key)) party.replies.set(key, reply);
    if (!advancePartyWhenReady(room, publish)) publish(room, true);
    return [204];
  }
  if (room.phase === 'party-vote' && data.action === 'vote') {
    const voter = room.players.get(key);
    if (data.id === voter.id || ![...room.players].some(([candidate,player]) => party.replies.has(candidate)&&player.id === data.id)) {
      return [400, 'Vote for another player who submitted a reply.'];
    }
    if (!party.votes.has(key)) party.votes.set(key, data.id);
    if (!advancePartyWhenReady(room, publish)) publish(room, true);
    return [204];
  }
  if (room.phase === 'party-potato' && ['skip', 'answer'].includes(data.action)) {
    if (room.pausedAt) return [409, 'The timer is paused. Try again when it resumes.'];
    if (key !== party.holder || data.step !== party.step) return [409, 'The potato or question has moved on.'];
    if (findsSymbols(room)) {
      if (data.action === 'skip') return [400, 'Find the symbol to pass the potato.'];
      if (Date.now() < party.frozenUntil) return [409, 'Wrong symbol. Wait a moment, then try again.'];
    }
    if (data.action === 'answer' && (!Number.isInteger(data.option) || data.option < 0 || data.option >= party.question.options.length)) {
      return [400, 'Choose one of the answers.'];
    }
    const passed = data.action === 'answer' && data.option === party.question.correct;
    if (passed) {
      const recipients = potatoContenders(room).filter(other => other !== key);
      if (recipients.length) {
        party.holder = nextHolder(recipients, party.turns ??= new Map());
        party.passes++;
      }
      party.last = { id: room.players.get(key).id, result: recipients.length ? 'pass' : 'alone' };
    } else party.last = { id: room.players.get(key).id, result: data.action === 'skip' ? 'skip' : 'miss' };
    potatoQuestion(room);
    if (findsSymbols(room) && !passed) party.frozenUntil = Date.now() + potatoFreezeMs;
    publish(room);
    return [204];
  }
  return [409, 'This action is no longer available.'];
}

/**
 * Who has sent in their answer or vote this step, as public player ids. The TV
 * lights up their picture. It says who has answered, never what they answered,
 * and in Spot the Bluff the bluffer writes too, so it gives no role away.
 */
export function partyWhoIsIn(room) {
  const party = room.party;
  if (!party || !['bluff', 'punchline', 'cards', 'samepage', 'rare'].includes(room.mode)) return undefined;
  const writing = ['party-write', 'rare-write'].includes(room.phase);
  const voting = room.phase === 'party-vote';
  const sent = writing ? party.entries ?? party.replies : voting ? party.votes : undefined;
  if (!(sent instanceof Map)) return undefined;
  return [...sent.keys()].map(key => room.players.get(key)?.id).filter(Boolean);
}

export function publicParty(room, key) {
  if (room.mode === 'gridgambit') return publicGridGambit(room, key);
  if (room.mode === 'edge') return publicEdge(room, key);
  if(room.mode === 'moreless') return publicMoreLess(room,key);
  if(room.mode==='debate')return publicDebate(room,key);
  if(room.mode==='catchup')return publicCatchUp(room,key);
  if(room.mode==='dontlook')return publicLook(room,key);
  if(room.mode==='shade')return publicShade(room,key);
  if(room.mode==='bloodmoon')return publicBloodmoon(room,key);
  if(room.mode==='sketch')return publicSketch(room,key);
  if (room.mode === 'rare') return publicRare(room,key);
  if (room.mode === 'topanswers') return publicTopAnswers(room,key);
  if (room.mode === 'brain') return publicBrain(room,key);
  if (room.mode === 'spotlight') return publicSpotlight(room,key);
  if (room.mode === 'samepage') return publicSamePage(room, key);
  if (room.mode === 'tracks') return publicFork(room,key);
  const party = room.party;
  if (!party) return;
  if (socialModes.includes(room.mode)) return publicSocial(room, key);
  const players = room.players;
  if (room.mode === 'potato') {
    const holder = players.get(party.holder);
    const { correct, ...question } = party.question;
    // What to do is private to the holder. A grid of symbols goes out as its tiles and the one to find, never the matching square.
    const theirs = room.phase === 'party-potato' && key === party.holder;
    const symbols = Array.isArray(question.tiles);
    return {
      practice: room.potatoSeconds === 0,
      match: room.count > 1 || undefined,
      holder: { id: holder.id, name: holder.name, avatar: holder.avatar },
      // Everyone in join order, so seats round the TV circle never reshuffle.
      // `watching`: away when the match started, so not in it (potato-results.js). Never placed or named a winner.
      seats: [...players.entries()].map(([seatKey, seat]) => ({ id: seat.id, name: seat.name, avatar: seat.avatar, connected: isConnected(room, seatKey), catches: party.catches?.get(seat.id) ?? 0,
        ...(potatoEntrant(room, seat) ? {} : { watching: true }) })),
      holding: key === party.holder,
      step: party.step, passes: party.passes, rescues: party.rescues??0, last: party.last,
      holderConnected: key===room.host ? isConnected(room,party.holder) : undefined,
      canRescue: (key===room.host || captainCovers(room,key)) && room.phase==='party-potato' && !room.pausedAt && !clockExpired(room) && !isConnected(room,party.holder)
        && potatoContenders(room).some(other=>other!==party.holder),
      question: theirs && !symbols ? question : undefined,
      symbols: theirs && symbols ? { target: question.target, tiles: question.tiles } : undefined,
      frozenFor: theirs && symbols ? Math.max(0, (party.frozenUntil ?? 0) - Date.now()) : undefined,
    };
  }
  const writing = room.phase === 'party-write';
  const counted = ['party-reveal','finished'].includes(room.phase);
  // The count comes first. The bluffer's name, and anything that gives it away, is held on the server until the unmasking.
  // Rendering is read-only. The same server transition awards points and makes the verdict public.
  const revealed = counted && (room.phase === 'finished' || party.unmaskAt === undefined || party.settled === true);
  const player = players.get(key);
  const stats = room.bluffStats ?? new Map();
  const title = field => {
    const best = Math.max(0, ...[...stats.values()].map(entry => entry[field]));
    return best ? { count: best, names: [...stats].filter(([, entry]) => entry[field] === best).map(([statKey]) => players.get(statKey)?.name).filter(Boolean) } : undefined;
  };
  return {
    // Until the unmasking the bluffer and the TV never get the prompt: the voters already know it, and showing
    // it at the vote let the bluffer read it and talk their way out (owner report, 30 November 2026).
    prompt: revealed ? party.prompt
      : writing || !room.bluffDiscussion ? player && key !== party.liar ? party.prompt : undefined
      : undefined,
    bluffing: writing && key === party.liar,
    // Only the bluffer gets the hint: the kind of answer the others are writing, never the prompt.
    hint: writing && key === party.liar ? bluffHint(party.prompt) : undefined,
    stage: counted ? (revealed ? 'unmask' : 'count') : undefined,
    unmaskIn: counted && !revealed ? Math.max(0, party.unmaskAt - Date.now()) : undefined,
    suspects: counted ? party.suspects : undefined,
    fooled: revealed ? party.fooled : undefined,
    bluffPoints: revealed ? party.bluffPoints : undefined,
    titles: room.phase === 'finished' ? { eye: title('spotted'), bluffer: title('fooled') } : undefined,
    wrote: party.replies.has(key), voted: party.votes.has(key),
    submissions: writing ? party.replies.size : party.votes.size,
    responseTarget: writing ? responseTarget(room, party.replies) : room.phase === 'party-vote' ? bluffVoteTarget(room) : responseTarget(room, party.votes),
    replies: writing ? undefined : [...players].filter(([id])=>party.replies.has(id)).map(([id, entry]) => ({
      id: entry.id, name: entry.name, avatar: entry.avatar, text: party.replies.get(id),
      votes: counted ? party.totals.get(entry.id) ?? 0 : undefined,
    })),
    liarId: revealed ? players.get(party.liar).id : undefined,
    liarName: revealed ? players.get(party.liar).name : undefined,
    caught: revealed ? party.caught : undefined,
    escaped: revealed ? party.escaped : undefined,
    correctVotes: revealed ? party.correctVotes : undefined,
    ownEarned: revealed ? party.earned.get(key)??0 : undefined,
    shortHanded: shortHandedCount(room, party, 3),
  };
}

export function advancePartyWhenReady(room, publish) {
  if(room.pausedAt)return false;
  if(clockExpired(room)&&(phaseTimerField(room.mode,room.phase)||room.phase==='party-potato')){expireParty(room,publish);return true;}
  if(room.mode === 'moreless') return moreLessReady(room,publish);
  if (room.mode === 'edge') return edgeReady(room,publish);
  if (room.mode === 'debate') return debateReady(room,publish);
  if (room.mode === 'catchup') return false;
  if (room.mode === 'dontlook') return false;
  if (room.mode === 'shade') return advanceShadeWhenReady(room, publish);
  if (room.mode === 'bloodmoon') return bloodmoonWhenReady(room, publish);
  if (room.mode === 'sketch') return sketchReady(room, publish);
  if (room.mode === 'rare') return advanceRareWhenReady(room,publish);
  if (room.mode === 'topanswers') return advanceTopAnswersWhenReady(room,publish);
  if (room.mode === 'brain') return advanceBrainWhenReady(room,publish);
  if (room.mode === 'spotlight') return spotlightWhenReady(room,publish);
  if (room.mode === 'samepage') return advanceSamePageWhenReady(room, publish);
  if (room.mode === 'tracks') return advanceForkWhenReady(room,publish);
  if (!['party-write', 'party-vote'].includes(room.phase)) return false;
  if (socialModes.includes(room.mode)) return advanceSocialWhenReady(room, publish);
  const party = room.party;
  const submissions = room.phase === 'party-write' ? party.replies : party.votes;
  const target = room.mode === 'bluff' && room.phase === 'party-vote' ? bluffVoteTarget(room) : responseTarget(room, submissions);
  if (!submissions.size || submissions.size !== target) return false;
  advanceParty(room, publish);
  return true;
}
