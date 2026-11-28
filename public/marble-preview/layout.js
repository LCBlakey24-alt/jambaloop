// Normalised distances shared by the physical world, TV course and flat map.
export const marbles = [
  {id:0, name:'Lagoon', color:'#54ecd2', pattern:'wave', mark:'≈'},
  {id:1, name:'Apricot', color:'#ffad66', pattern:'stripe', mark:'//'},
  {id:2, name:'Iris', color:'#b9a0ff', pattern:'star', mark:'✦'},
  {id:3, name:'Cherry', color:'#ff829a', pattern:'dots', mark:'●'},
  {id:4, name:'Volt', color:'#e5fa75', pattern:'bolt', mark:'ϟ'},
  {id:5, name:'Tide', color:'#73bfff', pattern:'rings', mark:'◎'},
  {id:6, name:'Magma', color:'#fb785b', pattern:'flame', mark:'♨'},
  {id:7, name:'Frost', color:'#c2f5ff', pattern:'snow', mark:'❄'},
  {id:8, name:'Onyx', color:'#97a8bb', pattern:'diamond', mark:'◆'},
  {id:9, name:'Solar', color:'#ffd060', pattern:'sun', mark:'☀'},
  {id:10, name:'Petal', color:'#fc90d7', pattern:'blossom', mark:'✿'},
  {id:11, name:'Clover', color:'#88e98b', pattern:'clover', mark:'♣'},
];

export const marbleRaceCapacity = marbles.length;

export const sectors = [
  {from:0, to:.105, kind:'descent', name:'Launch Ridge'},
  {from:.105, to:.195, kind:'switchback', name:'Cedar Switchbacks'},
  {from:.195, to:.30, kind:'chicane', name:'Millwheel Alley'},
  {from:.30, to:.43, kind:'gorge', name:'Spillway Gorge'},
  {from:.43, to:.59, kind:'slalom', name:'Copper Slalom'},
  {from:.59, to:.70, kind:'viaduct', name:'Fern Viaduct'},
  {from:.70, to:.81, kind:'bank', name:'Quarry Bowl'},
  {from:.81, to:.91, kind:'chute', name:'Glacier Chute'},
  {from:.91, to:1, kind:'straight', name:'Glasswater Run'},
];

export const hazards = [
  {id:'ridge-rail', name:'Ridge Rail', kind:'hurdle', at:.16},
  {id:'mill-ripples', name:'Millwheel Ripples', kind:'bumps', at:.255},
  {id:'spillway-gap', name:'Spillway Gap', kind:'gap', at:.35},
  {id:'copper-ripples', name:'Copper Ripples', kind:'bumps', at:.55},
  {id:'fern-hurdle', name:'Fern Hurdle', kind:'hurdle', at:.645},
  {id:'quarry-bar', name:'Quarry Bar', kind:'barrier', at:.75},
  {id:'glasswater-gap', name:'Glasswater Gap', kind:'gap', at:.90},
].map(hazard => ({...hazard, from:hazard.at-.002, to:hazard.at+.006}));

export const boostGates = [.09,.29,.405,.47,.67,.84,.955];
export const gateRadius = .022;
