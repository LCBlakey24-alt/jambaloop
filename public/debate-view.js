import {partyFinale} from './party-finale.js';
import {replayButtons} from './game-night.js';

export function debateView(state,{host,canControl,escape,icons}){
 const {party:p,phase}=state;
 if(!p)return '';
 if(phase==='finished')return `<section class="game-panel debate-stage"><h1>Final verdict</h1>${partyFinale(state,{host,escape,winner:true})}
   ${host?`<ol class="debate-final-board">${state.players.map(player=>`<li><b>#${state.players.findIndex(other=>other.score===player.score)+1}</b><span>${escape(player.name)}</span><strong>${player.score} ${player.score===1?'pt':'pts'}</strong></li>`).join('')}</ol>`:''}
   ${canControl?`<div class="actions debate-final-actions">${replayButtons(state,icons)}</div>`:''}</section>`;

 const {premise,choices}=p.scenario ?? {premise:p.topic[0],choices:p.topic.slice(1,3)};
 const pitch=phase==='debate-first'||phase==='debate-second';
 const side=phase==='debate-first'?0:1;
 const result=phase==='debate-reveal';
 const voting=phase==='debate-vote';
 const speaker=p.mySide>=0;
 const canVote=!host&&voting&&!speaker&&!p.locked;
 // A speaker can prepare their own side while the other person talks. The
 // audience follows the live speaker and gets both choices when the ballot opens.
 let sides=[0,1];
 if(!host&&!result&&!canVote){
   if(speaker)sides=[p.mySide];
   else sides=pitch?[side]:[];
 }
 const cards=sides.map(i=>{
   const own=!host&&speaker&&p.mySide===i;
   // A big odd group's returning speaker argues for fun: their side cannot score.
   const label=(own?'Your side':escape(p.speakers[i]))+(p.guest===i?' · guest, no points':'');
   const count=result?p.counts[i]:0;
   const turn=host&&pitch?(i===side?'Has the floor':side===0?'Up next':'Pitch complete'):'';
   const body=`<small>${turn?`<span class="debate-mic-light">${turn}</span>`:''}${label}</small><strong>${escape(choices[i])}</strong>${result?`<b>${count} ${count===1?'vote':'votes'}</b>`:''}`;
   return canVote?`<button type="button" class="debate-side" data-side="${i}" data-action="debate-vote" data-option="${i}">${body}<i class="debate-ballot-punch" aria-hidden="true"></i></button>`
     :`<div class="debate-side" data-side="${i}" ${pitch&&side===i?'data-speaking="true"':''}>${body}</div>`;
 }).join('');

 let cue;
 if(pitch){
   if(host)cue=escape(p.speakers[side])+' has the floor';
   else if(p.mySide===side)cue=p.guest===side?'Make the case for your side. You are the guest speaker: this one is for fun.':'Make the case for your side';
   else if(speaker)cue=side===0?'Prepare your case. You speak next.':'Your pitch is in. Listen to the other speaker.';
   else cue='Listen to the pitch. Vote after both speakers.';
 }else if(result){
   const margin=Math.abs(p.counts[0]-p.counts[1]);
   const side=p.counts[0]>p.counts[1]?0:1;
   cue=!margin?'Tie · no points':p.guest===side?escape(p.speakers[side])+' takes the vote · guest speaker, no points'
     :escape(p.speakers[side])+' wins '+margin+' '+(margin===1?'point':'points');
 }else{
   cue=host?p.voted+' of '+Math.max(p.voted,state.playerCount-p.speakers.length)+' ballots locked':speaker?'The audience is voting':p.locked?'Vote locked':'Who made the better case?';
 }
 const nextLabel=phase==='debate-first'?'Next speaker':phase==='debate-second'?'Open ballot':voting?'Close ballot':state.index+1<state.total?'Next debate':'Final standings';
 const instruction=`<p class="debate-cue"><span role="status">${cue}</span>${pitch?' <span class="timer" id="timer" role="timer" aria-label="Time remaining"></span>':''}</p>`;
 const round=`DEBATE ${state.index+1} OF ${state.total}`;
 const role=speaker?(p.mySide===0?'First speaker':'Second speaker'):'Audience';
 const seat=speaker?(p.mySide===0?'mint':'peach'):'audience';
 const desk=host?`<small>FLOOR TIME · ${round}</small>`:
   `<header class="debate-desk"><small>${round}</small><h2>${role}</h2></header>`;
 return `<section class="game-panel debate-stage" ${host?'':`data-desk="${seat}"`}${voting&&p.locked&&!host?' data-ballot-locked':''}>${desk}
   <h1>${escape(premise)}</h1>${canVote?instruction:''}
   ${cards?`<div class="debate-sides">${cards}</div>`:''}${canVote?'':instruction}
   ${host?`<button class="button primary" data-action="advance">${nextLabel}</button>`:''}</section>`;
}
