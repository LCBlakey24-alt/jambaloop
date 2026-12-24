# More mascots, ready for a massive group (24 December 2026)

**Owner, 24 December 2026:** "I think we need more mascots for players to choose as their little icon. I think we're going to need more variety as well. I'm thinking preparing if we have a massive group that want to play at the same time as well."

**Status:** built and tested on branch `claude/more-mascots`. Not merged, not deployed, and not tried with a real group or on a real phone, TV or Fire Stick.

## Sixty mascots, 300 different faces

- 36 new original drawings join the first 24 (`public/mascots/`), in five groups of twelve: Furry, Wild, Sea & sky, Magic and Tasty. Provenance is in [BRANDING_ASSETS.md](BRANDING_ASSETS.md).
- Joining still shows the row to swipe, with a free mascot ready. **All** at its end opens one page of large faces per group. One tap picks and goes back; **Surprise me** is the large button at the thumb. Taken mascots are marked and cannot be picked.
- When all 60 are in use, a repeat stands in front of another colour. Five colours make 300 faces, which is the most a room holds. The colour is a mark on the picture's address (`/mascots/fox.svg#3`), so no extra files are fetched, and rooms already open keep their faces.

## The TV with a massive group

| Page | Before | Now |
| --- | --- | --- |
| Waiting page, 31 people or more | Faces and names piled on top of each other in three rows (seen at 60, 120 and 300) | Faces alone, each as large as fits, none covered, with the three newest names below. A green ring still means ready. In teams, each team's box does the same and says how many are in it |
| Final countdown, 40 people or more | Everybody read out twelve at a time: about two minutes for 150 people and four for 300 | One page of everyone below 27th place ("What a crowd!… Your place is on your phone"), then the last 24 before the podium as before. 300 people take under a minute, and nobody is shown up for coming last |

The question, answer and full results pages were already right at 60 and 150 players.

## Joining with the phone held sideways

On the live version, a phone held sideways without a camera button had **Join the room** covering the name box, and the mascots below the screen. The code and name now share the first line and the mascots and Join the second, on every sideways shape checked (568×320, 740×280, 750×342 and 844×390).

## Checks

- `test/mascots.test.js`: 60 drawings, sharing out, 300 different faces in a full room, a leaver's face given to the next person, and the waiting page's faces fitting for every size from 31 to 300.
- `test/finale-clock.test.js`: the shorter countdown, and that every phone still hears its own place at the moment the TV reaches it.
- `scripts/mascots-browser.mjs`: the join form and the page of all sixty on seven phone shapes with nothing covered or off the page, and a TV with 24 and 120 people.
