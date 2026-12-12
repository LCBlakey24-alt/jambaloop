# Installed phone app: current brand everywhere (12 December 2026)

**Owner request:** when someone installs Jambaloop on a phone, everything they see (home-screen icon, install
prompt, launch screen, offline page) shows the new logos, icons and colours.

PR #230 (commit 50889fd, 10 December 2026) had already replaced the home-screen icons (`public/app-icons/*.png`)
and the wordmarks (`public/branding/`) with the current two-player emblem on navy `#101226`. This branch fills the
gaps around them. **Status:** built and tested on branch `claude/phone-app-brand`; not merged and not deployed.
TV screens, the Fire TV app and game screens are unchanged.

## What changed

| Where people see it | Before | Now |
| --- | --- | --- |
| iPhone launch screen (opening the home-screen app) | Blank screen: no launch images | Navy screen with the emblem centred and the white wordmark beneath, for twelve iPhone screen sizes (SE to 17 Pro Max) |
| Offline page | Pre-rebrand app icon on navy | The white Jambaloop wordmark with its emblem, the phone home's mint button |
| Offline page store (service worker) | `jambaloop-offline-v2`, keeping the old icon | `jambaloop-offline-v3`, keeping the offline page and the current wordmark; older stores are deleted |
| Android install sheet | Icon, name and description | Also two phone screenshots (phone home and lobby) and two long-press shortcuts: **Join a game** and **How to play** |
| Phone home install offer | Generic download glyph | The real app icon, so people see what lands on their home screen |
| Browser tab | The 384 px emblem, scaled down by the browser; `/favicon.ico` was missing (404) | `favicon.ico` (16, 32, 48 px) and a 32 px PNG, with the 384 px emblem still linked |

Checked and left as they were:

- `theme_color` and `background_color` are already navy `#101226`, so Android's launch screen is the emblem on navy.
- The maskable icon keeps the emblem within 178 px of the centre, inside the 205 px safe circle Android may crop to.
  A test now checks this.
- The iPhone status bar stays `black`. iOS offers only white, black or see-through bars. Black is the nearest to
  navy, and see-through would put the clock over the page.
- No `monochrome` icon. Browsers do not reliably use it for Android's themed home-screen icons, so it would add a
  file for little or no visible change.
- Launch images cover portrait only. Phones open the app in portrait. An iPhone held sideways at launch still shows
  the plain screen.

## How the art is made

All of it comes from the project's own emblem and wordmark. Nothing is redrawn, generated or third-party. Every file
is recorded in `docs/BRANDING_ASSETS.md`.

- `python3 scripts/build-phone-app-art.py` (Pillow) rebuilds `public/app-icons/launch/iphone-*.png`,
  `public/favicon.ico` and `public/app-icons/favicon-32.png`, and checks the maskable icon's safe zone. The output
  is the same every run. The launch screens are 64-colour PNGs of about 50–85 KB each, because iOS needs PNG or JPEG
  here, not WebP. An iPhone downloads only the one that matches its screen, and only when it is added to the home
  screen.
- `scripts/capture-app-screenshots.mjs` (Playwright, against a running server) re-captures the two install-sheet
  screenshots. Re-run it after a visible change to the phone home or lobby.
- The device list lives in the build script. The `apple-touch-startup-image` links in `public/index.html` must match
  it, and `test/phone-app-brand.test.js` checks every link against its file, pixel for pixel. When Apple releases a
  phone with a new screen size, add one line to each.

## Tests

- New `test/phone-app-brand.test.js` checks the brand colours, the maskable safe zone, shortcuts (icons at least
  96 px, real sizes), screenshots (real JPEG sizes, narrow, within Chrome's limits), every launch screen (exact size,
  navy edges, emblem and wordmark present), the tab icons, the offline page's branding and the brand register entries.
- `test/install-app.test.js` and `test/app-update.test.js` now expect the v3 store and its contents. They also check
  that the offline page's logo comes from the store only when the network fails, and that the game screens'
  versioned logo is left alone.
- `scripts/install-app-browser.mjs` also checks that the screenshots and shortcut icons load, and that the
  installed store is v3 with the wordmark.

## If you installed Jambaloop on your phone before

The new look reaches an already-installed app like this:

**iPhone or iPad:** iOS never updates the icon of an app that is already on the home screen. To get the new icon
and the new launch screen:

1. Press and hold the old Jambaloop icon, then choose **Remove App** (or **Delete Bookmark**) and confirm.
2. Open Jambaloop in **Safari**.
3. Tap the **Share** button (the square with an arrow), then **Add to Home Screen**, then **Add**.

**Android (Chrome):** you do not need to do anything. Chrome checks the app's details when you open it and updates
the home-screen icon by itself, normally within about a day. For the new icon straight away, uninstall Jambaloop
(press and hold the icon, then **Uninstall**), open the site in Chrome and install it again: choose **Install
Jambaloop** on the phone home, or **⋮ → Install app**.

On an iPhone, removing the home-screen app also clears what it remembered, such as recent rooms. Do it between
games, then rejoin with the room code on the TV. On Android, uninstalling keeps what Chrome remembered for the site.

**Both:** the offline page updates by itself the next time the app is opened with an internet connection.
