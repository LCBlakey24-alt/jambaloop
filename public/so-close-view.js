import {ESTIMATE_LIMIT,formatNumber,precisionChips,guessRows,numberWheelRows,rulerWheel,estimateRoundStake} from './answer-controls.js';
import { computerTag, face } from './player-face.js';
import {estimateRulerView, orderedGuesses} from './so-close-scale.js';
import {stageFrame} from './so-close-reveal.js';

// No range is shown while guessing: the ruler wheel starts at zero and every
// arrow, drag or scroll moves by the step size the player picks (1, 10, 100 … 1M).
// The lobby's scoring note lives with the shared answer controls, so the home screen and lobby need none of this file.
export {guessRows,numberWheelRows,estimateRoundStake};
const awayBy=(distance,unit)=>distance===0?'Spot on':formatNumber(distance,unit==='year'?'years':unit)+' away';
export function soCloseView(question,{draft,selection,revealed,host,disabled,closest,guesses},escape){
  const {unit,correct}=question;
  if(revealed){
    const rows=Array.isArray(guesses)?guesses:[];
    return `<section class="so-close-result"><div class="eyebrow">THE ACTUAL ANSWER</div><strong class="so-close-actual">${formatNumber(correct,unit)}</strong>
      ${host?`${estimateRulerView({question,estimateGuesses:rows},{kind:'winner',shown:rows.length},escape)}
        <ol class="so-close-guesses" aria-label="Guesses, closest first">${rows.map(row=>`<li data-nearest="${row.won}"><strong>${face(row)}${escape(row.name)}${computerTag(row)}</strong><span>${formatNumber(row.guess,unit)}</span><small>${awayBy(row.distance,unit)}${row.points?' · +'+row.points+' pts':''}</small></li>`).join('')}</ol>`:selection===undefined?'<p>No guess submitted.</p>':`<p>Your guess: <b>${formatNumber(selection,unit)}</b></p><p>${awayBy(Math.abs(selection-correct),unit)}</p>`}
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

// So Close scores the four nearest places (so-close-scoring.js), so a phone can name its own place from its points.
const placeHeadings={75:'Second closest!',50:'Third closest!',25:'Fourth closest!'};

/** Every locked guess at once, for a screen that holds still: one label per number, smallest first, naming who chose it. */
const STILL_LABELS=30;
export function stillGuesses(rows,unit,escape){
  const groups=new Map();
  for(const row of rows)groups.set(row.guess,[...(groups.get(row.guess)??[]),row.name]);
  const all=[...groups].sort((a,b)=>a[0]-b[0]);
  const shown=all.length>STILL_LABELS?all.slice(0,STILL_LABELS-1):all;
  // A crowded board names one person per number, so every number still fits.
  const named=shown.length>12?1:3;
  // The ruler above already says what is being counted.
  return `<ul class="so-close-static-guesses" aria-label="Locked guesses">${shown.map(([guess,names])=>`<li><b>${formatNumber(guess,unit==='year'?unit:'')}</b> <span>${names.slice(0,named).map(escape).join(', ')}</span>${names.length>named?` <i>+${names.length-named}</i>`:''}</li>`).join('')}${all.length>shown.length?`<li><i>+${all.length-shown.length} more guesses</i></li>`:''}</ul>`;
}

/* No result information appears in the ordinary presentation until its stage.
   All answers have already been locked on the server when this sequence begins. */
export function soCloseRevealView(state,frame,host,escape){
  frame=stageFrame(frame,state.estimateReveal);
  const q=state.question, unit=q.unit;
  const measure=v=>formatNumber(v,unit);
  const away=v=>awayBy(v,unit);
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
  if(frame.kind==='suspense')return `<div class="so-close-reveal-head"><div class="eyebrow">${frame.static?'GUESSES LOCKED':'MOMENT OF TRUTH'}</div><h2>${frame.static?'Waiting for the actual answer':'But what’s the actual answer?'}</h2>${frame.static?'':'<strong class="so-close-mystery" aria-hidden="true">?</strong>'}${host?'':ownGuess}</div>${ruler}${frame.static&&host?stillGuesses(rows,unit,escape):''}`;
  const actualHeading=`<div class="so-close-reveal-head"><div class="eyebrow">THE ACTUAL ANSWER</div><strong class="so-close-actual">${measure(q.correct)}</strong></div>`;
  if(!final)return actualHeading+ruler+'<p>Who came closest?</p>';
  const winners=rows.filter(row=>row.won);
  const winnerHeading=host?(winners.length? winners.length===1?escape(winners[0].name)+' wins the round!':winners.length+' players share the win!':'No guesses this round')
    :state.answerCorrect?(state.selection===q.correct?'Bang on! Exact answer!':'So close! You win!'):placeHeadings[state.earned]??'Round complete';
  const source=q.source?`<a class="question-source" href="${escape(q.source)}" target="_blank" rel="noopener noreferrer">Answer source</a>`:'';
  return `<div class="so-close-final-copy">${actualHeading}<div class="so-close-round-winner"><h3>${winnerHeading}</h3>${host?(winners.length?`<p>${winners.slice(0,5).map(row=>escape(row.name)).join(' · ')}${winners.length>5?' + '+(winners.length-5)+' more':''} · ${away(winners[0].distance)} · +${winners[0].points} pts${winners.length>1?' each':''}</p>`:''):(state.selection===undefined?'<p>No guess submitted.</p>':`<p>Your guess: ${measure(state.selection)} · ${away(Math.abs(state.selection-q.correct))} · +${state.earned??0} pts</p>`)}</div>
    ${ruler}</div>
    ${host?`<ol class="so-close-guesses" aria-label="All guesses, closest first">${[...rows].sort((a,b)=>a.distance-b.distance).map(row=>`<li data-nearest="${row.won}"><strong>${face(row)}${escape(row.name)}${computerTag(row)}</strong><span>${measure(row.guess)}</span><small>${away(row.distance)} · +${row.points} pts</small></li>`).join('')}</ol>`:''}${source}`;
}
