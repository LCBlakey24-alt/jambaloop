# Gameplay mathematics and balance review

Date: 30 November 2026. Scope: existing scoring, survival placement, abrupt endings, question supply, the numerical effect of Quiz Race powers, and an independent check of the new card games' mathematical safeguards. The card games also have separate rules, balance probes and engine tests.

## Changes made

### Quiz Race: movement now obeys the speed cap

The speed display and rules engine's `raceSpeed` capped a kart at 2.6 times its ordinary speed, but `raceMovement` integrated the uncapped boost. Combining an armed boost with a final-sprint answer could produce an initial underlying speed of 3.25 in Quiz Race or 3.85 in Symbol Dash while the public speed still said 2.6. This gave stronger hidden movement than the intended cap.

Movement now integrates the same bounded speed. The fading effect is split at any speed-cap crossing and the area of each constant or linear section is calculated exactly. Splitting a one-second interval into smaller simulation ticks gives the same distance. The separate small slipstream bonus remains as authored.

Regression evidence: `test/race-movement-balance.test.js` failed all three new tests before the fix. It now checks an independently calculated area, numerical integration across positive and negative effects, interval splitting, and actual boosted quiz/symbol answers in the final sprint. Existing power, pause, replay and race tests are retained.

### More or Less: one shared mistake no longer ends a match early

Previously, if all remaining players chose the wrong answer (or missed it), the match finished immediately in a shared win. With two independent random guesses this outcome has probability 1/4; with three it is 1/8. These are illustrative blind-guess calculations, not measured player success rates.

The new rule keeps the current survivors in when everyone misses and there are scheduled questions left. Nobody scores for that miss, eliminated players stay out, and the next scheduled question is used. At the chosen question limit, multiple remaining players share the win. One remaining player still wins immediately.

This prevents a disappointing opening-question finish without making the match unbounded. The public reveal has explicit `reprieve` and `sharedFinish` fields; neither is disclosed during voting. Tests cover repeated misses, a fixed end to the selected length, stale answers and players who were already eliminated.

The old More or Less how-to video and guide recording taught the immediate shared finish, so they are no longer offered. The current illustrated guide uses its revised captions and optional device voice. The still-accurate short introduction, game music and title sound remain available.

### Survival placings: surviving longer outranks points earned before an earlier elimination

Way Off and Knockout previously used remaining lives, then points and pace, for their final player table. The winner was still a survivor, but an early knockout with a high score could take second place ahead of someone who survived longer and thereby receive more Game Night stars.

The shared `survivalOrder` comparator preserves the existing comparison between living players and ranks eliminated players by their elimination round. Players eliminated together share that survival placing, regardless of earlier point totals. The room's rankings, personal result and Game Night awards must all use this same comparison.

`test/survival-ranks.test.js` includes pure ranking checks and actual HTTP matches in which the earlier elimination has more points. It also checks a simultaneous elimination and the corresponding evening stars. Old states without an elimination round are tied rather than given an invented order.

Finished leaderboard rows carry the authoritative rank. The TV podium/reveal and winner banner use it, so they do not reconstruct conflicting positions from score labels. This also corrects the existing TV score ceremony's tendency to show a points tie even when the server had already settled a quiz by answer speed.

## Existing rules checked and preserved

| Area | Finding |
| --- | --- |
| So Close | Equal nearest guesses receive the same 100 points; exact guesses receive 200. The result is not decided by submission order. Existing HTTP tests cover both and staged privacy. |
| Way Off | Missing guesses are eliminated before measuring the furthest submitted guess. If nobody guesses, nobody is eliminated. At least one player is retained. Larger rooms remove up to a quarter on an ordinary answered round. Equal distances use the existing answer-time tiebreak. |
| Knockout | Players begin with three lives. A question that would eliminate everyone spares the remaining players; the ladder reaches a closest-number decider after six levels. This prevents a zero-survivor finish. The decider's existing distance/time rule is preserved. |
| Game Night | Competition ranks support shared places: 1, 1, 3 rather than pretending a tied pair are first and second. A shared winner receives three stars. Quiz Race retains authoritative distinct finishing positions. |
| Bank | The 20/30/40 targets are reachable within the standard deck. A pair ends the run; a Joker wipes the player's bank. Banking stops at target minus five. These established rules were not changed. |
| Question difficulty | Selection filters by the chosen authored band before using replay history. An exhausted Easy pool recycles Easy material; it does not silently select Hard questions. Settings reject empty selections and shorten available round choices for a thin pool. |

## New card games: bounded play and fair placements

Relic Riot's opening protection caps health lost to each rival at two per turn during the first lap. With four seats, a player can therefore lose at most `3 × 2 = 6` health before their first turn; starting at 12 guarantees they get to act. Shield absorbs attacks before health, but the storm ignores shield and grows by one each lap from lap 9. A lap-20 storm deals 12 damage, so even repeated healing cannot keep a match running beyond that lap. These are mathematical bounds on completed play, not a time limit: a human can still pause over a decision. Chain grants at most three card plays in one turn.

An independent review found that Relic Riot correctly groups simultaneous storm knockouts into shared competition places. If the final heroes fall together, they share first; earlier knockouts remain below them. Colour Circuit resolves a last-card draw penalty before the finish, handles two-player Skip/Reverse consistently, and conserves the 104-card deck when recycling discards. Its 400-turn limit and empty-pile full-table pass rule provide explicit endings with fewest-card shared places.

The final Relic probe ran 3,600 seeded matches across three player counts and three software policies. All finished within 13 laps, and none knocked out a hero before their own first turn. Median match lengths varied from 12–18 total turns with two seats, 17–23 with three, and 24–29 with four. This is useful for detecting stalls and impossible outcomes, not predicting family playing time.

The hero results remain sensitive to policy. At four seats, random legal choices gave fractional winner shares of 22.1%, 23.5%, 30.2% and 24.2%; a tactical policy favouring low-effective-health targets gave the shield hero 47.5%. A defensive policy instead favoured the card-drawing hero at 33.3%. These are not equal-strength guarantees or an optimal-strategy analysis. A family session should compare target choices, whether Chain feels clear, starting-seat advantage in duels and the wait after elimination before further tuning. The complete rules and method are in `docs/RELIC_RIOT_RULES_2026-11-30.md` and `docs/COLOUR_CIRCUIT_RULES_2026-11-30.md`.

## Bank probability: deliberately risky, not a 50/50 coin toss

With two Jokers and a fresh non-Joker opening card, 53 unseen cards remain. An Ace gives 48 higher cards, three equal Aces and two Jokers: a Higher call succeeds with probability 48/53, about 90.6%. From a seven, the better of Higher and Lower succeeds on 24/53, about 45.3%. Later probabilities depend on the cards already exposed.

Therefore the final five cannot be assigned one universal success probability, and successive draws are not independent. Banking, replacement, rank and Joker count matter. The current rules create a genuine risk of losing a large bank and long matches; that is an intentional feature requiring family playtesting before changing targets or Joker strength. No unmeasured claim about average game duration is made here.

## Difficulty and replay supply snapshot

The following counts came from the live selectors on this branch, using Mixed Bag with Christmas included and no previous-question history. Quiz questions are deduplicated by the selector's fact identity. Quiz Race's selector is capped at 160, so those entries are a sufficient selected pool, not the total authored bank.

| Selected band | Multiple choice | True/false | Estimates | Ordering | So Close including fallback | Quiz Race selected pool | More or Less |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Easy, levels 1–2 | 473 | 232 | 76 | 84 | 78 | 160 | 24 |
| Medium, levels 3–4 | 471 | 223 | 48 | 39 | 67 | 160 | 13 |
| Hard, levels 5–6 | 248 | 148 | 22 | 18 | 73 | 160 | 16 |

`questionLevelAudit()` returned no missing, invalid or conflicting authored grades. Narrow combinations can be thin or empty: some specialist sports and screen topics have no Easy estimates or Medium ordering questions. The existing settings-options check handles this explicitly. The table does not establish that every Easy question feels easy to every age group; these are editorial grades, not observed answer-rate measurements.

## Practical next playtest

Use Easy and an untimed or generous answer window for the first family session. Record which question wording needs explanation, how long eliminated players wait, whether the new More or Less reprieve feels fair, and whether a Bank match becomes too long with two Jokers. Tune from those observations while retaining the verified mathematical safeguards above.

## Validation record

- The focused suite passed **115/115 tests** after server integration: race movement, power-ups, replay, league, symbols, More or Less, difficulty, rankings, result presentation, survival HTTP matches, Way Off, So Close, Knockout, Game Night recap and question supply/grades.
- Separate media checks verify that the retired More or Less film and guide take are not advertised while its valid intro, music and title sound remain.
- The card-table presentation suite passes **11/11 tests**, covering private hands, legal selections, escaped content, pending controls, shared results, the last played Relic card surviving later storm events, and no animation replay on hydration or reduced-motion updates. `scripts/card-table-browser.mjs` adds actual-room TV/phone, draw/keep, target/colour, duplicate-tap and complete-match checks to the Cards CI group. Its syntax is verified locally; actual browser execution requires the CI browser because this workspace has no usable Chromium binary.
- The full repository/CI result belongs in the release record; the targeted results above do not claim that unrelated features have been exhaustively tested.
