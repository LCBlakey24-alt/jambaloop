# Animals, orchestral music and related-fact history — 10 December 2026

This is a **bounded source review**, not a claim that the complete question bank has been checked. `public/content-date.js` is unchanged. No public release or deployment is implied.

## What changed

Added 26 original questions to the ordinary quiz/Board Race pools: 12 Animals and 14 Music; 23 multiple choice, one closest-number estimate and two ordering questions. All entries have a stable editorial ID, category, difficulty, approved review status, verification/review date, source URL, evidence explaining the exact answer and `mayChange: false`. The questions concern stable anatomy, behaviour, instrument construction or notation, rather than current rankings or populations.

These topics were two of the smallest choice pools in the runtime inventory. Counts below come from `makeQuestions(topic, 10000, new Set(), format)`; they are selectable slots, not proof that every old fact throughout a topic is unique or verified.

| Topic | Format | Main before this change | After |
| --- | --- | ---: | ---: |
| Animals | Choice | 95 | 106 |
| Animals | True/false | 48 | 48 |
| Animals | Estimate | 30 | 30 |
| Animals | Order | 30 | 31 |
| Music | Choice | 95 | 101 |
| Music | True/false | 46 | 46 |
| Music | Estimate | 30 | 31 |
| Music | Order | 30 | 31 |

Music receives twelve new choice facts while six existing rewording slots are collapsed into four related-fact families. None of the old questions or stored IDs is deleted. There remain other thin topics, and this increment does not reach the longer-term 200+ target per topic.

## Source coverage and answer review

All 13 sources below were fetched and their relevant text read on 10 December 2026. The row-level evidence in `verified-depth-2026-12-10.js` records which statement supports each answer. A source URL alone was not treated as verification. Distractors were checked against the question's scope, including the distinction between harp note labels and pedal pitch, a cello's G string versus G major, winter versus summer dormouse nests, and adult versus larval beetle behaviour.

| Source | New question ID suffixes | Exact facts checked |
| --- | --- | --- |
| [Woodland Trust — Stoat](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/animals/mammals/stoat/) | `stoat-tail-tip`, `stoat-ermine` | Tail tip remains black; white winter fur is ermine. |
| [Woodland Trust — Badger](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/animals/mammals/badger/) | `badger-bedding`, `badger-latrines` | Carries old bedding under chin; communal droppings areas are latrines. |
| [Woodland Trust — Otter](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/animals/mammals/otter/) | `otter-prey-sensing`, `otter-spraint` | Sensitive muzzle whiskers help detect prey; scent droppings are spraints. |
| [Woodland Trust — Hazel dormouse](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/animals/mammals/hazel-dormouse/) | `dormouse-winter-ground`, `dormouse-development` | Hibernates at ground level; birth → grey fur around day 12 → eyes around day 18 → foraging around week three. Order question does not require exact growth dates. |
| [Woodland Trust — Stag beetle](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/animals/beetles/stag-beetle/) | `stag-beetle-larval-food`, `stag-beetle-jaws` | Larvae eat decaying wood; males use enlarged jaws against rival males. |
| [Woodland Trust — Pine marten](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/animals/mammals/pine-marten/) | `pine-marten-throat`, `pine-marten-bilberries` | Pale-yellow throat patch; summer bilberries can turn droppings blue. |
| [Philharmonia — Flute](https://philharmonia.co.uk/resources/instruments/flute/) | `flute-sections`, `modern-flute-material`, `piccolo-octave` | Three main concert-flute sections; most modern concert flutes are metal; piccolo sounds one octave above notation. |
| [Philharmonia — Oboe](https://philharmonia.co.uk/resources/instruments/oboe/) | `cor-anglais-relative` | Cor anglais is the oboe's larger, lower relative. |
| [Philharmonia — Bassoon](https://philharmonia.co.uk/resources/instruments/bassoon/) | `bassoon-digits`, `contrabassoon-pitch` | Technique uses all ten digits including thumbs; contrabassoon sounds one octave lower. |
| [Philharmonia — Harp](https://philharmonia.co.uk/resources/instruments/harp/) | `harp-little-fingers`, `harp-red-strings` | Standard technique omits little fingers; C strings are red. |
| [Philharmonia — Violin](https://philharmonia.co.uk/resources/instruments/violin/) | `violin-bow-frog`, `violin-open-strings` | Held end of bow is the frog; open strings ascend G3, D4, A4, E5. |
| [Philharmonia — Timpani](https://philharmonia.co.uk/resources/instruments/timpani/) | `timpani-pedal` | Foot pedal changes pitch. Unrelated template text about strings on that page was not used. |
| [Philharmonia — Cello](https://philharmonia.co.uk/resources/instruments/cello/) | `cello-full-name`, `cello-body-woods`, `cello-sul-g` | Violoncello is the full name; traditional spruce/maple construction; `sul G` stays on the G string. |

Animal IDs use the prefix `wildlife10-`; music IDs use `orchestra10-`. Subject/property searches across the existing banks found no earlier version of these 26 new facts. Automated checks still cannot prove there are no subtly reworded duplicates elsewhere. Every new question has a 1–6 level; this small pack has all six levels overall but does not claim a newly balanced six-level spread within each topic.

## Confirmed repetition and compatibility fix

The old related-fact helper did not recognise, for example, a saved phone hash for “A standard violin has how many strings?” when checking “How many strings does a violin have?”. This was reproduced against main `39e2bed`: old helper returned false, updated helper returns true. Both are the same four-string fact.

Four manually reviewed Music families now share an existing opaque question ID, and each accepts every old raw wording and hash as already seen. Quiz, mixed race and dice-level board selection use the existing helper; no new account, storage format, timer or engine was introduced. When all fresh content is exhausted the existing shuffled reuse applies; this change does not add oldest-first ordering to the exhausted pool. Rewording variants stay in the source for compatibility; a generated deck contains one variant per family.

| Family | Wording variants | Checked source |
| --- | ---: | --- |
| Standard violin has four strings | 3 | Philharmonia violin guide above, “There are four strings”. |
| Vivaldi composed The Four Seasons | 3 | [Britannica — The Four Seasons](https://www.britannica.com/topic/The-Four-Seasons-by-Vivaldi), by music historian Betsy Schwarm; identifies the four violin concerti and Antonio Vivaldi. |
| Freddie Mercury fronted Queen | 2 | [Queen's official Freddie Mercury biography](https://www.queenonline.com/freddie_mercury); names him lead vocalist and records his 1991 death. |
| Beatles originated in Liverpool | 2 | [Britannica — The Beatles](https://www.britannica.com/biography/the-Beatles), formation and early-years sections. |

Those three additional sources were also fetched and read on 10 December. Ten existing question rows were rechecked for these four facts. Five additional existing clues were spot-checked against the new sources: badger scientific name *Meles meles*, badger sett, otter holt, oboe double reed, and concert harp's 47 strings/seven pedals. Those spot checks did not modify the original banks or their verification dates.

Questions about Mercury's birth name, the Beatles' “Fab Four” nickname and violin string tuning remain independent: sharing a performer, instrument or answer is insufficient evidence of a duplicate fact. Chess families retain their original FIDE source and IDs; Music is never attributed to FIDE. The broader grade regression exposed inconsistent pre-existing grades among the newly related rewordings. These variants now use the existing tiered authoring: violin level 1, Beatles level 2, Queen and Vivaldi level 3. The level test was retained unchanged, and the authored-grade audit now compares all variants using the reviewed fact ID so a conflicting grade is caught deterministically. That audit also exposed a pre-existing chess knight-movement choice variant at level 2 while its original Board Race counterpart is level 3; the variant now matches level 3. The existing chess race test also assumed a 160-row random sample must include every family in a 196-row bank. Full quiz decks still require exactly one per family; a sampled race correctly requires at most one. One further sourced Easy flute question keeps Music at its required minimum of 30 distinct Easy choices after removing the repeated-fact advantage.

## Verification and limitations

- Baseline targeted content tests passed before editing.
- Node 22 targeted pack and related-fact regressions: 8/8 passed. They exercise every new question through ordinary quiz and matching dice-difficulty draws, correct answers/options/ranges, unseen-first selection, all legacy family hashes and exhausted-pool reuse. They also check quiz/race deduplication, board history and unrelated-fact separation.
- `questionAudit()` returns no errors for the aggregate verified catalogue.
- The first broader 27-file content/question run was 126/128. It caught the related-family grade conflict described above, plus a November Easy-replay assertion that capped the entire Music estimate pool at exactly ten. The owner-requested new flute estimate deliberately raises that supply to eleven, so this assertion now accepts growth while still requiring every original November addition, minimum prior supply, two fresh five-question games, strict Easy levels and safe exhaustion. This is a test expectation update for authorised new content, not a disabled test. The full-suite integration also identified a separate source-ledger registry, now updated for the new multi-format pack, and two old Board Race tests that assumed all growing level-1/6 pools must fit twelve draws. Those tests now draw to the first repeated fact within a bank-derived bound, require the exact requested difficulty, and require all original/reviewed facts before repetition. No content is moved to an easier grade merely to satisfy a size cap. Final targeted rerun: **28/28 passed** across `choice-depth-1`, `content-v5`, `question-level`, `related-trivia-facts`, `verified-depth-december10` and `verified-easy-replay` under Node 22. All **6 source-ledger checks passed** in the integration run after registry repair. The broader 27-file run was 127/128 before the fixed twelve-draw assertion was rerun; that affected test is included in the final 28/28. Full-project combined validation belongs to the parent change/release report.
- Structural and selection tests are not independent factual verification or a human group playtest. The factual review is the bounded source reading described above.
- This does not certify every older question, resolve every historical rewording cluster, or change content in Rare Find/Top Answers/Brain Ladder. Future work should deepen the remaining smallest topics and review more duplicate families in similarly bounded batches.

## Follow-up full-suite integration review

The full suite found one more twelve-row cap in `mix-depth-2026-12-09.test.js`. Its Board Race assertion now requires every original/reviewed level-6 fact before the first repetition, within a bank-derived bound, instead of limiting Music to twelve facts. The existing mix-band, graded-content and race-reachability assertions remain. Other cap assertions were inspected: Sports and the two December 8 packs cover unaffected categories/tiers; the twelve-pass `depth-cells` loops are repeated duplicate-detection samples, not supply limits.

All **204** numeric-distractor identity tuples were compared with an isolated source snapshot of main `39e2bed`. Exactly one differs: Grid Gambit's level-1 “How many strings does a violin have?” still answers “Four”, but now uses the related-family history ID `q1-6d0b3b05` instead of its individual-wording ID `q1-c44731de`. This is the intentional, backward-compatible family mapping described above. The numeric identity regression retains its original golden hash and permits only that exact before/after tuple, exactly once; it still rejects any other changed prompt, answer, level, identity or row count.

Follow-up validation under Node 22: all 6 numeric-distractor tests passed; all 4 targeted Board Race tests passed across the December 9 mix, Sports and both December 8 packs (`--test-name-pattern="Board Race"`). Other tests in those four files were not rerun by that targeted command.
