import { showIdentity, showMark } from './show-identity.js';
import { modes } from './game-config.js';
import { avatarView } from './party-views.js';
import { crowdGrid } from './mascots.js';

const awardIcons = { fast: 'zap', slow: 'hourglass', correct: 'trophy', wrong: 'target', streak: 'flame', comeback: 'trending-up' };

// Owner, 22 and 23 December 2026: the awards and podium went by too fast, so each screen builds up, lands, and then
// stays long enough to read aloud and admire. `hold` is how long a screen teases before it tells; phones are told at
// the same moment. The TV's Next moves on early.
const introTime = 3200;
const podiumHold = 1600, podiumTime = 6200;
const winnerHold = 3000, winnerTime = 11000;
const awardHold = 2400, awardTime = 8400;
const listTime = rows => 3600 + rows * 450;
// A massive group (owner, 24 December 2026): reading out 300 names takes four minutes, so the TV reads the last 24
// before the podium and shows everybody else together. Up to 36 below the podium are still all read out.
const readAll = 36, readOut = 24, crowdTime = 8000;
/** One award to a screen: what it is for, a held breath, then who won it. */
const awardFrames = awards => awards.map((award, index) => (
  { awards: [award], number: index + 1, of: awards.length, rows: [], hold: awardHold, milliseconds: awardTime, sound: 'award' }));

/** Games with pages of their own that end like the quizzes do: the podium countdown, then the shared results page. */
export const sharedFinales = ['spotlight', 'brain', 'rare', 'moreless', 'gridgambit', 'edge', 'quizrace', 'strike'];

export function scoreReveal(phase, room) {
  if (!room.ceremony) return '';
  const finale = showIdentity(room.mode)?.finale ?? modes.find(([id]) => id === room.mode)?.[1];
  return `<section class="game-panel score-ceremony" id="score-ceremony" ${phase ? '' : 'hidden'}>
    <div class="eyebrow">${room.mode === 'knockout' ? 'FINAL STANDINGS' : 'FINAL SCORE REVEAL'}</div>
    ${finale ? `<div class="show-finale-identity">${showMark(room.mode)}<span>${finale}</span></div>` : ''}
    <div id="ceremony-frame"></div>
    <div class="ceremony-actions"><button class="button primary small" data-action="ceremony-next">Next</button>
      <button class="button outline small" data-action="ceremony-skip">Skip to full results</button></div></section>`;
}

export function revealFrames(players, awards = []) {
  let rank = 0;
  const ascending = players.map((player, index) => {
    // The server knows survival order and speed tiebreaks. Reconstructing a
    // place from points alone can contradict the phone and Game Night result.
    if (Number.isSafeInteger(player.rank) && player.rank > 0) rank = player.rank;
    else if (!index || player.score !== players[index - 1].score || player.lives !== players[index - 1].lives) rank = index + 1;
    return { player, rank };
  }).reverse();
  const leading = ascending.slice(-3);
  const below = ascending.slice(0, -3), crowd = below.length > readAll ? below.slice(0, -readOut) : [];
  const remaining = below.slice(crowd.length);
  const frames = [{ label: /\d s$/.test(players[0]?.finish ?? '') ? 'The chequered flag!' : players[0]?.finish ? 'The dust has settled' : 'The scores are in', rows: [], milliseconds: introTime, sound: 'intro' }];
  if (crowd.length) frames.push({ label: 'What a crowd!', rows: crowd, crowd: true, milliseconds: crowdTime, sound: 'list' });
  for (let index = 0; index < remaining.length; index += 12) {
    const rows = remaining.slice(index, index + 12);
    frames.push({ label: 'The countdown begins', rows, milliseconds: listTime(rows.length), sound: 'list' });
  }
  const joint = leading.filter(row => row.rank === 1).length > 1;
  for (const [index, row] of leading.entries()) {
    const first = row.rank === 1;
    // The podium fills up: those already named stay standing on it.
    frames.push({ label: first ? joint ? 'Sharing first place…' : 'And the winner is…' : 'On the podium', rows: [row], stand: leading.slice(0, index + 1), places: leading.length,
      hold: first ? winnerHold : podiumHold, milliseconds: first ? winnerTime : podiumTime, sound: first ? 'winner' : 'podium' });
  }
  frames.push(...awardFrames(awards));
  return frames;
}

export function showdownFrames(teams, awards = []) {
  const ordered = [...teams].sort((a,b) => b.score - a.score);
  const podium = [];
  for (const [index, team] of ordered.entries()) {
    const last = podium.at(-1);
    if (last && last[0].team.score === team.score) last.push({team, rank:last[0].rank});
    else podium.push([{team, rank:index + 1}]);
  }
  const frames = [{label:'The team scores are in', rows:[], milliseconds:introTime, sound:'intro'}];
  for (const rows of podium.reverse()) {
    const first = rows[0].rank === 1;
    frames.push({label:first ? (rows.length === 1 ? 'Winning team' : 'Shared victory') : 'Team standings', rows,
      hold:first ? winnerHold : podiumHold, milliseconds:first ? winnerTime : podiumTime + (rows.length - 1) * 800, sound:first ? 'winner' : 'podium'});
  }
  frames.push(...awardFrames(awards));
  return frames;
}

/** The step showing now, by the server's own clock for this show; -1 once it is over. */
export const currentFrame = (ceremony, now) => ceremony.steps.findIndex(end => now - ceremony.starts < end);

export function frameView(frame, escape, icons) {
  if (frame.awards) return awardSlide(frame, escape, icons);
  if (!frame.rows.length) return `<div class="ceremony-slide ceremony-intro"><span aria-hidden="true">✦</span><h1>${frame.label}</h1></div>`;
  if (frame.stand) return standView(frame, escape);
  if (frame.crowd) return crowdView(frame, escape);
  const rows = frame.rows.map(({ player, team, rank }, index) => team ? `<li style="--appear:${index}">
    <span class="ceremony-rank">#${rank}</span><strong>Team ${escape(team.name)}</strong>
    <span>Captain ${escape(team.captain)}</span><span>${team.score} round ${team.score === 1 ? 'win' : 'wins'}</span></li>` : `<li style="--appear:${Math.min(index, 9)}">
    <span class="ceremony-rank">#${rank}</span>${avatarView(player, escape, rank === 1 ? 'happy' : '')}<strong>${escape(player.name)}</strong>
    <span>${player.finish ?? player.score.toLocaleString() + ' pts'}</span></li>`).join('');
  return `<div class="ceremony-slide ${frame.rows.length === 1 ? 'ceremony-spotlight' : ''} ${frame.rows[0].rank === 1 ? 'ceremony-winner' : ''}">
    <h2>${frame.label}</h2><ol class="ceremony-ranks">${rows}</ol></div>`;
}

/** Everybody below the read-out places, all at once. Nobody is shown up for coming last: their place is on their phone. */
function crowdView({ label, rows }, escape) {
  const { cols, face } = crowdGrid(rows.length, 88, 24);
  return `<div class="ceremony-slide ceremony-crowd"><h2>${label}</h2><ul style="--cols:${cols};--face:calc(${face}*var(--u,1vw))">${rows.map(({ player }) => `<li>${avatarView(player, escape)}<span class="sr-only">${escape(player.name)}</span></li>`).join('')}</ul>
    <p>${rows.length} players. Your place is on your phone.</p></div>`;
}

const place = rank => ['1st', '2nd', '3rd'][rank - 1] ?? `${rank}th`;

/** The podium: third on the right, second on the left, the winner in the middle. A block waits empty until its name is read. */
function standView(frame, escape) {
  // Countdown order is third, second, first; a two-player game has no third block.
  const spots = ['third', 'second', 'first'].slice(3 - frame.places);
  return `<div class="ceremony-slide ceremony-podium${frame.sound === 'winner' ? ' ceremony-winner' : ''}">
    <h2>${frame.label}</h2><ol class="ceremony-stand" data-places="${frame.places}">${spots.map((spot, index) => {
      const row = frame.stand[index], fresh = index === frame.stand.length - 1;
      return `<li data-spot="${spot}"${row ? fresh ? ' data-fresh' : ' data-named' : ' data-empty'}>${row ? `<span class="stand-player">${avatarView(row.player, escape, 'happy')}
        <strong>${escape(row.player.name)}</strong><span class="stand-score">${row.player.finish ?? row.player.score.toLocaleString('en-GB') + ' pts'}</span></span><b class="stand-rank">${place(row.rank)}</b>` : '<b class="stand-rank" aria-hidden="true">?</b>'}</li>`;
    }).join('')}</ol></div>`;
}

/** One award on the TV: its name and reason first, then who won it. */
function awardSlide({ awards: [award], number, of }, escape, icons) {
  const extra = award.tied - award.people.length;
  return `<div class="ceremony-slide ceremony-award" data-award="${award.id}"><p class="award-count">Award ${number} of ${of}</p>
    <span class="award-medal" aria-hidden="true">${icons(awardIcons[award.id])}</span><h1>${award.title}</h1><p class="award-reason">${award.label}</p>
    <div class="award-people" data-count="${award.people.length}">${award.people.map(person => `<span class="award-person">${avatarView(person, escape, 'happy')}<strong>${escape(person.name)}</strong></span>`).join('')}${
      extra > 0 ? `<span class="award-more">and ${extra} more</span>` : ''}</div>
    <p class="award-value">${escape(award.value)}</p></div>`;
}

/**
 * What a phone shows while the TV gives the results: eyes up until its own place is read out, then that place on its
 * own, then (once the TV has named the winner) everything.
 */
export function finaleStage(finale, now) {
  if (!finale || finale.skipped) return 'full';
  const elapsed = now - finale.starts;
  return elapsed >= finale.scores ? 'full' : elapsed >= finale.place ? 'place' : 'wait';
}
export function finalePhone(state, stage, { escape, icons, finish, canControl }) {
  return `<section class="game-panel finale-phone" data-finale="${stage}">${avatarView(state.player, escape, stage !== 'wait' && state.rank <= 3 ? 'happy' : '')}
    ${stage === 'wait' ? '<h1 role="status">Eyes on the TV!</h1><p>The final scores are on the big screen.</p>'
      // The server gives a winner their place only as the TV names them, so "You won!" is never early.
      : `<h1 role="status"${state.rank === 1 ? ' class="you-won"' : ''}>${state.rank === 1 ? 'You won!' : escape(state.player.name)}</h1>${finish}${state.rank === 1 ? '' : '<p>Now watch who wins…</p>'}`}
    ${canControl ? `<div class="actions"><button class="button outline" data-action="ceremony-skip">Skip to full results ${icons('arrow-right')}</button></div>` : ''}</section>`;
}

/** This player's own awards, kept on their results page. */
export const ownAwardShelf = (awards, icons) => awards?.length ? `<section class="own-awards" aria-label="Your awards"><h2>Your ${awards.length === 1 ? 'award' : 'awards'}</h2>
  ${awards.map(award => `<button type="button" class="own-award" data-action="award-open" data-award="${award.id}"><span class="award-medal" aria-hidden="true">${icons(awardIcons[award.id])}</span>
    <span><strong>${award.title}</strong><small>${award.label} · ${award.value}</small></span></button>`).join('')}</section>` : '';

/** An award landing on its winner's phone, full screen, until they put it away. */
export function awardMoment(award, player, { escape, icons, left = 0 }) {
  return `<div class="award-moment-card"><p class="award-count">You won an award!</p><span class="award-medal" aria-hidden="true">${icons(awardIcons[award.id])}</span>
    <h1 id="award-moment-title">${award.title}</h1><p class="award-reason">${award.label}</p><p class="award-value">${escape(award.value)}</p>
    <p class="award-winner">${avatarView(player, escape, 'happy')}<strong>${escape(player.name)}</strong></p>${award.tied > 1 ? `<p class="award-shared">Shared with ${award.tied - 1} ${award.tied === 2 ? 'other' : 'others'}</p>` : ''}
    <button type="button" class="button primary" data-award-close>${left ? 'Next award' : 'Lovely, thanks!'}</button></div>`;
}

/** An award many people share names two of them, so that "and 109 more" is never cut off. */
const sharedNames = award => award.names.slice(0, award.tied > award.names.length ? 2 : undefined);
export function awardView(awards, escape, icons) {
  if (!awards?.length) return '';
  return `<section class="game-panel awards-panel" aria-label="Round awards"><div class="eyebrow">GAME NIGHT HONOURS</div><h2>The awards</h2>
    <div class="award-grid">${awards.map(award => `<article class="award-card" data-award="${award.id}">
      <span class="award-icon" aria-hidden="true">${icons(awardIcons[award.id])}</span>
      <div><h3>${award.title}</h3><small>${award.label} · ${escape(award.value)}</small>
      <strong>${sharedNames(award).map(escape).join(', ')}${award.tied > sharedNames(award).length ? ' and ' + (award.tied - sharedNames(award).length) + ' more' : ''}</strong></div>
    </article>`).join('')}</div></section>`;
}
