# Jambaloop: Fire TV Appstore preparation

Status: preparation and draft listing, 29 November 2026. No Appstore submission or approval has been made.

## Release route

Publish the existing purpose-built Fire OS TV app as a tested Android release. It opens Jambaloop as the shared TV screen; players join its room with their phones. Amazon's current submission route accepts APK/AAB for Fire OS and a separate VPKG for Vega OS. Both can share an app listing, but the existing Android code is not a Vega build. Start with the Fire OS devices that have actually been tested, then make a separate Vega port. [1]

An Appstore listing would give players normal discovery, installation and store-managed distribution. It does not change the embedded renderer, network latency or the game's code by itself. The black-film recovery, touch improvements and release performance checks remain necessary. Amazon documents differences between its embedded WebView and Silk. [2]

The older hosted-web-app/Creator submission service has been discontinued. Do not plan to submit just the website address or use that retired service. Jambaloop already has an Android hybrid wrapper, which is the relevant starting point. [3]

## Existing project and release gaps

| Item | Verified project state | Next step |
|---|---|---|
| Fire OS package | `com.rookiequest.jambaloop.tv` | Keep the established app identity for a compatible update. |
| Native source | Version 1.3, version code 4 | Build and sign a release candidate after testing the web release. |
| Served Downloader APK | `public/tv.apk` is still version 1.1/code 2 | Do not mistake a web deployment for a native APK update. |
| Signing | CI makes a debug test build and unsigned release candidate; the original private signing key is not available in the documented build setup | Resolve release signing and the migration from the installed development build before distributing an update. See `fire-tv-app/README.md` for the existing certificate fingerprint. |
| Wide launcher artwork | `fire-tv-app/art/launcher-tile.png`, opaque 1280×720; native 320×180 banner and rectangular TV fallback icon | Review the built package's Home/Apps/Settings tiles on the real stick. |
| TV operation | D-pad navigation, landscape activity, touchscreen optional, hardware acceleration and recovery code are present | Verify those features on physical target devices; manifest compatibility alone is insufficient. |
| Opening | New web publisher ident: Rookie Quest presents Jambaloop, brief and skippable | Verify it on a fresh native launch and make sure an active room resumes immediately. |
| Guide films | Existing MP4s plus synchronised illustrated recovery, manual switch and captions | Verify actual Fire OS playback, recovery and sound on the reported affected stick. |
| Listing, support and privacy | Draft copy below; no published support/privacy URLs verified in this preparation | Supply owner-approved contact details and accurate published privacy information before submission. |
| Rating | Family content and optional After Hours 18+ content exist in the same product | Complete the rating/content questions for the actual complete app, including optional adult content. |
| Physical acceptance | Desktop/mobile browser checks and native source checks exist | Record physical Fire TV results before claiming device support. |

For an in-place update of the current sideloaded APK, a compatible signing identity is required. Recovering the existing private key is different from reading its public certificate. Do not replace `tv.apk` with a newly generated CI debug key and describe it as an update. If that key cannot be recovered, plan a deliberate migration/new installation and explain its effect on saved native state before release. The store release signing arrangement must also be established explicitly.

## Draft Appstore copy

**Display title:** Jambaloop

**Short description:** Rookie Quest presents Jambaloop. Turn your TV into a game night: scan the room QR code and use your phones to play quizzes, party games and races together. Internet and phones required.

**Long description:**

Bring everyone around one screen. Jambaloop is a collection of social games from Rookie Quest, with the action on your TV and each player's controls on their own phone.

Host a room on the TV, scan its QR code, enter a player name and choose a game. Compare everyday facts in More or Less, make your best estimate in So Close, answer questions together, play card and party games, or race with phone controls. Each game explains its own rules and supported group size.

Choose supported question difficulty and timer settings to suit the group. Keep the pace relaxed with untimed options, or turn on a countdown for a timed challenge. Selected games have optional After Hours content intended for adults aged 18 and over; this is off by default.

Jambaloop requires a compatible Fire TV, an internet connection and a phone browser for each player. Phone installation is optional. Live multiplayer games do not work offline. Game availability and supported group sizes vary by mode.

**Feature bullets:**

- One shared TV with private controls on players' phones.
- Join by scanning a room QR code.
- Quizzes, estimates, party games, cards and races in one collection.
- Adjustable difficulty and timer options where each game supports them.
- Original Rookie Quest branding and clear game instructions.

This copy is a draft for the verified release. Check the shipped catalogue and settings before submission; do not advertise planned card games, future player accounts, awards or popularity charts as available features.

## Store image plan

Amazon specifies an opaque 1280×720 Fire TV icon, with its key art/title kept within the central 882×448 safe area. The existing wide export was built for those dimensions. Amazon also requests 3–10 landscape Fire TV screenshots at 1920×1080, with no transparency. [4]

Capture real release screens: the game picker, QR lobby with fictional player names, a clear quiz/So Close round, its results and a Marble Race heat. Keep technical debugging, real participant details and unreleased mockups out of the listing. The publisher ident can be an additional shot, but should not replace gameplay evidence.

## Physical acceptance pass

Use the owner's Fire OS stick first, then any additional device family intended for the listing. Record device model, Fire OS/WebView version, signed build version and the deployed web commit with each result.

1. Install cleanly, then separately test the supported update path over the existing Downloader build. Check both rectangular Home and Apps tiles.
2. Launch, skip the publisher ident with the remote, navigate the picker/settings/guide with D-pad/OK, and use Back/Menu predictably. Test from sofa distance at 1080p and on the actual TV's scaling.
3. Join two or more phones by QR. Play a complete untimed So Close round and a timed round, inspect every answer reveal, and verify the captain can advance.
4. Play guide films and switch to illustrated recovery. Pause, seek, change captions and close the guide; ensure closing stops its soundtrack. Recheck the original black-video report on the affected hardware.
5. Complete a race and a card/party round. Background the app, return to an active room, disconnect/reconnect Wi-Fi and verify page recovery without a reload loop.
6. Check supported-device selection in the Developer Console, listing assets, content rating, privacy/support details and the release signing configuration before submitting for Amazon review.

These checks build on Amazon's physical-device requirement, remote-navigation expectations and TV readability criteria. Approval and distribution timing are Amazon's decisions. [1][5]

## Sources checked on 29 November 2026

1. [Amazon: Submit Your App to the Amazon Appstore](https://developer.amazon.com/docs/app-submission/submitting-apps-to-amazon-appstore)
2. [Amazon: HTML5 Hybrid App FAQ](https://developer.amazon.com/docs/fire-tv/web-hybrid-app-faq)
3. [Amazon: Web-Based Apps FAQ and discontinued submission service](https://developer.amazon.com/docs/web-based-apps/developer-console-faq.html)
4. [Amazon: Store Listing Information, Fire TV assets](https://developer.amazon.com/docs/app-submission/add-store-listing-information)
5. [Amazon: Appstore Test Criteria](https://developer.amazon.com/docs/app-testing/test-criteria)

Project sources: `fire-tv-app/README.md`, `fire-tv-app/app/build.gradle`, `fire-tv-app/app/src/main/AndroidManifest.xml`, `.github/workflows/fire-tv-app.yml`, `public/brand-intro.js`, `public/install-app.js`, `public/film-picture.js`.
