// Bloodmoon: a glance at a neighbour's phone must not give their role away (CLAUDE.md: keep private
// roles out of other players' views). From PR #145, adapted on 28 November 2026 to the newer private-brief
// night (PR #153): its wording, the Night Cipher and the way an open brief survives a redraw. Each test plays real rounds through the engine, draws every
// living player's phone, and compares everything outside the role card the player taps to peek.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { ABSTAIN, advanceBloodmoon, publicBloodmoon, startBloodmoon, submitBloodmoon } from '../bloodmoon.js';
import { bloodmoonView } from '../public/bloodmoon-view.js';
import { partyView } from '../public/party-views.js';
import { gameViews } from '../public/view-loader.js';
// Each game's view arrives on demand in the browser (public/view-loader.js); these checks draw them all.
await gameViews.loadAll();

const escape = value => String(value).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

function table(size) {
  const room = { mode: 'bloodmoon', game: 1, phase: 'lobby', players: new Map(), lastSeen: new Map(), liveConnections: new Map(), waiting: new Map(), host: 'host', pausedAt: 0, ends: 0 };
  // Every name starts with the same letter, so avatars (an initial) match too.
  for (let i = 0; i < size; i++) {
    room.players.set('k' + i, { id: 'p' + i, name: 'Player ' + i, score: 0 });
    room.lastSeen.set('k' + i, Date.now());
  }
  startBloodmoon(room, () => {});
  const party = room.party;
  const withRole = role => [...party.roles].filter(([, r]) => r === role).map(([key]) => key);
  const act = (key, data) => submitBloodmoon(room, key, { game: 1, night: party.night, ...data }, () => {});
  const id = key => room.players.get(key).id;
  const stop = () => clearTimeout(room.deadline);
  return { room, party, withRole, act, id, stop };
}

/** One player's phone, exactly as the app draws it (a plain player, not the captain). */
const phone = (room, key) => bloodmoonView({ phase: room.phase, ends: room.ends, party: publicBloodmoon(room, key), player: { id: room.players.get(key).id } },
  { host: false, canControl: false, escape, icons: () => '' });

/** Each role card in the HTML, with any <details> nested inside it (a vampire's "Change my choice"). */
function cards(html) {
  const found = [];
  for (let start = html.indexOf('<details class="blood-role-card"'); start >= 0; start = html.indexOf('<details class="blood-role-card"', start + 1)) {
    const tags = /<details[\s>]|<\/details>/g;
    tags.lastIndex = start;
    let depth = 0, match;
    while ((match = tags.exec(html))) {
      depth += match[0] === '</details>' ? -1 : 1;
      if (!depth) { found.push(html.slice(start, tags.lastIndex)); break; }
    }
  }
  return found;
}
/** The role card, which only its owner opens. */
const card = html => cards(html)[0] ?? '';
const withoutCards = (html, replacement = '') => cards(html).reduce((rest, each) => rest.replace(each, replacement), html);
/**
 * What a neighbour sees at a glance: everything but the inside of the closed role card, with names
 * and ids made alike, and the list of players compared as a set (each phone marks its own seat "You").
 */
function glance(html) {
  const summary = card(html).match(/<summary>[\s\S]*?<\/summary>/)?.[0] ?? '';
  return withoutCards(html, `<ROLE-CARD ${summary}>`)
    // data-night-choice is an attribute on this player's own phone (it keeps their brief open), not shown.
    .replace(/Player \d+/g, 'NAME').replace(/data-(id|night-choice)="p\d+"/g, 'data-$1="ID"')
    // Each living player gets their own Night Cipher, dealt from a shuffled deck whatever their role, so its
    // puzzle and options differ between phones without saying anything about the role.
    .replace(/(<details class="blood-cipher"[^>]*>[\s\S]*?<\/summary>)[\s\S]*?(<\/details>)/g, '$1 CIPHER $2')
    .replace(/(<ul class="blood-seats[^"]*">)([\s\S]*?)(<\/ul>)/, (all, open, items, close) =>
      open + (items.match(/<li[\s\S]*?<\/li>/g) ?? []).sort().join('') + close)
    .replace(/\s+/g, ' ');
}

/** Every living player's phone looks the same at a glance, and each has one closed role card. */
function assertAlike(room, party, label) {
  const keys = [...party.roles.keys()].filter(key => party.alive.has(key));
  const views = keys.map(key => ({ key, role: party.roles.get(key), html: phone(room, key) }));
  for (const view of views) {
    assert.equal(cards(view.html).length, 1, `${label}: ${view.role} has one role card`);
    assert.doesNotMatch(card(view.html), /<details[^>]*\sopen[\s>]/, `${label}: ${view.role}'s role card starts closed`);
  }
  const first = views[0];
  for (const view of views.slice(1)) assert.equal(glance(view.html), glance(first.html), `${label}: the ${view.role} phone looks like the ${first.role} phone at a glance`);
  return views;
}

// Copy that would name a role, or a role's private action or result, if it were on the open screen.
const privateCopy = /Who will you (bite|check|guard)|Who do you suspect|Fellow vampire|fellow vampire|partner|Guarded last night|guarded|Your vision|wants to bite|hunch|is a VAMPIRE|not a vampire|Guard yourself|Bite /;
const outside = html => withoutCards(html);

test('the deal: every role\'s phone looks alike, and the role stays in a closed card', () => {
  const { room, party, withRole, act, stop } = table(8);
  assert.equal(room.phase, 'blood-roles');
  assertAlike(room, party, 'deal');
  for (const key of party.roles.keys()) assert.doesNotMatch(outside(phone(room, key)), /Vampire|Oracle|Warden|Villager/, 'no role name outside the card');
  assert.match(card(phone(room, withRole('vampire')[0])), /<h2>Vampire<\/h2>[\s\S]*Fellow vampire <strong>/, 'the vampire\'s card holds the role and partner');
  // Ready looks the same for everyone too.
  for (const key of party.roles.keys()) if (key !== [...party.roles.keys()].at(-1)) act(key, { action: 'ready' });
  const readyKeys = [...party.ready];
  const readyGlances = readyKeys.map(key => glance(phone(room, key)));
  assert.ok(readyGlances.every(view => view === readyGlances[0]), 'every ready phone looks alike');
  stop();
});

test('night: same heading, line, list, button count and message for a vampire, the Oracle, the Warden and a villager', () => {
  const { room, party, withRole, act, id, stop } = table(8);
  advanceBloodmoon(room, () => {});
  assert.equal(room.phase, 'blood-night');
  const views = assertAlike(room, party, 'night, before anyone taps');
  const living = party.alive.size;
  for (const view of views) {
    assert.equal((view.html.match(/class="blood-seat" data-action="blood-pick"/g) ?? []).length, living - 1, `${view.role}: a button for every other player`);
    assert.doesNotMatch(outside(view.html), privateCopy, `${view.role}: nothing private outside the card`);
    assert.doesNotMatch(view.html, /data-chosen/, `${view.role}: nobody highlighted`);
  }
  // Each role's own instructions are in its card.
  const cardOf = role => card(phone(room, withRole(role)[0]));
  assert.match(cardOf('vampire'), /Agree on one person to bite/);
  assert.match(cardOf('oracle'), /Choose someone to investigate/);
  assert.match(cardOf('warden'), /Choose someone to guard[\s\S]*data-action="blood-pick"[^>]*>Guard yourself/);
  assert.match(cardOf('villager'), /Choose who you suspect/);

  // One vampire picks; the other sees it, but only inside the card.
  const [v1, v2] = withRole('vampire');
  const [oracle] = withRole('oracle');
  const [warden] = withRole('warden');
  const villagers = withRole('villager');
  act(v1, { action: 'night', id: id(villagers[0]) });
  assert.match(card(phone(room, v2)), /Fellow vampire <strong>Player \d+<\/strong> chose Player \d+/);
  const waiting = [v2, oracle, warden, ...villagers].map(key => glance(phone(room, key)));
  assert.ok(waiting.every(view => view === waiting[0]), 'a vampire who can see a partner\'s pick looks like everyone else who has not tapped');

  // Everyone taps (the vampires disagree, so the night stays open and they can still change their minds).
  act(v2, { action: 'night', id: id(villagers[1]) });
  act(oracle, { action: 'night', id: id(v1) });
  act(warden, { action: 'night', id: id(villagers[0]) });
  for (const key of villagers) act(key, { action: 'night', id: id(v1) });
  assert.equal(room.phase, 'blood-night');
  const done = assertAlike(room, party, 'night, after everyone taps');
  for (const view of done) {
    assert.match(view.html, /Choice received\. Look up at dawn\./);
    assert.doesNotMatch(outside(view.html), /data-action="blood-pick"|data-chosen/, `${view.role}: the list is locked and shows no pick`);
    assert.doesNotMatch(outside(view.html), privateCopy, `${view.role}: nothing private outside the card`);
  }
  // A vampire changes their mind from inside the card.
  assert.match(card(phone(room, v1)), /Change my choice[\s\S]*data-action="blood-pick" data-id="p\d+"/);
  assert.doesNotMatch(card(phone(room, v1)).match(/<details class="blood-change-choice">[\s\S]*$/)?.[0] ?? '', new RegExp(`data-action="blood-pick" data-id="${id(v2)}"`), 'the private change grid leaves out the partner');
  for (const key of [oracle, warden, villagers[0]]) assert.match(card(phone(room, key)), /You chose <strong>Player/);
  stop();
});

test('night two: the Warden\'s barred player looks like any other seat; the reason is in the card', () => {
  const { room, party, withRole, act, id, stop } = table(6);
  advanceBloodmoon(room, () => {});
  const [vampire] = withRole('vampire');
  const [warden] = withRole('warden');
  const villagers = withRole('villager');
  act(warden, { action: 'night', id: id(villagers[0]) });
  act(vampire, { action: 'night', id: id(villagers[0]) });
  advanceBloodmoon(room, () => {}); // dawn: the Warden saved them
  advanceBloodmoon(room, () => {}); // day
  advanceBloodmoon(room, () => {}); // vote
  advanceBloodmoon(room, () => {}); // verdict: nobody voted
  advanceBloodmoon(room, () => {}); // night two
  assert.equal(room.phase, 'blood-night');
  assert.equal(party.night, 2);
  const views = assertAlike(room, party, 'night two');
  const view = views.find(entry => entry.role === 'warden');
  assert.match(view.html, new RegExp(`<button type="button" class="blood-seat" data-action="blood-pick" data-id="${id(villagers[0])}"`), 'last night\'s guard is a normal button');
  assert.match(card(view.html), /You guarded Player \d+ last night\. Pick someone else tonight/);
  // A mis-tap is refused in words that fit every role.
  assert.deepEqual(act(warden, { action: 'night', id: id(villagers[0]) }), [400, 'Choose someone else.']);
  stop();
});

test('a vampire tapping a fellow vampire is told the same thing anyone is', () => {
  const { room, withRole, act, id, stop } = table(8);
  advanceBloodmoon(room, () => {});
  const [v1, v2] = withRole('vampire');
  assert.deepEqual(act(v1, { action: 'night', id: id(v2) }), [400, 'Choose someone else.']);
  assert.deepEqual(act(v1, { action: 'night', id: id(v1) }), [400, 'Choose someone else.']);
  stop();
});

test('dawn, day and vote: the Oracle\'s vision and the vampires\' partners stay inside the card', () => {
  const { room, party, withRole, act, id, stop } = table(8);
  advanceBloodmoon(room, () => {});
  const [v1, v2] = withRole('vampire');
  const [oracle] = withRole('oracle');
  const [warden] = withRole('warden');
  const villagers = withRole('villager');
  act(v1, { action: 'night', id: id(villagers[0]) });
  act(v2, { action: 'night', id: id(villagers[0]) });
  act(oracle, { action: 'night', id: id(v1) });
  act(warden, { action: 'night', id: id(villagers[1]) });
  for (const key of villagers) act(key, { action: 'night', id: id(v1) });
  assert.equal(room.phase, 'blood-dawn');

  for (const [label, step] of [['dawn'], ['day', true], ['vote', true]]) {
    if (step) advanceBloodmoon(room, () => {});
    assert.equal(room.phase, 'blood-' + label);
    const views = assertAlike(room, party, label);
    for (const view of views) assert.doesNotMatch(outside(view.html), privateCopy, `${label}: nothing private outside ${view.role}'s card`);
    assert.match(card(phone(room, oracle)), /Night 1 · <strong>Player \d+<\/strong> is a vampire/, `${label}: the Oracle can still peek at the finding`);
    assert.match(card(phone(room, v1)), /Fellow vampire <strong>Player/, `${label}: a vampire can still peek at their partner`);
  }
  // Every living player votes, and every locked ballot looks the same whoever cast it.
  const voters = [...party.roles.keys()].filter(key => party.alive.has(key));
  for (const key of voters.slice(0, -1)) act(key, { action: 'vote', id: key === villagers[2] ? id(v1) : id(villagers[2]) });
  const locked = voters.slice(0, -1).map(key => glance(phone(room, key)));
  assert.ok(locked.every(view => view === locked[0]), 'a locked vote looks the same on every role\'s phone');
  act(voters.at(-1), { action: 'vote', id: ABSTAIN });
  assert.equal(room.phase, 'blood-verdict');
  assertVerdict(room, party);
  stop();
});

function assertVerdict(room, party) {
  const views = [...party.roles.keys()].filter(key => party.alive.has(key)).map(key => glance(phone(room, key)));
  assert.ok(views.every(view => view === views[0]), 'the verdict looks the same on every phone');
}

test('the role card is only for phones, and keeps its place while a phase lasts', () => {
  const { room, stop } = table(6);
  const tv = bloodmoonView({ phase: room.phase, ends: room.ends, party: publicBloodmoon(room, 'host'), player: undefined }, { host: true, canControl: true, escape, icons: () => '' });
  assert.doesNotMatch(tv, /blood-role-card|blood-tonight/, 'no role card on the TV');
  const app = read('public/app.js');
  // A brief the player has opened stays open while others' taps redraw the screen (and a new phase starts closed).
  assert.match(app, /for \(const selector of \['details\.blood-role-card', 'details\.blood-change-choice', 'details\.blood-cipher'\]\)/, 'a peeked brief keeps its place within a phase');
  const css = read('public/bloodmoon.css');
  assert.match(css, /\.blood-role-card:not\(\[open\]\) \.blood-peek-close,\s*\.blood-role-card\[open\] \.blood-peek-open \{ display: none; \}/);
  stop();
});

test('Bloodmoon keeps one clock and authorized controls in its header, including the Off setting', () => {
  const { room, stop } = table(6);
  const pauseButton = '<button data-action="clock">Pause timer</button>';
  try {
    for (const [phase, timed] of [['roles', true], ['night', true], ['dawn', false], ['day', true], ['vote', true], ['verdict', false]]) {
      assert.equal(room.phase, 'blood-' + phase);
      const state = { mode: 'bloodmoon', phase: room.phase, ends: room.ends, party: publicBloodmoon(room, 'host') };
      const options = { host: true, canControl: true, escape, icons: () => '', pauseButton };
      const html = partyView(state, options);
      const head = html.match(/<header class="blood-head">[\s\S]*?<\/header>/)?.[0] ?? '';
      assert.equal((html.match(/id="timer"/g) ?? []).length, Number(timed), phase + ': one clock only in live timed phases');
      assert.equal((head.match(/data-action="clock"/g) ?? []).length, Number(timed), phase + ': authorized control shares its header');
      assert.doesNotMatch(partyView(state, { ...options, pauseButton: '' }), /data-action="clock"/, phase + ': no synthesized permission');
      const off = partyView({ ...state, ends: 0 }, options);
      assert.doesNotMatch(off, /id="timer"|data-action="clock"/, phase + ': Off never has a countdown or Pause');
      assert.equal(off.includes('<strong>No timer</strong>'), timed, phase + ': Off status belongs only to configurable phases');
      advanceBloodmoon(room, () => {});
    }
  } finally { stop(); }
});
