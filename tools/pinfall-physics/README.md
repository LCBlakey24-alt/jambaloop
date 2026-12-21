# Pinfall Party: weighted Classic physics lab

This is a **standalone comparison**, not a change to any playable mode. It is not loaded by the server or TV in production. Leave the live scoring, controllers and renderer unchanged while testing this lab.

From the repository root:

```sh
npm ci --prefix tools/pinfall-physics
npm test --prefix tools/pinfall-physics
node tools/pinfall-physics/compare.mjs
```

The lab uses [Rapier](https://www.rapier.rs/docs/user_guides/javascript/determinism/) rigid bodies at 120 Hz for one 6.35 kg house ball, an up-to-ten-pin rack (0.381 m high, 1.59 kg each), and a lane floor. Each pin has a flat base and a weighted set of rounded colliders; the solver uses the impact to move and rotate the entire pin, including pin-to-pin and floor collisions. Physics determines which pins stay standing. There is no fall animation or preselected split in the lab. The ten-second cap bounds the solver; `settled:false` is a rejection signal, not a result ready to score. Optional replay poses are calculated from the same throw and don't change the result.

Initial local checks: a deliberately aimed pocket throw clears ten pins while contacting fewer than ten directly; a centre impact and a glancing hit leave different racks; gutter and no-power rolls touch nothing. A 27-shot meter sweep settled all throws. A second sweep covered 385 combinations of aim, position and power (`node tools/pinfall-physics/balance.mjs`): after tuning low-speed deck damping and allowing up to ten simulated seconds, all 385 settled and 26 were strikes. Those are synthetic inputs, not a player strike-rate estimate. Perfect and maximum power each cleared 6 of the 55 generated racks at their setting. An alternate low-spin, lane-grip model increased maximum-power strikes and was not retained; maximum-power balance is not yet solved. This is a desktop Node benchmark, not a Render or Fire Stick result. The existing 2D simulator is lighter and supports big racks, bumpers, simultaneous volleys and other rules which the lab deliberately does not implement.

Next gate: compare a larger spread of real meter inputs and spare racks against the live game's control feel. Then wire an operator-only Classic preview to a server-owned throw result and sample pose frames for the TV and flat fallback. Compare phone, reconnect, replay, second-ball scoring, request latency under concurrent rooms and frame pacing on a physical Fire Stick before considering replacing Classic's existing simulation. Keep other bowling modes on their current solver. See [issue #306](https://github.com/LCBlakey24-alt/jambaloop/issues/306).
