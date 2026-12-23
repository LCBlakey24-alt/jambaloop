import {hasNarratedGuide} from './public/game-media.js';
import {defaultCommonAnswerSeconds,defaultRaceAnswerSeconds,answerDurations,oldAnswerDurations,symbolDurations,questionTime,gradedModes,questionDifficulties,validatePhaseTimers,phaseTimerField,offeredRaceSettings,offeredRaceStyle,potatoDurations,defaultPotatoSeconds,potatoStyles,defaultPotatoStyle} from './public/play-controls.js';
import {settingsOptions} from './settings-options.js';
import {publicInfo} from './public-info.js';
import {textSafetyIssue, customQuizSafetyIssue, ensureContentSafety, publicContentSafety, contentSafetyDetails, submitContentReport, resolveContentReport} from './content-safety.js';
import {scoreShowdownRound, publicShowdownRound} from './public/showdown.js';
import { clockExpired, roomTask, setClockPaused, stopDeadline, watchDeadline, questionLead } from './room-clock.js';
import { caughtLast, finishRanks as orderedFinishRanks, placementRanks, survivalOrder } from './result-ranks.js';
import { potatoCaughtId, potatoContenders, potatoOrder, potatoPlacings } from './potato-results.js';
import { estimateRevealVersion } from './public/so-close-reveal.js';
import { estimateStage, clearEstimateTimers, scheduleEstimateStages } from './estimate-reveal.js';
import { answerPicks, armHearts, clearHearts, heartsBoard, openHearts } from './knockout-hearts.js';
import { soClosePoints } from './so-close-scoring.js';
import { estimateFloor, ESTIMATE_LIMIT } from './public/answer-controls.js';
import { deskAwards, nextCeremonyStep, openCeremony, ownFinale } from './awards.js';
import { hasLead } from './public/question-lead.js';
import { revealFrames, sharedFinales, showdownFrames } from './public/ceremony.js';
import { twistModes, usesTwists, rideStake, classicStake, drawWheelTwist, canPass, diceChoices as diceChoiceIds } from './public/quiz-twists.js';
import { answerStake, publicTwist, rideResult, scoreDanger, scoreSteal } from './quiz-twists-room.js';
import { answerValue, boardSpeedValues, bonusValues, canSetScore, defaultScoring, doubleSchedules, heartsOnly, pointValues, roundMultiplier } from './public/scoring.js';
import { prepareNightPlaylist, prepareNightNext, publicNight } from './game-night-settings.js';
import { cupActive, cupLineup, createCup, recordCupResult, publicCup } from './cup-results.js';
import { queuedSettings as cupSettings, nightEntryIssue as cupEntryIssue } from './public/night-settings.js';
import { recordNightResult as storeNightResult, publicNightResults } from './game-night-results.js';
import { captainMayMove, tvStepNote, tvStepWhenGone } from './public/captain-controls.js';
import { captainAwayMs, captainCovers, isConnected, liveConnection, longAway, noteHere, phoneGone, phoneInDoubt, presentDuringQuestion, responseTarget, spendFreeMiss, touchPlayer, trackConnection, tvGone, watchQuestionPresence } from './room-presence.js';
import { boardLengths, boardRoute, boardPath, boardPathChoices, boardFork, boardFinish, boardMappedPosition, boardRequiresChoice, boardStopsAtFork, boardCornerPower, boardPowers, compareBoardTeams } from './public/board-route.js';
import { teamPlayModes, defaultPlayStyle, defaultTeamCount, validPlayStyle, requiredPlayers, teamAssignments } from './public/team-play.js';
import { partyModes, startParty, advanceParty, advancePartyWhenReady, expireParty, rescuePotato, submitParty, publicParty, partyWhoIsIn, armBluffUnmask, syncPartyTimer } from './party-games.js';
import { seatCatchUpArrival } from './catch-up.js';
import { controlPunchlineShow } from './social-games.js';
import { armForkReveal } from './fork-game.js';
import { KEEP_MAX_AGE_MS, keepRoom, openKept, sealingKey } from './room-handover.js';
import {startBank, submitBank, advanceBank, passBank, publicBank} from './bank-room.js';
import {startStrike, submitStrike, advanceStrike, strikeAbsent, publicStrike, armStrike, clearStrikeTimers, strikeRanks, strikeOrder, strikeStartIssue, shiftStrikeClocks} from './strike-room.js';
import {defaultStrikeMode, defaultStrikeTarget, isStrikeMode, strikeTargetOptions, strikeTeamOptions} from './public/strike-modes.js';
import {strikeFrameOptions, defaultStrikeFrames} from './public/strike-score.js';
import {armEdge, edgeAdvanceRefusal, edgeEntrants} from './edge-room.js';
import {startCardTable, submitCardTable, passCardTable, publicCardTable, cardTableRanks} from './card-table-room.js';
import {startOffer, submitOffer, advanceOffer, passOffer, publicOffer, offerRanks, armOfferTimer, clearOfferTimer, offerPresence, reviveOffer} from './offer-room.js';
import {readOfferRules} from './offer-game.js';
import {armSlam, publicSlam, shiftSlam, skipSlamReveal, slamBells, slamMatches, slamRanks, startSlam, stopSlam, submitSlam, tickSlam, withdrawSlam} from './slam-room.js';
import {advanceMainEvent, armMainEvent, mainEventRanks, mainEventStartIssue, publicMainEvent, readMainEventRules, setMainEventHouse, shiftMainEvent, slamFormats, startMainEvent, stopMainEvent, submitMainEvent, tickMainEvent} from './main-event-room.js';
import {defaultMoreLessDifficulty, moreLessDifficulties} from './public/more-less-settings.js';
import {addComputer, humanCount, humanEntries, makeRoomForPerson, planComputers, publicComputers, raceComputers, removeComputer, reviveComputers, seatComputers, stopComputers} from './computer-room.js';
import {isComputer, isComputerKey} from './computer-players.js';
import express from 'express';
import QRCode from 'qrcode';
import { newMarbleRoom, marbleAction, marbleSnapshot, checkpointMarble, releaseAbandonedPicks, resumeMarble } from './marble-room.js';
import { randomBytes, randomInt } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { promisify } from 'node:util';
import { setTimeout as wait } from 'node:timers/promises';
import { gzip } from 'node:zlib';
import { replayTimeline } from './public/race-replay.js';
import { advanceQuizRace, createQuizRace, publicRaceState, useRacePower, raceDifficulties, raceLengths, racePlacings, raceTracks, raceStyles, raceReplay, leagueCircuits, leagueTrack, createLeague, scoreLeagueRace, leagueStandings, setRacePaused, steerRace, submitRaceAnswer } from './quiz-race.js';
import { networkInterfaces } from 'node:os';
import { inviteOriginOptions, qrJoinUrl } from './room-invite.js';
import { createStaticAssets } from './static-assets.js';
import { isRoomMember, positiveSetting, requestBudget } from './room-http.js';
import { awayPeople, awaySeatNamed, carryOn, forgetSeat, openSeat } from './seat-rejoin.js';
import { giveMascots, seatMascot, takenMascots } from './mascot-room.js';
import { mascotOf } from './public/mascots.js';
import { armWheel, finishTurn, publicWheelTurn, readyWheel, shiftWheel, startWheel, stopWheel, takeFlick, wheelSpin } from './wheel-room.js';
import { FEEDBACK_BODY_LIMIT, FEEDBACK_PATH, FEEDBACK_PER_WINDOW, FEEDBACK_SHARED_PER_WINDOW, createFeedbackHandler, feedbackBudget } from './tester-feedback.js';
import { fileURLToPath } from 'node:url';
import { validateQuiz, prepareCustomQuiz } from './public/custom-quiz.js';
import { boardQuestionOrder } from './board-questions.js';
import { boardQuestion, specialistLevelQuestion, makeQuestions, makeRaceQuestions, makeSoCloseQuestions, questionCategories, verifiedSourceFor } from './questions.js';
import { soCloseSourceFor } from './so-close-bank.js';
import {triviaFactId, rememberTriviaFact} from './related-trivia-facts.js';
import {questionHistoryLimit, validQuestionHistoryId} from './public/question-history.js';
import { isOpenGame, marbleRaceCapacity, relicBattles, cardTableModes, isEstimateShow, maximumTeams, afterHoursModes, modes, themes, isQuestionFormat, formatTypes, difficulties, teams, socialModes, minimumPlayers, boardRollDuration, defaultTheme, fixedQuestionModes, questionCounts, wheelCategories, scoreIntervals, supportsScoreCheckpoints, maximumPlayers, capacityError } from './public/game-config.js';

const gzipJSON = promisify(gzip);
const app = express();
const rooms = new Map();
const nightViews = new WeakMap();
const captainNewsMs = 10_000;
const port = process.env.PORT || 3000;
const maxRooms = positiveSetting('MAX_ROOMS', 128);
const idleRoomMs = positiveSetting('ROOM_IDLE_MS', 4 * 60 * 60 * 1000);
// Full game-night and visual QA legitimately create more than 30 short-lived
// rooms from one host. Keep abuse bounded without blocking the 17-mode suite.
const createBudget = requestBudget(positiveSetting('ROOMS_PER_MINUTE', 60));
const joinBudget = requestBudget(positiveSetting('JOINS_PER_ROOM_PER_MINUTE', 360));
const categories = [...questionCategories, 'mixed'];
const token = () => randomBytes(18).toString('hex');
if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY);
// No reply names the server software, and a browser never guesses a file's type (code sweep, 1 December 2026).
app.disable('x-powered-by');
app.use((_req, res, next) => { res.set('X-Content-Type-Options', 'nosniff'); next(); });
// A room brought back after a restart may be larger than any game move (a custom quiz, a long Game Night), and a TV
// left open since before photos were removed still sends its old picture copy, which is ignored.
const restorePath = '/api/rooms/restore';
const gameJSON = express.json({ limit: '128kb' });
// A tester's problem report is a few short answers, so it has its own much smaller limit (tester-feedback.js).
app.use((req, res, next) => req.path === restorePath || req.path === FEEDBACK_PATH ? next() : gameJSON(req, res, next));
const vendorRoot = fileURLToPath(new URL('./node_modules/three/build/', import.meta.url));
const iconRoot = fileURLToPath(new URL('./node_modules/lucide-static/icons/', import.meta.url));
// Versioned addresses with a year's cache life, one joined stylesheet and an import map for the page
// (static-assets.js, faster loading 6 December 2026). Ahead of every static folder so their versioned replies
// carry the long cache life; unversioned addresses are served as before.
// Only the question games are open (openGameIds in public/game-config.js). The rest keep their tiles, at the back and
// marked Coming Soon, and are refused here too. Only the server operator or Node's isolated test workers may opt into
// previewing them. No URL, browser storage or request parameter can open them.
const previewGames = ['on', 'off'].includes(process.env.JAMBALOOP_TURNBUCKLE_PREVIEW)
  ? process.env.JAMBALOOP_TURNBUCKLE_PREVIEW === 'on' : Boolean(process.env.NODE_TEST_CONTEXT && !process.env.RENDER_EXTERNAL_URL);
const isGameComingSoon = mode => Boolean(mode) && !previewGames && (mode === 'marble' || modes.some(([id]) => id === mode)) && !isOpenGame(mode);
const comingSoonMessage = mode => `${mode === 'marble' ? 'Marble Race' : modes.find(([id]) => id === mode)?.[1] ?? 'That game'} is coming soon. Choose another game.`;
const staticAssets = createStaticAssets({
  transformPage: html => previewGames
    ? html.replace('<meta name="jambaloop-coming-soon" content="on">', '<meta name="jambaloop-coming-soon" content="off">') : html,
  mounts: [{prefix: '/vendor', dir: vendorRoot}, {prefix: '/icons', dir: iconRoot}, {prefix: '/', dir: fileURLToPath(new URL('./public/', import.meta.url))}],
  fontPreloads: ['/fonts/dmsans.woff2', '/fonts/spacegrotesk.woff2'],
});
// Marble Race has pages of its own: while it is Coming Soon they lead back to the games.
if (isGameComingSoon('marble')) app.get(['/marble-preview', '/marble-preview/', '/marble-preview/index.html', '/marble-preview/room.html'], (_req, res) => res.redirect(302, '/'));
app.use(staticAssets.middleware);
app.use('/vendor', express.static(vendorRoot));
app.use('/icons', express.static(iconRoot));
// The service worker and app manifest are checked for updates on every visit, so an installed
// Jambaloop never keeps an old copy of them.
app.use(['/sw.js', '/manifest.webmanifest'], (_req, res, next) => {
  res.set('Cache-Control', 'no-cache');
  next();
});
app.use(express.static(fileURLToPath(new URL('./public/', import.meta.url))));
// Which server build answered (public/app-build.js): a phone that stays open across a redeploy reloads
// once to fetch the new game files. Render sets RENDER_GIT_COMMIT; elsewhere each start is a new build,
// which is also when the in-memory rooms reset.
const serverBuild = (process.env.RENDER_GIT_COMMIT || '').slice(0, 12) || 'start-' + randomBytes(6).toString('hex');
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  res.set('X-Jambaloop-Build', serverBuild);
  next();
});

// Rooms survive a restart or deploy (issue #41, room-handover.js). The TV holds a sealed copy of its
// room and gives it back to a new server. Off unless ROOM_SEAL_KEY is set.
const sealKey = sealingKey();
const serverInstance = randomBytes(9).toString('base64url');
const serverStarted = Date.now();
// For this long after starting, a phone or TV asking for a room this server does not have yet is told
// to wait (503) rather than that the room has gone (404): its TV may be about to bring it back.
const restoreWindowMs = positiveSetting('ROOM_RESTORE_WINDOW_MS', 3 * 60 * 1000);
// Extra time on top of the usual reconnect window, so nobody is skipped as "gone" while phones find
// the new server.
const restoreGraceMs = 30_000;
// Set once this server has handed its rooms over (a newer server has taken the traffic, or it is
// shutting down). It then changes no room, so the copy the TV holds stays the latest.
let movingOut = false;
const reconnectLater = (res, seconds = 2) => res.set('Retry-After', String(seconds)).status(503)
  .json({ error: 'Reconnecting to this room…', restoring: true });

// "Report a problem" for invited testers: one line in the server log, no database or email (tester-feedback.js).
// Without TRUST_PROXY, every tester behind the host's proxy looks like one sender, so the default limit is then
// shared by the whole service and set higher (FEEDBACK_SHARED_PER_WINDOW). FEEDBACK_PER_10_MINUTES overrides both.
const feedbackDefaultLimit = process.env.TRUST_PROXY ? FEEDBACK_PER_WINDOW : FEEDBACK_SHARED_PER_WINDOW;
app.post(FEEDBACK_PATH, express.json({ limit: FEEDBACK_BODY_LIMIT }), createFeedbackHandler({
  build: serverBuild, budget: feedbackBudget({ limit: positiveSetting('FEEDBACK_PER_10_MINUTES', feedbackDefaultLimit) }),
}));

app.get('/api/instance', (_req, res) => res.json({ instance: serverInstance, started: serverStarted }));
app.get('/api/public-info', (_req, res) => res.json(publicInfo({roomIdleMinutes: idleRoomMs / 60_000, recoveryEnabled: Boolean(sealKey)})));
// Sent relative to the public folder: a checkout that lives under a dot-directory then still serves them
// (sendFile refuses an absolute path with a dot segment, which made both pages 404 there).
const publicRoot = fileURLToPath(new URL('./public/', import.meta.url));
app.get('/privacy', (_req, res) => res.sendFile('privacy.html', { root: publicRoot }));
app.get('/support', (_req, res) => res.sendFile('support.html', { root: publicRoot }));
// Terms of use and credits/licences (Amazon Appstore preparation, 13 December 2026). /licenses is the US spelling.
app.get('/terms', (_req, res) => res.sendFile('terms.html', { root: publicRoot }));
app.get(['/licences', '/licenses', '/credits'], (_req, res) => res.sendFile('licences.html', { root: publicRoot }));

// This declaration is an explicit group/entrant acknowledgement, not proof of
// age. Actual age-verification requirements remain a store-release decision.
function adultConfirmationNeeded(res, room, body, needed, scope = 'group') {
  if (!needed || body?.adultConfirmed === true || scope === 'group' && room?.contentSafetyState?.adultConfirmed === true) return false;
  res.status(409).json({adultConfirmationRequired: scope, error: scope === 'player'
    ? 'After Hours is for adults aged 18 and over. Confirm your age before joining this room.'
    : 'Confirm that everyone in this room is aged 18 or over and agrees to After Hours.'});
  return true;
}

function acceptAdultConfirmation(room, body, needed) {
  if (needed && body?.adultConfirmed === true) ensureContentSafety(room).adultConfirmed = true;
}

// After Hours for the whole night: the switch on the game carousel. A game chosen without its full setup
// form (from the carousel, the playlist or a quick replay) starts in After Hours when it has grown-up prompts
// (afterHoursModes). Quizzes, Bloodmoon and every other game are unchanged. A game's own setting, when the
// setup form sends one, still wins.
function withAfterHoursNight(room, body) {
  if (!body || body.afterDark !== undefined || !room.afterHoursNight || !afterHoursModes.includes(body.mode)) return body;
  return { ...body, afterDark: true };
}

function readSettings(body = {}) {
  if (isGameComingSoon(body?.mode)) return;
  const { mode = 'classic', theme = defaultTheme, format = isEstimateShow(mode) ? 'estimate' : 'choice', category, count, seconds: askedSeconds = defaultCommonAnswerSeconds(mode), autoReveal = false, includeChristmas = false, teamCount = defaultTeamCount(mode), boardLength = 24, playStyle = defaultPlayStyle(mode), privateQuestions = false, phoneView = 'full', difficulty = 'standard', scoring, boardSpeed = 50, scoreInterval = 1, customQuiz = null, raceLength = 'medium', raceTrack = 'neon', raceDifficulty = 'mixed', raceLeague = false, raceStyle = 'symbols', afterDark = false } = body ?? {};
  if (typeof privateQuestions !== 'boolean' || !validPlayStyle(mode,playStyle) || (mode === 'tracks' && teamCount !== 2)) return;
  if (mode === 'quizrace' && (!raceLengths[raceLength] || !raceTracks.includes(raceTrack) || !raceDifficulties.includes(raceDifficulty) || typeof raceLeague !== 'boolean' || !raceStyles.includes(raceStyle) || format !== 'choice' || customQuiz !== null)) return;
  if (isEstimateShow(mode) && (format !== 'estimate' || privateQuestions || customQuiz !== null || difficulty !== 'standard')) return;
  const bluffDiscussion = body?.bluffDiscussion ?? false;
  if (mode === 'bluff' && typeof bluffDiscussion !== 'boolean') return;
  // Spin the Wheel and Dice Rally play their twist unless the host asks for the earlier, classic rules.
  const classicRules = body?.classicRules ?? false;
  if (twistModes.includes(mode) && typeof classicRules !== 'boolean') return;
  if (mode === 'gridgambit' && (format !== 'choice' || category !== 'mixed' || privateQuestions || customQuiz !== null)) return;
  // Tumble Tray asks multiple-choice questions from the shared banks, on any topic, to individuals or 2–4 teams.
  if (mode === 'edge' && (format !== 'choice' || privateQuestions || customQuiz !== null || difficulty !== 'standard')) return;
  // Tumble Tray's two styles: answer then drop (the default), or Pot (drop, then answer for the pot).
  const edgeStyle = body?.edgeStyle ?? 'counters';
  if (mode === 'edge' && !['counters', 'pot'].includes(edgeStyle)) return;
  // Older controllers send the hidden quiz count for Hot Potato. Match length
  // has its own field so a legacy count of five still creates one potato.
  const potatoRounds = body?.potatoRounds ?? 1;
  const potatoSeconds = body?.potatoSeconds ?? defaultPotatoSeconds;
  if (mode === 'potato' && (![1, 3, 5].includes(potatoRounds) || ![0, ...potatoDurations].includes(potatoSeconds))) return;
  // How the holder passes it: questions, or Find the symbol, which has no topic, level or festive questions to choose.
  const potatoStyle = body?.potatoStyle ?? defaultPotatoStyle;
  if (mode === 'potato' && !potatoStyles.some(([id]) => id === potatoStyle)) return;
  const findsSymbols = mode === 'potato' && potatoStyle === 'symbols';
  const moreLessStyle = body?.moreLessStyle ?? 'points';
  if (mode === 'moreless' && !['points','elimination'].includes(moreLessStyle)) return;
  const moreLessDifficulty = body?.moreLessDifficulty === undefined ? defaultMoreLessDifficulty : body.moreLessDifficulty;
  if (mode === 'moreless' && !moreLessDifficulties.some(([id]) => id === moreLessDifficulty)) return;
  const rareScoring=body?.rareScoring ?? 'panel';
  if (mode==='rare' && !['room','panel'].includes(rareScoring)) return;
  const bankTarget = body?.bankTarget ?? 20;
  const bankJokerCount = body?.bankJokerCount ?? 2;
  const relicBattle = body?.relicBattle ?? 'ffa';
  // Pinfall Party: Classic (3, 5 or 10 frames), Pin Storm, Last Pin Standing or Final Pin; Teams (0, 2–4) are the
  // game's own setting, dealt by strike-room.js, so the room's play style stays individual. No questions or timer.
  const strikeFrames = body?.strikeFrames ?? defaultStrikeFrames;
  const strikeMode = body?.strikeMode ?? defaultStrikeMode;
  const strikeTeams = body?.strikeTeams ?? 0;
  const strikeTarget = body?.strikeTarget ?? defaultStrikeTarget;
  if (mode === 'strike' && (!strikeFrameOptions.includes(strikeFrames) || !isStrikeMode(strikeMode) || !strikeTeamOptions.includes(strikeTeams)
    || !strikeTargetOptions.includes(strikeTarget) || playStyle !== 'individual' || format !== 'choice'
    || category !== 'mixed' || privateQuestions || customQuiz !== null)) return;
  // The Night Broker: its host rules travel as one plain object (offer-game.js readOfferRules).
  const offerRules = mode === 'offer' ? readOfferRules(body?.offerRules) : undefined;
  if (mode === 'offer' && (!offerRules || playStyle !== 'individual' || format !== 'choice' || category !== 'mixed' || privateQuestions || customQuiz !== null)) return;
  if (mode === 'relicriot' && !relicBattles.includes(relicBattle)) return;
  // The TV's fight animations (presentation only, 16 December 2026): on unless the host turns them off.
  const relicFights = body?.relicFights ?? true;
  if (mode === 'relicriot' && typeof relicFights !== 'boolean') return;
  // Turnbuckle Tussle: Timed (15 bouts) or Title match, and the Relaxed bell accessibility setting.
  const slamMatch = body?.slamMatch ?? 'timed';
  const slamBell = body?.slamBell ?? 'standard';
  if (mode === 'slamdeck' && (!slamMatches.includes(slamMatch) || !slamBells.includes(slamBell)
    || playStyle !== 'individual' || format !== 'choice' || category !== 'mixed' || privateQuestions || customQuiz !== null || afterDark)) return;
  // Main Event (stage 2, 17 December 2026): a turn-based format inside the same tile, with its own host rules.
  const slamFormat = body?.slamFormat ?? 'main-event';
  const requestedMainEvent = body?.slamFormat === undefined && body?.mainEventRules === undefined
    ? {ruleset:'move-match'} : body?.mainEventRules;
  const mainEventRules = mode === 'slamdeck' && slamFormat === 'main-event' ? readMainEventRules(requestedMainEvent) : undefined;
  if (mode === 'slamdeck' && (!slamFormats.includes(slamFormat) || (slamFormat === 'main-event' && !mainEventRules))) return;
  if (cardTableModes.includes(mode) && (playStyle !== 'individual' || format !== 'choice' || category !== 'mixed' || privateQuestions || customQuiz !== null)) return;
  if (mode === 'bank' && (![20, 30, 40].includes(bankTarget) || ![1, 2].includes(bankJokerCount)
    || playStyle !== 'individual' || format !== 'choice' || category !== 'mixed' || privateQuestions || customQuiz !== null)) return;
  const phaseTimers=validatePhaseTimers(mode,body.phaseTimers);
  const questionDifficulty=body.questionDifficulty === undefined ? 'mixed' : body.questionDifficulty;
  const sketchDifficulty=body.sketchDifficulty === undefined ? 'mixed' : body.sketchDifficulty;
  const raceQuestionSeconds=body.raceQuestionSeconds === undefined ? defaultRaceAnswerSeconds(offeredRaceStyle) : body.raceQuestionSeconds;
  if(!phaseTimers || !questionDifficulties.some(([id])=>id===questionDifficulty)
    || (!gradedModes.includes(mode) && questionDifficulty!=='mixed')
    || (mode==='sketch' && !['mixed','easy','standard','challenge'].includes(sketchDifficulty))
    || (mode==='quizrace' && ![0,...symbolDurations].includes(raceQuestionSeconds)))return;
  const privateTeam = mode === 'showdown' && privateQuestions;
  if (privateTeam && customQuiz !== null) return;
  if (!boardLengths.includes(boardLength) || !['full', 'answers'].includes(phoneView) || !Number.isInteger(teamCount) || teamCount < 2 || teamCount > maximumTeams(mode)) return;
  let quiz;
  if (customQuiz !== null) {
    if (!fixedQuestionModes.includes(mode)) return;
    try { quiz = validateQuiz(customQuiz); } catch { return; }
    if (customQuizSafetyIssue(quiz)) return;
  }
  if (!difficulties.some(([id]) => id === difficulty) || (quiz && questionDifficulty!=='mixed')) return;
  // The adults-only prompts exist for a named set of party games and must be asked for explicitly.
  if (typeof afterDark !== 'boolean' || (afterDark && !afterHoursModes.includes(mode))) return;
  if (difficulty !== 'standard' && (!fixedQuestionModes.includes(mode) || privateTeam || quiz || category !== 'mixed' || format !== 'choice' || includeChristmas)) return;
  const choices=settingsOptions({mode,format,category,includeChristmas,difficulty,questionDifficulty,rareScoring,privateQuestions:privateTeam,customQuiz:quiz});
  if(!choices.valid)return;
  const allowedCounts = choices.counts;
  if (!modes.some(([id]) => id === mode) || !themes.some(([id]) => id === theme)
    || !isQuestionFormat(format) || !categories.includes(category)
    || typeof autoReveal !== 'boolean' || typeof includeChristmas !== 'boolean' || (!quiz && mode !== 'knockout' && !allowedCounts.includes(count)) || ![0, ...oldAnswerDurations, ...answerDurations].includes(askedSeconds)) return;
  const seconds = questionTime(askedSeconds);
  if (scoring !== undefined && (!scoring || !pointValues.includes(scoring.base) || !bonusValues.includes(scoring.bonus)
    || !doubleSchedules.some(([id]) => id === scoring.doubles))) return;
  if (!boardSpeedValues.includes(boardSpeed) || !scoreIntervals.includes(scoreInterval)) return;
  const scores = isEstimateShow(mode) ? {base:100,bonus:0,doubles:'off'} : canSetScore(mode) ? (scoring
    ? { base: scoring.base, bonus: seconds ? scoring.bonus : 0, doubles: scoring.doubles }
    : defaultScoring(seconds)) : undefined;
  return offeredRaceSettings({ mode, phaseTimers, questionDifficulty:findsSymbols?'mixed':questionDifficulty, sketchDifficulty:mode==='sketch'?sketchDifficulty:undefined, raceQuestionSeconds, bankTarget:mode === 'bank' ? bankTarget : undefined, bankJokerCount:mode === 'bank' ? bankJokerCount : undefined, strikeFrames:mode === 'strike' ? strikeFrames : undefined, strikeMode:mode === 'strike' ? strikeMode : undefined, strikeTeams:mode === 'strike' ? strikeTeams : undefined, strikeTarget:mode === 'strike' ? strikeTarget : undefined, relicBattle:mode === 'relicriot' ? relicBattle : undefined, relicFights:mode === 'relicriot' ? relicFights : undefined, offerRules, slamMatch:mode === 'slamdeck' ? slamMatch : undefined, slamBell:mode === 'slamdeck' ? slamBell : undefined, slamFormat:mode === 'slamdeck' ? slamFormat : undefined, mainEventRules, bluffDiscussion: mode === 'bluff' ? bluffDiscussion : undefined, classicRules: twistModes.includes(mode) ? classicRules : undefined, moreLessStyle:mode==='moreless'?moreLessStyle:undefined, moreLessDifficulty:mode==='moreless'?moreLessDifficulty:undefined, rareScoring:mode==='rare'?rareScoring:undefined, edgeStyle:mode==='edge'?edgeStyle:undefined, theme, difficulty, raceLength, raceTrack, raceDifficulty, raceLeague: mode === 'quizrace' && raceLeague === true, raceStyle: mode === 'quizrace' ? raceStyle : 'quiz', scoring: scores, boardSpeed: seconds ? boardSpeed : 0, legacyScoring: !isEstimateShow(mode) && scoring === undefined, format: privateTeam ? 'choice' : format, category: (fixedQuestionModes.includes(mode) || mode === 'edge') && !privateTeam ? category : 'mixed', count: mode === 'bank' || mode === 'strike' || mode === 'offer' ? 1 : mode === 'edge' ? count : mode === 'gridgambit' ? 36 : mode === 'potato' ? potatoRounds : mode === 'knockout' ? KNOCKOUT_QUESTIONS : ['moreless', 'tracks', 'samepage', 'spotlight', 'brain', 'topanswers', 'rare', 'sketch', 'punchline', 'cards', 'bluff'].includes(mode) ? count : socialModes.includes(mode) ? 3 : partyModes.includes(mode) ? 1 : quiz?.questions.length ?? count,
    potatoSeconds: mode === 'potato' ? potatoSeconds : undefined, potatoStyle: mode === 'potato' ? potatoStyle : undefined, seconds: [...cardTableModes, 'bank', 'strike', 'offer', 'gridgambit', 'slamdeck'].includes(mode) ? 0 : seconds, autoReveal: [...cardTableModes, 'bank', 'strike', 'offer', 'gridgambit', 'slamdeck'].includes(mode) ? false : autoReveal, includeChristmas: includeChristmas && !findsSymbols, afterDark, phoneView: privateTeam ? 'full' : phoneView, privateQuestions: privateTeam,
    teamCount, boardLength, playStyle, scoreInterval: supportsScoreCheckpoints(mode) ? scoreInterval : 1, customQuiz: quiz });
}

// Never promise more questions than the chosen topic and format can supply:
// the round would otherwise run off the end of the list mid-game.
function clampToQuestions(room) {
  if (fixedQuestionModes.includes(room.mode) && !room.customQuiz && !room.privateQuestions && room.questions.length)
    room.count = Math.min(room.count, room.questions.length);
}

function resetPlayer(player) {
  Object.assign(player, { score: 0, wins: 0, streak: 0, bestStreak: 0, misses: 0, comebacks: 0, fastest: undefined, slowest: undefined, pace: undefined, rightTime: undefined, rights: undefined, rounds: [], freeMissUsed: undefined, freeMissAt: undefined, quietQuestions: undefined });
}

// Everyone who will play the next game: current players plus anyone queued. Computer players never block a game
// change: they take whatever seats are left (seatComputers) and wait on the bench otherwise.
const groupSize = room => humanCount(room) + room.waiting.size;
const seatsFit = room => count => !capacityError(room.mode, room.playStyle, count);

function roundQuestions({ mode, category, count, format, includeChristmas, difficulty, questionDifficulty }, seen) {
  return isEstimateShow(mode) ? makeSoCloseQuestions(category, count, seen, includeChristmas, questionDifficulty)
    : makeQuestions(category, count, seen, format, includeChristmas, difficulty, questionDifficulty);
}

// So Close references are cited sources, labelled separately from the
// independently verified multiple-choice set.
const answerSourceFor = (mode, prompt) => verifiedSourceFor(prompt) ?? (isEstimateShow(mode) ? soCloseSourceFor(prompt) : undefined);

function resetGame(room, settings, { keepWaiting = false } = {}) {
  // Play again in a room that last ran the old question race: the new game is Symbol Dash.
  settings = offeredRaceSettings(settings);
  // And one whose room was kept through a deploy may hold a question time from before the 30-second minimum.
  if (questionTime(settings.seconds) !== settings.seconds) settings = {...settings, seconds: questionTime(settings.seconds)};
  // Carry already seen race prompts into the shared per-room history before replaying.
  if (room.race?.issued) for (const prompt of room.race.issued) rememberTriviaFact(room.seen, prompt);
  if (!keepWaiting) {
    for (const [key, player] of room.waiting) room.players.set(key, player);
    room.waiting.clear();
  }
  stopDeadline(room);
  clearEstimateTimers(room);
  clearStrikeTimers(room);
  clearOfferTimer(room);
  stopSlam(room);
  stopMainEvent(room);
  stopWheel(room);
  Object.assign(room, settings, {
    settings, settingUp: undefined, lobbyVersion: (room.lobbyVersion ?? 0) + 1, clockVersion: 0, questionVersion: 0, pausedAt: 0,
    scoreBreak: undefined, lastScoreBreak: new Map(), showdownRound: undefined, estimateReveal: undefined, estimateGuesses: undefined,
    phase: 'lobby', index: 0, opened: 0, ends: 0, phaseClock: undefined, ceremony: undefined, awards: [], motion: null, predictions: new Map(), wheelRemaining: [], wheel: undefined, teams: [], roundReview: [], party: undefined, bank: undefined, tableCrews: undefined, strike: undefined, cardTable: undefined, offer: undefined, slam: undefined, slamQuestions: undefined, slamStables: undefined, mainEvent: undefined, privateReview: new Map(), privateRound: undefined, questionPresence: undefined, questionActivity: undefined, remaining: room.players.size, race: undefined, league: undefined, replayShow: undefined,
    twistBag: [], diceChoices: new Map(), twistResult: undefined,
    route: settings.mode === 'board' ? boardRoute(settings.boardLength, settings.includeChristmas) : undefined,
    quizTypes: settings.privateQuestions ? ['choice', 'boolean'] : settings.customQuiz ? [...new Set(settings.customQuiz.questions.map(item => item.type))] : undefined,
    questions: settings.customQuiz ? prepareCustomQuiz(settings.customQuiz) : fixedQuestionModes.includes(settings.mode) ? roundQuestions(settings, room.seen) : [],
  });
  clampToQuestions(room);
  room.answers.clear();
  seatComputers(room, { fits: seatsFit(room) });
  for (const player of room.players.values()) {
    resetPlayer(player);
    player.ready = isComputer(player);
    delete player.team;
    delete player.lives;
  }
}

// The TV and phones share the same bounded, opaque history format.
function deviceHistory(body) {
  const ids = body?.seenQuestions ?? [];
  return Array.isArray(ids) && ids.length <= questionHistoryLimit && ids.every(validQuestionHistoryId) ? ids : undefined;
}
const invalidHistoryMessage = 'Your question history could not be loaded. Clear local game history and retry.';

function settingsOptionsResponse(source,res) {
  const {mode='classic',category='mixed',format='choice',difficulty='standard',questionDifficulty='mixed',rareScoring='panel'}=source;
  if(!modes.some(([id])=>id===mode)||!categories.includes(category)||!isQuestionFormat(format)
    ||!difficulties.some(([id])=>id===difficulty)||!questionDifficulties.some(([id])=>id===questionDifficulty)
    ||!['room','panel'].includes(rareScoring))return res.status(400).json({error:'Choose valid question settings.'});
  const seenQuestions=deviceHistory(source);
  if(!seenQuestions)return res.status(400).json({error:invalidHistoryMessage});
  return res.json(settingsOptions({mode,category,format,difficulty,questionDifficulty,rareScoring,
    includeChristmas:source.includeChristmas===true||source.includeChristmas==='true',
    privateQuestions:source.privateQuestions===true||source.privateQuestions==='true'},new Set(seenQuestions)));
}
app.get('/api/settings-options',(req,res)=>settingsOptionsResponse(req.query,res));
app.post('/api/settings-options',(req,res)=>settingsOptionsResponse(req.body ?? {},res));

app.post('/api/rooms', async (req, res) => {
  const retry = createBudget.retryIn(req.ip);
  if (retry) return res.set('Retry-After', String(retry)).status(429).json({ error: 'Too many room requests. Wait a moment and try again.' });
  if (movingOut) return reconnectLater(res);
  if (rooms.size >= maxRooms) return res.set('Retry-After', '60').status(503).json({ error: 'All game rooms are in use. Please try again later.' });
  const wanted = req.body?.marblePreview === true ? 'marble' : req.body?.mode;
  if (isGameComingSoon(wanted)) return res.status(409).json({error:comingSoonMessage(wanted)});
  const settings = readSettings(req.body);
  if (!settings) return res.status(400).json({ error: 'Choose a game mode, category, question count and timer.' });
  if (adultConfirmationNeeded(res, undefined, req.body, settings.afterDark)) return;
  const seenQuestions = deviceHistory(req.body);
  if (!seenQuestions) return res.status(400).json({error: invalidHistoryMessage});
  let code;
  do { code = String(randomInt(100000, 1000000)); } while (rooms.has(code));
  const host = token();
  const room = { code, host, game: 1, revision: 0, clients: new Map(), seen: new Set(seenQuestions), players: new Map(), waiting: new Map(), liveConnections: new Map(), lastSeen: new Map(), night: { queue: [], entries: [], pace: 'game', played: 0, version: 0, completed: 0, results: [], standings: [] }, answers: new Map(), updated: Date.now() };
  room.lastSeen.set(host, Date.now());
  acceptAdultConfirmation(room, req.body, settings.afterDark);
  resetGame(room, settings);
  if (req.body?.marblePreview === true) room.marble = newMarbleRoom();
  // Lobby-first hosting: the room opens on a game carousel the captain drives.
  // It starts as a waiting room: nobody browses games until the party is started.
  if (req.body?.picker === true) { room.picker = { mode: settings.mode, version: 0 }; room.gathering = true; }
  // Prefer a real Wi-Fi/LAN address over localhost or virtual adapters.
  // Hosts can switch adapters from the lobby if the recommended one is unreachable.
  // Do not use x-forwarded-host/proto when generating invite links.
  room.joinOptions = inviteOriginOptions({
    publicUrl: process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL, host: req.get('host'), protocol: req.protocol,
    port: server.address().port, interfaces: networkInterfaces
  });
  room.joinUrl = qrJoinUrl(room.joinOptions[0].origin, code);
  rooms.set(code, room);
  try {
    room.qr = await QRCode.toDataURL(room.joinUrl, { margin: 2, width: 220 });
  } catch (error) {
    rooms.delete(code);
    throw error;
  }
  res.status(201).json({ code, host });
});

// The TV gives back the sealed copy of its room (see room-handover.js) after this server has started.
app.post(restorePath, express.json({ limit: '4mb' }), async (req, res) => {
  if (!sealKey) return res.status(404).json({ error: 'Room not found. Check the code and try again.' });
  if (movingOut) return reconnectLater(res);
  const retry = createBudget.retryIn(req.ip);
  if (retry) return res.set('Retry-After', String(retry)).status(429).json({ error: 'Too many room requests. Wait a moment and try again.' });
  let kept;
  try { kept = openKept(sealKey, req.body?.room); }
  catch (error) { return res.status(error.status ?? 400).json({ error: error.message }); }
  if (req.get('x-game-key') !== kept.host) return res.status(403).json({ error: 'Only the TV that ran this room can bring it back.' });
  const existing = rooms.get(kept.code);
  if (existing) {
    return existing.host === kept.host ? res.json({ code: kept.code, restored: false })
      : res.status(409).json({ error: 'That room code is already in use.' });
  }
  if (rooms.size >= maxRooms) return res.set('Retry-After', '60').status(503).json({ error: 'All game rooms are in use. Please try again later.' });
  const room = kept.room;
  if (adultConfirmationNeeded(res, room, req.body, room.afterDark || room.afterHoursNight)) return;
  acceptAdultConfirmation(room, req.body, room.afterDark || room.afterHoursNight);
  reviveRoom(room, kept.sealedAt);
  rooms.set(kept.code, room);
  try { room.qr = await QRCode.toDataURL(room.joinUrl, { margin: 2, width: 220 }); }
  catch { room.qr = undefined; }
  console.log('Room brought back after a restart.');
  res.status(201).json({ code: kept.code, restored: true });
});

app.use('/api/rooms/:code', (req, res, next) => {
  const room = rooms.get(req.params.code);
  if (!room) {
    if (sealKey && req.get('x-game-key') && Date.now() - serverStarted < restoreWindowMs) return reconnectLater(res);
    return res.status(404).json({ error: 'Room not found. Check the code and try again.' });
  }
  if (movingOut) return reconnectLater(res, 1);
  const presented = req.get('x-game-key');
  // Computer players act inside the server only: no request may carry a bot's reserved key.
  if (isComputerKey(presented)) return res.status(403).json({ error: 'Join the room to continue.' });
  // A seat carried on from another phone opens with that phone's pass only (seat-rejoin.js). The phone it left is
  // told so, whatever it asks for, except for the routes that need no seat at all.
  const { key, moved } = openSeat(room, presented);
  if (moved && !['/join', '/rejoin', '/away', '/mascots'].includes(req.path)) {
    return res.status(403).json({ error: 'You carried on from another phone.', code: 'seat-moved' });
  }
  const member = isRoomMember(room, key);
  res.locals.room = room;
  res.locals.key = key;
  res.locals.member = member;
  // A phone saying it is still here (room-presence.js), every few seconds. It moves nothing on and keeps no room alive.
  if (req.path === '/here' && req.method === 'POST') {
    if (!member) return res.status(403).json({ error: 'Join the room to continue.' });
    noteHere(room, key);
    return res.sendStatus(204);
  }
  // Anonymous probes must not keep rooms alive or advance timers/game phases.
  if (member) {
    room.updated = Date.now();
    expireParty(room, publish);
    if (room.phase === 'question' && clockExpired(room)) reveal(room);
    touchPlayer(room, key);
    // Catch Up: a player asleep when the sides were picked joins one as soon as their phone is back.
    if (room.mode === 'catchup') seatCatchUpArrival(room, key, publish);
    if (passCaptainIfAway(room)) publish(room);
    // Marble: a pick whose phone has been away for a while is released before anyone acts on the grid.
    if (room.marble && releaseAbandonedPicks(room)) publish(room);
  }
  if (cupActive(room) && req.method === 'POST' && ['/configure','/browse','/marble/enter','/rematch','/computer','/playlist','/playlist/next','/after-hours'].includes(req.path)) {
    return res.status(member ? 409 : 403).json({error:member ? 'Finish or leave the Cup before changing games.' : 'Join the room to continue.'});
  }
  if (room.marble && req.method === 'POST' && !req.path.startsWith('/marble/') && !['/join','/captain','/content-report','/content-resolve','/end-game'].includes(req.path)) {
    return res.status(member ? 409 : 403).json({error: member ? 'Leave Marble Race to change the games-night lobby.' : 'Join the room to continue.'});
  }
  next();
});

app.get('/api/rooms/:code', (_req, res) => {
  const { room, key, member } = res.locals;
  if (!member) return res.status(403).json({ error: 'Join the room to continue.' });
  res.json(roomState(room, key));
});

// Detailed history is fetched when a room member opens the recap, rather than
// sending every completed game's participant list on every live update.
app.get('/api/rooms/:code/recap', (_req, res) => {
  const {room, member} = res.locals;
  if (!member) return res.status(403).json({error:'Join the room to view its recap.'});
  res.json({game:room.game, revision:room.revision, night:publicNightResults(room, {full:true})});
});

app.get('/api/rooms/:code/content-safety', (_req, res) => {
  const details = contentSafetyDetails(res.locals.room, res.locals.key);
  if (!details) return res.status(403).json({error: 'Join the room to open room safety.'});
  res.json(details);
});

app.post('/api/rooms/:code/content-report', (req, res) => {
  const {room, key} = res.locals;
  const result = submitContentReport(room, key, req.body);
  if (result.error) return res.status(result.status).json({error: result.error});
  // Only managers and the reporter need a safety update. The other players
  // are not told who reported something or what the report contains.
  room.revision++;
  for (const [client, clientKey] of room.clients) {
    if (clientKey === key || controlsRoom(room, clientKey)) sendState(room, clientKey, client);
  }
  res.status(result.status).json({reportId: result.reportId});
});

// A safety reset intentionally discards scores, the queue and its recap too.
// Reconstruct from a small allowlist so a new game cannot retain an old custom
// quiz, answer, drawing or hidden phase-specific copy of the reported content.
function clearReportedGame(room, removePlayerId) {
  stopDeadline(room);
  for (const timer of [room.timer, room.autoTimer, room.hostUpdate, room.briefingTimer, room.welcomeTimer, room.forkTimer]) clearTimeout(timer);
  clearEstimateTimers(room);
  clearOfferTimer(room);
  const players = new Map([...room.players, ...room.waiting]);
  const removedKey = [...players].find(([, player]) => player.id === removePlayerId)?.[0];
  if (removedKey) {
    forgetSeat(room, removedKey);
    players.delete(removedKey);
    room.lastSeen.delete(removedKey);
    room.liveConnections.delete(removedKey);
    for (const [client, clientKey] of room.clients) {
      if (clientKey === removedKey) { room.clients.delete(client); client.end(); }
    }
  }
  const kept = Object.fromEntries(['code', 'host', 'clients', 'liveConnections', 'lastSeen', 'joinOptions', 'joinUrl', 'qr', 'guides', 'contentSafetyState', 'keepRevision', 'seatPasses', 'oldPasses']
    .filter(name => room[name] !== undefined).map(name => [name, room[name]]));
  const game = room.game + 1;
  const revision = room.revision;
  const captain = players.has(room.captain) ? room.captain : players.keys().next().value;
  const theme = room.theme;
  const lobbyVersion = room.lobbyVersion ?? 0;
  for (const name of Object.keys(room)) delete room[name];
  Object.assign(room, kept, {game, revision, captain, players, waiting: new Map(), answers: new Map(), seen: new Set(),
    night: {queue: [], entries: [], pace: 'game', played: 0, version: 0, completed: 0, results: [], standings: []},
    updated: Date.now(), lobbyVersion});
  // Keep only each player's profile; game-specific fields may hold old answers.
  for (const [key, player] of players) players.set(key, Object.fromEntries(['id', 'name', 'avatar', 'returning']
    .filter(name => player[name] !== undefined).map(name => [name, player[name]])));
  ensureContentSafety(room).adultConfirmed = false;
  resetGame(room, readSettings({mode: 'classic', category: 'mixed', count: 5, seconds: 0, theme}));
  room.picker = {mode: 'classic', version: 0};
  room.gathering = false;
  return true;
}

app.post('/api/rooms/:code/content-resolve', (req, res) => {
  const {room, key} = res.locals;
  const result = resolveContentReport(room, key, req.body, report => {
    if (report.action === 'clear-game') return clearReportedGame(room);
    if (report.action === 'remove-player') return clearReportedGame(room, report.playerId);
    return false;
  });
  if (result.error) return res.status(result.status).json({error: result.error});
  publish(room);
  res.sendStatus(204);
});

// The preview reuses the site's trusted invite origin, including the LAN
// adapter the host selected. Build its QR once per origin, only for the TV.
async function sendMarble(room, key, res) {
  let join;
  if (key === room.host && room.marble.phase === 'lobby') {
    const invite = new URL('/marble-preview/room.html', room.joinUrl);
    invite.searchParams.set('room', room.code);
    if (room.marbleInvite?.url !== invite.href) {
      room.marbleInvite = {url:invite.href, qr:QRCode.toDataURL(invite.href, {margin:2, width:220})};
    }
    const entry = room.marbleInvite;
    try {
      join = {joinUrl:entry.url, qr:await entry.qr};
    } catch (error) {
      if (room.marbleInvite === entry) delete room.marbleInvite;
      throw error;
    }
  }
  // Another controller can start or leave the room during QR encoding.
  if (!room.marble) return res.status(409).json({active:false, error:'Marble Race has closed. Return to the games-night lobby.'});
  const state = {...marbleSnapshot(room, key), game: room.game, contentSafety: publicContentSafety(room, key)};
  if (state.racers.length > 4) {
    // A full grid repeats course and skin metadata across twelve rows. On a
    // busy LAN, negotiate compression without changing any physics readings.
    res.vary('Accept-Encoding');
    if (res.req.acceptsEncodings('gzip','identity') === 'gzip') {
      const bytes = await gzipJSON(JSON.stringify(state), {level:1});
      return res.type('json').set('Content-Encoding','gzip').send(bytes);
    }
  }
  res.json(state.phase === 'lobby' && join ? {...state,...join} : state);
}

app.use('/api/rooms/:code/marble', (_req,res,next) => {
  if (!res.locals.member) return res.status(403).json({error:'Join the room to continue.'});
  next();
});

app.post('/api/rooms/:code/marble/enter', (req,res) => {
  const {room,key} = res.locals;
  if (!controlsRoom(room,key)) return res.status(403).json({error:'Only the TV host or captain can choose Marble Race.'});
  if (isGameComingSoon('marble')) return res.status(409).json({error:comingSoonMessage('marble')});
  // A carousel choice is bound to the exact shared selection. Direct entry
  // from Marble's host page still uses the existing game/lobby freshness.
  const pickerVersion = req.body?.pickerVersion;
  if (pickerVersion !== undefined && (!Number.isSafeInteger(pickerVersion) || !room.picker
    || room.picker.mode !== 'marble' || room.picker.version !== pickerVersion)) {
    return res.status(409).json({error:'The selected game has changed. Choose Marble Race again.'});
  }
  if (room.marble || !['lobby','finished'].includes(room.phase) || req.body?.game !== room.game || req.body?.lobbyVersion !== room.lobbyVersion) {
    return res.status(409).json({error:'The game or lobby has changed.'});
  }
  if (room.phase === 'finished') {
    room.game++;
    resetGame(room, room.settings);
  }
  room.marble = newMarbleRoom((room.lastMarbleHeat ?? 0) + 1);
  room.endedEarly = undefined;
  room.lobbyVersion++;
  publish(room);
  return sendMarble(room,key,res);
});

app.use('/api/rooms/:code/marble', (_req,res,next) => {
  if (!res.locals.room.marble) return res.status(409).json({active:false,error:'Marble Race has closed. Return to the games-night lobby.'});
  next();
});
app.get('/api/rooms/:code/marble', (_req,res) => sendMarble(res.locals.room,res.locals.key,res));
app.post('/api/rooms/:code/marble/:action', (req,res) => {
  const {room,key} = res.locals;
  const action = req.params.action;
  const held = room.marble.picks.size;
  const issue = marbleAction(room,key,action,req.body);
  if (issue) {
    // A refused command can still have released an abandoned pick on the way: keep the TV's copy current.
    if (room.marble.picks.size !== held) room.revision++;
    return res.status(issue[0]).json({error:issue[1]});
  }
  if (action === 'exit') {
    room.lastMarbleHeat = room.marble.heat;
    delete room.marble;
    room.lobbyVersion++;
    publish(room);
    return res.json({active:false});
  }
  room.revision++; // A pick, charge or new grid belongs in the TV's next copy.
  return sendMarble(room,key,res);
});

// The TV has no live connection: a captain may then move on the steps that are normally the TV's alone
// where that is allowed (public/captain-controls.js), so the room is never left stuck.
const tvAway = room => !liveConnection(room, room.host);

function controlsRoom(room, key) {
  return key === room.host || (room.captain !== undefined && key === room.captain);
}

// Board Race: a team whose every phone has gone cannot roll. While the TV is gone too, the captain rolls (and
// chooses the lane) for them (owner, 5 December 2026). A team with one member here still rolls for itself.
function teamHere(room, team) {
  return [...room.players].some(([playerKey, player]) => player.team === team.id && isConnected(room, playerKey));
}
const coversAbsentTeam = (room, key, team) => Boolean(team) && captainCovers(room, key) && !teamHere(room, team);

// The captain's role changes hands: by the TV, by the captain, or because the captain has been away for a while. The new
// captain's phone shows a short notice once (`captainNotice` in their view only).
function setCaptain(room, key, reason, by) {
  // The last captain's settings page closes with their role.
  if (room.settingUp?.by === 'captain') room.settingUp = undefined;
  room.captain = key;
  room.captainChange = { version: (room.captainChange?.version ?? 0) + 1, id: room.players.get(key).id, reason, ...(by && { by }), at: Date.now() };
}

/**
 * A captain whose phone has gone (phoneGone, for captainAwayMs, 10 seconds; a page reload or a moment's lock is
 * shorter) hands the role to somebody who is here: the person whose phone has been connected longest, never a
 * computer player or anyone away (owner, 5 and 23 December 2026). Worked out when presence is checked, every 3
 * seconds, and on each request rather than on a timer of its own, so a restart has none to lose.
 *
 * When the whole room drops at once (the Wi-Fi), the first phone back must not take the role from a captain a second
 * behind it: `captainAwaySince` counts only while somebody else is here. Returns true when the role moved.
 */
// Two of the checks 3 seconds apart, with a little to spare.
const captainSettleMs = Math.min(captainAwayMs, 5500);
function passCaptainIfAway(room, now = Date.now()) {
  const captain = room.captain;
  const order = [...room.players.keys()];
  const since = key => room.connectedSince?.get(key) ?? Infinity;
  const others = captain === undefined || !room.players.has(captain) || !phoneInDoubt(room, captain, now) ? []
    : order.filter(key => key !== captain && !isComputerKey(key));
  const live = others.filter(key => liveConnection(room, key) && !phoneGone(room, key, 0, now));
  // A phone that cannot hold a live stream asks every few seconds instead: it is here too, but comes second.
  const next = (live.length ? live : others.filter(key => !phoneGone(room, key, captainAwayMs / 2, now)))
    .sort((a, b) => since(a) - since(b) || order.indexOf(a) - order.indexOf(b))[0];
  if (next === undefined) { room.captainAwaySince = undefined; return false; }
  room.captainAwaySince ??= now;
  // A phone that never opened a live stream has only polled: it is given the older two minutes.
  const gone = room.connectedSince?.has(captain) ? phoneGone(room, captain, captainAwayMs, now) : longAway(room, captain, now);
  if (!gone || now - room.captainAwaySince < captainSettleMs) return false;
  room.captainAwaySince = undefined;
  // Back again, the old captain is an ordinary player whose time here starts afresh: not the next in line.
  if (room.connectedSince?.has(captain)) room.connectedSince.set(captain, now);
  setCaptain(room, next, 'away');
  return true;
}

const debateNext = room => room.phase === 'debate-first' ? 'Next speaker' : room.phase === 'debate-second' ? 'Open ballot'
  : room.phase === 'debate-vote' ? 'Close ballot' : room.index + 1 < room.count ? 'Next debate' : 'Final standings';

/**
 * The one step the captain's phone covers for a TV that has gone (owner, 5 December 2026), or undefined.
 * Built from the same public views the TV is sent, so the phone is offered exactly what the TV would be;
 * every request it leads to goes through the same legality, retry and freshness checks as the TV's.
 */
function captainCover(room, key, state) {
  if (!captainCovers(room, key) || state.phase === 'waiting' || state.pausedAt && room.mode !== 'debate') return undefined;
  const name = list => list?.find(player => player.id === (state.bank ?? state.cardTable)?.currentPlayerId)?.name ?? 'The player';
  if (state.bank?.canPass) return { kind: 'bank-pass', label: 'End ' + name(state.bank.players) + '’s turn', warning: state.bank.passWarning, confirm: true };
  if (state.strike?.canBowlLater || state.strike?.canFinishWithout) return { kind: 'strike-absent', label: (state.strike.active?.name ?? 'The bowler') + ' is away' };
  if (state.offer?.canPass) return { kind: 'offer-pass', label: state.offer.pass.label + ': ' + state.offer.turn.contestant.name, warning: state.offer.pass.warning, confirm: true };
  if (state.cardTable?.canPass) return { kind: 'card-pass', label: 'Pass ' + name(state.cardTable.players) + '’s turn', warning: state.cardTable.passWarning, confirm: true };
  if (room.mode === 'board' && room.phase === 'ready') {
    const team = room.teams[room.index % room.teams.length];
    if (!coversAbsentTeam(room, key, team)) return undefined;
    const who = (room.playStyle === 'individual' ? '' : 'Team ') + team.name;
    if (boardRequiresChoice(room.boardLength, team.position, team.pathChoice))
      return { kind: 'board-path', label: 'Choose a lane for ' + who, options: boardPathChoices.map(option => ({ value: option.id, label: option.name })) };
    return { kind: 'board-roll', label: 'Roll for ' + who };
  }
  if (room.mode === 'gridgambit' && state.party?.canSkip) return { kind: 'grid-skip', label: 'Skip ' + state.party.active.name + '’s turn' };
  if (room.mode === 'potato' && state.party?.canRescue) return { kind: 'potato-rescue', label: 'Move the potato on from ' + state.party.holder.name };
  if (room.mode === 'tracks' && room.phase === 'party-build') return { kind: 'advance', label: 'Close the card vote' };
  // The lever itself is the driver's own screen, shown to the captain by the Fork view (canJudge).
  if (room.mode === 'tracks' && room.phase === 'party-judge' && state.party?.canJudge && !state.party.judge)
    return { kind: 'fork-verdict', label: 'Pull the lever for ' + state.party.driver.name };
  if (room.mode === 'debate' && tvStepWhenGone(room.mode, room.phase))
    return room.pausedAt ? { kind: 'resume', label: 'Resume the timer' } : { kind: 'advance', label: debateNext(room) };
  return undefined;
}

function publicNightState(room) {
  const cached = nightViews.get(room);
  if (cached?.revision === room.revision) return cached.view;
  const view = {...publicNight(room), ...publicNightResults(room)};
  nightViews.set(room, {revision:room.revision, view});
  return view;
}

function roomState(room, key, ranked = rankings(room), counts = liveCounts(room)) {
  const isHost = key === room.host;
  const captain = room.players.get(room.captain);
  const waiting = room.waiting.get(key);
  const player = room.players.get(key) ?? waiting;
  const { phase, index, code, category, questions, ends, opened, seconds, game, players, answers, qr, joinUrl } = room;
  const question = room.privateQuestions ? room.privateRound?.get(key) : questions[index];
  const visible = !waiting && (phase === 'question' || phase === 'reveal');
  const hiddenScores = room.scoreInterval !== 1 && !['lobby', 'finished'].includes(phase);
  const publicPlayer = ({ rounds, fastest, slowest, misses, comebacks, lifeLostAt, outAt, returning, rightTime, rights, freeMissUsed, freeMissAt, quietQuestions, ...entry }) => phase === 'lobby' && isHost
    ? { ...entry, connected: counts.ids.has(entry.id) } : phase === 'finished' && heartsOnly(room.mode) ? { ...entry, finish: heartsFinish({ ...entry, outAt }) } : entry;
  const revealed = phase === 'reveal';
  // Knockout's hearts come before its answers: who lost one is out from the hearts scene on, the answer only after it.
  const heartsOut = room.mode === 'knockout' && !waiting && (phase === 'hearts' || revealed);
  const answer = answers.get(key);
  const { correct, ...publicQuestion } = question ?? {};
  const estimateHold = revealed && isEstimateShow(room.mode) ? estimateStage(room) : 'results';
  const holdOutcome = estimateHold !== 'results';
  const holdAnswer = estimateHold === 'guesses';
  // Until the winner moment, every view sees pre-round scores and standings.
  const held = entry => {
    if (!holdOutcome) return entry;
    const saved = room.estimateReveal?.before?.get(entry.id);
    // Older kept rooms did not snapshot lives. Their explicit list of this
    // round's eliminations reconstructs the prior state without guessing who
    // lost. If that list is absent too, withhold the unknown life value.
    const lives = saved?.lives ?? (Array.isArray(room.wayOut)
      ? room.wayOut.some(row => row.id === entry.id) ? 1 : entry.lives : undefined);
    return { ...entry, ...saved, ...(room.mode === 'wayoff' ? { lives } : {}) };
  };
  // Start from the same insertion order as an ordinary ranking. Starting from
  // the post-round order would leak its winner through a stable held-score tie.
  const standingsOrder = holdOutcome ? [...players.values()].map(held).sort(playerOrder(room)) : ranked;
  const heldRemaining = room.estimateReveal?.remainingBefore
    ?? (Array.isArray(room.wayOut) ? room.remaining + room.wayOut.length : undefined);
  const finalRanks = phase === 'finished' ? finishRanks(room, ranked, comparePlayers) : undefined;
  const leaderboard = (isHost && !hiddenScores ? standingsOrder : !waiting && phase === 'finished' ? standingsOrder.slice(0, 10) : [])
    .map(entry => ({...publicPlayer(entry), ...(finalRanks?.has(entry.id) && {rank:finalRanks.get(entry.id)})}));
  const activeTeam = room.mode === 'board' && room.teams.length ? index % room.teams.length : undefined;
  const scoreBreak = phase === 'score-break' && !waiting ? room.scoreBreak : undefined;
  const ownCheckpoint = scoreBreak && player ? room.lastScoreBreak.get(room.teams.length ? player.team : player.id)?.row : undefined;
  const scoresPublished = room.scoreInterval === 1 || phase === 'finished';
  const playerScore = room.lastScoreBreak.get(player?.id)?.row.score ?? 0;
  // TV only: who has locked in, in lock order, never what they chose. After the
  // reveal each stamp says right or wrong; So Close stages its own reveal.
  // Sized for a full room of 300: the TV gets the 12 most recent faces plus
  // the totals, not one entry per player on every update.
  const showLocks = isHost && visible && !(revealed && isEstimateShow(room.mode));
  const lockList = showLocks ? [...answers] : [];
  const lockIns = showLocks ? lockList.slice(-12).flatMap(([playerKey, entry]) => {
    const participant = players.get(playerKey);
    // A Danger pass is shown as "passed" only once the question has closed; before that it is just locked in.
    return participant ? [{ id: participant.id, name: participant.name, avatar: participant.avatar, ...(revealed ? { won: Boolean(entry.won), ...(entry.pass ? { passed: true } : {}) } : {}) }] : [];
  }) : undefined;
  const lockCount = showLocks ? lockList.length : undefined;
  const lockRight = showLocks && revealed ? lockList.filter(([, entry]) => entry.won).length : undefined;
  // A free miss shows with the results: the TV names who was away, and each of them is told on their own phone.
  const freeMissShown = heartsOut || revealed && !holdOutcome && room.mode === 'wayoff';
  const freeMisses = freeMissShown && isHost ? [...players.values()].filter(entry => entry.freeMissAt === index)
    .map(entry => ({ id: entry.id, name: entry.name, avatar: entry.avatar })) : undefined;
  const state = { revision: room.revision, code, category, phase: waiting ? 'waiting' : phase, index, questionVersion: room.questionVersion, total: room.count, seconds, game, opened, ends, answered: answers.size,
    contentSafety: publicContentSafety(room, key),
    lockIns, lockCount, lockRight, potatoSeconds: room.potatoSeconds, potatoStyle: room.mode === 'potato' ? room.potatoStyle ?? defaultPotatoStyle : undefined,
    bankTarget: room.bankTarget, bankJokerCount: room.bankJokerCount, relicBattle: room.relicBattle, relicFights: room.relicFights,
    bank: waiting ? undefined : publicBank(room, key),
    strike: waiting ? undefined : publicStrike(room, key), strikeFrames: room.strikeFrames, strikeMode: room.strikeMode, strikeTeams: room.strikeTeams, strikeTarget: room.strikeTarget,
    cardTable: waiting ? undefined : publicCardTable(room, key),
    offer: waiting ? undefined : publicOffer(room, key), offerRules: room.mode === 'offer' ? room.offerRules : undefined,
    slam: waiting ? undefined : publicSlam(room, key),
    slamMatch: room.slamMatch, slamBell: room.slamBell, slamFormat: room.mode === 'slamdeck' ? room.slamFormat ?? 'classic' : undefined,
    mainEventRules: room.mode === 'slamdeck' && room.slamFormat === 'main-event' ? room.mainEventRules : undefined,
    mainEvent: waiting ? undefined : publicMainEvent(room, key),
    wayOut: room.mode === 'wayoff' && revealed && estimateHold === 'results' ? room.wayOut : undefined,
    wayLevel: room.mode === 'wayoff' && revealed && estimateHold === 'results' ? room.wayLevel : undefined,
    stillIn: room.mode === 'wayoff' && phase !== 'lobby' ? holdOutcome ? heldRemaining : room.remaining : undefined,
    out: room.mode === 'wayoff' && player && held(player).lives !== undefined ? held(player).lives === 0 : undefined,
    liveGuesses: isHost && phase === 'question' && !room.privateQuestions && room.questions[index]?.type === 'estimate' ? liveGuesses(room) : undefined,
    picker: phase === 'lobby' && !waiting && room.picker ? { ...room.picker } : undefined,
    // Who has a game's settings page open ('tv' or 'captain'), so the other screens can say so.
    settingUp: phase === 'lobby' && !waiting ? room.settingUp : undefined,
    // The lobby after a game was ended early: every screen says so (no points were given for it).
    // The TV and captain only, in the lobby: seats whose phones have been away for a while and can be removed.
    awaySeats: phase === 'lobby' && controlsRoom(room, key) ? longAwaySeats(room).map(({ id, name }) => ({ id, name })) : undefined,
    endedEarly: phase === 'lobby' && !waiting && !room.marble && room.endedEarly ? { mode: room.endedEarly.mode } : undefined,
    welcome: phase === 'lobby' && !waiting ? room.welcome : undefined,
    // The waiting room before "Start the party": join, but no carousel yet.
    gathering: phase === 'lobby' && !waiting && room.picker && room.gathering ? true : undefined,
    // The chosen game's "how to play" guide is on the TV.
    briefing: phase === 'lobby' && !waiting && !room.picker ? room.briefing : undefined,
    // TV only: everyone here has played or seen the welcome before.
    everyoneReturning: isHost && players.size > 0 && [...players.values()].every(entry => entry.returning) || undefined,
    connected: counts.connected, computerCount: counts.computers || undefined, waitingCount: room.waiting.size, responseTarget: counts.target,
    // Someone who joined part-way through is only told whether the game they are waiting on is over.
    waitingAtResults: waiting && phase === 'finished' ? true : undefined,
    readyCount: phase === 'lobby' ? counts.ready : undefined, lobbyVersion: room.lobbyVersion,
    notReadyCount: phase === 'lobby' ? counts.notReady.length : undefined, notReady: phase === 'lobby' ? counts.notReady.slice(0, 2) : undefined,
    pausedAt: !waiting && room.pausedAt ? room.pausedAt : undefined, clockVersion: room.clockVersion,
    night: publicNightState(room), cup: publicCup(room), difficulty: room.difficulty, questionDifficulty: room.questionDifficulty, phaseTimers: room.phaseTimers, sketchDifficulty: room.sketchDifficulty, raceQuestionSeconds:room.raceQuestionSeconds, prediction: publicPrediction(room, key),
    scoring: room.scoring, boardSpeed: room.boardSpeed, boost: roundMultiplier(room.scoring, index, room.count),
    scoreInterval: room.scoreInterval, scoreCheckpointNext: revealed && !waiting && scoreCheckpointDue(room),
    scoreBreak: scoreBreak ? {
      starts: scoreBreak.starts, number: scoreBreak.number, entryCount: scoreBreak.entries.length,
      entries: isHost ? scoreBreak.entries : undefined,
      own: ownCheckpoint,
    } : undefined,
    ceremony: isHost && phase === 'finished' && room.ceremony ? { starts: room.ceremony.starts, skipped: room.ceremony.skipped, steps: room.ceremony.steps } : undefined,
    awards: isHost && phase === 'finished' ? room.awards?.map(({ winners, ...award }) => award) : undefined,
    // A phone hears of its own place and awards only, at the moment the TV gets to them; at once when there is no TV.
    ...(player && !waiting && phase === 'finished' ? ownFinale(tvAway(room) ? { awards: room.awards } : room, player) : undefined),
    mode: room.mode, bluffDiscussion: room.bluffDiscussion, moreLessStyle:room.moreLessStyle, moreLessDifficulty:room.mode==='moreless'?(room.moreLessDifficulty ?? defaultMoreLessDifficulty):undefined, rareScoring:room.rareScoring, edgeStyle:room.mode==='edge'?(room.edgeStyle ?? 'counters'):undefined, playStyle: room.playStyle, privateQuestions: room.privateQuestions, party: waiting ? undefined : publicParty(room, key), whoIsIn: waiting ? undefined : partyWhoIsIn(room), race: room.mode === 'quizrace' && room.race ? publicRaceState(room.race, key, isHost) : undefined, raceLength: room.raceLength, raceTrack: room.raceTrack, raceDifficulty: room.raceDifficulty, raceLeague: room.raceLeague || undefined,
    // `playing` flips when the replay ends, so every screen's state changes and the results come up everywhere at once.
    raceReplay: room.mode === 'quizrace' && room.replayShow && ['finished', 'race-standings'].includes(room.phase) ? { ...room.replayShow, playing: Date.now() < room.replayShow.until } : undefined,
    raceStyle: room.mode === 'quizrace' ? room.raceStyle : undefined, league: room.mode === 'quizrace' ? publicLeague(room) : undefined, phoneView: room.phoneView, isCaptain: key === room.captain, tvAway: key === room.captain && tvAway(room) || undefined, captainId: captain?.id, captainName: captain?.name,
    quizTitle: room.customQuiz?.title, quizTypes: room.quizTypes,
    // Names and mascots of everyone playing, so each screen can show a face beside a name.
    // Already visible to the room in the lobby; left out of very large rooms to keep updates small.
    roster: !waiting && players.size <= 60 ? [...players.values()].map(entry => ({ id: entry.id, name: entry.name, avatar: entry.avatar, ...(entry.computer && { computer: { level: entry.computer.level } }) })) : undefined,
    // The TV and the captain, in the lobby: the computer players control (only for games that support them).
    computers: phase === 'lobby' && !waiting && !room.marble && controlsRoom(room, key) ? lobbyComputers(room) : undefined,
    includeChristmas: room.includeChristmas, afterDark: room.afterDark || undefined, afterHoursNight: room.afterHoursNight || undefined, autoReveal: room.autoReveal, theme: room.theme, format: room.format, motion: room.motion, activeTeam,
    showdownRound: publicShowdownRound(room, hiddenScores),
    teams: hiddenScores ? room.teams.map(team => ({ ...team, score: room.lastScoreBreak.get(team.id)?.row.score ?? 0, roundPoints: undefined })) : phase === 'finished' && heartsOnly(room.mode) ? teamsByHearts(room) : room.teams,
    lastTurn: revealed && !holdOutcome && finalTurn(room), teamWinners: phase === 'finished' && room.teams.length ? winningTeams(room) : undefined, teamCount: room.teamCount, boardLength: room.boardLength,
    teamPreview: phase === 'lobby' && room.players.size &&
      (room.playStyle === 'teams' || (room.mode === 'board' && room.players.size <= 4)) ?
      teamAssignments(room.players,room.mode,room.playStyle,room.teamCount,{allowUnfilled:true}).groups : undefined,
    raceTeams: room.mode === 'quizrace' && room.teams.length && room.race ?
      room.teams.map(team => {
        const racers = [...room.race.racers.values()].filter(racer => team.members.some(member => member.id === racer.id));
        return {id:team.id,name:team.name,color:team.color,size:team.size,
          distance:Math.max(0,...racers.map(racer => racer.distance)),
          finishedAt:Math.min(Infinity,...racers.map(racer => racer.finishedAt ?? Infinity))};
      }).sort((a,b)=>a.finishedAt-b.finishedAt || b.distance-a.distance) : undefined,
    boardFork: room.mode === 'board' ? boardFork(room.boardLength) : undefined,
    // 50/50 goes to the team that played it and to nobody else, the TV included.
    removedOptions: room.mode === 'board' && phase === 'question' && player && room.fifty?.get(player.team)?.index === index ? room.fifty.get(player.team).removed : undefined,
    questionRefreshed: room.mode === 'board' && phase === 'question' && room.skipped?.index === index ? room.teams[room.skipped.by]?.name : undefined,
    players: leaderboard, playerCount: players.size, player: player ? { ...publicPlayer(held(player)), score: scoresPublished ? held(player).score : playerScore } : undefined,
    review: !waiting && phase === 'finished' ? (room.privateQuestions ? room.privateReview.get(key) ?? [] : room.roundReview).map((review, i) => ({
      ...review,
      prompt: isHost || room.phoneView === 'full' ? review.prompt : undefined,
      result: player?.rounds[i],
    })) : undefined,
    remaining: room.mode === 'knockout' && phase !== 'lobby' ? room.remaining : undefined,
    level: room.mode === 'knockout' && phase !== 'lobby' ? knockoutLevel(index) : undefined,
    levelUp: room.mode === 'knockout' && phase === 'question' && index > 0 && index < KNOCKOUT_QUESTIONS && index % KNOCKOUT_PER_LEVEL === 0 ? true : undefined,
    quickWin: heartsOut && room.players.size > 2 && index === 2 && room.remaining === 1 ? true : undefined,
    decider: room.mode === 'knockout' && phase !== 'lobby' && room.decider ? true : undefined,
    deciderBoard: room.mode === 'knockout' && revealed && isHost ? room.deciderBoard : undefined,
    knockoutNote: heartsOut ? room.knockoutNote : undefined,
    hearts: heartsOut && phase === 'hearts' && isHost ? heartsBoard(room) : undefined,
    // The TV, once the answer is up: who stood where. Phones are never told what anyone else picked.
    picks: room.mode === 'knockout' && revealed && isHost && !room.privateQuestions && ['choice', 'boolean'].includes(question?.type) ? answerPicks(room, question.options.length) : undefined,
    // Your own phone only: whether you lost a heart this round (and went out).
    lostLife: heartsOut && player?.lifeLostAt === index ? true : undefined,
    knockedOut: heartsOut && player?.outAt === index ? true : undefined,
    freeMiss: freeMissShown && player?.freeMissAt === index ? true : undefined,
    freeMisses: freeMisses?.length ? freeMisses : undefined,
    rank: player ? finalRanks?.get(player.id) : undefined, selection: answers.get(key)?.option, now: Date.now(),
    answerCorrect: revealed && answer && !holdOutcome ? Boolean(answer.won) : undefined,
    earned: revealed && !hiddenScores && !holdOutcome && (answer?.won || answer && room.mode === 'soclose') ? answer.points : undefined,
    closest: revealed && !holdOutcome && question?.type === 'estimate' ? room.closest : undefined,
    estimateReveal: isEstimateShow(room.mode) && revealed && !waiting && room.estimateReveal ? {
      starts: room.estimateReveal.starts, count: room.estimateReveal.count, skipped: room.estimateReveal.skipped, stage: estimateHold,
      version: room.estimateReveal.version ?? 1,
    } : undefined,
    estimateGuesses: isEstimateShow(room.mode) && revealed && isHost && room.estimateGuesses ? (holdOutcome
      ? room.estimateGuesses.map(({ id, name, guess }) => ({ id, name, guess })).sort((a, b) => a.guess - b.guess || a.id.localeCompare(b.id))
      : room.estimateGuesses) : undefined,
    breakdown: revealed && isHost && !room.privateQuestions && ['choice', 'boolean'].includes(question.type) ? question.options.map((_, option) =>
      [...answers.values()].filter(entry => entry.option === option).length) : undefined,
    question: visible && question ? { ...publicQuestion, ...(question.type === 'estimate' && (!revealed || holdAnswer) ? { min: undefined, max: undefined } : {}), historyId:triviaFactId(question.prompt), basePoints: room.motion?.points ?? (question.type === 'estimate' && room.legacyScoring ? 1000 : room.scoring?.base), prompt: isHost || room.phoneView === 'full' ? publicQuestion.prompt : undefined, correct: revealed && !holdAnswer ? correct : undefined, source: revealed && !holdAnswer ? answerSourceFor(room.mode, question.prompt) : undefined } : undefined,
    marblePreview: room.marble ? true : undefined,
    classicRules: twistModes.includes(room.mode) ? room.classicRules === true : undefined,
    twist: waiting ? undefined : publicTwist(room, key, { isHost, hiddenScores }),
    wheelTurn: waiting ? undefined : publicWheelTurn(room, key, { controls: controlsRoom(room, key) }),
    qr: isHost ? qr : undefined, joinUrl: isHost ? joinUrl : undefined,
    joinOptions: isHost ? room.joinOptions : undefined };
  // The captain's phone only: a short "you are the captain now" notice after the role has moved to them.
  if (key === room.captain && !waiting && room.captainChange?.id === player?.id) {
    const { at, ...notice } = room.captainChange;
    state.captainNotice = notice;
  }
  // The TV and the other phones say who the new captain is for a few seconds, whichever way the role moved.
  if (key !== room.captain && room.captainChange && Date.now() - room.captainChange.at < captainNewsMs && captain) state.captainNews = { version: room.captainChange.version, name: captain.name };
  // The captain's phone only: who the role can be passed to (names and ids that every screen already has).
  if (key === room.captain && !waiting) state.captainChoices = [...room.players]
    .filter(([other]) => other !== key && !isComputerKey(other)).map(([other, { id, name }]) => ({ id, name, here: isConnected(room, other) }));
  // The captain's phone only: the TV has been gone longer than the reconnect grace, and the step it covers.
  if (key === room.captain && !waiting && tvGone(room)) {
    state.tvGone = true;
    state.captainCover = captainCover(room, key, state);
  }
  return state;
}

// Level on points in a quiz goes to whoever answered their right answers faster
// (`pace`, average milliseconds). Games that never set a pace still share places.
const paceOf = entry => entry.pace ?? 0;
const comparePlayers = (a, b) => (b.lives ?? 0) - (a.lives ?? 0) || b.score - a.score || paceOf(a) - paceOf(b);
const playerOrder = room => ['knockout','wayoff'].includes(room.mode) ? survivalOrder(comparePlayers) : comparePlayers;
const compareTeams = (mode, spaces) => mode === 'board' ? compareBoardTeams(spaces) : (a, b) => b.score - a.score || paceOf(a) - paceOf(b);

// Hot Potato awards no points: whoever is caught holding it finishes last and
// everyone else shares first. Ranking by score would tie the whole room, so the
// caught player used to collect a win and three Game Night stars. Its order and
// places live in potato-results.js.
const caughtHolder = potatoCaughtId;

// A race league: points for every placing over three races, one on each circuit. The table is ordered by
// points, then by the most recent race, so there is always one champion.
function leagueTable(room) {
  return room.league ? leagueStandings(room.league).filter(row => room.players.has(row.key)) : [];
}

function publicLeague(room) {
  const { league } = room;
  if (!league) return undefined;
  const next = league.round < league.races ? leagueCircuits[league.round] : undefined;
  return { races: league.races, round: league.round, next, nextTrack: next ? leagueTrack(room.raceTrack, league.round) : undefined,
    table: leagueTable(room).map((row, index) => { const player = room.players.get(row.key); return { id: player.id, name: player.name, position: index + 1, points: row.points, gained: row.gained }; }) };
}

/** A league race has finished: score it. Returns true when the league is over. */
function finishLeagueRace(room) {
  const keyOf = racer => [...room.race.racers].find(([, entry]) => entry === racer)?.[0];
  const over = scoreLeagueRace(room.league, racePlacings(room.race).map(keyOf));
  for (const [key, player] of room.players) if (room.league.points.has(key)) player.score = room.league.points.get(key);
  return over;
}

// Catch Up is won by a side (rounds, then right answers, then fewer mistakes).
// Every member shares the side's place, whatever their individual points.
function catchUpPlaces(room) {
  if (room.mode !== 'catchup' || room.phase !== 'finished') return;
  const outcome = publicParty(room, room.host);
  if (outcome?.sides?.length !== 2) return;
  const places = new Map();
  for (const side of outcome.sides) {
    for (const member of side.members) places.set(member.id, outcome.champion === null || side.id === outcome.champion ? 1 : 2);
  }
  return places;
}

function rankings(room) {
  if (room.mode === 'potato') return potatoOrder(room);
  if (room.mode === 'strike' && room.strike) return strikeOrder(room);
  const sidePlaces = catchUpPlaces(room);
  if (sidePlaces) return [...room.players.values()].sort((a, b) => (sidePlaces.get(a.id) ?? 3) - (sidePlaces.get(b.id) ?? 3) || comparePlayers(a, b));
  if (room.mode === 'quizrace' && room.league) return leagueTable(room).map(row => room.players.get(row.key));
  if (room.mode === 'quizrace' && room.race) return racePlacings(room.race).map(r => [...room.players.values()].find(p => p.id === r.id));
  return caughtLast([...room.players.values()], playerOrder(room), caughtHolder(room));
}

function finishRanks(room, rows, compare) {
  if (cardTableModes.includes(room.mode)) return cardTableRanks(room);
  // Pinfall Party: finishers by total; a bowler who did not finish has no place (as Hot Potato's watchers).
  if (room.mode === 'strike') return strikeRanks(room);
  if (room.mode === 'offer') return offerRanks(room);
  if (room.mode === 'slamdeck') return room.slamFormat === 'main-event' ? mainEventRanks(room) : slamRanks(room);
  if (room.mode === 'potato') return potatoPlacings(room);
  const sidePlaces = catchUpPlaces(room);
  if (sidePlaces) return sidePlaces;
  return orderedFinishRanks(rows, ['knockout','wayoff'].includes(room.mode) ? survivalOrder(compare) : compare, { distinctPositions: room.mode === 'quizrace' && Boolean(room.race), caughtId: caughtHolder(room) });
}

// Every returned place is keyed by the stable player ID, including team awards.
function nightPlacings(room) {
  if (cardTableModes.includes(room.mode)) return cardTableRanks(room);
  if (room.mode === 'offer') return offerRanks(room);
  if (room.mode === 'slamdeck') return room.slamFormat === 'main-event' ? mainEventRanks(room) : slamRanks(room);
  if (room.mode === 'bloodmoon') {
    const places = new Map();
    const {winner, roles} = room.party ?? {};
    if (winner !== 'village' && winner !== 'vampires') return places;
    // Survival and Night Cipher bonuses affect personal scores. The faction
    // verdict decides evening stars for everyone who actually received a role.
    for (const [key, role] of roles) {
      const player = room.players.get(key);
      const faction = role === 'vampire' ? 'vampires' : 'village';
      if (player) places.set(player.id, faction === winner ? 1 : 2);
    }
    return places;
  }
  // These games form their own sides. Their final verdict includes tie-breaks
  // (answers and mistakes, or fewer passes) that raw player points do not encode.
  if (room.mode === 'catchup' || room.mode === 'dontlook') {
    const outcome = publicParty(room, room.host);
    const sides = outcome?.sides ?? outcome?.teams;
    if (sides?.length === 2) {
      const places = new Map();
      for (const side of sides) {
        const place = outcome.champion === null || side.id === outcome.champion ? 1 : 2;
        for (const member of side.members) places.set(member.id, place);
      }
      return places;
    }
  }
  // Fork teams change each round and the final Driver has no track. Their
  // accumulated individual points decide the match. Races use finish order.
  const stableTeams = room.teams.length && room.mode !== 'tracks' && room.mode !== 'quizrace' &&
    (room.playStyle === 'teams' || room.mode === 'board');
  if (stableTeams) {
    const compare = finalTeamOrder(room);
    const teamRanks = placementRanks([...room.teams].sort(compare), compare);
    const places = new Map();
    for (const team of room.teams) {
      for (const member of team.members) places.set(member.id, teamRanks.get(team.id));
    }
    return places;
  }
  // Tumble Tray places only players who answered at least one question (eligible entrants).
  const entrants = edgeEntrants(room);
  if (entrants) return finishRanks(room, rankings(room).filter(player => entrants.has(player.id)), comparePlayers);
  return finishRanks(room, rankings(room), comparePlayers);
}

function nightOutcome(room, ranks) {
  if (room.mode === 'potato' && room.potatoSeconds === 0) return {kind:'unscored',practice:true};
  if (room.mode === 'bloodmoon' && ['village','vampires'].includes(room.party?.winner)) {
    return {kind:'faction',names:[room.party.winner === 'village' ? 'Village' : 'Vampires']};
  }
  if (room.mode === 'catchup' || room.mode === 'dontlook') {
    const result = publicParty(room, room.host);
    const sides = result?.sides ?? result?.teams;
    if (room.mode === 'dontlook' && sides?.length === 1) return {kind:'cooperative'};
    if (sides?.length === 2) {
      const winners = sides.filter(side => result.champion === null || side.id === result.champion);
      return {kind:winners.length > 1 ? 'shared-team' : 'team',names:winners.map(side => side.name)};
    }
  }
  const stableTeams = room.teams.length && room.mode !== 'tracks' && room.mode !== 'quizrace' &&
    (room.playStyle === 'teams' || room.mode === 'board');
  if (stableTeams) {
    const winners = room.teams.filter(team => team.members.some(member => ranks.get(member.id) === 1));
    return {kind:winners.length > 1 ? 'shared-team' : 'team',names:winners.map(team => team.name)};
  }
}

function recordNightResult(room) {
  if (room.phase !== 'finished' || room.night.lastScoredGame === room.game) return;
  const ranks = nightPlacings(room);
  if (storeNightResult(room, {ranks, caughtId:caughtHolder(room), outcome:nightOutcome(room, ranks)})) {
    recordCupResult(room, room.night.results.at(-1));
  }
}

function liveCounts(room) {
  const ids = new Set();
  let ready = 0;
  let computers = 0;
  // The captain is ready when they press Start, so nobody waits for them to say so first (owner, 23 December 2026:
  // the captain picks and sets up the game, everyone says they are ready, then it starts).
  const captain = room.players.has(room.captain) ? room.captain : room.players.keys().next().value;
  const notReady = [];
  for (const [key, player] of room.players) {
    if (!isConnected(room, key)) continue;
    ids.add(player.id);
    if (player.ready || key === captain) ready++;
    else notReady.push(player.name);
    if (isComputerKey(key)) computers++;
  }
  // `connected` counts the computer players (they count towards a game's minimum); the lobby shows people and
  // computer players separately from `computers`.
  return { ids, ready, notReady, computers, connected: ids.size, target: responseTarget(room) };
}

function canWriteLive(client) {
  if (client.destroyed || client.writableEnded) return false;
  if (client.writableLength <= 128 * 1024) return true;
  client.destroy();
  return false;
}

function sendState(room, key, client, ranked, counts) {
  if (!canWriteLive(client)) return;
  client.write(JSON.stringify(roomState(room, key, ranked, counts)) + '\n');
}

/** Times the end-of-game show, so the TV and every phone are at the same place in it. Games with an engine of their own only say that it has begun. */
function timeFinale(room) {
  if (room.phase === 'finished' && sharedFinales.includes(room.mode)) room.ceremony ??= { starts: Date.now(), skipped: false };
  if (room.phase !== 'finished' || !room.ceremony || room.ceremony.steps) return;
  const { starts, skipped } = room.ceremony, ranked = rankings(room), ranks = finishRanks(room, ranked, comparePlayers);
  room.ceremony = { ...openCeremony(room.mode === 'showdown' ? showdownFrames(room.teams, room.awards)
    : revealFrames(ranked.map(player => ({ id: player.id, score: player.score, lives: player.lives, rank: ranks.get(player.id) })), room.awards), starts), skipped };
}

function publish(room, hostOnly = false) {
  timeFinale(room);
  syncPartyTimer(room,publish);
  recordNightResult(room);
  room.revision++;
  planComputers(room, computerHooks);
  if (!hostOnly) {
    clearTimeout(room.hostUpdate);
    room.hostUpdate = undefined;
    const ranked = rankings(room);
    const counts = liveCounts(room);
    for (const [client, key] of room.clients) sendState(room, key, client, ranked, counts);
    return;
  }
  if (!room.hostUpdate) {
    room.hostUpdate = setTimeout(() => roomTask(room, 'host update', () => {
      room.hostUpdate = undefined;
      const ranked = rankings(room);
      const counts = liveCounts(room);
      for (const [client, key] of room.clients) {
        if (room.phase === 'lobby' || controlsRoom(room, key)) sendState(room, key, client, ranked, counts);
      }
    }), 100);
  }
}

// Let the TV host switch to a reachable network adapter. Do not allow arbitrary external URLs.
app.post('/api/rooms/:code/invite', async (req, res) => {
  const {room, key} = res.locals;
  if (key !== room.host) return res.status(403).json({error: 'Only the TV host can change the join address.'});
  const option = room.joinOptions?.find(entry => entry.origin === req.body?.origin);
  if (!option) return res.status(400).json({error: 'Choose one of the listed connection addresses.'});
  const url = qrJoinUrl(option.origin, room.code);
  try {
    const qr = await QRCode.toDataURL(url, {margin: 2, width: 220});
    room.joinUrl = url;
    room.qr = qr;
    publish(room);
    res.sendStatus(204);
  } catch {
    res.status(500).json({error: 'Could not generate the new QR code. Try again.'});
  }
});

app.get('/api/rooms/:code/live', (req, res) => {
  const { room, key, member } = res.locals;
  if (!member) return res.status(403).json({ error: 'Join the room to continue.' });
  if (liveConnection(room, key)) {
    return res.set('Retry-After', '5').status(409).json({ error: 'This session is already receiving live updates. Try again shortly.' });
  }
  res.set({ 'Content-Type': 'application/x-ndjson', 'X-Accel-Buffering': 'no', 'Cache-Control': 'no-store, no-transform' });
  res.flushHeaders();
  room.clients.set(res, key);
  res.once('close', () => {
    room.clients.delete(res);
    room.updated = Date.now();
  });
  trackConnection(room, key, res);
  // This page will say "here" every few seconds: from now on its silence means something.
  if (req.get('x-says-here')) noteHere(room, key);
  sendState(room, key, res);
});

app.post('/api/rooms/:code/join', (req, res) => {
  const { room } = res.locals;
  const retry = joinBudget.retryIn(room.code + '/' + req.ip);
  if (retry) return res.set('Retry-After', String(retry)).status(429).json({ error: 'Too many attempts to join. Wait a moment and try again.' });
  const name = typeof req.body?.name === 'string' ? req.body.name.normalize('NFC').trim() : '';
  if (!name || name.length > 24 || /[\p{Cc}\p{Bidi_Control}]/u.test(name)) {
    return res.status(400).json({ error: 'Enter a nickname of up to 24 characters with no control characters.' });
  }
  const nameIssue = textSafetyIssue(name);
  if (nameIssue) return res.status(400).json({error: 'Please choose a different nickname.', code: nameIssue.code});
  // A join can be accepted here while its reply is lost on the way back to the phone. The phone sends a
  // random id of its own with each join; the same id and name again is that same join, so it is given its
  // seat back instead of "That nickname is taken" and a second, empty seat. The id never leaves the server.
  const attempt = typeof req.body?.attempt === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(req.body.attempt) ? req.body.attempt : undefined;
  const seated = attempt === undefined ? undefined : room.joinAttempts?.get(attempt);
  if (seated !== undefined && (room.players.get(seated) ?? room.waiting.get(seated))?.name === name) {
    touchPlayer(room, seated);
    return res.status(201).json({ key: seated, mascot: mascotOf((room.players.get(seated) ?? room.waiting.get(seated)).avatar) });
  }
  if (adultConfirmationNeeded(res, room, req.body, !cupActive(room) && (room.afterDark || room.afterHoursNight), 'player')) return;
  // Joining counts queued players too; Board Race keeps room for a Teams switch. A person always comes before a
  // computer player: in the lobby, the latest bot gives up its seat (it waits on the bench).
  // Marble keeps the same room when entered from a lower-capacity game. Admit a full grid and a spectator.
  const nameTaken = () => [...room.players.values(), ...room.waiting.values()].some(player => player.name.toLowerCase() === name.toLowerCase());
  // The name of somebody whose phone has gone: most likely it is them, so they are offered that seat.
  const own = awaySeatNamed(room, name);
  if (own) return res.status(409).json({ error: own.name + ' is already in this game, but their phone has gone.', code: 'seat-away', seat: own });
  const joinLimit = room.marble ? Math.max(maximumPlayers(room.mode), marbleRaceCapacity + 1) : maximumPlayers(room.mode);
  const seats = () => room.players.size + room.waiting.size;
  // Returning to a smaller game can leave the room over capacity. A failed join cannot displace a bot.
  if (seats() > joinLimit || (seats() === joinLimit && (room.phase !== 'lobby' || humanCount(room) === room.players.size))) {
    return res.status(409).json({ error: 'This room is full.' });
  }
  if (nameTaken()) return res.status(409).json({ error: 'That nickname is taken.' });
  const key = token();
  const id = token();
  const seenQuestions = deviceHistory(req.body);
  if (!seenQuestions) return res.status(400).json({error: invalidHistoryMessage});
  // Only bench the computer after all nickname and history checks have passed.
  if (seats() === joinLimit && !makeRoomForPerson(room, { full: () => seats() >= joinLimit })) {
    return res.status(409).json({ error: 'This room is full.' });
  }
  // A mascot by id, never a picture. An unknown one counts as no choice.
  const player = { id, name, ready: false, avatar: seatMascot(room, req.body?.mascot),
    // This phone has already seen the welcome or played before.
    returning: req.body?.returning === true };
  // Each player's optional device history influences the next question selection.
  for (const id of seenQuestions) room.seen.add(id);
  resetPlayer(player);
  if (room.phase === 'lobby' && !cupActive(room)) {
    room.players.set(key, player);
    room.captain ??= key;
  } else room.waiting.set(key, player);
  if (attempt !== undefined) (room.joinAttempts ??= new Map()).set(attempt, key);
  // A new unconfirmed entrant to a family room invalidates any previous group
  // declaration before grown-up prompts can next be selected or loaded.
  if (req.body?.adultConfirmed !== true && room.contentSafetyState) room.contentSafetyState.adultConfirmed = false;
  touchPlayer(room, key);
  room.updated = Date.now();
  res.status(201).json({ key, mascot: mascotOf(player.avatar) });
  publish(room, true);
});

app.post('/api/rooms/:code/ready', (req, res) => {
  const { room, key } = res.locals;
  const player = room.players.get(key);
  const { ready, lobbyVersion } = req.body ?? {};
  if (!player) return res.status(403).json({ error: 'Join the lobby to mark yourself ready.' });
  if (room.phase !== 'lobby' || lobbyVersion !== room.lobbyVersion) return res.status(409).json({ error: 'The lobby has changed.' });
  if (typeof ready !== 'boolean') return res.status(400).json({ error: 'Choose a ready status.' });
  if (player.ready !== ready) {
    player.ready = ready;
    publish(room, true);
  }
  res.sendStatus(204);
});

// Carry on as yourself (seat-rejoin.js). Whoever has the room code can see who is away: ids, names and mascots.
app.get('/api/rooms/:code/away', (req, res) => {
  const { room } = res.locals;
  const retry = joinBudget.retryIn('away/' + room.code + '/' + req.ip);
  if (retry) return res.set('Retry-After', String(retry)).status(429).json({ error: 'Too many requests. Wait a moment and try again.' });
  res.json({ seats: awayPeople(room) });
});

// Take an away seat back, on this phone. The seat is unchanged; this phone gets a new key for it and the old one
// stops working. The first phone to ask gets it: from then on the seat is no longer away.
app.post('/api/rooms/:code/rejoin', (req, res) => {
  const { room, member } = res.locals;
  if (member) return res.status(409).json({ error: 'You are already in this room.' });
  const retry = joinBudget.retryIn(room.code + '/' + req.ip);
  if (retry) return res.set('Retry-After', String(retry)).status(429).json({ error: 'Too many attempts to join. Wait a moment and try again.' });
  const { player: playerId, attempt } = req.body ?? {};
  if (typeof playerId !== 'string') return res.status(400).json({ error: 'Choose who you are.' });
  if (adultConfirmationNeeded(res, room, req.body, !cupActive(room) && (room.afterDark || room.afterHoursNight), 'player')) return;
  const seenQuestions = deviceHistory(req.body);
  if (!seenQuestions) return res.status(400).json({ error: invalidHistoryMessage });
  const seat = carryOn(room, playerId, typeof attempt === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(attempt) ? attempt : undefined);
  if (seat.error) return res.status(seat.status).json({ error: seat.error, code: seat.code, seats: awayPeople(room) });
  for (const id of seenQuestions) room.seen.add(id);
  // As for a new player: a phone that has not confirmed ends an earlier "everyone here is 18 or over".
  if (req.body?.adultConfirmed !== true && room.contentSafetyState) room.contentSafetyState.adultConfirmed = false;
  // Nothing of the phone that left stays open on the seat.
  for (const [client, clientKey] of room.clients) if (clientKey === seat.key) { room.clients.delete(client); client.end(); }
  touchPlayer(room, seat.key);
  room.updated = Date.now();
  room.kept = undefined;
  res.status(201).json({ key: seat.pass, name: seat.player.name, mascot: mascotOf(seat.player.avatar) });
  publish(room);
});

// Which mascots are in use, so the join form can mark them. Asked for before joining, so it says only that:
// ids, never names, and nothing about the game.
app.get('/api/rooms/:code/mascots', (req, res) => {
  const { room } = res.locals;
  const retry = joinBudget.retryIn('mascots/' + room.code + '/' + req.ip);
  if (retry) return res.set('Retry-After', String(retry)).status(429).json({ error: 'Too many requests. Wait a moment and try again.' });
  res.json({ taken: takenMascots(room) });
});

// A host can recover a disconnected holder, but never steal the turn from
// someone still online or within the existing reconnect grace.
app.post('/api/rooms/:code/potato-rescue', (req, res) => {
  const {room,key}=res.locals;
  // The captain covers the rescue only while the TV is gone (owner, 5 December 2026).
  if(key!==room.host && !captainCovers(room,key))return res.status(403).json({error:'Only the TV host can reassign a disconnected potato.'});
  if(room.mode!=='potato'||room.phase!=='party-potato'||req.body?.game!==room.game||req.body?.step!==room.party?.step)
    return res.status(409).json({error:'This Hot Potato turn has moved on.'});
  const [status,message]=rescuePotato(room,publish);
  if(message)return res.status(status).json({error:message});
  return res.sendStatus(status);
});

app.post('/api/rooms/:code/bank', (req, res) => {
  const [status, message] = submitBank(res.locals.room, res.locals.key, req.body, publish);
  if (message) return res.status(status).json({error:message});
  res.sendStatus(status);
});

// Pinfall Party: a phone's throw ({game, throwId, aim, power, style}). A retried throwId answers with the stored result.
app.post('/api/rooms/:code/strike', (req, res) => {
  const [status, body] = submitStrike(res.locals.room, res.locals.key, req.body, publish);
  if (typeof body === 'string') return res.status(status).json({error:body});
  return body ? res.status(status).json(body) : res.sendStatus(status);
});

// Pinfall Party: Bowl later / Finish without them, for a bowler away past the reconnect grace.
app.post('/api/rooms/:code/strike-absent', (req, res) => {
  const [status, message] = strikeAbsent(res.locals.room, res.locals.key, req.body, publish);
  if (message) return res.status(status).json({error:message});
  res.sendStatus(status);
});

app.post('/api/rooms/:code/bank-pass', (req, res) => {
  const [status, message] = passBank(res.locals.room, res.locals.key, req.body, publish);
  if (message) return res.status(status).json({error:message});
  res.sendStatus(status);
});

app.post('/api/rooms/:code/offer', (req, res) => {
  const [status, message] = submitOffer(res.locals.room, res.locals.key, req.body, publish);
  if (message) return res.status(status).json({error:message});
  res.sendStatus(status);
});

app.post('/api/rooms/:code/offer-pass', (req, res) => {
  const [status, message] = passOffer(res.locals.room, res.locals.key, req.body, publish);
  if (message) return res.status(status).json({error:message});
  res.sendStatus(status);
});

app.post('/api/rooms/:code/card-table', (req, res) => {
  const [status, message] = submitCardTable(res.locals.room, res.locals.key, req.body, publish);
  if (message) return res.status(status).json({error:message});
  res.sendStatus(status);
});

app.post('/api/rooms/:code/slam', (req, res) => {
  const [status, message] = submitSlam(res.locals.room, res.locals.key, req.body, publish);
  if (message) return res.status(status).json({error:message});
  res.sendStatus(status);
});

app.post('/api/rooms/:code/main-event', (req, res) => {
  const [status, message] = submitMainEvent(res.locals.room, res.locals.key, req.body, publish);
  if (message) return res.status(status).json({error:message});
  res.sendStatus(status);
});

// The TV's own house collection (Main Event unlocks), checked and kept with the room. Never sent to a phone.
app.post('/api/rooms/:code/main-event-house', (req, res) => {
  const [status, message] = setMainEventHouse(res.locals.room, res.locals.key, req.body);
  if (message) return res.status(status).json({error:message});
  res.sendStatus(status);
});

app.post('/api/rooms/:code/slam-withdraw', (req, res) => {
  const [status, message] = withdrawSlam(res.locals.room, res.locals.key, req.body, publish);
  if (message) return res.status(status).json({error:message});
  res.sendStatus(status);
});

app.post('/api/rooms/:code/card-table-pass', (req, res) => {
  const [status, message] = passCardTable(res.locals.room, res.locals.key, req.body, publish);
  if (message) return res.status(status).json({error:message});
  res.sendStatus(status);
});

// Private night feedback does not change a public score/progress count or
// trigger an observable room-wide notification.
function notifyPlayers(room, recipients) {
  // Private choices must reach the next sealed copy even though the neutral
  // state and its revision stay unchanged. The copy has its own ordered revision.
  room.kept = undefined;
  for (const [client, key] of room.clients) {
    if (recipients.includes(key)) sendState(room, key, client);
  }
}
app.post('/api/rooms/:code/party', (req, res) => {
  if (!res.locals.member) return res.status(403).json({error: 'Join the room to continue.'});
  // Every party answer is one line. A phone's Enter key puts a line break in the reply box, which the safety
  // check below refuses as a control character, so line breaks and tabs become spaces first.
  if (typeof req.body?.text === 'string') req.body.text = req.body.text.replace(/[\r\n\t]+/g, ' ');
  const issue = textSafetyIssue(req.body?.text, {family: !res.locals.room.afterDark});
  if (issue) return res.status(400).json({error: issue.message, code: issue.code});
  if (leadHeld(res.locals.room)) return res.status(409).json({error: notYet});
  const [status, message] = submitParty(res.locals.room, res.locals.key, req.body, publish, notifyPlayers);
  if (message) return res.status(status).json({ error: message });
  if (status === 204 && ['party-write', 'party-vote'].includes(res.locals.room.phase)) {
    for (const [client, key] of res.locals.room.clients) {
      if (key === res.locals.key) sendState(res.locals.room, key, client);
    }
  }
  res.sendStatus(status);
});

app.post('/api/rooms/:code/punchline-show', (req, res) => {
  const [status, message] = controlPunchlineShow(res.locals.room, res.locals.key, req.body, publish);
  if (message) return res.status(status).json({error: message});
  res.sendStatus(status);
});

// Knockout teams are placed by hearts: the most players still standing wins.
// Use the same survival result on the TV and when awarding Games Night stars.
function finalTeamOrder(room) {
  const comparePoints = compareTeams(room.mode, room.boardLength);
  if (room.mode !== 'knockout') return comparePoints;
  const living = new Map(), lasted = new Map();
  for (const player of room.players.values()) {
    if (player.lives > 0) living.set(player.team, (living.get(player.team) ?? 0) + 1);
    else lasted.set(player.team, Math.max(lasted.get(player.team) ?? -1, player.outAt ?? -1));
  }
  return (a, b) => {
    const aliveA = living.get(a.id) ?? 0;
    const aliveB = living.get(b.id) ?? 0;
    if (aliveA || aliveB) return aliveB - aliveA;
    // Both teams are out: the one that lasted longer places higher.
    return (lasted.get(b.id) ?? -1) - (lasted.get(a.id) ?? -1);
  };
}

/** How a Knockout player's game ended, shown wherever other games show points. */
const heartsFinish = player => player.lives > 0 ? `${player.lives} ${player.lives === 1 ? 'heart' : 'hearts'} left`
  : Number.isSafeInteger(player.outAt) ? `Out on question ${player.outAt + 1}` : 'Out';

/** Knockout's teams at the end, best first, with their place and how many are still standing. */
function teamsByHearts(room) {
  const compare = finalTeamOrder(room), rows = [...room.teams].sort(compare), ranks = placementRanks(rows, compare);
  return room.teams.map(team => {
    const standing = [...room.players.values()].filter(player => player.team === team.id && player.lives > 0).length;
    return { ...team, rank: ranks.get(team.id), finish: standing ? `${standing} still standing` : 'All out' };
  });
}

function winningTeams(room) {
  if (room.mode === 'quizrace' && room.race) {
    const winner = room.league ? room.players.get(leagueTable(room)[0]?.key)?.id : racePlacings(room.race)[0]?.id;
    return room.teams.filter(team => team.members.some(member => member.id === winner)).map(team => team.id);
  }
  const compare = finalTeamOrder(room);
  const ordered = [...room.teams].sort(compare);
  return ordered.filter(team => compare(team, ordered[0]) === 0).map(team => team.id);
}

// Knockout: six rounds of five questions, each round harder than the last, and
// play continues until one player (or one team) is left standing. If more
// than one survives all thirty, a closest-number decider settles it.
// Five per round in play (owner, 23 December 2026: it was ten); tests shorten it.
const KNOCKOUT_PER_LEVEL = Math.max(1, Number(process.env.KNOCKOUT_PER_LEVEL) || 5);
const KNOCKOUT_LEVELS = 6;
const KNOCKOUT_QUESTIONS = KNOCKOUT_PER_LEVEL * KNOCKOUT_LEVELS;
const KNOCKOUT_DECIDER_LIMIT = 10;
function knockoutUndecided(room) {
  if (room.mode !== 'knockout' || room.players.size < 2) return false;
  const living = [...room.players.values()].filter(player => player.lives > 0);
  return room.teams.length ? new Set(living.map(player => player.team)).size > 1 : living.length > 1;
}
const knockoutLevel = index => Math.min(KNOCKOUT_LEVELS, Math.floor(index / KNOCKOUT_PER_LEVEL) + 1);

// Draw the next Knockout question just before it is asked.
function knockoutQuestion(room) {
  const previous = room.questions.map(question => question.prompt);
  const recent = new Set(previous.map(triviaFactId));
  const fresh = list => list.find(question => question && !recent.has(triviaFactId(question.prompt))) ?? list.find(Boolean);
  if (room.index >= KNOCKOUT_QUESTIONS) return fresh(makeQuestions('mixed', 20, room.seen, 'estimate', room.includeChristmas));
  const level = knockoutLevel(room.index);
  const types = formatTypes(room.format).filter(type => ['choice', 'boolean'].includes(type));
  const format = types.length ? types[room.index % types.length] : 'choice';
  const levelled = Object.keys(boardQuestionOrder).filter(id => id !== 'christmas' || room.includeChristmas);
  const topics = room.category !== 'mixed' && levelled.includes(room.category) ? [room.category]
    : room.category === 'mixed' ? levelled : [];
  if (!topics.length) {
    const specialist = specialistLevelQuestion(room.category, format, level, room.seen, previous);
    if (specialist) return specialist;
  }
  const drawn = [];
  for (let attempt = 0; attempt < 8 && topics.length; attempt++) {
    try {
      const question = boardQuestion(topics[randomInt(topics.length)], format, level, room.seen);
      if (question?.prompt && !recent.has(triviaFactId(question.prompt))) return question;
      if (question?.prompt) drawn.push(question);
    } catch { /* a small topic may have nothing at this level */ }
  }
  // Retain a last-resort draw when an older room or a new pack has no matching tier.
  return fresh([...drawn, ...makeQuestions(room.category, 30, room.seen, format, room.includeChristmas), ...makeQuestions('mixed', 30, room.seen, 'choice', room.includeChristmas)]);
}

// Way Off: every round the furthest guess goes out, until one player is left.
const WAYOFF_ROUND_LIMIT = 60;
const wayOffLiving = room => [...room.players].filter(([, player]) => player.lives > 0);

function finalTurn(room) {
  if (room.mode === 'wayoff') return wayOffLiving(room).length <= 1 || room.index + 1 >= WAYOFF_ROUND_LIMIT;
  if (room.mode === 'knockout' && room.players.size > 1)
    return !knockoutUndecided(room) || room.index + 1 >= KNOCKOUT_QUESTIONS + KNOCKOUT_DECIDER_LIMIT;
  return room.index + 1 >= room.count
    || (room.mode === 'knockout' && (room.teams.length
      ? new Set([...room.players.values()].filter(player=>player.lives>0).map(player=>player.team)).size <= 1
      : room.remaining <= (room.players.size > 1 ? 1 : 0))) || (room.mode === 'board' && room.teams.some(team => team.position >= boardFinish(room.boardLength,team.pathChoice)));
}

function scoreCheckpointDue(room) {
  return room.scoreInterval > 1 && (room.index + 1) % room.scoreInterval === 0 && !finalTurn(room);
}

function openScoreBreak(room) {
  const board = room.mode === 'board';
  const compare = room.teams.length ? compareTeams(room.mode,room.boardLength) : comparePlayers;
  const rows = room.teams.length ? room.teams : [...room.players.values()];
  const initialOrder = new Map(rows.map(({ id }, index) => [id, index]));
  const previous = room.lastScoreBreak;
  const ordered = [...rows].sort(compare);
  let rank = 1;
  const entries = ordered.map((row, index) => {
    if (index && compare(row, ordered[index - 1]) !== 0) rank = index + 1;
    const older = previous.get(row.id);
    return {
      id: row.id, name: row.name, avatar: row.avatar, color: row.color,
      // Individual hot streaks earn a flame on the TV scoreboard.
      streak: room.teams.length ? undefined : row.streak,
      score: row.score, previousScore: older?.row.score ?? 0, rank, previousRank: older?.row.rank ?? 1,
      previousIndex: older?.index ?? initialOrder.get(row.id),
      position: board ? row.position : undefined, previousPosition: board ? older?.row.position ?? 0 : undefined,
    };
  });
  room.lastScoreBreak = new Map(entries.map((row, index) => [row.id, { row, index }]));
  room.scoreBreak = { starts: Date.now(), number: room.index + 1, entries };
  room.phase = 'score-break';
  publish(room);
}

function nextTurn(room) {
  room.index++;
  room.scoreBreak = undefined;
  if (fixedQuestionModes.includes(room.mode) && room.mode !== 'dice') openQuestion(room);
  else readyTurn(room);
}

function reveal(room) {
  const question = room.questions[room.index];
  const before = isEstimateShow(room.mode) ? new Map([...room.players.values()].map(player =>
    [player.id, { score: player.score, wins: player.wins, streak: player.streak, bestStreak: player.bestStreak, lives: player.lives }])) : undefined;
  const remainingBefore = room.mode === 'wayoff' ? room.remaining : undefined;
  const estimates = question.type === 'estimate' ? [...room.answers.values()] : [];
  const distance = estimates.length ? Math.min(...estimates.map(answer => Math.abs(answer.option - question.correct))) : undefined;
  room.closest = question.type === 'estimate' && distance !== undefined
    ? { distance, count: estimates.filter(answer => Math.abs(answer.option - question.correct) === distance).length } : undefined;
  // So Close ranks every guess; the nearest still wins the round.
  const ranked = room.mode === 'soclose' ? soClosePoints(estimates.map(answer => Math.abs(answer.option - question.correct))) : undefined;
  estimates.forEach((answer, index) => { if (ranked) answer.points = ranked[index]; });
  const tallies = room.teams.map(() => 0);
  const rivalry = room.mode === 'showdown' && Boolean(room.teams[0]?.captain);
  for (const [key, answer] of room.answers) {
    // A pass on a Danger question is neither right nor wrong: it scores nothing and loses nothing.
    if (answer.pass) continue;
    const actual = room.privateRound?.get(key) ?? question;
    const won = question.type === 'estimate' ? Math.abs(answer.option - question.correct) === distance
      : question.type === 'order' ? answer.option.every((item, index) => item === question.correct[index])
      : answer.option === actual.correct;
    if (won) answer.won = true;
    else if (!ranked) continue;
    if (isEstimateShow(room.mode) && !ranked) answer.points = answer.option === question.correct ? 200 : 100;
    const player = room.players.get(key);
    // Only the active team's correct answers earn the Power Lane multiplier.
    // Other teams still answer the shared question at its normal value.
    if (room.mode === 'board' && room.motion?.pathMultiplier === 2 &&
        player.team === room.index % room.teams.length) {
      answer.points = Math.round(answer.points * 2 * 100) / 100;
    }
    // Double Points, played by this player's team, doubles what they earn here;
    // Half Points, played on them by a rival, halves it.
    if (room.mode === 'board' && room.teams[player.team]?.armed?.points) answer.points = Math.round(answer.points * 2 * 100) / 100;
    if (room.mode === 'board' && room.teams[player.team]?.halved) answer.points = Math.round(answer.points * .5 * 100) / 100;
    player.score += answer.points;
    if (room.mode === 'board') player.score = Math.round(player.score * 100) / 100;
    if (room.teams.length) tallies[player.team] += answer.points;
    if (room.teams[player.team] && !rivalry && !isEstimateShow(room.mode)) { const side = room.teams[player.team]; side.rights = (side.rights ?? 0) + 1; side.time = (side.time ?? 0) + answer.elapsed; }
    if (!isEstimateShow(room.mode)) {
      player.rightTime = (player.rightTime ?? 0) + answer.elapsed;
      player.rights = (player.rights ?? 0) + 1;
      player.pace = Math.round(player.rightTime / player.rights);
    }
  }
  if (room.mode === 'board') {
    // Whatever was played on this question is now spent.
    for (const team of room.teams) {
      team.used = { points: team.armed?.points || undefined, halved: team.halved ? true : undefined };
      if (team.armed) team.armed.points = false;
      team.halved = undefined;
    }
    room.fifty = new Map();
    room.skipped = undefined;
  }
  // The wheel's Danger twist: wrong answers lose points, before team averages are taken.
  const twisting = usesTwists(room.mode, room.classicRules);
  room.twistResult = undefined;
  if (twisting && room.mode === 'wheel' && room.motion?.twist === 'danger') room.twistResult = scoreDanger(room, question, tallies);
  // Each team's average is over the members who were here during the question or answered (owner, 5 December
  // 2026): a member whose phone is away no longer pulls their team down. A team with nobody here scores 0.
  // Knockout teams (8 December 2026): a knocked-out member still counts, since hearts decide that game and being out
  // of play is not being away; a member still in who was away for the whole question no longer does.
  const present = room.teams.map(() => 0);
  for (const [key, player] of room.players) {
    if (room.teams[player.team] && ((room.mode === 'knockout' && !(player.lives > 0)) || room.answers.has(key) || presentDuringQuestion(room, key))) present[player.team]++;
  }
  for (const team of room.teams) team.roundPresent = present[team.id];
  if (rivalry) {
    room.showdownRound = scoreShowdownRound(room.teams, tallies, room.index, finalTurn(room), present);
  } else if (room.teams.length) {
    const precision = room.mode === 'board' ? 100 : 1;
    for (const team of room.teams) {
      team.roundPoints = present[team.id] ? Math.round(precision * tallies[team.id] / present[team.id]) / precision : 0;
      // Never below zero: only the wheel's Danger twist takes points away.
      team.score = Math.max(0, Math.round(precision * (team.score + team.roundPoints)) / precision);
      if (room.mode === 'board') {
        // Right answers per player, the tie-break, counts only the members here for each question (8 December
        // 2026). With everyone here every time this is exactly rights / size, as before.
        team.presentTotal = (team.presentTotal ?? 0) + present[team.id];
        team.questionsScored = (team.questionsScored ?? 0) + 1;
        team.correct = team.presentTotal ? (team.rights ?? 0) * team.questionsScored / team.presentTotal : 0;
        team.pace = team.rights ? team.time / team.rights : Infinity;
      }
      else if (team.rights) team.pace = Math.round(team.time / team.rights);
    }
  }
  // The wheel's Steal twist, once this question's points are in; Dice Rally records who rode for the TV.
  if (twisting && room.mode === 'wheel' && room.motion?.twist === 'steal')
    room.twistResult = scoreSteal(room, { compareTeams: compareTeams(room.mode, room.boardLength), comparePlayers, present });
  if (twisting && room.mode === 'dice') room.twistResult = rideResult(room);
  const correct = question.type === 'estimate' ? question.correct
    : question.type === 'order' ? question.correct.map(index => question.options[index])
    : question.options[question.correct];
  if (!room.privateQuestions) room.roundReview.push({ prompt: question.prompt, type: question.type, correct, unit: question.unit, source: answerSourceFor(room.mode, question.prompt) });
  for (const [key, player] of room.players) {
    const tapped = room.answers.get(key);
    // A pass is recorded like no answer: not a miss, not a time, and it ends a streak.
    const answer = tapped?.pass ? undefined : tapped;
    if (answer) {
      const time = answer.elapsed;
      player.fastest = Math.min(player.fastest ?? time, time);
      player.slowest = Math.max(player.slowest ?? time, time);
      if (answer.won && player.rounds.at(-1) === 'miss') player.comebacks++;
      if (!answer.won) player.misses++;
    }
    player.rounds.push(answer?.won ? 'won' : answer ? 'miss' : 'skipped');
    if (room.privateQuestions) {
      const item = room.privateRound.get(key);
      room.privateReview.get(key).push({ prompt: item.prompt, type: item.type, correct: item.options[item.correct] });
    }
    player.streak = answer?.won ? player.streak + 1 : 0;
    if (answer?.won) player.wins++;
    player.bestStreak = Math.max(player.bestStreak, player.streak);
  }
  if (room.mode === 'knockout') {
    const living = [...room.players].filter(([, player]) => player.lives > 0);
    let losers = living.filter(([key]) => !room.answers.get(key)?.won);
    room.knockoutNote = undefined;
    if (room.decider) {
      // The decider: closest guess wins outright; the faster guess breaks a tie.
      const gap = key => Math.abs(room.answers.get(key).option - question.correct);
      const guesses = living.filter(([key]) => room.answers.has(key))
        .sort((a, b) => gap(a[0]) - gap(b[0]) || room.answers.get(a[0]).elapsed - room.answers.get(b[0]).elapsed);
      const champion = guesses[0];
      losers = champion ? living.filter(([key, player]) => room.teams.length ? player.team !== champion[1].team : key !== champion[0]) : [];
      // A free miss holds in the decider too: that player keeps their hearts and the decider is played again.
      losers = losers.filter(([key]) => room.answers.has(key) || !spendFreeMiss(room, key));
      for (const [, player] of losers) player.lives = 1;
      room.deciderBoard = guesses.map(([key, player], place) => ({ id: player.id, name: player.name, avatar: player.avatar,
        guess: room.answers.get(key).option, gap: gap(key), winner: place === 0 })).reverse();
      if (!champion) room.knockoutNote = 'noguess';
    }
    // Nobody is knocked out on a question that would leave no one standing.
    const fatal = losers.filter(([, player]) => player.lives === 1);
    if (room.players.size > 1 && fatal.length === living.length) {
      losers = losers.filter(([, player]) => player.lives > 1);
      room.knockoutNote = 'spared';
    }
    // A phone away for the whole question, with no answer, keeps its heart the first time in a game. Checked after
    // the rule above, so a free miss never turns a question that spares everyone into one that knocks someone out.
    losers = losers.filter(([key]) => room.answers.has(key) || !spendFreeMiss(room, key));
    for (const [, player] of losers) {
      player.lives--;
      player.lifeLostAt = room.index;
      if (!player.lives) { room.remaining--; player.outAt = room.index; }
    }
  }
  if (room.mode === 'wayoff') {
    // Anyone still in who did not guess is out; otherwise the furthest guess
    // goes (the slower guess if two are equally far). A big room loses a
    // quarter of its players each round. Nobody goes if nobody guessed.
    const living = wayOffLiving(room);
    const gap = key => Math.abs(room.answers.get(key).option - question.correct);
    const guessed = living.filter(([key]) => room.answers.has(key))
      .sort((a, b) => gap(b[0]) - gap(a[0]) || room.answers.get(b[0]).elapsed - room.answers.get(a[0]).elapsed);
    // A phone away for the whole round keeps its place the first time in a game (owner, 5 December 2026).
    const silent = guessed.length ? living.filter(([key]) => !room.answers.has(key) && !spendFreeMiss(room, key)) : [];
    // A closest guess is never the furthest: when every guess is equally far
    // nobody goes, and a big room's quota never reaches a closest guess.
    const contested = guessed.length > 1 && !silent.length;
    const cut = contested ? guessed.filter(([key]) => gap(key) > distance).slice(0, Math.max(1, Math.floor(living.length / 4))) : [];
    room.wayLevel = contested && guessed.every(([key]) => gap(key) === distance) ? true : undefined;
    const out = [...silent, ...cut].slice(0, living.length - 1);
    for (const [, player] of out) { player.lives = 0; player.outAt = room.index; player.lifeLostAt = room.index; }
    room.remaining = living.length - out.length;
    room.wayOut = out.map(([, player]) => ({ id: player.id, name: player.name, avatar: player.avatar }));
  }
  if (isEstimateShow(room.mode)) {
    room.estimateGuesses = [...room.answers].flatMap(([playerKey, entry]) => {
      const participant = room.players.get(playerKey);
      return participant ? [{id:participant.id,name:participant.name,guess:entry.option,distance:Math.abs(entry.option-question.correct),won:Boolean(entry.won),points:entry.won||ranked?entry.points:0}] : [];
    }).sort((a,b)=>a.distance-b.distance);
    room.estimateReveal = { starts: Date.now(), count: room.estimateGuesses.length, version:estimateRevealVersion, skipped: false, before, remainingBefore };
    scheduleEstimateStages(room, publish);
  }
  // Knockout shows the hearts first; the answers follow by themselves, or at the captain's or host's Next.
  if (room.mode === 'knockout') openHearts(room, showAnswers);
  else room.phase = 'reveal';
  stopDeadline(room);
  clearTimeout(room.timer);
  clearTimeout(room.autoTimer);
  room.autoTimer = undefined;
  publish(room);
}

/** Knockout: the hearts have been seen, so show who picked what and the right answer. */
function showAnswers(room) {
  clearHearts(room);
  room.phase = 'reveal';
  publish(room);
}

function openQuestion(room, { replacement = false } = {}) {
  // Board Race can replace a question without changing its turn index. A
  // delayed answer or wheel update must still belong to the card it came from.
  room.questionVersion = replacement ? room.questionVersion + 1 : 0;
  if (room.mode === 'wayoff') {
    room.wayOut = undefined;
    room.wayLevel = undefined;
    room.count = Math.max(room.count, room.index + 1);
    if (!room.questions[room.index]) {
      const recent = new Set(room.questions.map(question => question.prompt));
      const pool = makeSoCloseQuestions(room.category, 12, room.seen, room.includeChristmas, room.questionDifficulty);
      room.questions[room.index] = pool.find(question => !recent.has(question.prompt)) ?? makeSoCloseQuestions(room.questionDifficulty && room.questionDifficulty!=='mixed'?room.category:'mixed', 12, room.seen, room.includeChristmas, room.questionDifficulty).find(question => !recent.has(question.prompt)) ?? pool[0];
    }
  }
  if (room.mode === 'knockout') {
    room.decider = room.players.size > 1 && room.index >= KNOCKOUT_QUESTIONS;
    room.deciderBoard = undefined;
    room.count = Math.max(KNOCKOUT_QUESTIONS, room.index + 1);
    if (!room.questions[room.index]) room.questions[room.index] = knockoutQuestion(room);
  }
  clearEstimateTimers(room);
  room.estimateReveal = undefined;
  room.estimateGuesses = undefined;
  room.answers.clear();
  room.drafts = new Map();
  // Who is here during this question: a phone away for all of it may be given a free miss, and team averages
  // count only the members who were here. A replacement Board Race card keeps the same record.
  if (!replacement || !(room.questionPresence instanceof Set)) watchQuestionPresence(room);
  // The question alone first: its answers open, and its timer starts, a few seconds from now (question-lead.js).
  room.opened = Date.now() + questionLead();
  room.ends = room.seconds ? room.opened + room.seconds * 1000 : 0;
  if (room.privateQuestions) {
    // Select unseen facts first, then oldest repeats across both formats.
    // Keep player assignment random after selecting a family-distinct batch.
    const questions = makeQuestions('mixed', room.players.size, room.seen, 'choice+boolean', room.includeChristmas, 'standard', room.questionDifficulty);
    for (let i = questions.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [questions[i], questions[j]] = [questions[j], questions[i]];
    }
    room.privateRound = new Map([...room.players.keys()].map((key, index) => [key, questions[index]]));
    for (const question of questions) rememberTriviaFact(room.seen, question.prompt);
  } else rememberTriviaFact(room.seen, room.questions[room.index].prompt);
  room.phase = 'question';
  if (room.mode === 'board') {
    const result = room.motion.die >= 4 ? 'high' : 'low';
    const correct = [...room.predictions.values()].filter(guess => guess === result).length;
    room.motion.forecast = { result, correct, total: room.predictions.size };
  }
  watchDeadline(room, () => reveal(room));
  publish(room);
}

const notYet = 'The answers open in a moment.';
/** Whether the question is still on its own. A phone whose clock runs a touch fast may be a moment early. */
const leadHeld = room => hasLead(room.phase) && Date.now() < (room.opened ?? 0) - 400;
function openAnswersNow(room) {
  const early = room.opened - Date.now();
  room.opened -= early;
  if (room.ends) room.ends -= early;
  room.clockVersion = (room.clockVersion ?? 0) + 1;
  watchRoomClock(room);
}
const watchRoomClock = room => watchDeadline(room, () => room.phase === 'question' ? reveal(room) : expireParty(room, publish));

function readyTurn(room) {
  room.answers.clear();
  room.ends = 0;
  room.motion = null;
  room.predictions.clear();
  // Dice Rally: a fresh, private bank-or-ride choice for every roll.
  room.diceChoices = new Map();
  room.twistResult = undefined;
  room.phase = 'ready';
  // Spin the Wheel: this question's spinner, or a small crew of them (wheel-room.js).
  if (room.mode === 'wheel') {
    readyWheel(room);
    armWheel(room, wheelHooks);
  }
  publish(room);
}

// The action replay: when a race ends, the TV plays it back. The server owns when it starts and ends,
// so the TV and every phone agree, and the captain or TV host can skip it or watch it again.
function startReplay(room) {
  const replay = raceReplay(room.race);
  if (!replay?.frames.length) { room.replayShow = undefined; return; }
  const { duration } = replayTimeline(replay);
  const startedAt = Date.now();
  const show = room.replayShow = { id: (room.replayShow?.id ?? 0) + 1, startedAt, until: startedAt + duration };
  // Tell every screen when it ends, so the results appear without anyone pressing anything.
  setTimeout(() => roomTask(room, 'replay end', () => { if (room.replayShow === show) publish(room); }), duration + 50).unref();
}

function startRace(room) {
  room.replayShow = undefined;
  if (room.race?.issued) for (const prompt of room.race.issued) rememberTriviaFact(room.seen, prompt);
  // The symbol race deals its own grids and needs no questions.
  const pool = room.raceStyle === 'symbols' ? [] : makeRaceQuestions(room.category, room.raceDifficulty, room.includeChristmas, room.seen);
  if (room.raceStyle !== 'symbols' && !pool.length) throw new Error('No questions available for this race.');
  // A league starts on the short circuit and works up; every race is a fresh grid with fresh shoves and boosts.
  if (room.raceLeague && !room.league) room.league = createLeague(room.players.keys());
  const league = room.raceLeague ? room.league : undefined;
  const length = league ? leagueCircuits[league.round] : room.raceLength;
  const track = league ? leagueTrack(room.raceTrack, league.round) : room.raceTrack;
  // RACE_LENGTH_SCALE shortens every race for browser tests; it is never set in production.
  room.race = createQuizRace([...room.players], pool, { length, track, difficulty: room.raceDifficulty, style: room.raceStyle, questionSeconds:room.raceQuestionSeconds, scale: Number(process.env.RACE_LENGTH_SCALE) || 1 }, performance.now());
  room.phase = 'race-countdown';
  room.opened = Date.now();
  publish(room);
}

function startGame(room) {
  room.endedEarly = undefined;
  // The first quiz is selected only after everyone has joined and supplied
  // their previous question history, not when the TV room is first created.
  if (fixedQuestionModes.includes(room.mode) && !room.customQuiz && !room.privateQuestions) {
    room.questions = roundQuestions(room, room.seen);
    clampToQuestions(room);
  }
  if (room.mode === 'tracks') {
    // Exactly one round per joined player; every player drives once.
    room.count = room.players.size;
    room.forkDriverOrder = [...room.players.keys()];
  }
  const allocation = teamAssignments(room.players,room.mode,room.playStyle,room.teamCount);
  room.teams = allocation.groups;
  for(const [key,player] of room.players) {
    if (allocation.ids.has(key)) player.team = allocation.ids.get(key);
    else delete player.team;
  }
  // A Board Race turn limit ends on a whole lap, so every piece gets the same number of rolls.
  if (room.mode === 'board' && room.teams.length) room.count = Math.ceil(room.count / room.teams.length) * room.teams.length;
  if (room.mode === 'board') for (const team of room.teams) {
    // Teams start with none; tests can deal some out to exercise each one.
    team.powers = Object.fromEntries(boardPowers.map(power => [power.id, Math.max(0, Number(process.env.BOARD_START_POWERS) || 0)]));
    team.armed = { points: false };
    team.halved = undefined;
    team.used = undefined;
  }
  if (room.mode === 'quizrace') return startRace(room);
  if (room.mode === 'bank') return startBank(room, publish);
  if (room.mode === 'strike') return startStrike(room, publish);
  if (room.mode === 'offer') return startOffer(room, publish);
  if (cardTableModes.includes(room.mode)) return startCardTable(room, publish);
  if (room.mode === 'slamdeck') return room.slamFormat === 'main-event' ? startMainEvent(room, publish) : startSlam(room, publish);
  if (partyModes.includes(room.mode)) return startParty(room, publish);
  if (room.privateQuestions) for (const key of room.players.keys()) room.privateReview.set(key, []);
  if (room.mode === 'wayoff') {
    room.remaining = room.players.size;
    room.wayOut = undefined;
    room.count = Math.max(1, room.players.size - 1);
    for (const player of room.players.values()) { player.lives = 1; delete player.lifeLostAt; delete player.outAt; }
  }
  if (room.mode === 'knockout') {
    room.remaining = room.players.size;
    room.decider = false; room.deciderBoard = undefined; room.knockoutNote = undefined;
    room.count = KNOCKOUT_QUESTIONS;
    if (!room.customQuiz) room.questions = [];
    for (const player of room.players.values()) { player.lives = 3; delete player.lifeLostAt; delete player.outAt; }
  }
  if (fixedQuestionModes.includes(room.mode) && room.mode !== 'dice') return openQuestion(room);
  if (room.mode === 'wheel') startWheel(room);
  readyTurn(room);
}

// Host or the active team chooses the branch before their roll can cross the fork.
// The lane choice, shared by the phone request and a computer team's turn. Returns [status, error?].
function chooseBoardPath(room, key, body) {
  if (room.mode !== 'board') return [400, 'Path choices are for Board Race.'];
  const team = room.teams[room.index % room.teams.length];
  if (!team || !(key === room.host || room.players.get(key)?.team === team.id || coversAbsentTeam(room, key, team))) {
    return [403, 'Only the active team or TV host can choose the path.'];
  }
  if (room.phase !== 'ready' || body?.game !== room.game || body?.index !== room.index) {
    return [409, 'Choose a path during your team’s turn.'];
  }
  if (!boardPathChoices.some(option => option.id === body?.path)) {
    return [400, 'Choose Power Lane or Question Trail.'];
  }
  if (team.position !== boardFork(room.boardLength).start) {
    return [409, team.position > boardFork(room.boardLength).start ? 'Your team has already passed the fork.' : 'Choose a lane when your piece reaches the junction.'];
  }
  team.pathChoice = body.path;
  publish(room);
  return [204];
}
const reply = (res, [status, error]) => error ? res.status(status).json({ error }) : res.sendStatus(status);
app.post('/api/rooms/:code/board-path', (req, res) => reply(res, chooseBoardPath(res.locals.room, res.locals.key, req.body)));

// Any player may play one of their team's power-ups. Double Points must come
// before their team answers; 50/50 and New Question need a live question;
// Half Points is played on a rival and lands on their next question.
app.post('/api/rooms/:code/board-power', (req, res) => {
  const { room, key } = res.locals;
  if (room.mode !== 'board' || ['lobby', 'finished'].includes(room.phase) || req.body?.game !== room.game) return res.status(409).json({ error: 'Power-ups are for a Board Race in play.' });
  const team = room.teams[room.players.get(key)?.team];
  if (!team) return res.status(403).json({ error: 'Only players on a team can play a power-up.' });
  const power = req.body?.power;
  if (!boardPowers.some(entry => entry.id === power)) return res.status(400).json({ error: 'Choose one of your team’s power-ups.' });
  if (!team.powers[power]) return res.status(409).json({ error: 'Your team is not holding that power-up.' });
  const live = room.phase === 'question' && !clockExpired(room);
  const question = room.questions[room.index];
  const teamAnswered = [...room.answers.keys()].some(other => room.players.get(other)?.team === team.id);
  if (power === 'points') {
    if (team.armed.points) return res.status(409).json({ error: 'Double Points is already in play.' });
    if (room.phase === 'question' && teamAnswered) return res.status(409).json({ error: 'Too late for this question: play Double Points before your team answers.' });
    team.armed.points = true;
  } else if (power === 'half') {
    const target = room.teams[req.body?.target];
    if (!target || !Number.isInteger(req.body?.target) || target.id === team.id) return res.status(400).json({ error: 'Choose a rival to halve.' });
    if (target.halved) return res.status(409).json({ error: 'That rival is already on half points.' });
    target.halved = { by: team.id };
  } else if (power === 'fifty') {
    if (!live) return res.status(409).json({ error: '50/50 needs a live question.' });
    if (question.type !== 'choice' || question.options.length < 4) return res.status(409).json({ error: '50/50 only works on a question with four answers.' });
    room.fifty ??= new Map();
    if (room.fifty.get(team.id)?.index === room.index) return res.status(409).json({ error: 'Your team has already used 50/50 on this question.' });
    const wrong = question.options.map((_, option) => option).filter(option => option !== question.correct);
    while (wrong.length > 2) wrong.splice(randomInt(wrong.length), 1);
    room.fifty.set(team.id, { index: room.index, removed: wrong });
  } else {
    if (!live) return res.status(409).json({ error: 'New Question needs a live question.' });
    if (room.pausedAt) return res.status(409).json({ error: 'Resume the timer first.' });
    // A fresh question on the same square for everyone; answers so far are cleared.
    const types = formatTypes(room.format);
    room.questions[room.index] = boardQuestion(room.motion.category, types[room.index % types.length], room.motion.difficulty, room.seen);
    room.fifty = new Map();
    room.skipped = { index: room.index, by: team.id };
    team.powers[power]--;
    openQuestion(room, { replacement: true });
    return res.sendStatus(204);
  }
  team.powers[power]--;
  publish(room);
  res.sendStatus(204);
});

// Tests only, never set in production: fixed dice ("3-4,6-6", one pair per question) and fixed wheel twists
// ("double,steal", one per question), so the twist rules can be checked without chance.
const testRolls = (process.env.TEST_DICE_ROLLS ?? '').split(',').filter(Boolean).map(pair => pair.split('-').map(Number));
const testDice = index => testRolls.length ? testRolls[index % testRolls.length] : undefined;
const testTwists = (process.env.TEST_WHEEL_TWISTS ?? '').split(',').filter(Boolean);
const testTwist = index => testTwists.length ? testTwists[index % testTwists.length] : undefined;

app.post('/api/rooms/:code/roll', (req, res) => reply(res, rollTurn(res.locals.room, res.locals.key, req.body)));

// The roll (Board Race die, Dice Rally dice, the wheel's spin), shared by the phone request and a computer
// player's turn. Returns [status, error?].
function rollTurn(room, key, body) {
  if (room.mode === 'wheel') return flickWheel(room, key, body);
  const activeTeam = room.mode === 'board' ? room.teams[room.index % room.teams.length] : undefined;
  const allowed = room.mode === 'board' ? key === room.host || (activeTeam && (room.players.get(key)?.team === activeTeam.id || coversAbsentTeam(room, key, activeTeam)))
    : controlsRoom(room, key);
  if (!allowed) {
    return [403, 'Wait for your team’s turn to roll.'];
  }
  if (room.phase !== 'ready' || body?.game !== room.game || body?.index !== room.index) return [204];
  if (room.mode === 'board' && activeTeam &&
      boardRequiresChoice(room.boardLength, activeTeam.position, activeTeam.pathChoice)) {
    return [409, 'Choose the Power Lane or Question Trail before rolling.'];
  }
  if (room.mode === 'dice') {
    const dice = testDice(room.index) ?? [randomInt(1, 7), randomInt(1, 7)];
    const sum = dice[0] + dice[1];
    // The twist: riders take the roll (6 or under scores nothing); everyone else banks ×1. Choices lock here.
    room.motion = usesTwists(room.mode, room.classicRules) ? { dice, sum, ride: rideStake(sum) } : { dice, sum, multiplier: classicStake(sum) };
  } else {
    const die = randomInt(1, 7);
    const from = activeTeam.position;
    const path = boardPath(room.boardLength, room.includeChristmas, activeTeam.pathChoice || 'power');
    // No lane yet: the piece stops on the junction and the team chooses next turn.
    const junction = boardStopsAtFork(room.boardLength, from, die, activeTeam.pathChoice);
    const to = junction ? boardFork(room.boardLength).start : Math.min(path.length - 1, from + die);
    activeTeam.position = to;
    const landed = path[to];
    // Landing exactly on a corner (not a forced stop at the junction) collects its power-up.
    const reward = junction ? undefined : boardCornerPower(room.boardLength, to, activeTeam.pathChoice);
    if (reward) activeTeam.powers[reward]++;
    room.motion = { die, from, to, junction: junction || undefined, reward, points: die, difficulty: die,
      category: landed.category, pathChoice: activeTeam.pathChoice || 'power',
      pathMultiplier: landed.lane === 'power' ? 2 : 1,
      pathName: boardPathChoices.find(option => option.id === activeTeam.pathChoice)?.name ?? 'Board Race' };
    const types = formatTypes(room.format);
    room.questions.push(boardQuestion(room.motion.category, types[room.index % types.length], room.motion.difficulty, room.seen));
  }
  return startRolling(room, { duration: room.mode === 'board' ? boardRollDuration : 2600 });
}

function startRolling(room, timing) {
  room.phase = 'rolling';
  Object.assign(room.motion, { ends: Date.now() + timing.duration }, timing);
  room.timer = setTimeout(() => roomTask(room, 'roll', () => openQuestion(room)), room.motion.duration);
  publish(room);
  return [204];
}

// Spin the Wheel: only this question's spinner, or whoever holds the controls once a turn may be covered, can spin.
// `body.speed` is the thumb's flick in turns a second, left out by the Spin button. A crew goes together.
function flickWheel(room, key, body) {
  if (key !== room.host && !room.players.has(key)) return [403, 'You can spin from the next game.'];
  if (room.phase !== 'ready' || body?.game !== room.game || body?.index !== room.index) return [204];
  const turn = takeFlick(room, key, body.speed, { controls: controlsRoom(room, key) });
  if (turn.error) return turn.error;
  if (turn.go) return spinWheel(room);
  armWheel(room, wheelHooks);
  publish(room);
  return [204];
}

// The topic and twist are drawn here, from the same no-repeat bags as ever; the flick only times the spin.
function spinWheel(room) {
  stopWheel(room);
  if (!room.wheelRemaining.length) room.wheelRemaining = wheelCategories(room.includeChristmas).map(([id]) => id).filter(id=>makeQuestions(id,1,room.seen,room.format,room.includeChristmas,'standard',room.questionDifficulty).length);
  const [category] = room.wheelRemaining.splice(randomInt(room.wheelRemaining.length), 1);
  room.motion = { category };
  const types = formatTypes(room.format);
  const format = types[room.index % types.length];
  const recent = new Set(room.questions.map(question => question.prompt));
  // If this type is empty, stay within the other formats and difficulty the host selected.
  const candidates = makeQuestions(category, 15, room.seen, format,room.includeChristmas,'standard',room.questionDifficulty);
  const usable = candidates.length ? candidates : makeQuestions(category,15,room.seen,room.format,room.includeChristmas,'standard',room.questionDifficulty);
  room.questions.push(usable.find(question => !recent.has(question.prompt)) ?? usable[0]);
  // The same spin lands on this question's twist.
  if (usesTwists(room.mode, room.classicRules)) room.motion.twist = testTwist(room.index)
    ?? drawWheelTwist(room.twistBag ??= [], {
      index: room.index, questionType: room.questions.at(-1)?.type,
      estimateOnly: types.length === 1 && types[0] === 'estimate', pick: randomInt,
    });
  const timing = wheelSpin(room);
  finishTurn(room);
  return startRolling(room, timing);
}

const wheelHooks = { publish, spin: spinWheel };

app.post('/api/rooms/:code/pause', (req, res) => {
  const { room, key } = res.locals;
  if (!controlsRoom(room, key)) return res.status(403).json({ error: 'Only the captain or TV host can pause the timer.' });
  const { phase, game, index, paused, clockVersion } = req.body ?? {};
  if(key!==room.host && !captainMayMove(room.mode,room.phase,tvAway(room),tvGone(room)))return res.status(403).json({error:'Only the TV host controls this stage timer.'});
  if (typeof paused !== 'boolean') return res.status(400).json({ error: 'Choose pause or resume.' });
  if (room.mode === 'quizrace' && room.race && ['race-countdown', 'race'].includes(room.phase)) {
    if (game !== room.game || phase !== room.phase || index !== room.index || clockVersion !== room.clockVersion) return res.status(409).json({error:'The race has changed.'});
    if (Boolean(room.race.paused) === paused) return res.sendStatus(204);
    setRacePaused(room.race, paused, performance.now());
    room.pausedAt = paused ? Date.now() : 0;
    room.clockVersion++;
    publish(room);
    return res.sendStatus(204);
  }
  if (!room.ends || !(room.phase==='question'||room.phase==='party-potato'||phaseTimerField(room.mode,room.phase))
    || phase !== room.phase || game !== room.game || index !== room.index || clockVersion !== room.clockVersion) {
    return res.status(409).json({ error: 'The timer has changed.' });
  }
  if (Boolean(room.pausedAt) === paused) return res.sendStatus(204);
  setClockPaused(room, paused);
  clearTimeout(room.autoTimer);
  room.autoTimer = undefined;
  if (!paused) {
    watchRoomClock(room);
    scheduleReveal(room);
  }
  publish(room);
  res.sendStatus(204);
});

app.post('/api/rooms/:code/estimate-reveal-skip', (req,res)=>{
  const {room,key}=res.locals;
  if(!controlsRoom(room,key))return res.status(403).json({error:'Only the host or captain can skip the reveal.'});
  if(!isEstimateShow(room.mode)||room.phase!=='reveal'||!room.estimateReveal||req.body?.game!==room.game||req.body?.index!==room.index)return res.status(409).json({error:'This reveal has ended.'});
  if(!room.estimateReveal.skipped){room.estimateReveal.skipped=true;clearEstimateTimers(room);publish(room);}
  res.sendStatus(204);
});

app.post('/api/rooms/:code/advance', (req, res) => {
  const { room, key } = res.locals;
  if (!controlsRoom(room, key)) return res.status(403).json({ error: 'Only the captain or TV host can advance the game.' });
  if (req.body?.lobbyVersion !== undefined && req.body.lobbyVersion !== room.lobbyVersion)
    return res.status(409).json({error:'Lobby settings changed. Review them before starting.'});
  if (req.body?.game !== room.game || req.body?.phase !== room.phase || req.body?.index !== room.index) return res.sendStatus(204);
  // Completing a staged reveal leaves party-reveal on screen. The version
  // prevents a delayed second tap from advancing past the full round results.
  if (room.mode === 'punchline' && (room.party?.show?.enabled || room.party?.show?.version > 0)
      && req.body?.punchlineVersion !== room.party.show.version) return res.sendStatus(204);
  if(req.body?.clockVersion!==undefined && req.body.clockVersion!==room.clockVersion)return res.sendStatus(204);
  // Fork in the Tracks shows one new prompt at a time: a second tap on Track A's must not skip Track B's.
  if(room.mode==='tracks' && req.body?.showing!==undefined && req.body.showing!==room.party?.showing)return res.sendStatus(204);
  // The captain's phone is the remote control: it moves every step on that the TV can, except the few
  // listed in public/captain-controls.js. Checked after the stale-request guard above, so a tap that
  // arrives just after the game has moved on into one of those steps is ignored, not refused.
  if (key !== room.host && !captainMayMove(room.mode, room.phase, tvAway(room), tvGone(room)))
    return res.status(403).json({ error: tvStepNote(room.mode, room.phase) });
  if (room.pausedAt) return res.status(409).json({ error: 'Resume the timer before advancing.' });
  // While the question stands alone, Next brings its answers in at once; it never skips the question.
  if (leadHeld(room)) {
    openAnswersNow(room);
    publish(room);
    return res.sendStatus(204);
  }
  if (room.phase === 'lobby') {
    if (isGameComingSoon(room.mode)) return res.status(409).json({error:comingSoonMessage(room.mode)});
    if (room.picker) return res.status(409).json({ error: 'Choose a game from the carousel first.' });
    room.welcome = undefined;
    setBriefing(room, undefined);
    const minimum = requiredPlayers(room.mode,room.playStyle,room.teamCount,minimumPlayers(room.mode));
    // Computer players count towards a game's minimum, but at least one person must be playing.
    if (!humanEntries(room).some(([playerKey]) => isConnected(room, playerKey))) return res.status(409).json({ error: 'At least one person must be playing. Computer players cannot play on their own.' });
    if (liveCounts(room).connected < minimum) return res.status(409).json({ error: `You need at least ${minimum} connected ${minimum === 1 ? 'player' : 'players'} to start.` });
    const tooMany = capacityError(room.mode, room.playStyle, room.players.size);
    if (tooMany) return res.status(409).json({ error: tooMany });
    const strikeIssue = room.mode === 'strike' && strikeStartIssue(room);
    if (strikeIssue) return res.status(409).json({ error: strikeIssue });
    const mainEventIssue = mainEventStartIssue(room);
    if (mainEventIssue) return res.status(409).json({ error: mainEventIssue });
    startGame(room);
  } else if (room.mode === 'bank') {
    const [status, message] = advanceBank(room, key, publish);
    if (message) return res.status(status).json({error:message});
  } else if (room.mode === 'strike') {
    const [status, message] = advanceStrike(room, key, publish);
    if (message) return res.status(status).json({error:message});
  } else if (room.mode === 'offer') {
    const [status, message] = advanceOffer(room, key, publish);
    if (message) return res.status(status).json({error:message});
  } else if (cardTableModes.includes(room.mode)) {
    return res.status(409).json({error:'The active player chooses on their phone. A disconnected turn can only be passed explicitly on the TV.'});
  } else if (room.mode === 'slamdeck' && room.slamFormat === 'main-event') {
    const [status, message] = advanceMainEvent(room, key, publish);
    if (message) return res.status(status).json({error:message});
  } else if (room.mode === 'slamdeck') {
    // Next during a bout's reveal starts the next bell straight away; every other step runs on its own clock.
    if (!skipSlamReveal(room, publish)) return res.status(409).json({error:'Each bout moves on by itself when its timer ends.'});
  } else if (room.mode === 'quizrace' && room.phase === 'race-standings') {
    startRace(room);
  } else if (partyModes.includes(room.mode)) {
    if (room.mode === 'gridgambit' && room.phase !== 'grid-reveal') return res.status(409).json({error:'Wait for the active player to finish this tile.'});
    const edgeWait = edgeAdvanceRefusal(room);
    if (edgeWait) return res.status(409).json({error:edgeWait});
    // Counts entrants only: a seat that was away when the match started is watching it (potato-results.js).
    const shortBreak = room.phase === 'potato-break' && potatoContenders(room).length < 2;
    advanceParty(room, publish);
    // Still at the break: the first press waits for a second phone; a later press ends the match (party-games.js).
    if (shortBreak && room.phase === 'potato-break')
      return res.status(409).json({ error: 'Two players must be connected to start another potato. Waiting for phones to reconnect; press again to end the match instead.' });
  } else if (room.phase === 'question') {
    reveal(room);
  } else if (room.phase === 'hearts') {
    showAnswers(room);
  } else if (room.phase === 'reveal' && estimateStage(room) !== 'results') {
    // An early Next (stale client, keyboard shortcut) completes the So Close
    // reveal instead of jumping past it; the following press moves on.
    room.estimateReveal.skipped = true;
    clearEstimateTimers(room);
    publish(room);
  } else if (room.phase === 'reveal') {
    if (finalTurn(room)) {
      room.phase = 'finished';
      // Awards are for people: computer players never take Quick Draw, On a Roll or any other award.
      room.awards = deskAwards([...room.players.values()].filter(player => !isComputer(player)));
      room.ceremony = { starts: Date.now(), skipped: false };
      publish(room);
    } else if (scoreCheckpointDue(room)) {
      openScoreBreak(room);
    } else nextTurn(room);
  } else if (room.phase === 'score-break') {
    nextTurn(room);
  }
  res.sendStatus(204);
});

// Steering is a bounded lane choice. The normal race tick broadcasts it.
app.post('/api/rooms/:code/race-steer', (req, res) => {
  res.sendStatus(steerRace(res.locals.room, res.locals.key, req.body));
});

app.post('/api/rooms/:code/race-answer', (req, res) => reply(res, raceAnswer(res.locals.room, res.locals.key, req.body)));

// One race answer, from a phone or a computer racer. Returns [status, error?].
function raceAnswer(room, key, body, { advance = true } = {}) {
  if (!room.players.has(key) || room.mode !== 'quizrace' || !room.race) return [403, 'Join an active race to play.'];
  // Question numbers restart each league race. Missing round is only safe for
  // single races and the league's first race (the pre-versioned client format).
  if (body?.game !== room.game || (body?.raceRound ?? 0) !== (room.league?.round ?? 0) || !['race', 'race-countdown'].includes(room.phase)) return [409, 'This race is no longer active.'];
  if (advance) advanceQuizRace(room.race, performance.now());
  const result = submitRaceAnswer(room.race, key, {questionId:body?.questionId, option:body?.option, pass:body?.pass}, room.race.time);
  if (result.status !== 204) return [result.status, result.error];
  publish(room);
  return [204];
}

// Computer players act only through these: the same functions, checks and receipts as the phone requests.
const computerHooks = {
  answer: submitAnswer, pass: passQuestion, dice: chooseDice, roll: rollTurn, lane: chooseBoardPath, publish, estimateLimit: ESTIMATE_LIMIT,
  // The party games' one submit path (More or Less, Brain Ladder, Grid Gambit), with its pause and clock checks.
  party: (room, key, body) => submitParty(room, key, body, publish, notifyPlayers),
  needsLane: (room, team) => Boolean(team) && boardRequiresChoice(room.boardLength, team.position, team.pathChoice),
  // The race tick has just advanced the race clock to now.
  raceAnswer: (room, key, body) => raceAnswer(room, key, body, { advance: false }),
};

// The lobby's computer players control: the TV host or the captain adds or removes a bot, in the lobby only,
// for a game that supports them (computer-players.js computerModes).
function lobbyComputers(room) {
  const info = publicComputers(room, { fits: seatsFit(room) });
  return { ...info, canFill: info.canAdd && humanEntries(room).some(([key]) => isConnected(room, key))
    && liveCounts(room).connected < Math.max(2, requiredPlayers(room.mode,room.playStyle,room.teamCount,minimumPlayers(room.mode))) };
}

app.post('/api/rooms/:code/computer', (req, res) => {
  const { room, key } = res.locals;
  if (!controlsRoom(room, key)) return res.status(403).json({ error: 'Only the captain or TV host can add or remove computer players.' });
  if (room.phase !== 'lobby' || req.body?.game !== room.game) return res.status(409).json({ error: 'Computer players can be changed in the lobby only.' });
  const { action } = req.body ?? {};
  if (action === 'remove') {
    removeComputer(room, req.body?.player);
  } else if (action === 'add') {
    if (room.picker) return res.status(409).json({ error: 'Choose a game first.' });
    if (!seatsFit(room)(room.players.size + room.waiting.size + 1)) return res.status(409).json({ error: 'This game has no free seats for a computer player.' });
    const [status, error] = addComputer(room, req.body?.level, { newId: token, resetPlayer });
    if (error) return res.status(status).json({ error });
  } else if (action === 'fill') {
    if (!lobbyComputers(room).canFill) return res.sendStatus(204);
    while (lobbyComputers(room).canFill) {
      const [, error] = addComputer(room, 'medium', { newId: token, resetPlayer });
      if (error) break;
    }
  } else return res.status(400).json({ error: 'Choose add, fill or remove.' });
  room.kept = undefined;
  publish(room);
  res.sendStatus(204);
});

// The recorded race, for the TV's action replay. Public positions and power-ups only.
app.get('/api/rooms/:code/race-replay', (_req, res) => {
  const { room, member } = res.locals;
  if (!member) return res.status(403).json({ error: 'Join the room to continue.' });
  const replay = room.mode === 'quizrace' ? raceReplay(room.race) : undefined;
  if (!replay) return res.status(404).json({ error: 'There is no race to replay yet.' });
  res.json(replay);
});

app.post('/api/rooms/:code/race-replay', (req, res) => {
  const { room, key } = res.locals;
  if (!controlsRoom(room, key)) return res.status(403).json({ error: 'Only the captain or TV host can control the replay.' });
  if (room.mode !== 'quizrace' || !raceReplay(room.race) || !['finished', 'race-standings'].includes(room.phase) || req.body?.game !== room.game)
    return res.status(409).json({ error: 'There is no race to replay right now.' });
  const action = req.body?.action;
  if (action === 'skip') { if (room.replayShow && room.replayShow.until > Date.now()) room.replayShow = { ...room.replayShow, until: Date.now() }; }
  else if (action === 'again') startReplay(room);
  else return res.status(400).json({ error: 'Choose skip or again.' });
  publish(room);
  res.sendStatus(204);
});

app.post('/api/rooms/:code/race-power', (req, res) => {
  const {room, key} = res.locals;
  if (!room.players.has(key) || room.mode !== 'quizrace' || !room.race) return res.status(403).json({error:'Join an active race to use power-ups.'});
  if (req.body?.game !== room.game || (req.body?.raceRound ?? 0) !== (room.league?.round ?? 0) || room.phase !== 'race') return res.status(409).json({error:'Power-ups work once the race is under way.'});
  advanceQuizRace(room.race, performance.now());
  const result = useRacePower(room.race, key, req.body?.kind, room.race.time);
  if (result.status !== 204) return res.status(result.status).json({error: result.error});
  publish(room);
  res.sendStatus(204);
});

// Live guesses: while a closest-number question is open, each phone shares
// where its wheel is so the TV can show the numbers turning. Owner-directed:
// these guesses are public on the TV on purpose. Other phones never get them.
app.post('/api/rooms/:code/draft', (req, res) => {
  const { room, key } = res.locals;
  const player = room.players.get(key);
  const { value, index, game, questionVersion = 0 } = req.body ?? {};
  if (!player) return res.status(403).json({ error: 'Join the room to answer.' });
  const question = room.questions[index];
  const open = room.phase === 'question' && game === room.game && index === room.index && questionVersion === room.questionVersion && !clockExpired(room) && !room.pausedAt && !leadHeld(room);
  if (!open || room.privateQuestions || question?.type !== 'estimate' || player.lives === 0 || room.answers.has(key)
    || !Number.isSafeInteger(value) || value < estimateFloor(question) || value > ESTIMATE_LIMIT) return res.sendStatus(204);
  room.drafts ??= new Map();
  const now = Date.now();
  // A phone may share at most a few positions a second.
  if (now - (room.drafts.get(key)?.at ?? 0) >= 120) { room.drafts.set(key, { value, at: now }); publish(room, true); }
  res.sendStatus(204);
});

function liveGuesses(room) {
  const rows = [];
  for (const [key, player] of room.players) {
    const locked = room.answers.get(key);
    const draft = room.drafts?.get(key);
    if (!locked && !draft) continue;
    rows.push({ id: player.id, name: player.name, avatar: player.avatar, value: locked ? locked.option : draft.value, locked: Boolean(locked), at: draft?.at ?? 0 });
  }
  // A big room shows the twelve wheels that moved most recently.
  const shown = rows.sort((a, b) => b.at - a.at).slice(0, 12).map(({ at, ...row }) => row).sort((a, b) => a.name.localeCompare(b.name));
  return { rows: shown, count: rows.length };
}

app.post('/api/rooms/:code/answer', (req, res) => reply(res, submitAnswer(res.locals.room, res.locals.key, req.body)));

// One answer, from a phone's request or a computer player: the same checks, timing and exactly-once lock.
// Returns [status, error?].
function submitAnswer(room, key, body) {
  const player = room.players.get(key);
  const { option, index, game, questionVersion = 0 } = body ?? {};
  if (!player) return [403, 'Join the room to answer.'];
  if (room.phase !== 'question' || game !== room.game || index !== room.index || questionVersion !== room.questionVersion || clockExpired(room)) return [409, 'This question has closed.'];
  if (room.pausedAt) return [409, 'The timer is paused. Try again when it resumes.'];
  if (leadHeld(room)) return [409, notYet];
  const question = room.privateRound?.get(key) ?? room.questions[index];
  // Estimates show no range while guessing, so any whole number is a fair guess.
  const valid = question.type === 'estimate' ? Number.isSafeInteger(option) && option >= estimateFloor(question) && option <= ESTIMATE_LIMIT
    : question.type === 'order' ? Array.isArray(option) && option.length === question.options.length
      && new Set(option).size === option.length && option.every(item => Number.isInteger(item) && item >= 0 && item < question.options.length)
    : Number.isInteger(option) && option >= 0 && option < question.options.length;
  if (!valid) return [400, 'Check your answer and try again.'];
  if (player.lives === 0) return [409, 'You’re out of lives for this game.'];
  // An answer locks in. The one exception is a Pass on a Danger question, which a player may swap for an answer.
  if (!room.answers.has(key) || room.answers.get(key).pass) {
    const elapsed = Math.max(0, Date.now() - room.opened);
    // Map.set on a key that is already there keeps its place, so the TV's lock-in order never shows a swap.
    room.answers.set(key, { option, elapsed, points: answerValue(room, question, elapsed, answerStake(room, key)) });
    publish(room, true);
    scheduleReveal(room);
  }
  return [204];
}

// Pass on Danger (owner, 6 December 2026): on a Spin the Wheel Danger question a player may hold back. A pass
// counts as answered for the automatic reveal, scores nothing and loses nothing. Until the reveal it looks
// exactly like an answer to every other screen: the TV counts it as locked in and nobody else is told. While
// answers are open a pass may be swapped for an answer and an answer for a pass (each swap times from the tap).
app.post('/api/rooms/:code/pass', (req, res) => reply(res, passQuestion(res.locals.room, res.locals.key, req.body)));

// A Danger pass, from a phone's request or a computer player: the same checks and lock. Returns [status, error?].
function passQuestion(room, key, body) {
  const player = room.players.get(key);
  const { index, game, questionVersion = 0 } = body ?? {};
  if (!player) return [403, 'Join the room to answer.'];
  if (room.phase !== 'question' || game !== room.game || index !== room.index || questionVersion !== room.questionVersion || clockExpired(room)) return [409, 'This question has closed.'];
  if (!canPass(room.mode, room.classicRules, room.motion)) return [409, 'Pass is only for Danger questions.'];
  if (room.pausedAt) return [409, 'The timer is paused. Try again when it resumes.'];
  if (leadHeld(room)) return [409, notYet];
  if (player.lives === 0) return [409, 'You’re out of lives for this game.'];
  // An answer locks in on the first tap, as everywhere else: a pass can become an answer, never the reverse.
  if (room.answers.has(key) && !room.answers.get(key).pass) return [409, 'Your answer is already locked in.'];
  if (!room.answers.get(key)?.pass) {
    room.answers.set(key, { pass: true, elapsed: Math.max(0, Date.now() - room.opened), points: 0 });
    publish(room, true);
    // Only this phone learns it passed; the TV and captain get the same count as for an answer.
    for (const [client, clientKey] of room.clients) if (clientKey === key) sendState(room, key, client);
    scheduleReveal(room);
  }
  return [204];
}

function scheduleReveal(room) {
  if (room.phase !== 'question' || room.pausedAt || !room.autoReveal || room.autoTimer
    || !room.answers.size || room.answers.size !== responseTarget(room)) return;
  room.autoTimer = setTimeout(() => roomTask(room, 'auto-reveal', () => {
    room.autoTimer = undefined;
    if (room.phase === 'question' && !room.pausedAt && room.answers.size === responseTarget(room)) reveal(room);
  }), 800);
}

function publicPrediction(room, key) {
  if (room.mode !== 'board' || !['ready', 'rolling', 'question', 'reveal'].includes(room.phase)) return;
  const player = room.players.get(key);
  const own = room.predictions.get(key);
  return {
    own, eligible: Boolean(player && player.team !== room.index % room.teams.length),
    ...(key === room.host || own ? { total: room.predictions.size } : {}),
    ...room.motion?.forecast,
  };
}

app.post('/api/rooms/:code/predict', (req, res) => {
  const { room, key } = res.locals;
  const { game, index, guess } = req.body ?? {};
  if (!publicPrediction(room, key)?.eligible) return res.status(403).json({ error: 'Only players on other teams can predict this roll.' });
  if (room.phase !== 'ready' || game !== room.game || index !== room.index) return res.status(409).json({ error: 'The dice have already been rolled.' });
  if (!['low', 'high'].includes(guess)) return res.status(400).json({ error: 'Choose low or high.' });
  room.predictions.set(key, guess);
  publish(room, true);
  for (const [client, clientKey] of room.clients) {
    if (clientKey === key) sendState(room, key, client);
  }
  res.sendStatus(204);
});

// Dice Rally: before the roll, each player privately banks a safe ×1 or rides the dice. A player may change
// their mind until the roll; nobody else (the TV included) learns the choice until the question has closed.
app.post('/api/rooms/:code/dice-choice', (req, res) => reply(res, chooseDice(res.locals.room, res.locals.key, req.body)));

// The bank-or-ride choice, from a phone's request or a computer player. Returns [status, error?].
function chooseDice(room, key, body) {
  const { game, index, choice } = body ?? {};
  if (!room.players.has(key)) return [403, 'Join the room to choose.'];
  if (room.mode !== 'dice' || !usesTwists(room.mode, room.classicRules)) return [409, 'This game has no bank-or-ride choice.'];
  if (!diceChoiceIds.includes(choice)) return [400, 'Choose bank or ride.'];
  if (room.phase !== 'ready' || game !== room.game || index !== room.index) return [409, 'The dice have already been rolled.'];
  if (room.diceChoices.get(key) !== choice) {
    room.diceChoices.set(key, choice);
    // The TV and captain see the count; this phone alone sees its own choice.
    publish(room, true);
    for (const [client, clientKey] of room.clients) if (clientKey === key) sendState(room, key, client);
  }
  return [204];
}

app.post('/api/rooms/:code/ceremony', (req, res) => {
  const { room, key } = res.locals;
  if (!controlsRoom(room, key)) return res.status(403).json({ error: 'Only the captain or TV host can control the score reveal.' });
  if (room.phase !== 'finished' || req.body?.game !== room.game || !room.ceremony) return res.status(409).json({ error: 'There is no score reveal in progress.' });
  // Next moves every screen on together; anything else goes straight to the full results.
  if (req.body?.next === true) nextCeremonyStep(room.ceremony);
  else room.ceremony.skipped = true;
  publish(room);
  res.sendStatus(204);
});

function cupGameSettings(room, mode, players) {
  const settings = readSettings({...cupSettings(mode, room.theme), playStyle:'individual', afterDark:false});
  if (!settings || settings.mode !== mode || settings.playStyle === 'teams') return {error:'This game is not available in Cups.'};
  if (players < 2) return {error:'Connect at least two players to play a Cup.'};
  const issue = cupEntryIssue({mode,settings}, players) || capacityError(mode, settings.playStyle, players);
  return issue ? {error:issue + '.'} : {settings};
}

function loadCupGame(room, settings) {
  room.game++;
  room.picker = undefined;
  room.gathering = undefined;
  room.welcome = undefined;
  setBriefing(room, undefined);
  resetGame(room, settings, {keepWaiting:true});
  publish(room);
}

app.post('/api/rooms/:code/cup', (req,res) => {
  const {room,key} = res.locals;
  if (!controlsRoom(room,key)) return res.status(403).json({error:'Only the captain or TV host can control Cups.'});
  const {game,action,id} = req.body ?? {};
  if (action === 'next' && id === room.cup?.id && staleGame(room,game)) return res.sendStatus(204);
  if (game !== room.game) return res.status(409).json({error:'This room has already moved on.'});
  if (action === 'start') {
    if (cupActive(room) || !['lobby','finished'].includes(room.phase)) return res.status(409).json({error:'Finish the current game first.'});
    const lineup = cupLineup(req.body);
    if (!lineup) return res.status(400).json({error:'Choose a preset or two to six supported games.'});
    const waiting = lineup.modes.find(isGameComingSoon);
    if (waiting) return res.status(409).json({error:comingSoonMessage(waiting)});
    // Cup entrants are human seats that are already in the room. Avoid changing
    // the existing bot bench or silently including another phone mid-cup.
    if ([...room.players.values()].some(isComputer)) return res.status(409).json({error:'Remove computer players before starting a Cup.'});
    const players = [...room.players, ...room.waiting];
    const roster = players.filter(([seat]) => isConnected(room,seat));
    if (roster.length !== players.length) return res.status(409).json({error:'Reconnect or remove away players before starting a Cup.'});
    const plans = lineup.modes.map(mode => cupGameSettings(room,mode,roster.length));
    const blocked = plans.find(plan => plan.error);
    if (blocked) return res.status(409).json({error:blocked.error});
    room.cup = createCup(lineup, roster.map(([,player]) => player), room.game + 1);
    for (const [seat,player] of room.waiting) room.players.set(seat,player);
    room.waiting.clear();
    loadCupGame(room, plans[0].settings);
    return res.sendStatus(204);
  }
  if (!cupActive(room) || id !== room.cup.id || !['finished','lobby'].includes(room.phase)) {
    return res.status(409).json({error:'This Cup has moved on.'});
  }
  if (action === 'leave') {
    room.cup.status = 'cancelled';
    publish(room);
    return res.sendStatus(204);
  }
  if (action !== 'next' || room.phase !== 'finished' || !room.cup.slots[room.cup.current].result) {
    return res.status(409).json({error:'Finish this Cup game before advancing.'});
  }
  const upcoming = room.cup.slots[room.cup.current + 1];
  const present = [...room.players.keys()].filter(seat => isConnected(room,seat)).length;
  const plan = cupGameSettings(room,upcoming.mode,present);
  if (plan.error) return res.status(409).json({error:plan.error + ' Reconnect players or leave the Cup.'});
  room.cup.current++;
  upcoming.game = room.game + 1;
  loadCupGame(room, plan.settings);
  return res.sendStatus(204);
});

app.post('/api/rooms/:code/playlist', (req, res) => {
  const { room, key } = res.locals;
  if (!controlsRoom(room, key)) return res.status(403).json({ error: 'Only the captain or TV host can edit the playlist.' });
  const { game, version } = req.body ?? {};
  if (game !== room.game || version !== room.night.version) return res.status(409).json({ error: 'The lineup changed. Open it again to see the latest games.' });
  const entries = req.body?.entries ?? req.body?.queue;
  const waiting = Array.isArray(entries) ? entries.map(entry => typeof entry === 'string' ? entry : entry?.mode).find(isGameComingSoon) : undefined;
  if (waiting) return res.status(409).json({error:comingSoonMessage(waiting)});
  const planned = prepareNightPlaylist(room, req.body, {readSettings, groupSize, capacityError});
  if (planned.error) return res.status(planned.status).json({error:planned.error});
  const adultQueue = planned.entries.some(entry => withAfterHoursNight(room, {...entry.settings, mode: entry.mode}).afterDark === true);
  if (adultConfirmationNeeded(res, room, req.body, adultQueue)) return;
  acceptAdultConfirmation(room, req.body, adultQueue);
  Object.assign(room.night, {queue:planned.queue, entries:planned.entries, pace:planned.pace});
  room.night.version++;
  publish(room);
  res.sendStatus(204);
});

// A request naming a game this room has already moved past (stuck rooms, 5 December 2026).
const staleGame = (room, game) => Number.isSafeInteger(game) && game < room.game;

app.post('/api/rooms/:code/playlist/next', (req, res) => {
  const { room, key } = res.locals;
  if (!controlsRoom(room, key)) return res.status(403).json({ error: 'Only the captain or TV host can load the next game.' });
  const { game, version } = req.body ?? {};
  // A double press (or the TV and captain together): the first loaded the next game, so this one names a game
  // that has gone. Ignored like a double Next (owner, 5 December 2026), rather than shown as an error.
  if (staleGame(room, game)) return res.sendStatus(204);
  if (room.phase !== 'finished' || game !== room.game || version !== room.night.version || !room.night.queue.length) {
    return res.status(409).json({ error: 'Check the current game and playlist before loading the next game.' });
  }
  if (isGameComingSoon(room.night.queue[0])) return res.status(409).json({error:'Turnbuckle Tussle is coming soon. Remove it from the playlist to continue.'});
  const next = prepareNightNext(room, {readSettings, withAfterHoursNight, groupSize, capacityError});
  if (next.error) return res.status(next.status).json({error:next.error});
  if (adultConfirmationNeeded(res, room, req.body, next.settings.afterDark)) return;
  acceptAdultConfirmation(room, req.body, next.settings.afterDark);
  room.night.queue.shift();
  room.night.entries?.shift();
  room.night.played++;
  room.night.version++;
  room.game++;
  resetGame(room, next.settings);
  publish(room);
  res.sendStatus(204);
});

app.post('/api/rooms/:code/configure', (req, res) => {
  const { room, key } = res.locals;
  if (!controlsRoom(room, key)) return res.status(403).json({ error: 'Only the captain or TV host can change the game.' });
  if (room.phase !== 'lobby' || req.body?.game !== room.game) return res.status(409).json({ error: 'The lobby has closed.' });
  if (req.body?.lobbyVersion !== undefined && req.body.lobbyVersion !== room.lobbyVersion)
    return res.status(409).json({error:'Lobby settings changed. Reopen setup to review the current choices.'});
  const body = req.body?.useRoomQuiz === true && room.customQuiz ? { ...req.body, customQuiz: room.customQuiz } : req.body;
  if (isGameComingSoon(body?.mode)) return res.status(409).json({error:comingSoonMessage(body.mode)});
  const settings = readSettings(withAfterHoursNight(room, body));
  if (!settings) return res.status(400).json({ error: 'Check the game settings or saved quiz.' });
  if (adultConfirmationNeeded(res, room, req.body, settings.afterDark)) return;
  const tooMany = capacityError(settings.mode, settings.playStyle, groupSize(room));
  if (tooMany) return res.status(409).json({ error: tooMany });
  const picked = Boolean(room.picker);
  acceptAdultConfirmation(room, req.body, settings.afterDark);
  resetGame(room, settings);
  // Choosing a game closes the lobby's game carousel.
  room.picker = undefined;
  // A game picked from the carousel is explained on the TV first, once per
  // game per room, only if it has narration and the room didn't skip intros.
  room.briefed ??= new Set();
  if (picked && room.guides && !room.briefed.has(settings.mode) && hasNarratedGuide(settings.mode, settings.rareScoring === 'panel', room.players.size, liveCounts(room).connected)) setBriefing(room, 'playing');
  else setBriefing(room, undefined);
  publish(room);
  res.sendStatus(204);
});

// The "how to play" guide for the chosen game: the TV plays it, phones are
// told to watch, and it never holds the room up if the TV goes away.
function setBriefing(room, to) {
  clearTimeout(room.briefingTimer);
  room.briefing = to;
  if (!to) return;
  room.briefed?.add(room.mode);
  room.briefingTimer = setTimeout(() => roomTask(room, 'briefing', () => {
    if (!room.briefing) return;
    room.briefing = undefined;
    publish(room);
  }), Number(process.env.BRIEFING_LIMIT_MS) || 240_000);
  room.briefingTimer.unref?.();
}
// 'play' (re)starts it and 'skip' ends it: the captain or the TV. 'end' is the
// TV saying the guide has finished.
app.post('/api/rooms/:code/briefing', (req, res) => {
  const { room, key } = res.locals;
  const action = req.body?.action;
  if (!['play', 'skip', 'end'].includes(action)) return res.status(400).json({ error: 'Unknown guide action.' });
  if (action === 'end' ? key !== room.host : !controlsRoom(room, key)) return res.status(403).json({ error: 'Only the captain or TV host can do that.' });
  if (room.phase !== 'lobby' || req.body?.game !== room.game || room.picker) return res.status(409).json({ error: 'The lobby has moved on.' });
  if (action === 'play' && room.briefing) return res.status(409).json({ error: 'The guide is already playing.' });
  setBriefing(room, action === 'play' ? 'playing' : undefined);
  publish(room);
  res.sendStatus(204);
});

// Max and Poppy's welcome, in step on every screen. The TV starts it ('start',
// or 'ask' when everyone has played before); the captain or TV can 'skip', or
// answer 'ask' with 'tour'; the TV ends it.
// 'party' is the "Start the party" button on the TV or the captain's phone: it
// closes the waiting room and plays the welcome (or asks a returning room).
const welcomeMoves = { party: [undefined, 'playing'], start: [undefined, 'playing'], ask: [undefined, 'asking'], tour: ['asking', 'playing'], skip: [['playing', 'asking'], 'skipping'], end: [null, undefined] };
app.post('/api/rooms/:code/welcome', (req, res) => {
  const { room, key } = res.locals;
  const action = req.body?.action;
  const move = Object.hasOwn(welcomeMoves, action) ? welcomeMoves[action] : undefined;
  if (!move) return res.status(400).json({ error: 'Unknown welcome action.' });
  const hostOnly = ['start', 'ask', 'end'].includes(action);
  if (hostOnly ? key !== room.host : !controlsRoom(room, key)) return res.status(403).json({ error: 'Only the captain or TV host can do that.' });
  if (room.phase !== 'lobby' || req.body?.game !== room.game) return res.status(409).json({ error: 'The lobby has closed.' });
  if (action === 'party' && !room.gathering) return res.status(409).json({ error: 'The party has already started.' });
  if (action === 'party' && !room.players.size) return res.status(409).json({ error: 'Wait for at least one player to join.' });
  const [from] = move;
  const everyoneBack = [...room.players.values()].every(entry => entry.returning);
  const to = action === 'party' && everyoneBack ? 'asking' : move[1];
  const current = room.welcome;
  const allowed = from === null || (Array.isArray(from) ? from.includes(current) : from === current);
  if (!allowed) return res.status(409).json({ error: 'The welcome has moved on.' });
  room.welcome = to;
  room.gathering = false;
  // Starting the party properly means the hosts explain each game too.
  if (action === 'party') room.guides = true;
  // The TV normally ends the welcome. If it has gone away, the room moves on
  // by itself so phones are never left waiting on it.
  armWelcome(room);
  publish(room);
  res.sendStatus(204);
});

function armWelcome(room) {
  clearTimeout(room.welcomeTimer);
  const to = room.welcome;
  if (!to) return;
  const limit = Number(process.env.WELCOME_LIMIT_MS) || { playing: 100_000, asking: 90_000, skipping: 20_000 }[to];
  room.welcomeTimer = setTimeout(() => roomTask(room, 'welcome', () => {
    if (room.welcome !== to) return;
    room.welcome = undefined;
    publish(room);
  }), limit);
  room.welcomeTimer.unref?.();
}

// The lobby's shared game carousel: the captain (or TV) scrolls it and every
// screen follows. { mode } moves it; { open: true } reopens it from a lobby.
app.post('/api/rooms/:code/browse', (req, res) => {
  const { room, key } = res.locals;
  if (!controlsRoom(room, key)) return res.status(403).json({ error: 'Only the captain or TV host can choose the game.' });
  if (room.phase !== 'lobby' || req.body?.game !== room.game) return res.status(409).json({ error: 'The lobby has closed.' });
  const { mode, open } = req.body ?? {};
  if (room.gathering && req.body?.skipIntro !== true) return res.status(409).json({ error: 'Start the party first.' });
  room.gathering = false;
  if (open === true) room.picker ??= { mode: room.mode, version: 0 };
  else if (!room.picker) return res.status(409).json({ error: 'Open the game carousel first.' });
  if (mode !== undefined) {
    // Marble shares this room and its players, but enters its own heat flow
    // through /marble/enter instead of the ordinary /configure endpoint.
    if (mode !== 'marble' && !modes.some(([id]) => id === mode)) return res.status(400).json({ error: 'Choose a game from the carousel.' });
    room.picker.mode = mode;
  }
  room.picker.version++;
  publish(room);
  res.sendStatus(204);
});

// The captain or the TV has a game's settings page open, or has closed it (public/settings-page.js). It only lets the
// other screens say who is choosing: it locks nothing, and choosing a game (resetGame) or a new captain clears it.
app.post('/api/rooms/:code/setting-up', (req, res) => {
  const { room, key } = res.locals;
  if (!controlsRoom(room, key)) return res.status(403).json({ error: 'Only the captain or TV host can choose the settings.' });
  const { open, mode, game } = req.body ?? {};
  if (typeof open !== 'boolean' || open && !modes.some(([id]) => id === mode)) return res.status(400).json({ error: 'Choose a game to set up.' });
  if (room.phase !== 'lobby' || room.gathering || game !== room.game) return res.status(409).json({ error: 'The lobby has closed.' });
  const by = key === room.host ? 'tv' : 'captain';
  if (!open && room.settingUp?.by !== by) return res.sendStatus(204);
  room.settingUp = open ? { by, mode } : undefined;
  publish(room);
  res.sendStatus(204);
});

// The game carousel's After Hours switch for the night (adults only, 18+). Off unless the TV host or captain
// switches it on. It changes which prompts the games that have grown-up ones use; nothing else.
app.post('/api/rooms/:code/after-hours', (req, res) => {
  const { room, key } = res.locals;
  if (!controlsRoom(room, key)) return res.status(403).json({ error: 'Only the captain or TV host can switch After Hours on or off.' });
  const { on, game } = req.body ?? {};
  if (typeof on !== 'boolean') return res.status(400).json({ error: 'Choose on or off.' });
  if (!['lobby', 'finished'].includes(room.phase) || game !== room.game) return res.status(409).json({ error: 'Switch After Hours between games.' });
  if (adultConfirmationNeeded(res, room, req.body, on)) return;
  acceptAdultConfirmation(room, req.body, on);
  if (!on && room.contentSafetyState) room.contentSafetyState.adultConfirmed = false;
  room.afterHoursNight = on;
  // A game already chosen in the lobby follows the switch too (its prompts are drawn when it starts).
  if (room.phase === 'lobby' && !room.picker && afterHoursModes.includes(room.mode) && Boolean(room.afterDark) !== on) {
    room.afterDark = on;
    room.settings = { ...room.settings, afterDark: on };
    room.lobbyVersion = (room.lobbyVersion ?? 0) + 1;
  }
  publish(room);
  res.sendStatus(204);
});

// The TV can move the captain's role at any time, not only in the lobby (owner, 5 December 2026). The request
// names the game it was made in, so a choice made on an old screen is not applied to a later game.
app.post('/api/rooms/:code/captain', (req, res) => {
  const { room, key } = res.locals;
  // Owner, 22 December 2026: the captain can hand the role to somebody else from their own phone.
  if (!controlsRoom(room, key)) return res.status(403).json({ error: 'Only the TV host or the captain can pass on the captain role.' });
  if (req.body?.game !== room.game) return res.status(409).json({ error: 'The game has changed. Choose the captain again.' });
  const next = [...room.players].find(([playerKey, player]) => player.id === req.body?.player && !isComputerKey(playerKey));
  if (!next) return res.status(400).json({ error: 'Choose a player in the room.' });
  if (room.captain === next[0]) return res.sendStatus(204);
  if (key === room.host) setCaptain(room, next[0], 'tv');
  else setCaptain(room, next[0], 'captain', room.players.get(key)?.name);
  publish(room);
  res.sendStatus(204);
});

// Remove from next game (owner, 5 December 2026). In the lobby the TV or the captain can free the seat of a
// phone that has been disconnected for a while (longAwayMs), never a connected one. The seat then no longer
// counts towards a game's player limit and is not dealt into a card game. The person can rejoin later as a new
// player: their old key and join retry id go with the seat. A second press for the same seat is ignored.
const longAwaySeats = room => [...room.players].filter(([key]) => longAway(room, key)).map(([key, player]) => ({ key, id: player.id, name: player.name }));

app.post('/api/rooms/:code/remove-seat', (req, res) => {
  const { room, key } = res.locals;
  if (!controlsRoom(room, key)) return res.status(403).json({ error: 'Only the TV host or captain can remove a seat.' });
  if (req.body?.game !== room.game || room.phase !== 'lobby') return res.status(409).json({ error: 'Seats can be removed from the lobby only.' });
  const seat = [...room.players].find(([, player]) => player.id === req.body?.player);
  if (!seat) return res.sendStatus(204);
  const [seatKey, player] = seat;
  if (!longAway(room, seatKey)) return res.status(409).json({ error: player.name + '’s phone is connected or has only just gone. Only a seat away for a while can be removed.' });
  forgetSeat(room, seatKey);
  room.players.delete(seatKey);
  room.lastSeen.delete(seatKey);
  room.connectedSince?.delete(seatKey);
  room.liveConnections.delete(seatKey);
  for (const [attempt, attemptKey] of room.joinAttempts ?? []) if (attemptKey === seatKey) room.joinAttempts.delete(attempt);
  for (const [client, clientKey] of room.clients) if (clientKey === seatKey) { room.clients.delete(client); client.end(); }
  if (Array.isArray(room.bluffQueue)) room.bluffQueue = room.bluffQueue.filter(entry => entry !== seatKey);
  if (room.captain === seatKey) {
    room.captain = undefined;
    const order = [...room.players.keys()];
    const since = entry => room.connectedSince?.get(entry) ?? Infinity;
    const people = order.filter(entry => !isComputerKey(entry));
    const next = people.filter(entry => isConnected(room, entry)).sort((a, b) => since(a) - since(b) || people.indexOf(a) - people.indexOf(b))[0] ?? people[0];
    if (next !== undefined) setCaptain(room, next, 'away');
  }
  room.remaining = room.players.size;
  room.lobbyVersion++;
  room.kept = undefined;
  publish(room);
  res.sendStatus(204);
});

// End game early (owner, 5 December 2026). The TV, or the captain while the TV is gone, ends the game in play
// and the room goes back to the lobby's game carousel on the same game. The game never reaches its results, so
// no Game Night points are recorded for it, and the room is reset before anything is sent: no role, hand,
// answer or ballot is ever revealed. It works the same for every mode, Marble Race included. A second press
// (the game number has already moved on) is ignored, like a double Next.
app.post('/api/rooms/:code/end-game', (req, res) => {
  const { room, key } = res.locals;
  if (key !== room.host && !captainCovers(room, key)) return res.status(403).json({ error: 'Only the TV host can end the game early.' });
  if (req.body?.game !== room.game) return res.sendStatus(204);
  if (req.body?.confirm !== true) return res.status(400).json({ error: 'Confirm that the game should end now, with no points.' });
  if (room.marble) {
    room.lastMarbleHeat = room.marble.heat;
    delete room.marble;
    room.lobbyVersion++;
    room.endedEarly = { game: room.game, mode: 'marble' };
    publish(room);
    return res.sendStatus(204);
  }
  if (room.phase === 'lobby') return res.status(409).json({ error: 'No game is in play.' });
  if (room.phase === 'finished') return res.status(409).json({ error: 'This game has already finished.' });
  const mode = room.mode;
  stopDeadline(room);
  for (const timer of [room.timer, room.autoTimer, room.forkTimer]) clearTimeout(timer);
  room.timer = room.autoTimer = room.forkTimer = undefined;
  clearEstimateTimers(room);
  clearOfferTimer(room);
  room.endedEarly = { game: room.game, mode };
  if (cupActive(room)) room.cup.status = 'cancelled';
  room.game++;
  resetGame(room, room.settings);
  room.picker = { mode, version: 0 };
  publish(room);
  res.sendStatus(204);
});

app.post('/api/rooms/:code/rematch', (req, res) => {
  const { room, key } = res.locals;
  if (!controlsRoom(room, key)) return res.status(403).json({ error: 'Only the captain or TV host can set up a rematch.' });
  // A double press on Play again or Choose another game: the first already started the new one. Ignored.
  if (staleGame(room, req.body?.game)) return res.sendStatus(204);
  if (room.phase !== 'finished' || req.body?.game !== room.game) {
    return res.status(409).json({ error: 'This game is no longer ready for a rematch.' });
  }
  const body = req.body?.useRoomQuiz === true && room.customQuiz ? { ...req.body, customQuiz: room.customQuiz } : req.body;
  // Playing the same game again follows the night's After Hours switch if it was flipped since.
  const again = room.afterHoursNight === undefined || !afterHoursModes.includes(room.settings.mode) ? room.settings
    : { ...room.settings, afterDark: room.afterHoursNight };
  const wanted = body?.sameGame === true ? again.mode : body?.mode;
  if (isGameComingSoon(wanted)) return res.status(409).json({error:comingSoonMessage(wanted)});
  const settings = body?.sameGame === true ? again : readSettings(withAfterHoursNight(room, body));
  if (!settings) return res.status(400).json({ error: 'Check the game settings.' });
  if (customQuizSafetyIssue(settings.customQuiz)) return res.status(400).json({error: 'Please review the wording in this saved quiz.'});
  if (adultConfirmationNeeded(res, room, req.body, settings.afterDark)) return;
  // Opening the carousel doesn't start another round. Let the whole group
  // browse even if late arrivals outgrew the last game; configure/start still check capacity.
  const browseOnly = req.body?.sameGame === true && req.body?.picker === true;
  if (!browseOnly) {
    const tooMany = capacityError(settings.mode, settings.playStyle, groupSize(room));
    if (tooMany) return res.status(409).json({ error: tooMany });
  }
  acceptAdultConfirmation(room, req.body, settings.afterDark);
  room.game++;
  resetGame(room, settings);
  // "Choose another game": straight back to the carousel, on the game just played.
  if (req.body?.picker === true) room.picker = { mode: settings.mode, version: 0 };
  publish(room);
  res.sendStatus(204);
});

app.use('/api', (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  res.set('Cache-Control', 'no-store');
  if (error.type === 'entity.too.large') return res.status(413).json({ error: 'This request is too large.' });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Check the request format and try again.' });
  console.error('Game API request failed:', error.name);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

setInterval(() => {
  for (const room of rooms.values()) roomTask(room, 'race tick', () => {
    if (!room.race || !['race-countdown', 'race'].includes(room.phase)) return;
    const phaseWas = room.phase;
    const event = advanceQuizRace(room.race, performance.now());
    raceComputers(room, computerHooks);
    for (const [key, racer] of room.race.racers) {
      const player = room.players.get(key);
      if (player) player.score = Math.round(100 * racer.distance / room.race.length);
    }
    if (room.race.finished) {
      // In a league the table is shown between races; the last race ends the game on league points.
      room.phase = room.league && !finishLeagueRace(room) ? 'race-standings' : 'finished';
      room.ceremony = undefined;
      room.awards = [];
      startReplay(room);
    } else if (room.race.time >= 3000) room.phase = 'race';
    const now = Date.now();
    if (event || room.phase !== phaseWas || now - (room.race.lastBroadcast || 0) >= 250) {
      room.race.lastBroadcast = now;
      publish(room);
    }
  });
}, 100).unref();

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (!room.clients.size && now - room.updated >= idleRoomMs) {
      stopDeadline(room);
      clearTimeout(room.hostUpdate);
      clearTimeout(room.timer);
      clearTimeout(room.autoTimer);
      clearEstimateTimers(room);
      stopComputers(room);
      stopWheel(room);
      clearStrikeTimers(room);
      clearOfferTimer(room);
      stopSlam(room);
      stopMainEvent(room);
      rooms.delete(code);
    }
  }
  createBudget.sweep(now);
  joinBudget.sweep(now);
}, Math.min(60_000, idleRoomMs)).unref();
setInterval(() => {
  for (const room of rooms.values()) roomTask(room, 'presence', () => {
    if (!room.clients.size && Date.now() - room.updated > 60000) return;
    const counts = liveCounts(room);
    // The TV coming and going is part of presence too: a captain's phone shows or hides the steps it may cover.
    const handedOn = passCaptainIfAway(room);
    // Marble: the same sweep releases abandoned picks, so the TV's sealed copy never keeps one.
    const freed = Boolean(room.marble) && releaseAbandonedPicks(room);
    const presence = [...counts.ids].join('/') + (tvAway(room) ? '|tv-away' : '') + (tvGone(room) ? '|tv-gone' : '')
      + (room.phase === 'lobby' ? '|away:' + longAwaySeats(room).map(seat => seat.id).join('/') : '');
    if (room.presence === presence && !handedOn && !freed) return;
    room.presence = presence;
    publish(room, !['bank', 'strike', 'slamdeck'].includes(room.mode) && !handedOn && !freed);
    // Turnbuckle Tussle: a phone going away can complete a bell (everyone still here has answered) or hand over a choice.
    if (room.mode === 'slamdeck') { if (room.slamFormat === 'main-event') tickMainEvent(room, publish); else tickSlam(room, publish); }
    scheduleReveal(room);
    advancePartyWhenReady(room, publish);
    // The Night Broker: a claim window or team vote can complete when an away phone's grace runs out.
    offerPresence(room, publish);
  });
}, 3000).unref();
setInterval(() => {
  for (const room of rooms.values()) {
    for (const client of room.clients.keys()) {
      if (canWriteLive(client)) client.write('\n');
    }
  }
}, 12000).unref();

// ---- Keeping rooms across a restart (room-handover.js) ----

// The sealed copy is cached by the public revision, or invalidated by private
// feedback. Its separate monotonic revision lets the TV reject an older poll
// without exposing a private action through the public state revision.
function currentKeep(room, final = false) {
  const race = room.marble;
  const cached = room.kept;
  const now = Date.now();
  if (cached?.stateRevision === room.revision) {
    const approachingExpiry = now - cached.sealedAt >= KEEP_MAX_AGE_MS / 2;
    const racing = race?.phase === 'racing';
    const racedSinceCopy = racing && performance.now() - race.started - cached.raceElapsed >= 4000;
    if (approachingExpiry || racedSinceCopy || cached.racePhase !== race?.phase || (final && racing)) room.revision++;
  }
  if (room.kept?.stateRevision === room.revision) return room.kept;
  if (race) checkpointMarble(race);
  // Retained inside the seal across restarts. Older copies had only the public
  // room revision, so it is also the lower bound for the first new copy.
  room.keepRevision = Math.max(room.keepRevision ?? 0, room.revision) + 1;
  const sealed = keepRoom(sealKey, room, { now });
  if (sealed.skipped.length && !room.keepWarned) {
    room.keepWarned = true;
    console.warn('Room copy left out:', sealed.skipped.slice(0, 5).join(', '));
  }
  room.kept = { revision: room.keepRevision, stateRevision: room.revision, room: sealed.room, sealedAt:now, raceElapsed:race?.elapsed, racePhase:race?.phase };
  return room.kept;
}

const keepBody = (room, kept) => ({ code: room.code, revision: kept.revision, room: kept.room });

// The TV asks for its copy every few seconds. ?revision= says what it already holds.
app.get('/api/rooms/:code/keep', (req, res) => {
  const { room, key } = res.locals;
  if (!sealKey || key !== room.host) return res.status(404).json({ error: 'Nothing is kept for this room.' });
  const kept = currentKeep(room);
  if (req.query.revision === String(kept.revision)) return res.sendStatus(204);
  res.json(keepBody(room, kept));
});

// Put a room brought back after a restart in order: no old connections, the usual reconnect grace for
// everyone, the clock moved on by the time the room was away, and its timers running again.
const RESTORED_REVISION_JUMP = 1_000_000;
function reviveRoom(room, sealedAt, now = Date.now()) {
  room.clients = new Map();
  room.liveConnections = new Map();
  if (!(room.lastSeen instanceof Map)) room.lastSeen = new Map();
  // The TV too: it brought the room back, and is given the same time to open its live stream again.
  for (const key of [room.host, ...room.players.keys(), ...room.waiting.keys()]) room.lastSeen.set(key, now + restoreGraceMs);
  room.updated = now;
  room.presence = undefined;
  room.captainAwaySince = undefined;
  // Screens ignore an update older than the one they are showing. After a crash the TV's copy can be a few
  // updates behind what they last saw, so a restored room counts on from well beyond it: further than any
  // room publishes in the 20 minutes a copy stays valid.
  room.revision = (room.revision ?? 0) + RESTORED_REVISION_JUMP;
  const gap = Math.max(0, now - sealedAt);
  // A question with no clock moves its start on too: answers are timed from it, and that pace settles
  // places between players level on points. (A paused clock is moved on when it resumes.)
  if (!room.pausedAt) {
    if (room.ends) room.ends += gap;
    if (room.opened) room.opened += gap;
  }
  if (room.motion?.ends) room.motion.ends += gap;
  shiftWheel(room, gap);
  if (room.estimateReveal?.starts) room.estimateReveal.starts += gap;
  if (room.heartsUntil) room.heartsUntil += gap;
  if (room.ceremony?.starts) room.ceremony.starts += gap;
  if (room.replayShow) { room.replayShow.startedAt += gap; room.replayShow.until += gap; }
  // Pinfall Party: a replay or lock-in window part-way through keeps the time it had left, the idle nudge its count.
  shiftStrikeClocks(room, gap);
  // Tumble Tray's drop replay is held on the wall clock too (party.replayStarted / replayUntil); 0 means none.
  for (const field of ['unmaskAt', 'frozenUntil', 'placedAt', 'replayStarted', 'replayUntil']) if (Number.isFinite(room.party?.[field]) && room.party[field] > 0) room.party[field] += gap;
  reviveOffer(room, gap);
  room.clockVersion = (room.clockVersion ?? 0) + 1;
  // A race keeps its own clock; it simply carries on from where it stopped. A question race under way when the
  // room was sealed finishes as it began, but one still waiting in the lobby starts as Symbol Dash.
  if (room.phase === 'lobby') {
    const settings = offeredRaceSettings(room.settings);
    if (settings !== room.settings) Object.assign(room, settings, { settings });
  }
  if (room.race) room.race.lastWall = performance.now();
  if (room.marble) resumeMarble(room.marble);
  // Players sealed with a photo, before photos were removed, come back with a mascot.
  giveMascots(room);
  reviveComputers(room, gap);
  shiftSlam(room, gap);
  shiftMainEvent(room, gap);
  // A room kept through a deploy may still hold a question time from before the 30-second minimum.
  room.seconds = questionTime(room.seconds);
  resumeTimers(room, now);
}

function resumeTimers(room, now = Date.now()) {
  timeFinale(room); // a room kept by a server from before the shared running order
  const live = !['lobby', 'finished'].includes(room.phase);
  if (room.ends && !room.pausedAt && live && (room.phase === 'question' || partyModes.includes(room.mode)))
    watchRoomClock(room);
  if (room.phase === 'rolling' && room.motion) {
    room.timer = setTimeout(() => roomTask(room, 'roll', () => openQuestion(room)), Math.max(0, (room.motion.ends ?? now) - now));
  }
  // A turn at the wheel: the moment it may be covered, or a crew's last call.
  if (room.mode === 'wheel' && room.phase === 'ready' && !room.wheel) readyWheel(room, now);
  armWheel(room, wheelHooks, now);
  scheduleReveal(room);
  if (room.phase === 'reveal' && room.estimateReveal && !room.estimateReveal.skipped) scheduleEstimateStages(room, publish);
  if (room.phase === 'hearts') armHearts(room, showAnswers, now);
  const show = room.replayShow;
  if (show && show.until > now) {
    setTimeout(() => roomTask(room, 'replay end', () => { if (room.replayShow === show) publish(room); }), show.until - now + 50).unref();
  }
  if (room.briefing) setBriefing(room, room.briefing);
  armWelcome(room);
  if (room.mode === 'tracks') armForkReveal(room, publish);
  armBluffUnmask(room, publish);
  planComputers(room, computerHooks, now);
  // Pinfall Party: a replay part-way through ends on time, and the idle nudge still comes (strike-room.js).
  if (room.mode === 'strike') armStrike(room, publish, now);
  // The Night Broker's claim window or staged reveal, from its stored deadline (offer-room.js).
  armOfferTimer(room, publish);
  armEdge(room, publish, now);
  armSlam(room, publish);
  armMainEvent(room, publish);
}

// Hand every room over: give each TV a final copy down its live stream, close every stream so the phones
// and TV reconnect (to the new server, once it has the traffic) and change nothing more here.
function moveOut(reason) {
  if (movingOut || !sealKey) return;
  movingOut = true;
  console.log('Handing rooms over:', reason);
  for (const room of rooms.values()) roomTask(room, 'hand over', () => {
    stopDeadline(room);
    for (const timer of [room.timer, room.autoTimer, room.hostUpdate, room.briefingTimer, room.welcomeTimer, room.forkTimer, room.edgeTimer, room.wheelTimer]) clearTimeout(timer);
    clearEstimateTimers(room);
    stopComputers(room);
    clearStrikeTimers(room);
    clearOfferTimer(room);
    stopSlam(room);
    stopMainEvent(room);
    const line = JSON.stringify({ $keep: keepBody(room, currentKeep(room, true)) }) + '\n';
    for (const [client, key] of room.clients) {
      if (client.destroyed || client.writableEnded) continue;
      if (line && key === room.host) client.write(line);
      client.end();
    }
  });
}

// On Render a deploy starts the new server, moves the traffic to it, and only stops this one a minute
// later. So this server checks, while games are on, whether its public address is now answered by a
// newer server, and hands over as soon as it is.
const handoverUrl = process.env.ROOM_HANDOVER_URL ?? process.env.RENDER_EXTERNAL_URL;
async function checkHandover() {
  if (!sealKey || !handoverUrl || movingOut || ![...rooms.values()].some(room => room.clients.size)) return;
  try {
    const response = await fetch(new URL('/api/instance', handoverUrl), { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return;
    const { instance, started } = await response.json();
    if (typeof instance === 'string' && instance !== serverInstance && Number(started) > serverStarted) moveOut('a newer server has taken over');
  } catch {
    // Unreachable for now: try again next time.
  }
}
if (sealKey && handoverUrl) setInterval(checkHandover, positiveSetting('ROOM_HANDOVER_POLL_MS', 10_000)).unref();
if (sealKey) {
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => {
    moveOut('shutting down');
    // A moment for the final copies to reach the TVs, then stop.
    wait(1000, undefined, { ref: false }).then(() => process.exit(0));
  });
}

const server = app.listen(port, '0.0.0.0', error => {
  // Express 5 also invokes this callback when binding fails. There is no
  // address in that case, so report the actual cause instead of masking it
  // with a TypeError or claiming that the service is ready.
  if (error) {
    console.error('Jambaloop could not listen:', error.code || 'UNKNOWN');
    process.exitCode = 1;
    return;
  }
  console.log(`Quiz Club listening on http://localhost:${server.address().port}`);
});
// Keep idle connections open longer than a proxy in front of the server (Render's) or a client reusing them.
// Node's default is 5 seconds: a request sent on a connection just as the server closed it failed with
// "socket hang up" (seen in CI), and behind a proxy the same race shows as an occasional 502.
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;
