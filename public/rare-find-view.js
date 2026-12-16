import { questionLevelBadge } from './question-level.js';
// Original TV-first rarity show. User text must always be escaped before injection into markup.
import { partyFinale } from './party-finale.js';
import {replayButtons} from './game-night.js';
import { avatarView } from './party-views.js';
import { face } from './player-face.js';
import { teamScoreboard } from './game-views.js';
import { tvStepNote } from './captain-controls.js';
// A decorative seal from the original vault set. It is identical for every topic.
const vaultSeal = '<span class="rare-vault-seal" aria-hidden="true"></span>';

function cabinet(s, escape) {
  const roster=s.roster??[];
  const sealed=new Set(s.whoIsIn??[]);
  const drawers=Array.isArray(s.whoIsIn)?roster.map(player=>{
    const locked=sealed.has(player.id);
    return `<li class="${locked?'is-in':'is-waiting'}">${avatarView(player,escape)}<span>${escape(player.name)}</span>
      <b><i aria-hidden="true">${locked?'✓':'…'}</i><span>${locked?'Sealed':'Writing'}</span></b></li>`;
  }).join(''):'';
  const count=drawers?sealed.size:s.party.submissions, total=drawers?roster.length:s.party.responseTarget;
  return `<div class="rare-wait rare-cabinet">${vaultSeal}<div class="answer-wall">
    ${drawers?`<ul class="face-wall" aria-label="Contestant drawers">${drawers}</ul>`:''}
    <p role="status"><strong>${count}</strong> of ${total} responses locked</p></div>
    <p>Answers stay sealed until review or reveal.</p></div>`;
}

function rarityReason(group, panelSize) {
  if (!panelSize) return group.count === 1 ? 'Only one player chose this' : `${group.count} players chose this`;
  const mentions = Number.isInteger(group.mentions)
    ? `${group.mentions} of ${panelSize} panellists named this`
    : `Outside the panel list · ${group.basePoints} base points`;
  return group.matchPenalty ? `${mentions} · Shared answer −${group.matchPenalty}` : mentions;
}

function revealRows(p,escape){
 const groups=p.results?.groups||[];
 const invalid=p.results?.invalid||[];
 return `<div class="rare-reveal-rows" role="list" aria-label="Actual answers and how often each was given">
   ${groups.length?groups.map(group=>`<article class="rare-answer-row" role="listitem">
     ${vaultSeal}
     <div class="rare-answer-name"><strong>${escape(group.answer)}</strong>
       <span class="rare-score-reason">${rarityReason(group,p.panelSize)}</span>
       <span>${group.members.map(member=>face(member)+escape(member.name)).join(' · ')}${group.reviewed?' · Host-approved':''}</span></div>
     <div class="rare-answer-score"><strong>+${group.points}</strong><span>POINTS EACH</span></div>
   </article>`).join(''):'<p class="rare-muted">No valid answers submitted this round.</p>'}
   ${invalid.length?`<div class="rare-invalid-list"><strong>Unaccepted entries · 0 points</strong>
     ${invalid.map(entry=>`<p>${escape(entry.name)}: ${escape(entry.answer)}</p>`).join('')}</div>`:''}
 </div>`;
}
function reviewQueue(p,escape){
 const rows=p.reviews||[];
 return `<section class="rare-review-area"><h2>${vaultSeal}Host answer review</h2>
  <p>These answers are not recognised by the curated list. Approve only if they genuinely fit this specific question. Your decisions are recorded. ${p.reviewSource?`<a class="rare-review-source" href="${escape(p.reviewSource)}" target="_blank" rel="noopener noreferrer">Open the topic reference</a>`:'No external reference is attached for this topic; verify unfamiliar answers before accepting.'}</p>
  <div class="rare-review-list">${rows.map(row=>`<article class="rare-review-row">
   <div><strong>${escape(row.answer)}</strong><small>${row.count} ${row.count===1?'entry':'entries'} · ${row.decision?(row.decision==='approve'?'Accepted':'Rejected'):'Review required'}</small></div>
   <div class="rare-review-buttons">
     <select aria-label="Match ${escape(row.answer)} to an accepted answer" data-review-select="${escape(row.token)}">
       <option value="" ${!row.canonical?'selected':''}>Accept as another valid answer</option>
       ${p.answerChoices.map(choice=>`<option value="${escape(choice)}" ${row.canonical===choice?'selected':''}>Match: ${escape(choice)}</option>`).join('')}
     </select>
     <button type="button" class="button outline small" data-action="rare-review-approve" data-review-token="${escape(row.token)}" aria-pressed="${row.decision==='approve'}">Accept</button>
     <button type="button" class="button outline small" data-action="rare-review-reject" data-review-token="${escape(row.token)}" aria-pressed="${row.decision==='reject'}">Reject</button>
   </div></article>`).join('')}</div>
  <p class="rare-review-footnote">${p.remaining} ${p.remaining===1?'answer still needs':'answers still need'} a decision.</p>
  </section>`;
}
function finalRows(s,escape,host){
 if(s.playStyle==='teams'){
   const own=s.teams.find(team=>team.id===s.player?.team);
   return `<div class="rare-finale"><h1>Final team scores</h1>${host
     ? partyFinale(s,{host,escape})+'<p>Average points per player</p>'+teamScoreboard(s.teams)
     : partyFinale(s,{host,escape,winner:true})+(own ? `<p>Team ${escape(own.name)} · ${own.score.toLocaleString()} pts per player</p>` : '')}</div>`;
 }
 if(!host)return `<div class="rare-finale">${partyFinale(s,{host,escape,winner:true})}</div>`;
 const rankings=s.players||[];
 const highest=rankings[0]?.score??0;
 const top=rankings.filter(entry=>entry.score===highest);
 const title=top.length===1?escape(top[0].name)+' found the edge!':'It’s a shared Rare Find win!';
 return `<div class="rare-finale"><span class="rare-eyebrow">RARE FIND · FINAL RESULTS</span>
  <h1>${title}</h1>${partyFinale(s,{host,escape})}<p>${s.party.panelSize?'Fewer panel mentions earned more points.':'Correct answers scored best when nobody else thought of them.'}</p>
  <ol class="rare-final-leaders">${rankings.map(entry=>{
    const rank=rankings.findIndex(candidate=>candidate.score===entry.score)+1;
    return `<li><span><b>${rank}.</b> ${face(entry)}${escape(entry.name)}</span><strong>${entry.score.toLocaleString()} PTS</strong></li>`;
  }).join('')}</ol>
  </div>`;
}
export function rareFindView(s,{host,canControl,escape,icons,reply}){
 const p=s.party;
 if(!p||p.type!=='rare')return '';
 const phase=s.phase,write=phase==='rare-write',review=phase==='rare-review',reveal=phase==='rare-reveal',finished=phase==='finished';
 const header=host?`<header class="rare-head"><span class="rare-wordmark">RARE<span>FIND</span></span>
   <span class="rare-round">ROUND ${s.index+1} / ${s.total}</span>
   <span class="rare-status">${write?'SEEK AN ANSWER':review?'HOST REVIEW':reveal?'RARITY REVEAL':'GAME COMPLETE'}</span></header>`
   : finished?'':`<span class="rare-round">Round ${s.index+1} of ${s.total}</span>`;
 let stage='',footer='';
 if(finished){
  stage=finalRows(s,escape,host);
  if(canControl)footer=`<div class="rare-footer">${replayButtons(s,icons)}</div>`;
 }else{
  const prompt=`<div class="rare-prompt"><span class="rare-eyebrow">${escape(p.category)} · ${p.panelSize ? 'UK RESEARCH PANEL' : 'ROOM RARITY'}</span> ${questionLevelBadge(p.difficulty)}
    <h1>${escape(p.prompt)}</h1>
    <p>${p.panelSize?(review?'Match a spelling to its listed answer for full credit. An unlisted valid answer earns 20 base points.':write?'Choose quietly. Score more when fewer of the 20 UK participants named your answer. A shared answer costs 5 points.':'Out of 20 UK participants, how many named each answer in one minute?'):write?'Try for a valid answer nobody else will choose. Unique: 200 pts · two matches: 100 each · 3+: 50 each.':
      review?'Unrecognised entries must be checked before any round results can be revealed.':
      'These are the real submissions from your room. Different spellings of accepted answers count together.'}</p></div>`;
  let body='';
  if(write){
    if(host)body=cabinet(s,escape);
    else if(p.answered)body=`<div class="rare-locked rare-receipt" role="status">${vaultSeal}<strong>Answer locked</strong><span>${escape(p.ownAnswer)}</span><p>Watch the TV for the reveal.</p></div>`;
    else body=`<form id="bluff-form" class="rare-entry-form"><label for="rare-answer">${vaultSeal}Your answer</label>
      <textarea id="rare-answer" name="reply" maxlength="60" rows="2" required placeholder="Type your answer…">${escape(reply??'')}</textarea>
      <button class="button primary" type="submit">Lock in my answer ${icons('check')}</button>
      </form>`;
    // The captain's phone can close the answers too (for someone who has wandered off); the TV wording is unchanged.
    if(canControl)footer=`<div class="rare-footer"><button type="button" class="button outline" data-action="advance">${host?'Close answers / review':'Close answers'}</button></div>`;
  }else if(review){
    body=host?reviewQueue(p,escape):`<div class="rare-wait rare-receipt" role="status">${vaultSeal}
      <strong>Answers are being checked</strong><p>The TV host is reviewing unusual answers before the scores appear.</p>
      ${canControl?`<p class="captain-tv-step" role="note">${escape(tvStepNote('rare',phase))}</p>`:''}</div>`;
    if(host)footer=`<div class="rare-footer"><button type="button" class="button primary" data-action="advance" ${p.remaining?'disabled':''}>
      ${p.remaining?'Review all answers to continue':'Reveal real answers and points'} ${icons('arrow-right')}</button></div>`;
  }else if(reveal){
    if(host) body=`<div class="rare-reveal-head"><strong>${p.results.valid} valid responses</strong><span>${p.results.responded} submitted · ${p.results.invalidCount} unaccepted</span></div>`+revealRows(p,escape)+
      (p.source?`<p class="rare-source"><a href="${escape(p.source)}" target="_blank" rel="noopener noreferrer">${p.panelSize?'Panel data · Banks &amp; Connell':'Review reference source'}</a></p>`:'');
    else {
      const ownGroup=p.results.groups.find(group=>group.members.some(member=>member.id===s.player?.id));
      const reason=ownGroup?rarityReason(ownGroup,p.panelSize):p.answered?'Answer not accepted.':'Round closed.';
      body=`<div class="rare-locked rare-receipt rare-result" role="status">${vaultSeal}<span>${escape(p.ownAnswer||'No answer submitted')}</span><strong>+${p.earned} pts</strong><p>${reason}</p></div>`;
    }
    if(canControl)footer=`<div class="rare-footer"><button type="button" class="button primary" data-action="advance">
      ${s.index+1<s.total?'Next rarity round':'Show final standings'} ${icons('arrow-right')}</button></div>`;
  }
  const team=s.teams?.find(entry=>entry.id===s.player?.team);
  const phonePrompt=write&&!p.answered?`<div class="rare-prompt">${team?`<span class="rare-eyebrow">Team ${escape(team.name)}</span>`:''}${questionLevelBadge(p.difficulty)}<h1>${escape(p.prompt)}</h1></div>`:'';
  stage=(host?prompt:phonePrompt)+body;
 }
 return `<section class="game-panel rare-game" data-rare-phase="${phase}">${header}<div class="rare-stage">${stage}</div>${footer}</section>`;
}
