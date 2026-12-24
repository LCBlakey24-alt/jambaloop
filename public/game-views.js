import { estimateRoundStake } from './answer-controls.js';
import {defaultPotatoSeconds,defaultRaceAnswerSeconds} from './play-controls.js';
import { assetUrl } from './asset-url.js';
import { awaySeatsView, captainPassButton, endedEarlyView } from './captain-cover-view.js';
import { settingUpLine } from './lobby-picker.js';
import {bandLabel,gradedModes,timerSummary,phaseSeconds,timeLabel,symbolGridSummary,wheelQuestionCount} from './play-controls.js';
import { boardRoute, boardPath, boardPathChoices, boardFinish, boardFork, boardMappedPosition, boardDuration, durationLabel, boardPowers } from './board-route.js';
import { avatarView } from './party-views.js';
import { crowdGrid } from './mascots.js';
import { computerLevel } from './player-face.js';
import { computerPlayersView } from './computer-players-view.js';
import { isComingSoon, categories, categoryName, modes, partyModes, minimumPlayers, capacityError, BOARD_PIECES, offerSummary, strikeGroupingLine, strikeSetupSummary } from './game-config.js';
import {requiredPlayers, teamPlayModes} from './team-play.js';
import { practicePlan } from './learning.js';
import { findSymbolSteps, launcherSteps } from './home-launcher.js';
import { loopFace, loopLines, loopSays } from './loop.js';
import { asksFacts, factsCheckedLabel } from './content-date.js';
import {contentUpdatedLabel} from './content-updates.js';
import {moreLessDifficultyLabel} from './more-less-settings.js';
import { rideOutcome } from './quiz-twists-view.js';
import { classicSentence, classicSteps, twistModes, usesTwists } from './quiz-twists.js';

const safeName = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export const pawnMarks = ['◆', '▲', '●', '■', '▬', '◯', '⬟', '▼'];
const pipCells = [[], [5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];

function dieBadge(value) {
  const pips = pipCells[value];
  const grid = Array.from({ length: 9 }, (_, index) => `<i${pips.includes(index + 1) ? ' class="pip"' : ''}></i>`).join('');
  return `<span class="die-badge" aria-hidden="true">${grid}</span>`;
}

export function rollRecap(state, forStage = false) {
  const motion = state.motion;
  if (!motion) return '';
  const board = state.mode === 'board';
  const team = state.teams[state.activeTeam];
  const dice = board ? [motion.die] : motion.dice;
  // Playing as individuals, the piece is a person, not a team.
  const summary = board ? `${state.playStyle === 'individual' ? '' : 'Team '}${safeName(team.name)} rolled ${motion.die} · ${categoryName(motion.category)}` : `Rolled ${dice.join(' + ')} = ${motion.sum}`;
  const outcome = board ? `Space ${motion.to} of ${boardFinish(state.boardLength,motion.pathChoice)} · Level ${motion.difficulty}/6${motion.pathMultiplier === 2 ? ' · POWER ×2 for active team' : motion.pathChoice === 'questions' ? ' · QUESTION TRAIL' : ''}${forStage ? ' · ' + motion.points + ' base pts' : ''}${motion.reward ? ' · collected ' + powerOf(motion.reward).name.toUpperCase() : ''}${state.questionRefreshed ? ' · NEW QUESTION played by ' + safeName(state.questionRefreshed) : ''}`
    : motion.ride !== undefined ? rideOutcome(motion) : `×${motion.multiplier} points`;
  return `<div class="roll-recap ${forStage ? 'stage-score' : board ? 'turn-info' : 'roll-result'}"${team ? ` style="--roll-accent:${team.color}"` : ''}>
    <div class="roll-faces">${dice.map(dieBadge).join('')}</div><div><strong>${summary}</strong><small>${outcome}</small></div>${board ? powersInPlay(state) : ''}</div>`;
}

const powerOf = id => boardPowers.find(power => power.id === id);

/** What has been played on the live question, for everyone to see on the TV. */
function powersInPlay(state) {
  const chips = state.teams.flatMap(team => [
    ...(team.armed?.points ? [`<i class="power-chip is-armed" style="--chip:${team.color}">×2 POINTS · ${safeName(team.name)}</i>`] : []),
    ...(team.halved ? [`<i class="power-chip is-hit" style="--chip:${team.color}">½ POINTS · ${safeName(team.name)}</i>`] : []),
  ]);
  return chips.length ? `<div class="powers-in-play" role="status"><span>IN PLAY</span>${chips.join('')}</div>` : '';
}
/** Small chips for the power-ups a team is holding, has in play, or has had played on it. */
const tinyPower = { fifty: '50/50', skip: 'NEW Q', points: '×2', half: '½' };
function powerChips(team, tight = false) {
  if (!team.powers) return '';
  const chips = [
    ...(team.armed?.points ? [`<i class="power-chip is-armed" title="Double Points: in play">${tight ? '×2' : '×2 POINTS'} ▶</i>`] : []),
    ...(team.halved ? [`<i class="power-chip is-hit" title="Half Points: played on this team">${tight ? '½' : '½ POINTS'} ▼</i>`] : []),
    ...boardPowers.filter(power => team.powers[power.id]).map(power => `<i class="power-chip" title="${power.name}">${tight ? tinyPower[power.id] : power.short}${team.powers[power.id] > 1 ? ' ×' + team.powers[power.id] : ''}</i>`),
  ];
  return chips.length ? `<span class="team-powers">${chips.join('')}</span>` : '';
}

/** A phone's remote for its team's power-ups. Each button says when it can be played. */
export function powerBar(state, team) {
  if (!team?.powers) return '';
  const held = boardPowers.filter(power => team.powers[power.id]);
  const solo = state.playStyle === 'individual';
  const notes = `${team.armed?.points ? `<p class="power-note is-good" role="status">Double Points is in play for ${solo ? 'you' : 'your team'}.</p>` : ''}${team.halved ? `<p class="power-note is-bad" role="status">${safeName(state.teams[team.halved.by]?.name ?? 'A rival')} has put ${solo ? 'you' : 'your team'} on half points for the next question.</p>` : ''}`;
  if (!held.length) return `<section class="game-panel power-bar is-empty"><div class="eyebrow">POWER-UPS</div>${notes}<p>Land exactly on a corner to collect one.</p></section>`;
  const live = state.phase === 'question';
  const fourAnswers = state.question?.type === 'choice' && state.question.options?.length >= 4;
  const answered = state.selection !== undefined;
  return `<section class="game-panel power-bar"><div class="eyebrow">${solo ? 'YOUR POWER-UPS' : 'YOUR TEAM’S POWER-UPS'}</div>${notes}${held.map(power => {
    const count = team.powers[power.id];
    const title = `<div><strong>${power.name}${count > 1 ? ' ×' + count : ''}</strong><small>${power.detail}</small></div>`;
    if (power.id === 'half') {
      const rivals = state.teams.filter(rival => rival.id !== team.id);
      return `<div class="power-row is-target">${title}<div class="power-targets">${rivals.map(rival => `<button type="button" class="button primary" data-action="board-power" data-power="half" data-target="${rival.id}"${rival.halved ? ' disabled' : ''}>${rival.halved ? safeName(rival.name) + ': already halved' : 'Halve ' + safeName(rival.name)}</button>`).join('')}</div></div>`;
    }
    const blocked = power.id === 'points' ? (team.armed?.points ? 'In play' : live && answered ? 'Too late' : '')
      : power.id === 'fifty' ? (!live ? 'Needs a question' : !fourAnswers ? 'Four answers only' : state.removedOptions ? 'Used' : answered ? 'Too late' : '')
      : (!live ? 'Needs a question' : '');
    return `<div class="power-row">${title}<button type="button" class="button primary" data-action="board-power" data-power="${power.id}"${blocked ? ' disabled' : ''}>${blocked || 'Use now'}</button></div>`;
  }).join('')}</section>`;
}

export function teamList(state, personalTeam, compact = false) {
  const showScores = state.phase === 'finished' || (state.scoreInterval ?? 1) === 1;
  return `<div class="board-teams ${compact ? 'compact-teams' : ''} ${state.teams.length > 3 ? 'many-teams' : ''}">${state.teams.map(team => `<div class="board-team ${team.id === state.activeTeam ? 'active-team' : ''}" style="--team:${team.color}">
    <span class="team-mark" aria-hidden="true">${pawnMarks[team.id]}</span><span><strong>${safeName(team.name)}${team.id === personalTeam ? (state.playStyle === 'individual' ? ' · you' : ' · your team') : ''}</strong>
    <small>${team.position >= boardFinish(state.boardLength,team.pathChoice) ? 'Finished' : Math.round(boardMappedPosition(state.boardLength,team.position,team.pathChoice)*10)/10 + ' / ' + state.boardLength + (state.teams.length > 3 ? '' : ' towards finish')}${team.pathChoice ? ' · ' + (team.pathChoice === 'power' ? 'Power Lane' : 'Question Trail') : ''}${showScores ? ' · ' + team.score.toLocaleString() + ' pts' : ''}</small></span>
    ${showScores && state.phase === 'reveal' && team.roundPoints ? `<span class="team-bonus">+${team.roundPoints} pts</span>` : ''}${powerChips(team, state.teams.length > 3)}</div>`).join('')}</div>`;
}

export function boardView(state) {
  const route = boardRoute(state.boardLength, state.includeChristmas);
  const edge = state.boardLength / 8;
  const tiles = route.map(({ x, z, index, category, label, finish }) => {
    const entry = categories.find(([id]) => id === category);
    const tokens = state.teams.filter(team => Math.round(boardMappedPosition(state.boardLength,team.position,team.pathChoice)) === index);
    return `<div class="fallback-tile" data-landing="${index === state.motion?.to}" style="grid-area:${z + edge + 1}/${x + edge + 1};--tile:${entry?.[4] ?? '#fff0d4'}" title="${label}">
      <strong>${finish ? '⚑' : index || '✦'}</strong><small${(entry?.[5] ?? label).length > 8 ? ' data-long' : ''}>${entry?.[5] ?? label}</small>
      <span>${tokens.map(team => `<i style="--pawn:${team.color}">${pawnMarks[team.id]}</i>`).join('')}</span></div>`;
  }).join('');
  const label = state.motion ? `Race board, rolled ${state.motion.die}, landing on space ${state.motion.to}`
    : `Race board with ${state.boardLength} spaces`;
  return `<div class="board-stage race-stage" id="board-stage" role="img" aria-label="${label}">
    <div class="board-fallback" style="--board-grid:${edge * 2 + 1};--center-end:${edge * 2 + 1}" aria-hidden="true">${tiles}
    <div class="fallback-center"><strong>Board Race</strong><span>${state.boardLength} spaces · Fork ahead</span><small>POWER ×2 · QUIZ +4 tiles</small>
    ${state.motion ? dieBadge(state.motion.die) : ''}</div></div>
    <div class="board-fork-key" aria-hidden="true"><span class="power">Power ×2</span><span class="questions">Question Trail +4</span></div>
    ${rollRecap(state, true)}
  </div>`;
}

export function diceView(state) {
  const values = state.motion?.dice ?? [1, 6];
  return `<div class="board-stage dice-stage" id="board-stage" role="img" aria-label="${state.motion ? 'Rolled ' + values.join(' and ') : 'Two dice ready to roll'}">
    <div class="dice-fallback" aria-hidden="true">${values.map(dieBadge).join('')}</div>
    ${rollRecap(state, true)}
  </div>`;
}

const counted = (count, one, many = one + 's') => `${count} ${count === 1 ? one : many}`;

/** What kind of thing the Start and Continue buttons start: a race, a party game or a quiz. */
const gameNoun = mode => ['board', 'quizrace'].includes(mode) ? 'race' : partyModes.includes(mode) ? 'game' : 'quiz';

/** A potato clock in words: 1 minute, 90 seconds, 2 minutes ("90-second" as an adjective, never "1.5-minute"). */
/** Hot Potato set to Find the symbol: no questions, so no level, facts date or question steps. */
const findsSymbols = state => state.mode === 'potato' && state.potatoStyle === 'symbols';
const potatoClock = (seconds, adjective = false) => seconds % 60
  ? (adjective ? `${seconds}-second` : counted(seconds, 'second'))
  : (adjective ? `${seconds / 60}-minute` : counted(seconds / 60, 'minute'));

/** One short line on how a party game runs. Voting is mentioned only where players really vote. */
function partySummary(state) {
  const rounds = counted(state.total, 'round');
  switch (state.mode) {
    case 'strike': return strikeSetupSummary(state);
    case 'bank': return `First to ${state.bankTarget ?? 20} · ${counted(state.bankJokerCount ?? 2, 'Joker')} · last bank ${(state.bankTarget ?? 20) - 5}`;
    // The card tables play one battle or one hand, not "1 round" (home text audit, 12 December 2026).
    case 'relicriot': return `${state.relicBattle === 'teams' ? 'Heroes v Monsters' : 'Free-for-all'} · 2–30 players · crews above 12 · twelve characters · private hands`;
    case 'offer': return offerSummary(state.offerRules, state.playerCount);
    case 'colourcircuit': return '2–30 players · crews share a hand above 8 · seven cards each · private hands · first empty hand wins';
    case 'slamdeck': if (state.slamFormat === 'main-event') return mainEventSummary(state.mainEventRules);
      return `${state.slamMatch === 'title' ? 'Title match · until one holds every card' : 'Timed match · 15 bouts'} · ${state.slamBell === 'relaxed' ? 'relaxed bell' : '30-second bell'} · 2–30 players (stables from 9) · secret piles`;
    case 'gridgambit': return '2–30 individuals · everyone else plays along · six topics × six levels · 36 squares · 100–600 points per correct answer';
    case 'rare': return `${counted(state.total, 'unusual answer round')} · ${state.rareScoring === 'panel' ? 'UK research panel' : 'room rarity'} · host checks unrecognised answers`;
    case 'debate': return `Two speaking turns each · ${timeLabel(phaseSeconds(state,'speech',60))} per pitch · secret audience vote`;
    case 'moreless': return `${rounds} · ${moreLessDifficultyLabel(state.moreLessDifficulty)} · ${state.moreLessStyle === 'elimination' ? 'elimination' : 'points for each right call'}`;
    case 'topanswers': return `${counted(state.total, 'live room poll')} · choose then predict · 3+ players`;
    case 'brain': return `${counted(state.total, 'logic level')} · two lives each · points increase as you climb`;
    case 'potato': return (findsSymbols(state) ? 'Find the symbol to pass it · ' : '') + (state.potatoSeconds===0?'Untimed practice · host ends each potato · no winner or stars':state.total > 1 ? `${state.total} potatoes · ${potatoClock(state.potatoSeconds ?? defaultPotatoSeconds)} each · fewest catches wins` : `One shared ${potatoClock(state.potatoSeconds ?? defaultPotatoSeconds, true)} countdown`);
    case 'bluff': return `${rounds} · one secret bluff a round · ${state.bluffDiscussion ? 'discuss, then vote privately' : 'private voting'}`;
    case 'punchline': case 'cards': return `${rounds} · private voting`;
    case 'spotlight': return state.playerCount ? `${counted(state.playerCount * state.total, 'contestant round')} · ${counted(state.total, 'turn')} each` : `${counted(state.total, 'turn')} each as contestant`;
    case 'tracks': return `${state.playerCount ? counted(state.playerCount, 'round') : 'One round per player'} · rotating Trolley Driver`;
    case 'samepage': return `${rounds} · score by matching answers`;
    case 'sketch': return `${rounds} · one artist draws, everyone else guesses`;
    case 'bloodmoon': return 'Secret roles · vampires bite by night, the village votes by day';
    case 'catchup': return phaseSeconds(state,'turn',60)?'One side sets a target against the clock, the other chases it, then they swap':'Untimed legs · host or captain ends each leg · sides swap';
    case 'edge': return state.edgeStyle === 'pot' ? `Pot mode · about ${counted(state.total, 'turn')} · drop 3 counters, then answer to bank what fell`
      : `${counted(state.total, 'question')} · right answers win counters · take turns to drop them`;
    case 'shade': return 'One clue-giver a round, up to 8 rounds · three one-word clues a round';
    case 'dontlook': return 'Three rounds: speaking only, actions only, then anything goes';
    default: return rounds;
  }
}

/** How players are grouped. Said only where a game has teams or sides, or a team option this room left off. */
function groupingLine(state) {
  if (state.playStyle === 'teams') return `${state.teamCount} balanced teams · players automatically allocated`;
  if (state.mode === 'strike') return strikeGroupingLine(state);
  if (state.mode === 'bank') return '2–30 players · up to 12 alone, then six crews that take turns to call · the active player chooses on their phone';
  if (state.mode === 'offer') return '2–30 players · one contestant at a time · everyone else tips privately · teams above 12';
  if (state.mode === 'gridgambit') return 'Only the player whose turn it is can choose and answer';
  if (state.mode === 'board') return `Individual racers · up to ${BOARD_PIECES} pieces`;
  if (state.mode === 'dontlook') return 'Two teams with 4 or more players · 2 or 3 play as one group';
  if (state.mode === 'catchup') return 'Two sides · players split automatically';
  if (state.mode === 'edge') return 'Everyone plays individually · droppers take turns, starting one seat later each round · up to 12 players; Teams take up to 30';
  return teamPlayModes.includes(state.mode) ? 'Everyone plays individually' : '';
}

/** "Alex is choosing the settings", painted in place while a settings page is open (lobby-picker.js); empty otherwise. */
function settingUpNote(state, me, escape) {
  const line = settingUpLine(state, me);
  return `<p class="lobby-setting-up${line ? ' is-setting-up' : ''}" data-setting-up role="status"${line ? '' : ' hidden'}>${escape(line)}</p>`;
}

/** The chosen settings in one short line: topic, how many, how long and teams, or how a party game runs. */
export function settingsLine(state) {
  const teams = state.playStyle === 'teams' && state.mode !== 'tracks' ? `${state.teamCount} teams` : '';
  if (partyModes.includes(state.mode)) return [partySummary(state), teams].filter(Boolean).join(' · ');
  if (state.mode === 'quizrace') return `${state.raceLeague ? 'League of 3 races: short, medium and long' : `${{ short: 'Short', medium: 'Medium', long: 'Long' }[state.raceLength] ?? 'One'} race`} · ${state.raceQuestionSeconds === 0 ? 'no symbol timer' : (state.raceQuestionSeconds ?? defaultRaceAnswerSeconds('symbols')) + ' seconds a symbol'}`;
  const topic = state.quizTitle ? '' : state.difficulty === 'family' ? 'Family mix' : state.difficulty === 'challenge' ? 'Challenge mix'
    : state.category && !state.privateQuestions ? categoryName(state.category) : '';
  const band = gradedModes.includes(state.mode) && !state.quizTitle && state.questionDifficulty && state.questionDifficulty !== 'mixed' ? bandLabel(state.questionDifficulty).split(' · ')[0] : '';
  const count = state.mode === 'wayoff' ? 'Furthest guesses go out each round · last one standing' : counted(state.total, state.mode === 'board' ? 'max turn' : 'question');
  return [topic, band, count, state.seconds ? state.seconds + 's each' : 'No timer', teams].filter(Boolean).join(' · ');
}

/** Who the room is waiting for, in a few words. The captain presses Start, so they are never waited for. */
function readyLine(state, escape, readyText) {
  const names = state.notReady ?? [], left = state.notReadyCount ?? names.length;
  if (!left) return 'Everyone’s ready!';
  return left <= 2 && names.length === left ? `Waiting for ${names.map(escape).join(' and ')}` : readyText;
}

/**
 * The phone lobby: one screen, one thing to do (owner, 23 December 2026). Players say they are ready; the captain sees
 * who is still to come and starts. How to play and the captain's player list are pages of their own on this screen,
 * so nothing opens downwards past the edge of the phone.
 */
function phoneLobby(state, { page, escape, icons, game, start, steps, contentNotes, twistRules, customContinuation, minimum, canControl, inCup, peopleHere, readyText, modeName }) {
  const done = '<button type="button" class="button primary hand-done" data-action="lobby-page">Done</button>';
  if (page === 'how' && steps.length) return `<section class="game-panel hand-lobby" data-page="how"><h2>${loopFace()} How to play</h2>
    <ol class="hand-steps">${steps.map(step => `<li>${escape(step)}</li>`).join('')}</ol>
    ${contentNotes ? `<p class="phone-content-notes">${contentNotes}</p>` : ''}
    ${done}</section>`;
  if (page === 'players' && canControl) return `<section class="game-panel hand-lobby" data-page="players"><h2>Players</h2>
    ${inCup ? '' : computerPlayersView(state, { escape, modeName })}${awaySeatsView(state, { escape })}
    ${state.captainChoices?.length ? `<p class="hand-pass">You are the captain. ${captainPassButton(state)}</p>` : ''}${done}</section>`;
  const tool = (icon, label, action) => `<button type="button" class="button outline hand-tool" ${action}>${icons(icon)}<span>${label}</span></button>`;
  const tools = [steps.length ? tool('circle-help', 'How to play', 'data-action="lobby-page" data-page="how"').replace('</button>', loopFace() + '</button>') : '',
    canControl && !inCup ? tool('settings', 'Settings', 'data-action="configure"') + tool('layout-grid', 'Change game', 'data-action="picker-open"') : '',
    canControl ? tool('users', 'Players', 'data-action="lobby-page" data-page="players"') : ''].join('');
  const short = state.connected < minimum, all = !state.notReadyCount && peopleHere > 1;
  const line = short ? `Needs at least ${minimum} players` : peopleHere < 2 ? 'Waiting for more players' : readyLine(state, escape, readyText);
  const notes = [customContinuation ? `<span class="custom-quiz-note">${customContinuation}</span>` : '',
    twistRules ? `<span class="twist-rules-note">${escape(twistRules)}</span>` : ''].join('');
  return `<section class="game-panel hand-lobby" data-page="ready">
    <h2 class="hand-you">${avatarView(state.player, escape)}<span>${escape(state.player.name)}${state.isCaptain ? '<small>★ You’re the captain</small>' : ''}</span></h2>
    <div class="hand-game"><strong>${game}</strong><span class="lobby-settings-line">${escape(settingsLine(state))}</span>
      ${state.afterDark ? '<span class="lobby-after-dark">After Hours · adults only (18+)</span>' : ''}${notes}</div>
    ${settingUpNote(state, state.isCaptain ? 'captain' : undefined, escape)}
    <div class="hand-ready"${all && !short ? ' data-all-ready' : ''}>${canControl ? start
      : `<button type="button" class="button primary hand-ready-button" data-action="ready-toggle" aria-pressed="${Boolean(state.player.ready)}">${icons(state.player.ready ? 'circle-check' : 'circle')} ${state.player.ready ? 'You’re ready' : 'I’m ready'}</button>`}
      <p role="status">${line}${!canControl && !state.notReadyCount && !short && peopleHere > 1 ? ` ${state.captainName ? escape(state.captainName) + ' can start.' : ''}` : ''}</p></div>
    ${tools ? `<div class="hand-tools">${tools}</div>` : ''}
    <div class="room-install-offer" data-install-slot hidden></div></section>`;
}

/** The chosen game's written steps, for the rules this room plays. */
export const lobbySteps = state => twistModes.includes(state.mode) && !usesTwists(state.mode, state.classicRules) ? [...classicSteps[state.mode]]
  : findsSymbols(state) ? findSymbolSteps : launcherSteps(state.mode);

/** One line on how the chosen game is played, for the rules this room uses. */
const howLine = (state, steps) => findsSymbols(state) || twistModes.includes(state.mode) && !usesTwists(state.mode, state.classicRules) || state.quizTitle
  ? steps.join(' ') : modes.find(([id]) => id === state.mode)?.[2] ?? steps.join(' ');

/** From here the waiting page shows faces alone: names would lie over each other. Each phone shows its own mascot. */
const crowdFrom = 31;

/**
 * The TV's ready screen (owner, 23 December 2026: "simplify the ready screen for each game"): the game, one line on how
 * it is played, the code, and who is ready. Everything else the TV can do is behind More.
 */
function readyTv(state, { escape, icons, game, start, steps, minimum, inCup, peopleHere, readyText, capacity }) {
  const seat = player => `<li data-connected="${player.connected}" data-ready="${Boolean(player.ready && player.connected)}">${avatarView(player, escape)}<span class="ready-name">${escape(player.name)}</span>${player.id === state.captainId ? '<small class="ready-tick is-captain"><span aria-label="Captain">★</span></small>' : ''}${player.computer
    ? `<small>Computer<span class="sr-only"> player, ${escape(computerLevel(player))}</span></small>` : player.connected ? player.ready && player.id !== state.captainId ? `<small class="ready-tick">✓<span class="sr-only">Ready</span></small>` : '' : '<small>Away</small>'}</li>`;
  const crowd = state.players.length >= crowdFrom;
  const seats = (players, columns, width = 64, height = 20) => { const grid = crowd && crowdGrid(players.length, width, height);
    return `<ul class="ready-faces" style="--cols:${grid ? `${grid.cols};--face:calc(${grid.face}*var(--u))` : columns}">${players.map(seat).join('')}</ul>`; };
  const teams = state.playStyle === 'teams' && state.players.length ? state.teamPreview ?? [] : [];
  const byId = new Map(state.players.map(player => [player.id, player]));
  const across = teams.length > 4 ? Math.ceil(teams.length / 2) : teams.length;
  const room = teams.length ? `<div class="ready-teams" style="--teams:${across}" data-rows="${teams.length > 4 ? 2 : 1}">${teams.map(team => {
    const members = team.members.map(member => byId.get(member.id)).filter(Boolean);
    return `<section style="--team:${team.color}"><h2>${escape(team.name)}${crowd ? ` · ${members.length}` : ''}</h2>${members.length ? seats(members, across > 3 ? Math.min(members.length, 2) : Math.max(Math.min(members.length, 3), Math.ceil(members.length / 3)), 64 / across - 3.6, teams.length > 4 ? 6 : 16) : ''}</section>`;
  }).join('')}</div>`
    : state.players.length ? seats(state.players, state.players.length <= 6 ? Math.max(4, state.players.length) : state.players.length <= 14 ? Math.ceil(state.players.length / 2) : Math.ceil(state.players.length / 3))
    : '<p class="ready-empty">Scan the code to join</p>';
  const short = state.connected < minimum, all = !short && !state.notReadyCount && peopleHere > 0;
  const line = capacity || (!state.players.length ? '' : short ? `Needs at least ${minimum} players` : all
    ? `Everyone’s ready!${state.captainName ? ` ${escape(state.captainName)} can start.` : ''}` : readyLine(state, escape, readyText));
  // Catch Up's settings line repeats how it is played, which is already the line above it.
  const legs = state.mode === 'catchup' && phaseSeconds(state, 'turn', 60), chosen = legs ? `${legs}-second turns` : settingsLine(state);
  const address = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/)/i.test(state.joinUrl || '') ? 'Phones cannot reach this address yet. Press More.' : `or go to ${escape(new URL(state.joinUrl).host)}`;
  const extra = state.computers?.canFill || (short && state.computers?.supported && state.computers.canAdd)
    ? state.computers.canFill ? '<button type="button" class="button outline" data-action="computer-fill">Fill with bots</button>'
      : '<button type="button" class="button outline" data-action="computer-add" data-level="medium">Add a computer player</button>' : '';
  return `<section class="ready-tv" data-page="ready" data-players="${crowd ? 'crowd' : state.players.length > 14 ? 'many' : state.players.length > 6 ? 'some' : 'few'}">
    <header>${inCup ? `<p class="ready-cup">${escape(state.cup.name)} · Game ${state.cup.current + 1} of ${state.cup.slots.length}</p>` : ''}${endedEarlyView(state, { escape, modeName: id => modes.find(([key]) => key === id)?.[1] })}
      <h1>${game}</h1>${state.afterDark ? '<p class="ready-settings"><span class="lobby-after-dark">After Hours · adults only (18+)</span></p>' : ''}
      ${loopSays(loopLines(state, howLine(state, steps)), { escape, className: 'ready-how' })}</header>
    <div class="ready-join"><img class="qr" src="${state.qr}" alt="QR code to join room ${state.code}"><p>Join on your phone</p><strong class="room-code">${state.code}</strong><small>${address}</small></div>
    <div class="ready-room">${room}${crowd ? `<p class="ready-latest">Just joined <strong>${state.players.slice(-3).reverse().map(player => escape(player.name)).join(', ')}</strong></p>` : ''}<p class="ready-line" role="status"${all ? ' data-all-ready' : ''}>${line}</p>${settingUpNote(state, 'tv', escape)}</div>
    <div class="ready-bar"><button type="button" class="button outline" data-action="lobby-page" data-page="more">More</button><span class="lobby-settings-line">${escape(chosen)}</span>${extra}${inCup ? ''
      : `<button type="button" class="button outline" data-action="picker-open">Change game</button><button type="button" class="button outline change-settings" data-action="configure">Settings</button>`}${start}</div></section>`;
}

export function lobbyView(state, { host, escape, icons, modeName, page = '' }) {
  const canControl = host || state.isCaptain;
  const inCup = state.cup?.status === 'active';
  const help = state.quizTitle || !host ? '' : `<button class="button outline" data-action="help" data-mode="${state.mode}">${icons('circle-help')} How to play</button>`;
  const minimum = requiredPlayers(state.mode,state.playStyle,state.teamCount,minimumPlayers(state.mode));
  const start = `<button class="button primary" data-action="advance" ${state.connected < minimum || isComingSoon(state.mode) ? 'disabled' : ''}>${isComingSoon(state.mode) ? 'Coming Soon' : 'Start ' + gameNoun(state.mode) + ' ' + icons('play')}</button>`;
  // Practice only where it fits the game: its own walk-through, or the answer types this room asks.
  const plan = practicePlan(state);
  const practice = plan ? `<button class="button outline" data-action="practice">${plan.demo ? 'Try a practice round' : 'Practice answers'}</button>` : '';
  const captain = state.captainName ? `<p class="lobby-rule">Captain <strong>${escape(state.captainName)}</strong></p>` : '<p class="lobby-rule">The first player to join becomes captain.</p>';
  const game = escape(state.quizTitle || modeName(state.mode));
  const contentUpdate = contentUpdatedLabel(state);
  const customContinuation = state.mode === 'knockout' && state.quizTitle
    ? 'Your quiz starts the ladder; built-in questions follow if players remain.' : '';
  const party = partyModes.includes(state.mode);
  // Spin the Wheel and Dice Rally say which rules this room plays: the twist (default) or the classic rules.
  const twistRules = !twistModes.includes(state.mode) ? '' : usesTwists(state.mode, state.classicRules)
    ? (state.mode === 'wheel' ? 'Twist wheel · Double, Steal, Danger or Straight' : 'Bank or ride · choose privately before each roll') : classicSentence[state.mode];
  const screens = state.phoneView === 'answers' ? 'Answer controls only' : 'Question and answers';
  const race = state.mode === 'quizrace';
  const boardPlan = state.mode === 'board' ? boardDuration({ spaces: state.boardLength, pieces: state.teamCount, players: state.playerCount || state.teamCount, cap: state.total, seconds: state.seconds, autoReveal: state.autoReveal }) : undefined;
  // One short line of the chosen settings (owner, 22 December 2026). The other lines are still here for the settings
  // page's sake, but the TV keeps them behind the scenes (.lobby-detail in settings-page.css).
  const summary = `<div class="lobby-game"><span class="lobby-tile" aria-hidden="true"></span><div class="lobby-game-copy"><strong>${game}</strong>${state.afterDark ? '<small class="lobby-after-dark">After Hours · adults only (18+)</small>' : ''}<small class="lobby-settings-line">${escape(settingsLine(state))}</small>${race ? `<small class="lobby-detail">2–30 racers · ${escape(symbolGridSummary(state.raceDifficulty))} · ${state.raceQuestionSeconds === 0 ? 'no symbol timer' : (state.raceQuestionSeconds ?? defaultRaceAnswerSeconds('symbols')) + ' seconds each'} · ${state.raceLeague ? 'most league points wins' : 'first to finish wins'}</small>` : party ? '' : `<small class="lobby-detail">${state.privateQuestions ? 'Different questions on each phone' : 'Phones · ' + screens}</small>`}
    ${!race && !party && state.scoreInterval !== undefined ? `<small class="lobby-detail">${state.scoreInterval === 0 ? 'Leaderboard at the end' : state.scoreInterval === 1 ? 'Leaderboard after every question' : `Leaderboard every ${state.scoreInterval} ${state.mode === 'board' ? 'turns' : 'questions'}`}</small>` : ''}
    ${state.difficulty === 'family' ? '<small class="lobby-detail">Family mix · ages 8+</small>' : state.difficulty === 'challenge' ? '<small class="lobby-detail">Challenge mix</small>' : ''}${gradedModes.includes(state.mode) && !findsSymbols(state)?`<small class="lobby-detail">${escape(bandLabel(state.questionDifficulty))}</small>`:''}${timerSummary(state)?`<small class="lobby-detail">${escape(timerSummary(state))}</small>`:''}${state.mode==='sketch'?`<small class="lobby-detail">Drawing prompts: ${escape(({easy:'Easy',standard:'Medium',challenge:'Hard'})[state.sketchDifficulty]??'Mixed')}</small>`:''}
    ${!findsSymbols(state) && asksFacts(state.mode) && !state.quizTitle ? `<small class="facts-checked">${factsCheckedLabel()}</small>` : ''}
    ${contentUpdate ? `<small class="content-updated">${contentUpdate}</small>` : ''}
    ${customContinuation ? `<small class="custom-quiz-note">${customContinuation}</small>` : ''}
    ${twistRules ? `<small class="twist-rules-note lobby-detail">${escape(twistRules)}</small>` : ''}
    ${!race && state.scoring ? `<small class="lobby-detail">${estimateRoundStake(state.mode) || state.scoring.base + ' base pts'}${state.scoring.bonus ? ' · Up to +' + state.scoring.bonus + ' for speed' : ''}
      ${state.scoring.doubles === 'final' ? ' · Double scheduled finale' : state.scoring.doubles === 'third' ? ' · Double every third question' : ''}</small>` : ''}
    ${boardPlan && state.boardSpeed ? `<small class="lobby-detail">Up to +${state.boardSpeed}% for speed · Difficulty follows the die</small>` : ''}
    ${boardPlan ? `<small class="lobby-detail">${state.boardLength} spaces · ${boardPlan.teams} ${boardPlan.teams === 1 ? 'piece' : 'pieces'} · About ${durationLabel(boardPlan)}${state.playerCount ? '' : ' with ' + state.teamCount + ' players'}</small>` : ''}
    ${state.connected < minimum && party ? `<small class="lobby-need">Needs at least ${minimum} players</small>` : ''}${capacityError(state.mode, state.playStyle, state.playerCount ?? 0) ? `<small class="lobby-capacity" role="status">${escape(capacityError(state.mode, state.playStyle, state.playerCount))}</small>` : ''}${groupingLine(state) ? `<small class="lobby-detail">${groupingLine(state)}</small>` : ''}${state.autoReveal ? '<small class="auto-reveal-note lobby-detail">Auto-reveal is on</small>' : ''}</div></div>`;

  const publicInvite = host && /^https:\/\//.test(state.joinUrl||'');
  const joinOrigin = host ? new URL(state.joinUrl).origin : '';
  const joinOptions = host ? (state.joinOptions || []) : [];
  const localOnly = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/)/i.test(state.joinUrl || '');
  const joinSelector = joinOptions.length > 1 ? '<label class="join-address-label">Phone connection address<select data-join-origin aria-label="Choose the network address used in the QR code">' +
    joinOptions.map(option => '<option value="' + escape(option.origin) + '" ' + (option.origin === joinOrigin ? 'selected' : '') + '>' + escape(option.label) + '</option>').join('') + '</select></label>' : '';
  // People and computer players are counted apart: bots are always here and always ready, so the ready meter and
  // the "connected" count are about the people (computer players still count towards the minimum).
  const computerCount = state.computerCount ?? 0;
  const peopleHere = Math.max(0, (state.connected ?? 0) - computerCount);
  const readyCount = Math.max(0, (state.readyCount ?? 0) - computerCount);
  const readyText = `${readyCount} of ${peopleHere} ready`;
  const steps = lobbySteps(state);
  // Keep the instructions optional: returning players can simply press Ready.
  const contentNotes = [
    !findsSymbols(state) && asksFacts(state.mode) && !state.quizTitle ? `<span class="facts-checked">${factsCheckedLabel()}</span>` : '',
    contentUpdate ? `<span class="content-updated">${contentUpdate}</span>` : '',
  ].filter(Boolean).join('');
  if (!host) return phoneLobby(state, { page, escape, icons, game, start, steps, contentNotes, twistRules, customContinuation, minimum, canControl, inCup, peopleHere, readyText, modeName });

  if (page !== 'more') return readyTv(state, { escape, icons, game, start, steps, minimum, inCup, peopleHere, readyText,
    capacity: escape(capacityError(state.mode, state.playStyle, state.playerCount ?? 0) || '') });

  const people = state.players.filter(player => !player.computer);
  const transfer = people.length > 1 ? `<form id="captain-form" class="captain-form"><label>Change captain<select name="player">${people.map(player =>
    `<option value="${player.id}" ${player.id === state.captainId ? 'selected' : ''}>${escape(player.name)}</option>`).join('')}</select></label>
    <button class="button outline small" type="submit">Assign</button></form>` : '';
  return `<div class="more-tv"><header><h1>More</h1><button type="button" class="button primary" data-action="lobby-page">Back</button></header>
    <section class="game-panel more-game"><h2>This game</h2>${summary}<div class="actions">${help}${practice}</div></section>
    <section class="game-panel more-players"><h2>Players</h2>${transfer || captain}${inCup ? '' : computerPlayersView(state, { escape, modeName })}${awaySeatsView(state, { escape })}</section>
    <section class="game-panel more-join"><h2>Joining</h2>${publicInvite ? '' : '<p class="join-help">Phones must be on the <strong>same Wi-Fi</strong> as this laptop.</p>'}
      <p class="join-url" aria-label="Phone join link">${escape(state.joinUrl)}</p>${joinSelector}
      ${localOnly ? '<p class="join-warning" role="alert">This address works only on the laptop. Connect to Wi-Fi and restart the server to find a phone address.</p>' : ''}
      ${publicInvite ? '' : '<p class="join-help">If scanning fails, try another address or allow Node.js through Windows Firewall.</p>'}
      <div class="actions"><button class="button outline" data-action="copy">${icons('link')} Copy join link</button></div></section></div>`;
}

export function teamScoreboard(teams, personalId) {
  const ordered = [...teams].sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0) || b.score - a.score);
  const scale = Math.max(1, ordered[0]?.score ?? 0);
  return `<ol class="team-scoreboard">${ordered.map(team => {
    const rank = team.rank ?? ordered.findIndex(entry => entry.score === team.score) + 1;
    return `<li style="--team:${team.color};--share:${team.finish ? team.rank === 1 ? 100 : 0 : 100 * team.score / scale}%">
      <span class="scoreboard-rank">#${rank}</span>
      <div><strong>Team ${safeName(team.name)}${team.id === personalId ? ' · your team' : ''}</strong><small>${team.captain ? 'Captain ' + safeName(team.captain) + ' · ' : ''}${team.size} ${team.size === 1 ? 'player' : 'players'}</small></div>
      <div class="team-points"><strong>${team.finish ?? `${team.score.toLocaleString()} ${team.captain ? (team.score === 1 ? 'round win' : 'round wins') : 'pts'}`}</strong>${team.roundPoints ? `<small>+${team.roundPoints.toLocaleString()} last round</small>` : ''}</div>
    </li>`;
  }).join('')}</ol>`;
}

export function reviewView(review, escape, formatNumber) {
  const verdicts = { won: 'Scored', miss: 'No points', skipped: 'No answer' };
  return `<details class="review-details"><summary>Review ${review.length} ${review.length === 1 ? 'question' : 'questions'}</summary>
    <ol class="review-list">${review.map((item, index) => `<li>
      <div><span>Question ${index + 1}</span>${item.result ? `<span class="review-verdict" data-result="${item.result}">${verdicts[item.result]}</span>` : ''}</div>
      ${item.prompt ? `<strong>${escape(item.prompt)}</strong>` : ''}
      <p>${escape(item.type === 'estimate' ? formatNumber(item.correct, item.unit) : Array.isArray(item.correct) ? item.correct.join(' → ') : item.correct)}</p>
    </li>`).join('')}</ol></details>`;
}

export function showdownRoundCopy(state) {
  const round = state.showdownRound;
  if (!round) return '';
  const team = state.teams.find(team => team.id === round.winner);
  if (team) return 'Round point to Team ' + team.name;
  return round.margin === 'tie' ? 'Tied round · no point awarded' : 'No correct answers · no round point';
}

export function showdownPanels(state, showScores) {
  return `<section class="game-panel showdown-captains" aria-label="Team captains">
    <div class="eyebrow">${showScores ? 'ROUND WINS' : 'TEAM CAPTAINS'}</div>
    <ul>${state.teams.map(team => `<li style="--team:${team.color}"${state.showdownRound?.winner !== undefined && state.showdownRound?.winner !== null ? ` data-round="${state.showdownRound.winner === team.id ? 'won' : 'lost'}"` : ''}><span><b>${safeName(team.name)}</b><small>Captain ${safeName(team.captain)}</small></span>${showScores ? `<strong aria-label="${team.score} round wins">${team.score}</strong>` : ''}</li>`).join('')}</ul>
    ${state.showdownRound ? `<p class="showdown-verdict" role="status">${safeName(showdownRoundCopy(state))}</p>` : ''}
  </section>`;
}

// Turnbuckle Tussle · Main Event's setup line (stage 2, 17 December 2026): the lobby and Game Night summary.
function mainEventSummary(rules = {}) {
  const pick = rules.selection === 'pack' ? 'pack wheel' : 'pick your wrestler';
  const pace = rules.pace === 'relaxed' ? ' · relaxed timers' : '';
  // Match types (17 December 2026): new and not yet group-playtested, so the line says so.
  const types = {'battle-royal':'Battle Royal (new, not yet group-playtested) · 3–30 players', gauntlet:'Gauntlet (new, not yet group-playtested) · 3–30 players',
    tournament:'Tournament (new, not yet group-playtested) · 4–30 players, eight slots'};
  const how = {'battle-royal':'everyone at once, over the top rope', gauntlet:'a new entrant every two rounds', tournament:'a bracket of short bouts'};
  if (types[rules.matchType]) return `Main Event · ${types[rules.matchType]} · ${pick}${pace} · ${how[rules.matchType]}`;
  const match = rules.mode === 'tag' ? (rules.teamFormat === 'pairs' ? 'Tag Team in pairs · 6, 8 or 9–30 players' : 'Tag Team · 4–30 players') : 'Free-for-all · 2–30 players';
  return `Main Event (new) · ${match} · ${pick}${rules.reaction ? ' · Brace or Counter' : ''}${pace} · turn-based, last one standing`;
}
