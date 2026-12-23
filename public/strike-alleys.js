// How each of Pinfall Party's alleys looks (owner, 23 December 2026: "unique designs to the bowling rink … different
// themes"). Colours and choices only: strike-scenery.js draws them in 3D, bowl-lane.js uses the `flat` colours for the
// phone's picture and for a TV without 3D. The names, and which one is picked, are in game-config.js (strikeAlleys).
// Nothing here changes how a ball rolls: every alley plays exactly the same.

const LOOKS = {
  starlight: {
    sky: '#140a24', fog: [26, 44], hemi: ['#ffe6cc', '#2a1440', 1.1], sun: ['#fff1dd', 1.4], accents: ['#5fe0ff', '#ff8a4c'],
    lane: {kind: 'boards', base: [226, 176, 116], line: 'rgba(90,52,20,.18)', deck: 'rgba(255,240,215,.32)', mark: '#5a1f12', foul: '#20141f', gloss: 0.32, mirror: 0.12},
    approach: '#e8c48c', gutter: {colour: '#3a3346', metal: 0.6}, cap: '#2f1a4c', ground: '#1d1033',
    sign: {back: '#22123a', dots: ['rgba(95,224,255,.75)', 'rgba(255,138,76,.75)'], ink: '#fff4ea'},
    pin: ['#fbf8f2', '#d92a3a'], burst: ['#ffd23f', '#5fe0ff', '#ff8a4c', '#fff4ea'], sideLanes: 2,
    flat: {wood: '#e2b074', wood2: '#d9a364', deck: '#efc791', gutter: '#1a0f2c', pit: '#0c0616', arrow: '#8a3d1c'},
  },
  beach: {
    sky: '#c9607e', fog: [30, 70], hemi: ['#ffd9b0', '#8a5a62', 1.5], sun: ['#ffc98a', 1.9], accents: ['#ffd27a', '#ff8f6b'],
    lane: {kind: 'boards', base: [214, 178, 134], line: 'rgba(88,54,30,.42)', wide: true, deck: 'rgba(255,246,222,.3)', mark: '#1c7f93', foul: '#1c5f73', gloss: 0.5, mirror: 0.08},
    approach: '#e6c894', gutter: {colour: '#2bb3c9', metal: 0.1, glow: '#0b5a72'}, cap: '#a86c42', ground: '#eccb92',
    sign: {back: '#1c7f93', dots: ['rgba(255,226,140,.8)', 'rgba(255,255,255,.7)'], ink: '#fff6dc'},
    pin: ['#fffaf0', '#1fa2b8'], burst: ['#ffe28c', '#ffffff', '#4fd2e6', '#ff8f6b'], sideLanes: 1,
    flat: {wood: '#dcb887', wood2: '#cfa671', deck: '#efd9ac', gutter: '#1e93aa', pit: '#4a2340', arrow: '#1c7f93'},
  },
  frosty: {
    sky: '#0d2145', fog: [28, 60], hemi: ['#d6ebff', '#39598c', 1.35], sun: ['#f0f7ff', 1.3], accents: ['#8fe3ff', '#ffb35c'],
    lane: {kind: 'ice', base: [190, 224, 242], line: 'rgba(255,255,255,.5)', deck: 'rgba(255,255,255,.34)', mark: '#c4283c', foul: '#c4283c', gloss: 0.12, mirror: 0.3},
    approach: '#e9f4fb', gutter: {colour: '#5f8fbd', metal: 0.3}, cap: '#f4fbff', ground: '#dfeef8',
    sign: {back: '#a81f33', dots: ['rgba(255,255,255,.85)', 'rgba(255,220,130,.85)'], ink: '#ffffff'},
    pin: ['#ffffff', '#c4283c'], burst: ['#ffffff', '#bfe9ff', '#ffdc82', '#e2465a'], drift: {colour: '#ffffff', count: 260, fall: 0.55, sway: 0.25, size: 0.1}, sideLanes: 1,
    flat: {wood: '#c3e2f2', wood2: '#b2d7ec', deck: '#e4f4fc', gutter: '#2f5a8c', pit: '#0a1a38', arrow: '#c4283c'},
  },
  temple: {
    sky: '#0f2a22', fog: [22, 52], hemi: ['#d8f0c0', '#26402c', 1.05], sun: ['#ffe9b0', 1.2], accents: ['#ff9a3c', '#ffb454'],
    lane: {kind: 'stone', base: [170, 160, 132], line: 'rgba(42,50,34,.6)', deck: 'rgba(255,226,160,.26)', mark: '#8c3a1c', foul: '#5a2a16', gloss: 0.62, mirror: 0},
    approach: '#a89e80', gutter: {colour: '#ff6a1c', metal: 0, glow: '#ff5a12'}, cap: '#5f6248', ground: '#2c4a2a',
    sign: {back: '#4b4a36', dots: ['rgba(255,180,84,.6)', 'rgba(120,170,90,.7)'], ink: '#ffd98a'},
    pin: ['#f6efdc', '#2f8f5b'], burst: ['#ffd98a', '#ff9a3c', '#8fd16a', '#fff4d0'], drift: {colour: '#d8ff8a', count: 46, fall: -0.05, sway: 0.5, size: 0.055, glow: true}, sideLanes: 1,
    flat: {wood: '#b3a98c', wood2: '#a59b7d', deck: '#cbbf9a', gutter: '#e0561a', pit: '#0d1f18', arrow: '#8c3a1c'},
  },
  sweets: {
    sky: '#f29ac0', fog: [30, 70], hemi: ['#fff0f6', '#c77aa8', 1.65], sun: ['#fff5e6', 1.5], accents: ['#ff8fc0', '#9be8ff'],
    lane: {kind: 'wafer', base: [244, 206, 158], line: 'rgba(176,112,64,.4)', deck: 'rgba(255,255,255,.34)', mark: '#d63a7e', foul: '#7a3b22', gloss: 0.42, mirror: 0.08},
    approach: '#ffd9e8', gutter: {colour: '#6b3a22', metal: 0.05}, cap: '#ffffff', ground: '#ffc2dc',
    sign: {back: '#d63a7e', dots: ['rgba(255,255,255,.85)', 'rgba(155,232,255,.9)'], ink: '#fffdf4'},
    pin: ['#fffdf6', '#ff5fa2'], burst: ['#ff5fa2', '#9be8ff', '#ffe28c', '#a8f0b0'], sideLanes: 1,
    flat: {wood: '#f0cc9c', wood2: '#e8bd86', deck: '#fae3c0', gutter: '#6b3a22', pit: '#7a2450', arrow: '#d63a7e'},
  },
  spooky: {
    sky: '#160f2e', fog: [20, 48], hemi: ['#c9c2ff', '#241a44', 0.95], sun: ['#d8e2ff', 1.0], accents: ['#8dff6a', '#ff9a3c'],
    lane: {kind: 'boards', base: [128, 100, 92], line: 'rgba(20,10,18,.6)', wide: true, deck: 'rgba(190,255,150,.13)', mark: '#ff9a3c', foul: '#1a0f1c', gloss: 0.4, mirror: 0.1},
    approach: '#7a6058', gutter: {colour: '#5fd13c', metal: 0, glow: '#3fae22'}, cap: '#2a1f3d', ground: '#1e2a26',
    sign: {back: '#1c132e', dots: ['rgba(141,255,106,.6)', 'rgba(255,154,60,.7)'], ink: '#b9ff9c'},
    pin: ['#f0ece2', '#7a3fc4'], burst: ['#8dff6a', '#ff9a3c', '#c9a2ff', '#f0ece2'], drift: {colour: '#a6ff86', count: 40, fall: -0.09, sway: 0.4, size: 0.06, glow: true}, sideLanes: 1,
    flat: {wood: '#8a6d62', wood2: '#7c6057', deck: '#a08a72', gutter: '#3f9a28', pit: '#0c0818', arrow: '#ff9a3c'},
  },
  moon: {
    sky: '#05070f', fog: [34, 90], hemi: ['#e6eeff', '#2a3044', 0.9], sun: ['#ffffff', 2.1], accents: ['#58b8ff', '#ffb35c'],
    lane: {kind: 'plates', base: [196, 204, 218], line: 'rgba(40,52,78,.55)', deck: 'rgba(130,205,255,.2)', mark: '#ff7a2f', foul: '#ff7a2f', gloss: 0.26, mirror: 0.16},
    approach: '#aab4c6', gutter: {colour: '#26324c', metal: 0.7, glow: '#0c3a66'}, cap: '#58b8ff', ground: '#8b8f9c',
    sign: {back: '#101a30', dots: ['rgba(88,184,255,.8)', 'rgba(255,255,255,.6)'], ink: '#dff1ff'},
    pin: ['#ffffff', '#ff7a2f'], burst: ['#ffffff', '#58b8ff', '#ffb35c', '#cfd6e6'], drift: {colour: '#cfe4ff', count: 40, fall: -0.03, sway: 0.12, size: 0.04}, sideLanes: 1,
    flat: {wood: '#c8d0de', wood2: '#b9c2d3', deck: '#dfe9f6', gutter: '#1d2a44', pit: '#04060c', arrow: '#ff7a2f'},
  },
  city: {
    sky: '#12062e', fog: [28, 60], hemi: ['#d8b8ff', '#1a0a3a', 0.9], sun: ['#ffc6f2', 1.0], accents: ['#ff3fb4', '#2fe6ff'],
    lane: {kind: 'glow', base: [38, 26, 74], line: 'rgba(47,230,255,.35)', deck: 'rgba(255,63,180,.2)', mark: '#ff3fb4', foul: '#2fe6ff', gloss: 0.16, mirror: 0.26},
    approach: '#1c1240', gutter: {colour: '#0a0620', metal: 0.8}, cap: '#137f9a', capGlow: true, ground: '#0d0626',
    sign: {back: '#12062e', dots: ['rgba(255,63,180,.9)', 'rgba(47,230,255,.9)'], ink: '#ffffff'},
    pin: ['#ffffff', '#ff3fb4'], burst: ['#ff3fb4', '#2fe6ff', '#ffe95c', '#ffffff'], sideLanes: 1,
    flat: {wood: '#30205e', wood2: '#281a50', deck: '#48307e', gutter: '#0a0620', pit: '#080318', arrow: '#ff3fb4', pin: '#ffffff'},
  },
};

/** The look of an alley; anything unknown (an older room) gets the first one. */
export const alleyLook = id => Object.hasOwn(LOOKS, id ?? '') ? LOOKS[id] : LOOKS.starlight;
export const alleyLookIds = Object.freeze(Object.keys(LOOKS));
