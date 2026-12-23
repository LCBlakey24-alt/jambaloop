# So Close and Way Off: the answer reveal (23 December 2026)

The owner asked for slower results, guesses that slide along the ruler with clicks, and a winner nobody can miss. Both
games share this reveal. It replaces the layout from November; the rules, points and eliminations have not changed.

## What the room sees on the TV

| Moment | Lasts | On the TV |
|---|---|---|
| Opening | 2.6 s (the first second is the curtain between scenes) | "All guesses are locked." |
| Guesses | up to 1.9 s a player; faster in a big room | One player at a time: mascot, name and number, while their tag slides along the ruler with clicks |
| Suspense | 3 s | "And the answer is…" |
| Answer | 4.5 s | The marker runs from the far end of the ruler for 2.6 s with the number counting, then lands with the fanfare |
| Result | until somebody moves on | A gold winner card, the answer, and in Way Off who is out |

- Up to twelve players keep a tag each on the ruler, in one, two or three rows. In a bigger room everybody is a dot, and
  the people in the points (or, in Way Off, the closest and whoever is out) step up with a tag at the end.
- Way Off says who was closest and shows no points, because that game has none.
- A room never takes longer than 45 seconds to reach the result, however many people play. **Skip to results** still works.

## What a phone sees

The player's own guess, "Look at the TV", then how they did. A phone does not show the answer until the marker has
reached it on the TV. The final page fits one screen at 320x568, 360x640, 390x844, 568x320 and 844x390.

## For developers

- `public/so-close-reveal.js` holds the timing as plan **version 3**. Rooms that were already in a reveal when the server
  was updated keep the timing of the version they started with.
- `phoneFrame` and `untilAnswer` hold a phone and the fanfare back until the marker lands. The server still withholds the
  answer until the answer stage begins, as before.
- `public/so-close-scale.js` places the tags; `public/so-close-ruler.js` moves the marker and tag; `public/so-close-view.js`
  writes the words; the look is one block in `public/so-close.css`.
- With reduced motion the ruler stands still, shows every tag at once, and gives a screen reader the full list.
- Tests: `test/so-close-ruler.test.js`, and the browser suites `so-close`, `so-close-ruler`, `so-close-short-phone`,
  `estimate-crowd-fit` and `live-guesses`.

Checked in Chromium at 1280x720 and 1920x1080 only. Not yet seen on a real TV or Fire Stick.
