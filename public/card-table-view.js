import {face} from './player-face.js';
import {replayButtons} from './game-night.js';
import {relicRiotView, animateRelicChange} from './relic-riot-view.js';

export const circuitColours = Object.freeze([
  {id:'coral',name:'Coral',shape:'●',colour:'#ff998e'},
  {id:'amber',name:'Amber',shape:'◆',colour:'#ffd477'},
  {id:'teal',name:'Teal',shape:'▲',colour:'#79e4ce'},
  {id:'violet',name:'Violet',shape:'■',colour:'#c9adff'},
]);
const palette = id => circuitColours.find(colour => colour.id === id);
const cardCount = count => `${count} ${count === 1 ? 'card' : 'cards'}`;
const heroIds = new Set(['lantern','brass','cloud','spore']);
const cardMark = card => card.kind === 'number' ? card.number ?? card.value
  : ({skip:'⊘',reverse:'⇄',draw2:'+2',wild:'✦',draw4:'+4'}[card.kind]
    ?? (card.attack ? '⚔' : card.shield ? '◇' : card.heal ? '+' : card.extraPlays ? '↗' : '✦'));
const cardColour = card => palette(card.colour)?.colour ?? (card.attack ? '#ffb5a7' : card.shield ? '#a2dbc8' : card.heal ? '#c6e8a5' : '#d6bcff');
// The corner of a Relic card shows how hard it hits, shields or heals, so a hand reads at a glance.
const cardCorner = card => card.attack ? card.attack : card.shield ? card.shield : card.heal ? '+' + card.heal : cardMark(card);
const cardSuit = card => palette(card.colour)?.shape ?? (card.attack ? '⚔' : card.shield ? '◇' : card.heal ? '♥' : '✧');
const cardFace = (card, escape, small = false) => `<span class="ct-card-face${small ? ' ct-card-small' : ''}${card.kind === 'number' ? ' ct-card-number' : ''}" style="--card-colour:${cardColour(card)}">
  <span class="ct-card-corner" aria-hidden="true">${escape(String(cardCorner(card)))} <i>${cardSuit(card)}</i></span>
  <span class="ct-card-mark" aria-hidden="true">${escape(String(cardMark(card)))}</span>
  <span class="ct-card-label">${escape(card.label ?? 'Card')}</span>
  <span class="ct-card-shape" aria-hidden="true">${palette(card.colour)?.shape ?? '✧'}</span>
</span>`;
const heroArt = (player, escape) => heroIds.has(player.hero?.id ?? player.heroId)
  ? `<img class="ct-hero-art" src="/card-table/${player.hero?.id ?? player.heroId}.svg" alt="${escape(player.hero?.title ?? 'Your hero')}" width="160" height="160">` : '';
const cardBacks = count => `<span class="ct-card-backs" aria-hidden="true">${Array.from({length:Math.min(5,count)},(_,i) => `<i style="--card-i:${i}"></i>`).join('')}</span>`;

function seatPositions(count) {
  if (count === 2) return [[2,1],[2,5]];
  if (count === 3) return [[1,3],[3,5],[3,1]];
  if (count === 4) return [[1,2],[1,4],[3,4],[3,2]];
  return [[1,2],[1,3],[1,4],[2,5],[3,4],[3,3],[3,2],[2,1]].slice(0,count);
}

function seats(table, escape, battle) {
  const positions = seatPositions(table.players.length);
  return table.players.map((player,i) => {
    const active = player.id === table.currentPlayerId && table.phase !== 'finished';
    const [row,col] = positions[i];
    const lastCard = !battle && player.handCount === 1;
    const lowHealth = battle && !player.eliminated && player.health <= (player.maxHealth ?? 12) / 3;
    return `<article class="ct-seat${active ? ' is-active' : ''}${player.eliminated ? ' is-out' : ''}${lastCard ? ' is-last-card' : ''}${lowHealth ? ' is-low' : ''}" style="grid-row:${row};grid-column:${col}" data-seat-id="${escape(player.id)}"${active ? ' aria-current="true"' : ''}>
      <div class="ct-seat-identity">${battle ? heroArt(player,escape) : face(player)}<div><h2 title="${escape(player.name)}">${escape(player.name)}</h2>${battle ? `<p>${escape(player.hero?.name ?? '')}</p>` : ''}</div></div>
      ${battle ? `<div class="ct-seat-resources"><span aria-label="${player.health} health">♥ <b>${player.health}</b></span><span aria-label="${player.shield} protection">◇ <b>${player.shield}</b></span><span>${cardCount(player.handCount)}</span></div><div class="ct-health-track" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,player.health/(player.maxHealth ?? 12)*100))}%"></i></div>`
        : `<div class="ct-seat-hand">${cardBacks(player.handCount)}<strong>${player.handCount}<small>${player.handCount === 1 ? 'LAST CARD' : 'cards'}</small></strong></div>`}
      <span class="ct-seat-turn${player.eliminated || active || battle || lastCard ? '' : ' is-idle'}">${player.eliminated ? 'Watching the arena' : active ? 'YOUR TURN' : battle ? player.hero?.title ?? 'Hero' : player.handCount === 1 ? 'One card to go' : 'Ready for the next turn'}</span>
    </article>`;
  }).join('');
}

function publicMessage(table) {
  return table.latestEvent?.message ?? table.log?.at(-1)?.message ?? 'The table is ready. Choose on your phone.';
}

function lastPlayedCard(table) {
  if (table.latestEvent?.card) return table.latestEvent.card;
  for (let i = (table.log?.length ?? 0) - 1; i >= 0; i--) {
    if (table.log[i].type === 'played' && table.log[i].card) return table.log[i].card;
  }
}

function tableCentre(table, escape, battle) {
  const active = table.players.find(player => player.id === table.currentPlayerId);
  const card = battle ? lastPlayedCard(table) : table.topCard;
  const colour = palette(table.activeColour);
  return `<div class="ct-centre">
    <div class="ct-turn-heading"><span class="ct-eyebrow">${battle ? 'THE ARENA' : 'ON THE TABLE'}</span><h1>${escape(active?.name ?? 'Next player')}<small>is choosing a card</small></h1></div>
    <div class="ct-centre-play">${battle ? `<div class="ct-relic-emblem" aria-hidden="true">✦</div>` : `<div class="ct-draw-pile" aria-label="${cardCount(table.drawCount)} in draw pile"><span aria-hidden="true">CC</span><small><b>${table.drawCount}</b> to draw</small></div>`}
      <div class="ct-centre-card">${card ? cardFace(card,escape) : `<img src="/card-table/arena-mark.svg" width="140" height="180" alt="The Moonmoss Arena">`}</div>
      <div class="ct-table-detail">${battle ? `<strong>${table.playsRemaining ?? 1}</strong><span>${table.playsRemaining === 1 ? 'play left' : 'plays left'}</span><small>Up to 3 cards<br>per turn</small>`
        : `<span class="ct-active-colour" style="--card-colour:${colour?.colour ?? '#fff'}"><i aria-hidden="true">${colour?.shape ?? '✦'}</i> ${escape(colour?.name ?? 'Choose a colour')}</span><span class="ct-direction" aria-label="${table.direction === 1 ? 'Clockwise' : 'Anticlockwise'} direction"><i aria-hidden="true">${table.direction === 1 ? '↻' : '↺'}</i><small aria-hidden="true">${table.direction === 1 ? 'Clockwise' : 'Anticlockwise'}</small></span>`}</div>
    </div>
  </div>`;
}

function finishView(state, {host,canControl,escape,icons}, battle) {
  const table = state.cardTable;
  const winners = table.players.filter(player => table.winnerIds?.includes(player.id));
  const ownWin = winners.some(player => player.id === state.player?.id);
  const title = winners.length > 1 ? 'A shared victory!' : !host && ownWin ? 'You win!' : `${winners[0]?.name ?? 'The table'} wins!`;
  const reason = battle ? winners.length > 1 ? 'The final heroes fell together in the storm.' : 'The last hero standing.'
    : table.finishReason === 'turn-limit' ? 'Turn limit reached. Fewest cards wins; equal counts share places.'
      : table.finishReason === 'stalled' ? 'No cards left to draw. Fewest cards wins; equal counts share places.' : 'Every card played. That is a clean finish.';
  return `<div class="ct-finale"><div class="ct-finale-title"><span aria-hidden="true">✦</span><div><p class="ct-eyebrow">${battle ? 'THE ARENA CHAMPION' : 'CIRCUIT COMPLETE'}</p><h1>${escape(title)}</h1><p>${escape(reason)}</p>${winners.length > 1 ? `<p>${escape(winners.map(player => player.name).join(' · '))}</p>` : ''}</div></div>
    <ol class="ct-results" aria-label="Final places">${(table.results ?? []).map(result => {
      const player = table.players.find(player => player.id === result.id) ?? result;
      return `<li${result.rank === 1 ? ' class="is-winner"' : ''}><b>${result.rank}</b>${face(player)}<span>${escape(result.name)}</span><strong>${battle ? `${result.health ?? player.health} ♥` : cardCount(result.handCount)}</strong></li>`;
    }).join('')}</ol>
    ${canControl ? `<div class="ct-replay actions">${replayButtons(state,icons)}</div>` : '<p class="ct-wait">Stay here for the next game.</p>'}
  </div>`;
}

function phoneView(state, {escape,pending,selection}, battle) {
  const table = state.cardTable;
  const me = table.players.find(player => player.id === state.player?.id);
  const active = table.players.find(player => player.id === table.currentPlayerId);
  const own = active?.id === me?.id && !me?.eliminated;
  const hand = table.hand ?? [];
  const selected = hand.find(card => card.id === selection?.cardId);
  const legal = new Set(table.legalCardIds ?? []);
  const targets = table.players.filter(player => (table.targetIds ?? []).includes(player.id));
  const target = targets.find(player => player.id === selection?.targetId);
  const colour = palette(selection?.colour);
  const wild = selected && ['wild','draw4'].includes(selected.kind);
  const canPlay = own && selected && legal.has(selected.id) && (!selected.requiresTarget || target) && (!wild || colour) && !pending;
  const disabled = pending ? ' disabled' : '';
  return `<div class="ct-controller">
    <div class="ct-phone-status">${battle && me ? heroArt(me,escape) : table.topCard ? `<div class="ct-phone-top">${cardFace(table.topCard,escape,true)}</div>` : ''}<div><p class="ct-eyebrow">${own ? 'YOUR TURN' : me?.eliminated ? 'YOU ARE WATCHING' : 'WAITING FOR YOUR TURN'}</p><h1>${escape(own ? battle ? me?.hero?.name ?? 'Make your move' : 'Make your move' : `${active?.name ?? 'The next player'} is playing`)}</h1>
      <p class="ct-phone-facts">${battle ? `<b>${me?.health ?? 0}</b> health · <b>${me?.shield ?? 0}</b> protection · ${own ? `<b>${table.playsRemaining}</b> ${table.playsRemaining === 1 ? 'play' : 'plays'} left` : escape(me?.hero?.title ?? 'Hero')}` : `<b class="ct-phone-colour" style="--card-colour:${palette(table.activeColour)?.colour ?? '#fff'}">${palette(table.activeColour)?.shape ?? ''} ${palette(table.activeColour)?.name ?? ''}</b> · ${table.direction === 1 ? 'Clockwise' : 'Anticlockwise'}`}</p></div></div>
    <p class="ct-phone-event" role="status">${escape(publicMessage(table))}</p>
    <div class="ct-hand-heading"><h2>Your hand <span>${cardCount(hand.length)}</span></h2><small>${own ? 'Bright edges can be played' : 'Tap a card to inspect it'}</small></div>
    <div class="ct-hand${own ? ' is-own-turn' : ''}" role="group" aria-label="Your private cards">${hand.map(card => `<button type="button" class="ct-hand-card${own && legal.has(card.id) ? ' is-legal' : ''}${selected?.id === card.id ? ' is-selected' : ''}" data-action="table-select" data-card-id="${escape(card.id)}" aria-pressed="${selected?.id === card.id}" aria-label="${escape(card.label)}${own ? legal.has(card.id) ? ', playable' : ', unavailable this turn' : ', inspect card'}"${disabled}>${cardFace(card,escape,true)}${table.drawnCardId === card.id ? '<span class="ct-drawn-tag">JUST DRAWN</span>' : ''}</button>`).join('') || `<p class="ct-empty-hand">${me?.eliminated ? 'Your hero is out. Watch the remaining battle on the TV.' : 'No cards in your hand.'}</p>`}</div>
    <div class="ct-card-inspector" data-card-inspector>
      ${selected ? `<div class="ct-inspector-copy"><strong>${escape(selected.label)}</strong><p>${escape(selected.description)}</p>${own && !legal.has(selected.id) ? `<small>${escape(selected.unavailableReason ?? 'This card cannot be played now.')}</small>` : ''}</div>
        ${own && legal.has(selected.id) && selected.requiresTarget ? `<div class="ct-targets" role="group" aria-label="Choose a rival">${targets.map(player => `<button type="button" data-action="table-target" data-target-id="${escape(player.id)}" aria-pressed="${target?.id === player.id}"${disabled}>${escape(player.name)}<small>${player.health} ♥ · ${player.shield} ◇</small></button>`).join('')}</div>` : ''}
        ${own && legal.has(selected.id) && wild ? `<div class="ct-colours" role="group" aria-label="Choose the next colour">${circuitColours.map(option => `<button type="button" data-action="table-colour" data-colour="${option.id}" style="--card-colour:${option.colour}" aria-pressed="${colour?.id === option.id}"${disabled}><span aria-hidden="true">${option.shape}</span>${option.name}</button>`).join('')}</div>` : ''}
        ${own ? `<button type="button" class="ct-play-card" data-action="table-play"${canPlay ? '' : ' disabled'}>${pending ? 'Sending…' : selected.requiresTarget && !target ? 'Choose a rival above' : wild && !colour ? 'Choose a colour above' : 'Play ' + escape(selected.label)}</button>` : ''}`
        : `<p class="ct-select-hint">${own ? 'Tap a card to read its effect before you play.' : 'Your cards stay private. Plan your next move.'}</p>`}
    </div>
    <div class="ct-phone-actions">${own && table.canDraw ? `<button type="button" data-action="table-draw"${disabled}>Draw one card <span>Then play it or keep it</span></button>` : ''}${own && table.canKeep ? `<button type="button" data-action="table-keep"${disabled}>Keep card & pass</button>` : ''}${own && table.canEnd ? `<button type="button" data-action="table-end"${disabled}>End turn <span>Give up extra plays</span></button>` : ''}</div>
    <p class="ct-controller-note">${battle ? `Lap ${table.round ?? 1} · ${table.stormDamage ? `Storm: ${table.stormDamage} damage` : 'Storm begins at lap 9'}` : table.canKeep ? 'Only the card you just drew may be played this turn.' : 'No stacking · Last card announced automatically'}</p>
  </div>`;
}

export function cardTableView(state, {host,canControl,escape,icons,pending=false,selection} = {}) {
  const table = state.cardTable;
  if (!table) return '';
  // Relic Riot has its own screens (public/relic-riot-view.js); the rest of this file is Colour Circuit's table.
  if (state.mode === 'relicriot') return relicRiotView(state, {host,canControl,escape,icons,pending,selection});
  const battle = false;
  const finished = table.phase === 'finished';
  const options = {host,canControl,escape,icons,pending,selection};
  const reconnect = host && !finished && table.activeConnected === false ? `<div class="ct-reconnect" role="status"><p>${escape(table.passWarning ?? 'The active phone is reconnecting. The turn stays here.')}</p>${table.canPass ? `<button type="button" data-action="table-pass"${pending ? ' disabled' : ''}>Pass disconnected turn</button>` : ''}</div>` : '';
  return `<section class="game-panel ct-stage ${host ? 'ct-tv' : 'ct-phone'} ${battle ? 'ct-relic' : 'ct-circuit'}" data-card-game="${state.game}" data-card-game-id="${escape(table.gameId)}" data-card-turn-id="${escape(table.turnId)}" data-card-revision="${table.revision}" data-card-phase="${escape(table.phase)}" aria-label="${battle ? 'Relic Riot' : 'Colour Circuit'} card table">
    <header class="ct-stage-heading"><span class="ct-wordmark">${battle ? 'Relic Riot' : 'Colour Circuit'}<i aria-hidden="true">${battle ? '✧' : '● ◆ ▲ ■'}</i></span><span>${finished ? 'FINAL RESULT' : battle ? `LAP ${table.round ?? 1}` : `TURN ${table.turnNumber} / ${table.turnLimit ?? 400}`}</span></header>
    ${finished ? finishView(state,options,battle) : host ? `<div class="ct-arena" data-seat-count="${table.players.length}">${seats(table,escape,battle)}${tableCentre(table,escape,battle)}</div><footer class="ct-table-footer"><p class="ct-public-event" role="status">${escape(publicMessage(table))}</p><p class="ct-rule-note">${battle ? table.stormDamage ? `STORM · ${table.stormDamage} damage this lap` : 'Protection ◇ absorbs attacks · Storm starts at lap 9' : 'Private hands on phones · Match colour, number or symbol'}</p></footer>${reconnect}` : phoneView(state,options,battle)}
  </section>`;
}

export function animateCardTableChange(stage, previous, next, {reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false} = {}) {
  if (!stage || !previous || !next || previous.gameId !== next.gameId || next.revision <= previous.revision) return false;
  if (stage.classList?.contains('rr-stage')) return animateRelicChange(stage, previous, next, reducedMotion);
  const moved = previous.topCard?.id !== next.topCard?.id || lastPlayedCard(previous)?.id !== lastPlayedCard(next)?.id;
  if (reducedMotion) return moved;
  if (moved) stage.querySelector('.ct-centre-card')?.animate?.([{transform:'translateY(-14px) rotate(-7deg)',opacity:.35},{transform:'translateY(0) rotate(0)',opacity:1}],{duration:320,easing:'ease-out'});
  if (previous.currentPlayerId !== next.currentPlayerId) stage.querySelector('.ct-seat.is-active')?.animate?.([{transform:'scale(.96)'},{transform:'scale(1)'}],{duration:260,easing:'ease-out'});
  return moved;
}
