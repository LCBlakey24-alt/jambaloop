import {isConnected} from './room-presence.js';
import {refreshGroupScores} from './public/team-play.js';
import {normaliseRare,answerMapFor,selectRarePrompt} from './rare-find-bank.js';
import {confirmedSource} from './confirmed-sources.js';
import {RARE_SHOWN,rareRevealAt} from './public/rare-reveal.js';
import {roomTask} from './room-clock.js';

function eligibleCount(room,map){
 return [...room.players.keys()].filter(key=>map.has(key)||isConnected(room,key)).length;
}
function reviewRows(room){
 const party=room.party;
 const approved=answerMapFor(party.prompt);
 const unknown=new Map();
 for(const entry of party.entries.values()){
  const normalized=normaliseRare(entry);
  if(approved.has(normalized))continue;
  const group=unknown.get(normalized)||{key:normalized,label:entry,count:0};
  group.count++;
  unknown.set(normalized,group);
 }
 return [...unknown.values()].map((row,index)=>({
  token:'u'+index,answer:row.label,count:row.count,normalized:row.key,
  decision:party.decisions.get(row.key)?.kind,
  canonical:party.decisions.get(row.key)?.canonical||undefined,
 }));
}
function scoreRareRound(room,publish){
 const party=room.party;
 const allowed=answerMapFor(party.prompt);
 const groups=new Map();
 const invalid=[];
 for(const [key,answer] of party.entries){
  const norm=normaliseRare(answer);
  const curated=allowed.get(norm);
  const reviewed=party.decisions.get(norm);
  const accepted=reviewed?.kind==='approve';
  const canonical=curated||(accepted?reviewed.canonical||norm:undefined);
  const player=room.players.get(key);
  if(!player)continue;
  if(!canonical){invalid.push({id:player.id,name:player.name,answer});continue;}
  const group=groups.get(canonical)||{answer:curated||reviewed?.canonical||answer,canonical,reviewed:!curated,members:[]};
  group.reviewed ||= accepted;
  group.members.push({id:player.id,name:player.name,key});
  groups.set(canonical,group);
 }
 const scored=[...groups.values()].map(group=>{
  const total=group.members.length;
  const panelSize=party.prompt.panelSize;
  const mentions=party.prompt.counts?.[group.canonical];
  const basePoints=panelSize
    ? Number.isInteger(mentions)?20+Math.round(180*(1-mentions/panelSize)):20
    : total===1?200:total===2?100:50;
  const matchPenalty=panelSize && total>1 ? 5 : 0;
  const points=basePoints-matchPenalty;
  return {answer:group.answer,count:total,points,mentions,...(panelSize?{basePoints,matchPenalty}:{}),reviewed:group.reviewed,
    members:group.members.map(({id,name})=>({id,name}))};
 }).sort((a,b)=>b.points-a.points||a.count-b.count||a.answer.localeCompare(b.answer));
 party.results={groups:scored,invalid:invalid.map(item=>({id:item.id,name:item.name,answer:item.answer})),
   responded:party.entries.size,valid:scored.reduce((n,g)=>n+g.count,0),
   invalidCount:invalid.length};
 party.earned=new Map();
 for(const [key,player] of room.players){
   const found=scored.find(g=>g.members.some(m=>m.id===player.id));
   party.earned.set(key,found?.points??0);
 }
 room.phase='rare-reveal';
 party.reveal={starts:Date.now(),count:scored.length,over:false};
 if(!scored.length||!stagedReveal())finishRareReveal(room);
 else armRare(room,publish);
}

/**
 * Node's own test workers go straight to the scores unless a test asks for the reveal, as they do for the five seconds
 * a question stands alone (room-clock.js).
 */
const stagedReveal=(env=process.env)=>!env.NODE_TEST_CONTEXT||env.JAMBALOOP_RARE_REVEAL==='on';

/** The answers are still coming up. A room kept from before the reveal was staged has no `reveal`, and is scored already. */
const revealing=room=>room.phase==='rare-reveal'&&Boolean(room.party?.reveal)&&!room.party.reveal.over;

/** 'some' while the answers are still coming up, 'all' once the scores are in, undefined outside the reveal. */
export const rareShowing=room=>room.phase!=='rare-reveal'?undefined:revealing(room)?'some':'all';

/** The scores, once each: when the last answer has had its moment, or at the captain's or host's Next. */
function finishRareReveal(room){
 const party=room.party;
 if(!revealing(room))return;
 party.reveal.over=true;
 clearTimeout(room.rareTimer);
 room.rareTimer=undefined;
 const points=new Map(party.results.groups.flatMap(group=>group.members.map(member=>[member.id,group.points])));
 const missed=new Set(party.results.invalid.map(entry=>entry.id));
 for(const player of room.players.values()){
  if(points.has(player.id)){
   player.score+=points.get(player.id);
   player.wins++;
   player.streak++;
   player.bestStreak=Math.max(player.bestStreak,player.streak);
  }else if(missed.has(player.id)){player.misses++;player.streak=0;}
 }
 refreshGroupScores(room);
}

/** The next answer, and at the end the scores. Also called when a kept room comes back (server.js resumeTimers). */
export function armRare(room,publish){
 clearTimeout(room.rareTimer);
 room.rareTimer=undefined;
 if(room.mode!=='rare'||!revealing(room))return;
 const {reveal}=room.party;
 const {next=0}=rareRevealAt(reveal.count,Date.now()-reveal.starts);
 room.rareTimer=setTimeout(()=>roomTask(room,'rare reveal',()=>{
  if(room.party?.reveal!==reveal||!revealing(room))return;
  // A timeout can come a moment early; the answer or the scores then wait for the next one.
  if(rareRevealAt(reveal.count,Date.now()-reveal.starts).done)finishRareReveal(room);
  publish(room);
  armRare(room,publish);
 }),Math.max(1,reveal.starts+next-Date.now()));
 room.rareTimer.unref?.();
}

export function startRareRound(room,publish){
 if(room.index===0)room.rarePlayed=new Set();
 const prompt=selectRarePrompt(room.seen,room.rareScoring,room.rarePlayed,room.questionDifficulty);
 room.rarePlayed.add(prompt.id);
 for(const id of [prompt.historyId,'rarefind:'+prompt.id]){
   room.seen.delete(id);
   room.seen.add(id);
 }
 room.party={type:'rare',prompt,entries:new Map(),decisions:new Map(),audit:[],results:undefined,earned:undefined};
 room.phase='rare-write';
 publish(room);
}

export function advanceRare(room,publish){
 if(room.phase==='rare-write'){
  const unknown=reviewRows(room);
  if(unknown.length){room.phase='rare-review';publish(room);return true;}
  scoreRareRound(room,publish);
 } else if(room.phase==='rare-review'){
  if(reviewRows(room).some(row=>!row.decision))return false;
  scoreRareRound(room,publish);
 } else if(room.phase==='rare-reveal'){
  if(revealing(room)){finishRareReveal(room);publish(room);return true;}
  if(room.index+1<room.count){room.index++;return startRareRound(room,publish);}
  room.phase='finished';
 }else return false;
 publish(room);
 return true;
}

export function advanceRareWhenReady(room,publish){
 if(room.phase!=='rare-write'||!room.party?.entries.size)return false;
 if(room.party.entries.size!==eligibleCount(room,room.party.entries))return false;
 advanceRare(room,publish);
 return true;
}

export function submitRare(room,key,data,publish){
 const party=room.party;
 if(!party||party.type!=='rare')return [409,'Rare Find is not active.'];
 if(data?.index!==room.index)return [409,'This Rare Find round has moved on.'];
 if(data?.action==='review'){
  if(key!==room.host)return [403,'Only the TV host can approve unusual answers.'];
  if(room.phase!=='rare-review')return [409,'Answer review is not open.'];
  if(!['approve','reject'].includes(data.decision))return [400,'Choose approve or reject.'];
  const row=reviewRows(room).find(item=>item.token===data.token);
  if(!row)return [400,'Choose an answer currently under review.'];
  const matched=data.decision==='approve'&&data.canonical!==undefined&&data.canonical!==''?data.canonical:null;
  if(matched!==null&&!party.prompt.answers.includes(matched))return [400,'Choose a recognised answer to match this variant.'];
  const previous=party.decisions.get(row.normalized);
  party.decisions.set(row.normalized,{kind:data.decision,canonical:matched});
  party.audit.push({answer:row.answer,decision:data.decision,canonical:matched,previous:previous||null,
    at:Date.now(),actor:'TV host'});
  publish(room);
  return [204];
 }
 if(!room.players.has(key))return [403,'Join as a player to submit an answer.'];
 if(room.phase!=='rare-write'||data.action!=='write')return [409,'The answer-entry stage has ended.'];
 if(party.entries.has(key))return [409,'Your Rare Find answer is already locked.'];
 if(typeof data.text!=='string')return [400,'Type a valid answer.'];
 const answer=data.text.normalize('NFKC').trim().replace(/\s+/g,' ');
 if(answer.length<1||answer.length>60||/[\u0000-\u001f\u007f<>]/.test(answer)||!/[\p{L}\p{N}]/u.test(answer))
   return [400,'Enter a clear answer of 1 to 60 characters.'];
 party.entries.set(key,answer);
 if(!advanceRareWhenReady(room,publish))publish(room);
 return [204];
}

/** What the reveal has reached: the answers that are up, and how many are still to come, never what they are. */
function partial(room){
 const {results,reveal}=room.party;
 const {up}=rareRevealAt(reveal.count,Date.now()-reveal.starts);
 const sealed=Math.min(RARE_SHOWN,results.groups.length)-up;
 return {groups:results.groups.slice(sealed),sealed,responded:results.responded};
}

// A survey question's page is the survey itself; any other set needs a confirmed page.
const rareSource=prompt=>prompt.panelSize?prompt.source:confirmedSource(prompt.prompt);
export function publicRare(room,key){
 const party=room.party;
 if(!party||party.type!=='rare')return undefined;
 const isHost=key===room.host;
 const revealed=['rare-reveal','finished'].includes(room.phase);
 const reviewing=room.phase==='rare-review';
 const own=party.entries.get(key);
 const staging=revealing(room);
 const results=revealed&&party.results&&staging?partial(room):party.results;
 const ownId=room.players.get(key)?.id;
 const ownUp=!staging||results.groups.some(group=>group.members.some(member=>member.id===ownId));
 const reviews=isHost&&reviewing?reviewRows(room):undefined;
 return {type:'rare',panelSize:party.prompt.panelSize,difficulty:party.prompt.difficulty,category:party.prompt.category,prompt:party.prompt.prompt,
   historyId:party.prompt.historyId,
   answered:party.entries.has(key),ownAnswer:own,submissions:party.entries.size,
   responseTarget:eligibleCount(room,party.entries),
   reviewCount:reviewing?reviewRows(room).length:undefined,
   reviews,answerChoices:isHost&&reviewing?party.prompt.answers:undefined,
   reviewSource:isHost&&reviewing?rareSource(party.prompt):undefined,
   remaining:isHost&&reviewing?reviews.filter(row=>!row.decision).length:undefined,
   // Do not reveal anyone else's answer, validated/invalid status, or points before reveal.
   ...(revealed?{results,showing:rareShowing(room),source:rareSource(party.prompt),
       audit:isHost?party.audit.map(({answer,decision,canonical,previous,actor,at})=>({answer,decision,canonical,previous,actor,at})):undefined,
       earned:ownUp?party.earned?.get(key)??0:undefined}:{}),
 };
}
