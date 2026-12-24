// Real screens for the party, card and team games that screen-phases-browser.mjs does not play.
//
// Each game is played through its real phases over the HTTP API with long player names. Every distinct screen
// (a new phase, a new stage inside a phase, or a phone whose job has changed) is captured once on:
//   - a 1280x720 TV and a 1920x1080 TV;
//   - phone A at 320x568 and turned to 568x320: the seat with the special job where a game has one
//     (bluffer, vampire, driver, artist, clue-giver, guesser, the player whose turn it is);
//   - phone B at 320x568 and turned to 844x390: an ordinary seat;
//   - phone C at 390x844: the captain's seat where it is free, otherwise the next free seat;
//   - phone B also at 1024x768: a player tablet using the same controller-first view.
// The 720p TV is captured a second time after a remote key press, when its controls and the focus ring show;
// on a finale that capture also checks the host bar does not cover the winner (inspectCovered).
//
// Each capture runs the shared checks in screen-checks.mjs: sideways scrolling, controls or headings off the
// screen, cut-off text, overlapping TV controls, text too small to read, phone buttons too short for a thumb,
// a TV control that takes focus without showing it, and content scrolled out of sight inside a panel. Findings
// listed in screen-allowances.mjs (each with its reason) are counted but do not fail the run.
//
// Screenshots and manifest.json go to browser-screenshots/party-phases/ for review by eye. Nothing secret is
// forced onto the TV: the script only does what players and the host can do.
//
//   node scripts/screen-phases-party-browser.mjs                play every game
//   node scripts/screen-phases-party-browser.mjs bluff bank     play only these
//   --sheets   also build one contact sheet per game and screen size
//   --jobs=3   games played at once (default 3)
//   --players=12  seat this many players (up to 30; the Bloodmoon driver plays 6)
//   --no-motion / --motion-only   skip, or run only, the title-card pass with motion allowed
//   --verbose  print each room's code and host key, to open a room by hand afterwards
import assert from 'node:assert/strict';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { queuedSettings } from '../public/night-settings.js';
import { timerFieldsFor } from '../public/play-controls.js';
import { afterHoursModes } from '../public/game-config.js';
import { questionHistoryId, questionHistoryLimit } from '../public/question-history.js';
import { hasProblem, inspectCovered, inspectFocus, inspectScreen } from './screen-checks.mjs';
import { allowed } from './screen-allowances.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const flags = process.argv.slice(2).filter(arg => arg.startsWith('--'));
const only = process.argv.slice(2).filter(arg => !arg.startsWith('--'));
const jobs = Number(flags.find(flag => flag.startsWith('--jobs='))?.slice(7)) || 3;
// --players=8 plays the chosen games with a bigger room than the script's usual one.
const roomSize = Number(flags.find(flag => flag.startsWith('--players='))?.slice(10)) || 0;
const sheets = flags.includes('--sheets');
const desktop = flags.includes('--desktop');
// --after-hours: play the games that have the adults-only setting with it switched on (the 18+ labels are on every screen).
const afterHours = flags.includes('--after-hours');
// --edges: on each new screen a phone and the host refresh the page and must come back to the same screen; a
// late joiner arrives in the middle of the game; and the finished game is replayed from the host's own button
// (double-clicked), after which every screen must be back in the lobby and the next game must start.
const edges = flags.includes('--edges');
const out = 'browser-screenshots/party-phases';
await mkdir(out, { recursive: true });
const pause = ms => new Promise(done => setTimeout(done, ms));

// Long names: the join form allows 24 characters.
const names = ['Bartholomew Featherstone', 'Persephone Wyndham-Hayes', 'Maximilian Ashworth-Reid', 'Gwendolyn Fairweather', 'Jo', 'Christopher Wainwrights', 'Anastasia Bellweather',
  'Montgomery Tattersall', 'Theodora Blackwood', 'Evangeline Rosencrantz', 'Al', 'Fitzwilliam Cavendish'];
// A full room for --players=30: the same first names again, with a number.
for (let i = names.length; i < 30; i++) names.push(names[i % 12].split(' ')[0] + ' ' + (i + 1));
const longReply = [
  'A wonderfully over-engineered answer that uses very nearly every one of the hundred characters ok',
  'Seventeen penguins in a trench coat pretending, quite convincingly, to be the regional sales manager',
  'Short one',
  'An unreasonably enthusiastic brass band that only knows the first eleven bars of one single song',
  'Marmalade',
  'The world championship of competitive queueing, held outdoors, in February, in the pouring rain ok',
  'A supercalifragilisticexpialidocious-incomprehensibilities-flavoured sandwich',
];

// ---- Steering towards the longest prompts ------------------------------------------------------------------
// A phone tells the room which prompts it has already seen, and the room then prefers the others. Marking
// every prompt but the longest few as seen makes the longest ones come up, with no test-only hook.
async function longest(list, keep, text = item => item, id = item => questionHistoryId(text(item))) {
  const ranked = [...list].sort((a, b) => text(b).length - text(a).length);
  return ranked.slice(keep).map(id);
}
const seenFor = {
  punchline: async () => longest((await import('../social-games.js')).familyPunchlinePrompts, 3),
  cards: async () => longest((await import('../social-games.js')).familyBlankPrompts, 3),
  bluff: async () => longest((await import('../party-games.js')).familyBluffPrompts, 3),
  samepage: async () => longest((await import('../same-page.js')).samePagePrompts, 3),
  topanswers: async () => longest((await import('../top-answers.js')).topAnswersPrompts, 3, item => item.prompt + item.options.join(''), item => item.historyId),
  debate: async () => {
    const { debateScenarios } = await import('../debate-scenarios.js');
    const size = scenario => scenario.premise.length + Math.max(...scenario.choices.map(choice => choice.length)) * 2;
    const keep = new Set([...debateScenarios].sort((a, b) => size(b) - size(a)).slice(0, 4).map(scenario => scenario.id));
    return debateScenarios.filter(scenario => !keep.has(scenario.id)).flatMap(scenario => scenario.choices.flatMap((_, left) =>
      scenario.choices.flatMap((__, right) => right > left ? [questionHistoryId('debate:pair:' + scenario.id + ':' + left + '-' + right)] : [])));
  },
};

// ---- The games ---------------------------------------------------------------------------------------------
// `act` makes one move as the players or the host would. `stage` names what is on screen beyond the phase.
// `special` says which seat phone A should be once the game has started.
const longestIndex = list => list.reduce((best, item, index) => String(item).length > String(list[best]).length ? index : best, 0);
const social = card => ({
  players: 4,
  stage: s => { const show = s.party?.show; return !show?.enabled ? '' : s.phase === 'party-reveal' ? 'spot-' + show.stage + (show.stage === 'results' ? Math.min(show.revealed, 1) : '') : 'spot' + (show.gallery ? '-gallery' : show.focus ? '-next' : ''); },
  async act(c) {
    const { s } = c, show = s.party.show;
    if (s.phase === 'party-write') {
      // Punchline Party's second round uses the optional spotlight presentation.
      if (show && s.index === 1 && !show.enabled) return c.show('enable');
      return c.submit(p => !p.party.wrote, (p, i) => card ? { action: 'card', option: longestIndex(p.party.hand), handVersion: p.party.handVersion ?? 0 } : { action: 'write', text: longReply[i % longReply.length] });
    }
    if (s.phase === 'party-vote') {
      if (show?.enabled && !show.gallery && show.focus === 0 && c.once('focus' + s.index)) return c.show('next');
      return c.submit(p => !p.party.voted, p => ({ action: 'vote', id: p.party.ballot.find(entry => !entry.yours).id }));
    }
    if (show?.stage === 'results') return c.show('reveal');
    return c.advance();
  },
});

const games = {
  punchline: social(false),
  cards: social(true),
  tracks: {
    players: 5, special: p => p.party.judge,
    stage: s => s.phase === 'party-build' ? s.party.stage.kind : '',
    async act(c) {
      const { s } = c;
      if (s.phase === 'party-build') return c.submit(p => p.party.hand && !p.party.voted, p => ({ action: 'card', step: p.party.step, option: longestIndex(p.party.hand) }));
      if (s.phase === 'party-judge') return c.party(c.ps.findIndex(p => p.party.judge), { action: 'judge', track: 0 });
      return c.advance();
    },
  },
  bluff: {
    players: 4, settings: { bluffDiscussion: true }, special: p => p.party.bluffing,
    stage: s => (s.party?.stage ?? '') + (s.party?.caught === false ? '-escaped' : ''),
    async act(c) {
      const { s, ps } = c;
      if (s.phase === 'party-write') {
        c.memo.liar = ps.find(p => p.party.bluffing)?.player.id ?? c.memo.liar;
        return c.submit(p => !p.party.wrote, (p, i) => ({ action: 'write', text: longReply[i % longReply.length] }));
      }
      if (s.phase === 'party-vote') {
        // Caught in the first round, away with it in the second: both verdicts get a screen.
        const other = p => p.party.replies.find(reply => reply.id !== p.player.id && reply.id !== c.memo.liar).id;
        return c.submit(p => !p.party.voted, p => ({ action: 'vote', id: s.index % 2 === 0 && p.player.id !== c.memo.liar ? c.memo.liar : other(p) }));
      }
      // The count is shown first; the server unmasks the bluffer a few seconds later.
      if (s.phase === 'party-reveal' && s.party.stage === 'count') return pause(Math.min((s.party.unmaskIn ?? 0) + 250, 9000));
      return c.advance();
    },
  },
  bloodmoon: {
    players: 6, special: p => p.party.you?.role === 'vampire', ordinary: p => p.party.you?.role === 'villager',
    extras: ps => ['oracle', 'warden'].map(role => [role, ps.findIndex(p => p.party.you?.role === role)]).filter(([, index]) => index >= 0),
    stage: s => s.phase === 'blood-dawn' ? (s.party.dawn?.victim ? 'bitten' : 'quiet') : s.phase === 'blood-verdict' ? (s.party.verdict?.banished ? 'banished' : 'tied') : '',
    async act(c) {
      const { s, ps } = c, role = name => ps.find(p => p.party.you?.role === name)?.player.id;
      const alive = id => s.party.seats.find(seat => seat.id === id)?.alive;
      const villagers = ps.filter(p => p.party.you?.role === 'villager').map(p => p.player.id);
      if (s.phase === 'blood-roles') return c.submit(p => !p.party.you.ready, () => ({ action: 'ready' }));
      if (s.phase === 'blood-night') {
        // Night one: a villager who is not phone B is bitten. Night two: phone B, so the "out of the game" phone is seen.
        const bitten = s.party.night === 1 ? villagers.find(id => id !== ps[c.iB].player.id) : ps[c.iB].player.id;
        const target = p => ({ vampire: alive(bitten) ? bitten : villagers.find(alive), oracle: s.party.night === 1 ? role('vampire') : villagers.find(alive),
          warden: s.party.night === 1 ? role('oracle') : p.player.id, villager: role('vampire') })[p.party.you.role];
        return c.submit(p => p.party.you.alive && !p.party.you.pick, p => ({ action: 'night', night: s.party.night, id: target(p) }));
      }
      if (s.phase === 'blood-vote') {
        // First vote: split, so nobody is banished. Second vote: the village finds the vampire.
        const living = s.party.seats.filter(seat => seat.alive).map(seat => seat.id);
        const split = p => living.filter(id => id !== p.player.id)[living.indexOf(p.player.id) % 2];
        return c.submit(p => p.party.you.alive && !p.party.you.voted, p => ({ action: 'vote', night: s.party.night,
          id: s.party.night === 1 ? split(p) : p.player.id === role('vampire') ? living.find(id => id !== p.player.id) : role('vampire') }));
      }
      return c.advance();
    },
  },
  // One timed potato, as a quick start plays it: the timer runs out on its own after 60 seconds.
  potato: {
    players: 4, settings: { potatoSeconds: 60, potatoRounds: 1 }, special: p => p.party.holding,
    async act(c) {
      const { s, ps } = c, holder = ps.findIndex(p => p.party.holding);
      if (s.phase !== 'party-potato') return c.advance();
      // The answer key never leaves the server, so the holder guesses until the potato has changed hands a few
      // times; after that the room waits for the timer, as it would.
      c.memo.moves = (c.memo.moves ?? 0) + 1;
      if (s.party.passes >= 3 || c.memo.moves > 40 || holder < 0) return pause(1500);
      return c.party(holder, { action: c.memo.moves % 5 ? 'answer' : 'skip', step: ps[holder].party.step, option: c.memo.moves % 4 });
    },
  },
  // A three-potato match without a timer, for the break between potatoes.
  'potato-match': {
    mode: 'potato', players: 4, settings: { potatoSeconds: 0, potatoRounds: 3 }, special: p => p.party.holding,
    async act(c) {
      const { s, ps } = c, holder = ps.findIndex(p => p.party.holding);
      const moves = 'moves' + s.index;
      c.memo[moves] = (c.memo[moves] ?? 0) + 1;
      if (s.phase !== 'party-potato' || s.party.passes >= 2 || c.memo[moves] > 30 || holder < 0) return c.advance();
      return c.party(holder, { action: 'answer', step: ps[holder].party.step, option: c.memo[moves] % 4 });
    },
  },
  samepage: {
    players: 4,
    async act(c) {
      const answers = ['A very long folding umbrella with a carved duck handle', 'Umbrella', 'umbrella', 'An extraordinarily unlikely collection of teaspoons'];
      if (c.s.phase === 'party-write') return c.submit(p => !p.party.answered, (p, i) => ({ action: 'write', text: answers[i % answers.length] }));
      return c.advance();
    },
  },
  shade: {
    players: 4, special: p => p.party.giving,
    // The magnifier opens immediately. A local preview does not send a guess.
    async poke(c, phone) {
      if (c.s.phase !== 'shade-clue' || !c.once('magnifier')) return;
      const seat = c.ps[c.iB].party.giving ? 'a' : 'b';
      await phone.page(seat).locator('.shade-zoom button:visible').nth(12).tap();
      await phone.shot(seat, 'magnifier');
    },
    async act(c) {
      const { s, ps } = c;
      if (!s.phase.startsWith('shade-clue')) return c.advance();
      const [x, y] = ps.find(p => p.party.giving).party.target;
      const ring = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
      return c.submit(p => p.party.left > 0, (p, i) => { const [dx, dy] = ring[(i * 3 + p.party.mine.length) % ring.length]; return { action: 'guess', step: p.party.step, square: [x + dx, y + dy] }; });
    },
  },
  dontlook: {
    players: 4, special: p => p.party.guessing, ordinary: p => p.party.canMark || p.party.team === p.party.active && !p.party.guessing,
    stage: s => s.phase === 'look-ready' ? 'round' + s.party.round.number : '',
    async act(c) {
      const { s, ps } = c;
      if (s.phase === 'look-ready') { const guesser = ps.findIndex(p => p.party.canStart); return guesser < 0 ? c.advance() : c.party(guesser, { action: 'start' }); }
      if (s.phase === 'look-turn') {
        const marker = ps.findIndex(p => p.party.canMark);
        c.memo['marks' + s.party.turn] = (c.memo['marks' + s.party.turn] ?? 0) + 1;
        if (marker < 0 || c.memo['marks' + s.party.turn] > 3) return c.advance();
        return c.party(marker, { action: 'mark', step: ps[marker].party.step, result: c.memo['marks' + s.party.turn] === 2 ? 'pass' : 'correct' });
      }
      return c.advance();
    },
  },
  sketch: {
    players: 4, special: p => p.party.drawing,
    async act(c) {
      const { s, ps } = c;
      if (s.phase !== 'sketch-draw') return c.advance();
      const artist = ps.findIndex(p => p.party.drawing);
      if (!s.party.strokes.length) {
        const strokes = [['#17223d', 8, [[180, 700], [300, 420], [500, 300], [700, 420], [820, 700]]], ['#e64e74', 4, [[300, 700], [300, 520], [700, 520], [700, 700]]], ['#258dd3', 2, [[420, 700], [420, 600], [580, 600], [580, 700]]]];
        for (const [colour, weight, points] of strokes) await c.party(artist, { action: 'stroke', colour, weight, points });
        return;
      }
      // One wrong guess each first, then the answer.
      if (c.once('wrong' + s.index)) { for (const [i, p] of ps.entries()) if (!p.party.drawing) await c.party(i, { action: 'guess', text: 'a wildly optimistic but incorrect guess number ' + i }); return; }
      return c.submit(p => !p.party.drawing && !p.party.guessed, () => ({ action: 'guess', text: ps[artist].party.prompt }));
    },
  },
  debate: {
    players: 4, special: p => p.party.mySide >= 0,
    async act(c) {
      if (c.s.phase === 'debate-vote') return c.submit(p => p.party.mySide < 0 && !p.party.locked, (p, i) => ({ action: 'vote', option: c.s.index % 2 ? i % 2 : 0 }));
      return c.advance();
    },
  },
  topanswers: {
    players: 4,
    async act(c) {
      if (c.s.phase === 'top-poll') return c.submit(p => !p.party.pollLocked, (p, i) => ({ action: 'poll', option: i === 3 ? 1 : 0 }));
      if (c.s.phase === 'top-guess') return c.submit(p => !p.party.predictionLocked, (p, i) => ({ action: 'guess', option: i % 2 }));
      return c.advance();
    },
  },
  rare: {
    players: 4, stage: s => s.phase === 'rare-review' ? (s.party.remaining ? 'open' : 'decided') : '',
    async act(c) {
      const { s } = c;
      // Answers the bank cannot know, so the host's review screen is used as well.
      const answers = ['An exceptionally obscure answer that nobody else would give', 'Quartz', 'quartz', 'Moonlit obsidian'];
      if (s.phase === 'rare-write') return c.submit(p => !p.party.answered, (p, i) => ({ action: 'write', text: answers[i] }));
      if (s.phase === 'rare-review') {
        const row = s.party.reviews.find(review => !review.decision);
        if (!row) return c.advance();
        return c.asHost('/party', { action: 'review', token: row.token, decision: s.party.reviews.indexOf(row) % 2 ? 'reject' : 'approve' });
      }
      return c.advance();
    },
  },
  moreless: {
    players: 4,
    async act(c) {
      if (c.s.phase === 'moreless-vote') return c.submit(p => !p.party.watching && !p.party.locked, (p, i) => ({ action: 'vote', option: i === c.iA ? 0 : i === c.iB ? 1 : i % 2 }));
      return c.advance();
    },
  },
  gridgambit: {
    players: 3, special: p => p.party.isActive,
    async act(c) {
      const { s, ps } = c, active = ps.findIndex(p => p.party.isActive);
      if (s.phase === 'grid-pick') {
        // Hardest squares first: they carry the longest questions.
        const tile = s.party.board.flatMap(column => column.tiles).filter(tile => !tile.used).sort((a, b) => b.level - a.level)[0];
        return c.party(active, { action: 'pick', tile: tile.id, turn: s.party.turn });
      }
      if (s.phase === 'grid-question') return c.party(active, { action: 'answer', tile: s.party.selected.id, option: s.party.turn % 4, turn: s.party.turn });
      return c.advance();
    },
  },
  brain: {
    players: 4, special: p => p.party.ownLives === 0,
    async act(c) {
      if (c.s.phase === 'brain-question') return c.submit(p => p.party.canAnswer && !p.party.answered, (p, i) => ({ action: 'answer', option: (i + c.s.index) % 4 }));
      return c.advance();
    },
  },
  catchup: {
    players: 4, special: p => p.party.canAnswer,
    stage: s => s.phase === 'catch-ready' || s.phase === 'catch-leg' ? (s.party.chasing ? 'chase' : 'run') : '',
    async act(c) {
      const { s, ps } = c;
      if (s.phase !== 'catch-leg') return c.advance();
      const leg = 'leg' + s.party.leg;
      c.memo[leg] = (c.memo[leg] ?? 0) + 1;
      const seat = ps.findIndex(p => p.party.canAnswer);
      if (seat < 0 || c.memo[leg] > 3) return c.advance();
      // A wrong answer freezes the side for a moment.
      if (ps[seat].party.frozenFor) await pause(ps[seat].party.frozenFor + 150);
      return c.party(seat, { action: 'answer', step: s.party.step, option: c.memo[leg] % 4 });
    },
  },
  // The wheel picks a contestant and an expert each turn; the expert advises, then the contestant answers.
  spotlight: {
    players: 4, special: p => p.party.contestantTurn, ordinary: p => !p.party.contestantTurn && !p.party.expertTurn,
    async act(c) {
      const { s, ps } = c;
      if (s.phase === 'spotlight-expert') {
        const expert = ps.findIndex(p => p.party.expertTurn);
        return c.party(expert, { action: 'advice', option: longestIndex(ps[expert].party.question.options) });
      }
      if (s.phase === 'spotlight-answer') return c.party(ps.findIndex(p => p.party.contestantTurn), { action: 'answer', option: s.index % 2 });
      return c.advance();
    },
  },
  bank: {
    players: 3, settings: { bankTarget: 20, bankJokerCount: 2 }, special: p => p.bank.availableActions.length > 0, maxShots: 30,
    stage: s => s.bank ? s.bank.phase + '-' + (s.bank.latestEvent?.type ?? '') + (s.bank.finalStretch ? '-final' : '') : '',
    async act(c) {
      const { s, ps } = c;
      if (s.bank.phase === 'turn-result') return c.advance();
      const seat = ps.findIndex(p => p.bank.availableActions.length), bank = ps[seat].bank, can = bank.availableActions;
      const move = can.includes('bank') && bank.run >= 3 ? { type: 'bank' } : bank.currentCard.suit === 'joker' ? { type: can.includes('replace') ? 'replace' : 'keep' }
        : can.includes('higher') ? { type: 'predict', direction: bank.currentCard.rank <= 7 ? 'higher' : 'lower' } : { type: can[0] };
      return c.post('/bank', c.keys[seat], { game: s.game, gameId: bank.gameId, turnId: bank.turnId, revision: bank.revision, actionId: 'screens-' + c.step, ...move });
    },
  },
  // Relic Riot opens with everyone choosing a character on their phone; phone A chooses first and alone.
  relicriot: { ...cardTable(), maxShots: 18, async act(c) {
    const { s, ps } = c;
    if (s.cardTable?.phase !== 'picking') return cardTable().act(c);
    const todo = ps.map((_, i) => i).filter(i => !ps[i].cardTable.pickReady);
    for (const i of todo.includes(c.iA) ? [c.iA] : todo) {
      const table = ps[i].cardTable;
      await c.post('/card-table', c.keys[i], { game: s.game, gameId: table.gameId, turnId: table.turnId, revision: table.revision, actionId: 'screens-pick-' + i,
        type: 'pick', characterId: i % 5 === 4 ? null : table.characters[i % table.characters.length].id });
    }
  } },
  colourcircuit: cardTable(),
};
// The Night Broker: the contestant picks, opens and asks the room; tipsters answer; offers are played on to the final.
games.offer = {
  players: 4, special: p => p.offer?.availableActions?.some(action => ['pick', 'open'].includes(action)), maxShots: 30, maxSteps: 900,
  stage: s => s.offer ? s.offer.phase + '-' + (s.offer.turn?.stage ?? '') + (s.offer.turn?.reveal ? '-' + s.offer.turn.reveal.stage : '') : '',
  async act(c) {
    const { s, ps } = c, offer = s.offer;
    if (offer.phase === 'turn-result' || offer.turn?.stage === 'reveal' || offer.turn?.stage === 'done') return c.advance();
    const claim = ps.findIndex(p => p.offer.availableActions.includes('claim'));
    // A team votes one member after another; somebody who has voted could only change their mind.
    const seat = claim >= 0 ? claim : ps.findIndex(p => p.offer.availableActions.length && !(p.offer.myVote && p.offer.availableActions.includes('vote')));
    if (seat < 0) return pause(400);
    const view = ps[seat].offer, can = view.availableActions, turn = view.turn;
    const closed = turn.lockers.filter(locker => !locker.own && !locker.opened).map(locker => locker.number - 1);
    const move = can.includes('claim') ? { type: 'claim', round: turn.ask.round, band: view.mine?.band ?? 'none' }
      : can.includes('pick') ? { type: 'pick', locker: turn.lockers.length - 1 }
      : can.includes('ask') && c.once('ask' + turn.round) ? { type: 'ask' }
      : can.includes('open') ? { type: 'open', locker: closed[0] }
      : can.includes('vote') ? { type: 'vote', stage: turn.stage, offerNumber: turn.offers.length, choice: turn.stage === 'offer' ? 'play' : 'keep' }
      : can.includes('decide') ? { type: 'decide', choice: turn.stage === 'offer' ? 'play' : 'keep' }
      : can.includes('spot') ? { type: 'spot', target: turn.tipsterIds[0] ?? 'none' } : { type: can[0] };
    return c.post('/offer', c.keys[seat], { game: s.game, gameId: view.gameId, turnId: view.turnId, revision: view.revision, actionId: 'screens-' + c.step + '-' + seat, ...move });
  },
};
// Pinfall Party, each of its four ways to play. Every bowler with a throw rolls it from the API, as a phone's two taps would.
const strike = mode => ({
  mode: 'strike', players: 4, settings: { strikeMode: mode, strikeFrames: 3, ...(mode === 'finalpin' && { strikeTarget: 1 }) }, maxShots: 22, maxSteps: 1500,
  special: p => Boolean(p.strike?.active?.throwId ?? p.strike?.volley?.throwId),
  stage: s => s.strike?.phase ?? '',
  async act(c) {
    const { s, ps } = c;
    if (s.phase === 'strike-roll') return pause(600);
    let thrown = 0;
    for (const [seat, p] of ps.entries()) {
      const throwId = p.strike?.volley?.throwId ?? p.strike?.active?.throwId;
      if (!throwId) continue;
      thrown++;
      await c.post('/strike', c.keys[seat], { game: s.game, throwId, aim: ((seat * 3 + c.step) % 7 - 3) / 6, power: 0.7, style: 'standard' });
    }
    if (!thrown) { const moved = s.strike?.canAdvance || s.phase === 'strike-results' ? await c.advance() : null; if (!moved || moved.status >= 400) await pause(700); }
  },
});
games['strike-classic'] = strike('classic');
games['strike-storm'] = strike('storm');
games['strike-lastpin'] = strike('lastpin');
games['strike-finalpin'] = strike('finalpin');
// Tumble Tray: everyone answers, then each scorer drops counters down a chute; the pot style answers for the pot instead.
const edge = style => ({
  mode: 'edge', players: 4, settings: { edgeStyle: style }, special: p => p.party?.yourDrop, maxShots: 26, maxSteps: 900,
  stage: s => s.party?.verdict ? (s.party.verdict.right ? 'right' : 'wrong') : '',
  async act(c) {
    const { s, ps } = c;
    if (s.phase === 'edge-question') return c.submit(p => p.party.you && !p.party.answered && c.memo['q' + s.index + p.player.id] === undefined, (p, i) => { c.memo['q' + s.index + p.player.id] = 1; return { action: 'answer', option: i % 2 }; });
    if (s.phase === 'edge-drop') {
      const seat = ps.findIndex(p => p.party.yourDrop);
      if (seat < 0) return pause(500);
      return c.party(seat, { action: 'drop', dropId: 'screens-' + c.step + '-' + seat, drop: ps[seat].party.drop, chute: ps[seat].party.chutes[(c.step + seat) % 4].id });
    }
    if (s.phase === 'edge-pot') { const seat = ps.findIndex(p => p.party.pot?.yours); return seat < 0 ? pause(500) : c.party(seat, { action: 'answer', option: 0 }); }
    if (s.phase === 'edge-watch' || s.phase === 'edge-verdict') return pause(800);
    return c.advance();
  },
});
games['edge'] = edge('counters');
games['edge-pot'] = edge('pot');
// Heroes v Monsters: the same game in two sides (teammate cards, side colours, a shared win). Try --players=5, 7 or 12.
games['relicriot-teams'] = { ...games.relicriot, mode: 'relicriot', players: 6, settings: { relicBattle: 'teams' } };

// Whose turn it is at a card table: that player, or in a big group the member who calls for the crew.
function cardTurn(p) { return p.cardTable?.crew ? p.cardTable.crew.active && p.cardTable.crew.isCaller : p.cardTable?.currentPlayerId === p.player?.id; }
function cardTable() {
  return {
    players: 4, special: cardTurn, maxShots: 16, maxSteps: 1400,
    stage: s => s.cardTable ? s.cardTable.phase + '-' + (s.cardTable.latestEvent?.type ?? '') : '',
    async act(c) {
      const { s, ps } = c, seat = ps.findIndex(cardTurn);
      if (seat < 0) return pause(300);
      const table = ps[seat].cardTable;
      const legal = table.hand.filter(card => table.legalCardIds.includes(card.id)).sort((a, b) => (b.attack ?? 0) - (a.attack ?? 0));
      const card = legal[0];
      const move = card ? { type: 'play', cardId: card.id, ...(card.requiresTarget ? { targetId: table.targetIds[0] } : {}), ...(['wild', 'draw4'].includes(card.kind) ? { colour: 'teal' } : {}) }
        : { type: table.canKeep ? 'keep' : table.canEnd ? 'end' : 'draw' };
      return c.post('/card-table', c.keys[seat], { game: s.game, gameId: table.gameId, turnId: table.turnId, revision: table.revision, actionId: 'screens-' + c.step, ...move });
    },
  };
}

// ---- What makes a screen distinct --------------------------------------------------------------------------
// The job a phone has right now, read from its own private state.
function seatFlags(p) {
  const party = p.party ?? {}, you = party.you ?? {}, out = [];
  for (const flag of ['bluffing', 'judge', 'drawing', 'giving', 'guessing', 'canStart', 'canMark', 'holding', 'isActive', 'canAnswer', 'watching', 'contestantTurn', 'expertTurn',
    'wrote', 'voted', 'answered', 'locked', 'pollLocked', 'predictionLocked', 'guessed']) if (party[flag] === true) out.push(flag);
  if (party.mySide >= 0) out.push('speaker');
  if (party.left === 0) out.push('placed');
  if (party.ownLives === 0) out.push('out');
  if (party.hand && !party.judge) out.push('hand');
  if (you.role) out.push(you.role, ...(you.alive ? [] : ['out']), ...(you.ready ? ['ready'] : []), ...(you.pick ? ['picked'] : []), ...(you.voted ? ['voted'] : []));
  if (p.bank?.availableActions?.length || p.bank?.canAdvance) out.push('turn');
  if (p.cardTable && cardTurn(p)) out.push('turn');
  return out.join('+');
}

// ---- Driving one game --------------------------------------------------------------------------------------
// 3D tables draw with software WebGL here; --flat turns WebGL off to check each game's flat fallback instead.
const flat = flags.includes('--flat');
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage', ...(flat ? ['--disable-webgl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])] });
const problems = [], manifest = [], accepted = [];
const record = (name, kind, detail) => (allowed(name, kind, detail) ? accepted : problems).push({ name, [kind]: detail });

async function request(path, { body, key } = {}) {
  const response = await fetch(site + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key ? { 'x-game-key': key } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
}

async function capture(page, name, kind, phase) {
  // The page has been sent the new state; wait for it to be drawn, then for its transitions to settle.
  await page.waitForFunction(phase => document.querySelector('section.game')?.dataset.phase === phase, phase, { timeout: 8000 })
    .catch(() => record(name, 'error', 'the page never showed ' + phase));
  await page.waitForTimeout(900);
  const report = await inspectScreen(page, { kind, extra: true });
  if (hasProblem(report)) for (const field of ['overlaps', 'offscreen', 'clipped']) for (const item of report[field]) record(name, field, item);
  if (report.sideways) record(name, 'sideways', 'the page scrolls sideways');
  for (const item of report.small) record(name, 'small', `${item.size}px (floor ${report.floor}px) ${item.where}: ${item.text}`);
  for (const item of report.short) record(name, 'short', `${item.height}px tall ${item.where}`);
  for (const item of report.cut) record(name, 'cut', `${item.over}px hidden in ${item.where}`);
  for (const item of report.faint ?? []) record(name, 'faint', `${item.ratio}:1 ${item.where}: ${item.text}`);
  await page.screenshot({ path: `${out}/${name}.png` });
}

// ---- The start-of-game title cards and the round pill ------------------------------------------------------
// These only play with motion allowed, so they get their own short pass on the two TVs. Each card is frozen
// halfway through its own animation (fully shown), measured against the edges of the screen and photographed.
const pills = new Set();
const insideScreen = () => (root, step) => {
  // The opening title is one card (main since 3 December); older builds stepped through three.
  const target = step ? root.querySelector(`.sting-card[data-step="${step}"]`) ?? (step === 1 ? root.querySelector('.sting-card') : null) : root.querySelector('.phase-round');
  if (!target) return { missing: true };
  // The backdrop and bars are held at their own halfway point, the chosen card at its halfway point (fully
  // shown), and the other cards at their start (not yet shown).
  for (const animation of root.getAnimations({ subtree: true })) {
    const timing = animation.effect.getComputedTiming(), owner = animation.effect.target;
    const card = owner?.closest?.('.sting-card, .phase-round');
    animation.pause();
    animation.currentTime = card && card !== target ? 0 : timing.delay + timing.duration * 0.5;
  }
  const out = [];
  for (const element of [target, ...target.querySelectorAll('*')]) {
    if (![...element.childNodes].some(node => node.nodeType === 3 && node.textContent.trim()) && element !== target) continue;
    const box = element.getBoundingClientRect();
    const where = (element.className || element.tagName) + ':' + element.textContent.trim().replace(/\s+/g, ' ').slice(0, 40);
    if (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight) out.push('off the screen: ' + where);
    else if (element.scrollWidth > element.clientWidth + 2 && getComputedStyle(element).overflowX !== 'visible') out.push('cut off: ' + where);
  }
  return { out, text: target.textContent.trim().replace(/\s+/g, ' ').slice(0, 80) };
};
async function checkIntro(page, name) {
  const sting = await page.waitForSelector('.show-sting', { timeout: 6000 }).catch(() => null);
  if (!sting) return record(name, 'error', 'no title cards appeared when the game started');
  const layout = await sting.evaluate(node => node.dataset.layout || node.dataset.kind || 'title').catch(() => 'gone');
  for (const step of [1, 2, 3]) {
    const report = await page.evaluate(([measure, step]) => { const root = document.querySelector('.show-sting'); return root ? new Function('return ' + measure)()(root, step) : { missing: true }; }, [insideScreen().toString(), step]);
    // The cards step aside the moment the game moves on; a card that had already gone is not a layout problem.
    if (report.missing) continue;
    for (const item of report.out) record(`${name}-${layout}-${step}`, 'intro', item);
    await page.screenshot({ path: `${out}/${name}-${layout}-${step}.png` });
    manifest.push({ game: name.split('-')[1], screen: `${name}-${layout}-${step}`, phase: 'intro', stage: layout, text: report.text, files: [`${name}-${layout}-${step}`] });
  }
}
async function checkPill(page, name) {
  const pill = await page.waitForSelector('.phase-round', { timeout: 900 }).catch(() => null);
  if (!pill) return;
  const report = await page.evaluate(measure => { const root = document.querySelector('.phase-wipe'); return root ? new Function('return ' + measure)()(root, 0) : { missing: true }; }, insideScreen().toString());
  if (report.missing) return;
  for (const item of report.out) record(name, 'intro', item);
  await page.screenshot({ path: `${out}/${name}.png` });
  pills.add(name.split('-')[1]);
  manifest.push({ game: name.split('-')[1], screen: name, phase: 'round pill', stage: '', text: report.text, files: [name] });
}

async function play(name, { motion = false } = {}) {
  const game = games[name], mode = game.mode ?? name;
  const log = (...words) => console.log(`[${name}]`, ...words);
  // Screens are numbered as they are met, so an earlier run's files would not line up with this one's.
  if (!motion) for (const file of await readdir(out)) if (new RegExp(`^(sheet-)?${name}-(\\d\\d-|tv|phone)`).test(file)) await rm(`${out}/${file}`);
  const settings = { ...queuedSettings(mode, 'club'), seconds: 0, autoReveal: false,
    // Every optional round timer is switched on, long enough never to run out here, so its clock is on screen.
    // (Not in the motion pass: the full-screen title cards only play while no clock is running.)
    phaseTimers: motion ? {} : Object.fromEntries(timerFieldsFor(mode).filter(field => field.optional).map(field => [field.id, 180])), ...game.settings };
  if (Array.isArray(settings.count)) settings.count = settings.count[0];
  const adult = afterHours && afterHoursModes.includes(mode);
  if (adult) Object.assign(settings, { afterDark: true, adultConfirmed: true });
  const created = await request('', { body: settings });
  if (created.status !== 201) return record(name, 'error', 'create ' + JSON.stringify(created.body));
  const { code, host } = created.body, keys = [];
  if (flags.includes('--verbose')) log('room', code, 'host key', host);
  const seen = (await seenFor[mode]?.()) ?? [];
  for (let i = 0; i < (roomSize || game.players); i++) {
    const joined = await request('/' + code + '/join', { body: { name: names[i], seenQuestions: adult ? [] : seen.slice(i * questionHistoryLimit, (i + 1) * questionHistoryLimit), ...(adult ? { adultConfirmed: true } : {}) } });
    if (joined.status !== 201) return record(name, 'error', 'join ' + JSON.stringify(joined.body));
    keys.push(joined.body.key);
  }
  // Seats without a browser still hold a live connection, as their phones would.
  // The server allows one live connection per seat, so a seat's stand-in connection is dropped just before its
  // phone page opens: otherwise the page is refused its own and shows stale screens.
  const streams = new Map(keys.map(key => [key, new AbortController()]));
  const connections = { abort: () => { for (const stream of streams.values()) stream.abort(); } };
  for (const [key, stream] of streams) fetch(site + '/api/rooms/' + code + '/live', { headers: { 'x-game-key': key }, signal: stream.signal })
    .then(response => response.body.pipeTo(new WritableStream(), { signal: stream.signal })).catch(() => {});
  await pause(300);
  const contexts = [];
  let closing = false;
  // `desk` opens the host in an ordinary desktop browser window: no ?tv address and no saved "this is a TV".
  const open = async (key, viewport, tv, desk = false) => {
    const context = await browser.newContext({ viewport, reducedMotion: motion ? 'no-preference' : 'reduce', ...(tv ? {} : { isMobile: true, hasTouch: true }) });
    contexts.push(context);
    await context.addInitScript(({ code, key, tv, desk }) => {
      sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: tv }));
      sessionStorage.setItem('jambaloop-welcomed', code);
      if (tv && !desk) localStorage.setItem('jambaloop-screen', 'tv');
    }, { code, key, tv, desk });
    const page = await context.newPage();
    streams.get(key)?.abort();
    page.on('pageerror', error => record(name, 'error', error.message));
    // A console error, a request that fails and a 4xx/5xx reply are problems too: a missing picture or module
    // shows up here before it shows up on the screen.
    const where = `${tv ? (desk ? 'desktop' : 'tv') : 'phone'} ${viewport.width}x${viewport.height}`;
    page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) record(name, 'console', where + ': ' + message.text().slice(0, 300)); });
    page.on('requestfailed', request => { if (!closing && !/ERR_ABORTED/.test(request.failure()?.errorText ?? '')) record(name, 'request', where + ': ' + request.url().replace(site, '') + ' ' + request.failure()?.errorText); });
    // (Several screens share the host's seat here, and a seat has one live stream: the others are told 409 and poll.)
    page.on('response', response => { if (response.status() >= 400 && !closing && !(response.status() === 409 && response.url().endsWith('/live'))
      // Without ROOM_SEAL_KEY (a local server) there is no sealed copy for the TV to fetch.
      && !(response.status() === 404 && response.url().includes('/keep?'))) record(name, 'request', where + ': ' + response.status() + ' ' + response.request().method() + ' ' + response.url().replace(site, '')); });
    await page.goto(site + (tv && !desk ? '/?tv' : '/'));
    return page;
  };
  const state = async key => (await request('/' + code, { key })).body;
  let s = await state(host);
  // The motion pass has its TVs in the lobby first: the title cards only play for a screen that saw the game start.
  const motionTvs = motion ? [['tv1280', await open(host, { width: 1280, height: 720 }, true)], ['tv1920', await open(host, { width: 1920, height: 1080 }, true)]] : [];
  if (motion) await pause(1500);
  const started = await request('/' + code + '/advance', { key: host, body: { game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion } });
  if (started.status !== 204) { connections.abort(); return record(name, 'error', 'start ' + JSON.stringify(started.body)); }
  let ps = await Promise.all(keys.map(state));
  // Phone A takes the seat with the special job, phone B an ordinary one.
  const special = game.special ?? (() => false);
  const iA = Math.max(0, ps.findIndex(special));
  const iB = Math.max(0, ps.findIndex((p, i) => i !== iA && (game.ordinary ? game.ordinary(p) : !special(p))));
  const extras = game.extras?.(ps) ?? [];
  if (motion) await Promise.all(motionTvs.map(([size, page]) => checkIntro(page, `intro-${name}-${size}`)));
  const tvs = motion ? motionTvs : [['tv1280', await open(host, { width: 1280, height: 720 }, true)], ['tv1920', await open(host, { width: 1920, height: 1080 }, true)]];
  // --desktop: the same host in a desktop browser window at two common laptop sizes.
  if (!motion && desktop) tvs.push(['desk1366', await open(host, { width: 1366, height: 768 }, true, true)], ['desk1440', await open(host, { width: 1440, height: 900 }, true, true)]);
  const phones = motion ? [] : [['a', await open(keys[iA], { width: 320, height: 568 }, false), [568, 320], iA], ['b', await open(keys[iB], { width: 320, height: 568 }, false), [844, 390], iB]];
  if (!motion) for (const [role, index] of extras) phones.push([role, await open(keys[index], { width: 320, height: 568 }, false), undefined, index]);
  // Phone C, a 390x844 phone: the captain's seat when it is free (the captain's finale has the Game Night
  // controls), otherwise any seat without a phone yet.
  const free = keys.map((_, index) => index).filter(index => !phones.some(phone => phone[3] === index));
  if (!motion && free.length) phones.push(['c', await open(keys[free[0]], { width: 390, height: 844 }, false), undefined, free[0], { width: 390, height: 844 }]);
  await pause(1200);

  const c = { name, mode, code, host, keys, iA, iB, memo: {}, step: 0, began: Date.now(),
    once(key) { if (c.memo['once:' + key]) return false; c.memo['once:' + key] = true; return true; },
    async post(path, key, body) { const reply = await request('/' + code + path, { key, body }); if (reply.status >= 400 && flags.includes('--verbose')) log(path, reply.status, JSON.stringify(reply.body), JSON.stringify(body)); return reply; },
    party: (seat, body) => c.post('/party', keys[seat], { game: c.s.game, index: c.s.index, ...body }),
    asHost: (path, body) => c.post(path, host, { game: c.s.game, index: c.s.index, ...body }),
    advance: () => c.post('/advance', host, { game: c.s.game, phase: c.s.phase, index: c.s.index, punchlineVersion: c.s.party?.show?.version }),
    show: action => c.post('/punchline-show', host, { game: c.s.game, index: c.s.index, phase: c.s.phase, version: c.s.party.show.version, action }),
    // Phone A acts first and alone, so its "sent, now waiting" screen exists to be captured; then everyone else.
    async submit(pending, body) {
      const todo = c.ps.map((_, i) => i).filter(i => pending(c.ps[i], i));
      if (!todo.length) return c.advance();
      for (const i of todo.length > 1 && todo.includes(iA) ? [iA] : todo) await c.party(i, body(c.ps[i], i));
    },
  };

  // A device is captured when what IT shows is new: the TVs on a new phase or stage, a phone on a new job
  // within one. A round that only swaps the jobs between seats is not captured all over again.
  const seenScreens = new Map([['tv', new Set()], ...phones.map(([seat]) => [seat, new Set()])]);
  let shots = 0, stalls = 0;
  for (c.step = 0; c.step < (game.maxSteps ?? 500); c.step++) {
    s = await state(host);
    ps = await Promise.all(keys.map(state));
    Object.assign(c, { s, ps });
    const stage = game.stage?.(s) ?? '';
    const roles = [seatFlags(ps[iA]), seatFlags(ps[iB])];
    const finished = s.phase === 'finished';
    if (motion) {
      // Play on only until the second round opens: that is when the round pill drops in.
      if (finished || s.index >= 2 || c.step > 80 || Date.now() - c.began > 40000) break;
      if (s.index !== c.memo.pillRound) { c.memo.pillRound = s.index; if (flags.includes('--verbose')) log('motion: round', s.index + 1, s.phase); if (s.index > 0) { await Promise.all(tvs.map(([size, page]) => checkPill(page, `pill-${name}-${size}`))); if (c.memo.pill = pills.has(name)) break; } }
      // Let the title cards finish and each wipe play out, as a room would, before the next move.
      if (c.step === 0) await pause(Math.max(0, 6200 - (Date.now() - c.began)));
      await game.act(c);
      await pause(800);
      continue;
    }
    const fresh = (device, view) => { const key = [s.phase, stage, view].join('|'); if (seenScreens.get(device).has(key)) return false; seenScreens.get(device).add(key); return true; };
    const wanted = finished || shots < (game.maxShots ?? 26) ? new Set(['tv', ...phones.map(([seat]) => seat)].filter(device => fresh(device, device === 'tv' ? '' : seatFlags(ps[phones.find(([seat]) => seat === device)[3]])))) : new Set();
    if (wanted.size) {
      shots++;
      // The finale counts its results in; capture it once it has settled.
      if (finished) await pause(6500);
      const label = `${name}-${String(shots).padStart(2, '0')}-${finished ? 'results' : s.phase}${stage ? '-' + stage : ''}`;
      const files = [];
      // A phone is captured upright, then turned on its side, then turned back.
      const shootPhone = async ([seat, page, landscape], label) => {
        const size = phones.find(phone => phone[1] === page)?.[4] ?? { width: 320, height: 568 }, upright = `${size.width}x${size.height}`;
        await capture(page, `${label}-phone-${seat}-${upright}`, 'phone', s.phase); files.push(`${label}-phone-${seat}-${upright}`);
        if (!landscape) return;
        const [width, height] = landscape;
        await page.setViewportSize({ width, height });
        await page.waitForFunction(width => innerWidth === width, width);
        await capture(page, `${label}-phone-${seat}-${width}x${height}`, 'phone', s.phase); files.push(`${label}-phone-${seat}-${width}x${height}`);
        if (seat === 'b') {
          // Reuse the ordinary player's connection for a tablet-sized viewport; the seat remains the same.
          await page.setViewportSize({ width: 1024, height: 768 });
          await page.waitForFunction(() => innerWidth === 1024 && innerHeight === 768);
          await capture(page, `${label}-tablet-${seat}-1024x768`, 'phone', s.phase);
          files.push(`${label}-tablet-${seat}-1024x768`);
        }
        await page.setViewportSize({ width: 320, height: 568 });
        await page.waitForFunction(() => innerWidth === 320);
      };
      await Promise.all([
        ...tvs.filter(() => wanted.has('tv')).map(async ([size, page]) => {
          await capture(page, `${label}-${size}`, size.startsWith('desk') ? 'desktop' : 'tv', s.phase); files.push(`${label}-${size}`);
          if (size !== 'tv1280') return;
          // A remote key press shows the TV's controls and puts the highlight on the main button.
          const focus = await inspectFocus(page);
          if (!focus.none && !focus.ring) record(`${label}-tv1280-remote`, 'focus', 'no visible focus ring on ' + focus.where);
          if (!focus.none && !focus.onScreen) record(`${label}-tv1280-remote`, 'focus', 'the focused control is off the screen: ' + focus.where);
          await page.keyboard.press('ArrowDown');
          await page.waitForTimeout(450);
          // On the finale the controls must not sit on top of the winner's name.
          if (finished) for (const item of await inspectCovered(page)) record(`${label}-tv1280-remote`, 'covered', 'under the TV host bar: ' + item);
          await page.screenshot({ path: `${out}/${label}-tv1280-remote.png` }); files.push(`${label}-tv1280-remote`);
          await page.evaluate(() => { document.activeElement?.blur?.(); document.body.classList.remove('tv-chrome-visible'); });
        }),
        ...phones.filter(([seat]) => wanted.has(seat)).map(phone => shootPhone(phone, label)),
      ]);
      if (edges) {
        // What a person can read on the game's screen, without the clocks and counts that move by themselves.
        const words = page => page.evaluate(() => (document.querySelector('section.game')?.innerText ?? '').replace(/[\d:]+/g, '#').replace(/\s+/g, ' ').trim());
        // The screen has caught up with the room and stopped changing: the same words twice, 600ms apart.
        // The host's screens here share one seat, so all but one of them poll every five seconds: they get longer.
        const settled = async (page, gap = 600) => {
          await page.waitForFunction(phase => document.querySelector('section.game')?.dataset.phase === phase, s.phase, { timeout: 10000 }).catch(() => {});
          let text = await words(page);
          for (let tries = 0; tries < 8; tries++) {
            await page.waitForTimeout(gap);
            const next = await words(page);
            if (next === text) break;
            text = next;
          }
          return text;
        };
        const refresh = async (page, device) => {
          const gap = device === 'phone-a' ? 600 : 5600;
          const before = await settled(page, gap);
          // Something that moves by itself (a timer running out, a staged reveal) is not the refresh's doing.
          if ((await state(host)).revision !== s.revision) return;
          await page.reload();
          await page.waitForFunction(phase => document.querySelector('section.game')?.dataset.phase === phase, s.phase, { timeout: 10000 })
            .catch(() => record(`${label}-${device}-refresh`, 'error', 'after a refresh the page never showed ' + s.phase));
          const after = await settled(page, gap);
          if ((await state(host)).revision !== s.revision) return;
          if (before !== after) {
            let at = 0;
            while (at < before.length && before[at] === after[at]) at++;
            record(`${label}-${device}-refresh`, 'refresh', `before "${before.slice(Math.max(0, at - 30), at + 70)}" · after "${after.slice(Math.max(0, at - 30), at + 70)}"`);
          }
        };
        if (!finished) await Promise.all([refresh(phones[0][1], 'phone-a'), refresh(tvs[0][1], 'tv1280'), ...(desktop ? [refresh(tvs[2][1], 'desk1366')] : [])]);
        // A late joiner, once the game is under way.
        if (shots === 3 && !c.memo.late && !finished) {
          const joined = await request('/' + code + '/join', { body: { name: 'Late Arrival-Smythe', ...(afterHours ? { adultConfirmed: true } : {}) } });
          if (joined.status !== 201) record(name, 'error', 'late join ' + JSON.stringify(joined.body));
          else c.memo.late = [joined.body.key, await open(joined.body.key, { width: 390, height: 844 }, false)];
        } else if (c.memo.late) {
          const page = c.memo.late[1];
          await page.waitForTimeout(600);
          const report = await inspectScreen(page, { kind: 'phone', extra: true });
          for (const field of ['overlaps', 'offscreen', 'clipped']) for (const item of report[field]) record(`${label}-phone-late`, field, item);
          if (report.sideways) record(`${label}-phone-late`, 'sideways', 'the page scrolls sideways');
          for (const item of report.short) record(`${label}-phone-late`, 'short', `${item.height}px tall ${item.where}`);
          await page.screenshot({ path: `${out}/${label}-phone-late.png` });
        }
        if (finished) {
          // Replay from the host's own button, double-clicked: one new lobby, and everyone is in it.
          const host = tvs[desktop ? 2 : 0][1];
          const replay = host.locator('[data-action="quick-replay"]').first();
          if (!await replay.count()) record(name, 'error', 'no Replay this game button on the host finale');
          else {
            await host.evaluate(() => document.body.classList.add('tv-chrome-visible'));
            await replay.dblclick({ timeout: 5000 }).catch(error => record(name, 'error', 'Replay this game could not be clicked: ' + error.message.split('\n')[0]));
            const pages = [...tvs.map(([size, page]) => [size, page]), ...phones.map(([seat, page]) => ['phone-' + seat, page]), ...(c.memo.late ? [['phone-late', c.memo.late[1]]] : [])];
            await Promise.all(pages.map(([device, page]) => page.waitForFunction(() => document.querySelector('section.game')?.dataset.phase === 'lobby' || document.querySelector('.lobby, [data-phase="lobby"]'), null, { timeout: 10000 })
              .catch(() => record(`${name}-replay-${device}`, 'error', 'did not return to the lobby after Replay this game'))));
            const lobby = await state(c.host);
            if (lobby.phase !== 'lobby') record(name, 'error', 'Replay this game left the room in ' + lobby.phase);
            if (lobby.game !== s.game + 1) record(name, 'error', `a double-clicked Replay moved the game number from ${s.game} to ${lobby.game}`);
            if (c.memo.late && !lobby.players?.some(player => player.name === 'Late Arrival-Smythe')) record(name, 'error', 'the late joiner is not seated for the replay');
            await pause(700);
            await Promise.all(pages.map(async ([device, page]) => { await page.screenshot({ path: `${out}/${name}-replay-lobby-${device}.png` }); }));
            // And the next game starts for everyone, the late joiner included.
            const again = await request('/' + code + '/advance', { key: c.host, body: { game: lobby.game, phase: lobby.phase, index: lobby.index, lobbyVersion: lobby.lobbyVersion } });
            if (again.status !== 204) record(name, 'error', 'the replay did not start: ' + JSON.stringify(again.body));
            else {
              const next = await state(c.host);
              await Promise.all(pages.map(([device, page]) => page.waitForFunction(phase => document.querySelector('section.game')?.dataset.phase === phase, next.phase, { timeout: 10000 })
                .catch(() => record(`${name}-replay-${device}`, 'error', 'the replayed game never showed ' + next.phase))));
              await pause(900);
              await Promise.all(pages.map(async ([device, page]) => { await page.screenshot({ path: `${out}/${name}-replay-start-${device}.png` }); }));
            }
          }
        }
      }
      // A screen that only exists after a tap on the phone itself (Shade's preview).
      await game.poke?.(c, { page: seat => phones.find(phone => phone[0] === seat)[1], shot: (seat, suffix) => shootPhone(phones.find(phone => phone[0] === seat), `${label}-${suffix}`) });
      manifest.push({ game: name, screen: label, phase: s.phase, stage, phoneA: roles[0] || 'ordinary', phoneB: roles[1] || 'ordinary', files: files.sort() });
      log(label, '· A:', roles[0] || '-', '· B:', roles[1] || '-');
      if (finished) break;
      // The capture took a few seconds: act on fresh state.
      continue;
    }
    if (finished) break;
    const before = s.revision;
    await game.act(c);
    const after = await state(host);
    stalls = after.revision === before && after.phase === s.phase ? stalls + 1 : 0;
    if (stalls > 60) { record(name, 'error', 'stuck in ' + s.phase + ' (' + stage + ')'); break; }
    if (stalls > 3) await pause(500);
  }
  if (s.phase !== 'finished' && !motion) record(name, 'error', 'did not finish: ' + s.phase);
  closing = true;
  connections.abort();
  for (const context of contexts) await context.close();
  log(motion ? 'motion pass done' : 'done: ' + shots + ' screens, ' + s.phase);
}

// ---- Run ---------------------------------------------------------------------------------------------------
const chosen = only.length ? only : Object.keys(games);
for (const name of chosen) assert.ok(games[name], 'unknown game ' + name + '; choose from ' + Object.keys(games).join(', '));
const started = Date.now();
const queue = [...chosen];
await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => {
  for (let name = queue.shift(); name; name = queue.shift()) {
    if (!flags.includes('--motion-only')) try { await play(name); } catch (error) { record(name, 'error', error.stack ?? String(error)); }
    if (!flags.includes('--no-motion')) try { await play(name, { motion: true }); } catch (error) { record('intro-' + name, 'error', error.stack ?? String(error)); }
  }
}));
await writeFile(`${out}/manifest.json`, JSON.stringify({ site, seconds: Math.round((Date.now() - started) / 1000), screens: manifest, accepted, problems }, null, 1));

if (sheets) {
  // One sheet per game and screen size, so a person can look across a whole game at once.
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const page = await context.newPage();
  const { readFile } = await import('node:fs/promises');
  for (const name of chosen) {
    const mine = manifest.filter(entry => entry.game === name && entry.phoneA);
    const kinds = [...new Set(mine.flatMap(entry => entry.files.map(file => file.slice(entry.screen.length + 1))))];
    for (const kind of kinds) {
      const cells = [];
      for (const entry of mine) {
        const file = entry.files.find(file => file === entry.screen + '-' + kind);
        if (!file) continue;
        const data = (await readFile(`${out}/${file}.png`)).toString('base64');
        cells.push(`<figure><img src="data:image/png;base64,${data}"><figcaption>${entry.screen.slice(name.length + 1)} · A ${entry.phoneA} · B ${entry.phoneB}</figcaption></figure>`);
      }
      const width = kind.startsWith('tv') ? 520 : kind.includes('320x568') ? 250 : 400;
      await page.setContent(`<style>body{margin:8px;background:#222;color:#fff;font:12px sans-serif;display:flex;flex-wrap:wrap;gap:8px}figure{margin:0;width:${width}px}img{width:100%;display:block;border:1px solid #666}figcaption{padding:2px 0 6px;overflow-wrap:anywhere}</style>${cells.join('')}`);
      await page.screenshot({ path: `${out}/sheet-${name}-${kind}.png`, fullPage: true });
    }
  }
  await context.close();
}
await browser.close();

for (const problem of problems) console.log('PROBLEM', JSON.stringify(problem));
console.log(`${manifest.length} screens across ${chosen.length} games in ${Math.round((Date.now() - started) / 1000)}s · ${accepted.length} accepted findings (see scripts/screen-allowances.mjs)`);
assert.deepEqual(problems, [], 'no layout problems on real party, card and team game screens');
console.log('PASS: every phase and the results of ' + chosen.join(', ') + ' at 1280x720, 1920x1080, 320x568, phone landscape and 1024x768 player tablet');
