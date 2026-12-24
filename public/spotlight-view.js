import { questionLevelBadge } from './question-level.js';
import { partyFinale } from './party-finale.js';
import {replayButtons} from './game-night.js';
import { face, ownMood } from './player-face.js';
import { wordFitStyle } from './word-fit.js';

const choices=['A','B','C','D'];
const stageTag={
  'spotlight-ready':'CONTESTANT UP NEXT',
  'spotlight-expert':'EXPERT ADVICE',
  'spotlight-answer':'FINAL ANSWER',
  'spotlight-reveal':'THE REVEAL',
  finished:'FINAL STANDINGS',
};

function wheelFaces(roster,escape,party) {
  // Never imply the wheel excludes people when a large group will not fit legibly.
  if(roster.length>10) return '<span class="spotlight-wheel-size">ALL '+roster.length+' PLAYERS</span>';
  // Faces, upright around the rim (5 December 2026): long names were cut to "Bartholo…" on the wheel, and the
  // full names are on the two desks beneath it. The contestant and the expert light up.
  return roster.map((player,index) => {
    const angle=index*360/roster.length;
    const role=player.id&&player.id===party.contestant?.id?'contestant':player.id&&player.id===party.expert?.id?'expert':'';
    return '<span class="spotlight-wheel-seat" style="--angle:'+angle+'deg"'+(role?' data-role="'+role+'"':'')+' title="'+escape(player.name)+'">'+face(player)+'</span>';
  }).join('');
}

function castDesk(role, player, { active, own, mood, escape }) {
  const name=player ? escape(player.name) : 'Wheel decides';
  const portrait=player ? face(player, mood) : '<span class="spotlight-unassigned" aria-hidden="true">?</span>';
  const label=(own?'You · ':'')+role;
  return '<article class="spotlight-person" data-desk="'+role.toLowerCase()+'"'+(active?' data-on-air':'')+'>'+
    '<span class="spotlight-medallion">'+portrait+'</span><div class="spotlight-nameplate"><small>'+label+
    '</small><strong'+(player?wordFitStyle(player.name,13,.5):'')+'>'+name+'</strong></div></article>';
}

function questionPanel(party,escape,host) {
  const question=party.question;
  if(!question) return '';
  return '<div class="spotlight-question"><span class="spotlight-topic">'+escape(party.topic||'MIXED BAG')+
    '</span> '+(host?'':questionLevelBadge(question.difficulty))+'<h2>'+escape(question.prompt)+'</h2></div>';
}

function optionsPanel(party,phase,{host,escape}) {
  const question=party.question;
  if(!question)return '';
  const advice=phase==='spotlight-expert'&&party.expertTurn&&!party.expertSubmitted&&!host;
  const answer=phase==='spotlight-answer'&&party.contestantTurn&&!party.contestantSubmitted&&!host;
  const revealed=phase==='spotlight-reveal'||phase==='finished';
  // Watching phones play along (19 December 2026): one private guess that scores nothing, then the playbill shows it.
  if(!host&&party.canGuess) {
    return '<p class="spotlight-along-head">Play along · private, scores nothing</p><div class="spotlight-options">'+question.options.map((option,index)=>
      '<button type="button" class="spotlight-choice" data-action="spotlight-along" data-option="'+index+'"><span class="spotlight-choice-letter">'+choices[index]+'</span><span>'+escape(option)+'</span></button>').join('')+'</div>';
  }
  if(!host&&!advice&&!answer&&!revealed) {
    const mine=party.yourGuess?.option;
    return '<ol class="spotlight-playbill">'+question.options.map((option,index)=>
      '<li'+(mine===index?' data-mine':'')+'><b aria-hidden="true">'+choices[index]+'</b><span>'+escape(option)+'</span>'+(mine===index?'<small>YOUR GUESS</small>':'')+'</li>').join('')+'</ol>';
  }
  return '<div class="spotlight-options">'+question.options.map((option,index) => {
    const chosen=party.choice===index&&revealed;
    const correct=revealed&&question.correct===index;
    const advised=party.advice===index&&revealed;
    const selected=advice||answer;
    const control=advice?'spotlight-advice':answer?'spotlight-answer':'';
    const cls='spotlight-choice'+(correct?' is-correct':'')+(chosen?' is-contestant':'')+(advised?' is-expert':'');
    const tag=correct?'CORRECT':chosen?'LOCKED':advised?'EXPERT':'';
    return selected
      ? '<button type="button" class="'+cls+'" data-action="'+control+'" data-option="'+index+'"><span class="spotlight-choice-letter">'+choices[index]+'</span><span>'+escape(option)+'</span></button>'
      : '<div class="'+cls+'"><span class="spotlight-choice-letter">'+choices[index]+'</span><span>'+escape(option)+'</span>'+(tag?'<small>'+tag+'</small>':'')+'</div>';
  }).join('')+'</div>';
}

export function spotlightView(state,{host,canControl,escape,icons}) {
  const {party,phase,index,total}=state;
  if(!party || party.type!=='spotlight')return '';
  const ready=phase==='spotlight-ready';
  const revealed=phase==='spotlight-reveal';
  const finished=phase==='finished';
  const tag=stageTag[phase]??'SPOTLIGHT WHEEL';
  const contestant=party.contestant?.name??'Contestant';
  const expert=party.expert?.name??'Expert';
  const wheel=!host?'':'<div class="spotlight-wheel-wrap"><div class="spotlight-wheel '+(ready?'is-ready':'has-spun')+'">'+
    '<div class="spotlight-wheel-segments" aria-hidden="true"></div>'+
    wheelFaces(party.roster,escape,party)+
    '<div class="spotlight-wheel-core"><span>SPOTLIGHT</span><b>WHEEL</b><small>'+(ready?'WHO WILL HELP?':escape(party.topic??'TAKE THE STAGE'))+'</small></div>'+
    '</div><span class="spotlight-wheel-pointer" aria-hidden="true">▼</span></div>';
  // On a phone the answer page names both people beside their points, so they are not listed at the top as well.
  const cast=!host&&revealed?'':'<div class="spotlight-cast">'+
    castDesk('Contestant',party.contestant,{active:ready||phase==='spotlight-answer',own:!host&&party.contestantTurn,mood:phase==='spotlight-reveal'?party.points?'happy':'sad':'',escape})+
    castDesk('Expert',party.expert,{active:phase==='spotlight-expert',own:!host&&party.expertTurn,mood:phase==='spotlight-reveal'?party.expertPoints?'happy':'sad':'',escape})+'</div>';
  let controls='';
  let content='';
  // A contestant whose phone was away has their turn skipped by itself, with no score change (5 December 2026).
  const skippedMe=!host&&party.skipped?.some(row=>row.id===state.player?.id);
  const skipNote=party.skipped?.length&&!revealed?'<p class="away-skip-note" role="status"><strong>'+(skippedMe?'Your turn was skipped':'Away — turn skipped')+'</strong>'+
    (skippedMe?'Your phone was away, so your turn passed with no change to the scores. You are back in the rotation.'
      :escape(party.skipped.map(row=>row.name).join(', '))+(party.skipped.length===1?' was':' were')+' away, so the turn passed with no change to the scores.')+'</p>':'';
  if(finished) {
    const ranks=state.players??[];
    const top=ranks[0]?.score??0;
    const winners=ranks.filter(player=>player.score===top);
    const headline=winners.length===1?escape(winners[0].name)+' takes the spotlight!':'A shared spotlight!';
    content='<div class="spotlight-final"><span class="spotlight-final-kicker">THE FINAL SPOTLIGHT</span>'+
      '<h1>'+headline+'</h1>'+partyFinale(state,{host,escape})+'<p>Every contestant had their chance to shine.</p>'+
      '<ol class="spotlight-final-ranking"'+(ranks.length>12?' data-crowd':'')+'>'+ranks.map(person=>'<li><span><b>'+(ranks.findIndex(other=>other.score===person.score)+1)+'</b> '+face(person)+escape(person.name)+'</span><strong>'+person.score.toLocaleString()+' PTS</strong></li>').join('')+'</ol>'+
      (!host?'<p class="spotlight-personal-final">Your points: <b>'+(state.player?.score?.toLocaleString()??0)+'</b></p>':'')+
      (!host&&party.playAlong?.guessed?'<p class="spotlight-along-note">Playing along you got '+party.playAlong.right+' of '+party.playAlong.guessed+' right.</p>':'')+
      (canControl?'<div class="actions">'+replayButtons(state,icons)+'</div>':'')+
      '</div>';
  } else if(ready) {
    const myTurn=!host&&party.contestantTurn;
    const cue=myTurn?'You have the final say after your expert gives advice.':'The wheel picks a topic and an expert to advise '+contestant+'.';
    // The phone shows the contestant's own face; the TV has the wheel of faces beside the name.
    content='<div class="spotlight-up-next">'+(host||!party.contestant?'':'<span class="spotlight-star">'+face(party.contestant)+'</span>')+'<div class="spotlight-billing">'+
      '<span class="spotlight-final-kicker">'+(myTurn?'YOUR TURN AS CONTESTANT':'NEXT IN THE SPOTLIGHT')+'</span>'+
      '<h1'+wordFitStyle(contestant,host?12:17)+'>'+escape(contestant)+'</h1><p>'+escape(cue)+'</p></div>'+skipNote+'</div>';
    controls=canControl?'<button class="button primary spotlight-primary" data-action="advance">Spin for an expert '+icons('aperture')+'</button>':'';
  } else {
    const status=phase==='spotlight-expert'
      ? party.expertTurn?'Tap an answer to advise '+contestant+' privately.':expert+' is choosing a private recommendation.'
      : phase==='spotlight-answer'
        ? party.contestantTurn?'Tap your final answer.':contestant+' is choosing their final answer.'
        : '';
    const acting=!host&&(phase==='spotlight-expert'&&party.expertTurn||phase==='spotlight-answer'&&party.contestantTurn);
    const along=party.playingAlong?' · '+party.playingAlong+' playing along':'';
    const roleMessage=host
      ? '<p class="spotlight-stage-note">'+(phase==='spotlight-expert'?'The expert is advising privately.'+along:
        phase==='spotlight-answer'?'The contestant has the final say.'+along:'The question and roles are revealed.'+
        (party.guessers?' '+party.guessedRight+' of '+party.guessers+' playing along got it.':''))+'</p>'
      : revealed ? '' : '<p class="spotlight-role-note"'+(acting?' data-your-cue':'')+'>'+escape(status)+'</p>';
    const privateHint=phase==='spotlight-answer'&&party.contestantTurn
      ? '<p class="spotlight-expert-tip">Expert advice: <strong>'+
        (party.advice===null?'No suggestion provided':escape(party.question.options[party.advice]))+
        '</strong></p>':'';
    // On the TV two long names share one line with their points, so the line is set smaller; a phone fits each card.
    const names=contestant.length+expert.length,awardFit=host&&names>34?' style="--word-fit:'+Math.max(.7,Math.round(3400/names)/100)+'"':'';
    const revealSummary=revealed?'<div class="spotlight-awards"'+awardFit+'><div><small>'+(!host&&party.contestantTurn?'YOU · ':'')+'CONTESTANT</small>'+(host?'':face(party.contestant,party.points?'happy':'sad'))+'<strong'+(host?'':wordFitStyle(contestant,14,.6))+'>'+escape(contestant)+'</strong><b>+'+party.points+' pts</b></div>'+
      '<div><small>'+(!host&&party.expertTurn?'YOU · ':'')+'EXPERT</small>'+(host?'':face(party.expert,party.expertPoints?'happy':'sad'))+'<strong'+(host?'':wordFitStyle(expert,14,.6))+'>'+escape(expert)+'</strong><b>+'+party.expertPoints+' pts</b></div></div>':'';
    const source=revealed&&party.question?.source?'<p class="spotlight-source">Source: <a href="'+escape(party.question.source)+'" target="_blank" rel="noopener noreferrer">Read the reference</a></p>':'';
    const locked=phase==='spotlight-expert'&&party.expertTurn&&party.expertSubmitted
      ||phase==='spotlight-answer'&&party.contestantTurn&&party.contestantSubmitted
      ||!host&&!revealed&&party.yourGuess;
    const ownAlong=!host&&revealed&&party.yourGuess?'<p class="spotlight-along-note has-mood" role="status">'+ownMood(state.player,party.yourGuess.right?'happy':'sad')+(party.yourGuess.right?'Your play-along guess was right.':'Your play-along guess missed.')+'</p>':'';
    content='<div class="spotlight-question-stage">'+questionPanel(party,escape,host)+privateHint+
      (host?'':roleMessage)+optionsPanel(party,phase,{host,escape})+(host?roleMessage:'')+
      (locked?'<p role="status" class="spotlight-locked">Your selection is locked in.</p>':'')+
      revealSummary+ownAlong+source+'</div>';
    // The captain's phone never offers to skip the captain's own turn: as the expert they advise, and as the
    // contestant they answer. Skipping is for someone else's slow turn. The TV keeps every button.
    if(canControl&&!acting){
      controls=phase==='spotlight-expert'
        ?'<button class="button outline spotlight-primary" data-action="advance">Continue without advice '+icons('arrow-right')+'</button>'
        :phase==='spotlight-answer'
          ?'<button class="button outline spotlight-primary" data-action="advance">Reveal answer '+icons('eye')+'</button>'
          :'<button class="button primary spotlight-primary" data-action="advance">'+(index+1<total?'Next contestant':'Final standings')+' '+icons('arrow-right')+'</button>';
    }
  }
  return '<section class="game-panel spotlight-game" data-spotlight-phase="'+phase+'">'+
    '<header class="spotlight-head"><strong class="spotlight-brand">SPOTLIGHT<span>WHEEL</span></strong>'+
    '<span class="spotlight-round">ROUND '+(index+1)+' / '+total+'</span>'+
    '<span class="spotlight-state">'+tag+'</span></header>'+
    (finished?content:'<div class="spotlight-stage">'+
      '<aside class="spotlight-wheel-side">'+wheel+cast+'</aside>'+
      '<div class="spotlight-focus">'+content+'</div></div>')+
    (controls?'<div class="spotlight-footer">'+controls+'</div>':'')+'</section>';
}
