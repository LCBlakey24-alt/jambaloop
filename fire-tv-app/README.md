# Jambaloop for Fire TV

For the official store release route, the current build/signing gaps and a draft listing, see
[Fire TV Appstore preparation](../docs/FIRE_TV_APPSTORE_PREPARATION_2026-11-29.md).

A small Android TV app: it opens the Jambaloop website full screen, set up as the TV (`?tv`), so the page is
laid out at 1280 wide and scaled to the television. The game runs on the website; native changes need a new
APK, and material web changes must remain consistent with the store listing, privacy information and rating.

- **Remote:** up, down, left and right move between buttons; OK presses; the menu button returns to the Jambaloop
  home screen; Back first requests closure of an open web dialog, then goes back through page history
  (and leaves the app if there is no page history).
- **Sound** plays without having to press anything first.
- **Built by GitHub:** `.github/workflows/fire-tv-app.yml` builds and verifies separate debug and unsigned
  artifacts. `.github/workflows/fire-tv-release.yml` can build a signed candidate from the reviewed current
  main commit after the owner configures a permanent keystore and certificate pin. It does not submit to
  Amazon or replace the website download. See [Release setup and acceptance](RELEASE.md).
- **Download:** the current build is served by the site itself at `/tv.apk` (`public/tv.apk`, copied from the
  build artifact of the commit that added it; replace it when the app changes).
- **Staying steady (since source version 1.2):** display, font and remote changes never restart the app. If Fire OS
  stops the page's engine, the app opens a fresh page at the Jambaloop page the TV was showing, and the site
  takes the TV back to the room it was hosting (inside this app only, `public/room-session.js` keeps that room
  for up to 12 hours, until the TV leaves it). It does this by itself twice in three minutes; a third time shows
  "Jambaloop had to stop", and OK tries again, so a page that keeps running out of memory cannot reload in a
  loop. If Fire OS closes the app in the background, only the page address is saved and reopened.
  `check/PageRecoveryCheck.java` checks those rules in CI.
  Fire OS reports a stopped page engine only on Android 8.0 or later (Fire OS 7, such as the owner's stick on
  Fire OS 7.7). Older Fire OS 5 and 6 sticks do not get that recovery; there the app closes as before.
- **Native launcher artwork (source version 1.3):** the current two-player emblem and Jambaloop lettering fill
  an opaque 16:9 tile. Both the application and launch activity expose a banner and icon. The television-mode
  icon is rectangular too, so a Fire OS launcher that uses the ordinary icon gets the same wide artwork.
- **Release preparation (source version 1.4):** repeatable signed builds, certificate/identity checks, a
  configurable HTTPS website origin, and native Back handling for web dialogs. Website-specific screens can
  consume a cancellable `jambaloop-native-back` event. A stalled page gets at most 750 ms before native Back
  takes over. This needs physical-device verification.
- **Launch screen (source version 1.5, 13 December 2026):** the app shows the Jambaloop logo on navy from
  the moment it opens, instead of a plain navy screen while the page engine starts and the server wakes. The
  window background is `res/drawable-nodpi/launch_splash.png`, exported from the website's own splash markup
  (`art/build_launch_splash.mjs`), and the page engine stays see-through until the page has painted its
  identical splash (the app asks with `evaluateJavascript`; still no JavaScript bridge). Then it returns to
  plain navy and lets the picture go. See [the launch splash record](../docs/LAUNCH_SPLASH_2026-12-13.md).
  Built into the `/tv-test.apk` test build since 16 December 2026; not yet tried on a real stick.
- **Which build is served:** `public/tv.apk` is still the 1.1 build (version code 2). The source is now 1.5
  (version code 6), including the 1.2 recovery, 1.3 artwork and 1.5 launch screen changes. Since 16 December 2026 the 1.5 debug
  test build from the `fire-tv-app` workflow (run 49153952478, commit `9c7de3e`) is served at `/tv-test.apk`
  for real-device checking, replacing the 1.4 test build served from 12 December; it has
  not yet been installed on a real stick. Each debug build has a different signing key, so the old app must be
  uninstalled first. Step-by-step Downloader instructions:
  [installing with Downloader](../docs/FIRE_STICK_DOWNLOADER_INSTALL_2026-12-12.md). A website deployment does
  not update an existing installation.

## Launcher artwork

The native banner is `app/src/main/res/drawable-xhdpi/banner.png`, 320 × 180 pixels. Fire TV's television-mode
fallback icon is `app/src/main/res/mipmap-television-xhdpi/ic_launcher.png`, the same opaque image. The existing
square `mipmap-xhdpi/ic_launcher.png` remains available outside television mode. Both manifest launch categories
are unchanged. No web download or website CSS controls these installed launcher resources.

`art/launcher-tile.png` is the 1280 × 720 export and preview. Rebuild it and both native images with:

```sh
python3 fire-tv-app/art/build_launcher_art.py
python3 fire-tv-app/check/LauncherArtworkCheck.py
```

The exporter uses Pillow to centre the current Jambaloop wordmark on the existing Fire TV backdrop. The
opaque RGB artwork fits inside the central 882 × 448 content-safe area of the 1280 × 720 export.

The regression check follows both application and launch-activity icon/banner references and requires a 16:9
opaque TV resource. It fails on the former square icon fallback. The same check runs before every CI build.

The launch screen (`res/drawable-nodpi/launch_splash.png`, 1920 × 1080, opaque RGB, the theme's window
background) is drawn from the website's splash markup and inline style in `public/index.html`, so the two stay
the same picture. Rebuild it after changing the website splash (needs Playwright with Chromium, and Pillow):

```sh
node fire-tv-app/art/build_launch_splash.mjs
python3 fire-tv-app/check/LauncherArtworkCheck.py
```

References:

- [Android TV icon and banner requirements](https://developer.android.com/design/ui/tv/guides/system/tv-app-icon-guidelines)
- [Fire TV resource configurations](https://developer.amazon.com/docs/fire-tv/display-and-layout) — television UI
  mode at xhdpi or tvdpi; Android scales the xhdpi resource on tvdpi devices.
- [Amazon Fire TV artwork requirements](https://developer.amazon.com/docs/app-submission/add-store-listing-information)
  — opaque 1280 × 720 artwork, content-safe area, and no borders or rounded corners. This is the Appstore asset
  format; it does not itself publish an Appstore listing or establish sideloaded-launcher behavior.

## Build and signing

Use Java 17, Gradle 8.9, Android SDK 34 and Build Tools 34.0.0, as configured in the workflows:

```sh
cd fire-tv-app
gradle assembleDebug assembleRelease writeReleaseMetadata --no-daemon
```

Without signing environment variables, the normal workflow uploads `jambaloop-fire-tv-debug-test` for
disposable testing and `jambaloop-fire-tv-unsigned-release` for inspection/signing. The latter contains
`app-release-unsigned.apk`; it cannot be installed. Each artifact includes a verification report linking it
to the checked-out commit, package identity, version and SDK settings. A debug build is never a store release.

The release signing configuration reads only these environment variables:

- `FIRE_TV_KEYSTORE`: absolute path to the owner's keystore, outside the repository.
- `FIRE_TV_STORE_PASSWORD`, `FIRE_TV_KEY_ALIAS`, `FIRE_TV_KEY_PASSWORD`: the matching private credentials.

All four values are required if any are supplied. Add `-PrequireReleaseSigning=true` to require signing;
the build then fails if credentials are absent rather than silently producing an unsigned artifact. CI also
requires `FIRE_TV_CERT_SHA256`, the expected public certificate fingerprint, before it labels an APK signed.
The full setup and Windows commands are in [RELEASE.md](RELEASE.md). No key is generated by either workflow.

`FIRE_TV_WEB_ORIGIN` optionally changes the site at build time. It must be an HTTPS origin without credentials,
an explicit port, path, query or fragment. The default remains `https://jambaloop-family-test.onrender.com`.
The compiled host allowlist and home address come from that same value; arbitrary external navigation is
not enabled. The public build metadata records the selected origin. Changing it needs a new APK and a check
of room/session continuity across origins.

On 29 November 2026, the served `public/tv.apk` was inspected as:

| Property | Value |
|---|---|
| Application ID | `com.rookiequest.jambaloop.tv` |
| Version | `1.1`, code `2` |
| Certificate subject | `C=US, O=Android, CN=Android Debug` |
| Certificate SHA-256 | `8be495cfc8dad72680ceeb4448f189c08938c73034353aba4b33d3d20ca2348a` |
| APK SHA-256 | `ba9988a10708edd18f6303182181970413d22cc4a52d606654fb473d9b97f23e` |

An in-place update must use the existing private signing key matching that certificate. A fresh CI debug
build generates a different development key and cannot update the existing installation. The certificate in
the APK is public verification material, not the private key. The original key is not available in the current
documented build configuration, so `public/tv.apk` is deliberately unchanged by the artwork fix.

That missing development key is **not automatically a blocker to a first Appstore release**. Amazon applies
its own developer-account signature to Android binaries it distributes. Establish a permanent release key
for the upload build, then separately test migration from the older sideloaded installation. Different
signatures can require uninstalling the old build before installing from Amazon, which removes its local
app data. Do not describe a new debug key or a new release key as a seamless update to the old APK.

For any deliberate future replacement of `/tv.apk`, verify the intended distribution signer and test the
installation/migration path first. The signed-candidate workflow intentionally does not overwrite it.

[Android app-signing documentation](https://developer.android.com/studio/publish/app-signing)

[Amazon app signatures](https://developer.amazon.com/docs/app-submission/understanding-submission#amazon-app-signatures)

## Installing on a Fire TV Stick

This Android package targets compatible Fire OS devices. Actual support must follow testing and Appstore
device selection. Vega OS requires a separate VPKG build; no Vega version or browser fallback is verified here.

The project notes identify the owner's device as a Fire TV Stick HD (1st generation) on Fire OS 7.7.
That identifies a Fire OS test target; it does not establish acceptance of the current 1.5 source.

1. Install the free **Downloader** app from the Amazon Appstore (search for "Downloader"). It has to be installed
   first, or it is missing from the list in step 3.
2. Settings, My Fire TV, About: press OK on the device name (for example "Fire TV Stick") seven times, until it
   says you are now a developer. This shows the hidden Developer Options menu.
3. Back to Settings, My Fire TV, Developer Options, Install unknown apps, and switch **Downloader** on.
4. Open Downloader, type **jambaloop-family-test.onrender.com/tv.apk** in the address box, press Go, then Install.
   Choose Done (not Open) if you want Downloader to offer to delete the download afterwards; it is tiny either way.
5. Jambaloop is now with your apps: press and hold the home button, choose Apps, and move it to the front.

The current download is the existing development-signed 1.1 build. A replacement needs a verified signing
and installation plan; the unsigned CI candidate and new debug-test artifact are not that download.
