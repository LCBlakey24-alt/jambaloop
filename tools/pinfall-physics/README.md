# Pinfall Party: weighted Classic physics lab

This is a **standalone experiment**, not a change to any playable mode. Nothing in the server, TV or phones imports it, and the live scoring, controls, modes and 2D simulator (`public/strike-sim.js`) are untouched. Its Rapier dependency lives only in this folder's `package.json` (Apache-2.0, free); nothing is added to the game's root dependencies, and the root `npm test` does not run these files.

From the repository root:

```sh
npm ci --prefix tools/pinfall-physics
npm test --prefix tools/pinfall-physics          # verify.mjs: 10 checks, about 20 s on an idle machine
node tools/pinfall-physics/batch.mjs --seeds 40  # the mixed-shot table (a few minutes)
node tools/pinfall-physics/guarantee.mjs         # can any repeatable input always strike?
node tools/pinfall-physics/balance.mjs --mapping meters   # (or --mapping live) the 385-setting meter grid
node tools/pinfall-physics/converge.mjs '{"s":{"approach":960,"impact":960,"scatter":960}}'  # step-size check
node tools/pinfall-physics/bench.mjs             # cost per throw; run it alone
```

`PINFALL_RAPIER=deterministic` before any of them swaps in `@dimforge/rapier3d-deterministic-compat` (Rapier's cross-platform-identical build). The batch and guarantee scripts accept `--engine baseline` to run draft #316's original `simulate.mjs` (c58a24e) for comparison: first `git show c58a24e:tools/pinfall-physics/simulate.mjs > tools/pinfall-physics/baseline-c58a24e.mjs` (not committed).

## Files

| File | What it is |
| --- | --- |
| `simulate.mjs` | The rigid-body world: one 6.35 kg ball (or many, for Pin Storm benchmarks), up to 105 pins (0.381 m, 1.59 kg, centre of mass 0.148 m), one continuous lane and pin deck, V-shaped gutters, kickbacks, the real pit edge 0.868 m behind the head pin. Fixed steps of 240 Hz rolling, 480 Hz at impact and 240 Hz while pins scatter, counted on an integer 960 Hz clock; ends when everything is still, at the pinsetter sweep 4 s after the first contact, or at the 12 s cap. Seeded house variation (`houseFor`, `jitterRack`). |
| `inputs.mjs` | `labLaunch` (spot, aim, power, release → launch) and `launchFromMeters`, one proposed mapping from the live meters. |
| `shots.mjs`, `batch.mjs` | The 31 mixed shots and the seeded batch that reports strike rate, average pins, spare conversion, settle time and leaves. |
| `guarantee.mjs` | Searches every Pick combination and the best Standard line at perfect and maximum power for a guaranteed strike. |
| `balance.mjs`, `compare.mjs` | Draft #316's grid and its 2D-versus-weighted comparison, kept for before/after. |
| `converge.mjs`, `bench.mjs` | Step-size convergence and cost. |
| `verify.mjs` | Regression checks (seam, grazing, rail, curve, determinism, second ball, bounds, no guarantee). |

Results, fixes and the integration plan: [docs/PINFALL_PHYSICS_LAB_2026-12-22.md](../../docs/PINFALL_PHYSICS_LAB_2026-12-22.md). Everything here is a desktop Node result with synthetic inputs, not a Render, Fire Stick or real-player result. See [issue #306](https://github.com/LCBlakey24-alt/jambaloop/issues/306).
