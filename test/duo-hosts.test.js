import test from 'node:test';
import { outdatedFilms, outdatedTakes, withdrawnFilmCaptions } from '../public/outdated-recordings.js';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { modes } from '../public/game-config.js';
import { duoIntros, hosts, presenters, reactionTakes, skipQuips, spoken, welcomeBack, welcomeScript } from '../public/duo-scripts.js';
import { duoRecordings, duoTake } from '../public/duo-recordings.js';
import { gameGuides, panelGuide } from '../public/guide-scripts.js';
import { filmModeIds, hasFilm } from '../public/film-list.js';
import { awaitingRecording, recordedShowIds, musicFor } from '../public/game-media.js';

// The owner asked for one British presenter instead of the pair (22 December 2026). Introductions move over as they
// are rewritten; Symbol Dash is the first.
const onePresenter = new Set(['quizrace']);

test('every game has a short cast introduction: both regular presenters, or the one presenter once it is rewritten', () => {
  assert.deepEqual(Object.keys(duoIntros).sort(), modes.map(([id]) => id).sort());
  for (const [mode, lines] of Object.entries(duoIntros)) {
    assert.ok(lines.length >= 3 && lines.length <= 6, mode);
    if (onePresenter.has(mode)) assert.deepEqual([...new Set(lines.map(([host]) => host))], ['max'], `${mode}: one presenter`);
    else for (const presenter of presenters) assert.ok(lines.some(([host]) => host === presenter), `${mode}: ${presenter} speaks`);
    for (const [host] of lines) assert.ok(hosts[host], `${mode}: ${host} is a known voice`);
    if (mode === 'bloodmoon') {
      // Hollowmere opens with a handoff, then the Count tells the story in caption-sized lines.
      assert.deepEqual(lines.map(([host]) => host), ['poppy', 'max', 'vesper', 'vesper', 'vesper', 'vesper']);
    } else if (!onePresenter.has(mode)) {
      for (let i = 1; i < lines.length; i++) assert.notEqual(lines[i][0], lines[i - 1][0], `${mode}: hosts alternate`);
    }
    for (const [, text] of lines) assert.ok(spoken(text).length > 0 && spoken(text).length <= 140, `${mode}: short, captionable lines`);
  }
});

test('all published cast introductions keep their recordings and complete line timings', () => {
  for (const game of recordedShowIds) {
    const lines = duoIntros[game];
    assert.equal(duoRecordings[game]?.length, lines.length, game);
    assert.ok(existsSync(new URL('../public' + duoTake(game), import.meta.url)), game);
  }
  // The three card-game introductions were recorded on 1 December 2026. Games awaiting a first recording
  // (game-media.js awaitingRecording) have written, captioned introductions only and must not be listed as recordings.
  assert.deepEqual(Object.keys(duoIntros).filter(game => !duoRecordings[game]).sort(), [...awaitingRecording].sort());
  for (const [game, lines] of Object.entries(duoIntros)) if (!awaitingRecording.has(game)) assert.equal(duoRecordings[game].length, lines.length, game);
});

test('every live Vesper call and the Hollowmere handoff have a finished, captioned master', () => {
  const ledger = JSON.parse(readFileSync(new URL('../public/audio/mastered.json', import.meta.url)));
  const calls = Object.entries(reactionTakes).filter(([key]) => key.startsWith('react-count-'));
  assert.ok(calls.length);
  for (const [key, lines] of calls) assert.deepEqual(lines.map(([speaker]) => speaker), ['vesper'], key);
  for (const key of ['bloodmoon', ...calls.map(([key]) => key)]) {
    const master = ledger['duo/' + key + '.mp3'];
    assert.ok(master && Number.isFinite(master.loudness), key);
    const finalCaption = duoRecordings[key].at(-1)[1];
    assert.ok(finalCaption <= master.seconds + 0.02 && finalCaption >= master.seconds - 0.2, key);
  }
});

test('every recording is committed and has one timing per scripted line', () => {
  const scripts = { ...duoIntros, welcome: welcomeScript, 'welcome-back': welcomeBack,
    ...Object.fromEntries(skipQuips.map((lines, index) => [`skip-${index + 1}`, lines])),
    ...reactionTakes, 'guide-panel': panelGuide,
    ...Object.fromEntries(Object.entries(gameGuides).map(([mode, lines]) => [`guide-${mode}`, lines])) };
  for (const [key, timings] of Object.entries(duoRecordings)) {
    assert.ok(scripts[key], `${key} is a known script`);
    assert.ok(existsSync(new URL('../public' + duoTake(key), import.meta.url)), `${key}.mp3 is committed`);
    // A withdrawn guide whose script has since been rewritten is checked against the words it was recorded from.
    const recorded = outdatedTakes.has(key) && withdrawnFilmCaptions[key.replace(/^guide-/, '')]?.words || scripts[key];
    assert.equal(timings.length, key.startsWith('guide-') ? recorded.length : scripts[key].length, `${key}: one timing per line`);
    timings.forEach(([start, end], index) => {
      assert.ok(end > start, `${key} line ${index + 1} has length`);
      if (index) assert.ok(start >= timings[index - 1][0], `${key} lines are in order`);
    });
  }
});

test('mood tags guide the voice but never reach the caption', () => {
  assert.equal(spoken('[excited] Ladies and gentlemen... it\'s [laughs] Knockout!'), 'Ladies and gentlemen... it\'s Knockout!');
  for (const lines of [...Object.values(duoIntros), welcomeScript, welcomeBack, ...skipQuips])
    for (const [, text] of lines) assert.doesNotMatch(spoken(text), /[\[\]]/);
});

test('subtitles show the exact line, and nothing is generated at runtime', () => {
  const narrator = readFileSync(new URL('../public/narrator.js', import.meta.url), 'utf8');
  assert.match(narrator, /showCaption\(host, text, \{ device: true, heard:/);
  assert.doesNotMatch(narrator, /elevenlabs\.io|xi-api-key/i, 'no API calls from the browser');
});

test('the Jambaloop welcome: both hosts, alternating, each line paired with a TV scene', async () => {
  const show = readFileSync(new URL('../public/welcome-show.js', import.meta.url), 'utf8');
  for (let i = 0; i < welcomeScript.length; i++) {
    const [host, text, scene] = welcomeScript[i];
    assert.ok(hosts[host] && spoken(text).length <= 140, `line ${i + 1}`);
    if (i) assert.notEqual(host, welcomeScript[i - 1][0], `line ${i + 1} alternates`);
    assert.match(show, new RegExp(`\\b${scene}: `), `scene ${scene} is drawn`);
  }
  assert.ok(/phone/i.test(welcomeScript.map(([, text]) => text).join(' ')), 'explains phones as controllers');
  assert.ok(/captain/i.test(welcomeScript.map(([, text]) => text).join(' ')), 'explains the captain');
});

test('published game themes remain available and Bank selects the house music before any request', () => {
  for (const id of recordedShowIds) {
    assert.equal(musicFor(id), 'game-' + id, `${id} retains its own theme`);
    assert.ok(existsSync(new URL(`../public/audio/music/game-${id}.mp3`, import.meta.url)), `${id} has a theme`);
  }
  for (const [id] of modes) assert.ok(existsSync(new URL(`../public/audio/music/${musicFor(id)}.mp3`, import.meta.url)), `${id} selects a real track`);
  for (const id of ['bank', 'relicriot', 'colourcircuit']) assert.equal(musicFor(id), 'game-' + id, `${id} has its own theme`);
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /playMusic\(musicFor\(s\.picker\?\.mode \?\? s\.mode\), \{ fallback: 'lobby' \}\)/, 'the carousel resolves published media before playback');
  assert.match(app, /playMusic\(musicFor\(s\.mode\), \{ quiet: true, fallback: 'lobby' \}\)/, 'the resolved theme carries on quietly during play');
});

test('every game has a detailed how-to-play guide, each line paired with a drawn scene', () => {
  const show = readFileSync(new URL('../public/guide-show.js', import.meta.url), 'utf8');
  assert.deepEqual(Object.keys(gameGuides).sort(), modes.map(([id]) => id).sort());
  for (const [mode, lines] of Object.entries(gameGuides)) {
    assert.ok(lines.length >= 7 && lines.length <= 10, `${mode}: detailed but not endless`);
    assert.ok(presenters.includes(lines[0][0]), `${mode}: a regular host opens`);
    assert.equal(lines[0][2], 'title', `${mode}: opens on the title card`);
    assert.equal(lines.at(-1)[2], 'go', `${mode}: ends on the send-off`);
    assert.ok(/phone/i.test(lines.map(([, text]) => text).join(' ')), `${mode}: says what to do on the phone`);
    const guests = new Set(lines.map(([host]) => host).filter(host => !presenters.includes(host)));
    if (guests.size) assert.ok(lines.some(([host, , scene]) => presenters.includes(host) && scene === 'handover'), `${mode}: the regular hosts hand over to the guest`);
    for (const [host, text, scene] of lines) {
      assert.ok(hosts[host], `${mode}: ${host} is a known voice`);
      assert.ok(spoken(text).length > 0 && spoken(text).length <= 150, `${mode}: captionable line`);
      assert.doesNotMatch(spoken(text), /[\[\]—]/, `${mode}: clean caption`);
      assert.match(show, new RegExp(`\\n  ${scene}: `), `${mode}: scene ${scene} is drawn`);
    }
  }
});

test('guides describe the selected Rare Find scoring and Classic Quiz tied results', () => {
  const panelText = panelGuide.map(([, text]) => text).join(' ');
  const roomText = gameGuides.rare.map(([, text]) => text).join(' ');
  const classicText = gameGuides.classic.map(([, text]) => text).join(' ');
  assert.match(panelText, /research panel/i);
  assert.match(panelText, /lose five points/i);
  assert.equal(panelGuide.find(([, , scene]) => scene === 'gem')[3], 'SHARED −5');
  assert.match(roomText, /hundred each/i);
  assert.match(classicText, /shared victory/i);
  assert.match(classicText, /if speed bonuses are switched on/i);
  const boardIntro = duoIntros.board.map(([, text]) => text).join(' ');
  assert.match(boardIntro, /roll the die and move your piece/i);
  assert.match(boardIntro, /everyone answers/i);
  assert.doesNotMatch(boardIntro, /question to keep moving/i);
});

test('the Showdown film and its short intro teach the same round point and tie rule', () => {
  const roundRule = gameGuides.showdown.find(([, line]) => line.includes('one team point'))?.[1];
  assert.equal(roundRule, 'The best average earns one team point each round. A tie earns none.');
  assert.ok(duoIntros.showdown.some(([host, line]) => host === 'poppy' && spoken(line) === roundRule));
});

test('the films and reduced-motion guides share the same spoken rules and caption clock', () => {
  const films = JSON.parse(readFileSync(new URL('../scripts/show-films/audio-source.json', import.meta.url)));
  // Fork has a separate, fully narrated character film with its own timed cues.
  // A film whose words are no longer true (public/outdated-recordings.js) is not offered.
  assert.deepEqual(Object.keys(films).filter(hasFilm).sort(), filmModeIds.filter(id => !['tracks','marble'].includes(id) && !outdatedFilms.has(id)).sort());
  // Compare released films against the current recordings and scripts.
  for (const [mode, film] of Object.entries(films).filter(([mode]) => hasFilm(mode))) {
    const key = 'guide-' + mode;
    assert.equal(film.stem, 'public' + duoTake(key));
    const lines = gameGuides[mode];
    assert.equal(lines.length, film.cues.length, mode + ' keeps the same stage count');
    for (const [i, cue] of film.cues.entries()) {
      const [host, text] = lines[i];
      assert.equal(spoken(text), cue.text, mode + ' keeps its recorded words');
      assert.equal(hosts[host].name, cue.speaker, mode + ' shows the recorded speaker');
      assert.deepEqual(duoRecordings[key][i], [cue.start, cue.end]);
    }
  }
  assert.equal(duoRecordings['guide-panel'].length, panelGuide.length);
  assert.ok(existsSync(new URL('../public' + duoTake('guide-panel'), import.meta.url)));
});

test('the Hot Potato film captions match the complete recorded guide word for word', () => {
  const subtitles = readFileSync(new URL('../public/videos/potato.vtt', import.meta.url), 'utf8');
  const clips = [...subtitles.matchAll(/<v ([^>]+)>([\s\S]*?)<\/v>/g)];
  const passages = [];
  for (const [, speaker, words] of clips) {
    const text = words.replace(/\s+/g, ' ').replace(new RegExp('^' + speaker + ': '), '');
    if (passages.at(-1)?.[0] === speaker) passages.at(-1)[1] += ' ' + text;
    else passages.push([speaker, text]);
  }
  assert.deepEqual(passages, gameGuides.potato.map(([host, text]) => [hosts[host].name, spoken(text)]));
});

test('new card films and the revised More or Less film caption each recorded line in full', () => {
  function seconds(timestamp) {
    return timestamp.split(':').reduce((total, field) => total * 60 + Number(field), 0);
  }
  for (const mode of ['bank', 'relicriot', 'colourcircuit', 'moreless']) {
    const vtt = readFileSync(new URL('../public/videos/' + mode + '.vtt', import.meta.url), 'utf8').trim();
    const [header, ...blocks] = vtt.split(/\n\s*\n/);
    assert.equal(header, 'WEBVTT');
    const pages = blocks.map(block => {
      const [range, ...rows] = block.split('\n');
      const [start, end] = range.split(' --> ').map(seconds);
      const match = /^<v ([^>]+)>(.+)<\/v>$/.exec(rows.join(' '));
      assert.ok(match && end - start >= 1, mode + ' readable spoken caption at ' + start);
      assert.ok(rows.length <= 2, mode + ' captions fit in two lines');
      const speaker = match[1];
      const text = match[2].replaceAll('&lt;', '<').replaceAll('&amp;', '&');
      return {start, end, speaker, text:text.startsWith(speaker + ': ') ? text.slice(speaker.length + 2) : text};
    });
    // A withdrawn film still captions exactly what its own (earlier) soundtrack says, on that soundtrack's clock.
    const withdrawn = withdrawnFilmCaptions[mode];
    const timings = withdrawn?.timings ?? duoRecordings['guide-' + mode];
    let index = 0;
    for (const [line, [host, script]] of (withdrawn?.words ?? gameGuides[mode]).entries()) {
      const [start, end] = timings[line];
      let cursor = start;
      const words = [];
      while (pages[index] && pages[index].start < end - .001) {
        const page = pages[index++];
        assert.ok(Math.abs(page.start - cursor) < .001, mode + ' caption clock ' + cursor);
        assert.equal(page.speaker, hosts[host].name);
        words.push(page.text);
        cursor = page.end;
      }
      assert.ok(Math.abs(cursor - end) < .001, mode + ' end of spoken line ' + line);
      assert.equal(words.join(' '), spoken(script), mode + ' line ' + line);
    }
    assert.equal(index, pages.length, mode + ' has no extra captions');
  }
});

test('the new illustrated guides distinguish the actual controls and alternative formats', () => {
  const bowling = gameGuides.strike;
  assert.match(bowling.find(line => line[2] === 'laneAim')[1], /Stop arrow/);
  assert.match(bowling.find(line => line[2] === 'lanePower')[1], /Stop power/);
  assert.match(bowling.map(line => line[1]).join(' '), /Classic.*Pin Storm.*Last Pin Standing.*Final Pin/);
  assert.match(gameGuides.slamdeck.find(line => line[2] === 'ringTurn')[1], /Choose a rival.*Clothesline, Dropkick or Top-rope/);
  assert.match(gameGuides.slamdeck.find(line => line[2] === 'ringTeams')[1], /Tag Team.*Battle Royal.*Tournament/);
});
