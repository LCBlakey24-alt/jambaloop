import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { enableRemote, nextInDirection, nextRow } from '../public/tv-remote.js';
import { looksLikeTvBrowser } from '../public/device.js';

const box = (left, top, width = 100, height = 40) => ({ left, top, width, height });

function nativeBackSource() {
  const activity = readFileSync(new URL('../fire-tv-app/app/src/main/java/com/rookiequest/jambaloop/MainActivity.java', import.meta.url), 'utf8');
  const declaration = activity.match(/private static final String BACK_SCRIPT = ([\s\S]*?);\n/)[1];
  return {activity,script:declaration.match(/"(?:\\.|[^"\\])*"/g).map(JSON.parse).join('')};
}

test('the remote moves to the nearest button in the direction pressed, preferring ones in line', () => {
  // A row of three buttons and one below the middle.
  const from = box(200, 100);
  const others = [box(0, 100), box(400, 100), box(200, 200), box(420, 300)];
  assert.equal(nextInDirection(from, 'left', others), 0);
  assert.equal(nextInDirection(from, 'right', others), 1, 'the one in line, not the one further down');
  assert.equal(nextInDirection(from, 'down', others), 2);
  assert.equal(nextInDirection(from, 'up', others), -1, 'nothing above: stay put');
  // A grid: right from the top-left goes to top-middle, not to bottom-middle.
  const grid = [box(150, 0), box(150, 150), box(300, 0)];
  assert.equal(nextInDirection(box(0, 0), 'right', grid), 0);
});

test('up and down prefer the wide button overhead to a nearer one off to the side', () => {
  // The TV front page: from a small link at the end of the bottom bar, up is the big Start button in the middle.
  const link = { left: 1000, top: 660, width: 120, height: 40 };
  const start = { left: 420, top: 380, width: 640, height: 90 }, corner = { left: 0, top: 560, width: 90, height: 40 };
  assert.equal(nextInDirection(link, 'up', [corner, start]), 1);
  assert.equal(nextInDirection(start, 'down', [link, corner]), 0, 'and down again is the link under it');
});

test('in a list of rows, up and down go to the very next row and then the nearest button in it', () => {
  // The settings page: a row of four, a row of three and one wide button, so nothing lines up exactly.
  const four = [0, 110, 220, 330].map(left => box(left, 0));
  const three = [0, 150, 300].map(left => box(left, 60, 140));
  const wide = box(0, 120, 440);
  const boxes = [...four, ...three, wide];
  assert.equal(nextRow(four[3], 'down', boxes), 6, 'the nearest in the next row');
  assert.equal(nextRow(four[0], 'down', boxes), 4);
  assert.equal(nextRow(three[1], 'down', boxes), 7, 'never past a row');
  assert.equal(nextRow(wide, 'up', boxes), 5);
  assert.equal(nextRow(four[1], 'up', boxes), -1, 'the top of the list');
  assert.equal(nextRow(wide, 'down', boxes), -1);
});

test('OK with nothing highlighted highlights the main button, and then leaves OK to press it', () => {
  let listen, prevented = 0, primary = true;
  const button = { closest: () => null, getBoundingClientRect: () => box(0, 0), matches: () => true, focus() { doc.activeElement = this; } };
  const doc = { body: {}, querySelectorAll: () => [], querySelector: selector => selector === (primary ? '.button.primary' : '[data-action="advance"]') ? button : null };
  doc.activeElement = doc.body;
  const real = globalThis.getComputedStyle;
  globalThis.getComputedStyle = () => ({ visibility: 'visible', display: 'block' });
  try {
    let tv = false;
    enableRemote(() => tv, { document: doc, addEventListener: (name, handler) => { listen = handler; } });
    const ok = extra => listen({ key: 'Enter', target: doc.activeElement, preventDefault: () => prevented++, ...extra });
    ok();
    assert.equal(doc.activeElement, doc.body, 'a laptop keyboard is left alone');
    tv = true;
    ok({ repeat: true });
    assert.equal(doc.activeElement, doc.body, 'a held button is one press');
    ok();
    assert.equal(doc.activeElement, button, 'the first OK shows where the remote is');
    assert.equal(prevented, 1, 'and does not press it');
    ok();
    assert.equal(prevented, 1, 'the next OK is the button’s own');
    // During a reveal the only button on the bar is the outlined "Show them all": it is the one to land on.
    primary = false; doc.activeElement = doc.body;
    ok();
    assert.equal(doc.activeElement, button);
  } finally { globalThis.getComputedStyle = real; }
});

test('the Fire TV app is recognised as the TV, and the site listens to the remote only on a TV', () => {
  assert.ok(looksLikeTvBrowser('Mozilla/5.0 (Linux; Android 9; AFTKA; wv) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 JambaloopTV/1.0'));
  assert.ok(looksLikeTvBrowser('Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36 Chrome/120 Safari/537.36 JambaloopTV/1.0'), 'by the app\'s own name');
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /enableRemote\(isTvScreen\);/);
  const remote = readFileSync(new URL('../public/tv-remote.js', import.meta.url), 'utf8');
  assert.match(remote, /win\.addEventListener\('keydown'/, 'after the page\'s own key handlers');
  assert.match(remote, /event\.defaultPrevented/, 'keys the page already used (the carousel) are left alone');
  assert.match(readFileSync(new URL('../public/tv-screen.css', import.meta.url), 'utf8'), /html\.tv-screen :focus-visible \{ outline: 4px solid #ffd34d/);
});

test('the Fire TV app opens the site as the TV, full screen, with sound, and shows on the TV home screen', () => {
  const read = path => readFileSync(new URL('../fire-tv-app/' + path, import.meta.url), 'utf8');
  const activity = read('app/src/main/java/com/rookiequest/jambaloop/MainActivity.java');
  assert.match(activity, /HOME = BuildConfig\.JAMBALOOP_ORIGIN \+ "\/\?tv"/);
  assert.match(activity, /HOST = BuildConfig\.JAMBALOOP_HOST/);
  assert.match(activity, /setMediaPlaybackRequiresUserGesture\(false\)/);
  assert.match(activity, /setUseWideViewPort\(true\)/);
  assert.match(activity, /" JambaloopTV\/" \+ BuildConfig\.VERSION_NAME/);
  // Steady on a small stick: a stopped page engine is replaced instead of closing the app, at the page the
  // TV was showing, a limited number of times (PageRecovery; checked in fire-tv-app/check/), and display,
  // remote or font changes never restart it.
  assert.match(activity, /public boolean onRenderProcessGone\(WebView v, RenderProcessGoneDetail detail\) \{[\s\S]*?replacePage\(recovery\.engineStopped\(SystemClock\.elapsedRealtime\(\)\)\);\s+return true;/);
  assert.match(activity, /if \(reopen\) web\.loadUrl\(PageRecovery\.reopen\(lastPage, HOME, HOST, "engine"\)\);\s+else showNotice\(STOPPED\);/, 'reopens the last page, or says it had to stop');
  assert.match(activity, /if \(dead != null\) dead\.destroy\(\);/, 'the stopped page is destroyed');
  // Only the page address is saved (a whole WebView history can be too large to save, and can fail to restore).
  assert.doesNotMatch(activity, /saveState|restoreState/);
  assert.match(activity, /state\.putString\(SAVED_PAGE, lastPage\);/);
  assert.match(activity, /String saved = state == null \? null : state\.getString\(SAVED_PAGE\);\s+if \(PageRecovery\.onSite\(saved, HOST\)\)/);
  // A failed load's late "finished" call cannot switch OK off on the offline notice.
  assert.match(activity, /public void onPageFinished\(WebView v, String url\) \{\s+if \(v != web \|\| loadFailed\) return;/);
  assert.equal((activity.match(/loadFailed = true;\s+showNotice\(OFFLINE\);/g) ?? []).length, 2, 'both error callbacks mark the load failed');
  // OK on a notice tries again and starts the count afresh.
  assert.match(activity, /notice = false;\s+recovery\.reset\(\);\s+web\.loadUrl\(PageRecovery\.reopen\(lastPage, HOME, HOST, "retry"\)\);/);
  const recovery = read('app/src/main/java/com/rookiequest/jambaloop/PageRecovery.java');
  assert.match(recovery, /static final int LIMIT = 3;/);
  assert.match(recovery, /static final long WINDOW_MS = 3 \* 60 \* 1000;/);
  assert.match(readFileSync(new URL('../.github/workflows/fire-tv-app.yml', import.meta.url), 'utf8'), /java -cp build\/check com\.rookiequest\.jambaloop\.PageRecoveryCheck/, 'CI runs the recovery check');
  assert.match(activity, /return !PageRecovery\.onSite\(url, HOST\)/, 'navigation remains inside the compiled HTTPS origin');
  const manifest = read('app/src/main/AndroidManifest.xml');
  assert.match(manifest, /android\.intent\.category\.LEANBACK_LAUNCHER/);
  for (const change of ['screenSize', 'smallestScreenSize', 'screenLayout', 'density', 'fontScale', 'keyboard', 'keyboardHidden', 'navigation', 'uiMode']) {
    assert.match(manifest, new RegExp(`android:configChanges="[^"]*\\b${change}\\b`), `a ${change} change does not restart the app`);
  }
  assert.match(manifest, /android:banner="@drawable\/banner"/);
  assert.match(manifest, /android\.hardware\.touchscreen" android:required="false"/);
  assert.match(read('app/build.gradle'), /minSdk 22/);
});

test('native Back gives the latest web dialog a cancellable close before falling back to history', () => {
  // Execute the actual Java string sent to evaluateJavascript, rather than a copy of its behaviour.
  const {activity,script} = nativeBackSource();
  const scenario = ({ count = 2, cancelled = false, handledByPage = false } = {}) => {
    const closed = [], events = [];
    const dialogs = Array.from({ length: count }, (_, index) => ({
      dispatchEvent(event) { events.push([index, event.type, event.cancelable]); return !cancelled; },
      close() { closed.push(index); },
    }));
    const document = {
      createEvent() { return { initEvent(type, bubbles, cancelable) { Object.assign(this, { type, bubbles, cancelable }); } }; },
      querySelectorAll(selector) { assert.equal(selector, 'dialog[open]'); return dialogs; },
    };
    const window = { dispatchEvent(event) { assert.equal(event.type, 'jambaloop-native-back'); assert.equal(event.cancelable, true); return !handledByPage; } };
    return { result: runInNewContext(script, { document, window }), closed, events };
  };
  assert.deepEqual(scenario(), { result: true, closed: [1], events: [[1, 'cancel', true]] });
  assert.deepEqual(scenario({ cancelled: true }), { result: true, closed: [], events: [[1, 'cancel', true]] });
  assert.deepEqual(scenario({ count: 0 }), { result: false, closed: [], events: [] });
  assert.deepEqual(scenario({ handledByPage: true }), { result: true, closed: [], events: [] });
  assert.match(activity, /page\.postDelayed\(fallback, 750\)/, 'a stalled renderer cannot indefinitely swallow Back');
  assert.doesNotMatch(activity, /addJavascriptInterface/);
});

test('the Fire TV app shows the logo from the moment it opens, until the page paints its own splash (1.5)', () => {
  const read = path => readFileSync(new URL('../fire-tv-app/' + path, import.meta.url), 'utf8');
  const activity = read('app/src/main/java/com/rookiequest/jambaloop/MainActivity.java');
  // The theme's window background is the website's splash picture, and nothing paints plain navy over it.
  assert.match(read('app/src/main/res/values/styles.xml'), /<item name="android:windowBackground">@drawable\/launch_splash<\/item>/);
  assert.doesNotMatch(activity, /getDecorView\(\)\.setBackgroundColor/);
  // The page engine is see-through while the launch screen is up, so no blue screen before the page paints.
  assert.match(activity, /view\.setBackgroundColor\(launchScreen \? Color\.TRANSPARENT : BACKGROUND\);/);
  // It ends once the Jambaloop page has painted (asked with evaluateJavascript; no JavaScript bridge), when the
  // page finishes loading, or when a notice is shown; then navy, and the picture is let go.
  assert.match(activity, /performance\.getEntriesByName\('first-paint'\)/);
  assert.doesNotMatch(activity, /addJavascriptInterface/);
  assert.match(activity, /if \(v != web \|\| loadFailed\) return;\s+\/\/[^\n]*\n\s+endLaunchScreen\(\);/);
  assert.match(activity, /private void showNotice\(String html\) \{\s+endLaunchScreen\(\);/);
  assert.match(activity, /getWindow\(\)\.setBackgroundDrawable\(new ColorDrawable\(BACKGROUND\)\);/);
  assert.match(read('app/build.gradle'), /versionCode 6\s+versionName '1\.5'/);
});

test('the built app is served at /tv.apk, so a Fire TV can download it with Downloader', async () => {
  const { readFileSync, statSync } = await import('node:fs');
  const apk = new URL('../public/tv.apk', import.meta.url);
  assert.ok(statSync(apk).size > 20000 && statSync(apk).size < 5_000_000);
  const bytes = readFileSync(apk);
  assert.equal(bytes.subarray(0, 2).toString(), 'PK', 'an APK is a zip archive');
  assert.ok(bytes.includes(Buffer.from('AndroidManifest.xml')) && bytes.includes(Buffer.from('classes.dex')));
  assert.match(readFileSync(new URL('../fire-tv-app/README.md', import.meta.url), 'utf8'), /jambaloop-family-test\.onrender\.com\/tv\.apk/);
});

test('the 1.5 Fire TV test build is served at /tv-test.apk, matching its documented fingerprint', async () => {
  const { readFileSync } = await import('node:fs');
  const { createHash } = await import('node:crypto');
  const bytes = readFileSync(new URL('../public/tv-test.apk', import.meta.url));
  assert.equal(bytes.subarray(0, 2).toString(), 'PK', 'an APK is a zip archive');
  const sha = createHash('sha256').update(bytes).digest('hex');
  const guide = readFileSync(new URL('../docs/FIRE_STICK_DOWNLOADER_INSTALL_2026-12-12.md', import.meta.url), 'utf8');
  assert.ok(guide.includes(`APK SHA-256 \`${sha}\``), 'the Downloader guide records the exact APK being served');
  assert.match(guide, /tv-test\.apk` \| \*\*1\.5 \(code 6\)\*\*/, 'and says which version that file is');
  assert.match(guide, /jambaloop-family-test\.onrender\.com\/tv-test\.apk/);
  assert.match(readFileSync(new URL('../fire-tv-app/README.md', import.meta.url), 'utf8'), /\/tv-test\.apk/);
});

test('the TV keeps its last ten page loads, so the screen check shows whether a flash was a reload', async () => {
  const { recordPageLoad, screenReport } = await import('../public/device.js');
  const store = new Map();
  const env = {
    localStorage: { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key) },
    performance: { getEntriesByType: () => [{ type: 'reload' }] },
    location: { search: '?tv&back=engine' }, navigator: { userAgent: 'JambaloopTV/1.1', maxTouchPoints: 0 }, matchMedia: () => ({ matches: false }), screen: {},
  };
  for (let i = 0; i < 12; i++) recordPageLoad(env);
  assert.equal(JSON.parse(store.get('jambaloop-page-loads')).length, 10, 'only the last ten');
  assert.match(screenReport(env).loads, /reload \(engine\)/);
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /if \(isTvScreen\(\)\) recordPageLoad\(\);/);
  assert.match(app, /\['Page loads', report\.loads\]/);
});

test('in the Fire TV app only, a fresh page goes back to the room the TV was hosting', async () => {
  const { restoreRoomSession, saveRoomSession, clearRoomSession, tvAppRoomMaxAge } = await import('../public/room-session.js');
  const storage = () => { const values = new Map(); return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key), values }; };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const page = (agent, local) => {
    Object.defineProperty(globalThis, 'navigator', { value: { userAgent: agent }, configurable: true });
    globalThis.sessionStorage = storage();
    globalThis.localStorage = local;
  };
  const room = { code: '123456', key: 'host-key', host: true };
  const tvApp = 'Mozilla/5.0 (Linux; Android 9; AFTSSS) AppleWebKit/537.36 Chrome/120 Safari/537.36 JambaloopTV/1.2';
  try {
    // The TV app hosts a room, then Fire OS stops its page engine: the new page has empty session storage.
    const kept = storage();
    page(tvApp, kept);
    saveRoomSession(room);
    page(tvApp, kept);
    assert.deepEqual(restoreRoomSession(), room, 'the fresh page rejoins the room');
    assert.equal(sessionStorage.getItem('quizmas-session'), JSON.stringify(room), 'and keeps it for this page');
    // Leaving the room clears it, so the next fresh page opens the home screen.
    clearRoomSession();
    page(tvApp, kept);
    assert.equal(restoreRoomSession(), undefined);
    // An old room (over 12 hours) is not rejoined, and is forgotten.
    kept.setItem('jambaloop-tv-app-room', JSON.stringify({ session: room, saved: Date.now() - tvAppRoomMaxAge - 1 }));
    page(tvApp, kept);
    assert.equal(restoreRoomSession(), undefined);
    assert.equal(kept.getItem('jambaloop-tv-app-room'), null);
    // A malformed value is ignored.
    kept.setItem('jambaloop-tv-app-room', '{"session":{"code":"12","key":"","host":"yes"},"saved":1}');
    page(tvApp, kept);
    assert.equal(restoreRoomSession(), undefined);
    // An ordinary browser (a phone, or Silk on the TV) keeps the room to its own tab only, as before.
    for (const agent of ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Safari/604.1', 'Mozilla/5.0 (Linux; Android 9; AFTSSS) Silk/120 like Chrome']) {
      const local = storage();
      page(agent, local);
      saveRoomSession({ code: '654321', key: 'player-key', host: false });
      assert.equal(local.values.size, 0, `${agent}: nothing is kept beyond the tab`);
      page(agent, local);
      assert.equal(restoreRoomSession(), undefined);
    }
  } finally {
    if (original) Object.defineProperty(globalThis, 'navigator', original);
    delete globalThis.sessionStorage;
    delete globalThis.localStorage;
  }
});
