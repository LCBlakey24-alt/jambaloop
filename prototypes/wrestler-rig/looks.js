// Wrestler rig prototype: how two existing Turnbuckle Tussle wrestlers' looks map onto rig parts.
// Names and card colours come from the real roster (public/slam-deck-roster.js). Skin, hair, mask and costume details
// are taken by eye from each wrestler's code-drawn portrait (public/slam-deck-art.js) so the full body matches the
// medallion. No third-party, bought, AI or Canva art: every part is drawn in code (draw.js).
import {ROSTER} from '../../public/slam-deck-roster.js';

const card = id => ROSTER.find(w => w.id === id);

export const LOOKS = {
  'glitter-goliath':{
    id:'glitter-goliath', name:card('glitter-goliath').name, plate:card('glitter-goliath').colours[0], accent:card('glitter-goliath').colours[1],
    style:'Powerhouse showman',
    build:{scale:1.1, girth:1.22},
    skin:'#6b4226', hair:'#1b1b1b',
    top:'#c77dff', tights:'#7b2cbf', trim:'#ffd23f', boots:'#7b2cbf', bootTop:'#ffd23f', wrist:'#ffd23f',
    cape:'#7b2cbf', capeLining:'#c77dff', sequin:'#ffd6ff', mask:'goliath',
  },
  'neon-nightjar':{
    id:'neon-nightjar', name:card('neon-nightjar').name, plate:card('neon-nightjar').colours[0], accent:card('neon-nightjar').colours[1],
    style:'Masked high-flyer',
    build:{scale:.96, girth:.92},
    skin:'#e8b48f', hair:null,
    top:'#3a0ca3', tights:'#3a0ca3', trim:'#4cc9f0', stripe:'#f72585', boots:'#14005c', bootTop:'#4cc9f0', wrist:'#4cc9f0',
    sleeve:'#3a0ca3', crest:'#7209b7', beak:'#ffbe0b', mask:'nightjar',
  },
};
export const CAST_IDS = Object.keys(LOOKS);
