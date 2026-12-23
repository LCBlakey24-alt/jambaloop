# Question games only, no 3D, louder and calmer (22 December 2026)

The owner played the live site on 22 December 2026 and asked for all of this in one evening. This record says what each
request became. **Built and tested on a branch; check Render before calling any of it live.**

## What can be played

`openGameIds` in `public/game-config.js` is the one list. Every other game shows a locked **Coming Soon** tile, sits after
the open games everywhere, and is refused by the server (409), including in Game Night playlists and cups.

| Open (16, all question based) | Coming Soon |
| --- | --- |
| Classic Quiz, Spin the Wheel, Board Race, Dice Rally, Knockout, Hot Potato, Showdown, Spotlight, Brain Ladder, Rare Find, So Close, Way Off, Catch Up, More or Less, Grid Gambit, Tumble Tray | **Played from prompts:** Punchline Party, Fill the Blank, Fork in the Tracks, Spot the Bluff, Same Page, Top Answers, Don't Look!, Sketch Sprint, Floor Time |
| | **Played in 3D:** Symbol Dash, Pinfall Party, Marble Race |
| | **Neither prompts nor plain questions:** Bank, Colour Circuit, Relic Riot, The Night Broker, Shade, Bloodmoon, Turnbuckle Tussle |

To bring a game back, add its id to `openGameIds`. The prompts are to be rewritten by hand with the owner, one game at a time.

The operator's switch `JAMBALOOP_TURNBUCKLE_PREVIEW=on` still opens every game and the 3D views on a private server, and
the tests run that way, so the waiting games keep being checked. The page carries
`<meta name="jambaloop-coming-soon" content="on">` on the public site and `off` in a preview.

## No 3D

The public page never asks for three.js or a 3D scene. Board Race and Dice Rally use their flat board and dice, enlarged to
fill the space the 3D table had; Tumble Tray draws its tray on a plain canvas. Tilts, flips and perspective became
plain slides and fades (`public/flat-views.css`, on `:root[data-views="flat"]`).

## Awards and podium

`public/ceremony.js`: about 4.5 seconds for each podium place, 7 for the winner, and two awards to a screen with nearly 7
seconds to read them. **Next** moves on early, **Skip to full results** jumps to the end, on the TV and the captain's phone.

## Sound

- Sound is **on from the first press** on the TV and on the home page of anything that isn't a phone. Browsers allow none
  before a press. Turning it off lasts for the visit. Phones stay silent, because the sound comes from the TV.
- `public/everyday-sounds.js` says what each moment is owed: every button, switch and remote move; somebody joining,
  readying up or locking in; a game being chosen; every result, right or wrong; scores; new turns; and the last ten
  seconds of any clock. It only uses effects already in `public/audio/sfx/`: no new recordings and no credits spent.

## Less on the TV

The TV shows the question, the answers, who has answered and the clock. Points, speed bonuses, question type, difficulty
badge and answering instructions are on the phones and the settings page. Kept on the TV because the players need it:
"×2 this round", So Close and Way Off's scoring on their first question only, and Tumble Tray's two-counter questions.

## Captain

The captain can hand the job to anybody connected: **Make someone else captain** in the lobby and results, the ★ button at
the top of the phone during a game. The TV can still choose a captain too. The server checks it is the captain (or the TV)
asking and tells the new captain on their phone.

# Second round of feedback (23 December 2026)

Also built and tested on the branch; check Render before calling it live.

## The question first, then the answers

`questionLead(env)` in `room-clock.js`: the question stands alone for five seconds on the TV and the phones, then the
answers appear on both together, and only then does the timer start. The server holds the answers back and refuses an early
one (409); it is not only an animation. **Show answers** ends the wait. Hot Potato and Catch Up run against a clock
that is already ticking, so they do not wait. `JAMBALOOP_QUESTION_LEAD_MS=0` switches it off for test runs.
Checks: `test/question-lead.test.js` and `scripts/question-lead-browser.mjs`.

## The order of a night

Pick a game → the captain goes through its settings page → everybody taps **Ready** → play → finish → **Play again, same
settings**, **New settings** or **Back to lobby**. The ready screen shows the game, who is ready and the code; practice,
computer players and links are on its **More** page.

- **Leaving by accident:** the room code is always on the TV. Entering it again offers the seats whose phones have gone,
  so a player picks who they are and carries on with their score.
- **Captain gone:** another connected player becomes captain by themselves after about ten to fifteen seconds.
- **Phones** are one screen high in every game: nothing scrolls the page or hides below it.

## The Studio Stage

`public/live-art/stage.css` lays out every open question game the same way: the question on a plate, answers on podiums, the
clock in the top corner, the code and the next button on the floor. Each game keeps its **own colours and lettering** from
`public/game-identities.js`. `fitStage()` in `public/question-fit.js` sizes the question and the answers separately, so
a long question never shrinks short answers. All of them end on the same podium countdown and results page.

- **Results:** up to twelve players are listed; a bigger group sees its top ten and a **Full standings** button; team games
  show the teams first.
- **Awards** also open on the winner's own phone and stay until they close them.
- **Mascots:** 24 original drawn mascots replace player photos.
- **Tiles:** one flat symbol, the game's own lettering and colours.

## Game changes

- **Knockout:** five questions a round and no points. After a question the TV shows everybody's hearts, breaks them for wrong
  answers, and only then reveals who picked what.
- **Hot Potato:** five minutes a potato, a find-the-symbol option, and music that climbs and speeds up as the clock runs down.
- **Spin the Wheel:** everybody gets a spin and flicks the wheel with a thumb on their own phone; its speed follows the flick.
  Neighbouring wedges never share a colour.
- **Fork in the Tracks** (still Coming Soon): typed prompts, teams on the TV first with time to move, one prompt at a time, and
  each phone says what to do now.

## Sound on, voices and films off

See [Sound on the TV, and voices switched off](../README.md#sound-on-the-tv-and-voices-switched-off). No credits were
spent and no recording was deleted.
