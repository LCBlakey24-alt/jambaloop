# Board Race: four painted boards (24 December 2026)

The owner asked for "a much more intricate board", "more intricate designs" and "different boards for different lengths
of games", now that the game is flat only. **Status: on a branch, not merged, not live.**

## The boards

| Spaces | Board | Length |
| --- | --- | --- |
| 16 | Garden Dash | Quick |
| 24 | Treasure Island | Standard |
| 32 | Snowy Summit | Long |
| 40 | Space Trek | Marathon |

- Each has its own winding road, start and finish, with both lanes in their own places: Power Lane in gold, Question
  Trail in turquoise, and a small sign saying what each does.
- A space shows its topic's symbol. The four power-up spaces have a burst round them and the name of what they give.
- Pieces are the players' mascots, or the team marks when playing in teams. They hop along the road one space at a time
  after the die stops; the topic is told when the piece lands.
- The sign on the board says "Where will it land?" with a topic for each number, then the roll: topic, level, points.
- The settings page shows a picture of each board on its button.

## The rules did not change

Lengths, lanes, corners, power-ups, points and the server are as they were. One change to the topics: the Question Trail
used to repeat the topic of the Power Lane space beside it, so the same topic could come up three or four times in a row.
Its spaces now have topics of their own, and no two neighbours are the same.

## How it is made

- `public/board-maps.js`: where every space of every board is, on a sheet of 1120 by 870. The game's rules stay in
  `public/board-route.js`.
- `scripts/draw-board-maps.mjs` draws the four pictures in `public/boards/` from those places (plain SVG shapes, 37 to
  69 KB each). **Run it again after changing a route**: each picture carries a mark of the route it was drawn from, and
  `test/board-maps.test.js` fails if they differ.
- `public/board-view.js`: the spaces, the pieces, the sign and the ride. Loaded when a Board Race starts.
- Reduced motion shows the piece already on its space.

## Checked

`test/board-maps.test.js` (every space clear of its neighbours, the sign and the lane signs; pictures match routes; both
lanes end on the finish; the ride ends well before the question), `scripts/board-team-browser.mjs` (a real TV page at
three sizes) and `scripts/settings-page-browser.mjs` (the board buttons on six screen sizes). Not yet played on a real TV
or Fire Stick.
