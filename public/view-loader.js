// Each game's own view code, fetched only when that game is on screen (lazy game views, 6 December 2026).
//
// The home screen and the lobby need none of it, so these modules are not in app.js's static import graph and the
// page does not announce them with modulepreload. Each one is named below with a written-out dynamic import, which
// is how the server finds it for the page's import map (static-assets.js): a dynamic import still resolves to the
// file's versioned address and is cached for a year like every other script.
//
// How the screen uses it (public/app.js):
//  - `need(mode)` before drawing a game: true when every module the mode draws with is here. Otherwise it starts the
//    import and the screen shows a neutral holding frame (`holdingView`) with no game or player data in it, then draws
//    again as soon as `onChange` reports the module. A failed import (offline mid-game, a deploy in between) shows a
//    plain "try again" message instead of a blank screen; Retry, or the connection coming back, imports again.
//  - `prefetch(mode)` as soon as a game is picked in the lobby (and for the next game in a playlist), so pressing
//    Start does not wait for the network.
//  - `module(key)` to call a loaded module from code that only runs while its game is on screen.

/** Every lazily loaded module, by name. The addresses must stay written out: the import map is built from them. */
export const viewImporters = Object.freeze({
  'bank-view': () => import('./bank-view.js'),
  'strike-view': () => import('./strike-view.js'),
  'offer-view': () => import('./offer-view.js'),
  'card-table-view': () => import('./card-table-view.js'),
  'slam-deck-view': () => import('./slam-deck-view.js'),
  'main-event-view': () => import('./main-event-view.js'),
  'quiz-race-view': () => import('./quiz-race-view.js'),
  'quiz-race-track': () => import('./quiz-race-track.js'),
  'dash-lanes': () => import('./dash-lanes.js'),
  'grid-gambit-view': () => import('./grid-gambit-view.js'),
  'more-less-view': () => import('./more-less-view.js'),
  'debate-view': () => import('./debate-view.js'),
  'bloodmoon-view': () => import('./bloodmoon-view.js'),
  'catch-up-view': () => import('./catch-up-view.js'),
  'over-the-edge-view': () => import('./over-the-edge-view.js'),
  'shade-view': () => import('./shade-view.js'),
  'dont-look-view': () => import('./dont-look-view.js'),
  'sketch-view': () => import('./sketch-view.js'),
  'rare-find-view': () => import('./rare-find-view.js'),
  'top-answers-view': () => import('./top-answers-view.js'),
  'brain-ladder-view': () => import('./brain-ladder-view.js'),
  'spotlight-view': () => import('./spotlight-view.js'),
  'same-page-view': () => import('./same-page-view.js'),
  'fork-view': () => import('./fork-view.js'),
  'bluff-view': () => import('./bluff-view.js'),
  'punchline-show': () => import('./punchline-show.js'),
  // Round two (6 December 2026): the modules left static in the first round, now that their shared parts moved out.
  'so-close-view': () => import('./so-close-view.js'),
  'so-close-reveal': () => import('./so-close-reveal.js'),
  'so-close-ruler': () => import('./so-close-ruler.js'),
  'sketch-canvas': () => import('./sketch-canvas.js'),
  'potato-stage': () => import('./potato-stage.js'),
  'knockout-ladder': () => import('./knockout-ladder.js'),
  'wheel-turn-view': () => import('./wheel-turn-view.js'),
  'wheel-spin': () => import('./wheel-spin.js'),
});

/**
 * What the screen calls in each module. A module without them is treated as not loaded: after a deploy a page that
 * is still open could otherwise fetch a newer file that no longer matches it (the page then offers a reload).
 */
export const viewExports = Object.freeze({
  'bank-view': ['bankView', 'animateBankChange'],
  'strike-view': ['strikeView', 'strikeAction', 'strikeAfterRender', 'disposeStrike', 'strikeCaption'],
  'offer-view': ['offerView', 'animateOfferChange'],
  'card-table-view': ['cardTableView', 'cardTableRoundLabel', 'animateCardTableChange'],
  'slam-deck-view': ['slamDeckView', 'slamRoundLabel', 'animateSlamChange', 'fitSlamReveal'],
  'main-event-view': ['mainEventView', 'mainEventAction', 'mainEventAfterRender', 'mainEventLabel', 'mainEventPhoneKey', 'mainEventLobby', 'disposeMainEvent', 'mainEventStats'],
  'quiz-race-view': ['quizRaceView', 'updateRacePowers', 'sendRaceSteer'],
  'quiz-race-track': ['mountQuizRaceTrack'],
  'dash-lanes': ['mountDashLanes', 'updateDashNear', 'closingCall'],
  'grid-gambit-view': ['gridGambitView', 'handleGridGambitTopic'],
  'more-less-view': ['moreLessView'],
  'debate-view': ['debateView'],
  'bloodmoon-view': ['bloodmoonView'],
  'catch-up-view': ['catchUpView'],
  'over-the-edge-view': ['edgeView', 'syncEdgeStage'],
  'shade-view': ['shadeView', 'shadeLens', 'bindShade'],
  'dont-look-view': ['dontLookView'],
  'sketch-view': ['sketchView'],
  'rare-find-view': ['rareFindView'],
  'top-answers-view': ['topAnswersView'],
  'brain-ladder-view': ['brainLadderView'],
  'spotlight-view': ['spotlightView'],
  'same-page-view': ['samePageView'],
  'fork-view': ['forkView'],
  'bluff-view': ['bluffView'],
  'punchline-show': ['punchlinePresentationToggle', 'punchlineRoundView'],
  'so-close-view': ['soCloseView', 'soCloseRevealView'],
  'so-close-reveal': ['presentationFrame', 'phoneFrame', 'untilAnswer'],
  'so-close-ruler': ['createRulerMotion'],
  'sketch-canvas': ['connectSketchPainter', 'paintSketchBoard', 'clearSketch'],
  'potato-stage': ['potatoCircleView', 'potatoStanding', 'standingLine', 'animatePotato', 'potatoHeat', 'potatoSymbolsView', 'thawPotato'],
  'wheel-turn-view': ['wheelTurnView'],
  'wheel-spin': ['bindWheelFlick', 'driveWheel', 'letGo', 'quietWheel'],
  'knockout-ladder': ['heartsPhone', 'heartsShow', 'phoneHearts', 'playHearts'],
});

/** The modules each game mode draws with. A mode not listed here draws only with code already on the page. */
export const modeViews = Object.freeze({
  bank: ['bank-view'],
  strike: ['strike-view'],
  offer: ['offer-view'],
  relicriot: ['card-table-view'],
  colourcircuit: ['card-table-view'],
  slamdeck: ['slam-deck-view', 'main-event-view'],
  quizrace: ['quiz-race-view', 'quiz-race-track', 'dash-lanes'],
  gridgambit: ['grid-gambit-view'],
  moreless: ['more-less-view'],
  debate: ['debate-view'],
  bloodmoon: ['bloodmoon-view'],
  catchup: ['catch-up-view'],
  edge: ['over-the-edge-view'],
  shade: ['shade-view'],
  dontlook: ['dont-look-view'],
  sketch: ['sketch-view', 'sketch-canvas'],
  rare: ['rare-find-view'],
  topanswers: ['top-answers-view'],
  brain: ['brain-ladder-view'],
  spotlight: ['spotlight-view'],
  samepage: ['same-page-view'],
  tracks: ['fork-view'],
  bluff: ['bluff-view'],
  punchline: ['punchline-show'],
  soclose: ['so-close-view', 'so-close-reveal', 'so-close-ruler'],
  wayoff: ['so-close-view', 'so-close-reveal', 'so-close-ruler'],
  potato: ['potato-stage'],
  knockout: ['knockout-ladder'],
  wheel: ['wheel-turn-view', 'wheel-spin'],
});

/**
 * Round two (6 December 2026): modules that are not a game's view but that neither the home screen nor the lobby
 * needs. They load through a second loader (`onDemand`, below) by feature, with the same retry and export checks:
 *  - 'host-calls': Max and Poppy's in-game reactions and commentary pools (the TV, once Sound is on);
 *  - 'read-aloud': the question reader and its recorded clips (the TV, once Sound and Read questions are on);
 *  - 'quiz-library': the quiz editor (when the library is opened);
 *  - 'room-safety': the room safety panel and the After Hours age confirmation (when either is opened);
 *  - 'relic-guide': Relic Riot's Moonmoss field guide (when a phone or the TV opens it during Relic Riot);
 *  - 'tester-feedback': the testers' Report a problem form (when it is opened);
 *  - 'everyday-sounds': what every press, join, answer and result sounds like (the TV, once Sound is on);
 *  - 'settings-page': the full-screen layout of a game's settings (once a game can be chosen);
 *  - 'rejoin': "Were you already playing?" (a phone that enters the code of a room somebody has dropped out of).
 */
export const featureImporters = Object.freeze({
  'duo-scripts': () => import('./duo-scripts.js'),
  'public-prompt': () => import('./public-prompt.js'),
  'quiz-editor': () => import('./quiz-editor.js'),
  'room-safety': () => import('./room-safety.js'),
  'relic-field-guide': () => import('./relic-field-guide.js'),
  'tester-feedback': () => import('./tester-feedback.js'),
  'everyday-sounds': () => import('./everyday-sounds.js'),
  'settings-page': () => import('./settings-page.js'),
  'rejoin': () => import('./rejoin.js'),
});

/** What the screen calls in each of those modules (as `viewExports`). */
export const featureExports = Object.freeze({
  'duo-scripts': ['hostPoolFor', 'stagedPool'],
  'public-prompt': ['publicPrompt'],
  'quiz-editor': ['openLibrary'],
  'room-safety': ['openRoomSafety', 'closeRoomSafety', 'confirmAdultAccess'],
  'relic-field-guide': ['relicFieldGuideView', 'bindRelicFieldGuide'],
  'tester-feedback': ['openTesterFeedback'],
  'everyday-sounds': ['clockTick', 'dipFor', 'leadBeat', 'momentsOf', 'playMotif', 'pressMoment', 'recordingsFor', 'soundsFor', 'verdictMoments'],
  'settings-page': ['dressSettingsPage'],
  'rejoin': ['rejoinView'],
});

/** The modules each feature needs. */
export const featureModules = Object.freeze({
  'host-calls': ['duo-scripts'],
  'read-aloud': ['public-prompt'],
  'quiz-library': ['quiz-editor'],
  'room-safety': ['room-safety'],
  'relic-guide': ['relic-field-guide'],
  'tester-feedback': ['tester-feedback'],
  'everyday-sounds': ['everyday-sounds'],
  'settings-page': ['settings-page'],
  rejoin: ['rejoin'],
});

/**
 * A loader over a set of importers (the real ones above in the browser; stand-ins in the unit tests).
 * @param {Record<string, () => Promise<object>>} importers
 * @param {Record<string, string[]>} views the module names each mode needs
 * @param {{retryImport?: (key: string, attempt: number) => Promise<object>, exportsFor?: Record<string, string[]>}} [options]
 *   `retryImport`: how to import again after a failure (by default the same importer: modern browsers fetch a failed
 *   module again); `exportsFor`: functions a module must export to count as loaded
 */
export function createViewLoader(importers, views, {retryImport, exportsFor = {}} = {}) {
  const modules = new Map();
  const loading = new Map();
  const failed = new Map();
  const listeners = new Set();
  const keysFor = mode => (views[mode] ?? []).filter(key => importers[key]);
  const notify = event => { for (const listener of listeners) { try { listener(event); } catch (error) { console.error(error); } } };

  function load(key) {
    if (modules.has(key)) return Promise.resolve(modules.get(key));
    if (loading.has(key)) return loading.get(key);
    const attempt = failed.get(key)?.attempts ?? 0;
    // A promise even if the importer throws at once.
    const started = new Promise(resolve => resolve(attempt && retryImport ? retryImport(key, attempt) : importers[key]()));
    const promise = started.then(module => {
      const missing = (exportsFor[key] ?? []).filter(name => typeof module?.[name] !== 'function');
      if (missing.length) throw new Error(`${key}.js does not match this page (no ${missing.join(', ')})`);
      return module;
    }).then(module => {
      modules.set(key, module);
      loading.delete(key);
      failed.delete(key);
      notify({key, ok: true});
      return module;
    }, error => {
      loading.delete(key);
      failed.set(key, {error, attempts: attempt + 1});
      notify({key, ok: false, error});
      throw error;
    });
    loading.set(key, promise);
    return promise;
  }

  /** Starts every missing import a mode needs, except ones that failed and await a retry. */
  function start(mode) {
    for (const key of keysFor(mode)) if (!modules.has(key) && !failed.has(key)) load(key).catch(() => {});
  }

  return {
    /** True when the mode can be drawn now; otherwise starts its imports (a failed one waits for `retry`). */
    need(mode) {
      start(mode);
      return keysFor(mode).every(key => modules.has(key));
    },
    /** Starts a mode's imports ahead of time. Never throws; a failure is left for `need` and `retry` to show. */
    prefetch(mode) { start(mode); },
    /** Imports again whatever failed for this mode. Resolves when everything it needs is here (or rejects). */
    retry(mode) {
      const keys = keysFor(mode);
      return Promise.all(keys.map(key => load(key)));
    },
    /** 'ready', 'loading' or 'failed' for a mode. */
    status(mode) {
      const keys = keysFor(mode);
      if (keys.every(key => modules.has(key))) return 'ready';
      return keys.some(key => failed.has(key) && !loading.has(key)) ? 'failed' : 'loading';
    },
    /** Every mode with a failed import (the screen imports them again when the connection comes back). */
    failedModes() { return Object.keys(views).filter(mode => keysFor(mode).some(key => failed.has(key) && !loading.has(key))); },
    /** A loaded module, or undefined. */
    module(key) { return modules.get(key); },
    /** Calls `listener({key, ok, error})` each time an import finishes. Returns an unsubscribe function. */
    onChange(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    /** Loads every module (unit tests that draw game views, and nothing else). */
    loadAll() { return Promise.all(Object.keys(importers).map(key => load(key))); },
  };
}

const plainEscape = value => String(value).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);

/**
 * The neutral frame shown while a game's view code is on its way, or after it failed to arrive. It names only the
 * game (already public in the lobby): no question, card, role, score or player text, so nothing private can flash.
 */
export function holdingView({name = '', failed = false, escape = plainEscape} = {}) {
  const title = name ? escape(name) : 'The game';
  if (failed) return `<section class="game-panel view-holding-panel is-failed" role="alert" data-view-holding="failed">
    <div class="eyebrow">CONNECTION</div><h1>${title} didn’t load</h1>
    <p>Check the Wi-Fi or mobile data, then try again. The room keeps your place.</p>
    <div class="actions"><button class="button primary" type="button" data-action="view-retry">Try again</button>
    <button class="button outline" type="button" data-action="view-reload">Reload the page</button></div></section>`;
  return `<section class="game-panel view-holding-panel" role="status" aria-live="polite" data-view-holding="loading">
    <div class="eyebrow">GET READY</div><h1>${title}</h1><p><span class="view-holding-dots" aria-hidden="true"><i></i><i></i><i></i></span> Loading the game…</p></section>`;
}

/** After a failure, a fresh copy of the module itself (its dependencies still go through the import map). */
function bustedImport(key, attempt) {
  const base = typeof import.meta.resolve === 'function' ? import.meta.resolve(`./${key}.js`) : new URL(`./${key}.js`, import.meta.url).href;
  return import(`${base}${base.includes('?') ? '&' : '?'}retry=${attempt}`);
}

/** The page's one loader. */
export const gameViews = createViewLoader(viewImporters, modeViews, {
  exportsFor: viewExports,
  // The first retry asks for the same address; only if that fails too does it ask for a fresh one, for browsers that
  // remember a failed module.
  retryImport: (key, attempt) => attempt < 2 ? viewImporters[key]() : bustedImport(key, attempt),
});

/** The page's loader for the other on-demand modules (by feature, not by game mode). */
export const onDemand = createViewLoader(featureImporters, featureModules, {
  exportsFor: featureExports,
  retryImport: (key, attempt) => attempt < 2 ? featureImporters[key]() : bustedImport(key, attempt),
});
