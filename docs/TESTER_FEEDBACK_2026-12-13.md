# Report a problem for invited testers (13 December 2026)

**Status: in branch `claude/tester-feedback`, based on `main` 21abd26. Committed locally only: not pushed, reviewed, merged or deployed. Checked with automated tests and a local Chromium browser script; not tried on a physical phone, TV or Fire Stick.** This answers P0 item 4 of the [handoff audit](JAMBALOOP_HANDOFF_AUDIT_2026-12-11.md) ("Put feedback in reach") and the short-feedback part of P1 item 20.

The owner approved one route: reports go to the game server's own log. No paid service, no email, no database.

## What testers see

A short **Report a problem** form in a pop-up. It asks only:

1. **Which game?** Every released game, Marble Race, **Home / joining** and **Other**. In a room it starts on the room's game (Home / joining while the party is still gathering).
2. **Which device?** Phone, Tablet, TV or Fire Stick, Laptop or computer, Other. It starts on a guess from the browser and can be changed.
3. **What did you do?** Up to 500 characters.
4. **What happened?** Up to 500 characters.
5. **Would you play it again?** Yes / Maybe / No. Optional.

The form says, at the top, **"Please don't include names, contact details or room codes."** and that pictures and screenshots aren't wanted. It never asks for a name, contact details, a room code, a player key, hidden answers or a picture.

After sending it says **"Thank you. Your report has been sent."** with **Close** and **Report something else**. If sending fails (offline, server restarting, too many reports), it says so and keeps every answer in the form; closing and reopening the form also keeps them until a report is sent.

### Where to find it

| Screen | Where |
|---|---|
| Phone home | **Report a problem** under How to play and See the games. On a short phone that is showing Resume, and in phone landscape, the home has no spare line (it must stay one screen), so the link is under How to play there. |
| Phone or TV in a room | The bar's **Report** (phones) / **Safety** (captain) / **Room safety** (TV) button opens room safety, which now starts with "Something not working, like a frozen screen or a game that won't start? **Report a problem**". The form opens with the room's game chosen and the safety panel closes behind it. The phone keeps one current action: nothing new sits on the game screens themselves. |
| TV and laptop home | **How to play** → **Report a problem**, beside Help and support at the foot of the guide. (The page footer is hidden on every screen, and a link in the header bar moved Host a party out of the remote's reach, so neither is used.) |
| Help page (`/support`) | **Report a problem** in the top buttons and in Contact and feedback. Invited testers are pointed to it first; the organiser through the invitation stays as the fallback. |

On the TV the form fits 1280×720 without scrolling: the choices sit beside the two text boxes. The remote's arrows move only between the form's controls (the existing `tv-remote.js` rule for an open dialog); left and right on a choice change it, like any form. On phones it fits 320 px wide, scrolls inside its panel in landscape, and every control is at least 44 px tall. It opens on the first question, not a text box, so a phone keyboard doesn't cover the privacy line.

## Where reports go and how to read them

`POST /api/feedback` writes **one line** to the server log and nothing else:

```
[tester-feedback] {"at":"2026-12-13T20:15:00.000Z","game":"bank","device":"phone","didWhat":"Pressed Higher.","whatHappened":"The card did not turn. Room [removed]","playAgain":"maybe","build":"21abd26c0ffe","browser":"Android phone · Chrome"}
```

`build` is the same build id the server sends as `X-Jambaloop-Build` (Render's commit, first 12 characters). `browser` is a family name from a fixed list ("Fire TV · Silk", "iPhone · Safari", "Jambaloop TV app · Chrome"); no part of the browser's own text is copied.

**To read them:** Render dashboard → the `jambaloop-family-test` service → **Logs** → search `[tester-feedback]`. Each line is JSON after the prefix, so it pastes into a spreadsheet or a JSON tool.

**Copy them out after each test night.** Render keeps logs only for a limited time (it depends on the plan; the free plan's window is short), and a redeploy doesn't keep them either. Nothing else stores the reports.

## Privacy rules (enforced on the server, tested)

- **JSON only, known fields only.** Anything other than the five answers is dropped and never logged. Non-JSON is refused (400). Bodies over 4 KB are refused (413) by their own small parser; the 128 KB game parser is skipped for this address.
- **Fixed choices are whitelisted** (game, device, play again) from one shared list, `public/feedback-options.js`, so the form and the server can't disagree.
- **Text is cleaned:** normalised (NFKC, so full-width digits become ordinary ones), control and invisible characters removed (including bidirectional overrides and zero-width characters), kept on one line, trimmed and cut to 500 characters.
- **Scrubbing:** anything that looks like an email address, a phone number, a social handle (`@name`), a room code (six digits, with or without spaces or dashes) or a long connection key becomes `[removed]`. Ordinary small numbers ("level 5", "10:30pm", "1,250 points") are kept. Scrubbing can't recognise a name or a hidden answer typed as plain words; the form asks people not to.
- **Never logged:** the IP address, the full browser string, cookies, room or player keys.
- **Rate limit:** 5 reports per sender per 10 minutes when `TRUST_PROXY` is set; otherwise one shared budget of 30 per 10 minutes (429 with Retry-After and a plain message). The sender is held only as a salted hash in memory, for the window. At most 2,000 senders are remembered at once, so the counter can't grow without limit; when it is full of current senders, new ones wait.
- **Service worker:** `public/sw.js` only handles page loads (GET navigations) and its offline logo, so the POST always goes straight to the network and is never cached. The offline store's contents didn't change, so its cache version wasn't bumped. The form's script and stylesheet load only when it is first opened (`view-loader.js` feature `tester-feedback`).
- The [privacy page](../public/privacy.html) now describes problem reports.

### One setting to know about

Express only sees the real sender address if `TRUST_PROXY` is set (see [deployment notes](DEPLOYMENT_AND_TESTING.md)). It isn't set on the Render service today, so every tester may look like the same sender. For that reason the default without `TRUST_PROXY` is one shared budget of **30 reports per 10 minutes** for the whole service, which is ample for a family test night and still stops the log being flooded. Setting `TRUST_PROXY` correctly for Render's proxy hop switches to 5 per sender; **`FEEDBACK_PER_10_MINUTES`** (a positive whole number) overrides either. Neither setting was changed on Render.

## Files

- `tester-feedback.js`: checks, scrubbing, the log line, the browser family and the route handler.
- `public/feedback-options.js`: the shared choices.
- `public/tester-feedback.js`, `public/tester-feedback.css`: the form.
- `server.js`: the route and its 4 KB parser; `FEEDBACK_PER_10_MINUTES`.
- `room-http.js`: the request counter now reports its size (for the bound test).
- Entry points: `public/phone-home.js` (+ `public/player-experience.css`), `public/room-safety.js` (+ `.css`), `public/site-guide.js`, `public/app.js` (the `report-problem` action), `public/support.html`, `public/service-pages.js`, `public/view-loader.js`.
- Tests: `test/tester-feedback.test.js` (14 tests), `scripts/tester-feedback-browser.mjs`, added to the Controllers group of the multiplayer browser CI job.

## Verification

- `npm test` (run without the inherited `NODE_OPTIONS`): baseline on `main` 21abd26, 1,760 tests passed; on this branch, 1,774 passed (the 14 new ones included), 0 failed.
- `scripts/tester-feedback-browser.mjs` against a local server: phone 320×568 (home link, empty-answer message, offline send keeps the text, reopen keeps the draft, thanks message, focus back to the link), phone 568×320 and 844×390 (How to play route, fits sideways), a phone in a room (room's game filled in, focus back to Report), a Fire TV user agent at 1280×720 (How to play route, no scrolling, arrows stay in the form, typing isn't intercepted, Enter sends) and the Help page on a laptop. Four reports are sent, inside the limit for one address.
- Re-run against the same local server: phone home, TV home remote, Fire TV, site guide, service pages, room safety, phone shell, short phone, launcher and carousel suites.

Not done: a physical phone, TV or Fire Stick; a real Render deploy; reading a report back from Render's log viewer.
