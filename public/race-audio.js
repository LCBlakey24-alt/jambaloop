// Original, asset-free TV racing sound. No AudioContext or loop is created here:
// the host's Sound button supplies the shared, gesture-unlocked context.
export function createRaceSound() {
  let bus, engine, ctx, lastBoostAt = -Infinity;
  const stop = () => {
    if (!bus) return;
    engine?.stop();
    bus.disconnect(); // Cut any still-scheduled cue on mute, hidden tab, pause or exit.
    bus = engine = ctx = undefined;
    lastBoostAt = -Infinity;
  };
  function tone(type, from, to, length, level, delay = 0) {
    const now = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const volume = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, now);
    oscillator.frequency.exponentialRampToValueAtTime(to, now + length);
    volume.gain.setValueAtTime(.0001, now);
    volume.gain.exponentialRampToValueAtTime(level, now + .03);
    volume.gain.exponentialRampToValueAtTime(.0001, now + length);
    oscillator.connect(volume).connect(bus);
    oscillator.onended = () => { oscillator.disconnect(); volume.disconnect(); };
    oscillator.start(now);
    oscillator.stop(now + length);
  }
  function update(context, before, next) {
    const valid = context?.state === 'running' && next?.mode === 'quizrace' && next.race && !next.pausedAt;
    if (!valid) { stop(); return; }
    const live = next.phase === 'race';
    const same = before?.mode === next.mode && before.code === next.code && before.game === next.game;
    const flag = same && before.phase === 'race' && ['race-standings','finished'].includes(next.phase);
    // Allow a flag to ring under the replay's opening hold, but never run live-snapshot engine audio over replay.
    if (!live && !flag) {
      if (!bus || !engine && same && ['race-standings','finished'].includes(next.phase)) return;
      stop(); return;
    }
    if (ctx && ctx !== context) stop();
    if (!bus) {
      ctx = context;
      bus = ctx.createGain();
      bus.gain.value = 2.5; // heard over the music
      bus.connect(ctx.destination);
    }
    const now = ctx.currentTime;
    if (flag) {
      if (engine) { engine.stop(); engine = undefined; }
      for (const [i,hz] of [392, 523.25, 659.25].entries()) tone('triangle', hz, hz, .18, .045, i * .105);
      return;
    }
    if (!engine) {
      engine = ctx.createOscillator();
      engine.type = 'triangle';
      const volume = ctx.createGain();
      volume.gain.value = .023;
      engine.frequency.value = 84;
      engine.connect(volume).connect(bus);
      const source = engine;
      source.onended = () => { source.disconnect(); volume.disconnect(); };
      source.start();
    }
    const racers = next.race.racers ?? [];
    const speed = racers.find(racer => Number.isFinite(racer.speed))?.speed ?? 1;
    engine.frequency.setTargetAtTime(84 + Math.min(90, Math.max(0, speed * 24)), now, .16);
    if (!same || before.phase !== 'race' || before.pausedAt || now - lastBoostAt < .4) return;
    const old = new Map((before.race?.racers ?? []).map(racer => [racer.id, racer.power]));
    if (racers.some(racer => racer.power === 'boost' && old.has(racer.id) && old.get(racer.id) !== 'boost')) {
      lastBoostAt = now;
      tone('triangle', 125, 360, .25, .085);
    }
  }
  return { update, stop };
}
