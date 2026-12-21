import { modes } from './game-config.js';

// Only individually ranked games, with family-safe default settings.
export const cupModes = Object.freeze(['classic', 'punchline', 'soclose', 'wayoff', 'moreless', 'samepage', 'cards', 'bluff']);
export const cupPresets = Object.freeze([
  {id:'party', name:'Party Cup', modes:['classic', 'punchline', 'soclose']},
  {id:'quickfire', name:'Quickfire Cup', modes:['classic', 'moreless', 'soclose']},
  {id:'estimation', name:'Estimation Cup', modes:['soclose', 'moreless', 'wayoff']},
]);
export const cupMaxGames = 6;
export const cupModeName = id => modes.find(([mode]) => mode === id)?.[1] ?? 'Unavailable game';
