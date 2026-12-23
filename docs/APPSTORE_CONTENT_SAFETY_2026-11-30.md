# Jambaloop: content controls for Amazon release preparation

**Update, 23 December 2026:** player photos were removed. Everyone now plays as one of 24 drawn mascots, and the server stores only the mascot's address. There is no image upload, avatar route or `remove-photo` action any more. Joining ignores any image sent to it. Statements about photos below are historical; name, answer and drawing safety are unchanged.

> **Update 13 December 2026:** the store questionnaire answers and the open owner decisions now live in [the Amazon submission pack](appstore/SUBMISSION_PACK_2026-12-13.md). This file remains the record of how the content controls work.

Status: implementation and local verification, 30 November 2026. This document is not an Amazon approval or a statement that all content-policy requirements have been satisfied.

## Scope and existing inputs

The service has private game rooms joined by code. A room's TV host, captain and players have separate opaque credentials; a public player ID is not an authentication credential. There is no public content feed, account system or durable user ban list.

| Input | Server boundary | Existing validation and new control |
|---|---|---|
| Nickname | `POST /api/rooms/:code/join` | Unicode/length/control-character checks, duplicate-name check, new family text baseline. |
| Optional avatar | Same join request | Bounded JPEG data URL and byte-marker checks; member-only retrieval; new reporting and actual image removal. This is not visual-content classification. |
| Written party answers and guesses | `POST /api/rooms/:code/party`, `text` field | Each game retains its own field/phase/length validation. The HTTP boundary now rejects baseline objectionable text before submission. |
| Custom quiz title, questions, options and unit | Room creation, configuration, rematch and playlist validation through `readSettings` | Validated quiz schema plus the family text baseline on all text fields. Older saved quizzes are checked when reused. |
| Sketch Sprint drawing | `/party`, `stroke` action | Brush, point, coordinate and total-size validation. New report-and-clear flow; no automatic visual classifier. |
| Curated After Hours decks | Six existing opt-in modes | New explicit group declaration at all relevant setup paths and an entrant declaration for joining an active After Hours room. No independent age verification. |

The existing rendering escapes text, but escaping alone does not identify objectionable content. `content-safety.js` keeps these concerns separate.

## Text baseline

`textSafetyIssue` checks a small English-language vocabulary with whole-word boundaries, Unicode normalization and a limited set of common character substitutions. Strong family language is rejected in nicknames, custom quizzes and family-mode written submissions. A smaller severe-abuse baseline also applies to After Hours submissions. Ordinary words and names such as Scunthorpe, therapist, assistant and Dick Turpin remain permitted.

The filter does not edit answers silently, log rejected text, inspect uploaded pictures, or classify a drawing's meaning. It can miss context, deliberate evasions and other languages. It is a baseline control, not a guarantee of appropriate content. Curated decks still need an editorial/content-rating review covering the complete release.

## Explicit adult declarations

Controller requests use `adultConfirmed: true` after the UI asks the controller to confirm that everybody present is 18 or over and agrees to After Hours. The server returns HTTP 409 with `adultConfirmationRequired: "group"` when a declaration is needed. The check applies to:

- Direct room creation with `afterDark: true`.
- Switching After Hours on.
- Configuring a game or starting a rematch with adult prompts.
- Saving explicit or inherited adult playlist entries.
- Loading an adult playlist entry.
- Restoring a legacy adult room that lacks a declaration.

A new entrant to a room with After Hours selected receives HTTP 409 with `adultConfirmationRequired: "player"` until that join request contains `adultConfirmed: true`. This is the entrant's own declaration. It is checked, not copied to their profile. A new entrant joining a family room without the declaration invalidates a previous group declaration, so adult content selected later requires the controller to confirm the changed group again.

Only the room-level boolean `contentSafetyState.adultConfirmed` is retained. Turning the night switch off or using a safety reset clears that boolean. No date of birth, identity document, account identity or independent evidence of age is collected by this implementation.

**This is self-declaration, not verified age.** Amazon's published UGC policy calls for an age verification system. Choosing and validating an appropriate method remains a release gate; the label or checkbox must not be represented as meeting that requirement by itself.

## Private reporting

Authenticated room members can use these endpoints:

```text
POST /api/rooms/:code/content-report
  { game, target, playerId?, reason }

GET /api/rooms/:code/content-safety
  -> { game, contentSafety, players, targets }

POST /api/rooms/:code/content-resolve
  { game, reportId, action }
```

Targets are `room`, `player`, `drawing` or `custom-quiz`. Reasons are `language`, `image`, `bullying`, `personal-info` or `other`. A player target must identify a current room member by public player ID. Drawing and custom-quiz targets must actually exist. Game-version checks prevent stale requests being applied accidentally. These endpoints remain available while Marble Race is open.

Reports retain a generated report ID, reporter's public player ID, target and optional target player ID, fixed reason, game/round numbers and timestamps. Resolved reports also retain the selected action. They do **not** retain a quoted answer, image attachment, free-text explanation, IP address, email address or authentication credential. Unknown caller-supplied report fields are not retained.

There can be at most 20 open reports and 40 reports overall per room. A member can create five reports in five minutes; an identical open report is returned idempotently. Resolved metadata is evicted before open reports. This state lives in the room and, when recovery is enabled, in its encrypted recovery copy. It expires with that room and the existing recovery lifecycle.

The TV host and captain can see fixed report details, but not the reporter's identity. Other members receive only their own open-report count. A safety detail response also lists public player IDs, names and whether each player currently has a photo; it does not disclose credentials or new private game information. Report submission updates only the reporter and controlling clients, without broadcasting report detail to other players.

## Removal actions

Only the current TV host or captain can resolve a report. The stored target is authoritative; a forged replacement player ID in the resolution request is ignored.

| Action | Implemented result |
|---|---|
| `dismiss` | Marks the report reviewed without changing the game. |
| `remove-photo` | Deletes the reported player's JPEG from the room, removes avatar references from current and historical state, and invalidates current cached sealed copies. Subsequent authenticated reads of that image URL return 404. |
| `clear-game` | Stops clocks and named delayed callbacks, closes Marble Race if open, and rebuilds the room from a small allowlist. Clears the current game, submitted answers, drawing, custom quiz, queue, Game Night results/standings, and game-specific player data. Returns everyone to a family-mode game-picker lobby. Retains roster names, other photos, room credentials and safety report metadata. |
| `remove-player` | Performs the same reset, then excludes the reported player and photo and closes their live connection. Their former credential no longer accesses the room. Other members remain in the new family lobby. |

The UI must warn that `clear-game` and `remove-player` clear scores, the lineup and recap. These actions intentionally discard the whole current session's game history instead of trying to surgically remove one answer from every mode's ballots and score snapshots while a game is running.

Player removal is not a persistent ban: a guest who still knows the room code can attempt to join again with a different nickname. No new identity tracking is introduced.

Removal cannot remotely erase screenshots, already displayed content, browser copies or encrypted recovery copies already held by another device. Recovery copies retain the existing maximum acceptance age of 20 minutes. A current room rejects restoration over its live state; after a restart an older still-valid copy could otherwise restore older content. A stronger durable revocation/tombstone design is a separate decision if required. Do not describe removal as instantaneous irreversible erasure of every historical copy.

## Remaining store gates

1. Confirm an appropriate independent age-verification approach for the distributed product. The new declaration is not that system.
2. Assess automatic filtering and human response for avatars and drawings. Reporting/removal is available, but uploads/drawings can be shown before someone reports them.
3. Review all curated optional adult content and complete Amazon's rating questionnaire honestly.
4. Confirm public operator/contact information, privacy disclosures and support responsibilities.
5. Test the complete safety UI on real Fire TV and phones, including remote focus, cancelled declarations, reports during Marble Race and destructive-action confirmation.

Amazon's public policy does not state a private-party-room exemption from its UGC requirements. This implementation improves the existing product's controls without claiming that the remaining questions are resolved or that submission will be accepted.

## Verification

`test/content-safety.test.js` exercises Unicode/whole-word filtering, false-positive examples, quiz fields, report authorization, fixed metadata, deduplication, action authorization, rate limits and queue bounds.

`test/content-safety-http.test.js` exercises real HTTP boundaries for declared adult access and bypass attempts, private reports, photo-byte and current recovery-copy removal, revoked player sessions, active-drawing reset, old-clock cancellation and safety actions during Marble Race. The active-clock test advances the isolated server by two minutes after reset and verifies the old drawing deadline cannot advance the family lobby.

## Primary sources checked for this release work

- [Amazon Appstore Content Policy](https://developer.amazon.com/docs/policy-center/understanding-content-policy): user-generated-content controls and content restrictions.
- [Policy and Compliance Details](https://developer.amazon.com/docs/app-submission/add-policy-and-compliance-details): ratings, privacy disclosures and content rights.
- [User Data Privacy Policy](https://developer.amazon.com/docs/policy-center/user-data-privacy.html): accurate user-data declarations.

Implementation sources: `content-safety.js`, `server.js`, `room-http.js`, `room-handover.js`, the individual party-game modules, and the focused tests above.
