// Original, room-sourced popularity show. All answers are prewritten opinions;
// the percentage bars are derived exclusively from votes in this room.
import { partyFinale } from './party-finale.js';
import {replayButtons} from './game-night.js';
import { face } from './player-face.js';
const letters='ABCD';
const phaseLabels={'top-poll':'ROOM POLL','top-guess':'YOUR PREDICTION','top-reveal':'THE ANSWERS',finished:'FINAL STANDINGS'};
// Original envelope artwork from the show's instruction film.
const ballotArt='<img class="top-ballot-art" src="/live-art/topanswers-ballot.webp" width="240" height="160" alt="">';
const asNumber=value=>Number.isFinite(value)?value.toLocaleString('en-GB'):'0';

function optionCards(party,phase,host,escape){
  const revealed=phase==='top-reveal';
  const poll=phase==='top-poll';
  const guesses=phase==='top-guess';
  const canChoose=!host&&(poll?!party.pollLocked:guesses?!party.predictionLocked:false);
  const leaderChoices=new Set(party.results?.leaders||[]);
  const total=party.results?.totalVotes??0;
  return '<div class="top-options'+(revealed?' top-revealed':'')+'">'+party.options.map((option,index)=>{
    const count=revealed?(party.counts[index]||0):0;
    const leader=revealed&&leaderChoices.has(index);
    const percentage=revealed&&total?Math.round(count/total*100):0;
    const cls='top-option'+(leader?' is-leader':'')+(revealed?' is-revealed':'');
    const body='<span class="top-option-letter">'+letters[index]+'</span><span class="top-option-body">'+
      '<strong>'+escape(option)+'</strong>'+
      (leader?'<span class="top-number-one">'+(leaderChoices.size>1?'Joint favourite':'Room favourite')+'</span>':'')+
      (revealed?'<span class="top-bar-track" aria-hidden="true"><span style="width:'+percentage+'%"></span></span>':'')+
      '</span>'+
      (revealed?'<span class="top-vote-tally"><strong>'+percentage+'%</strong><small>'+count+' '+(count===1?'vote':'votes')+'</small></span>':'');
    return canChoose?'<button type="button" class="'+cls+'" data-action="'+(poll?'top-poll':'top-guess')+'" data-option="'+index+'">'+body+'</button>'
      :'<div class="'+cls+'">'+body+'</div>';
  }).join('')+'</div>';
}
function scores(state,escape,host){
  const scores=state.players??[];
  const best=scores[0]?.score??0;
  const winners=scores.filter(row=>row.score===best);
  const headline=winners.length===1?escape(winners[0].name)+' read the room!':'A shared top answer!';
  let rank=1;
  const standings=scores.map((row,index)=>{
    if(index && row.score!==scores[index-1].score) rank=index+1;
    return '<li><span><b>'+rank+'.</b> '+face(row)+escape(row.name)+'</span><strong>'+asNumber(row.score)+' PTS</strong></li>';
  }).join('');
  return '<div class="top-finale"><span class="top-hero-tag">THE FINAL REVEAL</span>'+
    '<h1>'+headline+'</h1>'+partyFinale(state,{host,escape})+'<p>The real votes are in. Here are the final scores.</p>'+
    '<ol class="top-final-scores">'+standings+'</ol>'+
    '</div>';
}

export function topAnswersView(state,{host,canControl,escape,icons}){
  const {party,phase,index,total}=state;
  if(!party||party.type!=='topanswers')return '';
  const finished=phase==='finished';
  const poll=phase==='top-poll';
  const guess=phase==='top-guess';
  const reveal=phase==='top-reveal';
  const complete=poll?party.pollCount:party.predictionCount;
  const target=poll?party.pollResponseTarget:party.guessResponseTarget;
  const currentStatus=poll?'POLLING THE ROOM':guess?'PREDICT THE TOP CHOICE':reveal?'THE REAL VOTES':'GAME COMPLETE';
  const label=phaseLabels[phase]||'TOP ANSWERS';
  let content='',actions='';
  if(finished){
    content=scores(state,escape,host)+
      (!host?'<p class="top-personal-final">Your score: <strong>'+asNumber(state.player?.score)+' points</strong></p>':'')+
      (canControl?'<div class="actions top-final-controls">'+replayButtons(state,icons)+'</div>':'');
  } else {
    const note=poll
      ?'Pick your favourite. Keep your vote secret.'
      :guess
        ?'Which choice will get the most votes? Keep your prediction secret.'
        :'Each bar shows the share of votes in this room.';
    const locked=poll?party.pollLocked:guess&&party.predictionLocked;
    let status='';
    if(reveal){
      const leaders=party.results?.leaders||[];
      const topNames=leaders.map(i=>party.options[i]);
      const voted=party.results?.totalVotes??0;
      const lead=voted===0?'No ballots this round':topNames.length>1?'Joint room favourites':'The room’s favourite';
      status='<div class="top-reveal-message" role="status"><strong>'+lead+'</strong>'+
        (topNames.length?'<span>'+topNames.map(escape).join(' / ')+'</span>':'')+
        '<small>'+voted+' '+(voted===1?'ballot':'ballots')+' counted</small>'+
        (!host?'<b>+'+asNumber(party.earned)+' points this round</b>':'')+'</div>';
    }else if(host){
      status='<div class="top-progress" role="status">'+ballotArt+'<div class="top-counter"><strong>'+complete+' / '+target+'</strong> <span>'+
        (poll?'ballots':'predictions')+' sealed</span></div></div>';
    }else if(locked){
      status='<div class="top-progress top-progress-locked" role="status">'+ballotArt+
        '<strong>'+(poll?'Ballot sealed':'Prediction sealed')+'</strong><p>'+
        (poll?'Next, predict the room’s favourite.':'Watch the TV for the room’s votes.')+'</p></div>';
    }
    if(!host&&(locked||reveal)){
      content=status;
    }else{
      const roundTag=host?'':'<small class="top-compact-round">Round '+(index+1)+' / '+total+'</small>';
      content='<div class="top-question"><span class="top-phase-ribbon">'+(host?'':ballotArt)+
        '<span class="top-hero-tag">'+label+'</span>'+roundTag+'</span><h1>'+escape(party.prompt)+'</h1><p>'+note+'</p></div>'+
        optionCards(party,phase,host,escape)+(host?status:'');
    }
    if(canControl)actions='<div class="top-advance"><button type="button" class="button '+(reveal?'primary':'outline')+'" data-action="advance">'+
      (poll?'Close poll and start predictions':guess?'Reveal real vote totals':index+1<total?'Next room poll':'Show final standings')+
      ' '+icons('arrow-right')+'</button></div>';
  }
  return '<section class="game-panel top-game" data-top-phase="'+phase+'">'+
    '<header class="top-header"><span class="top-wordmark">TOP<span>ANSWERS</span></span>'+
    '<span class="top-round">ROUND '+(index+1)+' / '+total+'</span>'+
    '<span class="top-live"><i aria-hidden="true"></i>'+currentStatus+'</span></header>'+
    '<div class="top-stage">'+content+'</div>'+actions+'</section>';
}
