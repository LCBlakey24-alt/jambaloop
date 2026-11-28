import {partyFinale} from './party-finale.js';
import {replayButtons} from './game-night.js';

export function debateView(state,{host,canControl,escape,icons}){
 const {party:p,phase}=state;
 if(!p)return '';
 if(phase==='finished')return `<section class="game-panel debate-stage"><h1>Final verdict</h1>${partyFinale(state,{host,escape})}
   ${host?`<ol>${state.players.map(player=>`<li>${escape(player.name)} · ${player.score} pts</li>`).join('')}</ol>`:''}
   ${canControl?replayButtons(state,icons):''}</section>`;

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
   const label=own?'Your side':escape(p.speakers[i]);
   const count=result?p.counts[i]:0;
   const body=`<small>${label}</small><strong>${escape(choices[i])}</strong>${result?`<b>${count} ${count===1?'vote':'votes'}</b>`:''}`;
   return canVote?`<button class="debate-side" data-side="${i}" data-action="debate-vote" data-option="${i}">${body}</button>`
     :`<div class="debate-side" data-side="${i}" ${pitch&&side===i?'data-speaking="true"':''}>${body}</div>`;
 }).join('');

 let cue;
 if(pitch){
   if(host)cue=escape(p.speakers[side])+' has the floor';
   else if(p.mySide===side)cue='Make the case for your side';
   else if(speaker)cue=side===0?'Prepare your case. You speak next.':'Your pitch is in. Listen to the other speaker.';
   else cue='Listen to the pitch. Vote after both speakers.';
 }else if(result){
   const margin=Math.abs(p.counts[0]-p.counts[1]);
   cue=margin?escape(p.speakers[p.counts[0]>p.counts[1]?0:1])+' wins '+margin+' '+(margin===1?'point':'points'):'Tie · no points';
 }else{
   cue=host?p.voted+' '+(p.voted===1?'ballot':'ballots')+' locked':speaker?'The audience is voting':p.locked?'Vote locked':'Who made the better case?';
 }
 const nextLabel=phase==='debate-first'?'Next speaker':phase==='debate-second'?'Open ballot':voting?'Close ballot':state.index+1<state.total?'Next debate':'Final standings';
 const instruction=`<p class="debate-cue"><span role="status">${cue}</span>${pitch?' <span class="timer" id="timer" role="timer" aria-label="Time remaining"></span>':''}</p>`;
 return `<section class="game-panel debate-stage"><small>${host?'FLOOR TIME · ':''}DEBATE ${state.index+1} OF ${state.total}</small>
   <h1>${escape(premise)}</h1>${canVote?instruction:''}
   ${cards?`<div class="debate-sides">${cards}</div>`:''}${canVote?'':instruction}
   ${host?`<button class="button primary" data-action="advance">${nextLabel}</button>`:''}</section>`;
}
