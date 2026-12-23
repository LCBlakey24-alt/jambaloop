# Jambaloop privacy and support preparation

**Update, 23 December 2026:** player photos were removed. Everyone now plays as one of 24 drawn mascots, and the server stores only the mascot's address. The avatar row below is updated; the photograph section is kept as a record of the old flow. The phone's camera is used only for reading the QR code.

Prepared: 30 November 2026. Baseline inspected: `4b5973b9dd09f4a21b4260a2b2acbe9dbc72fb23`, with the Amazon release-preparation changes described below.

## Release status

The branch adds useful, evidence-based privacy information and a support page. These pages are **reviewable test-service pages, not confirmation that the public Appstore privacy submission is complete**.

The repository did not contain a verified public support email, a legal operator identity, a privacy contact, an agreed legal basis for each purpose, or a confirmed hosting-log retention/transfer description. Do not invent those details or use the account owner's personal details from unrelated material. The owner must provide or confirm them before public release.

No email is sent by these pages. When configured, the email action opens the user's mail application. On a recognised TV, the address is displayed without an unsupported mail-app action.

## Files and integration

- `public/privacy.html`: data used for play; photos and camera; room and device retention; hosting; local choices and privacy contact.
- `public/support.html`: setup, TV/phone roles, reconnection, guides, sound, app-icon/version differences, saved quizzes and contact.
- `public/service-pages.css`: dedicated dark Jambaloop styling, visible focus, responsive phone/desktop/TV layouts.
- `public/service-pages.js`: existing TV remote navigation, configured public contact rendering, and an explicitly confirmed connection-only local reset.
- `public-info.js`: server-owned helper for a small public configuration response.
- `GET /privacy` and `GET /support`: same-host aliases to the HTML pages; direct `.html` paths also work through static serving.
- `GET /api/public-info`: JSON response with only the fields below. It must remain covered by API `no-store` caching.

```json
{
  "supportEmail": null,
  "privacyContactEmail": null,
  "operatorName": null,
  "roomIdleMinutes": 240,
  "recoveryEnabled": true
}
```

The example demonstrates the field types and ordinary defaults. It is **not a readback of live production settings**. The endpoint derives the idle value from the actual running configuration and recovery status from the actual enabled sealing key, without returning the key.

Public environment configuration:

| Setting | Purpose | Unset behaviour |
|---|---|---|
| `SUPPORT_EMAIL` | Verified customer support mailbox | The test page explains that no public mailbox is available and directs invited testers to their existing organiser contact. |
| `PRIVACY_CONTACT_EMAIL` | Verified mailbox for privacy requests | Falls back to `SUPPORT_EMAIL`; otherwise shows the same honest test-service limitation. |
| `PUBLIC_OPERATOR_NAME` | Owner-approved legal operator display name | Omitted. Rookie Quest remains brand attribution, not an invented legal company identity. |

Client-side rendering uses text nodes, not configuration HTML. Email values are validated before creating `mailto:` links. Server validation is stricter and rejects malformed addresses and header/query injection. The current pages do not make any claim that the missing owner information has already been supplied.

## Data inventory

| Data | Source and purpose | Recipients / location | Retention and limits | Evidence |
|---|---|---|---|---|
| Player nickname, generated player ID, team, ready state | Player joins; identify a participant and run a room | Server memory; nickname and public ID in relevant member views | With the room; profiles can span multiple games in one night | `server.js` join, room state and reset functions |
| Host/player access keys | Random server tokens; authorise room operations and reconnect | Server room data; relevant device's session/local storage; encrypted host recovery copy | Current session and saved connection windows; old records may remain physically stored until rewritten or cleared | `server.js`, `public/room-session.js`, `room-handover.js` |
| Join retry id (added 1 December 2026) | Random number the phone makes for one join, so a join sent twice (its reply was lost) gets the same seat | Phone page memory only; server room data; encrypted host recovery copy. Never in any view | With the room; cleared with it and by a room safety reset | `server.js` join (`joinAttempts`), `public/room-session.js` `joinAttemptId` |
| Answers, estimates, drafts, votes, hidden roles and player moves | User input and game rules | Server memory; returned to appropriate room members at the relevant stage | Current game / room state; some game histories and recap remain through the night | `server.js`, party-game modules, `game-night-results.js` |
| Drawing strokes | Player drawing in Sketch Sprint | Server room state and joined viewers according to game flow | With the current game/room; may be inside the recovery snapshot | `sketch-sprint.js`, `public/sketch-canvas.js`, party state |
| Mascot | One of 24 drawn faces, picked by the player or given by the room; visually identify a player | Server room data (the address of a public picture); everyone in the room; encrypted recovery copy. Anyone with the room code can ask which mascots are taken, never by whom. The phone remembers the last pick in local storage | With the room; the remembered pick until site data is cleared | `public/mascots.js`, `mascot-room.js`, `server.js` join and `/mascots` |
| Custom quiz title, prompts, options, answers, limits, units | Created/imported by user; supply custom game questions | Browser's quiz library; server when used in a room; relevant game views | Saved library has no automatic expiry; user can delete individual quizzes. Live copy follows room lifetime. Exported files are separate | `public/quiz-editor.js`, `public/custom-quiz.js`, `server.js` |
| Room results and Game Night standings | Calculated from gameplay | Server memory; authenticated recap endpoint and game result views | While room remains; no permanent online account history | `game-night-results.js`, `server.js` recap endpoint |
| Recent question identifiers | Device tracks up to 2,000 hashed prompt identifiers to reduce repeats | Device local storage; sent on host/join and merged into room history | Until replaced by newer identifiers or site data is cleared | `public/question-history.js`, `server.js` `deviceHistory` |
| Room invitation | Room code and join address; connect participants | Shared TV, QR code, copied links | Room lifetime; invitations can be copied by users | `room-invite.js`, `server.js` room creation |
| IP-derived rate-limit keys | Room creation and joining abuse controls | In-memory request-budget maps | Default buckets expire after one minute and are swept; live limits are configurable | `room-http.js`, `server.js` request budgets |
| Technical errors and hosting request information | Diagnose service failures and operate hosting | App console output and hosting provider | Provider/configuration-dependent; not tied to room expiry; exact live retention must be confirmed | `server.js`, `room-clock.js`; provider account settings not inspected in this audit |
| Room safety report metadata | Selected reason/target plus game, round, time and generated identifiers; resolve inappropriate content | Server room data and encrypted recovery; host/captain can read review fields without reporter identity | At most 40 retained report records, at most 20 open; with room; oldest resolved records can be discarded | New `content-safety.js` and server integration |
| Adult group declaration | Controller explicitly declares group is 18+ before After Hours | Boolean in room safety state; recovery copy | With room; joining unconfirmed players in a family room invalidates prior group confirmation | New `content-safety.js` and server guards |
| Adult joining declaration | Entrant explicitly confirms 18+ when joining an adult room | Checked in join request | Not added as a permanent date-of-birth or identity profile; no date of birth or ID-document flow is implemented | New server join guard |

### Photographs and camera boundaries

The normal browser photo flow crops to a centred square and reduces to at most 320×320, then generates JPEG data at quality 0.82 before joining. The original selected full-resolution file is not uploaded by this client flow. The server validates JPEG data URL shape, size and magic/end bytes. It does not independently decode and re-encode every submitted JPEG, so do not promise that a custom API caller can never include image metadata.

Avatar retrieval requires an authenticated host or player/waiting membership key; knowing an avatar URL alone is insufficient. The room state API sets `Cache-Control: no-store`. Authenticated photo fetching creates local object URLs for display, which are separate from a long-term server photo library.

The QR scanner requests video without audio, decodes locally using the browser's barcode API or bundled jsQR, and stops tracks when completed/cancelled. It has no upload path for camera frames. The native TV manifest has no camera or microphone permission; the phone's optional camera and file-picker flow is a separate web feature.

## Retention: distinguish three different clocks

1. **Server room inactivity:** `ROOM_IDLE_MS` defaults to four hours. The cleanup loop removes rooms with no live clients once `room.updated` is old enough. Membership requests and live connection changes can update activity. Cleanup runs periodically, so the page says “about” the configured interval. A server process restart can also remove rooms.
2. **Recovery eligibility:** `KEEP_MAX_AGE_MS` is 20 minutes. The service rejects an older encrypted room snapshot. The copy contains private room information, including keys, answers and roles; avatar bytes are sealed in a second matching copy. Recovery only operates with `ROOM_SEAL_KEY` configured.
3. **Device connection availability:** recent player connections are offered for up to 24 hours; native TV session restoration allows up to 12 hours. Expiry does not mean browser bytes are erased immediately. The old implementation filters stale entries when read and clears/rewrites some records later; encrypted local recovery copies can remain until a leave or scoped reset.

Do not write “all personal data is deleted when you close the app”, “the room is deleted as soon as you leave”, or “all photos are deleted after 12 hours”. None of those statements follows from the code.

Room safety actions update the live room and regenerate recovery state. They cannot recall snapshots/screenshots already held by other devices. A previously issued encrypted snapshot is still governed by the 20-minute acceptance window. Therefore, do not describe report removal as immediate irreversible erasure of every historic copy.

## Exact browser-storage inventory

The namespaces below are existing identifiers, retained for compatibility with the earlier Quiz Club branding.

| Key | Storage | Content / lifetime |
|---|---|---|
| `quizmas-session` | Session storage | Active room code, credential and host/player role; cleared by leaving or scoped connection reset |
| `quiz-club-room-history` | Local storage | Up to 12 recent player records, usable for up to 24 hours, with code/key and optional name/mode; expiry filtering is not guaranteed immediate physical deletion |
| `jambaloop-tv-app-room` | Local storage in native TV app | Current session and saved timestamp; restoration window 12 hours |
| `jambaloop-room-keep` | Session storage; also native TV local storage | Encrypted room/faces snapshot; no independent client-side expiry timestamp; server recovery eligibility is 20 minutes |
| `quiz-club-library` | Local storage | Up to 30 saved custom quizzes, each within quiz validation limits; no automatic expiry |
| `jambaloop-question-history-v1` | Local storage | Up to 2,000 question identifiers; no time-based expiry |
| `quiz-club-theme` | Local storage | Selected visual style |
| `jambaloop-screen` | Local or session storage | TV/phone screen choice, depending on visit-only option |
| `jambaloop-home-view` | Local storage | Carousel/grid preference |
| `jambaloop-read-aloud` | Local storage | Read-aloud preference |
| `jambaloop-returning` | Local storage | Whether the welcome flow has been completed before |
| `jambaloop-page-loads` | Local storage | Ten recent timestamps, navigation kinds and optional recovery reason |
| `jambaloop-brand-intro-v1` | Session storage | Whether intro has been shown in this tab |
| `jambaloop-heard-round` | Session storage | Last read-aloud round identifier |
| `jambaloop-build-reloads` | Session storage | Bounded build IDs used to prevent reload loops |
| `jambaloop-bloodmoon-prediction` | Session storage | Spectator prediction context and seat ID; cleared when its context ends |

The service worker cache `jambaloop-offline-v1` contains `/offline.html` and the 192px app icon. It does not cache room API responses or game state. Ordinary browser HTTP caching is distinct from this service worker cache.

### Scoped reset on the privacy page

“Forget saved room connections” requires a second, explicit confirmation. It removes only `quizmas-session`, `quiz-club-room-history`, `jambaloop-tv-app-room` and `jambaloop-room-keep` from local/session storage. It keeps quizzes, preferences, recent question identifiers and unrelated data.

The confirmation explains that users may have to join as a new player, that the server room and other devices are unchanged, and that other open game tabs may remain connected. Storage errors are reported truthfully instead of displaying a success message. No remote deletion request is sent.

## Third-party services and data claims

- The documented current game service is Render-hosted. The checked-in Blueprint says Frankfurt, but it explicitly warns that it is not synced to the live service. Confirm live region, subprocessors, contractual safeguards and log retention before the final public notice; do not infer these from `render.yaml` alone.
- No advertising SDK, behavioural analytics SDK, tracking cookie implementation, account database, location request or payment-card collection was found in the inspected game code.
- Recorded ElevenLabs narration/audio is served as site files. No runtime player-data upload to ElevenLabs was found.
- Browser `speechSynthesis` is used for optional question read-aloud and some narration fallbacks. `hostVoice` does not restrict selection to voices whose `localService` is true. Do not promise every voice processes text on-device. Browser/provider policy applies to this device feature.
- Fonts, QR decoding, game assets and runtime JavaScript are served with the game. External credit/reference links are separate services when followed.
- Amazon's Appstore distribution and analytics/wrapping can add processing outside the raw repository. Review the actual signed/store-delivered package and Amazon privacy questionnaire before claiming the game-code inventory covers the full distributed product.
- Publishing support addresses may introduce support-email retention outside the game. Choose and document that mailbox's handling rather than claiming room expiry also deletes support correspondence.

## Owner decisions before public release

1. **Operator and contact:** confirm the legal operator name and a working public support/privacy mailbox. Brand text alone is insufficient to settle legal identity.
2. **Privacy notice completion:** confirm the lawful basis for each purpose, applicable user rights/request procedure, complaint route, any international-transfer safeguards, and actual log/support-message retention. These facts must match the business and providers; do not assign a legal basis automatically from source code.
3. **Audience and content:** decide the intended audience and the truthful rating for all available Family/After Hours content. A self-declared 18+ switch is not independent age verification. Room-local word filtering/reporting is not comprehensive moderation or a certificate of Amazon compliance.
4. **Removal and requests:** document how the operator will handle privacy requests and reports beyond a private room. Current room reports are delivered to room controllers, not emailed to the publisher or an outside moderation service.
5. **Collection-time links:** show privacy/help links in the home/footer, join/photo flow and relevant safety controls. Same-host navigation must work in the native WebView; avoid relying on new tabs or external mail apps on TV.
6. **Live and Appstore readback:** verify configured public-info values and live pages, exact store-delivered package processing, the privacy questionnaire, and real-device access before submission.

Amazon's policy/compliance page requires privacy details and a policy URL when personal information is collected. The ICO's current right-to-be-informed guidance covers identity/contact details, processing purposes and lawful basis, recipients, retention and user rights. The implementation-backed page supplies the known technical facts; the unresolved business facts remain explicit release gates.

## Verification

- `node --check public/service-pages.js` passed locally.
- `scripts/service-pages-browser.mjs` was prepared for 320px/390px phones and 1280px/1920px TV layouts, contact fallbacks, scoped reset confirmation/cancellation, storage-denied handling and JavaScript errors. It uses a local static server with controlled public-info fixtures, not live service data, and saves `browser-screenshots/service-*.png`.
- The TV reader lets a contents link focus its section, Up/Down scroll long text, Right select a section control, and Left return to contents. Browser QA covers those paths; the native Fire TV check is still required.
- Local rendering was blocked by the workspace browser installation: `/usr/bin/chromium` points to a missing Chromium binary, and the Playwright cache lacks an executable. Do not report a local browser pass. The root task is arranging CI rendering and screenshot review.
- The temporary scoped-clear unit check verifies that the four connection keys are removed while custom quizzes, theme and unrelated keys remain, and that unavailable storage reports failure.
- Physical Fire TV remote/readability validation and production configured-contact readback remain separate release steps.

## Primary reference material

- [Amazon — Policy and compliance details](https://developer.amazon.com/docs/app-submission/add-policy-and-compliance-details)
- [Amazon — Content policy, including user-generated content](https://developer.amazon.com/docs/policy-center/understanding-content-policy)
- [Amazon — User data privacy policy](https://developer.amazon.com/docs/policy-center/user-data-privacy.html)
- [ICO — Right to be informed](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/individual-rights/right-to-be-informed/)
- [ICO — What privacy information should we provide?](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/the-right-to-be-informed/what-privacy-information-should-we-provide/)

The ICO notes that parts of its guidance are being reviewed following the Data (Use and Access) Act. These references were checked on 30 November 2026; the document is a technical preparation record, not a guarantee of legal or Appstore approval.
