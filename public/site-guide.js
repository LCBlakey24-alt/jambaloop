// How to play, in short written steps: for the whole site from the home page, or for the game a room has chosen.
const siteSteps = [
  '<strong>Start on the TV.</strong> Open Jambaloop on the big screen and choose <b>Host a party</b>. A laptop connected to the TV works too.',
  '<strong>Join on a phone.</strong> Scan the TV’s QR code or enter its six-digit room code on the Jambaloop homepage. Add your name and join.',
  '<strong>Pick a game.</strong> The captain can browse the shelf from their phone. Pick a game, check its rules and choose the settings for your group.',
  '<strong>Follow your phone.</strong> It tells you when to answer, vote or take your turn. Watch the TV for reveals. At the end, keep the room open to play again.',
];

/** `game` is `{title, steps}`, drawn from the trusted launcher catalogue; without it, this is the site's own guide. */
export function siteGuideView(game) {
  return `<section class="site-guide" aria-labelledby="dialog-title">
    <header><h2 id="dialog-title">How to play ${game?.title ?? 'Jambaloop'}</h2>
      ${game ? '' : '<p>Host on the big screen. Play along on your phone.</p>'}</header>
    <ol class="site-guide-steps">${(game?.steps ?? siteSteps).map(step => `<li>${step}</li>`).join('')}</ol>
    <div class="site-guide-actions"><button type="button" class="button primary" data-action="close" autofocus>Got it</button></div>
    ${game ? '' : '<footer><button class="text-button" type="button" data-action="practice">Practice quiz answers</button><a href="/support">Help and support</a><button class="text-button" type="button" data-action="report-problem">Report a problem</button><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/licences">Licences</a></footer>'}
  </section>`;
}
