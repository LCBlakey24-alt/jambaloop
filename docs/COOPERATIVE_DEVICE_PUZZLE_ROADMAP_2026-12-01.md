# Co-operative device puzzles — design roadmap

**Creator direction:** 1 December 2026. **Status:** proposed design; no game engine, launcher entry, recordings or artwork are added by this document.

**Working title: Signal Panic.** This is a provisional name for the first concrete mission within the existing **Escape Together** proposal. It does not create a second planned game with the same split-clue mechanic. The creator's reference is the communication and tension of a bomb-disposal puzzle game; the puzzles, device, terminology, visual identity and scripts here are original proposals.

**Hook:** a strange device fills the TV, every phone holds a different part of the instructions, and the group must talk its way to a shared solution before the optional countdown runs out.

## Recommended next step

Start with **one untimed 2D module for two or three people**, using the worked example below. Test whether players understand what they can see, what they must tell one another and who can submit the answer. Follow that with one short three-module mission. This follows the current existing-game reliability and Relic Riot development work; it is a substantial future project rather than the next new launcher tile.

The first mission should use a colourful fictional unstable core or festival machine. It can give the suspense of making a device safe with symbolic controls, a pressure meter and an optional countdown. The failure presentation can be a brief cartoon puff and a readable result. The design does not use realistic explosive components, chemical recipes, wiring instructions or a commercial game's manual.

## Why 2D first

A flat illustrated device gives the TV enough room for large module labels, readable symbols and a shared progress display. Phones can use ordinary buttons instead of requiring precise dragging or camera rotation. The proposed initial art is layered SVG/HTML/CSS with restrained motion; the same visible state must remain understandable with motion and sound switched off.

After the communication loop works, a decorative 3D casing, camera move or animated prop could surround those same controls. That later layer must preserve the flat fallback and must not hide a clue on the back of a model. No puzzle should depend on a working WebGL context, rotating a device quickly or seeing a tiny moving detail. A physical Fire TV check is a release gate for that presentation work.

## Position in the existing portfolio

[Escape Together in the expansion roadmap](GAME_EXPANSION_ROADMAP_2026.md#next-wave-expansion--six-priority-concepts) already proposes private partial clues, connected puzzles, hints and an optional timer. Signal Panic supplies a specific first mission and a testable information contract for that idea. Later escape-room settings can reuse the proven module structure under the same game.

Brain Ladder already supplies individual logic challenges. This proposal's defining action is exchanging information that no single player possesses in full, while coordinating shared submissions. Bloodmoon's Night Ciphers are private optional individual puzzles within social deduction; this game gives everyone the same co-operative goal. Clue Circuit's planned word associations remain a separate design.

The current registry in [released-games.js](../released-games.js) and [public/game-config.js](../public/game-config.js) has no Escape Together or Signal Panic mode. Names and counts in older planning sections are historical snapshots.

## First mission and group size

The design target is **2–6 players**, all on one co-operative team. Validate two and three players first, then four and six before claiming that full range is supported. Each player needs one useful private clue packet; watching a progress bar alone is not a role.

| Players | Proposed clue distribution | Active modules |
| --- | --- | --- |
| 2 | Each module has two packets. Combine two related clues in one packet when necessary; the other packet must still be required to determine the answer. | One at a time |
| 3 | Give each player one of three required packets. Rotate the person submitting the final answer between modules. | One at a time |
| 4 | Open two modules. Each has two clue holders; one holder may receive a combined packet. Every player owns useful information. | Two |
| 5 | Open two modules with three clue holders on one and two on the other. Rotate assignments on the next mission. | Two |
| 6 | Open two modules with three clue holders each. The final module brings the whole team back together using reassigned packets. | Two |

The first full mission contains one module from each of the three families below. Solved modules stay solved. Use a deliberately scaled Message Mosaic variant as the shared final module:

- With two players, one packet translates its two symbols and the other gives their reading order. Choose distinct translated digits, so knowing the translations alone still leaves two possible codes.
- With three to six players, one player holds the reading-order packet and each remaining player holds a translation required for a different symbol. The code therefore has two to five symbols, respectively.

The final module consequently has exactly one required packet per active player. Its generator and tests must verify packet necessity separately at every count from two through six; having three named module families does not establish that enough useful clue packets exist. Its final action is a clearly labelled **Make safe** confirmation once all three modules are complete, with no undisclosed fourth puzzle.

Each active module has one **operator**, selected from its clue holders. Only that operator can submit its answer, so two phones cannot overwrite one another's choices. Everyone can discuss the answer. The operator also has a useful clue and can pass control explicitly to another connected clue holder. Control ownership is visible on TV and phones; no one needs to move physically to the TV or use the remote under time pressure.

For a larger group, extra participants watch until the next mission. Do not silently change the distribution or disclose active clues to a late joiner.

## TV and phone experience

### Shared TV

Show the device name, the selected time policy, the number of completed modules, pressure or mistake allowance, and large labelled panels. Each panel shows its public symbols, operator name, status and accepted public input. The TV can focus on one panel while keeping the others' statuses visible.

Private clue text, unused future modules, the solution, generation seed and answer-validation rules stay off the TV. Clues are shared by the people talking. The TV host's pause, help and reconnect controls do not confer access to another person's dossier.

### Every phone

Keep **Your clue** and its module label prominent. Beside it, show who currently operates that module and whether the room is paused or reconnecting. The operator gets the relevant simple controls: tap labelled tokens in order, select route stops, or enter a short numeric code. A clear review sentence precedes **Submit**. Draft edits have no penalty.

Use tap-to-select and tap-to-clear controls as the default. Dragging may be an optional convenience only. Retain the draft while an unrelated presence update arrives. After a refresh, the server's accepted module state and control ownership are authoritative; never automatically resubmit a previously pending answer.

A player with more than one clue packet sees a clear module selector and a count of the other packets, with only the current packet expanded. Current submit and pause status must remain reachable at 320×568 and in phone landscape. The first mission should not require reading a multi-page manual.

### Information contract

| Information | Server | Neutral TV/host | Player phone |
| --- | --- | --- | --- |
| Public module labels, controls, progress and accepted attempt | Full state | Visible | Visible where relevant |
| A private clue packet | Full state | Never | Assigned recipient only |
| Other players' clue packets | Full state | Never | Never unless a documented reassignment makes that player the recipient |
| Generation seed, full solution and future module details | Full state | Never during play | Never during play |
| Completion explanation | Full state | On an explicit solved-module recap or final result | Same revealed information |
| Player session credentials | Existing authenticated room state | No other player's credentials | Own session only |

The sealed recovery copy carried by the TV is opaque encrypted data, as in the existing room system. It must not become a second readable state endpoint.

## Three original module families

| Family | TV problem and phone controls | How information is split | Variety to test |
| --- | --- | --- | --- |
| **Relay Order** | Arrange four labelled pictograms into numbered slots; tap tokens to build and review the sequence. | Different phones have positional constraints. All assigned packets together determine one order. | Different symbols, relationships and slot counts, with a bounded solver checking each instance. |
| **Parcel Path** | Send an imaginary energy parcel through a small labelled network from Start to Home; tap the stops. | One packet names a required stop, another an excluded passage, and a third an order or route-length rule. | Different small networks and constraints. Enumerate legal paths to prove exactly one accepted route. |
| **Message Mosaic** | Enter a short code for a sequence of labelled imaginary symbols. | Separate packets translate different symbols; another packet supplies the reading order. | Shuffle the original symbol vocabulary, mapping and order. Keep the required translation fragments on different phones. |

These are puzzle families, not a promised bank of hundreds of authored levels. Parameter combinations should be reported as generated variants, separately from authored templates and missions. A long number of possible seeds does not by itself establish replay value.

For the first mission, modules are independent and their clues are available from the start of their active batch. Later linked modules may use earlier public outputs, but their dependency graph must remain acyclic and every required clue must be reachable before its answer is needed.

## Fully worked paper prototype: Relay Order

The TV shows four slots numbered **1, 2, 3, 4**, and four pictograms with permanent text labels: **COMET, KEY, LEAF, MOON**. Its public instruction is: “Use each token once.” Colour and sound provide no information.

| Recipient in a three-player prototype | Exact proposed clue |
| --- | --- |
| Player A | “KEY goes immediately before LEAF.” |
| Player B | “MOON goes immediately after LEAF.” |
| Player C | “COMET belongs in slot 1 or slot 2.” |

The group combines A and B to obtain the consecutive block **KEY, LEAF, MOON**. There are two possible placements: `COMET–KEY–LEAF–MOON` or `KEY–LEAF–MOON–COMET`. C rules out the second placement. The operator reviews and submits **COMET–KEY–LEAF–MOON**.

For two players, give A and B together to one phone and C to the other. Neither phone can uniquely solve the public puzzle on its own.

This example was checked by enumerating all **24** permutations. A alone leaves 6 candidates, B alone leaves 6, and C alone leaves 12. A+B leaves 2, A+C leaves 3 and B+C leaves 3. All three clues leave exactly **one**. Removing any required packet restores ambiguity. This is a design calculation, not a claim that a production puzzle generator has been implemented or tested.

The first hint can say “Look for two clues that describe the same token.” The second can say “KEY, LEAF and MOON form a consecutive block.” A final **Show solution** help action gives the answer and records that the module was completed with assistance. Reading difficulty and logical difficulty should be tuned separately.

## Difficulty, time and failure

**Start first-time players in Practice with the timer off.** Practice allows unlimited attempts and hints. Explain the controls through one worked action, then give a different seed for the playable example.

For the first timed prototype, offer **10, 15 or 20 minutes**, with 15 minutes as a provisional starting point. The host can also choose no timer. These are playtest candidates, not measured completion-time claims. Keep puzzle difficulty independent from time: Easy uses fewer symbols and direct constraints; Medium introduces an additional relationship; Hard increases the reasoning depth without relying on tiny text, memory alone or faster reactions.

Proposed standard rules:

- A valid but wrong submitted answer adds one pressure mark. Three marks ends the mission. Practice has no such end condition; an Easy preset can allow five marks.
- A malformed, unauthorised, stale or duplicate network request never counts as a wrong puzzle attempt. The player must have deliberately confirmed a current answer.
- A wrong answer reports that the complete attempt did not work. It does not reveal which individual digits or slots were correct unless a chosen hint explicitly supplies that help.
- Hints are available without a second time penalty. The result records the assistance level; it does not shame an individual player or invent a competitive rank.
- Pause is available to the host/captain and is visible to everyone. Inputs are disabled while paused, and both countdown and transient presentation stop.
- On failure, offer **Continue practising this device** with the solved modules preserved, or **New mission** with a fresh seed. Continuing is marked as practice; it does not silently become an unassisted timed victory.

The outcome is shared success or a shared practice/failure result. Display solved modules, elapsed active time, mistakes and hints. There are no personal speed points, because racing to submit would undermine communication. Any future Game Night award needs an explicit co-operative result definition before integration with existing individual ranking code.

## Disconnections and clue reassignment

Use stable room player identities for assignments, rather than connection IDs. A sleeping phone returns to its original dossier, module state and authority. A TV refresh restores the same module instances rather than dealing new clues.

After the existing presence mechanism declares a required clue holder disconnected, pause the mission automatically and show whose connection is missing. Avoid a frame-by-frame network-quality judgement. The host can wait, end the mission, or deliberately choose **Continue with fewer players**. That last action shows which clue packet will move and requests a connected recipient before resuming.

Reassignment increments the module's authority revision and revokes the old player's operator rights. It never posts the missing packet to the neutral TV or to every phone. If the original player returns, they see the new assignment and cannot submit a queued old action. They can continue as a participant with current authorised information; a later explicit reassignment can restore a role. Mark an assisted/reassigned run in the recap rather than claiming that information was never shared.

If only one connected player remains, keep the co-operative mission paused or allow an explicit switch to solo practice. In solo practice all remaining clues may be given to that authenticated player; this changes the mode and the result label. Do not quietly reveal everyone else's clue text as a reconnect fallback.

This design uses Jambaloop's existing TV-held sealed recovery. It does **not** promise cross-day saved campaigns or recovery after the TV's copy is lost or expires. A later long-form escape adventure would need its own storage decision.

## Engine and recovery requirements

Generate each module from an original, versioned template on the server. Keep its seed and solver data server-private. Store the actual generated instance, assignments and accepted answers as plain room data so restoration does not regenerate a different puzzle under newer code.

The generator must reject a candidate unless all these invariants hold:

1. The combined public facts and assigned private clues have exactly one accepted answer.
2. Every required packet materially reduces the solution set: removing any one assigned packet must leave at least two possible answers. No single recipient's authorised information determines the whole answer. Check the actual recipient grouping, including combined two-player packets, rather than checking individual written clues alone. Exercise each supported count from two through six for the final Message Mosaic module and each allowed active-batch distribution for earlier modules.
3. Every active player has a useful packet, and every packet has a recipient. A missing recipient cannot create an unwinnable live module.
4. Every solution is expressible with the visible controls, including the text-only interaction path.
5. Dependencies are acyclic and all required information is reachable.

Bound generation attempts and fall back to a reviewed template instance if candidates fail validation. No runtime AI or external service is required. Public IDs must not encode a reversible secret seed.

Commands need the game ID, module ID, current authority revision and an idempotency token. The server validates recipient/operator rights, phase, deadline and answer before applying one outcome. Two simultaneous final submissions must produce one terminal result. A retry must not spend pressure twice or replay a success award.

Use explicit field allowlists for every TV/phone snapshot and stream. Test an unauthorised phone, the host and a reconnecting player as well as the intended recipient. Logs and diagnostics can record template IDs and result status, but not private packets, solutions or credentials.

The recent [private-action recovery fix](PARTY_DEPTH_AND_RECOVERY_RELEASE_2026-12-01D.md) matters here: private changes must invalidate the sealed-copy cache even when the public revision does not change. Keep the ordered `keepRevision` behaviour. New deadlines must be re-armed in `resumeTimers` in [server.js](../server.js); paused remaining time, active elapsed time, operator assignments, hints and pressure must survive a restore. Follow existing outage compensation rather than restarting a full countdown on every reconnect.

## Artwork, audio and accessibility

Use one original illustrated device, three recognisable panel silhouettes and large reusable symbol tiles. Text labels accompany every pictogram; shape, numbering and wording carry the puzzle independently of colour. Test greyscale, high zoom, keyboard operation and a screen reader. Minimum touch targets and visible focus must be verified on the actual phone layouts.

Sound is optional atmosphere: an introductory line, module completion, a chosen warning and the final result. Private dossiers remain readable and are never read aloud through the TV. Public captions convey every necessary event. No flashing countdown, sudden unavoidable alarm, audio-only clue or compulsory rapid tapping belongs in the first mission. A calm presentation setting can reduce the pressure effects while keeping the same puzzles.

Record final scripts only after the rules and on-screen captions settle. This roadmap does not allocate voice credits or commission art; the existing game's current audio batch is a separate task.

## Milestones and acceptance gates

| Milestone | Concrete deliverable | Evidence needed to proceed |
| --- | --- | --- |
| 1. Paper communication test | One printed/shared Relay Order board and separate clue slips | New players can explain their clue and agree on the unique answer; observe who dominates or becomes idle. |
| 2. Private engine prototype | One versioned family, solver, command validation and filtered views outside the launcher | Unique-solution and packet-necessity checks over a documented seed sample; wrong-user, stale-action, retry and terminal-state tests. |
| 3. First TV/phone slice | One 2D module, practice, operator handoff, hints, pause and real reconnect | Real two/three-phone session; no clue leak, lost draft or inaccessible submit control. |
| 4. Small complete mission | Three families, time controls, pressure and shared recap | Two/four/six-person playtests; measured learning time, active participation, completion time and hint use. |
| 5. Release candidate | Original art and accurate guides, optional recorded public cues, full recovery coverage | Full test suite, responsive browser checks, physical Fire TV/remote and phone sleep tests; reviewed PR and separate deployment verification. |
| 6. Presentation expansion | Optional 3D casing or additional settings and mission packs | Flat fallback remains equivalent; no new readability or performance regression; fresh puzzle structures add replay value. |

The first full mission should be completed and reviewed before committing to a large campaign. Record how often each person speaks, how long they wait for meaningful information, whether one player can solve everything, and why groups use hints. Use those observations to change clue distribution before adding decorative complexity.

## Sources and provenance

- Creator's 1 December 2026 request: fictional device-disposal puzzles with different hints, numbers and codes on player phones; substantial future development.
- [Existing expansion roadmap](GAME_EXPANSION_ROADMAP_2026.md), [room recovery design](ROOM_HANDOVER_2026-11-29.md), [current private-action recovery release](PARTY_DEPTH_AND_RECOVERY_RELEASE_2026-12-01D.md), and the current source files linked above establish the project context.
- [Keep Talking and Nobody Explodes — official press kit](https://keeptalkinggame.com/presskit/sheet.php) identifies the requested reference. It is contextual inspiration; the proposed module wording, worked example and mechanics in this document were authored for Jambaloop. No third-party assets or manual content are included.

All timings, names, role counts and art treatments above are design proposals until implemented and tested. This brief adds no playable game and makes no claim that new images, videos or audio already exist.
