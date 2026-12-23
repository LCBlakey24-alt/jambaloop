// Turnbuckle Tussle · Main Event: the TV and phone screens (stage 2, 17 December 2026).
// Build record: docs/MAIN_EVENT_STAGE2_BUILD_2026-12-17.md. The server (main-event-room.js) decides everything; this
// module only shows the whitelist view it is given (s.mainEvent) and sends the player's own choice.
//
// TV: the pick board or the pack wheel, then the ring. Each update's stored events (the roll-off, who hit whom with
// which named move and for how much, knockouts, tags, the Final Bell) become a short stage that the 3D ring or the
// flat canvas acts out once. A reconnect or a repeated update shows the settled state and never replays a turn.
// Reduced motion shows the last frame of each turn as a still; a device without WebGL gets the flat canvas.
// Phone: one current action at a time (pick or spin, a target, a move, an optional Brace/Counter), otherwise a
// short waiting line. A phone's view carries only its own moves (the server sends `me` to that player alone).
// Sound is opt-in and TV only: a bell made with Web Audio and the device's speech voice reading short lines.
import {SHOWSTOPPERS, showstopperById, UNLOCK_TRACK} from './main-event-roster.js';
import {portraitPath, portraitSvg} from './slam-deck-art.js';
import {replayButtons} from './game-night.js';
import {loadHouse, nextStep, saveMatch} from './main-event-house.js';
import TT from './main-event-show.js';
import {voicesOn} from './voices.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const wrestler = id => showstopperById.get(id);
const wrestlerName = id => wrestler(id)?.name ?? 'Wrestler';
const shortName = name => String(name).replace(/^The /, '');
const TIER_LABEL = {basic:'Basic', special:'Special', signature:'Signature', finisher:'Finisher'};
const CLASS_LABEL = {strike:'Strike', grapple:'Grapple', aerial:'Aerial'};
const RARITY_LABEL = {standard:'Standard', foil:'Foil', prism:'Prism'};
const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
const uuid = () => globalThis.crypto?.randomUUID?.() ?? 'me-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

let lastCtx;
let lastState;
let sending;
let notice;
let choice = {turnId:null, targetId:null};

// ---------- Small pieces ----------

function portrait(id, cls = '') {
  return `<span class="me-portrait ${cls}" style="--plate:${esc(wrestler(id)?.colours[0] ?? '#888')}">${portraitSvg(id, {label:wrestlerName(id)})}</span>`;
}
const playerOf = (view, id) => view.players.find(player => player.id === id);
const nameOf = (view, id) => playerOf(view, id)?.name ?? 'A player';
const computerBadge = '<span class="computer-tag">Computer<span class="sr-only"> player</span></span>';
const moveMatch = view => view?.ruleset === 'move-match';
const pipCap = view => moveMatch(view) ? 3 : 5;
const pipLabel = view => moveMatch(view) ? 'Landed hits' : 'Momentum';
const lifeCount = hp => `${hp} ${hp === 1 ? 'life' : 'lives'}`;
const healthText = (view, hp) => moveMatch(view) ? lifeCount(hp) : `${hp} HP`;
const lowHealth = (view, hp) => hp > 0 && hp <= (moveMatch(view) ? 1 : 35);

function pips(view, momentum) {
  return `<span class="me-pips" aria-label="${pipLabel(view)} ${momentum} of ${pipCap(view)}">${Array.from({length:pipCap(view)}, (_, n) => `<i class="${n < momentum ? 'on' : ''}"></i>`).join('')}</span>`;
}
function hpBar(view, hp, maxHp) {
  const share = maxHp ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
  return `<span class="me-hp${lowHealth(view, hp) ? ' is-low' : ''}" role="meter" aria-valuemin="0" aria-valuemax="${maxHp}" aria-valuenow="${hp}" aria-label="${moveMatch(view) ? 'Lives' : 'Hit points'}"><i style="width:${(share * 100).toFixed(1)}%"></i><b>${healthText(view, hp)}</b></span>`;
}
function clock(view, now) {
  if (!Number.isFinite(view.deadline) || view.phase === 'finished') return '';
  const left = Math.max(0, Math.ceil((view.deadline - now) / 1000));
  return `<span class="me-clock" data-me-deadline="${view.deadline}" data-me-offset="${now - Date.now()}" role="timer">${left}s</span>`;
}
const token = s => s?.mainEvent ? [s.game, s.mainEvent.gameId, s.mainEvent.turnId].join('|') : '';
const pending = s => Boolean(sending && sending.token === token(s));
const errorFor = s => notice && notice.token === token(s) ? notice.message : '';
const newLabel = '<span class="me-new" title="New format: not yet tried with a real group">New · not yet group-playtested</span>';
const TYPE_LABEL = {standard:'Main Event', 'battle-royal':'Battle Royal', gauntlet:'Gauntlet', tournament:'Tournament'};
const typeLabel = view => TYPE_LABEL[view?.matchType] ?? 'Main Event';
const brawl = view => view?.matchType === 'battle-royal' || view?.matchType === 'gauntlet';
const bouts = view => view?.bracket?.rounds.flatMap(round => round.bouts.map(bout => ({...bout, roundName:round.name}))) ?? [];
const boutOf = view => bouts(view).find(bout => bout.id === view?.boutId) ?? null;
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');

/** The round label in the TV header. */
export function mainEventLabel(s) {
  const view = s?.mainEvent;
  if (!view) return 'Main Event';
  const label = typeLabel(view);
  if (view.phase === 'pick') return `${label} · picking wrestlers`;
  if (view.phase === 'pack') return `${label} · pack wheel`;
  if (view.phase === 'finished') return `${label} · final bell`;
  if (view.matchType === 'tournament') return `Tournament · ${boutOf(view)?.roundName ?? 'bracket'}`;
  if (view.phase === 'rolloff') return `${label} · ${view.matchType === 'gauntlet' ? 'draw for entry order' : 'roll for order'}`;
  if (view.phase === 'round') return `${label} · round ${view.round}`;
  return `Main Event · turn ${view.turnNumber}`;
}

// ---------- Stables (big groups, 19 December 2026) ----------

/** The stable a seat belongs to (only when the room plays in stables). */
const stableOf = (view, id) => view?.stables?.find(stable => stable.id === id) ?? null;
const firstName = name => String(name ?? '').trim().split(/\s+/)[0] || 'A player';
/** "Ana, Ben, Cal & Dee": a stable's members, short enough for a TV chip or a phone line. */
function memberLine(stable, exceptId = null) {
  const names = (stable?.members ?? []).filter(member => member.id !== exceptId).map(member => firstName(member.name));
  return names.length <= 1 ? names.join('') : names.slice(0, -1).join(', ') + ' & ' + names.at(-1);
}
function stableBadge(view, me) {
  const stable = me?.stable;
  if (!stable) return '';
  const mates = memberLine(stableOf(view, stable.id), stable.personId);
  return `<p class="me-stable-tag" style="--stable:${esc(stable.colour)}"><i aria-hidden="true"></i><b>${esc(stable.name)}</b>${mates ? `<small>with ${esc(mates)}</small>` : '<small>on your own</small>'}${stable.captain ? '<small>· captain: you break a tied vote</small>' : ''}</p>`;
}
/** The note over a stable's choice: one vote each, most votes wins. */
function voteNote(me) {
  const stable = me?.stable;
  if (!stable) return '';
  return `<p class="me-note me-vote-note">Stable vote · most votes wins, a tie goes to the captain · ${stable.voted} of ${stable.counted} in</p>`;
}
/** What this phone voted, in words (only its own vote is ever sent to it). */
function voteWords(view, me) {
  const vote = me?.stable?.vote;
  if (!vote) return '';
  if (vote.type === 'pick') return wrestlerName(vote.wrestlerId);
  if (vote.type === 'attack') return `${wrestler(me.wrestlerId)?.moves.find(m => m.id === vote.moveId)?.name ?? 'a move'} on ${nameOf(view, vote.targetId)}`;
  if (vote.type === 'tag') return `tag in ${nameOf(view, vote.partnerId)}`;
  if (vote.type === 'react') return vote.reaction === 'brace' ? 'Brace' : vote.reaction === 'counter' ? `Counter ${CLASS_LABEL[vote.cls] ?? ''}`.trim() : 'Take it';
  if (vote.type === 'spin') return 'spin the wheel';
  return '';
}

// ---------- Phone ----------

function ownCard(view, me) {
  if (!me?.wrestlerId) return stableBadge(view, me);
  return `${stableBadge(view, me)}<div class="me-own">${portrait(me.wrestlerId, 'is-small')}<div class="me-own-body"><b>${esc(wrestlerName(me.wrestlerId))}</b>
    ${me.rarity && me.rarity !== 'standard' ? `<em class="me-rarity is-${me.rarity}">${RARITY_LABEL[me.rarity]}</em>` : ''}
    ${hpBar(view, me.hp, me.maxHp)}${pips(view, me.momentum)}</div></div>`;
}

const PAGE_SIZE = 4;
let browse = {turn:null, page:0};
function cardPrint(view, w) {
  const ratings = [['POW','power'],['SPD','speed'],['AGI','agility'],['STA','stamina']];
  const veteran = w.set === 'hall-of-fame';
  const serial = (veteran ? 'H' : '#') + String(w.no).padStart(2,'0');
  return `<span class="me-print">${portrait(w.id)}<span class="me-serial">${serial}</span>${veteran ? '<em class="me-hof">Hall of Fame</em>' : ''}</span>
    <b class="me-name">${esc(w.name)}</b>
    ${moveMatch(view) ? '' : `<span class="me-ratings">${ratings.map(([label, stat]) =>
      `<span aria-label="${stat} ${w.stats[stat]}">${label} <strong>${w.stats[stat]}</strong></span>`).join('')}</span>`}`;
}

function pickList(view, busy) {
  const free = (view.pool ?? []).filter(item => !item.takenBy && wrestler(item.id));
  const pages = Math.ceil(free.length / PAGE_SIZE);
  const turn = view.gameId + ':' + view.turnId;
  if (browse.turn !== turn) browse = {turn, page:0};
  const page = Math.min(Math.max(0, pages - 1), browse.page);
  const start = page * PAGE_SIZE;
  const pager = pages > 1 ? `<nav class="me-browse" aria-label="Available wrestlers">
    <button data-action="me-page" data-dir="-1" aria-label="Previous wrestlers">‹</button>
    <span aria-live="polite">${page + 1} / ${pages}</span>
    <button data-action="me-page" data-dir="1" aria-label="Next wrestlers">›</button></nav>` : '';
  return `<div class="me-pick-head"><h2>${view.me?.stable ? 'Vote for your wrestler' : 'Pick your wrestler'}</h2>${pager}</div>${voteNote(view.me)}
    <div class="me-pick-list">${free.slice(start, start + PAGE_SIZE).map(item => {
    const w = wrestler(item.id);
    return `<button class="me-pick me-trading${w.set === 'hall-of-fame' ? ' is-hof' : ''}" data-action="me-pick" data-wrestler="${esc(item.id)}" style="--ink-plate:${w.colours[0]}" ${busy ? 'disabled' : ''}>
      ${cardPrint(view, w)}<small>★ ${esc(w.moves.find(m => m.tier === 'finisher').name)}</small></button>`;
  }).join('')}</div>`;
}

function moveButtons(view, me, targetId, busy) {
  const moves = me.moves[targetId] ?? [];
  return `<div class="me-moves">${moves.map(move => `<button class="me-move is-${move.tier} is-${move.cls}" data-action="me-move" data-move="${esc(move.id)}" data-target="${esc(targetId)}" ${busy || !move.ok ? 'disabled' : ''}>
    <span class="me-move-name">${esc(move.name)}</span><span class="me-move-meta">${TIER_LABEL[move.tier]} · ${CLASS_LABEL[move.cls]}</span>
    <span class="me-move-dmg"${moveMatch(view) ? ' aria-label="Potential lives taken: ' + move.damage + '"' : ''}>${moveMatch(view) ? lifeCount(move.damage) : move.damage}</span>${move.ok ? '' : `<span class="me-move-why">${esc(move.reason)}</span>`}</button>`).join('')}</div>`;
}

function actView(view, me, busy) {
  if (choice.turnId !== view.turnId) choice = {turnId:view.turnId, targetId:null};
  const targets = me.targets;
  const target = targets.length === 1 ? targets[0] : targets.includes(choice.targetId) ? choice.targetId : null;
  const partners = me.tagPartners ?? [];
  const tagRow = partners.length ? `<div class="me-tags">${partners.map(id => `<button class="button outline" data-action="me-tag" data-partner="${esc(id)}" ${busy ? 'disabled' : ''}>Tag in ${esc(nameOf(view, id))}</button>`).join('')}</div>` : '';
  const round = view.phase === 'round';
  const voting = Boolean(me.stable);
  const lockNote = voting ? voteNote(me) : round ? '<p class="me-note">Everyone locks in at once. A D100 roll sets the order the moves play in.</p>' : '';
  if (!target) {
    return `<h2>${round ? `Round ${view.round}: ${voting ? 'vote' : 'choose'} who to hit` : voting ? 'Your stable’s turn: vote who to hit' : 'Your turn: choose who to hit'}</h2>${lockNote}<div class="me-targets">${targets.map(id => {
      const p = playerOf(view, id);
      return `<button class="me-target" data-action="me-target" data-target="${esc(id)}" ${busy ? 'disabled' : ''}>${portrait(p.wrestlerId, 'is-small')}
        <span><b>${esc(p.name)}</b><small>${esc(wrestlerName(p.wrestlerId))}</small>${hpBar(view, p.hp, p.maxHp)}</span></button>`;
    }).join('')}</div>${tagRow}`;
  }
  const p = playerOf(view, target);
  const forced = view.openingLap && targets.length === 1;
  return `<h2>${round ? `Round ${view.round}: ${voting ? 'vote for' : 'lock in'} a move on ${esc(p.name)}` : voting ? `Vote: hit ${esc(p.name)}` : `Your turn: hit ${esc(p.name)}`}</h2>
    ${forced ? '<p class="me-note">Opening lap · hit the next wrestler.</p>' : ''}${voting && targets.length === 1 ? voteNote(me) : ''}
    <p class="me-target-line">${esc(wrestlerName(p.wrestlerId))} · ${healthText(view, p.hp)}${targets.length > 1 ? ` · <button class="me-link" data-action="me-retarget">Change target</button>` : ''}</p>
    ${moveButtons(view, me, target, busy)}${tagRow}`;
}

function reactView(view, busy) {
  const attacker = playerOf(view, view.incoming?.attackerId);
  const b = (attrs, label, cls = 'button primary') => `<button class="${cls}" data-action="me-react" ${attrs} ${busy ? 'disabled' : ''}>${label}</button>`;
  return `<h2>${esc(attacker?.name ?? 'A rival')} attacks!</h2>
    ${view.me?.stable ? voteNote(view.me) : '<p class="me-note">Guess the move type to reverse it. A miss hurts more. Signatures beat counters. Finishers always land.</p>'}
    <div class="me-react">${b('data-reaction="brace"', 'Brace · 25% less damage')}
    ${b('data-reaction="counter" data-cls="strike"', 'Counter strike', 'button outline')}
    ${b('data-reaction="counter" data-cls="grapple"', 'Counter grapple', 'button outline')}
    ${b('data-reaction="counter" data-cls="aerial"', 'Counter aerial', 'button outline')}
    ${b('data-reaction="none"', 'Take it', 'button outline')}</div>`;
}

// While another player chooses a move, the phone doubles as the owner's card.
// No opponent hand, pending move or unopened pack enters this markup.
function ringsideCard(view, me) {
  const w = wrestler(me?.wrestlerId);
  if (!w) return '';
  const finish = w.moves.find(move => move.tier === 'finisher');
  return `<div class="me-trading me-keepsake${w.set === 'hall-of-fame' ? ' is-hof' : ''} is-${esc(me.rarity)}" style="--ink-plate:${w.colours[0]}">
    ${cardPrint(view, w)}
    <span class="me-ribbon">★ ${esc(finish.name)}</span></div>`;
}

function waitLine(view, me) {
  const voted = voteWords(view, me);
  if (voted && !me.locked) {
    const left = me.stable.counted - me.stable.voted;
    return `Your vote is in: ${esc(voted)}. ${left > 0 ? `Waiting for ${left} more in ${esc(me.stable.name)}.` : 'Counting the votes.'}`;
  }
  if (view.matchType === 'tournament' && view.bracket) return '';
  if (me?.status === 'out' && brawl(view)) {
    const left = view.players.filter(p => p.status === 'in' || p.status === 'waiting').length;
    const who = me.stable ? `${esc(me.stable.name)}’s wrestler went` : 'You went';
    if (me.cheer) return `${who} over the top rope. You cheered for ${esc(nameOf(view, me.cheer))} this round.`;
    return `${who} over the top rope. ${left} still in it.`;
  }
  if (me?.status === 'waiting' && view.gauntlet) {
    const n = view.gauntlet.nextIn;
    return view.gauntlet.nextId === me.id
      ? `You are entrant No. ${me.entry}. You enter ${n > 1 ? `in ${n} rounds` : 'after this round'}.`
      : `You are entrant No. ${me.entry}. Watch the TV for your entrance.`;
  }
  if (me?.locked) {
    const left = view.players.filter(p => p.status === 'in').length - view.lockedIn.length;
    return `${me.stable ? `${esc(me.stable.name)} locked in` : 'Locked in'}: ${esc(wrestler(me.wrestlerId)?.moves.find(m => m.id === me.locked.moveId)?.name ?? 'your move')} on ${esc(nameOf(view, me.locked.targetId))}. ${left > 0 ? `Waiting for ${left} more.` : 'Playing the round.'}`;
  }
  if (view.phase === 'round') return 'The round is playing on the TV.';
  if (me?.status === 'out') return 'You are out. Cheer on the others from ringside.';
  if (me?.status === 'apron') return 'You are on the apron. Your partner can tag you in.';
  if (view.phase === 'pick') return `${esc(nameOf(view, view.currentSeatId))} ${view.stables ? 'is voting for' : 'is picking'} a wrestler.`;
  if (view.phase === 'pack') return `${esc(nameOf(view, view.currentSeatId))} is spinning the pack wheel.`;
  if (view.phase === 'rolloff') return view.matchType === 'gauntlet' ? 'Rolling the D100 for the entry order. Highest goes in first.' : 'Rolling the D100 for turn order. Watch the TV.';
  if (view.phase === 'reaction') return `${esc(nameOf(view, view.incoming?.attackerId))} is attacking. Watch the TV.`;
  return `${esc(nameOf(view, view.activeId))} is choosing a move. Watch the TV.`;
}

function finishPhone(s, view, ctx) {
  const mine = view.results?.find(row => row.playerId === view.me?.id)
    ?? view.results?.find(row => row.teamId && view.teams.find(team => team.id === row.teamId)?.members.includes(view.me?.id));
  const won = view.winnerIds.includes(view.me?.id);
  const you = view.me?.stable ? 'Your stable' : 'You';
  const how = view.matchType === 'tournament' ? (won ? `${you} won the Tournament.` : mine?.reached ? `${you} went out in the ${esc(mine.reached.toLowerCase())}.${mine.calls ? ` Ringside calls right: ${mine.calls}.` : ''}` : '')
    : view.endReason === 'final-bell' ? moveMatch(view) ? 'The Final Bell rang: lives left decided it.' : 'The Final Bell rang: hit points left decided it.' : brawl(view) ? 'Last one standing in the ring.' : moveMatch(view) ? 'Decided by pinfall.' : 'Decided by knockout.';
  return `<section class="game-panel me-phone me-finish"><div class="eyebrow">${esc(typeLabel(view).toUpperCase())}</div>
    <h1>${won ? (view.draw ? 'A draw at the top' : view.matchType === 'tournament' ? 'Champion!' : view.me?.stable ? 'Your stable wins!' : 'You win!') : mine ? 'Place ' + mine.place : 'Match over'}<span class="brand-dot">.</span></h1>
    ${view.me?.stable ? `<p>${esc(view.me.stable.name)}${memberLine(stableOf(view, view.me.stable.id)) ? ': ' + esc(memberLine(stableOf(view, view.me.stable.id))) : ''}</p>` : ''}
    <p>${how}</p>
    ${ctx.canControl ? `<div class="actions">${replayButtons(s, ctx.icons)}</div>` : '<p class="me-wait">Stay here for the next game.</p>'}</section>`;
}

function phoneView(s, view, ctx) {
  if (view.phase === 'finished' && !(view.showUntil > ctx.now)) return finishPhone(s, view, ctx);
  const me = view.me;
  const busy = pending(s);
  let body;
  if (me?.canPick) body = pickList(view, busy);
  else if (me?.canSpin) body = `<h2>${me.stable ? 'Your stable’s spin' : 'Your spin'}</h2><p class="me-note">Spin the wheel for a sealed pack. Foil and Prism cards are rare.${me.stable ? ' The first tap in your stable spins.' : ''}</p>
    <div class="actions"><button class="button primary me-big" data-action="me-spin" ${busy ? 'disabled' : ''}>Spin the wheel</button></div>`;
  else if (me?.canAct) body = actView(view, me, busy);
  else if (me?.canReact) body = reactView(view, busy);
  else if (me?.canCheer) body = cheerView(view, me, busy);
  else if (view.matchType === 'tournament' && view.bracket && !voteWords(view, me)) body = ringsideView(view, me, busy);
  else body = `<p class="me-wait" role="status">${waitLine(view, me)}</p>${brawl(view) && ['waiting','out'].includes(me?.status) ? ringList(view) : ringsideCard(view, me)}`;
  const acting = me && (me.canPick || me.canSpin || me.canAct || me.canReact || me.canCall || me.canCheer);
  const layout = me?.canPick ? ' is-picker' : me?.canAct ? ' is-fighter' : me?.canReact ? ' is-defending' : me?.canCall || me?.canCheer ? ' is-calling' : '';
  const header = me?.canReact ? hpBar(view, me.hp, me.maxHp) : `<span class="eyebrow">${esc(typeLabel(view).toUpperCase())}</span>`;
  return `<section class="game-panel me-phone${layout}${acting ? ' is-acting' : ''}" data-me-phone>
    <div class="me-phone-top">${header}${acting ? clock(view, ctx.now) : ''}</div>
    ${me?.canCall || me?.canReact ? '' : ownCard(view, me)}${body}<p class="error" role="alert">${esc(errorFor(s))}</p></section>`;
}


/**
 * The crowd (Battle Royal and Gauntlet, 19 December 2026): a phone whose wrestler is out cheers once a round for a
 * wrestler still in the ring. The clear favourite gets +1 momentum when the round plays. Cheers stay private.
 */
function cheerView(view, me, busy) {
  const inRing = view.players.filter(p => p.status === 'in');
  return `<h2>Cheer from the crowd</h2><p class="me-note">Round ${view.round}: ${moveMatch(view) ? 'cheer for your favourite.' : 'the crowd’s favourite gets +1 momentum.'} One cheer a round.</p>
    <div class="me-targets">${inRing.map(p => `<button class="me-target" data-action="me-cheer" data-winner="${esc(p.id)}" ${busy ? 'disabled' : ''}>${portrait(p.wrestlerId, 'is-small')}
      <span><b>${esc(p.name)}</b><small>${esc(wrestlerName(p.wrestlerId))}</small>${hpBar(view, p.hp, p.maxHp)}</span></button>`).join('')}</div>`;
}

/** Who is still in the ring, with their hit points: something to watch for a phone that is out or waiting. */
function ringList(view) {
  const inRing = view.players.filter(p => p.status === 'in');
  if (!inRing.length) return '';
  return `<ul class="me-ring-list" aria-label="In the ring">${inRing.map(p => `<li>${portrait(p.wrestlerId, 'is-mini')}<span><b>${esc(p.name)}</b>${hpBar(view, p.hp, p.maxHp)}</span></li>`).join('')}</ul>`;
}

/**
 * Tournament phone when this player is not fighting: the bout on now with live hit points, a ringside call (once a
 * bout, until the end of its first lap) and the bracket so far.
 */
function ringsideView(view, me, busy) {
  const bout = boutOf(view);
  const fighters = (bout?.players ?? []).filter(Boolean).map(id => playerOf(view, id)).filter(Boolean);
  const out = me?.status === 'out';
  const head = view.phase === 'bout-end' ? 'Bout over' : `${esc(bout?.roundName ?? 'Tournament')}: on now`;
  const callLine = me?.call ? `<p class="me-note">${me.stable ? 'Your stable’s call' : 'Your call'}: ${esc(nameOf(view, me.call))}.</p>`
    : me?.stable?.callVote ? `<p class="me-note">Your call vote: ${esc(nameOf(view, me.stable.callVote))}. ${me.stable.voted} of ${me.stable.counted} in.</p>`
      : me?.canCall ? `<p class="me-note">Who wins this bout? Right calls break ties in the placings.${me.stable ? ' Your stable votes one call.' : ''}</p>` : '';
  const card = fighters.map(p => me?.canCall
    ? `<button class="me-target" data-action="me-call" data-winner="${esc(p.id)}" ${busy ? 'disabled' : ''}>${portrait(p.wrestlerId, 'is-small')}<span><b>${esc(p.name)}</b><small>${esc(wrestlerName(p.wrestlerId))}</small>${hpBar(view, p.hp, p.maxHp)}</span></button>`
    : `<div class="me-target is-static">${portrait(p.wrestlerId, 'is-small')}<span><b>${esc(p.name)}</b><small>${esc(wrestlerName(p.wrestlerId))}</small>${hpBar(view, p.hp, p.maxHp)}</span></div>`).join('');
  const you = me?.stable ? 'Your stable is' : 'You are';
  const status = out ? `${you} out of the Tournament. Keep making ringside calls.` : me?.status === 'waiting' ? `${you} through. Rest up for the next bout.` : '';
  // A call is this phone's one current action, so its buttons come straight after the heading.
  return me?.canCall ? `<h2>Ringside call</h2>${callLine}<div class="me-targets">${card}</div>${status ? `<p class="me-wait">${status}</p>` : ''}${bracketList(view, 'is-phone')}`
    : `<h2>${head}</h2>${status ? `<p class="me-wait">${status}</p>` : ''}${callLine}<div class="me-targets">${card}</div>${bracketList(view, 'is-phone')}`;
}

/** The bracket as a compact list: each bout, who is in it (or who it waits for) and the winner. */
function bracketList(view, cls = '') {
  if (!view.bracket) return '';
  const label = id => id ? esc(shortName(nameOf(view, id))) : '';
  return `<ol class="me-bracket ${cls}" aria-label="Tournament bracket">${view.bracket.rounds.map(round => `<li><b>${esc(round.name)}</b>${round.bouts.map(bout => {
    const names = bout.players.map((id, n) => id ? label(id) : `Winner of ${esc(bout.from[n].replace('b', 'bout '))}`);
    return `<span class="me-bout is-${bout.status}${bout.id === view.boutId && bout.status === 'live' ? ' is-now' : ''}"><small>Bout ${esc(bout.id.slice(1))}</small>${names.map((name, n) =>
      `<i class="${bout.winnerId && bout.players[n] === bout.winnerId ? 'is-winner' : bout.winnerId && bout.players[n] ? 'is-loser' : ''}">${name}</i>`).join('<em>v</em>')}</span>`;
  }).join('')}</li>`).join('')}</ol>`;
}

// ---------- TV ----------

function pickBoard(s, view, ctx) {
  const house = view.house;
  const trophies = new Map((house?.rares ?? []).map(item => [item.id, item.rarity]));
  const frames = new Set(house?.extras ?? []);
  const frame = frames.has('legend-frames') ? ' is-legend' : frames.has('gold-frames') ? ' is-gold' : '';
  const cards = view.pool.filter(item => wrestler(item.id));
  const rows = cards.length > 14 ? 3 : 2;
  const columns = Math.ceil(cards.length / rows);
  return `<div class="me-board${columns > 5 ? ' is-wide' : ''}${rows === 3 ? ' is-full' : ''}${cards.length > 21 ? ' is-expanded' : ''}" style="--me-columns:${columns};--me-four-rows:${Math.ceil(cards.length / 4)}">${cards.map(item => {
    const w = wrestler(item.id);
    const taken = item.takenBy ? nameOf(view, item.takenBy) : '';
    return `<div class="me-card me-trading${frame}${w.set === 'hall-of-fame' ? ' is-hof' : ''}${taken ? ' is-taken' : ''}" style="--ink-plate:${w.colours[0]}">${cardPrint(view, w)}
      ${trophies.has(item.id) ? `<em class="me-trophy is-${trophies.get(item.id)}">${RARITY_LABEL[trophies.get(item.id)]} trophy</em>` : ''}
      ${taken ? `<span class="me-taken">${esc(taken)}</span>` : ''}</div>`;
  }).join('')}</div>`;
}

function packWheel(s, view, ctx) {
  const latest = [...(view.lastTurn?.events ?? [])].reverse().find(event => event.type === 'pack-opened');
  return `<div class="me-wheel${reducedMotion() ? ' is-still' : ''}">${view.packs.map(pack => {
    const fresh = latest && latest.slot === pack.slot && view.showUntil > ctx.now;
    if (!pack.opened) return `<div class="me-pack is-${pack.wrapper}"><span>Sealed</span></div>`;
    return `<div class="me-pack is-open is-${pack.rarity}${fresh ? ' is-new' : ''}">${portrait(pack.wrestlerId)}<b>${esc(wrestlerName(pack.wrestlerId))}</b>
      <em class="me-rarity is-${pack.rarity}">${RARITY_LABEL[pack.rarity]}</em><small>${esc(nameOf(view, pack.openedBy))}</small></div>`;
  }).join('')}</div>${latest && latest.rarity !== 'standard' && view.showUntil > ctx.now
    ? `<p class="me-rare-call is-${latest.rarity}" role="status">${RARITY_LABEL[latest.rarity]}! ${esc(nameOf(view, latest.playerId))} pulls ${esc(wrestlerName(latest.wrestlerId))}</p>` : ''}`;
}

/** A stable's vote count for the TV: "2 of 4 voted". */
function votesFor(view, id) {
  const stable = stableOf(view, id);
  return stable?.voting ? ` · ${stable.voted} of ${stable.counted} voted` : '';
}

function statusLine(view, ctx) {
  if (view.phase === 'round') {
    const inRing = view.players.filter(p => p.status === 'in').length;
    const entry = view.gauntlet?.nextId ? ` · next in: ${esc(nameOf(view, view.gauntlet.nextId))} (No. ${playerOf(view, view.gauntlet.nextId)?.entry ?? ''}) ${view.gauntlet.nextIn > 1 ? `in ${view.gauntlet.nextIn} rounds` : 'after this round'}` : '';
    const bell = view.round >= view.roundLimit - 1 ? ` · Final Bell after round ${view.roundLimit}` : '';
    const crowd = view.crowd?.cheers ? ` · crowd: ${view.crowd.cheers} cheer${view.crowd.cheers === 1 ? '' : 's'}` : '';
    return `Round ${view.round}${bell} · ${view.stables ? 'stables vote' : 'lock in'} your move on your phone · ${view.lockedIn.length} of ${inRing} locked in${entry}${crowd}`;
  }
  if (view.phase === 'bout-end') {
    const bout = boutOf(view);
    return `${esc(nameOf(view, bout?.winnerId))} wins the bout · next bout coming up`;
  }
  if (view.phase === 'rolloff' && view.matchType === 'gauntlet') return 'Drawing the entry order with a D100. Highest goes in first; two start.';
  if (view.phase === 'rolloff' && view.matchType === 'tournament') {
    const bout = boutOf(view);
    return `${esc(bout?.roundName ?? 'Bout')}: ${(bout?.players ?? []).map(id => esc(nameOf(view, id))).join(' v ')} · rolling for turn order · make your ringside calls`;
  }
  if (view.phase === 'rolloff') return 'Rolling the D100 for turn order. Highest goes first.';
  if (view.phase === 'reaction') return `${esc(nameOf(view, view.incoming?.attackerId))} is attacking ${esc(nameOf(view, view.incoming?.targetId))}: brace or counter on your phone${votesFor(view, view.incoming?.targetId)}.`;
  if (view.phase === 'turn') {
    const lapNote = view.lap >= view.finalBellLaps - 1 ? ` · Final Bell after lap ${view.finalBellLaps}` : '';
    const bout = view.matchType === 'tournament' ? `${esc(boutOf(view)?.roundName ?? '')} · ` : '';
    return `${bout}Turn ${view.turnNumber} · lap ${view.lap}${lapNote} · ${esc(nameOf(view, view.activeId))} to move${votesFor(view, view.activeId)}${view.openingLap ? ' · Opening exchange: hit the next wrestler' : ''}`;
  }
  return '';
}

function resultsView(s, view, ctx) {
  const rows = view.mode === 'tag'
    ? view.results.map(row => {
      const team = view.teams.find(item => item.id === row.teamId);
      const members = view.stables ? team.members.map(id => memberLine(stableOf(view, id))).filter(Boolean).join(' · ') : '';
      return {place:row.place, title:team.members.map(id => nameOf(view, id)).join(' & '), detail:`${members ? esc(members) + ' · ' : ''}${healthText(view, row.hpLeft)} left · ${moveMatch(view) ? lifeCount(row.damageDealt) + ' taken' : row.damageDealt + ' damage dealt'}`, corner:team.corner, hasComputer:team.members.some(id => playerOf(view, id)?.computer)};
    })
    : view.results.map(row => {
      const p = playerOf(view, row.playerId);
      const members = memberLine(stableOf(view, row.playerId));
      const detail = (members ? esc(members) + ' · ' : '') + (view.matchType === 'tournament'
        ? `${esc(wrestlerName(p.wrestlerId))} · ${row.reached === 'Champion' ? 'Champion' : `out in the ${esc(String(row.reached ?? '').toLowerCase())}`} · ${row.knockouts} ${moveMatch(view) ? (row.knockouts === 1 ? 'pin' : 'pins') : 'KO'}${row.calls ? ` · ${row.calls} right call${row.calls === 1 ? '' : 's'}` : ''}`
        : `${esc(wrestlerName(p.wrestlerId))} · ${healthText(view, row.hp)} left · ${row.knockouts} ${moveMatch(view) ? (row.knockouts === 1 ? 'pin' : 'pins') : 'KO'}`);
      return {place:row.place, title:p.name, wrestlerId:p.wrestlerId, detail, hasComputer:p.computer};
    });
  const house = ctx.host && view.unlocks ? houseNote(view) : '';
  const headline = view.draw ? 'A draw at the top!' : view.mode === 'tag'
    ? `${esc(rows[0].title)} win!` : view.matchType === 'tournament' ? `${esc(rows[0].title)} is the champion!` : `${esc(rows[0].title)} wins!`;
  const kicker = view.matchType === 'tournament' ? 'TOURNAMENT' : brawl(view) ? `${typeLabel(view).toUpperCase()} · ${view.endReason === 'final-bell' ? 'FINAL BELL' : 'LAST ONE STANDING'}`
    : `MAIN EVENT · ${view.endReason === 'final-bell' ? 'FINAL BELL' : moveMatch(view) ? 'PINFALL' : 'KNOCKOUT'}`;
  return `<section class="game-panel me-results"><div class="eyebrow">${kicker}</div>
    <h1>${headline}<span class="brand-dot">.</span></h1>
    <ol class="me-podium${rows.length > 2 ? ' is-many' : ''}" style="--rows:${Math.ceil(rows.length / 2)}">${rows.map(row => `<li class="${row.place === 1 ? 'is-first' : ''}${row.corner ? ' is-' + row.corner : ''}"><span class="me-place">${row.place}</span>
      ${row.wrestlerId ? portrait(row.wrestlerId, rows.length > 4 ? 'is-mini' : 'is-small') : ''}<span><span class="me-result-name"><b>${esc(row.title)}</b>${row.hasComputer ? computerBadge : ''}</span><small>${row.detail}</small></span></li>`).join('')}</ol>
    ${house}
    ${ctx.canControl ? `<div class="actions">${replayButtons(s, ctx.icons)}</div>` : ''}</section>`;
}

function houseNote(view) {
  const unlocks = view.unlocks;
  const matches = unlocks.house.matches;
  const next = nextStep(matches);
  const fresh = unlocks.newlyUnlocked.filter(id => wrestler(id));
  const legends = fresh.filter(id => wrestler(id).set === 'hall-of-fame').map(wrestlerName);
  const names = fresh.filter(id => wrestler(id).set !== 'hall-of-fame').map(wrestlerName);
  const extras = {'entrance-flourishes':'entrance flourishes', 'gold-frames':'gold card frames', 'legend-frames':'legend card frames',
    'alternative-specials':'alternative specials (not written yet)'};
  const lines = [
    names.length ? `New in the house: ${names.map(esc).join(', ')}.` : '',
    legends.length ? `Into the Hall of Fame: ${legends.map(esc).join(', ')}.` : '',
    unlocks.newExtras.length ? `New look: ${unlocks.newExtras.map(id => extras[id] ?? id).join(', ')}.` : '',
    unlocks.newRares.length ? `Trophy shelf: ${unlocks.newRares.map(item => `${RARITY_LABEL[item.rarity]} ${esc(wrestlerName(item.id))}`).join(', ')}.` : '',
  ].filter(Boolean);
  return `<div class="me-house"><b>House collection · ${matches} ${matches === 1 ? 'match' : 'matches'}</b>
    ${lines.map(line => `<p>${line}</p>`).join('')}<p>${next ? `Next unlock after ${next} matches.` : 'Every wrestler and look is unlocked.'} Kept on this TV only.</p></div>`;
}

function tvView(s, view, ctx) {
  const now = ctx.now;
  if (view.phase === 'finished' && !(view.showUntil > now)) return resultsView(s, view, ctx);
  const people = view.stables ? view.stables.reduce((sum, stable) => sum + stable.members.length, 0) : 0;
  const head = `<div class="me-tv-head"><span class="eyebrow">TURNBUCKLE TUSSLE · ${esc(typeLabel(view).toUpperCase())}</span>${newLabel}${people ? `<span class="me-new me-stables-count">${people} players · ${view.stables.length} stables</span>` : ''}${clock(view, now)}</div>`;
  if (view.phase === 'pick') {
    return `<section class="game-panel me-tv me-pick-screen">${head}<h1>${esc(nameOf(view, view.currentSeatId))}, ${view.stables ? 'vote for' : 'pick'} your wrestler<span class="brand-dot">.</span></h1>
      <p class="me-sub">Pick ${view.players.filter(p => p.wrestlerId).length + 1} of ${view.players.length} · ${view.stables ? `everyone in the stable votes on their phone${votesFor(view, view.currentSeatId)}` : 'choose on your phone'}</p>${pickBoard(s, view, ctx)}${stableStrip(view)}</section>`;
  }
  if (view.phase === 'pack') {
    return `<section class="game-panel me-tv me-pack-screen">${head}<h1>${esc(nameOf(view, view.currentSeatId))}, spin the pack wheel<span class="brand-dot">.</span></h1>
      <p class="me-sub">Every pack is sealed until it is opened. ${moveMatch(view) ? 'Foil and Prism change the look, not your lives.' : 'Foil and Prism cards start with a few extra hit points.'}${view.stables ? ' The first in the stable to tap spins.' : ''}</p>${packWheel(s, view, ctx)}${stableStrip(view)}
      ${ctx.canControl && view.openAllTogether ? '<div class="actions"><button class="button outline" data-action="advance">Open every pack together</button></div>' : ''}</section>`;
  }
  return `<section class="game-panel me-tv me-ring-screen">${head}
    <div class="me-stage-slot" data-me-stage-slot></div>
    <p class="me-status" role="status">${statusLine(view, ctx)}</p>
    ${view.matchType === 'tournament' ? bracketList(view, 'is-tv') : view.gauntlet ? entryStrip(view) : ''}
    ${ctx.canControl && view.phase === 'rolloff' ? '<div class="actions"><button class="button primary" data-action="advance">Ring the bell</button></div>' : ''}
    ${ctx.canControl && view.phase === 'bout-end' ? '<div class="actions"><button class="button primary" data-action="advance">Next bout</button></div>' : ''}</section>`;
}

/**
 * Big groups: the eight stables on the TV, each with its colour, its members and (while it votes) how many have
 * voted. Never a vote itself. Shown while wrestlers are chosen; in the ring the status line carries the vote count,
 * so the ring keeps its full height (and its text stays above the TV floor at 1280×720).
 */
function stableStrip(view) {
  if (!view.stables) return '';
  return `<ol class="me-stables" aria-label="Stables">${view.stables.map(stable => {
    const seat = playerOf(view, stable.id);
    const out = seat && ['out', 'withdrawn'].includes(seat.status);
    return `<li class="${out ? 'is-out' : ''}${stable.voting ? ' is-voting' : ''}" style="--stable:${esc(stable.colour)}"><b>${esc(stable.name.replace(/ Stable$/, ''))}${stable.voting ? ` <em>${stable.voted}/${stable.counted}</em>` : ''}</b><small>${esc(memberLine(stable))}</small></li>`;
  }).join('')}</ol>`;
}

/** The Gauntlet's entry order on the TV: who is in, who is out and who is still to come (with the countdown). */
function entryStrip(view) {
  const g = view.gauntlet;
  return `<ol class="me-entries" aria-label="Entry order">${g.entryOrder.map(id => {
    const p = playerOf(view, id);
    const state = p.status === 'in' ? 'is-in' : p.status === 'out' ? 'is-out' : p.status === 'withdrawn' ? 'is-out' : 'is-waiting';
    const note = id === g.nextId && g.nextIn !== null ? `<em>${g.nextIn > 1 ? `in ${g.nextIn}` : 'next'}</em>` : '';
    return `<li class="${state}"><small>No. ${p.entry ?? ''}</small><b>${esc(shortName(p.name))}</b>${note}</li>`;
  }).join('')}</ol>`;
}

/** The whole Main Event screen for the TV or a phone. */
export function mainEventView(s, ctx) {
  lastCtx = ctx;
  lastState = s;
  const view = s.mainEvent;
  if (!view) return '<section class="game-panel"><p>Loading the Main Event…</p></section>';
  return ctx.host ? tvView(s, view, ctx) : phoneView(s, view, ctx);
}

/**
 * What a phone shows for this update, for app.js to compare with the last one it drew (17 December 2026). A phone's
 * buttons are rebuilt only when something on the phone changes: not when another wrestler locks in a round, makes a
 * ringside call or drops their connection, which change the TV and nothing here. Rebuilding the buttons under a
 * thumb loses the tap (and, on a slow machine, a browser check's click). The ticking clock is left out (it updates
 * in place) and the step's ids are kept in, so a send always uses the step on screen.
 */
export function mainEventPhoneKey(s, ctx) {
  const view = s?.mainEvent;
  if (!view || ctx?.host) return undefined;
  const markup = phoneView(s, view, ctx)
    .replace(/(<span class="me-clock" data-me-deadline="[^"]*")[^>]*>[^<]*<\/span>/g, '$1>');
  return [s.game, view.gameId, view.turnId, view.phase, mainEventLabel(s), markup].join('\n');
}

// ---------- Sending ----------

async function send(fields) {
  const s = lastState;
  const ctx = lastCtx;
  const view = s?.mainEvent;
  if (!view || !ctx?.send || pending(s)) return;
  const current = token(s);
  sending = {token:current};
  notice = undefined;
  ctx.rerender?.();
  try {
    await ctx.send('/main-event', {game:s.game, gameId:view.gameId, turnId:view.turnId, actionId:uuid(), ...fields});
  } catch (error) {
    notice = {token:current, message:error?.message ?? 'That did not go through. Try again.'};
  } finally {
    if (sending?.token === current) sending = undefined;
    ctx.rerender?.();
  }
}

/** Click handler for every data-action that starts with "me-". Returns true when it handled the click. */
export function mainEventAction(button) {
  const action = button?.dataset?.action;
  if (!action?.startsWith('me-') || button.disabled) return false;
  if (action === 'me-page') {
    const view = lastState?.mainEvent;
    if (!view?.me?.canPick) return true;
    const pages = Math.ceil(view.pool.filter(p => !p.takenBy && wrestler(p.id)).length / PAGE_SIZE);
    const dir = button.dataset.dir === '-1' ? -1 : 1;
    if (pages > 1) {
      browse.page = (browse.page + dir + pages) % pages;
      lastCtx.rerender();
      document.querySelector(`[data-action="me-page"][data-dir="${dir}"]`)?.focus({preventScroll:true});
    }
  } else if (action === 'me-pick') send({type:'pick', wrestlerId:button.dataset.wrestler});
  else if (action === 'me-spin') send({type:'spin'});
  else if (action === 'me-target') { choice = {turnId:lastState?.mainEvent?.turnId, targetId:button.dataset.target}; lastCtx?.rerender?.(); }
  else if (action === 'me-retarget') { choice = {turnId:lastState?.mainEvent?.turnId, targetId:null}; lastCtx?.rerender?.(); }
  else if (action === 'me-move') send({type:'attack', targetId:button.dataset.target, moveId:button.dataset.move});
  else if (action === 'me-tag') send({type:'tag', partnerId:button.dataset.partner});
  else if (action === 'me-react') send({type:'react', reaction:button.dataset.reaction, ...(button.dataset.cls && {cls:button.dataset.cls})});
  else if (action === 'me-call') send({type:'call', winnerId:button.dataset.winner});
  else if (action === 'me-cheer') send({type:'cheer', winnerId:button.dataset.winner});
  else return false;
  return true;
}

// ---------- The ring on the TV ----------

const ring = {el:null, renderer:null, mode:null, textures:{}, texturesFor:'', platesFor:'', overlay:null, plates:null, plateRows:new Map(),
  queue:[], current:null, gameId:null, seenTurn:null, snapshot:null, raf:0, audioLast:-1, info:null};
const CARD_FACE = {w:512, h:768};

function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function loadImage(src) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
async function loadFace(id) {
  const url = portraitPath(id);
  if (url) {
    // A stalled network should not hold the match behind its artwork.
    let timer;
    const art = await Promise.race([loadImage(url), new Promise(resolve => { timer = setTimeout(resolve, 2200); })]);
    clearTimeout(timer);
    if (art) return art;
  }
  const fallback = portraitSvg(id, {label:wrestlerName(id), illustrated:false});
  return loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(fallback.replace('<svg ', '<svg width="600" height="600" ')));
}
/**
 * The wrestlers this TV draws in the ring now: everyone with a card, or in a Tournament only the bout's wrestlers
 * (so a bout of two draws two cards, whatever the field).
 */
function stageSeats(view) {
  const seats = view.players.filter(p => p.wrestlerId && wrestler(p.wrestlerId));
  if (view.matchType !== 'tournament') return seats;
  const ids = (boutOf(view)?.players ?? []).filter(Boolean);
  return ids.length ? seats.filter(p => ids.includes(p.id)) : seats;
}

// Prepare the entire field once. A queued tournament bout may still be using the
// previous pair of faces. For variable starting HP, only the live meters show health.
async function prepareTextures(view, el) {
  const variableHp = moveMatch(view) || ['tournament', 'gauntlet'].includes(view.matchType);
  const wanted = `${view.ruleset ?? 'legacy'}|` + view.players.filter(p => p.wrestlerId && wrestler(p.wrestlerId)).map(p => `${p.wrestlerId}:${p.rarity ?? 'standard'}:${variableHp ? 'live' : p.maxHp}`).sort().join(',');
  if (ring.texturesFor === wanted) return;
  const textures = {};
  const ids = [...new Set(view.players.map(p => p.wrestlerId).filter(id => wrestler(id)))];
  const artById = new Map(await Promise.all(ids.map(async id => [id, await loadFace(id)])));
  if (ring.el !== el) return;
  for (const p of view.players) {
    if (!p.wrestlerId || !wrestler(p.wrestlerId)) continue;
    const rarity = p.rarity ?? 'standard';
    const key = `face:${p.wrestlerId}:${rarity}`;
    if (textures[key]) continue;
    const art = artById.get(p.wrestlerId);
    const maxHp = variableHp ? undefined : p.maxHp;
    const big = TT.drawCardFace(makeCanvas(1, 1), p.wrestlerId, {art, rarity, maxHp, hideRatings:moveMatch(view)});
    const small = makeCanvas(CARD_FACE.w, CARD_FACE.h);
    small.getContext('2d').drawImage(big, 0, 0, CARD_FACE.w, CARD_FACE.h);
    textures[key] = small;
    if (!textures[`mask:${rarity}`]) textures[`mask:${rarity}`] = TT.drawFoilMask(makeCanvas(1, 1), rarity);
  }
  const back = TT.drawCardBack(makeCanvas(1, 1));
  const smallBack = makeCanvas(CARD_FACE.w, CARD_FACE.h);
  smallBack.getContext('2d').drawImage(back, 0, 0, CARD_FACE.w, CARD_FACE.h);
  textures.back = smallBack;
  textures['mask:back'] = TT.drawBackMask(makeCanvas(1, 1));
  // Same object, new contents: the ring and the flat canvas look textures up by key when a stage arrives.
  for (const key of Object.keys(ring.textures)) delete ring.textures[key];
  Object.assign(ring.textures, textures);
  ring.texturesFor = wanted;
}

/** Where each wrestler stands: by the number in the ring, or by team in Tag Team. */
function layout(view, before) {
  const seats = stageSeats(view);
  const status = id => before?.get(id)?.status ?? playerOf(view, id).status;
  const homes = new Map();
  let mode = 'duo';
  let sc = 1;
  if (view.mode === 'tag') {
    mode = 'tag'; sc = .78;
    const teams = view.teams;
    const ringSpots = teams.length === 2 ? [{x:-1.35, z:.35, ry:.3}, {x:1.35, z:.35, ry:-.3}]
      : [{x:-2.2, z:.2, ry:.3}, {x:2.2, z:.2, ry:-.3}, {x:-.75, z:.6, ry:.12}, {x:.75, z:.6, ry:-.12}];
    teams.forEach((team, index) => {
      const spot = ringSpots[index];
      const side = Math.sign(spot.x) || 1;
      let apron = 0;
      for (const id of team.members) {
        if (!seats.some(p => p.id === id)) continue;
        if (status(id) === 'in') homes.set(id, {...spot});
        else homes.set(id, teams.length === 2 ? {x:side * 3.42, z:-2.1 + apron++ * 1.25, ry:-side * -.55}
          : {x:spot.x, z:-3.45, ry:0});
      }
    });
  } else {
    const n = seats.length;
    if (n === 2) { seats.forEach((p, i) => homes.set(p.id, i ? {x:1.5, z:.25, ry:-.3} : {x:-1.5, z:.25, ry:.3})); }
    else if (n <= 4) {
      sc = .86;
      const xs = n === 3 ? [-2.1, 0, 2.1] : [-2.4, -.8, .8, 2.4];
      const zs = n === 3 ? [.2, .7, .2] : [.1, .6, .6, .1];
      seats.forEach((p, i) => homes.set(p.id, {x:xs[i], z:zs[i], ry:-xs[i] * .12}));
    } else {
      mode = 'tag'; sc = .72;
      const front = Math.ceil(n / 2);
      seats.forEach((p, i) => {
        const row = i < front ? 0 : 1;
        const k = row ? i - front : i;
        const count = row ? n - front : front;
        const x = (k - (count - 1) / 2) * (row ? 1.75 : 1.65);
        homes.set(p.id, {x, z:row ? -1.25 : .75, ry:-x * .08});
      });
    }
  }
  return {seats, homes, mode, sc};
}

/** Plain-language lines for the announcer strip (always shown) and the optional speech voice. */
const lines = {
  bell:() => 'Ladies and gentlemen, this is the Main Event!',
  rolloff:(view, event) => `${nameOf(view, event.order[0])} rolls highest and goes first.`,
  attack:(view, event) => event.tier === 'finisher' ? `${nameOf(view, event.attackerId)} goes for the Finisher!`
    : event.tier === 'signature' ? `Here comes the Signature from ${nameOf(view, event.attackerId)}!`
      : `${nameOf(view, event.attackerId)} with the ${wrestler(playerOf(view, event.attackerId)?.wrestlerId)?.moves.find(m => m.id === event.moveId)?.name ?? 'move'}!`,
  knockout:(view, event) => `${nameOf(view, event.playerId)} is out!`,
  tag:(view, event) => `${nameOf(view, event.fromId)} tags in ${nameOf(view, event.toId)}!`,
  finalBell:() => 'That is the Final Bell!',
  winner:(view, event) => event.draw ? 'It is a draw at the top!' : `Your winner… ${event.winnerIds.map(id => nameOf(view, id)).join(' and ')}!`,
};

/**
 * One update's stage: every wrestler at their spot as it stood before the update, then the stored events acted
 * out in order. `before` is the TV's own snapshot from the previous update (hp, momentum, status by player id);
 * without one (a reload or a reconnect) the stage is just the settled picture, with nothing replayed.
 */
export function buildStage(view, before, events) {
  // A fresh bout resets both finalists. Gauntlet health is assigned only after the draw.
  // In both cases the previous broadcast belongs to a different starting lineup.
  const reset = (view.matchType === 'tournament' && view.phase === 'rolloff') ||
    (view.matchType === 'gauntlet' && events.some(event => event.type === 'opening-bell'));
  const previous = reset ? null : before;
  const {seats, homes, mode, sc} = layout(view, previous);
  const B = TT.createStage(mode, {sc, plates:null, title:view.mode === 'tag' ? 'Tag Team' : typeLabel(view)});
  const index = new Map();
  // A Gauntlet entrant appears on their entrance; a Battle Royal or Gauntlet wrestler who went over the top rope is gone.
  const entering = new Set((before ? events : []).filter(event => event.type === 'entrance').map(event => event.playerId));
  for (const p of seats) {
    const home = homes.get(p.id);
    const was = previous?.get(p.id) ?? p;
    const base = {...home};
    if (was.status === 'out') Object.assign(base, {z:home.z - B.H / 2, cy:.04, spinX:-Math.PI / 2, ko:1});
    if (was.status === 'withdrawn' || was.status === 'out' && brawl(view)) base.show = 0;
    if (view.matchType === 'gauntlet' && (was.status === 'waiting' || p.status === 'waiting' || entering.has(p.id))) base.show = 0;
    const i = B.wrestler(p.wrestlerId, p.rarity ?? 'standard', {base, hp0:p.maxHp || 100, team:p.team});
    B.hpSet(i, 0, was.hp ?? p.hp);
    B.mom(i, 0, was.momentum ?? p.momentum);
    if (view.mode === 'tag') B.legal(0, i, was.status === 'in');
    index.set(p.id, i);
  }
  const order = (view.order?.length ? view.order : seats.map(p => p.id)).filter(id => index.has(id)).map(id => index.get(id));
  let t = .25;
  const pipsEnd = [];
  const say = (t0, text, length = 2.2) => B.announce(t0, t0 + length, text);
  const list = before ? events : [];
  for (let n = 0; n < list.length; n++) {
    const event = list[n];
    if (event.type === 'rolloff') {
      const rolls = event.order.filter(id => index.has(id)).map((id, k) => ({card:index.get(id), value:event.rolls[id], settle:t + .9 + k * .35}));
      B.roll(t, t + 3.6, rolls);
      say(t + 2.2, event.purpose === 'entry' ? `${nameOf(view, event.order[0])} rolls highest and goes in first.` : lines.rolloff(view, event), 1.8);
      B.order(t + 3.6, 1e9, event.order.filter(id => index.has(id)).map(id => index.get(id)), event.purpose === 'entry' ? 'Entry order' : 'Turn order');
      t += 3.8;
    } else if (event.type === 'round-order') {
      // Each Battle Royal or Gauntlet round: a quick D100 for the order its locked-in moves play in.
      const ids = event.order.filter(id => index.has(id));
      B.roll(t, t + 1.3, ids.map((id, k) => ({card:index.get(id), value:event.rolls[id], settle:t + .3 + k * .08})));
      B.order(t + 1.3, 1e9, ids.map(id => index.get(id)), `Round ${event.round}`);
      t += 1.4;
    } else if (event.type === 'entrance') {
      const i = index.get(event.playerId);
      if (i === undefined) continue;
      const home = B.home(i);
      const t0 = Math.max(t, B.last(i));
      B.key(i, t0, {show:1, z:home.z - 3.2, cy:B.H / 2, ry:0}, 'lin', true);
      B.key(i, t0 + 1.1, {z:home.z, ry:home.ry}, 'out');
      B.caption(t, t + 2.3, 'title', `Entrant No. ${event.number}`, `${nameOf(view, event.playerId)} · ${wrestlerName(playerOf(view, event.playerId)?.wrestlerId)}`);
      say(t + .2, `Entrant number ${event.number}… ${nameOf(view, event.playerId)}!`, 2);
      if (event.number > 2) B.bell(t, 1);
      t += 2.4;
    } else if (event.type === 'crowd') {
      // The crowd's favourite gets its pop before the round's moves.
      const i = index.get(event.playerId);
      if (i === undefined) continue;
      B.caption(t, t + 1.3, 'info', `The crowd is behind ${shortName(nameOf(view, event.playerId))}!`, `${event.cheers} cheer${event.cheers === 1 ? '' : 's'}${moveMatch(view) ? '' : ' · +1 momentum'}`);
      say(t + .1, `The crowd is behind ${nameOf(view, event.playerId)}!`, 1.4);
      B.mom(i, t + .6, event.momentum);
      t += 1.3;
    } else if (event.type === 'recover') {
      const i = index.get(event.playerId);
      if (i !== undefined) B.hpSet(i, t, event.hp);
    } else if (event.type === 'missed') {
      B.caption(t, t + .8, 'info', `${shortName(nameOf(view, event.playerId))} is already over the rope`, 'Their move is lost');
      t += .5;
    } else if (event.type === 'bracket') {
      B.caption(t, t + 2.2, 'title', 'The bracket is drawn', `${event.rounds[0].bouts.length} first-round bouts · winners go through`);
      t += 2.4;
    } else if (event.type === 'bout-winner') {
      const i = index.get(event.winnerId);
      B.bell(t, 3);
      B.big(t + .2, 2, event.reason === 'walkover' ? 'WALKOVER' : event.final ? 'CHAMPION' : 'THROUGH!', 'win');
      say(t + .2, `${nameOf(view, event.winnerId)} ${event.final ? 'wins the Tournament!' : 'goes through!'}`, 2.2);
      if (event.calls) B.caption(t + .4, t + 2.8, 'info', `${event.calledRight.length} of ${event.calls} ringside calls were right`, '');
      if (i !== undefined && !reducedMotion() && !event.final) t = TT.celebrate(B, i, t + .2);
      else t += 2.6;
    } else if (event.type === 'opening-bell') {
      B.bell(t, 3);
      const sub = view.matchType === 'battle-royal' ? 'everyone at once · over the top rope' : view.matchType === 'gauntlet' ? `two start · a new entrant every ${view.gauntlet?.every ?? 2} rounds`
        : view.mode === 'tag' ? 'teams take turns' : 'last one standing';
      B.caption(t, t + 2.2, 'title', view.mode === 'tag' ? 'Tag Team Main Event' : view.matchType === 'tournament' ? boutOf(view)?.roundName ?? 'Tournament' : typeLabel(view), `${seats.length} wrestlers · ${sub}`);
      say(t + .2, lines.bell(), 2.1);
      if ((view.house?.extras ?? []).includes('entrance-flourishes')) {
        for (const i of order) { B.key(i, t + .3, {ry:B.now(i).ry + Math.PI * 2, cy:B.now(i).cy + .25}, 'out'); B.key(i, t + .9, {cy:B.H / 2}, 'in', true); }
      }
      B.order(t, 1e9, order, 'Turn order');
      t += 2.4;
    } else if (event.type === 'incoming') {
      const a = index.get(event.attackerId);
      const b = index.get(event.targetId);
      if (a === undefined || b === undefined) continue;
      B.turn(t, a, view.turnNumber);
      B.caption(t, t + 1.2, 'info', `${shortName(nameOf(view, event.attackerId))} is coming!`, `${nameOf(view, event.targetId)} can brace or counter`);
      B.key(a, t + .5, {lean:.18 * B.dirTo(a, b)}, 'out');
      B.key(a, t + .9, {lean:0}, 'in');
      t += 1;
    } else if (event.type === 'attack') {
      const a = index.get(event.attackerId);
      const b = index.get(event.targetId);
      if (a === undefined || b === undefined) continue;
      const attacker = playerOf(view, event.attackerId);
      const move = wrestler(attacker.wrestlerId)?.moves.find(m => m.id === event.moveId);
      if (!move) continue;
      if (event.brawl) B.turn(t, a, event.round);
      const legacyMove = TT.WRESTLERS[attacker.wrestlerId].moves.find(m => m.id === event.moveId);
      if (!legacyMove) continue;
      const moveObj = moveMatch(view) ? {...legacyMove, name:event.moveName ?? legacyMove.name, anim:event.anim ?? legacyMove.anim,
        tier:event.tier ?? legacyMove.tier, cls:event.cls ?? legacyMove.cls} : legacyMove;
      const reversed = event.result === 'reversed';
      const hitId = reversed ? event.attackerId : event.targetId;
      // A whole brawl resolves in one update. A later hit may eliminate this same target.
      const ko = list[n + 1]?.type === 'knockout' && list[n + 1].playerId === hitId;
      const braced = event.reaction?.kind === 'brace' && event.reaction.applied;
      if (moveMatch(view) && event.result === 'blocked') {
        const end = t + 1.2;
        B.caption(t, end, 'info', 'Blocked!', `${nameOf(view, event.targetId)} blocks ${moveObj.name}`);
        say(t, 'Blocked!', 1);
        B.hpSet(a, end, event.attackerHp);
        B.hpSet(b, end, event.targetHp);
        for (const [id, value] of Object.entries(event.momentum ?? {})) if (index.has(id)) B.mom(index.get(id), end, value);
        t = end + .3;
        continue;
      }
      say(t, moveMatch(view) ? `${nameOf(view, event.attackerId)}: ${moveObj.name}!` : lines.attack(view, event), 1.8);
      const resultText = reversed ? `Reversed! ${nameOf(view, event.targetId)} counters · ${nameOf(view, event.attackerId)} −${healthText(view, event.reversalDamage ?? 0)}`
        : ko ? `${nameOf(view, event.targetId)} is down!`
          : `Hits! ${nameOf(view, event.targetId)} −${healthText(view, event.damage)}${braced ? ' (braced)' : event.reaction?.kind === 'counter' && event.reaction.applied ? ' (wrong counter)' : ''}`;
      // A Battle Royal or Gauntlet move is named by its round (the turn number would count rounds plus one).
      const kicker = event.brawl ? [`Round ${event.round}`, wrestlerName(attacker.wrestlerId), TIER_LABEL[moveObj.tier ?? move.tier], CLASS_LABEL[moveObj.cls ?? move.cls]].join(' · ') : undefined;
      const end = TT.perform(B, a, b, t, {moveObj, turn:event.brawl ? null : view.turnNumber, kicker, ko, dmg:event.damage, braced, reversed,
        reversalDamage:event.reversalDamage, result:resultText, authoritativeMomentum:moveMatch(view),
        lead:`${nameOf(view, event.attackerId)} → ${nameOf(view, event.targetId)}`});
      B.hpSet(a, end, event.attackerHp);
      B.hpSet(b, end, event.targetHp);
      for (const [id, value] of Object.entries(event.momentum ?? {})) if (index.has(id)) B.mom(index.get(id), end, value);
      pipsEnd.push(end);
      t = end + .3;
    } else if (event.type === 'knockout') {
      const i = index.get(event.playerId);
      if (i === undefined) continue;
      if (moveMatch(view) && event.how === 'pin') {
        const seconds = .8;
        for (let count = 1; count <= 3; count += 1) {
          const start = t + (count - 1) * seconds;
          B.caption(start, start + seconds, 'info', String(count), count === 3 ? `${shortName(nameOf(view, event.playerId))} is pinned!` : 'Pin count');
          say(start, ['One!', 'Two!', 'Three!'][count - 1], seconds);
        }
        B.hpSet(i, t + 2 * seconds, 0);
        t += 3 * seconds;
        continue;
      }
      const toss = event.how === 'over-the-top';
      B.big(Math.max(.1, t - .8), 1.3, toss ? 'OVER THE TOP!' : view.mode === 'tag' ? 'OUT!' : 'KNOCKOUT!', 'ko');
      say(t - .4, toss ? `${nameOf(view, event.playerId)} goes over the top rope!` : lines.knockout(view, event), 1.6);
      B.hpSet(i, t - .4, 0);
      if (toss) {
        // Up, over the back rope and out of sight.
        const home = B.home(i);
        const t0 = Math.max(t, B.last(i));
        B.key(i, t0 + .05, {show:1, cy:B.H * .9, z:home.z - .6, spinX:-.4, spinZ:0, ko:0}, 'out', true);
        B.key(i, t0 + .55, {cy:B.H * 1.3, z:home.z - 3.4, spinX:-1.4}, 'out');
        B.key(i, t0 + .95, {cy:.2, z:home.z - 5, show:0}, 'in', true);
        t = t0 + .6;
      } else t += .6;
    } else if (event.type === 'tag') {
      const out = index.get(event.fromId);
      const inn = index.get(event.toId);
      if (out === undefined || inn === undefined) continue;
      B.turn(t, out, view.turnNumber);
      const r = TT.tag(B, out, inn, t);
      B.caption(t - .2, r.end + .3, 'tag', 'Tag!', `${nameOf(view, event.fromId)} tags in ${nameOf(view, event.toId)}${moveMatch(view) ? '' : ' (+1 momentum)'}`);
      say(r.impact, lines.tag(view, event), 1.8);
      B.mom(inn, r.impact + .6, event.momentum);
      t = r.end + .3;
    } else if (event.type === 'climb-in') {
      const i = index.get(event.playerId);
      if (i === undefined) continue;
      B.legal(t, i, true);
      B.caption(t, t + 1.4, 'info', `${shortName(nameOf(view, event.playerId))} climbs in`, 'The next partner takes over');
      t += 1.2;
    } else if (event.type === 'apron-recovery') {
      const i = index.get(event.playerId);
      if (i !== undefined) B.hpSet(i, t, event.hp);
    } else if (event.type === 'withdrawn') {
      const i = index.get(event.playerId);
      if (i !== undefined) B.key(i, Math.max(t, B.last(i)) + .3, {show:0}, 'lin', true);
      B.caption(t, t + 1.4, 'info', `${shortName(nameOf(view, event.playerId))} has left the match`, '');
      t += .6;
    } else if (event.type === 'final-bell') {
      B.bell(t, 5);
      B.big(t, 1.6, 'FINAL BELL', 'fin');
      say(t, lines.finalBell(), 1.6);
      t += 1.8;
    } else if (event.type === 'winner') {
      const winners = event.winnerIds.filter(id => index.has(id));
      B.bell(t, 3);
      B.big(t + .2, 2.6, event.draw ? 'DRAW!' : 'WINNER', 'win');
      say(t + .2, lines.winner(view, event), 2.4);
      if (winners.length === 1 && !reducedMotion()) t = TT.celebrate(B, index.get(winners[0]), t + .2);
      else t += 2.6;
    } else if (event.type === 'next-turn') {
      const i = index.get(event.playerId);
      if (i !== undefined) B.turn(t, i, event.turnNumber);
    }
  }
  // Settled values at the end, whatever happened in between (and the whole picture after a reconnect).
  const settle = Math.max(t, B.S.duration, ...pipsEnd);
  for (const p of seats) {
    const i = index.get(p.id);
    B.hpSet(i, settle, p.hp);
    B.mom(i, settle, p.momentum);
  }
  if (view.activeId && index.has(view.activeId)) B.turn(settle, index.get(view.activeId), view.turnNumber);
  B.end(settle + .1);
  const S = B.finish();
  S.seatIds = seats.map(p => p.id);
  S.index = index;
  return S;
}

function snapshotOf(view) {
  return new Map(view.players.map(p => [p.id, {hp:p.hp, momentum:p.momentum, status:p.status}]));
}

function fitStage() {
  const el = ring.el;
  if (!el?.isConnected) return;
  const slot = el.parentElement;
  const box = slot.getBoundingClientRect();
  // Fit the ring into the height left on screen once the status line and any button are placed, so a TV never scrolls.
  // The plates sit over the ring's apron (a lower third), so they take no height of their own.
  let below = 0;
  for (let node = slot.nextElementSibling; node; node = node.nextElementSibling) below += node.getBoundingClientRect().height + 12;
  const panel = slot.closest('.game-panel');
  const padding = panel ? parseFloat(getComputedStyle(panel).paddingBottom) || 0 : 0;
  const room = innerHeight - (box.top + scrollY) - below - padding - 24;
  const scale = Math.max(.1, Math.min(box.width / 1280, Math.max(room, 150) / 720));
  el.style.setProperty('--me-scale', scale.toFixed(4));
  // The move caption sits just above the plates (a lower third over the apron), in the ring's own 1280×720 units.
  const plates = ring.plates?.getBoundingClientRect().height ?? 0;
  el.style.setProperty('--me-plates-stage', ((plates + 14) / scale).toFixed(1) + 'px');
  el.parentElement.style.setProperty('--me-height', (720 * scale).toFixed(1) + 'px');
}

const plateKey = view => `${view.ruleset ?? 'legacy'}|` + stageSeats(view).map(p => p.id + p.wrestlerId + Boolean(p.computer)).join(',');

function buildPlates(view) {
  const seats = stageSeats(view);
  ring.plates.innerHTML = seats.map(p => `<div class="me-plate" data-me-plate="${esc(p.id)}" style="--plate:${esc(wrestler(p.wrestlerId).colours[0])}">
    ${portrait(p.wrestlerId, 'is-mini')}<div class="me-plate-body"><span class="me-plate-name"><b>${esc(p.stable ? p.name.replace(/ Stable$/, '') : p.name)}</b>${p.computer ? computerBadge : ''}</span><small>${esc(shortName(wrestlerName(p.wrestlerId)))}</small>
    <span class="me-hp"><i></i><b></b></span><span class="me-pips">${'<i></i>'.repeat(pipCap(view))}</span></div></div>`).join('');
  ring.plateRows = new Map([...ring.plates.querySelectorAll('[data-me-plate]')].map(node => [node.dataset.mePlate,
    {node, fill:node.querySelector('.me-hp i'), num:node.querySelector('.me-hp b'), pips:[...node.querySelectorAll('.me-pips i')], last:''}]));
  ring.platesFor = plateKey(view);
}

function updatePlates(S, T, view) {
  for (const [id, row] of ring.plateRows) {
    const i = S.index?.get(id);
    const p = playerOf(view, id);
    if (i === undefined || !p) continue;
    const card = S.cards[i];
    const hp = Math.round(TT.hpAt(S, i, T, reducedMotion()));
    const mom = TT.momAt(S, i, T);
    const turn = S.turns.filter(item => item.t <= T).pop();
    const key = [hp, mom, turn?.card === i, p.status, p.away].join('|');
    if (key === row.last) continue;
    row.last = key;
    row.fill.style.width = `${Math.max(0, Math.min(100, hp / (card.hp0 || 1) * 100))}%`;
    row.num.textContent = healthText(view, hp);
    row.node.querySelector('.me-pips').setAttribute('aria-label', `${pipLabel(view)} ${mom} of ${pipCap(view)}`);
    row.pips.forEach((pip, n) => pip.classList.toggle('on', n < mom));
    row.node.classList.toggle('is-turn', turn?.card === i && view.phase !== 'finished');
    row.node.classList.toggle('is-low', lowHealth(view, hp));
    row.node.classList.toggle('is-out', p.status === 'out' && hp === 0);
    row.node.classList.toggle('is-apron', p.status === 'apron');
    row.node.classList.toggle('is-waiting', p.status === 'waiting' && view.matchType === 'gauntlet');
    row.node.classList.toggle('is-away', Boolean(p.away));
    row.node.classList.toggle('is-full', mom >= pipCap(view));
  }
}

let audioOn = false;
function sound(S, T, from) {
  const view = lastState?.mainEvent;
  const announcer = voicesOn && view?.announcer;
  if (!view || (!announcer && !view.bell)) return;
  if (!audioOn) { audioOn = true; try { TT.audio.setEnabled(true); } catch { /* no audio on this device */ } }
  for (const b of S.bell) if (view.bell && b.t > from && b.t <= T) TT.audio.ring?.(b.rings);
  for (const a of S.announce) if (announcer && a.t0 > from && a.t0 <= T) TT.audio.say?.(a.text);
}

function paint(T) {
  const item = ring.current;
  if (!item || !ring.renderer) return;
  TT.updateOverlay(item.S, T, reducedMotion());
  ring.renderer.draw(T);
  updatePlates(item.S, T, item.view);
  sound(item.S, T, ring.audioLast);
  ring.audioLast = T;
}

function startItem(item) {
  ring.current = item;
  // Change the lower third with the visible bout, even when the next bout is queued.
  if (ring.platesFor !== plateKey(item.view)) buildPlates(item.view);
  ring.audioLast = -1;
  TT.buildOverlay(ring.overlay, item.S);
  ring.renderer.setStage(item.S);
  item.started = performance.now();
  const reduce = reducedMotion();
  // A still for reduced motion and for a settled picture; otherwise act the stage out once, fitted to the show beat.
  if (reduce || !item.animate) { paint(item.S.duration); ring.current.done = true; return; }
  const beat = Math.max(0, (item.view.showUntil ?? 0) - (item.view.stepAt ?? 0)) / 1000;
  item.rate = beat > .5 ? Math.min(2.4, Math.max(1, item.S.duration / beat)) : 1;
  loop();
}

function loop() {
  cancelAnimationFrame(ring.raf);
  const step = now => {
    const item = ring.current;
    if (!item || !ring.el?.isConnected) return;
    const T = (now - item.started) / 1000 * (item.rate ?? 1);
    if (T >= item.S.duration) {
      paint(item.S.duration);
      item.done = true;
      const next = ring.queue.shift();
      if (next) startItem(next);
      return;
    }
    paint(T);
    ring.raf = requestAnimationFrame(step);
  };
  ring.raf = requestAnimationFrame(step);
}

function enqueue(item) {
  if (!ring.current || ring.current.done) { startItem(item); return; }
  // One update may wait for the running one; anything more and the running one jumps to its end.
  if (ring.queue.length >= 1) {
    ring.queue.push(item);
    const skip = ring.queue.shift();
    paint(ring.current.S.duration);
    ring.current.done = true;
    startItem(skip);
    return;
  }
  ring.queue.push(item);
}

async function mountRenderer(host) {
  if (ring.renderer || ring.mounting) return;
  ring.mounting = true;
  const gl = ring.el.querySelector('canvas.me-gl');
  const flat = ring.el.querySelector('canvas.me-flat');
  const first = ring.pendingStage;
  const el = ring.el;
  const useFlat = why => {
    if (ring.el !== el) return;
    try { ring.renderer?.dispose?.(); } catch { /* already gone */ }
    gl.hidden = true; flat.hidden = false;
    ring.renderer = TT.createFlat(flat, ring.current?.S ?? first, {textures:ring.textures, reduced:reducedMotion()});
    ring.mode = 'flat';
    ring.el.dataset.renderer = 'flat';
    if (why) ring.el.dataset.fallback = why;
  };
  let wantGl = !globalThis.__mainEventForceFlat;
  try { wantGl &&= Boolean(makeCanvas(1, 1).getContext('webgl2') || makeCanvas(1, 1).getContext('webgl')); } catch { wantGl = false; }
  if (wantGl && !reducedMotion()) {
    try {
      const module = await import('./main-event-ring.js');
      if (ring.el !== el) return;
      ring.renderer = module.createRing(gl, first, {textures:ring.textures, reduced:false, quality:host.lowPower ? 'low' : 'normal',
        onLost:() => useFlat('WebGL context lost')});
      gl.hidden = false; flat.hidden = true;
      ring.mode = '3d';
      ring.el.dataset.renderer = '3d';
      ring.info = () => ring.renderer?.info?.();
    } catch (error) {
      useFlat(String(error?.message ?? error));
    }
  } else useFlat(reducedMotion() ? 'reduced motion' : 'no WebGL');
  ring.mounting = false;
}

function ensureStageEl() {
  if (ring.el) return ring.el;
  const el = document.createElement('div');
  el.className = 'me-stage';
  el.innerHTML = `<div class="me-stage-inner"><canvas class="me-gl" width="1280" height="720" hidden></canvas>
    <canvas class="me-flat" width="1280" height="720" hidden></canvas><div class="tt-overlay" data-me-overlay></div></div><div class="me-plates" data-me-plates></div>`;
  ring.el = el;
  ring.overlay = el.querySelector('[data-me-overlay]');
  ring.plates = el.querySelector('[data-me-plates]');
  addEventListener('resize', fitStage);
  return el;
}

/** Stop the ring and free WebGL (a new game, the lobby, or leaving the room). */
export function disposeMainEvent() {
  cancelAnimationFrame(ring.raf);
  removeEventListener('resize', fitStage);
  ring.ready = null;
  ring.textures = {};
  try { ring.renderer?.dispose?.(); } catch { /* already gone */ }
  ring.el?.remove();
  Object.assign(ring, {el:null, renderer:null, mode:null, texturesFor:'', platesFor:'', overlay:null, plates:null, plateRows:new Map(), queue:[], current:null,
    gameId:null, seenTurn:null, snapshot:null, info:null, pendingStage:null, mounting:false});
  if (voicesOn && globalThis.speechSynthesis) try { speechSynthesis.cancel(); } catch { /* nothing to stop */ }
}

let resultsTimerFor = null;
/** After each render: mount the TV's ring, act out a new update once, keep the house, and run the phone's clock. */
export function mainEventAfterRender(app, s, {host = false, offset = 0} = {}) {
  tickClocks();
  const view = s?.mainEvent;
  if (!view) { if (ring.el) disposeMainEvent(); return; }
  // Phones and the TV re-render once the last show beat is over, for the results screen (once per match).
  const finishAt = view.showUntil - (Date.now() + offset);
  if (view.phase === 'finished' && finishAt > 0 && resultsTimerFor !== view.gameId) {
    resultsTimerFor = view.gameId;
    setTimeout(() => lastCtx?.rerender?.(), finishAt + 60);
  }
  if (!host) return;
  if (view.phase === 'finished' && view.unlocks) saveMatch(view.unlocks, view.gameId);
  const slot = app.querySelector('[data-me-stage-slot]');
  if (ring.gameId && ring.gameId !== view.gameId) disposeMainEvent();
  if (!slot) return;
  ring.gameId = view.gameId;
  const el = ensureStageEl();
  if (el.parentElement !== slot) slot.append(el);
  fitStage();
  const fresh = ring.seenTurn !== view.turnId;
  if (!fresh) return;
  const before = ring.snapshot;
  ring.seenTurn = view.turnId;
  // Plain markers for tests and support: the step this TV has drawn.
  el.dataset.meTurn = view.turnId;
  el.dataset.mePhase = view.phase;
  ring.snapshot = snapshotOf(view);
  const now = Date.now() + offset;
  const run = async () => {
    // Multiple turns can arrive while the Fire TV is loading the first faces.
    // Complete one mount, then enqueue each incoming turn once, in server order.
    if (!ring.ready) ring.ready = prepareTextures(view, el);
    await ring.ready;
    if (ring.el !== el) return;
    const S = buildStage(view, before, view.lastTurn?.events ?? []);
    ring.pendingStage = S;
    if (!ring.renderer && !ring.mounting) ring.ready = mountRenderer({lowPower:/AFT|Silk|Fire TV/i.test(navigator.userAgent ?? '')});
    await ring.ready;
    if (ring.el !== el || !ring.renderer) return;
    // A reconnect, or an update whose show beat is already over, draws the settled picture only.
    enqueue({S, view, animate:Boolean(before) && (view.showUntil ?? 0) > now});
  };
  run().catch(error => { console.warn('Main Event ring:', error); });
}

/** The TV's measurements for the record (draw calls, texture megabytes). Read by scripts/main-event-browser.mjs. */
export function mainEventStats() {
  return {renderer:ring.mode, ...(ring.el?.dataset.fallback && {fallback:ring.el.dataset.fallback}), ...(ring.info?.() ?? {})};
}

// The phone and TV clocks tick once a second without a full render.
let clockTimer;
function tickClocks() {
  clearInterval(clockTimer);
  const nodes = () => [...document.querySelectorAll('[data-me-deadline]')];
  if (!nodes().length) return;
  clockTimer = setInterval(() => {
    const list = nodes();
    if (!list.length) { clearInterval(clockTimer); return; }
    for (const node of list) {
      const left = Math.max(0, Math.ceil((Number(node.dataset.meDeadline) - (Date.now() + Number(node.dataset.meOffset || 0))) / 1000));
      node.textContent = left + 's';
    }
  }, 500);
}

// ---------- The lobby: the TV sends its house collection before a match ----------

let houseSent = '';
/** Called on the TV in the lobby when Main Event is the chosen format. Sends the stored collection once a lobby. */
export function mainEventLobby(s, send) {
  if (!s || s.mode !== 'slamdeck' || s.slamFormat !== 'main-event' || s.phase !== 'lobby') return;
  const key = [s.code, s.game, s.lobbyVersion ?? 0].join('|');
  if (houseSent === key) return;
  houseSent = key;
  const house = loadHouse();
  send('/main-event-house', {house:house ? {v:1, matches:house.matches, unlocked:house.unlocked, rares:house.rares, extras:house.extras} : null})
    .catch(() => { houseSent = ''; });
}

/** For the TV's lobby panel: what the house has so far (from this TV's own storage). */
export function houseSummary() {
  const house = loadHouse();
  const matches = house?.matches ?? 0;
  const next = nextStep(matches);
  const step = [...UNLOCK_TRACK].reverse().find(item => item.matches <= matches) ?? UNLOCK_TRACK[0];
  return {matches, showstoppers:Math.min(step.showstoppers, SHOWSTOPPERS.length), hallOfFame:step.hallOfFame ?? 0, next, trophies:house?.rares?.length ?? 0};
}
