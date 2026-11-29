// Bank is a public-card game. Only the server's allowed actions enable a phone.
import {face} from './player-face.js';
import {replayButtons} from './game-night.js';

const cardId = /^(?:(?:clubs|diamonds|hearts|spades)-(?:[1-9]|1[0-3])|joker-[12])$/;
const points = value => `${value} ${value === 1 ? 'point' : 'points'}`;

function cardView(card, escape) {
  const id = cardId.test(card?.id ?? '') ? card.id : 'back';
  const label = card?.label ?? 'Playing card';
  return `<figure class="bank-card" data-bank-card="${escape(id)}">
    <img src="/bank/cards/${id}.svg" width="240" height="336" alt="${escape(label)}" decoding="sync">
    <figcaption>${escape(label)}</figcaption></figure>`;
}

function eventCopy(bank, active, own) {
  const event = bank.latestEvent ?? {};
  const subject = own ? 'Your' : active.name + '’s';
  if (event.type === 'banked') return {tone:'saved', title:points(event.banked) + ' banked', detail:`${subject} saved bank is now ${bank.bank}.`};
  if (event.type === 'joker') return {tone:'lost', title:'Joker! Bank wiped', detail:`${points(event.runLost)} from the run and ${points(event.bankLost)} from the bank lost.`};
  if (event.type === 'pair') return {tone:'lost', title:'Same rank. Turn over.', detail:`${points(event.runLost)} lost from the run. ${bank.bank} stay banked.`};
  if (event.type === 'wrong') return {tone:'lost', title:'That prediction missed', detail:`${points(event.runLost)} lost from the run. ${bank.bank} stay banked.`};
  if (event.type === 'passed') return {tone:'ended', title:'Disconnected turn ended', detail:`${points(event.runLost)} lost from the run. ${bank.bank} stay banked.`};
  return null;
}

function scoreView(bank) {
  return `<dl class="bank-scores" aria-label="Current player’s score">
    <div class="bank-saved"><dt>Banked</dt><dd data-bank-saved>${bank.bank}</dd></div>
    <div class="bank-run"><dt>Run at risk</dt><dd data-bank-run>${bank.run}</dd></div>
    <div class="bank-total"><dt>Combined</dt><dd><span data-bank-combined>${bank.combined}</span><small> / ${bank.target}</small></dd></div>
  </dl>`;
}

function progressView(bank) {
  const progress = Math.max(0, Math.min(100, bank.combined / bank.target * 100));
  return `<div class="bank-progress" aria-label="${bank.combined} of ${bank.target} points; last bank at ${bank.lastBankTotal}">
    <div class="bank-progress-track" aria-hidden="true"><i style="width:${progress}%"></i><span style="left:${bank.lastBankTotal / bank.target * 100}%"></span></div>
    <div class="bank-progress-labels"><span>Last bank <b>${bank.lastBankTotal}</b></span><span>Win at <b>${bank.target}</b></span></div>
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
    return `<li${active ? ' data-bank-active' : ''}${winner ? ' data-bank-winner' : ''}>
      ${face(player)}<span class="bank-player-name">${escape(player.name)}</span>
      <strong>${winner ? bank.combined : player.bank}</strong><small>${winner ? 'WINNER' : 'banked'}</small></li>`;
  }).join('')}</ol>`;
}

function instruction(bank, own, active) {
  if (bank.phase === 'opening' && bank.currentCard.suit === 'joker') return {title:'An opening Joker', detail:'You can replace this Joker once. Keeping it or drawing another Joker wipes your bank.'};
  if (bank.phase === 'opening') return {title:own ? 'Opening card' : active.name + '’s turn', detail:own ? 'Replace once, or choose Higher or Lower to play this card.' : 'Choose on your phone. The opening card earns no points.'};
  if (bank.finalBankDecision) return {title:'Last chance to bank', detail:`Bank your run to save ${bank.combined}, or keep going to ${bank.target}. Banking locks after this point.`};
  if (bank.finalStretch) return {title:'Banking is locked', detail:`${points(bank.target - bank.combined)} to win. Keep predicting Higher or Lower.`};
  return {title:own ? 'Bank or keep going?' : active.name + '’s turn', detail:bank.run ? 'Each correct prediction adds 1 to the run. A Joker wipes the run and bank.' : 'Choose Higher or Lower. The first correct prediction earns 1 point.'};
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
  const own = !host && state.player?.id === active.id;
  const personal = bank.players.find(player => player.id === state.player?.id);
  const finished = state.phase === 'finished';
  const result = bank.phase === 'turn-result';
  const card = cardView(bank.currentCard, escape);
  const copy = result ? eventCopy(bank, active, own) : null;
  let content;
  if (finished) {
    const winner = bank.players.find(player => player.id === bank.winnerId) ?? active;
    const won = state.player?.id === bank.winnerId;
    content = `<div class="bank-finale" data-bank-final>
      <div class="bank-finale-heading"><span class="bank-victory-mark" aria-hidden="true">✦</span>
        <div><p class="bank-eyebrow">TARGET REACHED</p><h1>${!host && won ? 'You win!' : escape(winner.name) + ' wins!'}</h1>
          <p>${bank.combined} points · ${bank.bank} banked + ${bank.run} in the winning run</p></div></div>
      ${host ? standings(bank,escape,true) : `<p class="bank-personal-finish">${won ? 'You reached the target first.' : `You finished with ${points(personal?.bank ?? 0)} banked.`}</p>`}
      ${canControl ? `<div class="bank-replay actions">${replayButtons(state,icons)}</div>` : '<p class="bank-wait-note">Stay here for the next game.</p>'}
    </div>`;
  } else if (host) {
    const hint = instruction(bank,false,active);
    const recovery = !result && bank.activeConnected === false ? `<div class="bank-disconnected" role="status"><div><p>${escape(active.name)} is reconnecting.</p>${bank.canPass ? `<p class="bank-pass-warning">${escape(bank.passWarning)}</p>` : '<p>The turn stays here while their phone reconnects.</p>'}</div>${bank.canPass ? `<button type="button" class="bank-pass" data-action="bank-pass" data-bank-action="pass"${pending ? ' disabled' : ''}>End disconnected turn</button>` : ''}</div>` : '';
    content = `<div class="bank-table">
      <div class="bank-table-card">${card}<span class="bank-card-note">ACE LOW · KING HIGH</span></div>
      <div class="bank-table-play"><div class="bank-player-turn">${face(active)}<p class="bank-eyebrow">${escape(active.name)} · TURN ${bank.turnNumber}</p></div>
        <div class="bank-headline${copy ? ' bank-event' : ''}"${copy ? ` data-bank-event="${escape(bank.latestEvent.type)}" data-bank-tone="${copy.tone}" role="status"` : ''}>
          <h1>${escape(copy?.title ?? hint.title)}</h1><p>${escape(copy?.detail ?? hint.detail)}</p></div>
        ${scoreView(bank)}${progressView(bank)}
        ${!result && !recovery ? '<p class="bank-phone-cue">The active player chooses on their phone.</p>' : ''}
        ${result && bank.canAdvance && canControl ? '<button type="button" class="bank-next" data-action="advance" data-bank-action="advance">Next player <span aria-hidden="true">→</span></button>' : ''}
      </div></div><div class="bank-room-footer">${recovery}<div class="bank-banks"><span class="bank-eyebrow">SAVED BANKS</span>${standings(bank,escape)}</div></div>`;
  } else {
    const hint = instruction(bank,own,active);
    const title = copy?.title ?? (own ? hint.title : active.name + '’s turn');
    const detail = copy?.detail ?? (own ? hint.detail : bank.finalBankDecision ? 'They can bank now or risk the final five.' : bank.finalStretch ? 'They’re in the final stretch. Banking is locked.' : 'Watch their card on the TV. Your turn is coming.');
    content = `<div class="bank-controller"${own ? ' data-bank-own-turn' : ' data-bank-watching'}>
      <div class="bank-phone-cardline">${card}<div><p class="bank-eyebrow">${own ? 'YOUR TURN' : escape(active.name) + '’S TURN'}</p>
        <h1>${escape(title)}</h1><p class="bank-instruction">${escape(detail)}</p></div></div>
      ${scoreView(bank)}
      ${own && !result ? actionButtons(bank,pending) : `<div class="bank-follow"${copy ? ` data-bank-event="${escape(bank.latestEvent.type)}" role="status"` : ''}>
        ${!own ? `<p>Your bank <strong>${personal?.bank ?? 0}</strong></p>` : ''}
        ${result && bank.canAdvance && canControl ? '<button type="button" class="bank-next" data-action="advance" data-bank-action="advance">Next player <span aria-hidden="true">→</span></button>' : `<p class="bank-wait-note">${result ? 'Waiting for the next turn.' : bank.activeConnected === false ? 'Their phone is reconnecting.' : 'Only the active player can play a card.'}</p>`}
      </div>`}
      <p class="bank-phone-rule">Last bank ${bank.lastBankTotal} · Win at ${bank.target} · Ace low</p>
    </div>`;
  }
  return `<section class="game-panel bank-stage ${host ? 'bank-tv' : 'bank-phone'}" data-bank-phase="${escape(bank.phase)}" data-bank-game="${state.game}" data-bank-game-id="${escape(bank.gameId)}" data-bank-turn-id="${escape(bank.turnId)}" data-bank-revision="${bank.revision}" aria-label="Bank card game">
    <header class="bank-head"><span class="bank-wordmark">BANK<span aria-hidden="true">◆</span></span><span>FIRST TO <b>${bank.target}</b></span></header>
    <div class="bank-body"${bank.finalBankDecision ? ' data-bank-last-chance' : ''}${bank.finalStretch ? ' data-bank-final-stretch' : ''}>${content}</div>
  </section>`;
}
