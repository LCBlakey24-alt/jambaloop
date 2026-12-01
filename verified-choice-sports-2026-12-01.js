// Multiple-choice and true/false depth for the general sport topic
// (1 December 2026). Brings `sports` to at least 30 multiple-choice and 15
// true/false questions in every difficulty band. Each record names the rule
// book or official page that was opened on 1 December 2026, a short evidence
// note and its factual scope. The per-record dates do not claim a review of the
// whole library, and public/content-date.js is unchanged. Record ids start
// with "mcs-". Football, NBA, NFL, NHL, Formula 1 and the Olympics have their
// own topics and are left alone here.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, factualScope, extra = {}) =>
  Object.freeze({id, type, difficulty, prompt, answer, source, evidence, factualScope,
    verifiedOn: '2026-12-01', reviewedOn: '2026-12-01', status: 'verified', mayChange: false, ...extra});
const choice = (id, difficulty, prompt, answer, distractors, source, evidence, scope, extra) =>
  reviewed(id, 'choice', difficulty, prompt, answer, source, evidence, scope,
    {distractors: Object.freeze(distractors), ...extra});
const truth = (id, difficulty, prompt, answer, source, evidence, scope, extra) =>
  reviewed(id, 'boolean', difficulty, prompt, answer, source, evidence, scope, extra);
// Rule books are revised from time to time; these answers follow the edition opened today.
const edition = {mayChange: true, asOf: '2026-12-01'};

const cricketLaws = 'https://www.lords.org/getmedia/1d908298-5c44-468d-b6a7-e1414a1296e0/Laws-of-Cricket-2017-Code-4th-Edition-(2026)_3.pdf';
const golfRule = rule => `https://www.randa.org/en/rog/the-rules-of-golf/rule-${rule}`;
const golfDefinitions = 'https://www.randa.org/en/rog/definitions';
const openFirsts = 'https://www.theopen.com/latest/notable-firsts-at-the-open';
const ryderCup = 'https://www.rydercup.com/history';
const rugbyLaw = path => `https://passport.world.rugby/laws-of-the-game/laws-by-number/${path}/`;
const volleyballRules = 'https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf';
const hockeyRules = 'https://www.fih.hockey/static-assets/pdf/fih-Rules-of-hockey-2026-final.pdf';
const netballRules = 'https://netballhamilton.org.nz/media/1997/world-netball-rules-book-2024.pdf';
const snookerRules = 'https://www.wpbsa.com/wp-content/uploads/2198_WPBSA-Rulebook-2024-25.pdf';
const dartsRules = 'https://dartswdf.com/storage/uploads/fb05b306-c92c-4f08-b512-affb092a1b3d/2018-02-28_WDF_Playing_and_Tournament_Rules_rev20.pdf';
const boatRace = 'https://www.theboatrace.org/results/the-mens-boat-race';
const epsom = 'https://www.thejockeyclub.co.uk/epsom/the-derby/';
const badmintonLaws = 'https://system.bwfbadminton.com/documents/folder_1_81/Regulations/Laws/Part%20II%20Section%201A%20-%20Laws%20of%20Badminton%20-%20June%202016%20Revised.pdf';
const badmintonScoring2026 = 'https://usabadminton.org/bwf-approves-3x15-scoring-system/';

const sports = [
  // Easy multiple choice
  choice('mcs-boat-race-universities', 1, 'Which two universities row against each other in the Boat Race?',
    'Oxford and Cambridge', ['Durham and York', 'Edinburgh and Glasgow', 'Bristol and Exeter'], boatRace,
    'The Boat Race’s men’s results table lists every race since 1829, each winner being Oxford or Cambridge (apart from the 1877 dead heat).', 'The Oxford and Cambridge Boat Race'),
  choice('mcs-ryder-cup-sport', 1, 'In which sport is the Ryder Cup played?',
    'Golf', ['Tennis', 'Cricket', 'Rugby union'], ryderCup,
    'The Ryder Cup’s official history table lists each match at a golf venue, such as Worcester Country Club in 1927 and Adare Manor in 2027.', 'The Ryder Cup'),
  choice('mcs-golf-green', 1, 'In golf, what is the specially prepared area of short grass that contains the hole called?',
    'The green', ['The fairway', 'The tee', 'The rough'], golfDefinitions,
    'R&A definition of putting green: the area “specially prepared for putting”, which “contains the hole into which the player tries to play a ball”.', 'Rules of Golf definitions'),
  choice('mcs-golf-caddie', 2, 'In golf, what is the person who carries a player’s clubs during a round called?',
    'A caddie', ['A marshal', 'A starter', 'A steward'], golfDefinitions,
    'R&A definition of caddie: someone who helps a player during a round, including by carrying, transporting or handling the player’s clubs.', 'Rules of Golf definitions'),
  choice('mcs-cricket-lbw', 2, 'In cricket, what does the abbreviation LBW stand for?',
    'Leg before wicket', ['Long ball wide', 'Leg beside wicket', 'Line behind wicket'], cricketLaws,
    'MCC Laws: Law 36 is “Leg before wicket”, and Law 18.11.1.5 lists the dismissal as “LBW”.', 'MCC Laws of Cricket, 2017 Code, 4th edition (2026)'),
  choice('mcs-darts-oche', 2, 'In darts, what is the name of the line a player must stand behind when throwing?',
    'The oche', ['The crease', 'The hack', 'The baseline'], dartsRules,
    'WDF rules 6.02–6.04: a raised Oche marks the minimum throwing distance, and no dart may be thrown with the feet anywhere other than behind it.', 'WDF Playing and Tournament Rules, 20th revised edition (2018)'),
  // Medium multiple choice
  choice('mcs-epsom-derby-oaks', 3, 'At which racecourse are the Derby and the Oaks run?',
    'Epsom Downs', ['Ascot', 'Newmarket', 'Goodwood'], epsom,
    'The Jockey Club: “The Derby Festival at Epsom Downs Racecourse featuring The Oaks and The Derby”.', 'The Derby Festival, held each June', edition),
  choice('mcs-cricket-no-ball-front-foot', 3, 'In cricket, what does the umpire call if no part of the bowler’s front foot lands behind the popping crease?',
    'A no ball', ['A wide', 'A dead ball', 'A short run'], cricketLaws,
    'MCC Law 21.5.2: some part of the front foot must land behind the popping crease; if not, the bowler’s end umpire shall call and signal No ball.', 'MCC Laws of Cricket, 2017 Code, 4th edition (2026)', edition),
  choice('mcs-rugby-yellow-card', 4, 'Under World Rugby’s laws, how long is a player suspended for after being shown a yellow card?',
    '10 minutes', ['5 minutes', '20 minutes', '30 minutes'], rugbyLaw('9-foul-play'),
    'World Rugby Law 9.29: “When a player is being cautioned and suspended for 10 minutes, the referee will show that player a yellow card.”', 'World Rugby Laws of the Game as published on 1 December 2026', edition),
  // Hard multiple choice
  choice('mcs-open-first-venue', 5, 'At which golf club was the first Open Championship played, in 1860?',
    'Prestwick', ['St Andrews', 'Musselburgh', 'Muirfield'], openFirsts,
    'The Open: “Willie Park Snr holds that honour, after winning The 1st Open at Prestwick in October 1860.”', 'The first Open Championship, 1860'),
  choice('mcs-claret-jug-first-presented', 5, 'Where was the Claret Jug first presented to the winner of The Open, in 1873?',
    'St Andrews', ['Prestwick', 'Carnoustie', 'Royal Troon'], openFirsts,
    'The Open: “The Claret Jug was first presented at St Andrews in 1873, with Tom Kidd the recipient.”', 'The Open, 1873'),
  choice('mcs-ryder-cup-first-venue', 6, 'Which venue hosted the first Ryder Cup, in 1927?',
    'Worcester Country Club', ['Moortown Golf Club', 'Scioto Country Club', 'Southport and Ainsdale Golf Club'], ryderCup,
    'Ryder Cup history table: the earliest match, 1927, was at Worcester Country Club (9½–2½); 1929 Moortown, 1931 Scioto, 1933 Southport and Ainsdale.', 'The 1927 Ryder Cup'),
  choice('mcs-golf-club-limit', 5, 'Under the Rules of Golf, what is the maximum number of clubs a player may start a round with?',
    '14', ['10', '12', '13'], golfRule(4),
    'R&A Rule 4.1b(1): a player must not “start a round with more than 14 clubs”.', 'Rules of Golf as published on 1 December 2026', edition),
  choice('mcs-golf-hole-diameter', 6, 'Under the Rules of Golf, what is the diameter of the hole?',
    '108 mm', ['114 mm', '121 mm', '127 mm'], golfDefinitions,
    'R&A definition of hole: it must be 4¼ inches (108 mm) in diameter and at least 4 inches (101.6 mm) deep.', 'Rules of Golf definitions as published on 1 December 2026', edition),
  choice('mcs-cricket-timed-out', 5, 'Under the Laws of Cricket, how soon after a dismissal must the incoming batter be ready, or risk being timed out?',
    '3 minutes', ['5 minutes', '8 minutes', '10 minutes'], cricketLaws,
    'MCC Law 40.1.1: the incoming batter must be ready to receive the ball “within 3 minutes of the dismissal or retirement”, otherwise they are out, Timed out.', 'MCC Laws of Cricket (2026); some competitions set shorter limits in their playing conditions', edition),
  choice('mcs-cricket-wide-stumped', 6, 'Under the Laws of Cricket, which of these dismissals is still possible off a ball called a Wide?',
    'Stumped', ['Bowled', 'Caught', 'LBW'], cricketLaws,
    'MCC Law 22.9: when Wide ball has been called, neither batter shall be out except under Laws 35 (Hit wicket), 37 (Obstructing the field), 38 (Run out) or 39 (Stumped).', 'MCC Laws of Cricket, 2017 Code, 4th edition (2026)', edition),
  choice('mcs-rugby-lineout-five-metre', 5, 'In a rugby union lineout, the throw must reach which line before it touches the ground or a player?',
    'The five-metre line', ['The 10-metre line', 'The 15-metre line', 'The 22-metre line'], rugbyLaw('18-touch-quick-throw-and-lineout'),
    'World Rugby Law 18.23(b): the throw must “reach the five-metre line before it hits the ground”, and 18.25 bars stopping it travelling five metres.', 'World Rugby Laws of the Game as published on 1 December 2026', edition),
  choice('mcs-volleyball-fifth-set', 5, 'Under FIVB rules, a deciding fifth set in indoor volleyball is played to how many points?',
    '15 points', ['11 points', '21 points', '25 points'], volleyballRules,
    'FIVB Rule 6.3.2: in the case of a 2–2 tie, the deciding 5th set is played to 15 points with a minimum lead of 2 points.', 'FIVB Official Volleyball Rules 2025–2028', edition),
  choice('mcs-hockey-green-card', 5, 'Under FIH rules, which colour card is shown for a two-minute temporary suspension in hockey?',
    'Green', ['Yellow', 'Blue', 'White'], hockeyRules,
    'FIH Rule 14.1: a player may be warned and temporarily suspended for 2 minutes of playing time, indicated by a green card; a yellow card is at least 5 minutes.', 'FIH Rules of Hockey 2026', edition),
  choice('mcs-netball-centre-thirds', 5, 'Under World Netball rules, which position may play in both goal thirds but not in either goal circle?',
    'Centre', ['Wing Attack', 'Goal Attack', 'Wing Defence'], netballRules,
    'World Netball Rule 3 playing areas: Centre 2, 3 and 4 (both goal thirds and the centre third); Wing Attack 2 and 3; Goal Attack 1, 2 and 3; Wing Defence 3 and 4.', 'World Netball Rules of Netball, 2024 edition', edition),
  choice('mcs-darts-bust', 5, 'In darts, what is it called when a player scores more than the points remaining, so that throw does not count?',
    'A bust', ['A Shanghai', 'A Robin Hood', 'A madhouse'], dartsRules,
    'WDF rule 2.05: “The Bust Rule shall apply”: if a player scores more points than remain, the throw shall not count and the score stays as it was.', 'WDF Playing and Tournament Rules, 20th revised edition (2018)', edition),
  choice('mcs-snooker-minimum-foul', 5, 'Under WPBSA rules, what is the minimum penalty for a foul in snooker?',
    '4 points', ['1 point', '3 points', '6 points'], snookerRules,
    'WPBSA Section 3, Rule 11: the listed fouls “incur four penalty points unless higher penalty points are indicated”.', 'WPBSA Official Rules of the Games of Snooker and Billiards, September 2024', edition),
  choice('mcs-snooker-level-scores', 5, 'In snooker, what happens if the scores are level after the final black is potted?',
    'The black is re-spotted', ['The frame is replayed', 'The frame is shared', 'The pink is re-spotted'], snookerRules,
    'WPBSA Section 3, Rule 4: if the scores are equal when the last black is potted or fouled, the Black is spotted, lots are drawn and the first pot or foul ends the frame.', 'WPBSA rules, September 2024; frames where aggregate scores do not matter', edition),
  choice('mcs-boat-race-first-venue', 6, 'Where was the first men’s Boat Race between Oxford and Cambridge rowed, in 1829?',
    'Henley-on-Thames', ['Putney', 'Mortlake', 'Westminster'], boatRace,
    'The Boat Race results notes: “The Course is Putney to Mortlake except 1829 (Henley)”; Oxford won that first race easily.', 'The 1829 Boat Race'),
  choice('mcs-oaks-fillies', 5, 'In British flat racing, the Oaks is a Classic open only to which horses?',
    'Fillies', ['Colts', 'Geldings', 'Stallions'], epsom,
    'The Jockey Club: “the Group 1 Oaks, is a fillies-only Classic run over the same course and distance as the Coronation Cup and Derby”.', 'The Oaks'),
  choice('mcs-badminton-feathers', 6, 'Under the Laws of Badminton, how many feathers does a feathered shuttle have?',
    '16', ['8', '12', '18'], badmintonLaws,
    'BWF Law 2.2.1: “The shuttle shall have 16 feathers fixed in the base.”', 'BWF Laws of Badminton, June 2016 revision; feathered shuttles only', edition),

  // Easy true or false
  truth('mcs-tf-snooker-pot-white', 1, 'In snooker, a player scores points by potting the white cue ball.', false, snookerRules,
    'WPBSA Section 3, Rule 11(a)(vii): causing the cue-ball to be pocketed is a foul, which gives penalty points to the opponent.', 'WPBSA rules, September 2024', edition),
  truth('mcs-tf-rugby-lineout-touch', 2, 'In rugby union, a lineout can be used to restart play after the ball goes into touch.', true, rugbyLaw('18-touch-quick-throw-and-lineout'),
    'World Rugby Law 18: after the ball goes into touch, play restarts with a quick throw or a lineout formed on the mark of touch (18.8–18.9).', 'World Rugby Laws of the Game as published on 1 December 2026', edition),
  truth('mcs-tf-netball-keeper-shoots', 2, 'In netball, the Goal Keeper is allowed to shoot at goal.', false, netballRules,
    'World Netball Rules: a shot is made by a Goal Shooter or Goal Attack; the Goal Keeper may only play in areas 4 and 5, the defending end.', 'World Netball Rules of Netball, 2024 edition', edition),
  truth('mcs-tf-volleyball-three-sets', 2, 'Under FIVB rules, an indoor volleyball match is won by the first team to win three sets.', true, volleyballRules,
    'FIVB Rule 6.3.1: “The match is won by the team that wins three sets.”', 'FIVB Official Volleyball Rules 2025–2028; indoor volleyball, not beach', edition),
  // Medium true or false
  truth('mcs-tf-darts-treble-finish', 3, 'Under World Darts Federation rules, a leg can be won by finishing on a treble.', false, dartsRules,
    'WDF rule 2.02: each leg is played with a double finish; the player must land a dart in the Double Ring or Bull.', 'WDF Playing and Tournament Rules, 20th revised edition (2018)', edition),
  truth('mcs-tf-hockey-back-of-stick', 3, 'Under FIH rules, hockey players may play the ball with the rounded back of the stick.', false, hockeyRules,
    'FIH Rule 9.5: “Players must not play the ball with the back of the stick.”', 'FIH Rules of Hockey 2026', edition),
  truth('mcs-tf-badminton-receiver-scores', 4, 'In badminton, the receiving side can score a point by winning a rally.', true, badmintonLaws,
    'BWF Laws 10.3.2 and 11.3.2: if the receiver or receiving side wins a rally, it scores a point and becomes the new server.', 'BWF Laws of Badminton (rally-point scoring)', edition),
  truth('mcs-tf-boat-race-course', 3, 'The Boat Race course runs from Putney to Mortlake.', true, boatRace,
    'The Boat Race results notes: “The Course is Putney to Mortlake”, with a few early exceptions such as Henley in 1829.', 'The Championship Course used for the modern Boat Race'),
  // Hard true or false
  truth('mcs-tf-golf-search-five-minutes', 5, 'Under the Rules of Golf, a player has five minutes to search for a ball before it is lost.', false, golfRule(18),
    'R&A Rule 18.2a(1): “A ball is lost if not found in three minutes after the player or their caddie begins to search for it.”', 'Rules of Golf as published on 1 December 2026', edition),
  truth('mcs-tf-volleyball-libero-serve', 6, 'Under FIVB rules, the libero is allowed to serve.', false, volleyballRules,
    'FIVB Rule 19.3.1.3: the Libero “may not serve, block or attempt to block”.', 'FIVB Official Volleyball Rules 2025–2028; some national competitions vary this', edition),
  truth('mcs-tf-snooker-jump-shot', 5, 'Under WPBSA rules, playing a jump shot in snooker is a foul.', true, snookerRules,
    'WPBSA Section 3, Rule 11(a)(x): playing a jump shot is listed among the fouls.', 'WPBSA rules, September 2024', edition),
  truth('mcs-tf-boat-race-1877-dead-heat', 6, 'The 1877 men’s Boat Race ended in a dead heat.', true, boatRace,
    'The Boat Race results table lists race 34, 1877, as “Dead Heat”.', 'The 1877 men’s Boat Race'),
  truth('mcs-tf-badminton-2026-vote', 5, 'In 2026, badminton’s world governing body voted to keep games played to 21 points.', false, badmintonScoring2026,
    'USA Badminton: at its 87th Annual General Meeting the BWF membership voted to adopt the 3×15 scoring system, coming into effect on 4 January 2027.', 'BWF vote, April 2026'),
  truth('mcs-tf-rugby-lineout-two-players', 6, 'Under World Rugby’s laws, a lineout needs at least two players from each team.', true, rugbyLaw('18-touch-quick-throw-and-lineout'),
    'World Rugby Law 18.11: “A minimum of two players from each team are required to form a lineout.”', 'World Rugby Laws of the Game as published on 1 December 2026', edition),
  truth('mcs-tf-cricket-non-striker-run-out', 5, 'Under the Laws of Cricket, a non-striker who leaves their ground too early can be run out by the bowler.', true, cricketLaws,
    'MCC Law 38.3.1: a non-striker out of their ground before the bowler’s arm reaches the top of the delivery swing is liable to be run out by the bowler.', 'MCC Laws of Cricket, 2017 Code, 4th edition (2026)', edition),
];

export const reviewedChoiceSports = Object.freeze({sports: Object.freeze(sports)});
// The multiple-choice records join the verified catalogue in verified-questions.js;
// questions.js serves the true/false records through its reviewed-format loop.
export const reviewedChoicesSports = Object.freeze({sports: Object.freeze(sports.filter(row => row.type === 'choice'))});
