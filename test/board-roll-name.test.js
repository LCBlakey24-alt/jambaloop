import test from 'node:test';
import assert from 'node:assert/strict';
import { teamAssignments } from '../public/team-play.js';
import { boardView, rollRecap } from '../public/game-views.js';

test('an individual Board Race nickname stays text in every dice-roll recap', () => {
  // Nicknames are valid display text, not HTML: an individual pawn carries its
  // owner's nickname, and the same recap is rendered on the TV and phones.
  for (const [name, encoded] of [
    ['<i data-audit>x</i>', '&lt;i data-audit&gt;x&lt;/i&gt;'],
    ['Sam & "Jo" <3', 'Sam &amp; &quot;Jo&quot; &lt;3'],
  ]) {
    const { groups } = teamAssignments([['player-key', { id: 'player-id', name }]], 'board', 'individual');
    assert.equal(groups[0].name, name, 'the name is retained unchanged in game data');
    const state = {
      mode: 'board', teams: groups, activeTeam: 0, boardLength: 32,
      motion: { die: 2, category: 'general', to: 2, difficulty: 2, points: 2 },
    };
    for (const html of [rollRecap(state), rollRecap(state, true), boardView(state)]) {
      assert.ok(html.includes(`Team ${encoded} rolled 2`), 'the dice recap displays the complete escaped nickname');
      assert.ok(!html.includes(name), 'a nickname must not create markup in either recap');
    }
  }
});

test('playing as individuals the roll names the person, not a team', () => {
  const { groups } = teamAssignments([['player-key', { id: 'player-id', name: 'Persephone Wyndham-Hayes' }]], 'board', 'individual');
  const motion = { die: 2, category: 'general', to: 2, difficulty: 2, points: 2 };
  const alone = rollRecap({ mode: 'board', playStyle: 'individual', teams: groups, activeTeam: 0, boardLength: 24, motion }, true);
  assert.ok(alone.includes('<strong>Persephone Wyndham-Hayes rolled 2'), 'no "Team" before one player\u2019s name');
  const team = rollRecap({ mode: 'board', playStyle: 'teams', teams: [{ ...groups[0], name: 'Ruby' }], activeTeam: 0, boardLength: 24, motion }, true);
  assert.ok(team.includes('<strong>Team Ruby rolled 2'));
});

test('the flat board marks its nine-letter names, which the TV draws narrower where squares are small', () => {
  const { groups } = teamAssignments([['player-key', { id: 'player-id', name: 'Ada' }]], 'board', 'individual');
  const html = boardView({ mode: 'board', teams: groups, activeTeam: 0, boardLength: 32, includeChristmas: true });
  assert.match(html, /<small data-long>Geography<\/small>/);
  assert.match(html, /<small data-long>Christmas<\/small>/);
  assert.match(html, /<small>Showbiz<\/small>/, 'a name that fits is left alone');
});
