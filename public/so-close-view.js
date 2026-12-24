import {ESTIMATE_LIMIT,formatNumber,precisionChips,guessRows,numberWheelRows,rulerWheel,estimateRoundStake} from './answer-controls.js';
import { computerTag, face } from './player-face.js';
import {estimateRulerView, orderedGuesses} from './so-close-scale.js';
import {stageFrame} from './so-close-reveal.js';
import {wordFit} from './word-fit.js';

// No range is shown while guessing: the ruler wheel starts at zero and every
// arrow, drag or scroll moves by the step size the player picks (1, 10, 100 … 1M).
// The lobby's scoring note lives with the shared answer controls, so the home screen and lobby need none of this file.
export {guessRows,numberWheelRows,estimateRoundStake};
// The figure that counts up with the needle is for the eye; a screen reader is given the finished number once.
const rolling=(text,frame)=>frame.static?text:`<span data-rolling aria-hidden="true">${text}</span><span class="sr-only">${text}</span>`;
// "Just 1 away" suits every unit: most of them are written in the plural.
const awayBy=(distance,unit)=>distance===0?'Spot on':distance===1?'Just 1 away':formatNumber(distance,unit==='year'?'years':unit)+' away';
export function soCloseView(question,{draft,selection,revealed,host,disabled,closest,guesses},escape){
  const {unit,correct}=question;
  if(revealed){
    const rows=Array.isArray(guesses)?guesses:[];
    return `<section class="so-close-result"><div class="eyebrow">THE ACTUAL ANSWER</div><strong class="so-close-actual">${formatNumber(correct,unit)}</strong>
      ${host?`${estimateRulerView({question,estimateGuesses:rows},{kind:'winner',shown:rows.length},escape)}
        <ol class="so-close-guesses" aria-label="Guesses, closest first">${rows.map(row=>`<li data-nearest="${row.won}"><strong>${face(row)}${escape(row.name)}${computerTag(row)}</strong><span>${formatNumber(row.guess,unit)}</span><small>${awayBy(row.distance,unit)}${row.points?' · +'+row.points+' pts':''}</small></li>`).join('')}</ol>`:selection===undefined?'<p>No guess submitted.</p>':`<p>Your guess: <b>${formatNumber(selection,unit)}</b></p><p>${awayBy(Math.abs(selection-correct),unit)}</p>`}
      <p>${closest?closest.count+' closest · '+awayBy(closest.distance,unit):'No guesses submitted.'}</p></section>`;
  }
  if(host)return `<section class="so-close-result so-close-no-range"><strong class="so-close-actual">${unit?(unit==='year'?'Name the year':'Answer in '+escape(unit)):'Name the number'}</strong></section>`;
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
export function stillGuesses(rows,unit,escape,tagged=false){
  const groups=new Map();
  for(const row of rows)groups.set(row.guess,[...(groups.get(row.guess)??[]),row.name]);
  const all=[...groups].sort((a,b)=>a[0]-b[0]);
  const shown=all.length>STILL_LABELS?all.slice(0,STILL_LABELS-1):all;
  // A crowded board names one person per number, so every number still fits.
  const named=shown.length>12?1:3;
  // The ruler above already says what is being counted, and up to twelve players have their own tags on it.
  return `<ul class="so-close-static-guesses${tagged?' sr-only':''}" aria-label="Locked guesses">${shown.map(([guess,names])=>`<li><b>${formatNumber(guess,unit==='year'?unit:'')}</b> <span>${names.slice(0,named).map(escape).join(', ')}</span>${names.length>named?` <i>+${names.length-named}</i>`:''}</li>`).join('')}${all.length>shown.length?`<li><i>+${all.length-shown.length} more guesses</i></li>`:''}</ul>`;
}

const names=(rows,escape)=>rows.length<3?rows.map(row=>escape(row.name)).join(' and '):rows.length+' players';
/* The TV's winner card is one height, so a long heading (two long names, or the narrower card Way Off has) is set
   smaller: about `room` letters fit at full size, and no single word may be wider than the card. */
function headingFit(text,narrow){
  const room=narrow?18:40, fit=Math.min(1,Math.sqrt(room/text.length),wordFit(text,narrow?11:20,.4));
  return fit<1?` style="--head-fit:${Math.floor(fit*100)/100}"`:'';
}
/* A figure on a phone: the unit goes under the number on a line of its own, so neither is ever broken in two. */
const figure=(value,unit)=>{const text=formatNumber(value,unit==='year'?unit:'');return `<b style="--chars:${text.length}">${text}</b>${unit&&unit!=='year'?` <small>${unit}</small>`:''}`;};

/** Way Off: who went out this round. Up to four faces, then a count. */
function wayOutView(state,escape){
  const out=state.wayOut;
  if(!out)return '';
  if(!out.length)return `<div class="way-out" role="status"><strong>Nobody is out</strong><p>${state.wayLevel?'Every guess was equally far.':'Not enough guesses to cut anyone.'}</p></div>`;
  const shown=out.length>4?out.slice(0,3):out;
  return `<div class="way-out" role="status"><strong>Way off!</strong><i>${out.length} out</i><p>${shown.map(row=>`<span class="way-out-player">${face(row,'sad')}<span>${escape(row.name)}</span></span>`).join('')}${out.length>shown.length?`<span class="way-out-player">and ${out.length-shown.length} more</span>`:''}</p></div>`;
}

/* What this phone's own player needs: their guess while everybody watches the TV, then how they did. */
function phoneReveal(state,frame,escape){
  const q=state.question, unit=q.unit, guessed=state.selection!==undefined;
  const mine=`<div class="so-close-own-guess">${guessed?`<span>Your guess</span>${figure(state.selection,unit)}`:'No guess submitted.'}</div>`;
  if(frame.kind!=='actual'&&frame.kind!=='winner'){
    const title=frame.kind==='opening'?'All guesses are locked.':frame.kind==='guesses'?'Look at the TV':frame.static?'Waiting for the actual answer':'And the answer is…';
    return `<div class="so-close-reveal-head"><h2>${title}</h2></div>${mine}`;
  }
  const answer=`<div class="so-close-answer"><span>The answer</span><strong class="so-close-actual">${figure(q.correct,unit)}</strong></div>`;
  if(frame.kind==='actual')return answer+mine;
  const wayOff=state.mode==='wayoff', nowOut=(state.wayOut??[]).some(row=>row.id===state.player?.id);
  const place=state.answerCorrect?(state.selection===q.correct?'Bang on! Exact answer!':'So close! You win!'):placeHeadings[state.earned]??'Round complete';
  const heading=!wayOff?place:nowOut?'You’re out!':state.out?'Round complete':state.answerCorrect?'Closest of all!':'You’re still in!';
  const detail=!guessed?'<p>No guess submitted.</p>':`<p>Your guess: ${formatNumber(state.selection,unit)}</p><p>${awayBy(Math.abs(state.selection-q.correct),unit)}</p>`;
  return `<div class="so-close-final-copy"><div class="so-close-round-winner"${nowOut?' data-out':state.answerCorrect?' data-won':''}>${state.player?face(state.player,nowOut?'sad':state.answerCorrect||(wayOff?!state.out:state.earned)?'happy':''):''}<h3>${heading}</h3>${detail}${guessed&&!wayOff?`<strong class="so-close-points">+${state.earned??0} pts</strong>`:''}</div>${answer}${wayOutView(state,escape)}</div>`;
}

/* No result information appears in the ordinary presentation until its stage.
   All answers have already been locked on the server when this sequence begins. */
export function soCloseRevealView(state,frame,host,escape){
  frame=stageFrame(frame,state.estimateReveal);
  const q=state.question, unit=q.unit;
  const source=frame.kind==='winner'&&q.source?`<a class="question-source" href="${escape(q.source)}" target="_blank" rel="noopener noreferrer">Answer source</a>`:'';
  if(!host)return phoneReveal(state,frame,escape)+source;
  const measure=v=>formatNumber(v,unit);
  const rows=orderedGuesses(state);
  const ruler=estimateRulerView(state,frame,escape);
  const head=(inside,extra='')=>`<div class="so-close-reveal-head"${extra}>${inside}</div>${ruler}`;
  const guesses=state.estimateReveal.count;
  if(frame.kind==='opening')return head(`<h2>All guesses are locked.</h2><p>${guesses===1?'Here comes 1 guess.':`Here come all ${guesses}, one at a time.`}</p>`);
  if(frame.kind==='guesses')return head(rows.slice(frame.from,frame.shown).map(row=>`<div class="so-close-guess-card" data-guess-id="${escape(row.id)}">${face(row)}<span class="so-close-who">${escape(row.name)}</span><strong>${rolling(measure(row.guess),frame)}</strong></div>`).join('')+`<div class="eyebrow">Guess ${frame.shown} of ${guesses}</div>`,' data-kind="guess"');
  if(frame.kind==='suspense')return head(`<h2>${frame.static?'Waiting for the actual answer':'And the answer is…'}</h2>`,' data-kind="suspense"')+(frame.static?stillGuesses(rows,unit,escape,rows.length<=12):'');
  if(frame.kind==='actual')return head(`<div class="eyebrow">The answer</div><strong class="so-close-actual">${rolling(measure(q.correct),frame)}</strong>`,' data-kind="answer"');
  const winners=rows.filter(row=>row.won), points=state.mode!=='wayoff';
  const closest=winners[0];
  const say=safe=>!closest?'No guesses this round':points?names(winners,safe)+(winners.length===1?' wins the round!':' share the win!'):names(winners,safe)+(winners.length===1?' was closest!':' were closest!');
  const heading=say(escape), headFit=headingFit(say(text=>text),Boolean(state.wayOut));
  // Everybody, closest first, for a screen reader: on the screen the ruler already says it.
  const list=[...rows].sort((a,b)=>a.distance-b.distance);
  return `<div class="so-close-final-copy"><div class="so-close-round-winner"${closest?' data-won':''}>${closest?`<div class="so-close-faces">${winners.slice(0,4).map(row=>face(row,'happy')).join('')}</div>`:''}<div><h3${headFit}>${heading}</h3>${closest?`<p>${winners.length>2?winners.slice(0,5).map(row=>escape(row.name)).join(', ')+(winners.length>5?` + ${winners.length-5} more`:'')+' · ':''}${awayBy(closest.distance,unit)}${points?` · +${closest.points} pts${winners.length>1?' each':''}`:''}</p>`:''}</div></div>
    <div class="so-close-answer"><span>The answer</span><strong class="so-close-actual">${measure(q.correct)}</strong></div>${wayOutView(state,escape)}</div>
    ${ruler}
    <ol class="so-close-guesses sr-only" aria-label="All guesses, closest first">${list.map(row=>`<li data-nearest="${row.won}"><strong>${face(row)}${escape(row.name)}${computerTag(row)}</strong><span>${measure(row.guess)}</span><small>${awayBy(row.distance,unit)}${points?` · +${row.points} pts`:''}</small></li>`).join('')}</ol>${source}`;
}
