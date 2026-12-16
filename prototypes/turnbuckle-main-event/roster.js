// Turnbuckle Tussle · Main Event look test, version 2 (16 December 2026): the move library and both wrestler sets.
// Proposal data for the brief, not game data. Basic move names are generic wrestling terms; every special,
// Signature and Finisher name is original. All numbers are first guesses and untested.
(function () {
  'use strict';
  const TT = window.TT = window.TT || {};

  // Every move has a class. A defender who Counters by naming the right class reverses it (optional reaction).
  const CLASSES = {
    strike: {label:'Strike', stat:'power', colour:'#ff4d3a'},
    grapple: {label:'Grapple', stat:'stamina', colour:'#3d7bff'},
    aerial: {label:'Aerial', stat:'agility', colour:'#c13bff'},
  };
  // Which animation each move plays, and its class. Specials, Signatures and Finishers reuse these with their own
  // names; the two fin-* animations are bespoke Finishers.
  const ANIMS = {
    punch:{cls:'strike', label:'Punch combination'}, chop:{cls:'strike', label:'Knife-edge chop'},
    clothesline:{cls:'strike', label:'Running clothesline'}, dropkick:{cls:'strike', label:'Dropkick'},
    rebound:{cls:'strike', label:'Off the ropes'}, bodyslam:{cls:'grapple', label:'Body slam'},
    suplex:{cls:'grapple', label:'Suplex'}, backbreaker:{cls:'grapple', label:'Backbreaker'},
    elbow:{cls:'aerial', label:'Top-rope elbow drop'}, splash:{cls:'aerial', label:'Top-rope splash'},
    crossbody:{cls:'aerial', label:'Top-rope crossbody'}, missile:{cls:'aerial', label:'Missile dropkick'},
    moonsault:{cls:'aerial', label:'Moonsault'}, 'fin-rocket':{cls:'aerial', label:'Corkscrew dive (Finisher)'},
    'fin-lift':{cls:'grapple', label:'Overhead lift and drop (Finisher)'},
  };
  // Basics: generic moves every wrestler can always use. Each wrestler brings two.
  const BASICS = {
    punch:{name:'Punch', anim:'punch', power:9, word:'POW!'},
    forearm:{name:'Forearm Smash', anim:'punch', power:10, word:'SMASH!'},
    bigboot:{name:'Big Boot', anim:'punch', power:10, word:'BOOT!'},
    chop:{name:'Knife-edge Chop', anim:'chop', power:10, word:'CHOP!'},
    clothesline:{name:'Clothesline', anim:'clothesline', power:11, word:'WHAM!'},
    lariat:{name:'Running Lariat', anim:'clothesline', power:11, word:'BOOM!'},
    dropkick:{name:'Dropkick', anim:'dropkick', power:11, word:'BAM!'},
    shoulder:{name:'Shoulder Block', anim:'rebound', power:11, word:'CRASH!'},
  };
  const WORD = {punch:'POW!', chop:'CHOP!', clothesline:'WHAM!', dropkick:'BAM!', rebound:'CRASH!', bodyslam:'SLAM!', suplex:'THUD!',
    backbreaker:'OOF!', elbow:'BOOM!', splash:'SPLASH!', crossbody:'CRASH!', missile:'BAM!', moonsault:'BOOM!', 'fin-rocket':'KA-BOOM!', 'fin-lift':'KA-BOOM!'};
  // First numbers (untested). Specials: strike 13, grapple 16 (target must be at 85 hit points or less),
  // aerial 20 (not two turns running). Signature 24 (costs 3 momentum). Finisher 35 (full momentum and the
  // target at 35 hit points or less).
  const POWER = {special:{strike:13, grapple:16, aerial:20}, signature:24, finisher:35};
  const RULE = {grapple:'Target at 85 HP or less', aerial:'Not two turns running', signature:'Costs 3 momentum',
    finisher:'Full momentum · target at 35 HP or less', basic:'Always ready'};

  // [id, name, tag, [power, speed, agility, stamina, crowd], plate, accent, roster no, [two basics],
  //  [[special, anim], [special, anim]], [signature, anim], [finisher, anim], has provisional art]
  const SHOWSTOPPERS = [
    ['granite-gran', 'Granite Gran', 'Still lifts the kerbstones', [95, 55, 48, 89, 63], '#8a8f98', '#f2c14e', 1, ['forearm', 'chop'], [['Tea Tray Slam', 'bodyslam'], ['Kerbside Elbow', 'elbow']], ['Mortar Mixer', 'suplex'], ['Kerbstone Drop', 'fin-lift'], true],
    ['polite-yeti', 'The Polite Yeti', 'Terribly sorry about all of it', [95, 61, 36, 79, 79], '#4ea8de', '#ffffff', 2, ['bigboot', 'shoulder'], [['Avalanche Apology', 'bodyslam'], ['Snowdrift Splash', 'splash']], ['Excuse Me Express', 'rebound'], ['Terribly Sorry Tumble', 'fin-lift'], true],
    ['dot-dynamo', 'Dot Dynamo', 'Wheelchair high-flyer', [47, 91, 91, 60, 61], '#ff5d8f', '#ffe66d', 3, ['dropkick', 'chop'], [['Spoke Spinner', 'suplex'], ['Rail Ride Crossbody', 'crossbody']], ['Wheelie Whirl', 'dropkick'], ['Ramp Rocket', 'fin-rocket'], true],
    ['marmalade-max', 'Marmalade Max', 'Always lands on his feet', [31, 90, 94, 55, 80], '#ff9f1c', '#2ec4b6', 4, ['punch', 'dropkick'], [['Scratch Post Suplex', 'suplex'], ['Cat Flap Crossbody', 'crossbody']], ['Curiosity Kick', 'dropkick'], ['Nine Lives Spiral', 'fin-rocket'], true],
    ['turbo-tortoise', 'Turbo Tortoise', 'The slowest in the league', [86, 30, 65, 89, 80], '#6a994e', '#f2e8cf', 5, ['forearm', 'shoulder'], [['Shell Backbreaker', 'backbreaker'], ['Slow Motion Splash', 'splash']], ['Hare Today', 'rebound'], ['Shell Shock', 'fin-lift'], true],
    ['masked-librarian', 'The Masked Librarian', 'Very strict about noise', [60, 92, 93, 48, 57], '#5e548e', '#e0b1cb', 6, ['chop', 'dropkick'], [['Due Date Suplex', 'suplex'], ['Overdue Elbow', 'elbow']], ['Quiet Please', 'chop'], ['Final Chapter', 'fin-rocket'], true],
    ['glitter-goliath', 'Glitter Goliath', 'Giant showman in sequins', [94, 43, 57, 62, 94], '#9d4edd', '#ffd6ff', 7, ['bigboot', 'lariat'], [['Sequin Slam', 'bodyslam'], ['Spotlight Splash', 'splash']], ['Glitter Lariat', 'clothesline'], ['Grand Finale', 'fin-lift'], false],
    ['neon-nightjar', 'Neon Nightjar', 'Only comes out under the lights', [50, 88, 92, 48, 72], '#3a0ca3', '#4cc9f0', 8, ['dropkick', 'forearm'], [['Night Shift Suplex', 'suplex'], ['Neon Moonsault', 'moonsault']], ['Glow Kick', 'dropkick'], ['Midnight Swoop', 'fin-rocket'], false],
    ['hailstorm-hattie', 'Hailstorm Hattie', 'Weather presenter, whirlwind', [88, 95, 79, 40, 48], '#48cae4', '#caf0f8', 9, ['lariat', 'chop'], [['Gale Force Suplex', 'suplex'], ['Hailstone Crossbody', 'crossbody']], ['Cold Front', 'clothesline'], ['Weather Warning', 'fin-lift'], false],
    ['iron-pudding', 'Iron Pudding', 'Impossible to knock down', [86, 31, 66, 92, 75], '#bc6c25', '#fefae0', 10, ['shoulder', 'punch'], [['Custard Slam', 'bodyslam'], ['Wobble Splash', 'splash']], ['Jelly Belly Bump', 'rebound'], ['Pudding Plunge', 'splash'], false],
    ['jetpack-juno', 'Jetpack Juno', 'Built her own entrance', [42, 92, 85, 49, 82], '#ef233c', '#edf2f4', 11, ['dropkick', 'forearm'], [['Launchpad Suplex', 'suplex'], ['Booster Missile', 'missile']], ['Thruster Kick', 'dropkick'], ['Afterburner Dive', 'fin-rocket'], false],
    ['banjo-bouncer', 'Banjo the Bouncer', 'Minds the door at the dance', [93, 59, 48, 84, 66], '#283618', '#dda15e', 12, ['forearm', 'clothesline'], [['Guest List Slam', 'bodyslam'], ['Velvet Rope Elbow', 'elbow']], ['Last Dance Lariat', 'clothesline'], ['Closing Time', 'fin-lift'], false],
    ['captain-compost', 'Captain Compost', 'Never runs out of energy', [77, 62, 69, 90, 52], '#588157', '#a3b18a', 13, ['punch', 'shoulder'], [['Wheelbarrow Backbreaker', 'backbreaker'], ['Muck Spreader Elbow', 'elbow']], ['Second Wind Shoulder', 'rebound'], ['Compost Heap', 'splash'], false],
    ['pixel-pirate', 'Pixel Pirate', 'Speed-running gamer', [36, 95, 91, 33, 95], '#06d6a0', '#073b4c', 14, ['dropkick', 'chop'], [['Save Point Suplex', 'suplex'], ['Pixel Missile', 'missile']], ['Speedrun Kick', 'dropkick'], ['Level Up Leap', 'fin-rocket'], false],
    ['duchess-drizzle', 'Duchess Drizzle', 'Never without an umbrella', [50, 65, 70, 89, 76], '#457b9d', '#f1faee', 15, ['chop', 'forearm'], [['Puddle Suplex', 'suplex'], ['Downpour Crossbody', 'crossbody']], ['Umbrella Poke', 'punch'], ['Brolly Spin', 'fin-lift'], false],
    ['professor-pretzel', 'Professor Pretzel', 'Can tie herself in knots', [53, 75, 93, 63, 66], '#e76f51', '#f4a261', 16, ['chop', 'dropkick'], [['Knotted Backbreaker', 'backbreaker'], ['Downward Moonsault', 'moonsault']], ['Salted Kick', 'dropkick'], ['Twisted Pretzel', 'suplex'], false],
    ['thunderwool', 'Thunderwool', 'Sheep farmer, solid fleece', [94, 89, 45, 67, 55], '#495057', '#f8f9fa', 17, ['shoulder', 'clothesline'], [['Shearing Slam', 'bodyslam'], ['Hilltop Elbow', 'elbow']], ['Sheepdog Sprint', 'rebound'], ['Flock Drop', 'fin-lift'], true],
    ['kettlebell-kai', 'Kettlebell Kai', 'Counts every rep out loud', [86, 69, 57, 81, 57], '#f77f00', '#003049', 18, ['punch', 'lariat'], [['Deadlift Suplex', 'suplex'], ['Cooldown Splash', 'splash']], ['Rep Count Lariat', 'clothesline'], ['Rep Max Press', 'fin-lift'], false],
    ['moonbeam-mabel', 'Moonbeam Mabel', 'Does everything upside down', [46, 89, 94, 44, 77], '#22223b', '#f2e9e4', 19, ['dropkick', 'chop'], [['Upside-Down Suplex', 'suplex'], ['Crescent Moonsault', 'moonsault']], ['Starlight Kick', 'dropkick'], ['Full Moon Flip', 'fin-rocket'], false],
    ['sir-scone', 'Sir Scone', 'Knight of the tea room', [61, 90, 67, 37, 95], '#9d0208', '#ffba08', 20, ['forearm', 'chop'], [['Teatime Slam', 'bodyslam'], ['Clotted Crossbody', 'crossbody']], ['Jam Tomorrow Jab', 'punch'], ['Cream Tea Crash', 'splash'], false],
  ];

  // The proposed realistic set. Original people; no likeness of any real wrestler intended. Names need the
  // same clearance check as the game name before any release.
  // [id, name, nickname, style, stats, plate, no, basics, specials, signature, finisher]
  const CONTENDERS = [
    ['rosa-valdera', 'Rosa Valdera', 'Skylark', 'High-flyer', [45, 92, 95, 60, 58], '#c8324a', 1, ['dropkick', 'chop'], [['Skylark Moonsault', 'moonsault'], ['Valdera Suplex', 'suplex']], ['Wingbeat Kick', 'dropkick'], ['Skylark Spiral', 'fin-rocket']],
    ['dayo-adeyemi', 'Dayo Adeyemi', 'The Anchor', 'Powerhouse', [96, 48, 40, 90, 76], '#1d3557', 2, ['punch', 'shoulder'], [['Harbour Slam', 'bodyslam'], ['Dockside Splash', 'splash']], ['Tidebreaker Lariat', 'clothesline'], ['Anchor Drop', 'fin-lift']],
    ['hana-mori', 'Hana Mori', 'Iron Lotus', 'Striker', [70, 88, 80, 62, 50], '#6a4c93', 3, ['chop', 'dropkick'], [['Lotus Backbreaker', 'backbreaker'], ['Falling Petal', 'missile']], ['Petal Storm', 'dropkick'], ['Iron Bloom', 'fin-rocket']],
    ['callum-reid', 'Callum Reid', 'Highland Hammer', 'Brawler', [92, 60, 45, 85, 68], '#2d6a4f', 4, ['forearm', 'lariat'], [['Caber Toss', 'bodyslam'], ['Peak Elbow', 'elbow']], ['Glen Hammer', 'clothesline'], ['Highland Fling', 'fin-lift']],
    ['priya-shah', 'Priya Shah', 'The Comet', 'All-rounder', [62, 90, 86, 58, 54], '#d98a1f', 5, ['dropkick', 'forearm'], [['Orbit Suplex', 'suplex'], ['Comet Trail', 'crossbody']], ['Meteor Kick', 'dropkick'], ['Starfall', 'fin-rocket']],
    ['tomasz-nowak', 'Tomasz Nowak', 'Timber', 'Giant', [98, 35, 40, 95, 82], '#5c4033', 6, ['bigboot', 'chop'], [['Sawmill Slam', 'bodyslam'], ['Treetop Elbow', 'elbow']], ['Lumber Lariat', 'clothesline'], ['Timber Fall', 'fin-lift']],
    ['jada-brooks', 'Jada Brooks', 'Bulldozer', 'Powerhouse', [90, 66, 50, 84, 60], '#264653', 7, ['shoulder', 'forearm'], [['Groundwork Slam', 'bodyslam'], ['Site Clearance Splash', 'splash']], ['Full Throttle', 'rebound'], ['Bulldozer Drop', 'fin-lift']],
    ['mateo-rios', 'Mateo Ríos', 'The Rooftop', 'High-flyer', [48, 94, 96, 55, 57], '#d1553a', 8, ['dropkick', 'chop'], [['Rooftop Crossbody', 'crossbody'], ['Chimney Suplex', 'suplex']], ['Skyline Kick', 'dropkick'], ['Rooftop Corkscrew', 'fin-rocket']],
    ['grace-lind', 'Grace Lind', 'Northern Light', 'Technician', [74, 70, 66, 82, 58], '#3a7bd5', 9, ['forearm', 'dropkick'], [['Fjord Suplex', 'suplex'], ['Polar Elbow', 'elbow']], ['Midnight Sun Kick', 'dropkick'], ['Aurora Bridge', 'suplex']],
    ['samir-haddad', 'Samir Haddad', 'The Engineer', 'Technician', [76, 68, 62, 88, 56], '#3a5a40', 10, ['punch', 'chop'], [['Load-bearing Backbreaker', 'backbreaker'], ['Cantilever Elbow', 'elbow']], ['Precision Strike', 'punch'], ['Blueprint Slam', 'fin-lift']],
    ['ika-fale', 'Ika Fale', 'Tidewall', 'Gentle giant', [95, 40, 52, 93, 70], '#0081a7', 11, ['bigboot', 'shoulder'], [['Breakwater Slam', 'bodyslam'], ['High Tide Splash', 'splash']], ['Undertow Lariat', 'clothesline'], ['King Tide Drop', 'fin-lift']],
    ['bernie-marsh', 'Bernie Marsh', 'Old Reliable', 'Veteran brawler', [80, 50, 45, 90, 85], '#7f5539', 12, ['punch', 'lariat'], [['Old School Suplex', 'suplex'], ['Veteran’s Elbow', 'elbow']], ['Thirty Years Lariat', 'clothesline'], ['Long Service Slam', 'fin-lift']],
  ];

  const move = (tier, name, anim, extra = {}) => {
    const cls = ANIMS[anim].cls;
    const power = tier === 'special' ? POWER.special[cls] : tier === 'signature' ? POWER.signature : tier === 'finisher' ? POWER.finisher : extra.power;
    return {tier, name, anim, cls, power, word:extra.word || WORD[anim], rule:tier === 'special' ? (cls === 'strike' ? RULE.basic : RULE[cls]) : RULE[tier]};
  };
  const moveSet = (basics, specials, sig, fin) => [
    ...basics.map(id => move('basic', BASICS[id].name, BASICS[id].anim, BASICS[id])),
    ...specials.map(([name, anim]) => move('special', name, anim)),
    move('signature', sig[0], sig[1]),
    move('finisher', fin[0], fin[1]),
  ];
  const stats = s => ({power:s[0], speed:s[1], agility:s[2], stamina:s[3], crowd:s[4]});
  const WRESTLERS = {};
  for (const [id, name, tag, s, plate, accent, no, basics, specials, sig, fin, art] of SHOWSTOPPERS) {
    WRESTLERS[id] = {id, name, tag, set:'showstoppers', stats:stats(s), plate, accent, no, art:!!art, moves:moveSet(basics, specials, sig, fin)};
  }
  for (const [id, name, nick, style, s, plate, no, basics, specials, sig, fin] of CONTENDERS) {
    WRESTLERS[id] = {id, name, nick, style, tag:`“${nick}” · ${style}`, set:'contenders', stats:stats(s), plate, accent:'#e9eef6', no, art:false,
      moves:moveSet(basics, specials, sig, fin)};
  }
  const SETS = {showstoppers:{label:'Showstoppers', count:SHOWSTOPPERS.length}, contenders:{label:'Contenders', count:CONTENDERS.length}};

  // Proposed damage (untested): move power plus a tenth of how far the class stat is from 60.
  // A Finisher never does less than 35, so one that is allowed (target at 35 or less) always ends that wrestler's match.
  const damage = (wrestler, m) => Math.max(m.tier === 'finisher' ? POWER.finisher : 1,
    Math.round(m.power + (wrestler.stats[CLASSES[m.cls].stat] - 60) / 10));
  const findMove = (id, tier, index = 0) => WRESTLERS[id].moves.filter(m => m.tier === tier)[index];

  Object.assign(TT, {CLASSES, ANIMS, BASICS, POWER, RULE, WRESTLERS, SETS, damage, findMove});
})();
