// Additional Sports variety reviewed on 1 December 2026, after the original
// Sports depth pack arrived in PR #200. The overlapping oche item was removed.
// Each primary page below was opened during this bounded review. These dates
// do not advance the whole-library factsCheckedOn label.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, factualScope, extra = {}) =>
  Object.freeze({id: `sports-dec1-${id}`, type, difficulty, prompt, answer, source,
    evidence, factualScope, verifiedOn: '2026-12-01', reviewedOn: '2026-12-01',
    status: 'verified', mayChange: false, ...extra});
const choice = (id, difficulty, prompt, answer, distractors, source, evidence, scope, extra) =>
  reviewed(id, 'choice', difficulty, prompt, answer, source, evidence, scope,
    {distractors: Object.freeze(distractors), ...extra});
const truth = (id, difficulty, prompt, answer, source, evidence, scope, extra) =>
  reviewed(id, 'boolean', difficulty, prompt, answer, source, evidence, scope, extra);
const edition = Object.freeze({mayChange: true, asOf: '2026-12-01'});

const boccia = 'https://www.paralympic.org/boccia';
const boccia2024 = 'https://www.paralympic.org/paris-2024/feature/paris-2024-introduction-boccia';
const goalball = 'https://www.paralympics.org.uk/sports/goalball';
const rowing = 'https://www.britishrowing.org/go-rowing/types-of-rowing/sliding-seat-rowing/';
const usRowing = 'https://usrowing.org/learn-about-rowing/disciplines';
const fencing = 'https://www.britishfencing.com/explore-fencing-glossary-of-fencing-terms/';
const curling = 'https://worldcurling.org/about/curling/';
const usaCurling = 'https://www.usacurling.org/intro-to-curling';
const judo = 'https://www.britishjudo.org.uk/british-judo-to-adopt-judogi-rules-from-2019-british-championships/';
const track = 'https://www.uci.org/article/2026-tissot-uci-track-cycling-world-championships-the-events-on-the-programme-explained/46eP11hzhWrEIl7J8CRrIT';
const darts = 'https://help.pdc.tv/rankings/pdc-rankings-rules';
const equestrian = 'https://www.fei.org/node/38138';
const volleyball = 'https://www.fivb.com/volleyball/the-game/';
const squashBoast = 'https://engsquash.accelerate.sport/es_blog_articles/coaching-the-boast/';
const squashRules = 'https://data.englandsquash.com/files?fileName=WSF+Rules+of+Squash+2025.pdf';

const sports = [
  // Five approachable additions; the existing Medium choice pool already meets its target.
  choice('boccia-jack-colour', 2, 'What colour is the target ball, or jack, in boccia?',
    'White', ['Red', 'Blue', 'Black'], boccia,
    'The IPC identifies the jack as the white target ball.', 'Boccia equipment'),
  choice('judo-uniform-sport', 2, 'In which sport do competitors wear a uniform called a judogi?',
    'Judo', ['Fencing', 'Cricket', 'Rowing'], judo,
    'British Judo discusses its competitors wearing and adjusting their judogi.', 'Name of the judo uniform'),
  choice('curling-sweeping-tool', 2, 'What do curlers use to sweep the ice in front of a moving stone?',
    'A brush or broom', ['A hockey stick', 'A tennis racket', 'A ski pole'], usaCurling,
    'USA Curling lists a broom as equipment used for sweeping.', 'Curling with sweeping; wheelchair curling excluded'),
  choice('rowing-sliding-seat', 2, 'Which part of a sliding-seat rowing boat moves back and forth underneath the rower?',
    'The seat', ['The bow', 'The hull', 'The rudder'], rowing,
    'British Rowing describes seats on wheels moving along runners.', 'Sliding-seat rowing boats'),
  choice('dressage-animal', 1, 'Which animal performs trained movements with its rider in dressage?',
    'A horse', ['A camel', 'An elephant', 'A llama'], equestrian,
    'The FEI describes dressage as movements performed by horse and rider.', 'FEI equestrian dressage'),

  // Medium and Hard terminology/mechanics; no extra level-6 Board Race rows.
  choice('fencing-piste', 3, 'What is the strip on which a fencing bout takes place called?',
    'A piste', ['A crease', 'A peloton', 'A dojo'], fencing,
    'British Fencing defines piste as the fencing field of play.', 'Fencing terminology'),
  choice('fencing-riposte', 5, 'In fencing, what is an attacking action made after successfully parrying an opponent’s attack called?',
    'A riposte', ['A feint', 'A parry', 'A disengagement'], fencing,
    'A riposte is the offensive response following a successful parry.', 'Fencing terminology'),
  choice('fencing-plastron', 5, 'What is the protective half-jacket worn underneath a fencing jacket called?',
    'A plastron', ['A pommel', 'A body wire', 'A coquille'], fencing,
    'A plastron adds protection under the jacket on the sword-arm side.', 'The fencer’s under-jacket, not a coach’s padded jacket'),
  choice('rowing-pair-symbol', 5, 'In rowing boat abbreviations, what does “2−” represent?',
    'A coxless pair', ['A double scull', 'A coxed pair', 'A coxless four'], rowing,
    'British Rowing labels the two-person sweep boat 2− as a coxless pair.', 'Sliding-seat boat abbreviations; minus sign means no cox'),
  choice('rowing-pair-steering', 4, 'How is the rudder normally steered in a coxless pair?',
    'Through a foot-operated linkage', ['Through a hand-operated tiller', 'Through the sliding seat’s movement', 'Through rotation of an oar handle'], rowing,
    'The rudder connects by wires to a rower’s shoe.', 'A coxless pair fitted with a rudder'),
  choice('cycling-keirin', 4, 'Which track cycling event begins with riders following a motorised pacer before sprinting?',
    'Keirin', ['Madison', 'Individual pursuit', 'Scratch race'], track,
    'The UCI describes the keirin starting behind a derny pacer.', 'Track cycling keirin'),
  choice('cycling-madison-change', 4, 'In a Madison track cycling race, how do teammates commonly propel one another back into the racing action?',
    'With a hand sling', ['By passing a baton', 'By changing bicycles', 'By pulling on a towing strap'], track,
    'The recovering Madison teammate returns to racing through a hand sling.', 'Madison rider exchanges'),
  choice('cycling-omnium-exclusion', 5, 'Which event was NOT part of the four-event omnium at the 2026 UCI Track World Championships?',
    'Individual pursuit', ['Scratch race', 'Tempo race', 'Elimination race'], track,
    'The 2026 omnium comprises scratch, tempo, elimination and points races.', '2026 UCI Track World Championships programme', edition),
  choice('curling-hammer', 3, 'In curling, having “the hammer” gives a team which advantage?',
    'Delivering the last stone of an end', ['Delivering the first stone of an end', 'Playing one extra stone in that end', 'Removing an opponent’s stone before the end'], curling,
    'The hammer gives a team the final delivery in an end.', 'Curling last-stone advantage'),
  choice('curling-guard', 4, 'In curling, what is a stone placed in front of the house to protect another stone called?',
    'A guard', ['A take-out', 'A blank end', 'A hammer'], usaCurling,
    'USA Curling describes a guard as a stone positioned to shield another.', 'Curling shot terminology'),
  choice('goalball-court-markings', 4, 'In regulation goalball, what helps players identify the court lines?',
    'Tactile floor markings', ['Flashing floor lights', 'Electronic sound beacons', 'Spoken directions through earpieces'], goalball,
    'ParalympicsGB explains that tactile markings provide court orientation.', 'Goalball court markings'),
  choice('boccia-ramp-class', 5, 'At the Paris 2024 Paralympics, which boccia class allowed athletes to use a ramp and pointer?',
    'BC3', ['BC1', 'BC2', 'BC4'], boccia2024,
    'The IPC’s Paris guide identifies ramp-and-pointer use with BC3.', 'Paris 2024 boccia classification', edition),
  choice('dressage-piaffe', 5, 'Which dressage movement is a highly collected trot performed on the spot?',
    'Piaffe', ['Passage', 'Extended trot', 'Canter pirouette'], equestrian,
    'The FEI describes piaffe as a collected trot staying in place.', 'Dressage movement terminology'),
  choice('volleyball-libero', 3, 'What is the specialist defensive player wearing a contrasting jersey in indoor volleyball called?',
    'The libero', ['The setter', 'The opposite hitter', 'The middle blocker'], volleyball,
    'FIVB identifies the libero as a defensive specialist in a different jersey.', 'Indoor volleyball positions'),
  choice('squash-boast', 4, 'In squash, what is a shot that hits a side wall before reaching the front wall called?',
    'A boast', ['A straight drive', 'A straight drop', 'A straight lob'], squashBoast,
    'England Squash defines the boast by side-wall contact before front-wall contact.', 'Squash shot terminology'),

  // Twelve distinct statements, balanced six true / six false.
  truth('curling-granite', 2, 'The stones used in championship curling are made from granite.', true, curling,
    'World Curling describes its stones as a special type of granite.', 'Championship curling equipment'),
  truth('goalball-crowd', 2, 'Goalball spectators are encouraged to shout continuously while the ball is in play.', false, goalball,
    'ParalympicsGB requires crowd silence during play so players can hear the ball.', 'Spectator behaviour during live goalball play'),
  truth('boccia-hands-only', 2, 'At Paris 2024, every boccia athlete had to release the ball using a hand.', false, boccia2024,
    'BC1 athletes could play with their feet; BC3 athletes could use ramps.', 'Paris 2024 boccia', edition),
  truth('rowing-sculling-oars', 3, 'In sculling, each rower uses two oars.', true, usRowing,
    'USRowing: athletes with two oars, one in each hand, are scullers; sweep rowers have one.', 'Sculling technique'),
  truth('curling-both-score', 4, 'In standard curling, both teams can score points in the same end.', false, curling,
    'World Curling specifies that at most one team scores in an end.', 'Standard curling scoring'),
  truth('boccia-six-balls', 3, 'At Paris 2024, each boccia side had six coloured balls to play in an end.', true, boccia2024,
    'The IPC assigns six red balls to one side and six blue to the other.', 'Paris 2024 boccia; the jack is additional', edition),
  truth('goalball-goal-width', 5, 'In the goalball rules described by ParalympicsGB in 2026, each goal spans the nine-metre width of the court.', true, goalball,
    'ParalympicsGB gives the full-width goal as nine metres.', 'ParalympicsGB goalball rules checked 1 December 2026', edition),
  truth('cycling-time-trial-start', 5, 'At the 2026 UCI Track World Championships, the kilometre time trial used a flying start.', false, track,
    'The UCI specifies a standstill start for the kilometre time trial.', '2026 UCI Track World Championships programme', edition),
  truth('fencing-epee-double', 4, 'In épée fencing, two opponents can register hits on each other simultaneously.', true, fencing,
    'British Fencing describes simultaneous scoring contacts as épée double hits.', 'Épée double-hit principle, not the final tied deciding hit'),
  truth('darts-fallen-score', 4, 'Under the 2027 PDC UK Open qualifier rules, a dart falling out before retrieval still counts if its score was called.', false, darts,
    'The PDC excludes darts that fall out before retrieval, despite earlier calls.', '2027 UK Open Amateur Qualifier Series, rule 10.6; published rules re-read 5 December 2026', edition),
  truth('squash-service-foot', 4, 'The 2025 squash singles rules allow a serve with both feet completely outside the service box.', false, squashRules,
    'Rule 5.7.2 requires one foot inside the box without touching its boundary.', 'WSF Singles Rules 2025 v1.1, rule 5.7.2', edition),
  truth('curling-biter-score', 4, 'A curling stone merely touching the edge of the house can be eligible to score.', true, curling,
    'Stones in or touching the house can count if closer than opposing stones.', 'Eligibility to score, not an automatic point'),
];

export const reviewedSportsDecember1 = Object.freeze({sports: Object.freeze(sports)});
export const reviewedSportsChoicesDecember1 = Object.freeze({
  sports: Object.freeze(sports.filter(row => row.type === 'choice')),
});
