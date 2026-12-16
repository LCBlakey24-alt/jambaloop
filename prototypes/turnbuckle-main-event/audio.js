// Turnbuckle Tussle · Main Event look test, version 2: optional sound. Off by default; the captions on screen show
// every bell and announcer line whether sound is on or not, and nothing here ever holds up the clock.
// The ring bell is made in code with the Web Audio API (no sound file): a few inharmonic partials that decay like a
// struck bell. The announcer is the device's own voice (speechSynthesis) reading short original lines.
(function () {
  'use strict';
  let ctx = null, enabled = false, lastT = null, voice = null;

  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    const voices = speechSynthesis.getVoices();
    return voices.find(v => /en-GB/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang)) || null;
  }
  if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => { voice = pickVoice(); };

  /** One strike of the bell at audio time `when`. */
  function strike(when) {
    const master = ctx.createGain();
    master.gain.setValueAtTime(.0001, when);
    master.gain.exponentialRampToValueAtTime(.32, when + .006);
    master.gain.exponentialRampToValueAtTime(.0001, when + 1.6);
    master.connect(ctx.destination);
    // Partials of a small brass bell (ratios are not whole numbers, which is what makes it sound like metal).
    [[1, 1], [2.76, .55], [5.4, .32], [8.93, .18], [13.3, .08]].forEach(([ratio, level]) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = 760 * ratio;
      gain.gain.setValueAtTime(level, when);
      gain.gain.exponentialRampToValueAtTime(.0001, when + 1.5 / Math.sqrt(ratio));
      osc.connect(gain); gain.connect(master);
      osc.start(when); osc.stop(when + 1.7);
    });
  }
  function ring(times) {
    if (!ctx) return;
    const now = ctx.currentTime + .02;
    for (let n = 0; n < times; n++) strike(now + n * .42);
  }
  function say(text) {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/…/g, ', '));
    if (!voice) voice = pickVoice();
    if (voice) u.voice = voice;
    u.rate = 1.04; u.pitch = .9; u.volume = 1;
    speechSynthesis.speak(u);
  }

  /** Called every frame with the stage and the clock; fires anything whose start time has just passed. */
  function update(S, T) {
    if (!enabled) { lastT = T; return; }
    if (lastT == null || T < lastT || T - lastT > 1) { lastT = T; return; } // a seek or a loop: do not replay the past
    for (const b of S.bell) if (b.t > lastT && b.t <= T) ring(b.rings);
    for (const a of S.announce) if (a.t0 > lastT && a.t0 <= T) say(a.text);
    lastT = T;
  }
  function setEnabled(on) {
    enabled = !!on;
    if (enabled && !ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) ctx = new Ctx();
    }
    if (ctx && enabled && ctx.state === 'suspended') ctx.resume();
    if (!enabled && 'speechSynthesis' in window) speechSynthesis.cancel();
    if (enabled) ring(1); // a single test strike so people know it is on
    return enabled;
  }

  window.TTAudio = {update, setEnabled, get enabled() { return enabled; }};
})();
