# Jambaloop startup ident — future brief

**Recorded:** 30 November 2026. **Status:** design brief only; no new animation, generated media, native build or release is included. The current Game Night settings and recap work remains the active implementation batch.

## Creative direction

Create a short, approximately **3–4 second** opening for Jambaloop: the two **O** letters join into an infinity loop, make one clean swoosh, then resolve into the complete existing logo. Keep it playful, quick and readable from a sofa. The settled final frame uses the current two-player/controller emblem, colourful buttons and Fredoka wordmark, with the existing **Rookie Quest presents Jambaloop** publisher relationship.

The product and installed package currently use **Jambaloop**. The creator used “Jambaloo” while describing the motion; this brief preserves the established name and does not record a rename decision. The infinity movement is a temporary treatment of the two O letters, not an automatic replacement for the current emblem or launcher icon.

Suggested timing:

| Time | Action |
|---|---|
| 0.0–0.6s | Establish the familiar wordmark and two O letters. |
| 0.6–1.8s | The two O shapes connect into one smooth infinity loop. |
| 1.8–2.7s | A single controlled swoosh carries the loop back into the lockup. |
| 2.7–3.5s | Hold the complete, exact Jambaloop logo, then reveal the home screen. |

These are starting timings for visual review, not a reason to delay access to an active game.

## Recommended production route

Build a **lightweight, precisely controlled vector animation** for the O-to-infinity movement and composite the established logo assets for the final frame. This gives direct control over letter shapes, timing, colours, sharp edges, skip behavior and the reduced-motion alternative. A restrained highlight or shadow can suggest depth without introducing a real-time 3D scene on the Fire TV Stick.

The existing wordmarks are raster images, not editable vector source files: `docs/BRANDING_ASSETS.md` records that explicitly. A future implementation therefore needs a reviewed vector treatment of the two O shapes, or editable original artwork supplied by the creator. Preserve the archived originals and compare the finished frame against the current approved lockup. This brief does not authorize a silent logo redesign.

AI video is useful for trying a more cinematic material, lighting or swoosh treatment. Treat it as an optional concept route, then preserve or composite the exact wordmark in the final export. A pre-rendered clip could also deliver a 3D appearance without running a live 3D model. It adds download, decoding and fallback work, so its value should be judged on the actual stick before it becomes the startup default. The project already records device-specific guide-film playback checks in its Fire TV preparation document.

### Available plugin capabilities checked

| Capability | What is exposed in this session | Relevance and current limit |
|---|---|---|
| Runway video | Text/image-to-video and video editing; start/end-frame inputs are exposed. | Suitable for an optional cinematic ident concept. The account check returned **UNAUTHORIZED / reauthentication required**, so usable models and generation access were not confirmed. |
| Runway 3D | Text/image-to-textured-GLB generation is exposed. | Could produce a 3D object, but this is not a finished logo animation. Workspace 3D access must be confirmed after reauthentication; tool presence alone does not establish access. |
| fal | A model catalogue, recommendation and generation tools for video and 3D are exposed. | The read-only account check on 30 November reported **balance exhausted**: catalogue/pricing remain available, while uploads and generation are blocked until credits are added. No endpoint, price or generation was selected. |
| to3D | Image-to-3D conversion, with glTF and other mesh export choices exposed. | Useful if a reusable 3D object is wanted. A mesh still needs animation, lighting and rendering before it becomes an ident. Account access and output quality were not tested. |

No paid generation, asset upload or credit spend was performed. Plugin capabilities and account access are separate facts and should be checked again when an actual generation is commissioned.

## Existing intro and continuity requirements

`public/brand-intro.js` already displays a skippable **Rookie Quest presents Jambaloop** ident on an eligible fresh home visit. Its current duration is 2,250ms, or 700ms with reduced motion. It uses the existing white wordmark, session-level seen state, an accessible Skip button, Escape/close handling and focus restoration. Joining by invite, restoring a room, an existing session and deliberate device setup bypass it.

The future treatment should replace or enhance that one opening, without stacking another full opening before it. Preserve the direct route into an existing game and keep current session, recovery and navigation behavior. Audio, if added later, should be a short optional swoosh/sting that follows the product's sound setting; the animation must communicate fully when silent.

## Fire Stick icon: what is known

The in-app startup animation and the Fire TV launcher tile are separate assets and delivery paths.

| Evidence inspected | Current state |
|---|---|
| Native source: `fire-tv-app/app/build.gradle` | Version **1.3**, version code **4**, application ID `com.rookiequest.jambaloop.tv`. |
| `fire-tv-app/app/src/main/AndroidManifest.xml` | Both the application and launch activity declare `android:icon` and `android:banner`. |
| Native artwork | The source has the current Jambaloop artwork in an opaque 320×180 banner and television-mode icon, plus a 1280×720 launcher export. |
| Served download, as documented by the inspected APK record | `public/tv.apk` remains **1.1**, version code **2**. The source artwork update has not been verified on the creator's physical stick. |
| Existing release gap | The documented build setup lacks the original private signing key needed for a compatible in-place update of the installed development build. |

An older installed package is therefore a concrete explanation for an older tile. Launcher caching is another possibility, but the actual device's installed version and tile source have not been inspected, so this brief does not diagnose caching or promise a refresh deadline.

A website deployment or new startup clip cannot replace resources already packaged in an installed APK. The next native release must contain the updated icon/banner, use the correct package/update signing path, increment the version appropriately, and be installed and checked on the physical stick. An Appstore release additionally uses the Fire TV listing artwork supplied to Amazon. Simply calling the project a native app, or publishing a listing, does not prove that the old installation will update correctly.

Android's TV documentation defines icon/banner resources and recommends a 320×180 xhdpi banner with the title included. Amazon's listing specification calls for a **1280×720 opaque PNG** and a central **882×448** safe area. Amazon also states that an `adb install -r` reinstall preserves existing user data and cache; that is not a guarantee about when the launcher will refresh an image. Avoid clearing application data or uninstalling as an unexplained first step, since preserving the owner's existing state matters. [1–3]

## Acceptance criteria for the later implementation

1. **Exact brand finish:** final frame matches the existing Jambaloop spelling, emblem, colours and lockup. The O-to-infinity motion reads clearly without generating extra letters or distorting the final logo.
2. **Short and optional:** normal playback finishes within about 3–4 seconds; Skip is available immediately with keyboard, D-pad/OK and touch. Closing restores useful focus.
3. **Game continuity:** invites, room restoration, active sessions and reconnects bypass it. Presence updates and page recovery do not replay it during a game.
4. **Reduced motion:** a brief static logo or immediate transition remains available, with no sweeping/looping motion. Sound is not required to understand the opening.
5. **Device fit:** verify 1280×720 and 1920×1080 TV, 320px phones and phone landscape. Preserve readable safe margins, no outer overflow and immediate navigation.
6. **Failure recovery:** if an optional video cannot load or decode, show the exact static logo and continue promptly. No blank screen or mandatory retry.
7. **Physical Fire TV evidence:** record model, Fire OS/WebView version, installed native version and deployed web commit. Check Home, Apps and Settings artwork separately from the in-app ident, on a clean install and the intended update path.
8. **Release record:** keep design approval, generated/exported assets, tested implementation, native signing/install evidence and deployment status distinct. Record any new asset's source/licence in the branding record when it is actually adopted.

## Sources and inspected project references

Primary platform references consulted for this brief:

1. [Android: Create and run a TV app — home-screen icon/banner and launcher behavior](https://developer.android.com/training/tv/get-started/create)
2. [Amazon: Store Listing Information — Fire TV assets](https://www.developer.amazon.com/docs/app-submission/add-store-listing-information)
3. [Amazon: Install and Run Your App — reinstall and retained user data/cache](https://developer.amazon.com/docs/fire-tv/installing-and-running-your-app)
4. [Android: TV app icon design guidelines](https://developer.android.com/design/ui/tv/guides/system/tv-app-icon-guidelines)
5. [Android: Version your app](https://developer.android.com/studio/publish/versioning)

Project evidence: `docs/BRANDING_ASSETS.md`, `docs/FIRE_TV_APPSTORE_PREPARATION_2026-11-29.md`, `fire-tv-app/README.md`, `fire-tv-app/app/build.gradle`, `fire-tv-app/app/src/main/AndroidManifest.xml`, `public/manifest.webmanifest`, `public/brand-intro.js`, and `public/brand-intro.css`. Plugin evidence is the exposed Runway/fal/to3D tool descriptions, the Runway authentication result and the read-only fal account-status result reported during this session; no generation output was inspected.
