// Marble Race courses (7 December 2026). Each course is plain data: a plan of
// straight rows, circular turns and spirals in metres, the height at the start
// of every plan segment, and the features the field meets. layout.js,
// course-profile.js, dynamics.js, heat.js, course.js and flat-course.js all
// build from one of these definitions, so the server, every screen and the flat
// map agree on the same course. All three keep the Kenney Marble Kit's yellow
// and purple Variation B palette; only the sky, light and accent pieces differ.
//
// A hazard entry is [id, name, kind, fromMetres, toMetres, extra]. The `starts`
// argument gives the plan distance at the start of each segment.

export const switchback = {
  id:'switchback',
  name:'Switchback Circuit',
  tagline:'Four stacked rows, a corkscrew and two forks',
  origin:{x:-19.5, z:-10},
  segments:[
    {kind:'line', length:5, name:'Hopper'},
    {kind:'line', length:30, name:'Peg Garden'},
    {kind:'arc', degrees:180, radius:2.5, turn:1, name:'Top Hairpin'},
    {kind:'line', length:30, name:'Fork Row'},
    {kind:'arc', degrees:540, radius:2.5, turn:-1, name:'Corkscrew'},
    {kind:'line', length:30, name:'Drop Row'},
    {kind:'arc', degrees:180, radius:2.5, turn:1, name:'Low Hairpin'},
    {kind:'line', length:28, name:'Gate Run'},
  ],
  // Heights at the start of each plan segment, metres above sea level. The
  // helix falls 1.7 m a turn so its loops clear one another.
  heights:[16.2,15.4,13.3,12.9,10.8,8.25,6.3,5.9,4.08],
  hazards:starts => [
    ['upper-pegs', 'Peg Garden', 'pegs', 10.5, 13.5],
    ['washboard', 'Washboard', 'bumps', 18, 21.5, {count:5}],
    ['lower-pegs', 'Peg Thicket', 'pegs', 26, 29],
    ['fork', 'The Fork', 'split', 47, 55],
    ['funnel', 'Funnel', 'pinch', 60, 63.5, {width:1.1}],
    ['swing-bar', 'Swing Bar', 'hurdle', 67.9, 68.1],
    ['corkscrew', 'Corkscrew', 'helix', starts[4], starts[5]],
    ['step-one', 'Step Drop', 'drop', 101, 101.3, {height:.42}],
    ['crosswind', 'Crosswind Fans', 'fan', 105.5, 112.5, {power:3.2, period:2300}],
    ['step-two', 'Second Step', 'drop', 116.5, 116.8, {height:.45}],
    ['rumble', 'Rumble Strip', 'bumps', 120.5, 123.5, {count:4}],
    ['gate-pegs', 'Last Pegs', 'pegs', 139.5, 143],
    ['squeeze', 'Squeeze', 'pinch', 146, 149, {width:1.05}],
    ['quarry-bar', 'Gate Bar', 'barrier', 151.9, 152.1],
    ['final-fork', 'Final Fork', 'split', 154.5, 159],
  ],
  // Ordinary road width, the extra width of the start hopper and how far the
  // berm banks a bend (gain and limit).
  road:{width:2.15, hopper:2.75, bankGain:.55, bankMax:.22},
  look:{
    sky:'#7d6cc4', fog:'#b4a2e2', horizon:['#5446a8','#9d86de','#ffd29a','#c9a0c9'], ridges:['#9a83cf','#7a63b1'],
    hemisphere:['#fff0d6','#8a7bc0',1.7], sun:['#ffe2b2',2.15], rim:['#c2b0ff',1.0],
    ground:['#3b2f6b','#433673','#4c3e7c','#3f336e','#554684','#4a3c78'], water:'#3a3590', leaves:'#f0b23e',
  },
};

// A big spiral funnel, a drain chute, a long three-turn coil and a timed lock
// gate that holds the front-runners while the pack catches up.
export const whirlpool = {
  id:'whirlpool',
  name:'Whirlpool Coil',
  tagline:'A spiral funnel, a long coil and a timed lock gate',
  origin:{x:-20, z:-9},
  segments:[
    {kind:'line', length:5, name:'Hopper'},
    {kind:'line', length:22, name:'Bumper Slope'},
    {kind:'spiral', degrees:540, radius:[5,1.9], turn:1, name:'The Whirlpool'},
    {kind:'line', length:8, name:'Drain'},
    {kind:'arc', degrees:1080, radius:2.3, turn:-1, name:'Long Coil'},
    {kind:'line', length:26, name:'Lock Run'},
  ],
  heights:[18.9,18.1,15.6,12.9,12.2,7.0,4.4],
  hazards:starts => [
    ['bumpers', 'Bumper Slope', 'bumpers', 9, 19.5, {rows:[[-.5,.5],[0],[-.31,.31]], spacing:1.5, radius:.1, kick:1.2, slide:-.5, open:true}],
    ['slalom', 'Slalom Slants', 'slant', 20, 26, {tilt:.13, waves:2}],
    ['whirlpool', 'The Whirlpool', 'funnel', starts[2], starts[3], {mouth:3.2, neck:1.4, bank:.45, bankGain:2.2}],
    ['pool-bumpers', 'Whirlpool Bumpers', 'bumpers', starts[2]+3, starts[2]+12, {rows:[[-.55,.55],[0],[-.36,.36]], spacing:1.8, radius:.1, kick:1.2, slide:-.5}],
    ['drain', 'Drain Drop', 'drop', starts[3]+1.5, starts[3]+1.8, {height:.5}],
    ['drain-gate', 'Drain Gate', 'lock', starts[3]+4, starts[3]+4.2, {period:5100, closed:3500, offset:1300, open:true}],
    ['coil', 'Long Coil', 'helix', starts[4], starts[5], {bank:.4, bankGain:2.2}],
    ['lock', 'The Lock', 'lock', starts[5]+4, starts[5]+4.2, {period:5100, closed:3500, offset:3000, open:true}],
    ['lock-bumpers', 'Bumper Row', 'bumpers', starts[5]+7, starts[5]+12, {rows:[[-.45,.45],[0]], spacing:1.4, radius:.1, kick:1.2, slide:-.5, open:true}],
    ['neck', 'The Neck', 'pinch', starts[5]+15, starts[5]+18, {width:1.0}],
    ['last-fork', 'Last Fork', 'split', starts[5]+20, starts[5]+25],
  ],
  road:{width:2.15, hopper:2.75, bankGain:.55, bankMax:.22},
  // The outside cells start up to .15 m ahead: the hopper funnels them across the field (fair by cell).
  grid:{stagger:.15},
  look:{
    sky:'#6b5bb8', fog:'#a996dc', horizon:['#3f3290','#7f68cc','#ffc27a','#b98fc4'], ridges:['#8b72c4','#6a52a3'],
    hemisphere:['#ffe9c8','#7a6ab8',1.6], sun:['#ffd28f',2.3], rim:['#b9a2ff',1.1],
    ground:['#35295f','#3d306b','#463874','#392d66','#4f407c','#433570'], water:'#332d86', leaves:'#ffc23e',
  },
};

// Three-lane and two-lane forks, a staircase of step drops down a diagonal,
// alternating shutter gates and a narrow chute to the line.
export const cascade = {
  id:'cascade',
  name:'Cascade Forks',
  tagline:'Forks that split and rejoin, a staircase and a narrow chute',
  origin:{x:-17, z:-9},
  segments:[
    {kind:'line', length:5, name:'Hopper'},
    {kind:'line', length:14, name:'Bounce Board'},
    {kind:'line', length:16, name:'Triple Fork'},
    {kind:'arc', degrees:160, radius:2.4, turn:1, name:'Upper Bend'},
    {kind:'line', length:30, name:'Staircase'},
    {kind:'arc', degrees:160, radius:2.4, turn:-1, name:'Lower Bend'},
    {kind:'line', length:36, name:'Chute Run'},
  ],
  heights:[11.0,10.6,9.2,8.5,7.9,7.1,6.5,5.2],
  hazards:starts => [
    ['bounce', 'Bounce Board', 'bumpers', 7, 17.5, {rows:[[-.5,.5],[0],[-.31,.31]], spacing:1.5, radius:.1, kick:1.2, slide:-.5, open:true}],
    ['triple-fork', 'Triple Fork', 'split', 20.5, 29.5, {dividers:[-.5,.5], widen:.85}],
    ['fork-pegs', 'Fork Pegs', 'pegs', 22, 28, {rows:[[-1.02,1.02]], spacing:1.6}],
    ['pinch', 'Pinch', 'pinch', 30.5, 32.2, {width:1.1}],
    ['sluice', 'Sluice Gate', 'lock', 33.4, 33.6, {period:5100, closed:3500, offset:4300, open:true}],
    ['bend-fork', 'Bend Fork', 'split', starts[3]+.5, starts[4]-.5, {berm:.4, bermGain:2.5}],
    ['stair-one', 'Stair One', 'drop', starts[4]+2.5, starts[4]+2.8, {height:.38}],
    ['stair-sluice', 'Staircase Sluice', 'lock', starts[4]+5, starts[4]+5.2, {period:5100, closed:3500, offset:3600, open:true}],
    ['stair-two', 'Stair Two', 'drop', starts[4]+7, starts[4]+7.3, {height:.4}],
    ['stair-slants', 'Slanted Steps', 'slant', starts[4]+8.5, starts[4]+13, {tilt:.12, waves:2}],
    ['stair-three', 'Stair Three', 'drop', starts[4]+14, starts[4]+14.3, {height:.42}],
    ['twin-fork', 'Twin Fork', 'split', starts[4]+17, starts[4]+24, {dividers:[.35]}],
    ['low-bend-fork', 'Low Bend Fork', 'split', starts[5]+.5, starts[6]-.5, {berm:.4, bermGain:2.5}],
    ['shutters', 'Shutters', 'shutter', starts[6]+3, starts[6]+3.2, {period:2400, closed:1000}],
    ['stair-four', 'Last Step', 'drop', starts[6]+6.5, starts[6]+6.8, {height:.45}],
    ['low-fork', 'Low Fork', 'split', starts[6]+9, starts[6]+15, {dividers:[-.45,.45], widen:.8}],
    ['rumble', 'Rumble Strip', 'bumps', starts[6]+16, starts[6]+18, {count:3}],
    ['chute-sluice', 'Chute Sluice', 'lock', starts[6]+20, starts[6]+20.2, {period:5100, closed:3500, offset:4100, open:true}],
    ['chute', 'The Chute', 'pinch', starts[6]+27, starts[6]+36, {width:.9}],
  ],
  road:{width:2.15, hopper:2.75, bankGain:.55, bankMax:.22},
  // The outside cells start up to .15 m ahead: the hopper funnels them across the field (fair by cell).
  grid:{stagger:.15},
  look:{
    sky:'#8a74c9', fog:'#c1aee6', horizon:['#5e4fb0','#a891e2','#ffdca6','#d3a9cf'], ridges:['#a48bd6','#806ab8'],
    hemisphere:['#fff4e0','#9282c6',1.75], sun:['#fff0c8',2.0], rim:['#ccb8ff',.95],
    ground:['#413472','#4a3c7b','#534585','#463876','#5b4c8c','#504280'], water:'#3f3a99', leaves:'#ffd04d',
  },
};

export const courses = [switchback, whirlpool, cascade];
export const defaultCourseId = switchback.id;
export const courseIds = courses.map(course => course.id);
/** Names for the lobby picker; 'random' is the default choice. */
export const courseChoices = ['random', ...courseIds];
export const courseInfo = id => courses.find(course => course.id === id);
export const isCourseId = id => courseIds.includes(id);
export const isCourseChoice = id => courseChoices.includes(id);
