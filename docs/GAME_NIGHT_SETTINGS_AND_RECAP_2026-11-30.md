# Game Night settings and recap — 30 November 2026

This release continues the Game Night work recorded in [Replayability and show polish](REPLAYABILITY_AND_SHOW_POLISH_2026-11-29.md). A playlist now retains each game's choices, and everyone in the room can open a factual recap. It uses the existing room and guest identities; it introduces no accounts or lifetime statistics.

## Using the playlist

Open **Build a playlist** or **Edit playlist**. Add a game or a preset, then choose **Settings** beside an entry. The existing setup form edits that entry's question source, difficulty, number of rounds, timers, team choices and supported game rules. **Keep these game settings** returns to the draft. **Save playlist** saves the complete lineup.

Two copies of the same game can have different settings. Reordering preserves the settings and any saved quiz belonging to that entry. **Add current game with these settings** copies the current configuration and retains its custom quiz privately. Changing the current lobby while that copy is being prepared requires reopening the draft so the displayed quiz cannot silently become a different quiz.

The chosen team style and team count determine capacity and minimum-player guidance. Next-game loading validates the saved choices again before it changes the queue, adds waiting players or resets the current game. A failed or stale request leaves the current game and lineup intact. Existing string-only playlists and sealed rooms remain readable.

## Pace for queued games

The pace preference is an explicit override applied when a queued game loads. Each entry's original timers remain saved.

| Choice | Effect |
| --- | --- |
| Use each game's timers | Uses the entry's saved timer choices. |
| No rush | Turns off ordinary answer timers, Quiz Race answer timers and optional phase timers. |
| Brisk | Uses 15-second quiz answers, 60-second writing and 30-second optional stages. Quiz Race uses 12-second answers, or 4 seconds for Symbol Dash. |

Chosen turn clocks stay as set. Bank and Grid Gambit remain untimed. Hot Potato's catch timer is unchanged, because changing it to zero would turn a scored game into practice. The queue editor explains these exceptions.

Eligible games can explicitly use Family or After Hours prompts, or follow the existing Game Night setting. Explicit Family stays Family even when the night setting is on. Following the night setting is resolved at launch, and After Hours remains an adults-only opt-in.

## Reading the recap

**View recap** is available on the TV and finished phones, including an ordinary player's phone when the queue is empty. Waiting players can also view the room's existing recap. Opening it does not advance play or award points.

- Every participant is listed, including zero-star players, waiting members and people whose connection has gone away. Someone without a scored placing is marked honestly.
- Overall places use the existing order: stars first, then wins. Equal stars and wins share a place; alphabetical ordering within a tie does not invent a tie-break.
- Each completed game records the public outcome and the participants' Game Night awards. Team victories, team ties, individual ties and faction victories have distinct wording.
- One-group Don't Look says **Played together** while keeping its established star awards.
- Untimed Hot Potato appears as **Practice · no stars awarded**. It does not add scored games, wins or podiums.
- Individual game snapshots retain their recorded names and awards after later games reset their raw scores.
- The latest 24 completed games have detailed history. Accumulated awards and the participant list remain available beyond that window. The recap labels the retained window.
- Older rooms with winner-only results keep those results. Missing historical details are not invented, and a count that cannot establish the full evening is labeled as a minimum.

The recap is a native dialog with a bounded scroll area. It keeps the TV page within the viewport, displays one column on small phones and returns focus when closed. It adds no new animation.

## Privacy, recovery and large rooms

Queued custom quiz questions and answer keys stay in private room data. Public playlist entries use an explicit configuration allowlist and expose only the saved quiz's title. Completed snapshots contain public names, protected avatar references, placings and Game Night awards; they exclude hidden roles, private hands, answers, ballots and room credentials.

The full recap is fetched through an authenticated room endpoint when someone opens it. Live updates retain a compact summary, with at most 12 winner IDs per result and an explicit total/truncation flag. The complete recap includes every recorded winner. A revision cache shares the public summary across clients without recalculating it for each phone. This avoids sending a large room's full per-game history on every answer or stage update.

Queue choices, private quiz snapshots, pace, completed outcomes and accumulated stars are plain data in the existing sealed room handover. Repeated finish publications and restored finished games do not award stars twice.

## Additional fixes from release verification

Short-phone multiple-choice rows now grow with their own answer text instead of making every row as tall as the longest choice. Full words and at least 44px answer targets remain visible. Small team-question screens also leave room for a naturally wrapped team caption and the captain's control. The browser regression includes the long JUICE agency choices, both phone display modes, both player roles and an explicitly two-line team caption.

So Close and Way Off now recheck the wall-clock deadline before publishing a staged reveal. An early timer callback rearms instead of sending the previous stage and leaving the screen waiting for an update that never arrives. Cancellation and restored-room scheduling retain their identity guards. Reveal durations and the separate guesses, answer and results privacy gates are unchanged. Deterministic early-callback tests and the original live browser reveal flow verify this correction.

## Verification and remaining device checks

The regression suite covers all 28 released games through current-game capture and validation, legacy playlist loading, duplicate configured entries, permissions, stale controls, custom quiz privacy, After Hours inheritance, actual configured capacity and sealed recovery. Recap tests cover the established game awards, shared places, practice and cooperative outcomes, old rooms, all participants and a 300-player / 24-game payload fixture.

The browser checks exercise real TV and phone controls, saved settings used at launch, all-participant recaps, empty-queue ordinary phones, keyboard focus, reconnects and restoration. Full release evidence belongs to the pull request and exact deployed commit; a local check alone is not a production deployment.

Physical Fire TV performance and remote behavior still need a device playtest. No native APK is changed by this web feature.

## Following work

The next recorded gameplay batches remain Marble Race coverage and replay, followed by Brain Ladder private practice. The owner's new infinity-loop startup idea is a separate future presentation item: [Jambaloop startup ident brief](JAMBALOOP_STARTUP_IDENT_BRIEF_2026-11-30.md).
