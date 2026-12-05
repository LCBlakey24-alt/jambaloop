import {face} from './player-face.js';
import {replayButtons} from './game-night.js';
import {relicMoveDetail} from './relic-field-guide.js';
import {lastRelicPlay, relicImpact} from './card-table-moments.js';
export {animateCardTableChange} from './card-table-moments.js';

export const circuitColours = Object.freeze([
  {id:'coral',name:'Coral',shape:'●',colour:'#ff998e'},
  {id:'amber',name:'Amber',shape:'◆',colour:'#ffd477'},
  {id:'teal',name:'Teal',shape:'▲',colour:'#79e4ce'},
  {id:'violet',name:'Violet',shape:'■',colour:'#c9adff'},
]);
const palette = id => circuitColours.find(colour => colour.id === id);
const circuitPips = circuitColours.map(({shape,colour}) =>
  `<b style="--pip-colour:${colour}">${shape}</b>`).join('');
const cardCount = count => `${count} ${count === 1 ? 'card' : 'cards'}`;
const heroIds = new Set(['lantern','brass','cloud','spore']);
const cardMark = card => card.kind === 'number' ? card.number ?? card.value
  : ({skip:'⊘',reverse:'⇄',draw2:'+2',wild:'✦',draw4:'+4'}[card.kind]
    ?? (card.attack ? '⚔' : card.shield ? '◇' : card.heal ? '+' : card.extraPlays ? '↗' : '✦'));
const cardColour = card => palette(card.colour)?.colour ?? (card.attack ? '#ffb5a7' : card.shield ? '#a2dbc8' : card.heal ? '#c6e8a5' : '#d6bcff');
function movePicture(move, inHand = false) {
  const print = '/card-table/relic-moves/' + move.id;
  const sizes = inHand ? '(max-width:600px) 76px, 104px' : '(max-width:950px) 110px, 180px';
  return `<img class="rr-card-art" src="${print}.webp" srcset="${print}-small.webp 256w, ${print}.webp ${move.hero ? 640 : 528}w" sizes="${sizes}" alt="" width="320" height="240" draggable="false">`;
}

function cardFace(card, escape, small = false, heroId) {
  const move = relicMoveDetail(card.type, heroId);
  if (move) {
    return `<span class="ct-card-face rr-card" data-relic-move="${move.id}" style="--card-colour:${cardColour(card)}">
      <span class="rr-card-window">${movePicture(move, small)}</span>
      <span class="ct-card-label">${escape(card.label)}</span>
      ${small ? '' : `<span class="rr-card-kind">${escape(move.kind)}</span>`}
    </span>`;
  }
  return `<span class="ct-card-face${small ? ' ct-card-small' : ''}" style="--card-colour:${cardColour(card)}">
    <span class="ct-card-corner" aria-hidden="true">${card.type ? '✧' : escape(String(cardMark(card))) + ' <i>' + (palette(card.colour)?.shape ?? '✧') + '</i>'}</span>
    <span class="ct-card-mark" aria-hidden="true">${escape(String(cardMark(card)))}</span>
    <span class="ct-card-label">${escape(card.label ?? 'Card')}</span>
    <span class="ct-card-shape" aria-hidden="true">${palette(card.colour)?.shape ?? '✧'}</span>
  </span>`;
}

function heroArt(player, escape, casting = false) {
  const id = player.hero?.id ?? player.heroId;
  if (!heroIds.has(id)) return '';
  const path = casting ? 'hero-poses/' + id + '-cast' : id;
  return `<img class="ct-hero-art" src="/card-table/${path}.webp" srcset="/card-table/${path}-small.webp 144w, /card-table/${path}.webp ${casting ? 304 : 384}w" sizes="(max-width:950px) 48px, 70px" alt="${escape(player.hero?.title ?? 'Your hero')}" width="160" height="160">`;
}

function readMove(card, me, table, target) {
  // Only offer a situational hint when it changes what this move can achieve.
  if (card.extraPlays && table.cardsPlayed + 1 >= table.maxPlays) return 'This is your last play. Its Chain ends here.';
  if (card.shieldIfEmpty && me.shield > 0) return 'Your hedge is intact. This swing won’t regrow it.';
  if (card.shield && me.shield >= table.maxShield) return 'Your protection is already full.';
  if (card.heal && me.health >= me.maxHealth) return card.attack ? 'The gust still strikes. Your health is already full.' : 'Your health is already full.';
  if (target?.shield && card.attack) return 'Their protection takes the hit first.';
  return '';
}

const cardBacks = count => `<span class="ct-card-backs" aria-hidden="true">${Array.from({length:Math.min(5,count)},(_,i) => `<i style="--card-i:${i}"></i>`).join('')}</span>`;

function seatPositions(count) {
  if (count === 2) return [[2,1],[2,5]];
  if (count === 3) return [[1,3],[3,5],[3,1]];
  if (count === 4) return [[1,2],[1,4],[3,4],[3,2]];
  return [[1,2],[1,3],[1,4],[2,5],[3,4],[3,3],[3,2],[2,1]].slice(0,count);
}

function impactStamp(event, id, escape) {
  const impact = relicImpact(event,id);
  return impact ? `<span class="ct-impact" data-ct-impact="${impact.kind}">${escape(impact.text)}</span>` : '';
}

function circuitSignal(table, escape) {
  const colour = palette(table.activeColour);
  const forward = table.direction !== -1;
  return `<div class="ct-circuit-signal" style="--signal:${colour?.colour ?? '#fff'}">
    <span class="ct-signal-dial" data-direction="${forward?'cw':'ccw'}" aria-hidden="true"></span>
    <span class="ct-signal-label"><strong>${colour?.shape ?? '✦'} ${escape(colour?.name ?? 'Choose a colour')}</strong>
    <small>${forward ? 'Clockwise' : 'Anticlockwise'}</small></span></div>`;
}

function seats(table, escape, battle) {
  const positions = seatPositions(table.players.length);
  return table.players.map((player,i) => {
    const active = player.id === table.currentPlayerId && table.phase !== 'finished';
    const [row,col] = positions[i];
    const accent = battle && /^#[a-f0-9]{6}$/i.test(player.hero?.colour) ? `;--ct-hero:${player.hero.colour}` : '';
    const impact = battle ? impactStamp(table.latestEvent,player.id,escape) : '';
    const status = player.eliminated ? 'Watching' : active ? 'Playing now' : battle ? player.hero?.title : '';
    return `<article class="ct-seat${active ? ' is-active' : ''}${player.eliminated ? ' is-out' : ''}" style="grid-row:${row};grid-column:${col}${accent}" data-seat-id="${escape(player.id)}"${active ? ' aria-current="true"' : ''}>
      <div class="ct-seat-identity">${battle ? heroArt(player,escape) : face(player)}<div><h2 title="${escape(player.name)}">${escape(player.name)}</h2>${battle ? `<p>${escape(player.hero?.name ?? '')}</p>` : ''}</div></div>
      ${battle ? `<div class="ct-seat-resources"><span aria-label="${player.health} health">♥ <b>${player.health}</b></span><span aria-label="${player.shield} protection">◇ <b>${player.shield}</b></span><span>${cardCount(player.handCount)}</span></div><div class="ct-health-track" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,player.health/(player.maxHealth ?? 12)*100))}%"></i></div>`
        : `<div class="ct-seat-hand">${cardBacks(player.handCount)}<strong>${player.handCount}<small>${player.handCount === 1 ? 'LAST CARD' : 'cards'}</small></strong></div>`}
      ${status && (active || player.eliminated || !impact) ? `<span class="ct-seat-turn">${escape(status)}</span>` : ''}${impact}
    </article>`;
  }).join('');
}

function publicMessage(table) {
  return table.latestEvent?.message ?? table.log?.at(-1)?.message ?? 'The table is ready. Choose on your phone.';
}

function tableCentre(table, escape, battle) {
  const active = table.players.find(player => player.id === table.currentPlayerId);
  const played = battle && lastRelicPlay(table);
  const card = battle ? played?.card : table.topCard;
  const caster = played && table.players.find(player=>player.id===played.playerId);
  return `<div class="ct-centre">
    <div class="ct-turn-heading"><span class="ct-eyebrow">${battle ? 'MOONMOSS ARENA' : 'AFTERGLOW PRINTWORKS'}</span><h1>${escape(active?.name ?? 'Next player')}<small>is choosing a card</small></h1></div>
    <div class="ct-centre-play">${battle ? (caster ? `<div class="ct-relic-origin">${heroArt(caster,escape,card.type === 'signature')}<small>Played by</small><strong>${escape(caster.name)}</strong></div>` : '') : `<div class="ct-draw-pile" aria-label="${cardCount(table.drawCount)} in draw pile"><span class="ct-deck-back" aria-hidden="true"><i class="ct-pips">${circuitPips}</i></span><small>${table.drawCount} to draw</small></div>`}
      <div class="ct-centre-card">${card ? cardFace(card,escape,false,caster?.heroId) : `<img src="/card-table/moonmoss-deck-back.webp" width="230" height="312" alt="The Moonmoss Arena">`}</div>
      <div class="ct-table-detail">${battle ? `<strong>${table.playsRemaining ?? 1}</strong><span>${table.playsRemaining === 1 ? 'play left' : 'plays left'}</span><small>Up to 3 cards<br>per turn</small>`
        : circuitSignal(table,escape)}</div>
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
      return `<li${battle ? ` data-seat-id="${escape(result.id)}"` : ''}${result.rank === 1 ? ' class="is-winner"' : ''}><b>${result.rank}</b>${battle ? heroArt(player,escape) : face(player)}<span>${escape(result.name)}</span><strong>${battle ? `${result.health ?? player.health} ♥` : cardCount(result.handCount)}</strong></li>`;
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
  const heroId = me?.hero?.id ?? me?.heroId;
  const move = battle && selected && relicMoveDetail(selected.type, heroId);
  const hint = move && own && readMove(selected, me, table, target);
  const disabled = pending ? ' disabled' : '';
  return `<div class="ct-controller">
    <div class="ct-phone-status"${own ? ' data-your-turn' : ''}>${battle && me && heroIds.has(heroId) ? `<button type="button" class="rr-guide-portrait" data-action="relic-guide" data-relic-entry="${heroId}" data-relic-from="hero"${disabled} aria-label="Open the field guide for ${escape(me.hero?.name ?? 'your hero')}">${heroArt(me,escape)}<span>Guide</span></button>` : table.topCard ? `<div class="ct-phone-top">${cardFace(table.topCard,escape,true)}</div>` : ''}<div><p class="ct-eyebrow">${own ? 'YOUR TURN' : me?.eliminated ? 'YOU ARE WATCHING' : 'WAITING FOR YOUR TURN'}</p><h1>${escape(own ? battle ? me?.hero?.name ?? 'Make your move' : 'Make your move' : `${active?.name ?? 'The next player'} is playing`)}</h1>
      ${battle ? `<p>${me?.health ?? 0} health · ${me?.shield ?? 0} protection · ${own ? `${table.playsRemaining} ${table.playsRemaining === 1 ? 'play' : 'plays'} left` : me?.hero?.title ?? 'Hero'}</p>` : circuitSignal(table,escape)}</div></div>
    <p class="ct-phone-event" role="status">${escape(publicMessage(table))}${battle && me ? impactStamp(table.latestEvent,me.id,escape) : ''}</p>
    <div class="ct-hand-heading"><h2>Your hand <span>${cardCount(hand.length)}</span></h2><small>${own ? 'Bright edges can be played' : 'Tap a card to inspect it'}</small></div>
    <div class="ct-hand" role="group" aria-label="Your private cards">${hand.map(card => `<button type="button" class="ct-hand-card${own && legal.has(card.id) ? ' is-legal' : ''}${selected?.id === card.id ? ' is-selected' : ''}" data-action="table-select" data-card-id="${escape(card.id)}" aria-pressed="${selected?.id === card.id}" aria-label="${escape(card.label)}${own ? legal.has(card.id) ? ', playable' : ', unavailable this turn' : ', inspect card'}"${disabled}>${cardFace(card,escape,true,heroId)}${table.drawnCardId === card.id ? '<span class="ct-drawn-tag">JUST DRAWN</span>' : ''}</button>`).join('') || `<p class="ct-empty-hand">${me?.eliminated ? 'Your hero is out. Watch the remaining battle on the TV.' : 'No cards in your hand.'}</p>`}</div>
    ${battle ? '<div class="rr-turn-controls">' : ''}
    <div class="ct-card-inspector" data-card-inspector>
      ${selected ? `<div class="ct-inspector-copy${move ? ' rr-inspector' : ''}">${move ? `<button type="button" class="rr-inspect-art" data-action="relic-guide" data-relic-entry="${move.id}" data-relic-from="move"${disabled} aria-label="See ${escape(selected.label)} in the field guide">${movePicture(move)}<span aria-hidden="true">⤢</span></button>` : ''}
          <div><strong>${escape(selected.label)}</strong><p>${escape(selected.description)}</p>${hint ? `<small class="rr-tactic">${escape(hint)}</small>` : ''}</div>${own && !legal.has(selected.id) ? `<small>${escape(selected.unavailableReason ?? 'This card cannot be played now.')}</small>` : ''}</div>
        ${own && legal.has(selected.id) && selected.requiresTarget ? `<div class="ct-targets" role="group" aria-label="Choose a rival">${targets.map(player => `<button type="button" data-action="table-target" data-target-id="${escape(player.id)}" aria-pressed="${target?.id === player.id}"${disabled}>${escape(player.name)}<small>${player.health} ♥ · ${player.shield} ◇</small></button>`).join('')}</div>` : ''}
        ${own && legal.has(selected.id) && wild ? `<div class="ct-colours" role="group" aria-label="Choose the next colour">${circuitColours.map(option => `<button type="button" data-action="table-colour" data-colour="${option.id}" style="--card-colour:${option.colour}" aria-pressed="${colour?.id === option.id}"${disabled}><span aria-hidden="true">${option.shape}</span>${option.name}</button>`).join('')}</div>` : ''}
        ${own ? `<button type="button" class="ct-play-card" data-action="table-play"${canPlay ? '' : ' disabled'}>${pending ? 'Sending…' : selected.requiresTarget && !target ? 'Choose a rival above' : wild && !colour ? 'Choose a colour above' : 'Play ' + escape(selected.label)}</button>` : ''}`
        : `<p class="ct-select-hint">${own ? 'Tap a card to read its effect before you play.' : 'Your cards stay private. Plan your next move.'}</p>`}
    </div>
    <div class="ct-phone-actions">${own && table.canDraw ? `<button type="button" data-action="table-draw"${disabled}>Draw one card <span>Then play it or keep it</span></button>` : ''}${own && table.canKeep ? `<button type="button" data-action="table-keep"${disabled}>Keep card & pass</button>` : ''}${own && table.canEnd ? `<button type="button" data-action="table-end"${disabled}>End turn <span>Give up extra plays</span></button>` : ''}</div>
    <p class="ct-controller-note">${battle ? (table.stormDamage ? `Storm damage this lap · ${table.stormDamage}` : 'Storm begins at lap 9') : table.canKeep ? 'Only the card you just drew may be played this turn.' : 'No stacking · Last card announced automatically'}</p>
    ${battle ? '</div>' : ''}
  </div>`;
}

export function cardTableRoundLabel({ mode, cardTable }) {
  if (cardTable.phase === 'finished') return 'Final result';
  return mode === 'relicriot' ? `Lap ${cardTable.round ?? 1}` : `Turn ${cardTable.turnNumber ?? 1} / ${cardTable.turnLimit ?? 400}`;
}

export function cardTableView(state, {host,canControl,escape,icons,pending=false,selection} = {}) {
  const table = state.cardTable;
  if (!table) return '';
  const battle = state.mode === 'relicriot';
  const finished = table.phase === 'finished';
  const options = {host,canControl,escape,icons,pending,selection};
  const reconnect = host && !finished && table.activeConnected === false ? `<div class="ct-reconnect" role="status"><p>${escape(table.passWarning ?? 'The active phone is reconnecting. The turn stays here.')}</p>${table.canPass ? `<button type="button" data-action="table-pass"${pending ? ' disabled' : ''}>Pass disconnected turn</button>` : ''}</div>` : '';
  return `<section class="game-panel ct-stage ${host ? 'ct-tv' : 'ct-phone'} ${battle ? 'ct-relic' : 'ct-circuit'}" data-card-game="${state.game}" data-card-game-id="${escape(table.gameId)}" data-card-turn-id="${escape(table.turnId)}" data-card-revision="${table.revision}" data-card-phase="${escape(table.phase)}" aria-label="${battle ? 'Relic Riot' : 'Colour Circuit'} card table">
    ${host ? `<header class="ct-stage-heading"><span class="ct-wordmark">${battle ? 'Relic Riot' : 'Colour Circuit'}<i aria-hidden="true" class="${battle ? '' : 'ct-pips'}">${battle ? '✧' : circuitPips}</i></span><span>${escape(cardTableRoundLabel(state).toUpperCase())}</span></header>` : ''}
    ${finished ? finishView(state,options,battle) : host ? `<div class="ct-arena" data-seat-count="${table.players.length}">${seats(table,escape,battle)}${tableCentre(table,escape,battle)}</div><footer class="ct-table-footer"><p class="ct-public-event" role="status">${escape(publicMessage(table))}</p><p class="ct-rule-note">${battle ? table.stormDamage ? `STORM · ${table.stormDamage} damage this lap` : 'Protection ◇ absorbs attacks · Storm starts at lap 9' : 'Private hands on phones · Match colour, number or symbol'}</p></footer>${reconnect}` : phoneView(state,options,battle)}
  </section>`;
}
