# Jambaloop: Amazon listing draft

> **Superseded 13 December 2026** by [the Amazon submission pack](appstore/SUBMISSION_PACK_2026-12-13.md), which has the current listing text, images, rating and privacy answers and owner checklist. This file is kept as the earlier draft.

Prepared **30 November 2026** for the Fire OS release-preparation branch, native source **1.4 / version code 5**. This is a reviewable draft, not a submitted listing. Check all wording against the final signed package, hosted game and physical-device results before copying it into Amazon's console.

## Listing decisions

| Field | Proposed value / action |
|---|---|
| Display title | **Jambaloop** |
| Brand attribution | **Rookie Quest presents Jambaloop** |
| Legal developer/account owner | Owner must confirm; do not substitute the brand for a legal identity. |
| Category | Games; select the closest available party/trivia category in the console. |
| Language | English; game copy is British English. |
| Initial pricing | Free, as the proposed first-release scope; confirm in the console. |
| Countries | Owner to select deliberately. |
| Supported devices | Only the compatible Fire OS models accepted in the release test record. No Vega claim. |
| Maturity rating | Unassigned. Complete Amazon's questionnaire for all reachable content, including After Hours. |
| Support email | Owner must supply a working public mailbox. |
| Privacy / support pages | `/privacy` and `/support` on the final agreed production origin; verify configured contacts and final terms. |
| Required setup | Internet, one shared TV and a phone browser for each player. Player count varies by game. |
| Player login | No player account required in the current release. |

The present native default origin is `https://jambaloop-family-test.onrender.com`. That is a build default, not a decision that this test hostname is the permanent public address. Do not provide a placeholder email or describe either page as submission-ready before the remaining owner/privacy decisions are completed.

## Customer-facing copy

### Short description

Internet and a phone for each player required. Rookie Quest presents Jambaloop: use one shared TV for quizzes, party games, cards and races, with private controls on your phones.

### Long description

Bring everyone around one screen with Jambaloop, a collection of party games from Rookie Quest. The action is on your TV, and each player joins using their own phone browser.

Host a party, scan the room's QR code or enter its six-digit code, choose a nickname and get ready to play. No player account or phone app download is required. An optional photo can help everyone recognise you on the shared screen.

Compare facts in More or Less, estimate the answer in So Close, write funny replies in Punchline Party, call Higher or Lower in Bank, or put your knowledge to work in Quiz Race. Other games include drawing, matching answers, team challenges and social deduction. Each game explains its rules and supported group size.

Choose timer and difficulty settings where supported, including untimed options for a more relaxed pace. Build a Game Night lineup and look back at the group's results together. Some games accept player-written answers, drawings or custom quizzes. Room controls let players report inappropriate content to the TV host or captain.

Selected party games have optional After Hours content intended for adults aged 18 and over. It is off by default. Check the game's content settings before you start.

Jambaloop requires a compatible Fire TV, an internet connection and a phone browser for each player. Live multiplayer games do not work offline. Supported group sizes and available settings vary by game.

### Feature bullets

- One shared TV with private controls on players' phones.
- Join using a QR code or six-digit room code.
- Quizzes, estimates, party games, drawings, cards and races.
- Adjustable timers and difficulty where supported.
- Plan a Game Night lineup and view the group's results.

### Search terms to review

party games, trivia, quiz, game night, multiplayer, drawing, card games, phone controller

Do not add competitor trademarks, unrelated popular terms or claims about features still on the roadmap. The game count is deliberately omitted so the copy does not turn a changing catalogue into a stale promise.

## Artwork checklist

| Asset | File / work | Review requirement |
|---|---|---|
| 1280×720 Fire TV tile | `fire-tv-app/art/launcher-tile.png` | Existing opaque RGB PNG; verify artwork/title safe area and legibility. |
| 512×512 LAT icon | `public/app-icons/icon-512.png` | Existing RGB PNG; verify that the design matches the selected brand assets. |
| 1920×1080 screenshots | Capture 3–10 real release screens | Pending. Use the TV experience, fictional names and no visible private information. |
| 1920×1080 background | Prepare/review from appropriate owned artwork | Pending. Follow Amazon's placement/safe-area guidance; no embedded logo/title. |

Suggested screenshot sequence: game picker; join lobby; So Close round; another distinct game; results or Game Night recap. A race is useful if its final tested TV presentation is clear. Screenshots should demonstrate shipped gameplay, not AI-generated scenes or future concepts. CI screenshots are for diagnosis until someone reviews and selects them for listing use.

## Draft reviewer instructions

This route is prepared from current source behaviour and must be exercised on the exact candidate before submission. Update button labels or steps if the physical test shows a difference.

### Equipment and access

- One supported Fire OS TV/Stick with the candidate installed and an internet connection.
- Two separate phone browsers for the basic So Close test below. Other modes can require more players; use each mode's displayed minimum.
- No player login credentials are required. Use fictional nicknames and omit optional photos for the basic check.
- The TV is the shared host/display. Phones are player controllers; the room's captain also has game-management controls. The remote navigates the TV interface.

### Complete a basic game

1. Open Jambaloop on the Fire TV and choose **Host a party**. The short opening can be skipped. The TV displays a new room code and QR invitation.
2. On each phone, scan that QR code. Alternatively, open the same game address shown by the host, choose **Join a party**, and type the six-digit code.
3. Enter two different fictional nicknames and join. The first joined player normally becomes captain. Keep both phone pages open.
4. Use **Start the party** on the TV or captain's phone when shown, then select **So Close**. Open its settings and choose a short game, such as three rounds, with the answer timer off where offered.
5. Follow the displayed ready/start controls. On each phone, use the numeric controls or typed number entry, then select **Lock in number**.
6. Watch the staged answer reveal and results on the TV. Use the displayed advance control on the TV or captain's phone to continue. Repeat until the final results are shown.
7. Use the replay/back controls to return to the game picker. Open Game Night or its recap when available and check navigation back to the room.
8. Open a game's instructions/guide, check captions and sound, close it, and verify audio stops. If the device cannot display the guide video, test its illustrated alternative and record the issue.

Do not provide one fixed room code as the review credential: room codes are created during the test and can expire. The test above deliberately starts in Family mode, but the complete content/rating review must cover every accessible optional mode as well.

### Content and privacy checks

- Open **Report** from a player's screen, **Safety** from the captain's phone, or **Room safety** from the TV. A report uses a selected target and reason; there is no free-text report message.
- The TV host/captain can review reports and use the appropriate removal action. Clearing the game or removing a player resets the current game, queue, scores and recap, with confirmation; test that after the basic game or in a fresh room.
- Room reports stay within the room. They are not automatically delivered to a publisher support inbox.
- The current candidate asks for an explicit 18+ declaration before After Hours and when joining an adult room. This is not independent age verification. Final review notes must accurately describe whichever age-verification/content safeguards are actually shipped after the open policy decisions are resolved.
- Privacy/help pages are available on the same service. Confirm the production operator/contact details and final notice before supplying their URLs to Amazon.

### State the actual supported environment

Record the exact Fire OS models tested and supported. This Android package does not support Vega OS. If Vega support is later added, it requires its own tested VPKG/release track, even if the store listing is shared.

## Final checks before copying into the console

- Match the package version, source commit and website origin to the physical acceptance record.
- Review customer copy against the final catalogue; do not advertise future accounts/statistics or unshipped games.
- Confirm legal owner, public contacts, pricing and regions.
- Complete the rating and privacy questionnaires, including optional adult and user-created content.
- Resolve the remaining age-verification, moderation and content-rights requirements.
- Review actual screenshot/background files and remove private data.
- Run the reviewer route from a clean Amazon LAT installation, including the move from any existing sideloaded build.
- Submit only after the release gates are resolved; no review or approval date is guaranteed.

## Related preparation and references

- [Current release preparation status](FIRE_TV_APPSTORE_PREPARATION_2026-11-29.md)
- [Native signing and physical acceptance](../fire-tv-app/RELEASE.md)
- [Privacy data inventory](PRIVACY_DATA_INVENTORY_2026-11-30.md)
- [Content safety implementation and limitations](APPSTORE_CONTENT_SAFETY_2026-11-30.md)
- [Amazon: store listing information](https://developer.amazon.com/docs/app-submission/add-store-listing-information)
- [Amazon: reviewer instructions and release details](https://developer.amazon.com/docs/app-submission/add-release-details)
- [Amazon: Live App Testing](https://developer.amazon.com/docs/app-testing/live-app-testing-getting-started)
- [Amazon: policy and compliance details](https://developer.amazon.com/docs/app-submission/add-policy-and-compliance-details)
