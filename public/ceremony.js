import { showIdentity, showMark } from './show-identity.js';
import { modes } from './game-config.js';
import { avatarView } from './party-views.js';

const awardIcons = { fast: 'zap', slow: 'hourglass', correct: 'trophy', wrong: 'target', streak: 'flame', comeback: 'trending-up' };

// Owner, 22 December 2026: the awards and podium went by too fast to read. Each screen now stays long enough to read
// everything on it aloud, and Next moves on early.
const introTime = 2600;
const podiumTime = 4500;
const winnerTime = 7000;
const awardsPerSlide = 2;
const listTime = rows => 3000 + rows * 420;
const awardTime = awards => 2800 + awards * 2000;
/** The honours, two to a screen, so each name and its reason can be read from the sofa. */
const awardFrames = awards => Array.from({length: Math.ceil(awards.length / awardsPerSlide)}, (_, slide) => {
  const shown = awards.slice(slide * awardsPerSlide, (slide + 1) * awardsPerSlide);
  return { awards: shown, rows: [], milliseconds: awardTime(shown.length), sound: 'award' };
});

export function scoreReveal(phase, room) {
  if (!room.ceremony) return '';
  const finale = showIdentity(room.mode)?.finale ?? modes.find(([id]) => id === room.mode)?.[1];
  return `<section class="game-panel score-ceremony" id="score-ceremony" ${phase ? '' : 'hidden'}>
    <div class="eyebrow">FINAL SCORE REVEAL</div>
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
  const remaining = ascending.slice(0, -3);
  const frames = [{ label: 'The scores are in', rows: [], milliseconds: introTime, sound: 'intro' }];
  for (let index = 0; index < remaining.length; index += 12) {
    const rows = remaining.slice(index, index + 12);
    frames.push({ label: 'The countdown begins', rows, milliseconds: listTime(rows.length), sound: 'list' });
  }
  for (const row of leading) {
    frames.push({ label: row.rank === 1 ? 'The top score' : 'On the podium', rows: [row],
      milliseconds: row.rank === 1 ? winnerTime : podiumTime, sound: row.rank === 1 ? 'winner' : 'podium' });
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
      milliseconds:first ? winnerTime : podiumTime + (rows.length - 1) * 800, sound:first ? 'winner' : 'podium'});
  }
  frames.push(...awardFrames(awards));
  return frames;
}

/** How much of the reveal is left on the frame showing now: Next moves on by this much. */
export function frameRemaining(frames, elapsed) {
  for (const frame of frames) {
    elapsed -= frame.milliseconds;
    if (elapsed < 0) return -elapsed;
  }
  return 0;
}

export function currentFrame(frames, elapsed) {
  for (const [index, frame] of frames.entries()) {
    elapsed -= frame.milliseconds;
    if (elapsed < 0) return index;
  }
  return -1;
}

export function frameView(frame, escape, icons) {
  if (frame.awards) return `<div class="ceremony-slide ceremony-awards">${awardView(frame.awards, escape, icons)}</div>`;
  if (!frame.rows.length) return `<div class="ceremony-slide ceremony-intro"><span aria-hidden="true">✦</span><h1>${frame.label}</h1></div>`;
  const rows = frame.rows.map(({ player, team, rank }, index) => team ? `<li style="--appear:${index}">
    <span class="ceremony-rank">#${rank}</span><strong>Team ${escape(team.name)}</strong>
    <span>Captain ${escape(team.captain)}</span><span>${team.score} round ${team.score === 1 ? 'win' : 'wins'}</span></li>` : `<li style="--appear:${Math.min(index, 9)}">
    <span class="ceremony-rank">#${rank}</span>${avatarView(player, escape)}<strong>${escape(player.name)}</strong>
    <span>${player.score.toLocaleString()} pts</span></li>`).join('');
  return `<div class="ceremony-slide ${frame.rows.length === 1 ? 'ceremony-spotlight' : ''} ${frame.rows[0].rank === 1 ? 'ceremony-winner' : ''}">
    <h2>${frame.label}</h2><ol class="ceremony-ranks">${rows}</ol></div>`;
}

export function awardView(awards, escape, icons) {
  if (!awards?.length) return '';
  return `<section class="game-panel awards-panel" aria-label="Round awards"><div class="eyebrow">GAME NIGHT HONOURS</div><h2>The awards</h2>
    <div class="award-grid">${awards.map(award => `<article class="award-card" data-award="${award.id}">
      <span class="award-icon" aria-hidden="true">${icons(awardIcons[award.id])}</span>
      <div><h3>${award.title}</h3><small>${award.label} · ${escape(award.value)}</small>
      <strong>${award.names.map(escape).join(', ')}${award.tied > award.names.length ? ' and ' + (award.tied - award.names.length) + ' more' : ''}</strong></div>
    </article>`).join('')}</div></section>`;
}
