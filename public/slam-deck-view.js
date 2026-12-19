// Turnbuckle Tussle's TV ring and phone controller. It draws only the server's whitelist projection (state.slam):
// the TV never receives a hand or an unrevealed card, and each phone only its own current card.
import {computerTag, face} from './player-face.js';
import {replayButtons} from './game-night.js';
import {portraitSvg} from './slam-deck-art.js';
import {STATS, STAT_LABELS, wrestlerById} from './slam-deck-roster.js';

const STAT_ICONS = Object.freeze({power:'dumbbell', speed:'zap', agility:'feather', stamina:'heart-pulse', crowd:'megaphone'});
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
/**
 * Where a bout's prize came from, when it is more than the cards in the bout: "3 from the bout + 2 from ringside".
 * The bout count includes the winner's own card, which goes back into their pile with the rest.
 */
export function prizeBreakdown(result) {
  const parts = result?.prize;
  if (!result?.winnerId || !parts || (!parts.ringside && !parts.loot)) return '';
  return [`${parts.bout} from the bout`, parts.ringside ? `${parts.ringside} from ringside` : '', parts.loot ? `${parts.loot} by Loot Drop` : '']
    .filter(Boolean).join(' + ');
}
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const charges = (count, escape) => `<span class="sd-charges" aria-label="${escape(plural(count, 'Signature charge'))}">${
  [0, 1].map(index => `<i class="${index < count ? 'is-full' : ''}" aria-hidden="true">⚡</i>`).join('')}</span>`;

/** The belt-plate card: portrait medallion, name, gimmick line, five stat bars and the special ribbon. */
export function slamCard(wrestlerId, {escape, icons, compact = false, stat, values, extraClass = '', label} = {}) {
  const item = wrestlerById.get(wrestlerId);
  if (!item) return '';
  const [plate, accent] = item.colours;
  const bars = STATS.map(key => {
    const value = item.stats[key];
    return `<li class="sd-stat${key === stat ? ' is-picked' : ''}" style="--sd-value:${value}">
      ${icons(STAT_ICONS[key], 'sd-stat-icon')}<span class="sd-stat-name">${STAT_LABELS[key]}</span>
      <span class="sd-stat-bar" aria-hidden="true"><i></i></span><b>${value}</b></li>`;
  }).join('');
  return `<article class="sd-card${compact ? ' is-compact' : ''} ${extraClass}" style="--sd-plate:${plate};--sd-accent:${accent}"
    aria-label="${escape(label ?? item.name + '. ' + STATS.map(key => STAT_LABELS[key] + ' ' + item.stats[key]).join(', ') + '. Special: ' + item.special.name + ', ' + item.special.text)}">
    <div class="sd-card-plate">
      <div class="sd-card-medallion">${portraitSvg(item.id, {label:item.name})}</div>
      <div class="sd-card-title"><h3${item.name.split(' ').some(word => word.length >= 10) ? ' class="is-long"' : ''}>${escape(item.name)}</h3>${compact ? '' : `<p>${escape(item.gimmick)}</p>`}</div>
    </div>
    <ul class="sd-stats">${bars}</ul>
    <div class="sd-special"><span>${icons('sparkles')} ${escape(item.special.name)}${item.special.chooserOnly ? ' · first striker' : ''}</span><small>${escape(item.special.text)}</small></div>
    ${values ?? ''}
  </article>`;
}

const cardBack = (count = 3) => `<span class="sd-card-back" aria-hidden="true">${Array.from({length:Math.min(4, Math.max(1, count))},
  (_, index) => `<i style="--i:${index}"></i>`).join('')}<b>★</b></span>`;

function countdown(slam) {
  if (!Number.isFinite(slam.deadline) || slam.phase === 'finished') return '';
  const total = Math.max(1, slam.deadline - slam.phaseStarted);
  const left = Math.max(0, slam.deadline - slam.serverNow);
  return `<div class="sd-clock" role="timer" data-sd-deadline="${slam.deadline}" data-sd-now="${slam.serverNow}" style="--sd-left:${left}ms;--sd-start:${(left / total).toFixed(3)}">
    <span class="sd-clock-bar"><i></i></span><b data-sd-seconds>${Math.ceil(left / 1000)}</b></div>`;
}

const nameOf = (slam, id) => slam.players.find(player => player.id === id)?.name ?? 'A player';
// Big groups (19 December 2026): from nine players everyone is in one of eight stables sharing a pile.
const stableOf = (slam, id) => slam.stables?.find(stable => stable.id === id) ?? null;
const firstName = name => String(name ?? '').trim().split(/\s+/)[0] || 'A player';
/** "Ana, Ben, Cal & Dee": a stable's members. */
export function stableMembers(stable, exceptId = null) {
  const names = (stable?.members ?? []).filter(member => member.id !== exceptId).map(member => firstName(member.name));
  return names.length <= 1 ? names.join('') : names.slice(0, -1).join(', ') + ' & ' + names.at(-1);
}
const voteCount = stable => stable?.voting ? `${stable.voted} of ${stable.counted} voted` : '';
const phaseTitle = slam => ({deal:'Cards dealt', bell:'Bell question', choose:'First strike', signature:'Signature window',
  reveal:'Bout result', finished:'Final bell'})[slam.phase] ?? 'Turnbuckle Tussle';

export function slamRoundLabel(state) {
  const slam = state.slam;
  if (!slam) return 'Turnbuckle Tussle';
  if (slam.phase === 'finished') return 'Final bell';
  return `Bout ${Math.max(1, slam.bout)} of ${slam.maxBouts} · ${phaseTitle(slam)}`;
}

function scoreboard(slam, escape) {
  const order = [...slam.players].sort((a, b) => Number(a.withdrawn) - Number(b.withdrawn) || Number(a.pinned) - Number(b.pinned) || b.cards - a.cards);
  return `<ol class="sd-board" aria-label="Card counts">${order.map(player => {
    const stable = stableOf(slam, player.id);
    const status = player.withdrawn ? 'Withdrawn' : player.pinned ? 'Pinned · watching' : player.away ? 'Away · card still plays'
      : slam.phase === 'bell' && player.answered ? 'Answered' : slam.chooserId === player.id && slam.phase === 'choose' ? 'Choosing' : voteCount(stable);
    return `<li class="sd-seat${player.pinned || player.withdrawn ? ' is-out' : ''}${slam.result?.winnerId === player.id && slam.phase === 'reveal' ? ' is-winner' : ''}${stable ? ' is-stable' : ''}" data-player-id="${escape(player.id)}"${stable ? ` style="--stable:${escape(stable.colour)}"` : ''}>
      ${stable ? '<i class="sd-stable-dot" aria-hidden="true"></i>' : face(player)}<span class="sd-seat-name">${escape(player.name)}${computerTag(player)}${stable ? `<small class="sd-members">${escape(stableMembers(stable))}</small>` : ''}${status ? `<small>${escape(status)}</small>` : ''}</span>
      ${charges(player.charges, escape)}<b class="sd-seat-cards" aria-label="${escape(plural(player.cards, 'card'))}">${player.cards}</b>
      ${slam.phase === 'bell' && player.answered ? '<i class="sd-tick" aria-hidden="true">✓</i>' : ''}
      ${player.canWithdraw ? `<button type="button" class="button outline small sd-withdraw" data-action="slam-withdraw" data-player-id="${escape(player.id)}">Withdraw</button>` : ''}</li>`;
  }).join('')}</ol>`;
}

function questionBlock(slam, escape, {phone = false} = {}) {
  const question = slam.question;
  if (!question) return '';
  const revealed = Number.isInteger(question.correct);
  return `<div class="sd-question${phone ? ' is-phone' : ''}"><p class="sd-prompt">${escape(question.prompt)}</p>
    ${phone ? '' : `<ol class="sd-options">${question.options.map((option, index) => `<li class="${revealed ? index === question.correct ? 'is-right' : 'is-dim' : ''}"><b>${LETTERS[index]}</b>${escape(option)}</li>`).join('')}</ol>`}</div>`;
}

function strikeLine(slam, escape) {
  if (!slam.chooserId) return '';
  const reason = slam.chooserReason === 'fastest' ? 'First strike' : slam.chooserReason === 'last-winner' ? 'Nobody was right · last winner chooses' : 'Nobody was right · random pick';
  const order = slam.strike.length > 1 ? `<ol class="sd-strike-order">${slam.strike.map((id, index) => `<li>${index + 1}. ${escape(nameOf(slam, id))}</li>`).join('')}</ol>` : '';
  return `<div class="sd-strike"><span class="sd-eyebrow">${escape(reason)}</span><strong>${face(slam.players.find(player => player.id === slam.chooserId))} ${escape(nameOf(slam, slam.chooserId))}</strong>${order}</div>`;
}

function statBanner(slam, escape, icons) {
  if (!slam.stat) return '';
  const by = slam.statBy === 'player' ? 'chooses' : slam.statBy === 'away' ? 'is away · highest stat' : 'ran out of time · highest stat';
  const edge = edgeLine(slam);
  return `<div class="sd-stat-call">${icons(STAT_ICONS[slam.stat])}<span>${escape(nameOf(slam, slam.chooserId))} ${escape(by)}</span><strong>${STAT_LABELS[slam.stat].toUpperCase()}</strong>${edge ? `<small class="sd-edge">${escape(edge)}</small>` : ''}</div>`;
}

/** The ring-size edge in words: a Guard for every rival in a small ring, a bonus for the chooser in a big one. */
export function edgeLine(slam) {
  const edge = slam?.edge;
  if (edge?.guard) return `Small ring: every rival gets Guard +${edge.guard}`;
  if (edge?.strike) return `Big ring: ${nameOf(slam, slam.chooserId)} gets First strike +${edge.strike}`;
  return '';
}

function revealCards(slam, escape, icons, {phone = false} = {}) {
  const result = slam.result;
  if (!result) return '';
  const statName = STAT_LABELS[result.stat];
  const cards = result.cards.map((card, index) => {
    const winner = card.playerId === result.winnerId;
    const special = card.special ? `<span class="sd-special-tag is-${card.special.status}">${escape(wrestlerById.get(card.wrestlerId).special.name)}${card.special.status === 'cancelled' ? ' · cancelled' : card.special.status === 'no-effect' ? ' · no effect' : ''}</span>` : '';
    const values = `<div class="sd-bout-value"><span>${escape(statName)}</span><b class="sd-final" data-base="${card.base}">${card.final}</b>
      ${card.final !== card.base ? `<small>${card.base} ${card.notes.map(note => escape(note)).join(' · ')}</small>` : ''}${special}</div>`;
    return `<li class="sd-bout-card${winner ? ' is-winner' : ''}" style="--i:${index}">
      <span class="sd-bout-owner">${face(slam.players.find(player => player.id === card.playerId))}<span class="sd-bout-name">${escape(nameOf(slam, card.playerId))}</span></span>
      ${phone ? `<span class="sd-mini">${portraitSvg(card.wrestlerId, {label:wrestlerById.get(card.wrestlerId).name})}<b>${escape(wrestlerById.get(card.wrestlerId).name)}</b></span>${values}`
        : slamCard(card.wrestlerId, {escape, icons, compact:true, stat:result.stat, values, extraClass:'sd-flip'})}</li>`;
  }).join('');
  const headline = result.winnerId ? `${escape(nameOf(slam, result.winnerId))} wins ${plural(result.won, 'card')}!` : 'Stand-off! The cards go ringside.';
  const breakdown = prizeBreakdown(result);
  return `<div class="sd-reveal"><div class="sd-reveal-head"><span class="sd-eyebrow">Bout ${result.bout} · ${escape(statName)}${result.lowestWins ? ' · lowest wins' : ''}</span>
    <h2 class="sd-headline">${headline}</h2>${breakdown ? `<p class="sd-prize-note">${escape(breakdown)}</p>` : ''}</div>
    ${result.steps.length ? `<ol class="sd-steps">${result.steps.map(step => `<li>${escape(step)}</li>`).join('')}</ol>` : ''}
    <ol class="sd-bout-cards" data-count="${result.cards.length}">${cards}</ol>
    ${result.pinned.length ? `<p class="sd-pinned-note">${result.pinned.map(id => escape(nameOf(slam, id))).join(' and ')} ${result.pinned.length === 1 ? 'is' : 'are'} pinned and ${result.pinned.length === 1 ? 'leaves' : 'leave'} the ring to a big cheer.</p>` : ''}</div>`;
}

function finishView(state, {escape, icons, canControl, host}) {
  const slam = state.slam;
  const rows = slam.results ?? [];
  const mine = rows.find(row => row.id === slam.me?.id);
  const winners = rows.filter(row => row.rank === 1).map(row => row.name);
  return `<div class="sd-finish"><div class="sd-belt" aria-hidden="true"><span>★</span></div>
    <span class="sd-eyebrow">Final bell${slam.match === 'title' ? ' · Title match' : ' · Timed match'}</span>
    <h2>${winners.length > 1 ? 'Joint champions: ' : 'Champion: '}${escape(winners.join(' and '))}</h2>
    ${!host && mine ? `<p class="sd-mine">${slam.me?.stable ? 'Your stable' : 'You'} finished ${mine.rank === 1 ? 'first' : '#' + mine.rank} with ${plural(mine.cards, 'card')}.</p>` : ''}
    <ol class="sd-results${slam.stables ? ' is-stables' : ''}">${rows.map(row => {
      const stable = stableOf(slam, row.id);
      return `<li class="${row.rank === 1 ? 'is-champ' : ''}"><b>${row.rank}</b>${stable ? `<i class="sd-stable-dot" style="--stable:${escape(stable.colour)}" aria-hidden="true"></i>` : face(slam.players.find(player => player.id === row.id))}<span>${escape(row.name)}${computerTag({id:row.id})}${stable ? `<small class="sd-members">${escape(stableMembers(stable))}</small>` : ''}</span><small>${row.pinnedAt === null ? plural(row.cards, 'card') : 'Pinned in bout ' + row.pinnedAt}</small></li>`;
    }).join('')}</ol>
    ${canControl ? `<div class="actions sd-replay">${replayButtons(state, icons)}</div>` : '<p class="sd-wait">Stay here for the next game.</p>'}</div>`;
}

function tvView(state, ctx) {
  const {escape, icons, canControl} = ctx;
  const slam = state.slam;
  let centre;
  if (slam.phase === 'deal') centre = `<div class="sd-deal">${cardBack(5)}<h2>${plural(slam.players[0]?.cards ?? 0, 'card')} each, face down</h2>
    <p>Everyone checks their secret wrestler on their phone. Answer the bell question fastest to choose the stat.</p></div>`;
  else if (slam.phase === 'bell') centre = `${questionBlock(slam, escape)}<p class="sd-hint">${slam.stables ? 'Everyone answers on their phone · each stable plays its most popular answer, at its average time' : 'Answer on your phone'} · fastest right answer strikes first · a wrong answer stuns −10</p>`;
  else if (slam.phase === 'choose') centre = `${questionBlock(slam, escape)}${strikeLine(slam, escape)}<p class="sd-hint">${escape(nameOf(slam, slam.chooserId))} is choosing a stat…</p>`;
  else if (slam.phase === 'signature') centre = `${strikeLine(slam, escape)}${statBanner(slam, escape, icons)}<div class="sd-signature-call">${icons('sparkles')}<span>Signature window: players may spend ⚡ charges on their wrestler’s special (Crowd Roar and Rain Delay cost two). Choices stay hidden until the reveal.</span></div>`;
  else if (slam.phase === 'reveal') centre = revealCards(slam, escape, icons);
  const skip = slam.phase === 'reveal' && canControl ? `<button type="button" class="button primary sd-next" data-action="advance">${icons('bell-ring')} Next bell</button>` : '';
  const people = slam.stables ? slam.stables.reduce((sum, stable) => sum + stable.members.length, 0) : 0;
  return `<div class="sd-tv"><header class="sd-top"><span class="sd-logo">${icons('bell-ring')} TURNBUCKLE TUSSLE</span>
      <span class="sd-bout">${escape(slamRoundLabel(state))}${people ? ` · ${people} players in ${slam.stables.length} stables` : ''}</span>${countdown(slam)}</header>
    <div class="sd-arena"><div class="sd-ring"><span class="sd-rope r1"></span><span class="sd-rope r2"></span><span class="sd-rope r3"></span>
      <div class="sd-ring-centre" aria-live="polite">${centre}</div></div>
      <aside class="sd-side"><h2 class="sd-side-title">${slam.stables ? 'Stable piles' : 'Card piles'}</h2>${scoreboard(slam, escape)}
        <p class="sd-ringside">${icons('layers')} Ringside pile: ${slam.ringside}</p>${skip}</aside></div></div>`;
}

function phoneView(state, ctx) {
  const {escape, icons, pending} = ctx;
  const slam = state.slam;
  const me = slam.me;
  if (!me) return `<div class="sd-phone"><p class="sd-wait">You are watching this match.</p></div>`;
  const card = me.card?.id;
  const disabled = pending ? ' disabled' : '';
  const stable = me.stable;
  const mates = stable ? stableMembers(stableOf(slam, stable.id), stable.personId) : '';
  const stableTag = stable ? `<p class="sd-stable-tag" style="--stable:${escape(stable.colour)}"><i class="sd-stable-dot" aria-hidden="true"></i><b>${escape(stable.name)}</b><small>${mates ? 'with ' + escape(mates) : 'on your own'}</small>${stable.captain ? '<small>· captain: you break a tied vote</small>' : ''}</p>` : '';
  const voteNote = stable ? `<p class="sd-vote-note">Stable vote · most votes wins, a tie goes to the captain · ${stable.voted} of ${stable.counted} in</p>` : '';
  const status = `<div class="sd-phone-top"><span>${escape(slamRoundLabel(state))}</span>${charges(me.charges, escape)}<b>${plural(me.cards, 'card')}</b></div>${stableTag}`;
  if (me.withdrawn) return `<div class="sd-phone">${status}<p class="sd-wait">You were withdrawn after being away. You can join the next game.</p></div>`;
  if (me.pinned && slam.phase !== 'reveal') return `<div class="sd-phone">${status}<div class="sd-pinned"><strong>Pinned!</strong><p>You’re out of cards and watching from ringside. Big cheer for a great fight.</p></div>${countdown(slam)}</div>`;
  let action = '';
  if (slam.phase === 'bell' && me.canAnswer) {
    action = `<div class="sd-answer">${questionBlock(slam, escape, {phone:true})}${stable ? `<p class="sd-vote-note">Your stable plays its most popular answer, at its average time · ${stable.voted} of ${stable.counted} in</p>` : ''}<div class="sd-answer-buttons">${slam.question.options.map((option, index) =>
      `<button type="button" class="sd-answer-button" data-action="slam-answer" data-choice="${index}"${disabled}><b>${LETTERS[index]}</b><span>${escape(option)}</span></button>`).join('')}</div></div>`;
  } else if (slam.phase === 'bell' && stable?.vote) {
    action = `<div class="sd-locked"><strong>Your answer: ${LETTERS[stable.vote.choice] ?? ''}</strong><p>${stable.voted} of ${stable.counted} in ${escape(stable.name)}. Waiting for the bell…</p></div>`;
  } else if (slam.phase === 'bell') {
    action = `<div class="sd-locked"><strong>${me.inBout ? 'Answer locked in' : 'Watching'}</strong><p>Waiting for the bell…</p></div>`;
  } else if (slam.phase === 'choose' && me.canChoose) {
    const item = wrestlerById.get(card);
    const peek = me.peek ? `<div class="sd-peek"><span>Curious Cat: ${escape(nameOf(slam, me.peek.targetId))} has</span>${slamCard(me.peek.card.id, {escape, icons, compact:true})}</div>`
      : me.canPeek ? `<div class="sd-peek-pick"><span>${icons('eye')} Curious Cat (⚡1): peek at</span>${me.peekTargets.map(id => `<button type="button" class="button outline small" data-action="slam-peek" data-target-id="${escape(id)}"${disabled}>${escape(nameOf(slam, id))}</button>`).join('')}</div>` : '';
    action = `<div class="sd-choose"><p class="sd-you-strike">${slam.chooserReason === 'fastest' ? 'First strike! ' : ''}${stable ? 'Vote for the stat for every card' : 'Choose the stat for every card'}</p>${voteNote}
      ${slam.edge?.guard ? `<p class="sd-edge-note">Small ring: your rival${slam.players.filter(player => player.inBout).length > 2 ? 's get' : ' gets'} Guard +${slam.edge.guard}</p>` : slam.edge?.strike ? `<p class="sd-edge-note">Big ring: you get First strike +${slam.edge.strike}</p>` : ''}
      <div class="sd-stat-buttons">${STATS.map(key => `<button type="button" class="sd-stat-button" data-action="slam-choose" data-stat="${key}"${disabled}>${icons(STAT_ICONS[key])}<span>${STAT_LABELS[key]}</span><b>${item.stats[key]}</b></button>`).join('')}</div>${peek}</div>`;
  } else if (slam.phase === 'choose' && stable?.vote) {
    action = `<div class="sd-locked"><strong>You voted ${escape(STAT_LABELS[stable.vote.stat] ?? '')}</strong><p>${stable.voted} of ${stable.counted} in ${escape(stable.name)}.</p></div>`;
  } else if (slam.phase === 'choose') {
    action = `<div class="sd-locked"><strong>${escape(nameOf(slam, slam.chooserId))} is choosing</strong><p>${Number.isInteger(slam.question?.correct) ? 'Answer: ' + escape(slam.question.options[slam.question.correct]) + (me.answer === null ? '' : me.answer === slam.question.correct ? ' · you were right' : ' · stunned −10') : ''}</p></div>`;
  } else if (slam.phase === 'signature' && me.canSignature) {
    const item = wrestlerById.get(card);
    action = `<div class="sd-signature"><p>${STAT_LABELS[slam.stat]} bout · use your Signature move?</p>${voteNote}
      <button type="button" class="sd-sig-use" data-action="slam-signature" data-use="true"${disabled}>${icons('sparkles')}<span>Use ${escape(item.special.name)}</span><small>${escape(item.special.text)} Costs ⚡1.</small></button>
      <button type="button" class="button outline sd-sig-save" data-action="slam-signature" data-use="false"${disabled}>Save it</button></div>`;
  } else if (slam.phase === 'signature') {
    const voted = stable?.vote ? `You voted to ${stable.vote.use ? 'use it' : 'save it'} · ${stable.voted} of ${stable.counted} in.` : '';
    action = `<div class="sd-locked"><strong>${STAT_LABELS[slam.stat]} bout</strong><p>${me.signature === true ? 'Signature move locked in.' : me.signature === false ? 'Charge saved.' : voted || 'Signature window open…'}</p></div>`;
  } else if (slam.phase === 'reveal' && slam.result) {
    const won = slam.result.winnerId === me.id;
    const mine = slam.result.cards.find(row => row.playerId === me.id);
    action = `<div class="sd-phone-result ${won ? 'is-win' : mine ? 'is-loss' : ''}"><strong>${won ? `${stable ? 'Your stable wins' : 'You win'} ${plural(slam.result.won, 'card')}!` : slam.result.winnerId ? escape(nameOf(slam, slam.result.winnerId)) + ' wins the bout' : 'Stand-off'}</strong>
      ${won && prizeBreakdown(slam.result) ? `<p>${escape(prizeBreakdown(slam.result))}</p>` : ''}
      ${mine ? `<p>Your ${escape(wrestlerById.get(mine.wrestlerId).name)}: ${mine.final} ${escape(STAT_LABELS[slam.result.stat])}</p>` : ''}<p>${stable ? 'Your stable now has' : 'You now have'} ${plural(me.cards, 'card')}.</p></div>`;
  } else if (slam.phase === 'deal') action = `<div class="sd-locked"><strong>Your secret wrestler</strong><p>Get ready for the bell question.</p></div>`;
  const showCard = card && !(slam.phase === 'bell' && me.canAnswer) && !(me.pinned);
  const cardView = showCard ? slamCard(card, {escape, icons, compact:slam.phase !== 'deal' && slam.phase !== 'choose', stat:slam.stat}) : '';
  const strip = card && slam.phase === 'bell' && me.canAnswer ? `<div class="sd-strip">${portraitSvg(card, {label:wrestlerById.get(card).name})}<span>${escape(wrestlerById.get(card).name)}</span></div>` : '';
  return `<div class="sd-phone sd-phase-${slam.phase}">${status}${countdown(slam)}<div class="sd-phone-body"><div class="sd-phone-card">${strip}${cardView}</div><div class="sd-phone-action">${action}</div></div></div>`;
}

export function slamDeckView(state, ctx) {
  const slam = state.slam;
  const {host, escape} = ctx;
  const body = slam.phase === 'finished' ? finishView(state, ctx) : host ? tvView(state, ctx) : phoneView(state, ctx);
  return `<section class="game-panel sd-stage${host ? ' is-tv' : ' is-phone'}" data-slam-game="${state.game}" data-slam-game-id="${escape(slam.gameId)}"
    data-slam-bout="${escape(slam.boutId)}" data-slam-revision="${slam.revision}" data-slam-phase="${slam.phase}">${body}</section>`;
}

/** Highest data-sd-fit step (slam-deck.css): each drops one more secondary detail of the reveal cards. */
export const SLAM_FIT_STEPS = 7;
/**
 * TV reveal safety net: when a bout's notes and step chips would push the ring past the bottom of the screen, drop
 * secondary details one step at a time until it fits. Text never shrinks (the TV legibility floor holds) and nothing is
 * zoomed or scaled. It measures the ring and the card row, not the cards themselves, so a flip or bounce in progress
 * (transforms) cannot change the answer. Returns the step used, 0 when everything already fits.
 */
export function fitSlamReveal(stage) {
  const reveal = stage?.querySelector?.('.sd-reveal');
  if (!reveal) return 0;
  delete reveal.dataset.sdFit;
  if (!stage.classList.contains('is-tv') || innerWidth <= 760) return 0;
  const ring = stage.querySelector('.sd-ring');
  const fits = () => {
    const box = ring.getBoundingClientRect();
    const row = reveal.querySelector('.sd-bout-cards')?.getBoundingClientRect();
    return box.bottom <= innerHeight - 8 && (!row || row.bottom <= box.bottom + 1) && reveal.scrollWidth <= reveal.clientWidth + 1;
  };
  let step = 0;
  while (step < SLAM_FIT_STEPS && !fits()) reveal.dataset.sdFit = String(++step);
  return step;
}

let ticking;
/** Countdown digits and the reveal's card flips and stat clash. Never replays on a presence-only update. */
export function animateSlamChange(stage, previous, next) {
  clearInterval(ticking);
  if (!stage || !next) return false;
  const clock = stage.querySelector('[data-sd-deadline]');
  if (clock) {
    const offset = Date.now() - Number(clock.dataset.sdNow);
    const deadline = Number(clock.dataset.sdDeadline);
    const digits = clock.querySelector('[data-sd-seconds]');
    ticking = setInterval(() => {
      if (!clock.isConnected) return clearInterval(ticking);
      digits.textContent = String(Math.max(0, Math.ceil((deadline - (Date.now() - offset)) / 1000)));
    }, 250);
  }
  const fresh = next.phase === 'reveal' && next.result && (!previous || previous.boutId !== next.boutId || previous.phase !== 'reveal');
  if (!fresh || reduced() || typeof Element.prototype.animate !== 'function') return Boolean(fresh);
  stage.querySelectorAll('.sd-bout-card').forEach((item, index) => {
    item.animate([{transform:'rotateY(90deg) scale(.9)', opacity:0}, {transform:'rotateY(0) scale(1)', opacity:1}],
      {duration:520, delay:index * 160, easing:'cubic-bezier(.2,.9,.3,1.2)', fill:'backwards'});
  });
  stage.querySelectorAll('.sd-final').forEach((value, index) => {
    value.animate([{transform:'scale(2.2)', opacity:0}, {transform:'scale(1)', opacity:1}],
      {duration:420, delay:700 + index * 160, easing:'ease-out', fill:'backwards'});
  });
  const winner = stage.querySelector('.sd-bout-card.is-winner');
  winner?.animate([{transform:'translateY(0) scale(1)'}, {transform:'translateY(-14px) scale(1.06)'}, {transform:'translateY(0) scale(1)'}],
    {duration:700, delay:1300 + stage.querySelectorAll('.sd-bout-card').length * 160, easing:'ease-in-out'});
  return true;
}
