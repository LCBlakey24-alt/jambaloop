import {computerTag, face} from './player-face.js';
import {replayButtons} from './game-night.js';
import {lastRelicPlay, relicImpact, animateCardTableChange as animateTableChange} from './card-table-moments.js';
import {relicRiotView, animateRelicChange, presentRelicStage} from './relic-riot-view.js';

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
// Existing CC0 pictograms print sharply on even the smallest private cards.
const relicPrints = {rattle:'sword',ward:'shield',mend:'campfire',idea:'cards-fan',jab:'exploding',signature:'award'};
const printMark = (card, heroId, escape) => {
  if (card.type === 'signature' && heroIds.has(heroId)) {
    return `<img class="ct-trick-portrait" src="/card-table/${heroId}.svg" alt="" width="64" height="64">`;
  }
  if (Object.hasOwn(relicPrints,card.type)) return `<i class="ct-relic-print" style="--ct-stamp:url('/icons/kenney/${relicPrints[card.type]}.svg')"></i>`;
  return escape(String(cardMark(card)));
};
const cardFace = (card, escape, small = false, heroId) => `<span class="ct-card-face${small ? ' ct-card-small' : ''}" style="--card-colour:${cardColour(card)}">
  <span class="ct-card-corner" aria-hidden="true">${card.type ? '✧' : escape(String(cardMark(card))) + ' <i>' + (palette(card.colour)?.shape ?? '✧') + '</i>'}</span>
  <span class="ct-card-mark${Object.hasOwn(relicPrints,card.type) ? ' ct-illustrated' : ''}" aria-hidden="true">${printMark(card,heroId,escape)}</span>
  <span class="ct-card-label">${escape(card.label ?? 'Card')}</span>
  <span class="ct-card-shape" aria-hidden="true">${palette(card.colour)?.shape ?? '✧'}</span>
</span>`;
const heroArt = (player, escape) => heroIds.has(player.hero?.id ?? player.heroId)
  ? `<img class="ct-hero-art" src="/card-table/${player.hero?.id ?? player.heroId}.svg" alt="${escape(player.hero?.title ?? 'Your hero')}" width="160" height="160">` : '';
// Big groups (19 December 2026): a crew shares a seat and its hand; the server sends this phone's crew, if any,
// and each seat's member names. Without crews a seat is simply the player.
export const seatIdOf = (state, table) => table?.crew?.seatId ?? state.player?.id;
export const crewNames = (player, escape) => player?.members?.length ? `<p class="ct-seat-crew" title="${escape(player.members.join(', '))}">${escape(player.members.join(' · '))}</p>` : '';
/** This phone's crew line: who is in the crew and whose turn it is to play for it. */
export function crewLine(table, escape) {
  const crew = table.crew;
  if (!crew) return '';
  const now = crew.active ? crew.isCaller ? 'You are playing for the crew now' : `${crew.callerName} is playing for the crew now`
    : crew.members.length < 2 ? '' : crew.isCaller ? 'You play next for the crew' : `Next to play for the crew: ${crew.callerName}`;
  return `<p class="ct-crew-line" data-crew="${escape(crew.seatId)}"><b>${escape(crew.name)}</b> · ${escape(crew.members.map(member => member.name).join(', '))}${now ? `<small>${escape(now)}</small>` : ''}</p>`;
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
      <div class="ct-seat-identity">${battle ? heroArt(player,escape) : face(player)}<div><h2 title="${escape(player.name)}">${escape(player.name)}</h2>${computerTag(player)}${battle ? `<p>${escape(player.hero?.name ?? '')}</p>` : ''}${crewNames(player,escape)}</div></div>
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
    <div class="ct-turn-heading"><span class="ct-eyebrow">${battle ? 'MOONMOSS ARENA' : 'AFTERGLOW PRINTWORKS'}</span><h1>${escape(active?.name ?? 'Next player')}<small>${active?.callerName ? `${escape(active.callerName)} is choosing for the crew` : 'is choosing a card'}</small></h1></div>
    <div class="ct-centre-play">${battle ? (caster ? `<div class="ct-relic-origin">${heroArt(caster,escape)}<small>Played by</small><strong>${escape(caster.name)}</strong></div>` : '') : `<div class="ct-draw-pile" aria-label="${cardCount(table.drawCount)} in draw pile"><span class="ct-deck-back" aria-hidden="true"><i class="ct-pips">${circuitPips}</i></span><small>${table.drawCount} to draw</small></div>`}
      <div class="ct-centre-card">${card ? cardFace(card,escape,false,caster?.heroId) : `<img src="/card-table/arena-mark.svg" width="140" height="180" alt="The Moonmoss Arena">`}</div>
      <div class="ct-table-detail">${battle ? `<strong>${table.playsRemaining ?? 1}</strong><span>${table.playsRemaining === 1 ? 'play left' : 'plays left'}</span><small>Up to 3 cards<br>per turn</small>`
        : circuitSignal(table,escape)}</div>
    </div>
  </div>`;
}

function finishView(state, {host,canControl,escape,icons}, battle) {
  const table = state.cardTable;
  const winners = table.players.filter(player => table.winnerIds?.includes(player.id));
  const ownWin = winners.some(player => player.id === seatIdOf(state, table));
  const title = winners.length > 1 ? 'A shared victory!' : !host && ownWin ? 'You win!' : `${winners[0]?.name ?? 'The table'} wins!`;
  const reason = battle ? winners.length > 1 ? 'The final heroes fell together in the storm.' : 'The last hero standing.'
    : table.finishReason === 'turn-limit' ? 'Turn limit reached. Fewest cards wins; equal counts share places.'
      : table.finishReason === 'stalled' ? 'No cards left to draw. Fewest cards wins; equal counts share places.' : 'Every card played. That is a clean finish.';
  return `<div class="ct-finale"><div class="ct-finale-title"><span aria-hidden="true">✦</span><div><p class="ct-eyebrow">${battle ? 'THE ARENA CHAMPION' : 'CIRCUIT COMPLETE'}</p><h1>${escape(title)}</h1><p>${escape(reason)}</p>${winners.length > 1 ? `<p>${escape(winners.map(player => player.name).join(' · '))}</p>` : ''}</div></div>
    <ol class="ct-results" aria-label="Final places">${(table.results ?? []).map(result => {
      const player = table.players.find(player => player.id === result.id) ?? result;
      return `<li${result.rank === 1 ? ' class="is-winner"' : ''}><b>${result.rank}</b>${face(player)}<span>${escape(result.name)}${computerTag(player)}${player.members?.length ? `<small class="ct-result-crew">${escape(player.members.join(', '))}</small>` : ''}</span><strong>${battle ? `${result.health ?? player.health} ♥` : cardCount(result.handCount)}</strong></li>`;
    }).join('')}</ol>
    ${canControl ? `<div class="ct-replay actions">${replayButtons(state,icons)}</div>` : '<p class="ct-wait">Stay here for the next game.</p>'}
  </div>`;
}

function phoneView(state, {escape,pending,selection}, battle) {
  const table = state.cardTable;
  const me = table.players.find(player => player.id === seatIdOf(state, table));
  const active = table.players.find(player => player.id === table.currentPlayerId);
  // In a crew, only the member whose turn it is to play holds the controls; crewmates see the same hand.
  const crewWatch = Boolean(table.crew && active?.id === me?.id && !table.crew.isCaller);
  const own = active?.id === me?.id && !me?.eliminated && !crewWatch;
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
    <div class="ct-phone-status"${own ? ' data-your-turn' : ''}>${battle && me ? heroArt(me,escape) : table.topCard ? `<div class="ct-phone-top">${cardFace(table.topCard,escape,true)}</div>` : ''}<div><p class="ct-eyebrow">${own ? table.crew ? 'YOUR TURN FOR THE CREW' : 'YOUR TURN' : crewWatch ? 'YOUR CREW’S TURN' : me?.eliminated ? 'YOU ARE WATCHING' : 'WAITING FOR YOUR TURN'}</p><h1>${escape(own ? battle ? me?.hero?.name ?? 'Make your move' : 'Make your move' : crewWatch ? `${table.crew.callerName} is playing` : `${active?.name ?? 'The next player'} ${table.crew ? 'are' : 'is'} playing`)}</h1>
      ${battle ? `<p>${me?.health ?? 0} health · ${me?.shield ?? 0} protection · ${own ? `${table.playsRemaining} ${table.playsRemaining === 1 ? 'play' : 'plays'} left` : me?.hero?.title ?? 'Hero'}</p>` : circuitSignal(table,escape)}</div></div>
    ${crewLine(table,escape)}<p class="ct-phone-event" role="status">${escape(publicMessage(table))}${battle && me ? impactStamp(table.latestEvent,me.id,escape) : ''}</p>
    <div class="ct-hand-heading"><h2>${table.crew ? 'Your crew’s hand' : 'Your hand'} <span>${cardCount(hand.length)}</span></h2><small>${own ? 'Bright edges can be played' : 'Tap a card to inspect it'}</small></div>
    <div class="ct-hand" role="group" aria-label="${table.crew ? 'Your crew’s private cards' : 'Your private cards'}">${hand.map(card => `<button type="button" class="ct-hand-card${own && legal.has(card.id) ? ' is-legal' : ''}${selected?.id === card.id ? ' is-selected' : ''}" data-action="table-select" data-card-id="${escape(card.id)}" aria-pressed="${selected?.id === card.id}" aria-label="${escape(card.label)}${own ? legal.has(card.id) ? ', playable' : ', unavailable this turn' : ', inspect card'}"${disabled}>${cardFace(card,escape,true,me?.heroId)}${table.drawnCardId === card.id ? '<span class="ct-drawn-tag">JUST DRAWN</span>' : ''}</button>`).join('') || `<p class="ct-empty-hand">${me?.eliminated ? 'Your hero is out. Watch the remaining battle on the TV.' : 'No cards in your hand.'}</p>`}</div>
    <div class="ct-card-inspector" data-card-inspector>
      ${selected ? `<div class="ct-inspector-copy"><strong>${escape(selected.label)}</strong><p>${escape(selected.description)}</p>${own && !legal.has(selected.id) ? `<small>${escape(selected.unavailableReason ?? 'This card cannot be played now.')}</small>` : ''}</div>
        ${own && legal.has(selected.id) && selected.requiresTarget ? `<div class="ct-targets" role="group" aria-label="Choose a rival">${targets.map(player => `<button type="button" data-action="table-target" data-target-id="${escape(player.id)}" aria-pressed="${target?.id === player.id}"${disabled}>${escape(player.name)}<small>${player.health} ♥ · ${player.shield} ◇</small></button>`).join('')}</div>` : ''}
        ${own && legal.has(selected.id) && wild ? `<div class="ct-colours" role="group" aria-label="Choose the next colour">${circuitColours.map(option => `<button type="button" data-action="table-colour" data-colour="${option.id}" style="--card-colour:${option.colour}" aria-pressed="${colour?.id === option.id}"${disabled}><span aria-hidden="true">${option.shape}</span>${option.name}</button>`).join('')}</div>` : ''}
        ${own ? `<button type="button" class="ct-play-card" data-action="table-play"${canPlay ? '' : ' disabled'}>${pending ? 'Sending…' : selected.requiresTarget && !target ? 'Choose a rival above' : wild && !colour ? 'Choose a colour above' : 'Play ' + escape(selected.label)}</button>` : ''}`
        : `<p class="ct-select-hint">${own ? 'Tap a card to read its effect before you play.' : table.crew ? 'Only your crew sees these cards. Talk it over quietly.' : 'Your cards stay private. Plan your next move.'}</p>`}
    </div>
    <div class="ct-phone-actions">${own && table.canDraw ? `<button type="button" data-action="table-draw"${disabled}>Draw one card <span>Then play it or keep it</span></button>` : ''}${own && table.canKeep ? `<button type="button" data-action="table-keep"${disabled}>Keep card & pass</button>` : ''}${own && table.canEnd ? `<button type="button" data-action="table-end"${disabled}>End turn <span>Give up extra plays</span></button>` : ''}</div>
    <p class="ct-controller-note">${battle ? (table.stormDamage ? `Storm damage this lap · ${table.stormDamage}` : `Storm begins at lap ${table.stormStartsRound}`) : table.canKeep ? 'Only the card you just drew may be played this turn.' : 'No stacking · Last card announced automatically'}</p>
  </div>`;
}

export function cardTableRoundLabel({ mode, cardTable }) {
  if (cardTable.phase === 'finished') return 'Final result';
  if (mode === 'relicriot') return `Lap ${cardTable.round ?? 1}`;
  // Colour Circuit's 400-turn safety limit only matters near the end: "TURN 2 / 400" read like debug text on the TV
  // (screen audit 22 December 2026), so the limit is shown for the last 20 turns only.
  const turn = cardTable.turnNumber ?? 1, limit = cardTable.turnLimit ?? 400;
  return limit - turn < 20 ? `Turn ${turn} / ${limit}` : `Turn ${turn}`;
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
    ${host ? `<header class="ct-stage-heading"><span class="ct-wordmark">${battle ? 'Relic Riot' : 'Colour Circuit'}<i aria-hidden="true" class="${battle ? '' : 'ct-pips'}">${battle ? '✧' : circuitPips}</i></span><span>${escape(cardTableRoundLabel(state).toUpperCase())}</span></header>` : ''}
    ${finished ? finishView(state,options,battle) : host ? `<div class="ct-arena" data-seat-count="${table.players.length}">${seats(table,escape,battle)}${tableCentre(table,escape,battle)}</div><footer class="ct-table-footer"><p class="ct-public-event" role="status">${escape(publicMessage(table))}</p><p class="ct-rule-note">${battle ? table.stormDamage ? `STORM · ${table.stormDamage} damage this lap` : `Protection ◇ absorbs attacks · Storm starts at lap ${table.stormStartsRound}` : 'Private hands on phones · Match colour, number or symbol'}</p></footer>${reconnect}` : phoneView(state,options,battle)}
  </section>`;
}

// Relic Riot's own screens (rr-stage) bring their own cues; every other table keeps the shared ones.
export function animateCardTableChange(stage, previous, next, options = {}) {
  if (stage?.classList?.contains('rr-stage')) {
    const reducedMotion = options.reducedMotion ?? globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    // Every render, not just a new revision: the fight arena re-attaches after presence updates without replaying.
    presentRelicStage(stage, next, reducedMotion);
    if (!previous || !next || previous.gameId !== next.gameId || next.revision !== previous.revision + 1) return false;
    return animateRelicChange(stage, previous, next, reducedMotion);
  }
  presentRelicStage(null);
  return animateTableChange(stage, previous, next, options);
}
