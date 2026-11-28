# Jambaloop for Fire TV

A small Android TV app: it opens the Jambaloop website full screen, set up as the TV (`?tv`), so the page is
laid out at 1280 wide and scaled to the television. The games all run on the website, so the app does not need
updating when the games change.

- **Remote:** up, down, left and right move between buttons; OK presses; the menu button returns to the Jambaloop
  home screen; Back goes back (and leaves the app from the home screen).
- **Sound** plays without having to press anything first.
- **Built by GitHub:** `.github/workflows/fire-tv-app.yml` builds `app-debug.apk` on every change to this folder.
- **Download:** the current build is served by the site itself at `/tv.apk` (`public/tv.apk`, copied from the
  build artifact of the commit that added it; replace it when the app changes).
- **Staying steady (source version 1.2):** display, font and remote changes never restart the app. If Fire OS
  stops the page's engine, the app opens a fresh page at the Jambaloop page the TV was showing, and the site
  takes the TV back to the room it was hosting (inside this app only, `public/room-session.js` keeps that room
  for up to 12 hours, until the TV leaves it). It does this by itself twice in three minutes; a third time shows
  "Jambaloop had to stop", and OK tries again, so a page that keeps running out of memory cannot reload in a
  loop. If Fire OS closes the app in the background, only the page address is saved and reopened.
  `check/PageRecoveryCheck.java` checks those rules in CI.
  Fire OS reports a stopped page engine only on Android 8.0 or later (Fire OS 7, such as the owner's stick on
  Fire OS 7.7). Older Fire OS 5 and 6 sticks do not get that recovery; there the app closes as before.
- **Which build is served:** `public/tv.apk` is still the 1.1 build. The 1.2 source has not been installed on a
  real stick yet. After a physical test, replace `public/tv.apk` with the 1.2 build artifact from the Fire TV app
  workflow, signed as before.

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

The app is signed with a development key, so installing a newer build may ask you to remove the old one first.
