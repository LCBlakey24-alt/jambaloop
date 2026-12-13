# Jambaloop: Fire TV Appstore preparation

> **Update 13 December 2026:** for the listing, images, legal pages and the owner's submission checklist, see [the Amazon submission pack](appstore/SUBMISSION_PACK_2026-12-13.md). This file and `fire-tv-app/RELEASE.md` remain the build and signing records.

Updated **30 November 2026**. The filename is retained so existing links continue to work.

**Status: release preparation is implemented on the working branch; public submission is not ready.** The first native CI checkpoint passed, producing a debug test APK and an unsigned release APK. No production-signed package, Amazon submission, Amazon approval or physical-device acceptance is established by that result. The public Downloader APK remains unchanged.

## Recommended release route

Prepare the first release for compatible **Fire OS** devices, test the exact signed package on those devices, then distribute a private beta through Amazon Live App Testing (LAT). Complete the listing and remaining policy requirements before submitting for public review.

Amazon accepts APK/AAB for Fire OS and VPKG for Vega OS. Separate OS release tracks can share one app listing. Jambaloop's existing Android WebView app is the Fire OS starting point; it is not a Vega implementation and must not be advertised as supporting every Fire Stick. The existing web game can remain shared while a separate Vega shell is assessed later. [1]

The TV hosts the shared game screen; players join through phone browsers. Store distribution does not itself change the embedded renderer, fix the service's cold-start behaviour, or establish that this interaction model passes review. Keep the phone requirement prominent in the listing and give reviewers a complete, repeatable test route.

## Current evidence and remaining work

| Area | Current preparation state | Remaining release step |
|---|---|---|
| Package identity | `com.rookiequest.jambaloop.tv` | Keep the intended identity; select only compatible, tested devices. |
| Native source | **1.5 / version code 6** (13 December 2026: native launch screen); recovery and artwork changes, build-time HTTPS origin and web-dialog Back handling | Test the exact built package and hosted game together on physical Fire TV. |
| Native CI | First checkpoint passed at `a3e460b2e91a1e20e23f4d24df570fdfacd59783`, run **46426946218** | Record final reviewed commit/checks after the complete preparation branch is ready. An earlier pass is not proof of a later head. |
| CI artifacts | `jambaloop-fire-tv-debug-test` and `jambaloop-fire-tv-unsigned-release`, with verification reports | Neither is a production-signed Appstore candidate. An unsigned APK is not installable as supplied. |
| Signed-build route | Separate manual workflow requires permanent signing credentials, a certificate fingerprint and the exact reviewed current `main` SHA; missing credentials fail the build | Owner supplies and securely retains permanent key/secrets, then run and verify the signed candidate. |
| Public Downloader APK | `public/tv.apk` remains **1.1 / code 2**, Android-debug-signed | Do not substitute a new debug key and describe it as an in-place upgrade. Plan and test migration separately. |
| Native and listing artwork | Native icon/banner resources present; opaque **1280×720** tile and **512×512** icon available | Verify Home/Apps/Settings appearance on the actual Stick and review listing safe areas. |
| Privacy and support | New same-host pages, configured public contact fields and scoped device-connection reset | Confirm operator/contact details and the remaining business/privacy terms; verify the live pages after deployment. |
| Content controls | Baseline text filtering, private room reports/removal, explicit adult declarations with server checks | Independent age-verification/content-policy assessment, image/drawing safeguards, curated-content review and truthful rating remain open. |
| Hosted service | Existing Render origin remains the default; an agreed HTTPS origin is configurable at build time | Choose the production address/hosting arrangement and test idle startup, concurrent rooms and recovery. |
| Intro and guide media | Existing short skippable ident, MP4 guides, captions and illustrated alternatives | Physical playback/sound acceptance, especially the previously affected Stick. The proposed infinity animation is a later enhancement. |
| Listing | Draft copy and reviewer instructions prepared | Owner account/identity, price/regions, final rating/privacy answers, screenshots/background and support details must be completed. |
| Public release | No submission or approval recorded | LAT, final metadata, Amazon review, then store-install verification. |

### First native CI checkpoint

[Fire TV app run 46426946218](https://github.com/LCBlakey24-alt/jambaloop/actions/runs/46426946218) completed successfully on **30 November 2026 at 13:18:57 UTC**, for commit [`a3e460b2e91a1e20e23f4d24df570fdfacd59783`](https://github.com/LCBlakey24-alt/jambaloop/commit/a3e460b2e91a1e20e23f4d24df570fdfacd59783).

The workflow builds and classifies the debug and unsigned artifacts, checks package/version/SDK metadata and alignment/signature state, and confirms that requesting a signed build without credentials fails for the expected reason. This is build evidence only. Keep the final complete-branch CI and any downloaded artifact checks alongside this checkpoint when available.

## Signing: two separate installation paths

The old sideloaded test APK's private key matters if an update must install directly over that old APK. Its public certificate is not the private key. A different signature can require a deliberate uninstall/reinstall, with loss of local app data; do not try that during a running game.

That missing test key is **not automatically a blocker to first Appstore publication**. Amazon replaces the developer signature on its Android distribution with an Amazon-managed signature unique to the developer account. The owner should establish a permanent release key and secure signing configuration for new release builds, then test both the local candidate and Amazon-delivered installation. [2]

The complete instructions, secret/variable names, fail-closed build command and physical test record are in [Fire OS release setup and acceptance](../fire-tv-app/RELEASE.md). Do not create a disposable key, use the Android debug identity as a release identity, or put private signing material in the repository or chat.

## Privacy and content work

Use these records together:

- [Privacy data inventory](PRIVACY_DATA_INVENTORY_2026-11-30.md): actual data flows, storage keys, retention clocks, public contact configuration and owner decisions.
- [Content safety preparation](APPSTORE_CONTENT_SAFETY_2026-11-30.md): exact report/removal behaviour, declaration checks, test coverage and limitations.
- [Listing draft and reviewer route](AMAZON_LISTING_DRAFT_2026-11-30.md): customer copy, metadata decisions, artwork checklist and test instructions.

The new privacy and help paths are `/privacy` and `/support`. Their existence does not establish that contact details or complete public privacy terms have been supplied. The public-info endpoint exposes only deliberately public settings and actual runtime retention/recovery facts.

Family content and six optional After Hours modes are in the same product. Complete Amazon's questionnaire against everything the release makes accessible. No Amazon maturity rating is assigned by this preparation. [3]

The new 18+ confirmation is a **self-declaration**, not independent age verification. Reporting is private to the room's TV host/captain; it is not a publisher moderation inbox. Text filtering is a limited baseline and does not classify images or drawings. Amazon's UGC policy calls for filtering, age verification and reporting/removal mechanisms; the published policy does not establish a private-party-room exemption. Resolve the remaining assessment and safeguards before claiming readiness. [4]

## Artwork pack

| Asset | Current file or required work | Status |
|---|---|---|
| Fire TV listing tile | `fire-tv-app/art/launcher-tile.png` — **1280×720**, RGB/opaque PNG | Available; review against the 882×448 title/key-art safe area. |
| Square icon for LAT | `public/app-icons/icon-512.png` — **512×512**, RGB/opaque PNG | Available; verify visual consistency at small sizes. |
| Native TV banner | `fire-tv-app/app/src/main/res/drawable-xhdpi/banner.png` — 320×180 | Present in source; physical launcher review required. |
| Store screenshots | **3–10**, **1920×1080**, landscape JPG or opaque 24-bit PNG | Pending capture/review of the actual release. |
| Store background | **1920×1080**, landscape JPG or opaque 24-bit PNG | Pending preparation/review; follow Amazon's safe-area guidance and omit embedded logos/titles. |

Amazon's current listing specifications apply to the Fire TV tile, screenshots and background; LAT additionally requests the square icon. [5][6]

Use real release screens with fictional player details: game picker, join lobby, a clear So Close or quiz round, results and a race. Do not use AI-generated gameplay, mockups, debug overlays or unreleased features as store screenshots. Browser QA screenshots are diagnostic artifacts until explicitly reviewed for listing use. The cinematic infinity ident is not a dependency of this artwork pack.

## Practical release sequence

1. **Owner setup:** create/confirm the Amazon developer account and identity, intended legal/public publisher identity, working support/privacy mailbox, free initial pricing and launch countries.
2. **Resolve public-service decisions:** settle the final origin and hosting; complete the privacy notice's business facts, independent age-verification/content assessment and rights checks for included media/content.
3. **Finish branch verification:** review the complete changes and record exact-head automated/native/browser checks. Fix confirmed defects before selecting a release commit.
4. **Prepare signing:** owner secures the permanent key and configures repository secrets/variables. Produce the signed candidate from the reviewed current `main` commit using the dedicated workflow.
5. **Physical acceptance:** install that exact candidate on the intended Fire OS devices. Record source/APK hash, installed version/signer, device/OS/WebView and hosted-game version.
6. **Complete gameplay checks:** verify remote/Back/focus, cold and offline launch, phone QR/code joining, timed and untimed rounds, complete Game Night, captions/media, recovery and room-safety paths. Use fictional test data.
7. **Finish listing assets and metadata:** capture/review screenshots and background, finalise customer copy and reviewer instructions, and answer rating/privacy questions accurately.
8. **Amazon private beta:** upload the candidate to LAT, deliberately select devices, add the intended testers, and test installation/startup/gameplay through Amazon's distribution route. Correct failures and retest.
9. **Public submission:** complete App Setup and the Fire OS release track, submit for review, respond to any requested changes, and record Amazon's outcome. Do not promise a review date or approval.
10. **After approval:** verify ordinary customer discovery, installation, artwork, joining and a complete game on the supported devices. Maintain separate records for hosted-game and native-package updates.

Amazon requires physical-device testing and publishes TV navigation/readability/stability criteria. Source checks and CI success do not replace this acceptance pass. [1][7]

## Outstanding owner/release gates

- Amazon account, verification and app record.
- Confirmed legal operator and public support/privacy contacts.
- Permanent release keystore, backup and GitHub signing secrets/certificate variable.
- Agreed production hosting/origin and acceptable idle/concurrency behaviour.
- Completed public privacy terms and Appstore privacy questionnaire.
- Independent age-verification/content-policy decision, remaining visual-content safeguards, curated-content/IP review and rating.
- Physical Fire OS acceptance and verified migration from the old sideloaded test build.
- Reviewed 1080p store screenshots/background and Amazon LAT results.

These are concrete outstanding requirements, not actions already performed. The next record should append final exact-head CI evidence and any owner/device decisions without replacing the distinction between source readiness, signed-package readiness and store approval.

## Primary sources checked 30 November 2026

1. [Amazon — Submit your app; Fire OS/Vega tracks and physical testing](https://developer.amazon.com/docs/app-submission/submitting-apps-to-amazon-appstore)
2. [Amazon — App signatures](https://developer.amazon.com/docs/app-submission/understanding-submission#amazon-app-signatures)
3. [Amazon — Policy and compliance details](https://developer.amazon.com/docs/app-submission/add-policy-and-compliance-details)
4. [Amazon — Appstore content policy](https://developer.amazon.com/docs/policy-center/understanding-content-policy)
5. [Amazon — Store listing information and Fire TV artwork](https://developer.amazon.com/docs/app-submission/add-store-listing-information)
6. [Amazon — Get started with Live App Testing](https://developer.amazon.com/docs/app-testing/live-app-testing-getting-started)
7. [Amazon — Appstore test criteria](https://developer.amazon.com/docs/app-testing/test-criteria)
8. [Amazon — Release details and reviewer instructions](https://developer.amazon.com/docs/app-submission/add-release-details)

Project evidence: `fire-tv-app/RELEASE.md`, `fire-tv-app/README.md`, native Gradle/manifest/activity sources, `.github/workflows/fire-tv-app.yml`, `.github/workflows/fire-tv-release.yml`, the privacy/content inventories above, and the linked native CI checkpoint.
