# Turnbuckle Tussle: Move Match

This candidate changes the wrestling tile in Jambaloop, not the separate Ringmaster game. New rooms and the host setup open Move Match rather than asking a trivia question. Explicit legacy requests and existing room snapshots can still run their original rules.

## How it plays

Pick a wrestler and choose a rival. Clothesline, Dropkick and Top-rope attack are always available. The server compares the attack and matching defence; only a strictly higher attack lands. Ratings are assigned per match, stay on the server and are never shown in the roster, packs, ring or phone. A block costs no life and teaches the player one matchup. Every opponent has at least one basic weakness for each wrestler, so a blocked turn is not a dead end.

A landed basic costs one life and earns one of three charge pips; being hit, a tag or a blocked basic doesn’t charge the move. After three landed basics, spend the pips on a Signature (two lives) or a riskier Finisher (three lives). A blocked special still spends the charge. Zero lives triggers the TV’s three-count and eliminates the wrestler; there is no extra kick-out tap. Foil and Prism change the visuals only. Turn and round clocks include the TV show beat, then 20/25 seconds respectively on Standard and 30/35 on Relaxed. Computer moves wait a further 6–8 seconds after the show beat when the deadline allows; human choice time is never replaced by the bot's timer.

Two players can duel; three can pick either rival in Free-for-all. Tag teams have equal total lives even with an odd number of seats. Battle Royal locks choices simultaneously, and the bracket supports triple-threat opening matches where needed. Nine or more players share wrestlers in stables using the existing private votes. Non-comparison legacy games keep their original momentum, damage, reactions and scoring.

## Verification

Run `node --test test/move-match.test.js test/wrestling-computer-timing.test.js test/main-event*.test.js`. Smoke-test actual TV/phone links, a human against bots, a blocked move followed by a landed move, and the complete three-count. Check reduced motion, readable target and move controls, and these rules in the guide before publishing. The first implementation uses the existing card-ring presentation with a scored pin count, not bespoke wrestler animations.

## Public Coming Soon hold

Turnbuckle Tussle remains visible but locked by default on the public game shelf and room picker. The server refuses new rooms, new/rematch setups, starts from a restored lobby, and queued entries while locked. The game code and TV’s 3D ring are retained for testing. An existing match is not interrupted, and Relic Riot is unaffected.

Run `JAMBALOOP_TURNBUCKLE_PREVIEW=on npm start` only on a private test instance to exercise the ring; no player-facing link, URL or room setting unlocks it. Production stays locked until the owner approves release. This branch does not change the Amazon Appstore submission or deployed build.
