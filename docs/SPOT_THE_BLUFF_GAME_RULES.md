# Spot the Bluff — complete multi-round game rules

**Jambaloop / Rookie Quest Games**  
**Status:** Originally a draft PR; the game is released. Rules below updated 6 December 2026 (branch `work/potato-bluff`, not merged or deployed).

## Objective

Spot the Bluff is an original room-based game for **at least three players**, with **3, 5 or 7 rounds**.

Each round, exactly one active player is selected to bluff. All other players secretly see the same light-hearted prompt. Everyone writes one short response from their own phone. The bluffer sees no prompt and must invent something that sounds plausible.

The TV does not reveal the secret prompt during writing. When writing closes, the prompt and submitted responses are shown and all players vote for another player's response. No player can vote for themselves. Responses from absent players who did not submit a reply are not eligible for votes.

## Rounds and scoring

- **Writing:** players privately submit one response of up to 100 characters; the TV only shows how many have replied.
- **Discussion (optional):** with the host's discussion setting on, the replies go on the TV for table talk before the vote, with an optional discussion timer. Nobody's screen shows the prompt during it.
- **Voting:** the submitted responses are shown. The prompt stays on the other writers' phones only: the TV and the bluffer see it at the unmasking (owner report, 30 November 2026). Everyone votes privately for a different person.
- **Reveal:** the vote count is shown first, then (after five seconds, timed by the server) the bluffer's identity, correct voter count and earned points. The bluffer is **caught** if their response receives a strictly larger number of counted votes than any other response.
- **The bluffer's own vote (6 December 2026):** the bluffer votes too, so the room cannot tell who has not voted, but that ballot is cover and is **not counted** in the totals, the verdict or the most-suspected marker.
- **Correct identification:** each player who voted for the bluffer receives **100 points**, even if the bluffer ultimately escapes due to a tie.
- **Fooling players:** the bluffer receives **50 points** for each other player who voted for someone else, up to **150** (owner, 1 December 2026).
- **Escape:** if at least one player other than the bluffer voted, the bluffer submitted a reply and the bluffer is not caught, the bluffer receives **100 points**.
- **No fabricated votes or extra bonuses.** Scores persist between rounds. The highest total at the end wins, with shared first place for ties.

A tie for the highest counted vote total lets the bluffer escape. If nobody but the bluffer votes, or the bluffer never submits an answer, no escape bonus is awarded. All points are worked out when the vote closes and added once, at the unmasking.

Replies are tidied the same way for everyone before they are shown (6 December 2026): NFKC, invisible characters removed, spaces collapsed, the first letter raised and one closing full stop dropped. A line break typed with a phone's Enter key becomes a space. See `docs/POTATO_AND_BLUFF_PACING_2026-12-06.md`.

## Fairness and connection recovery

Bluff duties cycle through a shuffled queue of connected participants before the same person can bluff a second time (assuming that the active roster remains the same). When a new round begins, a disconnected person cannot be chosen as the bluffer. If fewer than three players are connected at the transition to the next round, the match finishes with the scores already earned.

Players who join partway through are held in the waiting room until the next game lobby, matching Jambaloop's general room behaviour. The existing 18-second reconnection grace still applies.

The server rejects stale submissions from old rounds and votes for oneself, non-participants or people who never submitted a response. The bluffer's role and the underlying prompt remain private until the intended phases.

## Content and presentation

570 original family-friendly prompts (6 December 2026) plus a separate After Hours edition, with per-room history so a pack plays through before any repeat. A dedicated teal-and-gold TV layout separates writing, voting, reveal and final results, while phones have larger text and voting controls. No existing television-show branding, copyrighted graphics or audio are required.

## Quality requirements

- End-to-end 3/5/7-round configuration, scoring and replay validation.
- Tests for all players' secret prompts, role rotation, correct and incorrect guesses, tie handling, stale submissions and final standings.
- Browser verification for TV at **1280×720** and **1920×1080**, and player phone at **390×844**.
- The game should be considered for merging only after cumulative tests pass and someone has reviewed the draft PR. No production deployment is implied by a merge.
