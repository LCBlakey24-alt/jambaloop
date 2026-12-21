// Relic Riot's own TV and phone screens: the pick phase, the arena for 2–12 characters, big-icon cards,
// one-tap targets and the result. Everything shown comes from the server's whitelist view (relic-riot-game.js).
import {replayButtons} from './game-night.js';
import {animateRelicActions} from './relic-action-motion.js';

// Big groups (19 December 2026): a crew shares one character; this phone's seat is its crew's seat.
const seatIdOf = (state, table) => table?.crew?.seatId ?? state.player?.id;
const crewMembers = (player, escape, tag = 'small') => player?.members?.length ? `<${tag} class="rr-crew" title="${escape(player.members.join(', '))}">${escape(player.members.join(' · '))}</${tag}>` : '';
function crewStrip(table, escape) {
  const crew = table.crew;
  if (!crew) return '';
  const now = crew.active ? crew.isCaller ? 'Your turn to play for the crew' : `${crew.callerName} is playing for the crew`
    : crew.members.length < 2 ? '' : crew.isCaller ? 'You play next for the crew' : `${crew.callerName} plays next for the crew`;
  return `<p class="rr-crew-line" data-crew="${escape(crew.seatId)}"><b>${escape(crew.name)}</b> · ${escape(crew.members.map(member => member.name).join(', '))}${now ? `<small>${escape(now)}</small>` : ''}</p>`;
}

const sideName = side => side === 'heroes' ? 'Heroes' : 'Monsters';
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const ordinal = rank => rank + (rank % 100 >= 11 && rank % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][rank % 10] ?? 'th');
const known = new Set(['lantern', 'brass', 'cloud', 'spore', 'wizard', 'kite', 'troll', 'slime', 'goblin', 'moth', 'golem', 'ghost']);
// Every character has a Moonmoss portrait. The original four also have separate casting poses.
// Card prints are selected independently, so newer moves keep their accurate icon and text.
export const paintedHeroes = new Set(known);
export const castingHeroes = new Set(['lantern', 'brass', 'cloud', 'spore']);
const movePrints = Object.freeze({rattle:'rattle', jab:'jab', ward:'ward', mend:'mend', idea:'idea',
  lunge:'lantern', hammer:'brass', cushion:'cloud', pounce:'spore'});
/** The Moonmoss print for a card, by its public key, or undefined when that card has not been drawn yet. */
export const movePrint = card => typeof card?.key === 'string' && Object.hasOwn(movePrints, card.key) ? movePrints[card.key] : undefined;
// A public rules reference; it never receives the hand, targets or pending selections.
const guideButton = (key, escape) => `<button type="button" class="rr-guide-open" data-action="relic-guide" data-relic-entry="${escape(key ?? '')}" aria-haspopup="dialog">Field guide</button>`;
const colourOf = hero => /^#[0-9a-f]{6}$/i.test(hero?.colour ?? '') ? hero.colour : '#eecb85';
function portrait(hero, escape, size = 64, casting = false) {
  if (!hero || !known.has(hero.id)) return `<span class="rr-portrait rr-unknown" aria-hidden="true" style="--rr-size:${size}px">?</span>`;
  const attributes = `class="rr-portrait${paintedHeroes.has(hero.id) ? ' rr-painted' : ''}" alt="${escape(hero.name)}" width="${size}" height="${size}" style="--rr-size:${size}px;--rr-colour:${colourOf(hero)}"`;
  if (!paintedHeroes.has(hero.id)) return `<img ${attributes} src="/card-table/${hero.id}.svg">`;
  casting = casting && castingHeroes.has(hero.id);
  const path = '/card-table/' + (casting ? `hero-poses/${hero.id}-cast` : hero.id);
  return `<img ${attributes} src="${path}-small.webp" srcset="${path}-small.webp 144w, ${path}.webp ${casting ? 304 : 384}w" sizes="${size}px">`;
}
const printArt = (key, escape) => `<span class="rr-card-print" aria-hidden="true"><img src="/card-table/relic-moves/${escape(key)}-small.webp" srcset="/card-table/relic-moves/${escape(key)}-small.webp 256w, /card-table/relic-moves/${escape(key)}.webp ${paintedHeroes.has(key) ? 640 : 528}w" sizes="(max-width:600px) 72vw, 26vh" alt="" width="320" height="240" draggable="false"></span>`;

/** The five icons, with numbers. A card with none of them shows a star: read its one line. */
export function iconChips(card) {
  const icons = card?.icons ?? {};
  const chip = (kind, glyph, amount, label) => `<span class="rr-icon rr-icon-${kind}" role="img" aria-label="${label}"><i aria-hidden="true">${glyph}</i>${amount ? `<b>${amount}</b>` : ''}</span>`;
  const chips = [icons.hit && chip('hit', '⚔', icons.hit, `Hit ${icons.hit}`), icons.sides && chip('hit', '⚔⚔', icons.sides, `Hit each side ${icons.sides}`),
    icons.shield && chip('shield', '◇', icons.shield, `Shield ${icons.shield}`), icons.heal && chip('heal', '♥', icons.heal, `Heal ${icons.heal}`),
    icons.draw && chip('draw', '▤', icons.draw, `Draw ${icons.draw}`), icons.again && chip('again', '↻', 0, 'Go again')].filter(Boolean);
  return chips.join('') || chip('power', '✦', 0, 'Special card');
}
// Moonmoss enamel tokens sit beside the numerical icons. The seven shared moves have a
// fixed symbol each. A named power carries the portrait of its caster, never the next player.
const enamel = {
  rattle:['#ffae72', '<path d="M24 3 31 17 45 24 31 31 24 45 17 31 3 24 17 17Z" fill="#ffbb5c"/><path d="M24 4V24H5L17 17ZM24 44V24H43L31 31Z" fill="#fff0a1" stroke="none"/><path d="M24 14 33 24 24 34 15 24Z" fill="#a44825"/><path d="M24 18 28 24 24 30 20 24Z" fill="#fff7bc" stroke="none"/>'],
  jab:['#ff8c83', '<path d="m7 34 10-8 5 5-8 10z" fill="#ca8353"/><path d="m13 25 19-19 11-1-2 11-18 18z" fill="#fff8da"/><path d="m19 29 23-23-3 9-17 17z" fill="#8dbfdb" stroke="none"/><path d="m10 21 17 17-4 4L6 25z" fill="#ffc463"/><circle cx="8" cy="39" r="4" fill="#ff7862"/>'],
  ward:['#8edcff', '<path d="M24 3 42 11Q41 34 24 44 7 34 6 11Z" fill="#ffe298"/><path d="M24 9 36 15Q36 30 24 37 12 30 12 15Z" fill="#3483bb"/><path d="M24 11V35Q33 29 34 16Z" fill="#8fddff" stroke="none"/><path d="m24 14 3 6 6 2-6 3-3 6-3-6-6-3 6-2Z" fill="#fffbd5" stroke="none"/>'],
  mend:['#94eca3', '<path d="M24 18Q19 7 13 5M23 14Q29 0 41 6 34 17 23 14Z" fill="#99dc5f"/><path d="M24 17C5 5 0 30 15 41Q19 45 24 42 29 45 33 41C48 30 43 5 24 17Z" fill="#ff6d59"/><path d="M12 26Q12 20 17 21" stroke="#fff4bd" stroke-width="4" fill="none"/>'],
  idea:['#ffdc78', '<path d="M18 34C18 28 10 26 10 17A14 14 0 1 1 38 17C38 26 30 28 30 34Z" fill="#ffcf46"/><path d="M16 16Q17 10 23 9" fill="none" stroke="#fffde4" stroke-width="4"/><path d="M24 34V25L19 20M24 25L29 20" fill="none"/><path d="M17 34H31L29 42 24 45 19 42Z" fill="#b6d7d1"/>'],
  bash:['#82e5dd', '<path d="M5 11 22 4 38 11Q37 34 22 43 6 34 5 11Z" fill="#68cbbd"/><path d="M25 6 10 28 23 27 18 43 42 17 30 19 37 6Z" fill="#ffe28f"/>'],
  swipe:['#ff99c9', '<path d="M6 33Q10 13 26 5L10 33ZM12 39Q16 17 37 6L17 39ZM21 43Q25 26 43 16L26 43Z" fill="#ffd1dd" stroke="#702047" stroke-width="1.5"/>'],
};

function medal(card, hero) {
  if (card.power && known.has(hero?.id)) {
    return [colourOf(hero), `<img src="/card-table/${hero.id}-small.webp" alt="" draggable="false">`];
  }
  if (!Object.hasOwn(enamel, card.key)) return ['#eecb85', ''];
  const [colour, symbol] = enamel[card.key];
  return [colour, `<svg viewBox="0 0 48 48" stroke="#29142b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${symbol}</svg>`];
}

// The hand is icon-first. Only the phone's selected card and TV's settled play request a full painting.
function cardFace(card, escape, hero, big = false) {
  const print = big && movePrint(card);
  const [accent, artwork] = medal(card, hero);
  const stamp = !print && artwork ? `<span class="rr-medal" aria-hidden="true">${artwork}</span>` : '';
  return `<span class="rr-card${card.power ? ' rr-card-power' : ''}${big ? ' rr-card-big' : ''}${print ? ' rr-card-printed' : ''}" style="--rr-enamel:${accent}">
    ${print ? printArt(print, escape) : ''}<span class="rr-card-name">${escape(card.label)}</span><span class="rr-card-icons">${iconChips(card)}${stamp}</span>${big ? `<span class="rr-card-text">${escape(card.description)}</span>` : ''}</span>`;
}

function playedFace(table, played, escape) {
  return cardFace(played.card, escape, table.players.find(player => player.id === played.playerId)?.hero, true);
}

function lastPlayed(table) {
  for (let index = (table.log?.length ?? 0) - 1; index >= 0; index--) if (table.log[index].type === 'played') return table.log[index];
}
const message = table => table.latestEvent?.message ?? 'The arena is ready.';
/** What the latest play or storm did to one seat, as short badges. */
function deltas(table, id) {
  const event = table.latestEvent;
  if (!event || !['played', 'storm'].includes(event.type)) return '';
  const parts = [];
  for (const effect of (event.effects ?? []).filter(item => item.playerId === id)) {
    if (effect.guarded) parts.push('<b class="rr-delta rr-delta-block">BLOCKED</b>');
    if (effect.blocked) parts.push(`<b class="rr-delta rr-delta-block">◇ −${effect.blocked}</b>`);
    if (effect.openingPrevented) parts.push(`<b class="rr-delta rr-delta-block">SAFE ${effect.openingPrevented}</b>`);
    if (effect.damage) parts.push(`<b class="rr-delta rr-delta-hit">♥ −${effect.damage}</b>`);
    if (effect.shieldLost) parts.push(`<b class="rr-delta rr-delta-block">◇ −${effect.shieldLost}</b>`);
    if (effect.discarded) parts.push(`<b class="rr-delta rr-delta-hit">▤ −${effect.discarded}</b>`);
    if (effect.healed) parts.push(`<b class="rr-delta rr-delta-good">♥ +${effect.healed}</b>`);
    if (effect.shieldGained) parts.push(`<b class="rr-delta rr-delta-good">◇ +${effect.shieldGained}</b>`);
    if (effect.guardGained) parts.push('<b class="rr-delta rr-delta-good">GUARD UP</b>');
  }
  return parts.join('');
}
/** What the latest play or storm did to the phone's own character, in plain words. Settled results only. */
export function ownImpact(event, id) {
  if (!event || !['played', 'storm'].includes(event.type)) return null;
  const parts = [];
  let kind = '';
  for (const effect of (event.effects ?? []).filter(item => item.playerId === id)) {
    if (effect.guarded) { parts.push('Your guard blocked the whole hit'); kind ||= 'block'; }
    if (effect.blocked) { parts.push(`Your shield blocked ${effect.blocked}`); kind ||= 'block'; }
    if (effect.openingPrevented) { parts.push(`First-lap protection stopped ${effect.openingPrevented}`); kind ||= 'block'; }
    if (effect.damage) { parts.push(`You lost ${effect.damage} health`); kind = 'hit'; }
    if (effect.shieldLost) { parts.push(`You lost ${effect.shieldLost} shield`); kind ||= 'hit'; }
    if (effect.discarded) { parts.push(`You lost ${plural(effect.discarded, 'card')}`); kind ||= 'hit'; }
    if (event.playerId !== id) {
      if (effect.healed) { parts.push(`You healed ${effect.healed}`); kind ||= 'good'; }
      if (effect.shieldGained) { parts.push(`You gained ${effect.shieldGained} shield`); kind ||= 'good'; }
    }
  }
  return parts.length ? {kind, text:parts.join(' · ')} : null;
}
const everyLaps = every => every > 1 ? `every ${every} laps` : 'every lap';
/** When the storm begins, how hard it hits and when it next gets stronger: the table's own numbers. */
const stormLine = table => table.stormDamage
  ? `STORM · ${table.stormDamage} damage to everyone each lap${table.stormRisesRound ? ` · ${table.stormDamage + (table.stormStep ?? 1)} from lap ${table.stormRisesRound}` : ''}`
  : `Storm begins at lap ${table.stormStartsRound}: ${table.stormStep ?? 1} damage, rising${(table.stormStep ?? 1) > 1 ? ` by ${table.stormStep}` : ''} ${everyLaps(table.stormEvery ?? 1)}`;

function seat(table, player, escape) {
  const active = player.id === table.currentPlayerId && table.phase === 'playing';
  const change = deltas(table, player.id);
  const teams = table.battle === 'teams';
  return `<article class="rr-seat${active ? ' is-active' : ''}${player.eliminated ? ' is-out' : ''}${change ? ' is-changed' : ''}${teams ? ' rr-side-' + player.side : ''}" data-seat-id="${escape(player.id)}"${active ? ' aria-current="true"' : ''} style="--rr-colour:${colourOf(player.hero)}">
    ${portrait(player.hero, escape, 72, active && !player.eliminated)}
    <div class="rr-seat-name"><h2 title="${escape(player.name)}">${escape(player.name)}</h2><p>${escape(player.hero?.name ?? '')}</p>${crewMembers(player, escape)}</div>
    <div class="rr-seat-stats"><span class="rr-health" aria-label="${player.health} health">♥ <b>${player.health}</b></span><span class="rr-shield" aria-label="${player.shield} shield">◇ <b>${player.shield}</b></span>${player.guard ? '<span class="rr-guard" aria-label="Will block the next hit">GUARD</span>' : ''}<span class="rr-cards" aria-label="${plural(player.handCount, 'card')}">▤ ${player.handCount}</span></div>
    <div class="rr-health-track" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, player.health / (player.maxHealth || 12) * 100))}%"></i></div>
    <span class="rr-seat-tag">${player.eliminated ? 'Knocked out' : active ? 'PLAYING NOW' : teams ? sideName(player.side) : escape(player.hero?.title ?? '')}</span>
    ${change ? `<span class="rr-deltas">${change}</span>` : ''}
  </article>`;
}

/** The card shown in the TV's caption: the last card played, the storm if it was the latest event, or the deck back. */
function captionCard(table, escape) {
  const event = table.latestEvent;
  if (event?.type === 'storm') return `<span class="rr-card rr-card-big rr-card-storm"><span class="rr-card-name">The storm</span><span class="rr-card-icons"><span class="rr-icon rr-icon-hit" role="img" aria-label="Hits everyone for ${event.damage}"><i aria-hidden="true">⚡</i><b>${event.damage}</b></span></span><span class="rr-card-text">Shield cannot stop it.</span></span>`;
  const played = lastPlayed(table);
  return played ? playedFace(table, played, escape) : '<img class="rr-deck-back" src="/card-table/moonmoss-deck-back.webp" width="120" height="163" alt="The Moonmoss Arena deck">';
}
const tableRule = table => table.openingProtection ? `First lap: no one can lose more than ${table.openingDamageLimit} health on one rival’s turn${table.openingFloor ? ` or drop below ${table.openingFloor}` : ''}.`
  : table.reach ? `Big table: you can hit the ${table.reach} nearest rivals on each side.` : 'Shield ◇ soaks up hits. The storm ignores it.';

/**
 * The fights layout (16 December 2026): the arena takes the centre of the TV, with each seat's plate above its
 * standing figure; the caption below holds the played card, the engine's message and whose turn it is.
 * public/relic-fights.js moves its live arena into the slot. Until it arrives, or if it cannot, the plain plates in
 * the slot show the same numbers.
 */
function tvFightArena(table, escape) {
  const active = table.players.find(player => player.id === table.currentPlayerId);
  const earlier = (table.log ?? []).filter(event => event.id !== table.latestEvent?.id && ['played', 'storm', 'passed', 'ended'].includes(event.type)).slice(-1);
  const teams = table.battle === 'teams';
  const plate = player => {
    const isActive = player.id === table.currentPlayerId && table.phase === 'playing';
    return `<li class="rr-fight-static-plate${isActive ? ' is-active' : ''}${player.eliminated ? ' is-out' : ''}${teams ? ' rr-side-' + player.side : ''}" data-seat-id="${escape(player.id)}" style="--rr-colour:${colourOf(player.hero)}">
      <b>${escape(player.name)}</b><span>${escape(player.hero?.name ?? '')}</span>${crewMembers(player, escape)}<span class="rr-fight-static-stats"><span class="rr-health">♥ <b>${player.health}</b></span> <span class="rr-shield">◇ <b>${player.shield}</b></span> <span>▤ ${player.handCount}</span>${player.guard ? ' <span class="rr-guard">GUARD</span>' : ''}</span>
      <small>${player.eliminated ? 'Knocked out' : isActive ? 'Playing now' : teams ? sideName(player.side) : escape(player.hero?.title ?? '')}</small></li>`;
  };
  return `<div class="rr-fight-tv" data-seat-count="${table.players.length}">
    <div class="rr-fight-slot" data-rr-fight-slot data-tv-legibility="off"><ol class="rr-fight-static" aria-label="The seats">${table.players.map(plate).join('')}</ol></div>
    <footer class="rr-fight-caption">
      <div class="rr-fight-card">${captionCard(table, escape)}</div>
      <div class="rr-fight-words"><p class="rr-story-now rr-fight-story" role="status">${escape(message(table))}</p>${earlier.map(event => `<p class="rr-story-then">${escape(event.message)}</p>`).join('')}<p class="rr-rule">${escape(tableRule(table))}</p></div>
      <div class="rr-fight-turn"><span class="ct-eyebrow">${teams ? 'HEROES v MONSTERS' : 'FREE-FOR-ALL'} · LAP ${table.round}</span>
        <h1>${escape(active?.name ?? 'Next player')}<small>${active?.callerName ? `${escape(active.callerName)} plays ${escape(active?.hero?.name ?? '')}` : `${escape(active?.hero?.name ?? '')} is choosing`} · ${plural(table.playsRemaining ?? 1, 'play')} left</small></h1>
        <p class="rr-storm${table.stormDamage ? ' is-on' : ''}">${escape(stormLine(table))}</p></div>
    </footer>
  </div>`;
}

function tvArena(table, escape) {
  const count = table.players.length, top = Math.ceil(count / 2);
  const active = table.players.find(player => player.id === table.currentPlayerId);
  const played = lastPlayed(table);
  const earlier = (table.log ?? []).filter(event => event.id !== table.latestEvent?.id && ['played', 'storm', 'passed', 'ended'].includes(event.type)).slice(-2);
  const rule = tableRule(table);
  return `<div class="rr-arena" data-seat-count="${count}" style="--rr-cols:${Math.max(top, count - top)}">
    <div class="rr-row">${table.players.slice(0, top).map(player => seat(table, player, escape)).join('')}</div>
    <div class="rr-centre">
      <div class="rr-turn"><span class="ct-eyebrow">${table.battle === 'teams' ? 'HEROES v MONSTERS' : 'FREE-FOR-ALL'} · LAP ${table.round}</span>
        <h1>${escape(active?.name ?? 'Next player')}<small>${active?.callerName ? `${escape(active.callerName)} plays ${escape(active?.hero?.name ?? '')}` : `${escape(active?.hero?.name ?? '')} is choosing`} · ${plural(table.playsRemaining ?? 1, 'play')} left</small></h1>
        <p class="rr-storm${table.stormDamage ? ' is-on' : ''}">${escape(stormLine(table))}</p></div>
      <div class="rr-last-card">${played ? playedFace(table, played, escape) : '<img class="rr-deck-back" src="/card-table/moonmoss-deck-back.webp" width="120" height="163" alt="The Moonmoss Arena deck">'}</div>
      <div class="rr-story"><p class="rr-story-now" role="status">${escape(message(table))}</p>${earlier.map(event => `<p class="rr-story-then">${escape(event.message)}</p>`).join('')}<p class="rr-rule">${escape(rule)}</p></div>
    </div>
    <div class="rr-row">${table.players.slice(top).reverse().map(player => seat(table, player, escape)).join('')}</div>
  </div>`;
}

// A tile shows who has asked for the character. Wishes may clash and the deal settles them, so a tile never locks.
function pickTile(table, item, escape, {phone, pending, mine}) {
  const wanters = (item.wantedBy ?? []).map(id => table.players.find(player => player.id === id)).filter(Boolean);
  const own = Boolean(mine) && table.pickedId === item.id;
  const others = wanters.filter(player => player.id !== mine).map(player => player.name);
  const last = phone && table.lastCharacterId === item.id;
  const label = own ? (others.length ? `YOU + ${others.join(', ')}` : 'YOUR PICK') : others.join(' + ') || (last ? 'LAST TIME' : '');
  const clash = wanters.length > 1;
  const classes = `rr-pick${own ? ' is-mine' : ''}${wanters.length ? ' is-taken' : ''}${clash ? ' is-clash' : ''}${last ? ' is-last' : ''}`;
  const body = `${portrait(item, escape, phone ? 44 : 84)}<span class="rr-pick-copy"><strong>${escape(item.name)}</strong><small>${escape(item.title)} · ${escape(item.style)}</small></span>
    <span class="rr-pick-owner">${escape(label)}</span>`;
  return phone ? `<button type="button" class="${classes}" data-action="table-pick" data-character-id="${escape(item.id)}" style="--rr-colour:${colourOf(item)}" aria-pressed="${own}"${pending ? ' disabled' : ''}>${body}</button>`
    : `<article class="${classes}" style="--rr-colour:${colourOf(item)}">${body}</article>`;
}

function pickView(state, {host, escape, pending}) {
  const table = state.cardTable, mine = seatIdOf(state, table);
  const chosen = table.players.filter(player => player.ready).length;
  const waiting = table.players.filter(player => !player.ready);
  const teams = table.battle === 'teams';
  const half = Math.ceil(table.players.length / 2);
  const sideOf = id => table.characters.find(item => item.id === id)?.side;
  const group = side => {
    const asked = table.players.filter(player => sideOf(player.wantId) === side).length;
    return `<section class="rr-pick-side rr-side-${side}"><h2>${sideName(side)}${teams ? ` <small>${asked} asked · ${half} places</small>` : ''}</h2>
      <div class="rr-pick-grid">${table.characters.filter(item => item.side === side).map(item => pickTile(table, item, escape, {phone:!host, pending, mine})).join('')}</div></section>`;
  };
  const own = table.characters.find(item => item.id === table.pickedId);
  const surprised = !host && Boolean(table.pickReady) && !own;
  const deal = table.canDeal ? `<button type="button" class="rr-deal" data-action="table-deal"${pending ? ' disabled' : ''}>${chosen ? 'Deal the rest at random' : 'Deal everyone at random'}</button>` : '';
  const surprise = host ? '' : `<button type="button" class="rr-surprise" data-action="table-pick" data-character-id="" aria-pressed="${surprised}"${pending ? ' disabled' : ''}>${surprised ? '✓ Surprise me' : 'Surprise me'}</button>`;
  const crews = table.crews?.length;
  const status = `${chosen} of ${table.players.length}${crews ? ' crews' : ''} have chosen${waiting.length && waiting.length <= 4 ? ` · waiting for ${waiting.map(player => player.name).join(', ')}` : ''}`;
  const crew = table.crew;
  const heading = host ? 'Choose your character on your phone' : own ? `${crew ? 'Your crew asked' : 'You asked'} for ${escape(own.name)}` : surprised ? `${crew ? 'Your crew asked' : 'You asked'} for a surprise` : crew ? 'Choose your crew’s character' : 'Choose your character';
  const rule = teams ? 'A hero puts you on the Heroes side, a monster on the Monsters side. The sides stay level.'
    : 'Everyone has their own deck. If two people ask for the same character, the draw decides.';
  return `<div class="rr-picking">
    <div class="rr-pick-heading">${guideButton(own?.id ?? table.lastCharacterId, escape)}<p class="ct-eyebrow">${teams ? 'HEROES v MONSTERS' : 'FREE-FOR-ALL'}</p><h1>${heading}</h1>
      <p>${rule}${crew ? ' Your crew shares one character: anyone in it may choose.' : host && crews ? ` ${table.crews.reduce((sum, row) => sum + row.members.length, 0)} players in ${crews} crews: each crew shares a character, and anyone in it may choose.` : ''}</p>${host ? '' : crewStrip(table, escape)}</div>
    ${host ? '' : `<div class="rr-pick-quick">${surprise}${deal}</div>`}
    ${!host && own ? `<div class="rr-pick-own" style="--rr-colour:${colourOf(own)}">${portrait(own, escape, 56)}<div><p>${escape(own.description)}</p><ul>${own.cards.map(card => `<li><b>${escape(card.label)}</b> ${escape(card.description)}</li>`).join('')}</ul><p class="rr-pick-why"><b>Good at:</b> ${escape(own.reason ?? '')} <b>Watch out:</b> ${escape(own.limit ?? '')}</p><small>Tap another character to change, until the cards are dealt.</small></div></div>` : ''}
    <div class="rr-pick-sides">${group('heroes')}${group('monsters')}</div>
    <footer class="rr-pick-footer"><p role="status">${escape(status)}</p>${host ? deal : ''}${!deal && !host ? '<p class="rr-wait">The cards are dealt when everyone has chosen.</p>' : ''}</footer>
  </div>`;
}

function finaleView(state, {host, canControl, escape, icons}) {
  const table = state.cardTable;
  const me = seatIdOf(state, table);
  const winners = table.players.filter(player => table.winnerIds?.includes(player.id));
  const ownWin = winners.some(player => player.id === me);
  const teams = table.battle === 'teams';
  const title = table.winningSide ? `The ${sideName(table.winningSide)} win!`
    : teams ? 'A draw!' : winners.length > 1 ? 'A shared victory!' : !host && ownWin ? 'You win!' : `${winners[0]?.name ?? 'The arena'} wins!`;
  const reason = table.finishReason === 'storm-draw' ? 'The storm took the last characters together, level on health.'
    : table.finishReason === 'storm-last' ? 'The storm took everyone left. The most health going into it wins.'
      : teams ? `The last side standing.${!host && me ? ownWin ? ' That is your side!' : ' Better luck in the rematch.' : ''}` : 'The last character standing.';
  const row = result => {
    const player = table.players.find(item => item.id === result.id) ?? result;
    return `<li class="${result.rank === 1 ? 'is-winner' : ''}${result.id === me ? ' is-me' : ''}" style="--rr-colour:${colourOf(player.hero)}"><b>${teams ? '' : result.rank}</b>${portrait(player.hero, escape, 40)}<span>${escape(result.name)}<small>${escape(player.hero?.name ?? '')}${player.members?.length ? ' · ' + escape(player.members.join(', ')) : ''}</small></span><strong>${result.eliminated ? 'Out' : `${result.health} ♥`}</strong></li>`;
  };
  const results = table.results ?? [];
  const lists = teams ? ['heroes', 'monsters'].map(side => `<section class="rr-result-side rr-side-${side}${table.winningSide === side ? ' is-winner' : ''}"><h2>${sideName(side)}${table.winningSide === side ? ' · WINNERS' : ''}</h2><ol>${results.filter(result => result.side === side).map(row).join('')}</ol></section>`).join('')
    : `<ol class="rr-result-list" aria-label="Final places">${results.map(row).join('')}</ol>`;
  return `<div class="rr-finale"><div class="rr-finale-title"><p class="ct-eyebrow">${teams ? 'HEROES v MONSTERS' : 'THE ARENA CHAMPION'}</p><h1>${escape(title)}</h1><p>${escape(reason)}</p>${!teams && winners.length > 1 ? `<p>${escape(winners.map(player => player.name).join(' · '))}</p>` : ''}</div>
    <div class="rr-results${teams ? ' rr-results-teams' : ''}" data-count="${results.length}">${lists}</div>
    ${canControl ? `<div class="ct-replay actions">${replayButtons(state, icons)}</div>` : '<p class="ct-wait">Stay here for the next game.</p>'}
  </div>`;
}

function personButton(player, escape, {action, attribute, pressed, disabled, tag}) {
  return `<button type="button" class="rr-person" data-action="${action}" ${attribute}="${escape(player.id)}" aria-pressed="${pressed}" style="--rr-colour:${colourOf(player.hero)}"${disabled}>
    ${portrait(player.hero, escape, 36)}<span><strong>${escape(player.name)}</strong><small>${tag ? tag + ' · ' : ''}♥ ${player.health} · ◇ ${player.shield}${player.guard ? ' · GUARD' : ''}</small></span></button>`;
}

function phoneView(state, {escape, pending, selection}) {
  const table = state.cardTable;
  const me = table.players.find(player => player.id === seatIdOf(state, table));
  const active = table.players.find(player => player.id === table.currentPlayerId);
  // In a crew, only the member whose turn it is to play holds the controls; crewmates see the same cards.
  const crewWatch = Boolean(table.crew && me && active?.id === me.id && !table.crew.isCaller);
  const own = Boolean(me) && active?.id === me.id && !me.eliminated && !crewWatch;
  const hand = table.hand ?? [];
  const legal = new Set(table.legalCardIds ?? []);
  const selected = hand.find(card => card.id === selection?.cardId);
  const disabled = pending ? ' disabled' : '';
  const standing = table.players.filter(player => !player.eliminated);
  if (me?.eliminated) {
    return `<div class="rr-phone rr-out"><div class="rr-me" style="--rr-colour:${colourOf(me.hero)}">${portrait(me.hero, escape, 56)}<div><p class="ct-eyebrow">KNOCKED OUT</p><h1>${escape(me.hero?.name ?? 'Your character')} is out</h1>
      <p>${table.battle === 'teams' ? `Your side fights on. ${plural(standing.filter(player => player.side === me.side).length, 'teammate')} still standing.` : `You finished ${ordinal(me.rank ?? standing.length + 1)}. ${plural(standing.length, 'character')} still standing.`}</p></div></div>
      <p class="rr-event" role="status">${escape(message(table))}</p>
      <h2 class="rr-subhead">Still in the arena</h2>
      <ul class="rr-standing">${standing.map(player => `<li class="${player.id === active?.id ? 'is-active' : ''}${table.battle === 'teams' ? ' rr-side-' + player.side : ''}" style="--rr-colour:${colourOf(player.hero)}">${portrait(player.hero, escape, 32)}<span>${escape(player.name)}${player.id === active?.id ? ' <em>playing</em>' : ''}</span><b>♥ ${player.health}</b><b>◇ ${player.shield}</b></li>`).join('')}</ul>
      <p class="rr-note">Watch the battle on the TV. Everyone is back in for the rematch.</p>${guideButton(me.heroId, escape)}</div>`;
  }
  const targets = table.players.filter(player => (table.targetIds ?? []).includes(player.id));
  const target = targets.find(player => player.id === selection?.targetId);
  const friends = table.players.filter(player => (table.friendIds ?? []).includes(player.id));
  const friend = friends.find(player => player.id === selection?.targetId) ?? me;
  const canPlay = own && selected && legal.has(selected.id) && (!selected.requiresTarget || target) && !pending;
  const turnsAway = !own && me && table.battle !== 'teams' ? (() => {
    const order = table.players, from = order.findIndex(player => player.id === active?.id), to = order.findIndex(player => player.id === me.id);
    let count = 0;
    for (let index = from; index !== to; index = (index + 1) % order.length) if (!order[index].eliminated) count++;
    return count;
  })() : 0;
  const header = `<div class="rr-me${own ? ' is-turn' : ''}" style="--rr-colour:${colourOf(me?.hero)}">${portrait(me?.hero, escape, 56)}<div><p class="ct-eyebrow">${own ? table.crew ? 'YOUR TURN FOR THE CREW' : 'YOUR TURN' : crewWatch ? 'YOUR CREW’S TURN' : 'WAITING FOR YOUR TURN'}</p>
    <h1>${own ? selected ? 'Play this card?' : 'Choose a card' : crewWatch ? `${escape(table.crew.callerName)} is playing` : `${escape(active?.name ?? 'The next player')} ${table.crew ? 'are' : 'is'} playing`}</h1>
    <p class="rr-me-stats"><span class="rr-health">♥ <b>${me?.health ?? 0}</b></span><span class="rr-shield">◇ <b>${me?.shield ?? 0}</b></span>${me?.guard ? '<span class="rr-guard">GUARD</span>' : ''}<span>${own ? `${plural(table.playsRemaining, 'play')} left` : turnsAway === 1 ? 'You are next' : turnsAway ? `Your turn in ${turnsAway}` : escape(me?.hero?.name ?? '')}</span></p></div></div>`;
  const hint = own && table.firstTurn && !selected ? '<p class="rr-hint">Tap a card to read it, then play it. <b>↻</b> means go again: up to 3 cards a turn.</p>' : '';
  let body;
  if (selected) {
    const mayPlay = own && legal.has(selected.id);
    body = `<div class="rr-chosen">${cardFace(selected, escape, me?.hero, true)}
      ${mayPlay && selected.requiresTarget ? `<h2 class="rr-subhead">Who do you hit?</h2><div class="rr-people rr-rivals" role="group" aria-label="Choose a rival" data-count="${targets.length}">${targets.map(player => personButton(player, escape, {action:'table-target', attribute:'data-target-id', pressed:target?.id === player.id, disabled, tag:''})).join('')}</div>` : ''}
      ${mayPlay && selected.friendly && friends.length > 1 ? `<h2 class="rr-subhead">Who is it for?</h2><div class="rr-people rr-friends" role="group" aria-label="Choose yourself or a teammate">${friends.map(player => personButton(player, escape, {action:'table-target', attribute:'data-target-id', pressed:friend?.id === player.id, disabled, tag:player.id === me?.id ? 'YOU' : 'TEAMMATE'})).join('')}</div>` : ''}
      <div class="rr-chosen-actions">${own ? `<button type="button" class="rr-play" data-action="table-play"${canPlay ? '' : ' disabled'}>${pending ? 'Sending…' : selected.requiresTarget && !target ? 'Choose a rival above' : `Play ${escape(selected.label)}`}</button>` : ''}
        <button type="button" class="rr-back" data-action="table-back"${disabled}>${own ? 'Back to my cards' : 'Close'}</button></div></div>`;
  } else {
    body = `<div class="rr-hand-heading"><h2>${table.crew ? 'Your crew’s cards' : 'Your cards'} <span>${hand.length}</span></h2><small>${own ? 'Tap one to play' : 'Tap one to read it'}</small></div>
      <div class="rr-hand" role="group" aria-label="${table.crew ? 'Your crew’s private cards' : 'Your private cards'}">${hand.map(card => `<button type="button" class="rr-hand-card${own && legal.has(card.id) ? ' is-legal' : ''}" data-action="table-select" data-card-id="${escape(card.id)}" aria-label="${escape(card.label)}: ${escape(card.description)}"${disabled}>${cardFace(card, escape, me?.hero)}<span class="rr-hand-text" aria-hidden="true">${escape(card.description)}</span></button>`).join('') || '<p class="rr-empty">No cards in your hand. You draw one at the start of your turn.</p>'}</div>`;
  }
  const impact = me && ownImpact(table.latestEvent, me.id);
  const strip = impact ? `<p class="rr-impact rr-impact-${impact.kind}" data-rr-impact="${impact.kind}">${escape(impact.text)}</p>` : '';
  return `<div class="rr-phone">${header}${crewStrip(table, escape)}${hint}<p class="rr-event" role="status">${escape(message(table))}</p>${strip}${body}
    <div class="rr-phone-actions">${own && table.canEnd && !selected ? `<button type="button" data-action="table-end"${disabled}>End my turn <span>Keep the rest of my cards</span></button>` : ''}</div>
    <p class="rr-note">Lap ${table.round} · ${escape(table.openingProtection ? `First lap: no more than ${table.openingDamageLimit} damage from one rival’s turn${table.openingFloor ? `, and no one drops below ${table.openingFloor}` : ""}` : stormLine(table))}</p>${me?.heroId ? guideButton(me.heroId, escape) : ''}</div>`;
}

/** The host's "Fight animations on the TV" setting: on unless the room says off. */
export const fightsOn = state => state.relicFights !== false;

export function relicRiotView(state, options = {}) {
  const table = state.cardTable;
  const {host, escape, pending = false} = options;
  const finished = table.phase === 'finished', picking = table.phase === 'picking';
  const reconnect = host && table.phase === 'playing' && table.activeConnected === false ? `<div class="ct-reconnect" role="status"><p>${escape(table.passWarning ?? 'The active phone is reconnecting. The turn stays here.')}</p>${table.canPass ? `<button type="button" data-action="table-pass"${pending ? ' disabled' : ''}>Pass disconnected turn</button>` : ''}</div>` : '';
  return `<section class="game-panel ct-stage rr-stage ${host ? 'ct-tv rr-tv' : 'ct-phone'} ct-relic" data-card-game="${state.game}" data-card-game-id="${escape(table.gameId)}" data-card-turn-id="${escape(table.turnId)}" data-card-revision="${table.revision}" data-card-phase="${escape(table.phase)}" data-seat-count="${table.players.length}" aria-label="Relic Riot card battle">
    ${host ? `<header class="ct-stage-heading"><span class="ct-wordmark">Relic Riot<i aria-hidden="true">✧</i></span><span>${finished ? 'FINAL RESULT' : picking ? 'PICK YOUR CHARACTER' : `LAP ${table.round}`}</span></header>` : ''}
    ${finished ? finaleView(state, options) : picking ? pickView(state, options) : host ? (fightsOn(state) ? tvFightArena(table, escape) : tvArena(table, escape)) + reconnect : phoneView(state, options)}
  </section>`;
}

/** Movement follows accepted server revisions only: transform and opacity, and none at all with reduced motion. */
export function animateRelicChange(stage, previous, next, reducedMotion) {
  const moved = lastPlayed(previous)?.id !== lastPlayed(next)?.id;
  // With fights on, the arena acts the play out (public/relic-fights.js); the classic cues would double it.
  if (reducedMotion || stage.querySelector('[data-rr-fight-slot]')) return moved;
  // Short, silent spells from the acting seat to the seats it struck (public/relic-action-motion.js, PR #209).
  animateRelicActions(stage, previous, next);
  if (moved) stage.querySelector('.rr-last-card')?.animate?.([{transform:'translateY(-14px) rotate(-5deg)', opacity:.35}, {transform:'none', opacity:1}], {duration:320, easing:'ease-out'});
  for (const badge of stage.querySelectorAll('.rr-deltas')) badge.animate?.([{transform:'translateY(8px) scale(.8)', opacity:0}, {transform:'none', opacity:1}], {duration:380, easing:'ease-out'});
  if (previous.currentPlayerId !== next.currentPlayerId) stage.querySelector('.rr-seat.is-active')?.animate?.([{transform:'scale(.96)'}, {transform:'scale(1)'}], {duration:260, easing:'ease-out'});
  return moved;
}

// The fights module and three.js are fetched only by a TV that draws the fights layout (never by a phone).
let fights = null, fightsLoading = null, pending = null;
/**
 * Called after every render of a Relic Riot screen, whatever changed (public/card-table-view.js). Hands the table to
 * the fights module when the screen has a fight slot; tears the arena down when it does not.
 */
export function presentRelicStage(stage, next, reducedMotion) {
  const slot = stage?.querySelector?.('[data-rr-fight-slot]');
  if (!slot || !next) { pending = null; fights?.disposeRelicFights(); return; }
  if (fights) return void fights.presentRelicFights(stage, next, {reducedMotion});
  pending = {next, reducedMotion};
  fightsLoading ??= import('./relic-fights.js').then(module => {
    fights = module;
    const live = document.querySelector('.rr-tv [data-rr-fight-slot]')?.closest('.rr-stage');
    if (live && pending) fights.presentRelicFights(live, pending.next, {reducedMotion:pending.reducedMotion});
  }).catch(error => {
    // The plain plates already in the slot keep showing the table.
    fightsLoading = null;
    console.warn('Relic Riot fights could not load; the plain plates stay.', error);
  });
}
