# Standard question clock

**Updated 22 December 2026 (owner: "Needs longer on all question games, need 30 seconds minimum").** Every question gives people at least **30 seconds**. New question-based rooms start at 30, no shorter time is offered, and an explicit longer time, or Off wherever that game supports it, still wins.

A 15- or 20-second question time chosen before this is lifted to 30 wherever it turns up: an old browser tab, a saved setup, a Game Night playlist, or a lobby or game carried through a deploy. A question whose clock is already running during that deploy finishes on the clock it started with. The Quick preset and Game Night's Brisk pace, which used 15, now use 30.

The rule lives in `public/play-controls.js`: `STANDARD_QUESTION_SECONDS` is the minimum as well as the default, `questionTime()` does the lifting, and a stage where people answer a question is declared with `question(...)` rather than `field(...)`. Declare any new question stage the same way.

## Covered

- Shared quiz questions: Classic, Spin the Wheel, Board Race, Dice Rally, Knockout, Team Showdown and the So Close/Way Off estimates.
- Racing is not covered. It became Symbol Dash only on [22 December](SYMBOL_DASH_ONLY_2026-12-22.md), with its own default of 4 seconds a symbol.
- Other answer phases: Grid Gambit questions (an expired question reveals with no points), More or Less choices, Rare Find answers, Tumble Tray Classic and Pot answers, Spotlight Wheel advice and contestant answer, Brain Ladder puzzles, and Top Answers poll/prediction.
- Existing Classic Turnbuckle bell: 30 seconds Standard, 45 seconds Relaxed. It does not change the length of the card-pick or Signature decision. The separate Move Match draft has no questions.

## Not covered

Whole-leg Catch Up and Don’t Look clocks, Hot Potato’s fuse, pitch/speech, drawing, card play, Tumble Tray's drop timer (choosing a chute), room/social voting stages and wrestling action timers aren’t interchangeable with per-question clocks. Don’t shorten those timers as part of an answer-default change.

## Regression checks

Ensure host setup, game switches, direct room creation and Game Night agree on defaults. Explicit 0/Off and longer durations still work, and nothing between 1 and 29 seconds reaches a question. A countdown should start on opening a question, not on choosing a Grid Gambit tile’s category or on another player joining, and expiry must not score a late answer. Bots should not end a question while a connected human still needs to answer.
