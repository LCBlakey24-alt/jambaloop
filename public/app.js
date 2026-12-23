import { captureLiveControls, restoreLiveControls } from './live-control-state.js';
import {captainMayMove, tvStepNote, tvStepWithFallback} from './captain-controls.js';
import {awaySeatsView, captainPassButton, captainPassView, captainCoverView, captainEndGameView, captainNoticeView, endGameView, endedEarlyView, roomToolsView} from './captain-cover-view.js';
import {STANDARD_QUESTION_SECONDS,defaultCommonAnswerSeconds,defaultRaceAnswerSeconds,answerDurations,symbolDurations,questionTime,questionDifficulties,phaseTimerField,bandLabel,timerFieldsFor,offeredRaceSettings,offeredRaceStyle,raceCallsAllowed,symbolGridChoices,potatoDurations,defaultPotatoSeconds,potatoStyles,defaultPotatoStyle,potatoCallsAllowed,clockWords} from './play-controls.js';
import {updatePlayControls,readPhaseTimers,createSupplyUpdater} from './play-controls-form.js';
import { showdownCall } from './showdown.js';
import { dangerPassButton, twistCanPass, twistHud, twistLive, twistPhoneOutcome, twistQuestionBanner, twistTurnPanel } from './quiz-twists-view.js';
import { classicSentence, twistModes, twistSentence } from './quiz-twists.js';
import { showdownCalls } from './showdown-calls.js';
import { questionLevelBadge } from './question-level.js';
import {defaultMoreLessDifficulty, moreLessDifficulties} from './more-less-settings.js';
import { gameViews, holdingView, onDemand } from './view-loader.js';
import { predictions } from './bloodmoon-prediction.js';
import { showIdentity } from './show-identity.js';
import { celebrate, countUp, prefersReducedMotion } from './motion.js';
import { createScreenTransitions } from './screen-transitions.js';
import { enforceTvLegibility } from './tv-legibility.js';
import { fitHostQuestion } from './question-fit.js';
import { scoreBreakView, updateScoreBreak } from './score-break.js';
import { winnerBanner, phoneResults, playerFinish } from './result-highlights.js';
import { bindRoomAvatars } from './room-avatars.js';
import { fitPhone, mobileDeck } from './mobile-deck.js';
import { phoneHomeView } from './phone-home.js';
import { installKind, installOfferView, onInstallChange, promptInstall, setUpInstall } from './install-app.js';
import { buildWatcher, connectionMessage, noteBuild } from './app-build.js';
import { chosenMascot, markTakenMascots, mascotName, mascotPicker, mascotUrl, rememberMascot, showChosenMascot } from './mascots.js';

// A redeploy restarts the server with new game files: reload once to fetch them (see app-build.js).
const watchBuild = buildWatcher();
import { syncLead } from './question-lead.js';
import { awardMoment, awardView, currentFrame, finalePhone, finaleStage, frameView, ownAwardShelf, revealFrames, showdownFrames, scoreReveal, sharedFinales } from './ceremony.js';
import { boardSpeedValues, bonusValues, canSetScore, defaultScoring, doubleSchedules, heartsOnly, pointValues } from './scoring.js';
import { cupSetup, cupView, cupMaxGames, gameNightView, partySettings, playlistEditor, playlistGroupSize, playlistLimit, presetLineup, surpriseLineup, queuedGameIssue, queuedSettings, replayButtons } from './game-night.js';
import { cloneNightEntries, settingsForNightEntry, currentNightEntry, nightEntryMode } from './night-settings.js';
import { bindNightPoster, gameNightRecapView } from './game-night-recap.js';
import { canScan, startScan } from './qr-scan.js';
import { computerTag, face, setRoster } from './player-face.js';
import { clearRoomSession, forgetPlayer, joinAttemptId, keepPlayerAfterMissing, parseRoomCode, recentRooms, rememberPlayer, rememberedPlayer, restoreRoomSession, saveRoomSession } from './room-session.js';
import { createRoomKeeper, readRoomStream } from './room-keeper.js';
import {clearRoomRecoveryNotice, showRoomRecoveryNotice} from './room-recovery-notice.js';
import {readQuestionHistory, rememberQuestion, questionHistoryId, clearQuestionHistory} from './question-history.js';
import { modeVariables, sceneBackdrop } from './mode-style.js';
import { launcherTile, launcherPreview, launcherCopy, homeLauncherModes, launcherRoute, launcherVariables, launcherSetupArtwork, LAUNCHER_PAGE_SIZE } from './home-launcher.js';
import { carouselView, moveCarousel, themeHome, wrapIndex } from './game-carousel.js';
import { playSting, stingFor } from './show-sting.js';
import { canReadAloud, endOutlivedNarration, hasRecordedIntro, isWelcomeNarration, narrationPlaying, playScript, playWelcome, readAloud, stopGameCommentary, stopNarration, stopReading, toggleNarration } from './narrator.js';
import { replayTimeline, replayRacers } from './race-replay.js';
import { skipQuips, welcomeBack } from './duo-intros.js';
import { openWelcome } from './welcome-show.js';
import { bindSiteGuide, siteGuideView } from './site-guide.js';
import { bloodmoonBeat, commentaryMomentKey, gameSfx, gameSfxFor, momentFor, potatoClockCall } from './moment-calls.js';
import { createPromptReader } from './prompt-reader.js';
import { hasFilm, openFilmGuide } from './game-film.js';
import { relicAllowedVariants } from './relic-riot-voice.js';
import { musicFor, titleStingFor } from './game-media.js';
import { playChiptune, playCue, playHeartbeat, playTick, playRulerTick, playTowerImpact } from './sound-cues.js';
import { duckMusic, heartbeats, musicIsDucked, muteMusicForFilm, paceMusic, playMusic, playSfx, preloadSfx, stopMusic, tensionRate } from './sfx.js';
import { bindPickerSwipe, gatherPhone, gatherTv, movePicker, pageClosedNote, paintSettingUp, pickerPhone, pickerTv, settingsSnapshot, showSettingsNote, stepMode } from './lobby-picker.js';
import { freeMissPhoneNote, freeMissTvNote } from './free-miss-view.js';
import { replyDraftKey, typingProgress, updateTypingProgress, withoutReplyCounts } from './typing-progress.js';
import { boardLengths, boardRoute, boardDuration, durationLabel, suggestedTurnCap, boardRequiresChoice, boardPathChoices } from './board-route.js';
import {teamPlayModes} from './team-play.js';
import { avatarView, partyView, showAnswerPage } from './party-views.js';
import { identityVariables } from './game-identities.js';
import { loadLiveArt, onStage } from './live-art.js';
import { bumpCount, clockTension, lockRail, reactionFor, stageCrowd, pickCrowd, stageReveal, stageable, updateLockRail } from './show-moments.js';
import { savedQuizzes } from './custom-quiz.js';
import { answerGuide, closestStep, RULER_PITCH, createDraft, formatNumber, orderedItems, setEstimatePrecision, specialAnswer, numberWheelRows, estimateRoundStake } from './answer-controls.js';
import { demoView, explainer, practicePlan, practiceView, samples } from './learning.js';
import {rememberSound, soundWanted, wakeSound, hasTouchscreen, isTvScreen, prepareTvScreen, readScreenChoice, recordPageLoad, rememberScreen, screenReport, setSubtitles, subtitlesButton, subtitlesOn } from './device.js';
import { markAppReady } from './launch-signal.js';
import { enableRemote } from './tv-remote.js';
import { isComingSoon, openFirst, flatViewsOnly, cardTableModes, isEstimateShow, maximumTeams, BOARD_PIECES, afterHoursModes, categories, categoryGroups, categoryName, modes, themes, questionTypes, formatTypes, formatId, difficulties, defaultTheme, partyModes, fixedQuestionModes, minimumPlayers, questionCounts, scoreIntervals, defaultScoreInterval, supportsScoreCheckpoints, defaultStrikeFrames, strikeFrameOptions, defaultStrikeTarget, strikeModes, strikeModeOf, strikeTargetOptions, strikeTeamOptions, DEFAULT_OFFER_RULES } from './game-config.js';
import { boardView, diceView, lobbyView, pawnMarks, powerBar, reviewView, rollRecap, showdownPanels, showdownRoundCopy, teamList, teamScoreboard } from './game-views.js';
import { assetUrl } from './asset-url.js';

const icons = (name, css = '') => `<img class="${css}" src="${assetUrl(`/icons/${name}.svg`)}" alt="">`;
const modeName = id => modes.find(mode => mode[0] === id)?.[1] ?? '';
// New Turnbuckle Tussle rooms use Move Match. Announcer and bell are TV-only and off by default.
function slamFormatFields(saved) {
  const rules = saved?.slamFormat === 'main-event' ? saved.mainEventRules ?? {} : {};
  const opt = (list, value) => list.map(([id, label]) => `<option value="${id}" ${id === value ? 'selected' : ''}>${label}</option>`).join('');
  const box = (name, on, title, help) => `<label class="switch-row"><input type="checkbox" name="${name}" ${on ? 'checked' : ''}><span><strong>${title}</strong><small>${help}</small></span></label>`;
  return `<input type="hidden" name="slamFormat" value="main-event">
    <p class="setting-note"><strong>Move Match</strong> · No quiz questions. Pick moves and try to pin your rivals.</p>
    <div data-slam-for="main-event" hidden><div class="form-row">
      <label>Match<select name="meMode">${opt([['free-for-all', 'Free-for-all · 2–30 players'], ['tag', 'Tag Team · 4–30 players'],
        ['battle-royal', 'Battle Royal · 3–30 · best for big groups · new, not yet group-playtested'], ['gauntlet', 'Gauntlet · 3–30 · new, not yet group-playtested'],
        ['tournament', 'Tournament · 4–30 · eight bracket slots · new, not yet group-playtested']],
        rules.matchType && rules.matchType !== 'standard' ? rules.matchType : rules.mode ?? 'free-for-all')}</select></label>
      <label>Teams<select name="meTeamFormat">${opt([['two-teams', 'Two teams'], ['pairs', 'Pairs · 6, 8 or 9–30 players']], rules.teamFormat ?? 'two-teams')}</select></label>
      <label>Wrestlers<select name="meSelection">${opt([['pick', 'Pick · everyone chooses'], ['pack', 'Pack wheel · sealed packs, rare Foil and Prism']], rules.selection ?? 'pick')}</select></label>
      <label>Timers<select name="mePace">${opt([['standard', 'Standard'], ['relaxed', 'Relaxed']], rules.pace ?? 'standard')}</select></label>
    </div>

    ${box('meOpenAll', rules.openAllTogether === true, 'Open every pack together', 'Pack wheel with 6 or more players: the TV can open the rest at once.')}
    ${box('meAnnouncer', rules.announcer === true, 'Announcer on the TV', 'The TV’s own speech voice reads short ring lines. Captions always show.')}
    ${box('meBell', rules.bell === true, 'Ring bell on the TV', 'A bell made on the TV for the opening, knockouts and the Final Bell.')}
    <small>House collection: this TV keeps its own unlocks (no account). Pulled Foil and Prism cards are kept as trophies; in Pick every card plays as standard.</small></div>`;
}
// Battle Royal and Gauntlet lock moves simultaneously. Keep the controls mounted so
// switching back to a turn-based match or Pack wheel restores the host's choices.
function updateMainEventFields(fields) {
  const match = fields.meMode.value;
  const rounds = match === 'battle-royal' || match === 'gauntlet';
  for (const [control, enabled] of [[fields.meTeamFormat, match === 'tag'],
    [fields.meOpenAll, fields.meSelection.value === 'pack']]) {
    control.closest('label').hidden = control.disabled = !enabled;
  }
  const pace = fields.mePace.options;
  pace[0].textContent = rounds ? 'Standard · 25-second rounds' : 'Standard · 20-second turns';
  pace[1].textContent = rounds ? 'Relaxed · 35-second rounds' : 'Relaxed · 30-second turns';
}
// Each game's own view code arrives only when that game is shown (public/view-loader.js). These read a loaded module;
// they are only called while its game is on screen, after render() has checked `gameViews.need(mode)`.
const viewCall = (key, name) => (...args) => gameViews.module(key)[name](...args);
const bankView = viewCall('bank-view', 'bankView');
const strikeView = viewCall('strike-view', 'strikeView');
const offerView = viewCall('offer-view', 'offerView');
const cardTableView = viewCall('card-table-view', 'cardTableView');
const slamDeckView = viewCall('slam-deck-view', 'slamDeckView');
const mainEventView = viewCall('main-event-view', 'mainEventView');
const quizRaceView = viewCall('quiz-race-view', 'quizRaceView');
const mountQuizRaceTrack = viewCall('quiz-race-track', 'mountQuizRaceTrack');
const bindShade = viewCall('shade-view', 'bindShade');
const shadeLens = viewCall('shade-view', 'shadeLens');
// Round two: So Close and Way Off, Hot Potato, Knockout and the sketch pen.
const soCloseView = viewCall('so-close-view', 'soCloseView');
const soCloseRevealView = viewCall('so-close-view', 'soCloseRevealView');
const soCloseFrame = viewCall('so-close-reveal', 'presentationFrame');
const heartsShow = viewCall('knockout-ladder', 'heartsShow');
const heartsPhone = viewCall('knockout-ladder', 'heartsPhone');
const phoneHearts = viewCall('knockout-ladder', 'phoneHearts');
const wheelTurnView = viewCall('wheel-turn-view', 'wheelTurnView');
/** Effects that also run when the game is not on screen: nothing to do until its module is here. */
const animateBankChange = (...args) => gameViews.module('bank-view')?.animateBankChange(...args);
const animateOfferChange = (...args) => gameViews.module('offer-view')?.animateOfferChange(...args);
const playHearts = (...args) => gameViews.module('knockout-ladder')?.playHearts(...args);
const animatePotato = (...args) => gameViews.module('potato-stage')?.animatePotato(...args);
const potatoHeat = (...args) => gameViews.module('potato-stage')?.potatoHeat(...args);
const thawPotato = (...args) => gameViews.module('potato-stage')?.thawPotato(...args);
/** Turns Spin the Wheel's wheel. The thumb's flick is listened for from the first time a wheel is on screen. */
const driveWheel = (root, ...args) => {
  const spin = gameViews.module('wheel-spin');
  spin?.bindWheelFlick(root);
  spin?.driveWheel(root, ...args);
};
const letGo = (...args) => gameViews.module('wheel-spin')?.letGo(...args);
const quietWheel = () => gameViews.module('wheel-spin')?.quietWheel();
const paintSketchBoard = (...args) => gameViews.module('sketch-canvas')?.paintSketchBoard(...args);
// The room safety panel and the After Hours age check arrive when first opened (public/view-loader.js). If the age
// check cannot be fetched, the request fails like any other and nothing grown-up is confirmed.
const confirmAdultAccess = scope => onDemand.retry('room-safety').then(() => onDemand.module('room-safety')?.confirmAdultAccess(scope) ?? false);
const closeRoomSafety = () => onDemand.module('room-safety')?.closeRoomSafety();
const animateCardTableChange = (...args) => gameViews.module('card-table-view')?.animateCardTableChange(...args);
const updateRacePowers = (...args) => gameViews.module('quiz-race-view')?.updateRacePowers(...args);
const handleGridGambitTopic = button => gameViews.module('grid-gambit-view')?.handleGridGambitTopic(button);
const syncEdgeStage = (...args) => gameViews.module('over-the-edge-view')?.syncEdgeStage(...args);
const edgeDropIds = { slot: '', id: '' };
const cardTableRoundLabel = s => gameViews.module('card-table-view')?.cardTableRoundLabel(s) ?? 'Players are taking turns';
const animateSlamChange = (...args) => gameViews.module('slam-deck-view')?.animateSlamChange(...args);
const fitSlamReveal = stage => stage && gameViews.module('slam-deck-view')?.fitSlamReveal(stage);
const slamRoundLabel = s => gameViews.module('slam-deck-view')?.slamRoundLabel(s) ?? 'Turnbuckle Tussle';
const app = document.querySelector('#app');
const screenTransitions = createScreenTransitions();
// The recap dialog sits beside the game surface and shows the same mascots.
const showAvatars = bindRoomAvatars(document.body);
bindImmersiveChrome();

// Immersive TV: show host controls briefly on mouse, key or touch activity.
function bindImmersiveChrome() {
  let hideTimer;
  const reveal = () => {
    if (!document.querySelector('.game.immersive')) return;
    // The finale makes room for the controls instead of hiding the winner under them (tv-immersive.css).
    const bar = document.querySelector('.game.immersive > .game-top');
    if (bar) document.body.style.setProperty('--tv-chrome-space', bar.offsetHeight + 'px');
    // Where a timer strip runs across the top of the screen (Catch Up, Top Answers, the party games), the controls
    // come down beneath it. Over it, they covered Pause timer for as long as the mouse kept moving.
    const strip = document.querySelector('.game.immersive > .phase-timer-bar');
    document.body.style.setProperty('--tv-chrome-top', strip ? Math.round(strip.getBoundingClientRect().bottom + 6) + 'px' : '');
    document.body.classList.add('tv-chrome-visible');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => document.body.classList.remove('tv-chrome-visible'), 2600);
  };
  for (const type of ['mousemove', 'keydown', 'touchstart', 'wheel']) document.addEventListener(type, reveal, { passive: true });
}
const home = app.innerHTML;
const dialog = document.querySelector('#dialog');
// A player's own award, full screen on their phone until they put it away.
const awardDialog = document.querySelector('#award-moment');
awardDialog.addEventListener('click', event => { if (event.target.closest('[data-award-close]')) { awardDialog.close(); updateCeremony(); } });
/** A phone or small tablet: fine as a controller, too small to be the room's main screen. */
// A phone or small tablet: never the TV. A Fire TV Stick reports a small, coarse-pointer screen too, but it has no
// touchscreen and is recognised as a TV (see device.js), so it hosts like any other big screen.
const smallScreen = () => !isTvScreen() && (matchMedia('(max-width: 760px)').matches || (hasTouchscreen() && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 700));
// The phone's home (owner direction, 28 November 2026): one simple screen to join from (phone-home.js). It is used
// on a phone (the same test as the phone layout, so never on a screen recognised as the TV); "See the games" shows
// the full launcher instead until the home is opened again.
let phoneBrowsing = false;
if (flatViewsOnly()) document.documentElement.dataset.views = 'flat';
const nameOfGame = id => id === 'marble' ? 'Marble Race' : modes.find(([key]) => key === id)?.[1] ?? 'That game';
const phoneHomeWanted = () => !session && !phoneBrowsing && smallScreen() && document.documentElement.classList.contains('mobile-deck');
function syncPhoneHome() {
  const shell = app.querySelector('[data-home-shell]');
  if (!shell) return;
  const wanted = phoneHomeWanted();
  // Only a change of screen rebuilds it, so a rotation never clears what is being typed.
  if (wanted === shell.classList.contains('phone-home-on')) return;
  shell.querySelector(':scope > .phone-home')?.remove();
  shell.classList.toggle('phone-home-on', wanted);
  if (wanted) {
    shell.insertAdjacentHTML('afterbegin', phoneHomeView({ rooms: recentRooms(), scan: canScan() }, { escape, icons, modeName }));
    showChosenMascot(shell.querySelector('#home-join-form'));
  }
}
const content = document.querySelector('#dialog-content');
const footer = document.querySelector('footer');
const announcement = document.querySelector('#phase-announcement');
// Answer colours: strong, distinct and AA-contrast with their ink (answer-colours.css).
const colors = ['#c8203f', '#1d5fd0', '#f2b01e', '#0d8250'];
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
let session;
let state;
let signature;
let pending = false;
let stream;
let lastUpdate = 0;
let streamReady = false;
let nextConnect = 0;
let lastHere = 0;
let offset = 0;
let submittingAnswer;
let raceSending;
let bankSending;
let bankNotice;
let bankActionNumber = 0;
// The Night Broker: one request in flight per phone, and the notice from a refused one, keyed to the screen it came from.
let offerSending;
let offerNotice;
let tableSending;
// Turnbuckle Tussle: one action in flight per bout and step, keyed like the card tables' tokens.
let slamSending;
let slamNotice;
let renderedSlam;
let tableNotice;
let tableSelection;
// The captain's first tap on a covered pass that costs a player points: the same panel then asks once more.
let coverConfirm;
// The TV's room tools panel (captain and end game) is open; the new-captain notice this phone has dismissed.
let roomToolsOpen = false;
let captainNoticeSeen;
// End game early: the first tap asks again on the same panel, for this game only.
let endConfirm;
const endConfirming = s => endConfirm?.session === session && endConfirm.game === s.game;
const captainNoticeKey = s => s.code + '/' + s.captainNotice?.version;
const tableActionIsPending = s => Boolean(tableSending && tableSending.session === session
  && tableSending.game === s.game && tableSending.gameId === s.cardTable?.gameId
  && tableSending.turnId === s.cardTable?.turnId && tableSending.revision === s.cardTable?.revision);
const tableSelectionFor = s => tableSelection?.session === session && tableSelection.gameId === s.cardTable?.gameId
  && tableSelection.turnId === s.cardTable?.turnId && tableSelection.revision === s.cardTable?.revision ? tableSelection : undefined;
const bankActionIsPending = s => Boolean(bankSending && bankSending.session === session
  && bankSending.game === s.game && bankSending.gameId === s.bank?.gameId && bankSending.turnId === s.bank?.turnId
  && bankSending.revision === s.bank?.revision);
const offerActionIsPending = s => Boolean(offerSending && offerSending.session === session
  && offerSending.game === s.game && offerSending.gameId === s.offer?.gameId && offerSending.turnId === s.offer?.turnId
  && offerSending.revision === s.offer?.revision);
const answerIsPending = s => Boolean(submittingAnswer && submittingAnswer.session === session
  && submittingAnswer.game === s.game && submittingAnswer.index === s.index && submittingAnswer.questionVersion === (s.questionVersion ?? 0));
const raceAnswerIsPending = s => Boolean(raceSending && raceSending.session === session
  && raceSending.game === s.game && raceSending.raceRound === (s.league?.round ?? 0) && raceSending.questionId === s.race?.own?.question?.id);
let raceNotice;
let raceTrackView;
// Each screen keeps its own WebGL context across question and race updates.
let race3d;
let race3dLoading;
let race3dFailed;
// The action replay on the TV: the recorded race (fetched once per race) and how its clock maps onto the race clock.
let raceReplayData;
let raceCameraShot = 'live';
let raceReplayKey;
let raceReplayLoading;
let raceReplayRetry = { key: undefined, tries: 0, at: 0 };
const replayPlaying = s => Boolean(s?.mode === 'quizrace' && s.raceReplay?.playing && ['finished', 'race-standings'].includes(s.phase) && s.raceReplay.until > Date.now() + offset);
// One recording per race: in a league every race has its own circuit and round, so its own key.
const replayKeyFor = s => s.code + '/' + s.game + '/' + (s.race?.course ?? '') + '/' + (s.race?.track ?? '') + '/' + (s.league?.round ?? '');
function loadRaceReplay(s) {
  const key = replayKeyFor(s);
  if (raceReplayKey === key || raceReplayLoading === key) return;
  if (raceReplayRetry.key === key && Date.now() < raceReplayRetry.at) return;
  // Never play the last race's recording while this one loads.
  if (raceReplayKey !== key) { raceReplayData = undefined; raceReplayKey = undefined; }
  raceReplayLoading = key;
  api('/' + s.code + '/race-replay').then(data => {
    if (raceReplayLoading !== key) return;
    raceReplayData = { data, timeline: replayTimeline(data) };
    raceReplayKey = key;
  }).catch(() => {
    // Try again a little later (up to four times); meanwhile the track shows the final positions.
    const tries = raceReplayRetry.key === key ? raceReplayRetry.tries + 1 : 1;
    raceReplayRetry = { key, tries, at: tries >= 4 ? Infinity : Date.now() + 1000 * tries };
  }).finally(() => { if (raceReplayLoading === key) raceReplayLoading = undefined; });
}
function disposeRace3d() { race3d?.dispose(); race3d = undefined; race3dLoading = undefined; }
let raceAnimationFrame = 0;
let raceSnapshotLocal = 0;
let sound;
let soundEnabled = false;
let raceSound, raceSoundModule;

// Keep the extra module off the launcher and off phone controllers. A resolved
// import may arrive after mute, a disconnect, or a game change: use current state.
function updateRacingSound(before, next) {
  const context = session?.host && soundEnabled && !document.hidden && !reconnecting ? sound : null;
  if (raceSound) return raceSound.update(context, before, next);
  if (!context || next?.mode !== 'quizrace' || !next.race || !['race-countdown', 'race'].includes(next.phase)) return;
  raceSoundModule ??= import('./race-audio.js').then(({ createRaceSound }) => {
    raceSound = createRaceSound();
    updateRacingSound(undefined, state);
  }).catch(() => {}); // The race remains playable if the optional audio cannot load.
}
// The lobby introduction the TV is playing for the game just chosen ({ code, game, mode }); see narrationOutlived.
let lobbyIntro;
let draftKey;
let draft;
let practice;
// Browser storage is a convenience only. With cookies and site data blocked, reading it throws.
const stored = key => { try { return localStorage.getItem(key); } catch { return null; } };
const store = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private mode */ } };
let previewTheme = stored('quiz-club-theme') ?? defaultTheme;
let boardDisplay;
let boardModule;
let renderedPhase;
let renderedBank;
let renderedOffer;
let renderedCardTable;
/** True while the screen shows the holding frame for a game whose view code is still on its way (renderHolding). */
let holdingShown = false;
let lastSoCloseCue;
let lastSoCloseRound;
// The reveal ruler's motion, made the first time a reveal is drawn (its module arrives with So Close's view).
let soCloseRuler;
const rulerMotion = () => soCloseRuler ??= gameViews.module('so-close-ruler')?.createRulerMotion({
  now:() => Date.now() + offset,
  reducedMotion:prefersReducedMotion,
  soundEnabled:() => Boolean(session?.host && soundEnabled && !reconnecting && document.visibilityState === 'visible'),
  onTick:({landing}) => playRulerTick(sound, landing),
  onStep:() => updateSoCloseReveal(),
});
let categoryGroup = 0;
let homeFilter = 'all';
let homePage = 0;
let homeSelected;
// Home carousel (big screens): which game is centred, shelf or tile view, and
// the opt-in voice guide. Preferences are per-device conveniences only.
let carouselIndex = 0;
let lastLobbyMode;
let carouselTimer;
let homeView = stored('jambaloop-home-view') === 'grid' ? 'grid' : 'carousel';
let carouselVoice = false;
const carouselScreen = matchMedia('(min-width: 1000px) and (min-height: 600px)');
let homeTab = 'games';
let tvFocus = false;
let partyReply = '';
// An unsent reply survives a reload (owner, 5 December 2026). The phone keeps its half-typed reply in this tab's
// sessionStorage, keyed by room, round and prompt, and nowhere else: it is never sent until the player sends it.
// It is cleared when sent and whenever the round or prompt is no longer the one it was typed for. Storage can be
// blocked or full: every access is guarded, and without it the reply simply lives in memory as before.
const replyDraftStore = 'jambaloop-reply-draft';
function keepReplyDraft(s, text) {
  const key = session && !session.host ? replyDraftKey(session.code, s) : undefined;
  if (!key) return;
  if (!text) { dropReplyDraft(); return; }
  try { sessionStorage.setItem(replyDraftStore, JSON.stringify({ key, text })); } catch { /* Blocked or full: memory only. */ }
}
function dropReplyDraft() {
  try { sessionStorage.removeItem(replyDraftStore); } catch { /* Nothing was kept. */ }
}
// Called with every room update on a phone: bring back a reply typed before a reload, or drop one that no
// longer belongs to this round and prompt (or has been sent).
function syncReplyDraft(s) {
  if (!session || session.host) return;
  const key = replyDraftKey(session.code, s);
  if (!key || s.party.wrote || s.party.answered) { dropReplyDraft(); return; }
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(replyDraftStore) ?? 'null'); } catch { return; }
  if (!saved) return;
  if (saved.key !== key || typeof saved.text !== 'string') { dropReplyDraft(); return; }
  if (!partyReply) partyReply = saved.text.slice(0, 100);
}
// The running QR scan, if any.
let stopScan;

let playlistDraft;
let playlistEntryId;
let recapRequest = 0;
let reconnecting = false;
let lastPoll = 0;
let ceremonyFrames = [];
// Next on the TV moves its own reveal on; the room does not need to know.
// What the TV plays as each screen of the results opens, and as its name or award is read out.
const ceremonySounds = {intro:[['drumroll',.7]], list:[['card-slide',.7]], podium:[['drumroll',.4]], winner:[['drumroll',.8]], award:[['whoosh',.5]]};
const ceremonyLands = {podium:[['reveal',.8]], winner:[['fanfare',.95],['cheer',.7]], award:[['correct',.7],['cheer',.35]]};
// The screens already announced: a redraw part-way through a screen never plays its sound again.
let ceremonyOpened = '', ceremonyLanded = '';

function setTheme(id) {
  document.body.dataset.theme = themes.some(([theme]) => theme === id) ? id : defaultTheme;
}

function previewStyle(id) {
  previewTheme = id;
  store('quiz-club-theme', id);
  setTheme(id);
}

function renderGraphics(s, previous, animateRoll) {
  const current = app.querySelector('#board-stage, .wheel-frame');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration = () => reduced ? 0 : Math.max(0, (s.motion?.ends ?? 0) - Date.now() - offset);
  if (previous && current) {
    if (animateRoll) {
      const canvas = previous.querySelector('canvas');
      previous.replaceChildren(...current.childNodes, canvas);
      previous.setAttribute('aria-label', current.getAttribute('aria-label'));
      current.replaceWith(previous);
      boardDisplay.update(s, duration());
    } else current.replaceWith(previous);
    return;
  }
  boardDisplay?.dispose();
  boardDisplay = undefined;
  if (current?.id !== 'board-stage') return;
  // The public release draws the board and dice flat: the 3D table slowed the TV down.
  if (flatViewsOnly()) { current.dataset.flat = 'true'; return; }
  if (s.phase === 'rolling' && !reduced) current.dataset.pending = 'true';
  boardModule ??= import('./board.js');
  boardModule.then(({ mountTable }) => {
    if (current.isConnected) boardDisplay = mountTable(current, s, duration(), hit => {
      if (soundEnabled) playTowerImpact(sound, hit);
    });
  }).catch(() => {
    // The HTML board stays playable if this browser cannot initialise WebGL.
    current.dataset.flat = 'true';
  }).finally(() => {
    delete current.dataset.pending;
  });
}


// A big field (more than twelve karts) lists only the top eight live on the TV.
// data-off rather than hidden, so the TV legibility floor still sizes rows that come back into the top eight.
function crowdRow(row,position){const hide=Boolean(row.parentElement?.hasAttribute('data-crowd'))&&position>8;if(row.hasAttribute('data-off')!==hide)row.toggleAttribute('data-off',hide);}

function updateQuizRaceVisuals() {
  raceAnimationFrame = 0;
  if(!session || !state?.race || !['race-countdown','race','finished','race-standings'].includes(state.phase)) return;
  const snapshot=state.race;
  // Action replay on the TV: the recorded race plays back on the same track, sped up, with the finish in slow motion.
  // The camera jumps (rather than glides) to the start of a replay, and back to the finish afterwards.
  const cameraShot=session.host&&replayPlaying(state)?'replay'+state.raceReplay.id:'live';
  if(cameraShot!==raceCameraShot){raceCameraShot=cameraShot;race3d?.snapCamera?.();}
  if(session.host&&replayPlaying(state)){
    const loaded=raceReplayData&&raceReplayKey===replayKeyFor(state)?raceReplayData:undefined;
    const play=Date.now()+offset-state.raceReplay.startedAt;
    if(!loaded){
      loadRaceReplay(state);
      // Until the recording arrives (or if it cannot), the track shows where everyone finished.
      raceTrackView?.update(snapshot.racers,snapshot.length,0,true,snapshot.time);
    }
    if(loaded){
      const {at,slow}=loaded.timeline.at(play);
      const racers=replayRacers(loaded.data,at);
      const reducedReplay=matchMedia('(prefers-reduced-motion: reduce)').matches;
      raceTrackView?.update(racers,loaded.data.length,0,reducedReplay,at);
      const set=(selector,text)=>{const item=app.querySelector(selector);if(item&&item.textContent!==String(text))item.textContent=String(text);};
      set('[data-race-clock]',`${Math.floor(Math.max(0,at-3000)/60000)}:${String(Math.floor(Math.max(0,at-3000)/1000)%60).padStart(2,'0')}`);
      const bar=app.querySelector('[data-replay-progress]');if(bar)bar.style.width=Math.min(100,100*play/loaded.timeline.duration).toFixed(1)+'%';
      const slowBadge=app.querySelector('[data-replay-slow]');if(slowBadge&&slowBadge.hidden===slow)slowBadge.hidden=!slow;
      const rows=new Map(Array.from(app.querySelectorAll('[data-race-rank]'),row=>[row.dataset.raceRank,row]));
      racers.forEach(r=>{const row=rows.get(r.id);if(!row)return;
        const rank=row.querySelector('.race-position');if(rank&&rank.textContent!==String(r.position))rank.textContent=r.position;
        // The rows move into the order of that moment, so the replay does not give the result away.
        if(row.style.order!==String(r.position))row.style.order=r.position;
        crowdRow(row,r.position);
        const percent=Math.min(100,Math.round(100*r.distance/loaded.data.length));
        const text=row.querySelector('.race-rank-percent');if(text)text.textContent=percent+'%';
        const meter=row.querySelector('.race-mini-track i');if(meter)meter.style.width=percent+'%';});
    }
    raceAnimationFrame=requestAnimationFrame(updateQuizRaceVisuals);
    return;
  }
  // The replay has just ended on this screen's clock: show the results even if the server's update is a moment late.
  // Marked as over here exactly as the server's update will mark it, so that update does not render the results a second time.
  if(session.host&&app.querySelector('.race-replay-panel')&&!replayPlaying(state)){
    if(state.raceReplay?.playing)receive({...state,raceReplay:{...state.raceReplay,playing:false},now:Date.now()+offset},session);
    else render(state);
    return;
  }
  // The server gives every kart base speed on the grid, but distance starts
  // advancing only after the countdown. Do not extrapolate before that point.
  const elapsed=snapshot.paused || state.phase !== 'race' || snapshot.time < 3000 ? 0 : Math.min(320,Math.max(0, Date.now()-raceSnapshotLocal));
  const sim=snapshot.time+(snapshot.paused?0:Math.max(0,Date.now()-raceSnapshotLocal));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  raceTrackView?.update(snapshot.racers,snapshot.length,reduced?0:elapsed,reduced,sim);
  const set=(selector,text)=>{const item=app.querySelector(selector);if(item&&item.textContent!==String(text))item.textContent=String(text);};
  set('[data-race-clock]',`${Math.floor(Math.max(0,sim-3000)/60000)}:${String(Math.floor(Math.max(0,sim-3000)/1000)%60).padStart(2,'0')}`);
  set('[data-race-countdown]',Math.max(1,Math.ceil((3000-sim)/1000)));
  const own=snapshot.own;
  if(own){
    const current=snapshot.racers.find(p=>p.id===state.player?.id);
    const ratio=Math.round(100*(own.distance+(reduced?0:(current?.speed??1)*elapsed/1000))/Math.max(1,snapshot.length));
    const progress=app.querySelector('[data-race-progress]');if(progress)progress.style.width=Math.min(100,ratio)+'%';
    set('[data-race-progress-text]',Math.min(100,ratio)+'%');
    set('[data-race-speed-value]',(current?.speed??1).toFixed(2)+'×');
    set('[data-race-position]',own.position+' / '+state.playerCount);
    set('[data-race-speed]',(current?.speed??1)>1.04?'BOOSTING':(current?.speed??1)<.96?'SLOWED':current?.slip?'SLIPSTREAM':'CRUISING');
    if(own.question)set('[data-race-deadline]',own.question.deadline?Math.max(0,Math.ceil((own.question.deadline-sim)/1000))+'s':'No timer');
  }
  // Standings rows exist on the broadcast only; phones spend their frame budget on driving.
  const rows=session.host ? app.querySelectorAll('[data-race-rank]') : [];
  rows.forEach(row=>{const r=snapshot.racers.find(racer=>racer.id===row.dataset.raceRank);if(!r)return;
    const rank=row.querySelector('.race-position');if(rank)rank.textContent=r.position;
    if(row.style.order!==String(r.position))row.style.order=r.position;
    crowdRow(row,r.position);
    const percent=Math.min(100,Math.round(100*r.distance/snapshot.length));
    const text=row.querySelector('.race-rank-percent');if(text)text.textContent=percent+'%';
    const meter=row.querySelector('.race-mini-track i');if(meter)meter.style.width=percent+'%';
    // Shield up, turbo just earned, tucked in a slipstream.
    const status=row.querySelector('.race-rank-status'),badges=(r.shield?' 🛡':'')+(r.turbo?' 🚀':'')+(r.slip?' ≋':'');
    if(status&&status.textContent!==badges)status.textContent=badges;
  });
  const headline=app.querySelector('.race-broadcast-head h1');
  if(headline&&snapshot.finalSprint&&!headline.dataset.sprint){headline.dataset.sprint='1';headline.textContent='Final sprint!';}
  raceAnimationFrame=requestAnimationFrame(updateQuizRaceVisuals);
}

function renderHome() {
  raceSound?.stop();
  stopNarration();
  loadLiveArt();
  boardDisplay?.dispose();
  boardDisplay = undefined;
  raceTrackView?.dispose(); raceTrackView = undefined; disposeRace3d();
  cancelAnimationFrame(raceAnimationFrame); raceAnimationFrame = 0;
  setTheme(previewTheme);
  app.innerHTML = home;
  renderedPhase = undefined;
  renderedBank = undefined;
  renderedCardTable = undefined;
  holdingShown = false;
  tableSelection = undefined;
  lastSoCloseCue = undefined;
  announcement.textContent = '';
  partyReply = '';
  footer.hidden = false;
  const recent = app.querySelector('[data-action="recent-rooms"]');
  if (recent) recent.hidden = recentRooms().length === 0;
  homeFilter = 'all';
  homePage = 0;
  homeSelected = undefined;
  homeTab = 'games';
  showHomeTab('games');
  renderModeCards('all');
  categoryGroup = 0;
  document.querySelector('#category-filters').innerHTML = categoryGroups.map(([name], index) => `
    <button class="topic-filter" type="button" data-action="filter-topics" data-group="${index}" aria-pressed="${index === 0}">${name}</button>`).join('');
  renderCategories();
  phoneBrowsing = false;
  syncPhoneHome();
  const topicCount=app.querySelector('[data-action="home-tab"][data-tab="topics"] span');
  if(topicCount)topicCount.textContent=String(categories.length-1);
  const gameCount=app.querySelector('[data-action="home-tab"][data-tab="games"] span');
  if(gameCount)gameCount.textContent=String(homeLauncherModes().length);
  paintHomeSound();
  if (soundEnabled && soundScreen()) playMusic('lobby'); else restoreSound();
}

function showHomeTab(tab) {
  if (!['games','topics'].includes(tab)) return;
  clearTimeout(carouselTimer);
  stopNarration();
  homeTab = tab;
  app.querySelectorAll('[data-home-panel]').forEach(panel => {
    panel.hidden = panel.dataset.homePanel !== tab;
  });
  document.querySelectorAll('[data-action="home-tab"]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.tab === tab));
  });
  const heading = app.querySelector(tab === 'games' ? '#mode-heading' : '#category-heading');
  if (heading && tab === 'topics') heading.setAttribute('tabindex','-1');
  transitionHome();
}

function transitionHome() {
  screenTransitions.home(app, {tab:homeTab, view:homeSelected ? 'preview' : carouselActive() ? 'carousel' : 'tiles',
    selected:homeSelected, group:homeFilter, page:homePage, categoryGroup, carouselIndex});
}

function homePageSize() {
  // A TV shows two rows of tiles big enough to read from the sofa, then the next page (tv-screen.css).
  if (document.documentElement.classList.contains('tv-screen') && matchMedia('(min-width: 901px) and (min-height: 501px)').matches) return 12;
  // A phone on its side has room for one row (home-arcade.css).
  if (matchMedia('(max-height: 500px)').matches) return 4;
  // Show every game on ordinary desktop screens; small/short displays retain paging.
  if (matchMedia('(min-width: 1100px) and (min-height: 700px)').matches) return homeLauncherModes().length;
  if (matchMedia('(max-width: 760px)').matches) return 4;
  if (matchMedia('(max-width: 900px)').matches) return 6;
  return LAUNCHER_PAGE_SIZE;
}

function carouselActive() {
  return homeView === 'carousel' && carouselScreen.matches && !homeSelected;
}

function renderModeCards(group = homeFilter) {
  stopNarration();
  clearTimeout(carouselTimer);
  const list = app.querySelector('#mode-list');
  if (!list) return;
  homeFilter = group;
  const matches = homeLauncherModes(homeFilter);
  const shell = app.querySelector('[data-home-shell]');
  const carousel = app.querySelector('#game-carousel');
  const toggle = app.querySelector('[data-action="carousel-view"]');
  if (toggle) {
    toggle.hidden = !carouselScreen.matches;
    toggle.textContent = homeView === 'carousel' ? 'Show all tiles' : 'Show the shelf';
  }
  if (carousel && carouselActive()) {
    carouselIndex = wrapIndex(carouselIndex, matches.length);
    carousel.innerHTML = carouselView(matches, carouselIndex, carouselVoice);
    carousel.hidden = false;
    list.hidden = true;
    app.querySelector('#game-preview').hidden = true;
    app.querySelector('#mode-pager').hidden = true;
    shell.dataset.homeView = 'carousel';
    themeHome(shell, matches[carouselIndex][0]);
    const count = app.querySelector('#mode-count');
    if (count) count.textContent = 'Every game, one party · ← → to browse';
    transitionHome();
    return;
  }
  if (carousel) { carousel.hidden = true; carousel.innerHTML = ''; }
  if (shell) { delete shell.dataset.homeView; delete shell.dataset.carouselScheme; shell.removeAttribute('style'); }
  const size = homePageSize();
  const pages = Math.max(1, Math.ceil(matches.length / size));
  homePage = Math.max(0, Math.min(homePage, pages - 1));
  list.innerHTML = matches.slice(homePage * size, (homePage + 1) * size).map(launcherTile).join('');
  const preview = app.querySelector('#game-preview');
  if (homeSelected && matches.some(([id]) => id === homeSelected)) {
    preview.innerHTML = launcherPreview(homeSelected);
    preview.hidden = false;
    list.hidden = true;
  } else {
    homeSelected = undefined;
    preview.innerHTML = '';
    preview.hidden = true;
    list.hidden = false;
  }
  const pager = app.querySelector('#mode-pager');
  pager.hidden = Boolean(homeSelected);
  const previous = pager.querySelector('[data-direction="-1"]');
  const next = pager.querySelector('[data-direction="1"]');
  previous.disabled = homePage === 0;
  next.disabled = homePage >= pages - 1;
  pager.querySelector('#mode-page-output').textContent = `Page ${homePage + 1} of ${pages} · ${matches.length} games`;
  const count = app.querySelector('#mode-count');
  if (count) count.textContent = homeSelected ? 'How to play' : 'Tap a game to see how it works';
  transitionHome();
}

function setupPreview(mode, play = false) {
  return `<div class="setup-look" style="${modeVariables(mode)}">
    ${launcherSetupArtwork(mode)}
    ${explainer(mode, play)}</div>`;
}

function renderCategories() {
  const query = document.querySelector('#topic-search').value.trim().toLocaleLowerCase();
  const [, group] = categoryGroups[categoryGroup];
  const visible = categories.filter(([id, name, description]) =>
    (!group.length || group.includes(id)) && (name + ' ' + description).toLocaleLowerCase().includes(query));
  document.querySelector('#category-empty').hidden = Boolean(visible.length);
  document.querySelector('#category-list').innerHTML = visible.map(([id, name, description, icon, color]) => `
    <button class="card" data-action="party" data-mode="classic" data-category="${id}" style="--accent:${color}">
      <span class="category-icon" style="--icon:url('${assetUrl(`/icons/${icon}.svg`)}')"><i></i></span>
      ${icons('arrow-up-right', 'arrow')}<h3>${name}</h3><p>${description}</p>
    </button>`).join('');
  transitionHome();
}

function rememberPlaylistPace() {
  const pace = content.querySelector('[name="nightPace"]');
  if (pace && playlistDraft) playlistDraft.pace = pace.value;
}

function renderPlaylistEditor(next = state) {
  content.innerHTML = '<div class="actions"><button type="button" class="button outline" data-action="cup-setup">Jambaloop Cups</button></div>' + playlistEditor(playlistDraft.entries, escape, icons, playlistGroupSize(next), {
    pace:playlistDraft.pace, currentMode:next.mode, canAddCurrent:true,
  });
}

document.addEventListener('change', event => {
  if (!event.target.matches('#night-form [name="nightPace"]') || !playlistDraft) return;
  const selected = content.querySelector('[name="queuedMode"]').value;
  rememberPlaylistPace();
  renderPlaylistEditor();
  content.querySelector('[name="queuedMode"]').value = selected;
  content.querySelector('[name="nightPace"]').focus({preventScroll:true});
});

const recapHeading = '<div class="eyebrow">GAME NIGHT</div><h2 id="dialog-title">Game Night recap</h2>';
async function loadNightRecap() {
  const generation = ++recapRequest;
  const current = session;
  const game = state.game;
  const active = () => generation === recapRequest && session === current && state?.game === game && dialog.open && dialog.classList.contains('night-recap-dialog');
  try {
    const result = await api('/' + current.code + '/recap');
    if (!active() || result.game !== game) return;
    const moveFocus = content.contains(document.activeElement);
    content.innerHTML = recapHeading + '<div class="night-recap-grid">' + gameNightRecapView({night:result.night}, {escape}) + '</div>';
    bindNightPoster(content, result.night);
    if (moveFocus) dialog.querySelector('[data-action="close"]').focus({preventScroll:true});
  } catch (error) {
    if (!active()) return;
    content.innerHTML = recapHeading + '<p role="alert">' + escape(error.message) + '</p><div class="actions"><button class="button outline" data-action="night-recap">Try again</button></div>';
  }
}

let siteGuideCleanup;
let siteGuideTrigger;
function releaseSiteGuide() {
  if (!siteGuideCleanup) return;
  siteGuideCleanup();
  siteGuideCleanup = undefined;
  if (!dialog.open && siteGuideTrigger?.isConnected) siteGuideTrigger.focus({preventScroll:true});
  siteGuideTrigger = undefined;
}
// The settings page that is open on this device, if any: its room, its game and what the room had when it opened.
let settingsPage;
const settingsRole = () => session?.host ? 'tv' : 'captain';
let settingUpSent = 0;
/** Tell the room the page is open (or closed), so the TV can say who is choosing. It never holds anything up. */
function sendSettingUp(open, mode, room = state) {
  if (!session || room?.phase !== 'lobby') return;
  settingUpSent = Date.now();
  api('/' + session.code + '/setting-up', { open, mode, game: room.game }).catch(() => {});
}
function startSettingsPage(mode) {
  settingsPage = { session, mode, snapshot: session && state ? settingsSnapshot(state) : undefined };
  sendSettingUp(true, mode);
}
function endSettingsPage() {
  const page = settingsPage;
  settingsPage = undefined;
  if (page?.session && page.session === session && !page.done && (session.host || state?.isCaptain)) sendSettingUp(false, page.mode);
}
// Host a party on a game's own tile: its settings are chosen first, then the room opens for people to join. This
// screen keeps those settings and chooses the game with them (the ordinary /configure) as soon as the party has
// started and the welcome is over. If the captain has browsed to another game by then, their choice wins.
const launchKey = 'jambaloop-launch';
let launchChoice;
function rememberLaunch(choice) {
  launchChoice = choice;
  try { sessionStorage.setItem(launchKey, JSON.stringify(choice)); } catch { /* Kept on this page only. */ }
}
function forgetLaunch() {
  launchChoice = null;
  try { sessionStorage.removeItem(launchKey); } catch { /* Nothing was kept. */ }
}
function finishLaunch(next, current) {
  if (launchChoice === undefined) try { launchChoice = JSON.parse(sessionStorage.getItem(launchKey)); } catch { launchChoice = null; }
  if (!launchChoice || launchChoice.code !== next.code) return;
  if (next.phase !== 'lobby' || !next.picker || next.picker.mode !== launchChoice.mode || next.settingUp?.by === 'captain') return forgetLaunch();
  if (next.gathering || next.welcome) return;
  const { settings } = launchChoice;
  forgetLaunch();
  api('/' + current.code + '/configure', { ...settings, game: next.game, lobbyVersion: next.lobbyVersion }).catch(showGameError);
}
/** Every room update: an open page that can no longer be used closes with a short note. */
function checkSettingsPage(next, current) {
  const mine = next.settingUp?.by === settingsRole() && (current.host || next.isCaptain);
  if (!settingsPage || settingsPage.session !== current) {
    // Reloaded, or closed while offline: the room still thought this screen was choosing.
    if (mine && Date.now() - settingUpSent > 2000) sendSettingUp(false, next.settingUp.mode, next);
    return;
  }
  const form = content.querySelector('#configure-form');
  if (settingsPage.sending || !form) return;
  const note = pageClosedNote(settingsPage, next, { host: current.host });
  if (note) {
    dialog.close();
    showSettingsNote(note);
  } else form.dataset.lobbyVersion = next.lobbyVersion;
}

let dialogAsked = 0;
let dialogOpener;
function openDialog(mode, value, gameMode, quizId, { launch = false, fetched = false } = {}) {
  // Choosing a game, or changing the chosen game's settings, is a full-screen page of its own (settings-page.js).
  const page = mode === 'configure' || launch;
  const asked = ++dialogAsked;
  const layout = page ? onDemand.module('settings-page') : undefined;
  if (page && !layout && !fetched) {
    // Its layout is on its way (usually already fetched by the lobby). Without it, the same form opens plain.
    const room = session;
    const open = () => {
      if (asked !== dialogAsked || room !== session || !launch && !(state?.phase === 'lobby' && (session?.host || state.isCaptain))) return;
      openDialog(mode, value, gameMode, quizId, { launch, fetched: true });
    };
    onDemand.retry('settings-page').then(open, open);
    return;
  }
  releaseSiteGuide();
  if (settingsPage) endSettingsPage();
  dialog.classList.toggle('settings-page', Boolean(layout));
  dialog.classList.toggle('site-guide-dialog', mode === 'help');
  stopNarration();
  practice = undefined;
  dialog.classList.toggle('setup-dialog', ['host', 'configure', 'rematch', 'practice', 'library', 'night', 'night-entry'].includes(mode));
  dialog.classList.toggle('night-recap-dialog', mode === 'night-recap');
  dialog.classList.toggle('relic-guide-dialog', mode === 'relic-field-guide');
  if (['host', 'configure', 'rematch', 'night-entry'].includes(mode)) {
    const queued = mode === 'night-entry';
    const entry = queued ? playlistDraft?.entries.find(item => item.id === value) : undefined;
    if (queued && !entry) return;
    playlistEntryId = queued ? entry.id : undefined;
    // A game picked from the carousel opens on its own usual choices; the game already in the lobby keeps the room's.
    const picking = mode === 'configure' && !quizId && gameMode && gameMode !== state.mode && !isComingSoon(gameMode);
    // The game is already in the lobby: the same page, with a button that says what it does there.
    const changing = mode === 'configure' && !picking && !state.picker;
    const chosen = queued ? settingsForNightEntry(entry, state.theme) : picking ? partySettings(gameMode, state.theme, playlistGroupSize(state)) : undefined;
    const setupState = queued ? {
      boardLength:24, phoneView:'full', difficulty:'standard', scoreInterval:defaultScoreInterval,
      ...chosen, total:chosen.mode === 'potato' ? chosen.potatoRounds ?? 1 : chosen.count,
      playerCount:playlistGroupSize(state), game:playlistDraft.game,
      quizTitle:entry.clearQuiz ? undefined : entry.settings?.customQuiz?.title ?? entry.quizTitle,
      afterHoursNight: false,
    } : picking ? {
      boardLength:24, phoneView:'answers', difficulty:'standard', scoreInterval:defaultScoreInterval,
      ...chosen, total:chosen.mode === 'potato' ? chosen.potatoRounds ?? 1 : chosen.count,
      playerCount:state.playerCount, waitingCount:state.waitingCount, game:state.game, lobbyVersion:state.lobbyVersion,
      picker:state.picker, afterHoursNight:state.afterHoursNight, cup:state.cup,
    // Choosing the same game again keeps its last settings, but After Hours only if it is still on for the night.
    } : mode === 'configure' && state.picker ? { ...state, afterDark:state.afterHoursNight } : state;
    const configured = mode !== 'host';
    const rematch = mode === 'rematch';
    // From the lobby carousel, settings open on the game being browsed.
    const requestedMode = queued ? entry.mode : quizId ? 'classic' : configured ? gameMode ?? setupState.mode : gameMode ?? 'classic';
    if (queued && isComingSoon(requestedMode)) return openDialog('night', 'draft');
    const selectedMode = isComingSoon(requestedMode) ? 'classic' : requestedMode;
    const groupSize = configured ? playlistGroupSize(setupState) : 0;
    const fresh = queuedSettings(selectedMode, setupState?.theme, groupSize);
    const useSavedRules = configured && setupState.mode === selectedMode && !setupState.picker;
    const openingStyle = useSavedRules ? setupState.playStyle : fresh.playStyle;
    const raceSetup = configured && setupState.mode === 'quizrace' ? offeredRaceSettings(setupState) : {};
    const offerSetup = configured && setupState.mode === 'offer' && setupState.offerRules ? setupState.offerRules : DEFAULT_OFFER_RULES;
    const seconds = configured && setupState.mode===selectedMode ? questionTime(setupState.seconds) : defaultCommonAnswerSeconds(selectedMode);
    const scoring = configured && setupState.scoring ? setupState.scoring : defaultScoring(seconds);
    const interval = configured ? setupState.scoreInterval ?? defaultScoreInterval : defaultScoreInterval;
    const intervalLabels = { 0: 'Final scores only', 1: 'Every question', 3: 'Every 3 questions', 5: 'Every 5 questions' };
    const speed = configured && setupState.mode === 'board' ? setupState.boardSpeed : 50;
    const selected = (items, current) => items.map(([id, name]) => `<option value="${escape(id)}" ${id === current ? 'selected' : ''}>${escape(name)}</option>`).join('');
    const library = savedQuizzes();
    const selectedQuiz = quizId ?? (configured && setupState.quizTitle ? 'current' : '');
    const quizChoices = [
      ['', 'Jambaloop question bank'],
      ...(configured && setupState.quizTitle ? [['current', setupState.quizTitle + ' (in this room)']] : []),
      ...library.map(quiz => [quiz.id, quiz.title]),
    ];
    // On a phone the captain's Settings are this game's settings only: Change game is its own button.
    const phoneSettings = (queued || page && !layout) && smallScreen();
    content.innerHTML = `${page ? `<header class="settings-head"><button type="button" class="button outline" data-action="close" data-settings-back><span aria-hidden="true">‹</span> Back</button>
      <i class="mode-thumb" style="${identityVariables(selectedMode)}" aria-hidden="true"></i><div><h2>${escape(modeName(selectedMode))}</h2><p>${changing ? 'Change anything, then save' : 'Choose the settings, then play'}</p></div></header>` : `<div class="eyebrow">GAME SETUP</div><h2>${queued ? escape(modeName(selectedMode)) + ' in your playlist' : rematch ? 'Set up a rematch' : 'Host a game'}</h2>
    <p>${queued ? 'Choose how this queued game will play. Your current game keeps running. Save the playlist when you have finished editing.' : rematch ? 'Everyone stays in the room and starts with a fresh score.' : 'Choose a mode, then share the room code with your group.'}</p>`}
    <form id="${mode}-form" class="${phoneSettings ? 'room-settings' : ''}">
    <fieldset class="mode-options"><legend>Game mode</legend>${openFirst(modes).map(([id, name, description]) => `<label>
      <input name="mode" type="radio" value="${id}" ${id === selectedMode ? 'checked' : ''} ${isComingSoon(id) ? 'disabled' : ''}>
      <span><i class="mode-thumb" style="${identityVariables(id)}" aria-hidden="true"></i><strong>${name}</strong><small>${isComingSoon(id) ? 'Coming Soon · not playable yet' : description}</small></span></label>`).join('')}</fieldset>
    <div class="explainer-slot">${page ? '' : setupPreview(selectedMode, Boolean(gameMode))}</div>
    <div class="quiz-source advanced-setting" id="quiz-source"><label>Question source<select name="quiz">${selected(quizChoices, selectedQuiz)}</select></label>
      ${queued ? '<small>Choose a quiz saved on this device, or keep this entry’s saved quiz.</small>' : '<button type="button" class="button outline small" data-action="library">My quizzes</button>'}</div>
    <label id="difficulty-field">Question mix<select name="difficulty">${selected(difficulties, configured ? setupState.difficulty : 'standard')}</select></label>
    <label id="question-band-field">Question difficulty<select name="questionDifficulty">${selected(questionDifficulties,configured && setupState.mode===selectedMode ? setupState.questionDifficulty??'mixed' : isEstimateShow(selectedMode)?'easy':'mixed')}</select><small data-supply-note aria-live="polite"></small></label>
    <label data-sketch-difficulty hidden>Drawing difficulty<select name="sketchDifficulty">${selected([['mixed','Mixed drawing prompts'],['easy','Easy · objects and places'],['standard','Medium · simple scenes'],['challenge','Hard · detailed scenes']],configured?setupState.sketchDifficulty??'mixed':'mixed')}</select></label>
    <fieldset data-phase-controls hidden><legend>Round timers</legend></fieldset>
    <div class="form-row"><label id="category-field">Topic<select name="category">${selected(categories, queued ? setupState.category ?? 'mixed' : value ?? 'mixed')}</select></label>
    <label><span id="count-label">Questions</span><select name="count" aria-labelledby="count-label"></select></label>
    <label class="answer-timer-toggle">Answer timer<select name="timerEnabled">${selected([['off','Off · no timer'],['on','On']],seconds?'on':'off')}</select></label><label>Time per question<select name="seconds">${selected([...answerDurations, 0].map(value => [value, value ? value + ' seconds' : 'No timer']), seconds)}</select></label></div>
    <p class="big-group-tip" data-group-tip="bluff" role="note" hidden><span>With 8 or more, 5 or 7 rounds give more people a turn as the bluffer</span><button type="button" class="button outline small" data-use-five="count">Use 5 rounds</button></p>
    <input type="hidden" name="format" value="${configured ? setupState.format : 'mixed'}">
    <fieldset class="format-picks" id="format-field"><legend>Question types <small>Tick as many as you like</small></legend>
      <div class="format-picks-grid">${questionTypes.map(([id, name]) => `<label><input type="checkbox" name="questionType" value="${id}" ${formatTypes(configured ? setupState.format : 'mixed').includes(id) ? 'checked' : ''}><span>${name}</span></label>`).join('')}</div>
      <small class="error format-picks-note" id="format-note" aria-live="polite"></small></fieldset>
    <fieldset id="race-setup" class="race-setup"><legend>Symbol Dash</legend><div class="form-row">
      <label>Symbols on the phone<select name="raceDifficulty">${selected(symbolGridChoices,raceSetup.raceDifficulty ?? 'mixed')}</select></label>
      <label>Symbol timer<select name="raceTimerEnabled">${selected([['on','On'],['off','Off · race continues']],raceSetup.raceQuestionSeconds===0?'off':'on')}</select></label>
      <label>Time per symbol<select name="raceQuestionSeconds">${selected(symbolDurations.map(n=>[n,n+' seconds']),raceSetup.raceQuestionSeconds || defaultRaceAnswerSeconds(offeredRaceStyle))}</select></label>
      <label>Race length<select name="raceLength">${selected([['short','Short · ~1 min'],['medium','Medium · ~2 min'],['long','Long · ~3 min']],raceSetup.raceLength ?? 'medium')}</select></label>
      <label>Track theme<select name="raceTrack">${selected([['neon','Neon Circuit'],['desert','Desert Run'],['snow','Snow Circuit'],['jungle','Jungle Trail'],['space','Space Route']],raceSetup.raceTrack ?? 'neon')}</select></label>
      <label>Races<select name="raceLeague">${selected([['off','Single race'],['on','League · 3 races, points for every place']],raceSetup.raceLeague ? 'on' : 'off')}</select></label></div>
      <small>2–30 racers. Each phone names a symbol: tap the match to speed up. The wrong symbol, or running out of time, slows you down. With the timer Off, match or pass at your own pace while the race carries on. Above twelve karts the TV lists the top eight live and everyone at the finish.</small></fieldset>
    <fieldset id="potato-match" hidden><legend>Hot Potato match</legend>
      <label>How to pass<select name="potatoStyle">${selected(potatoStyles, configured && setupState.mode==='potato' ? setupState.potatoStyle??defaultPotatoStyle : defaultPotatoStyle)}</select></label>
      <label>Potatoes per game<select name="potatoRounds">${selected([[1,'One potato'],[3,'Three potatoes'],[5,'Five potatoes']], configured && setupState.mode==='potato' ? setupState.total : 1)}</select></label>
      <p class="big-group-tip" data-group-tip="potato" role="note" hidden><span>With 8 or more, a 5-potato match spreads the catches out</span><button type="button" class="button outline small" data-use-five="potatoRounds">Use 5 potatoes</button></p>
      <label>Potato timer<select name="potatoTimerEnabled">${selected([['on','On'],['off','Off · untimed practice']],configured && setupState.potatoSeconds===0?'off':'on')}</select></label>
      <label>Time per potato<select name="potatoSeconds">${selected([[0,'Off · untimed practice'],...potatoDurations.map(n=>[n,clockWords(n)])], configured && setupState.mode==='potato' ? setupState.potatoSeconds??defaultPotatoSeconds : defaultPotatoSeconds)}</select></label>
    </fieldset>
    <fieldset id="bank-setup" hidden><legend>Bank card game</legend><div class="form-row">
      <label>Winning target<select name="bankTarget">${selected([[20,'20 points'],[30,'30 points'],[40,'40 points']], configured && setupState.mode === 'bank' ? setupState.bankTarget ?? 20 : 20)}</select></label>
      <label>Jokers in the deck<select name="bankJokerCount">${selected([[1,'1 Joker'],[2,'2 Jokers']], configured && setupState.mode === 'bank' ? setupState.bankJokerCount ?? 2 : 2)}</select></label>
    </div><small>2–30 players. Up to 12 play alone; from 13, crews share six seats and take turns to call. A standard 52-card deck plus your chosen Jokers. More Jokers make each run riskier.</small></fieldset>
    <fieldset id="strike-setup" hidden><legend>Pinfall Party</legend><div class="form-row">
      <label>Way to play<select name="strikeMode">${selected(strikeModes.map(entry => [entry.id, entry.name]), useSavedRules && selectedMode === 'strike' ? setupState.strikeMode ?? 'classic' : fresh.strikeMode ?? 'classic')}</select></label>
      <label data-strike-for="classic">Frames<select name="strikeFrames">${selected(strikeFrameOptions.map(frames => [frames, frames + ' frames']), configured && setupState.mode === 'strike' ? setupState.strikeFrames ?? defaultStrikeFrames : defaultStrikeFrames)}</select></label>
      <label data-strike-for="lastpin finalpin">First to<select name="strikeTarget">${selected(strikeTargetOptions.map(count => [count, String(count)]), configured && setupState.mode === 'strike' ? setupState.strikeTarget ?? defaultStrikeTarget : defaultStrikeTarget)}</select></label>
      <label>Teams<select name="strikeTeams">${selected(strikeTeamOptions.map(count => [count, count ? count + ' teams' : 'Everyone for themselves']), configured && setupState.mode === 'strike' ? setupState.strikeTeams ?? 0 : 0)}</select></label>
    </div><small data-strike-help>${escape(strikeModeOf(configured && setupState.mode === 'strike' ? setupState.strikeMode : 'classic').tv)}</small></fieldset>
    <fieldset id="offer-setup" hidden><legend>The Night Broker</legend><div class="form-row">
      <label>Hall size<select name="offerSize">${selected([['full','Full · 20 lockers, 6 offers'],['quick','Quick · 12 lockers, 4 offers']], offerSetup.size)}</select></label>
      <label>Who plays<select name="offerFormat">${selected([['auto','Everyone (teams from 9 players)'],['everyone','Everyone takes a turn (teams above 12)'],['teams','Teams take a turn each'],['draw','Draw some contestants']], offerSetup.format)}</select></label>
      <label>Teams<select name="offerTeams">${selected([[2,'2 teams'],[3,'3 teams'],[4,'4 teams']], offerSetup.teams)}</select></label>
      <label>Contestants drawn<select name="offerDraw">${selected([2,3,4,5,6].map(n => [n, n + ' contestants']), offerSetup.draw)}</select></label>
      <label>Ranking<select name="offerRanking">${selected([['total','Total · result plus tips'],['best','Best result only']], offerSetup.ranking)}</select></label>
      <label>Final swap<select name="offerFinalSwap">${selected([['on','On · keep or swap at the end'],['off','Off']], offerSetup.finalSwap ? 'on' : 'off')}</select></label>
      <label>Spot the Spoiler<select name="offerSpot">${selected([['off','Off'],['on','On · 100-point guess']], offerSetup.spot ? 'on' : 'off')}</select></label>
    </div><small>2–30 players. In teams, one teammate at a time has the lockers and everyone votes on the offers. Everyone else secretly knows one locker and is a Helper or a Spoiler. Fictional points only.</small></fieldset>
    <fieldset id="slam-setup" hidden><legend>Turnbuckle Tussle</legend>${slamFormatFields(configured && setupState.mode === 'slamdeck' ? setupState : undefined)}</fieldset>
    <fieldset id="relic-setup" hidden><legend>Relic Riot</legend><div class="form-row">
      <label>Battle<select name="relicBattle">${selected([['ffa','Free-for-all: last character standing'],['teams','Heroes v Monsters: two sides']], configured && setupState.mode === 'relicriot' ? setupState.relicBattle ?? 'ffa' : 'ffa')}</select></label>
      <label>Fights on the TV<select name="relicFights">${selected([['on','On: characters act out each attack'],['off','Off: seat cards only']], configured && setupState.mode === 'relicriot' && setupState.relicFights === false ? 'off' : 'on')}</select></label>
    </div><small>2–30 players. Up to 12 seats; above 12, crews share a character and take turns to play. Everyone picks one of twelve characters, each with their own deck. Fights are pictures only: they never hold up a turn.</small></fieldset>
    <label id="moreless-style-field" hidden>Scoring<select name="moreLessStyle">${selected([['points','Points'],['elimination','Elimination']],configured && setupState.moreLessStyle || 'points')}</select></label>
    <label id="moreless-difficulty-field" hidden>Question difficulty<select name="moreLessDifficulty">${selected(moreLessDifficulties,configured && setupState.moreLessDifficulty || defaultMoreLessDifficulty)}</select><small>Regular compares close real-world figures. Medium includes maths and conversions too.</small></label>
    <label id="bluff-discussion-field" hidden>Before voting<select name="bluffDiscussion">${selected([['off','Vote straight away'],['on','Discuss the replies first']],configured && setupState.bluffDiscussion ? 'on' : 'off')}</select></label>
    <label id="twist-rules-field" hidden>Rules<select name="classicRules">${selected([['twist','Twist rules (new)'],['classic','Classic rules']],configured && setupState.classicRules ? 'classic' : 'twist')}</select><small data-twist-note aria-live="polite"></small></label>
    <label id="edge-style-field" hidden>Tumble Tray style<select name="edgeStyle">${selected([['counters','Answer, then drop (classic)'],['pot','Pot: drop, then answer']],configured && setupState.mode === 'edge' && setupState.edgeStyle || 'counters')}</select><small data-edge-style-note></small></label>
    <label id="rare-scoring-field" hidden>Rarity reference<select name="rareScoring">${selected([['panel','UK research panel'],['room','People in this room']],configured && setupState.rareScoring || 'panel')}</select></label>
    <label id="score-interval-field" class="advanced-setting">Leaderboard reveal<select name="scoreInterval" aria-label="Leaderboard reveal" aria-describedby="score-interval-help">${selected(scoreIntervals.map(value => [value, intervalLabels[value]]), interval)}</select>
      <small id="score-interval-help">Correct answers are still revealed after each question.</small></label>
    <div class="setup-presets advanced-setting" aria-label="Timing presets"><button type="button" class="button outline small" data-preset="quick">Quick game</button>
      <button type="button" class="button outline small" data-preset="relaxed">No rush</button></div>
    <fieldset class="scoring-fields advanced-setting" id="quiz-scoring"><legend>Quiz scoring</legend>
      <div class="form-row"><label>Points for a correct answer<select name="basePoints">${selected(pointValues.map(value => [value, value + ' points']), scoring.base)}</select></label>
      <label>Max speed bonus<select name="speedPoints">${selected(bonusValues.map(value => [value, value ? '+' + value + ' points' : 'Off']), scoring.bonus)}</select></label>
      <label>Double points<select name="doublePoints">${selected(doubleSchedules, scoring.doubles)}</select></label></div>
      <small>Double points apply to correct answers and their speed bonus. Dice Rally also applies its dice multiplier.</small></fieldset>
    <fieldset class="team-play-setup" id="team-play-setup"><legend>How are you playing?</legend>
      <div class="play-style-options" role="group" aria-label="Play style">
        <label><input type="radio" name="playStyle" value="individual" ${openingStyle === 'individual' ? 'checked' : ''}><span><b>Individual</b><small>Everyone plays for themselves</small></span></label>
        <label><input type="radio" name="playStyle" value="teams" ${openingStyle === 'teams' ? 'checked' : ''}><span><b>Teams</b><small>Balanced groups compete together</small></span></label>
      </div>
      <p id="team-play-help" class="team-play-help" aria-live="polite">Players will be assigned automatically when the game starts.</p>
    </fieldset>
    <label class="switch-row" id="private-field"><input type="checkbox" name="privateQuestions" ${!configured || setupState.privateQuestions || setupState.mode !== 'showdown' ? 'checked' : ''}>
      <span><strong>Private questions</strong><small>Deal a different question to each phone. The TV shows team scores.</small></span></label>
    <label id="team-count-field"><span id="team-count-label">Number of teams</span><select name="teamCount" aria-labelledby="team-count-label">${selected([2, 3, 4, 5, 6, 7, 8].map(n => [n, n + ' teams']), configured ? setupState.teamCount : 2)}</select></label>
    <fieldset class="board-planner" id="board-planner" hidden><legend>Board &amp; timing</legend>
      <div class="form-row"><label>Board spaces<select name="boardLength">${selected(boardLengths.map(length => [length, length + ' spaces']), configured ? setupState.boardLength : 24)}</select></label>
      <label>Expected players<input name="plannedPlayers" type="number" min="1" max="300" value="${configured ? setupState.playerCount || setupState.teamCount : 4}"></label></div>
      <label id="board-speed-field">Max speed bonus<select name="boardSpeed">${selected(boardSpeedValues.map(value => [value, value ? '+' + value + '% of the die roll' : 'Off']), speed)}</select></label>
      <div class="route-preview" aria-hidden="true"></div>
      <p class="board-path-setup-note"><strong>Two paths at the fork:</strong> Power Lane = fewer spaces and ×2 points for the active team on its special tiles; Question Trail = four extra spaces and more turns to earn points.</p>
      <output class="duration-preview" aria-live="polite"></output>
      <small>Estimates use dice odds, question time and time between turns.</small>
    </fieldset>
    <label id="phone-view-field" class="advanced-setting">Phone display<select name="phoneView">${selected([['full', 'Question and answers'], ['answers', 'Answer buttons only · read the question on the TV']], configured ? setupState.phoneView : 'full')}</select></label>
    <label id="theme-field" class="advanced-setting">Visual style<select name="theme">${selected(themes, configured ? setupState.theme : previewTheme)}</select></label>
    <label class="switch-row advanced-setting"><input type="checkbox" name="autoReveal" ${configured && setupState.autoReveal ? 'checked' : ''}><span><strong>Auto-reveal answers</strong><small>Reveal when every eligible player has answered.</small></span></label>
    <label class="switch-row" id="christmas-field"><input type="checkbox" name="includeChristmas" ${configured && setupState.includeChristmas ? 'checked' : ''}><span>Include Christmas questions</span></label>
    ${queued ? `<label class="after-dark-row" id="after-dark-field" hidden><input type="checkbox" name="afterDark" hidden>
      <span>Prompt set</span><select name="nightAfterDark">${selected([['inherit','Follow the Game Night setting'],['family','Family prompts'],['adults','After Hours · adults only (18+)']], entry.settings?.afterDark === undefined ? 'inherit' : entry.settings.afterDark ? 'adults' : 'family')}</select>
      <small>After Hours is for adults only. Following the night setting uses its choice when this game loads.</small></label>` : `<label class="switch-row after-dark-row" id="after-dark-field" hidden><input type="checkbox" name="afterDark" ${configured && (setupState.afterDark || setupState.afterHoursNight) ? 'checked' : ''}>
      <span><strong>After Hours · adults only (18+)</strong><small>Grown-up, darker prompts and cards instead of the family set. Off unless you switch it on. Not for children.</small></span></label>`}
    <p class="settings-note" id="scoring-note" aria-live="polite"></p>
    ${phoneSettings ? '<button type="button" class="button outline small more-settings-toggle" data-more-settings aria-expanded="false">More options</button>' : ''}
    <p class="error" role="alert"></p><button class="button primary" type="submit">${queued ? 'Keep these game settings' : rematch ? 'Set up rematch' : page ? (changing ? 'Save settings' : 'Play with these settings') : 'Create room'} ${icons('arrow-up-right')}</button>${queued ? '<button type="button" class="button outline" data-night-edit="cancel-settings">Back to playlist</button>' : ''}</form>`;
    if (configured && !setupState.cup) content.insertAdjacentHTML('beforeend', '<div class="actions"><button type="button" class="button outline" data-action="cup-setup">Jambaloop Cups</button></div>');
    const form = content.querySelector('form');
    if (configured) {
      form.dataset.game = setupState.game;
      form.dataset.lobbyVersion = setupState.lobbyVersion;
    }
    let explained = selectedMode;
    let boardCapEdited = configured && setupState.mode === 'board';
    let scoringEdited = Boolean(configured && setupState.scoring);
    const updateSupply=createSupplyUpdater(form,configured?setupState:undefined);
    const update = (event) => {
      const game = form.elements.mode.value;
      if (explained !== game) {
        form.querySelector('.explainer-slot').innerHTML = setupPreview(game, true);
        if (event?.target?.name === 'mode') {
          const defaults = queuedSettings(game, setupState?.theme, groupSize);
          const preferred = defaults.playStyle;
          if (game === 'strike' && setupState?.mode !== game) form.elements.strikeMode.value = defaults.strikeMode ?? 'classic';
          form.querySelector('[name="playStyle"][value="' + preferred + '"]').checked = true;
        }
        explained = game;
      }
      const party = partyModes.includes(game);
      const privateField = form.querySelector('#private-field');
      privateField.hidden = game !== 'showdown';
      const privateQuiz = game === 'showdown' && form.elements.privateQuestions.checked;
      form.elements.privateQuestions.disabled = game !== 'showdown';
      const board = game === 'board';
      const race = game === 'quizrace';
      const soClose = isEstimateShow(game);
      const grid = game === 'gridgambit';
      const bank = game === 'bank';
      const strike = game === 'strike';
      const cardTable = cardTableModes.includes(game);
      form.querySelector('#bank-setup').hidden = !bank;
      form.querySelector('#bank-setup').disabled = !bank;
      form.querySelector('#strike-setup').hidden = !strike;
      form.querySelector('#strike-setup').disabled = !strike;
      if (strike) {
        const strikeMode = form.elements.strikeMode.value;
        for (const field of form.querySelectorAll('[data-strike-for]')) field.hidden = !field.dataset.strikeFor.split(' ').includes(strikeMode);
        form.querySelector('[data-strike-help]').textContent = strikeModeOf(strikeMode).tv + (Number(form.elements.strikeTeams.value) ? ' Teams are picked automatically.' : '');
      }
      const offer = game === 'offer';
      form.querySelector('#offer-setup').hidden = !offer;
      form.querySelector('#offer-setup').disabled = !offer;
      if (offer) {
        form.elements.offerTeams.closest('label').hidden = form.elements.offerFormat.value !== 'teams' && form.elements.offerFormat.value !== 'auto';
        form.elements.offerDraw.closest('label').hidden = form.elements.offerFormat.value !== 'draw';
        form.elements.seconds.value = '0'; form.elements.difficulty.value = 'standard';
      }
      form.querySelector('#relic-setup').hidden = game !== 'relicriot';
      form.querySelector('#relic-setup').disabled = game !== 'relicriot';
      form.querySelector('#slam-setup').hidden = game !== 'slamdeck';
      form.querySelector('#slam-setup').disabled = game !== 'slamdeck';
      if (game === 'slamdeck') { form.elements.seconds.value = '0'; form.elements.difficulty.value = 'standard'; }
      if (game === 'slamdeck') {
        // Main Event (stage 2): its own settings replace the Classic match and bell.
        const format = form.elements.slamFormat?.value === 'main-event' ? 'main-event' : 'classic';
        for (const field of form.querySelectorAll('[data-slam-for]')) field.hidden = field.dataset.slamFor !== format;
        if (format === 'main-event') updateMainEventFields(form.elements);
      }
      if (bank || strike || cardTable) { form.elements.seconds.value = '0'; form.elements.difficulty.value = 'standard'; }
      if(soClose){form.elements.difficulty.value='standard';}
      form.querySelector('#race-setup').hidden = !race;
      form.querySelector('#race-setup').disabled = !race;
      if(race){form.elements.seconds.value='0';form.elements.difficulty.value='standard';}
      // The ticked types become one canonical format; at least one stays ticked.
      const typeBoxes = [...form.querySelectorAll('[name="questionType"]')];
      let ticked = typeBoxes.filter(box => box.checked).map(box => box.value);
      let formatNote = '';
      if (!ticked.length) {
        const last = event?.target?.name === 'questionType' ? event.target : typeBoxes[0];
        last.checked = true;
        ticked = [last.value];
        formatNote = 'Keep at least one question type ticked.';
      }
      form.querySelector('#format-note').textContent = formatNote;
      form.elements.format.value = soClose ? 'estimate' : race || grid || bank || strike || offer || cardTable || game === 'slamdeck' ? 'choice' : formatId(ticked);
      if (event?.target?.name === 'mode') form.elements.seconds.value = String(defaultCommonAnswerSeconds(game));
      if(event?.target===form.elements.timerEnabled)form.elements.seconds.value=form.elements.timerEnabled.value==='off'?'0':String(Number(form.elements.seconds.value)||STANDARD_QUESTION_SECONDS);
      const timed = form.elements.seconds.value !== '0';
      const scoreFields = form.querySelector('#quiz-scoring');
      scoreFields.hidden = !canSetScore(game);
      scoreFields.disabled = scoreFields.hidden;
      form.elements.speedPoints.closest('label').hidden = !timed;
      form.querySelector('#board-speed-field').hidden = !timed;
      if ([form.elements.basePoints, form.elements.speedPoints].includes(event?.target)) scoringEdited = true;
      if (!scoringEdited) {
        const points = defaultScoring(timed);
        form.elements.basePoints.value = points.base;
        form.elements.speedPoints.value = points.bonus;
      }
      const categoryField = form.querySelector('#category-field');
      const supportsCustom = fixedQuestionModes.includes(game) && !privateQuiz && !soClose;
      const trolley = game === 'tracks';
      const matching = game === 'samepage';
      const spotlight = game === 'spotlight';
      const brain = game === 'brain';
      const topAnswers = game === 'topanswers';
      const rare = game === 'rare';
      const moreLess = game === 'moreless';
      form.querySelector('#potato-match').hidden = game !== 'potato';
      form.querySelector('#moreless-style-field').hidden = !moreLess;
      form.querySelector('#moreless-difficulty-field').hidden = !moreLess;
      form.elements.moreLessDifficulty.disabled = !moreLess;
      form.querySelector('#rare-scoring-field').hidden=!rare;
      form.querySelector('#edge-style-field').hidden = game !== 'edge';
      form.elements.edgeStyle.disabled = game !== 'edge';
      form.querySelector('[data-edge-style-note]').textContent = form.elements.edgeStyle.value === 'pot'
        ? 'Each turn, one player drops 3 counters. Whatever falls goes in their pot; then only they answer. Right banks the pot; wrong puts it back on the tray for the next player. Questions sets about how many turns, rounded up so everyone gets the same number.'
        : 'Everyone answers each question; right answers win counters to drop.';
      form.querySelector('#bluff-discussion-field').hidden=game!=='bluff';
      // Spin the Wheel and Dice Rally: their twist by default, or the earlier classic rules.
      const twistGame = twistModes.includes(game);
      form.querySelector('#twist-rules-field').hidden = !twistGame;
      form.elements.classicRules.disabled = !twistGame;
      if (twistGame) {
        const [twistOption, classicOption] = form.elements.classicRules.options;
        twistOption.textContent = game === 'wheel' ? 'Twist wheel · Double, Steal, Danger' : 'Bank or ride · choose before each roll';
        classicOption.textContent = game === 'wheel' ? 'Classic · the wheel picks the topic only' : 'Classic · the roll multiplies everyone';
        form.querySelector('[data-twist-note]').textContent = form.elements.classicRules.value === 'classic' ? classicSentence[game] : twistSentence[game];
      }
      const creativeRounds = ['cards', 'punchline', 'bluff', 'sketch'].includes(game);
      const allowsTeams = teamPlayModes.includes(game);
      const teamOption = form.querySelector('input[name="playStyle"][value="teams"]');
      const soloOption = form.querySelector('input[name="playStyle"][value="individual"]');
      soloOption.disabled = trolley;
      teamOption.disabled = !allowsTeams;
      if (trolley) {
        teamOption.checked = true;
        form.elements.teamCount.value = '2';
      }
      for (const option of form.elements.teamCount.options) {
        option.disabled = (trolley && option.value !== '2') || Number(option.value) > maximumTeams(game);
        option.hidden = Number(option.value) > maximumTeams(game);
      }
      if (Number(form.elements.teamCount.value) > maximumTeams(game)) form.elements.teamCount.value = String(maximumTeams(game));
      if (!allowsTeams && teamOption.checked) {
        form.querySelector('input[name="playStyle"][value="individual"]').checked = true;
      }
      const style = form.querySelector('input[name="playStyle"]:checked').value;
      form.querySelector('#team-play-setup').hidden = grid || bank || strike || offer || cardTable || game === 'slamdeck';
      form.querySelector('#team-play-setup').classList.toggle('no-choice', !allowsTeams || trolley);
      form.querySelector('#team-count-field').hidden = style !== 'teams';
      form.querySelector('#team-count-label').textContent = trolley ? 'Exactly two teams' : 'Number of teams';
      const help = form.querySelector('#team-play-help');
      help.textContent = trolley ? 'One player becomes the Trolley Driver each round. Everyone else is reshuffled into two teams and votes for one of three cards per phase.'
        : matching ? 'Everyone writes a secret answer individually. Matching answers score points; there are no teams or predetermined correct answers.'
        : game === 'sketch' ? 'Players take turns as the artist: one draws on their phone, live on the TV, and everyone else guesses. This mode scores individually.'
        : game === 'catchup' ? 'The room splits into two sides automatically when the game starts.'
        : game === 'dontlook' ? 'With 4 or more players the room splits into two teams automatically; 2 or 3 play as one group.'
        : game === 'bloodmoon' ? 'Secret roles decide the sides: the village against the vampires. Nobody chooses a team.'
        : game === 'edge' ? (style === 'teams' ? 'Choose 2–4 teams; suited to 9 or more players, and needed above 12 (up to 30). Half a team right earns a counter, the whole team right earns two, and team members take turns to drop.' : 'Every player drops for themselves, up to 12 players. With 9 or more, Teams keeps the drops moving; Teams take up to 30.')
        : !allowsTeams ? 'Everyone plays for themselves in this game.'
        : style === 'teams' ? 'Choose 2–' + maximumTeams(game) + ' teams. Everyone who joins is assigned evenly when play starts; team scores use the average member score so a larger team has no advantage.'
        : board ? 'Every person races their own board piece, up to eight racers.'
        : race ? 'Each person races independently for first place.' : 'Every player competes individually.';
      for (const option of form.elements.teamCount.options) option.textContent = option.value + ' teams';
      form.querySelector('#board-planner').hidden = !board;
      if (board && event?.target === form.elements.count) boardCapEdited = true;
      form.querySelector('#quiz-source').hidden = !supportsCustom;
      form.elements.quiz.disabled = !supportsCustom;
      const custom = supportsCustom && Boolean(form.elements.quiz.value);
      form.elements.difficulty.disabled = !supportsCustom || custom || race;
      form.querySelector('#difficulty-field').hidden = form.elements.difficulty.disabled;
      const curated = !form.elements.difficulty.disabled && form.elements.difficulty.value !== 'standard';
      // Tumble Tray asks questions from one topic, or Mixed Bag, like a quiz.
      categoryField.hidden = (!supportsCustom && !soClose && game !== 'edge') || custom || curated;
      const formatField = form.querySelector('#format-field');
      formatField.hidden = custom || party || privateQuiz || curated || race || soClose;
      formatField.disabled = formatField.hidden;
      form.elements.count.closest('label').hidden = custom || (party && !matching && !spotlight && !brain && !topAnswers && !rare && !moreLess && !creativeRounds && game !== 'edge') || race;
      form.elements.seconds.closest('label').hidden = party || race;
      form.elements.autoReveal.closest('label').hidden = party || race;
      form.elements.phoneView.closest('label').hidden = party || privateQuiz || race;
      form.querySelector('.setup-presets').hidden = party || race || soClose;
      const scoreInterval = form.elements.scoreInterval;
      scoreInterval.disabled = !supportsScoreCheckpoints(game);
      scoreInterval.closest('label').hidden = scoreInterval.disabled;
      const christmasField = form.querySelector('#christmas-field');
      christmasField.hidden = race || (party && game !== 'potato') || (game === 'potato' && form.elements.potatoStyle.value === 'symbols') || custom || curated || (!categoryField.hidden && form.elements.category.value !== 'mixed');
      form.elements.includeChristmas.disabled = christmasField.hidden;
      const afterDarkField = form.querySelector('#after-dark-field');
      afterDarkField.hidden = !afterHoursModes.includes(game);
      form.elements.afterDark.disabled = afterDarkField.hidden;
      form.querySelector('#count-label').textContent = board ? 'Maximum turns' : moreLess ? 'Rounds' : rare ? 'Rarity rounds' : topAnswers ? 'Room poll rounds' : brain ? 'Ladder height' : spotlight ? 'Turns per contestant' : trolley || matching || creativeRounds ? 'Rounds' : 'Questions';
      const counts = questionCounts(game, privateQuiz || curated ? 'choice' : form.elements.format.value, privateQuiz || curated ? 'mixed' : form.elements.category.value);
      const previous = Number(form.elements.count.value) || (configured ? setupState.total : 0);
      const spaces = Number(form.elements.boardLength.value);
      const pieces = style === 'individual' ? Math.min(BOARD_PIECES,Math.max(1,Number(form.elements.plannedPlayers.value)||1)) : Number(form.elements.teamCount.value);
      const players = Math.min(300, Math.max(1, Number(form.elements.plannedPlayers.value) || pieces));
      const preferred = board && !boardCapEdited ? suggestedTurnCap(spaces, Math.min(pieces, players)) : previous;
      form.elements.count.innerHTML = selected(counts.map(count => [count, brain ? count + ' levels' : spotlight ? count + ' ' + (count === 1 ? 'turn' : 'turns') + ' each' : count]), counts.includes(preferred) ? preferred : spotlight ? counts[0] : counts[1] ?? counts[0]);
      if (board) {
        const plan = boardDuration({ spaces, pieces, players, cap: Number(form.elements.count.value),
          seconds: Number(form.elements.seconds.value), autoReveal: form.elements.autoReveal.checked });
        form.querySelector('.duration-preview').textContent = 'About ' + durationLabel(plan) + ' · ' + plan.teams
          + (plan.teams === 1 ? ' piece' : ' pieces') + ' · ' + (plan.low === plan.high ? plan.low : plan.low + '–' + plan.high) + ' turns';
        form.querySelector('.route-preview').innerHTML = boardRoute(spaces, form.elements.includeChristmas.checked).slice(1).map(tile => {
          const color = categories.find(([id]) => id === tile.category)[4];
          return `<span style="--tile:${color}" title="${escape(tile.label)}">${tile.index}</span>`;
        }).join('');
      }
      updatePlayControls(form,game,configured?setupState:undefined,event);
      // Tumble Tray: Pot mode has its own question timer instead of the everyone-answers timer.
      if (game === 'edge') for (const [id, shown] of [['answer', form.elements.edgeStyle.value !== 'pot'], ['pot', form.elements.edgeStyle.value === 'pot']]) {
        const row = form.querySelector(`[data-phase-field="${id}"]`);
        if (row) { row.hidden = !shown; row.style.display = shown ? '' : 'none'; }
      }
      // Big groups (owner, 6 December 2026): with 8 or more seated, suggest a longer Spot the Bluff or Hot Potato
      // match. Only a suggestion: nothing changes until the host or captain taps it, and it goes once the setting is 5+.
      const seated = configured ? Number(setupState.playerCount) || 0 : 0;
      for (const [tipGame, field] of [['bluff', 'count'], ['potato', 'potatoRounds']]) {
        form.querySelector(`[data-group-tip="${tipGame}"]`).hidden = !(seated >= 8 && game === tipGame && Number(form.elements[field].value) < 5);
      }
      const format = form.elements.format.value;
      const scoringNote = format === 'estimate' ? 'Closest guesses receive equal base points.'
        : form.elements.seconds.value === '0' ? 'No speed bonus.'
        : formatTypes(format).includes('estimate') ? 'Timed correct answers can earn a speed bonus. Closest guesses receive equal base points.'
        : 'Faster correct answers earn more.';
      form.querySelector('#scoring-note').textContent = game === 'slamdeck'
        ? 'Pick a rival and a move. Your move’s hidden attack must beat their matching defence. A basic hit takes one life. Land three basic hits to charge a Signature (two lives) or a Finisher (three). At zero lives the TV counts the pin. From nine players, groups share wrestlers and vote on moves.'
        : cardTable
        ? game === 'relicriot' ? '2–30 players (crews share a seat above 12). Pick one of twelve heroes and monsters, each with their own deck. Hit, shield, heal and go again, up to three cards a turn. Play everyone for themselves or Heroes v Monsters. No quiz questions or turn timer; a rising storm keeps long battles moving.' : '2–8 players, seven cards each. Match colours, numbers or symbols. Draw one, with the option to play that card immediately. No stacking or reaction penalties; the first empty hand wins.'
        : strike
        ? (form.elements.strikeMode.value === 'classic' ? 'Everyone bowls from the same start spot each ball. Stop the swinging arrow, then stop the power bar in the glowing zone. A strike scores 10 plus your next two balls; a spare scores 10 plus your next ball.' : strikeModeOf(form.elements.strikeMode.value).tv)
        : offer
        ? 'Keep one sealed locker, open the rest in rounds and weigh the Broker’s offers. Helpers earn 10% of the result; Spoilers earn 10% of what the contestant misses below their best offer. Fictional points only.'
        : bank
        ? `The starter earns zero. Each correct Higher or Lower prediction earns 1 point. Bank the run after a correct prediction, up to ${Number(form.elements.bankTarget.value) - 5} combined points. Above that, keep playing to ${form.elements.bankTarget.value}. A wrong guess or pair loses the run; a Joker wipes the run and bank.`
        : grid
        ? 'Six random topics, six levels and 36 squares. Take turns choosing a question. Earn 100–600 points for a correct answer or zero for a miss. Play continues until the board is clear.'
        : soClose ? estimateRoundStake(game) : race ? 'Match symbols to speed up. The wrong symbol slows you down. First across the line wins.' : party ? (moreLess ? 'Check whether the question asks for more or less. Choose privately. Each correct choice earns 100 points in points play. In elimination a wrong or missed answer knocks you out. If everyone remaining misses together, they stay in for the next scheduled question. At the chosen round limit, any remaining players share the win.' : game==='debate' ? 'Everyone speaks twice, or once each in a group of more than 12. Each speaker uses the chosen speech timer, or the TV host ends an untimed speech. Audience votes are private. Win by the vote margin.' : rare && form.elements.rareScoring.value==='panel' ? 'Name an answer fewer UK study participants mentioned. A matching answer costs each player five points. Unlisted valid entries earn 20 base points.' : rare ? 'Everyone secretly enters a valid answer that the other players might not think of. A verified unique answer earns 200 points, a pair earns 100 each, three or more matches earn 50 each. Unrecognised answers need the TV host to review them before reveal. Choose 3, 5 or 7 rounds.' : topAnswers ? 'Everyone privately votes for their genuine favourite among four options. Then secretly predicts the room’s most popular answer. The TV reveals real room vote counts (never invented surveys). Score 20 per vote for your prediction, plus 100 when you predict a top-ranked option. Choose 3, 5 or 7 rounds.' : brain ? 'Climb 5, 7 or 10 original reasoning puzzles. Start with 2 lives; a missed or wrong answer costs 1 life. Each higher level earns more points, and eliminated players can watch the remaining climb.' : spotlight ? 'Everyone takes a contestant turn. A randomly selected expert suggests an answer first. Contestants earn 100 points for a correct answer; experts earn 40 for a correct suggestion. Choose one, two or three turns each, for up to thirty players; everyone else plays along privately. With more than twenty, one turn each keeps it to about twenty minutes.' : matching ? 'Write a short answer privately. Each other player who matches it earns you 100 points. Choose 3, 5 or 7 rounds.' : trolley ? 'Each round: two teams choose one of three cards in each phase (defend, sabotage, reinforce). The Trolley Driver pulls the lever. One round per player.' : game === 'bluff' ? 'Play 3, 5 or 7 rounds. One player per round never sees the secret prompt, and the bluff role rotates. A correct vote earns +100 points. The bluffer earns 50 per voter fooled (up to 150) and 100 more for escaping. The bluffer votes too, but that vote is not counted. A tie for most votes lets the bluffer escape.' : game === 'potato' && form.elements.potatoStyle.value === 'symbols' ? 'The holder’s phone names a symbol above a grid of symbols. Tap the match to pass the potato. A wrong tap freezes the grid for a moment. The grid grows from 6 symbols to 12 as the potato is passed. ' + (form.elements.potatoSeconds.value==='0'?'Untimed practice: the host or captain ends each potato, with no winner or stars.':'Every expired timer adds one catch to the holder. Fewest catches wins, including ties.') : game === 'potato' ? (form.elements.potatoSeconds.value==='0'?'Untimed practice: answer correctly to pass the potato. The host or captain ends each potato. No caught penalty, winner or Game Night stars.':'Only the holder gets a question. Answer correctly to pass it. Every expired timer adds one catch to the holder. Fewest catches wins, including ties. Only players here when the first potato starts take part.') : game === 'sketch' ? 'Choose 3, 5 or 7 rounds. The artist draws a secret prompt on their phone, live on the TV. Everyone else has five guesses. The first correct guess earns 150 points, then 100, then 75; the artist earns 50 when somebody gets it.' : game === 'bloodmoon' ? '5–30 players. Secret roles: one vampire for 5–7 players, then one more for every five seats (two for 8–12, three for 13–17, up to six for 28–30), plus one Oracle and one Warden. Vampires bite by night; by day the village votes to banish. Banish every vampire for a village win.' : game === 'catchup' ? 'Two sides, picked automatically. One side answers as many questions as it can in the leg time; the other side gets the same time and fresh questions to beat it, then they swap. A wrong answer freezes your side for a moment.' : game === 'shade' ? 'One clue-giver a round, up to 8 rounds. Three one-word clues, three guesses. The exact square scores 3, one away 2, two away 1. The clue-giver scores a point for every guess on or beside the target, up to 9 a round.' : game === 'dontlook' ? 'Two teams with 4 or more players; 2 or 3 play as one group. The guesser turns away from the TV while the team describes the word and taps Correct or Pass. Three rounds: speaking only, actions only, then anything goes.' : creativeRounds ? 'Choose 3, 5 or 7 rounds. Players select cards or write punchlines privately, then vote on the funniest entry each round. The same room and cumulative scores continue throughout.' : 'Players use their phones to enter or vote.')
        : privateQuiz ? 'Each player gets a unique multiple-choice or True or False question in each round.'
        : custom ? 'Uses every question in the saved quiz in its authored order.'
        : curated ? 'A curated mixed-topic pack with multiple-choice questions.' : board
        ? 'Choose Power Lane for double points on its special tiles, or Question Trail for four extra question spaces. The die sets movement and question level.'
        : game === 'wheel' ? 'The wheel picks a different category until it has used them all' + (form.elements.classicRules.value === 'classic' ? '. ' : ', and a twist for each question. ') + scoringNote
        : game === 'dice' ? (form.elements.classicRules.value === 'classic' ? 'Two dice set the points multiplier for each question. ' : 'Each player banks ×1 or rides the dice before every roll. ') + scoringNote
        : game === 'knockout' ? 'Wrong or missed answers cost a life. Six rounds of five questions that get harder; it runs until one player is left, with a closest-number decider after question 30.'
        : game === 'showdown' && style === 'teams' ? 'Highest average per player wins one round point. A tie earns none.' : scoringNote;
      updateSupply();
    };
    form.addEventListener('click', event => {
      const useFive = event.target.closest('[data-use-five]');
      if (useFive) {
        const field = form.elements[useFive.dataset.useFive];
        field.value = '5';
        update();
        field.focus({preventScroll:true});
        return;
      }
      const more = event.target.closest('[data-more-settings]');
      if (more) {
        const open = form.classList.toggle('show-more');
        more.setAttribute('aria-expanded', String(open));
        more.textContent = open ? 'Fewer options' : 'More options';
        return;
      }
      const preset = event.target.closest('[data-preset]');
      if (!preset) return;
      const quick = preset.dataset.preset === 'quick';
      form.elements.seconds.value = quick ? String(STANDARD_QUESTION_SECONDS) : '0';
      if (quick) { form.elements.count.selectedIndex = 0; boardCapEdited = true; }
      update();
    });
    form.addEventListener('change', update);
    form.elements.plannedPlayers.addEventListener('input', update);
    update();
    if (page) {
      layout?.dressSettingsPage(form, { extra: content.querySelector(':scope > .actions') });
      if (launch) form.dataset.launch = selectedMode;
      startSettingsPage(selectedMode);
    }
  } else if (mode === 'cup-setup') {
    content.innerHTML = cupSetup(escape, state.connected ?? 0);
  } else if (mode === 'cup-leave') {
    content.innerHTML = '<h2>Leave this Cup?</h2><p>The Cup will end without a trophy. Your ordinary Game Night results stay saved.</p><button class="button outline" data-action="cup-leave">End Cup</button>';
  } else if (mode === 'night') {
    if (value !== 'draft') playlistDraft = {
      entries: cloneNightEntries(state.night.entries?.length ? state.night.entries : state.night.queue),
      pace: state.night.pace ?? 'game', version: state.night.version, game: state.game,
    };
    playlistEntryId = undefined;
    renderPlaylistEditor();
  } else if (mode === 'night-recap') {
    content.innerHTML = recapHeading + '<p role="status">Loading your Game Night recap…</p>';
    loadNightRecap();
  } else if (mode === 'library') {
    // The same heading the editor draws, so the dialog keeps its title while the editor is on its way.
    content.innerHTML = '<div id="quiz-library"><div class="eyebrow">CUSTOM QUIZZES</div><h2>My quizzes</h2><p role="status">Opening your quiz library…</p></div>';
    const library = content.firstElementChild;
    // The editor is fetched the first time the library opens; a dialog closed or changed meanwhile is left alone.
    onDemand.retry('quiz-library').then(() => {
      if (!library.isConnected) return;
      library.replaceChildren();
      onDemand.module('quiz-editor')?.openLibrary(library, escape, id => {
        openDialog(state?.phase === 'lobby' && session ? 'configure' : state?.phase === 'finished' && session ? 'rematch' : 'host', 'mixed', undefined, id);
      });
    }, () => {
      if (library.isConnected) library.querySelector('[role="status"]').outerHTML = '<p role="alert">The quiz library didn’t load. Check the connection, then open it again.</p>';
    });
  } else if (mode === 'practice') {
    // Only practice that fits this game: its own walk-through, or the answer types this room really asks.
    const plan = practicePlan(session ? state : undefined);
    if (!value && plan?.demo) showDemo(state.mode, 0);
    else if (plan?.types.length) showPractice(plan.types.includes(value) ? value : plan.types[0], plan.types);
    else content.innerHTML = '<div class="eyebrow">PRACTICE</div><h2>Nothing to practise</h2><p>This game has no practice round. Watch the TV: it shows how to play.</p>';
  } else if (mode === 'themes') {
    content.innerHTML = `<div class="eyebrow">VISUAL STYLE</div><h2>Set the mood</h2><div class="theme-options">
      ${themes.map(([id, name, color, panel]) => `<button class="button outline" data-action="theme" data-theme="${id}" aria-pressed="${previewTheme === id}">
      <span style="--swatch:${color};--swatch-bg:${panel}"></span>${name}</button>`).join('')}</div>`;
  } else if (mode === 'recent-rooms') {
    const rooms = recentRooms().slice(0, 6);
    if (!rooms.length) return openDialog('join');
    content.innerHTML = `<div class="eyebrow">PLAYER CONTROLLER</div><h2>Resume a room</h2>
      <div class="recent-rooms">${rooms.map(room => `<button class="recent-room" data-action="resume-room" data-code="${room.code}">
        <span class="recent-room-icon">${icons('rotate-ccw')}</span><span><strong>${escape(room.name ? 'Play as ' + room.name : 'Room ' + room.code)}</strong>
        <small>${escape(modeName(room.mode) || 'Quiz Club')} · ${room.name ? 'Room ' + room.code : 'Saved on this browser'}</small></span>
        ${icons('chevron-right', 'recent-arrow')}</button>`).join('')}</div>
      <button class="button outline" data-action="join">Join another room</button>`;
  } else if (mode === 'join') {
    const roomCode = parseRoomCode(String(value ?? ''));
    content.innerHTML = `<div class="join-intro">
      <div class="eyebrow">YOUR PHONE IS THE CONTROLLER</div>
      <h2>Join game night<span class="brand-dot">.</span></h2>
      <p>Ask the host for their six-digit room code, or scan their QR code to join directly.</p>
    </div>
    <div class="join-card" aria-hidden="true">
      <span class="join-card-avatar" data-join-avatar>?</span>
      <span class="join-card-copy"><small>PLAYER</small><strong data-join-name>Your name here</strong><small data-join-room>${roomCode ? 'Room ' + escape(roomCode) : 'Room ——————'}</small></span>
      <span class="join-card-stamp">${roomCode ? 'TICKET READY' : 'NEW PLAYER'}</span>
    </div>
    ${canScan() && !roomCode ? `<div class="join-scan"><button type="button" class="button primary join-scan-button" data-action="scan-start">${icons('camera')} Scan the QR code on the TV</button>
      <div class="qr-scanner" data-scanner hidden><video data-scan-video playsinline muted aria-label="Camera view for scanning the room’s QR code"></video>
        <p role="status" data-scan-status>Point your camera at the QR code on the TV.</p>
        <button type="button" class="button outline small" data-action="scan-stop">Cancel and type the code</button></div>
      <p class="join-scan-or" aria-hidden="true">or type it in</p></div>` : ''}
    <form id="join-form" autocomplete="on">
      <label class="join-room-field" for="join-room-code">Room code
        <input id="join-room-code" name="code" value="${escape(roomCode)}" placeholder="123456"
          inputmode="numeric" autocomplete="off" enterkeyhint="next" pattern="[0-9]{6}" maxlength="6"
          aria-describedby="join-room-hint" required>
      </label>
      <small class="join-field-hint" id="join-room-hint">You can also paste a room invitation link here.</small>
      <label for="join-player-name">Your player name
        <input id="join-player-name" name="name" placeholder="What should we call you?" autocomplete="nickname"
          maxlength="24" enterkeyhint="go" required>
      </label>
      ${mascotPicker()}
      <p class="error" role="alert"></p>
      <button class="button primary join-room-submit" type="submit">Join the room ${icons('arrow-up-right')}</button>
      <p class="join-privacy"><a href="/privacy">Privacy details</a></p>
    </form>
    ${recentRooms().length ? '<button class="text-button join-resume-link" data-action="recent-rooms">Resume a recent room</button>' : ''}`;
  } else if (mode === 'bigscreen') {
    // A phone or small tablet tried to host: say what the game is built for, then let them choose.
    content.innerHTML = `<div class="eyebrow">BEST ON A BIG SCREEN</div><h2>Jambaloop is made for a TV</h2>
    <p>Everyone watches one big screen together and plays on their own phone. Hosting on this phone would make it the main screen, which is hard for a group to see.</p>
    <ol class="bigscreen-steps">
      <li><strong>Open this site on a laptop</strong> plugged into your TV with an HDMI cable, or in your smart TV’s web browser.</li>
      <li><strong>Tap Host a party there.</strong> The TV shows a room code and a QR code.</li>
      <li><strong>Everyone joins on their phone.</strong> This phone becomes your controller.</li>
    </ol>
    <div class="actions bigscreen-actions">
      <button class="button primary" data-action="join">Join a game on this phone</button>
      <button class="button outline" data-action="party" data-anyway="1" data-screen="tv"${gameMode ? ` data-mode="${escape(gameMode)}"` : ''}>This screen is our TV: host here</button>
      <button class="button outline" data-action="party" data-anyway="1"${gameMode ? ` data-mode="${escape(gameMode)}"` : ''}>Host on this phone anyway</button>
    </div>`;
  } else if (mode === 'device') {
    // The screen check: what this device reports, and a way to tell the site it is the TV (or a phone).
    const report = screenReport();
    const rows = [['Treated as', report.detected === 'tv' ? 'The TV' : report.detected === 'phone' ? 'A phone' : 'A computer'], ['Chosen on this device', report.remembered],
      ['Page size', report.page], ['Screen size', report.screen], ['Pixel ratio', report.pixelRatio], ['Touch points', report.touchPoints], ['Pointer', report.pointer], ['Page loads', report.loads], ['Browser', report.agent]];
    content.innerHTML = `<div class="eyebrow">SCREEN CHECK</div><h2>Is this the TV?</h2>
    <p>Jambaloop works out whether this screen is the TV everyone watches or a phone. If it gets it wrong (some TV sticks look like phones), choose here. The choice is remembered on this device.</p>
    <div class="actions bigscreen-actions screen-choices">
      <button class="button primary" data-action="screen-choice" data-screen="tv">This is our TV</button>
      <button class="button outline" data-action="screen-choice" data-screen="phone">This is a phone</button>
      <button class="button outline" data-action="screen-choice" data-screen="auto">Work it out automatically</button>
    </div>
    <details class="screen-details"><summary>What this screen reports</summary><dl class="screen-report">${rows.map(([label, value]) => `<dt>${escape(label)}</dt><dd>${escape(String(value))}</dd>`).join('')}</dl></details>`;
  } else if (mode === 'relic-field-guide') {
    const guide = onDemand.module('relic-field-guide');
    content.innerHTML = guide ? guide.relicFieldGuideView(value) : '<h2>Moonmoss field guide</h2><p role="alert">The field guide didn’t load. Check the connection, then open it again.</p>';
    if (guide) guide.bindRelicFieldGuide(dialog);
  } else if (mode === 'question-history') {
    const count=readQuestionHistory().length;
    content.innerHTML=`<div class="eyebrow">YOUR DEVICE</div><h2>Question history</h2>
      <p>Jambaloop remembers up to 2,000 question IDs on this browser so games can favour questions you have not seen recently. This does not include other phones or browsers.</p>
      <p class="history-count" data-history-count>${count.toLocaleString()} remembered questions</p>
      <p>Clearing this history makes questions on this device count as unseen again. It does not delete questions or affect anyone else’s device.</p>
      <div class="history-actions"><button type="button" class="button outline" data-action="question-history-clear">Clear question history</button>
      <button type="button" class="button primary" data-action="close">Done</button></div>
      <p class="history-status" data-history-status role="status" aria-live="polite"></p>`;
  } else if (mode === 'rejoin') {
    content.innerHTML = onDemand.module('rejoin').rejoinView(rejoin, { escape });
  } else if (mode === 'captain-pass') {
    content.innerHTML = captainPassView(state, {escape});
  } else if (mode === 'phone-results') {
    content.innerHTML = allResultsView(state);
  } else if (mode === 'help') {
    content.innerHTML = siteGuideView(gameMode ? {mode:gameMode, title:modeName(gameMode), steps:launcherCopy(gameMode).steps} : undefined);
  }
  content.querySelector('h2').id = 'dialog-title';
  const wasOpen = dialog.open;
  if (!wasOpen) {
    // Read before it opens: the page behind may draw again while it is open, and this button with it.
    dialogOpener = app.contains(document.activeElement) ? document.activeElement : undefined;
    dialog.showModal();
  }
  if (mode === 'join') {
    const form = content.querySelector('#join-form');
    showChosenMascot(form);
    updateJoinCard(form);
  }
  // The remote starts on the first setting, so going down passes every one on the way to the button at the end.
  // A phone starts at the title: no keyboard, no list and no scrolling.
  if (page) {
    const first = isTvScreen() && [...content.querySelectorAll('.settings-groups :is([aria-pressed="true"], select:not([aria-hidden]), input:checked)')].find(field => field.getClientRects().length);
    if (first) first.focus({ preventScroll: true });
    else { const title = content.querySelector('h2'); title.tabIndex = -1; title.focus({ preventScroll: true }); }
  }
  if (mode === 'help') {
    siteGuideCleanup = bindSiteGuide(dialog, {onSound:muteMusicForFilm, reducedMotion:prefersReducedMotion()});
  } else if (wasOpen && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    content.animate?.([{ opacity: .76, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 160, easing: 'ease-out' });
  }
}

async function api(path, body, key = session?.key, adultRetry = false) {
  const requestSession = session;
  const headers = key ? { 'x-game-key': key } : {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) });
  noteBuild(watchBuild, response);
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    if (!adultRetry && body && session === requestSession && ['group','player'].includes(result.adultConfirmationRequired)) {
      const confirmed = await confirmAdultAccess(result.adultConfirmationRequired);
      if (confirmed && session === requestSession) return api(path, {...body, adultConfirmed:true}, key, true);
    }
    const error = new Error(result.error ?? 'Could not connect. Please try again.');
    error.status = response.status;
    error.restoring = result.restoring === true;
    Object.assign(error, { code: result.code, seat: result.seat, seats: result.seats });
    throw error;
  }
  if (response.status !== 204) return response.json();
}

/** The mascot's name, and in the join pop-up the player card, follow the name, room code and mascot as you go. */
function updateJoinCard(form = document.querySelector('#join-form')) {
  if (!form) return;
  const name = form.elements.name.value.trim();
  const code = parseRoomCode(form.elements.code.value);
  const mascot = chosenMascot(form);
  form.querySelector('[data-mascot-name]').textContent = mascotName(mascot);
  void checkTakenMascots(form, code);
  if (code && form.dataset.seatsRoom !== code) {
    form.dataset.seatsRoom = code;
    void offerSeats(code, form);
  }
  const card = form.closest('#dialog-content, dialog')?.querySelector('.join-card');
  if (!card) return;
  card.querySelector('[data-join-name]').textContent = name || 'Your name here';
  card.querySelector('[data-join-room]').textContent = code ? 'Room ' + code : 'Room ——————';
  card.querySelector('.join-card-stamp').textContent = code && name ? 'TICKET READY' : code ? 'ADD YOUR NAME' : 'NEW PLAYER';
  card.toggleAttribute('data-ready', Boolean(code && name));
  const avatar = card.querySelector('[data-join-avatar]');
  avatar.style.backgroundImage = mascot ? `url("${assetUrl(mascotUrl(mascot))}")` : '';
  avatar.textContent = mascot ? '' : (Array.from(name)[0] ?? '?').toUpperCase();
}
document.addEventListener('input', event => { if (event.target.closest?.('#join-form, #home-join-form')) updateJoinCard(event.target.form); });

// Which mascots the room already has, asked once for each room code typed or scanned into the form.
async function checkTakenMascots(form, code) {
  if (!code || form.dataset.mascotRoom === code) return;
  form.dataset.mascotRoom = code;
  try {
    const { taken } = await api('/' + code + '/mascots');
    if (!form.isConnected || form.dataset.mascotRoom !== code || !Array.isArray(taken)) return;
    markTakenMascots(form, taken);
    updateJoinCard(form);
  } catch { /* The room settles a clash when the player joins. */ }
}

// Carry on as yourself (owner, 23 December 2026; rejoin.js). Once the code is in, a phone that does not remember a
// seat of its own is shown who has dropped out of that room, once, before it joins as somebody new.
let rejoin;
const askedWho = new Set();
async function offerSeats(code, form) {
  if (askedWho.has(code) || rememberedPlayer(code)) return false;
  const [found] = await Promise.all([api('/' + code + '/away'), onDemand.retry('rejoin')]).catch(() => []);
  // Joined, left or changed the code while the room answered.
  if (!found?.seats?.length || session || askedWho.has(code) || !form.isConnected || parseRoomCode(form.elements.code.value) !== code) return false;
  askedWho.add(code);
  showRejoin({ code, seats: found.seats, name: form.elements.name.value });
  return true;
}
function showRejoin(choice) {
  rejoin = choice;
  openDialog('rejoin');
}
/** This phone's seat is on another phone now: say so, and offer anybody else who has dropped out. */
async function seatMoved(code) {
  askedWho.add(code);
  const [found, view] = await Promise.all([api('/' + code + '/away').catch(() => undefined), onDemand.retry('rejoin').catch(() => undefined)]);
  if (session) return;
  if (view) showRejoin({ code, reason: 'moved', seats: found?.seats ?? [] });
  else {
    openDialog('join', code);
    content.querySelector('.error').textContent = 'You carried on from another phone.';
  }
}
async function carryOnAs(player) {
  const { code } = rejoin;
  const buttons = content.querySelectorAll('.rejoin button');
  for (const button of buttons) button.disabled = true;
  try {
    const seat = await api('/' + code + '/rejoin', { player, attempt: joinAttemptId(code, 'seat ' + player), seenQuestions: readQuestionHistory() });
    pendingJoin = { name: seat.name, avatar: seat.mascot && assetUrl(mascotUrl(seat.mascot)) };
    startSession({ code, key: seat.key, host: false });
  } catch (error) {
    if (session || !content.querySelector('.rejoin')) return;
    showRejoin({ ...rejoin, page: 0, ...(error.seats && { reason: rejoin.reason === 'moved' ? 'moved' : 'away', seats: error.seats }), error: error.message });
  }
}
function joinAsNew() {
  const { code, name = '', reason } = rejoin;
  // Back to the form they came from: the phone's home, or the join pop-up.
  const home = app.querySelector('#home-join-form');
  const atHome = home?.getClientRects().length && parseRoomCode(home.elements.code.value) === code;
  if (atHome) dialog.close();
  else openDialog('join', code);
  const form = atHome ? home : content.querySelector('#join-form');
  if (reason === 'name') form.elements.name.value = '';
  else form.elements.name.value ||= name;
  updateJoinCard(form);
  form.elements.name.focus();
}

// What the connecting screen shows while the room answers.
let pendingJoin;

function startSession(next) {
  handset?.resetHandset();
  closeRoomSafety();
  promptReader.cancel();
  stream?.abort();
  stream = undefined;
  lastUpdate = 0;
  lastPoll = 0;
  reconnecting = false;
  nextConnect = 0;
  session = next;
  tvFocus = false;
  state = undefined;
  draftKey = undefined;
  submittingAnswer = undefined;
  raceSending = undefined;
  bankSending = undefined;
  bankNotice = undefined;
  offerSending = undefined;
  offerNotice = undefined;
  tableSending = undefined;
  tableNotice = undefined;
  tableSelection = undefined;
  document.body.classList.add('playing');
  syncRoomSign(); showCaptainNews();
  signature = undefined;
  saveRoomSession(next);
  rememberPlayer(next);
  history.replaceState(null, '', '/');
  dialog.close();
  boardDisplay?.dispose();
  boardDisplay = undefined;
  raceTrackView?.dispose(); raceTrackView = undefined; disposeRace3d();
  cancelAnimationFrame(raceAnimationFrame); raceAnimationFrame = 0;
  const joining = !next.host ? pendingJoin ?? { name: next.name } : undefined;
  pendingJoin = undefined;
  const initial = (Array.from(joining?.name ?? '')[0] ?? '').toUpperCase();
  app.innerHTML = `<section class="game connection-screen"><div class="connect-stage">
    <div class="connect-rings" aria-hidden="true"><i></i><i></i><i></i>
      <span class="connect-avatar"${joining?.avatar ? ` style="background-image:url('${joining.avatar}')"` : ''}>${next.host ? '📺' : joining?.avatar ? '' : escape(initial || '★')}</span></div>
    <div class="eyebrow">ROOM ${escape(next.code)}</div>
    <h1>${next.host ? 'Opening the studio' : 'Finding your seat'}<span class="connect-dots" aria-hidden="true"><b>.</b><b>.</b><b>.</b></span></h1>
    <p role="status">${next.host ? 'Setting up the big screen' : joining?.name ? `Getting ${escape(joining.name)} into the room` : 'Connecting to the room'}</p>
    <button class="button outline" data-action="leave">Cancel</button>
  </div></section>`;
  connect();
}

function leave() {
  handset?.resetHandset();
  closeRoomSafety();
  closeWelcome();
  promptReader.cancel();
  closeGuide();
  stopMusic();
  stream?.abort();
  stream = undefined;
  session = undefined;
  tvFocus = false;
  submittingAnswer = undefined;
  raceSending = undefined; raceTrackView?.dispose(); raceTrackView = undefined; disposeRace3d();
  cancelAnimationFrame(raceAnimationFrame);raceAnimationFrame=0;
  document.body.classList.remove('playing');
  syncRoomSign(); showCaptainNews();
  clearRoomSession();
  history.replaceState(null, '', '/');
  renderHome();
}

// A pasted invite URL (or a six-digit number) becomes a plain, validated room code.
document.addEventListener('input', event => {
  if (!event.target.matches(':is(#join-form, #home-join-form) input[name="code"]')) return;
  const value = event.target.value;
  const compact = value.replace(/[^0-9]/g, '').slice(0, 6);
  if (value !== compact) event.target.value = compact;
});

document.addEventListener('paste', event => {
  if (!event.target.matches(':is(#join-form, #home-join-form) input[name="code"]')) return;
  const code = parseRoomCode(event.clipboardData?.getData('text'));
  if (!code) return;
  event.preventDefault();
  event.target.value = code;
  event.target.form.elements.name.focus();
});

document.addEventListener('submit', async event => {
  const form = event.target;
  if(form.id==='sketch-guess-form'){
    event.preventDefault();
    await sendParty({action:'guess',text:form.elements.guess.value},form.querySelector('button'));
    return;
  }
  if (form.id === 'cup-form') {
    event.preventDefault();
    const submit = event.submitter;
    const preset = submit?.value;
    if (!preset || !session || !state) return;
    const current = session;
    const modes = Array.from({length:cupMaxGames}, (_,i) => form.elements['cupMode'+i].value).filter(Boolean);
    const error = form.querySelector('.error');
    const waiting = modes.find(isComingSoon);
    if (waiting) { error.textContent = `${nameOfGame(waiting)} is coming soon.`; return; }
    submit.disabled = true;
    try {
      await api('/' + current.code + '/cup', {action:'start',preset,modes,game:state.game});
      if (session === current) { dialog.close(); await refresh(); }
    } catch (e) {
      error.textContent = e.message;
    } finally { submit.disabled = false; }
    return;
  }
  if (form.id === 'night-form') {
    event.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    const waiting = playlistDraft?.entries?.map(nightEntryMode).find(isComingSoon);
    if (waiting) {
      form.querySelector('.error').textContent = `Remove ${nameOfGame(waiting)} before saving. It is coming soon.`;
      return;
    }
    submit.disabled = true;
    try {
      rememberPlaylistPace();
      await api('/' + session.code + '/playlist', playlistDraft);
      dialog.close();
      await refresh();
    } catch (error) {
      form.querySelector('.error').textContent = error.message;
    } finally {
      submit.disabled = false;
    }
    return;
  }
  if (form.id === 'demo-form') {
    event.preventDefault();
    showDemo(practice.mode, practice.step + 1);
    return;
  }
  if (form.id === 'bluff-form') {
    event.preventDefault();
    if (await sendParty({ action: 'write', text: form.elements.reply.value, ...(state.party.type === 'fork' ? { step: state.party.step } : {}) }, form.querySelector('button'))) dropReplyDraft();
    return;
  }
  if (form.id === 'captain-form') {
    event.preventDefault();
    try {
      await api('/' + session.code + '/captain', { player: form.elements.player.value, game: state.game });
      await refresh();
    } catch (error) {
      document.querySelector('#game-error').textContent = error.message;
    }
    return;
  }
  if (!['host-form', 'join-form', 'home-join-form', 'configure-form', 'rematch-form', 'night-entry-form'].includes(form.id)) return;
  event.preventDefault();
  const button = form.querySelector('button:not([type="button"])');
  button.disabled = true;
  const openPage = ['configure-form', 'host-form'].includes(form.id) ? settingsPage : undefined;
  if (openPage) openPage.sending = true;
  const { mode, theme, format, category, count, seconds, code, name, autoReveal, includeChristmas, afterDark, phoneView, quiz, teamCount, boardLength, playStyle, privateQuestions, difficulty, basePoints, speedPoints, doublePoints, boardSpeed, scoreInterval, raceLength, raceTrack, raceDifficulty, raceLeague } = Object.fromEntries(new FormData(form));
  try {
    if (isComingSoon(mode)) throw new Error(`${nameOfGame(mode)} is coming soon.`);
    const customQuiz = quiz && quiz !== 'current' ? savedQuizzes().find(entry => entry.id === quiz) : undefined;
    const curated = difficulty && difficulty !== 'standard';
    const scoring = basePoints ? { base: Number(basePoints), bonus: Number(speedPoints), doubles: doublePoints } : undefined;
    const settings = { mode, questionDifficulty:form.elements.questionDifficulty?.disabled!==false?'mixed':form.elements.questionDifficulty.value, phaseTimers:readPhaseTimers(form,mode), sketchDifficulty:mode==='sketch'?form.elements.sketchDifficulty.value:undefined, raceQuestionSeconds:mode==='quizrace'?(form.elements.raceTimerEnabled.value==='off'?0:Number(form.elements.raceQuestionSeconds.value)):undefined, bluffDiscussion: mode==='bluff' ? form.elements.bluffDiscussion.value==='on' : undefined, classicRules: twistModes.includes(mode) ? form.elements.classicRules.value==='classic' : undefined, potatoRounds:mode==='potato'?Number(form.elements.potatoRounds.value):undefined, potatoSeconds:mode==='potato'?Number(form.elements.potatoSeconds.value):undefined, potatoStyle:mode==='potato'?form.elements.potatoStyle.value:undefined, moreLessStyle:mode==='moreless'?form.elements.moreLessStyle.value:undefined, moreLessDifficulty:mode==='moreless'?form.elements.moreLessDifficulty.value:undefined, rareScoring:mode==='rare'?form.elements.rareScoring.value:undefined, edgeStyle:mode==='edge'?form.elements.edgeStyle.value:undefined, playStyle, theme, difficulty, raceLength, raceTrack, raceDifficulty, raceLeague: raceLeague === 'on', raceStyle: mode === 'quizrace' ? offeredRaceStyle : undefined, scoring, scoreInterval: scoreInterval === undefined ? undefined : Number(scoreInterval), boardSpeed: boardSpeed === undefined ? undefined : Number(boardSpeed), format: curated ? 'choice' : format, category: curated ? 'mixed' : category, phoneView, teamCount: Number(teamCount), boardLength: Number(boardLength), customQuiz, useRoomQuiz: quiz === 'current', count: Number(count), privateQuestions: privateQuestions === 'on', seconds: Number(seconds), autoReveal: autoReveal === 'on', includeChristmas: includeChristmas === 'on', afterDark: afterHoursModes.includes(mode) && afterDark === 'on' };
    if (mode === 'gridgambit') Object.assign(settings, partySettings(mode, theme), {phoneView:'full'});
    if (mode === 'bank') Object.assign(settings, partySettings(mode, theme), {
      bankTarget:Number(form.elements.bankTarget.value), bankJokerCount:Number(form.elements.bankJokerCount.value),
      phoneView:'full', playStyle:'individual', seconds:0, autoReveal:false,
      customQuiz:undefined, useRoomQuiz:false, privateQuestions:false, afterDark:false,
    });
    if (mode === 'strike') Object.assign(settings, partySettings(mode, theme), {
      strikeFrames:Number(form.elements.strikeFrames.value), strikeMode:form.elements.strikeMode.value,
      strikeTeams:Number(form.elements.strikeTeams.value), strikeTarget:Number(form.elements.strikeTarget.value),
      phoneView:'full', playStyle:'individual', seconds:0, autoReveal:false,
      customQuiz:undefined, useRoomQuiz:false, privateQuestions:false, afterDark:false,
    });
    if (mode === 'offer') Object.assign(settings, partySettings(mode, theme), {
      offerRules:{size:form.elements.offerSize.value, format:form.elements.offerFormat.value, teams:Number(form.elements.offerTeams.value),
        draw:Number(form.elements.offerDraw.value), ranking:form.elements.offerRanking.value,
        finalSwap:form.elements.offerFinalSwap.value === 'on', spot:form.elements.offerSpot.value === 'on'},
      phoneView:'full', playStyle:'individual', seconds:0, autoReveal:false,
      customQuiz:undefined, useRoomQuiz:false, privateQuestions:false, afterDark:false,
    });
    if (mode === 'slamdeck') Object.assign(settings, partySettings(mode, theme), {
      slamFormat:form.elements.slamFormat?.value === 'main-event' ? 'main-event' : 'classic',
      ...(form.elements.slamFormat?.value === 'main-event' && {mainEventRules:{
        // One Match list: Free-for-all and Tag Team are Standard matches; the rest are match types (Free-for-all only).
        mode:form.elements.meMode.value === 'tag' ? 'tag' : 'free-for-all',
        matchType:['battle-royal', 'gauntlet', 'tournament'].includes(form.elements.meMode.value) ? form.elements.meMode.value : 'standard',
        teamFormat:form.elements.meTeamFormat.disabled ? 'two-teams' : form.elements.meTeamFormat.value,
        selection:form.elements.meSelection.value, pace:form.elements.mePace.value,
        reaction:false, ruleset:'move-match',
        openAllTogether:!form.elements.meOpenAll.disabled && form.elements.meOpenAll.checked,
        announcer:form.elements.meAnnouncer.checked, bell:form.elements.meBell.checked}}),
      questionDifficulty:form.elements.questionDifficulty?.value ?? 'mixed',
      phoneView:'full', playStyle:'individual', seconds:0, autoReveal:false,
      customQuiz:undefined, useRoomQuiz:false, privateQuestions:false, afterDark:false,
    });
    if (cardTableModes.includes(mode)) Object.assign(settings, partySettings(mode,theme), {
      ...(mode === 'relicriot' ? {relicBattle:form.elements.relicBattle.value, relicFights:form.elements.relicFights?.value !== 'off'} : {}),
      phoneView:'full', playStyle:'individual', seconds:0, autoReveal:false,
      customQuiz:undefined, useRoomQuiz:false, privateQuestions:false, afterDark:false,
    });
    if (form.id === 'night-entry-form') {
      const entry = playlistDraft?.entries.find(item => item.id === playlistEntryId);
      if (!entry) throw new Error('This queued game changed. Open the playlist again.');
      // A saved queue quiz is retained privately by its entry ID. Only a new
      // quiz authored on this device needs to send its question content.
      delete settings.useRoomQuiz;
      if (quiz === 'current' && entry.settings?.customQuiz) settings.customQuiz = entry.settings.customQuiz;
      entry.clearQuiz = !quiz;
      const policy = form.elements.nightAfterDark?.value;
      entry.inheritAfterHours = policy === 'inherit';
      if (!afterHoursModes.includes(mode) || policy === 'inherit') delete settings.afterDark;
      else settings.afterDark = policy === 'adults';
      entry.settings = settings;
      entry.hasQuiz = Boolean(quiz);
      entry.quizTitle = customQuiz?.title ?? (quiz === 'current' ? entry.quizTitle : undefined);
      openDialog('night', 'draft');
      content.querySelector(`[data-night-edit="settings"][data-index="${playlistDraft.entries.indexOf(entry)}"]`)?.focus();
    } else if (form.id === 'rematch-form' || form.id === 'configure-form') {
      const action = form.id === 'rematch-form' ? 'rematch' : 'configure';
      await api('/' + session.code + '/' + action, { ...settings, game: Number(form.dataset.game), lobbyVersion: Number(form.dataset.lobbyVersion) });
      if (openPage) openPage.done = true;
      dialog.close();
      await refresh();
    } else if (form.id === 'host-form') {
      const launch = form.dataset.launch;
      const room = await api('', { ...settings, ...(launch && { picker: true }), seenQuestions: readQuestionHistory() });
      if (launch) rememberLaunch({ code: room.code, mode: launch, settings });
      startSession({ code: room.code, key: room.host, host: true });
    } else {
      const known = rememberedPlayer(code);
      if (known) {
        startSession(known);
        return;
      }
      // The check when the code went in may not have been answered yet.
      if (await offerSeats(code, form)) return;
      const mascot = chosenMascot(form);
      const player = await api('/' + code + '/join', { name, mascot, attempt: joinAttemptId(code, name), seenQuestions: readQuestionHistory(), returning: isReturning() });
      rememberMascot(mascot);
      pendingJoin = { name, avatar: player.mascot && assetUrl(mascotUrl(player.mascot)) };
      startSession({ code, key: player.key, host: false });
    }
  } catch (error) {
    if (openPage) openPage.sending = false;
    if (error.code === 'seat-away' && !session && await onDemand.retry('rejoin').catch(() => undefined)) {
      return showRejoin({ code, reason: 'name', seats: [error.seat] });
    }
    (form.querySelector('.error[role="alert"]') ?? form.querySelector('.error')).textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

const sameRank = (a, b) => a.score === b.score && a.lives === b.lives && (a.pace ?? 0) === (b.pace ?? 0);
const rankOf = (players, player) => player.rank ?? players.findIndex(entry => sameRank(entry, player)) + 1;
const lifeLabel = lives => lives === 1 ? '1 life' : lives + ' lives';
/** True when two players finished level on points (and lives) but in different places: the server's faster-answers tie-break decided it. */
const speedBrokeTie = players => players.some((player, index) => index > 0 && player.score === players[index - 1].score
  && (player.lives ?? 0) === (players[index - 1].lives ?? 0) && rankOf(players, player) !== rankOf(players, players[index - 1]));
/** Whose side a player was on: in Board Race the top scorer is often not on the team that won. */
const teamTag = player => {
  const team = state?.teams?.[player.team];
  return team ? `<span class="team-tag" style="--team:${team.color}"><i aria-hidden="true">${pawnMarks[team.id] ?? '●'}</i>${state.playStyle === 'individual' ? '' : `<b>${escape(team.name)}</b>`}</span>` : '';
};
// In the crowded full list a long name is cut short, so the team's mark goes in front of it.
const leaderboard = (players, {markFirst = false} = {}) => `<ol class="ranking">${players.map(player => `<li><span>${avatarView(player, escape)}${rankOf(players, player)}. ${markFirst ? teamTag(player) : ''}${escape(player.name)}${computerTag(player)}${markFirst ? '' : teamTag(player)}</span>
  <strong>${player.finish ?? `${player.lives === undefined ? '' : lifeLabel(player.lives) + ' · '}${player.score.toLocaleString()} pts`}</strong></li>`).join('')}</ol>`;

function fullLeaderboard(players, title) {
  if (players.length <= 12) return leaderboard(players);
  return leaderboard(players.slice(0, 10)) + `<details class="review-details full-standings"><summary>${title} · ${players.length} players</summary>${leaderboard(players, {markFirst: true})}</details>`;
}

function standings(players) {
  return players.slice(0, 3).map(player => {
    const rank = rankOf(players, player);
    return `<div class="podium-place place-${rank}"><span>${rank === 1 ? '★ #1' : '#' + rank}</span>
      <strong>${escape(player.name)}</strong>${player.finish ? `<small>${player.finish}</small>` : `<small data-count-up>${player.score.toLocaleString()} pts</small>`}</div>`;
  }).join('');
}

function responseTarget(state) {
  return state.responseTarget ?? state.playerCount;
}

function showsScoresEachQuestion(s) {
  return !heartsOnly(s.mode) && (s.scoreInterval ?? 1) === 1;
}

function nextQuestionLabel(s) {
  if (s.phase === 'hearts') return 'Show the answers';
  if (s.phase !== 'reveal') return s.mode === 'knockout' ? 'Check the hearts' : 'Reveal answer';
  if (s.lastTurn) return 'See final results';
  if (s.scoreCheckpointNext) return 'Show leaderboard';
  return s.mode === 'board' ? 'Next turn' : 'Next question';
}

function tvRoundHud(s, timer, progress, host) {
  if (!host) return '';
  const revealed = s.phase === 'reveal';
  // The TV sidebar carries the standings; a second full-width board used to
  // squeeze the question panel until its answers were cut off at 720p.
  const leaders = revealed && showsScoresEachQuestion(s) && !s.teams.length ? s.players.slice(0, 8) : [];
  const groupPlay = showsScoresEachQuestion(s) && s.teams.length && s.mode !== 'board';
  return `<aside class="tv-round-hud">
    <section class="game-panel tv-status">
      <div class="eyebrow">${revealed ? 'ROUND COMPLETE' : 'LIVE ROUND'}</div>
      ${timer || `<strong class="tv-status-title">${revealed ? 'Answer revealed' : 'No timer'}</strong>`}
      <p class="status" id="host-answer-count" role="status">${answerCount(s)}</p>${progress}${lockRail(s, escape, avatarView)}
    </section>
    ${twistHud(s)}
    ${s.teams[0]?.captain ? showdownPanels(s, showsScoresEachQuestion(s)) : groupPlay ? `<section class="game-panel tv-leaders"><div class="eyebrow">TEAM SCORES</div>${teamScoreboard(s.teams)}</section>` : ''}
    ${leaders.length ? `<section class="game-panel tv-leaders"><div class="eyebrow">${s.players.length > leaders.length ? 'TOP SCORES' : 'LEADERBOARD'}</div>${leaderboard(leaders)}${s.players.length > leaders.length ? `<p class="tv-leaders-more">+${s.players.length - leaders.length} more players</p>` : ''}</section>` : ''}
  </aside>`;
}

function phaseCaption(s) {
  if (s.pausedAt) return 'Timer paused';
  if (replayPlaying(s)) return 'Action replay';
  if (s.phase === 'ready') return s.mode === 'wheel' ? 'Ready to spin' : 'Ready to roll';
  if (s.phase === 'rolling') return s.mode === 'wheel' ? 'Wheel spinning' : 'Dice rolling';
  // The caption must not announce the answer while So Close guesses are still showing.
  if (isEstimateShow(s.mode) && s.phase === 'reveal' && s.estimateReveal?.stage !== 'results') return 'The big reveal';
  return {
    lobby: 'Lobby open',
    waiting: 'Queued to join',
    question: 'Question live',
    reveal: 'Answer revealed',
    hearts: 'Checking the hearts',
    'score-break': 'Leaderboard checkpoint',
    'party-teams': 'Find your team',
    'party-build': 'Build your track',
    'party-placed': 'A new prompt on the track',
    'party-judge': 'Driver chooses track',
    'party-write': s.mode === 'cards' ? 'Choose a card' : s.mode === 'samepage' ? 'Write your matching answer' : 'Write a reply',
    'bluff-discuss': 'Discuss the replies',
    'party-vote': 'Voting open',
    'party-reveal': s.mode === 'tracks' ? 'The trolley has gone' : s.mode === 'samepage' ? 'Matching answers revealed' : s.mode === 'bluff' ? 'The bluff is revealed' : 'Votes revealed',
    'spotlight-ready': 'Contestant enters the spotlight',
    'spotlight-expert': 'Expert advice in progress',
    'spotlight-answer': 'Contestant final answer',
    'spotlight-reveal': 'Spotlight answer and scores',
    'grid-pick': 'Choose a square',
    'grid-question': 'Question in play',
    'grid-reveal': 'Square resolved',
    'edge-question': 'Question live', 'edge-reveal': 'Answer revealed', 'edge-drop': 'Choosing a chute', 'edge-watch': 'Counter dropping', 'edge-pot': 'Answering for the pot', 'edge-verdict': 'Pot result',
    'bank-turn': s.bank?.phase === 'opening' ? 'Opening card' : 'Higher or Lower',
    'bank-result': 'Turn complete',
    'strike-aim': s.strike?.active ? s.strike.active.name + ' to bowl' : 'Next ball',
    'strike-roll': 'Ball rolling',
    'offer-turn': s.offer?.turn?.stage === 'reveal' ? 'Opening the hall' : s.offer?.turn?.stage === 'offer' ? 'The Broker’s offer' : 'Contestant’s turn',
    'offer-result': 'Turn complete',
    'card-table': s.cardTable && s.player ? escape(cardTableRoundLabel(s)) : 'Players are taking turns',
    slam: s.slam ? escape(slamRoundLabel(s)) : 'Turnbuckle Tussle',
    'main-event': escape(gameViews.module('main-event-view')?.mainEventLabel(s) ?? 'Main Event'),
    'brain-question': 'Brain Ladder challenge',
    'brain-reveal': 'Brain Ladder solution',
    'moreless-vote': 'Choose an answer',
    'moreless-reveal': 'Answer revealed',
    'top-poll': 'Live room poll',
    'top-guess': 'Predict the most popular choice',
    'top-reveal': 'Real room vote reveal',
    'debate-first':'Opening pitch', 'debate-second':'Second pitch', 'debate-vote':'Audience ballot', 'debate-reveal':'The verdict',
    'rare-write': 'Rare Find entries open',
    'rare-review': 'Host reviewing unusual Rare Find answers',
    'rare-reveal': 'Real Rare Find answer reveal',
    'party-potato': 'Potato in play',
    'potato-break': s.party?.practice?'Practice potato ended':'Potato caught',
    'shade-clue': 'First word',
    'shade-clue2': 'Second word',
    'shade-clue3': 'Third word',
    'shade-reveal': 'The square revealed',
    'look-ready': 'Guesser, turn around',
    'look-turn': s.ends?'The clock is running':'Guessing turn · no timer',
    'look-result': 'Turn result',
    'catch-ready': 'Sides get ready',
    'catch-leg': s.ends?'The clock is running':'Answer at your pace',
    'catch-result': 'Round result',
    'blood-roles': 'Secret roles dealt',
    'blood-night': 'Night: choose on your phone',
    'blood-dawn': 'Dawn',
    'blood-day': 'The village debates',
    'blood-vote': 'The village votes',
    'blood-verdict': 'The verdict',
    'sketch-draw': 'Artist drawing',
    'sketch-reveal': 'Drawing revealed',
    'race-countdown': 'Race about to start',
    'race-standings': 'League standings',
    race: 'Race in progress',
    finished: 'Final results',
  }[s.phase];
}

// Decorative celebration for genuine winning moments; keys stop repeats on re-render.
function celebrateMoment(s, host, enter, result, held = 0) {
  const view = app.querySelector('.game');
  if (!view) return;
  const key = `${s.code}/${s.game}`;
  // During a race's action replay the results are not on screen yet: the celebration waits for them.
  if (replayPlaying(s)) return;
  if (s.phase === 'finished') {
    // A winner's phone keeps the secret until the TV has named them.
    if (!host && finaleStage(s.finale, Date.now() + offset) === 'wait') return;
    if (enter) countUp(view);
    if (host && !document.querySelector('#post-ceremony[hidden]')) celebrate(key + '/finale', { source: view, origin: 'sides' });
    const teamWin = s.teams?.length && s.teamWinners?.includes(s.player?.team);
    if (!host && (s.rank === 1 || teamWin)) celebrate(key + '/finale/player', { source: view, intensity: .45 });
  } else if (!host && enter && result === 'win' && !held) {
    celebrate(`${key}/${s.index}/round`, { source: view, intensity: .22 });
  }
}

/** The game whose own view code this state draws with: none in the lobby or while waiting for the next game. */
const viewModeFor = s => ['lobby', 'waiting'].includes(s.phase) ? undefined : s.mode;
/**
 * The neutral frame shown until a game's view code arrives (or after it failed to): the game's name, Home and the
 * connection strip, and nothing from the room's state. Nothing here counts as a rendered phase, so the game's first
 * real frame enters exactly as it would have without the wait: same title sting, entrance and focus.
 */
// The room code is always on the TV, so anybody who drops out can come back (owner, 23 December 2026). The lobby has
// it in large type already; from the first question on it sits on the stage floor, and a line at the top says when
// there is a new captain. Both are outside #app: drawing a new scene never flashes them. Styles: rejoin.css.
const roomSign = document.querySelector('#room-sign');
const captainNews = document.querySelector('#captain-news');
let captainNewsSeen;
let captainNewsTimer;
function syncRoomSign(s) {
  const shown = Boolean(session?.host && s && onStage(s.mode) && !['lobby', 'waiting'].includes(s.phase));
  if (shown && roomSign.dataset.code !== s.code) {
    roomSign.dataset.code = s.code;
    roomSign.innerHTML = `<span class="room-sign-long">Room code</span><span class="room-sign-short">Code</span> <b>${escape(s.code)}</b>`;
  }
  roomSign.hidden = !shown;
  const stage = app.querySelector('.game');
  const trim = session?.host && stage && getComputedStyle(stage).getPropertyValue('--st-trim').trim();
  for (const sign of [roomSign, captainNews]) trim ? sign.style.setProperty('--sign-trim', trim) : sign.style.removeProperty('--sign-trim');
  placeRoomSign();
}
/** The middle of the floor, or of the clear space nearest to it when a scene has buttons there. */
function placeRoomSign() {
  if (roomSign.hidden || !roomSign.getClientRects().length) return;
  const floor = innerHeight * .926;
  // Whatever stands on the floor: not the podiums, which only reach down to it. Brain Ladder counts the climbers there.
  const busy = [...app.querySelectorAll('.game :is(button, a, select, .brain-remaining)')].map(button => button.getBoundingClientRect())
    .filter(box => box.width && (box.top + box.bottom) / 2 > floor && box.top < innerHeight).sort((a, b) => a.left - b.left);
  delete roomSign.dataset.place;
  const middle = innerWidth / 2;
  for (const short of [false, true]) {
    roomSign.toggleAttribute('data-short', short);
    const half = roomSign.offsetWidth / 2 + innerWidth * .008;
    let best, from = 0;
    for (const { left, right } of [...busy, { left: innerWidth, right: innerWidth }]) {
      if (left - from >= half * 2) {
        const at = from + half <= middle && middle <= left - half ? middle : (from + left) / 2;
        if (best === undefined || Math.abs(at - middle) < Math.abs(best - middle)) best = at;
      }
      from = Math.max(from, right);
    }
    if (best !== undefined) { roomSign.style.left = best + 'px'; return; }
  }
  roomSign.style.left = '';
  roomSign.removeAttribute('data-short');
  roomSign.dataset.place = 'top';
}
addEventListener('resize', () => placeRoomSign());
/** The TV and the other phones name a new captain for a few seconds. `s` is undefined when the room is left. */
function showCaptainNews(s) {
  const news = s?.captainNews;
  if (s && (!news || captainNewsSeen === s.code + '/' + news.version)) return;
  clearTimeout(captainNewsTimer);
  captainNews.hidden = !news;
  if (!news) return;
  captainNewsSeen = s.code + '/' + news.version;
  captainNews.toggleAttribute('data-lobby', s.phase === 'lobby');
  captainNews.textContent = '★ ' + news.name + ' is the captain now';
  captainNewsTimer = setTimeout(() => { captainNews.hidden = true; }, 8000);
}

function renderHolding(s) {
  handset?.resetHandset();
  const { host } = session;
  const failed = gameViews.status(s.mode) === 'failed';
  const hadFocus = app.contains(document.activeElement) || document.activeElement === document.body;
  holdingShown = true;
  setTheme(s.theme);
  const mode = modes.find(([id]) => id === s.mode);
  app.innerHTML = `<section class="game view-holding" data-holding-for="${host ? 'tv' : 'phone'}" data-phase="loading" data-mode="${escape(s.mode)}" aria-busy="${!failed}" style="${modeVariables(s.mode)}">
    <div class="game-top"><div class="screen-identity"><span class="screen-mode-icon" aria-hidden="true">${icons(mode?.[3] ?? 'play')}</span>
      <div><div class="screen-mode-title">${escape(modeName(s.mode))}</div><div class="screen-status"><span class="phase-caption">${failed ? 'Not loaded' : 'Loading'}</span></div></div></div>
      <div class="game-controls"><button class="button outline small" data-action="leave" aria-label="Home">${host ? icons('house', 'host-compact-icon') : '<span class="phone-utility-icon" aria-hidden="true"></span>'}<span>Home</span></button></div></div>
    <div class="connection-strip" id="reconnect-status" role="status" ${reconnecting ? '' : 'hidden'}>${connectionMessage(navigator.onLine)}</div>
    ${holdingView({ name: modeName(s.mode), failed, escape })}<p class="error" id="game-error" role="alert"></p></section>`;
  syncRoomSign(s);
  if (failed && hadFocus) app.querySelector('[data-action="view-retry"]')?.focus({ preventScroll: true });
}

// A game's view code has arrived (or failed): draw the latest state in place of the holding frame.
gameViews.onChange(() => { if (holdingShown && session && state) render(state); });

/** Imports a failed game view again and shows the holding frame meanwhile. */
function retryGameView() {
  if (!state) return;
  gameViews.retry(state.mode).catch(() => {});
  if (holdingShown) render(state);
}

/** Starts fetching a game's view before it is needed: the game picked in the lobby, and the next one in a playlist. */
function prefetchGameViews(s) {
  if (s.phase === 'lobby' && !s.picker) gameViews.prefetch(s.mode);
  // The TV's how-to-play guide, ready for when the captain asks for it.
  if (s.phase === 'lobby' && session?.host) onDemand.prefetch('guide');
  if (s.phase === 'lobby' && (session?.host || s.isCaptain)) onDemand.prefetch('settings-page');
  if (['finished', 'score-break'].includes(s.phase) && s.night?.queue?.length) gameViews.prefetch(s.night.queue[0]);
}

// Nothing to download or subscribe to on a TV or on the home shelf.
let handset;
function steer(direction, toggle = false) {
  if (!session || session.host || reconnecting || state?.mode !== 'quizrace') return;
  gameViews.module('quiz-race-view')?.sendRaceSteer?.(direction, {
    session, state, api, toggle, current:() => ({session, state}),
  });
}
/** Games whose phone results are the shared one-screen page. Catch Up keeps its own: a side wins it, not a player. */
const onePageResults = s => onStage(s.mode) && s.mode !== 'catchup' && Number.isInteger(s.rank);

/** Everything the one-screen results leave out: this player's own figures, the whole table and the answers. */
function allResultsView(s) {
  const own = s.player && s.phase === 'finished' ? `<dl class="personal-scorecard"><div><dt>Rounds won</dt><dd>${s.player.wins} / ${s.index + 1}</dd></div><div><dt>Best streak</dt><dd>${s.player.bestStreak}</dd></div><div><dt>${s.teams.length ? 'Your own rank' : 'Final rank'}</dt><dd>#${s.rank}</dd></div></dl>` : '';
  return `<div class="eyebrow">FINAL RESULTS</div><h2>${s.playerCount > s.players.length ? 'Top 10' : heartsOnly(s.mode) ? 'Everyone' : 'Everyone’s scores'}</h2>${s.teams.length && s.mode !== 'board' ? teamScoreboard(s.teams, s.player?.team) : ''}
    ${leaderboard(s.players)}${own}${s.review?.length ? reviewView(s.review, escape, formatNumber) : ''}${gameNightView(s, { canControl: s.isCaptain, escape, icons, host: false })}`;
}

/** The page open in this phone's lobby: '' (are you ready?), 'how' or 'players'. */
let lobbyPage = '';

function syncHandset(s, host) {
  if (host || s.pausedAt || !app.querySelector('[data-motion], .board-turn [data-action="roll"], [data-bank-own-turn], .potato-choice, .me-moves, .sd-sig-use')) {
    handset?.resetHandset();
    return;
  }
  const screen = app.firstElementChild;
  const valid = () => screen === app.firstElementChild && !reconnecting && !document.querySelector('dialog[open]');
  const mount = mod => {
    if (screen !== app.firstElementChild) return;
    handset = mod;
    mod.bindHandset(screen, steer, valid);
  };
  if (handset) mount(handset);
  else import('./handset-controls.js').then(mount).catch(() => {}); // Touch still works offline.
}

function render(s) {
  // Every view can put a face beside a name: the room's roster, or the leaderboard where there is no roster.
  setRoster(s.roster ?? s.players);
  const viewMode = viewModeFor(s);
  if (viewMode && !gameViews.need(viewMode)) return renderHolding(s);
  holdingShown = false;
  const { host } = session;
  if (s.phase !== 'lobby' || s.picker) lobbyPage = '';
  // The TV's ready screen: the chosen game's own stage, with only what the room needs before it starts.
  const readyTv = host && s.phase === 'lobby' && !s.picker && lobbyPage !== 'more';
  const showLiveScores = showsScoresEachQuestion(s);
  const won = s.answerCorrect ?? Boolean(s.earned);
  const canControl = host || s.isCaptain;
  const controllerOnly = !host && s.phoneView === 'answers';
  const canPause = canControl && (host||captainMayMove(s.mode,s.phase,s.tvAway,s.tvGone)) && ((s.ends && (['question', 'party-potato'].includes(s.phase)||phaseTimerField(s.mode,s.phase))) || (s.mode === 'quizrace' && ['race','race-countdown'].includes(s.phase)));
  // A phone shows "Pause" beside the captain's main button; the TV keeps "Pause timer".
  const pauseButton = canPause ? `<button class="button outline small" data-action="clock">
    ${icons('pause')} <span>Pause<span class="pause-timer-word"> timer</span></span></button>` : '';
  setTheme(s.theme);
  const board = s.mode === 'board';
  const showdown = Boolean(s.teams[0]?.captain);
  const rally = s.mode === 'dice';
  const knockout = s.mode === 'knockout';
  const eliminated = (knockout && s.player?.lives === 0) || Boolean(s.out);
  const team = s.teams[s.activeTeam];
  const ownTeam = s.teams[s.player?.team];
  let body;
  let timer = '';
  const raceError = !host && s.phase === 'race' && raceNotice?.session === session && raceNotice.game === s.game && raceNotice.raceRound === (s.league?.round ?? 0)
    ? raceNotice.message : '';
  const bankError = s.mode === 'bank' && bankNotice?.session === session && bankNotice.gameId === s.bank?.gameId
    && bankNotice.turnId === s.bank?.turnId && bankNotice.revision === s.bank?.revision ? bankNotice.message : '';
  const offerError = s.mode === 'offer' && offerNotice?.session === session && offerNotice.gameId === s.offer?.gameId
    && offerNotice.turnId === s.offer?.turnId && offerNotice.revision === s.offer?.revision ? offerNotice.message : '';
  const tableError = tableNotice?.session === session && tableNotice.gameId === s.cardTable?.gameId
    && tableNotice.turnId === s.cardTable?.turnId && tableNotice.revision === s.cardTable?.revision ? tableNotice.message : '';
  if (s.phase === 'waiting') {
    body = `<section class="game-panel waiting-panel"><div class="eyebrow">ROOM ${s.code}</div>
      <h1>You’re on the list, ${escape(s.player.name)}<span class="brand-dot">.</span></h1>
      <p>${s.waitingAtResults ? 'That game has just finished.' : 'The current game is underway.'} ${s.cup?.status === 'active' ? 'This Cup’s seats are locked. You can join the next Cup or open game.' : 'Keep this open and you’ll join the next lobby automatically.'}</p>
      ${s.night.results?.length ? '<div class="actions"><button class="button outline" data-action="night-recap">View Game Night recap</button></div>' : ''}
    </section>`;
  } else if (s.mode === 'quizrace' && s.race && ['race-countdown', 'race', 'race-standings', 'finished'].includes(s.phase)) {
    if (host && replayPlaying(s)) loadRaceReplay(s);
    body = quizRaceView({...s, categoryName: categoryName(s.category)}, {host,canControl,icons,replayButtons,sending:raceAnswerIsPending(s),replaying:replayPlaying(s)});
  } else if (s.pausedAt) {
    body = `<section class="game-panel round-break">
      <span class="pause-mark">${icons('pause')}</span><div class="eyebrow">ROUND ON HOLD</div><h1>Timer paused<span class="brand-dot">.</span></h1>
      <div class="break-clock"><span class="timer" id="timer"></span><span>left in this round</span></div>
      <p>${s.selection !== undefined ? 'Your answer is locked in.' : canControl ? 'Tap Resume timer when everyone is ready.' : 'The round continues when the captain resumes.'}</p>
      ${canControl ? `<div class="actions"><button class="button primary" data-action="clock">${icons('play')} Resume timer</button></div>` : ''}
    </section>`;
  } else if (s.mode === 'bank' && s.bank) {
    body = bankView(s, {host, canControl, escape, icons, pending:bankActionIsPending(s)});
  } else if (s.mode === 'strike' && s.strike) {
    const strikeSession = session;
    body = strikeView(s, {host, canControl, escape, icons, now:Date.now() + offset,
      send:(path, command) => api('/' + strikeSession.code + path, command, strikeSession.key),
      rerender:() => { if (session === strikeSession && state?.mode === 'strike') render(state); },
      refresh:() => { if (session === strikeSession) refresh().catch(() => {}); }});
  } else if (s.mode === 'offer' && s.offer) {
    body = offerView(s, {host, canControl, escape, icons, pending:offerActionIsPending(s)});
  } else if (cardTableModes.includes(s.mode) && s.cardTable) {
    body = cardTableView(s, {host,canControl,escape,icons,pending:tableActionIsPending(s),selection:tableSelectionFor(s)});
  } else if (s.mode === 'slamdeck' && s.mainEvent) {
    const mainEventSession = session;
    body = mainEventView(s, {host, canControl, escape, icons, now:Date.now() + offset,
      send:(path, command) => api('/' + mainEventSession.code + path, command, mainEventSession.key),
      rerender:() => { if (session === mainEventSession && state?.mainEvent) render(state); }});
  } else if (s.mode === 'slamdeck' && s.slam) {
    body = slamDeckView(s, {host, canControl, escape, icons, pending:slamActionIsPending(s)});
  } else if (s.party && !(host && s.phase === 'finished' && sharedFinales.includes(s.mode))) {
    // A playing captain cannot cut these steps short while the TV is there (public/captain-controls.js).
    const heldForTv = !host && s.isCaptain && tvStepWithFallback(s.mode, s.phase) && !s.tvAway;
    body = partyView(s, { host, canControl: canControl && !heldForTv, escape, icons, reply: partyReply, pauseButton: heldForTv ? '' : pauseButton })
      + typingProgress(s, host)
      + (heldForTv ? `<p class="captain-tv-step" role="note">${escape(tvStepNote(s.mode, s.phase))}</p>` : '');
    const phaseTimer=phaseTimerField(s.mode,s.phase);
    if(phaseTimer && s.mode!=='bloodmoon' && !s.pausedAt && (!body.includes('id="timer"')||pauseButton)){
      // Catch Up's seconds are already at the top of the phone.
      const clock=body.includes('id="timer"')||!host&&s.phase==='catch-leg'?'':s.ends?'<span class="timer" id="timer" role="timer"></span>':'<strong>No timer</strong>';
      body=`<div class="round-pace phase-timer-bar">${clock?`<span>${escape(phaseTimer.label)}</span>`:''}${clock}${pauseButton}</div>`+body;
    }
    if(s.mode==='potato' && s.party.practice && s.phase==='party-potato' && canControl)body=`<div class="round-pace"><strong>Untimed practice · no winner or stars</strong><button class="button outline small" data-action="advance">End practice potato</button></div>`+body;

    if (s.phase === 'party-potato' && pauseButton) body = `<div class="round-pace">${pauseButton}</div>` + body;
    if (s.phase === 'party-potato' && !host && s.ends) timer = '<span class="timer potato-timer" id="timer"></span>';
    // Catch Up: the seconds left in a leg are on every phone, not only the TV.
    if (s.phase === 'catch-leg' && !host && s.ends) timer = '<span class="player-timer" aria-label="Time remaining"><span class="player-timer-label">TIME LEFT</span><span class="timer" id="timer"></span></span>';
  } else if (s.phase === 'lobby' && s.picker && s.gathering) {
    body = host ? gatherTv(s, { escape }) : gatherPhone(s, { escape, canDrive: s.isCaptain });
  } else if (s.phase === 'lobby' && s.picker) {
    body = host ? pickerTv(s, { escape, canDrive: true }) : pickerPhone(s, { escape, canDrive: s.isCaptain });
  } else if (s.phase === 'lobby') {
    body = lobbyView(s, { host, escape, icons, modeName, page: lobbyPage });
  } else if (s.mode === 'wheel' && ['ready', 'rolling'].includes(s.phase)) {
    body = wheelTurnView(s, { host, escape, icons, now: Date.now() + offset,
      team: ownTeam && s.playStyle !== 'individual' ? `<p class="your-team" style="--team:${ownTeam.color}">You’re on Team ${ownTeam.name}</p>` : '' });
  } else if (s.phase === 'ready' || s.phase === 'rolling') {
    const rolling = s.phase === 'rolling';
    const canRoll = board ? host || ownTeam?.id === team.id : canControl;
    const needsPath = board && !rolling && boardRequiresChoice(s.boardLength,team.position,team.pathChoice);
    const action = 'Roll the dice';
    const twisting = twistLive(s);
    const title = board ? `${escape(team.name)}’s turn` : rolling ? 'Dice in motion' : twisting ? 'Bank or ride?' : 'Roll for points';
    const status = rolling ? (board ? 'Watch the die drop through the tower.' : 'Rolling the dice…')
      : twisting ? (host ? 'Riders take the roll. Bankers score ×1 whatever it shows.' : 'Choose before the captain rolls.')
      : board ? needsPath ? (s.playStyle === 'individual' ? 'This piece is on the junction. Choose a lane, then roll.' : 'Your team is on the junction. Choose a lane, then roll.') : 'The die sets the move, base points, and question level. ' + (s.playStyle === 'individual' ? 'Everyone answers' : 'Every team answers') + ' the landing square’s genre.' : 'The dice set the multiplier for everyone’s correct answers.';
    body = `<div class="game-panel turn-panel board-turn">
      ${host ? (board ? boardView(s) : diceView(s)) : ''}
      <div class="turn-copy"><div class="eyebrow">${board ? 'TURN' : 'QUESTION'} ${s.index + 1} OF ${s.total}</div>
        <h1>${title}</h1>
        ${ownTeam && s.playStyle !== 'individual' ? `<p class="your-team" style="--team:${ownTeam.color}">You’re on Team ${ownTeam.name}</p>` : ''}
        <p role="status" class="turn-status">${status}</p>
        ${board ? teamList(rolling ? { ...s, teams: s.teams.map(entry => entry.id === s.activeTeam ? { ...entry, position: s.motion.from } : entry) } : s, ownTeam?.id) : ''}
        ${rally && !twisting ? '<div class="dice-rules"><span>2–6 <b>×1</b></span><span>7–10 <b>×2</b></span><span>11–12 <b>×3</b></span></div>' : ''}
        ${twistTurnPanel(s, { host })}
        ${needsPath ? `<div class="board-path-picker"><h2>Choose your route</h2><p>Both lanes rejoin before the finish. Which will you take?</p>
          <div class="board-path-options">${boardPathChoices.map(option => `<button class="board-path-option ${option.id}" type="button" data-action="board-path" data-path="${option.id}"
          ${!canRoll ? 'disabled' : ''}><b>${option.name}</b><small>${option.detail}</small></button>`).join('')}</div></div>` : ''}
        ${board && team.pathChoice && !rolling ? `<p class="board-route-selected">Route chosen: <strong>${team.pathChoice === 'power' ? 'Power Lane · ×2 points' : 'Question Trail · +4 spaces'}</strong></p>` : ''}
        ${!rolling && canRoll && !needsPath ? `<button class="button primary" data-action="roll">${icons(board ? 'dice-5' : 'dices')} ${action}</button>` : ''}
        ${board ? boardPrediction(s, host) : ''}
        ${!rolling && !canRoll ? `<p class="turn-wait">${board ? 'Waiting for ' + (s.playStyle === 'individual' ? '' : 'Team ') + escape(team.name) + ' to roll.' : 'Waiting for the captain to roll.'}</p>` : ''}
      </div></div>`;
  } else if (s.phase === 'score-break') {
    body = scoreBreakView(s, { host, canControl, escape, icons });
  } else if (s.phase === 'finished') {
    const winners = s.players.filter(player => rankOf(s.players, player) === 1);
    const winningTeams = s.teams.length ? s.teams.filter(team => s.teamWinners.includes(team.id)) : [];
    const title = board ? winningTeams.length === 1
        ? (s.playStyle === 'individual' ? escape(winningTeams[0].name) : 'Team ' + escape(winningTeams[0].name)) + ' wins the race!'
        : 'The race ends in a tie!'
      : s.playStyle === 'teams' ? winningTeams.length === 1 ? 'Team ' + escape(winningTeams[0].name) + ' wins!' : 'The teams are tied!'
      : winners.length === 1 ? escape(winners[0].name) + ' takes the crown!' : 'It’s a tie!';
    // The TV's winner banner already says so when speed decided first place.
    body = `<div class="game-panel results"><div class="eyebrow">FINAL RESULTS</div><h1>${title}</h1>
      ${host ? winnerBanner(s, escape) : playerFinish(s, escape)}
      ${['knockout','wayoff'].includes(s.mode) ? '<p class="status">Places follow survival. Players out together share a place.</p>'
        : speedBrokeTie(s.players) && !(host && !s.teams.length && speedBrokeTie(s.players.slice(0, 2))) ? '<p class="status">Level on points? The faster average places higher.</p>' : ''}
      ${board ? teamList(s, ownTeam?.id, true) : s.teams.length ? teamScoreboard(s.teams, ownTeam?.id) : ''}
      ${s.teams.length && (host || s.playerCount <= s.players.length) ? `<h2>${heartsOnly(s.mode) ? 'Every player' : 'Individual scores'}</h2>` : ''}
      ${host ? `<div class="podium">${standings(s.players)}</div>` : ''}
      ${host ? '' : ownAwardShelf(s.ownAwards, icons)}
      ${!host ? `<dl class="personal-scorecard"><div><dt>Rounds won</dt><dd>${s.player.wins} / ${s.index + 1}</dd></div><div><dt>Best streak</dt><dd>${s.player.bestStreak}</dd></div><div><dt>${ownTeam ? 'Your own rank' : 'Final rank'}</dt><dd>#${s.rank}</dd></div></dl>` : ''}
      ${!host && s.playerCount > s.players.length ? `<h2>${s.teams.length ? 'Top 10 players' : 'Top 10'}</h2>` : ''}${fullLeaderboard(s.players, 'Full standings')}${s.review.length ? reviewView(s.review, escape, formatNumber) : ''}<div class="actions">${canControl ? replayButtons(s, icons) : `<button class="button outline" data-action="leave">Back to home ${icons('arrow-right')}</button>`}</div>
      ${canControl ? '' : '<p class="status">Stay here if the captain or host starts a rematch.</p>'}</div>`;
  } else if(isEstimateShow(s.mode) && s.phase==='reveal' && s.estimateReveal){
    body=`<div class="game-panel so-close-broadcast"><div class="eyebrow">ROUND ${s.index+1}${s.mode==='wayoff'?` · ${s.stillIn} STILL IN`:` OF ${s.total}`} ${host ? '' : questionLevelBadge(s.question.difficulty)}</div><p class="so-close-reveal-prompt">${controllerOnly?'Round results':escape(s.question.prompt)}</p>${s.wayOut?`<div class="way-out" role="status">${s.wayOut.length?`<strong>WAY OFF!</strong> ${s.wayOut.map(row=>`<span class="way-out-player">${avatarView(row,escape)}${escape(row.name)}</span>`).join('')} ${s.wayOut.length===1?'is':'are'} out.${!host&&s.out?' That includes you.':''}`:`<strong>NOBODY IS OUT</strong> ${s.wayLevel?'Every guess was equally far.':'Not enough guesses to cut anyone.'}`}</div>`:''}${host?freeMissTvNote(s.freeMisses?.map(row=>row.name),escape):s.freeMiss?freeMissPhoneNote():''}<div id="so-close-frame" aria-live="polite"></div>${canControl?`<div class="actions so-close-reveal-actions"><button class="button outline" data-action="estimate-reveal-skip">Skip to results</button><button class="button primary" data-action="advance" hidden>${nextQuestionLabel(s)} ${icons('arrow-right')}</button></div>`:''}</div>`;
  } else if (s.phase === 'hearts') {
    const footer = canControl ? `<button class="button primary captain-next" data-action="advance">${nextQuestionLabel(s)} ${icons('arrow-right')}</button>` : '';
    body = host ? heartsShow(s, {escape, footer}) : heartsPhone(s, {footer});
  } else if (host && s.privateQuestions) {
    const revealed = s.phase === 'reveal';
    timer = !revealed && s.ends ? '<div class="tv-clock"><span class="timer" id="timer"></span><small>TIME LEFT</small></div>' : '';
    const response = !revealed ? `<progress id="response-progress" class="response-progress" value="${s.answered}" max="${Math.max(1, responseTarget(s))}" aria-label="Players who answered"></progress>` : '';
    body = `<div class="tv-round ${showdown ? 'showdown-round showdown-private' : ''}"><div class="game-panel question-panel">
      <div class="eyebrow">ROUND ${s.index + 1} OF ${s.total}</div>
      <h2>${revealed ? escape(s.showdownRound ? showdownRoundCopy(s) : 'Round complete') : 'Your question is on your phone'}</h2>
      <p>${showdown ? 'Answer privately. The side with the best average wins the round.' : 'Each player gets a different question on their phone.'}</p>
        ${s.boost > 1 ? '<p class="round-value"><strong>×2 this round</strong></p>' : ''}
      <div class="round-footer">${pauseButton}<button class="button primary" data-action="advance">${nextQuestionLabel(s)}</button></div>
      </div>${tvRoundHud(s, timer, response, host)}</div>`;
  } else {
    const revealed = s.phase === 'reveal';
    const locked = s.selection !== undefined;
    const sending = answerIsPending(s);
    const selection = s.selection ?? (sending ? submittingAnswer.option : undefined);
    const question = s.question;
    const special = ['estimate', 'order'].includes(question.type);
    const key = `${s.game}/${s.index}/${s.questionVersion ?? 0}`;
    if (draftKey !== key) {
      draftKey = key;
      draft = createDraft(question);
    }
    const base = question.basePoints;
    const bonusMax = s.ends && question.type !== 'estimate' ? board ? base * s.boardSpeed / 100 : s.scoring?.bonus : 0;
    const estimateStake = estimateRoundStake(s.mode);
    // The TV keeps to the question (owner, 22 December 2026: "too much that goes on the TV"): what a round is worth is
    // on the phones and the settings page, so here only a doubled round says so. So Close and Way Off, whose scoring is
    // unusual, explain it on their first question.
    const scoringLine = host && !(estimateStake && s.index === 0) ? s.boost > 1 ? '<p class="round-value"><strong>×2 this round</strong></p>' : ''
      : estimateStake ? `<p class="round-value"><strong>${estimateStake}</strong></p>` : base ? `<p class="round-value"><strong>${base.toLocaleString()} base ${base === 1 ? 'point' : 'points'}</strong>
      ${bonusMax ? `<span>Up to +${bonusMax.toLocaleString()} for speed</span>` : ''}${s.boost > 1 ? '<span>×2 this round</span>' : ''}</p>` : '';
    timer = !revealed && s.ends
      ? host ? '<div class="tv-clock"><span class="timer" id="timer"></span><small>TIME LEFT</small></div>'
        : '<span class="player-timer" aria-label="Time remaining"><span class="player-timer-label">TIME LEFT</span><span class="timer" id="timer"></span></span>'
      : '';
    const knockoutNote = s.knockoutNote === 'spared' ? 'That would have knocked everyone out, so nobody is out.' : s.knockoutNote === 'noguess' ? 'Nobody guessed. The decider is played again.' : '';
    const lifeInfo = knockout ? `${s.decider ? '<p class="knockout-decider" role="status"><strong>THE DECIDER</strong> Closest guess wins the game</p>' : ''}${knockoutNote ? `<p class="knockout-decider is-note" role="status">${knockoutNote}</p>` : ''}${revealed ? host ? freeMissTvNote(s.freeMisses?.map(row => row.name), escape) : s.freeMiss ? freeMissPhoneNote() : '' : ''}${host && s.deciderBoard?.length ? `<ol class="decider-board" aria-label="The finalists' guesses, furthest first">${s.deciderBoard.map((row, place) => `<li style="--place:${place}"${row.winner ? ' data-winner' : ''}>${avatarView(row, escape)}<span>${escape(row.name)}</span><b>${formatNumber(row.guess)}</b><small>${row.gap === 0 ? 'exactly right' : 'off by ' + formatNumber(row.gap)}${row.winner ? ' · WINNER' : ''}</small></li>`).join('')}</ol>` : ''}<p class="life-info">${host ? s.remaining + ' still in' : phoneHearts(s) + (s.knockedOut ? 'Knocked out!' : eliminated ? 'Out of lives · Spectating' : lifeLabel(s.player.lives) + ' left')}</p>` : '';
    const openEstimate = isEstimateShow(s.mode) && !revealed && !locked && !sending && !eliminated;
    // Pass on Danger (Spin the Wheel): this phone's own pass, never anyone else's.
    const passed = !host && Boolean(s.twist?.passed) && !locked && !sending;
    const passButton = !host && !eliminated ? dangerPassButton(s, { locked, sending }) : '';
    const answerStatus = eliminated ? 'Watch the rest of the game, then join the rematch.' : locked ? 'Answer locked in. Waiting for the reveal…' : sending ? 'Sending your answer…'
      : passed ? 'You passed. Tap an answer to play instead.' : twistCanPass(s) ? 'Answer, or Pass to keep your points safe.' : s.ends ? 'Tap your answer before time runs out.' : 'Choose an answer to lock it in.';
    const revealStatus = won ? (question.type === 'estimate' ? 'Closest guess!' : 'Correct!')
        + (showLiveScores && s.earned ? ` +${s.earned.toLocaleString()} ${s.earned === 1 ? 'point' : 'points'}.` : '')
      : s.freeMiss ? 'Away — free miss used. Nothing lost this time.'
      : knockout ? eliminated ? 'You’re out of lives.' : 'You lost a life.'
      : s.twist?.passed ? 'You passed: nothing won, nothing lost.'
      : locked ? question.type === 'estimate' ? 'Another guess was closer.' : 'Incorrect.' : 'Question closed.';
    const response = host && !revealed
      ? `<progress id="response-progress" class="response-progress" value="${s.answered}" max="${Math.max(1, responseTarget(s))}" aria-label="Players who answered"></progress>` : '';
    // Lettered buttons need no explaining on a phone: the line under them already says to tap one.
    const promptHelp = !revealed && special && (!host || s.index === 0 || question.type === 'order') ? `<p class="question-guide">${host && special ? 'On your phone: ' : ''}${isEstimateShow(s.mode) ? 'Swipe the number wheel or enter a number, then lock in your guess.' : answerGuide(question.type)[1]}</p>` : '';
    const passedReveal = revealed && Boolean(s.twist?.passed);
    const playerFeedback = !host && (revealed || locked || sending || eliminated || passed)
      ? `<div class="player-answer-feedback" role="status" data-feedback="${revealed ? won ? 'correct' : passedReveal ? 'passed' : 'incorrect' : eliminated ? 'spectating' : locked ? 'locked' : passed ? 'passed' : 'sending'}">
        <span class="feedback-mark" aria-hidden="true">${revealed ? won ? '✓' : passedReveal ? '–' : '!' : eliminated ? '•' : locked ? '✓' : passed ? '–' : '…'}</span>
        <span><strong>${revealed ? won ? question.type === 'estimate' ? 'Closest guess!' : 'Correct answer!' : passedReveal ? 'You passed' : 'Round complete' : eliminated ? 'Spectating' : locked ? 'Answer locked in' : passed ? 'You passed' : 'Sending your answer'}</strong>
        <small>${revealed ? [won ? showLiveScores && s.earned ? `+${s.earned.toLocaleString()} ${s.earned === 1 ? 'point' : 'points'}.` : 'Well done.' : revealStatus, showLiveScores ? `Total: ${s.player.score.toLocaleString()} pts.` : ''].filter(Boolean).join(' ') : eliminated ? 'You can watch the remaining rounds.' : locked ? 'You can relax while everyone else finishes.' : passed ? 'Nothing won or lost. Tap an answer to play instead.' : 'Hold on while we save your choice.'}</small></span>
        ${revealed && s.player.streak >= 2 ? `<span class="streak-tag">${s.player.streak} in a row</span>` : ''}
        ${revealed && won && showLiveScores && s.earned ? `<b class="points-pop" aria-hidden="true">+${s.earned.toLocaleString()}</b>` : ''}
      </div>` : '';
    body = `${host ? '<div class="tv-round' + (showdown ? ' showdown-round' : '') + '">' : ''}<div class="game-panel question-panel ${revealed ? 'is-reveal' : ''}" data-question-version="${s.questionVersion ?? 0}">
      <div class="eyebrow round-kicker"><span>${knockout && s.playerCount > 1 ? (s.decider ? 'THE DECIDER' : `ROUND ${s.level} OF 6 · QUESTION ${s.index + 1}`) : `${board ? 'TURN' : 'QUESTION'} ${s.index + 1} OF ${s.total}`}</span>
        <span>${escape(s.quizTitle || categoryName(question.category))}</span>${host ? '' : questionLevelBadge(question.difficulty)}</div>
      ${board || rally ? rollRecap(s) : ''}${board ? boardPrediction(s, host) : ''}${scoringLine}${twistQuestionBanner(s, { host })}${lifeInfo}
      ${ownTeam && s.playStyle === 'teams' ? `<p class="your-team" style="--team:${ownTeam.color}">Team ${escape(ownTeam.name)}${showdown ? ' · Captain ' + escape(ownTeam.captain) : ''}${showLiveScores ? ' · ' + ownTeam.score.toLocaleString() + (showdown ? (ownTeam.score === 1 ? ' round win' : ' round wins') : ' pts') : ''}</p>` : ''}
      <h2>${controllerOnly ? (revealed ? 'Answer revealed' : 'Look at the TV') : escape(s.question.prompt)}</h2>
      ${!host && revealed && s.showdownRound ? `<p class="showdown-phone-verdict">${escape(showdownRoundCopy(s))}</p>` : ''}${playerFeedback}${twistPhoneOutcome(s)}
      ${timer && !host ? '<div class="time-track" aria-hidden="true"><div id="time-fill"></div></div>' : ''}
      ${promptHelp}
      ${isEstimateShow(s.mode) ? soCloseView(question,{draft,selection,revealed,host,disabled:eliminated || sending,closest:s.closest,guesses:s.estimateGuesses},escape) : special ? specialAnswer(question, { draft, selection, revealed, host, disabled: eliminated || sending, closest: s.closest }, escape) : `<div class="answers ${s.question.options.length === 2 ? 'binary-answers' : ''}">${s.question.options.map((option, index) => `<button style="--answer:${colors[index]};--share:${s.breakdown && s.answered ? s.breakdown[index] * 100 / s.answered : 0}%" class="answer ${selection === index ? 'selected' : ''} ${revealed && s.question.correct === index ? 'correct' : ''}"
       data-dim="${revealed ? s.question.correct !== index : !host && selection !== undefined && selection !== index}" data-action="answer" data-option="${index}" ${!host && !revealed && s.removedOptions?.includes(index) ? 'data-removed="true" ' : ''}${host || revealed || locked || sending || eliminated || (!host && s.removedOptions?.includes(index)) ? 'disabled' : ''}>
      <strong>${'ABCD'[index]}</strong><span>${escape(option)}${revealed && s.question.correct === index ? '<b class="answer-tick" aria-hidden="true"> ✓</b>' : ''}</span>
      ${s.breakdown ? `<small class="answer-count"><b class="vote-share">${s.answered ? Math.round(100 * s.breakdown[index] / s.answered) : 0}%</b><span>${s.breakdown[index]} ${s.breakdown[index] === 1 ? 'vote' : 'votes'}</span></small>` : ''}${host && revealed ? s.picks ? pickCrowd(s.picks[index], escape, avatarView) : s.question.correct === index ? stageCrowd(s, escape, avatarView) : '' : ''}</button>`).join('')}</div>`}${passButton}
      ${revealed && s.question.source ? `<a class="question-source" href="${escape(s.question.source)}" target="_blank" rel="noopener noreferrer">Verified answer source</a>` : ''}
       ${host && s.liveGuesses ? '<div class="live-guesses" data-live-guesses aria-label="Guesses, live"></div>' : ''}<div class="round-footer">${host || openEstimate || playerFeedback ? '' : `<div class="round-status"><p class="status" role="status">${answerStatus}</p></div>`}
      ${pauseButton}
      ${canControl ? `<button class="button primary captain-next" data-action="advance">${nextQuestionLabel(s)} ${icons('arrow-right')}</button>` : ''}</div>
      </div>${tvRoundHud(s, timer, response, host)}${host ? '</div>' : ''}${revealed && board && showLiveScores ? `<div class="game-panel round-leaders"><h2>Race standings</h2>${teamList(s, ownTeam?.id, true)}</div>` : ''}
`;
  }
  // Let the winner play out in the ring before the next game's controls occupy the TV.
  const finishingMainEvent = s.mainEvent?.phase === 'finished' && s.mainEvent.showUntil > Date.now() + offset;
  const finale = !host && s.phase === 'finished' ? finaleStage(s.finale, Date.now() + offset) : 'full';
  if (finale !== 'full') {
    // The TV is still counting down: this phone gives nothing away before it does.
    finaleShown = `${s.code}/${s.game}/${finale}`;
    body = finalePhone(s, finale, { escape, icons, canControl, finish: playerFinish(s, escape) });
  } else if (s.phase === 'finished' && !host && onStage(s.mode) && !onePageResults(s) && !s.cup) {
    // A game with a results page of its own (Catch Up's sides, an untimed Hot Potato practice): still one screen.
    finaleShown = `${s.code}/${s.game}/full`;
    body += '<button type="button" class="hand-all" data-action="phone-results">All results</button>';
  } else if (s.phase === 'finished' && !host && onePageResults(s)) {
    finaleShown = `${s.code}/${s.game}/full`;
    const next = canControl && s.cup?.status !== 'active' && s.night.queue.length ? `<button class="button primary" data-action="night-next" ${queuedGameIssue(s.night.entries[0], playlistGroupSize(s)) ? 'disabled' : ''}>Next game: ${escape(modeName(nightEntryMode(s.night.entries[0])))}</button>` : '';
    body = phoneResults(s, { escape, avatarView, canControl, place: player => rankOf(s.players, player), awards: ownAwardShelf(s.ownAwards, icons), replay: replayButtons(s, icons), nextGame: next })
      + (s.cup ? cupView(s, {canControl,escape}) : '');
  } else if (s.phase === 'finished' && !replayPlaying(s) && !finishingMainEvent) {
    if (!host) finaleShown = `${s.code}/${s.game}/full`;
    // Phones keep the end short: the awards and Game Night planning are on the TV; a captain still gets
    // "Load next game" when a playlist is queued.
    const nextUp = gameNightView(s, { canControl, escape, icons, host });
    const cup = cupView(s, {canControl,escape});
    const upper = s.cup?.status === 'active' ? cup : cup + nextUp;
    const showNextFirst = Boolean(s.cup || s.night.queue.length);
    if (s.ceremony && host) {
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      ceremonyFrames = showdown ? showdownFrames(s.teams, s.awards) : revealFrames(s.players, s.awards);
      const playing = !reduced && !s.ceremony.skipped && currentFrame(s.ceremony, Date.now() + offset) >= 0;
      // A TV that shows no countdown lets the phones go straight to their results too.
      if (reduced && !s.ceremony.skipped && currentFrame(s.ceremony, Date.now() + offset) >= 0) api('/' + s.code + '/ceremony', { game: s.game }).catch(() => {});
      body = scoreReveal(playing, s) + `<div id="post-ceremony" ${playing ? 'hidden' : ''}>${showNextFirst ? upper : ''}
        ${body}${awardView(s.awards, escape, icons)}${showNextFirst ? '' : upper}</div>`;
    } else {
      body = (showNextFirst ? upper : '') + body + (host ? awardView(s.awards, escape, icons) : '') + (showNextFirst ? '' : upper);
    }
  } else if (readyTv) {
    // The ready screen says which game of the night this is itself; the full list is behind More.
  } else if (s.cup && ['lobby', 'waiting'].includes(s.phase)) {
    body += cupView(s, {canControl:canControl && s.phase === 'lobby',escape});
  } else if (['lobby', 'waiting'].includes(s.phase) && !s.picker && host) body += gameNightView(s, { canControl, escape, icons, host });
  const phaseKey = `${s.code}/${s.game}/${s.index}/${s.phase}${replayPlaying(s) ? '/replay' + s.raceReplay.id : ''}${s.pausedAt ? '/paused' : ''}${s.party?.holding || s.party?.type === 'fork' ? '/' + s.party.step : ''}${s.party?.showing === undefined ? '' : '/' + s.party.showing}`;
  const enter = renderedPhase !== phaseKey;
  // TV broadcast stings: the show's title card at kick-off, a band before the last round.
  const stingKind = enter ? stingFor(renderedPhase, s, host) : null;
  if (enter) playSting(stingKind, s, { reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    // The title card plays the game's own musical sting.
    onStart: () => { if (!soundEnabled) return; if (stingKind === 'title') {
      const recording = titleStingFor(s.mode);
      if (recording) playSfx(sound, recording, { volume: 0.5 });
      else playCue(sound, s.mode, 'finished');
    } else playCue(sound, s.mode, 'rolling'); } });
  const animateRoll = Boolean(boardDisplay && s.phase === 'rolling' && renderedPhase === `${s.code}/${s.game}/${s.index}/ready`);
  renderedPhase = phaseKey;
  // The same wheel carries on from the thumb that flicked it into the server's spin.
  const sameWheel = s.mode === 'wheel' && s.phase === 'rolling' && Boolean(app.querySelector('.wheel-turn'));
  const stage = enter && !animateRoll && !sameWheel ? null : app.querySelector('#board-stage, .wheel-frame');
  const backdrop = enter ? null : app.querySelector('.scene-backdrop');
  const focused = document.activeElement;
  const liveControls = !enter && captureLiveControls(app, s, host);
  // A correct guess or presence change must not replace the artist's canvas
  // mid-stroke: its bitmap, pointer capture and coordinate bounds belong to
  // this same authorised drawing turn. A new round/role never reuses it.
  const sketchCanvas = !enter && !host && s.mode === 'sketch' && s.phase === 'sketch-draw' && s.party?.drawing
    ? app.querySelector('canvas[data-sketch-interactive="true"]') : null;
  const sketchDraft = !enter && s.phase === 'sketch-draw' && app.querySelector('#sketch-guess-input');
  const sketchCaret = sketchDraft && sketchDraft === focused
    ? [sketchDraft.selectionStart, sketchDraft.selectionEnd, sketchDraft.selectionDirection] : null;
  // A room update from another player must not close a private brief or expose
  // one the player just hid. Dismiss the old brief when this player locks a name.
  const privatePanels = [];
  if (!host && !enter && s.party?.type === 'bloodmoon') {
    const previous = app.querySelector('.blood-game');
    if (previous && previous.getAttribute('data-night-choice') === (s.party.you?.pick ?? null)) {
      for (const selector of ['details.blood-role-card', 'details.blood-change-choice', 'details.blood-cipher']) {
        const panel = previous.querySelector(selector);
        if (!panel) continue;
        const controls = [...panel.querySelectorAll('summary, button')];
        privatePanels.push({ selector, open:panel.open, focusIndex:controls.indexOf(focused) });
      }
    }
  }
  // Re-rendering an unchanged live phase must not jump the player to the top
  // while they're reading a long ballot, writing an answer or drawing.
  const playerScroll = !enter && !host && !['lobby', 'waiting'].includes(s.phase) ? app.scrollTop : null;
  const handScroll = !enter ? app.querySelector('.ct-hand')?.scrollTop : 0;
  const tableFocus = !enter && focused?.closest('.ct-stage') ? {...focused.dataset} : undefined;
  const rosterScroll = enter ? 0 : app.querySelector('.players')?.scrollTop;
  const lobbyAction = !enter && s.phase === 'lobby' && app.contains(focused) && focused.matches('button[data-action]') ? focused.dataset.action : undefined;
  // The computer players' add buttons share one action: keep the remote on the same level after a press.
  const lobbyLevel = lobbyAction === 'computer-add' ? focused.dataset.level : undefined;
  const punchlineFocus = !enter && app.contains(focused) && focused.matches('[data-action="punchline-show"]')
    ? focused.dataset.showAction : undefined;
  const captainSelect = !enter && focused?.matches('#captain-form select') ? focused.value : undefined;
  const writing = !enter && focused?.matches('#bluff-form textarea')
    ? [focused.selectionStart, focused.selectionEnd] : undefined;
  const showProgress = ['sketch-draw','sketch-reveal','ready', 'rolling', 'question', 'hearts', 'reveal', 'score-break', 'party-teams', 'party-build', 'party-placed', 'party-judge', 'party-write', 'party-vote', 'party-reveal', 'spotlight-ready', 'spotlight-expert', 'spotlight-answer', 'spotlight-reveal', 'brain-question', 'brain-reveal', 'top-poll', 'top-guess', 'top-reveal', 'rare-write', 'rare-review', 'rare-reveal'].includes(s.phase) && s.total > 1;
  const caption = phaseCaption(s);
  const boost = s.boost > 1 && ['ready', 'rolling', 'question', 'reveal'].includes(s.phase)
    ? `<span class="score-boost">${icons('zap')} Double points</span>` : '';
  const mode = modes.find(([id]) => id === s.mode);
  const result = !host && s.phase === 'reveal' && !isEstimateShow(s.mode) ? won ? 'win' : s.selection !== undefined ? 'miss' : 'skip'
    : !host && s.phase === 'question' && s.selection !== undefined ? 'locked' : '';
  const completed = ['reveal', 'score-break', 'party-reveal','sketch-reveal'].includes(s.phase) ? s.index + 1 : s.index;
  // Knockout shows its six rounds rather than thirty dots.
  const levels = s.mode === 'knockout' && s.level;
  const track = showProgress ? levels ? `<div class="round-track" role="img" aria-label="Round ${s.level} of 6">
    ${Array.from({ length: 6 }, (_, index) => `<i class="${index < s.level - 1 ? 'done' : index === s.level - 1 ? 'current' : ''}"></i>`).join('')}</div>`
    : `<div class="round-track" role="img" aria-label="${completed} of ${s.total} rounds completed">
    ${Array.from({ length: s.total }, (_, index) => `<i class="${index < completed ? 'done' : index === s.index ? 'current' : ''}"></i>`).join('')}</div>` : '';
  // Once play starts, the TV is locked to the game: chrome hides until summoned.
  const immersive = host && !['lobby', 'waiting'].includes(s.phase);
  // The question games' stage is fetched from the lobby on, so the first question never appears without it.
  loadLiveArt(['lobby', 'waiting'].includes(s.phase) && !onStage(s.mode) ? undefined : s.mode, { controller: !host, ready: () => { refitQuestion(); placeRoomSign(); } });
  // While the lobby carousel is open, every screen wears the browsed game's look.
  const shownMode = s.phase === 'lobby' && s.picker ? s.picker.mode : s.mode;
  app.innerHTML = `<section class="game ${host ? 'host-screen' : 'player-only'} ${immersive ? 'immersive' : ''} ${onStage(s.mode) && (readyTv || !['lobby', 'waiting'].includes(s.phase)) ? 'stage-set' : ''} ${readyTv ? 'is-ready-tv' : host && s.phase === 'lobby' && !s.picker ? 'is-more-tv' : ''} ${!host && (onStage(s.mode) || ['lobby', 'waiting'].includes(s.phase)) ? 'one-screen' : ''} ${host && tvFocus ? 'tv-focus' : ''} ${enter ? 'phase-enter' : ''}" data-deck-key="${phaseKey}" data-phase="${s.phase}" data-paused="${Boolean(s.pausedAt)}" data-mode="${shownMode}" data-result="${result}" style="${shownMode === 'marble' ? launcherVariables(shownMode) : modeVariables(shownMode)}">${sceneBackdrop(shownMode, enter && (s.phase === 'finished' || result === 'win'))}${host && s.afterDark && s.phase !== 'lobby' && s.mode !== 'tracks' ? '<div class="tv-after-hours-badge" role="note">AFTER HOURS 18+</div>' : ''}<div class="game-top">
    <div class="screen-identity"><span class="screen-mode-icon" aria-hidden="true">${icons(mode[3])}</span>
      <div><div class="screen-mode-title">${s.phase === 'lobby' && s.picker ? (s.gathering ? 'Join the party' : 'Pick a game') : escape(s.quizTitle || (host && s.mode === 'classic' ? categoryName(s.category) : modeName(s.mode)))}</div>
      <div class="screen-status">${host && s.phase === 'lobby' && !s.picker && showIdentity(s.mode) ? `<span class="show-studio-label">${showIdentity(s.mode).studio}</span>` : ''}<span class="phase-caption">${caption}</span>${s.afterDark && s.phase !== 'lobby' ? '<span class="after-hours-tag">AFTER HOURS 18+</span>' : ''}
      ${s.cup?.status === 'active' ? `<span class="captain-tag">${escape(s.cup.name)} · ${s.cup.current+1}/${s.cup.slots.length}</span>` : ''}${s.isCaptain && s.phase !== 'lobby' && !s.captainChoices?.length ? '<span class="captain-tag">★ Captain</span>' : ''}${boost}
      ${host && ['lobby','finished'].includes(s.phase) ? '<span class="studio-publisher">A ROOKIE QUEST GAMES PRODUCTION</span>' : ''}
      ${host && !['lobby','waiting'].includes(s.phase) ? `<span class="tv-live-pill"><i aria-hidden="true"></i>JAMBALOOP LIVE · <span data-tv-connected>${s.connected}</span> PLAYERS</span>` : ''}</div></div></div>${track}
      <div class="game-controls">${host ? '' : timer + (s.phase !== 'lobby' || s.picker ? captainPassButton(s, {small:true}) : '')}
    ${host ? `<button class="button outline small tv-focus-toggle" data-action="tv-focus" title="Hide TV host controls while the captain runs the game" aria-pressed="${tvFocus}" aria-label="${tvFocus ? 'Exit TV focus' : 'TV focus'}">${icons('monitor-play', 'host-compact-icon')} <span>${tvFocus ? 'Exit TV focus' : 'TV focus'}</span></button>` : ''}
    ${host && !['lobby', 'waiting'].includes(s.phase) ? `<button class="button outline small room-tools-open" data-action="room-tools" aria-label="Room tools" aria-expanded="${roomToolsOpen}">${icons('users', 'host-compact-icon')} <span>Room tools</span></button>` : ''}
    ${host && s.phase !== 'lobby' ? `<button class="button outline small room-link" data-action="show-join" aria-label="Room ${s.code}">${icons('qr-code')} <span>Room ${s.code}</span></button>` : ''}
    ${host && s.mode !== 'bank' && !cardTableModes.includes(s.mode) && soundEnabled && (canReadAloud() || s.mode === 'debate') ? `<button class="button outline small" data-action="read-aloud" aria-pressed="${readQuestions}" title="${canReadAloud() ? 'Read the public question or debate choices on this TV' : 'Play recorded debate questions on this TV where available'}">${icons(readQuestions ? 'message-square-text' : 'message-square-off')} <span>Read questions ${readQuestions ? 'on' : 'off'}</span></button>` : ''}
    ${host && window.AudioContext ? `<button class="button outline small" data-action="sound" aria-pressed="${soundEnabled}" aria-label="Sound ${soundEnabled ? 'on' : 'off'}">${icons(soundEnabled ? 'volume-2' : 'volume-x')} <span>Sound ${soundEnabled ? 'on' : 'off'}</span></button>` : ''}
    ${host && ['lobby', 'waiting'].includes(s.phase) ? subtitlesButton('button outline small', icons('captions', 'host-compact-icon')) : ''}
    ${host && document.fullscreenEnabled ? `<button class="button outline small" data-action="fullscreen" aria-label="Fullscreen">${icons('maximize', 'host-compact-icon')} <span>Fullscreen</span></button>` : ''}
    <button class="button outline small room-safety-open" data-action="room-safety" ${s.contentSafety?.openReports ? `data-open-reports="${s.contentSafety.openReports}"` : ''} aria-label="Room safety${s.contentSafety?.openReports ? ', ' + s.contentSafety.openReports + ' open reports' : ''}">${host ? icons('shield-check', 'host-compact-icon') : '<span class="phone-utility-icon" aria-hidden="true"></span>'}<span>${host ? 'Room safety' : s.isCaptain ? 'Safety' : 'Report'}${s.contentSafety?.openReports ? ' (' + s.contentSafety.openReports + ')' : ''}</span></button>
    <button class="button outline small" data-action="leave" aria-label="Home">${host ? icons('house', 'host-compact-icon') : '<span class="phone-utility-icon" aria-hidden="true"></span>'}<span>Home</span></button></div>${host ? '<p class="small-host-note" role="note"><strong>This phone is acting as the TV.</strong> For a group, host on a laptop plugged into your TV instead.</p>' : ''}</div>
    <div class="connection-strip" id="reconnect-status" role="status" ${reconnecting ? '' : 'hidden'}>${connectionMessage(navigator.onLine)}</div>
    ${host && !['lobby', 'finished'].includes(s.phase) ? '<p class="stage-presence" id="stage-presence"></p>' : ''}
    ${(host || s.isCaptain) && !['lobby', 'finished', 'waiting'].includes(s.phase) && s.night.queue.length ? `<p class="live-lineup">Up next <strong>${modeName(s.night.queue[0]) || 'Unavailable game'}</strong>
      ${canControl ? '<button class="button outline small" data-action="night">Edit playlist</button>' : ''}</p>` : ''}
    ${host && roomToolsOpen && !['lobby', 'waiting'].includes(s.phase) ? roomToolsView(s, { escape, extra: `<div class="room-tools-row">${subtitlesButton()}</div>` + endGameView(s, { escape, confirming: endConfirming(s) }) }) : ''}
    ${s.phase === 'lobby' && !readyTv && (!host || s.picker) ? endedEarlyView(s, { escape, modeName }) + (s.picker ? awaySeatsView(s, { escape }) : '') : ''}
    ${!host && s.captainCover ? captainCoverView(s, { escape, confirming: coverConfirm?.session === session && coverConfirm.token === coverToken(s) }) : ''}${body}${!host && s.captainNotice && captainNoticeSeen !== captainNoticeKey(s) ? captainNoticeView(s, { escape }) : ''}${!host ? captainEndGameView(s, { escape, confirming: endConfirming(s) }) : ''}${!host && s.mode === 'board' && ownTeam && !['lobby', 'waiting', 'finished'].includes(s.phase) ? powerBar(s, ownTeam) : ''}<p class="error" id="game-error" role="alert">${escape(tableError || bankError || offerError || raceError || slamError(s))}</p></section>`;
  syncHandset(s, host);
  if (s.mode === 'shade' && !host && app.querySelector('.shade-picker')) bindShade(app, s.party);
  if (sketchCanvas) app.querySelector('canvas[data-sketch-interactive="true"]')?.replaceWith(sketchCanvas);
  for (const saved of privatePanels) {
    const panel = app.querySelector(saved.selector);
    if (!panel) continue;
    panel.open = saved.open;
    if (saved.focusIndex >= 0) {
      const controls = panel.querySelectorAll('summary, button');
      (controls[saved.focusIndex] ?? controls[0])?.focus({preventScroll:true});
    }
  }
  if (playerScroll !== null) app.scrollTop = playerScroll;
  if (handScroll && app.querySelector('.ct-hand')) app.querySelector('.ct-hand').scrollTop = handScroll;
  if (tableFocus?.action) [...app.querySelectorAll('.ct-stage button')].find(button =>
    ['action','cardId','targetId','colour'].every(field => button.dataset[field] === tableFocus[field]))?.focus({preventScroll:true});
  showAvatars();
  if (backdrop) {
    const nextBackdrop = app.querySelector('.scene-backdrop');
    // Presence updates keep the animation running. A different lobby game
    // can share the same phase and still needs its own background.
    if (backdrop.dataset.motif === nextBackdrop.dataset.motif) nextBackdrop.replaceWith(backdrop);
  }
  renderGraphics(s, stage, animateRoll);
  driveWheel(app, s, { now: () => Date.now() + offset, audio: () => session?.host && soundEnabled && !reconnecting && !document.hidden ? sound : undefined });
  // Bank's event effects follow accepted server revisions, never a receipt,
  // presence update or the first snapshot after opening/rejoining a room.
  const previousBank = renderedBank?.code === s.code && renderedBank.game === s.game ? renderedBank.bank : undefined;
  const bankMoment = animateBankChange(app.querySelector('.bank-stage'), previousBank, s.bank);
  renderedBank = s.bank ? {code:s.code, game:s.game, bank:s.bank} : undefined;
  const previousOffer = renderedOffer?.code === s.code && renderedOffer.game === s.game ? renderedOffer.offer : undefined;
  animateOfferChange(app.querySelector('.offer-stage'), previousOffer, s.offer);
  renderedOffer = s.offer ? {code:s.code, game:s.game, offer:s.offer} : undefined;
  const previousTable = renderedCardTable?.code === s.code && renderedCardTable.game === s.game ? renderedCardTable.table : undefined;
  const tableMoved = animateCardTableChange(app.querySelector('.ct-stage'),previousTable,s.cardTable);
  renderedCardTable = s.cardTable ? {code:s.code,game:s.game,table:s.cardTable} : undefined;
  const previousSlam = renderedSlam?.code === s.code && renderedSlam.game === s.game ? renderedSlam.slam : undefined;
  const slamMoment = animateSlamChange(app.querySelector('.sd-stage'), previousSlam, s.slam);
  renderedSlam = s.slam ? {code:s.code, game:s.game, slam:s.slam} : undefined;
  if (host && soundEnabled && slamMoment) playSfx(sound, 'card-slide', {volume:0.2});
  if (host && soundEnabled && tableMoved) playSfx(sound,'card-slide',{volume:0.18});
  if (host && soundEnabled && bankMoment?.cardChanged && ['correct', 'replaced'].includes(bankMoment.kind))
    playSfx(sound, 'card-slide', {volume:0.2});
  // Reveal beat: TV drum-roll and flare; phones hold their verdict to match.
  const held = stageReveal(app, s, { host, enter, ...(host && soundEnabled ? {
    onDrop: () => playSfx(sound, 'whoosh', { volume: 0.4 }), onFinalTwo: () => playSfx(sound, 'drumroll', { volume: 0.55 }) } : {}), onFlare: verdict => {
    if (host) { if (soundEnabled) { playSfx(sound, 'reveal', { volume: 0.5 }); playSfx(sound, 'correct', { volume: 0.35, at: 0.15 }); hostReaction(s, 1500); } }
    else if (verdict === 'win') celebrate(`${s.code}/${s.game}/${s.index}/round`, { source: app.querySelector('.game'), intensity: .22 });
  } });
  // Knockout: a held breath, then the hearts break on the TV and on each phone together. The answers come after.
  if (s.phase === 'hearts') playHearts(app, s, { enter, ...(host && soundEnabled ? {
    onHold: () => playSfx(sound, 'drumroll', { volume: 0.5 }),
    onHit: order => { if (order < 8) playChiptune(sound, 'hit'); },
    onKo: () => { playChiptune(sound, 'ko'); playSfx(sound, 'bell', { volume: 0.5, at: 0.9 }); hostReaction(s, 1500); },
    onSafe: () => playSfx(sound, 'correct', { volume: 0.4 }) } : {}) });
  if (host && enter && soundEnabled && s.phase === 'question') hostReaction(s, 600);
  celebrateMoment(s, host, enter, result, held);
  // Sofa distance: no in-game TV text below the height-relative floor.
  if (immersive && innerWidth > 760) enforceTvLegibility(app.querySelector('section.game'));
  // A question too tall for this screen (a host's own long quiz, or a notice above it) steps down until it fits.
  if (immersive && innerWidth > 760) fitHostQuestion(app);
  // Turnbuckle Tussle's reveal drops secondary card details, never text size, when a busy bout would leave the screen.
  if (immersive && innerWidth > 760) fitSlamReveal(app.querySelector('.sd-stage'));
  // The lobby's game card slides in from the side the switcher moved towards.
  if (s.phase === 'lobby' && lastLobbyMode && lastLobbyMode !== s.mode) {
    const order = openFirst(modes).map(([id]) => id);
    const step = (order.indexOf(s.mode) - order.indexOf(lastLobbyMode) + order.length) % order.length;
    const card = app.querySelector('.lobby-game');
    if (card) { card.style.setProperty('--swap-from', step <= order.length / 2 ? '1' : '-1'); card.classList.add('is-swapping'); }
  }
  lastLobbyMode = s.phase === 'lobby' ? s.mode : undefined;
  if (host) { if (s.phase !== 'question') liveShown.clear(); updateLiveGuesses(app, s); }
  // Catch Up: a frozen side's buttons come back by themselves when the freeze ends.
  if (s.mode === 'catchup' && s.party?.frozenFor > 0) setTimeout(() => app.querySelectorAll('.catch-button[disabled]').forEach(button => { button.disabled = false; }), s.party.frozenFor + 60);
  // Hot Potato, Find the symbol: the covered grid opens when the server takes taps again.
  if (s.mode === 'potato' && s.party?.frozenFor > 0) thawPotato(app, s.party.frozenFor - (Date.now() + offset - s.now));
  if(s.mode==='sketch')paintSketchBoard(s.party);
  if (host) showAnswerPage(app, {measure:true});
  syncRoomSign(s);
  // Tumble Tray: the TV's tray (3D, or flat for reduced motion) lives across renders and replays each stored drop.
  if (s.mode === 'edge' || gameViews.module('over-the-edge-view')) syncEdgeStage(app, s, { host, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches });
  // The welcome plays when the TV or the captain presses "Start the party".
  if (welcome && s.phase !== 'lobby') closeWelcome();
  if (guide && (s.phase !== 'lobby' || !s.briefing)) closeGuide();
  if (s.phase === 'lobby' && s.picker) bindPickerSwipe(app, direction => stepPicker(direction));
  // Hot Potato: the potato arcs from the old holder's seat to the new one.
  animatePotato(host?app:null, s.code+'/'+s.game, matchMedia('(prefers-reduced-motion: reduce)').matches);
  // Someone who joined part-way through waits for the next lobby: their phone draws no race, and never fetched
  // the race view's code, so there is no track to mount.
  const racing = s.mode === 'quizrace' && s.race && s.phase !== 'waiting';
  if (!racing && (race3d || race3dLoading)) disposeRace3d();
  // Pinfall Party: the TV's alley and animation, the phone's meters (public/strike-view.js).
  gameViews.module('strike-view')?.strikeAfterRender(app, s, {host, offset, audio: () => session?.host && soundEnabled && !reconnecting && !document.hidden ? sound : null});
  // Turnbuckle Tussle · Main Event: the TV's ring and house collection, the phone's clock (public/main-event-view.js).
  gameViews.module('main-event-view')?.mainEventAfterRender(app, s, {host, offset});
  if (host && s.phase === 'lobby' && s.mode === 'slamdeck' && s.slamFormat === 'main-event') {
    const houseSession = session;
    gameViews.module('main-event-view')?.mainEventLobby(s, (path, command) => api('/' + houseSession.code + path, command, houseSession.key));
  }
  if (racing) {
    raceTrackView?.dispose();
    const svgTrack=mountQuizRaceTrack(app);
    // A tap redraws the phone between two room updates: fill in the power notes now, not with the next one.
    if (!host) updateRacePowers(app, s);
    const stageSelector=host ? '.race-track-wrap' : '.race-driver-view';
    const stage=app.querySelector(stageSelector);
    const course=s.race.course??s.raceLength;
    const raceKey=[s.code,s.game,course,s.race.track,host?'broadcast':s.player?.id].join('/');
    if(!stage||race3d?.key!==raceKey&&race3dLoading!==raceKey) disposeRace3d();
    if(stage&&!race3d&&race3dLoading!==raceKey&&race3dFailed!==raceKey){
      race3dLoading=raceKey;
      const loader=host ? import('./race-3d.js').then(module=>module.mountRace3D)
                        : import('./race-driver.js').then(module=>module.mountRaceDriver);
      loader.then(mount=>{
        const activeStage=app.querySelector(stageSelector);
        if(race3dLoading!==raceKey||race3d||!activeStage)return;
        race3d=mount({key:raceKey,track:s.race.track,course,playerId:s.player?.id,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});
        race3d.attach(activeStage);
      }).catch(()=>{
        if(race3dLoading!==raceKey)return;
        disposeRace3d();
        race3dFailed=raceKey; // Unsupported graphics: keep the fallback and all answer controls.
      });
    }
    race3d?.attach(stage);
    // The TV holds its branded loading view until the first real 3D frame.
    // A failed import or a lost GPU can still show the playable SVG fallback.
    if (host && stage) stage.dataset.raceVisual=stage.dataset.race3d==='ready'?'ready':race3dFailed===raceKey || race3d?.ready===false?'fallback':'loading';
    raceTrackView={update:(...args)=>{
      if(!host) return race3d?.update(...args)||svgTrack.update(...args);
      if(!stage) return;
      try {
        if(race3d?.update(...args)) {
          if(stage.dataset.raceVisual!=='ready')stage.dataset.raceVisual='ready';
          return;
        }
      } catch {
        disposeRace3d(); race3dFailed=raceKey;
      }
      if(race3dFailed===raceKey || race3d?.ready===false){
        if(stage.dataset.raceVisual!=='fallback')stage.dataset.raceVisual='fallback';
        svgTrack.update(...args);
      }
    },dispose:()=>svgTrack.dispose()};
    raceSnapshotLocal=Date.now();
    if(!raceAnimationFrame) raceAnimationFrame=requestAnimationFrame(updateQuizRaceVisuals);
  }
  updateCeremony();
  updateScoreBreak(app, Date.now() + offset);
  if (enter) announcement.textContent = caption + (showProgress ? ' · ' + (s.index + 1) + ' of ' + s.total : '');
  const roster = rosterScroll && app.querySelector('.players');
  if (roster) roster.scrollTop = rosterScroll;
  if (lobbyAction) (lobbyLevel && app.querySelector(`button[data-action="computer-add"][data-level="${CSS.escape(lobbyLevel)}"]:enabled`)
    || app.querySelector(`button[data-action="${CSS.escape(lobbyAction)}"]:enabled`))?.focus({preventScroll:true});
  restoreLiveControls(app, liveControls);
  if (punchlineFocus) {
    const control = app.querySelector(`[data-action="punchline-show"][data-show-action="${CSS.escape(punchlineFocus)}"]:enabled`)
      ?? app.querySelector('[data-action="punchline-show"]:enabled, [data-action="advance"]:enabled');
    control?.focus({preventScroll:true});
  }
  if (captainSelect) {
    const select = app.querySelector('#captain-form select');
    if (select && Array.from(select.options).some(item => item.value === captainSelect)) {
      select.value = captainSelect;
      select.focus({ preventScroll: true });
    }
  }
  if (writing) {
    const textarea = app.querySelector('#bluff-form textarea');
    textarea?.focus({ preventScroll: true });
    textarea?.setSelectionRange(...writing);
  }
  // Other players solving a drawing update the shared count while this phone
  // is still typing. Keep its unsubmitted guess until its own attempt changes.
  if (sketchDraft && Number(sketchDraft.dataset.attempts) === s.party.guessesMade) {
    const input = app.querySelector('#sketch-guess-input');
    if (input) {
      input.replaceWith(sketchDraft);
      if (sketchCaret) {
        sketchDraft.focus({ preventScroll: true });
        sketchDraft.setSelectionRange(...sketchCaret);
      }
    }
  }
  updateSoCloseReveal(s);
  if (enter && /^(lobby|ready|question|reveal|score-break|finished|party-)/.test(s.phase)) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  // Run after the existing caret, private-panel and live-canvas restoration.
  screenTransitions.game(app, s, {host, replaying:replayPlaying(s)});
  // A fresh question stands alone for a few seconds before its answers (question-lead.js).
  updateLead();
  // Last of all: the whole page on this phone's screen.
  if (!host) fitPhone();
}

function updateSoCloseReveal(s=state){
  const target=document.querySelector('#so-close-frame');
  if(!target||!s?.estimateReveal||!isEstimateShow(s.mode)||s.phase!=='reveal'||!gameViews.need(s.mode)){
    soCloseRuler?.stop();
    lastSoCloseRound=undefined;
    return;
  }
  const at=Date.now()+offset;
  const frame=soCloseFrame(s.estimateReveal,at,prefersReducedMotion());
  const key=frame.kind+'/'+frame.shown+'/'+Boolean(frame.static);
  if(target.dataset.frame===key)return;
  target.dataset.frame=key;
  target.innerHTML=soCloseRevealView(s,frame,Boolean(session?.host),escape);
  if(session?.host)rulerMotion()?.attach(target.querySelector('[data-estimate-ruler]'),s,frame);
  else soCloseRuler?.stop();
  const done=frame.kind==='winner';
  if(done&&(session?.host?(s.estimateGuesses??[]).some(row=>row.won):s.answerCorrect))
    celebrate(`${s.code}/${s.game}/${s.index}/soclose`,{source:target.closest('.game'),intensity:session?.host?.8:.4});
  const actions=target.parentElement.querySelector('.so-close-reveal-actions');
  if(actions){actions.querySelector('[data-action="estimate-reveal-skip"]').hidden=done;actions.querySelector('[data-action="advance"]').hidden=!done;}
  const round=s.code+'/'+s.game+'/'+s.index+'/'+s.estimateReveal.starts;
  const fresh=lastSoCloseRound!==round||lastSoCloseCue===undefined;
  lastSoCloseRound=round;
  const cueKey=round+'/'+key;
  if(lastSoCloseCue!==cueKey){
    lastSoCloseCue=cueKey;
    // New mounts seek silently into an existing reveal. Needle clicks replace
    // the old repeated guess melody; the actual/winner still get their cues.
    if(session?.host&&soundEnabled&&frame.kind!=='guesses'
      &&(!fresh||(frame.kind==='opening'&&at-s.estimateReveal.starts<300)))playCue(sound,s.mode,'estimate-'+frame.kind);
  }
}

function updateCeremony() {
  if (!session?.host) return updateFinale();
  const frame = document.querySelector('#ceremony-frame');
  if (!frame || frame.parentElement.hidden || !state?.ceremony) return;
  const now = Date.now() + offset, index = currentFrame(state.ceremony, now), shown = ceremonyFrames[index];
  if (index < 0 || !shown) {
    frame.parentElement.hidden = true;
    document.querySelector('#post-ceremony').hidden = false;
    return;
  }
  const key = `${state.code}/${state.game}/${index}`;
  const elapsed = now - state.ceremony.starts - (state.ceremony.steps[index - 1] ?? 0);
  if (frame.dataset.index !== String(index)) {
    frame.dataset.index = index;
    frame.dataset.stage = shown.hold && elapsed < shown.hold ? 'hold' : 'told';
    frame.innerHTML = frameView(shown, escape, icons);
    if (soundEnabled && ceremonyOpened !== key) for (const [effect, volume] of ceremonySounds[shown.sound] ?? []) playSfx(sound, effect, {volume});
    ceremonyOpened = key;
  }
  if (elapsed < (shown.hold ?? 0)) return;
  frame.dataset.stage = 'told';
  if (ceremonyLanded === key) return;
  ceremonyLanded = key;
  if (soundEnabled) for (const [effect, volume] of ceremonyLands[shown.sound] ?? []) playSfx(sound, effect, {volume});
  if (shown.sound === 'winner') {
    if (soundEnabled) playCue(sound, state.mode, 'finished');
    celebrate(`${state.code}/${state.game}/finale`, { source: frame.closest('.game'), origin: 'sides' });
  }
}

/**
 * A phone at the end of a game: it redraws when the TV reads out this player's place and again when the winner is
 * named, and each award opens full screen as the TV gives it. An award waits until its winner puts it away.
 */
let finaleShown = '';
const awardsOpened = new Set();
const awardKey = award => `${state.code}/${state.game}/${award.id}`;
function updateFinale() {
  if (state?.phase !== 'finished') {
    if (awardDialog.open) awardDialog.close();
    return;
  }
  const now = Date.now() + offset, stage = finaleStage(state.finale, now);
  if (finaleShown !== `${state.code}/${state.game}/${stage}`) { finaleShown = `${state.code}/${state.game}/${stage}`; render(state); return; }
  if (awardDialog.open || document.querySelector('dialog[open]')) return;
  const live = state.finale && !state.finale.skipped;
  const due = (state.ownAwards ?? []).filter(award => !awardsOpened.has(awardKey(award)) && (live ? now - state.finale.starts >= award.at : stage === 'full'));
  if (due.length) openAward(due[0], due.length - 1);
}
function openAward(award, left = 0) {
  awardsOpened.add(awardKey(award));
  awardDialog.dataset.award = award.id;
  awardDialog.dataset.mode = state.mode;
  // The dialog sits outside the game's page, so it takes the game's own colours and fonts with it.
  const look = getComputedStyle(app.querySelector('.game') ?? app);
  awardDialog.style.cssText = modeVariables(state.mode);
  for (const name of ['--st-ink', '--st-trim', '--st-text', '--st-weight', '--id-bg1', '--id-bg2']) awardDialog.style.setProperty(name, look.getPropertyValue(name));
  awardDialog.innerHTML = awardMoment(award, state.player, { escape, icons, left });
  awardDialog.showModal();
  if (navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.([60, 50, 60, 50, 180]); } catch {}
}

/**
 * Hot Potato on the TV with Sound on: the music speeds up and climbs as the potato's time runs out, over a heartbeat
 * that quickens through the last thirty seconds. A pause holds the speed and stops the heartbeat. Untimed practice,
 * the break, the result and every other game play at normal speed.
 */
let heartbeatDue;
function potatoTension() {
  if (state?.phase !== 'party-potato' || !state.ends) { heartbeatDue = undefined; return paceMusic(1); }
  const remaining = Math.max(0, state.ends - (state.pausedAt || Date.now() + offset)) / 1000;
  paceMusic(tensionRate(1 - remaining * 1000 / (state.ends - state.opened)));
  if (state.pausedAt) { heartbeatDue = undefined; return; }
  // Beats are booked a quarter of a second ahead, so a busy moment on the TV does not make them stumble.
  const from = heartbeatDue === undefined || heartbeatDue < remaining - 1 ? remaining : Math.min(heartbeatDue, remaining);
  const to = heartbeatDue = Math.min(from, remaining - .25);
  for (const left of heartbeats(from, to)) playHeartbeat(sound, { at: remaining - left, tension: 1 - left / 30, quiet: musicIsDucked() });
}

function updateLead() {
  if (syncLead(app, state, Date.now() + offset) === 'opened' && session?.host && soundEnabled) playSfx(sound, 'card-place-1', { volume: 0.7 });
}

function updateTimer() {
  if (session?.host && soundEnabled) potatoTension();
  const timer = document.querySelector('#timer');
  if (!timer || !state) return;
  if(!state.ends){timer.textContent='No timer';timer.classList.remove('urgent');return;}
  // The clock is not running yet while the question stands alone: it waits at its full time.
  const remaining = Math.min(state.ends - state.opened, Math.max(0, state.ends - (state.pausedAt || Date.now() + offset)));
  const secondsLeft = Math.ceil(remaining / 1000);
  const timeLabel = state.phase === 'party-potato'
    ? Math.floor(secondsLeft / 60) + ':' + String(secondsLeft % 60).padStart(2, '0')
    : secondsLeft + 's';
  if (timer.textContent !== timeLabel) timer.textContent = timeLabel;
  timer.classList.toggle('urgent', !state.pausedAt && remaining < 5000);
  const fraction = Math.min(1, remaining / (state.ends - state.opened));
  const fill = document.querySelector('#time-fill');
  if (fill) fill.style.transform = `scaleX(${fraction})`;
  timer.closest('.tv-clock, .potato-stage-clock, .phase-timer-bar, .catch-clock')?.style.setProperty('--clock-fill', `${fraction * 100}%`);
  clockTension(timer.closest('.game'), { fraction, remaining, paused: Boolean(state.pausedAt), live: state.phase === 'question' });
  // A tick each second through the last ten on the TV, sharper in the last five, in every game with a clock.
  const tick = session?.host && soundEnabled ? everyday()?.clockTick(state, remaining) : undefined;
  if (tick) {
    const beat = `${state.game}/${state.index}/${state.phase}/${secondsLeft}`;
    if (beat !== lastQuestionTick) { lastQuestionTick = beat; playTick(sound, tick === 'urgent'); }
  }
  if (state.phase === 'party-potato') {
    potatoHeat(app, fraction);
    // A tick each second on the TV (sound is opt-in) until the heartbeat takes over (potatoTension).
    if (session?.host && soundEnabled && !state.pausedAt && remaining > 0) {
      const clockCall = potatoClockCall(lastPotatoLeft, remaining);
      lastPotatoLeft = remaining;
      if (clockCall) sayReaction(`react-potato-${clockCall}`, hostCalls()?.momentCalls.potato[clockCall]);
      if (secondsLeft !== lastPotatoTick) { lastPotatoTick = secondsLeft; if (secondsLeft > 30) playTick(sound); }
    }
  }
}
let lastPotatoTick;
let lastPotatoLeft;
let lastQuestionTick;

function boardPrediction(state, host) {
  const prediction = state.prediction;
  if (!prediction) return '';
  const { own, eligible, result, total, correct } = prediction;
  if (result && (host ? total : own)) return `<p class="board-forecast" role="status">${host
    ? `${correct} of ${total} predicted the roll`
    : `${own === result ? 'You called it!' : 'This time it rolled ' + result + '.'}`}</p>`;
  if (host && state.phase === 'ready') return '<p class="board-forecast" id="board-forecast"></p>';
  if (!eligible || state.phase !== 'ready') return '';
  return `<div class="side-prediction"><strong>Predict the roll</strong>
    <div><button class="button outline small" data-action="predict" data-guess="low" aria-pressed="${own === 'low'}">Low · 1–3</button>
    <button class="button outline small" data-action="predict" data-guess="high" aria-pressed="${own === 'high'}">High · 4–6</button></div>
    <small>${own ? 'Prediction saved' : 'For fun, alongside your quiz score.'}</small></div>`;
}

function updatePresence(s) {
  const tvConnected=document.querySelector('[data-tv-connected]');
  if (tvConnected && tvConnected.textContent !== String(s.connected)) tvConnected.textContent=String(s.connected);
  const presence = document.querySelector('#stage-presence');
  if (presence) {
    const bots = s.computerCount ?? 0;
    const label = `${s.connected - bots} connected${bots ? ' · ' + bots + ' computer' : ''}${s.waitingCount ? ' · ' + s.waitingCount + ' joining next game' : ''}`;
    if (presence.textContent !== label) presence.textContent = label;
  }
  const forecast = document.querySelector('#board-forecast');
  if (forecast) {
    const label = s.prediction?.total ? `${s.prediction.total} roll predictions locked in` : 'Other teams can predict the roll on their phones.';
    if (forecast.textContent !== label) forecast.textContent = label;
  }
}

function answerCount(state) {
  return state.mode === 'knockout' && state.phase === 'reveal' ? `${state.answered} answered · ${state.remaining} still in`
    : `${state.answered} of ${Math.max(state.answered, responseTarget(state))} answered`;
}

function setConnectionStatus(value) {
  if (value) handset?.disarm();
  if (value) promptReader.cancel();
  reconnecting = value;
  if (value) raceSound?.stop();
  const strip = document.querySelector('#reconnect-status');
  if (strip) {
    strip.hidden = !value;
    if (value) strip.textContent = connectionMessage(navigator.onLine);
  }
}

// A lobby can gain players while its host edits a playlist. Keep the draft,
// current selection and keyboard focus when eligibility changes.
function refreshPlaylistSize(next) {
  if (!dialog.open || playlistGroupSize(state) === playlistGroupSize(next)) return;
  const select = content.querySelector('#night-form [name="queuedMode"]');
  if (!select) return;
  rememberPlaylistPace();
  const selected = select.value;
  const focusIndex = [...content.querySelectorAll('button, select')].indexOf(document.activeElement);
  renderPlaylistEditor(next);
  const updated = content.querySelector('#night-form [name="queuedMode"]');
  if ([...updated.options].some(option => option.value === selected && !option.disabled)) updated.value = selected;
  const focused = content.querySelectorAll('button, select')[focusIndex];
  if (focused) (focused.disabled ? updated : focused).focus({preventScroll: true});
}

function receive(next, current) {
  if (current !== session || next.revision < (state?.revision ?? -1)) return;
  if (next.marblePreview) {
    location.replace('/marble-preview/room.html?room=' + encodeURIComponent(current.code));
    return;
  }
  offset = next.now - Date.now();
  setConnectionStatus(false);
  updateRacingSound(state, next);
  // A line that belongs to a screen the room has left ends with it, caption and all, before anything new is said.
  if (current.host) endOutlivedNarration({ intro: lobbyIntro, before: state, next });
  if (soundEnabled && current.host && state) {
    // During a race's action replay the results are not on screen yet, so the finish fanfare, music and
    // Vince's chequered-flag call wait for them: for sound, the replay is a phase of its own.
    // (By the server's flag, not the clock: at the moment it ends, the screen was still showing the replay.)
    const heard = s => s?.mode === 'quizrace' && s.raceReplay?.playing && ['finished', 'race-standings'].includes(s.phase) ? { ...s, phase: 'race-replay' } : s;
    const before = heard(state), after = heard(next);
    if (before.phase !== after.phase || state.index !== next.index) {
      const staged = stageable(next) && !prefersReducedMotion();
      if (!(isEstimateShow(next.mode) && next.phase==='reveal') && !staged && (!next.ceremony || matchMedia('(prefers-reduced-motion: reduce)').matches)) playCue(sound, next.mode, after.phase);
    }
    else if (next.mode === 'potato' && next.party?.passes > state.party?.passes) playCue(sound, next.mode, 'pass');
    soundMoments(before, after);
    raceCommentary(before, after);
    bloodmoonCommentary(state, next);
    showCommentary(state, next);
  }
  checkSettingsPage(next, current);
  if (dialog.open && state && !settingsPage?.sending && (state.game !== next.game || state.phase === 'lobby' && next.phase !== 'lobby')) dialog.close();
  if (current.host) finishLaunch(next, current);
  if (dialog.open && dialog.classList.contains('relic-guide-dialog') && (next.mode !== 'relicriot' || next.phase !== 'card-table' || state?.cardTable?.phase !== next.cardTable?.phase)) dialog.close();
  refreshPlaylistSize(next);
  if (state?.game !== next.game || state?.index !== next.index || next.phase === 'lobby' || next.party?.type === 'fork' && state?.party?.step !== next.party.step) partyReply = '';
  syncReplyDraft(next);
  // A game chosen from the lobby carousel: the TV introduces it out loud.
  const introduce = current.host && state?.phase === 'lobby' && state.picker && !next.picker && next.phase === 'lobby'
    && next.potatoStyle !== 'symbols'; // the recorded Hot Potato introduction explains the question version
  const browsed = Boolean(state?.picker && next.picker && state.picker.mode !== next.picker.mode);
  const welcomeMoved = current.host && (state?.welcome ?? null) !== (next.welcome ?? null);
  const briefingMoved = current.host && ((state?.briefing ?? null) !== (next.briefing ?? null) || (next.briefing && state?.mode !== next.mode));
  if (!current.host && (['playing', 'skipping'].includes(next.welcome) || next.phase === 'finished')) markReturning();
  // The public debate is visible on both screens. Record each draw once;
  // waiting spectators and repeated connection updates add no history.
  if (next.mode === 'debate' && next.phase.startsWith('debate-') && next.party?.historyId !== state?.party?.historyId)
    rememberQuestion(next.party?.historyId);
  state = next;
  if (current.host) restoreSound(); else quietController();
  prefetchGameViews(next);
  readQuestion(next);
  // Store only opaque question IDs, never answer keys or other players' data.
  rememberQuestion(next.question?.historyId);
  if (next.mode === 'bluff' && next.party?.prompt) rememberQuestion(questionHistoryId(next.party.prompt));
  if (next.mode === 'potato' && next.party?.question) rememberQuestion(questionHistoryId(next.party.question.prompt));
  if (!current.host) rememberQuestion(next.race?.own?.question?.historyId);
  if (next.party?.type === 'samepage' || next.mode === 'punchline' || next.mode === 'cards')
    rememberQuestion(next.party?.historyId);
  if (['spotlight', 'brain', 'gridgambit', 'catchup', 'edge'].includes(next.party?.type)) rememberQuestion(next.party.question?.historyId);
  if (['topanswers', 'moreless', 'rare'].includes(next.party?.type)) rememberQuestion(next.party.historyId);
  if(next.race) raceSnapshotLocal=Date.now();
  // The room is back after a "not found": the saved seat is an ordinary recent room again.
  if (!current.host && next.player && current.missingSince !== undefined) {
    delete current.missingSince;
    rememberPlayer({ ...current, missingSince: undefined });
  }
  if (!current.host && next.player && (current.name !== next.player.name || current.mode !== next.mode)) {
    Object.assign(current, { name: next.player.name, mode: next.mode });
    rememberPlayer(current);
  }
  const { now, revision, answered, connected, waitingCount, responseTarget, race, lockIns, lockCount, lockRight, liveGuesses, picker, settingUp, captainNews: news, ...stable } = next;
  // The lobby carousel glides in place; only opening or closing it re-renders.
  stable.pickerOpen = Boolean(picker);
  // Turnbuckle Tussle · Main Event: a phone compares what it shows, so another wrestler's lock-in, ringside call or
  // connection does not rebuild the buttons a player is about to tap (public/main-event-view.js, mainEventPhoneKey).
  const phoneKey = !current.host && next.mode === 'slamdeck' && next.mainEvent
    ? gameViews.module('main-event-view')?.mainEventPhoneKey?.(next, {host:false, canControl:Boolean(next.isCaptain), escape, icons, now:Date.now() + offset})
    : undefined;
  if (phoneKey !== undefined) stable.mainEvent = phoneKey;
  const raceSignature = race && { question:race.own?.question?.id, feedback:race.own?.feedback?.outcome, paused:race.paused, finished:race.finished };
  const lobbyStatus = next.phase === 'lobby' ? { connected } : undefined;
  const raceStable = next.mode==='quizrace' ? { ...stable, players: next.phase==='finished' ? stable.players : undefined, player: stable.player ? {...stable.player, score: undefined} : undefined } : stable;
  // Stroke updates paint directly into the existing canvas, preserving in-progress finger gestures.
  if(next.mode==='sketch'&&raceStable.party){
    raceStable.party={...raceStable.party,strokes:undefined};
  }
  // A phone that may be typing a reply is not redrawn when someone else replies (typing-progress.js).
  const nextSignature = JSON.stringify({ ...withoutReplyCounts(raceStable, current.host, Boolean(app.querySelector('.fork-pick[data-writing]'))), raceSignature, lobbyStatus,
    prediction: next.phase === 'ready' && current.host ? undefined : next.prediction });
  if (signature !== nextSignature) {
    signature = nextSignature;
    render(next);
  }
  showCaptainNews(next);
  const counter = current.host && document.querySelector('#host-answer-count');
  const countText = answerCount(next);
  if (counter && counter.textContent !== countText) { counter.textContent = countText; bumpCount(counter); }
  if (current.host) {
    const before = app.querySelectorAll('.lock-stamp').length;
    updateLockRail(app, next, escape, avatarView);
    updateLiveGuesses(app, next);
    if (soundEnabled && app.querySelectorAll('.lock-stamp').length > before) playSfx(sound, 'lockin', { volume: 0.5 });
  }
  if (introduce && !next.briefing && hasRecordedIntro(next.mode, next.playerCount)) {
    lobbyIntro = { code: next.code, game: next.game, mode: next.mode };
    toggleNarration(next.mode, next.playerCount);
  }
  if (!current.host && next.mode === 'quizrace') updateRacePowers(app, next);
  if (welcomeMoved) showWelcome(next.welcome);
  if (briefingMoved) showGuide(next);
  if (picker) {
    // The captain has started browsing: the welcome steps aside.
    if (welcome && picker.version !== welcome.version) { welcome.version = picker.version; welcomeAction('end'); }
    // Follow the room, except just after this screen moved it itself.
    // The TV ticks softly as the captain browses the games (sound on only).
    if (current.host && soundEnabled && browsed && Date.now() - lastTap > 500) playSfx(sound, 'ui-tap', { volume: 0.5 });
    if (Date.now() - lastLocalPick > 700) movePicker(app, picker.mode, escape, playlistGroupSize(next));
  }
  const responseProgress = document.querySelector('#response-progress');
  if (responseProgress) {
    responseProgress.max = Math.max(1, next.responseTarget);
    responseProgress.value = next.answered;
  }
  paintSettingUp(app, next, current.host ? 'tv' : next.isCaptain ? 'captain' : undefined);
  updatePresence(next);
  updateTypingProgress(app, next, current.host);
  if(next.mode==='sketch')paintSketchBoard(next.party);
  updateTimer();
}

// Max and Poppy react to the round on the TV (Sound on only): one short line,
// once per moment, never over another line, rotating through the variants.
// Their lines (duo-scripts.js) arrive once Sound is on (prefetchVoice); a moment before then simply has no line.
const hostCalls = () => onDemand.module('duo-scripts');
const reactionTurn = {};
let reactedAt;
/** Say the next variant of a reaction, unless someone is already talking. */
function sayReaction(prefix, variants, options = {}) {
  if (!soundEnabled || narrationPlaying() || !variants?.length) return;
  // `allowed` skips a variant whose words would be untrue at this moment; the rotation moves on to the next.
  // Hot Potato's Find the symbol asks nothing, so there a line about answers is skipped too.
  const asks = potatoCallsAllowed(variants, state?.potatoStyle);
  const allowed = variants.map((_, i) => (options.allowed?.[i] ?? true) && asks[i]);
  if (!allowed.some(Boolean)) return;
  let turn = reactionTurn[prefix] ?? -1;
  do turn = (turn + 1) % variants.length; while (!allowed[turn]);
  reactionTurn[prefix] = turn;
  const take = variants[turn];
  playScript(`${prefix}-${turn + 1}`, Array.isArray(take[0]) ? take : [take], options);
}

function hostReaction(s, delay) {
  if (s.mode === 'showdown' && s.teams[0]?.captain && s.phase === 'reveal') return;
  const kind = reactionFor(s);
  const moment = `${s.code}/${s.game}/${s.index}/${s.phase}`;
  if (!kind || reactedAt === moment) return;
  reactedAt = moment;
  // Knockout is called by Baz and Clive at ringside.
  const ringside = s.mode === 'knockout' && hostCalls()?.knockoutReactions[kind];
  const current = session, momentKey = commentaryMomentKey(s);
  setTimeout(() => {
    if (session !== current || !session?.host || reconnecting || document.hidden
      || commentaryMomentKey(state) !== momentKey) return;
    // The result of a question matters more than the opening line: a kick-off line still playing when everyone
    // answered quickly is cut short rather than the reaction being dropped (nothing ever overlaps).
    if (/^react-kickoff-/.test(narrationPlaying() ?? '')) stopGameCommentary();
    if (ringside) sayReaction(`react-ko-${kind}`, ringside); else sayReaction(`react-${kind}`, hostCalls()?.reactions[kind]);
  }, delay);
}

/** Board Race, Way Off, Catch Up and closest-number games: one call per public moment. */
function showCommentary(before, next) {
  const say = (prefix, calls, kind, delay = 600) => {
    const current = session, momentKey = commentaryMomentKey(next);
    return calls[kind] && setTimeout(() => {
      if (session !== current || !session?.host || reconnecting || document.hidden
        || commentaryMomentKey(state) !== momentKey) return;
      sayReaction(`react-${prefix}-${kind}`, calls[kind]);
    }, delay);
  };
  const entered = phase => next.phase === phase && before.phase !== phase;
  // Party games, the wheel and the dice: one line for the moment just reached.
  if ((before.game !== next.game || before.phase !== next.phase || before.index !== next.index) && narrationPlaying()?.startsWith('react-rivalry-')) stopGameCommentary();
  if (next.mode === 'showdown' && next.teams[0]?.captain) {
    const kind = showdownCall(before, next);
    if (kind) setTimeout(() => {
      if (!session?.host || state?.code !== next.code || state.game !== next.game || state.index !== next.index || state.phase !== next.phase) return;
      sayReaction('react-rivalry-' + kind, showdownCalls[kind], {recordedOnly:true});
    }, 300);
    return;
  }
  // The host's own pools arrive once Sound is on (prefetchVoice); until then there is nothing to say.
  const calls = hostCalls();
  if (!calls) return;
  const {boardCalls, wayoffCalls, catchupCalls, knockoutReactions, closeCalls, hostPoolFor} = calls;
  const moment = momentFor(before, next);
  if (moment) {
    // An After Hours room hears the adult variants once they are recorded; a Family room never does.
    const [game, kind, delay] = moment;
    const [prefix, lines] = hostPoolFor(next, game, kind);
    const current = session, momentKey = commentaryMomentKey(next);
    return lines?.length && setTimeout(() => {
      if (session !== current || !session?.host || reconnecting || document.hidden
        || commentaryMomentKey(state) !== momentKey) return;
      // Relic Riot's older calls say "hero": only the ones still true for this table may play.
      sayReaction(prefix, lines, {allowed:relicAllowedVariants(prefix, lines.length, state.cardTable)});
    }, delay);
  }
  if (next.mode === 'board' && next.game === before.game) {
    if (entered('finished')) return say('board', boardCalls, 'finish', 900);
    if (entered('question')) {
      if (next.motion?.reward) return say('board', boardCalls, 'corner');
      if (next.motion?.junction) return say('board', boardCalls, 'junction');
    }
    // A power-up played since the last update. What a 50/50 removed is never sent here.
    const was = id => before.teams?.[id];
    if (next.questionRefreshed && !before.questionRefreshed) return say('board', boardCalls, 'skip', 200);
    for (const team of next.teams ?? []) {
      if (team.halved && !was(team.id)?.halved) return say('board', boardCalls, 'half', 200);
      if (team.armed?.points && !was(team.id)?.armed?.points) return say('board', boardCalls, 'points', 200);
      if (team.powers?.fifty < was(team.id)?.powers?.fifty) return say('board', boardCalls, 'fifty', 200);
    }
  }
  if (next.mode === 'wayoff') {
    if (entered('finished')) return say('wayoff', wayoffCalls, 'winner', 900);
    if (next.wayOut && !before.wayOut) return say('wayoff', wayoffCalls, next.stillIn === 2 ? 'finaltwo' : 'out');
  }
  if (next.mode === 'catchup' && next.party) {
    if (entered('catch-result')) return say('catch', catchupCalls, next.party.result?.caught ? 'caught' : 'escaped');
    if (entered('catch-ready') && before.phase === 'catch-leg' && next.party.chasing) return say('catch', catchupCalls, 'target');
  }
  // Knockout's opening and final bells belong to Baz and Clive.
  if (next.mode === 'knockout' && before.phase === 'lobby' && next.phase !== 'lobby') return setTimeout(() => {
    if (state?.game === next.game && state.phase !== 'lobby') sayReaction('react-ko-opening', knockoutReactions.opening);
  }, 3000);
  if (next.mode === 'knockout' && entered('finished')) return setTimeout(() => {
    if (state?.game === next.game && state.phase === 'finished') sayReaction('react-ko-winner', knockoutReactions.winner);
  }, 2200);
  if (isEstimateShow(next.mode) && next.closest && !before.closest) {
    if (next.closest.distance === 0) say('close', closeCalls, 'exact', 900);
    else if (next.closest.count > 1) say('close', closeCalls, 'tie', 900);
  }
}

// Vince calls the race: the start, lead changes, close battles and the flag.
let raceCalledAt = 0;
/** Bloodmoon: Count Vesper narrates each public beat on the TV. */
function bloodmoonCommentary(before, next) {
  const kind = bloodmoonBeat(before, next);
  if (!kind) return;
  const current = session;
  setTimeout(() => {
    if (session !== current || !session?.host || state?.game !== next.game || state?.phase !== next.phase || state?.party?.night !== next.party.night) return;
    sayReaction(`react-count-${kind}`, hostCalls()?.bloodmoonCalls[kind]);
  }, 700);
}

function raceCommentary(before, next) {
  if (next.mode !== 'quizrace' || !next.race) return;
  const call = (kind, gap = 0) => {
    if (Date.now() - raceCalledAt < gap) return;
    raceCalledAt = Date.now();
    const lines = hostCalls()?.raceCalls[kind];
    sayReaction(`react-race-${kind}`, lines, { allowed: lines && raceCallsAllowed(lines, next.race.style) });
  };
  if (before.phase === 'race-countdown' && next.phase === 'race') return call('start');
  if (['finished', 'race-standings'].includes(next.phase) && ['race', 'race-replay'].includes(before.phase)) return setTimeout(() => call('finish'), 900);
  if (next.phase !== 'race' || before.phase !== 'race') return;
  // Power-ups: a new ram or boost anywhere on the track gets a call.
  const fresh = kind => next.race.racers.some(racer => racer.power === kind && before.race?.racers?.find(old => old.id === racer.id)?.power !== kind);
  if (fresh('rammed')) { if (soundEnabled) playSfx(sound, 'wrong', { volume: 0.4 }); return call('ram', 5000); }
  if (fresh('boost')) { if (!raceSound && soundEnabled) playSfx(sound, 'whoosh', { volume: 0.5 }); return call('boost', 5000); }
  if (fresh('blocked')) return call('blocked', 5000);
  if (fresh('miss')) return call('miss', 6000);
  // A long run of matches: flames on the TV, and Vince notices.
  if (next.race.racers.some(racer => racer.fire && !before.race?.racers?.find(old => old.id === racer.id)?.fire)) return call('fire', 8000);
  if (next.race.finalSprint && !before.race?.finalSprint) return call('sprint');
  if (next.race.racers.some(racer => racer.turbo && !before.race?.racers?.find(old => old.id === racer.id)?.turbo)) return call('turbo', 8000);
  const [first, second] = next.race.racers;
  const leaderBefore = before.race?.racers?.[0]?.id;
  const length = next.race.length || 1;
  if (first && leaderBefore && first.id !== leaderBefore && first.distance > length * 0.08) return call('lead', 9000);
  if (first && second && first.distance > length * 0.4 && first.distance - second.distance < length * 0.015) call('close', 20000);
}

let readQuestions = stored('jambaloop-read-aloud') === '1';
const promptReader = createPromptReader({
  speak: readAloud, stop: stopReading,
  remembered: () => { try { return sessionStorage.getItem('jambaloop-heard-round'); } catch { return null; } },
  remember: key => { try { sessionStorage.setItem('jambaloop-heard-round', key); } catch { /* Optional on restricted TVs. */ } },
  now: () => Date.now() + offset,
});
/**
 * The TV's voice lines are fetched only once they can be heard (public/view-loader.js): the host calls when Sound is
 * on, and the question reader with its recorded clips when Read questions is on as well. Phones never fetch them.
 */
function prefetchVoice() {
  if (!session?.host || !soundEnabled) return;
  onDemand.prefetch('host-calls');
  if (readQuestions) onDemand.prefetch('read-aloud');
}
// The question reader has arrived: read the question on screen now, if it is still open.
onDemand.onChange(({key, ok}) => { if (ok && key === 'public-prompt' && state) readQuestion(state); });
function readQuestion(next) {
  prefetchVoice();
  const enabled = session?.host && soundEnabled && readQuestions && !document.hidden && !reconnecting && !next?.pausedAt;
  // Until the reader is here nothing is read (rather than the device voice standing in for a recorded clip).
  const publicPrompt = onDemand.module('public-prompt')?.publicPrompt;
  promptReader.update(enabled && publicPrompt ? publicPrompt(next) : undefined, { enabled, expires: next?.ends });
}

/** The everyday sounds (everyday-sounds.js), fetched with Sound: phones, which stay silent, never load them. */
const everyday = () => onDemand.module('everyday-sounds');
/** Everything that begins with Sound: the effects are fetched and the room's music starts. */
function startSound() {
  onDemand.prefetch('everyday-sounds');
  preloadSfx(sound, ['ui-click', 'ui-tap', 'ui-switch', 'sketch-ding', 'lockin', 'reveal', 'correct', 'wrong', 'whoosh', 'drumroll', 'card-place-1', 'bank-coins', 'fanfare', 'cheer', 'bell', 'wheel', 'sizzle', 'dice-shake', 'dice-throw-1', 'dice-throw-2', 'card-slide']);
  if (!state) return playMusic('lobby');
  roomMusic(state);
  updateRacingSound(undefined, state);
}

/** The screens that make sound: the room's TV, and the home page of anything that isn't a phone. */
const soundScreen = () => session ? Boolean(session.host) : !smallScreen();
/**
 * Sound is on from the first press (owner direction, 22 December 2026: "it was too quiet"). Browsers allow none before
 * that. Turning it off lasts for the visit, through a refresh, an update and the trip to Marble Race and back.
 */
let soundRestored = false;
function restoreSound() {
  if (soundRestored) return;
  if (!window.AudioContext || !soundWanted() || !soundScreen()) return;
  soundRestored = true;
  sound ??= new AudioContext();
  wakeSound(sound, () => {
    if (soundEnabled || !soundScreen() || !soundWanted()) return;
    soundEnabled = true;
    startSound();
    if (session && state) render(state); else paintHomeSound();
  });
}
/** The Sound button, on the TV and on the home page. */
async function toggleSound() {
  soundEnabled = !soundEnabled;
  rememberSound(soundEnabled);
  if (soundEnabled) {
    sound ??= new AudioContext();
    await sound.resume();
    playCue(sound, state?.mode ?? 'classic', 'preview');
    playSfx(sound, 'ui-switch', { volume: 0.5 });
    startSound();
  } else {
    quietWheel();
    raceSound?.stop();
    stopMusic();
    stopGameCommentary();
  }
}
/** This screen has become somebody's controller, so it goes quiet. */
function quietController() {
  if (!soundEnabled) { soundRestored = false; return; }
  soundEnabled = false; soundRestored = false;
  quietWheel(); raceSound?.stop(); stopMusic(); stopGameCommentary();
}
/** The home page's own Sound button, for the screens that have sound. */
function paintHomeSound() {
  const button = document.querySelector('.nav-sound');
  if (!button) return;
  button.hidden = !window.AudioContext || smallScreen();
  button.setAttribute('aria-pressed', String(soundEnabled));
  button.setAttribute('aria-label', soundEnabled ? 'Sound on' : 'Sound off');
  button.innerHTML = `${icons(soundEnabled ? 'volume-2' : 'volume-x')} <span>${soundEnabled ? 'Sound on' : 'Sound off'}</span>`;
}
// Every press and every step of the remote is heard on the TV.
let lastTap = 0;
document.addEventListener('click', event => {
  if (!soundEnabled || !soundScreen()) return;
  const owed = everyday()?.pressSound(event.target);
  if (owed) playSfx(sound, owed[0], { volume: owed[1] });
}, true);
document.addEventListener('keydown', event => {
  if (!soundEnabled || !soundScreen() || !/^Arrow/.test(event.key) || event.target.closest?.('input:not([type="checkbox"], [type="radio"]), textarea')) return;
  if (Date.now() - lastTap < 90) return;
  lastTap = Date.now();
  playSfx(sound, 'ui-tap', { volume: 0.4 });
}, true);

/** The waiting room and the results have the house music; the game in view has its own. */
function roomMusic(s) {
  if (s.phase === 'finished') return playMusic('lobby', { quiet: true });
  if (s.phase !== 'lobby') return playMusic(musicFor(s.mode), { quiet: true, fallback: 'lobby' });
  if (s.gathering) return playMusic('lobby');
  playMusic(musicFor(s.picker?.mode ?? s.mode), { fallback: 'lobby' });
}

/** The TV's recorded effects and music for each moment of the show. */
function soundMoments(before, next) {
  const moved = before.phase !== next.phase || before.index !== next.index;
  // Music: the lobby theme under the lobby and carousel, the winners' theme at the end.
  // Each game has its own theme: it plays as the carousel lands on that game,
  // and carries on quietly underneath the whole game.
  if (next.phase === 'lobby') roomMusic(next);
  else if (next.phase === 'finished' && before.phase !== 'finished') {
    playMusic('finale', { loop: false, then: 'lobby' });
    playSfx(sound, 'fanfare', { volume: 0.5 });
    playSfx(sound, 'cheer', { volume: 0.45, at: 0.6 });
  } else if (next.decider && next.phase === 'question') playMusic('decider');
  else if (next.phase !== 'finished') roomMusic(next);
  // Each game's own effects: card events, reveals and counts the TV already shows.
  for (const [name, volume, at] of gameSfxFor(before, next)) playSfx(sound, name, { volume, at });
  // And the everyday ones: joining, readying up, answers going in, results.
  for (const [name, volume, at] of everyday()?.everydaySounds(before, next) ?? []) playSfx(sound, name, { volume, at });
  if (!moved) return;
  if (before.phase === 'lobby' && gameSfx[next.mode]) preloadSfx(sound, gameSfx[next.mode]);
  // The first question arrives under the title sting, so no whoosh there.
  if (next.phase === 'question' && next.index > 0) playSfx(sound, 'whoosh', { volume: 0.4 });
  // Warm the next game's sting while everyone is still in the lobby.
  if (next.phase === 'lobby') {
    const recording = titleStingFor(next.picker?.mode ?? next.mode);
    if (recording) preloadSfx(sound, [recording]);
  }
  // Real dice on the table: a shake as the roll starts, then the dice landing.
  if (next.phase === 'rolling' && ['board', 'dice'].includes(next.mode)) {
    playSfx(sound, 'dice-shake', { volume: 0.6 });
    playSfx(sound, 'dice-throw-' + (1 + next.index % 2), { volume: 0.7, at: next.mode === 'board' ? 2.2 : 0.9 });
  }
  // Cards going down: the trolley's track cards, and party answers being turned over.
  if (next.phase === 'party-placed') playSfx(sound, 'card-place-1', { volume: 0.7 });
  if (next.phase === 'party-reveal' && ['cards', 'punchline', 'tracks'].includes(next.mode)) playSfx(sound, 'card-slide', { volume: 0.6 });
  if (next.mode === 'potato' && !next.party?.practice && before.phase === 'party-potato' && next.phase !== 'party-potato') playSfx(sound, 'sizzle', { volume: 0.6 });
}

/** The game a tester's problem report is probably about: the one this room is playing, or none outside a room. */
function feedbackGame() {
  if (!session || !state) return undefined;
  if (state.phase === 'lobby' && state.picker) return state.gathering ? 'home' : state.picker.mode;
  return state.mode;
}

function showGameError(error) {
  const notice = document.querySelector('#game-error');
  if (notice) notice.textContent = error.message;
}

// Max and Poppy's welcome to Jambaloop. The room holds its state (playing,
// asking or skipping) so the TV, the captain's phone and everyone else agree.
let welcome;
// A phone that has seen the welcome or played a game is a returning player.
const returningKey = 'jambaloop-returning';
const isReturning = () => { try { return localStorage.getItem(returningKey) === '1'; } catch { return false; } };
const markReturning = () => { try { localStorage.setItem(returningKey, '1'); } catch {} };

function welcomeAction(action) {
  if (!session || !state) return Promise.resolve();
  return api('/' + session.code + '/welcome', { action, game: state.game }).catch(() => {});
}

/** TV: follow the room's welcome state, including captain skip and replay. */
function showWelcome(to) {
  closeWelcome();
  if (!to) return;
  const room = { code: state.code, qr: state.qr };
  const onSkip = () => welcomeAction('skip');
  const onEnd = () => welcomeAction('end');
  function showScenes() {
    const show = openWelcome(document.body, room, { onSkip, onTour: () => welcomeAction('tour') });
    welcome = show;
    show.version = state.picker?.version;
    if (to === 'playing') {
      playWelcome({ onLine: (index, [, , scene]) => show.scene(scene), onDone: onEnd });
    } else if (to === 'asking') {
      show.scene('back');
      playScript('welcome-back', welcomeBack);
    } else if (to === 'skipping') {
      show.scene('skip');
      const pick = Math.floor(Math.random() * skipQuips.length);
      playScript(`skip-${pick + 1}`, skipQuips[pick], { onDone: onEnd });
    }
  }
  if (to !== 'playing' || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    showScenes();
    return;
  }
  stopNarration();
  welcome = openFilmGuide(document.body, 'welcome', 'Jambaloop', {
    onSkip, onEnd, onFallback: showScenes, onMusic: muteMusicForFilm, room,
  });
  welcome.version = state.picker?.version;
}

// The chosen game's "how to play" guide, on the TV. The room holds its state.
let guide;
const briefingAction = action => session && state ? api('/' + session.code + '/briefing', { action, game: state.game }).catch(() => {}) : Promise.resolve();
const briefingKey = s => s ? `${s.code}/${s.game}/${s.mode}/${s.briefing ?? ''}` : '';
function showGuide(s) {
  closeGuide();
  if (!s.briefing) return;
  // The guide's scenes and script arrive on demand (the lobby prefetches them on the TV). If they are still on their
  // way, the guide starts when they arrive, provided the room is still on the same briefing; if they cannot be
  // fetched, the briefing ends instead of leaving the room waiting.
  const guideModule = onDemand.module('guide-show');
  if (!guideModule) {
    const wanted = briefingKey(s), current = session;
    onDemand.retry('guide').then(() => {
      if (session === current && session?.host && !guide && briefingKey(state) === wanted) showGuide(state);
    }, () => { if (session === current && briefingKey(state) === wanted) briefingAction('end'); });
    return;
  }
  const {guideForRoom, hasRecordedGuide, openGuide, openWrittenGuide} = guideModule;
  const {script, recordingKey, illustrated} = guideForRoom(s);
  if (!script) { briefingAction('end'); return; }
  const mode = s.mode;
  const panel=mode==='rare' && s.rareScoring==='panel';
  const onSkip = () => briefingAction('skip');
  const onEnd = () => briefingAction('end');
  const showCurrentRules = () => {
    stopNarration();
    guide = openWrittenGuide(document.body, mode, {onSkip, script:illustrated ? script : undefined});
  };
  const playScenes = () => {
    if (!hasRecordedGuide(recordingKey, script)) return showCurrentRules();
    guide = openGuide(document.body, mode, { script, recordingKey, onSkip });
    guide.line(0);
    playScript(recordingKey, script, { onLine: index => guide?.line(index), onDone: onEnd });
  };
  if (illustrated || !hasFilm(mode) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    playScenes();
    return;
  }
  stopNarration();
  guide = openFilmGuide(document.body, mode, modes.find(([id]) => id === mode)[1], {
    // If the current film cannot play, don't start a different guide that looks like an older cut.
    onSkip, onEnd, onFallback: showCurrentRules, onMusic: muteMusicForFilm,
    scoreSetting: mode === 'rare' ? (panel ? 'UK panel scoring' : 'Room scoring') : '',
  });
}
function closeGuide() {
  if (!guide) return;
  if (/^guide-/.test(narrationPlaying() ?? '')) stopNarration();
  guide.close();
  guide = undefined;
}

function closeWelcome() {
  if (isWelcomeNarration()) stopNarration();
  welcome?.close();
  welcome = undefined;
}

// The game in front of the shelf on this screen (it can be a step ahead of the room).
const centredPick = () => app.querySelector('.picker-carousel .carousel-card[aria-current]')?.dataset.mode ?? state?.picker?.mode;
let lastLocalPick = 0;

/** One step along the shelf: move here at once, then tell the room. */
function stepPicker(direction) {
  if (!state?.picker) return;
  const next = stepMode(centredPick(), direction);
  lastLocalPick = Date.now();
  movePicker(app, next, escape, playlistGroupSize(state));
  browseTo(next);
}

/** Move the lobby carousel for every screen in the room. */
function browseTo(mode) {
  if (!session || !state?.picker) return;
  api('/' + session.code + '/browse', { mode, game: state.game }).catch(showGameError);
}

/** The topic a game's settings page opens on: the room's own for the game already chosen, otherwise the usual one. */
const openingCategory = mode => mode === state.mode ? state.category : partySettings(mode, state.theme).category;

async function chooseMarble(button) {
  if (!session || !state?.picker || centredPick() !== 'marble') return;
  const current = session, game = state.game;
  button.disabled = true;
  try {
    await api('/' + current.code + '/marble/enter', {
      game, lobbyVersion:state.lobbyVersion, pickerVersion:state.picker.version,
    }, current.key);
    // The shared room update sends the TV and every joined phone to the race.
  } catch (error) {
    if (session === current && state?.game === game) {
      if (button.isConnected) button.disabled = false;
      showGameError(error);
    }
  }
}

// ---- The TV's sealed copy of its room (room-handover.js on the server) ----
// The TV holds the latest copy, in memory and in storage, and offers it back after a server restart.
// Only the TV asks for it; phones wait while the room recovers or the host reviews After Hours.
const keeper = createRoomKeeper(() => session, response => noteBuild(watchBuild, response), confirmAdultAccess);

function askForKeep() {
  if (state && !reconnecting) {
    clearRoomRecoveryNotice(app);
    keeper.ask();
  }
}

function bringBack(current) {
  return keeper.restore(current, result => {
    if (result === 'confirmation-required') {
      showRoomRecoveryNotice(app, {
        onRetry:() => { if (session === current && keeper.retryConfirmation(current)) bringBack(current); },
        onHome:() => { if (session === current) leave(); },
      });
    } else if (result === 'expired') {
      clearRoomRecoveryNotice(app);
      connectionError(Object.assign(new Error('Room not found. Check the code and try again.'), {status:404}), current);
    } else if (result === 'restored') { clearRoomRecoveryNotice(app); nextConnect = 0; refresh(); }
  });
}

function connectionError(error, current) {
  if (current !== session) return;
  // The server has restarted without this room: the TV brings it back, and everyone else waits.
  if ((error.status === 404 || error.restoring) && bringBack(current)) {
    setConnectionStatus(true);
    return;
  }
  if ([403, 404].includes(error.status)) {
    // Room not found: keep the saved seat for the TV's 20-minute restore window. A refused key is forgotten.
    if (!current.host) error.status === 404 ? keepPlayerAfterMissing(current.code) : forgetPlayer(current.code);
    leave();
    if (error.code === 'seat-moved') return void seatMoved(current.code);
    openDialog(current.host ? 'host' : 'join', current.code);
    content.querySelector('.error').textContent = error.message;
  } else {
    setConnectionStatus(true);
    if (!state) {
      const status = app.querySelector('[role="status"]');
      if (status) status.textContent = 'Reconnecting to this room…';
    }
  }
}

async function refresh() {
  if (!session || pending) return;
  const current = session;
  pending = true;
  lastPoll = Date.now();
  let next;
  try {
    next = await api('/' + current.code);
  } catch (error) {
    connectionError(error, current);
    return;
  } finally {
    pending = false;
  }
  try { receive(next, current); } catch (error) { showUpdateFault(error); }
}

// An update this screen could not draw is not a lost connection: the room strip must not say "Reconnecting"
// and the live stream must not be dropped for it. Report it, and draw the next update from scratch.
function showUpdateFault(error) {
  signature = undefined;
  console.error('Jambaloop could not draw a room update:', error);
}

async function connect() {
  if (!session || stream) return;
  const current = session;
  const controller = new AbortController();
  let pollOnlyUntil = 0;
  stream = controller;
  streamReady = false;
  lastUpdate = Date.now();
  try {
    const headers = { 'x-game-key': current.key, ...(!current.host && { 'x-says-here': '1' }) };
    const response = await fetch('/api/rooms/' + current.code + '/live', {
      headers,
      signal: controller.signal,
    });
    noteBuild(watchBuild, response);
    if (!response.ok || !response.body) {
      if (response.status === 409) {
        const seconds = Number(response.headers.get('retry-after'));
        pollOnlyUntil = Date.now() + (seconds > 0 ? seconds : 5) * 1000;
      }
      await response.body?.cancel();
      await refresh();
      return;
    }
    await readRoomStream(response, () => current === session && stream === controller, message => {
      if (message.$keep) keeper.hold(current.code, message.$keep);
      else receive(message, current);
    }, () => { streamReady = true; lastUpdate = Date.now(); }, showUpdateFault);
  } catch {
    if (current === session) {
      setConnectionStatus(true);
      await refresh();
    }
  } finally {
    if (stream === controller) {
      controller.abort();
      stream = undefined;
      if (current === session && !pollOnlyUntil) setConnectionStatus(true);
      nextConnect = pollOnlyUntil || Date.now() + 800 + Math.random() * 1200;
    }
  }
}

function showDemo(mode, step, feedback) {
  practice = { mode, step, feedback };
  content.innerHTML = demoView(practice, modeVariables(mode), escape);
  content.querySelector('h2').tabIndex = -1;
  content.querySelector('h2').focus();
}

function showPractice(type, types = practice?.types) {
  const sample = samples[type] ?? samples.choice;
  practice = { sample, draft: createDraft(sample), types };
  content.innerHTML = practiceView(practice, escape);
  content.querySelector('h2').id = 'dialog-title';
}

function editorContext(editor) {
  if (content.contains(editor) && practice) {
    return { question: practice.sample, value: practice.draft, save: value => { practice.draft = value; } };
  }
  if (state?.phase === 'question') return { question: state.question, value: draft, save: value => { draft = value; } };
}

// Share where the wheel is (a few times a second) so the TV can show it turning.
let draftSentAt = 0;
let draftTimer;
function shareDraft(value) {
  if (!session || session.host || state?.phase !== 'question' || state.question?.type !== 'estimate' || state.selection !== undefined) return;
  clearTimeout(draftTimer);
  const { code, key } = session;
  const { game, index, questionVersion = 0 } = state;
  const send = () => { draftSentAt = Date.now(); api('/' + code + '/draft', { game, index, questionVersion, value }, key).catch(() => {}); };
  const wait = 220 - (Date.now() - draftSentAt);
  if (wait <= 0) send(); else draftTimer = setTimeout(send, wait);
}

/** The TV's live board: one tile per player, each number counting through every value to where their wheel is. */
const liveShown = new Map();
let liveFrame;
function updateLiveGuesses(root, s) {
  const board = root.querySelector('[data-live-guesses]');
  if (!board || !s.liveGuesses) return;
  const { rows, count } = s.liveGuesses;
  const ids = rows.map(row => row.id).join(',');
  if (board.dataset.ids !== ids) {
    board.dataset.ids = ids;
    board.innerHTML = rows.map(row => `<div class="live-guess" data-live="${escape(row.id)}">${avatarView(row, escape)}<span>${escape(row.name)}</span><b></b></div>`).join('')
      + (count > rows.length ? `<div class="live-guess live-more">+${count - rows.length} more</div>` : '');
    showAvatars();
  }
  const unit = s.question?.unit;
  for (const row of rows) {
    const tile = board.querySelector(`[data-live="${CSS.escape(row.id)}"]`);
    if (!tile) continue;
    tile.toggleAttribute('data-locked', row.locked);
    tile.dataset.target = row.value;
    if (!liveShown.has(row.id)) liveShown.set(row.id, row.value);
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paint = () => {
    let moving = false;
    for (const tile of board.querySelectorAll('[data-live]')) {
      const target = Number(tile.dataset.target);
      let shown = liveShown.get(tile.dataset.live) ?? target;
      const gap = target - shown;
      // Count through every number when close; take bigger strides only to catch up.
      if (gap) { shown = still ? target : shown + Math.sign(gap) * Math.max(1, Math.floor(Math.abs(gap) / 12)); moving ||= shown !== target; }
      liveShown.set(tile.dataset.live, shown);
      const text = formatNumber(shown, unit);
      const label = tile.querySelector('b');
      if (label.textContent !== text) label.textContent = text;
    }
    liveFrame = moving && board.isConnected ? requestAnimationFrame(paint) : undefined;
  };
  if (!liveFrame) paint();
}

function setEditorNumber(editor, value) {
  editor.querySelector('[data-number]').value = value;
  const context=editorContext(editor);
  context?.save(value);
  if (app.contains(editor)) shareDraft(value);
  const rows=editor.querySelector('[data-so-close-rows]');
  if(rows && context) rows.innerHTML=numberWheelRows(context.question,value);
}

// A resized window (or leaving fullscreen) changes what fits, and so does a display font that arrives after the
// first draw (its letters are wider than the fallback's): measure the host's question card again.
let questionRefit = 0;
const refitQuestion = () => { cancelAnimationFrame(questionRefit); questionRefit = requestAnimationFrame(() => {
  const game = app.querySelector('section.game.immersive');
  if (!game || innerWidth <= 760) return;
  // Answers waiting for their page are sized with the rest, or they would come up too small.
  for (const card of game.querySelectorAll('[data-answer-pages] > [hidden]')) card.hidden = false;
  // Text raised to the old screen's reading floor goes back to its own size first, then to the new floor.
  for (const element of game.querySelectorAll('[data-tv-legible]')) { element.style.fontSize = ''; delete element.dataset.tvLegible; }
  enforceTvLegibility(game);
  fitHostQuestion(app);
  fitSlamReveal(game.querySelector('.sd-stage'));
  showAnswerPage(app, {measure:true});
}); };
addEventListener('resize', refitQuestion);
document.fonts?.addEventListener?.('loadingdone', refitQuestion);
// Moving to a number field stops the wheel before the first digit: typing into a field the wheel is still
// rewriting would put the new digits on the end of its number.
document.addEventListener('focusin', event => { if (event.target.matches?.('[data-number]')) stopRulerCoast(); });
document.addEventListener('input', event => {
  if (event.target.matches('#bluff-form textarea')) { partyReply = event.target.value; keepReplyDraft(state, partyReply); }
  if (event.target.id === 'topic-search') {
    renderCategories();
    return;
  }
  const editor = event.target.closest('[data-editor="estimate"]');
  if (!editor) return;
  const context = editorContext(editor);
  if (!context) return;
  stopRulerCoast();
  const value = event.target.valueAsNumber;
  if (event.target.validity.valid && Number.isSafeInteger(value)) {
    setEditorNumber(editor,value);
  }
});

document.addEventListener('wheel', event => {
  const target = event.target.closest('[data-ruler], [data-so-close-rows], .number-scroller');
  if (!target || !event.deltaY) return;
  const editor = target.closest('[data-editor]');
  const context = editorContext(editor);
  if (!context) return;
  event.preventDefault();
  stopRulerCoast();
  setEditorNumber(editor, closestStep(context.question, context.value, -Math.sign(event.deltaY)));
}, { passive: false });

// The ruler wheel follows the thumb pixel for pixel, clicks over one step per
// row, and coasts to a stop after a flick. Larger numbers sit above the
// centre, so dragging down brings the next larger number in.
let rulerDrag;
let rulerCoast;
const rulerShift = (rows, px) => rows.closest('[data-ruler]')?.style.setProperty('--shift', px.toFixed(1) + 'px');
// A coasting wheel stops the moment the player does anything else: touches the screen, types, or uses an arrow.
// Otherwise it would carry on changing a number they had just typed or were about to lock in.
function stopRulerCoast() {
  if (!rulerCoast) return;
  cancelAnimationFrame(rulerCoast);
  rulerCoast = undefined;
  for (const ruler of document.querySelectorAll('[data-ruler]')) ruler.style.setProperty('--shift', '0px');
}
function rulerMove(drag, dy) {
  const { rows } = drag;
  if (!rows.isConnected) return false;
  const editor = rows.closest('[data-editor]');
  const context = editorContext(editor);
  if (!context) return false;
  drag.offset += dy;
  const steps = Math.trunc(drag.offset / RULER_PITCH);
  if (steps) {
    const next = closestStep(context.question, context.value, steps);
    drag.offset -= steps * RULER_PITCH;
    // Nothing further to scroll to: hold at the end stop.
    if (next === context.value) { drag.offset = 0; drag.velocity = 0; }
    else {
      setEditorNumber(editor, next);
      if (navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.(4); } catch {}
    }
  }
  rulerShift(rows, drag.offset);
  return true;
}
document.addEventListener('pointerdown', event => {
  stopRulerCoast();
  const rows = event.target.closest('[data-ruler]')?.querySelector('[data-so-close-rows]');
  if (!rows || !event.isPrimary || event.button !== 0) return;
  rulerDrag = { rows, id: event.pointerId, y: event.clientY, at: event.timeStamp, offset: 0, velocity: 0 };
  rows.closest('[data-ruler]').setPointerCapture(event.pointerId);
});
document.addEventListener('pointermove', event => {
  if (!rulerDrag || rulerDrag.id !== event.pointerId) return;
  const dy = event.clientY - rulerDrag.y;
  const dt = Math.max(1, event.timeStamp - rulerDrag.at);
  rulerDrag.velocity = 0.7 * rulerDrag.velocity + 0.3 * dy / dt;
  rulerDrag.y = event.clientY;
  rulerDrag.at = event.timeStamp;
  if (!rulerMove(rulerDrag, dy)) rulerDrag = undefined;
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) document.addEventListener(type, event => {
  if (rulerDrag?.id !== event.pointerId) return;
  const drag = rulerDrag;
  rulerDrag = undefined;
  const settle = () => { rulerCoast = undefined; if (drag.rows.isConnected) rulerShift(drag.rows, 0); };
  if (type !== 'pointerup' || Math.abs(drag.velocity) < 0.35 || matchMedia('(prefers-reduced-motion: reduce)').matches) return settle();
  let last = performance.now();
  const coast = now => {
    const dt = Math.min(32, now - last);
    last = now;
    drag.velocity *= Math.pow(0.94, dt / 16);
    // A hard flick spins faster and faster through the numbers, so big answers are reachable one unit at a time.
    const speed = Math.abs(drag.velocity);
    const gain = speed > 0.9 ? Math.min(60, 1 + (speed - 0.9) * 45) : 1;
    if (speed < 0.04 || !rulerMove(drag, drag.velocity * dt * gain)) return settle();
    rulerCoast = requestAnimationFrame(coast);
  };
  rulerCoast = requestAnimationFrame(coast);
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || !event.target.matches('[data-number]')) return;
  event.preventDefault();
  event.target.closest('[data-editor]').querySelector('[data-action="submit-special"]').click();
});

function checkPractice(value) {
  const { sample } = practice;
  const correct = sample.type === 'order' ? value.every((item, index) => item === sample.correct[index]) : value === sample.correct;
  content.querySelector('.practice-feedback').textContent = sample.type === 'estimate'
    ? `The answer is ${formatNumber(sample.correct, sample.unit)}. You were ${Math.abs(value - sample.correct)} away.`
    : correct ? 'That’s right. In a live game, that answer earns points.' : 'Try again. This practice question doesn’t count toward your score.';
}

document.addEventListener('change', async event => {
  const input = event.target;
  if (input.matches('[data-join-origin]')) {
    const current = session;
    if (!current?.host || !state?.joinUrl || input.value === new URL(state.joinUrl).origin) return;
    const previous = new URL(state.joinUrl).origin;
    input.disabled = true;
    try {
      await api('/' + current.code + '/invite', { origin: input.value });
      if (session === current) await refresh();
    } catch (error) {
      if (input.isConnected) input.value = previous;
      const message = document.querySelector('#game-error');
      if (message) message.textContent = error.message || 'Could not change the phone connection address.';
    } finally {
      if (input.isConnected) input.disabled = false;
    }
    return;
  }
});

let partySubmitting = false;

function selectTableCard(button) {
  if (!session || !state?.cardTable || tableActionIsPending(state)) return;
  const table = state.cardTable;
  const previous = tableSelectionFor(state) ?? {};
  const action = button.dataset.action;
  if (action === 'table-back') { tableSelection = undefined; return render(state); }
  if (action === 'table-select' && !table.hand?.some(card => card.id === button.dataset.cardId)) return;
  tableSelection = {session,gameId:table.gameId,turnId:table.turnId,revision:table.revision,
    ...(action === 'table-select' ? {cardId:button.dataset.cardId} : previous),
    ...(action === 'table-target' ? {targetId:button.dataset.targetId} : {}),
    ...(action === 'table-colour' ? {colour:button.dataset.colour} : {}),
  };
  render(state);
}

const slamToken = s => s?.slam ? [s.game, s.slam.gameId, s.slam.boutId, s.slam.phase].join('|') : '';
const slamActionIsPending = s => Boolean(slamSending && slamSending.session === session && slamSending.token === slamToken(s));
const slamError = s => s?.mode === 'slamdeck' && slamNotice?.session === session && slamNotice.token === slamToken(s) ? slamNotice.message : '';

// Turnbuckle Tussle sends the bout id with a fresh action id; a retried tap is answered from the server's receipt.
async function sendSlam(button) {
  const stage = button.closest('.sd-stage');
  if (!session || !state?.slam || !stage || button.disabled || slamActionIsPending(state)) return;
  const kind = button.dataset.action.slice('slam-'.length);
  const withdrawing = kind === 'withdraw';
  if (withdrawing && !confirm('Withdraw this away player? Their cards go to the ringside pile and they leave the placings.')) return;
  const activeSession = session;
  const token = slamToken(state);
  const command = {game:Number(stage.dataset.slamGame), gameId:stage.dataset.slamGameId, boutId:stage.dataset.slamBout,
    actionId:globalThis.crypto?.randomUUID?.() ?? 'slam-' + Date.now().toString(36) + '-' + (++bankActionNumber),
    ...(kind === 'answer' && {type:'answer', choice:Number(button.dataset.choice)}),
    ...(kind === 'choose' && {type:'choose', stat:button.dataset.stat}),
    ...(kind === 'peek' && {type:'peek', targetId:button.dataset.targetId}),
    ...(kind === 'signature' && {type:'signature', use:button.dataset.use === 'true'}),
    ...(withdrawing && {playerId:button.dataset.playerId, confirm:true}),
  };
  slamSending = {session:activeSession, token};
  slamNotice = undefined;
  render(state);
  try {
    await api('/' + activeSession.code + (withdrawing ? '/slam-withdraw' : '/slam'), command, activeSession.key);
    if (session === activeSession) await refresh();
  } catch (error) {
    if (session === activeSession) {
      try { await refresh(); } catch { /* Keep the useful message while offline. */ }
      if (slamToken(state) === token) slamNotice = {session:activeSession, token, message:error.message};
    }
  } finally {
    if (slamSending?.token === token) slamSending = undefined;
    if (session === activeSession && state?.slam) render(state);
  }
}

async function sendCardTable(button) {
  const stage = button.closest('.ct-stage');
  if (!session || !state?.cardTable || !stage || button.disabled || tableActionIsPending(state)) return;
  const type = {'table-play':'play','table-draw':'draw','table-keep':'keep','table-end':'end','table-pass':'pass','table-pick':'pick','table-deal':'deal'}[button.dataset.action];
  if (!type) return;
  const selection = tableSelectionFor(state);
  if (type === 'play' && !selection?.cardId) return;
  const passing = type === 'pass';
  if (passing && (!session.host || !state.cardTable.canPass || !confirm(state.cardTable.passWarning + '\n\nPass this disconnected turn?'))) return;
  const activeSession = session;
  const command = {game:Number(stage.dataset.cardGame),gameId:stage.dataset.cardGameId,
    turnId:stage.dataset.cardTurnId,revision:Number(stage.dataset.cardRevision),
    actionId:globalThis.crypto?.randomUUID?.() ?? 'table-' + Date.now().toString(36) + '-' + (++bankActionNumber),
    type,...(passing ? {confirm:true} : {}),
    ...(type === 'pick' ? {characterId:button.dataset.characterId || null} : {}),
    ...(type === 'play' ? {cardId:selection.cardId,...(selection.targetId && {targetId:selection.targetId}),...(selection.colour && {colour:selection.colour})} : {}),
  };
  const submission = {session:activeSession,...command};
  tableSending = submission;
  tableNotice = undefined;
  render(state);
  try {
    await api('/' + activeSession.code + (passing ? '/card-table-pass' : '/card-table'),command,activeSession.key);
    if (session === activeSession) await refresh();
  } catch (error) {
    if (session === activeSession) {
      try { await refresh(); } catch { /* Preserve the useful action error while offline. */ }
      if (state?.cardTable?.gameId === command.gameId && state.cardTable.turnId === command.turnId && state.cardTable.revision === command.revision)
        tableNotice = {session:activeSession,...command,message:error.message};
    }
  } finally {
    if (tableSending === submission) tableSending = undefined;
    if (session === activeSession && state?.cardTable?.gameId === command.gameId) render(state);
  }
}

// Pinfall Party: Bowl later or Finish without them, for a bowler whose phone is away past the reconnect grace.
// The TV host decides (or the captain while the TV is gone); the server checks the waiting throw is unchanged.
let strikeAbsentNumber = 0;
async function sendStrikeAbsent(type) {
  const current = session;
  const strike = state?.strike;
  if (!current || !strike?.active || !(type === 'later' ? strike.canBowlLater : strike.canFinishWithout)) return;
  const name = strike.active.name;
  const question = type === 'later'
    ? `Move ${name}'s ball to the end of this frame? There is no penalty, and they bowl when they are back.`
    : `Finish without ${name}? They will be left out of the placings.`;
  if (!confirm(question)) return;
  const notice = document.querySelector('#game-error');
  try {
    await api('/' + current.code + '/strike-absent', {game: state.game, throwId: strike.activeThrowId, type, confirm: true,
      actionId: globalThis.crypto?.randomUUID?.() ?? 'strike-' + Date.now().toString(36) + '-' + (++strikeAbsentNumber)}, current.key);
  } catch (error) {
    if (notice) notice.textContent = error.message;
  }
  if (session === current) await refresh().catch(() => {});
}

// The captain's covered pass (Bank, Relic Riot, Colour Circuit), confirmed on the cover panel. It is the TV's
// own pass request with the same game, turn and revision tokens, so a pass for a turn that has already moved
// on is refused, and a retried one does nothing more.
function coverToken(s) {
  const table = s?.bank ?? s?.offer ?? s?.cardTable;
  return [s?.game, s?.captainCover?.kind, table?.gameId, table?.turnId, table?.revision].join('/');
}

async function sendCoverPass(current) {
  const cover = state?.captainCover;
  const table = state?.bank ?? state?.offer ?? state?.cardTable;
  if (!cover?.confirm || !table || coverConfirm?.session !== current || coverConfirm.token !== coverToken(state)) return;
  coverConfirm = undefined;
  const command = { game: state.game, gameId: table.gameId, turnId: table.turnId, revision: table.revision,
    actionId: globalThis.crypto?.randomUUID?.() ?? 'cover-' + Date.now().toString(36) + '-' + (++bankActionNumber), confirm: true,
    ...(cover.kind === 'card-pass' ? { type: 'pass' } : {}) };
  const path = { 'bank-pass': '/bank-pass', 'offer-pass': '/offer-pass' }[cover.kind] ?? '/card-table-pass';
  try {
    await api('/' + current.code + path, command, current.key);
  } finally {
    if (session === current) await refresh();
  }
}

// One logical card choice owns one ID and the exact tokens printed on its screen.
// Presence updates may rebuild the view while a request is in flight: the lock
// lives here, not on the old DOM button. The server alone draws and scores cards.
// The Night Broker: one tap is one action ID carrying the exact tokens printed on the stage. A claim or team vote
// carries its own round or offer number instead, so concurrent answers from other phones do not refuse it.
async function sendOffer(button) {
  const stage = button.closest('.offer-stage');
  if (!session || state?.mode !== 'offer' || !state.offer || !stage || button.disabled || offerActionIsPending(state)) return;
  const action = button.dataset.action;
  const passing = action === 'offer-pass';
  const offer = state.offer;
  if (passing && (!session.host || !offer.canPass || !confirm(offer.pass.warning + '\n\n' + offer.pass.label + '?'))) return;
  const voting = action === 'offer-decide' && offer.availableActions.includes('vote');
  const type = passing ? 'pass' : voting ? 'vote' : {'offer-pick':'pick', 'offer-open':'open', 'offer-ask':'ask', 'offer-decide':'decide', 'offer-claim':'claim', 'offer-spot':'spot'}[action];
  if (!type) return;
  const activeSession = session;
  const command = {
    game:Number(stage.dataset.offerGame), gameId:stage.dataset.offerGameId, turnId:stage.dataset.offerTurnId,
    revision:Number(stage.dataset.offerRevision),
    actionId:globalThis.crypto?.randomUUID?.() ?? 'offer-' + Date.now().toString(36) + '-' + (++bankActionNumber), type,
    ...(passing ? {confirm:true} : {}),
    ...(['pick', 'open'].includes(type) ? {locker:Number(button.dataset.offerLocker) - 1} : {}),
    ...(['decide', 'vote'].includes(type) ? {choice:button.dataset.offerChoice} : {}),
    ...(type === 'vote' ? {offerNumber:Number(stage.dataset.offerOfferNumber), stage:stage.dataset.offerStageName} : {}),
    ...(type === 'claim' ? {band:button.dataset.offerBand, round:Number(stage.dataset.offerRound)} : {}),
    ...(type === 'spot' ? {target:button.dataset.offerTarget} : {}),
  };
  const submission = {session:activeSession, ...command};
  offerSending = submission;
  offerNotice = undefined;
  render(state);
  try {
    await api('/' + activeSession.code + (passing ? '/offer-pass' : '/offer'), command, activeSession.key);
    if (session === activeSession) await refresh();
  } catch (error) {
    if (session === activeSession) {
      try { await refresh(); } catch { /* Keep the useful action error while offline. */ }
      if (state?.offer?.gameId === command.gameId && state.offer.turnId === command.turnId && state.offer.revision === command.revision)
        offerNotice = {session:activeSession, gameId:command.gameId, turnId:command.turnId, revision:command.revision, message:error.message};
    }
  } finally {
    if (offerSending === submission) offerSending = undefined;
    if (session === activeSession && state?.mode === 'offer' && state.offer?.gameId === command.gameId) render(state);
  }
}

async function sendBank(button) {
  const stage = button.closest('.bank-stage');
  if (!session || state?.mode !== 'bank' || !state.bank || !stage || button.disabled || bankActionIsPending(state)) return;
  const action = button.dataset.action;
  const type = {'bank-predict':'predict', 'bank-replace':'replace', 'bank-keep':'keep', 'bank-save':'bank', 'bank-pass':'pass'}[action];
  if (!type) return;
  const passing = type === 'pass';
  if (passing && (!session.host || !state.bank.canPass || !confirm(state.bank.passWarning + '\n\nEnd this disconnected turn?'))) return;
  const activeSession = session;
  const actionId = globalThis.crypto?.randomUUID?.() ?? 'bank-' + Date.now().toString(36) + '-' + (++bankActionNumber);
  const command = {
    game:Number(stage.dataset.bankGame), gameId:stage.dataset.bankGameId,
    turnId:stage.dataset.bankTurnId, revision:Number(stage.dataset.bankRevision), actionId,
    ...(passing ? {confirm:true} : {type}),
    ...(type === 'predict' ? {direction:button.dataset.bankDirection} : {}),
  };
  const submission = {session:activeSession, ...command};
  bankSending = submission;
  bankNotice = undefined;
  render(state);
  try {
    await api('/' + activeSession.code + (passing ? '/bank-pass' : '/bank'), command, activeSession.key);
    if (session === activeSession) await refresh();
  } catch (error) {
    if (session === activeSession) {
      try { await refresh(); } catch { /* The action error remains useful while offline. */ }
      // A stream update can confirm this draw before its HTTP acknowledgement
      // arrives. An old timeout must not report failure on a newer public card.
      if (state?.bank?.gameId === command.gameId && state.bank.turnId === command.turnId && state.bank.revision === command.revision)
        bankNotice = {session:activeSession, gameId:command.gameId, turnId:command.turnId, revision:command.revision, message:error.message};
    }
  } finally {
    if (bankSending === submission) bankSending = undefined;
    if (session === activeSession && state?.mode === 'bank' && state.bank?.gameId === command.gameId) render(state);
  }
}

async function sendParty(data, button) {
  if (partySubmitting || !session || !state?.party) return;
  const activeSession = session;
  const game = state.game;
  const index = state.index;
  partySubmitting = true;
  button.disabled = true;
  try {
    await api('/' + activeSession.code + '/party', { ...data, index, game }, activeSession.key);
    if (session === activeSession) await refresh();
    return true;
  } catch (error) {
    if (session === activeSession) {
      // The room may rerender when refreshed, so show the original server
      // error *after* the refresh rather than allowing it to disappear.
      try { await refresh(); } catch { /* Keep the original action error visible. */ }
      const notice = document.querySelector('#game-error');
      if (notice) notice.textContent = error.message;
    }
  } finally {
    if (button.isConnected) button.disabled = false;
    partySubmitting = false;
  }
}

document.addEventListener('click', async event => {
  // Estimate step size: every arrow, drag and scroll then moves by this much.
  const chip = event.target.closest('[data-precision]');
  if (chip) {
    const editor = chip.closest('[data-editor]');
    const step = setEstimatePrecision(Number(chip.dataset.precision));
    for (const button of editor.querySelectorAll('[data-precision]')) button.setAttribute('aria-pressed', String(Number(button.dataset.precision) === step));
    const context = editorContext(editor);
    const rows = editor.querySelector('[data-so-close-rows]');
    if (rows && context) rows.innerHTML = numberWheelRows(context.question, context.value);
    return;
  }
  // A Main Event attack also has a data-move. Only quiz editors own reorder and step controls.
  const edit = event.target.closest('[data-editor] [data-step], [data-editor] [data-move], [data-editor] [data-number-sign]');
  if (edit) {
    const editor = edit.closest('[data-editor]');
    const context = editorContext(editor);
    if (!context) return;
    stopRulerCoast();
    if (edit.hasAttribute('data-number-sign')) {
      // Some phone number pads have no minus key. Reverse the typed value,
      // keeping the wheel, draft and TV preview in sync with it.
      const input = editor.querySelector('[data-number]');
      if (!input.reportValidity() || !Number.isSafeInteger(input.valueAsNumber)) return input.focus();
      setEditorNumber(editor, -input.valueAsNumber);
    } else if (edit.hasAttribute('data-step')) {
      setEditorNumber(editor, closestStep(context.question, context.value, Number(edit.dataset.step)));
    } else {
      const from = Number(edit.dataset.item);
      const to = from + Number(edit.dataset.move);
      const order = [...context.value];
      [order[from], order[to]] = [order[to], order[from]];
      context.save(order);
      editor.querySelector('[data-order]').innerHTML = orderedItems(context.question, order, true, escape);
      const target = editor.querySelector(`[data-item="${to}"][data-move="${edit.dataset.move}"]:not(:disabled)`)
        ?? editor.querySelector(`[data-item="${to}"]:not(:disabled)`);
      target?.focus();
    }
    return;
  }
  const playlistButton = event.target.closest('[data-night-edit]');
  if (playlistButton && playlistDraft) {
    const { nightEdit, index, minutes } = playlistButton.dataset;
    const queue = playlistDraft.entries;
    const players = playlistGroupSize(state);
    rememberPlaylistPace();
    if (nightEdit === 'settings') return openDialog('night-entry', queue[Number(index)]?.id);
    if (nightEdit === 'cancel-settings') return openDialog('night', 'draft');
    if (nightEdit === 'preset') playlistDraft.entries = cloneNightEntries(presetLineup(minutes, players), state.theme, players);
    else if (nightEdit === 'surprise') {
      const history = [...(state.night.results ?? []), ...queue.slice().reverse()];
      playlistDraft.entries = cloneNightEntries(surpriseLineup(players, state.mode, history), state.theme, players);
    } else if (nightEdit === 'add' && queue.length < playlistLimit) {
      const mode = content.querySelector('[name="queuedMode"]').value;
      if (mode && !queuedGameIssue(mode, players)) queue.push(cloneNightEntries([mode], state.theme, players)[0]);
    } else if (nightEdit === 'current' && queue.length < playlistLimit && !isComingSoon(state.mode)) {
      queue.push(currentNightEntry(state));
    } else if (nightEdit === 'remove') queue.splice(Number(index), 1);
    else if (['up', 'down'].includes(nightEdit)) {
      const from = Number(index);
      const to = from + (nightEdit === 'up' ? -1 : 1);
      if (from >= 0 && from < queue.length && to >= 0 && to < queue.length) [queue[from], queue[to]] = [queue[to], queue[from]];
    }
    renderPlaylistEditor();
    if (nightEdit === 'surprise') {
      const names = playlistDraft.entries.map(entry => modes.find(([id]) => id === entry.mode)?.[1]);
      content.querySelector('[data-night-status]').textContent = 'New draft. ' + names.join(', ');
    }
    const focused = nightEdit === 'surprise' ? content.querySelector('[data-night-edit="surprise"]')
      : nightEdit === 'preset' ? content.querySelector(`[data-minutes="${minutes}"]`)
      : nightEdit === 'add' || nightEdit === 'remove' ? content.querySelector('[name="queuedMode"]')
      : nightEdit === 'current' ? content.querySelector('[data-night-edit="current"]')
      : content.querySelector(`[data-index="${Number(index) + (nightEdit === 'up' ? -1 : 1)}"]:not(:disabled)`);
    focused?.focus();
    return;
  }
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  if (['table-select','table-target','table-colour','table-back'].includes(action)) return selectTableCard(button);
  if (['table-play','table-draw','table-keep','table-end','table-pass','table-pick','table-deal'].includes(action)) return sendCardTable(button);
  if (['bank-predict','bank-replace','bank-keep','bank-save','bank-pass'].includes(action)) return sendBank(button);
  if (action === 'strike-later' || action === 'strike-finish') return sendStrikeAbsent(action === 'strike-later' ? 'later' : 'finish');
  if (action.startsWith('strike-') && gameViews.module('strike-view')?.strikeAction(button, event)) return;
  if (['offer-pick','offer-open','offer-ask','offer-decide','offer-claim','offer-spot','offer-pass'].includes(action)) return sendOffer(button);
  if (['slam-answer','slam-choose','slam-peek','slam-signature','slam-withdraw'].includes(action)) return sendSlam(button);
  if (action.startsWith('me-') && gameViews.module('main-event-view')?.mainEventAction(button)) return;
  if(action==='sketch-colour'||action==='sketch-weight')return;
  if(action==='sketch-clear'){
    button.disabled=true;
    try{await gameViews.module('sketch-canvas')?.clearSketch();await refresh();}
    catch(error){const notice=document.querySelector('#game-error');if(notice)notice.textContent=error.message;}
    finally{button.disabled=false;}
    return;
  }
  if (action === 'narrator-toggle') {
    toggleNarration(button.dataset.mode);
    return;
  }
  if (action === 'scan-start' || action === 'scan-stop') {
    const scanner = content.querySelector('[data-scanner]');
    const status = content.querySelector('[data-scan-status]');
    stopScan?.(); stopScan = undefined;
    scanner.hidden = action === 'scan-stop';
    content.querySelector('.join-scan-button').hidden = action === 'scan-start';
    if (action === 'scan-stop') return content.querySelector('#join-room-code')?.focus();
    status.textContent = 'Starting your camera…';
    try {
      stopScan = await startScan(content.querySelector('[data-scan-video]'), text => {
        const code = parseRoomCode(text);
        // Only a Jambaloop room link or a six-digit code is accepted; anything else is ignored.
        if (!code) { status.textContent = 'That is not a Jambaloop room code. Point at the QR code on the TV.'; return false; }
        const form = content.querySelector('#join-form');
        if (!form) return true;
        form.elements.code.value = code;
        scanner.hidden = true;
        content.querySelector('.join-scan').classList.add('is-done');
        content.querySelector('.join-scan-or').removeAttribute('aria-hidden');
        content.querySelector('.join-scan-or').textContent = 'Room ' + code + ' found. Add your name below.';
        updateJoinCard(form);
        stopScan = undefined;
        // Straight on to the name (the screen scrolls it into view on a phone).
        setTimeout(() => { if (form.isConnected) form.elements.name.focus(); }, 300);
        return true;
      });
      if (!scanner.hidden) status.textContent = 'Point your camera at the QR code on the TV.';
    } catch (error) {
      scanner.hidden = true;
      content.querySelector('.join-scan-button').hidden = false;
      content.querySelector('.join-scan-or').removeAttribute('aria-hidden');
      content.querySelector('.join-scan-or').textContent = error?.name === 'NotAllowedError' ? 'Camera access was not allowed. Type the code instead.' : 'The camera could not start. Type the code instead.';
    }
    return;
  }
  if (action === 'home-tab') {
    if (!session) showHomeTab(button.dataset.tab);
    return;
  }
  // "See the games" on the phone home: the full launcher, as before.
  if (action === 'phone-browse') {
    if (session) return;
    phoneBrowsing = true;
    syncPhoneHome();
    app.querySelector('#mode-heading')?.focus({ preventScroll: true });
    return;
  }
  if (action === 'filter-modes') {
    document.querySelectorAll('.mode-filters button').forEach(filter =>
      filter.setAttribute('aria-pressed', String(filter === button)));
    homePage = 0;
    homeSelected = undefined;
    renderModeCards(button.dataset.group);
    return;
  }
  if (action === 'mode-page') {
    homePage += Number(button.dataset.direction);
    renderModeCards(homeFilter);
    return;
  }
  if (action === 'carousel-step' || action === 'carousel-go') {
    if (action === 'carousel-go' && performance.now() - carouselSwipedAt < 400) return;
    const list = homeLauncherModes(homeFilter);
    if (action === 'carousel-go') {
      const target = list.findIndex(([id]) => id === button.dataset.mode);
      // On the landing showcase the centre card opens its details; hosting is a separate tap.
      if (target === wrapIndex(carouselIndex, list.length)) return button.closest('#game-carousel')?.querySelector('.carousel-info [data-action="preview-mode"], .carousel-info [data-launcher-route]')?.click();
      stepCarousel(target - wrapIndex(carouselIndex, list.length));
    } else stepCarousel(Number(button.dataset.direction));
    return;
  }
  if (action === 'subtitles') return setSubtitles(!subtitlesOn());
  if (action === 'carousel-voice') {
    clearTimeout(carouselTimer);
    carouselVoice = !carouselVoice;
    const list = homeLauncherModes(homeFilter);
    stopNarration();
    moveCarousel(app.querySelector('#game-carousel'), list, carouselIndex, carouselVoice);
    const mode = list[wrapIndex(carouselIndex, list.length)][0];
    if (carouselVoice && !launcherRoute(mode) && !isComingSoon(mode)) toggleNarration(mode);
    app.querySelector('.carousel-voice')?.focus({ preventScroll: true });
    return;
  }
  if (action === 'carousel-view') {
    homeView = homeView === 'carousel' ? 'grid' : 'carousel';
    store('jambaloop-home-view', homeView);
    homePage = 0;
    renderModeCards(homeFilter);
    return;
  }
  if (action === 'preview-mode') {
    const id = button.dataset.mode;
    if (!modes.some(([mode]) => mode === id)) return;
    homeSelected = id;
    onDemand.prefetch('settings-page');
    renderModeCards(homeFilter);
    app.querySelector('[data-action="close-preview"]')?.focus({preventScroll:true});
    return;
  }
  if (action === 'close-preview') {
    const id = homeSelected;
    homeSelected = undefined;
    renderModeCards(homeFilter);
    app.querySelector(`[data-action="preview-mode"][data-mode="${id}"]`)?.focus({preventScroll:true});
    return;
  }
  if ((action === 'replay-skip' || action === 'replay-again') && session && state?.raceReplay) {
    button.disabled = true;
    try { await api('/' + session.code + '/race-replay', { game: state.game, action: action === 'replay-skip' ? 'skip' : 'again' }); }
    catch (error) { showGameError(error); }
    await refresh();
    return;
  }
  if (action === 'race-power' && session && state?.race?.own) {
    const activeSession = session;
    const game = state.game;
    const raceRound = Number(button.closest('[data-race-round]')?.dataset.raceRound);
    if (raceRound !== (state.league?.round ?? 0)) return;
    button.dataset.sending = '1';
    button.disabled = true;
    try {
      await api('/' + activeSession.code + '/race-power', { game, raceRound, kind: button.dataset.kind }, activeSession.key);
      try { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(button.dataset.kind === 'ram' ? [40, 30, 80] : 60); } catch {}
    } catch (error) {
      if (session === activeSession && state?.game === game && (state.league?.round ?? 0) === raceRound) showGameError(error);
    }
    delete button.dataset.sending;
    if (session === activeSession) await refresh();
    return;
  }
  if (action === 'race-steer') {
    handset?.disarm();
    return steer(Number(button.dataset.steer), true);
  }
  if (action === 'race-answer' || action === 'race-pass') {
    if (!session || !state?.race?.own?.question || raceAnswerIsPending(state)) return;
    const activeSession = session;
    const game = state.game;
    const raceRound = Number(button.closest('[data-race-round]')?.dataset.raceRound);
    const qid = Number(button.closest('[data-question-id]')?.dataset.questionId);
    if (raceRound !== (state.league?.round ?? 0) || qid !== state.race.own.question.id) return;
    const answer = action === 'race-pass' ? { pass: true } : { option: Number(button.dataset.raceOption) };
    const controls = document.querySelectorAll('[data-action="race-answer"], [data-action="race-pass"]');
    const submission = {session: activeSession, game, raceRound, questionId: qid};
    raceSending = submission;
    controls.forEach(control => control.disabled = true);
    raceNotice = undefined;
    try {
      await api('/' + activeSession.code + '/race-answer', { game, raceRound, questionId: qid, ...answer }, activeSession.key);
      if (session === activeSession) await refresh();
    } catch (error) {
      if (raceSending === submission && session === activeSession && state?.game === game && (state.league?.round ?? 0) === raceRound) {
        // The 409 response means a question may have expired. Refresh the
        // controls first, then keep the explanation visible on the new screen.
        raceNotice = {session: activeSession, game, raceRound, message: error.message};
        await refresh();
      }
    } finally {
      if (raceSending === submission) raceSending = undefined;
      if (session === activeSession && state?.mode === 'quizrace' && state.game === game) {
        signature = undefined;
        render(state);

      } else {
        // Never redraw another room after an old request has finished.
        controls.forEach(control => { if (control.isConnected) control.disabled = false; });
      }
    }
    return;
  }
  if (action === 'fork-card') return sendParty({ action: 'card', step: Number(button.dataset.forkStep), option: Number(button.dataset.option) }, button);
  if (action === 'fork-own') {
    // Between the cards and "write your own": the page keeps which one is open, and the redraw reads it back.
    button.closest('.fork-pick')?.toggleAttribute('data-writing');
    render(state);
    app.querySelector('#bluff-form textarea')?.focus({ preventScroll: true });
    return;
  }
  if (action === 'fork-judge') return sendParty({ action: 'judge', track: Number(button.dataset.track) }, button);
  if (action === 'rare-review-approve' || action === 'rare-review-reject') return sendParty({
    action:'review',decision:action === 'rare-review-approve'?'approve':'reject',
    token:button.dataset.reviewToken,
    canonical:action === 'rare-review-approve' ? button.closest('.rare-review-row')?.querySelector('select[data-review-select]')?.value ?? '' : '',
  },button);
  if (action === 'grid-topic' || action === 'grid-topics-back') return handleGridGambitTopic(button);
  if (['grid-pick', 'grid-answer', 'grid-along', 'grid-pass', 'grid-skip'].includes(action)) {
    const stage = button.closest('.gg-stage');
    if (!stage || state?.party?.type !== 'gridgambit') return;
    const turn = Number(stage.dataset.ggTurn);
    const tile = stage.dataset.ggSelected || undefined;
    if (action === 'grid-pick') return sendParty({action:'pick', turn, tile:button.dataset.ggTile},button);
    if (action === 'grid-answer') return sendParty({action:'answer', turn, tile, option:Number(button.dataset.ggOption)},button);
    if (action === 'grid-along') return sendParty({action:'along', turn, tile, option:Number(button.dataset.ggOption)},button);
    const connectedPass = action === 'grid-pass';
    if (connectedPass) {
      const consequence = tile ? 'This square will close for zero points.' : 'The board will stay as it is.';
      if (!confirm('Pass ' + state.party.active.name + '’s turn? ' + consequence)) return;
    }
    return sendParty({action:'skip', turn, tile, confirm:connectedPass},button);
  }
  if (action === 'moreless-vote') return sendParty({action:'vote',option:Number(button.dataset.option)},button);
  if (action === 'debate-vote') return sendParty({action:'vote',option:Number(button.dataset.option)},button);
  if (action === 'top-poll' || action === 'top-guess') return sendParty({ action: action === 'top-poll' ? 'poll' : 'guess', option: Number(button.dataset.option) }, button);
  if (action === 'brain-answer') return sendParty({ action: 'answer', option: Number(button.dataset.option) }, button);
  if (action === 'spotlight-advice' || action === 'spotlight-answer' || action === 'spotlight-along') return sendParty({ action: action === 'spotlight-advice' ? 'advice' : action === 'spotlight-along' ? 'along' : 'answer', option: Number(button.dataset.option) }, button);
  if (action === 'social-card') return sendParty({ action: 'card', option: Number(button.dataset.option), handVersion: Number(button.dataset.handVersion) }, button);
  if (action === 'social-redraw') return sendParty({ action: 'redraw' }, button);
  if (action === 'bluff-vote') return sendParty({ action: 'vote', id: button.dataset.id }, button);
  if (action === 'board-power') {
    button.disabled = true;
    try { await api('/' + session.code + '/board-power', { game: state.game, power: button.dataset.power, ...(button.dataset.target !== undefined && { target: Number(button.dataset.target) }) }); await refresh(); }
    catch (error) { await refresh(); const note = document.querySelector('#game-error'); if (note) note.textContent = error.message; }
    return;
  }
  if (action === 'shade-place') {
    const { picked } = shadeLens(state.party?.step);
    if (!picked) return;
    shadeLens(state.party.step, { centre: undefined, picked: undefined });
    return sendParty({ action: 'guess', step: state.party.step, square: picked }, button);
  }
  if (action === 'look-start') return sendParty({ action: 'start' }, button);
  if (action === 'look-mark') return sendParty({ action: 'mark', step: state.party?.step, result: button.dataset.result }, button);
  if (action === 'catch-answer') return sendParty({ action: 'answer', step: state.party?.step, option: Number(button.dataset.option) }, button);
  // Tumble Tray: one receipt per drop, kept for retries, so a resent drop can never drop a second counter.
  if (action === 'edge-answer') return sendParty({ action: 'answer', option: Number(button.dataset.option) }, button);
  if (action === 'edge-drop') {
    const slot = [state.code, state.game, state.party?.drop].join('/');
    if (edgeDropIds.slot !== slot) Object.assign(edgeDropIds, { slot, id: 'drop-' + Math.random().toString(36).slice(2, 12) + '-' + Date.now().toString(36) });
    return sendParty({ action: 'drop', drop: state.party?.drop, chute: Number(button.dataset.chute), dropId: edgeDropIds.id }, button);
  }
  if (action === 'edge-later') return sendParty({ action: 'later', drop: state.party?.drop }, button);
  if (action === 'blood-predict') {
    const ballot = button.closest('.blood-prediction');
    if (ballot && predictions.choose(state, button.dataset.id, Number(ballot.dataset.game), Number(ballot.dataset.night))) {
      render(state);
      app.querySelector('.blood-prediction-receipt')?.focus({ preventScroll: true });
    }
    return;
  }
  if (action === 'blood-ready') return sendParty({ action: 'ready' }, button);
  if (action === 'blood-cipher') return sendParty({ action: 'night-cipher', night: Number(button.dataset.night), option: Number(button.dataset.option) }, button);
  if (action === 'blood-pick') return sendParty({ action: 'night', night: state.party?.night, id: button.dataset.id }, button);
  if (action === 'blood-vote') return sendParty({ action: 'vote', night: state.party?.night, id: button.dataset.id }, button);
  if (action === 'potato-skip' || action === 'potato-answer') {
    return sendParty({ action: action === 'potato-skip' ? 'skip' : 'answer', option: Number(button.dataset.option), step: state.party.step }, button);
  }
  if (action === 'filter-topics') {
    categoryGroup = Number(button.dataset.group);
    document.querySelectorAll('#category-filters .topic-filter').forEach(filter =>
      filter.setAttribute('aria-pressed', String(filter === button)));
    renderCategories();
    return;
  }
  if (action === 'practice-type') {
    showPractice(button.dataset.type);
    content.querySelector('[aria-pressed="true"]').focus();
    return;
  }
  if (action === 'demo-reset') return showDemo(practice.mode, 0);
  if (action === 'demo-answer') {
    const { mode, step } = practice;
    const option = Number(button.dataset.option);
    if (mode === 'gridgambit' && step === 1 && option !== 2)
      return showDemo(mode, 2, 'A square has four corners. You score zero. This square closes and the next player picks.');
    if (mode === 'brain' && step === 0 && option !== 0) return showDemo(mode,0,'Not quite. The sequence increases by two. Try again; the correct next number is 10.');
    if (mode === 'potato' && option !== 1) {
      return showDemo(mode, 0, option === 2 ? 'You still have the potato. In a game a skip deals a fresh question. Try this sample again.' : 'Keep the potato and try again. Beavers are known for building dams.');
    }
    if (step === 1 && ['board', 'wheel', 'dice'].includes(mode)) {
      const types = practicePlan(state)?.types ?? [];
      return showPractice(types[0] ?? 'choice', types);
    }
    return showDemo(mode, step + 1);
  }
  if (action === 'practice-choice' && practice) return checkPractice(Number(button.dataset.option));
  let specialValue;
  if (action === 'submit-special') {
    const editor = button.closest('[data-editor]');
    const input = editor.querySelector('[data-number]');
    if (input && (!input.reportValidity() || !Number.isSafeInteger(input.valueAsNumber))) {
      input.focus();
      return;
    }
    specialValue = input ? input.valueAsNumber : editorContext(editor)?.value;
    if (content.contains(editor) && practice) return checkPractice(specialValue);
  }
  if (action === 'rejoin-pick') return carryOnAs(button.dataset.player);
  if (action === 'rejoin-new') return joinAsNew();
  if (action === 'rejoin-more') return showRejoin({ ...rejoin, page: (rejoin.page ?? 0) + 1, error: '' });
  if (action === 'resume-room') {
    const saved = rememberedPlayer(button.dataset.code);
    if (saved) startSession(saved);
    else openDialog('join', button.dataset.code);
    return;
  }
  // The phone home's "Scan the QR code" opens the join pop-up with the camera already on.
  if (action === 'join' && button.dataset.scan && canScan()) {
    openDialog('join');
    return content.querySelector('[data-action="scan-start"]')?.click();
  }
  if(action==='question-history-clear') {
    if(!confirm('Clear the question history saved on this browser?'))return;
    const cleared=clearQuestionHistory();
    const status=content.querySelector('[data-history-status]');
    const count=content.querySelector('[data-history-count]');
    if(cleared) {
      if(count)count.textContent='0 remembered questions';
      button.disabled=true;
      if(status)status.textContent='Question history cleared. Future games on this browser will treat these questions as unseen.';
    } else if(status) status.textContent='This browser would not allow its saved history to be cleared. Check its site-storage permissions and try again.';
    return;
  }
  if (action === 'help' || action === 'preview-film') {
    const mode = action === 'preview-film' ? button.dataset.mode : undefined;
    if (action === 'preview-film' && (!modeName(mode) || !hasFilm(mode))) return;
    openDialog('help', undefined, mode);
    siteGuideTrigger = button;
    return;
  }
  if (action === 'question-history') return openDialog('question-history');
  if (['host', 'join', 'themes', 'practice', 'library', 'recent-rooms', 'device'].includes(action)) return openDialog(action, button.dataset.category, button.dataset.mode);
  if (action === 'screen-choice') {
    rememberScreen(button.dataset.screen === 'auto' ? undefined : button.dataset.screen);
    location.replace(location.pathname);
    return;
  }
  if (action === 'theme') {
    previewStyle(button.dataset.theme);
    return openDialog('themes');
  }
  if (action === 'close') {
    dialog.close();
    releaseSiteGuide();
    return;
  }
  if (action === 'relic-guide' && session && state?.mode === 'relicriot' && state.phase === 'card-table') {
    const current = session, game = state.game, cardGame = state.cardTable?.gameId, cardPhase = state.cardTable?.phase;
    const entry = button.dataset.relicEntry;
    const show = () => {
      if (session !== current || state?.game !== game || state?.mode !== 'relicriot' || state.phase !== 'card-table' || state.cardTable?.gameId !== cardGame || state.cardTable?.phase !== cardPhase || dialog.open) return;
      openDialog('relic-field-guide', entry);
    };
    return onDemand.retry('relic-guide').then(show, show);
  }
  if (action === 'cup-setup' && session && state) return openDialog('cup-setup');
  if (action === 'cup-leave-ask' && session && state) return openDialog('cup-leave');
  if (action === 'night' && session && state) return openDialog('night');
  if (action === 'night-recap' && session && state) return openDialog('night-recap');
  if (action === 'room-safety' && session && state) {
    const current = session;
    return onDemand.retry('room-safety').then(() => {
      if (session !== current) return;
      onDemand.module('room-safety')?.openRoomSafety({api:(path, body) => {
        if (session !== current) return Promise.reject(new Error('This room is no longer open on this device.'));
        return api('/' + current.code + path, body, current.key);
      }, onChange:() => session === current ? refresh() : undefined});
    }, () => showGameError(new Error('Room safety didn’t load. Check the connection and try again.')));
  }
  // Testers' Report a problem form (tester-feedback.js): from the phone home, How to play and room safety.
  if (action === 'report-problem') {
    const fromSafety = Boolean(button.closest('dialog.room-safety-dialog'));
    if (fromSafety) closeRoomSafety();
    const trigger = fromSafety ? document.querySelector('[data-action="room-safety"]') : button;
    return onDemand.retry('tester-feedback').then(() => onDemand.module('tester-feedback')?.openTesterFeedback({game:feedbackGame(), trigger}), () => {
      const message = 'The Report a problem form didn’t load. Check the connection and try again.';
      if (document.querySelector('#game-error')) showGameError(new Error(message)); else alert(message);
    });
  }
  if (action === 'install-app') return promptInstall();
  if (action === 'view-retry') return retryGameView();
  if (action === 'view-reload') return location.reload();
  // A player leaving mid-game is asked first: the Home button sits beside the timer.
  if (action === 'leave') {
    if (session && !session.host && state && !['lobby', 'finished', 'waiting'].includes(state.phase) && !confirm('Leave this game? You can join again with the room code.')) return;
    return leave();
  }
  if (action === 'party-start' && session && state?.gathering) { button.disabled = true; return api('/' + session.code + '/welcome', { action: 'party', game: state.game }).catch(error => { button.disabled = false; showGameError(error); }); }
  if (action === 'party-skip' && session && state?.gathering) { button.disabled = true; return api('/' + session.code + '/browse', { open: true, skipIntro: true, game: state.game }).catch(error => { button.disabled = false; showGameError(error); }); }
  if (action === 'guide-play' && session && state?.phase === 'lobby' && !state.briefing) return briefingAction('play');
  if (action === 'guide-skip' && session && state?.briefing) return briefingAction('skip');
  if (action === 'welcome-play' && session?.host && !state?.welcome) return welcomeAction('start');
  if (action === 'welcome-skip' && session) return welcomeAction('skip');
  if (action === 'welcome-tour' && session) return welcomeAction('tour');
  if (action === 'picker-open' && session && state?.phase === 'lobby') {
    return api('/' + session.code + '/browse', { open: true, game: state.game }).catch(error => showGameError(error));
  }
  if (action === 'picker-step' && session && state?.picker) return stepPicker(Number(button.dataset.direction));
  if (action === 'picker-settings' && session && state?.picker && !isComingSoon(centredPick())) return centredPick() === 'marble'
    ? chooseMarble(button) : openDialog('configure', openingCategory(centredPick()), centredPick());
  // After Hours (18+) for the whole night: the games with grown-up prompts use them; nothing else changes.
  if (action === 'after-hours-night' && session && state && ['lobby', 'finished'].includes(state.phase)) {
    button.disabled = true;
    return api('/' + session.code + '/after-hours', { on: !state.afterHoursNight, game: state.game })
      .catch(showGameError).finally(() => { if (button.isConnected) button.disabled = false; });
  }
  if (action === 'picker-play' && session && state?.picker) {
    if (isComingSoon(centredPick())) return;
    if (centredPick() === 'marble') return chooseMarble(button);
    // The game's settings come first; it is only chosen when they are confirmed.
    return openDialog('configure', openingCategory(centredPick()), centredPick());
  }
  if (action === 'again' || action === 'configure') return openDialog(action === 'again' ? 'rematch' : 'configure', state.category);
  if (action === 'party') {
    if (isComingSoon(button.dataset.mode)) return;
    // Phones and small tablets are controllers: recommend a TV before turning one into the main screen.
    if (smallScreen() && !button.dataset.anyway) return openDialog('bigscreen', undefined, button.dataset.mode);
    // "This screen is our TV": remember it, and lay the page out like a TV from now on.
    // A touchscreen (a phone or tablet) is the TV for this visit only, so it is a phone again when it next joins a game.
    if (button.dataset.screen === 'tv') { rememberScreen('tv', { visitOnly: hasTouchscreen() }); prepareTvScreen(); window.dispatchEvent(new Event('jambaloop-screen')); }
    if (dialog.open) dialog.close();
    // Hosting from a game's own tile chooses that game, so its settings page comes first. Host a party on its own
    // opens the room straight away: the captain picks a game there, and gets the page then.
    if (modes.some(([id]) => id === button.dataset.mode))
      return openDialog('host', button.dataset.category ?? partySettings(button.dataset.mode, previewTheme).category, button.dataset.mode, undefined, { launch: true });
    button.disabled = true;
    // On the phone home the launcher (and its message line) is hidden, so a hosting error shows under the hosting line.
    const message = document.querySelector('.phone-home-on [data-host-error]') ?? document.querySelector('#home-error');
    try {
      // Lobby first: everyone joins, then the captain picks the game on the carousel.
      const settings = { mode: 'classic', category: 'mixed', count: 10, seconds: STANDARD_QUESTION_SECONDS, format: 'mixed', theme: previewTheme, scoreInterval: defaultScoreInterval };
      const room = await api('', { ...settings, picker: true, seenQuestions: readQuestionHistory() });
      startSession({ code: room.code, key: room.host, host: true });
    } catch (error) {
      if (message) message.textContent = error.message;
    } finally {
      button.disabled = false;
    }
    return;
  }
  if (action === 'home-sound') { await toggleSound(); paintHomeSound(); return; }
  if (!session || !state) return;
  const current = session;
  // Disabling a pressed button can blur it before an SSE render arrives.
  // Remember keyboard focus for this request, scoped to its current round.
  const punchlineRequestFocus = action === 'punchline-show' && document.activeElement === button
    ? {game:state.game, index:state.index, phase:state.phase, action:button.dataset.showAction} : undefined;
  // Likewise the remote stays on the computer players' level button that was pressed, after the lobby redraws.
  const computerRequestFocus = (action === 'computer-add' || action === 'computer-fill') && document.activeElement === button
    ? {game:state.game, level:button.dataset.level} : undefined;
  button.disabled = true;
  try {
    if (action === 'tv-focus') {
      tvFocus = !tvFocus;
      const stage = app.querySelector('.host-screen');
      stage.classList.toggle('tv-focus', tvFocus);
      button.setAttribute('aria-pressed', String(tvFocus));
      const label = tvFocus ? 'Exit TV focus' : 'TV focus';
      button.setAttribute('aria-label', label);
      button.querySelector('span').textContent = label;
    } else if (action === 'read-aloud') {
      readQuestions = !readQuestions;
      store('jambaloop-read-aloud', readQuestions ? '1' : '0');
      readQuestion(state);
      render(state);
    } else if (action === 'sound') {
      await toggleSound();
      readQuestion(state);
      render(state);
      updateTimer();
    } else if (action === 'fullscreen') {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } else if (action === 'show-join') {
      content.innerHTML = `<div class="eyebrow">JOIN JAMBALOOP</div><h2 id="dialog-title">Room ${state.code}</h2>
        <p>Scan from a phone on the same Wi-Fi. If the link fails, return to the lobby and choose a different phone address.</p>
        <img class="qr join-dialog-qr" src="${state.qr}" alt="QR code to join room ${state.code}">
        <p class="join-url">${escape(state.joinUrl)}</p>
        <button class="button outline" data-action="copy">${icons('link')} Copy join link</button>`;
            dialog.showModal();
    } else if (action === 'copy') {
      try {
        await navigator.clipboard.writeText(state.joinUrl);
        button.textContent = 'Link copied!';
      } catch {
        content.innerHTML = `<h2 id="dialog-title">Share join link</h2><label>Join link<input readonly value="${escape(state.joinUrl)}"></label>`;
        if (!dialog.open) dialog.showModal();
        content.querySelector('input').select();
      }
    } else if(action==='estimate-reveal-skip'){
      await api('/'+current.code+'/estimate-reveal-skip',{game:state.game,index:state.index});
      await refresh();
    } else if (action === 'punchline-show') {
      if (state.mode !== 'punchline' || Number(button.dataset.showVersion) !== state.party?.show?.version) return;
      await api('/' + current.code + '/punchline-show', {
        game:state.game, index:state.index, phase:state.phase,
        version:Number(button.dataset.showVersion), action:button.dataset.showAction,
      });
      if (session === current) await refresh();
    } else if (action === 'ceremony-next') {
      await api('/' + current.code + '/ceremony', { game: state.game, next: true });
      await refresh();
    } else if (action === 'award-open') {
      const award = state.ownAwards?.find(entry => entry.id === button.dataset.award);
      if (award) openAward(award);
    } else if (action === 'ceremony-skip') {
      await api('/' + current.code + '/ceremony', { game: state.game });
      await refresh();
    } else if (action === 'lobby-page') {
      lobbyPage = button.dataset.page ?? '';
      render(state);
      app.querySelector('.hand-lobby h2')?.scrollIntoView?.({ block: 'nearest' });
    } else if (action === 'ready-toggle') {
      await api('/' + current.code + '/ready', { ready: !state.player.ready, lobbyVersion: state.lobbyVersion });
      await refresh();
    } else if (action === 'clock') {
      const { game, index, phase, clockVersion, pausedAt } = state;
      await api('/' + current.code + '/pause', { game, index, phase, clockVersion, paused: !pausedAt });
      await refresh();
    } else if (action === 'quick-replay') {
      await api('/' + current.code + '/rematch', { game: state.game, sameGame: true });
      await refresh();
    } else if (action === 'choose-game') {
      // Back to the carousel with the same group; the scores of the night carry on.
      await api('/' + current.code + '/rematch', { game: state.game, sameGame: true, picker: true });
      await refresh();
    } else if (action === 'remove-seat') {
      if (state.phase !== 'lobby') return;
      await api('/' + current.code + '/remove-seat', { game: state.game, player: button.dataset.player });
      await refresh();
    } else if (action === 'computer-add' || action === 'computer-fill' || action === 'computer-remove') {
      // The lobby's computer players: the TV host or captain adds one at a level, or removes one.
      if (state.phase !== 'lobby') return;
      await api('/' + current.code + '/computer', action === 'computer-add'
        ? { game: state.game, action: 'add', level: button.dataset.level }
        : action === 'computer-fill' ? { game: state.game, action: 'fill' }
        : { game: state.game, action: 'remove', player: button.dataset.player });
      await refresh();
    } else if (action === 'end-game-ask' || action === 'end-game-cancel') {
      endConfirm = action === 'end-game-ask' ? { session: current, game: state.game } : undefined;
      render(state);
      app.querySelector(endConfirm ? '[data-action="end-game-cancel"]' : '[data-action="end-game-ask"]')?.focus({ preventScroll: true });
    } else if (action === 'end-game-confirm') {
      if (!endConfirming(state)) return;
      const game = state.game;
      endConfirm = undefined;
      roomToolsOpen = false;
      await api('/' + current.code + '/end-game', { game, confirm: true });
      await refresh();
    } else if (action === 'room-tools') {
      roomToolsOpen = !roomToolsOpen;
      render(state);
      app.querySelector(roomToolsOpen ? '.room-tools select, .room-tools button' : '[data-action="room-tools"]')?.focus({ preventScroll: true });
    } else if (action === 'captain-pass' || action === 'phone-results') {
      openDialog(action);
    } else if (action === 'captain-pass-to') {
      try {
        await api('/' + current.code + '/captain', { player: button.dataset.player, game: state.game });
        if (session !== current) return;
        dialog.close();
        await refresh();
      } catch (error) {
        const note = dialog.querySelector('.error');
        if (!note) throw error;
        note.textContent = error.message;
      }
    } else if (action === 'captain-notice-ok') {
      captainNoticeSeen = captainNoticeKey(state);
      render(state);
    } else if (action === 'cover-ask' || action === 'cover-cancel') {
      coverConfirm = action === 'cover-ask' && state.captainCover?.confirm ? { session: current, token: coverToken(state) } : undefined;
      render(state);
    } else if (action === 'cover-confirm') {
      await sendCoverPass(current);
    } else if (action === 'cover-grid-skip') {
      if (state.party?.type === 'gridgambit' && state.captainCover?.kind === 'grid-skip')
        await api('/' + current.code + '/party', { action: 'skip', game: state.game, index: state.index, turn: state.party.turn, tile: state.party.selected?.id, confirm: false });
      await refresh();
    } else if (action === 'potato-rescue') {
      await api('/' + current.code + '/potato-rescue', { game: state.game, step: state.party.step });
      await refresh();
    } else if (action === 'cup-next' || action === 'cup-leave') {
      await api('/' + current.code + '/cup', { action:action.slice(4), game:state.game, id:state.cup?.id });
      if (action === 'cup-leave') dialog.close();
      await refresh();
    } else if (action === 'night-next') {
      await api('/' + current.code + '/playlist/next', { game: state.game, version: state.night.version });
      await refresh();
    } else if (action === 'predict') {
      await api('/' + current.code + '/predict', { game: state.game, index: state.index, guess: button.dataset.guess });
      await refresh();
    } else if (action === 'board-path') {
      await api('/' + current.code + '/board-path', { index: state.index, game: state.game, path: button.dataset.path });
      await refresh();
    } else if (action === 'danger-pass') {
      // Pass on Danger: the server decides whether this question still takes a pass; a stale tap is refused there.
      if (state.phase !== 'question' || answerIsPending(state) || !twistCanPass(state)) return;
      await api('/' + current.code + '/pass', { game: state.game, index: state.index, questionVersion: state.questionVersion ?? 0 });
      if (session === current) { signature = undefined; await refresh(); }
    } else if (action === 'dice-choice') {
      await api('/' + current.code + '/dice-choice', { game: state.game, index: state.index, choice: button.dataset.choice });
      await refresh();
    } else if (action === 'roll') {
      // The wheel's flick, in turns a second, when a thumb let it go; the Spin button sends none.
      const speed = button.dataset.speed === undefined ? undefined : Number(button.dataset.speed);
      delete button.dataset.speed;
      if (state.mode === 'wheel') letGo(app, speed ?? 1.4);
      await api('/' + current.code + '/roll', { index: state.index, game: state.game, speed });
      await refresh();
    } else if (action === 'advance') {
      await api('/' + current.code + '/advance', { phase: state.phase, index: state.index, game: state.game, lobbyVersion: state.lobbyVersion, clockVersion:state.clockVersion,
        ...(state.mode === 'punchline' ? {punchlineVersion:state.party?.show?.version} : {}),
        ...(state.party?.showing === undefined ? {} : { showing: state.party.showing }),
      });
      await refresh();
    } else if (['answer', 'submit-special'].includes(action) && !answerIsPending(state) && state.phase === 'question' && state.selection === undefined) {
      const questionVersion = Number(button.closest('[data-question-version]')?.dataset.questionVersion);
      if (questionVersion !== (state.questionVersion ?? 0)) return;
      const answer = { index: state.index, questionVersion, option: action === 'answer' ? Number(button.dataset.option) : specialValue, game: state.game };
      const stillCurrent = () => session === current && state?.game === answer.game && state.index === answer.index
        && (state.questionVersion ?? 0) === answer.questionVersion && state.phase === 'question';
      const submission = {session: current, ...answer};
      submittingAnswer = submission;
      render(state);
      updateTimer();
      try {
        await api('/' + current.code + '/answer', answer);
        if (stillCurrent()) state.selection ??= answer.option;
      } catch (error) {
        // A late response to the replaced card must not mark or alarm the new one.
        if (stillCurrent()) throw error;
      } finally {
        if (submittingAnswer === submission) submittingAnswer = undefined;
        if (current === session) {
          signature = undefined;
          render(state);
          updateTimer();
        }
      }
      if (session === current) await refresh();
    }
  } catch (error) {
    const warning = document.querySelector('#game-error');
    if (warning) warning.textContent = error.message;
  } finally {
    button.disabled = false;
    if (computerRequestFocus && session === current && state?.phase === 'lobby' && state.game === computerRequestFocus.game
        && [document.body, button].includes(document.activeElement)) {
      ((computerRequestFocus.level && app.querySelector(`button[data-action="computer-add"][data-level="${CSS.escape(computerRequestFocus.level)}"]:enabled`))
        ?? app.querySelector('[data-action="advance"]:enabled'))?.focus({preventScroll:true});
    }
    if (punchlineRequestFocus && session === current && state?.mode === 'punchline'
        && state.game === punchlineRequestFocus.game && state.index === punchlineRequestFocus.index
        && state.phase === punchlineRequestFocus.phase && !dialog.open
        && [document.body, button].includes(document.activeElement)) {
      const control = app.querySelector(`[data-action="punchline-show"][data-show-action="${CSS.escape(punchlineRequestFocus.action)}"]:enabled`)
        ?? app.querySelector('[data-action="punchline-show"]:enabled, [data-action="advance"]:enabled');
      control?.focus({preventScroll:true});
    }
  }
});

// Sketch strokes are streamed without waiting for the full UI refresh, keeping the artist's pen steady. The pen is
// wired up once, when its module arrives with Sketch Sprint's view (before the drawing board is first drawn).
gameViews.onChange(({key, ok}) => {
  if (!ok || key !== 'sketch-canvas') return;
  gameViews.module('sketch-canvas')?.connectSketchPainter(async data=>{
    if(!session||state?.mode!=='sketch'||!state.party?.drawing||state.phase!=='sketch-draw')return;
    const game=state.game,index=state.index;
    await api('/'+session.code+'/party',{...data,game,index});
  });
});

dialog.addEventListener('cancel', event => {
  if (!siteGuideCleanup) return;
  event.preventDefault();
  dialog.close();
  releaseSiteGuide();
});
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  // The browser hands the highlight back to the button that opened this. If the room has drawn that button again
  // since, it has nowhere to go, and a remote would start again from nothing: give it to the new one.
  const opener = dialogOpener;
  dialogOpener = undefined;
  if (opener?.dataset.action && !opener.isConnected && (document.activeElement === document.body || dialog.contains(document.activeElement)))
    app.querySelector(`[data-action="${CSS.escape(opener.dataset.action)}"]`)?.focus({ preventScroll: true });
  endSettingsPage();
  dialog.classList.remove('settings-page');
  stopScan?.(); stopScan = undefined;
  content.querySelector('video')?.pause();
  releaseSiteGuide();
});
window.addEventListener('jambaloop-native-back', event => {
  // Illustrated/reduced-motion guides use a section rather than an HTML dialog.
  // Let a real modal close first; otherwise skip the visible guide through its
  // existing control so the shared room and its soundtrack advance together.
  if (document.querySelector('dialog[open]')) return;
  const skip = document.querySelector('.guide-show:not(dialog) .guide-skip');
  if (!skip || !skip.getClientRects().length || skip.disabled) return;
  event.preventDefault();
  skip.click();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || dialog.open || session || !homeSelected) return;
  const id = homeSelected;
  homeSelected = undefined;
  renderModeCards(homeFilter);
  app.querySelector(`[data-action="preview-mode"][data-mode="${id}"]`)?.focus({preventScroll:true});
});
// Reflow at the desktop all-games threshold, including rotation and window resizing.
matchMedia('(min-width: 1100px) and (min-height: 700px)').addEventListener('change', () => {
  if(session || !app.querySelector('[data-home-shell]')) return;
  homePage=0;
  renderModeCards(homeFilter);
});
matchMedia('(max-width: 900px)').addEventListener('change', () => {
  if (session || !app.querySelector('[data-home-shell]')) return;
  homePage = 0;
  homeSelected = undefined;
  renderModeCards(homeFilter);
});
matchMedia('(max-width: 760px)').addEventListener('change', () => {
  if (session || !app.querySelector('[data-home-shell]')) return;
  homePage = 0;
  homeSelected = undefined;
  renderModeCards(homeFilter);
  syncPhoneHome();
});
// The phone layout comes and goes with rotation, resizing and "This screen is our TV": the phone home follows it.
new MutationObserver(syncPhoneHome).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/** Turn the shelf by `delta` games; the page and voice guide follow. */
function stepCarousel(delta) {
  onDemand.prefetch('settings-page');
  const carousel = app.querySelector('#game-carousel');
  if (!carousel || carousel.hidden || !delta) return;
  const list = homeLauncherModes(homeFilter);
  carouselIndex = wrapIndex(carouselIndex + delta, list.length);
  if (!moveCarousel(carousel, list, carouselIndex, carouselVoice)) carousel.innerHTML = carouselView(list, carouselIndex, carouselVoice);
  const mode = list[carouselIndex][0];
  themeHome(app.querySelector('[data-home-shell]'), mode);
  stopNarration();
  clearTimeout(carouselTimer);
  // Speak only once the shelf settles, so quick browsing stays quiet.
  if (carouselVoice) carouselTimer = setTimeout(() => {
    if (!carouselVoice || session || dialog.open || homeTab !== 'games' || !carouselActive()) return;
    const games = carousel.closest('[data-home-panel="games"]');
    if (!games || games.hidden || carousel.hidden || carousel.offsetParent === null || app.querySelector('#game-carousel') !== carousel) return;
    if (carousel.querySelector('.carousel-card[aria-current="true"]')?.dataset.mode !== mode || launcherRoute(mode) || isComingSoon(mode)) return;
    toggleNarration(mode);
  }, 700);
}

function carouselInput(event) {
  const carousel = app.querySelector('#game-carousel');
  return !session && !document.querySelector('dialog[open]') && carousel && !carousel.hidden && carousel.offsetParent !== null
    && !event.target.closest?.('input, textarea, select, [contenteditable="true"]');
}
// Left/right arrow keys turn the shelf. On the TV (a remote's left/right) only while a game on it, or one of
// its arrows, is highlighted; anywhere else they move between the tabs and buttons like the other arrows
// (owner report, 29 November 2026: on the Fire TV, left and right always spun the shelf, so the Topics, My
// quizzes and Styles tabs and Host a party could not be reached). On a laptop keyboard they turn it as before.
document.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || !carouselInput(event)) return;
  if (isTvScreen() && !event.target.closest?.('.carousel-stage')) return;
  event.preventDefault();
  stepCarousel(event.key === 'ArrowLeft' ? -1 : 1);
  const centre = app.querySelector('.carousel-card[aria-current="true"]');
  if (document.activeElement?.classList.contains('carousel-card')) centre?.focus({ preventScroll: true });
});
// The room’s game carousel turns with a laptop’s arrow keys too, like the shelf on the home screen. A TV remote’s
// arrows move the highlight instead (tv-remote.js), and the keys stay with a dialog, a text field or the welcome
// show while one is up.
document.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  if (isTvScreen() || !session || !state?.picker || welcome || guide || document.querySelector('dialog[open]')) return;
  if (!app.querySelector('[data-action="picker-step"]') || event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
  event.preventDefault();
  stepPicker(event.key === 'ArrowLeft' ? -1 : 1);
});
let carouselWheelAt = 0;
document.addEventListener('wheel', event => {
  if (!event.target.closest?.('.carousel-stage') || !carouselInput(event)) return;
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  if (Math.abs(delta) < 8) return;
  event.preventDefault();
  if (performance.now() - carouselWheelAt < 380) return;
  carouselWheelAt = performance.now();
  stepCarousel(Math.sign(delta));
}, { passive: false });
let carouselSwipe;
// The click that follows a swipe must not also pick the card under the finger.
let carouselSwipedAt = 0;
document.addEventListener('pointerdown', event => {
  if (event.target.closest?.('.carousel-track') && event.isPrimary) carouselSwipe = { x: event.clientX, id: event.pointerId };
});
document.addEventListener('pointerup', event => {
  if (!carouselSwipe || carouselSwipe.id !== event.pointerId) return;
  const dx = event.clientX - carouselSwipe.x;
  carouselSwipe = undefined;
  if (Math.abs(dx) > 50 && carouselInput(event)) {
    stepCarousel(dx < 0 ? 1 : -1);
    carouselSwipedAt = performance.now();
  }
});
carouselScreen.addEventListener('change', () => {
  if (!session && app.querySelector('[data-home-shell]')) renderModeCards(homeFilter);
});

// ?tv, ?phone or ?auto in the address chooses this screen; ?device opens the screen check.
const screenCheck = readScreenChoice();
prepareTvScreen();
if (isTvScreen()) recordPageLoad();
// Installing Jambaloop on a phone from the browser (no app store): any [data-install-slot] on screen shows
// the offer this device supports, and updates when the browser makes or withdraws its offer.
const fillInstallSlots = () => {
  const offer = installOfferView(installKind({ isTv: isTvScreen }));
  for (const slot of document.querySelectorAll('[data-install-slot]')) {
    if (slot.innerHTML !== offer) slot.innerHTML = offer;
    slot.hidden = !offer;
    slot.dataset.filled = '';
  }
};
setUpInstall({ isTv: isTvScreen });
onInstallChange(fillInstallSlots);
new MutationObserver(() => { if (document.querySelector('[data-install-slot]:not([data-filled])')) fillInstallSlots(); })
  .observe(document.querySelector('#app'), { childList: true, subtree: true });
// On the TV, the remote's arrows move between buttons and OK presses them.
enableRemote(isTvScreen);
// The phone layout is known first, so a phone opens straight on its own home screen.
mobileDeck();
renderHome();
const entryParams = new URLSearchParams(location.search);
const code = entryParams.get('join');
const saved = restoreRoomSession();
// The screen check is a deliberate visit: it is not replaced by a saved room or a join form. Choosing reloads the page.
if (screenCheck) openDialog('device');
else if (saved && (!code || saved.code === code && !saved.host)) startSession(saved);
else if (code) {
  const remembered = rememberedPlayer(code);
  if (remembered) startSession(remembered);
  else openDialog('join', code);
} else if (entryParams.get('guide') === 'welcome') openDialog('help');
// The first screen is drawn: the launch splash can lift, or the intro can start (launch-splash.js).
markAppReady();
function reconnectNow() {
  if (!session) return;
  if (stream && Date.now() - lastUpdate > 15000) stream.abort();
  if (!stream) {
    nextConnect = 0;
    connect();
  }
  refresh();
}
window.addEventListener('online', reconnectNow);
// Offline mid-game: a game view that failed to load is fetched again as soon as the connection is back.
window.addEventListener('online', () => { if (holdingShown && state && gameViews.status(state.mode) === 'failed') retryGameView(); });
window.addEventListener('offline', () => {
  if (session) setConnectionStatus(true);
});
window.addEventListener('pageshow', event => {
  if (event.persisted) reconnectNow();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') reconnectNow();
  else { raceSound?.stop(); promptReader.cancel(); }
});
window.addEventListener('pagehide', () => { raceSound?.stop(); promptReader.cancel(); });
setInterval(() => {
  if (!session) return;
  if (stream && Date.now() - lastUpdate > 26000) stream.abort();
  if (!stream) {
    if (Date.now() - lastPoll >= 3500) refresh();
    if (Date.now() >= nextConnect) connect();
  } else if (Date.now() - lastUpdate > 2500 && !streamReady) refresh();
  // A phone says it is still here: one that dies or loses its signal can leave its live stream looking open for minutes,
  // and its seat and the captain's role wait on that (room-presence.js on the server).
  if (!session.host && streamReady && Date.now() - lastHere >= 2800) {
    lastHere = Date.now();
    api('/' + session.code + '/here', {}).catch(() => {});
  }
  askForKeep();
}, 1000);
setInterval(() => {
  updateLead();
  updateTimer();
  updateCeremony();
  updateSoCloseReveal();
  showAnswerPage(app);
  if (state?.phase === 'score-break') updateScoreBreak(app, Date.now() + offset);
}, 150);
// Buttons on the floor also come and go between drawings (the podium's, a stylesheet arriving).
setInterval(placeRoomSign, 1000);
