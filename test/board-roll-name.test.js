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
