# Standard question clock

New question-based rooms default to **20 seconds per question**. This is a default, not a limit or a new scoring rule. An explicit timer setting, including Off wherever that game supports it, still wins. An existing room or saved playlist entry with an explicit setting keeps it. Game Night’s explicitly chosen pace can override the default.

## Covered

- Shared quiz questions: Classic, Spin the Wheel, Board Race, Dice Rally, Knockout, Team Showdown and the So Close/Way Off estimates.
- Racing is not covered. It became Symbol Dash only on [22 December](SYMBOL_DASH_ONLY_2026-12-22.md), with its own default of 4 seconds a symbol.
- Other answer phases: Grid Gambit questions (an expired question reveals with no points), More or Less choices, Rare Find answers, Tumble Tray Classic and Pot answers, Spotlight Wheel advice and contestant answer, Brain Ladder puzzles, and Top Answers poll/prediction.
- Existing Classic Turnbuckle bell: 20 seconds Standard, 30 seconds Relaxed. It does not change the length of the card-pick or Signature decision. The separate Move Match draft has no questions.

## Not covered

Whole-leg Catch Up and Don’t Look clocks, Hot Potato’s fuse, pitch/speech, drawing, card play, room/social voting stages and wrestling action timers aren’t interchangeable with per-question clocks. Don’t shorten those timers as part of an answer-default change.

## Regression checks

Ensure host setup, game switches, direct room creation and Game Night agree on defaults. Explicit 0/Off and custom durations still work. A countdown should start on opening a question, not on choosing a Grid Gambit tile’s category or on another player joining, and expiry must not score a late answer. Bots should not end a question while a connected human still needs to answer.
