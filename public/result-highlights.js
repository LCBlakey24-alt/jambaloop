import { computerTag } from './player-face.js';

// Static decoration only. The stylesheet loads the rendered turn when a cup is actually shown.
export const nightCup = '<span class="night-cup" aria-hidden="true"></span>';

// Present the scores supplied by the room, never recompute the winner from a UI vote.
function finalNames(names, escape) {
  const shown = names.slice(0, 3).map(escape);
  return shown.join(' · ') + (names.length > shown.length ? ` + ${names.length - shown.length} more` : '');
}
export function winnerBanner(state, escape) {
  const teamFinish = state.mode === 'board' || state.playStyle === 'teams';
  const ranked = state.players ?? [];
  const top = ranked[0];
  const rankedByServer = Number.isSafeInteger(top?.rank) && top.rank > 0;
  const leaders = top ? ranked.filter(player => rankedByServer ? player.rank === 1
    : player.score === top.score && player.lives === top.lives && (player.pace ?? 0) === (top.pace ?? 0)) : [];
  const teams = (state.teams ?? []).filter(team => state.teamWinners?.includes(team.id));
  const winners = teamFinish ? teams.map(team => state.playStyle === 'individual' ? team.name : 'Team ' + team.name)
    : leaders.map(player => player.name);
  if (!winners.length) return '';
  const label = winners.length === 1 ? (teamFinish && state.playStyle !== 'individual' ? 'WINNING TEAM' : 'GAME WINNER') : 'SHARED VICTORY';
  // In survival modes several players can share a placing with different point totals.
  const splitScores = leaders.some(player => player.score !== top.score);
  const score = teamFinish
    ? teams[0].finish ? teams.length === 1 ? teams[0].finish : 'Final team standings'
    : teams.length === 1 && Number.isFinite(teams[0].score) ? teams[0].score.toLocaleString('en-GB') + (teams[0].captain ? (teams[0].score === 1 ? ' round win' : ' round wins') : ' points') : 'Final team standings'
    : top.finish ? leaders.length === 1 ? top.finish : 'Shared first place'
    : splitScores ? 'Shared first place'
    : top.score.toLocaleString('en-GB') + ' points' + (leaders.length === 1 && ranked[1] && ranked[1].score === top.score && ranked[1].lives === top.lives ? ' · level on points, won on speed' : '');
  return `<div class="results-winner-banner" role="note">
    <span class="results-winner-mark" aria-hidden="true">${nightCup}</span>
    <div class="results-winner-copy"><small>${label}</small>
      <strong>${finalNames(winners, escape)}</strong>
      <span>${score}</span>
    </div></div>`;
}

export function playerFinish(state, escape = String) {
  const rank = state.rank;
  const count = state.playerCount;
  const points = state.player?.score ?? 0;
  if (!Number.isInteger(rank) || rank < 1 || !Number.isInteger(count) || count < 1) return '';
  // Knockout has no points: its card shows the hearts left, or the question it ended on. Hot Potato's shows the catches.
  const { lives, finish } = state.player ?? {};
  const bowled = state.mode === 'strike' && finish?.match(/^(\d+) (\w+)$/);
  const caught = lives === undefined && state.mode !== 'strike' && finish?.match(/^\d+/)?.[0];
  const race = state.mode === 'quizrace' && finish?.match(/^([\d.]+)(%| s)$/);
  const scoreCard = race ? `<div><small>${race[2] === '%' ? 'YOU GOT TO' : 'YOUR TIME'}</small><strong>${race[2] === '%' ? finish : race[1]}</strong><span>${race[2] === '%' ? 'of the way' : 'seconds'}</span></div>`
    : bowled ? `<div><small>YOU GOT</small><strong>${bowled[1]}</strong><span>${bowled[2]}</span></div>`
    : state.mode === 'strike' && finish ? `<div><small>YOU WERE</small><strong>${escape(finish)}</strong><span>this time</span></div>`
    : finish && lives === undefined ? `<div><small>${caught ? 'YOU WERE CAUGHT' : 'YOUR POTATO'}</small><strong>${caught || escape(finish)}</strong><span>${caught ? caught === '1' ? 'time' : 'times' : 'this time'}</span></div>`
    : finish ? `<div><small>${lives > 0 ? 'YOUR HEARTS' : 'YOU LASTED'}</small><strong>${lives > 0 ? lives : finish.match(/\d+/)?.[0] ?? '–'}</strong><span>${lives > 0 ? 'left' : 'questions'}</span></div>`
    : `<div><small>${state.teams?.length ? 'YOUR SCORE' : 'TOTAL SCORE'}</small><strong>${points.toLocaleString('en-GB')}</strong><span>points</span></div>`;
  // In a team game the team result decides who won, so the phone leads with the team's finish (an individual
  // "#1" beside a lost team result read as a win). The player's own rank stays in the scorecard below.
  const team = Array.isArray(state.teams) && state.teams.length ? state.teams[state.player?.team] : undefined;
  if (team && Array.isArray(state.teamWinners)) {
    const won = state.teamWinners.includes(team.id);
    const place = 1 + state.teams.filter(other => other.score > team.score).length;
    // Board Race (position), Knockout (players left) and Quiz Race (race placings) are not ranked by score, so a
    // losing team there is not given a number the phone cannot work out.
    const unranked = ['board', 'knockout', 'quizrace'].includes(state.mode);
    const finish = won ? (state.teamWinners.length > 1 ? 'Joint' : 'Won') : unranked ? 'Not this time' : '#' + place;
    // Solo Board Race gives each player a piece of their own, held as a team of one.
    const solo = state.playStyle === 'individual';
    const first = state.teams.find(other => other.id === state.teamWinners[0]);
    const winner = state.teamWinners.length > 1 ? `${state.teamWinners.length} ${solo ? 'players' : 'teams'} shared it`
      : first?.name ? `${solo ? '' : 'Team '}${escape(first.name)} won` : '';
    const detail = won ? (state.teamWinners.length > 1 ? 'shared the win' : solo ? 'you won the race' : 'your team won') : unranked ? winner : `of ${state.teams.length} teams`;
    return `<div class="results-player-finish" role="note" aria-label="${solo ? 'Your finish' : "Your team's finish"} and your score">
    <div><small>${solo ? 'YOUR RACE' : 'YOUR TEAM'}</small><strong>${finish}</strong><span>${detail}</span></div>
    ${scoreCard}
  </div>`;
  }
  return `<div class="results-player-finish" role="note" aria-label="Your final position and score">
    <div><small>YOUR FINISH</small><strong>#${rank}</strong><span>of ${count} ${count === 1 ? 'player' : 'players'}</span></div>
    ${scoreCard}
  </div>`;
}

/** Who won, in one line for a phone. Teams come from the server; otherwise it is everyone in first place. */
function winnerLine(state, escape, place) {
  const teams = state.teams?.length && Array.isArray(state.teamWinners) ? state.teams.filter(team => state.teamWinners.includes(team.id)) : [];
  if (teams.length) return teams.length > 1 ? 'It’s a tie!' : (state.playStyle === 'individual' ? '' : 'Team ') + escape(teams[0].name) + ' wins!';
  const first = state.players.filter(player => place(player) === 1);
  return first.length === 1 ? escape(first[0].name) + ' wins!' : first.length === 2 ? first.map(player => escape(player.name)).join(' and ') + ' tie!' : 'It’s a tie!';
}

/**
 * A phone's results: one screen (owner, 23 December 2026). Your own place, your awards, the top three and what happens
 * next. The full standings and the answers are one tap away, never further down the page.
 */
export function phoneResults(state, { escape, avatarView, awards = '', canControl, place, replay = '', nextGame = '' }) {
  const top = state.players.slice(0, 3);
  return `<section class="game-panel phone-results"><h1 role="status">${state.rank === 1 && !state.teams?.length ? 'You won!' : winnerLine(state, escape, place)}</h1>
    ${playerFinish(state, escape)}${awards}
    <ol class="hand-top" aria-label="Top ${top.length}">${top.map(player => `<li${player.id === state.player?.id ? ' data-you' : ''}><b>${place(player)}</b>${avatarView(player, escape)}
      <span>${escape(player.name)}${computerTag(player)}</span><strong>${player.finish ?? player.score.toLocaleString('en-GB')}</strong></li>`).join('')}</ol>
    <div class="hand-after">${canControl ? `<div class="actions">${nextGame}${replay}</div>` : `<p class="status">${state.captainName ? escape(state.captainName) + ' is choosing' : 'The captain is choosing'} what’s next…</p>`}
      <button type="button" class="hand-all" data-action="phone-results">All results</button></div></section>`;
}
