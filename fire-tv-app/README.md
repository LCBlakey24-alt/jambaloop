# Jambaloop for Fire TV

For the official store release route, the current build/signing gaps and a draft listing, see
[Fire TV Appstore preparation](../docs/FIRE_TV_APPSTORE_PREPARATION_2026-11-29.md).

A small Android TV app: it opens the Jambaloop website full screen, set up as the TV (`?tv`), so the page is
laid out at 1280 wide and scaled to the television. The games all run on the website, so the app does not need
updating when the games change.

- **Remote:** up, down, left and right move between buttons; OK presses; the menu button returns to the Jambaloop
  home screen; Back goes back (and leaves the app from the home screen).
- **Sound** plays without having to press anything first.
- **Built by GitHub:** `.github/workflows/fire-tv-app.yml` builds a debug test APK and an unsigned release
  candidate on every change to this folder. The release candidate needs the existing app's signing key before
  it can be installed as an update; see **Build and signing** below.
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
- **Which build is served:** `public/tv.apk` is still the 1.1 build (version code 2). The source is now 1.3
  (version code 4), including the 1.2 recovery changes. The new source has not been installed on a real stick.
  Publish only after signing with the existing key, verifying the certificate, and testing the update on the stick.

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

The exporter requires Pillow and reuses `public/branding/fire-tv-home.webp`, `jambaloop-icon.png`, and the
existing white Fredoka wordmark. It does not redraw the logo or alter the archived originals. The image is
opaque RGB with no painted border or rounded corners. The emblem and lettering stay within the central
882 × 448 content-safe area of the 1280 × 720 export.

The regression check follows both application and launch-activity icon/banner references and requires a 16:9
opaque TV resource. It fails on the former square icon fallback. The same check runs before every CI build.

References:

- [Android TV icon and banner requirements](https://developer.android.com/design/ui/tv/guides/system/tv-app-icon-guidelines)
- [Fire TV resource configurations](https://developer.amazon.com/docs/fire-tv/display-and-layout) — television UI
  mode at xhdpi or tvdpi; Android scales the xhdpi resource on tvdpi devices.
- [Amazon Fire TV artwork requirements](https://developer.amazon.com/docs/app-submission/add-store-listing-information)
  — opaque 1280 × 720 artwork, content-safe area, and no borders or rounded corners. This is the Appstore asset
  format; it does not itself publish an Appstore listing or establish sideloaded-launcher behavior.

## Build and signing

Use Java 17, Gradle 8.9 and Android SDK 34, as configured in the workflow:

```sh
cd fire-tv-app
gradle assembleDebug assembleRelease --no-daemon
```

The workflow uploads `jambaloop-fire-tv` for disposable debug testing and `jambaloop-fire-tv-unsigned-release`
for signing. The latter contains `app-release-unsigned.apk`; it cannot be installed until signed. No keystore
is committed, imported or persisted by this workflow, and no release signing configuration is present.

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

Once the owner has configured that existing keystore, align and sign the release candidate using Android
build tools, then verify the signer before copying anything to `public/tv.apk`:

```sh
zipalign -f 4 app-release-unsigned.apk app-release-aligned.apk
apksigner sign --ks /secure/path/existing-keystore --out app-release.apk app-release-aligned.apk
apksigner verify --verbose --print-certs app-release.apk
```

Keep the key and passwords outside the repository. Confirm the fingerprint above, package ID and version
code 4, then test an update over the existing installation on the owner's Fire TV Stick. Check the Home and
Apps tiles, Settings entry, remote navigation, sound, and returning to an active room. A website deployment
alone cannot change an already installed APK's artwork.

[Android app-signing documentation](https://developer.android.com/studio/publish/app-signing)

## Installing on a Fire TV Stick

Works on Fire TV devices that run Fire OS (Android based). The newest sticks that run Vega OS cannot install
Android apps; use the Silk browser and `/?tv` there instead.

Checked against the owner's stick on 28 November 2026: a Fire TV Stick HD (1st generation) on Fire OS 7.7, which
is Android based, so the app installs (not yet tried on it).

1. Install the free **Downloader** app from the Amazon Appstore (search for "Downloader"). It has to be installed
   first, or it is missing from the list in step 3.
2. Settings, My Fire TV, About: press OK on the device name (for example "Fire TV Stick") seven times, until it
   says you are now a developer. This shows the hidden Developer Options menu.
3. Back to Settings, My Fire TV, Developer Options, Install unknown apps, and switch **Downloader** on.
4. Open Downloader, type **jambaloop-family-test.onrender.com/tv.apk** in the address box, press Go, then Install.
   Choose Done (not Open) if you want Downloader to offer to delete the download afterwards; it is tiny either way.
5. Jambaloop is now with your apps: press and hold the home button, choose Apps, and move it to the front.

The current download is the existing development-signed 1.1 build. An update download will be published only
after it has been signed with the same key and tested; the unsigned CI candidate is not that download.
