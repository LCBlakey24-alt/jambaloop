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
