# Playtest controls and presentation update

29 November 2026. This is the follow-up to the [More or Less, Marble hosting and transition update](GAME_ACCESSIBILITY_UPDATE_2026-11-29.md). Code review, merge and live deployment are separate states; verify the actual live commit before asking players to retest.

## Play at the group's pace

New **So Close and Way Off quick starts use Easy questions and no timer**. Previously So Close supported zero seconds in the engine but quick start selected twenty seconds. The setting now starts where a relaxed family game needs it, and the form makes Off/On explicit.

| Game or stage | Controls |
|---|---|
| Ordinary quiz and estimate questions | Off, or 15/20/30/45/60/90/120 seconds per question. |
| Writing, answer, prediction and voting stages | Separate Off/On controls for the stages that exist in each game; supported durations from 15 to 180 seconds. |
| Catch Up, Don't Look!, Floor Time, Sketch Sprint and Bloodmoon | Their actual leg, turn, speech, drawing or role/night/day/vote clocks can be turned off or given a duration. Existing timed defaults are retained. |
| Hot Potato | Its normal countdown and an explicit untimed practice option. Practice has manual ending, no caught-player penalty and no winner, rank or Game Night stars. |
| Quiz Race / Symbol Dash | Independent answer-clock setting. Off keeps racing physics moving and waits for the answer or Pass; correctness has a flat boost rather than a speed-of-answer bonus. |
| Naturally untimed choices | Bank and Grid Gambit remain untimed. Rare Find's answer review and Fork's driver decision remain deliberate manual decisions. Marble keeps its own continuous race lifecycle. |

The TV phase clock uses a dark, readable strip with clear text and scalable space beside the After Hours badge, including at 1080p. The numeric countdown keeps its existing urgency treatment. Bloodmoon keeps its clock, Off label and authorized Pause control inside its native header so the village and host action retain their TV space.

The shared phase registry covers Punchline Party, Fill the Blank, Same Page, Spot the Bluff, Fork team card choices, Top Answers, Rare Find writing, More or Less, Spotlight advice/answer, Brain Ladder puzzles and Shade clues. Optional clocks default off, so an old hidden twenty-second form value does not unexpectedly time these games.

The server owns deadlines. A zero deadline does not arm a clock. Pause/resume preserves remaining time, including a sealed-room restart; phase versions protect repeated legs and turns from delayed controls. The captain remains the room's remote, with the existing TV-only exceptions for Rare answer review, Fork team-card closure and Floor Time. Existing missed-answer, abstention and phase-ending rules apply when an optional timer expires.

## Question difficulty means the chosen levels

| Setting | Question levels |
|---|---|
| Easy | 1–2 |
| Medium | 3–4 |
| Hard | 5–6 |
| Mixed | 1–6 |

The strict bands cover Classic Quiz, Dice Rally, Spin the Wheel, shared/private Team Showdown, So Close, Way Off, Hot Potato, Catch Up, Spotlight Wheel and Rare Find. Existing More or Less and Quiz Race tier controls remain available. The old Family/Challenge curated collections are separately labelled **Question mix**, because their authored membership is not identical to a strict grade band.

Selection filters the band before history/freshness and replenishment. An exhausted Easy pool can repeat Easy content; it cannot silently draw Hard content. Counts-only availability metadata lets the form disable an empty option and offer a shorter valid round when a topic has only a small pool. The same validation happens on the server.

Rare Find retains its selected answer reference: its UK research panel has no Hard prompts, so that option is unavailable for that source. Choosing room rarity enables that source's available Hard prompts explicitly. Custom quizzes remain ungraded. Sketch Sprint's authored drawing categories are displayed as Easy/Medium/Hard, without claiming numerical trivia levels. Board Race, Knockout, Grid Gambit and Brain Ladder retain their progression or per-square level mechanics.

## So Close and Way Off results

The TV result instrument now has numeric major marks, minor divisions and units. A linear scale fits every locked numerical guess, including values outside the old authored range. It expands again when the server releases an actual answer outside the guesses' domain. Equal guesses keep the same honest numerical position; labels use separate lanes and linking lines rather than inventing different values.

New reveals use one player per beat: a needle travels and settles, with about 1.2 seconds per player for groups up to twelve. The current player and exact number are prominent. Larger groups accelerate individually with a bounded total duration; Skip remains available. Final results retain each exact answer even where a very large outlier necessarily compresses nearby values on a linear axis.

Clicks are quiet, rate-limited and use the TV's existing sound opt-in. Phones remain quiet. Reconnects and clock jumps do not replay a burst of old clicks. Reduced motion uses static permitted stages and keeps the normal server answer/result gates. Existing kept rooms retain their original reveal version/timing.

The static reduced-motion layout omits the large decorative question mark and reserves a readable line for guesses. A deterministic real-room regression uses the long Mona Lisa question and checks that the full question and all three submitted guesses fit without overlap or clipping.

The shared server projection holds the actual answer, source, authored bounds, scores, result order and Way Off survival outcomes until their permitted stages. The ruler cannot infer its answer scale from a value that the server has not released.

## Guide films with a black picture

The existing MP4s decode correctly locally. A reported Fire OS/WebView issue has similar symptoms, but the cause on the owner's device is not confirmed. The update removes the persistent dialog transform around videos and adds **Picture not showing?** / **Try video again** controls.

Sustained blank-picture detection can select an illustrated guide automatically. Both presentations share the exact media clock, narration and captions. The stills come from the original films, load only when needed and do not add a second soundtrack. See [guide-picture recovery](GUIDE_PICTURE_RECOVERY_2026-11-29.md) for diagnostic evidence, source assets, safeguards and physical-device limits.

## Phone joining and opening identity

After a QR join, the phone lobby offers optional home-screen installation. Android uses the browser's native offer when available or menu instructions; iPhone instructions explain Safari's Share → Add to Home Screen flow. Installation is not required for joining or playing, and live games still require internet. Open instructions survive normal lobby updates. An expired browser offer returns to instructions without losing the room.

Touch controls use `touch-action: manipulation`, allowing panning and pinch zoom while suppressing double-tap zoom. Editable fields have a sixteen-pixel minimum baseline, while larger number controls retain their existing sizing. The dedicated number ruler keeps its own drag handling. The viewport does not disable accessibility zoom.

A fresh home visit has a short original **Rookie Quest presents Jambaloop** publisher ident using the existing full logo. It lasts about 2.25 seconds, supports immediate remote/touch Skip, and is static and shorter with reduced motion. It is session-scoped; QR invitations, saved rooms and the deliberate device-check flow bypass it. The ident has no autoplay audio or video dependency.

Keyboard browsing stays inside an open modal, so arrows cannot move the game shelf behind the ident. Normal home controls become available immediately when it closes.

## Official Fire TV release

[Fire TV Appstore preparation](FIRE_TV_APPSTORE_PREPARATION_2026-11-29.md) contains the actual package/build state, signing gap, original wide artwork, a draft store listing and a physical acceptance pass. The existing Downloader APK remains version 1.1/code 2; changing the web game does not replace its embedded launcher artwork. Source version 1.3/code 4 contains the newer launcher/recovery work but still requires a tested, correctly signed distribution build.

No Appstore listing has been submitted by this update. Store publication does not by itself repair a browser renderer or improve game performance.

## Verification and release state

The complete Node 22 aggregate suite passed **800 tests, zero failures or skips** before the final focused Bloodmoon clock regression was added; the PR records the final-head CI count. Integration caught an old test that rejected newly supported Potato durations and a stylesheet-order mismatch; both were corrected without weakening the existing TV/phone cascade checks.

Focused checks cover strict pools and availability, timers/expiry/pause/recovery, practice scoring, real TV/phone setup and play, result geometry/motion/privacy, guide recovery and join/install/intro behavior. The new controls, ruler, film recovery and entry browser harnesses all passed locally. Existing So Close, game-guide, representative film-library and Marble-guide browser checks also passed. GitHub runs the complete standard-Chrome browser matrix as a separate release gate; record its final result with the PR before merge.

The integration matrix also exercises the real startup sequence before sending raw home-screen keys or filling a normal room-code join. It checks the revised Potato timer labels and holds actual CSS motion at its midpoint to verify reduced-motion cancellation without depending on a busy runner delivering animation events within 260 milliseconds.

Browser checks use actual local rooms and actions, including 320/390-pixel phone layouts and 720p/1080p TV results. Simulated failures demonstrate video recovery but do not establish physical Fire OS compatibility. Actual Fire Stick guide playback, native APK installation/update and real iPhone installation still need hardware acceptance.

Implementation entry points: `public/play-controls.js`, `public/play-controls-form.js`, `settings-options.js`, `public/so-close-scale.js`, `public/so-close-ruler.js`, `public/film-picture.js`, `public/install-app.js`, `public/brand-intro.js` and the matching server projection/clock changes.
