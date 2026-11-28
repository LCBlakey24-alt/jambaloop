// Called only by the living player's phone. The option order comes from the server.
export function nightCipherView(cipher, escape, night) {
  if (!cipher) return '';
  const outcome = cipher.correct ? 'Solved.'
    : 'The answer was ' + escape(cipher.solution ?? '') + '.';
  const title = cipher.locked ? 'Night cipher · ' + (cipher.correct ? 'solved' : 'answered') : 'Try the night cipher';
  return `<details class="blood-cipher"${cipher.locked ? ' open' : ''}>
    <summary>${title}</summary>
    ${cipher.locked ? `<p class="blood-cipher-outcome" role="status">${outcome} Your side’s bonus is revealed at the end.</p>`
      : `<p class="blood-cipher-note">${cipher.eligible ? 'If half your side’s living players online at nightfall solve it, everyone on your side banks 5 points (15 max).' : 'You rejoined after nightfall. Try this one for practice.'}</p>
        <p>${escape(cipher.prompt)}</p>
        <div class="blood-cipher-options">${cipher.options.map((option, index) => `<button class="button outline" type="button" data-action="blood-cipher" data-night="${night}" data-option="${index}">${escape(option)}</button>`).join('')}</div>`}
  </details>`;
}
