import { recordedDebateClips } from './debate-recordings.js';
import { recordedChoiceClips, recordedPromptClips } from './prompt-recordings.js';

// Which host line fits the public moment the TV has just reached. Pure: it
// reads two successive TV states and returns [game, kind, delayMs] for a line
// in momentCalls (public/duo-scripts.js), or nothing. Every condition uses
// only what the TV already shows at that moment: counts and outcomes after
// their reveal, never a role, a hidden answer or anything a player typed.
const sum = list => list.reduce((total, value) => total + value, 0);
// Games whose ending gets a finale line. Board Race, Way Off, Bloodmoon, Quiz
// Race, Hot Potato and Knockout keep their own finishing calls instead.
export const finaleModes = new Set(['classic', 'wheel', 'dice', 'punchline', 'cards', 'tracks', 'bluff', 'showdown', 'samepage',
  'spotlight', 'brain', 'topanswers', 'rare', 'soclose', 'catchup', 'shade', 'dontlook', 'sketch', 'moreless',
  'gridgambit', 'debate', 'bank', 'relicriot', 'colourcircuit']);
const momentCallsFor = { look: new Set(['speak', 'act', 'both']) };
// Games whose first moment has no opening call of its own (Knockout's bell is Baz and Clive's).
export const kickoffModes = new Set(['classic', 'wheel', 'dice', 'soclose', 'wayoff', 'showdown', 'gridgambit', 'debate', 'bank', 'catchup']);
// The phase that opens each round, for the last-round call.
const lastRoundPhases = { shade: 'shade-clue', sketch: 'sketch-draw', samepage: 'party-write', topanswers: 'top-poll', rare: 'rare-write',
  spotlight: 'spotlight-ready', bluff: 'party-write', moreless: 'moreless-vote', debate: 'debate-first' };
const teamLead = state => {
  const teams = [...(state.teams ?? [])].sort((a, b) => b.score - a.score);
  if (teams.length < 2) return undefined;
  return teams[0].score > teams[1].score ? teams[0].id : null;
};

// A delayed line belongs to this public moment, not the next snapshot's
// presence or answer counts. Capture the value before scheduling so even an
// in-place update cannot carry a line into another room, audience or timeline.
export function commentaryMomentKey(state) {
  if (!state) return undefined;
  return JSON.stringify([
    state.code, state.mode, state.game, state.index, state.phase,
    state.clockVersion, state.pausedAt ?? 0, state.afterDark === true,
    state.questionVersion, state.question?.id, state.party?.question?.id,
    state.party?.step, state.party?.turn, state.party?.show?.stage,
    state.bank?.gameId, state.bank?.revision,
    state.cardTable?.gameId, state.cardTable?.revision,
  ]);
}

export function momentFor(before, next) {
  if (!before || !next || before.game !== next.game) return undefined;
  const entered = phase => next.phase === phase && before.phase !== phase;
  const opened = phase => next.phase === phase && (before.phase !== phase || before.index !== next.index);
  const first = next.index === 0;
  const last = next.total > 1 && next.index === next.total - 1;
  const party = next.party ?? {};
  // The captain or host pauses or resumes. Count Vesper's village keeps its own atmosphere.
  if (next.mode !== 'bloodmoon' && !['lobby', 'finished'].includes(next.phase)) {
    if (next.pausedAt && !before.pausedAt) return ['pause', 'paused', 300];
    if (!next.pausedAt && before.pausedAt) return ['pause', 'resumed', 200];
  }
  // One line as the final scores arrive. It never names or hints at the winner.
  if (entered('finished') && finaleModes.has(next.mode) && !(next.mode === 'showdown' && next.teams?.[0]?.captain)) return ['finale', next.mode, 2200];
  // Kick-off, after the title sting, for games without an opening call of their own.
  if (before.phase === 'lobby' && next.phase !== 'lobby' && kickoffModes.has(next.mode) && !(next.mode === 'showdown' && next.teams?.[0]?.captain)) return ['kickoff', next.mode, 3000];
  // The last round opens.
  const lastPhase = lastRoundPhases[next.mode];
  if (lastPhase && last && next.total > 2 && opened(lastPhase) && !(next.mode === 'rare' && party.panelSize)) return ['last', next.mode, 2000];
  if (next.mode === 'tracks' && last && next.total > 2 && next.phase === 'party-build' && party.step === 0 && (before.phase !== 'party-build' || before.index !== next.index)) return ['last', 'tracks', 2600];
  if (next.mode === 'dontlook' && opened('look-ready') && party.turns > 2 && party.turn === party.turns - 1) return ['last', 'dontlook', 1800];
  if (next.mode === 'gridgambit' && opened('grid-pick') && party.remaining === 1) return ['last', 'gridgambit', 800];
  switch (next.mode) {
    case 'potato':
      if(party.practice)return undefined;
      if (entered('party-potato')) return ['potato', 'start', 2600];
      if (before.phase === 'party-potato' && ['potato-break', 'finished'].includes(next.phase)) return ['potato', 'burned', 1100];
      return undefined;
    case 'punchline':
    case 'cards': {
      if (opened('party-write')) return party.votePoints === 200 ? ['funny', 'final', 1800] : first ? ['funny', 'write', 2600] : undefined;
      if (entered('party-vote')) return ['funny', 'vote', 700];
      const punchlineComplete = next.mode === 'punchline' && party.show?.stage === 'complete'
        && before.party?.show?.stage === 'results';
      if ((entered('party-reveal') || punchlineComplete) && party.show?.stage !== 'results') {
        const votes = (party.ballot ?? []).map(entry => entry.votes ?? 0);
        const top = Math.max(0, ...votes);
        if (!sum(votes)) return undefined;
        if (sum(votes) > 1 && top === sum(votes)) return ['funny', 'landslide', 1200];
        if (votes.filter(value => value === top).length > 1) return ['funny', 'tie', 1200];
        return ['funny', 'votes', 1200];
      }
      return undefined;
    }
    case 'tracks':
      if (next.phase === 'party-build' && party.step === 0 && (before.phase !== 'party-build' || before.index !== next.index)) return first ? ['tracks', 'start', 2600] : undefined;
      if (next.phase === 'party-build' && party.step === 1 && before.party?.step !== 1) return ['tracks', 'sabotage', 600];
      if (entered('party-judge')) return ['tracks', 'judge', 600];
      if (entered('party-reveal')) return ['tracks', 'lever', 300];
      return undefined;
    case 'bluff':
      if (opened('party-write')) return first ? ['bluff', 'write', 2600] : undefined;
      if (entered('party-vote')) return ['bluff', 'vote', 700];
      // The call waits for the unmasking: the server holds the result back while the votes are counted.
      if (next.phase === 'party-reveal' && party.liarId !== undefined && before.party?.liarId === undefined) return party.caught ? ['bluff', 'caught', 600] : party.escaped ? ['bluff', 'escaped', 600] : undefined;
      return undefined;
    case 'samepage':
      if (opened('party-write')) return first ? ['samepage', 'write', 2600] : undefined;
      if (entered('party-reveal')) {
        const groups = party.groups ?? [];
        if (!groups.length) return undefined;
        if (groups.length === 1 && groups[0].count > 1) return ['samepage', 'all', 1200];
        if (groups.every(group => group.count === 1)) return ['samepage', 'none', 1200];
        if (groups[0].count >= 3) return ['samepage', 'big', 1200];
      }
      return undefined;
    case 'spotlight':
      if (opened('spotlight-ready')) return first ? ['spotlight', 'contestant', 2600] : undefined;
      if (entered('spotlight-expert')) return first ? ['spotlight', 'expert', 1500] : undefined;
      if (entered('spotlight-answer')) return party.expertSubmitted ? ['spotlight', 'over', 500] : undefined;
      if (entered('spotlight-reveal')) return party.points > 0 ? ['spotlight', 'right', 1000] : ['spotlight', 'wrong', 1000];
      return undefined;
    case 'brain':
      if (opened('brain-question')) return last ? ['brain', 'top', 1800] : first ? ['brain', 'level', 2600] : undefined;
      if (entered('brain-reveal')) {
        const outcomes = party.outcomes ?? [];
        if (party.remaining === 1 && before.party?.remaining > 1) return ['brain', 'last', 1200];
        if (outcomes.some(outcome => outcome.eliminated)) return ['brain', 'out', 1200];
        if (outcomes.length > 1 && outcomes.every(outcome => outcome.correct)) return ['brain', 'allright', 1200];
        if (outcomes.length > 1 && outcomes.every(outcome => !outcome.correct)) return ['brain', 'nobody', 1200];
      }
      return undefined;
    case 'topanswers':
      if (opened('top-poll')) return first ? ['top', 'poll', 2600] : undefined;
      if (entered('top-guess')) return ['top', 'guess', 600];
      if (entered('top-reveal')) {
        const results = party.results;
        if (!results?.totalVotes) return undefined;
        if (results.totalVotes > 1 && results.mostVotes === results.totalVotes) return ['top', 'unanimous', 2200];
        return results.leaders?.length > 1 ? ['top', 'tie', 2200] : ['top', 'clear', 2200];
      }
      return undefined;
    case 'rare':
      if (party.panelSize && !entered('rare-review')) return undefined;
      if (opened('rare-write')) return first ? ['rare', 'write', 2600] : undefined;
      if (entered('rare-review')) return ['rare', 'review', 500];
      if (entered('rare-reveal')) {
        const groups = party.results?.groups ?? [];
        if (!groups.length) return undefined;
        return groups.some(group => group.count === 1) ? ['rare', 'unique', 1500] : ['rare', 'shared', 1500];
      }
      return undefined;
    case 'sketch':
      if (opened('sketch-draw')) return first ? ['sketch', 'draw', 2600] : undefined;
      if (next.phase === 'sketch-draw' && before.phase === 'sketch-draw' && before.index === next.index
        && !(before.party?.correctCount > 0) && party.correctCount >= 1) return ['sketch', 'first', 200];
      if (entered('sketch-reveal')) {
        if (!party.correctCount) return ['sketch', 'nobody', 900];
        if (before.ends && next.now < before.ends - 5000) return ['sketch', 'cracked', 900];
      }
      return undefined;
    case 'wheel':
      // Every other spin, so the line stays a treat.
      return entered('rolling') && next.index % 2 === 0 ? ['wheel', 'spin', 300] : undefined;
    case 'dice': {
      if (!entered('question') || last) return undefined;
      // Bank or ride (6 December 2026): a big roll is called for the riders; a low roll is now a bust for them,
      // not "a quiet single", so the single calls are kept for the classic rules only.
      const multiplier = next.motion?.multiplier ?? next.motion?.ride;
      if (multiplier === 3) return ['dice', 'triple', 500];
      if (multiplier === 2) return ['dice', 'double', 500];
      return next.motion?.multiplier === 1 && next.index % 3 === 0 ? ['dice', 'single', 500] : undefined;
    }
    case 'showdown': {
      // Team scores only move on screen at a checkpoint, so that is when to call them.
      if (!entered('score-break')) return undefined;
      const was = teamLead(before);
      const now = teamLead(next);
      if (now === undefined || was === undefined || now === was) return undefined;
      return now === null ? ['showdown', 'level', 900] : ['showdown', 'lead', 900];
    }
    case 'shade':
      if (opened('shade-clue')) return first ? ['shade', 'clue', 2600] : undefined;
      if (entered('shade-clue3')) return ['shade', 'final', 600];
      if (entered('shade-reveal')) {
        const rows = party.result?.rows ?? [];
        if (!rows.length) return undefined;
        if (rows.some(row => row.marks?.some(mark => mark.points === 3))) return ['shade', 'bullseye', 1400];
        return rows.every(row => !row.points) ? ['shade', 'miles', 1400] : ['shade', 'near', 1400];
      }
      return undefined;
    case 'dontlook':
      // Only between turns: nobody talks over a describer while the clock runs.
      if (opened('look-ready') && party.round?.opens && momentCallsFor.look.has(party.round.id)) return ['look', party.round.id, 1800];
      if (entered('look-result')) {
        const got = party.result?.correct;
        if (got === 0) return ['look', 'blank', 800];
        if (got >= 6) return ['look', 'haul', 800];
      }
      return undefined;
    case 'gridgambit':
      if (entered('grid-question') && party.selected?.level === 6) return ['grid', 'big', 500];
      if (entered('grid-reveal') && party.result) {
        if (party.result.skipped) return ['grid', 'timeout', 900];
        // The bigger tiles get a verdict; the small ones are left to the screen.
        if (!(party.selected?.level >= 4)) return undefined;
        return party.result.choice === party.result.correct ? ['grid', 'right', 900] : ['grid', 'wrong', 900];
      }
      return undefined;
    case 'moreless':
      if (opened('moreless-vote')) return first ? ['moreless', 'open', 2600] : undefined;
      if (entered('moreless-reveal') && party.correct !== undefined) {
        if (party.reprieve) return ['moreless', 'reprieve', 1400];
        if (party.sharedFinish) return ['moreless', 'shared', 1400];
        if (party.lastRound) return ['moreless', 'lastone', 1400];
        const right = party.counts?.[party.correct] ?? 0;
        const wrong = party.counts?.[1 - party.correct] ?? 0;
        if (right > 1 && !wrong) return ['moreless', 'allright', 1400];
        if ((party.style ?? next.moreLessStyle) === 'elimination' && wrong) return ['moreless', 'out', 1400];
      }
      return undefined;
    case 'debate':
      if (entered('debate-second')) return ['floor', 'second', 300];
      if (entered('debate-vote')) return ['floor', 'vote', 500];
      if (entered('debate-reveal')) {
        const [a = 0, b = 0] = party.counts ?? [];
        if (!(a + b)) return undefined;
        if (a === b) return ['floor', 'tie', 1200];
        if (a + b > 1 && Math.min(a, b) === 0) return ['floor', 'landslide', 1200];
        return Math.abs(a - b) === 1 ? ['floor', 'close', 1200] : ['floor', 'verdict', 1200];
      }
      return undefined;
    case 'bank': {
      // Called once per accepted card action: presence and repeated snapshots carry the same revision.
      const was = before.bank, now = next.bank;
      if (!was || !now || was.gameId !== now.gameId || !(now.revision > was.revision)) return undefined;
      const event = now.latestEvent ?? {};
      if (event.type === 'correct' && now.finalStretch && !was.finalStretch) return ['bank', 'stretch', 900];
      if (event.type === 'joker') return ['bank', 'joker', 700];
      if (event.type === 'banked') return ['bank', 'banked', 600];
      if (['wrong', 'pair'].includes(event.type)) return event.runLost >= 2 ? ['bank', 'bust', 700] : undefined;
      if (event.type === 'correct' && now.run === 4) return ['bank', 'streak', 700];
      return undefined;
    }
    case 'relicriot':
    case 'colourcircuit': {
      const table = next.mode === 'relicriot' ? 'relic' : 'circuit';
      const was = before.cardTable, now = next.cardTable;
      if (!now) return undefined;
      // Relic Riot opens with its pick: the cards are in hand, and the start call true, only once they are dealt.
      if (before.phase === 'lobby' && next.phase === 'card-table' && table === 'circuit') return [table, 'start', 2600];
      if (!was || was.gameId !== now.gameId || !(now.revision > was.revision) || now.phase === 'finished') return undefined;
      const event = now.latestEvent ?? {};
      if (table === 'relic') {
        if (was.phase === 'picking' && now.phase === 'playing') return ['relic', 'start', 1200];
        // The first storm, whatever its strength (it opens at 2 damage at the biggest tables).
        if (event.type === 'storm' && event.round === now.stormStartsRound) return ['relic', 'storm', 600];
        return event.eliminatedIds?.length ? ['relic', 'down', 600] : undefined;
      }
      if (event.type !== 'played') return undefined;
      if (event.lastCard) return ['circuit', 'lastcard', 500];
      return event.card?.kind === 'draw4' ? ['circuit', 'surge', 500] : undefined;
    }
    default:
      return undefined;
  }
}

/** Count Vesper names public developments; secret roles and ciphers never supply dialogue. */
export function bloodmoonBeat(before, next) {
  if (next.mode !== 'bloodmoon' || !next.party || before.phase === next.phase) return undefined;
  const party = next.party;
  switch (next.phase) {
    case 'blood-roles': return 'roles';
    case 'blood-day': return 'day';
    case 'blood-vote': return 'vote';
    case 'blood-night': return party.hiding === 1 && party.counts?.vampire > 1 && party.night > 1 ? 'onevampire' : 'night';
    case 'blood-dawn': return party.dawn?.victim ? 'bitten' : 'safe';
    case 'blood-verdict': {
      const banished = party.verdict?.banished;
      return banished ? (banished.role === 'vampire' ? 'caught' : 'wrong') : 'nobody';
    }
    case 'finished': return ['village', 'vampires'].includes(party.winner) ? party.winner : undefined;
    default: return undefined;
  }
}

/** Hot Potato's clock: the line owed when the time left crosses a mark. */
export function potatoClockCall(previousMs, remainingMs) {
  if (!(previousMs > 0) || !(remainingMs > 0)) return undefined;
  if (previousMs > 60000 && remainingMs <= 60000) return 'minute';
  if (previousMs > 20000 && remainingMs <= 20000) return 'twenty';
  return undefined;
}

const publicQuizModes = new Set(['classic', 'wheel', 'board', 'dice', 'knockout', 'showdown', 'soclose', 'wayoff']);

// After Hours prompts that the hosts may read, under their own clip names (public/prompt-recordings.js).
const afterHoursReadModes = new Set(['punchline', 'cards', 'samepage']);

/** Only content that is on the shared TV during an open question or pitch. */
export function publicPrompt(state, registry) {
  if (!state || state.privateQuestions) return undefined;
  const { mode, phase, party = {} } = state;
  let prompt, clips;
  if (publicQuizModes.has(mode) && phase === 'question') {
    prompt = state.question?.prompt;
    // So Close and Way Off share one recorded set of measurement questions.
    if (['soclose', 'wayoff'].includes(mode)) clips = recordedPromptClips('estimate', prompt, registry);
  }
  else if ((mode === 'gridgambit' && phase === 'grid-question') || (mode === 'brain' && phase === 'brain-question') || (mode === 'spotlight' && phase === 'spotlight-expert')) prompt = party?.question?.prompt;
  else if ((mode === 'rare' && phase === 'rare-write') || (mode === 'topanswers' && phase === 'top-poll')) prompt = party?.prompt;
  else if (['punchline', 'cards', 'samepage'].includes(mode) && phase === 'party-write') prompt = party?.prompt;
  else if ((mode === 'debate' && phase === 'debate-first') || (mode === 'moreless' && phase === 'moreless-vote')) {
    const scenario = party?.scenario;
    const premise = mode === 'debate' ? scenario?.premise ?? party?.topic?.[0] : party?.prompt;
    const choices = mode === 'debate' ? scenario?.choices ?? party?.topic?.slice(1) : party?.options;
    if (typeof premise !== 'string' || !Array.isArray(choices) || choices.length !== 2 || !choices.every(item => typeof item === 'string' && item.trim())) return undefined;
    const lines = [premise, ...choices];
    prompt = lines.map(line => /[.?!]$/.test(line) ? line : line + '.').join(' ');
    // After Hours debates are found only under their own clip names; family recordings never play in an adult room.
    clips = mode !== 'debate' ? recordedChoiceClips('moreless', premise, choices, registry)
      : state.afterDark ? recordedChoiceClips('ah-debate', premise, choices, registry) : recordedDebateClips(scenario?.id, premise, choices);
  }
  if (typeof prompt !== 'string' || !prompt.trim()) return undefined;
  // Family party prompts recorded by the hosts; anything else is read by the device voice.
  clips ??= state.afterDark ? (afterHoursReadModes.has(mode) ? recordedPromptClips('ah-' + mode, prompt, registry) : undefined) : recordedPromptClips(mode, prompt, registry);
  return [JSON.stringify([state.code, state.game, mode, state.index]), prompt.replace(/_{2,}/g, 'blank'), clips];
}

/** Each game's own recorded effects (public/audio/sfx), warmed when the game starts. */
export const gameSfx = Object.freeze({
  bank: ['bank-coins', 'bank-joker', 'bank-bust'],
  relicriot: ['relic-hit', 'relic-shield', 'relic-heal', 'relic-storm', 'relic-down'],
  colourcircuit: ['circuit-play', 'circuit-turn', 'circuit-surge', 'circuit-last'],
  shade: ['shade-drop', 'shade-reveal'],
  dontlook: ['look-correct', 'look-buzzer'],
  gridgambit: ['grid-flip'],
  bloodmoon: ['blood-night', 'blood-dawn', 'blood-banish'],
  wayoff: ['wayoff-drop'],
  catchup: ['catch-caught'],
  debate: ['debate-gavel'],
  sketch: ['sketch-ding'],
  bluff: ['bluff-unmask'],
});

const placedSquares = party => (party?.guesses ?? []).reduce((total, guess) => total + (guess.squares?.length ?? 0), 0);

/**
 * The game-specific effects owed for the move from one TV state to the next,
 * as [name, volume, delaySeconds]. Pure, and like the host lines it reads only
 * what the TV already shows: accepted card events, revealed results and counts.
 */
export function gameSfxFor(before, next) {
  if (!before || !next || before.game !== next.game || before.mode !== next.mode) return [];
  const entered = phase => next.phase === phase && before.phase !== phase;
  const party = next.party ?? {};
  const sounds = [];
  switch (next.mode) {
    case 'bank': {
      const was = before.bank, now = next.bank;
      if (!was || !now || was.gameId !== now.gameId || !(now.revision > was.revision)) break;
      const type = now.latestEvent?.type;
      if (type === 'banked') sounds.push(['bank-coins', 0.55, 0]);
      else if (type === 'joker') sounds.push(['bank-joker', 0.55, 0.1]);
      else if (['wrong', 'pair'].includes(type)) sounds.push(['bank-bust', 0.45, 0.1]);
      break;
    }
    case 'relicriot': {
      const was = before.cardTable, now = next.cardTable;
      if (!was || !now || was.gameId !== now.gameId || !(now.revision > was.revision)) break;
      const event = now.latestEvent ?? {};
      if (event.type === 'storm') sounds.push(['relic-storm', 0.5, 0]);
      if (event.type === 'played') {
        const effects = event.effects ?? [];
        if (effects.some(effect => effect.damage > 0)) sounds.push(['relic-hit', 0.55, 0]);
        else if (effects.some(effect => effect.blocked > 0)) sounds.push(['relic-shield', 0.5, 0]);
        if (effects.some(effect => effect.shieldGained > 0)) sounds.push(['relic-shield', 0.45, 0.15]);
        if (effects.some(effect => effect.healed > 0)) sounds.push(['relic-heal', 0.45, 0.15]);
      }
      if (event.eliminatedIds?.length) sounds.push(['relic-down', 0.55, 0.35]);
      break;
    }
    case 'colourcircuit': {
      const was = before.cardTable, now = next.cardTable;
      if (!was || !now || was.gameId !== now.gameId || !(now.revision > was.revision)) break;
      const event = now.latestEvent ?? {};
      if (event.type !== 'played') break;
      const kind = event.card?.kind;
      sounds.push([kind === 'draw4' ? 'circuit-surge' : kind === 'reverse' ? 'circuit-turn' : 'circuit-play', kind === 'draw4' ? 0.5 : 0.4, 0]);
      if (event.lastCard && now.phase !== 'finished') sounds.push(['circuit-last', 0.5, 0.3]);
      break;
    }
    case 'shade':
      if (entered('shade-reveal')) sounds.push(['shade-reveal', 0.5, 0]);
      else if (/^shade-clue/.test(next.phase) && before.phase === next.phase && placedSquares(party) > placedSquares(before.party)) sounds.push(['shade-drop', 0.35, 0]);
      break;
    case 'dontlook':
      if (entered('look-result') && before.phase === 'look-turn') sounds.push(['look-buzzer', 0.45, 0]);
      else if (next.phase === 'look-turn' && before.phase === 'look-turn' && party.count > (before.party?.count ?? 0)) sounds.push(['look-correct', 0.4, 0]);
      break;
    case 'gridgambit':
      if (entered('grid-question')) sounds.push(['grid-flip', 0.45, 0]);
      break;
    case 'bloodmoon':
      if (entered('blood-night')) sounds.push(['blood-night', 0.3, 0]);
      else if (entered('blood-dawn')) sounds.push(['blood-dawn', 0.3, 0]);
      else if (entered('blood-verdict') && party.verdict?.banished) sounds.push(['blood-banish', 0.35, 0]);
      break;
    case 'wayoff':
      if (next.wayOut && !before.wayOut) sounds.push(['wayoff-drop', 0.45, 0]);
      break;
    case 'catchup':
      if (entered('catch-result') && party.result?.caught) sounds.push(['catch-caught', 0.5, 0]);
      break;
    case 'debate':
      if (entered('debate-reveal')) sounds.push(['debate-gavel', 0.45, 0]);
      break;
    case 'sketch':
      if (next.phase === 'sketch-draw' && before.phase === 'sketch-draw' && before.index === next.index && party.correctCount > (before.party?.correctCount ?? 0)) sounds.push(['sketch-ding', 0.4, 0]);
      break;
    case 'bluff':
      if (next.phase === 'party-reveal' && party.liarId !== undefined && before.party?.liarId === undefined) sounds.push(['bluff-unmask', 0.45, 0]);
      break;
    default:
      break;
  }
  return sounds;
}
