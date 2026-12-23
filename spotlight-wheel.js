import {randomInt} from 'node:crypto';
import {confirmedSource} from './confirmed-sources.js';
import {makeQuestions} from './questions.js';
import {rememberTriviaFact, triviaFactId} from './related-trivia-facts.js';
import {wheelCategories} from './public/game-config.js';
import {isConnected} from './room-presence.js';

// Spotlight Wheel is an original Jambaloop contestant-and-helper game.
// The host is the broadcaster, not a contestant or expert.
//
// Play along (big groups, 19 December 2026): while the expert advises and the contestant answers, everyone else
// seated may lock one private guess on their phone. It scores nothing (one contestant turn each is the game, and a
// point a question for up to 28 onlookers would outweigh it). Nobody sees another phone's guess, the contestant
// included; the TV gets only how many are playing along and, at the reveal, how many were right.
const topics = wheelCategories(false).map(([id,name])=>({id,name}));
const pick = values => values[randomInt(values.length)];

export function startSpotlightGame(room,publish) {
  const laps=room.count;
  room.spotlightOrder = [...room.players.keys()];
  for(let i=room.spotlightOrder.length-1;i>0;i--){
    const j=randomInt(i+1);
    [room.spotlightOrder[i],room.spotlightOrder[j]]=[room.spotlightOrder[j],room.spotlightOrder[i]];
  }
  room.spotlightTopicTurns = new Map();
  room.spotlightExpertTurns = new Map(room.spotlightOrder.map(key=>[key,0]));
  room.spotlightAlong = new Map();
  room.spotlightLaps=laps;
  room.count = room.spotlightOrder.length * laps;
  return startSpotlightRound(room,publish);
}

// A contestant whose phone is away (past the reconnect grace) has their turn skipped by itself, with no score
// change and no press from the TV (owner, 5 December 2026). Their later turns in the order stay theirs, so a
// player who comes back rejoins the rotation. Nobody is skipped while no one else is here either: then the turn
// waits, as it always did, rather than the whole game running out on an empty room.
const awayFromTurn=(room,key)=>!isConnected(room,key) && [...room.players.keys()].some(other=>other!==key&&isConnected(room,other));

export function startSpotlightRound(room,publish,skipped=[]) {
  let contestantKey=room.spotlightOrder?.[room.index % room.spotlightOrder.length];
  while (contestantKey && room.players.has(contestantKey) && awayFromTurn(room,contestantKey)) {
    const away=room.players.get(contestantKey);
    skipped=[...skipped,{id:away.id,name:away.name}].slice(-6);
    if (room.index+1>=room.count) { contestantKey=undefined; break; }
    room.index++;
    contestantKey=room.spotlightOrder[room.index % room.spotlightOrder.length];
  }
  if (!contestantKey || !room.players.has(contestantKey)) {
    room.phase='finished';
    room.party={...(room.party??{type:'spotlight'}),skipped:skipped.length?skipped:undefined};
    publish(room);
    return;
  }
  room.party = {
    type:'spotlight',
    contestantKey,expertKey:null,category:null,question:null,
    advice:null,choice:null,points:0,expertPoints:0,along:new Map(),
    playedCount:room.index+1,
    skipped:skipped.length?skipped:undefined,
  };
  room.phase='spotlight-ready';
  publish(room);
}

function beginSpotlightQuestion(room,publish) {
  const p=room.party;
  // Experts come from the players who are here; only if nobody else is does the draw fall back to everyone.
  const others=[...room.players.keys()].filter(key=>key!==p.contestantKey);
  const here=others.filter(key=>isConnected(room,key));
  const candidates=here.length?here:others;
  const fewest=Math.min(...candidates.map(key=>room.spotlightExpertTurns.get(key)||0));
  const fair=candidates.filter(key=>(room.spotlightExpertTurns.get(key)||0)===fewest);
  p.expertKey=pick(fair);
  room.spotlightExpertTurns.set(p.expertKey,(room.spotlightExpertTurns.get(p.expertKey)||0)+1);
  const least=Math.min(...topics.map(topic=>room.spotlightTopicTurns.get(topic.id)||0));
  const category=pick(topics.filter(topic=>(room.spotlightTopicTurns.get(topic.id)||0)===least));
  room.spotlightTopicTurns.set(category.id,(room.spotlightTopicTurns.get(category.id)||0)+1);
  p.category=category;
  p.question=makeQuestions(category.id,1,room.seen,'choice',false,'standard',room.questionDifficulty)[0];
  if (!p.question) throw new Error('No question is available for this Spotlight Wheel topic.');
  rememberTriviaFact(room.seen, p.question.prompt);
  room.phase='spotlight-expert';
  publish(room);
}

function finishSpotlightQuestion(room,publish) {
  const p=room.party;
  const correct=p.question.correct;
  p.points=p.choice===correct?100:0;
  p.expertPoints=p.advice===correct?40:0;
  const contestant=room.players.get(p.contestantKey);
  const expert=room.players.get(p.expertKey);
  if (contestant) {
    contestant.score+=p.points;
    if(p.points) contestant.wins++;
  }
  if (expert) {
    expert.score+=p.expertPoints;
    if(p.expertPoints) expert.wins++;
  }
  // Older sealed rooms predate play along.
  p.along??=new Map();
  room.spotlightAlong??=new Map();
  let right=0;
  for (const [key,option] of p.along) {
    const tally=room.spotlightAlong.get(key)??{guessed:0,right:0};
    tally.guessed++;
    if(option===correct){tally.right++;right++;}
    room.spotlightAlong.set(key,tally);
  }
  p.guessers=p.along.size;
  p.guessedRight=right;
  room.phase='spotlight-reveal';
  publish(room);
}

export function advanceSpotlight(room,publish) {
  if (room.phase==='spotlight-ready') return beginSpotlightQuestion(room,publish);
  if (room.phase==='spotlight-expert') {
    room.phase='spotlight-answer';
    publish(room);
    return;
  }
  if (room.phase==='spotlight-answer') return finishSpotlightQuestion(room,publish);
  if (room.phase==='spotlight-reveal') {
    if(room.index+1>=room.count) {
      room.phase='finished';
      publish(room);
      return;
    }
    room.index++;
    return startSpotlightRound(room,publish);
  }
}

/** Called when presence changes: a contestant who has gone (past the grace) mid-turn has the turn skipped. */
export function spotlightWhenReady(room,publish) {
  const p=room.party;
  if (p?.type!=='spotlight' || !['spotlight-ready','spotlight-expert','spotlight-answer'].includes(room.phase)) return false;
  if (!awayFromTurn(room,p.contestantKey)) return false;
  const away=room.players.get(p.contestantKey);
  const skipped=[{id:away.id,name:away.name}];
  if (room.index+1>=room.count) {
    room.phase='finished';
    room.party={...p,skipped};
    publish(room);
    return true;
  }
  room.index++;
  startSpotlightRound(room,publish,skipped);
  return true;
}

export function submitSpotlight(room,key,data,publish) {
  if (!room.party || room.party.type!=='spotlight') return [409,'Spotlight Wheel is not active.'];
  if (data.index!==room.index) return [409,'This Spotlight round has changed.'];
  const p=room.party;
  const option=data.option;
  if (room.phase==='spotlight-expert' && data.action==='advice') {
    if(key!==p.expertKey) return [403,'Only the selected expert may offer advice.'];
    if(p.advice!==null) return [409,'Your expert advice is already locked.'];
    if(!Number.isInteger(option)||option<0||option>=p.question.options.length) return [400,'Choose an available answer.'];
    p.advice=option;
    room.phase='spotlight-answer';
    publish(room);
    return [204];
  }
  if (['spotlight-expert','spotlight-answer'].includes(room.phase) && data.action==='along') {
    if(key===p.contestantKey||key===p.expertKey) return [409,'You are on stage this round.'];
    if(!room.players.has(key)||!room.spotlightOrder?.includes(key)) return [403,'You joined after this game began. Play the next one.'];
    if(!Number.isInteger(option)||option<0||option>=p.question.options.length) return [400,'Choose an available answer.'];
    p.along??=new Map();
    if(p.along.has(key)) return [204];
    p.along.set(key,option);
    publish(room);
    return [204];
  }
  if (room.phase==='spotlight-answer' && data.action==='answer') {
    if(key!==p.contestantKey) return [403,'Only the current contestant may answer.'];
    if(p.choice!==null) return [409,'Your answer has already been submitted.'];
    if(!Number.isInteger(option)||option<0||option>=p.question.options.length) return [400,'Choose an available answer.'];
    p.choice=option;
    finishSpotlightQuestion(room,publish);
    return [204];
  }
  return [409,'This Spotlight action is no longer available.'];
}

const playerCard=(room,key)=> {
  const player=room.players.get(key);
  return player?{id:player.id,name:player.name,avatar:player.avatar}:undefined;
};

export function publicSpotlight(room,key) {
  const p=room.party;
  if(!p||p.type!=='spotlight') return undefined;
  const reveal=['spotlight-reveal','finished'].includes(room.phase);
  const asking=['spotlight-expert','spotlight-answer','spotlight-reveal','finished'].includes(room.phase);
  const question=asking && p.question ? {
    category:p.category.id,historyId:triviaFactId(p.question.prompt),
    prompt:p.question.prompt,options:p.question.options,difficulty:p.question.difficulty,
    ...(reveal?{correct:p.question.correct,source:confirmedSource(p.question.prompt)}:{}),
  }:undefined;
  const adviceVisible=reveal || key===p.expertKey ||
    (key===p.contestantKey && room.phase==='spotlight-answer');
  const answerVisible=reveal || key===p.contestantKey;
  const along=p.along??new Map();
  const onlooker=key!==p.contestantKey&&key!==p.expertKey&&room.players.has(key)&&Boolean(room.spotlightOrder?.includes(key));
  const guessing=['spotlight-expert','spotlight-answer'].includes(room.phase);
  return {
    type:'spotlight',
    contestant:playerCard(room,p.contestantKey),
    expert:p.expertKey?playerCard(room,p.expertKey):undefined,
    roster:room.spotlightOrder.map(id=>playerCard(room,id)).filter(Boolean),
    laps:room.spotlightLaps,
    topic:p.category?.name, question,
    contestantTurn:key===p.contestantKey,
    expertTurn:key===p.expertKey,
    expertSubmitted:p.advice!==null,
    contestantSubmitted:p.choice!==null,
    // Turns skipped by themselves because that contestant's phone was away: names only, never a score.
    skipped:p.skipped,
    advice:adviceVisible?p.advice:undefined,
    choice:answerVisible?p.choice:undefined,
    points:reveal?p.points:undefined,
    expertPoints:reveal?p.expertPoints:undefined,
    // Play along: this phone's own guess and tally; anyone else gets only counts.
    canGuess:guessing&&onlooker&&Boolean(p.question)&&!along.has(key),
    yourGuess:onlooker&&along.has(key)?{option:along.get(key),right:reveal?along.get(key)===p.question.correct:undefined}:undefined,
    playingAlong:guessing?along.size:undefined,
    guessers:reveal?p.guessers:undefined,
    guessedRight:reveal?p.guessedRight:undefined,
    playAlong:room.players.has(key)?room.spotlightAlong?.get(key):undefined,
  };
}
