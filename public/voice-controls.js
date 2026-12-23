// The buttons and notes that offer a voice. voices.js loads this only while the voices are on.
import { narration, narratorAsset } from './narration-scripts.js';
import { duoIntros, hosts, spoken, castNames } from './duo-intros.js';
import { playableTake } from './outdated-recordings.js';

export const carouselVoiceButton = on => `<button type="button" class="button outline carousel-voice" data-action="carousel-voice" aria-pressed="${on}">
        <span aria-hidden="true">${on ? '🔊' : '🔈'}</span> Voice guide ${on ? 'on' : 'off'}</button>`;

/** Who speaks a game's introduction, for the line under the shelf. */
export const carouselVoiceNote = id => (playableTake(id) ? 'Hosted by ' + castNames(duoIntros[id]) : narratorAsset(id) ? 'Recorded announcer' : 'Read aloud by this device') + ' · ';

/** The Listen panel in a game's full details. */
export const previewVoice = (key, name) => `<div class="preview-voice">
        <div class="narrator-controls">
          <button type="button" class="narrator-toggle" data-action="narrator-toggle" data-mode="${key}"
              aria-pressed="false" aria-label="Listen to ${name} introduction">
            <span data-narrator-symbol aria-hidden="true">▶</span><span data-narrator-label>Listen to intro</span>
          </button>
          <span class="narrator-mode" data-narrator-status role="status">${playableTake(key)?'Recorded: '+castNames(duoIntros[key]):narratorAsset(key)?'Recorded announcer':'Device read-aloud'}</span>
        </div>
        <details class="narrator-script">
          <summary>Read spoken introduction</summary>
          ${playableTake(key) ? duoIntros[key].map(([host,text])=>`<p><b>${hosts[host].name}:</b> ${spoken(text)}</p>`).join('') : `<p>${narration[key]}</p>`}
          ${narratorAsset(key) || playableTake(key) ? '<a class="narrator-credit" href="https://elevenlabs.io" target="_blank" rel="noopener noreferrer">Voice generated with ElevenLabs</a>' : ''}
        </details>
      </div>`;
