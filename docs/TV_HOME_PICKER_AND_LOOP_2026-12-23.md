# The TV's front page, the game wall and Loop (23 December 2026)

Owner requests of 23 December 2026: "loon at the home page and game selection on the tv", "how would the selection
look on your phone", and "a little animated assistant called Loop". On `claude/tv-home`; not deployed.

## The TV's front page

A logo and one button, **Start a party**. "See the games" opens the full shelf for anybody browsing. Code:
`tvHomeView`, styles in `public/tv-home.css`.

## Choosing a game

- **TV:** every game that can be played is a tile on one screen. The arrow keys or the remote walk the wall; OK opens
  the game's settings. Games that are Coming Soon are counted in the spare space, not listed.
- **Captain's phone:** the same wall in the same order. A tap lights the game on every screen and says what it is;
  **Choose this game** is a separate large button by the thumb, so a slip never opens anything.
- **Other phones:** the game being looked at and who is choosing.
- Both are `pickerWall` in `public/lobby-picker.js`. Nothing scrolls.

## Loop

`public/loop.js` and `public/loop.css`. The drawing is original (see `docs/BRANDING_ASSETS.md`); the logo is unchanged.

- **TV ready page:** a speech bubble with two or three short lines on how the chosen game is played, one at a time. The
  lines follow the settings that change the rules (classic wheel and dice, Hot Potato's symbols, elimination in More or
  Less, a quick-answer bonus, Catch Up's clock). The chosen settings moved to the bar at the foot.
- **TV waiting room:** Loop says hello and how to join until the first player is in.
- **Phones:** the face only, by "How to play" and at the top of that page. Hidden on phones under 600 px tall.
- Text only, no voice. Loop never covers a button, never holds the game up and stays still with reduced motion. When
  the page draws again (somebody joins or is ready), Loop carries on from the same word.
- A game that is opened needs its own lines: `test/loop.test.js` fails without them.

## Home takes the party back to the games

Owner, 23 December 2026: "We need a way to quit a game for the party early as well. So clicking home should take you back
to the games options as well without leaving the lobby."

| Where the room is | The TV or the captain presses Home | Anybody else presses Home |
| --- | --- | --- |
| In a game | "Stop this game?" Back to the games, Keep playing, or Leave the room | "Leave this game?" and who can stop it for everybody |
| Ready page or results | Straight to the game wall | "Leave the party?" |
| Game wall or waiting room | "Leave the party?" (a TV nobody has joined closes at once) | "Leave the party?" |

- The captain may now end a game at any time. Before, only the TV could, or the captain while the TV was away.
- A stopped game gives no Game Night points and shows nothing secret, as before. It ends a running cup, and says so first.
- The answer that changes nothing has the focus, so a second press of OK on a remote does no harm.
- The remote keeps its place on the TV's top bar when a phone's answer draws the screen again. Before, it could be lost.
- Rules: `homeWay` and `homeQuestion` in `public/captain-cover-view.js`. Checks: `scripts/home-button-browser.mjs`,
  `test/stuck-rooms-end.test.js`, `test/phone-simple.test.js`.
