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

## Local operator practice (not a new public game mode)

Run `npm ci --prefix tools/pinfall-physics`, then `npm run practice --prefix tools/pinfall-physics`, and open `http://127.0.0.1:4179/` on the same computer. The service only listens on loopback, uses exact same-origin requests, and does not join any Jambaloop rooms. A dedicated three-frame sandbox shares the production frame scoring rules while simulating and scoring exclusively on this local server. The green power zone follows normal aimed direction; undershooting bends left, overshooting bends right, increasingly with the miss. This is a bounded lateral-acceleration approximation rather than a measured oil/rotation model. The full physical ball and pin masses never change. The actual remaining pin positions carry into the second delivery (including moved upright pins after a zero-pin ball), and a time-cap/failure cannot record a result. Retrying a revision cannot add a second score. The browser draws the server's timestamped recorded poses in a flat lane at approximately 30 samples/s, supports timed release, manual calibration, replay/skip and a reduced-motion manual alternative. No new client physics library or production dependency.

Run `npm test --prefix tools/pinfall-physics` for contracts and physical checks, or `npm run balance:practice --prefix tools/pinfall-physics` for the 385-input synthetic meter matrix. CI executes both, and syntax-checks the browser client. This PR deliberately does not alter any public game, Render deployment, Amazon build, large-rack or bumper modes. Pending: inspect fresh hosted results, calibrate power and strike diversity with actual results, genuine device and Fire Stick performance/audio, and only then consider a protected multiplayer preview using the production renderer and server room/reconnect model. The standalone practice is not yet evidence that the public game is ready for physical scoring.
