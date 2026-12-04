// Public field notes. The server owns legality and numerical effects.
const signatures = {
  lantern: {
    hero:'Luma Reed', role:'Lantern Scout', label:'Lantern Lunge', kind:'Direct attack',
    character:'Luma scouts the bog after dusk. She knows a safe crossing by the sound of the reeds.',
    action:'Luma swings her lantern low and sends a hooked ribbon of light at a rival.',
    tip:'Aim for a rival whose shield is gone. On the opening lap, the ward limits how much health they can lose during your turn.',
  },
  brass: {
    hero:'Bramble-8', role:'Brass Gardener', label:'Hedge Hammer', kind:'Attack and protect',
    character:'A brass gardener with a seedling for an antenna, Bramble tends the arena between bouts.',
    action:'Bramble plants a mallet with a thump. A hedge sprouts around the strike.',
    tip:'Play this when your shield is empty to grow fresh protection. With shield remaining, you still hit your rival.',
  },
  cloud: {
    hero:'Nimbus Nell', role:'Cloud Shepherd', label:'Cloud Cushion', kind:'Attack and recover',
    character:'Nell leaves her cloud flock grazing above the arena and keeps a stray wisp on her crook.',
    action:'Nell sweeps a gust at a rival, then curls a soft cloud beneath her boots.',
    tip:'Choose this after taking a hit. You can still attack at full health, but the healing has nowhere to go.',
  },
  spore: {
    hero:'Mox Cap', role:'Mushroom Courier', label:'Parcel Pounce', kind:'Attack, draw and chain',
    character:'Mox delivers by mushroom top. The flutter of a parcel tag is usually your first warning.',
    action:'Mox springs off a mushroom, tosses a parcel and reaches back into the satchel.',
    tip:'Use it early in a turn with room in your hand. The draw can set up a follow-up. A Chain on your last play ends there.',
  },
};

const shared = {
  rattle: {
    label:'Relic Rattle', kind:'Direct attack',
    action:'Jade clappers strike a brass bell. The ringing wave rolls across the stone circle.',
    tip:'Choose a rival with little shield to reach their health. A shielded rival takes the hit on their protection first.',
  },
  ward: {
    label:'Pocket Ward', kind:'Protection',
    action:'A leaf unfurls from a satchel, its veins spreading into an emerald shield.',
    tip:'Prepare for a rival’s next attack. Protection lasts until it absorbs a hit. The arena storm goes straight through it.',
  },
  mend: {
    label:'Campfire Snack', kind:'Recovery',
    action:'Butter melts into fennel toast as the skillet warms over the campfire.',
    tip:'Save this for missing health. Eating at full health uses the card without healing you.',
  },
  idea: {
    label:'Bright Idea', kind:'Draw and chain',
    action:'A firefly lifts out of a lantern and lights up the folds of a map.',
    tip:'Try this before your last play to draw a card and keep your turn. You can still finish early after the draw.',
  },
  jab: {
    label:'Quick Jab', kind:'Attack and chain',
    action:'A flick of a reed staff knocks the hanging practice target sideways.',
    tip:'Tap away a little shield before a heavier attack. If you chain another attack, you may choose a different rival.',
  },
};

export function relicMoveDetail(cardType, heroId) {
  const id = cardType === 'signature' ? heroId : cardType;
  const cards = cardType === 'signature' ? signatures : shared;
  if (typeof id !== 'string' || !Object.hasOwn(cards, id)) return;
  return {id, ...cards[id]};
}

function entryFor(id) {
  return relicMoveDetail('signature', id) ?? relicMoveDetail(id);
}

// Markup and art paths below are selected solely from the authored catalogue.
function guidePage(id) {
  const entry = entryFor(id);
  return `<div class="rr-guide-page${entry.hero ? ' rr-hero-page' : ''}"><figure class="rr-guide-plate"><img src="/card-table/relic-moves/${id}.webp" alt="" width="400" height="300"></figure>
    ${entry.hero ? `<div class="rr-guide-cast"><div class="rr-guide-hero"><img src="/card-table/${id}-small.webp" width="48" height="48" alt=""><div><b>${entry.hero}</b><span>${entry.role}</span></div></div>
      <p class="rr-guide-character">${entry.character}</p></div>` : ''}
    <div class="rr-guide-copy">
      <div class="rr-guide-kind">${entry.kind}</div>
      <h3 id="relic-guide-name">${entry.label}</h3>
      <p>${entry.action}</p>
      <p class="rr-guide-tip">${entry.tip}</p>
    </div></div>`;
}

export function relicFieldGuideView(initialId) {
  const id = entryFor(initialId) ? initialId : 'lantern';
  const options = entries => Object.entries(entries).map(([key, entry]) =>
    `<option value="${key}"${id === key ? ' selected' : ''}>${entry.hero ?? entry.label}</option>`).join('');
  return `<section class="relic-field-guide">
    <h2 id="dialog-title">Moonmoss field guide</h2>
    <label class="rr-guide-index">Browse heroes and moves
      <select data-relic-guide-index aria-controls="relic-guide-entry">
        <optgroup label="Heroes and signature moves">${options(signatures)}</optgroup>
        <optgroup label="Shared moves">${options(shared)}</optgroup>
      </select>
    </label>
    <article id="relic-guide-entry" data-relic-guide-entry data-relic-entry-id="${id}" aria-labelledby="relic-guide-name" aria-live="polite" aria-atomic="true">${guidePage(id)}</article>
  </section>`;
}

export function bindRelicFieldGuide(root) {
  const select = root.querySelector('[data-relic-guide-index]');
  const page = root.querySelector('[data-relic-guide-entry]');
  if (!select || !page) return;
  select.onchange = () => {
    if (!entryFor(select.value) || page.dataset.relicEntryId === select.value) return;
    page.dataset.relicEntryId = select.value;
    page.innerHTML = guidePage(select.value);
  };
}
