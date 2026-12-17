import {ESTIMATE_LIMIT,formatNumber,precisionChips,guessRows,numberWheelRows,rulerWheel,estimateRoundStake} from './answer-controls.js';
import { computerTag, face } from './player-face.js';
import {estimateRulerView, orderedGuesses} from './so-close-scale.js';
import {stageFrame} from './so-close-reveal.js';

// No range is shown while guessing: the ruler wheel starts at zero and every
// arrow, drag or scroll moves by the step size the player picks (1, 10, 100 … 1M).
// The lobby's scoring note lives with the shared answer controls, so the home screen and lobby need none of this file.
export {guessRows,numberWheelRows,estimateRoundStake};
export function soCloseView(question,{draft,selection,revealed,host,disabled,closest,guesses},escape){
  const {unit,correct}=question;
  if(revealed){
    const rows=Array.isArray(guesses)?guesses:[];
    return `<section class="so-close-result"><div class="eyebrow">THE ACTUAL ANSWER</div><strong class="so-close-actual">${formatNumber(correct,unit)}</strong>
      ${host?`${estimateRulerView({question,estimateGuesses:rows},{kind:'winner',shown:rows.length},escape)}
        <ol class="so-close-guesses" aria-label="Guesses, closest first">${rows.map(row=>`<li data-nearest="${row.won}"><strong>${face(row)}${escape(row.name)}${computerTag(row)}</strong><span>${formatNumber(row.guess,unit)}</span><small>${formatNumber(row.distance,unit==='year'?'years':unit)} away${row.won?' · +'+row.points+' pts':''}</small></li>`).join('')}</ol>`:selection===undefined?'<p>No guess submitted.</p>':`<p>Your guess: <b>${formatNumber(selection,unit)}</b></p><p>${formatNumber(Math.abs(selection-correct),unit==='year'?'years':unit)} away</p>`}
      <p>${closest?closest.count+' closest · '+formatNumber(closest.distance,unit==='year'?'years':unit)+' away':'No guesses submitted.'}</p></section>`;
  }
  if(host)return `<section class="so-close-result so-close-no-range"><div class="eyebrow">NO RANGE · NO CLUES</div><strong class="so-close-actual">${unit?(unit==='year'?'Name the year':'Answer in '+escape(unit)):'Name the number'}</strong><p>Watch the guesses turn below. Nothing counts until it is locked in.</p></section>`;
  const value=selection??draft;
  if(selection!==undefined||disabled)return `<section class="so-close-result"><div class="eyebrow">${selection!==undefined?'GUESS LOCKED':'SENDING GUESS'}</div><strong class="so-close-actual">${formatNumber(value,unit)}</strong></section>`;
  return `<div class="answer-editor so-close-editor" data-editor="estimate">
    <div class="so-close-wheel"><button type="button" data-step="1" aria-label="Increase guess by one step">▲</button>${rulerWheel(question,value)}<button type="button" data-step="-1" aria-label="Decrease guess by one step">▼</button></div>
    <div class="so-close-precision"><span>Step size</span>${precisionChips()}</div>
    <label>Your guess ${unit?'('+escape(unit)+')':''}<input type="number" data-number inputmode="numeric" min="${Math.min(0,question.min??0)}" max="${ESTIMATE_LIMIT}" step="1" value="${value}"></label>
    <button type="button" class="button primary" data-action="submit-special">Lock in my guess</button></div>`;
}

/* No result information appears in the ordinary presentation until its stage.
   All answers have already been locked on the server when this sequence begins. */
export function soCloseRevealView(state,frame,host,escape){
  frame=stageFrame(frame,state.estimateReveal);
  const q=state.question, unit=q.unit;
  const measure=v=>formatNumber(v,unit);
  const difference=v=>formatNumber(v,unit==='year'?'years':unit);
  const rows=orderedGuesses(state);
  const final=frame.kind==='winner';
  // The phone's own locked guess (its own state only) while it waits for the TV's reveal.
  const ownGuess=`<p class="so-close-own-guess">${state.selection===undefined?'No guess submitted.':'Your locked guess: <b>'+measure(state.selection)+'</b>'}</p>`;
  const ruler=host?estimateRulerView(state,frame,escape):'';
  if(frame.kind==='opening')return `<div class="so-close-reveal-head"><div class="eyebrow">GUESSING CLOSED</div><h2>All guesses are locked.</h2><p>${state.estimateReveal.count} guesses submitted. Let's see where they landed.</p>${host?'':ownGuess}</div>${ruler}`;
  if(frame.kind==='guesses'){
    const current=rows.slice(frame.from,frame.shown);
    return `<div class="so-close-reveal-head"><div class="eyebrow">THE GUESSES · ${frame.shown} / ${state.estimateReveal.count}</div><h2>${host?'One guess at a time':'Look at the big screen'}</h2></div>
      ${host?`<div class="so-close-guess-cards">${current.map(row=>`<div class="so-close-guess-card" data-guess-id="${escape(row.id)}"><small>${face(row)}${escape(row.name)}</small><strong>${measure(row.guess)}</strong></div>`).join('')}</div>`:`<p>${state.selection===undefined?'No guess submitted.':'Your locked guess: '+measure(state.selection)}</p>`}
      ${ruler}`;
  }
  if(frame.kind==='suspense')return `<div class="so-close-reveal-head"><div class="eyebrow">${frame.static?'GUESSES LOCKED':'MOMENT OF TRUTH'}</div><h2>${frame.static?'Waiting for the actual answer':'But what’s the actual answer?'}</h2>${frame.static?'':'<strong class="so-close-mystery" aria-hidden="true">?</strong>'}${host?'':ownGuess}</div>${ruler}${frame.static&&host?`<p class="so-close-static-guesses">${rows.map(row=>`${escape(row.name)}: ${measure(row.guess)}`).join(' · ')}</p>`:''}`;
  const actualHeading=`<div class="so-close-reveal-head"><div class="eyebrow">THE ACTUAL ANSWER</div><strong class="so-close-actual">${measure(q.correct)}</strong></div>`;
  if(!final)return actualHeading+ruler+'<p>Who came closest?</p>';
  const winners=rows.filter(row=>row.won);
  const winnerHeading=host?(winners.length? winners.length===1?escape(winners[0].name)+' wins the round!':winners.length+' players share the win!':'No guesses this round')
    :state.answerCorrect?(state.selection===q.correct?'Bang on! Exact answer!':'So close! You win!'):'Round complete';
  const source=q.source?`<a class="question-source" href="${escape(q.source)}" target="_blank" rel="noopener noreferrer">Answer source</a>`:'';
  return `<div class="so-close-final-copy">${actualHeading}<div class="so-close-round-winner"><h3>${winnerHeading}</h3>${host?(winners.length?`<p>${winners.slice(0,5).map(row=>escape(row.name)).join(' · ')}${winners.length>5?' + '+(winners.length-5)+' more':''} · ${difference(winners[0].distance)} away · +${winners[0].points} pts${winners.length>1?' each':''}</p>`:''):(state.selection===undefined?'<p>No guess submitted.</p>':`<p>Your guess: ${measure(state.selection)} · ${difference(Math.abs(state.selection-q.correct))} away · +${state.earned??0} pts</p>`)}</div>
    ${ruler}</div>
    ${host?`<ol class="so-close-guesses" aria-label="All guesses, closest first">${[...rows].sort((a,b)=>a.distance-b.distance).map(row=>`<li data-nearest="${row.won}"><strong>${face(row)}${escape(row.name)}${computerTag(row)}</strong><span>${measure(row.guess)}</span><small>${difference(row.distance)} away · +${row.points} pts</small></li>`).join('')}</ol>`:''}${source}`;
}
