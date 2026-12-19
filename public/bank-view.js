// Bank is a public-card game. Only the server's allowed actions enable a phone.
import {computerLevel, computerTag, face} from './player-face.js';
import {replayButtons} from './game-night.js';

const cardId = /^(?:(?:clubs|diamonds|hearts|spades)-(?:[1-9]|1[0-3])|joker-[12])$/;
// Big groups (19 December 2026): a crew plays one seat and the call passes along the crew after every card.
// The server sends this phone's crew (`bank.crew`) and every crew's members (`bank.crews`); a seat is the player otherwise.
const seatIdOf = (state, bank) => bank.crew?.seatId ?? state.player?.id;
const membersOf = (bank, id) => bank.crews?.find(crew => crew.id === id)?.members ?? [];
const callerOf = (bank, id) => bank.crews?.find(crew => crew.id === id)?.callerName;
function crewLine(bank, escape) {
  const crew = bank.crew;
  if (!crew) return '';
  const now = crew.active ? crew.isCaller ? 'Your call for the crew' : `${crew.callerName} has the call`
    : crew.members.length < 2 ? '' : crew.isCaller ? 'You make your crew’s next call' : `${crew.callerName} makes your crew’s next call`;
  return `<p class="bank-crew-line" data-crew="${escape(crew.seatId)}"><b>${escape(crew.name)}</b> · ${escape(crew.members.map(member => member.name).join(', '))}${now ? `<small>${escape(now)}</small>` : ''}</p>`;
}
const points = value => `${value} ${value === 1 ? 'point' : 'points'}`;
const ranks = {1:'A', 11:'J', 12:'Q', 13:'K'};
const suits = {clubs:'♣', diamonds:'♦', hearts:'♥', spades:'♠', joker:'★'};

function trailView(bank, escape) {
  const trail = (bank.turnTrail ?? [{kind:'seen', card:bank.currentCard}]).slice(-6);
  const total = Math.max(trail.length, bank.trailTotal ?? trail.length);
  return `<section class="bank-trail" aria-label="Recent cards this turn">
    <div class="bank-trail-label"><span>Recent cards this turn</span>${total > trail.length ? `<span>Last ${trail.length} of ${total}</span>` : ''}</div>
    <ol>${trail.map((entry,index) => {
      const card = entry.card;
      const direction = entry.direction === 'higher' ? 'Higher' : entry.direction === 'lower' ? 'Lower' : '';
      const won = entry.outcome === 'won';
      const correct = won || entry.outcome === 'correct';
      const lost = ['wrong','pair','joker'].includes(entry.outcome);
      const note = entry.kind === 'opening' ? 'Start · 0' : entry.kind === 'replacement' ? 'Swap · 0'
        : direction ? (correct ? '+1' : '×') : 'Seen';
      const description = `${card.label}. ${direction ? direction + ': ' : ''}${correct ? 'Correct, one point' : lost ? entry.outcome === 'pair' ? 'Equal rank, run lost' : entry.outcome === 'joker' ? 'Joker, bank and run lost' : 'Wrong, run lost' : entry.kind === 'replacement' ? 'Replacement, zero points' : entry.kind === 'opening' ? 'Starter, zero points' : 'Previously face-up card'}.`;
      return `<li class="bank-trail-card${['hearts','diamonds'].includes(card.suit) ? ' is-red' : ''}" data-bank-trail-card="${escape(card.id)}" data-bank-trail-outcome="${lost ? 'lost' : correct ? 'correct' : 'neutral'}"${index === trail.length - 1 ? ' data-bank-trail-current' : ''} aria-label="${escape(description)}" title="${escape(description)}">
        <span class="bank-trail-face" aria-hidden="true">${direction ? `<i>${entry.direction === 'higher' ? '↑' : '↓'}</i>` : ''}<b>${card.suit === 'joker' ? 'JK' : ranks[card.rank] ?? card.rank}</b><span>${suits[card.suit] ?? ''}</span></span><small aria-hidden="true">${note}</small></li>`;
    }).join('')}</ol></section>`;
}

function cardMark(card, escape) {
  const label = card.suit === 'joker' ? 'JK' : ranks[card.rank] ?? card.rank;
  const red = card.suit === 'hearts' || card.suit === 'diamonds';
  return `<i class="bank-rank${red?' is-red':''}" aria-hidden="true">${escape(label)}${suits[card.suit] ?? ''}</i>`;
}

function predictionView(bank, escape, compact = false) {
  const event = bank.latestEvent ?? {};
  if (!['higher','lower'].includes(event.direction)) return '';
  const direction = event.direction === 'higher' ? 'Higher' : 'Lower';
  const result = {correct:'Correct · +1', won:'Correct · target reached', wrong:'Prediction missed', pair:'Same rank · run lost', joker:'Joker · bank wiped'}[event.type];
  if (!result) return '';
  const before = event.previousCard;
  const drawn = bank.currentCard;
  const comparison = before && drawn ? `<span class="bank-ranks" role="img" aria-label="${escape(before.label)} to ${escape(drawn.label)}">${cardMark(before,escape)}<i aria-hidden="true">→</i>${cardMark(drawn,escape)}</span>` : '';
  return `<p class="bank-call" data-bank-call="${escape(event.type)}" role="status"><span><b aria-hidden="true">${event.direction === 'higher' ? '↑' : '↓'}</b> ${direction} chosen</span>${comparison}${compact ? '' : `<strong>${result}</strong>`}</p>`;
}

// The revision belongs to an accepted card/turn action. Presence, SSE counts,
// duplicate acknowledgements, pending-button renders and restoration of the
// same revision must not replay a card or outcome. Initial hydration is quiet.
export function bankPresentationChange(previous, next) {
  if (!previous || !next || previous.gameId !== next.gameId || next.revision !== previous.revision + 1) return null;
  const kind = next.latestEvent?.type;
  if (!['turn-start','replaced','correct','wrong','pair','joker','banked','passed','won'].includes(kind)) return null;
  return {kind, cardChanged:previous.turnId !== next.turnId || previous.currentCard?.id !== next.currentCard?.id};
}

/** Call once after rendering an authoritative Bank snapshot; no timers or input locks. */
export function animateBankChange(stage, previous, next, {reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false} = {}) {
  const change = bankPresentationChange(previous,next);
  if (!change || !stage || reducedMotion) return change;
  const animate = (selector, frames, duration = 300) => {
    stage.querySelectorAll(selector).forEach(element => element.animate?.(frames, {duration,easing:'cubic-bezier(.2,.7,.2,1)'}));
  };
  if (change.cardChanged) animate('.bank-card img', [
    {transform:'translate(-12px,5px) rotate(-4deg)',opacity:.7},
    {transform:'translate(1px,-1px) rotate(.4deg)',offset:.72},
    {transform:'none',opacity:1},
  ],260);
  // An unbroken turn can move points between the two layers. The new seat
  // starts from its own settled balance, even when the previous player lost.
  if (previous.turnId === next.turnId && previous.currentPlayerId === next.currentPlayerId) {
    for (const field of ['combined','bank']) {
      if (previous[field] === next[field]) continue;
      animate(`[data-bank-fill="${field}"]`, [
        {transform:`scaleX(${scoreFraction(previous[field],next.target)})`},
        {transform:`scaleX(${scoreFraction(next[field],next.target)})`},
      ],change.kind === 'banked' ? 390 : 290);
    }
  }
  animate('.bank-call, [data-bank-trail-current]', [{transform:'translateY(4px)',opacity:.65},{transform:'translateY(0)',opacity:1}],220);
  if (change.kind === 'banked') animate('.bank-saved, .bank-outcome-mark', [{transform:'scale(.94)'},{transform:'scale(1.035)',offset:.65},{transform:'scale(1)'}],380);
  else if (change.kind === 'joker') animate('.bank-saved, .bank-run, .bank-outcome-mark', [{transform:'translateX(0)'},{transform:'translateX(-4px)',offset:.25},{transform:'translateX(3px)',offset:.5},{transform:'translateX(0)'}],320);
  else if (['wrong','pair','passed'].includes(change.kind)) animate('.bank-run, .bank-outcome-mark', [{transform:'translateY(-4px)',opacity:.65},{transform:'translateY(0)',opacity:1}],300);
  else if (change.kind === 'won') animate('.bank-victory-mark, .bank-finale-heading', [{transform:'scale(.96)',opacity:.7},{transform:'scale(1)',opacity:1}],420);
  return change;
}

function cardView(card, escape) {
  const id = cardId.test(card?.id ?? '') ? card.id : 'back';
  const label = card?.label ?? 'Playing card';
  return `<figure class="bank-card" data-bank-card="${escape(id)}">
    <span class="bank-card-pocket"><img src="/bank/cards/${id}.svg" width="240" height="336" alt="${escape(label)}" decoding="sync"></span>
    <figcaption>${escape(label)}</figcaption></figure>`;
}

function eventCopy(bank, active, own) {
  const event = bank.latestEvent ?? {};
  const subject = own ? bank.crew ? 'Your crew’s' : 'Your' : bank.crews ? 'The ' + active.name + '’' : active.name + '’s';
  const runLost = `${points(event.runLost)} lost from the run. The bank stays at ${bank.bank}.`;
  if (event.type === 'banked') return {tone:'saved', mark:'✓', badge:'Run saved', title:points(event.banked) + ' banked', phoneTitle:event.banked + ' banked', detail:`${subject} saved bank is now ${bank.bank}.`};
  if (event.type === 'joker') return {tone:'joker', mark:'!', badge:'Bank wiped', title:'Joker! Bank wiped', phoneTitle:'Joker!', detail:`${points(event.runLost)} from the run and ${points(event.bankLost)} from the bank lost.`};
  if (event.type === 'pair') return {tone:'lost', mark:'×', badge:'Run lost · bank safe', title:'Same rank. Turn over.', phoneTitle:'Same rank', detail:runLost};
  if (event.type === 'wrong') return {tone:'lost', mark:'×', badge:'Run lost · bank safe', title:'That prediction missed', phoneTitle:'Prediction missed', detail:runLost};
  if (event.type === 'passed') return {tone:'ended', mark:'→', badge:'Turn ended · bank safe', title:'Disconnected turn ended', phoneTitle:'Turn ended', detail:runLost};
  return null;
}

function tellerMark(id) {
  return `<svg class="bank-teller-mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/bank/teller-marks.svg#${id}"></use></svg>`;
}

function scoreView(bank) {
  return `<dl class="bank-scores" aria-label="Current player’s score">
    <div class="bank-saved"><dt>${tellerMark('vault')}Banked</dt><dd data-bank-saved>${bank.bank}</dd></div>
    <div class="bank-run"><dt>${tellerMark('run')}Run at risk</dt><dd data-bank-run>${bank.run}</dd></div>
    <div class="bank-total"><dt>${tellerMark('goal')}Combined</dt><dd><span data-bank-combined>${bank.combined}</span><small> / ${bank.target}</small></dd></div>
  </dl>`;
}

const scoreFraction = (points, target) => Math.max(0, Math.min(1, points / target));
function progressView(bank, compact=false) {
  // The top, solid layer is secured. The striped layer beneath it reaches
  // the combined score, so only the unsecured segment remains visible.
  const fill = field => `<i data-bank-fill="${field}" style="transform:scaleX(${scoreFraction(bank[field],bank.target)})"></i>`;
  return `<div class="bank-progress${compact?' bank-phone-rule':''}" role="img" style="--bank-lock:${bank.lastBankTotal / bank.target * 100}%" aria-label="${bank.bank} banked, ${bank.run} at risk. ${bank.combined} of ${bank.target} points. Last bank at ${bank.lastBankTotal}.${compact?' Ace low.':''}">
    <div class="bank-progress-track" aria-hidden="true">${fill('combined')}${fill('bank')}<span class="bank-lock-tick"></span></div>
    <div class="bank-progress-labels" aria-hidden="true"><span>Last bank <b>${bank.lastBankTotal}</b></span>${compact?'<span>Ace low</span>':''}<span>Win at <b>${bank.target}</b></span></div>
  </div>`;
}

function standings(bank, escape, final = false) {
  const players = [...bank.players].sort((a,b) => {
    if (a.id === bank.winnerId) return -1;
    if (b.id === bank.winnerId) return 1;
    return b.bank - a.bank;
  });
  return `<ol class="bank-standings" aria-label="${final ? 'Final standings' : 'Saved banks'}">${players.map(player => {
    const winner = player.id === bank.winnerId;
    const active = player.id === bank.currentPlayerId;
    const members = membersOf(bank, player.id).map(member => member.name);
    return `<li${active ? ' data-bank-active' : ''}${winner ? ' data-bank-winner' : ''}>
      ${face(player)}<span class="bank-player-name">${escape(player.name)}${computerTag(player)}${members.length ? `<small class="bank-crew-members" title="${escape(members.join(', '))}">${escape(members.join(' · '))}</small>` : ''}</span>
      <strong>${winner ? bank.combined : player.bank}</strong><small>${winner ? 'WINNER' : 'banked'}</small></li>`;
  }).join('')}</ol>`;
}

function instruction(bank, own) {
  if (bank.phase === 'opening' && bank.currentCard.suit === 'joker') return {title:'An opening Joker', detail:'You can replace this Joker once. Keeping it or drawing another Joker wipes your bank.'};
  if (bank.phase === 'opening') return {title:own ? 'Opening card' : 'Play it or swap?', detail:own ? 'Replace once, or choose Higher or Lower to play this card.' : 'Keep this card and call higher or lower, or replace it once.'};
  if (bank.finalBankDecision) return {title:'Last chance to bank', detail:`Bank your run to save ${bank.combined}, or keep going to ${bank.target}. Banking locks after this point.`};
  if (bank.finalStretch) return {title:'Banking is locked', detail:`${points(bank.target - bank.combined)} to win. Keep predicting Higher or Lower.`};
  if (!bank.run) return {title:'Higher or lower?', detail:'Call the next card. A correct call starts the run.'};
  return {title:'Bank or keep going?', detail:'Wrong or tied cards lose the run. A Joker also empties the bank.'};
}

function actionButtons(bank, pending) {
  const allowed = new Set(bank.availableActions);
  const disabled = pending ? ' disabled' : '';
  const predict = direction => `<button type="button" class="bank-choice bank-${direction}" data-action="bank-predict" data-bank-action="predict" data-bank-direction="${direction}"${disabled}><span aria-hidden="true">${direction === 'higher' ? '↑' : '↓'}</span>${direction === 'higher' ? 'Higher' : 'Lower'}</button>`;
  return `<div class="bank-actions" data-bank-actions aria-busy="${pending}">
    ${allowed.has('higher') || allowed.has('lower') ? `<div class="bank-directions">${allowed.has('higher') ? predict('higher') : ''}${allowed.has('lower') ? predict('lower') : ''}</div>` : ''}
    ${allowed.has('bank') ? `<button type="button" class="bank-save" data-action="bank-save" data-bank-action="bank"${disabled}>Bank ${bank.run} ${bank.run === 1 ? 'point' : 'points'} <span>Finish turn · ${bank.combined} saved</span></button>` : ''}
    ${allowed.has('replace') ? `<button type="button" class="bank-replace" data-action="bank-replace" data-bank-action="replace"${disabled}>Replace opening card <span>Once this turn</span></button>` : ''}
    ${allowed.has('keep') && bank.currentCard.suit === 'joker' ? `<button type="button" class="bank-keep-joker" data-action="bank-keep" data-bank-action="keep"${disabled}>Keep Joker · lose ${bank.bank} banked</button>` : ''}
    <p class="bank-send-status" role="status">${pending ? 'Sending your choice…' : ''}</p>
  </div>`;
}

export function bankView(state, {host, canControl, escape, icons, pending = false}) {
  const bank = state.bank;
  if (!bank) return '';
  const active = bank.players.find(player => player.id === bank.currentPlayerId) ?? {id:bank.currentPlayerId, name:'Player'};
  // In a crew only the member holding the call has the buttons; crewmates watch their own seat's turn.
  const crewWatch = !host && Boolean(bank.crew) && bank.crew.seatId === active.id && !bank.crew.isCaller;
  const own = !host && seatIdOf(state, bank) === active.id && !crewWatch;
  const personal = bank.players.find(player => player.id === seatIdOf(state, bank));
  const caller = callerOf(bank, active.id);
  const finished = state.phase === 'finished';
  const result = bank.phase === 'turn-result';
  const card = cardView(bank.currentCard, escape);
  const copy = result ? eventCopy(bank, active, own || crewWatch) : null;
  const outcome = finished ? 'won' : copy?.tone ?? '';
  const call = predictionView(bank,escape);
  const trail = trailView(bank,escape);
  let content;
  if (finished) {
    const winner = bank.players.find(player => player.id === bank.winnerId) ?? active;
    const won = seatIdOf(state, bank) === bank.winnerId;
    content = `<div class="bank-finale" data-bank-final>
      <div class="bank-finale-heading"><span class="bank-victory-mark" aria-hidden="true">${tellerMark('goal')}</span>
        <div><p class="bank-eyebrow">TARGET REACHED</p><h1>${!host && won ? bank.crew ? 'Your crew wins!' : 'You win!' : escape(winner.name) + (bank.crews ? ' win!' : ' wins!')}</h1>
          <p>${bank.combined} points · ${bank.bank} banked + ${bank.run} in the winning run</p>${predictionView(bank,escape,true)}</div></div>
      ${host ? trail : ''}
      ${host ? standings(bank,escape,true) : `<p class="bank-personal-finish">${won ? bank.crew ? 'Your crew reached the target first.' : 'You reached the target first.' : `${bank.crew ? 'Your crew finished' : 'You finished'} with ${points(personal?.bank ?? 0)} banked.`}</p>`}
      ${canControl ? `<div class="bank-replay actions">${replayButtons(state,icons)}</div>` : '<p class="bank-wait-note">Stay here for the next game.</p>'}
    </div>`;
  } else if (host) {
    const hint = instruction(bank,false);
    const recovery = !result && bank.activeConnected === false ? `<div class="bank-disconnected" role="status"><div><p>${escape(active.name)} is reconnecting.</p>${host && bank.canPass ? `<p class="bank-pass-warning">${escape(bank.passWarning)}</p>` : '<p>The turn stays here while their phone reconnects.</p>'}</div>${host && bank.canPass ? `<button type="button" class="bank-pass" data-action="bank-pass" data-bank-action="pass"${pending ? ' disabled' : ''}>End disconnected turn</button>` : ''}</div>` : '';
    content = `<div class="bank-table">
      <div class="bank-table-card">${card}<span class="bank-card-note">ACE LOW · KING HIGH</span></div>
      <div class="bank-table-play"><div class="bank-player-turn">${face(active)}<p class="bank-eyebrow">${escape(active.name)} · TURN ${bank.turnNumber}</p>${!result && !recovery ? `<span class="bank-phone-cue">${caller ? `${escape(caller)} has the call` : computerLevel(active) ? 'Computer player' : 'On their phone'}</span>` : ''}</div>
        <div class="bank-headline${copy ? ' bank-event' : ''}"${copy ? ` data-bank-event="${escape(bank.latestEvent.type)}" data-bank-tone="${copy.tone}" role="status"` : ''}>
          ${copy ? `<div class="bank-outcome-heading"><span class="bank-outcome-mark" aria-hidden="true">${copy.mark}</span><div><span class="bank-outcome-label">${copy.badge}</span><h1>${escape(copy.title)}</h1></div></div>` : `<h1>${escape(hint.title)}</h1>`}<p>${escape(copy?.detail ?? hint.detail)}</p></div>
        ${call}${scoreView(bank)}${progressView(bank)}${trail}
        ${result && bank.canAdvance && canControl ? '<button type="button" class="bank-next" data-action="advance" data-bank-action="advance">Next player <span aria-hidden="true">→</span></button>' : ''}
      </div></div><div class="bank-room-footer">${recovery}<div class="bank-banks"><span class="bank-eyebrow">SAVED BANKS</span>${standings(bank,escape)}</div></div>`;
  } else {
    const hint = instruction(bank,own);
    const title = copy?.phoneTitle ?? copy?.title ?? (own ? bank.finalBankDecision ? 'Last chance' : hint.title : crewWatch ? `${bank.crew.callerName} has the call` : 'Watch the draw');
    const detail = copy?.detail ?? (crewWatch ? 'Your crew’s turn. Talk it over; the call passes along the crew after every card.' : own ? bank.finalBankDecision ? `Bank now at ${bank.combined}, or risk the final five.` : bank.finalStretch ? `${points(bank.target-bank.combined)} to win. Keep going.` : hint.detail : bank.finalBankDecision ? 'They can bank now or risk the final five.' : bank.finalStretch ? 'They’re in the final stretch. Banking is locked.' : 'Watch their card on the TV. Your turn is coming.');
    const phoneCall = predictionView(bank,escape,Boolean(copy || bank.finalBankDecision || bank.finalStretch));
    content = `<div class="bank-controller"${own ? ' data-bank-own-turn' : ' data-bank-watching'}>
      <div class="bank-phone-cardline">${card}<div><p class="bank-eyebrow">${own ? bank.crew ? 'YOUR CALL FOR THE CREW' : 'YOUR TURN' : crewWatch ? 'YOUR CREW’S TURN' : escape(String(active.name ?? '').toLocaleUpperCase('en-GB')) + (bank.crews ? '’ TURN' : '’S TURN')}</p>${own ? '' : computerTag(active)}
        ${copy ? `<span class="bank-outcome-label"><span class="bank-outcome-mark" aria-hidden="true">${copy.mark}</span> ${copy.badge}</span>` : ''}<h1>${escape(title)}</h1>${!phoneCall || copy || bank.finalBankDecision || bank.finalStretch ? `<p class="bank-instruction">${escape(detail)}</p>` : own ? '<p class="bank-instruction bank-joker-rule">A Joker wipes bank and run.</p>' : ''}</div>${phoneCall}</div>
      ${crewLine(bank,escape)}${scoreView(bank)}
      ${own && !result ? actionButtons(bank,pending) : `<div class="bank-follow"${copy ? ` data-bank-event="${escape(bank.latestEvent.type)}" role="status"` : ''}>
        ${!own ? `<p>${bank.crew ? 'Your crew’s bank' : 'Your bank'} <strong>${personal?.bank ?? 0}</strong></p>` : ''}
        ${result && bank.canAdvance && canControl ? '<button type="button" class="bank-next" data-action="advance" data-bank-action="advance">Next player <span aria-hidden="true">→</span></button>' : `<p class="bank-wait-note">${result ? 'Waiting for the next turn.' : bank.activeConnected === false ? 'Their phone is reconnecting.' : crewWatch ? 'Only the crewmate holding the call can choose.' : 'Only the active player can play a card.'}</p>`}
      </div>`}
      ${progressView(bank,true)}
    </div>`;
  }
  return `<section class="game-panel bank-stage ${host ? 'bank-tv' : 'bank-phone'}" data-bank-phase="${escape(bank.phase)}" data-bank-outcome="${outcome}" data-bank-game="${state.game}" data-bank-game-id="${escape(bank.gameId)}" data-bank-turn-id="${escape(bank.turnId)}" data-bank-revision="${bank.revision}" aria-label="Bank card game">
    <header class="bank-head"><span class="bank-wordmark">BANK<span aria-hidden="true">◆</span></span><span>FIRST TO <b>${bank.target}</b></span></header>
    <div class="bank-body"${bank.finalBankDecision ? ' data-bank-last-chance' : ''}${bank.finalStretch ? ' data-bank-final-stretch' : ''}>${content}</div>
  </section>`;
}
