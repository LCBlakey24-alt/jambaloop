# Subtitles off by default (22 December 2026)

Owner direction: "Subtitles OFF by default, with an optional accessibility toggle."

## What changed

- **Off by default.** Host lines, how-to-play films and the trailer no longer start with words on screen.
- **One setting for the screen.** It is saved on that device as `jambaloop-subtitles`, so a TV keeps it from one visit to the next. A screen without storage keeps it until the page closes.
- **Where the button is.** The lobby bar on the TV, Room tools during play, and the help panel on the home screen. The Captions button on a film and the CC button on the trailer change the same setting.
- **It acts at once.** Turning subtitles on halfway through a line shows that line.

## Words nobody can hear are always shown

The setting only hides words that are being spoken. The line is written on screen whatever the setting when:

- the device has no speech voices,
- the device voice reports an error, or
- the device voice hasn't started within 1.5 seconds.

The last case matters because some TV browsers accept a line and never say it.

## One presenter when the device speaks

Owner direction: "One consistent male British game-show presenter voice, not the previous inconsistent duo."

- When a line has no recording, the device reads it as one British male presenter. It used to switch between a low and a high voice for Max and Poppy.
- The same voice reads introductions, guides, questions and the Main Event ring announcer.
- If the device has no voice known to be male, it uses its British voice at a lower pitch, the same for every line.
- The words carry no host name when the device speaks. The Edge introduction no longer calls anybody Max.
- Existing recordings still play with Max and Poppy. Replacing them needs new recordings, which spend ElevenLabs credits, so that waits for the owner's approval.

## What is not a subtitle

Game text stays: questions, rules, results, and Main Event's ring announcer panel.

## Lobby bar

The TV lobby bar has one more button. The empty round-tracker space beside the title now goes to the title, so the bar stays on one row at 1024, 1280 and 1920 wide.

## Checks

- `test/subtitles.test.js`: the setting, storage failure, and the silent-voice cases.
- `scripts/subtitles-browser.mjs`: a real recording plays with no words, the button shows and hides them, the choice carries over to films and later visits, the button is reachable in Room tools, and phones are unchanged.
- Browser scripts that read the hosts' words now turn subtitles on first. Their checks are otherwise the same.

## Not done

- A physical Fire TV has not been tried.
- How good the voice sounds depends on the device. It hasn't been heard on a real TV.
