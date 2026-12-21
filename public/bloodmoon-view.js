// Bloodmoon on the TV and on phones. The TV only ever draws the neutral view
// (who is still in, totals, public results). A phone adds its owner's secret
// role and private choices, which arrive in `party.you` and nowhere else.
import { village as villageName, villageStory } from './bloodmoon-story.js';
import { avatarView } from './party-views.js';
import { replayButtons } from './game-night.js';
import { nightCipherView } from './bloodmoon-challenge-view.js';
import { predictions, nobody, predictionResult } from './bloodmoon-prediction.js';
import { phaseTimerField } from './play-controls.js';

const roleNames = { vampire: 'Vampire', oracle: 'Oracle', warden: 'Warden', villager: 'Villager' };
const roleIcons = {
  vampire: '<path d="M4 6c3 0 5 2 8 2s5-2 8-2c0 6-2 12-8 14C6 18 4 12 4 6z"/><path d="m9 13 1 3M15 13l-1 3"/>',
  oracle: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  warden: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  villager: '<path d="M3 11 12 4l9 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/>',
};
const roleIcon = role => `<svg class="blood-role-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${roleIcons[role] ?? ''}</svg>`;
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const article = role => role === 'oracle' ? 'the Oracle' : role === 'warden' ? 'the Warden' : `a ${roleNames[role]}`;

const moon = '<div class="blood-moon" aria-hidden="true"><i></i><i></i><i></i></div>';

const hasLongNames = seats => seats.some(seat => [...(seat.name ?? '')].length > 12);

function seats(party, escape, { pickable, action, chosen, selfId, night = false } = {}) {
  return `<ul class="blood-seats${pickable ? ' is-picking' : ''}${night ? ' blood-night-seats' : ''}"${hasLongNames(party.seats) ? ' data-long-names' : ''}>${party.seats.filter(seat => !night || seat.alive).map(seat => {
    const out = !seat.alive;
    const blocked = out || (pickable && pickable(seat) === false);
    const tags = [
      out && seat.role ? `<b class="blood-tag" data-role="${seat.role}">${roleNames[seat.role]}</b>` : '',
      out ? `<small>${seat.how === 'bitten' ? 'Bitten' : 'Banished'}</small>` : '',
      seat.id === selfId ? '<small>You</small>' : '',
    ].join('');
    const inner = `<span class="blood-face">${avatarView(seat, escape)}</span><span class="blood-seat-name">${escape(seat.name)}</span>${tags}`;
    const state = `${out ? ' data-out' : ''}${seat.id === chosen ? ' data-chosen' : ''}${seat.connected === false && !out ? ' data-away' : ''}`;
    return action && !blocked
      ? `<li${state}><button type="button" class="blood-seat" data-action="${action}" data-id="${escape(seat.id)}" aria-pressed="${seat.id === chosen}">${inner}</button></li>`
      : night ? `<li${state}><button type="button" class="blood-seat" disabled>${inner}</button></li>`
        : `<li${state}><span class="blood-seat">${inner}</span></li>`;
  }).join('')}</ul>`;
}

const kicon = name => `<i class="k-icon" style="--icon:url(/icons/kenney/${name}.svg)" aria-hidden="true"></i>`;
// Flat public map markers. A fallen seat carries the same marker for every role.
const grave = '<svg class="blood-grave" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 41h32l3 4H5zM12 39V20a12 12 0 0 1 24 0v19z" fill="#a79caf" stroke="#302337" stroke-width="2"/><path d="M16 37V21a8 8 0 0 1 16 0" fill="none" stroke="#e1cfc3" stroke-width="2"/><path d="m24 19 1.8 4.5 4.2 1.5-4.2 1.6L24 31l-1.6-4.4L18 25l4.4-1.5z" fill="#513e59"/></svg>';
const cottage = '<svg class="blood-cottage" viewBox="0 0 64 56" aria-hidden="true"><path d="M6 49h51l4 4H3z" fill="#171124"/><path d="M44 8h7v15l-7-5z" fill="#65506e" stroke="#20192c" stroke-width="2"/><path d="m9 27 22-16 21 15v21l-20 5-23-5z" fill="#79667d" stroke="#211a31" stroke-width="2.5"/><path d="m32 23 20-1v25l-20 5z" fill="#50465f"/><path d="m3 27 21-21 9 1 27 17-8 4-22-13L11 32z" fill="#554260" stroke="#211a31" stroke-width="2.5" stroke-linejoin="round"/><path d="m4 27 21-20 6 1-20 21zm21-16 5-2 20 12-6-1z" fill="#b1a0ac"/><path d="m33 19 18 11m-15-8 9 5M17 42h4m21-5 5-1" fill="none" stroke="#b39aa5" stroke-width="1.8"/><path d="M15 35h8v7h-8zm24-4 7 1v6l-7-1z" fill="#f6cc83" stroke="#3f333e" stroke-width="1.6"/><path d="M25 48v-9q3-6 6-1v12z" fill="#30283d"/><path d="m8 47 17 4m9 0 17-4" fill="none" stroke="#af8e91" stroke-width="2"/></svg>';
const publicFangs = '<svg class="blood-vampire" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#482134" stroke="#ae7d83" stroke-width="1.5"/><path d="M9 17q15 8 30 0" fill="none" stroke="#ffadb3" stroke-width="3"/><path d="m11 18 10 4-6 13zm26 0-10 4 6 13z" fill="#fbe4c7"/></svg>';
const talkingPoints = [
  'Who has been very quiet?', 'Who changed their story?', 'Who is steering the vote?', 'Who seems far too relaxed?',
  'Who accused first, and why?', 'Who has not been suspected yet?',
];

/**
 * The TV's village: everyone sits round the fire. A house is a player still in;
 * a skull marks one who has fallen, with the role they turned out to be. It
 * shows only what is already public.
 */
function village(party, escape, centre) {
  const count = party.seats.length;
  const homes = party.seats.map((seat, index) => {
    const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
    const out = !seat.alive;
    return `<li style="left:${(50 + 43 * Math.cos(angle)).toFixed(2)}%;top:${(50 + 39 * Math.sin(angle)).toFixed(2)}%"${out ? ' data-out' : ''}${seat.connected === false && !out ? ' data-away' : ''}>
      <span class="blood-home">${out ? grave : cottage}<span class="blood-face">${avatarView(seat, escape)}</span></span>
      <strong>${escape(seat.name)}</strong>${out && seat.role ? `<b class="blood-tag" data-role="${seat.role}">${roleNames[seat.role]}</b>` : ''}</li>`;
  }).join('');
  // More than 16 homes no longer fit round the fire, whatever the names: they line up in streets (the long-name
  // layout), five to a street from 17 seats so a 30-seat village still shows every full name (19 December 2026).
  const streets = count > 16 || hasLongNames(party.seats);
  const columns = count > 16 ? 5 : 4;
  const grid = count > 16 ? ` data-crowd style="--village-cols:${columns};--village-rows:${Math.ceil(count / columns)}"` : '';
  return `<div class="blood-village" data-size="${count > 10 ? 'large' : count > 7 ? 'medium' : 'small'}"${streets ? ' data-long-names' : ''}${grid}><ul>${homes}</ul>
    <div class="blood-green">${kicon('campfire')}${centre ?? ''}</div></div>`;
}

/** What the whole room already knows, kept in view: who is left and how each player fell. */
function chronicle(party, escape) {
  const fallen = party.seats.filter(seat => !seat.alive).sort((a, b) => (b.fellOrder ?? 0) - (a.fellOrder ?? 0)); // newest first, so the latest news is always in view
  const events = fallen.map(seat => `<li data-how="${seat.how}">${kicon(seat.how === 'bitten' ? 'fire' : 'flag-triangle')}<span><small>${seat.how === 'bitten' ? 'Night' : 'Day'} ${seat.fellNight ?? ''}</small>
    <strong>${escape(seat.name)}</strong> ${seat.how === 'bitten' ? 'was bitten' : 'was banished'}${seat.role ? ` · <b class="blood-tag" data-role="${seat.role}">${roleNames[seat.role]}</b>` : ''}</span></li>`).join('');
  return `<aside class="blood-chronicle" aria-label="The story so far">
    <div class="blood-stats"><div data-kind="vampires">${publicFangs}<strong>${party.hiding ?? party.counts.vampire}</strong><span>${(party.hiding ?? party.counts.vampire) === 1 ? 'vampire' : 'vampires'} still hiding</span></div>
      <div data-kind="village">${kicon('structure-house')}<strong>${party.aliveCount}</strong><span>still in the village</span></div></div>
    <h2>The story so far</h2>
    ${events ? `<ol>${events}</ol>` : '<p class="blood-quiet">Nobody has fallen yet.</p>'}</aside>`;
}

// A village of more than 16 takes more of the width, so every full name still fits at the TV's text floor.
const tvStage = (party, escape, centre) => `<div class="blood-stage"${party.seats.length > 16 ? ' data-crowd' : ''}>${village(party, escape, centre)}${chronicle(party, escape)}</div>`;

const progress = (party, label) => party.expected ? `<p class="blood-progress" role="status"><strong>${party.done} / ${party.expected}</strong><span>${label}</span></p>` : '';
// Keep the phase clock and its authorized control inside the native header.
// A second row above the fixed TV stage would push its action off a 720p screen.
const clock = (state, pauseButton = '') => {
  if (!phaseTimerField('bloodmoon', state.phase)) return '';
  const value = state.ends
    ? '<small>TIME LEFT</small><span id="timer" class="timer" role="timer"></span>'
    : '<small>TIMER</small><strong>No timer</strong>';
  return `<div class="blood-clock-controls"><div class="blood-timer">${value}</div>${state.ends ? pauseButton : ''}</div>`;
};

// Who this role may pick tonight. Only used inside the private brief (a vampire's change of mind).
const allowedPick = (you, selfId) => seat => seat.id !== you.barred && (you.role === 'warden' || seat.id !== selfId)
  && !(you.role === 'vampire' && you.mates?.some(mate => mate.id === seat.id));

/**
 * The open night grid looks the same on every role's phone (PR #145, a glance at a neighbour's phone): every
 * other living player is a button, whatever the role. A vampire's partner or the Warden's guard from last
 * night is an ordinary button; the server refuses it with the same "Choose someone else." for every role,
 * and the private brief says who this role cannot pick. The Warden guards themselves from inside the brief.
 */
function nightGrid(party, you, selfId, escape, { inBrief = false } = {}) {
  return seats(party, escape, {
    action: 'blood-pick', chosen: inBrief ? you.pick : undefined, selfId, night: true,
    pickable: inBrief ? allowedPick(you, selfId) : seat => seat.id !== selfId,
  });
}

function roleCard(you, party, escape, { night = false, selfId } = {}) {
  const nameOf = id => escape(party.seats.find(seat => seat.id === id)?.name ?? '');
  const orders = {
    vampire: you.mates?.some(mate => mate.alive)
      ? 'Agree on one person to bite. If you choose different names, nobody is bitten.'
      : 'Choose one person to bite.',
    oracle: 'Choose someone to investigate. Your finding appears here at dawn.',
    warden: 'Choose someone to guard against a bite tonight. You may guard yourself.',
    villager: 'Choose who you suspect is a vampire. You can read your private hunch here at dawn. It has no effect on the bite or the vote.',
  };
  const mates = you.mates?.length ? `<ul class="blood-private-list">${you.mates.map(mate =>
    `<li>Fellow vampire <strong>${escape(mate.name)}</strong>${night && mate.pick ? ` chose ${nameOf(mate.pick)}` : ''}.</li>`).join('')}</ul>` : '';
  const findings = you.findings?.length ? `<ul class="blood-private-list">${you.findings.map(found =>
    `<li>Night ${found.night} · <strong>${escape(found.name)}</strong> is ${found.vampire ? 'a vampire' : 'not a vampire'}.</li>`).join('')}</ul>` : '';
  const hunch = you.hunch ? `<p>Night ${you.hunch.night} hunch · You suspected <strong>${escape(you.hunch.name)}</strong>.</p>` : '';
  const reminder = night && you.barred ? `<p>You guarded ${nameOf(you.barred)} last night. Pick someone else tonight.</p>` : '';
  const selected = night && you.pick ? `<p>You chose <strong>${nameOf(you.pick)}</strong>.</p>` : '';
  const change = night && you.pick && you.role === 'vampire'
    ? `<details class="blood-change-choice"><summary>Change my choice</summary>${nightGrid(party, you, selfId, escape, { inBrief: true })}</details>` : '';
  // Only the Warden may guard themselves; that button lives in the brief so every open grid matches.
  const guardSelf = night && !you.pick && you.role === 'warden' && selfId && you.barred !== selfId
    ? `<div class="blood-repick"><button type="button" class="button outline small" data-action="blood-pick" data-id="${escape(selfId)}">Guard yourself</button></div>` : '';
  return `<details class="blood-role-card" data-role="${you.role}">
    <summary><span>Your private brief</span><em class="blood-peek-open">Tap to peek</em><em class="blood-peek-close">Tap to hide</em></summary>
    <div class="blood-role-body">${roleIcon(you.role)}<h2>${escape(you.name)}</h2><p>${escape(night ? orders[you.role] : you.brief)}</p>${reminder}${guardSelf}${mates}${findings}${hunch}${selected}${change}</div></details>`;
}

function winnerBanner(party) {
  return party.winner === 'vampires'
    ? ['The vampires win!', 'They now match the village. The night is theirs.']
    : [`${villageName} is saved!`, 'Every vampire has been banished. The sun comes up over the village at last.'];
}

function finale(state, { host, canControl, escape, icons }) {
  const party = state.party;
  const [title, line] = winnerBanner(party);
  const mine = party.you;
  const own = mine && party.winner ? `<p class="blood-own-result">${(mine.team === 'vampires') === (party.winner === 'vampires') ? 'Your side won.' : 'Your side lost this one.'} <strong>+${mine.earned ?? 0} points</strong>${mine.cipherBonus ? `<small>Includes ${mine.cipherBonus} Night Cipher points for your side.</small>` : ''}</p>` : '';
  // Keep the replay controls above the games-night strip, even with thirty full-length names.
  const columns = party.seats.length > 20 ? 5 : party.seats.length > 12 ? 4 : 3;
  return `<section class="game-panel blood-game blood-finished" data-winner="${party.winner ?? ''}">
    <header class="blood-head"><div><span class="blood-kicker">BLOODMOON · THE END</span><h1>${party.winner ? title : 'Not enough players'}</h1><p>${party.winner ? line : 'Bloodmoon needs at least five players in the room.'}</p></div></header>
    ${host ? '' : own}
    <ul class="blood-cast" style="--blood-cols:${columns}" aria-label="Revealed roles"${host ? '' : ' tabindex="0"'}>${party.seats.map(seat => `<li data-role="${seat.role}"${seat.alive ? '' : ' data-out'}>
      <span class="blood-face">${avatarView(seat, escape)}</span><strong>${escape(seat.name)}</strong><b class="blood-tag" data-role="${seat.role}">${roleIcon(seat.role)}${roleNames[seat.role] ?? ''}</b></li>`).join('')}</ul>
    <div class="actions">${canControl ? replayButtons(state, icons) : '<p>Stay here if the captain starts another game.</p>'}</div></section>`;
}

export function bloodmoonView(state, { host, canControl, escape, icons, pauseButton = '' }) {
  const party = state.party;
  if (!party) return '';
  const prediction = host ? undefined : predictions.get(state);
  if (state.phase === 'finished') return finale(state, { host, canControl, escape, icons });
  const phase = state.phase.replace('blood-', '');
  const you = host ? undefined : party.you;
  const next = label => canControl ? `<div class="actions blood-actions"><button type="button" class="button primary" data-action="advance">${label}</button></div>` : '';
  const kicker = `BLOODMOON · ${phase === 'roles' ? 'THE DEAL' : ['night', 'dawn'].includes(phase) ? `NIGHT ${party.night}` : `DAY ${party.night}`}`;
  const head = (title, line) => `<header class="blood-head"><div><span class="blood-kicker">${kicker}</span><h1>${title}</h1>${line ? `<p>${line}</p>` : ''}</div>${clock(state, pauseButton)}</header>`;
  const mix = `${plural(party.counts.vampire, 'vampire')}, 1 Oracle, 1 Warden and ${plural(party.counts.villager, 'villager')}`;
  let body = '';
  let denseVerdict = false;

  if (phase === 'roles') {
    body = host
      ? `${head(`Welcome to ${villageName}`, `${villageStory} Check your phone for your secret role. Hiding in this room: ${mix}.`)}${tvStage(party, escape, progress(party, 'players ready'))}${next('Start the first night')}`
      : you ? `${head('Your role is ready', 'Peek privately, then tap ready.')}
          ${roleCard(you, party, escape)}
          ${you.ready ? '<p class="blood-locked" role="status">Ready. Night falls when everyone is in.</p>' : '<div class="actions"><button type="button" class="button primary" data-action="blood-ready">I’m ready</button></div>'}${next('Start the first night')}`
        : `${head('Roles are being dealt', 'You joined after the deal, so watch this one and play the next.')}`;
  } else if (phase === 'night') {
    if (host) body = `${head(`Night falls on ${villageName}`, 'Choose a name privately on your phone. The village hears the result at dawn.')}${tvStage(party, escape, progress(party, 'choices made'))}${next('End the night')}`;
    else if (!you) body = `${head('Night falls', 'You are watching this game.')}${moon}`;
    else if (!you.alive) {
      body = `${head('Who will be bitten tonight?', 'Make a private prediction for fun, or just watch. Keep it to yourself.')}
        ${prediction ? '<p class="blood-locked blood-prediction-receipt" tabindex="-1" role="status">Prediction saved on this phone. Look up at dawn.</p>' :
          `<div class="blood-prediction" data-game="${state.game}" data-night="${party.night}">
            ${seats(party, escape, { action: 'blood-predict', night: true })}
            <div class="actions"><button type="button" class="button outline" data-action="blood-predict" data-id="${nobody}">Nobody will be bitten</button></div></div>`}`;
    }
    else {
      const selfId = state.player?.id;
      body = `${you.pick ? head('Night in the village', '') : head('Make your night choice', 'Tap a name privately. Your brief explains your choice.')}
        ${roleCard(you, party, escape, { night: true, selfId })}
        ${you.pick ? '<p class="blood-locked" role="status">Choice received. Look up at dawn.</p>' : nightGrid(party, you, selfId, escape)}
        ${nightCipherView(you.nightCipher, escape, party.night)}${next('End the night')}`;
    }
  } else if (phase === 'dawn') {
    const victim = party.dawn?.victim;
    const news = victim
      ? `<div class="blood-news" data-kind="bitten"><span class="blood-face">${avatarView(victim, escape)}</span><h2>${escape(victim.name)} was bitten in the night</h2><p>They were ${article(victim.role)}.</p></div>`
      : '<div class="blood-news" data-kind="safe"><h2>Everyone survived the night</h2><p>No one was bitten.</p></div>';
    const correct = you?.alive === false ? predictionResult(prediction, party.dawn) : undefined;
    const result = typeof correct === 'boolean' ? `<p class="blood-locked" role="status">${correct ? 'You predicted it!' : 'Your prediction missed this time.'}</p>` : '';
    body = host ? `${head('Dawn breaks', '')}${tvStage(party, escape, news)}${next('Start the day')}`
      : `${head('Dawn breaks', '')}${news}${result}${you ? roleCard(you, party, escape) : ''}${next('Start the day')}`;
  } else if (phase === 'day') {
    body = `${head('Who is a vampire?', host ? 'Talk it over out loud. Accuse, defend, bluff. Then the village votes.' : you?.alive === false ? 'You are out. Watch quietly: no hints.' : 'Talk it over out loud, then vote on your phone.')}
      ${host ? tvStage(party, escape, `<p class="blood-talk">${talkingPoints[(party.night - 1) % talkingPoints.length]}</p>`) : seats(party, escape, { selfId: state.player?.id })}${you ? roleCard(you, party, escape) : ''}${next('Open the vote')}`;
  } else if (phase === 'vote') {
    if (host) body = `${head(`${villageName} votes`, 'Choose on your phone: banish a suspect, or abstain. A tie banishes nobody.')}${tvStage(party, escape, progress(party, 'votes in'))}${next('Close the vote')}`;
    else if (!you?.alive) body = `${head('The village votes', you ? 'You are out, so you have no vote. Watch quietly.' : 'You are watching this game.')}`;
    else body = `${head(you.voted ? 'Vote locked' : 'Who should be banished?', you.voted ? 'Wait for the count on the TV.' : 'Pick one suspect, or abstain. A tie banishes nobody.')}
      ${roleCard(you, party, escape)}
      ${seats(party, escape, { action: you.voted ? undefined : 'blood-vote', chosen: you.ballot, selfId: state.player?.id, pickable: seat => seat.id !== state.player?.id })}
      ${you.voted ? `<p class="blood-locked" role="status">${you.ballot === 'abstain' ? 'You abstained.' : 'Your vote is in.'}</p>` : '<div class="actions"><button type="button" class="button outline" data-action="blood-vote" data-id="abstain">Abstain</button></div>'}${next('Close the vote')}`;
  } else if (phase === 'verdict') {
    const verdict = party.verdict ?? { tally: [] };
    const entries = verdict.tally.length + (verdict.abstained ? 1 : 0);
    denseVerdict = entries >= 3;
    const columns = Math.max(1, Math.ceil(entries / 8));
    const top = Math.max(1, ...verdict.tally.map(row => row.votes));
    const out = verdict.banished;
    const news = out
      ? `<div class="blood-news" data-kind="${out.role === 'vampire' ? 'caught' : 'wrong'}"><span class="blood-face">${avatarView(out, escape)}</span><h2>${escape(out.name)} is banished</h2><p>They were ${article(out.role)}${out.role === 'vampire' ? '!' : '.'}</p></div>`
      : `<div class="blood-news" data-kind="safe"><h2>Nobody is banished</h2><p>${verdict.tied ? 'The vote was tied.' : 'Nobody was voted for.'}</p></div>`;
    body = `${head('The verdict', '')}${news}
      <ol class="blood-tally" style="--blood-cols:${columns}" aria-label="Final vote totals"${host ? '' : ' tabindex="0"'}>${verdict.tally.map(row => `<li><span class="blood-face">${avatarView(row, escape)}</span><strong>${escape(row.name)}</strong>
        <span class="blood-bar"><i style="width:${Math.round(100 * row.votes / top)}%"></i></span><b>${plural(row.votes, 'vote')}</b></li>`).join('')}
        ${verdict.abstained ? `<li class="blood-abstained"><strong>Abstained</strong><b>${verdict.abstained}</b></li>` : ''}</ol>${you ? roleCard(you, party, escape) : ''}${next('Continue')}`;
  }
  return `<section class="game-panel blood-game" data-blood="${phase}"${denseVerdict ? ' data-verdict-grid' : ''}${phase === 'night' && you?.pick ? ` data-night-choice="${escape(you.pick)}"` : ''}${you ? ` data-alive="${you.alive}"` : ''}>${body}</section>`;
}
