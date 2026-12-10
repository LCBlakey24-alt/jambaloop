// The Moonmoss field guide: Relic Riot's character reference, opened from the phone (pick screen and your own
// header during play) and the TV's pick screen. It covers all twelve characters of the current rules
// (original-2026-12-05) and the seven shared cards. PR #209's guide covered only the four original heroes and
// the old "Chain" terms. This version keeps the painted portraits already on main and the four existing
// signature illustrations; characters without a signature illustration show their painted portrait instead.
//
// The facts below (names, titles, sides, play styles, deck mixes and every card's exact text and copies) are copied
// from relic-riot-game.js, and test/relic-field-guide.test.js fails if they ever drift from it. The server still owns
// every rule and number in play; nothing here is sent back to it. Each picture line describes the illustration only.

export const SHARED_CARDS = Object.freeze({
  rattle:{label:'Relic Rattle', text:'Hit a rival for 3.', art:'Jade clappers strike a brass bell. The ringing wave rolls across the stone circle.'},
  jab:{label:'Quick Jab', text:'Hit a rival for 1. Go again.', art:'A flick of a reed staff knocks the hanging practice target sideways.'},
  ward:{label:'Pocket Ward', text:'Gain 2 shield.', art:'A leaf unfurls from a satchel, its veins spreading into an emerald shield.'},
  mend:{label:'Campfire Snack', text:'Heal 2.', art:'Butter melts into fennel toast as the skillet warms over the campfire.'},
  idea:{label:'Bright Idea', text:'Draw 1 card. Go again.', art:'A firefly lifts out of a lantern and lights up the folds of a map.'},
  bash:{label:'Shield Bash', text:'Hit a rival for 2. Gain 1 shield.'},
  swipe:{label:'Cheeky Swipe', text:'Hit a rival for 2. Heal 1.'},
});
/** The shared cards with a Moonmoss print (public/card-table/relic-moves/<key>.webp). */
const sharedPrints = new Set(['rattle', 'jab', 'ward', 'mend', 'idea']);
const signaturePrints = new Set(['lantern', 'brass', 'cloud', 'spore']);

const character = (id, side, name, title, style, description, reason, limit, mix, cards, signature, art) =>
  Object.freeze({id, side, name, title, style, description, reason, limit, mix:Object.freeze(mix),
    cards:Object.freeze(cards.map(([key, label, copies, text]) => Object.freeze({key, label, copies, text}))), signature, art});

export const GUIDE_CHARACTERS = Object.freeze([
  character('lantern', 'heroes', 'Luma Reed', 'Lantern Scout', 'Direct attacks',
    'A fearless bog explorer whose lantern packs a bright little punch.',
    'The clearest attacker: point at a rival and hit hard.', 'Her own cards add no healing, shield or extra cards.',
    {rattle:7, jab:4, ward:3, mend:2, idea:2}, [
      ['lunge', 'Lantern Lunge', 3, 'Hit a rival for 4.'],
      ['flash', 'Blinding Flash', 2, 'Hit the nearest rival on each side of you for 2.'],
      ['marsh', 'Marsh Light', 1, 'Hit a rival for 3. Shield cannot stop it.']], 'lunge',
    'Luma swings her lantern low and sends a hooked ribbon of light at a rival.'),
  character('brass', 'heroes', 'Bramble-8', 'Brass Gardener', 'Attack and protect',
    'A cheerful garden automaton who grows protection while causing a little chaos.',
    'A steady fighter who rebuilds a little protection while attacking.', 'Shield never stops the storm, so hiding cannot win.',
    {rattle:8, jab:3, mend:3, idea:3, swipe:1}, [
      ['hammer', 'Hedge Hammer', 3, 'Hit a rival for 3. If you have no shield, gain 1.'],
      ['trellis', 'Iron Trellis', 1, 'Block the next hit on you completely.'],
      ['greenhouse', 'Greenhouse', 2, 'You and every teammate gain 2 shield.']], 'hammer',
    'Bramble plants a mallet with a thump. A hedge sprouts around the strike.'),
  character('cloud', 'heroes', 'Nimbus Nell', 'Cloud Shepherd', 'Attack and recover',
    'A skyward wanderer who finds a soft landing in the middle of every scuffle.',
    'Attacks while repairing a little of the damage already taken.', 'Healing is wasted at full health and cannot bring anyone back.',
    {rattle:5, jab:6, ward:2, mend:1, idea:4}, [
      ['cushion', 'Cloud Cushion', 3, 'Hit a rival for 3 and heal 1.'],
      ['lining', 'Silver Lining', 2, 'Heal yourself or a teammate 3.'],
      ['rain', 'Gentle Rain', 1, 'You and every teammate heal 2. Go again.']], 'cushion',
    'Nell sweeps a gust at a rival, then curls a soft cloud beneath her boots.'),
  character('spore', 'heroes', 'Mox Cap', 'Mushroom Courier', 'Cards and combinations',
    'A speedy forest courier with one more surprise tucked inside every parcel.',
    'More cards in hand means a better second and third play.', 'Seven cards in hand and three plays a turn are the limit.',
    {rattle:7, jab:3, ward:5, mend:2, swipe:1}, [
      ['pounce', 'Parcel Pounce', 3, 'Hit a rival for 1, draw 2 cards, go again.'],
      ['sender', 'Return to Sender', 2, 'Take the top card of your discard pile back. Go again.'],
      ['delivery', 'Special Delivery', 1, 'Draw 3 cards.']], 'pounce',
    'Mox springs off a mushroom, tosses a parcel and reaches back into the satchel.'),
  character('wizard', 'heroes', 'Pip Thimble', 'Sock Wizard', 'Tricks and theft',
    'A very small wizard whose spells mostly do what they were told.',
    'Borrows a rival’s shield and keeps the cards coming.', 'His hits are small, and the Brolly is weak against a rival with no shield.',
    {rattle:9, jab:2, ward:2, mend:2, idea:1, bash:2}, [
      ['wand', 'Wonky Wand', 3, 'Hit a rival for 2 and draw 1 card.'],
      ['brolly', 'Borrowed Brolly', 2, 'Take all of a rival’s shield for yourself, then hit them for 1. Go again.'],
      ['vanish', 'Vanishing Trick', 1, 'A rival loses 2 cards at random. Go again.']], 'wand',
    'Pip’s wand loops a lilac bolt round the library shelves. It finds its rival in the end, and fetches a card on the way back.'),
  character('kite', 'heroes', 'Captain Marigold', 'Kite Pilot', 'Quick combinations',
    'A daring pilot who never plays one card when three will do.',
    'Strings small hits together in one turn.', 'Three plays a turn is still the limit, and each hit is small.',
    {rattle:8, jab:3, ward:2, mend:3, idea:2}, [
      ['loop', 'Loop the Loop', 3, 'Hit a rival for 2. Go again.'],
      ['dive', 'Dive Bomb', 2, 'Hit a rival for 2, plus 1 for each card you already played this turn.'],
      ['tailwind', 'Tailwind', 1, 'Draw 2 cards and gain 1 shield. Go again.']], 'loop',
    'Marigold’s kite draws a golden loop over the rooftops and is already swooping round for another pass.'),
  character('troll', 'monsters', 'Grumble Gus', 'Bridge Troll', 'Heavy hits',
    'A bridge troll who only wants his toll, a nap and for everyone to stop being so loud.',
    'Hits hard and knocks a card out of a rival’s hand.', 'Slow: almost nothing in his deck lets him go again.',
    {rattle:6, jab:3, ward:3, mend:3, idea:1, bash:2}, [
      ['toll', 'Toll, Please', 3, 'Hit a rival for 3. They lose 1 card at random.'],
      ['stomp', 'Bridge Stomp', 2, 'Hit the nearest rival on each side of you for 2.'],
      ['sulk', 'Big Sulk', 1, 'Heal 4.']], 'toll',
    'Gus thumps his toll board down under the bridge arch, and a card shakes loose from the rival’s hand.'),
  character('slime', 'monsters', 'Fizzwick', 'Soda Slime', 'Bounces back',
    'A fizzy little slime who bounces back from absolutely everything.',
    'Heals and shields at once, then sneaks a hit past a shield.', 'Not much damage, and healing is wasted at full health.',
    {rattle:7, jab:4, ward:2, idea:2, swipe:3}, [
      ['bubble', 'Bubble Up', 2, 'Heal 2 and gain 1 shield.'],
      ['splat', 'Sticky Splat', 3, 'Hit a rival for 2. Shield cannot stop it. Go again.'],
      ['pop', 'Fizz Pop', 1, 'You and every teammate heal 2. Go again.']], 'splat',
    'A mint splat sails straight past a raised shield and sticks, while Fizzwick fizzes in the grotto pool.'),
  character('goblin', 'monsters', 'Snaggle', 'Sock Goblin', 'Pinches cards',
    'A goblin with a sack of odd socks and absolutely no idea how they got there.',
    'Empties a rival’s hand while filling her own.', 'Pinching cards does not hurt anyone by itself.',
    {rattle:8, jab:4, ward:1, mend:2, idea:3}, [
      ['pocket', 'Pickpocket', 3, 'A rival loses 1 card at random and you draw 1. Go again.'],
      ['snatch', 'Snatch and Grab', 2, 'Take all of a rival’s shield for yourself, then hit them for 2.'],
      ['drawer', 'Sock Drawer', 1, 'Draw 3 cards.']], 'pocket',
    'Under a washing line of odd socks, a quick green hand lifts one card out of a rival’s fan.'),
  character('moth', 'monsters', 'Madame Moth', 'Jumper Nibbler', 'Nibble and heal',
    'A very grand moth who considers your best jumper a light lunch.',
    'Every nibble hurts a rival and patches her up.', 'Her hits are small, and the healing is wasted at full health.',
    {rattle:7, jab:1, ward:3, mend:3, idea:3, swipe:1}, [
      ['nibble', 'Nibble Nibble', 3, 'Hit a rival for 2 and heal 2.'],
      ['lamp', 'Lamp Dance', 1, 'Block the next hit on you completely. Draw 1 card.'],
      ['flutter', 'Flutter By', 2, 'Hit the nearest rival on each side of you for 2.']], 'nibble',
    'By the light of her favourite lamp, Madame Moth leaves three neat holes in somebody’s best jumper.'),
  character('golem', 'monsters', 'Boulder Bob', 'Pebble Golem', 'Shield wall',
    'A golem made of friendly pebbles. Slow to anger, slower to move.',
    'Builds a big shield, shares it, then hits harder for each shield he holds.', 'Landslide is weak without a shield, and the storm ignores shield.',
    {rattle:9, jab:2, ward:2, mend:1, idea:2, bash:2}, [
      ['behind', 'Stand Behind Me', 2, 'Give 2 shield to yourself or a teammate. Go again.'],
      ['landslide', 'Landslide', 3, 'Hit a rival for 2, plus 1 for each shield you have.'],
      ['skip', 'Skipping Stone', 1, 'Hit the nearest rival on each side of you for 1. Go again.']], 'landslide',
    'Among the standing stones, Bob sends a rattle of pebbles pouring down the hill.'),
  character('ghost', 'monsters', 'Whoops', 'Bedsheet Ghost', 'Spooks and dodges',
    'A ghost who is far more startled than startling.',
    'Breaks a shield, dodges a hit and makes rivals drop cards.', 'Easily hurt once the one dodge is used.',
    {rattle:6, jab:4, ward:2, mend:2, idea:2, swipe:2}, [
      ['boo', 'Boo!', 3, 'Hit a rival for 2. They lose 1 card at random.'],
      ['walls', 'Walk Through Walls', 1, 'Block the next hit on you completely. Go again.'],
      ['chains', 'Rattle the Chains', 2, 'Break all of a rival’s shield, then hit them for 3.']], 'boo',
    'A wobbling “boo” rolls down the moonlit hallway, and a card jumps clean out of a rival’s hand.'),
]);

const byId = new Map(GUIDE_CHARACTERS.map(item => [item.id, item]));
const safeKey = key => typeof key === 'string' && (byId.has(key) || Object.hasOwn(SHARED_CARDS, key));
/** The entry a guide page shows: a character id or a shared card key; anything else falls back to the first character. */
export const guideEntry = key => safeKey(key) ? key : GUIDE_CHARACTERS[0].id;
const sideName = side => side === 'heroes' ? 'Hero' : 'Monster';
const deckLine = item => Object.entries(item.mix).map(([key, copies]) => `${SHARED_CARDS[key].label} ×${copies}`).join(', ');
const html = text => String(text).replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
const plate = (stem, width) => `<figure class="rr-guide-plate"><img src="/card-table/relic-moves/${stem}-small.webp" srcset="/card-table/relic-moves/${stem}-small.webp 256w, /card-table/relic-moves/${stem}.webp ${width}w" sizes="(max-width:600px) 88vw, 400px" alt="" width="400" height="300"></figure>`;

function characterPage(item) {
  const signature = item.cards.find(card => card.key === item.signature);
  const illustrated = signaturePrints.has(item.id);
  const artwork = illustrated ? plate(item.id, 640) : `<figure class="rr-guide-plate rr-guide-portrait"><img src="/card-table/${item.id}.webp" width="384" height="384" alt=""></figure>`;
  return `<div class="rr-guide-page rr-hero-page">${artwork}
    <div class="rr-guide-cast"><div class="rr-guide-hero"><img src="/card-table/${item.id}-small.webp" srcset="/card-table/${item.id}-small.webp 144w, /card-table/${item.id}.webp 384w" sizes="48px" width="48" height="48" alt=""><div><h3 id="relic-guide-name">${html(item.name)}</h3><span>${html(item.title)} · ${sideName(item.side)} · ${html(item.style)}</span></div></div>
      <p class="rr-guide-character">${html(item.description)}</p>
      <p class="rr-guide-why"><b>Good at:</b> ${html(item.reason)} <b>Watch out:</b> ${html(item.limit)}</p></div>
    <div class="rr-guide-copy">
      <div class="rr-guide-kind">Their own cards</div>
      <ul class="rr-guide-cards">${item.cards.map(card => `<li${illustrated && card === signature ? ' class="is-pictured"' : ''}><b>${html(card.label)}</b> <small>×${card.copies}</small><span>${html(card.text)}</span></li>`).join('')}</ul>
      <p class="rr-guide-deck"><b>Rest of the 24-card deck:</b> ${html(deckLine(item))}.</p>
      ${illustrated ? `<p class="rr-guide-art">Pictured: ${html(signature.label)}. ${html(item.art)}</p>` : ''}
    </div></div>`;
}
function sharedPage(key) {
  const card = SHARED_CARDS[key];
  const carriers = GUIDE_CHARACTERS.filter(item => item.mix[key]);
  return `<div class="rr-guide-page">${sharedPrints.has(key) ? plate(key, 528) : `<figure class="rr-guide-plate rr-guide-plain" aria-hidden="true"><span>${html(card.label)}</span></figure>`}
    <div class="rr-guide-copy">
      <div class="rr-guide-kind">Shared card</div>
      <h3 id="relic-guide-name">${html(card.label)}</h3>
      <p class="rr-guide-rule">${html(card.text)}</p>
      <p class="rr-guide-deck"><b>In ${carriers.length} of 12 decks:</b> ${carriers.map(item => `${html(item.name)} ×${item.mix[key]}`).join(', ')}.</p>
      ${card.art ? `<p class="rr-guide-art">${html(card.art)}</p>` : ''}
    </div></div>`;
}
const page = key => byId.has(key) ? characterPage(byId.get(key)) : sharedPage(key);

/** The dialog body. Only the open page loads its pictures. */
export function relicFieldGuideView(initialKey) {
  const key = guideEntry(initialKey);
  const option = (value, label) => `<option value="${value}"${value === key ? ' selected' : ''}>${html(label)}</option>`;
  const group = side => GUIDE_CHARACTERS.filter(item => item.side === side).map(item => option(item.id, `${item.name}, ${item.title}`)).join('');
  return `<section class="relic-field-guide">
    <h2 id="dialog-title">Moonmoss field guide</h2>
    <label class="rr-guide-index">Look up
      <select data-relic-guide-index aria-controls="relic-guide-entry">
        <optgroup label="Heroes">${group('heroes')}</optgroup>
        <optgroup label="Monsters">${group('monsters')}</optgroup>
        <optgroup label="Shared cards">${Object.entries(SHARED_CARDS).map(([value, card]) => option(value, card.label)).join('')}</optgroup>
      </select>
    </label>
    <article id="relic-guide-entry" data-relic-guide-entry data-relic-entry-id="${key}" aria-labelledby="relic-guide-name" aria-live="polite" aria-atomic="true">${page(key)}</article>
  </section>`;
}

/** Turns the page when the index changes. Unknown values are ignored. */
export function bindRelicFieldGuide(root) {
  const select = root.querySelector('[data-relic-guide-index]');
  const entry = root.querySelector('[data-relic-guide-entry]');
  if (!select || !entry) return;
  select.onchange = () => {
    if (!safeKey(select.value) || entry.dataset.relicEntryId === select.value) return;
    entry.dataset.relicEntryId = select.value;
    entry.innerHTML = page(select.value);
  };
}
