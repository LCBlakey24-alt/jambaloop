// Marble Race courses (7 December 2026). Each course is plain data: a plan of
// straight rows, circular turns and spirals in metres, the height at the start
// of every plan segment, and the features the field meets. layout.js,
// course-profile.js, dynamics.js, heat.js, road-view.js and flat-course.js all
// build from one of these definitions, so the server, every screen and the flat
// map agree on the same course. All three keep the Kenney Marble Kit's yellow
// and purple Variation B palette; only the sky, light and accent pieces differ.
//
// A hazard entry is [id, name, kind, fromMetres, toMetres, extra]. The `starts`
// argument gives the plan distance at the start of each segment.
//
// More chaos (owner, 8 December 2026): every course now has spinners (bars
// turning on the race clock), more locks each followed by a shuffle (a spinner,
// pegs or bumpers), and Switchback Circuit is rebuilt too, with a pegged inside
// lane on a hairpin (the faster lane is the longer one), a single-file chicane
// and a timed shortcut. Every feature still runs on the race clock alone: a heat
// is decided by its seed. Figures: docs/MARBLE_RACE_COURSES_2026-12-07.md.

export const switchback = {
  id:'switchback',
  name:'Switchback Circuit',
  tagline:'Four stacked rows, three spinners, five locks and a corkscrew',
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
  heights:[27.6,26.8,21.3,20.9,15.4,12.85,7.35,6.95,1.45],
  hazards:starts => [
    ['pinball', 'Bumper Garden', 'bumpers', 8.5, 14.5, {rows:[[-.5,.5],[0],[-.31,.31]], spacing:1.5, radius:.1, kick:1.2, slide:-.5, open:true}],
    ['washboard', 'Washboard', 'bumps', 16.5, 19.5, {count:4}],
    ['turnstile', 'Turnstile', 'spinner', 22.4, 23.6, {arm:.6, period:2600, widen:.35}],
    ['lower-pegs', 'Peg Thicket', 'pegs', 25.5, 33, {rows:[[-.5,.5],[0]], spacing:1.0}],
    ['hairpin-fork', 'Hairpin Fork', 'split', starts[2]+.4, starts[3]-.4],
    // First half of the bend only, with domed caps, so no marble is trapped where the lane ends.
    ['hairpin-pegs', 'Inside Pegs', 'pegs', starts[2]+1.2, starts[2]+4.5, {rows:[[-.7]], spacing:1.5, slide:-.5}],
    ['fork-lock', 'Fork Lock', 'lock', 44.8, 45, {period:5100, closed:2000, offset:1750, open:true}],
    ['fork-pinball', 'Fork Bumpers', 'bumpers', 46, 50.5, {rows:[[-.45,.45],[0]], spacing:1.4, radius:.1, kick:1.2, slide:-.5, open:true}],
    ['fork', 'The Fork', 'split', 52, 58],
    ['funnel-lock', 'Funnel Lock', 'lock', 58.8, 59, {period:5100, closed:2000, offset:750, open:true}],
    ['funnel', 'Funnel', 'pinch', 60.5, 63.5, {width:1.1}],
    ['swing-bar', 'Swing Bar', 'hurdle', 67.9, 68.1],
    ['corkscrew', 'Corkscrew', 'helix', starts[4], starts[5]],
    ['drop-lock', 'Drop Lock', 'lock', 98.6, 98.8, {period:5100, closed:2000, offset:700, open:true}],
    ['drop-spinner', 'Drop Spinner', 'spinner', 100, 101.2, {arm:.6, period:2500, widen:.35}],
    ['drop-pegs', 'Drop Pegs', 'pegs', 102, 105.5, {rows:[[-.5,.5],[0]], spacing:1.0}],
    ['step-one', 'Step Drop', 'drop', 106, 106.3, {height:.42}],
    ['crosswind', 'Crosswind Fans', 'fan', 107.5, 112.5, {power:3.2, period:2300}],
    ['chicane', 'Chicane', 'chicane', 114, 118, {width:.72, tilt:.12, waves:2}],
    ['step-two', 'Second Step', 'drop', 119.5, 119.8, {height:.45}],
    ['rumble-lock', 'Rumble Lock', 'lock', 120.8, 121, {period:5100, closed:2000, offset:3200, open:true}],
    ['rumble', 'Rumble Strip', 'bumps', 121.5, 124.5, {count:4}],
    ['shortcut', 'Shortcut', 'split', starts[6]+.4, starts[7]-.4],
    ['shortcut-gate', 'Shortcut Gate', 'shutter', starts[6]+.8, starts[6]+1, {side:-1, period:3000, closed:1800}],
    ['gate-lock', 'Gate Lock', 'lock', 136.8, 137, {period:5100, closed:2000, offset:3400, open:true}],
    ['gate-pinball', 'Last Bumpers', 'bumpers', 138, 144, {rows:[[-.5,.5],[0],[-.31,.31]], spacing:1.4, radius:.1, kick:1.2, slide:-.5, open:true}],
    ['spinner-two', 'Gate Spinner', 'spinner', 147.4, 148.6, {arm:.6, period:2200, turn:-1, widen:.35}],
    ['final-fork', 'Final Fork', 'split', 153, 158],
  ],
  // Ordinary road width, the extra width of the start hopper and how far the
  // berm banks a bend (gain and limit).
  road:{width:2.15, hopper:2.75, bankGain:.55, bankMax:.22},
  // The ten-wide rows have 9 cm gaps. With the full-grid launch speed,
  // the upper row won 76 of 120 Switchback heats (seed bank 9347).
  // Reduce only that lip's extra speed (m/s). The original stagger is for 2–12.
  grid:{stagger:.15, upperBoostBySize:{20:.70}},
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
  tagline:'A spiral funnel, three spinners and a long coil',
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
    ['slope-spinner', 'Slope Spinner', 'spinner', 20, 21.2, {arm:.6, period:2600, widen:.35}],
    ['slalom', 'Slalom Slants', 'slant', 22, 26.5, {tilt:.13, waves:2}],
    ['whirlpool', 'The Whirlpool', 'funnel', starts[2], starts[3], {mouth:3.2, neck:1.4, bank:.45, bankGain:2.2}],
    ['pool-bumpers', 'Whirlpool Bumpers', 'bumpers', starts[2]+3, starts[2]+12, {rows:[[-.55,.55],[0],[-.36,.36]], spacing:1.8, radius:.1, kick:1.2, slide:-.5}],
    ['drain', 'Drain Drop', 'drop', starts[3]+1.5, starts[3]+1.8, {height:.5}],
    ['drain-gate', 'Drain Gate', 'lock', starts[3]+4, starts[3]+4.2, {period:5100, closed:3500, offset:750, open:true}],
    ['drain-spinner', 'Drain Spinner', 'spinner', starts[3]+5.6, starts[3]+6.8, {arm:.6, period:2400, widen:.35}],
    ['coil', 'Long Coil', 'helix', starts[4], starts[5], {bank:.4, bankGain:2.2}],
    ['coil-gate', 'Coil Gate', 'lock', starts[4]+12, starts[4]+12.2, {period:5100, closed:2500, offset:3700, open:true}],
    ['coil-pegs', 'Coil Pegs', 'pegs', starts[4]+14, starts[4]+28, {rows:[[-.45,.45],[0]], spacing:1.2}],
    ['lock', 'The Lock', 'lock', starts[5]+4, starts[5]+4.2, {period:5100, closed:3500, offset:2550, open:true}],
    ['lock-spinner', 'Lock Spinner', 'spinner', starts[5]+5.4, starts[5]+6.6, {arm:.6, period:2400, turn:-1, widen:.35}],
    ['lock-bumpers', 'Bumper Row', 'bumpers', starts[5]+7.6, starts[5]+12.6, {rows:[[-.45,.45],[0]], spacing:1.4, radius:.1, kick:1.2, slide:-.5, open:true}],
    // A second bumper row and a late shutter in place of the chicane: the lock's pack now reshuffles twice before the line (8 December 2026).
    ['last-bumpers', 'Last Bumpers', 'bumpers', starts[5]+15, starts[5]+18.5, {rows:[[-.5,.5],[0]], spacing:1.4, radius:.1, kick:1.2, slide:-.5, open:true}],
    ['end-shutter', 'Last Shutter', 'shutter', starts[5]+19, starts[5]+19.2, {period:2400, closed:1000}],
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
  tagline:'Forks, a staircase, four spinners and a timed shortcut',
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
  heights:[13.5,13.0,11.2,10.25,9.6,6.9,6.3,4.0],
  hazards:starts => [
    ['bounce', 'Bounce Board', 'bumpers', 7, 17.5, {rows:[[-.5,.5],[0],[-.31,.31]], spacing:1.5, radius:.1, kick:1.2, slide:-.5, open:true}],
    ['triple-fork', 'Triple Fork', 'split', 20.5, 28.5, {dividers:[-.5,.5], widen:.85}],
    ['fork-pegs', 'Fork Pegs', 'pegs', 22, 27, {rows:[[-1.02,1.02]], spacing:1.6}],
    ['pinch', 'Pinch', 'pinch', 29.3, 30.5, {width:1.1}],
    ['sluice', 'Sluice Gate', 'lock', 31.4, 31.6, {period:5100, closed:3500, offset:1350, open:true}],
    ['sluice-spinner', 'Sluice Spinner', 'spinner', 32.6, 33.8, {arm:.6, period:2400, widen:.35}],
    ['bend-fork', 'Bend Fork', 'split', starts[3]+.5, starts[4]-.5, {berm:.4, bermGain:2.5}],
    // Pegs on the first half of the bend only, with domed caps: a peg row running out to the fork's end trapped marbles.
    ['bend-pegs', 'Inside Pegs', 'pegs', starts[3]+1, starts[3]+5, {rows:[[-.65]], spacing:1.3, slide:-.5}],
    ['stair-one', 'Stair One', 'drop', starts[4]+2.5, starts[4]+2.8, {height:.38}],
    ['stair-sluice', 'Staircase Sluice', 'lock', starts[4]+5, starts[4]+5.2, {period:5100, closed:3500, offset:3550, open:true}],
    ['stair-spinner', 'Stair Spinner', 'spinner', starts[4]+6.3, starts[4]+7.5, {arm:.6, period:2400, turn:-1, widen:.35}],
    ['stair-two', 'Stair Two', 'drop', starts[4]+8.6, starts[4]+8.9, {height:.4}],
    ['stair-slants', 'Slanted Steps', 'slant', starts[4]+9.5, starts[4]+13, {tilt:.12, waves:2}],
    ['stair-three', 'Stair Three', 'drop', starts[4]+14, starts[4]+14.3, {height:.42}],
    ['stair-lock', 'Stair Lock', 'lock', starts[4]+16, starts[4]+16.2, {period:5100, closed:2500, offset:2250, open:true}],
    ['stair-pegs', 'Stair Pegs', 'pegs', starts[4]+17.5, starts[4]+24, {rows:[[-.5,.5],[0]], spacing:1.0}],
    ['twin-fork', 'Twin Fork', 'split', starts[4]+25, starts[4]+29.5, {dividers:[.35]}],
    ['low-bend-fork', 'Shortcut Bend', 'split', starts[5]+.5, starts[6]-.5, {berm:.4, bermGain:2.5}],
    ['shortcut-gate', 'Shortcut Gate', 'shutter', starts[5]+.9, starts[5]+1.1, {side:1, period:3000, closed:1800}],
    ['shutters', 'Shutters', 'shutter', starts[6]+3, starts[6]+3.2, {period:2400, closed:1000}],
    ['stair-four', 'Last Step', 'drop', starts[6]+6.5, starts[6]+6.8, {height:.45}],
    ['low-fork', 'Low Fork', 'split', starts[6]+9, starts[6]+15, {dividers:[-.45,.45], widen:.8}],
    ['rumble', 'Rumble Strip', 'bumps', starts[6]+16, starts[6]+18, {count:3}],
    ['chute-sluice', 'Chute Sluice', 'lock', starts[6]+20, starts[6]+20.2, {period:5100, closed:3500, offset:4700, open:true}],
    ['chute-spinner', 'Chute Spinner', 'spinner', starts[6]+21.4, starts[6]+22.6, {arm:.6, period:2400, widen:.35}],
    ['chute-spinner-two', 'Chute Turnstile', 'spinner', starts[6]+24.5, starts[6]+25.7, {arm:.6, period:2600, widen:.35}],
    ['chute', 'The Chute', 'pinch', starts[6]+27, starts[6]+36, {width:.9}],
    // A shutter halfway down the narrow chute, so a lead taken at the last sluice is not safe (8 December 2026).
    ['chute-shutter', 'Chute Shutter', 'shutter', starts[6]+31, starts[6]+31.2, {period:2400, closed:1000}],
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
