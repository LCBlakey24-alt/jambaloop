// Every voice in Jambaloop goes through here (owner, 23 December 2026: "I also want to remove voice overs").
// That is the recorded hosts, the device's own speech, commentary, moment calls, spoken questions, race calls, Relic
// Riot's characters and Turnbuckle Tussle's announcer. While this is false nothing is spoken, fetched, captioned or
// offered, and nothing waits for a line to finish. To bring the voices back, set it to true: the recordings, their
// scripts and their player (narrator.js) are all still here.
export const voicesOn = false;

/**
 * The narrator's functions, or quiet stand-ins with the same names. `load` fetches the narrator and the voice buttons;
 * it is only called when `on` is true, and until they arrive (or if they never do) every call is a quiet one too.
 */
export function createVoices(on, load) {
  let player, controls;
  const ready = on ? Promise.all([load.narrator(), load.controls()]).then(([narrator, buttons]) => { player = narrator; controls = buttons; return true; }, () => false)
    : Promise.resolve(false);
  const ask = name => (...args) => player?.[name](...args);
  const text = name => (...args) => controls?.[name](...args) ?? '';
  return {
    ready,
    playScript: ask('playScript'), readAloud: ask('readAloud'), toggleNarration: ask('toggleNarration'),
    stopNarration: ask('stopNarration'), stopGameCommentary: ask('stopGameCommentary'), stopReading: ask('stopReading'),
    endOutlivedNarration: ask('endOutlivedNarration'), narrationPlaying: ask('narrationPlaying'), presenterVoice: ask('presenterVoice'),
    canReadAloud: () => Boolean(player?.canReadAloud()), hasRecordedIntro: (...args) => Boolean(player?.hasRecordedIntro(...args)),
    // The buttons that offer a voice. With the voices off there are none.
    carouselVoiceButton: text('carouselVoiceButton'), carouselVoiceNote: text('carouselVoiceNote'), previewVoice: text('previewVoice'),
  };
}

export const { ready: voicesReady, playScript, readAloud, toggleNarration, stopNarration, stopGameCommentary, stopReading, endOutlivedNarration,
  narrationPlaying, presenterVoice, canReadAloud, hasRecordedIntro, carouselVoiceButton, carouselVoiceNote, previewVoice,
} = createVoices(voicesOn, { narrator: () => import('./narrator.js'), controls: () => import('./voice-controls.js') });
