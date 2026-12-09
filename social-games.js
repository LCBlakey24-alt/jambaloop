import { isConnected, responseTarget } from './room-presence.js';
import { randomBytes, randomInt } from 'node:crypto';
import { socialModes } from './public/game-config.js';
import {questionHistoryId} from './public/question-history.js';
import {refreshGroupScores} from './public/team-play.js';
import {v2Punchlines,v2Blanks,v2Cards} from './creative-expansion-v2.js';
import {punchlineV3,blankV3,cardV3} from './party-content-v3.js';
import {punchlineV4,blankV4,cardV4} from './creative-expansion-v4.js';
import {punchlineV5,blankV5,cardV5} from './creative-expansion-v5.js';
import {punchlineV6,blankV6,cardV6} from './creative-expansion-v6.js';
import {familyReplayPunchlines, familyReplayBlanks, familyReplayReplies} from './family-replay-expansion.js';
import {familyDepthPunchlines, familyDepthBlanks, familyDepthReplies} from './family-depth-2026-12-01.js';
import {replyDepth9Family} from './reply-cards-depth-2026-12-09.js';
import {afterHoursPunchlines, afterHoursBlanks, afterHoursCards} from './after-hours.js';

const punchlines = Object.freeze([
  'What is the worst name for a very fancy restaurant?',
  'What would a cat put on its résumé?',
  'Invent a warning label for a trampoline.',
  'What is the least useful superpower at a birthday party?',
  'What would you hear on a weather forecast for a planet made of cheese?',
  'What should a dragon never say at a job interview?',
  'What would be a terrible password for a secret clubhouse?',
  'What is the worst thing for a magician to pull out of a hat?',
  'What excuse would a robot give for being late to school?',
  'Invent a new event for the Olympics of doing chores.',
  'What should a pigeon say in its campaign to become mayor?',
  'What is a terrible name for a children’s bedtime story?',
  ...v2Punchlines,
  ...punchlineV3,
  ...punchlineV4,
  ...punchlineV5,
  ...punchlineV6,
  ...familyReplayPunchlines,
  ...familyDepthPunchlines,
]);
// Keep the first copy of a repeated legacy sentence without moving any pack's
// entries or changing its history ID. The v2/v3 magician sentence was duplicated.
const blanks = Object.freeze([...new Set([
  'The holiday brochure promised sunshine and ____.',
  'The school talent show ended with ____.',
  'This year, the village is holding its first-ever festival of ____.',
  'The museum’s most popular exhibit is ____.',
  'The chef says the secret ingredient is ____.',
  'We solved the problem with teamwork and ____.',
  'The new family rule is: never leave the house without ____.',
  'The royal family has appointed ____ as its official mascot.',
  'Everything was normal until the doorbell rang and we found ____.',
  'The library now offers evening classes in ____.',
  'Our new neighbour introduced themselves by bringing ____.',
  'This holiday’s most popular souvenir is ____.',
  ...v2Blanks,
  ...blankV3,
  ...blankV4,
  ...blankV5,
  ...blankV6,
]), ...familyReplayBlanks, ...familyDepthBlanks]);
const cards = Object.freeze([
  'a goose in sunglasses', 'a very dramatic potato', 'six minutes of awkward silence', 'a marching band of hamsters',
  'a dog with a clipboard', 'a suspiciously shiny spoon', 'a tiny disco ball', 'two left slippers',
  'a picnic for ants', 'a lifetime supply of toast', 'competitive napping', 'a tap-dancing cactus',
  'a suitcase full of rubber ducks', 'a giraffe in a tiny lift', 'a penguin with a business plan', 'an invisible sandwich',
  'a committee of toddlers', 'a trumpet solo from the bathroom', 'a glitter emergency', 'a llama on a skateboard',
  'a very polite ghost', 'a council of grumpy cats', 'a bucket of confetti', 'giant novelty eyebrows',
  'a mysterious button labelled “Perhaps”', 'a robot that only makes soup', 'one extremely loud sock', 'a unicycle for beginners',
  'a bowl of alphabet soup spelling “Help”', 'an umbrella that opens indoors', 'an overly competitive grandma', 'a potato with its own postcode',
  'a lopsided trophy', 'a parade of shopping trolleys', 'an important meeting about snacks', 'a banana wearing a crown',
  ...v2Cards,
  ...cardV3,
  ...cardV4,
  ...cardV5,
  ...cardV6,
  ...familyReplayReplies,
  ...familyDepthReplies,
  ...replyDepth9Family,
]);
const dilemmas = [
  ['The town can fund one annual festival. Which track gets your vote?', 'A parade where all the floats are made of cake', 'A silent disco in the supermarket'],
  ['You’re booking the family holiday, and only two unusual options are left.', 'A hotel run entirely by friendly robots', 'A train where every carriage has a different theme'],
  ['Pick the town’s new public announcement system.', 'A choir singing every announcement', 'A giant puppet acting them out'],
  ['The school can replace its bell with only one sound.', 'A dramatically sustained trumpet note', 'A voice that says “Plot twist!”'],
  ['You can add one room to every house in town.', 'A pancake-making laboratory', 'A room with trampolines instead of chairs'],
  ['Choose a rule for the next family game night.', 'All instructions must be sung', 'Everyone must use a ridiculous nickname'],
  ['Pick the newest addition to the public library.', 'A room where you can borrow costumes', 'A room where dogs listen to you read'],
  ['Pick one thing to make the daily commute more fun.', 'Every bus has a tiny quiz show', 'Every station hands out surprise snacks'],
  ['The town has enough money for one very silly landmark.', 'A statue of a goose wearing a crown', 'A clock tower that dispenses popcorn'],
  ['Choose the afternoon’s entertainment at a very small theme park.', 'A race between decorated shopping trolleys', 'A talent show for household pets'],
];

function promptDeck(items) {
  return items.map(item => {
    const [prompt, ...tracks] = Array.isArray(item) ? item : [item];
    return {prompt, tracks, historyId: questionHistoryId(prompt)};
  });
}

const familyDecks = {punchline: promptDeck(punchlines), cards: promptDeck(blanks), tracks: promptDeck(dilemmas)};
const adultDecks = {punchline: promptDeck(afterHoursPunchlines), cards: promptDeck(afterHoursBlanks)};

function drawPrompt(deck, seen) {
  const fresh = deck.filter(({prompt, historyId}) => !seen.has(prompt) && !seen.has(historyId));
  if (fresh.length) return fresh[randomInt(fresh.length)];
  // Device histories contain IDs. Older rooms kept the prompt text itself.
  const recency = new Map([...seen].map((value, index) => [value, index]));
  const position = card => Math.max(recency.get(card.prompt) ?? -1, recency.get(card.historyId) ?? -1);
  return deck.reduce((oldest, card) => position(card) < position(oldest) ? card : oldest);
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function startSocialRound(room, publish) {
  // After Hours swaps in the adults-only prompts; the two sets are never mixed.
  const adult = Boolean(room.afterDark);
  const deck = (adult && adultDecks[room.mode]) || familyDecks[room.mode];
  const {prompt, tracks, historyId} = drawPrompt(deck, room.seen);
  const spotlights = room.mode === 'punchline' && room.party?.show?.enabled === true;
  const gallery = !spotlights || room.party?.show?.gallery === true;
  room.seen.delete(historyId);
  room.seen.delete(prompt);
  room.seen.add(prompt);
  room.party = { prompt, historyId, tracks, entries: new Map(), votes: new Map(),
    // The final round matters; this does not change vote eligibility or anonymity.
    votePoints: ['punchline', 'cards'].includes(room.mode) && room.index === room.count - 1 ? 200 : 100 };
  // The host can opt into a TV presentation for this match. This is plain
  // room data: a reconnect or sealed handover resumes the same displayed step.
  if (room.mode === 'punchline') room.party.show = {enabled: spotlights, gallery, focus: 0, version: 0};
  if (room.mode === 'cards') {
    // Deal from one shuffled deck, so two players never hold (and play) the same
    // card. Only a room too big for the deck starts a second shuffled copy.
    const deck = adult ? afterHoursCards : cards;
    let pile = [];
    room.party.hands = new Map([...room.players.keys()].map(key => {
      if (pile.length < 6) pile = [...pile, ...shuffle(deck.filter(card => !pile.includes(card)))];
      return [key, pile.splice(0, 6)];
    }));
    room.party.redrawn = new Set();
  }
  room.phase = tracks.length ? 'party-vote' : 'party-write';
  publish(room);
}

export function advanceSocial(room, publish) {
  const party = room.party;
  if (room.phase === 'party-write') {
    // Every submitted entry appears in the secret ballot. Previously a random
    // six-entry shortlist excluded most players in larger rooms from earning votes.
    party.ballot = shuffle(party.entries.values());
    room.phase = 'party-vote';
    // An empty ballot (or a lone entry with no other connected voters) cannot
    // receive a legal vote. Reveal immediately rather than stranding the room.
    if (socialTarget(room) === 0) {
      party.totals = new Map();
      room.phase = 'party-reveal';
    }
  } else if (room.phase === 'party-vote') {
    party.totals = new Map();
    for (const vote of party.votes.values()) party.totals.set(vote, (party.totals.get(vote) ?? 0) + 1);
    room.phase = 'party-reveal';
    if (room.mode === 'punchline' && party.show?.enabled && party.ballot.length) {
      party.show.revealed = 0;
      party.show.version++;
      // Scores (including team totals and ranking order) stay unchanged until
      // every identity is public. Otherwise they identify unrevealed writers.
      party.pendingScores = true;
    } else settleSocialVotes(room);
  } else if (room.phase === 'party-reveal') {
    if (party.pendingScores) {
      finishPunchlineShow(room);
      publish(room);
      return;
    }
    if (room.index + 1 < room.count) {
      room.index++;
      return startSocialRound(room, publish);
    }
    room.phase = 'finished';
  } else return;
  publish(room);
}

function settleSocialVotes(room) {
  const party = room.party;
  for (const entry of party.entries.values()) {
    const player = room.players.get(entry.key);
    if (player) player.score += party.votePoints * (party.totals.get(entry.id) ?? 0);
  }
  party.pendingScores = false;
  refreshGroupScores(room);
}

function finishPunchlineShow(room) {
  const party = room.party;
  if (!party.pendingScores) return;
  party.show.revealed = party.ballot.length;
  party.show.version++;
  settleSocialVotes(room);
}

/** Presentation controls cannot submit a vote, change the shuffled order or
 * award points twice. A stale request is rejected before it can move a step. */
export function controlPunchlineShow(room, key, data, publish) {
  if (key !== room.host && (!room.captain || key !== room.captain)) return [403, 'Only the host or captain can present the answers.'];
  if (room.mode !== 'punchline' || !room.party || !['party-write', 'party-vote', 'party-reveal'].includes(room.phase))
    return [409, 'This Punchline round has ended.'];
  if (data?.game !== room.game || data.index !== room.index || data.phase !== room.phase)
    return [409, 'This Punchline round has moved on.'];
  const party = room.party;
  const show = party.show ??= {enabled: false, gallery: true, focus: 0, version: 0};
  if (!Number.isInteger(data.version) || data.version !== show.version) return [409, 'The TV presentation has moved on.'];
  if (room.pausedAt) return [409, 'Resume the timer before presenting the answers.'];
  const action = data.action;
  if (['enable', 'disable'].includes(action) && ['party-write', 'party-vote'].includes(room.phase)) {
    show.enabled = action === 'enable';
    show.gallery = !show.enabled;
    show.focus = 0;
  } else if (action === 'gallery' && room.phase === 'party-vote' && show.enabled) {
    show.gallery = true;
  } else if (['previous', 'next'].includes(action) && room.phase === 'party-vote' && show.enabled) {
    const focus = Math.max(0, Math.min(party.ballot.length - 1, show.focus + (action === 'next' ? 1 : -1)));
    if (focus === show.focus) return [204];
    show.focus = focus;
  } else if (['reveal', 'skip'].includes(action) && room.phase === 'party-reveal' && party.pendingScores) {
    if (action === 'skip' || show.revealed + 1 >= party.ballot.length) {
      finishPunchlineShow(room);
      publish(room);
      return [204];
    }
    show.revealed++;
  } else return [409, 'This presentation action is no longer available.'];
  show.version++;
  publish(room);
  return [204];
}

export function submitSocial(room, key, data, publish) {
  if (data.index !== room.index) return [409, 'This round has moved on.'];
  const party = room.party;
  if (room.mode === 'cards' && room.phase === 'party-write' && data.action === 'redraw') {
    if (party.entries.has(key) || party.redrawn.has(key)) return [409, 'Your hand is already locked or refreshed.'];
    const previous = party.hands.get(key);
    if (!previous) return [403, 'Join the room to choose a card.'];
    const fresh = (room.afterDark ? afterHoursCards : cards).filter(card => !previous.includes(card));
    // Prefer cards nobody else is holding; a very large room may have to share.
    const held = new Set([...party.hands.values()].flat());
    const unheld = fresh.filter(card => !held.has(card));
    const candidates = unheld.length >= 6 ? unheld : fresh;
    if (candidates.length < 6) return [409, 'No unused cards are available.'];
    party.hands.set(key, shuffle(candidates).slice(0, 6));
    party.redrawn.add(key);
    publish(room, true);
    return [204];
  }
  if (room.phase === 'party-write' && ['write', 'card'].includes(data.action)) {
    if ((room.mode === 'cards') !== (data.action === 'card'))
      return [400, room.mode === 'cards' ? 'Choose a card from your hand.' : 'Type a reply to submit.'];
    if (room.mode === 'cards' &&
        (data.handVersion ?? 0) !== (party.redrawn.has(key) ? 1 : 0))
      return [409, 'Your hand has changed. Select a card from the current hand.'];
    const text = room.mode === 'cards' ? party.hands.get(key)?.[data.option]
      : typeof data.text === 'string' ? data.text.trim() : '';
    if (typeof text !== 'string' || !text || text.length > 100) return [400, room.mode === 'cards' ? 'Choose a card from your hand.' : 'Enter a reply of 1 to 100 characters.'];
    if (!party.entries.has(key)) party.entries.set(key, { id: randomBytes(12).toString('hex'), key, text });
    if (!advanceSocialWhenReady(room, publish)) publish(room, true);
    return [204];
  }
  if (room.phase === 'party-vote' && data.action === 'vote') {
    const valid = party.tracks.length ? ['0', '1'].includes(data.id)
      : party.ballot.some(entry => entry.id === data.id && entry.key !== key);
    if (!valid) return [400, 'Choose an eligible entry.'];
    if (!party.votes.has(key)) party.votes.set(key, data.id);
    if (!advanceSocialWhenReady(room, publish)) publish(room, true);
    return [204];
  }
  return [409, 'This action is no longer available.'];
}

export function advanceSocialWhenReady(room, publish) {
  const submissions = room.phase === 'party-write' ? room.party.entries : room.party.votes;
  if (!submissions.size || submissions.size !== socialTarget(room)) return false;
  advanceSocial(room, publish);
  return true;
}

function socialTarget(room) {
  const party = room.party;
  if (room.phase === 'party-write') return responseTarget(room, party.entries);
  if (party.tracks.length || party.ballot?.length > 1) return responseTarget(room, party.votes);
  const onlyEntry = party.ballot?.[0];
  if (!onlyEntry) return 0;
  return [...room.players.keys()].filter(key => key !== onlyEntry.key && (party.votes.has(key) || isConnected(room, key))).length;
}

export function publicSocial(room, key) {
  const party = room.party;
  const writing = room.phase === 'party-write';
  const revealed = room.phase === 'party-reveal' || room.phase === 'finished';
  const staged = room.mode === 'punchline' && party.pendingScores === true;
  const visibleResult = index => revealed && (!staged || index < party.show.revealed);
  const topVotes = revealed && !staged ? Math.max(0, ...(party.totals?.values() ?? [])) : 0;
  return {
    prompt: party.prompt, historyId: party.historyId ?? questionHistoryId(party.prompt), tracks: party.tracks,
    submissions: writing ? party.entries.size : party.votes.size,
    responseTarget: socialTarget(room),
    shortlisted: 0,
    votePoints: party.votePoints,
    redrawAvailable: writing && room.mode === 'cards' && party.hands?.has(key) === true && !party.entries.has(key) && !party.redrawn?.has(key),
    handVersion: writing && room.mode === 'cards' && party.hands?.has(key) ? (party.redrawn.has(key) ? 1 : 0) : undefined,
    wrote: party.entries.has(key), voted: party.votes.has(key),
    hand: writing ? party.hands?.get(key) : undefined,
    show: room.mode === 'punchline' ? {
      enabled: party.show?.enabled === true, gallery: party.show?.gallery ?? !party.show?.enabled,
      focus: party.show?.focus ?? 0, version: party.show?.version ?? 0,
      stage: revealed ? staged ? 'results' : 'complete' : 'entries',
      revealed: revealed ? staged ? party.show.revealed : party.ballot?.length ?? 0 : 0,
      total: party.ballot?.length ?? 0,
    } : undefined,
    favourites: room.mode === 'punchline' && revealed && !staged && topVotes > 0
      ? party.ballot.filter(entry => party.totals.get(entry.id) === topVotes).map(entry => entry.id) : undefined,
    ballot: party.ballot?.map((entry, index) => ({
      id: entry.id, text: entry.text, yours: entry.key === key,
      name: visibleResult(index) ? room.players.get(entry.key)?.name ?? 'Player' : undefined,
      votes: visibleResult(index) ? party.totals.get(entry.id) ?? 0 : undefined,
    })),
    trackVotes: revealed && party.tracks.length ? [party.totals.get('0') ?? 0, party.totals.get('1') ?? 0] : undefined,
  };
}

export { socialModes, punchlines as familyPunchlinePrompts, blanks as familyBlankPrompts, cards as familyReplyCards };
