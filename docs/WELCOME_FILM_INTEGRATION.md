# The Jambaloop opening and games-night guide

The opening is a short reveal of the official Jambaloop logo. The guide is a separate film with Max and Poppy that teaches a group how to host, join and play. Both use the same branding as the shelf.

| Where to watch | What happens |
| --- | --- |
| Fresh home visit | The logo opens onto the game shelf. Select **Skip intro** to go straight there. QR invites and room restores go straight to the player’s destination. |
| `/?intro=1` | Replays the opening on a home visit. |
| **How to play** on the homepage, or `/?guide=welcome` | Opens the guide before a room is created. Play the film, use still pictures with captions, or read the steps. |
| **Host a party → Start the party** | The TV gives a new group the welcome tour. A returning group can choose whether to watch. The captain’s phone can skip or browse the games. |
| `/videos/welcome.mp4` | The standalone 720p film. The English captions are also available at `/videos/welcome.vtt`. |

## What the guide demonstrates

The film follows one Classic Quiz example from the shelf to the next game. Settings and speed scoring belong to that example. It also shows how to find the individual rules for other games. The poster, opening titles and closing shot use the official dark-background logo in `public/branding/`.

| Time | Chapter |
| --- | --- |
| 0:00 | Welcome, the TV host and phone controllers |
| 0:16 | Join by QR or room code |
| 0:23 | The captain chooses a game |
| 0:33 | Select the rules and lock an answer |
| 0:44 | Correct-answer reveal and final rankings |
| 0:55 | Different games and their own introductions |
| 1:07 | Continue in the same room |

## Playback in a room

The server owns the welcome state. The host presents the shared tour, and players keep their ordinary phone controls. Skipping, choosing a game or reaching the end gives the TV back to the room. The server has a 100-second backstop for a stalled welcome.

Only the in-room host can display its real join information over the film. The joining chapter reserves the rectangle at x 842, y 224, width 244, height 244 for the QR and x 804, y 492, width 320, height 66 for the code on the 1280 × 720 picture. It runs from 16.30 seconds up to 22.89 seconds. The same film can be shared publicly because the recording contains no working room code. On a TV with reduced motion or a failed video decoder, the shorter narrated scene sequence remains available.

## Source and review

- The [offline film builder and audio edit list](../scripts/welcome-film/README.md) reproduce the picture, dialogue, poster and timed captions.
- [The browser opening](../public/brand-intro.js) uses the existing official wordmark with original illustrated ribbons. It closes automatically and runs once per tab session.
- The [opening preview](previews/opening-2026-12-03/jambaloop-opening.mp4) is a browser capture of the title handing over to the shelf.
