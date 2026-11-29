# Future roadmap — Jambaloop usage, popular games and player records

**Status:** FUTURE DESIGN ONLY, updated 29 November 2026. This document adds no analytics, tracking, accounts, database, public leaderboard or paid service. It extends the existing [Issue #59](https://github.com/LCBlakey24-alt/jambaloop/issues/59) plan rather than creating a separate statistics project.

**Owner's direction:** Show how Jambaloop is being enjoyed: games played, questions answered, popular games, records and awards. Make the wheel and shelf easier to explore with useful **Top 10**, **Top 5**, **Most popular**, **New Game** and **Updated** labels. Jambaloop belongs to the wider Rookie Quest family, with the intended presentation **“Rookie Quest presents Jambaloop.”** The earlier goal of optional personal games-played and win records remains part of this plan.

## Two connected features with different purposes

| Feature | What it tells people | Does it require a player profile? |
| --- | --- | --- |
| Platform usage and discovery | How many eligible games were played, how many answers were submitted, which games are popular, and what is new | No. Public figures are aggregate totals without player identities |
| Optional My Stats and records | A player's completed games, individual/team wins, personal bests, achievements and recaps | Only if that player chooses a persistent profile; guest play stays available |

Game popularity can be developed before accounts. A popular-game badge describes use of the game, not the skill or identity of the people playing it. Public player records need their own eligibility and visibility choices.

## What visitors could see

The game wheel, shelf and expanded game panel could show a small **New Game** or **Updated** badge, or a measured rank such as **#3 this week**. A **Popular this week** collection could help a group pick its next game. The expanded panel explains the time window and what is counted; it can also link to a short update note.

Keep the title, player range, rules and Play action clear. Use at most one release-status badge and one popularity badge per tile, with readable text rather than colour alone. Update rankings between browsing sessions or on an explicit refresh; do not reshuffle the wheel while someone is selecting a game. Phones remain simple controllers during play.

An eventual public totals panel could say **Games completed** and **Answers submitted**. All displayed numbers must come from collected, eligible events. Earlier play cannot be reconstructed from visits, repository activity or estimates: show **“since [measurement start date]”** until there is a real history.

## What the numbers mean

| Metric | Proposed counting rule |
| --- | --- |
| Games started | One server-confirmed game instance reaching its first playable stage with the required players. Opening a tile, watching a guide or creating an unused room does not count |
| Games completed | One eligible game instance reaching its authoritative final result. An abandoned game stays a start, not a completion. Use this as the default public “games played” figure and label it clearly |
| Answers submitted / questions answered | One accepted response per player and question attempt. Eight players answering one shared question produce eight responses. Rejected input, repeated network requests, skips, blank replies and timeouts add none; editing the same response does not add another |
| Games-night sessions | A separate event containing one or more game instances. Do not add a session to its constituent games and call the sum “games played” |
| Individual or team results | Taken from the actual final rules for that game, with sole wins, shared wins and team wins distinguished. These belong to optional personal records rather than the anonymous popularity total |

A three-potato Hot Potato match counts as one game, a complete Quiz Race league counts as one game, and a Grid Gambit board counts as one game. An independently finished Marble heat counts as one heat/game; a rematch gets a new instance. Record these boundaries for every released mode, including standalone experiences, before collection begins.

Social votes, drawings, secret submissions and card choices are not quiz answers. If useful later, count those as separate action totals without storing their contents. Aggregate question counts need no chosen option, answer text or answer key. Private secrets, roles, hands, ballots and hidden prompts must never enter the statistics record.

Each accepted start, completion or answer has one counting identity. Refreshes, reconnects, server handovers and retries must update the same event, not create extra plays or achievements. Only a genuine new game or question attempt earns a new count.

## Honest popularity rankings

The following are **initial design settings to validate before release**, not claims about current traffic:

1. **Weekly view:** rank by eligible completed matches in the previous seven days, refreshed daily. Display the window dates and refresh time in Europe/London time. **All-time** is a separate view beginning on the actual measurement start date; never combine it with the weekly rank.
2. **Enough evidence:** initially require at least ten eligible completions from five separate games-night sessions for a game in the selected window. A session is a short-lived play context, not a verified unique person or household. Show Top 5 only when at least five games qualify, and Top 10 only when at least ten qualify. Hide popularity badges while the sample is too small.
3. **Fair inputs:** exclude development/staging rooms, automated tests, demos, tutorials, known bots and staff validation sessions. Count solo computer practice separately from multiplayer popularity. Confirm eligible completion through the game server and exclude impossible or suspicious bursts. A provisional cap of three completions per game, per session, per day can contribute to popularity; legitimate extra rematches can still appear in the accurately labelled overall usage total. Account creation must not be necessary to contribute.
4. **Ties:** equal eligible counts share the same rank, using 1, 1, 3 ordering. A boundary tie can include more than five or ten games; say **“Joint #5”** rather than silently breaking a tie or inventing a precise order. The **Most popular** label requires the same qualifying catalogue; use **Joint most popular** for tied leaders.
5. **Trustworthy labels:** Top 5, Top 10 and Most popular are different views of the same measured ranking, not hand-picked promotional awards. Editorial favourites may exist later but need a different label. A game with no qualifying data gets no popularity claim. If fresh data is unavailable, show the dated last valid snapshot only within a defined freshness limit, then hide the badge.

These controls reduce accidental inflation and obvious abuse without claiming to identify unique humans. Do not introduce persistent device fingerprinting, cross-site tracking or personal identity collection just to make a game rank.

## New Game and Updated badges

Release badges use reviewed release metadata and can be introduced independently of usage collection.

| Badge | Proposed rule |
| --- | --- |
| New Game | Visible for 28 days after that game's first public release, not from branch creation or a draft PR |
| Updated | Visible for 14 days after a meaningful player-facing release: new rounds or content, a rules improvement, a substantial visual refresh or a noticeable usability fix |

Store the game, actual release date, release/version reference and a short **What's new** note. Routine refactors, test edits and repeated deploys do not reset a badge. When both apply, New Game takes priority and the update note remains available. Badge expiry follows the dates automatically; it does not depend on how often a player visits. Durations can be adjusted deliberately after trying the design.

## Optional My Stats, achievements and public records

The earlier account proposal remains **private by default**. A willing player could keep completed games, accepted answers, sole and shared wins, team victories, per-game personal bests, recent results and an optional end-of-night recap. Joining with a room code must remain possible without registering. Offer profile setup between games, never during a timed action.

Later sign-in design can evaluate passkeys/email and the previously proposed Google or Microsoft options after reviewing security, privacy and cost. No provider or shared Rookie Quest login has been selected.

Achievements should recognise real milestones: a first completed match, a first win in a game, a new personal best or a verified total of answers submitted. Avoid punitive streaks, daily-play pressure and awards based on spending. Define each award clearly, count it once and distinguish changed rules or scoring versions where necessary.

Public personal records, TV introductions and share cards require separate, explicit opt-ins. A player could allow **“Alex — 8 wins from 20 completed Dice Rally games”** for one room while keeping the rest of their history private. Provide **Hide my statistics**, per-room controls and a way to withdraw a published record. Never publish emails, account identifiers, legal names or another player's private history.

A historical win rate is wins divided by comparable eligible finished matches for that mode, with the sample visible. **8/20 (40% historical)** does not mean a 40% chance of winning the next game. Keep individual, shared and team results distinct; do not combine unrelated scoring systems into an invented skill score. The first release should offer records and achievements, with no algorithmic “chance to win”. Even a later form guide needs a meaningful sample and clear limits; a proposed ten-match threshold alone cannot validate a prediction.

### Result rules for every game

| Result type | Planning rule |
| --- | --- |
| Individual competitive | Use server-authoritative final places and the game's actual win rule, including ties |
| Team competitive | Store team victories separately; define which participating members receive credit |
| Shared wins / draws | Distinguish joint first place from a draw or a sole win |
| Cooperative / no winner | Credit participation and collective completion, not a fictional individual victory |
| Host-only / spectator / early departure | Do not give playing credit just for controlling the TV; specify a participation threshold per mode |
| Aborted / deleted / incomplete match | No completion, win or completion-based award |
| Rematch / playlist / changed rules | One result per actual game; keep the event separate and record the relevant rules version |

Review the current released catalogue rather than relying on the old 18-game planning snapshot. Existing Game Night stars can remain their own in-session measure; lifetime awards must not silently reinterpret them.

## Guest play, privacy and retention

Guests can contribute eligible aggregate usage without receiving a permanent profile. Do not infer identity from a nickname, link people across Rookie Quest products, or attach old guest results to a new account automatically. Existing browser question history is for avoiding repeats and is not permission to upload a player's browsing or answer history.

The proposed retention approach separates the information needed for counting from what can be shown publicly:

- **Counting and abuse checks:** retain minimal event IDs, mode, outcome category, time and short-lived session keys for no more than 30 days initially, then remove the event-level/session links after reconciliation. Choose and document the final limit before collection begins. While these records can be linked, do not describe them as fully anonymous.
- **Platform totals:** retain non-identifying daily totals per game for weekly and all-time displays. Do not retain room codes, host/player keys, names, photographs, IP addresses or device identifiers in the aggregate record. Suppress small public breakdowns rather than exposing a particular group's activity.
- **Optional profiles:** store only the consented result history needed for My Stats. Offer deletion, export and withdrawal of public display. Agree a clear inactivity and retention policy before launch; deleting a profile must not leave a public record attached to that person. Properly non-identifying aggregate totals may remain without reconstructing their participation.

The operator must review the privacy notice, age-appropriate experience, access controls and collection choices before implementation. Authentication and personal statistics need their own security review. No analytics provider, account provider, database or paid plan is selected by this roadmap; favour a small first-party design and a realistic cost limit.

## Rookie Quest product identity

Jambaloop is a shared Rookie Quest product with its own game-show identity. The intended credit is **Rookie Quest presents Jambaloop**, as recorded in [the brand guide](ROOKIE_QUEST_GAMES_JAMBALOOP_BRAND.md). Public popularity figures refer to **Jambaloop games**, not combined traffic from Keeper, Forge, Worlds or other products.

Shared branding does not establish shared login, a shared database, linked accounts or permission to move player records between products. Any future Rookie Quest account system needs a separate decision, clear user choices and a migration plan. This proposal does not rename repositories, change domains or alter existing sign-in flows.

## Delivery order

1. **Definitions and release records:** agree each game's start, finish and award rules; confirm release dates; design quiet New Game/Updated badges and their expiry.
2. **Private aggregate pilot:** after reliability and phone QA, add only the agreed minimal usage counting. Verify retries, exclusions, retention and cost before showing numbers publicly.
3. **Measured discovery:** publish clearly labelled totals and weekly/all-time popularity only when the sample and freshness rules are met. Keep the familiar wheel usable and the ranking explanation accessible.
4. **Optional private profiles:** choose and review secure sign-in and storage, then add My Stats without changing guest joining.
5. **Achievements and chosen public records:** add positive milestones, opt-in TV spotlights and recaps after the eligibility and visibility rules are proven.

Before any phase ships, check duplicate/retry/restart handling, abandoned matches, true ties, team results, test/bot exclusions, ranking windows and tie cutoffs, badge expiry, privacy and deletion, and the TV/phone layout. These are acceptance criteria for future implementation, not tests or tracking introduced by this documentation change. [Room recovery](ROOM_HANDOVER_2026-11-29.md) and ongoing gameplay quality remain separate priorities.

**Publishing this plan does not switch these features on.** Implementation requires a separately scoped change and review of the actual release and hosting state.
