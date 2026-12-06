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

export const courses = [switchback];
export const defaultCourseId = switchback.id;
export const courseIds = courses.map(course => course.id);
/** Names for the lobby picker; 'random' is the default choice. */
export const courseChoices = ['random', ...courseIds];
export const courseInfo = id => courses.find(course => course.id === id);
export const isCourseId = id => courseIds.includes(id);
export const isCourseChoice = id => courseChoices.includes(id);
