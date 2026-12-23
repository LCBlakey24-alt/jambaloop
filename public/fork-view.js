// Fork in the Tracks on the TV and on phones (owner, 23 December 2026): plain and quiet, one thing at a time.
// The TV shows the teams first, then the two tracks, then each new prompt by itself. Every phone says what its
// player should be doing at this moment, and a team can type its own prompt instead of picking a card.
import { partyFinale } from './party-finale.js';
import { face } from './player-face.js';
import { tvStepNote } from './captain-controls.js';

const letters = ['A', 'B'];
const lettersOf = track => 'Track ' + letters[track];
/** Which track a team works on: its own, except in the middle step, when it spoils the other one. */
const targetOf = (team, step) => step === 1 ? 1 - team : team;
const clean = card => card.replace(/^, /, '');
const joiner = ['', 'but', 'although'];
/** On a phone the track above already ends "but …", so the choices leave the word out. */
const choice = (card, step) => clean(card).replace(new RegExp(`^${joiner[step]} `), '');

// A simple flat trolley, drawn here so there is no picture to fetch.
const trolley = `<svg class="fork-trolley" viewBox="0 0 120 70" aria-hidden="true"><path d="M60 14V4M44 4h32" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
  <rect x="6" y="14" width="108" height="42" rx="9" fill="currentColor"/><g fill="var(--fork-glass,#101113)"><rect x="15" y="22" width="24" height="16" rx="3"/><rect x="48" y="22" width="24" height="16" rx="3"/><rect x="81" y="22" width="24" height="16" rx="3"/></g>
  <circle cx="32" cy="58" r="9" fill="currentColor" stroke="var(--fork-glass,#101113)" stroke-width="4"/><circle cx="88" cy="58" r="9" fill="currentColor" stroke="var(--fork-glass,#101113)" stroke-width="4"/></svg>`;

/** A track's sentence as far as it goes. Rooms from before the sentence cards keep their three things in a list. */
function sentence(party, track, escape, { fresh = -1, gap = false } = {}) {
  const cards = party.placements[track];
  const count = cards.filter(Boolean).length, more = gap && count < 3;
  // The comma belongs to the words before it, so a new part can stand on a line of its own.
  const said = cards.slice(0, count).map((card, slot) => `<span class="fork-said${slot === fresh ? ' is-new' : ''}" data-slot="${slot}">${escape(clean(card))}${slot < count - 1 || more ? ',' : count === 3 ? '.' : ''}</span>`);
  if (more) said.push(`<span class="fork-gap">${count ? `${party.sentenceChain ? joiner[party.step] + ' ' : ''}…` : 'Choosing…'}</span>`);
  return said.join(' ');
}

function lane(state, track, escape, { extra = '', options } = {}) {
  const party = state.party, team = state.teams[track];
  const words = sentence(party, track, escape, options), long = party.placements[track].join('').length > 95;
  return `<article class="fork-lane${long ? ' is-long' : ''}" data-track="${track}" style="--fork-team:${team.color}"${party.hit === track ? ' data-hit' : ''}${party.saved === track ? ' data-saved' : ''}>
    <h2>${lettersOf(track)}</h2><p>${words}</p>${extra}<i class="fork-rail" aria-hidden="true"></i></article>`;
}

const round = state => `Round ${state.index + 1} of ${state.total}`;
const adult = party => party.afterDark ? '<b class="fork-after-dark">AFTER HOURS 18+</b>' : '';
const list = names => names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names.at(-1);
const points = count => `${count} ${count === 1 ? 'point' : 'points'}`;

// ------------------------------------------------------------------- the TV --

const buildTitles = ['Make your track worth saving', 'Now ruin the other track', 'One last chance to save your track'];
const buildTitlesOld = ['Defend your own track', 'Ruin the other track', 'Defend your own track again'];

function tvView(state, { escape, icons, replayButtons }) {
  const party = state.party, phase = state.phase;
  const next = label => `<div class="fork-next"><button type="button" class="button primary" data-action="advance">${label} ${icons('arrow-right')}</button></div>`;
  const head = `<header class="fork-top"><span>${round(state)}</span>${adult(party)}${phase === 'party-teams' ? '' : `<span class="fork-driver">${face(party.driver)}<span>Driver: ${escape(party.driver.name)}</span></span>`}</header>`;
  const page = (title, body, foot = '') => `<section class="game-panel fork-game fork-host" data-fork-phase="${phase}">${phase === 'finished' ? party.afterDark ? `<header class="fork-top">${adult(party)}</header>` : '' : head}<h1>${title}</h1>${body}${foot}</section>`;

  if (phase === 'party-teams') {
    const most = Math.max(...party.sides.map(side => side.length));
    return page('Find your team', `<div class="fork-sides" data-crowd="${most > 12 ? 'huge' : most > 8 ? 'big' : most > 3 ? 'some' : 'few'}">${state.teams.map((team, track) => `<section style="--fork-team:${team.color}"><h2>${lettersOf(track)}</h2>
        <ul>${party.sides[track].map(player => `<li>${face(player)}<span>${escape(player.name)}</span></li>`).join('')}</ul><i class="fork-rail" aria-hidden="true"></i></section>`).join('')}</div>
      <p class="fork-the-driver">${face(party.driver)}<span><b>${escape(party.driver.name)}</b> drives the trolley</span></p>`, next('Everyone’s in place'));
  }
  if (phase === 'party-build') return page((party.sentenceChain ? buildTitles : buildTitlesOld)[party.step],
    `<div class="fork-lanes">${[0, 1].map(track => lane(state, track, escape, { options: { gap: true } })).join('')}</div>`,
    `<p class="fork-count" role="status">${party.submissions} of ${party.responseTarget} have chosen</p>${next('Close the vote')}`);
  if (phase === 'party-placed') {
    const last = party.placed === 2;
    // A room kept from before one prompt was shown at a time has both on the tracks already.
    if (party.showing === undefined) return page('On the tracks', `<div class="fork-lanes">${[0, 1].map(track => lane(state, track, escape, { options: { fresh: party.placed } })).join('')}</div>`, next(last ? 'Over to the driver' : 'Next'));
    const track = party.showing;
    return page(['On Track ' + letters[track], lettersOf(track) + ' gets worse', 'But wait, ' + lettersOf(track) + '…'][party.placed],
      `<div class="fork-lanes is-one">${lane(state, track, escape, { options: { fresh: party.placed } })}</div>`, next(track === 0 ? lettersOf(1) : last ? 'Over to the driver' : 'Next'));
  }
  const lanes = extra => `<div class="fork-lanes">${[0, 1].map(track => lane(state, track, escape, { extra: extra(track) })).join('')}</div>`;
  if (phase === 'party-judge') return page(`${escape(party.driver.name)}, which track gets hit?`, lanes(track => party.canJudge
    ? `<button type="button" class="button primary fork-judge-choice" data-action="fork-judge" data-track="${track}">Hit ${lettersOf(track)}</button>` : ''),
  party.canJudge ? '<p class="fork-count" role="status">The driver has gone. Choose for them.</p>' : '');
  if (phase === 'party-reveal') return page(`${lettersOf(party.hit)} is hit!`, lanes(track => track === party.hit ? trolley : `<b class="fork-safe">Safe! +1 ${state.teams[track].size === 1 ? 'point' : 'point each'}</b>`),
    next(state.index + 1 < state.total ? 'Next round' : 'Final results'));
  if (phase === 'finished') {
    const players = state.players ?? [], top = players.filter(player => player.score === players[0]?.score);
    return page(top.length === 1 ? `${escape(top[0].name)} wins!` : players.length ? 'It’s a tie!' : 'The end of the line',
      `<div class="fork-individual-results" aria-label="Player points">${players.map(player => `<div><span><i>#${players.findIndex(other => other.score === player.score) + 1}</i>${face(player)}<b>${escape(player.name)}</b></span><strong>${points(Math.round(player.score / 100))}</strong></div>`).join('')}</div>`,
      `<div class="actions">${replayButtons(state, icons)}</div>`);
  }
  return '';
}

// --------------------------------------------------------------- the phones --

const writingKey = state => [state.code, state.game, state.index, state.party.step].join('-');
/** Is this phone's "write your own" box open for this placement? The page itself remembers (app.js switches it), so a redraw keeps it. */
const isWriting = state => {
  const box = globalThis.document?.querySelector('.fork-pick[data-writing]');
  return box?.dataset.placement === writingKey(state);
};

const hints = ['A new pizza van will visit every street', 'it only sells pineapple', 'the pineapple is free'];

function pickView(state, escape, reply) {
  const party = state.party, step = party.step, own = party.ownLength ?? 70;
  if (party.sentenceChain && !party.wrote && isWriting(state)) return `<div class="fork-pick" data-placement="${escape(writingKey(state))}" data-writing>
    <form id="bluff-form" class="fork-write"><label><span>${joiner[step] ? `…${joiner[step]}` : 'Your prompt'}</span><textarea name="reply" rows="3" maxlength="${own}" required enterkeyhint="done" placeholder="${hints[step]}">${escape(reply ?? '')}</textarea></label>
      <button class="button primary" type="submit">Put it to the team</button></form>
    <button type="button" class="button outline" data-action="fork-own">Back to the cards</button></div>`;
  const cards = party.hand ?? [], ideas = (party.ideas ?? []).map((idea, index) => ({ ...idea, option: cards.length + index }));
  // Your own first, then the most wanted; three fit on a phone.
  const shown = ideas.toSorted((a, b) => (b.id === state.player?.id) - (a.id === state.player?.id) || (b.option === party.pick) - (a.option === party.pick)
    || (party.tally?.[b.option] ?? 0) - (party.tally?.[a.option] ?? 0) || b.option - a.option).slice(0, 3);
  const option = (text, index, by) => {
    const votes = party.tally?.[index] ?? 0, mine = party.pick === index;
    return `<button type="button" class="fork-card-pick" data-action="fork-card" data-fork-step="${step}" data-option="${index}" aria-pressed="${mine}"><span>${by ? `<small>${by}</small>` : ''}${escape(party.sentenceChain ? choice(text, step) : clean(text))}</span>${votes ? `<b aria-label="${votes} ${votes === 1 ? 'vote' : 'votes'}">${votes}</b>` : ''}</button>`;
  };
  const waiting = party.waitingFor ?? 0;
  return `<div class="fork-pick" data-placement="${escape(writingKey(state))}">
    <div class="fork-hand-options">${shown.map(idea => option(idea.text, idea.option, idea.id === state.player?.id ? 'You wrote' : escape(idea.name) + ' wrote')).join('')}${cards.map((card, index) => option(card, index)).join('')}</div>
    ${party.sentenceChain && !party.wrote ? '<button type="button" class="button outline fork-own" data-action="fork-own">Write your own</button>' : ''}
    <p class="fork-locked" role="status">${!party.voted ? 'The most votes wins.' : waiting ? `Voted! ${waiting} more to go on your team.` : 'Your team is ready. Waiting for the other team.'}</p></div>`;
}

function phoneView(state, { canControl, escape, icons, replayButtons, reply }) {
  const party = state.party, phase = state.phase, step = party.step, team = party.team;
  const playing = team === 0 || team === 1, driver = escape(party.driver.name), color = playing ? state.teams[team].color : '';
  const button = label => canControl ? `<button type="button" class="button primary fork-forward" data-action="advance">${label} ${icons('arrow-right')}</button>` : '';
  const page = (title, todo, body = '', foot = '') => `<section class="game-panel fork-game fork-phone" data-fork-phase="${phase}"${color ? ` style="--fork-team:${color}"` : ''}>
    <p class="fork-where"><span>${party.driverTurn && phase !== 'party-teams' ? 'You’re the Driver' : playing && phase !== 'party-teams' ? 'You’re on ' + lettersOf(team) : round(state)}</span>${adult(party)}</p>
    <h1>${title}</h1>${todo ? `<p class="fork-do">${todo}</p>` : ''}${body}${foot}</section>`;
  const story = (track, options) => `<p class="fork-story" style="--fork-team:${state.teams[track].color}"><b>${lettersOf(track)}</b>${sentence(party, track, escape, options)}</p>`;

  if (phase === 'party-teams') {
    if (party.driverTurn) return page('You’re the Trolley Driver', 'Both teams will build a track. At the end, you choose which one the trolley hits.', trolley, button('Everyone’s in place'));
    if (!playing) return page('Watch this round', 'You’ll be on a team in the next one.', '', button('Everyone’s in place'));
    const mates = party.sides[team].filter(player => player.id !== state.player?.id);
    return page('You’re on ' + lettersOf(team), mates.length ? `Go and sit with ${escape(list(mates.map(player => player.name)))}.` : 'You’re a team of one. Find a good seat!',
      `<ul class="fork-mates">${(mates.length ? mates : party.sides[team]).slice(0, 8).map(player => `<li>${face(player)}<span>${escape(player.name)}</span></li>`).join('')}</ul>`, button('Everyone’s in place'));
  }
  if (phase === 'party-build') {
    const held = canControl && !state.captainCover && tvStepNote('tracks', phase) ? `<p class="captain-tv-step" role="note">${escape(tvStepNote('tracks', phase))}</p>` : '';
    if (party.driverTurn) return page('Sit tight, Driver', 'Both teams are choosing. Watch the TV, and don’t say which track you like.', trolley, held);
    if (!playing) return page('Watch the TV', 'Both teams are choosing. You’ll be on a team in the next round.', '', held);
    const track = targetOf(team, step);
    return page([`Save ${lettersOf(track)}`, `Ruin ${lettersOf(track)}`, `Save ${lettersOf(track)} again`][step],
      ['Put something good on your track, so the Driver spares it.', 'Make the other team’s track worse, so the Driver hits it.', 'Add one last twist that makes your track worth sparing.'][step],
      (party.placements[track].some(Boolean) ? story(track, { gap: true }) : '') + pickView(state, escape, reply), held);
  }
  if (phase === 'party-placed') {
    const both = party.showing === undefined, track = party.showing ?? 0, author = targetOf(track, party.placed);
    const forward = button(!both && track === 0 ? 'Show ' + lettersOf(1) : party.placed === 2 ? 'Over to the Driver' : 'Next');
    const words = (both ? [0, 1] : [track]).map(side => story(side, { fresh: party.placed })).join('');
    if (party.driverTurn) return page('Listen carefully', 'You’ll choose which track to hit when both are finished.', words, forward);
    if (both || !playing) return page('Look at the TV', 'The new prompts are on the tracks.', words, forward);
    if (author === team) return page('Read it out loud!', 'This one is your team’s. Sell it to ' + driver + '.', words, forward);
    return page('Your turn to listen', track === team ? 'The other team just made your track worse.' : 'The other team is trying to save its track.', words, forward);
  }
  if (phase === 'party-judge') {
    if (party.canJudge) return page(party.driverTurn ? 'Pull the lever' : 'Choose for the Driver', 'Hear both teams out, then tap the track to hit.',
      `<div class="fork-levers">${state.teams.map((side, track) => `<section style="--fork-team:${side.color}"><p class="fork-cab-story">${sentence(party, track, escape)}</p>
        <button type="button" class="fork-judge-choice" data-action="fork-judge" data-track="${track}">Hit ${lettersOf(track)}</button></section>`).join('')}</div>`);
    return page(playing ? 'Plead your case!' : 'Watch the Driver', playing ? `Tell ${driver} why ${lettersOf(1 - team)} should be hit, not yours.` : driver + ' is about to choose.', playing ? story(team) + story(1 - team) : '');
  }
  if (phase === 'party-reveal') {
    const safe = party.saved === team, forward = button(state.index + 1 < state.total ? 'Next round' : 'Final results');
    return page(party.driverTurn ? `You hit ${lettersOf(party.hit)}` : !playing ? `${lettersOf(party.hit)} is hit!` : safe ? 'You’re safe!' : 'Splat!',
      party.driverTurn ? `${lettersOf(party.saved)} gets a point each.` : !playing ? '' : safe ? 'One point for you.' : `${driver} hit your track. No points this time.`,
      playing && safe ? '<b class="fork-plus" aria-hidden="true">+1</b>' : trolley, forward);
  }
  if (phase === 'finished') return page('The end of the line', '', partyFinale(state, { host: false, escape, variant: 'tracks' }), canControl ? `<div class="actions">${replayButtons(state, icons)}</div>` : '<p class="fork-do">Stay here for a rematch or return to the homepage.</p>');
  return '';
}

export function forkView(state, { host, canControl = host, escape, icons, replayButtons, reply }) {
  if (state.party?.type !== 'fork') return '';
  return host ? tvView(state, { escape, icons, replayButtons }) : phoneView(state, { canControl, escape, icons, replayButtons, reply });
}
