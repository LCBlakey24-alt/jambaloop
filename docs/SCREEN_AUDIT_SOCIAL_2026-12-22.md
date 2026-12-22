# Screen audit: social games and shared screens (22 December 2026)

Branch `claude/screen-audit-social`. **In branch only: not merged and not deployed.**

Asked for by the owner: go through every screen, look for layout problems, text too small on a TV and things that are
not needed there, and suggest ways to look more premium.

**What this record can and cannot prove.** Everything was checked in desktop Chromium at TV and phone sizes. No real
TV, Fire Stick, remote or phone was used. The audit was cut short by a usage limit, so it is **not** a complete pass
over every screen. The gaps are listed under "Not checked".

Pictures are in [screen-audit-2026-12-22/social](screen-audit-2026-12-22/social/).

## How it was checked

- Ten games were played start to finish with real rooms, long names and the longest prompts where the script can steer
  to them: Punchline Party, Fill the Blank, Fork in the Tracks, Spot the Bluff, Bloodmoon, Same Page, Shade,
  Don't Look!, Sketch Sprint and Floor Time. Rooms had four to six players.
- Each new screen was measured automatically on TVs at 1280×720 and 1920×1080, phones at 320×568, 568×320, 844×390 and
  390×844, and a 1024×768 tablet. The checks cover small text, cut-off or off-screen content, overlaps, short buttons,
  sideways scrolling and visible focus.
- A person-style look by eye covered 24 of the 720p TV screens and 13 small-phone screens, not all of them.
- A new check was added for **faint text**: words with less than 3:1 contrast against a plain colour behind them. It
  says nothing when a picture or gradient is behind the words. It found two of the faults below that the older checks
  had missed.

## Fixed

| Game and screen | Problem | Severity | Evidence | Commit |
| --- | --- | --- | --- | --- |
| Punchline Party, Fill the Blank, Sketch Sprint: Game Night standings on the results (TV) | The leader's name and stars were dark ink on a dark chip, 1.05:1, so the winner's name could not be read | High | [before](screen-audit-2026-12-22/social/standings-leader-before.webp) | `8e8629c` |
| Same three games: round clock (phone and tablet) | Dark red figures on a dark pill, 2.3:1 to 2.9:1 | Medium | Measured; no picture saved | `8e8629c` |
| All games: Game Night standings on the results (TV) | With five names in the row, a short name's chip was squeezed until its stars spilled out | Medium | [before](screen-audit-2026-12-22/social/standings-chip-before.webp), [after](screen-audit-2026-12-22/social/standings-chip-after.webp) | `a266b77` |
| Spot the Bluff: vote (TV) | Each player's initial was sliced in half behind the name strip | Medium | [before](screen-audit-2026-12-22/social/bluff-vote-wall-before.webp), [after](screen-audit-2026-12-22/social/bluff-vote-wall-after.webp) | `a266b77` |
| Spot the Bluff: vote and unmasking (TV) | A long name dropped onto its own line, so one card's reply sat lower than the others. A very long name now ends in "…"; the vote wall below still shows it in full in a four-player room | Low | Same pair | `a266b77` |
| Fork in the Tracks: final results (TV) | Loose, uneven layout; "Change settings" stranded alone; the points list scrolled inside a small box in bigger rooms; equal points shown as #2, #3, #4; "1 points" | High | [before](screen-audit-2026-12-22/social/fork-results-before.webp), [after](screen-audit-2026-12-22/social/fork-results-after.webp) | `990f37c` |
| Floor Time: final verdict (TV) | Standings were a run of small plain text; three buttons stacked one above another; equal scores given different places | Medium | [before](screen-audit-2026-12-22/social/floor-time-results-before.webp), [after](screen-audit-2026-12-22/social/floor-time-results-after.webp) | `fa24841` |
| Same Page: final results | Equal scores shown as #1 and #2 under a "shared victory" heading | Medium | [before](screen-audit-2026-12-22/social/same-page-results-before.webp), [after](screen-audit-2026-12-22/social/same-page-results-after.webp) | `fa24841` |
| Fill the Blank and Punchline Party: votes are in | The round's top answer looked the same as the rest. It is now outlined, including ties | Low | [before](screen-audit-2026-12-22/social/fill-blank-reveal-before.webp), [after](screen-audit-2026-12-22/social/fill-blank-reveal-after.webp) | `93b9171` |
| Bloodmoon: small line above the heading (short phones) | 10px text, under the 11px phone minimum | Low | Measured; no picture saved | `8a5a822` |

### Added when the branch was reviewed: bigger rooms

The audit above never opened a room with more than six players. Doing that showed that many finals quietly left people
out: the TV cannot be scrolled, but the list of players could only be read by scrolling it.

| Game and screen | Problem | Severity | Evidence |
| --- | --- | --- | --- |
| Top Answers, Rare Find, Brain Ladder, Same Page, Sketch Sprint, Punchline Party, Fill the Blank, Floor Time: final results (TV) | With 24 players only 6 to 15 were on the screen. Same Page already hid 6 of 12 | High | Ten players: [before](screen-audit-2026-12-22/social/crowded-top-answers-before.webp), [after](screen-audit-2026-12-22/social/crowded-top-answers-after.webp) |
| Spotlight Wheel: final results (TV) | Its layout for big rooms starts at 13 players; with 10, four were hidden | High | Measured |
| Every quiz: final results at 720p (TV) | Up to twelve players are listed in full, but only ten rows fitted | High | Measured |
| Every quiz: "Full standings" (TV) | Opening it showed four names, beside the same names in the top ten. It now takes the top ten's place and shows everybody | Medium | [after](screen-audit-2026-12-22/social/crowded-full-standings-after.webp) |
| Punchline Party, Fill the Blank, Sketch Sprint: every light button (TV) | White icons on pale buttons, 1.2:1 to 1.7:1. They are now dark, like the words | Medium | [before](screen-audit-2026-12-22/social/open-sketch-results.webp) |
| Brain Ladder, Spotlight Wheel: final results | Equal points shown as 1, 2, 3 under a "shared" heading | Medium | Measured |

`scripts/crowded-finals-browser.mjs` now plays fifteen games to the end with 10 or 12 players and with a full room of
30, at 720p and 1080p. It fails if any player is cut off or missing, if a row is under the TV reading size, if a button
cannot be reached or if an icon cannot be seen. It runs with the hosted browser checks.

### Added the same evening: thirty players, round by round

The finals were checked with big rooms, but the rounds before them were not. Playing them with 30 people showed that the
TV hid most of what people had written, and told a room on a sofa to "scroll to see every choice".

| Game and screen | Problem | Severity | Evidence |
| --- | --- | --- | --- |
| Spot the Bluff: discussion, vote, count and unmasking (TV) | Up to three quarters of the replies were below the screen (833 px hidden at 720p during the vote) | High | [before](screen-audit-2026-12-22/social/pages-bluff-before.webp), [after](screen-audit-2026-12-22/social/pages-bluff-after.webp) |
| Punchline Party and Fill the Blank: vote and results (TV) | The same. In Fill the Blank, "Reveal votes" and "Next round" were off the screen too | High | [before](screen-audit-2026-12-22/social/pages-cards-before.webp), [after](screen-audit-2026-12-22/social/pages-cards-after.webp) |
| Same Page: the matches (TV) | Fifteen matches, or a match of fifteen people, ran off the bottom | Medium | Measured |
| Spot the Bluff: final results (TV) | With 30 players, half the standings and both Replay buttons were off the screen. "Sharpest eye" listed everyone who tied | High | Measured |
| Spot the Bluff and Punchline Party: writing (TV) | Two rows of faces pushed the last button to the edge | Low | Measured |

**How it works now.** When the answers do not all fit, the TV shows a page of whole answers at full reading size, says
"Showing 1–8 of 30 · page 1 of 4", and turns the page by itself after about a second an answer (7 to 14 seconds). A vote
coming in does not turn it, and if the space changes it stays with the answers people were reading. In Spot the Bluff's
results the replies that drew votes come first, and the unmasked bluffer leads. Before the unmasking nothing about the
order hints at who it is. Phones keep the whole list, as before. Rooms whose answers fit on one screen see no change.

In rooms of nine or more, Spot the Bluff's vote shows a count of votes instead of the wall of who has voted, which had
taken the replies' space.

`scripts/tv-answer-pages-browser.mjs` reads every page in all four games with 12 and 30 players at 720p and 1080p. It
fails if an answer is missing, repeated, cut off or too small, or if the next button cannot be reached. It runs with the
hosted browser checks. Spot the Bluff has also joined the crowded finals check.

No rules, scores, timers or content changed. The scores behind the standings are the same; only the place numbers and
layout differ.

**Check script corrected.** The TV home check expected play and voice buttons on every game. Turnbuckle Tussle is
locked as "Coming Soon" and rightly has only "Full details", so the check now expects that for the locked game. Every
other game keeps the full check (`6c4e42a`).

## Also fixed the same evening

- **Quiz finals with a big room (TV).** With twenty or more people the tenth name was cut off at 720p, and three or four
  teams pushed "Full standings" and the question review below the panel. Classic Quiz, Spin the Wheel, Dice Rally, Board
  Race, Team Showdown, Knockout, So Close and Way Off now fit with 30.
- **Team games** put each player's side beside their name. In Board Race the top scorer is often not on the winning team,
  so the list looked wrong. A losing phone names the winner instead of repeating "your team", and a solo racer is not
  called a team.
- **Knockout** counts everyone who is out, not only the ten faces it has room for.
- **Shade** draws the winning square's ring over neighbouring guesses.
- **Bloodmoon and Don't Look!** give a name two lines, so full names fit in small rooms.
- **Don't Look!** labelled some words "Act it out" in the speaking-only round. The label is now "An action".
- **Punchline Party** puts the captain's "Open voting" beside the heading, and "Lock in reply" is on the first view at
  320×568.
- **Sketch Sprint** gives the artist's bonus a line of its own, and **Floor Time** says how many ballots are expected.

## Found but not fixed

These were seen in the pictures. They were left because the audit was cut short, or because the best answer is a
matter of taste.

| Game and screen | Problem | Severity | Why it was left |
| --- | --- | --- | --- |
| Punchline Party, Spot the Bluff, Same Page: results (TV) | The winner is announced twice, in the heading and in the banner beneath. [Picture](screen-audit-2026-12-22/social/open-punchline-results.webp) | Low | Owner's choice; see idea 1 |
| Fork in the Tracks: driver decides (TV, 720p) | One run reported that remote focus landed on a "TV focus" control that was off the screen. A second full run did not | Unknown | Could not be repeated; may be a timing fault in the check |

## Not checked

- **After Hours versions**, including whether the 18+ label is on every screen during play.
- **Rooms of 12 or more, before the final results**, in Spotlight Wheel, Brain Ladder, Top Answers, Rare Find, Floor Time
  and Bloodmoon. Spot the Bluff, Punchline Party, Fill the Blank, Same Page and Fork in the Tracks have now been played
  through with 30, and so have the quizzes. Bloodmoon's final is not checked at that size.
- **Rematch, switching games, a player joining late and refreshing mid-game.**
- **How-to and guide screens**, captions and the written fallback when a film cannot play.
- **Game Night playlist editor, recap, crown and score breaks.** Only the standings strip on results was seen.
- **Phone home, joining and reconnecting.**
- **A full walk with the remote.** Only the home screen and the first focused control on each game screen were tested.
- **Opening title cards and moving transitions**, which need motion switched on.
- **1080p by eye**, apart from the thirty-player pages above. Those screens were measured, not looked at.

The TV home, game shelf, game details, quiz topics and three kinds of lobby passed the reading-size check at both TV
sizes, but were not reviewed by eye.

## Ideas to make it look more premium

**None of these is built. Each needs the owner's say.**

1. **One proper winner moment.** Name the winner once, large, with the cup beside it, instead of a heading and a banner
   that repeat each other. Keep each game's own look.
   [Punchline Party now](screen-audit-2026-12-22/social/open-punchline-results.webp).
2. **Fill the empty bottom half on small-room reveals.** With four players, Fill the Blank, Punchline Party, Spot the
   Bluff and Same Page leave a large empty area. Bigger answer cards would use it and read better from the sofa.
   [Fill the Blank now](screen-audit-2026-12-22/social/fill-blank-reveal-after.webp).
3. **A slimmer timer bar.** When a timer is on, a long, mostly empty dark strip runs across the top of the TV in every
   game. A small clock in the corner, in the game's own colours, would feel less like a web page.
4. **Quieter host buttons during play.** Buttons such as "Open voting" are as bold as the content. They could sit back
   until the remote is touched.
5. **Room for full names.** Two-line names or smaller lettering on Bloodmoon's houses and the Don't Look! cards.
6. **A calmer Game Night strip on results.** It competes with the winner. It could appear a few seconds later, or shrink
   to the standings alone until someone picks up the remote.

Ideas 1, 2 and 3 would make the most visible difference.
