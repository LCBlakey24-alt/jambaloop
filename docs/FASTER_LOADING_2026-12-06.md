# Faster loading, 6 December 2026

Follows findings 3–5 of [the code sweep](CODE_SWEEP_2026-12-01.md#found-but-not-fixed-here): too many separate files
on a first visit, every file revalidated on a return visit, every game's display face downloaded on the TV home, and
fonts, pictures and audio served with `max-age=0`.

**Status.** Branch `work/faster-loading`, based on `claude/marvel-race-continuation-ejnw29` ff70a00. Built and tested
locally. Not pushed, not merged, not deployed. No new dependency (Node's `crypto` and `fs` only). No game rule, score,
content, audio file or visual design changed.

## Before and after

Headless Chromium against a local server, network throttled to Chrome DevTools' "Fast 3G" (562.5 ms round trip,
1.44 Mbit/s down). Phone: 390×844 touch. TV: the Fire TV Stick profile (960×540, Fire TV browser name). Reduced motion,
so the opening shows for 0.45 s. Repeatable with `node scripts/load-measure-browser.mjs`.

| | Requests | Over the network | Revalidations | Bytes | Fonts | Home control on screen |
|---|---|---|---|---|---|---|
| Phone, first visit, before | 205 (124 scripts, 68 stylesheets) | 205 | 0 | 2.52 MB | 2 | 24.5 s |
| Phone, first visit, after | **139** (125 scripts, **1** stylesheet) | 139 | 0 | 2.52 MB | 2 | **18.5 s** |
| Phone, return visit, before | 205 | 205 | 204 | 56 KB | 2 | 19.4 s |
| Phone, return visit, after | 139 | **1** (the page) | **0** | **0** | 2 | **0.25 s** |
| TV, first visit, before | 242 (124 scripts, 68 stylesheets) | 242 | 0 | 3.22 MB | 32 | 25.0 s |
| TV, first visit, after | **152** (125 scripts, **1** stylesheet) | 152 | 0 | **2.76 MB** | **8** | **18.4 s** |
| TV, return visit, before | 242 | 242 | 242 | 67 KB | 32 | 19.9 s |
| TV, return visit, after | 152 | **1** (the page) | **2** | **0.5 KB** | 8 | **0.78 s** |

How to read it:

- "Requests" counts every file the page used, including those taken from the browser's cache; "over the network" is
  what reached the server. On a return visit everything except the page itself now comes from the cache with no
  round trip.
- On a phone the page itself goes through the service worker, which fetches it outside the throttle; add one round trip
  (about 0.6 s) to every phone return-visit time, before and after alike.
- The local server sends files uncompressed over HTTP/1.1 (six connections). The live site is served by Cloudflare over
  HTTP/2 with Brotli (checked 6 December 2026: `content-encoding: br` on `/`, `/app.js` and `/style.css`), so the live
  byte counts are roughly a quarter of these and many requests share one connection. Absolute times on the live site are
  shorter; the before/after differences are what this records.
- The TV's first-visit "idle" (last request finished) went from 31.6 s to 21.9 s, mostly the 24 faces no longer fetched.

## What changed

### 1. Versioned addresses, cached for a year (`static-assets.js`, `server.js`)

At serve time, with no build step, every file gets a version from its bytes (12 characters of SHA-256), worked out
again whenever the file changes on disk.

- A request naming a file's **current** version (`/app.js?v=8hxckaeZ5DC3`) is sent with
  `Cache-Control: public, max-age=31536000, immutable`.
- A plain address, or one naming an **old** version (a page from before a deploy, or a server that has not been
  updated yet while two answer in turn), is sent exactly as before: `public, max-age=0`, revalidated. Today's bytes
  are therefore never cached for a year under yesterday's address.
- The page (`/` and `/index.html`) is `no-cache`, with an ETag. The room API stays `no-store`; `sw.js` and
  `manifest.webmanifest` stay `no-cache` and are never versioned (a new manifest address would read as a different
  installed app). The NDJSON live stream is untouched.

How the versions reach the browser:

- **Scripts**: the page carries an import map naming every module it can load, static or dynamic (`/app.js` →
  `/app.js?v=…`, also `/vendor/three.module.js`, `three.core.js` and `/three-addons/…`), so every `import` in every
  module resolves to its versioned address with no change to the modules themselves.
- **Stylesheets and fonts**: `url(...)` in every stylesheet is rewritten to the versioned address (relative ones made
  absolute), and the stylesheet's own version covers those rewritten addresses, so a new font gives a new stylesheet
  address too.
- **Pictures, audio and films**: their version is their folder's (a hash of every file directly in it); files at the
  top of `public/` are listed one by one. The page carries that small table (`<script type="application/json"
  id="asset-versions">`, about 2.5 KB), and the new `public/asset-url.js` adds it to addresses built in scripts:
  the narrator (`narrator.js`: duo takes, read-aloud parts, recorded announcer), sound effects and music (`sfx.js`),
  films, posters, captions and stills (`game-film.js`, `film-picture.js`, `guide-show.js`), game covers and scenes
  (`game-identities.js`), the logo (`brand-intro.js`, `phone-home.js`, `welcome-show.js`) and the shared icons
  (`app.js`). **An audio file's address changes whenever its bytes change**, and so does the address of the script
  holding its caption timings, so a cached recording and its captions stay in step. The same table is used for
  pictures named in the page and in stylesheets, so one file never has two addresses.
- Audio (235 MB) and films (264 MB) are hashed in the background after the server starts (0.6 s for all 528 MB here;
  longer on a small Render instance). Until a folder is hashed its addresses stay plain and are revalidated, as before.
  Smaller folders are hashed on first use and looked at again (names, sizes, times) at most every 2 s, so a changed
  picture gets a new address while the server runs; audio and films change only with a deploy, which restarts the
  server.

**Update flow.** Nothing in the service worker changed: it still handles only page loads, and only when the network
fails. Because the page is `no-cache` and is what hands out the versions, the existing new-build reload
(`app-build.js`) and any ordinary reload fetch the new page and with it every new address; unchanged files keep their
addresses and stay cached across a deploy.

### 2. Display faces only for the games on show (`public/game-identities.css`)

The TV shelf keeps every game's card in the page for remote navigation; cards more than three places from the centre are
fully faded and `aria-hidden`. Their wordmarks now keep the house face, so the browser does not download those games'
faces for the home screen (32 font files → 8). A card takes its own face as it comes within reach, while still faded at
the back, so the face has arrived by the time the card is at the front (the browser check confirms it is loaded after
one turn). The same rule already held back their cover art. Every face keeps `font-display: swap`. The house sans and
the heading face are announced with `<link rel="preload" as="font">` (same versioned addresses as the stylesheet), so the
first screen's text does not wait for the stylesheet to be parsed. Game screens already used only the chosen game's
face, so nothing else changed.

### 3. Fewer requests (`static-assets.js`)

- **One stylesheet.** index.html's 68 stylesheets always load together and in the same order; they are served as one
  (`/index-styles.css?v=…`), in the same order, built in memory. Before joining, each is checked (no `@import`,
  `@charset` or `@namespace`; every comment, string and block closed); if any fails, the page keeps separate (versioned)
  links instead. `index.html` on disk is unchanged, so tests and the editor still see the separate files.
- **The whole static import graph is announced with `modulepreload`**, so the 125 modules download in one round
  instead of one round per level of imports. Dynamic imports (the 3D board and race, the GLTF loader) still wait until
  needed.

### 4. Compression: not added

Render's Cloudflare front already compresses with Brotli and varies on `Accept-Encoding` (headers checked on the live
site, 6 December 2026). Fonts are WOFF2 and need none.

## Tests

- `test/faster-loading.test.js` (11 tests): versioned files immutable; plain and stale versions revalidated; the page
  `no-cache` with a working 304; a file's address changes when its bytes change (script, font and the stylesheet naming
  it, a recording); large folders unversioned until hashed; the joined stylesheet in order with absolute, versioned
  `url()`; a stylesheet that cannot be joined keeps separate links; the import map and modulepreload; the manifest and
  service worker keep fixed addresses; `assetUrl` from the page table (and plain in Node); every recording and film is
  played through `assetUrl`; the shelf rule and the cards in reach; the real server end to end.
- `scripts/faster-loading-browser.mjs`: on a phone and a TV, one stylesheet, every script, stylesheet and font
  versioned, no file under two addresses, no errors; a return visit asks the server only for the page; the TV home
  downloads at most 10 faces and a card coming within reach has its face loaded; a voice line is fetched at its
  versioned address with a year's cache life.
- `scripts/load-measure-browser.mjs`: the before/after figures above.
- Existing browser scripts, all passing: `launcher-browser`, `tv-all-modes`, `phone-home-browser`,
  `install-app-browser`, `film-library-browser`, `film-picture-browser`, `game-guide-browser`, `site-guide-browser`,
  `welcome-show-browser`, `marble-guide-browser`, `entry-polish-browser`, `short-phone-browser`, `fire-tv-browser`,
  `tv-home-remote-browser`, `room-restore-browser`, `bank-restore-browser`, `grid-gambit-browser`,
  `showdown-rivalry-browser`, `commentators-browser`, `host-reactions-browser`, `debate-browser`,
  `service-pages-browser`.
- Seven browser scripts matched a recording, film, poster, caption track or the logo by its exact address
  (`endsWith('.mp4')`, `route('**/videos/classic.mp4')`, `getAttribute('src') === …`). They now compare the path, since
  those addresses carry `?v=…`. No assertion was dropped.
- `npm test`: 1,456 tests, all pass.

## Left, and why

- **125 script requests on a first visit.** Joining ES modules safely needs a bundler, which means a build step (and a
  new dependency). Loading each game's view only when that game starts would cut the home screen's modules, but
  `app.js` renders every view synchronously; making that asynchronous touches every game's render path, which is not a
  contained change. With versioning, these 125 requests now happen once, not on every visit.
- **Some pictures built inside games** (card-table portraits, Kenney icons in the guides, 3D models, the `live-art`
  stylesheet link) still use plain addresses, revalidated as before. They are not on the home screen; each is a one-line
  `assetUrl(...)` when worth it.
- **Other pages** (`marble-preview/*.html`, privacy, support, the offline page) are served as before. The offline page
  must keep plain addresses: the service worker stores it once.
- **Browsers without import maps** (Safari before 16.4) get the versioned entry scripts and stylesheet but plain module
  addresses, revalidated as before. Chrome 66–88 would fetch the preloaded modules twice; no supported TV or phone
  browser is that old.
- **Start-up hashing.** Hashing 528 MB of audio and film on each start is background work; on a slow instance the
  first minutes after a deploy simply serve those files unversioned.
- **The Fire TV app** (`public/tv.apk`) is unchanged; it loads the same site.
