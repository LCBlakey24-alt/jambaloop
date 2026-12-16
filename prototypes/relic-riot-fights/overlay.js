// Relic Riot fights look test: the HTML layer over the arena. Seat plates, badges and the caption strip use the
// same words, icons and colours as Relic Riot's real TV (public/relic-riot-view.js, public/relic-riot.css).
(function () {
  'use strict';
  const RRF = window.RRF;
  const D = window.RRF_DATA;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  // The five icons with numbers, as on the real cards (iconChips in public/relic-riot-view.js).
  function chips(card) {
    const i = card?.icons ?? {};
    const chip = (kind, glyph, n) => `<span class="rr-icon rr-icon-${kind}"><i>${glyph}</i>${n ? `<b>${n}</b>` : ''}</span>`;
    const list = [i.hit && chip('hit', '⚔', i.hit), i.sides && chip('hit', '⚔⚔', i.sides), i.shield && chip('shield', '◇', i.shield),
      i.heal && chip('heal', '♥', i.heal), i.draw && chip('draw', '▤', i.draw), i.again && chip('again', '↻', 0)].filter(Boolean);
    return list.join('') || chip('power', '✦', 0);
  }
  function cardFace(card) {
    const print = RRF.PRINTS[card.key];
    return `<div class="rf-card${card.power ? ' is-power' : ''}">${print ? `<img src="${RRF.printUrl(print)}" alt="" width="256" height="192">` : ''}
      <strong>${esc(card.label)}</strong><span class="rf-chips">${chips(card)}</span></div>`;
  }

  RRF.buildOverlay = function (root, S) {
    root.innerHTML = `<header class="rf-head"><span class="rf-wordmark">Relic Riot<i aria-hidden="true">✧</i></span><span class="rf-lap"></span></header>
      <div class="rf-plates"></div><div class="rf-badges"></div>
      <div class="rf-tag" hidden></div>
      <div class="rf-stills" hidden><span>1 · Before</span><span>2 · The hit</span><span>3 · After</span></div>
      <footer class="rf-caption"><div class="rf-caption-card"></div><div class="rf-caption-text"><p class="rf-eyebrow"></p><p class="rf-story" role="status"></p></div></footer>
      <div class="rf-fade"></div>`;
    const ui = {root, plates:root.querySelector('.rf-plates'), badges:root.querySelector('.rf-badges'), lap:root.querySelector('.rf-lap'),
      tag:root.querySelector('.rf-tag'), stills:root.querySelector('.rf-stills'), card:root.querySelector('.rf-caption-card'),
      eyebrow:root.querySelector('.rf-eyebrow'), story:root.querySelector('.rf-story'), fade:root.querySelector('.rf-fade'), table:null, plateById:{}, lastCard:null, lastStory:null};
    S.ui = ui;
    return ui;
  };

  function buildPlates(ui, table, S) {
    ui.plates.innerHTML = '';
    ui.plateById = {};
    for (const seat of table.seats) {
      const hero = RRF.CHAR[seat.heroId];
      const el = document.createElement('div');
      el.className = `rf-plate${table.mode === 'teams' ? ' rf-side-' + seat.side : ''}`;
      el.style.setProperty('--c', hero.colour);
      el.innerHTML = S.kind === 'roster'
        ? `<b class="rf-name">${esc(hero.name)}</b><span class="rf-hero">${esc(hero.title)} · ${hero.side === 'heroes' ? 'Hero' : 'Monster'}</span>`
        : `<b class="rf-name">${esc(seat.name)}</b><span class="rf-hero">${esc(hero.name)}</span>
          <span class="rf-stats"><span class="rf-health">♥ <b></b></span><span class="rf-shield">◇ <b></b></span><span class="rf-guard" hidden>GUARD</span><span class="rf-cards">▤ <b></b></span></span>
          <span class="rf-track"><i></i></span><span class="rf-seat-tag"></span>`;
      ui.plates.append(el);
      ui.plateById[seat.id] = el;
    }
    ui.table = table;
  }

  RRF.updateOverlay = function (S, F, project, {reduced, still}) {
    const ui = S.ui;
    if (ui.table !== F.table) buildPlates(ui, F.table, S);
    const table = F.table;
    const anchors = {};
    // Seat plates under each standee's base, with the public numbers (before the hit lands, after it once it has).
    for (const seat of table.seats) {
      const el = ui.plateById[seat.id], fig = F.figs[seat.id];
      const home = table.pos[seat.id];
      // The plate sits above the standee's home spot, like the seat card on the real TV; the fight uses the floor below.
      const p = project(home.x, RRF.STANDEE.h + .25, home.z);
      if (!p) { el.hidden = true; continue; }
      el.hidden = false;
      const scale = Math.max(.6, Math.min(1, p.scale / 112));
      anchors[seat.id] = {x:p.x + el.offsetWidth * scale / 2 + 6, y:p.y - el.offsetHeight * scale - 6};
      el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%) scale(${scale.toFixed(3)})`;
      el.style.zIndex = String(Math.round(1000 - p.depth * 10));
      if (S.kind === 'roster') { el.classList.toggle('is-active', Boolean(fig.spot)); continue; }
      const st = F.stats.find(s => s.id === seat.id);
      el.querySelector('.rf-health b').textContent = st.health;
      el.querySelector('.rf-shield b').textContent = st.shield;
      el.querySelector('.rf-cards b').textContent = st.handCount;
      el.querySelector('.rf-guard').hidden = !st.guard;
      el.querySelector('.rf-track i').style.width = `${Math.max(0, Math.min(100, st.health / (st.maxHealth || 12) * 100))}%`;
      const active = seat.id === F.active && !st.eliminated;
      el.classList.toggle('is-active', active);
      el.classList.toggle('is-out', st.eliminated);
      el.querySelector('.rf-seat-tag').textContent = st.eliminated ? 'Knocked out' : active ? 'Playing now' : table.mode === 'teams' ? (seat.side === 'heroes' ? 'Heroes' : 'Monsters') : RRF.CHAR[seat.heroId].title;
    }
    // Badges rise above the standee that the effect belongs to.
    const stack = {};
    ui.badges.innerHTML = F.badges.map(b => {
      const p = anchors[b.id];
      if (!p) return '';
      const n = stack[b.id] = (stack[b.id] ?? -1) + 1;
      // Pinned to the plate's top-right corner (sticking out, so the name stays readable) and stacked upwards.
      const pop = reduced ? 1 : Math.min(1, b.age / .18);
      const fade = reduced ? 1 : Math.max(0, Math.min(1, (1.9 - b.age) / .4));
      return `<b class="rf-badge rf-badge-${b.cls}" style="transform:translate(${p.x.toFixed(1)}px,${(p.y - n * 30 + (1 - pop) * 10).toFixed(1)}px) translate(-70%,-40%) scale(${(.75 + .25 * pop).toFixed(2)});opacity:${(fade * pop).toFixed(2)}">${esc(b.text)}</b>`;
    }).join('');
    // Header and caption strip.
    const step = F.current ?? F.last;
    const round = step?.event.round ?? D.scenarios[S.move]?.round ?? 3;
    ui.lap.textContent = S.kind === 'roster' ? 'THE CHARACTERS' : `LAP ${round}`;
    let cardHtml = '', story = '', eyebrow = `${table.mode === 'teams' ? 'HEROES v MONSTERS' : 'FREE-FOR-ALL'} · LAP ${round}`;
    if (S.kind === 'roster') {
      const spot = table.seats.find(s => F.figs[s.id].spot);
      const hero = spot && RRF.CHAR[spot.heroId];
      eyebrow = 'THE MOONMOSS ARENA · 12 CHARACTERS';
      story = hero ? `${hero.name}, ${hero.title}. ${hero.style}. Own cards: ${hero.cards.map(c => c.label).join(', ')}.` : 'Six Heroes and six Monsters, each a standee of their own portrait.';
      cardHtml = hero ? `<div class="rf-card rf-card-hero" style="--c:${hero.colour}"><strong>${esc(hero.side === 'heroes' ? 'Hero' : 'Monster')}</strong></div>` : '';
    } else if (step && (F.current || F.T < step.end + 3)) {
      const ev = step.event;
      if (ev.type === 'storm') {
        cardHtml = `<div class="rf-card rf-card-storm"><strong>The storm</strong><span class="rf-chips"><span class="rr-icon rr-icon-hit"><i>⚡</i><b>${ev.damage}</b></span></span></div>`;
        story = F.T >= step.hit ? ev.message : `The lap ${ev.round} storm gathers…`;
      } else {
        cardHtml = cardFace(ev.card);
        const name = table.seats.find(s => s.id === ev.playerId)?.name ?? '';
        story = F.T >= step.hit ? ev.message : `${name} plays ${ev.card.label}.`;
      }
    } else {
      const next = S.steps.find(s => s.table === S.tables.indexOf(table) && s.t0 >= F.T);
      const seat = next && table.seats.find(s => s.id === next.actor);
      story = seat ? `${seat.name} is choosing a card.` : 'The arena is ready.';
    }
    if (ui.lastCard !== cardHtml) { ui.card.innerHTML = cardHtml; ui.lastCard = cardHtml; }
    if (ui.lastStory !== story) { ui.story.textContent = story; ui.story.classList.toggle('is-long', story.length > 66); ui.lastStory = story; }
    ui.eyebrow.textContent = eyebrow;
    // Scene tag: which move this is in the gallery or a single fight.
    const label = S.kind === 'table' ? `${S.players} players · a real game, seven plays in a row` : S.kind === 'roster' ? '' : table.label;
    ui.tag.hidden = !label;
    if (label) {
      const index = S.kind === 'gallery' ? S.segments.findIndex(s => S.tables[s.table] === table) + 1 : 0;
      ui.tag.textContent = index ? `${index} of ${S.segments.length} · ${label}` : label;
    }
    ui.stills.hidden = !reduced || !still || still.index < 0;
    if (reduced && still) ui.stills.querySelectorAll('span').forEach((el, i) => el.classList.toggle('is-on', i === still.index));
    // A short dip to dark between tables in the gallery.
    let fade = 0;
    if (!reduced) for (const s of S.segments.slice(1)) fade = Math.max(fade, 1 - Math.min(1, Math.abs(F.T - s.start) / .22));
    ui.fade.style.opacity = fade.toFixed(2);
  };
  void plural;
})();
