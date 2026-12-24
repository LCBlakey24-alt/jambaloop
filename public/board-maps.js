// The four Board Race boards (owner, 24 December 2026: "a much more intricate board… different boards for different
// lengths of games"). A map is only where things stand: the rules (spaces, fork, corners) are in board-route.js.
// Every place is on a sheet 1120 wide and 870 high; the scenery behind it is /boards/<id>.svg on the same sheet.
import { boardFork } from './board-route.js';

export const SHEET = Object.freeze({ width: 1120, height: 870 });
export const SIGNPOST = Object.freeze({ width: 138, height: 44 });

// Four stretches of road through the points given: the start to the fork, the two lanes, and the rejoin to the finish.
// `space` is how wide a space is drawn. `sign` is the clear patch (left, top, width, height) where the next six spaces
// are listed and the die is rolled; `signs` is where each lane's little signpost stands (its middle).
export const boardMaps = Object.freeze({
  16: { id: 'garden', name: 'Garden Dash', length: 'Quick', space: 108, sign: [60, 470, 420, 160], signs: { power: [620, 530], questions: [995, 830] },
    lead: [[110, 752], [250, 790], [400, 772], [520, 700]],
    power: [[520, 700], [640, 610], [760, 560], [870, 480]],
    questions: [[520, 700], [640, 780], [790, 800], [930, 770], [1025, 680], [1000, 560], [870, 480]],
    rest: [[870, 480], [985, 390], [1015, 260], [930, 140], [780, 100], [650, 170], [620, 310], [500, 390], [350, 370], [250, 270], [130, 180]] },
  24: { id: 'island', name: 'Treasure Island', length: 'Standard', space: 94, sign: [336, 234, 446, 164], signs: { power: [760, 515], questions: [1025, 835] },
    lead: [[95, 560], [110, 690], [220, 780], [350, 805], [480, 790]],
    power: [[480, 790], [590, 695], [735, 640], [850, 540], [960, 400]],
    questions: [[480, 790], [620, 812], [780, 812], [940, 788], [1050, 700], [1062, 570], [1035, 465], [960, 400]],
    rest: [[960, 400], [1015, 270], [930, 155], [790, 95], [620, 78], [450, 90], [290, 130], [175, 230], [190, 370], [290, 465], [420, 520], [545, 570]] },
  32: { id: 'summit', name: 'Snowy Summit', length: 'Long', space: 86, sign: [24, 28, 392, 160], signs: { power: [420, 715], questions: [990, 535] },
    lead: [[80, 790], [300, 805], [520, 790], [760, 770]],
    power: [[760, 770], [780, 670], [640, 620], [430, 640], [230, 610]],
    questions: [[760, 770], [900, 810], [1030, 740], [1000, 630], [860, 570], [700, 530], [500, 545], [330, 530], [230, 610]],
    rest: [[230, 610], [100, 560], [100, 440], [230, 380], [420, 430], [620, 420], [820, 450], [990, 420], [1010, 300], [880, 250], [720, 300], [560, 290], [460, 210], [560, 120]] },
  40: { id: 'space', name: 'Space Trek', length: 'Marathon', space: 74, sign: [330, 280, 440, 160], signs: { power: [645, 475], questions: [955, 720] },
    lead: [[60, 805], [250, 812], [440, 795], [630, 812], [820, 800]],
    power: [[820, 800], [740, 710], [630, 650], [670, 540], [795, 515], [865, 430], [885, 335], [980, 290]],
    questions: [[820, 800], [950, 820], [1062, 770], [1062, 672], [955, 640], [925, 562], [1010, 505], [1068, 425], [1060, 330], [980, 290]],
    rest: [[980, 290], [1050, 200], [980, 100], [850, 70], [710, 110], [570, 80], [430, 60], [290, 90], [160, 70], [65, 160], [80, 290], [190, 350], [260, 440], [200, 540], [80, 560], [70, 680], [190, 700], [310, 640], [400, 580], [500, 670]] },
});
export const boardMap = spaces => boardMaps[spaces] ?? boardMaps[24];

// ---- A smooth road through the points (Catmull-Rom), and places an equal distance apart along it ----
const curve = (a, b, c, d, t) => [0, 1].map(axis => .5 * (2 * b[axis] + (c[axis] - a[axis]) * t
  + (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t * t + (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t * t * t));
function trace(points) {
  const line = [points[0]];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
    for (let step = 1; step <= 24; step++) line.push(curve(a, b, c, d, step / 24));
  }
  return line;
}
function spread(line, edges) {
  const along = [0];
  for (let i = 1; i < line.length; i++) along.push(along[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  let at = 0;
  return Array.from({ length: edges + 1 }, (_, index) => {
    const want = along.at(-1) * index / edges;
    while (at < along.length - 2 && along[at + 1] < want) at++;
    const part = (want - along[at]) / (along[at + 1] - along[at] || 1);
    return [0, 1].map(axis => Math.round((line[at][axis] + (line[at + 1][axis] - line[at][axis]) * part) * 10) / 10);
  });
}
const drawn = new Map();
/** Where every space of a board stands. `main` is the start to the finish by the Power Lane; `questions` is the other lane. */
export function boardPlaces(spaces) {
  if (drawn.has(spaces)) return drawn.get(spaces);
  const map = boardMap(spaces), { start, rejoin, extra } = boardFork(spaces);
  const roads = Object.fromEntries(['lead', 'power', 'questions', 'rest'].map(part => [part, trace(map[part])]));
  const lead = spread(roads.lead, start), power = spread(roads.power, rejoin - start), rest = spread(roads.rest, spaces - rejoin);
  const places = {
    main: [...lead, ...power.slice(1), ...rest.slice(1)],
    questions: spread(roads.questions, rejoin - start + extra),
    roads: Object.fromEntries(Object.entries(roads).map(([part, line]) => [part, 'M' + line.filter((_, i) => i % 3 === 0 || i === line.length - 1).map(point => point.map(Math.round).join(' ')).join('L')])),
  };
  drawn.set(spaces, places);
  return places;
}
/** Where a piece stands: its own space number, on the lane its team took. */
export function boardPlace(spaces, position, choice) {
  const { main, questions } = boardPlaces(spaces), { start, rejoin, extra } = boardFork(spaces);
  if (choice !== 'questions' || position <= start) return main[Math.min(position, spaces)];
  return position < rejoin + extra ? questions[position - start] : main[Math.min(position - extra, spaces)];
}
/** A short mark of a board's route, kept on its picture, so that a route can never be changed without its picture. */
export function routeMark(spaces) {
  const { main, questions } = boardPlaces(spaces);
  let mark = 7;
  for (const value of [...main, ...questions].flat()) mark = (mark * 31 + Math.round(value)) % 1000000007;
  return `${boardMap(spaces).id}-${mark}`;
}
