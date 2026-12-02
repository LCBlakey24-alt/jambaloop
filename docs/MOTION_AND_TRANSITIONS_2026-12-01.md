# Motion and transitions: audit and build record

**Dated 1 December 2026 (owner direction); work finished 2 December 2026.**
**Status: built and tested on branch `work/transitions`. Not merged, not deployed, not yet seen on a real TV.**

Owner direction, in their words: "the use of animations and intro-screen slideshows and transitions between stuff — every question, every bit of the site and games could have an interesting transition."

This record covers what motion existed, what was missing, what was built, the rules the motion keeps and how each rule is tested, and what still needs a person in front of a real TV.

## 1. In short

- Before this work almost every screen change already had an entrance, but it was the **same** one everywhere: a six-pixel settle, identical for all 30 games and for a question, a reveal and a results screen alike. The only game-specific moments were the 1.6 second title card and the quiz games' answer staging.
- Now each game has its **own transition signature**: a wipe shape drawn in that game's palette, and its own direction for new content to settle on the TV. Each kind of moment (prompt, reveal, scores, results) also arrives differently.
- A game now opens with a short **intro**: its name, the aim in one line, what to do on your phone.
- A small **round card** marks each new round or question.
- One defect was found and fixed: in the party lobby **every face popped again whenever anyone joined** (measured: 4 pops for 1 join). A face now pops once, when that player joins.
- Phones get the calm half only: no wipe, no intro, no round card.

## 2. The motion system this builds on

Nothing here is a second system. The new code extends these existing modules.

| Module | What it already did | What was added |
|---|---|---|
| `public/screen-transitions.js` + `.css` | Marks incoming content when the room's screen identity changes. Never keeps old DOM, never touches focus, drafts or canvases. | Kinds of moment, the per-game settle on the TV, staged choices. |
| `public/show-sting.js` + `.css` | 1.6s title card at kick-off; "final round" band. TV only. | The three-step intro, skip, and stepping aside when the game moves on. |
| `public/phase-motion.js` + `.css` (new) | | Signature table, phase wipe, round card, lobby arrivals. |
| `public/show-moments.js` | Quiz lock-in stamps, drum-roll reveal, timer tension. | Unchanged. |
| `public/score-break.js`, `ceremony.js`, `motion.js` | Leaderboard staging, podium frames, count-up, confetti. | Unchanged. |
| `public/welcome-show.js`, `brand-intro.js`, `guide-show.js` | Welcome, publisher ident, lobby game guide. | Unchanged. |
| Per-game CSS (`.phase-enter` rules) | Answer deals, card flips, podium rise and similar. | Unchanged. |

## 3. Audit

### How it was measured

A script opened a TV (1280×720) and a phone (390×844) in a real room for each of the 30 games, started the game and pressed the host's "next" up to nine times. On every phase change it recorded each CSS animation that started and each overlay added. After every phase change it connected and disconnected a spare seat, and recorded anything that animated because of that presence update alone. It was run against live `main` (`a755032`) and against this branch. The host's "next" cannot drive every phase: where a player must act (Bank, the two card tables, Grid Gambit, the wheel and dice rolls) the audit stops at the first phase.

### Site and lobby

| Screen change | Before | After |
|---|---|---|
| First visit to the home screen | Publisher ident, skippable, once per session. | Unchanged. |
| Home tabs, pages, game preview, topics | Short "navigation" settle. Typing in topic search does not replay it. | Unchanged. |
| Dialogs (settings, join, room safety) | 0.2s rise. | Unchanged. |
| Home → lobby (host), join → lobby (phone) | Lobby panel entrance. | Unchanged. |
| Lobby: switching game | Card slides in from the side the switcher moved. | Unchanged. |
| Lobby: a player joins (party lobby wall) | **Defect.** Every face popped again on each join: 4 pops for one join with three already in the room, and all three popped when the TV first opened. | Only the new face pops, once. A redraw inside the 450ms continues the same pop. Phones: a fade, no bounce. |
| Lobby: presence update | No replay. | No replay (tested). |
| Lobby: welcome show, game guide film | Server-synced, skippable. | Unchanged. |
| Lobby → game start (TV) | 1.6s title card in the game's identity. | Intro: name, aim, phone (section 5). |
| Lobby → game start (phone) | Shared settle. | Calm settle; choices follow the prompt in. |
| Any phase → next phase (TV) | The same 6px settle for every game and every kind of phase. | Game's own wipe, game's own settle, and a different arrival per kind of moment. |
| New round or question (TV) | Nothing beyond the settle. "Final round" band before the last one. | Round card pill ("Question 3 of 10"). Final band unchanged. |
| Reveal | Quiz games: drum-roll, wrong answers drop, right answer flares. So Close and Way Off: server-staged reveal. Punchline: server reveal state. Others: shared settle. | Those are unchanged. All reveals now arrive with a pop, and the wipe plays in the game's second colour. |
| Leaderboard checkpoint | Own staged timeline with gains and overtakes; caption. | Unchanged, plus a "scores" rise and the wipe run backwards. |
| Final results | Ceremony frames, podium rise, count-up, confetti. | Unchanged, plus a "results" arrival and the wipe run backwards. |
| Results → next game (Game Night) | Lobby entrance. | Unchanged. No wipe into a lobby. |
| Pause and resume | Settle on the pause card. | Unchanged. No wipe. |
| Refresh, reconnect, restored room | First paint settles once. | Same. No intro, wipe or round card (tested). |
| Quiz Race on the TV | Live 3D canvas; no entrance by design. | Unchanged: the canvas is never transformed. The wipe passes over it. |

### Per game

"Before" is the same for every game, which is the finding. "After" is what the audit measured on this branch.

| Game | Phases the audit drove | Before, TV | After, TV (measured) | Replays on a presence update, after |
|---|---|---|---|---|
| Classic Quiz | question → reveal | title card at the start; the quiz games’ shared answer deal and staged reveal | question: intro (cards); reveal: bars wipe, reveal; question: bars wipe, prompt + round card; question: final band | none |
| Spin the Wheel | ready (then a player must act) | title card at the start; the shared 6px settle on 1 of 3 changes | ready: intro (cards); ready: entrance only | none |
| Board Race | ready (then a player must act) | title card at the start; the quiz games’ shared answer deal and staged reveal | ready: intro (cards); ready: entrance only | none |
| Dice Rally | ready (then a player must act) | title card at the start; the quiz games’ shared answer deal and staged reveal | ready: intro (cards); ready: entrance only | none |
| Knockout | question → reveal | title card at the start; the quiz games’ shared answer deal and staged reveal | question: intro (cards); reveal: slam wipe, reveal; question: slam wipe, prompt | none |
| Punchline Party | party-write → party-reveal → finished | title card at the start; the shared 6px settle on every change | party-write: intro (cards); party-reveal: burst wipe, reveal; party-write: burst wipe, prompt + round card; party-write: final band; finished: burst wipe, results | none |
| Fill the Blank | party-write → party-reveal → finished | title card at the start; the shared 6px settle on every change | party-write: intro (cards); party-reveal: fan wipe, reveal; party-write: fan wipe, prompt + round card; party-write: final band; finished: fan wipe, results | none |
| Fork in the Tracks | party-build → party-placed → party-judge | title card at the start; the shared 6px settle on 7 of 9 changes | party-build: intro (cards); party-placed: rails wipe, reveal; party-build: rails wipe, prompt; party-judge: rails wipe, prompt; party-judge: entrance only | none |
| Spot the Bluff | party-write → party-reveal | title card at the start; the shared 6px settle on 6 of 9 changes | party-write: intro (cards); party-reveal: file wipe, reveal; party-reveal: entrance only | none |
| Bloodmoon | blood-roles → blood-night → blood-dawn → blood-day → blood-vote → blood-verdict | title card at the start; the shared 6px settle on every change | blood-roles: intro (strip); blood-night: eclipse wipe, prompt; blood-dawn: eclipse wipe, reveal; blood-day: eclipse wipe, prompt; blood-vote: eclipse wipe, prompt; blood-verdict: eclipse wipe, reveal | none |
| Hot Potato | party-potato (then a player must act) | title card at the start; the shared 6px settle on 1 of 3 changes | party-potato: intro (strip); party-potato: entrance only | none |
| Quiz Race | race-countdown → race | title card at the start; the quiz games’ shared answer deal and staged reveal | race-countdown: intro (strip); race: streaks wipe, prompt; race: entrance only | none |
| Team Showdown | question → reveal | title card at the start; the quiz games’ shared answer deal and staged reveal | question: intro (cards); reveal: clash wipe, reveal; question: clash wipe, prompt + round card; question: final band | none |
| Same Page | party-write → party-reveal → finished | title card at the start; the shared 6px settle on every change | party-write: intro (cards); party-reveal: ripple wipe, reveal; party-write: ripple wipe, prompt + round card; party-write: final band; finished: ripple wipe, results | none |
| Spotlight Wheel | spotlight-ready → spotlight-expert → spotlight-answer → spotlight-reveal | title card at the start; the shared 6px settle on every change | spotlight-ready: intro (cards); spotlight-expert: iris wipe, prompt; spotlight-answer: iris wipe, prompt; spotlight-reveal: iris wipe, reveal; spotlight-ready: iris wipe, stage + round card | none |
| Brain Ladder | brain-question → brain-reveal → finished | title card at the start; the shared 6px settle on every change | brain-question: intro (cards); brain-reveal: rungs wipe, reveal; brain-question: rungs wipe, prompt + round card; finished: rungs wipe, results | none |
| Top Answers | top-poll → top-guess → top-reveal | title card at the start; the shared 6px settle on every change | top-poll: intro (cards); top-guess: columns wipe, prompt; top-reveal: columns wipe, reveal; top-poll: columns wipe, prompt + round card; top-poll: final band | none |
| Rare Find | rare-write → rare-reveal → finished | title card at the start; the shared 6px settle on every change | rare-write: intro (cards); rare-reveal: gem wipe, reveal; rare-write: gem wipe, prompt + round card; rare-write: final band; finished: gem wipe, results | none |
| So Close | question → reveal | title card at the start; the quiz games’ shared answer deal and staged reveal | question: intro (cards); reveal: ruler wipe, reveal; reveal: entrance only; question: ruler wipe, prompt + round card | none |
| Way Off | question → reveal | title card at the start; the quiz games’ shared answer deal and staged reveal | question: intro (cards); reveal: target wipe, reveal; reveal: entrance only; question: target wipe, prompt + round card; question: final band | none |
| Catch Up | catch-ready → catch-leg → catch-result | title card at the start; the shared 6px settle on every change | catch-ready: intro (cards); catch-leg: lanes wipe, prompt; catch-ready: lanes wipe, stage; catch-result: lanes wipe, reveal; catch-ready: lanes wipe, stage + round card | none |
| Shade | shade-clue → shade-clue2 → shade-clue3 → shade-reveal | title card at the start; the shared 6px settle on every change | shade-clue: intro (cards); shade-clue2: swatches wipe, prompt; shade-clue3: swatches wipe, prompt; shade-reveal: swatches wipe, reveal; shade-clue: swatches wipe, prompt + round card | none |
| Don’t Look! | look-ready → look-turn → look-result | title card at the start; the shared 6px settle on every change | look-ready: intro (cards); look-turn: turn wipe, prompt; look-result: turn wipe, reveal; look-ready: turn wipe, stage + round card | none |
| Sketch Sprint | sketch-draw → sketch-reveal → finished | title card at the start; the shared 6px settle on every change | sketch-draw: intro (strip); sketch-reveal: stroke wipe, reveal; sketch-draw: stroke wipe, prompt + round card; sketch-draw: final band; finished: stroke wipe, results | none |
| More or Less | moreless-vote → moreless-reveal → finished | title card at the start; the shared 6px settle on every change | moreless-vote: intro (cards); moreless-reveal: seesaw wipe, reveal; moreless-vote: seesaw wipe, prompt + round card; moreless-vote: final band; finished: seesaw wipe, results | none |
| Grid Gambit | grid-pick (then a player must act) | title card at the start; the shared 6px settle on every change | grid-pick: intro (cards) | none |
| Floor Time | debate-first → debate-second → debate-vote → debate-reveal | title card at the start; the shared 6px settle on every change | debate-first: intro (strip); debate-second: lecterns wipe, prompt; debate-vote: lecterns wipe, prompt; debate-reveal: lecterns wipe, reveal; debate-first: lecterns wipe, prompt + round card | none |
| Bank | bank-turn (then a player must act) | title card at the start; the shared 6px settle on every change | bank-turn: intro (strip) | none |
| Relic Riot | card-table (then a player must act) | title card at the start; the shared 6px settle on every change | card-table: intro (strip) | none |
| Colour Circuit | card-table (then a player must act) | title card at the start; the shared 6px settle on every change | card-table: intro (strip) | none |

### What animated badly

- **Lobby faces replaying** (above): fixed.
- **Too uniform**: the main gap. Addressed by the signatures.
- **Nothing found covering controls.** The existing rule (controls visible and enabled from the first frame) held everywhere measured.
- **Nothing found replaying on presence** during play. A few animations start late by design (the answer flare lands about 1.9s into a quiz reveal), which is staging, not a replay.
- **Long on the TV, by earlier design**: the quiz question entrance stages the headline and then the four answers over about 1.2s on the TV. Phones are not staged this way and can answer at once. Left as it is; worth a look on a real TV with a 10 second timer.

## 4. Transition signatures

One row per game. The wipe is drawn from six small pieces in the game's own accent, second accent and panel colours. It lasts half a second, is never a full cover, and only the TV shows it.

| Game | Set | Wipe | What the wipe is | How new content settles on the TV | Intro: the aim | Intro: on your phone |
|---|---|---|---|---|---|---|
| Classic Quiz | Golden Hour | `bars` | Three gold studio bars sweep across | rises 10px | Score the most points. | Tap your answer to each question. |
| Spin the Wheel | Carnival Midway | `spin` | A carnival wheel wedge turns through | rises 6px, straightens from 1.2° | Score the most points, whatever the wheel lands on. | Tap your answer to each question. |
| Board Race | Games Table | `hop` | Board squares hop along the bottom edge | drops 10px | Be first round the board to the finish. | Roll for your side, then answer the square’s question. |
| Dice Rally | Deco Salon | `tumble` | Two deco dice tumble across | rises 4px, grows from 0.97 | Score the most points. The dice set the multiplier. | Tap your answer to each question. |
| Knockout | Fight Night | `slam` | Ring ropes slam in from top and bottom | eases back from 1.035 | Be the last player with a life left. | Tap your answer. A wrong one costs a life. |
| Punchline Party | Comic Strip | `burst` | A comic-strip burst pops | rises 4px, grows from 0.95, straightens from -1° | Write the reply that wins the most votes. | Type your reply, then vote for your favourite. |
| Fill the Blank | Card Parlour | `fan` | Three parlour cards fan across | slides 14px from the right, straightens from 1° | Finish the prompt with the funniest card. | Pick a card from your hand, then vote. |
| Fork in the Tracks | Junction Box | `rails` | Two rails slide past each other | slides 12px from the left | Persuade the Driver to spare your track. | Choose one of three cards each time. |
| Spot the Bluff | Case Files | `file` | A case file drops from the top | drops 8px | Catch the one player who never saw the prompt. | Write your answer, then vote for the bluff. |
| Bloodmoon | Moonlit Village | `eclipse` | The moon crosses the screen | eases back from 1.012 | Find the vampires before they outnumber the village. | Open your private brief and choose in secret. |
| Hot Potato | Hot Seat | `heat` | Heat rises from the bottom | rises 12px | Don’t be holding the potato when time runs out. | Answer correctly to pass it on. |
| Quiz Race | Neon Grand Prix | `streaks` | Neon speed streaks fly right to left | slides 16px from the right | Cross the finish line first. | Answer fast. Correct answers speed you up. |
| Team Showdown | Arena Lights | `clash` | Two team colours meet in the middle | grows from 0.98 | Win the most rounds as a team. | Everyone answers. Your team’s average counts. |
| Same Page | Lagoon | `ripple` | Lagoon ripples spread from the centre | rises 4px, grows from 0.97 | Match as many other players’ answers as you can. | Type the answer you think the others will give. |
| Spotlight Wheel | Velvet Theatre | `iris` | A theatre spotlight opens | eases back from 1.02 | Score in the spotlight, with help from your expert. | The expert advises. The contestant decides. |
| Brain Ladder | Neon Lab | `rungs` | Neon ladder rungs climb | rises 12px | Climb the ladder without losing both lives. | Solve each puzzle and tap your answer. |
| Top Answers | Seventies Survey | `columns` | Survey bars rise and settle | rises 8px | Predict the room’s most popular choice. | Pick your favourite, then predict the winner. |
| Rare Find | Bronze Vault | `gem` | A cut gem turns in the middle | grows from 0.96 | Give a correct answer few people thought of. | Type one answer to each question. |
| So Close | Measuring Studio | `ruler` | A measuring rule slides across | slides 10px from the left | Get closest to the real number. | Scroll to your best estimate and lock it in. |
| Way Off | Target Range | `target` | Target rings close on the centre | eases back from 1.03 | Don’t be furthest from the answer. | Scroll to your best guess each round. |
| Catch Up | Floodlit Track | `lanes` | Two running lanes pass in opposite directions | slides 14px from the right | Beat the other side’s score against the clock. | Answer for your side as fast as you can. |
| Shade | Gallery Wall | `swatches` | A row of colour swatches flips up | rises 6px | Find the secret colour from one-word clues. | Tap the square you think it is. |
| Don’t Look! | Back to the Telly | `turn` | A panel turns its back and round again | slides 14px from the left | Get your guesser to say the word. | Tap Correct or Pass for your team. |
| Sketch Sprint | Sketch Pad | `stroke` | A pen stroke is drawn across | rises 4px, straightens from -0.6° | Guess the drawing before anyone else. | The artist draws. Everyone else types guesses. |
| More or Less | The Comparison Studio | `seesaw` | A balance beam tips | slides 10px from the right | Call each comparison right. | Pick one of the two answers. |
| Grid Gambit | The Brass Exchange | `grid` | Brass grid squares light in turn | grows from 0.97 | Score the most before the board runs out. | On your turn, choose a square and answer. |
| Floor Time | The Listening Room | `lecterns` | Two lecterns rise on either side | rises 6px | Win the room over to your side. | Speakers speak. Everyone else votes. |
| Bank | The Midnight Card Room | `deal` | One card is dealt across the table | rises 5px | Reach the target before anyone else. | On your turn, call Higher or Lower, or bank. |
| Relic Riot | The Moonmoss Arena | `blades` | Two blades cross | eases back from 1.02 | Be the last hero standing. | Play cards from your hand on your turn. |
| Colour Circuit | The Afterglow Table | `circuit` | Four colours chase round the table | rises 4px, straightens from 0.8° | Empty your hand first. | Match the centre card, or draw. |

The quiz games (Classic Quiz, Spin the Wheel, Board Race, Dice Rally, Knockout, Team Showdown, So Close, Way Off) keep their existing answer deal and staged reveal on question screens, so their settle applies to their other screens (ready to roll, results). Their wipe, intro and round card apply throughout.

Within a game the wipe also says what kind of moment it is:

| Kind of moment | Phases | Content arrives | Wipe |
|---|---|---|---|
| Prompt | question, write, vote, turn, clue, night | Game's own settle (260ms); choices follow one after another, 40ms apart | Forwards, main colour |
| Stage | ready, rolling, countdown, roles | Game's own settle | Forwards, main colour |
| Reveal | reveal, result, verdict, dawn, placed | Pop from 97% (300ms) | Second colour |
| Scores | score-break, race standings | Rise 12px (320ms) | Backwards |
| Results | finished | Rise 14px and grow (340ms) | Backwards |
| Lobby | lobby, waiting | Existing lobby entrances | None |

## 5. The intro sequence

When a game starts the TV shows, in that game's identity:

1. **Now playing**: the game's name and strapline (the existing title card and its sound).
2. **The aim**: one line.
3. **On your phone**: one line.

There are two layouts, chosen by one question: is a clock already running, or a turn already open?

| | No clock running | A deadline is counting, or a turn is open |
|---|---|---|
| Layout | `cards`: three full-screen cards, 5.2s in all, with three progress dots | `strip`: the usual 1.6s title card, then the aim and phone lines as one small pill on the top edge for 1.85s each |
| Why | Nothing timed is on screen, so a cover costs nothing | The question and its clock are never covered after the first 1.6s, which is what the title card already took |
| Used for | Untimed quizzes, party writing rounds, "ready to roll" screens: 22 of the 30 games as the audit set them up (no answer timer) | Any timed quiz question; the five games whose first phase had a clock in the audit (Bloodmoon, Hot Potato, Quiz Race, Sketch Sprint, Floor Time); and Bank, Relic Riot and Colour Circuit, where turns are played inside one phase and the table must be in view at once |

Behaviour:

- **Skippable by the TV host**: any remote button, key, click or tap ends it at once. The input is not swallowed, so the control underneath still gets it.
- **Skippable by the captain**: the full-screen layout ends the moment the game moves to another phase, so the captain's next tap is never waited on. There is no separate "Skip intro" button on the captain's phone: that needs a room message through the server, which is outside motion's ownership. Recommended as a follow-up if the owner wants it.
- **Never delays a timer**: it is an overlay on the TV only. The server's deadline is untouched (tested: a 20 second question still ends 20 seconds after the start).
- **Phones are never covered or held**: a phone can answer while the TV intro is still playing (tested).
- **Never shown again**: once per game per TV page. A refresh or reconnect mid-game starts with no previous lobby screen, so nothing plays (tested). A new game in a Game Night playlist gets its own intro.
- **Reduced motion**: no intro at all, as with the title card before. The lobby guide holds the same information.
- The lines are fixed copy in `introLines` in `public/show-sting.js`. They never include a player's name, a role, a prompt or an answer.

## 6. Ideas judged

| Idea | Decision |
|---|---|
| Per-game transition signature | Built. |
| Question entrances that stage prompt then options | Built for non-quiz games (choices follow the prompt, position only). Quiz games keep their existing answer deal. |
| Round-number card between rounds | Built as a small pill, not a full-screen card, so a timed question is never covered. |
| Intro slideshow | Built (section 5). |
| Lobby players popping in | Already existed but replayed for everyone; fixed to pop once per join. |
| Number and score count-ups | Left as they are: the final results count up and the leaderboard checkpoint stages its gains. More count-ups on reveal screens would rewrite text other workers are redesigning this week; revisit after their work lands. |
| Results sequence (podium build) | Left as it is: ceremony frames, podium rise in 3-2-1 order, crown, confetti already exist. |
| Reveal build-ups that follow the server | Left as they are. Nothing new reveals anything: the wipe and the pop only decorate DOM the server has already released. |
| Wipes on phones | Not built. Phones stay calm. |
| A captain's "Skip intro" button | Not built: needs a server message. |

## 7. Rules, and how each is tested

Unit tests are in `test/phase-motion.test.js` (12 tests), alongside the existing `test/screen-transitions.test.js` and `test/show-sting.test.js`. Browser checks are in `scripts/phase-motion-browser.mjs` (9 checks, real rooms) alongside the existing `scripts/screen-transitions-browser.mjs`.

| Rule | How it is kept | Test |
|---|---|---|
| Transform and opacity only | Every `@keyframes` in the three motion stylesheets declares only `opacity`, `transform`, `translate`, `scale`, `rotate`. No `transition` is added. | Unit: parses every keyframe block. |
| Short | Entrances 220 to 340ms; wipe 500ms; round card 1.5s; intro 5.2s or 5.4s. | Unit: CSS durations must equal the controller's table and stay under limits. |
| Controls usable at once | Overlays are `pointer-events:none`, `aria-hidden`, appended to `<body>` and never a parent of game content. Entrances start at 82% opacity or more; choices move without any fade. | Unit: first-frame opacity of every entrance. Browser: hit-test through the intro and the wipe; a phone answers during the intro; existing mid-entrance click test. |
| Once per phase change | A beat needs a different (game, phase, index) from the last rendered one. | Unit: controller called repeatedly. Browser: exactly one wipe per change in all games the host can advance (22 of 30). |
| Never on presence, counts, re-render or reconnect | The beat's identity has no revision, presence, count, score or clock in it. | Unit. Browser: a seat connecting and leaving plays nothing; an answer count plays nothing. |
| Never on refresh or a restored room | No beat without a previously rendered moment; the intro needs the lobby to have been seen on this page. | Unit. Browser: reload mid-game, then a presence update. |
| Reduced motion | No intro, no wipe, no round card, no entrance, no pop. | Unit. Browser: a reduced-motion TV through a join, a start and a reveal. |
| Focus and drafts survive | The controller only sets attributes and custom properties on existing nodes. | Browser: a half-written Punchline reply keeps its text and focus through presence updates. Existing: topic search focus. |
| Live canvases survive | Canvases and their parents are never marked; the wipe is a sibling of the app, not a parent. | Existing browser test (Quiz Race canvas kept). |
| No secret before the server reveals it | Overlays hold fixed copy and the round number only. Entrances only mark DOM that is already rendered. | Unit: beat markup; intro copy source. |
| Timers never delayed | Nothing here calls the server or holds a render. | Browser: the 20 second deadline is unchanged by the intro. |
| Phones calmer than the TV | Phones get no overlay and no per-game settle. | Unit: a phone's entering panel carries no signature. Browser: no overlay on the phone. |
| Rapid changes do not stack | Two phase changes inside 450ms share one beat; a new phase retires the old wipe. | Unit. |

Frames captured mid-transition and looked at: the three intro cards, the title card and both strip pills over a live timed question, the More or Less wipe on a reveal, the round card on Classic Quiz and More or Less, and a lobby arrival. The script writes these to `browser-screenshots/` (ignored by git) each time it runs, holding the real CSS animation part-way through. A contact sheet of all 30 wipes at mid-sweep was also made with a throwaway preview page and checked: every shape draws, none covers the screen, and one fault it showed (Relic Riot's blades met at the bottom edge instead of crossing in the middle) was fixed.

## 8. Files

Motion modules (owned by this work): `public/phase-motion.js`, `public/phase-motion.css`, `public/screen-transitions.js`, `public/screen-transitions.css`, `public/show-sting.js`, `public/show-sting.css`, `test/phase-motion.test.js`, `scripts/phase-motion-browser.mjs`.

Hooks elsewhere, all marked "Motion hook" in comments:

- `public/app.js`: two imports, two controllers created, and four hook lines (leaving a room, after the sting decision, and two after `screenTransitions.game`). A unit test counts them.
- `public/index.html`: one stylesheet link after `screen-transitions.css`.

Not touched: server code, game rules, scoring, reveal logic, content, audio, README, CLAUDE.md.

## 9. What needs judging on a real TV

None of this has been seen on a Fire TV stick. Headless Chromium on a build machine says nothing about smoothness.

1. **Smoothness of the wipes on a Fire TV stick.** Most likely to struggle: `spin` (Spin the Wheel, a rotating gradient disc), `iris` (Spotlight Wheel, a full-screen gradient scaled up), `burst` (Punchline Party, a clipped star). If any stutters, the quick fix is to swap that game to a bar-based shape.
2. **Is a wipe on every phase change too much in fast games?** Grid Gambit plays three phases per square and Bank changes turn often. If it tires, limit those games to reveals only (one line in `phaseBeat`).
3. **Intro length.** 5.2 seconds for three cards. Is each line readable from the sofa in its 1.5 seconds? Does it feel slow by the fourth game of a night?
4. **The strip and round card on the top edge.** They sit 8px from the top. Check they are inside the picture on TVs with overscan, and that they do not fight the TV's own top bar when the host summons it.
5. **Title sound against the longer intro.** The recorded sting still plays on the first card only.
6. **The quiz question entrance** (existing): about 1.2s before the fourth answer has landed on the TV. Judge with a short timer.
7. **Lobby arrivals with a big room**: 20 or more people joining within a few seconds.
8. **The per-game settles.** They are a few pixels. Check they read as different on a TV, and that none looks like a glitch (the slight lean on Fill the Blank and Spin the Wheel especially).

## 10. Running the checks

```
npm test
ln -sfn "$(npm root -g)/playwright" node_modules/playwright   # never commit the link
PORT=32011 node server.js &
CHROME_BIN=/opt/pw-browsers/chromium SITE=http://127.0.0.1:32011 node scripts/phase-motion-browser.mjs
CHROME_BIN=/opt/pw-browsers/chromium SITE=http://127.0.0.1:32011 node scripts/screen-transitions-browser.mjs
```

Results on 2 December 2026, from this worktree's own server on port 32011:

| Check | Result |
|---|---|
| `npm test` | 1,201 tests pass, 0 fail (1,189 before this work, plus 12 new) |
| `scripts/phase-motion-browser.mjs` (new) | 9 of 9 checks pass, including all 30 games started and 22 advanced |
| `scripts/screen-transitions-browser.mjs` | 4 of 4 pass |
| `scripts/show-moments-browser.mjs` | 4 of 4 pass |
| `scripts/welcome-show-browser.mjs` | 4 of 4 pass |
| `scripts/entry-polish-browser.mjs` | 3 of 3 pass |
| Also run for regressions: `screen-phases`, `dont-look`, `tv-immersive`, `lobby-picker`, `game-night`, `player-live` browser scripts | all pass |
| `scripts/tv-all-modes.mjs` | The first 11 games pass, then it stops at Quiz Race on "The race track must be visible as soon as the show opens" (`'' !== '1'`). The same failure was logged by another worktree on live `main` before this work existed, so it is not caused by it. Not fixed here. |

A note for anyone taking TV screenshots in a script: for the first five seconds of a game the intro is on the TV. Press any key on the TV page first, or wait for `.show-sting` to detach.

## 11. Further ideas, not started

Listed for the owner to choose from. None is built.

1. A "Skip intro" button on the captain's phone (needs one small room message through the server).
2. Count-ups for points on reveal screens and for each player's own total on their phone, once the screens being redesigned this week have settled.
3. A stronger results sequence for games without the ceremony (party games): a drum-roll before first place.
4. The wipe's shape echoed in the lobby when the captain browses to that game, so each game is recognisable before it starts.
5. Reduced-motion intro: the three lines shown as plain text for a few seconds, with no movement. Today reduced motion gets no intro at all.
6. A lighter "turn change" beat for Bank and the card tables (whose turns are inside one phase, so they get no wipe between turns today).
7. Sound: a short whoosh matched to each wipe. Audio was out of scope here.
8. Staging the quiz question on the TV faster when the answer timer is 10 seconds or less.
