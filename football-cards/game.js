(() => {
  const L = FootballLogic;
  const $ = id => document.getElementById(id);
  const board = $('board');
  const pauseButton = $('pause'), restartButton = $('restart'), resetButton = $('fc-reset');
  const saveKey = 'football-cards:save';
  const tabs = [['packs', 'Packs'], ['squad', 'Squad'], ['album', 'Album'], ['lab', 'Lab'], ['match', 'Match']];
  const gemIcon = '✦';
  const tierIds = Object.keys(L.packs);
  const formationNames = Object.keys(L.formations);
  const homeColor = '#bd411c', awayColor = '#24425c';
  const reduced = () => OG.reducedMotion.matches;
  const esc = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

  board.innerHTML = `
    <div class="fc-tabs" role="tablist" aria-label="Club">${tabs.map(([id, label]) => `<button type="button" role="tab" id="fc-tab-${id}" aria-controls="fc-view" data-action="tab" data-value="${id}" data-key="tab-${id}">${label}</button>`).join('')}</div>
    <div id="fc-view" class="fc-view" role="tabpanel"></div>
    <section id="fc-live" class="fc-live" aria-label="Live match" hidden>
      <div class="fc-scoreline"><i class="fc-dot fc-home" aria-hidden="true"></i><span class="fc-side">You</span><b id="fc-score" class="fc-score">0–0</b><span id="fc-away" class="fc-side fc-away"></span><i class="fc-dot fc-away" aria-hidden="true"></i><span id="fc-clock" class="fc-clock">0′</span></div>
      <canvas id="fc-pitch" class="fc-pitch" role="img" aria-label="Pitch with both teams and the ball"></canvas>
      <p id="fc-commentary" class="fc-commentary"></p>
      <div class="fc-live-controls">
        <div class="fc-seg" role="group" aria-label="Mentality">
          <button type="button" data-action="mentality" data-value="-1" data-key="ment--1">Defend</button><button type="button" data-action="mentality" data-value="0" data-key="ment-0">Balanced</button><button type="button" data-action="mentality" data-value="1" data-key="ment-1">Attack</button>
        </div>
        <button type="button" id="fc-speed" data-action="speed" data-key="speed">1×</button>
        <button type="button" data-action="skip" data-key="skip">Skip</button>
      </div>
    </section>
    <div id="fc-sheet" class="fc-sheet" role="dialog" hidden></div>`;
  const tabList = board.querySelector('.fc-tabs'), viewEl = $('fc-view'), liveEl = $('fc-live'), sheetEl = $('fc-sheet');
  const pitchCanvas = $('fc-pitch');

  // ---- Drawing helpers: original geometric flags, shirts, and cards ----
  function starPath(x, y, r) {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 ? r * .42 : r, angle = -Math.PI / 2 + i * Math.PI / 5;
      d += (i ? 'L' : 'M') + (x + Math.cos(angle) * radius).toFixed(2) + ' ' + (y + Math.sin(angle) * radius).toFixed(2);
    }
    return d + 'Z';
  }
  // Flag mini-language from players.js: base stripes, then simple overlays.
  function drawFlag(spec) {
    let out = '';
    for (const part of spec.split('|')) {
      const [kind, arg = ''] = part.split(':');
      const [list, ratio] = arg.split('/');
      const values = list ? list.split(',') : [];
      const color = value => '#' + value;
      if (kind === 'f') out += `<rect width="30" height="20" fill="${color(values[0])}"/>`;
      else if (kind === 'h' || kind === 'v') {
        const weights = ratio ? ratio.split(',').map(Number) : values.map(() => 1);
        const total = weights.reduce((a, b) => a + b, 0);
        let at = 0;
        values.forEach((value, i) => {
          const size = weights[i] / total;
          out += kind === 'h' ? `<rect y="${(at * 20).toFixed(2)}" width="30" height="${(size * 20 + .05).toFixed(2)}" fill="${color(value)}"/>`
            : `<rect x="${(at * 30).toFixed(2)}" width="${(size * 30 + .05).toFixed(2)}" height="20" fill="${color(value)}"/>`;
          at += size;
        });
      } else if (kind === 'cross') out += `<path d="M13 0h4v20h-4zM0 8h30v4H0z" fill="${color(values[0])}"/>`;
      else if (kind === 'nordic') out += `<path d="M8 0h5v20H8zM0 7.5h30v5H0z" fill="${color(values[0])}"/>` + (values[1] ? `<path d="M9.5 0h2v20h-2zM0 9h30v2H0z" fill="${color(values[1])}"/>` : '');
      else if (kind === 'saltire') out += `<path d="M0 0 30 20M30 0 0 20" stroke="${color(values[0])}" stroke-width="3.4"/>`;
      else if (kind === 'disc') out += `<circle cx="${values[3] ? values[2] : 15}" cy="${values[3] || 10}" r="${values[1] || 3}" fill="${color(values[0])}"/>`;
      else if (kind === 'star') out += `<path d="${starPath(Number(values[2] || 15), Number(values[3] || 10), Number(values[1] || 3))}" fill="${color(values[0])}"/>`;
      else if (kind === 'canton') out += `<rect width="${30 * (values[1] || .4)}" height="${20 * (values[2] || .5)}" fill="${color(values[0])}"/>`;
      else if (kind === 'tri') out += `<path d="M0 0 15 10 0 20Z" fill="${color(values[0])}"/>`;
      else if (kind === 'rhombus') out += `<path d="M15 2.6 27 10 15 17.4 3 10Z" fill="${color(values[0])}"/>`;
      else if (kind === 'crescent') out += `<path d="M16.4 5.6A5 5 0 1 0 16.4 14.4 4.2 4.2 0 1 1 16.4 5.6Z" fill="${color(values[0])}"/>`;
      else if (kind === 'plus') out += `<path d="M13 4h4v4.5h4.5v3H17V16h-4v-4.5H8.5v-3H13z" fill="${color(values[0])}"${values[1] ? ` transform="translate(${values[1]} ${values[2]}) scale(${values[3] || 1}) translate(-15 -10)"` : ''}/>`;
      else if (kind === 'wedge') out += `<path d="M9 0h14v20Z" fill="${color(values[0])}"/>`;
      else if (kind === 'checker') out += '<path d="M12 6h6v6.5q0 2.5-3 3.5-3-1-3-3.5Z" fill="#fff"/><path d="M12 6h2v2h-2zM16 6h2v2h-2zM14 8h2v2h-2zM12 10h2v2h-2zM16 10h2v2h-2zM14 12h2v2h-2z" fill="#e00"/>';
    }
    return out;
  }
  const flagCache = {};
  const flag = (code, extra = '') => `<svg class="fc-flag ${extra}" viewBox="0 0 30 20" aria-hidden="true">${flagCache[code] ||= drawFlag(L.nations[code][1])}</svg>`;
  const globe = (extra = '') => `<svg class="fc-flag fc-globe ${extra}" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#dfe9ea"/><circle cx="15" cy="10" r="7.5" fill="#9cc4cf" stroke="#3f6377"/><path d="M7.5 10h15M15 2.5c-3.6 4-3.6 11 0 15M15 2.5c3.6 4 3.6 11 0 15" fill="none" stroke="#3f6377"/></svg>`;
  const ballIcon = (extra = '') => `<svg class="fc-flag fc-ball ${extra}" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#e9e6da"/><circle cx="15" cy="10" r="7.5" fill="#fff" stroke="#252921"/><path d="m15 6.6 3.2 2.3-1.2 3.8h-4l-1.2-3.8Z" fill="#252921"/></svg>`;
  const regionIcon = (code, extra) => code === 'ANY' ? ballIcon(extra) : code === 'WLD' ? globe(extra) : flag(code, extra);
  function shirt(kit) {
    const [pattern, a, b] = kit.split(' '), c1 = '#' + a, c2 = '#' + b;
    const fills = {
      s: `linear-gradient(180deg, ${c2} 0 8%, ${c1} 8%)`,
      v: `repeating-linear-gradient(90deg, ${c1} 0 13%, ${c2} 13% 26%)`,
      h: `repeating-linear-gradient(180deg, ${c1} 0 12%, ${c2} 12% 24%)`,
      x: `linear-gradient(125deg, ${c1} 42%, ${c2} 42% 58%, ${c1} 58%)`,
      d: `linear-gradient(90deg, ${c1} 50%, ${c2} 50%)`,
      c: `linear-gradient(90deg, ${c1} 38%, ${c2} 38% 62%, ${c1} 62%)`,
      l: `linear-gradient(90deg, ${c2} 25%, ${c1} 25% 75%, ${c2} 75%)`,
      b: `linear-gradient(180deg, ${c1} 34%, ${c2} 34% 48%, ${c1} 48%)`
    };
    return `<span class="fc-shirt" aria-hidden="true"><i style="background:${fills[pattern] || c1}"></i></span>`;
  }
  const nationName = code => L.nations[code][0];
  const cardLabel = card => `${card.name}, ${card.pos}, rated ${card.ovr}, ${nationName(card.nation)}, ${card.era}, ${card.club}, ${L.rarityInfo[card.rarity].name}`;
  // A card's material comes from its rarity; its era adds a pattern, a
  // watermark, and a badge. The glow behind the shirt takes the kit colour.
  function cardFace(card, extra = '') {
    const kit = L.kitOf(card), names = card.pos === 'GK' ? L.statNames.keeper : L.statNames.outfield;
    const size = card.name.length > 18 ? ' is-longest' : card.name.length > 14 ? ' is-longer' : card.name.length > 10 ? ' is-long' : '';
    return `<span class="fc-card era-${card.era} rarity-${card.rarity} ${extra}" style="--kit:#${kit.split(' ')[1]}" aria-hidden="true"><span class="fc-card-face">
      <span class="fc-card-pattern"></span><span class="fc-card-mark">${card.era}</span><span class="fc-card-glow"></span>${shirt(kit)}
      <span class="fc-card-side"><span class="fc-card-ovr">${card.ovr}</span><span class="fc-card-pos">${card.pos}</span>${flag(card.nation, 'fc-card-flag')}<span class="fc-card-era">${L.eraLabel(card.era)}</span><span class="fc-card-gem">${L.rarityInfo[card.rarity].gem}</span></span>
      <span class="fc-card-plate"><span class="fc-card-name${size}">${esc(card.name)}</span><span class="fc-card-club">${esc(card.club)}</span></span>
      <span class="fc-card-stats">${names.map((name, i) => `<span><b>${card.stats[i]}</b>${name}</span>`).join('')}</span>
      <span class="fc-card-glare"></span>
    </span></span>`;
  }
  const particles = new Set(['van', 'de', 'di', 'da', 'dos', 'der', 'ter', 'den', 'Van', 'De', 'Di', 'Da', 'Mac', 'Le', 'La']);
  function shortName(card) {
    const words = card.name.split(' ');
    if (words.length === 1) return card.name;
    if (card.nation === 'KOR' || /\.$/.test(words[words.length - 1])) return words[0];
    const last = words[words.length - 1], before = words[words.length - 2];
    return particles.has(before) ? before + ' ' + last : last;
  }

  // ---- Saved club: coins, collection, XI, finished sets, and record ----
  // Saves are versioned. Version 1 (before crafting) is upgraded in place, so
  // an update never resets a club. `savedAt` decides which copy is newer when
  // a host page keeps one elsewhere.
  function freshSave() {
    const { formation, lineup } = L.starterXI(Math.random);
    return { v: 3, savedAt: 0, coins: 1000, essence: 0, owned: lineup.map(card => card.id), formation, xi: lineup.map(card => card.id), sets: [], record: { w: 0, d: 0, l: 0 }, packs: 0, xp: {} };
  }
  function load() {
    let raw = null;
    try { raw = JSON.parse(OG.storage.get(saveKey, 'null')); } catch { raw = null; }
    return normalize(raw) || freshSave();
  }
  function normalize(raw) {
    if (!raw || typeof raw !== 'object' || ![1, 2, 3].includes(raw.v) || !Array.isArray(raw.owned)) return null;
    const count = value => Number.isFinite(value) && value >= 0 ? Math.floor(Math.min(value, 1e7)) : 0;
    const ownedIds = [...new Set(raw.owned)].filter(id => typeof id === 'string' && L.byId[id]);
    if (!ownedIds.length) return null;
    const ownedSet = new Set(ownedIds), people = new Set();
    const xi = Array.from({ length: 11 }, (_, i) => {
      const id = Array.isArray(raw.xi) ? raw.xi[i] : null;
      if (!ownedSet.has(id) || people.has(L.person(L.byId[id]))) return null;
      people.add(L.person(L.byId[id]));
      return id;
    });
    const perCard = (value, max) => Object.fromEntries(Object.entries(value && typeof value === 'object' ? value : {})
      .filter(([id, n]) => ownedSet.has(id) && Number.isInteger(n) && n > 0).map(([id, n]) => [id, Math.min(n, max)]));
    // Version 2 had +1 rating levels; version 3 replaced them with career
    // evolution, so essence spent on levels comes back.
    const levelCosts = { common: [30, 60, 120], rare: [50, 100, 200], epic: [80, 160, 320], legend: [120, 240, 480] };
    let refund = 0;
    if (raw.v === 2 && raw.evo && typeof raw.evo === 'object') {
      for (const [id, level] of Object.entries(raw.evo)) {
        if (ownedSet.has(id) && Number.isInteger(level) && level > 0) refund += levelCosts[L.byId[id].rarity].slice(0, level).reduce((sum, cost) => sum + cost, 0);
      }
    }
    return {
      v: 3, savedAt: Number.isFinite(raw.savedAt) && raw.savedAt > 0 ? raw.savedAt : 0,
      coins: count(raw.coins), essence: count(raw.essence) + refund, owned: ownedIds, formation: L.formations[raw.formation] ? raw.formation : '4-3-3', xi,
      sets: [...new Set(Array.isArray(raw.sets) ? raw.sets : [])].filter(key => L.setKeys.includes(key)),
      record: { w: count(raw.record?.w), d: count(raw.record?.d), l: count(raw.record?.l) }, packs: count(raw.packs),
      xp: perCard(raw.xp, 9999)
    };
  }
  // Every save is also announced, so a host page can keep a copy elsewhere.
  function persist(touch = true) {
    if (touch) save.savedAt = Date.now();
    const text = JSON.stringify(save);
    OG.storage.set(saveKey, text);
    window.dispatchEvent(new CustomEvent('football-cards:saved', { detail: text }));
  }
  let save = load(), owned = new Set(save.owned);
  const cardOf = id => L.byId[id];
  // Career evolution: an owned card becomes the same player's next, better
  // version once it has the XP, if that version is not already in the club.
  function evoInfo(id) {
    const card = L.byId[id], xp = save.xp[id] || 0, evo = L.evolutionOf(card);
    return { card, xp, evo, ready: Boolean(evo && xp >= evo.xpNeeded && !owned.has(evo.target.id)) };
  }
  const lineup = () => save.xi.map(id => id ? cardOf(id) : null);
  const myRating = () => L.rate(lineup(), save.formation);

  let view = 'packs', filter = { era: 'ANY', nation: 'ANY' }, tier = 'standard';
  let opening = null, picker = null, detail = null, albumSet = null, offerList = null, live = null;
  let labMode = 'evolve', labFilter = { era: 'ANY', nation: 'ANY' }, armed = null, armTimer = 0, flash = null, evolvedFrom = null;
  let lastDifficulty, matchSpeed = 1;
  const ui = OG.createUI({ restart, togglePause });
  lastDifficulty = ui.difficulty;
  const pitchView = OG.canvasView(pitchCanvas, drawPitch);

  // ---- Views ----
  const chip = (action, value, label, pressed, name = label) => `<button type="button" class="fc-chip" data-action="${action}" data-value="${value}" data-key="${action}-${value}" aria-pressed="${pressed}" aria-label="${esc(name)}">${label}</button>`;
  const packTitle = f => f.era === 'ANY' && f.nation === 'ANY' ? 'Mixed' : f.era === 'ANY' ? L.regionName(f.nation) : f.nation === 'ANY' ? L.eraLabel(f.era) : `${L.regionName(f.nation)} ${L.eraLabel(f.era)}`;
  function packArt(f, tierId) {
    const kit = f.nation !== 'ANY' && f.nation !== 'WLD' ? L.nations[f.nation][2].split(' ') : null;
    const style = kit ? `--p1:#${kit[1]};--p2:#${kit[2]}` : f.nation === 'WLD' ? '--p1:#3f6377;--p2:#d9c27a' : '';
    return `<div class="fc-pack tier-${tierId}" style="${style}" aria-hidden="true"><span class="fc-pack-band"></span>
      <span class="fc-pack-icon">${regionIcon(f.nation)}</span><span class="fc-pack-era">${f.era === 'ANY' ? 'ALL ERAS' : L.eraLabel(f.era)}</span>
      <span class="fc-pack-tier">${L.packs[tierId].name}</span></div>`;
  }
  function packsView() {
    if (opening) return openingView();
    const pack = L.packs[tier], available = L.pool(filter), have = available.filter(card => owned.has(card.id)).length;
    const can = L.canOpen(tier, filter), afford = save.coins >= pack.cost;
    const eraChips = ['ANY', ...L.eras].map(era => chip('era', era, era === 'ANY' ? 'Any' : L.eraLabel(era), filter.era === era, era === 'ANY' ? 'Any era' : era)).join('');
    const nationChips = ['ANY', ...L.regions].map(code => chip('nation', code, regionIcon(code) + `<span>${code === 'ANY' ? 'Any' : code === 'WLD' ? 'World' : code}</span>`, filter.nation === code, L.regionName(code))).join('');
    const tiers = tierIds.map(id => `<button type="button" class="fc-tier" data-action="tier" data-value="${id}" data-key="tier-${id}" aria-pressed="${tier === id}"><b>${L.packs[id].name}</b><span>${L.packs[id].size} cards · ${L.packs[id].cost}</span></button>`).join('');
    const note = !can ? (available.length ? 'No Legend cards in this selection' : 'No players') : afford ? (pack.guarantee ? `At least one ${L.rarityInfo[pack.guarantee].name} card` : 'Duplicates turn into coins') : `${pack.cost - save.coins} more coins needed`;
    return `<div class="fc-packs">
      <div class="fc-filter"><span class="fc-filter-label" id="fc-era-label">Era</span><div class="fc-chips" role="group" aria-labelledby="fc-era-label">${eraChips}</div></div>
      <div class="fc-filter"><span class="fc-filter-label" id="fc-nation-label">Nation</span><div class="fc-chips" role="group" aria-labelledby="fc-nation-label">${nationChips}</div></div>
      <div class="fc-pack-stage">${packArt(filter, tier)}
        <div class="fc-pack-side">
          <p class="fc-pack-name">${esc(packTitle(filter))} pack</p>
          <p class="fc-pack-meta">${available.length} players · ${have} collected</p>
          <div class="fc-tiers" role="group" aria-label="Pack type">${tiers}</div>
          <button type="button" class="primary fc-open" data-action="open" data-key="open" ${can && afford ? '' : 'disabled'}>Open · ${pack.cost}</button>
          <p class="fc-note">${note}</p>
        </div>
      </div>
    </div>`;
  }
  function flipCard(result, i, open) {
    const { card } = result, special = card.rarity === 'epic' || card.rarity === 'legend';
    const label = open ? `${cardLabel(card)}, ${result.isNew ? 'new' : `duplicate, +${result.value} coins`}` : `Card ${i + 1}, face down`;
    return `<button type="button" class="fc-flip rarity-${card.rarity} ${special ? 'is-special' : ''} ${open ? 'is-open is-settled' : ''}" data-action="${open ? 'card' : 'flip'}" data-value="${open ? card.id : i}" data-key="flip-${i}" aria-label="${esc(label)}">
      <span class="fc-flip-inner"><span class="fc-back" aria-hidden="true"><span class="fc-back-mark"></span></span>
      <span class="fc-front">${cardFace(card)}<span class="fc-badge ${result.isNew ? 'is-new' : 'is-dup'}" aria-hidden="true">${result.isNew ? 'New' : '+' + result.value}</span>
      ${special ? `<span class="fc-teaser" aria-hidden="true">${flag(card.nation, 'fc-teaser-flag')}<b>${card.pos}</b><span>${esc(card.club)}</span></span>` : ''}</span></span>
    </button>`;
  }
  function openingSummary() {
    const { results, revealed, completed } = opening;
    if (revealed.size < results.length) return `<button type="button" class="primary" data-action="reveal-all" data-key="reveal-all">Reveal all</button>`;
    const coins = results.reduce((sum, result) => sum + (result.isNew ? 0 : result.value), 0);
    const gained = results.reduce((sum, result) => sum + (result.isNew ? 0 : result.essence), 0);
    const fresh = results.filter(result => result.isNew).length;
    const pack = L.packs[opening.tier];
    const again = !opening.free && save.coins >= pack.cost && L.canOpen(opening.tier, opening.filter);
    const sets = completed.map(key => { const [region, era] = key.split('-'); return `<p class="fc-set-done">Set complete: ${esc(L.regionName(region))} ${L.eraLabel(era)} · +${L.setBonus}</p>`; }).join('');
    return `<p class="fc-opening-sum">${fresh} new${coins ? ` · duplicates +${coins} coins, +${gained} essence` : ''}</p>${sets}
      <div class="fc-opening-buttons"><button type="button" class="primary" data-action="opening-done" data-key="opening-done">Done</button>
      ${opening.free ? '' : `<button type="button" data-action="open-again" data-key="open-again" ${again ? '' : 'disabled'}>Again · ${pack.cost}</button>`}</div>`;
  }
  function openingView() {
    return `<div class="fc-opening">
      <p class="fc-opening-title">${esc(packTitle(opening.filter))} · ${L.packs[opening.tier].name}${opening.free ? ' · reward' : ''}</p>
      <div class="fc-reveal size-${opening.results.length}">${opening.results.map((result, i) => flipCard(result, i, opening.revealed.has(i))).join('')}</div>
      <div id="fc-opening-actions" class="fc-opening-actions">${openingSummary()}</div>
    </div>`;
  }
  function squadView() {
    const cards = lineup(), rating = L.rate(cards, save.formation), slots = L.formations[save.formation];
    const formationsHTML = formationNames.map(name => `<button type="button" data-action="formation" data-value="${name}" data-key="formation-${name}" aria-pressed="${name === save.formation}">${name}</button>`).join('');
    const slotsHTML = slots.map(([pos, x, y], i) => {
      const style = `--x:${x};--y:${y}`, card = cards[i];
      if (!card) return `<button type="button" class="fc-slot is-empty" style="${style}" data-action="slot" data-value="${i}" data-key="slot-${i}" aria-label="${pos}, empty. Choose a player"><span class="fc-token-empty" aria-hidden="true">+</span><span class="fc-token-plate" aria-hidden="true"><b>${pos}</b></span></button>`;
      const level = L.fit(card.pos, pos), chem = rating.per[i], canEvolve = evoInfo(card.id).ready;
      return `<button type="button" class="fc-slot fc-player rarity-${card.rarity} fit-${level}${canEvolve ? ' can-evolve' : ''}" style="${style}" data-action="slot" data-value="${i}" data-key="slot-${i}" aria-label="${pos}: ${esc(cardLabel(card))}, chemistry ${chem} of 3${level === 'exact' ? '' : level === 'near' ? ', nearby position' : ', out of position'}${canEvolve ? ', ready to evolve' : ''}">${canEvolve ? '<span class="fc-token-up" aria-hidden="true">▲</span>' : ''}
        <span class="fc-token-kit" aria-hidden="true">${shirt(L.kitOf(card))}</span><span class="fc-token-ovr" aria-hidden="true">${card.ovr}</span>${flag(card.nation, 'fc-token-flag')}
        <span class="fc-token-plate" aria-hidden="true"><b>${esc(shortName(card))}</b><span><em>${pos}${level === 'exact' ? '' : level === 'near' ? '~' : '!'}</em><span class="fc-chem">${'<i class="on"></i>'.repeat(chem)}${'<i></i>'.repeat(3 - chem)}</span></span></span>
      </button>`;
    }).join('');
    const counts = key => { const tally = {}; cards.forEach(card => { if (card) tally[card[key]] = (tally[card[key]] || 0) + 1; }); return Object.entries(tally).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]); };
    const links = [
      ...counts('nation').map(([code, n]) => `<li>${flag(code)}${esc(nationName(code))} <b>${n}</b></li>`),
      ...counts('era').map(([era, n]) => `<li><span class="fc-era-dot era-${era}"></span>${L.eraLabel(era)} <b>${n}</b></li>`),
      ...counts('club').map(([club, n]) => `<li>${shirt(L.data.clubs[club] || 's 999 fff')}${esc(club)} <b>${n}</b></li>`)
    ].join('');
    return `<div class="fc-squad">
      <div class="fc-squad-bar"><div class="fc-seg" role="group" aria-label="Formation">${formationsHTML}</div><button type="button" data-action="auto" data-key="auto">Best XI</button></div>
      <div class="fc-squad-meter" aria-hidden="true"><span>OVR <b>${rating.ovr}</b></span><span class="fc-meter"><i style="width:${(rating.chem / 33 * 100).toFixed(1)}%"></i></span><span>Chem <b>${rating.chem}</b>/33</span></div>
      <div class="fc-pitch-panel" role="group" aria-label="Starting XI, ${save.formation}"><span class="fc-pitch-lines" aria-hidden="true"><i class="fc-box fc-box-own"></i><i class="fc-box fc-box-opp"></i></span>${slotsHTML}</div>
      <aside class="fc-links" aria-label="Chemistry links"><p class="fc-links-title">Links</p><ul>${links || '<li>Pair players from the same nation, era, or club.</li>'}</ul></aside>
    </div>`;
  }
  function albumView() {
    if (albumSet) return albumSetView();
    const header = `<span></span>${L.eras.map(era => `<span class="fc-album-era">${L.eraLabel(era)}</span>`).join('')}`;
    const rows = L.regions.map(region => `<span class="fc-album-region">${regionIcon(region)}<span>${region === 'WLD' ? 'World' : region}</span></span>` + L.eras.map(era => {
      const list = L.setCards(region, era), have = list.filter(card => owned.has(card.id)).length, done = have === list.length;
      return `<button type="button" class="fc-cell ${done ? 'is-done' : ''}" style="--fill:${Math.round(have / list.length * 100)}%" data-action="album-set" data-value="${region}-${era}" data-key="cell-${region}-${era}" aria-label="${esc(L.regionName(region))} ${era}: ${have} of ${list.length}${done ? ', complete' : ''}"><b>${done ? '✓' : have}</b><span>/${list.length}</span></button>`;
    }).join('')).join('');
    const complete = L.setKeys.filter(key => { const [region, era] = key.split('-'); return L.setCards(region, era).every(card => owned.has(card.id)); }).length;
    return `<div class="fc-album"><p class="fc-album-sum"><b>${owned.size}</b> / ${L.cards.length} cards · <b>${complete}</b> / ${L.setKeys.length} sets</p><div class="fc-album-grid">${header}${rows}</div></div>`;
  }
  function albumSetView() {
    const [region, era] = albumSet, list = L.setCards(region, era).sort((a, b) => b.ovr - a.ovr);
    const have = list.filter(card => owned.has(card.id)).length, done = have === list.length, paid = save.sets.includes(L.setKey(region, era));
    const cards = list.map(card => owned.has(card.id)
      ? `<button type="button" class="fc-card-button" data-action="card" data-value="${card.id}" data-key="card-${card.id}" aria-label="${esc(cardLabel(cardOf(card.id)))}">${cardFace(cardOf(card.id))}</button>`
      : `<button type="button" class="fc-missing" data-action="card" data-value="${card.id}" data-key="card-${card.id}" aria-label="Missing: ${esc(card.name)}, ${card.pos}. Craft for ${L.essence[card.rarity].craft} essence"><span class="fc-missing-shirt" aria-hidden="true">${shirt('s d6d3c8 d6d3c8')}<b>?</b></span><span class="fc-missing-pos" aria-hidden="true">${card.pos}</span><span class="fc-missing-name" aria-hidden="true">${esc(card.name)}</span><span class="fc-missing-cost" aria-hidden="true">${gemIcon} ${L.essence[card.rarity].craft}</span></button>`).join('');
    return `<div class="fc-set">
      <div class="fc-set-head"><button type="button" data-action="album-back" data-key="album-back">← Album</button><p><b>${regionIcon(region)} ${esc(L.regionName(region))} ${L.eraLabel(era)}</b><span>${have} / ${list.length}${done ? ' · Complete' : paid ? '' : ` · Complete for +${L.setBonus}`}</span></p>
      <button type="button" data-action="pack-for" data-value="${region}-${era}" data-key="pack-for">Packs</button></div>
      <div class="fc-card-grid">${cards}</div>
    </div>`;
  }
  function matchView() {
    const rating = myRating();
    if (!rating.complete) return `<div class="fc-match is-blocked"><p class="fc-note">Your XI needs 11 players.</p><button type="button" class="primary" data-action="tab" data-value="squad" data-key="go-squad">Go to Squad</button></div>`;
    offerList ||= L.offers(rating.ovr, ui.difficulty, Math.random);
    const offersHTML = offerList.map((offer, i) => {
      const gap = offer.ovr - rating.ovr;
      const tag = offer.kind === 'classic' ? 'Classic' : gap <= -2 ? 'Easier' : gap >= 2 ? 'Harder' : 'Even';
      const badge = offer.kind === 'classic' ? flag(offer.key[0]) : offer.kind === 'nation' ? regionIcon(offer.key) : `<span class="fc-offer-era era-${offer.key}">${L.eraLabel(offer.key)}</span>`;
      const reward = offer.kind === 'classic' ? `Win: ${esc(packTitle({ nation: offer.key[0], era: offer.key[1] }))} Premium pack` : `Win +${L.matchReward(offer.ovr, 'win', ui.difficulty)}`;
      return `<button type="button" class="fc-offer kind-${offer.kind}" data-action="play" data-value="${i}" data-key="offer-${i}" aria-label="Play ${esc(offer.name)}, OVR ${offer.ovr}, ${offer.formation}, ${tag}. ${reward}">
        <span class="fc-offer-badge">${badge}</span><span class="fc-offer-main"><b>${esc(offer.name)}</b><span>OVR ${offer.ovr} · ${offer.formation}</span></span>
        <span class="fc-offer-side"><span class="fc-offer-tag tag-${tag.toLowerCase()}">${tag}</span><span class="fc-offer-reward">${reward}</span></span>
      </button>`;
    }).join('');
    const record = save.record;
    return `<div class="fc-match">
      <p class="fc-match-sum"><span>Your XI <b>OVR ${rating.ovr}</b> · Chem ${rating.chem}/33 · ${save.formation}</span><span>W ${record.w} · D ${record.d} · L ${record.l}</span></p>
      <div class="fc-offers">${offersHTML}</div>
      <button type="button" class="fc-shuffle" data-action="shuffle" data-key="shuffle">New opponents</button>
    </div>`;
  }
  function pickerSheet() {
    const pos = L.formations[save.formation][picker.slot][0], cards = lineup();
    let list = save.owned.map(cardOf);
    if (picker.fitsOnly) list = list.filter(card => L.fit(card.pos, pos) !== 'off');
    list.sort((a, b) => b.ovr * L.fitMultiplier(b.pos, pos) - a.ovr * L.fitMultiplier(a.pos, pos) || b.ovr - a.ovr);
    const shown = list.slice(0, 150);
    const rows = shown.map(card => {
      const at = save.xi.indexOf(card.id), level = L.fit(card.pos, pos);
      const clash = at < 0 && cards.some((other, j) => other && j !== picker.slot && L.person(other) === L.person(card));
      const tag = at === picker.slot ? 'Current' : at >= 0 ? 'In XI · swap' : clash ? 'Already in XI' : level === 'exact' ? '' : level === 'near' ? 'Nearby' : 'Out of position';
      return `<button type="button" class="fc-row" data-action="assign" data-value="${card.id}" data-key="row-${card.id}" ${clash || at === picker.slot ? 'disabled' : ''} aria-label="${esc(cardLabel(card))}${tag ? ', ' + tag : ''}">
        <span class="fc-row-ovr rarity-${card.rarity}" aria-hidden="true">${card.ovr}<i>${L.rarityInfo[card.rarity].gem}</i></span><span class="fc-row-kit" aria-hidden="true">${shirt(L.kitOf(card))}</span>
        <span class="fc-row-main" aria-hidden="true"><b>${esc(card.name)}</b><span>${flag(card.nation)} ${card.pos} · ${L.eraLabel(card.era)} · ${esc(card.club)}</span></span>
        <span class="fc-row-tag" aria-hidden="true">${tag}</span></button>`;
    }).join('');
    return `<div class="fc-sheet-head"><b id="fc-sheet-title">Choose ${pos}</b>
      <button type="button" data-action="fits" data-key="fits" aria-pressed="${picker.fitsOnly}">Natural fits</button>
      <button type="button" data-action="close" data-key="close">Close</button></div>
      <div class="fc-sheet-body">${rows || '<p class="fc-empty">No players for this position yet. Open packs to find some.</p>'}${list.length > shown.length ? `<p class="fc-empty">Showing the best ${shown.length} of ${list.length}.</p>` : ''}</div>`;
  }
  function careerPath(card) {
    const career = L.careerOf(card), next = owned.has(card.id) ? L.evolutionOf(card)?.target : null;
    if (career.length < 2) return '<p class="fc-note">This is the only version of this player.</p>';
    return `<ol class="fc-career-path" aria-label="Career">${career.map(version => `<li><button type="button" class="fc-career-step${version.id === card.id ? ' is-current' : ''}${owned.has(version.id) ? ' is-owned' : ''}${version === next ? ' is-next' : ''}" data-action="card" data-value="${version.id}" data-key="career-${version.id}" aria-label="${esc(version.club)}, ${version.year}, rated ${version.ovr}${version.id === card.id ? ', this card' : owned.has(version.id) ? ', in your collection' : ''}${version === next ? ', next evolution' : ''}">
      <span class="fc-row-ovr rarity-${version.rarity}" aria-hidden="true">${version.ovr}</span><span class="fc-career-club" aria-hidden="true">${esc(version.club)}</span><small aria-hidden="true">${version.year}</small></button></li>`).join('')}</ol>`;
  }
  function detailSheet() {
    const card = L.byId[detail], have = owned.has(detail);
    const names = card.pos === 'GK' ? L.statNames.keeper : L.statNames.outfield, inXI = save.xi.includes(card.id);
    let actionsHTML;
    if (!have) {
      const cost = L.essence[card.rarity].craft;
      actionsHTML = `<div class="fc-detail-actions"><p class="fc-note">Not in your collection yet. You have ${gemIcon} ${save.essence.toLocaleString('en')} essence.</p>
        <button type="button" class="primary" data-action="craft" data-value="${card.id}" data-key="craft" ${save.essence >= cost ? '' : 'disabled'}>Craft · ${gemIcon} ${cost}</button>
        <div class="fc-evo"><p><b>Career</b></p>${careerPath(card)}</div></div>`;
    } else {
      const { xp, evo, ready } = evoInfo(card.id);
      let evolveHTML = '<p class="fc-note">No better version comes later in this career.</p>';
      if (evo) {
        const target = evo.target, affordable = save.essence >= evo.cost;
        evolveHTML = `<span class="fc-xp" aria-hidden="true"><i style="width:${Math.min(100, xp / evo.xpNeeded * 100).toFixed(0)}%"></i></span>
          <button type="button" class="${ready && affordable ? 'primary' : ''}" data-action="evolve" data-value="${card.id}" data-key="evolve" ${ready && affordable ? '' : 'disabled'}>Evolve into ${esc(target.club)} · ${target.ovr} · ${gemIcon} ${evo.cost}</button>
          <p class="fc-note">${owned.has(target.id) ? `You already have ${esc(target.club)} ${esc(target.name)}.` : xp < evo.xpNeeded ? `${evo.xpNeeded - xp} more XP needed. Players earn XP in your XI.` : affordable ? 'Ready to evolve.' : `${evo.cost - save.essence} more essence needed.`}</p>`;
      }
      const dissolveHTML = inXI ? '<p class="fc-note">Players in your XI cannot be dissolved.</p>'
        : `<button type="button" class="fc-dissolve" data-action="dissolve" data-value="${card.id}" data-key="dissolve" ${owned.size <= 11 ? 'disabled' : ''}>Dissolve · +${L.essence[card.rarity].dissolve} ${gemIcon}</button>`;
      actionsHTML = `<div class="fc-detail-actions"><div class="fc-evo"><p><b>Career</b><span>${evo ? `XP ${Math.min(xp, evo.xpNeeded)} / ${evo.xpNeeded}` : ''}</span></p>${careerPath(card)}${evolveHTML}</div>${dissolveHTML}</div>`;
    }
    const from = evolvedFrom && flash === card.id ? `<p class="fc-evolved-from">Evolved from ${esc(evolvedFrom.club)} ${esc(evolvedFrom.name)} · ${evolvedFrom.ovr}</p>` : '';
    return `<div class="fc-sheet-head"><b id="fc-sheet-title">${esc(card.name)}</b><button type="button" data-action="close" data-key="close">Close</button></div>
      <div class="fc-sheet-body fc-detail">${cardFace(card, `is-big${have ? '' : ' is-ghost'}${flash === card.id ? ' is-flash' : ''}`)}
        <div class="fc-detail-info">${from}<dl class="fc-stats">${names.map((name, i) => `<div class="${card.stats[i] >= 85 ? 'is-high' : card.stats[i] >= 70 ? 'is-mid' : 'is-low'}" style="--v:${card.stats[i]}%"><dt>${name}</dt><dd>${card.stats[i]}</dd></div>`).join('')}</dl>
        <p>${L.rarityInfo[card.rarity].gem} ${L.rarityInfo[card.rarity].name} · ${esc(nationName(card.nation))} · ${L.eraLabel(card.era)} · ${card.year}<br>${esc(card.club)}${inXI ? ' · In your XI' : ''}</p>${actionsHTML}</div>
      </div>`;
  }

  // ---- Lab: evolve players, craft missing cards, dissolve spares ----
  function labRow(card, action, text, bar = '') {
    return `<div class="fc-lab-row"><button type="button" class="fc-lab-card" data-action="card" data-value="${card.id}" data-key="lab-card-${card.id}" aria-label="${esc(cardLabel(card))}">
      <span class="fc-row-ovr rarity-${card.rarity}" aria-hidden="true">${card.ovr}<i>${L.rarityInfo[card.rarity].gem}</i></span><span class="fc-row-kit" aria-hidden="true">${shirt(L.kitOf(card))}</span>
      <span class="fc-row-main" aria-hidden="true"><b>${esc(card.name)}</b><span>${text}</span>${bar}</span></button>${action}</div>`;
  }
  function labView() {
    const modes = [['evolve', 'Evolve'], ['craft', 'Craft'], ['dissolve', 'Dissolve']].map(([id, label]) => `<button type="button" data-action="lab-mode" data-value="${id}" data-key="lab-mode-${id}" aria-pressed="${labMode === id}">${label}</button>`).join('');
    const body = labMode === 'evolve' ? evolveList() : labMode === 'craft' ? craftList() : dissolveList();
    return `<div class="fc-lab"><div class="fc-lab-head"><p class="fc-essence"><span aria-hidden="true">${gemIcon}</span><b>${save.essence.toLocaleString('en')}</b> essence</p><div class="fc-seg" role="group" aria-label="Lab">${modes}</div></div>${body}</div>`;
  }
  function evolveList() {
    const inXI = new Set(save.xi.filter(Boolean));
    const list = save.owned.map(evoInfo).filter(info => info.evo);
    list.sort((a, b) => b.ready - a.ready || inXI.has(b.card.id) - inXI.has(a.card.id) || b.xp / b.evo.xpNeeded - a.xp / a.evo.xpNeeded || b.evo.target.ovr - a.evo.target.ovr);
    const rows = list.map(({ card, xp, evo, ready }) => {
      const target = evo.target, mine = owned.has(target.id);
      const text = `${esc(card.club)} → ${esc(target.club)} ${target.ovr} · ${mine ? 'already owned' : `XP ${Math.min(xp, evo.xpNeeded)}/${evo.xpNeeded}`}${inXI.has(card.id) ? ' · XI' : ''}`;
      const bar = `<span class="fc-xp"><i style="width:${Math.min(100, xp / evo.xpNeeded * 100).toFixed(0)}%"></i></span>`;
      const action = mine ? '<span class="fc-lab-tag">Owned</span>'
        : `<button type="button" class="fc-lab-action${ready ? ' is-ready' : ''}" data-action="evolve" data-value="${card.id}" data-key="evolve-${card.id}" ${ready && save.essence >= evo.cost ? '' : 'disabled'} aria-label="Evolve ${esc(card.club)} ${esc(card.name)} into ${esc(target.club)}, rated ${target.ovr}, for ${evo.cost} essence${ready ? '' : `, needs ${evo.xpNeeded} XP`}">Evolve<small>${gemIcon} ${evo.cost}</small></button>`;
      return labRow(card, action, text, bar);
    }).join('');
    return `<p class="fc-lab-note">A card evolves into the same player's next, better version: Santos Neymar becomes Barcelona Neymar. Play it in your XI for XP (1 per match, 1 for a win, 2 per goal, 1 per assist), then pay essence.</p>
      <div class="fc-lab-list">${rows || '<p class="fc-empty">None of your cards has a better later version yet. Early-career cards come from packs or crafting.</p>'}</div>`;
  }
  function craftList() {
    const eraChips = ['ANY', ...L.eras].map(era => chip('lab-era', era, era === 'ANY' ? 'Any' : L.eraLabel(era), labFilter.era === era, era === 'ANY' ? 'Any era' : era)).join('');
    const nationChips = ['ANY', ...L.regions].map(code => chip('lab-nation', code, regionIcon(code) + `<span>${code === 'ANY' ? 'Any' : code === 'WLD' ? 'World' : code}</span>`, labFilter.nation === code, L.regionName(code))).join('');
    const missing = L.pool(labFilter).filter(card => !owned.has(card.id)).sort((a, b) => b.ovr - a.ovr), shown = missing.slice(0, 60);
    const rows = shown.map(card => {
      const cost = L.essence[card.rarity].craft;
      return labRow(card, `<button type="button" class="fc-lab-action" data-action="craft" data-value="${card.id}" data-key="craft-${card.id}" ${save.essence >= cost ? '' : 'disabled'} aria-label="Craft ${esc(card.name)} for ${cost} essence">Craft<small>${gemIcon} ${cost}</small></button>`,
        `${flag(card.nation)} ${card.pos} · ${L.eraLabel(card.era)} · ${esc(card.club)}`);
    }).join('');
    return `<div class="fc-filter"><span class="fc-filter-label" id="fc-lab-era-label">Era</span><div class="fc-chips" role="group" aria-labelledby="fc-lab-era-label">${eraChips}</div></div>
      <div class="fc-filter"><span class="fc-filter-label" id="fc-lab-nation-label">Nation</span><div class="fc-chips" role="group" aria-labelledby="fc-lab-nation-label">${nationChips}</div></div>
      <div class="fc-lab-list">${rows || '<p class="fc-empty">You have every card in this selection.</p>'}</div>
      ${missing.length > shown.length ? `<p class="fc-empty">Showing the best ${shown.length} of ${missing.length} missing cards. Pick an era or a nation to see more.</p>` : ''}`;
  }
  function dissolveList() {
    const inXI = new Set(save.xi.filter(Boolean));
    const spares = save.owned.filter(id => !inXI.has(id)).map(cardOf).sort((a, b) => a.ovr - b.ovr || a.name.localeCompare(b.name));
    const commons = spares.filter(card => card.rarity === 'common');
    const bulk = commons.length > 1 && owned.size - commons.length >= 11
      ? `<button type="button" class="fc-bulk" data-action="dissolve-commons" data-key="dissolve-commons">Dissolve all ${commons.length} spare Commons · +${commons.length * L.essence.common.dissolve} ${gemIcon}</button>` : '';
    const rows = spares.map(card => labRow(card, `<button type="button" class="fc-lab-action" data-action="dissolve" data-value="${card.id}" data-key="dissolve-${card.id}" ${owned.size <= 11 ? 'disabled' : ''} aria-label="Dissolve ${esc(card.name)} for ${L.essence[L.byId[card.id].rarity].dissolve} essence">Dissolve<small>+${L.essence[L.byId[card.id].rarity].dissolve} ${gemIcon}</small></button>`,
      `${flag(card.nation)} ${card.pos} · ${L.eraLabel(card.era)} · ${esc(card.club)}`)).join('');
    return `<p class="fc-lab-note">Dissolving removes a card from your album for essence. Players in your XI are kept.</p>${bulk}
      <div class="fc-lab-list">${rows || '<p class="fc-empty">No spare cards. Everyone you own is in your XI.</p>'}</div>`;
  }
  // Destructive Lab actions need a second tap within four seconds.
  function confirmFirst(el, key, run) {
    if (armed === key) { clearTimeout(armTimer); armed = null; run(); return; }
    clearTimeout(armTimer);
    armed = key;
    el.textContent = 'Tap again to confirm';
    el.classList.add('is-armed');
    armTimer = setTimeout(() => { armed = null; render(); }, 4000);
  }
  function dissolve(ids) {
    const keep = ids.filter(id => owned.has(id) && !save.xi.includes(id));
    if (!keep.length || owned.size - keep.length < 11) return;
    const gained = keep.reduce((sum, id) => sum + L.essence[L.byId[id].rarity].dissolve, 0);
    keep.forEach(id => { owned.delete(id); delete save.xp[id]; });
    save.owned = save.owned.filter(id => owned.has(id));
    save.essence += gained;
    if (keep.includes(detail)) detail = null;
    persist();
    OGAudio.play('move');
    render(labMode === 'dissolve' && view === 'lab' ? 'lab-mode-dissolve' : null);
    ui.announce(`${keep.length === 1 ? L.byId[keep[0]].name : `${keep.length} cards`} dissolved. +${gained} essence.`);
  }
  function craft(id) {
    const base = L.byId[id];
    if (!base || owned.has(id) || save.essence < L.essence[base.rarity].craft) return;
    save.essence -= L.essence[base.rarity].craft;
    owned.add(id);
    save.owned.push(id);
    const completed = checkSets();
    persist();
    detail = id;
    flash = id;
    OGAudio.play('success');
    render('close');
    ui.announce(`${base.name} crafted.${completed.length ? ` Set complete: +${L.setBonus * completed.length} coins.` : ''}`);
  }
  function evolve(id) {
    const { card, xp, evo, ready } = evoInfo(id);
    if (!owned.has(id) || !ready || save.essence < evo.cost) return;
    const target = evo.target;
    save.essence -= evo.cost;
    owned.delete(id);
    owned.add(target.id);
    save.owned = save.owned.map(other => other === id ? target.id : other);
    save.xi = save.xi.map(other => other === id ? target.id : other);
    delete save.xp[id];
    if (xp > evo.xpNeeded) save.xp[target.id] = xp - evo.xpNeeded;
    const completed = checkSets();
    offerList = null;
    persist();
    detail = target.id;
    flash = target.id;
    evolvedFrom = card;
    OGAudio.play('success');
    render('close');
    ui.announce(`${card.club} ${card.name} evolved into ${target.club} ${target.name}, rated ${target.ovr}.${completed.length ? ` Set complete: +${L.setBonus * completed.length} coins.` : ''}`);
  }

  // ---- Rendering and focus ----
  function focusKey() {
    const active = document.activeElement;
    return board.contains(active) ? active.closest('[data-key]')?.dataset.key || '' : null;
  }
  function restoreFocus(key) {
    if (key == null) return;
    const scope = sheetEl.hidden ? board : sheetEl;
    const target = [...scope.querySelectorAll('[data-key]')].find(el => el.dataset.key === key && !el.disabled && !el.closest('[hidden]'))
      || (sheetEl.hidden ? board.querySelector(`[data-key="tab-${view}"]`) : sheetEl.querySelector('button:not(:disabled)'));
    if (live && !target?.closest('#fc-live')) return liveEl.querySelector('button')?.focus({ preventScroll: true });
    (target || board).focus({ preventScroll: true });
  }
  const renderers = { packs: packsView, squad: squadView, album: albumView, lab: labView, match: matchView };
  function render(key = focusKey()) {
    tabList.hidden = viewEl.hidden = Boolean(live);
    liveEl.hidden = !live;
    tabList.querySelectorAll('[role="tab"]').forEach(tab => {
      const selected = tab.dataset.value === view;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    if (!live) {
      const scroll = viewEl.firstElementChild && viewEl.dataset.view === view ? viewEl.scrollTop : 0;
      viewEl.innerHTML = renderers[view]();
      viewEl.dataset.view = view;
      viewEl.setAttribute('aria-labelledby', 'fc-tab-' + view);
      viewEl.scrollTop = scroll;
    }
    const sheet = !live && (picker ? pickerSheet() : detail ? detailSheet() : '');
    sheetEl.hidden = !sheet;
    sheetEl.innerHTML = sheet || '';
    if (sheet) sheetEl.setAttribute('aria-labelledby', 'fc-sheet-title');
    viewEl.inert = tabList.inert = Boolean(sheet);
    updateStats();
    updateControls();
    restoreFocus(key);
    flash = evolvedFrom = null;
  }
  function updateStats() {
    const rating = myRating();
    $('coins').textContent = save.coins.toLocaleString('en');
    $('ovr').textContent = rating.ovr || '–';
    $('chem').textContent = rating.chem;
  }
  function updateControls() {
    pauseButton.disabled = !live || live.done;
    restartButton.disabled = !live || live.done;
  }
  function setView(next) {
    view = next;
    picker = detail = null;
    if (next !== 'album') albumSet = null;
    render(`tab-${next}`);
  }

  // ---- Packs ----
  function checkSets() {
    const done = [];
    for (const key of L.setKeys) {
      if (save.sets.includes(key)) continue;
      const [region, era] = key.split('-');
      if (L.setCards(region, era).every(card => owned.has(card.id))) { save.sets.push(key); save.coins += L.setBonus; done.push(key); }
    }
    return done;
  }
  // Ownership and coins change as soon as a pack opens; revealing is presentation.
  function openPack(tierId, packFilter, free = false) {
    const pack = L.packs[tierId];
    if (!free && save.coins < pack.cost) return;
    const drawn = L.openPack(tierId, packFilter, Math.random);
    if (!drawn.length) return;
    if (!free) save.coins -= pack.cost;
    const results = drawn.map(card => {
      const isNew = !owned.has(card.id), value = L.rarityInfo[card.rarity].value, essence = L.essence[card.rarity].duplicate;
      if (isNew) { owned.add(card.id); save.owned.push(card.id); } else { save.coins += value; save.essence += essence; }
      return { card, isNew, value, essence };
    });
    save.packs++;
    const completed = checkSets();
    persist();
    opening = { tier: tierId, filter: { ...packFilter }, results, revealed: new Set(), completed, free };
    view = 'packs';
    OGAudio.play('move');
    render('flip-0');
    ui.announce(`${packTitle(packFilter)} ${pack.name} pack opened. ${results.length} cards face down.`);
  }
  function reveal(index) {
    if (!opening || opening.revealed.has(index)) return;
    opening.revealed.add(index);
    const result = opening.results[index], button = viewEl.querySelector(`[data-key="flip-${index}"]`);
    if (button) {
      button.classList.add('is-open');
      button.style.setProperty('--delay', '0s');
      button.dataset.action = 'card';
      button.dataset.value = result.card.id;
      button.setAttribute('aria-label', `${cardLabel(result.card)}, ${result.isNew ? 'new' : `duplicate, +${result.value} coins`}`);
    }
    OGAudio.play(result.card.rarity === 'legend' ? 'success' : 'flip');
    ui.announce(`${result.card.name}, ${result.card.ovr} ${result.card.pos}, ${L.rarityInfo[result.card.rarity].name}${result.isNew ? '' : ', duplicate'}.`);
    if (opening.revealed.size === opening.results.length) {
      const actions = $('fc-opening-actions'), refocus = actions?.contains(document.activeElement);
      if (actions) actions.innerHTML = openingSummary();
      if (refocus) actions.querySelector('button')?.focus({ preventScroll: true });
    }
  }
  function revealAll() {
    if (!opening) return;
    let order = 0;
    opening.results.forEach((_, i) => {
      if (opening.revealed.has(i)) return;
      viewEl.querySelector(`[data-key="flip-${i}"]`)?.style.setProperty('--delay', `${order++ * .12}s`);
    });
    const best = opening.results[opening.results.length - 1];
    opening.results.forEach((_, i) => { if (!opening.revealed.has(i)) { opening.revealed.add(i); revealVisual(i); } });
    OGAudio.play(best.card.rarity === 'legend' ? 'success' : 'flip');
    ui.announce(opening.results.map(result => `${result.card.name} ${result.card.ovr}`).join(', ') + '.');
    const actions = $('fc-opening-actions');
    if (actions) { actions.innerHTML = openingSummary(); actions.querySelector('button')?.focus({ preventScroll: true }); }
  }
  function revealVisual(index) {
    const result = opening.results[index], button = viewEl.querySelector(`[data-key="flip-${index}"]`);
    if (!button) return;
    button.classList.add('is-open');
    button.dataset.action = 'card';
    button.dataset.value = result.card.id;
    button.setAttribute('aria-label', `${cardLabel(result.card)}, ${result.isNew ? 'new' : `duplicate, +${result.value} coins`}`);
  }

  // ---- Squad ----
  function assign(cardId) {
    const cards = lineup(), card = L.byId[cardId], slot = picker.slot, at = save.xi.indexOf(cardId);
    if (at === slot) return;
    if (at >= 0) [save.xi[at], save.xi[slot]] = [save.xi[slot], save.xi[at]];
    else if (cards.some((other, j) => other && j !== slot && L.person(other) === L.person(card))) return;
    else save.xi[slot] = cardId;
    picker = null;
    offerList = null;
    persist();
    OGAudio.play('move');
    render(`slot-${slot}`);
    const rating = myRating();
    ui.announce(`${card.name} in at ${L.formations[save.formation][slot][0]}. OVR ${rating.ovr}, chemistry ${rating.chem}.`);
  }
  function setFormation(name) {
    if (!L.formations[name] || name === save.formation) return;
    const players = lineup().filter(Boolean);
    save.formation = name;
    save.xi = L.bestXI(players, name).map(card => card ? card.id : null);
    offerList = null;
    persist();
    render(`formation-${name}`);
  }
  function autoPick() {
    save.xi = L.bestXI(save.owned.map(cardOf), save.formation).map(card => card ? card.id : null);
    offerList = null;
    persist();
    OGAudio.play('move');
    render('auto');
    const rating = myRating();
    ui.announce(`Best XI picked. OVR ${rating.ovr}, chemistry ${rating.chem}.`);
  }

  // ---- Live match: simulation from FootballLogic, drawn on the pitch canvas ----
  const other = side => side === 'home' ? 'away' : 'home';
  const keeperOf = side => L.formations[live.match[side].formation].findIndex(([pos]) => pos === 'GK');
  function spot(side, slot) {
    const [pos, x, y] = L.formations[live.match[side].formation][slot];
    let u = .05 + y * .5 + (pos === 'GK' ? 0 : live.push[side]), v = .1 + x * .8;
    if (!reduced()) {
      const t = live.time + slot * 1.7 + (side === 'home' ? 0 : 3);
      u += Math.sin(t * .9) * .008;
      v += Math.cos(t * .7) * .012;
    }
    return side === 'home' ? { u, v } : { u: 1 - u, v: 1 - v };
  }
  const where = point => point.side ? spot(point.side, point.slot) : point;
  function kickOff(opponent) {
    if (live) cancelAnimationFrame(live.frame);
    const mine = { name: 'You', lineup: lineup(), formation: save.formation };
    const theirs = { name: opponent.name, lineup: opponent.lineup, formation: opponent.formation, boost: L.difficultyBoost[ui.difficulty] || 0 };
    live = {
      opponent, ids: save.xi.slice(), difficulty: ui.difficulty, match: L.createMatch(mine, theirs), rng: Math.random, clock: 0, speed: matchSpeed,
      phase: 'flow', paused: false, done: false, shown: [0, 0], possession: 'home', carrier: null, ball: { u: .5, v: .5 },
      path: null, push: { home: 0, away: 0 }, flash: null, half: false, time: 0, wait: 0, then: null, frame: 0, last: 0
    };
    picker = detail = null;
    ui.hideOverlay();
    ui.setPaused(false);
    $('fc-away').textContent = opponent.name;
    startPlay('home');
    updateScore();
    updateClock();
    updateLiveButtons();
    setCommentary(`Kick-off against ${opponent.name}.`);
    render('ment-0');
    ui.announce(`Kick-off. You against ${opponent.name}, OVR ${opponent.ovr}.`);
    live.last = performance.now();
    live.frame = requestAnimationFrame(tick);
  }
  function startPlay(side) {
    live.ball = { u: .5, v: .5 };
    live.possession = side;
    const slots = L.formations[live.match[side].formation];
    live.carrier = { side, slot: Math.max(0, slots.findIndex(([pos]) => pos === 'ST' || pos === 'AM')) };
    live.path = null;
  }
  function setCommentary(text) { $('fc-commentary').textContent = text; }
  const scoreText = () => `You ${live.shown[0]}, ${live.opponent.name} ${live.shown[1]}`;
  function updateScore() { $('fc-score').textContent = `${live.shown[0]}–${live.shown[1]}`; }
  function updateClock() { $('fc-clock').textContent = `${Math.min(90, live.match.minute)}′`; }
  function updateLiveButtons() {
    liveEl.querySelectorAll('[data-action="mentality"]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.value) === live.match.mentality)));
    const speed = $('fc-speed');
    speed.textContent = `${live.speed}×`;
    speed.setAttribute('aria-label', `Match speed ${live.speed}×`);
  }
  function wait(seconds, then) {
    live.phase = 'wait';
    live.wait = seconds / Math.sqrt(live.speed);
    live.then = then;
  }
  function nextPass() {
    if (Math.random() < .18) live.possession = other(live.possession);
    const side = live.possession, team = live.match[side], slots = L.formations[team.formation];
    const weights = { GK: .2, CB: .7, RB: 1, LB: 1, DM: 1.6, CM: 2, AM: 2, RW: 1.6, LW: 1.6, ST: 1.2 };
    const options = slots.map(([pos], slot) => [slot, live.carrier?.side === side && live.carrier.slot === slot ? 0 : weights[pos]]);
    let roll = Math.random() * options.reduce((sum, [, w]) => sum + w, 0), slot = 0;
    for (const [i, w] of options) { roll -= w; if (roll < 0) { slot = i; break; } }
    live.path = { from: { ...live.ball }, points: [{ side, slot }], index: 0, t: 0, dur: .62 / Math.sqrt(live.speed) };
  }
  function advancePath(dt) {
    const path = live.path;
    path.t += dt / path.dur;
    const to = where(path.points[path.index]), k = Math.min(1, path.t), ease = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    live.ball = { u: path.from.u + (to.u - path.from.u) * ease, v: path.from.v + (to.v - path.from.v) * ease };
    if (path.t < 1) return;
    const reached = path.points[path.index];
    if (reached.side) live.carrier = reached;
    path.index++;
    path.t = 0;
    path.from = { ...live.ball };
    if (path.index >= path.points.length) { live.path = null; path.done?.(); }
  }
  function startEvent(event) {
    live.phase = 'event';
    live.possession = event.side;
    const attackingUp = event.side === 'home', goalU = attackingUp ? 1 : 0, defending = other(event.side);
    const points = event.chain.map(slot => ({ side: event.side, slot }));
    const wide = (Math.random() < .5 ? -1 : 1);
    const ends = {
      goal: { u: attackingUp ? .995 : .005, v: .5 + (Math.random() - .5) * .07 },
      miss: { u: goalU, v: .5 + wide * (.1 + Math.random() * .08) },
      post: { u: goalU, v: .5 + wide * .062 },
      save: { side: defending, slot: event.other ?? keeperOf(defending) },
      tackle: { side: defending, slot: event.other ?? 1 }
    };
    points.push(ends[event.type]);
    setCommentary(event.chain.map(slot => live.match[event.side].lineup[slot].name).join(' → ') + ' …');
    live.path = { from: { ...live.ball }, points, index: 0, t: 0, dur: .45 / Math.sqrt(live.speed), done: () => resolveEvent(event) };
  }
  function resolveEvent(event) {
    setCommentary(`${event.minute}′ ${event.text}`);
    const defending = other(event.side);
    if (event.type === 'goal') {
      live.shown[event.side === 'home' ? 0 : 1]++;
      updateScore();
      live.flash = { text: 'GOAL', side: event.side, t: 1.8 };
      OGAudio.play(event.side === 'home' ? 'success' : 'failure');
      ui.announce(`${event.minute} minutes. ${event.text} ${scoreText()}.`);
      wait(1.6, () => { startPlay(defending); afterMinute(); });
      return;
    }
    live.possession = defending;
    if (event.type === 'miss' || event.type === 'post') {
      live.carrier = { side: defending, slot: keeperOf(defending) };
      live.ball = spot(defending, live.carrier.slot);
    } else live.carrier = { side: defending, slot: event.other };
    if (event.type === 'post' || event.type === 'save') OGAudio.play('hit');
    wait(.5, afterMinute);
  }
  function afterMinute() {
    if (live.match.finished) return finish();
    if (live.match.minute === 45 && !live.half) {
      live.half = true;
      setCommentary(`Half-time. ${scoreText()}.`);
      ui.announce(`Half-time. ${scoreText()}.`);
      live.flash = { text: 'HALF-TIME', side: null, t: 1.6 };
      wait(1.6, () => startPlay('away'));
      return;
    }
    live.phase = 'flow';
  }
  function step(dt) {
    live.time += dt;
    for (const side of ['home', 'away']) {
      const target = live.possession === side ? .1 : -.03;
      live.push[side] += (target - live.push[side]) * Math.min(1, dt * 2);
    }
    if (live.flash && (live.flash.t -= dt) <= 0) live.flash = null;
    if (live.path) advancePath(dt);
    if (live.done) return;
    if (live.phase === 'flow') {
      live.clock += dt * 2.4 * live.speed;
      if (live.clock >= live.match.minute + 1) {
        const event = L.playMinute(live.match, live.rng);
        live.clock = live.match.minute;
        updateClock();
        if (event) startEvent(event);
        else afterMinute();
      }
      if (live && !live.done && live.phase === 'flow' && !live.path) nextPass();
    } else if (live.phase === 'wait' && (live.wait -= dt) <= 0) {
      const then = live.then;
      live.phase = 'flow';
      live.then = null;
      then?.();
    }
  }
  function tick(now) {
    if (!live) return;
    live.frame = 0;
    if (live.paused || live.done || document.hidden) return;
    const dt = Math.min(.1, Math.max(0, (now - live.last) / 1000));
    live.last = now;
    step(dt);
    pitchView.draw();
    if (live && !live.done && !live.paused) live.frame = requestAnimationFrame(tick);
  }
  function togglePause() {
    if (!live || live.done) return;
    live.paused = !live.paused;
    ui.setPaused(live.paused);
    if (live.paused) {
      cancelAnimationFrame(live.frame);
      live.frame = 0;
      ui.showOverlay('Paused', `${live.match.minute}′ · ${scoreText()}`, 'Resume', togglePause);
    } else {
      ui.hideOverlay();
      live.last = performance.now();
      live.frame = requestAnimationFrame(tick);
    }
  }
  function skip() {
    if (!live || live.done) return;
    L.simulate(live.match, live.rng);
    live.path = null;
    live.flash = null;
    finish();
  }
  function finish() {
    if (!live || live.done) return;
    live.done = true;
    cancelAnimationFrame(live.frame);
    live.frame = 0;
    live.shown = [...live.match.score];
    updateScore();
    updateClock();
    pitchView.draw();
    const [goals, against] = live.match.score, opponent = live.opponent;
    const outcome = goals > against ? 'win' : goals < against ? 'loss' : 'draw';
    const coins = L.matchReward(opponent.ovr, outcome, live.difficulty, goals);
    save.coins += coins;
    save.record[outcome[0]]++;
    const xp = L.matchXP(live.match), gained = L.matchEssence[outcome];
    let ready = 0;
    live.ids.forEach((id, slot) => {
      if (!id || !owned.has(id)) return;
      const before = evoInfo(id).ready;
      save.xp[id] = Math.min(9999, (save.xp[id] || 0) + xp[slot]);
      if (!before && evoInfo(id).ready) ready++;
    });
    save.essence += gained;
    persist();
    updateStats();
    live.reward = opponent.kind === 'classic' && outcome === 'win' ? { nation: opponent.key[0], era: opponent.key[1] } : null;
    const title = { win: 'Win', draw: 'Draw', loss: 'Loss' }[outcome] + ` ${goals}–${against}`;
    const message = `${opponent.name} · +${coins} coins · +${gained} essence` + (ready ? ` · ${ready} ready to evolve` : '') + (live.reward ? ` · ${packTitle(live.reward)} Premium pack` : '');
    setCommentary(`Full time. ${scoreText()}.`);
    OGAudio.play(outcome === 'win' ? 'success' : outcome === 'loss' ? 'failure' : 'flip');
    updateControls();
    ui.showOverlay(title, message, live.reward ? 'Open pack' : 'Continue', () => endMatch());
  }
  function endMatch() {
    const reward = live?.reward;
    stopLive();
    if (reward) openPack('premium', reward, true);
    else setView('match');
  }
  function stopLive() {
    if (!live) return;
    cancelAnimationFrame(live.frame);
    live = null;
    offerList = null;
    ui.hideOverlay();
    ui.setPaused(false);
    pitchView.draw();
  }
  function drawPitch(ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    if (!live || !w || !h) return;
    const horizontal = w >= h, small = Math.min(w, h), m = Math.max(8, small * .05);
    const len = (horizontal ? w : h) - 2 * m, wid = (horizontal ? h : w) - 2 * m;
    const P = (u, v) => horizontal ? [m + u * len, m + v * wid] : [m + v * wid, m + (1 - u) * len];
    const box = (u1, v1, u2, v2) => { const [x1, y1] = P(u1, v1), [x2, y2] = P(u2, v2); return [Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)]; };
    ctx.fillStyle = '#6d935f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#77a068';
    for (let i = 0; i < 12; i += 2) ctx.fillRect(...box(i / 12, 0, (i + 1) / 12, 1));
    ctx.strokeStyle = 'rgba(255,255,255,.72)';
    ctx.lineWidth = Math.max(1, small * .006);
    ctx.strokeRect(...box(0, 0, 1, 1));
    ctx.beginPath(); ctx.moveTo(...P(.5, 0)); ctx.lineTo(...P(.5, 1)); ctx.stroke();
    ctx.beginPath(); ctx.arc(...P(.5, .5), wid * .14, 0, Math.PI * 2); ctx.stroke();
    for (const end of [0, 1]) {
      const inward = end ? -1 : 1;
      ctx.strokeRect(...box(end, .22, end + inward * .16, .78));
      ctx.strokeRect(...box(end, .37, end + inward * .055, .63));
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      const [gx, gy, gw, gh] = box(end, .44, end - inward * .02, .56);
      ctx.fillRect(gx, gy, Math.max(gw, 2), Math.max(gh, 2));
    }
    const r = Math.max(4.5, small * .028);
    for (const side of ['away', 'home']) {
      const team = live.match[side], slots = L.formations[team.formation];
      slots.forEach(([pos], slot) => {
        const [x, y] = P(...Object.values(spot(side, slot)));
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = pos === 'GK' ? (side === 'home' ? '#e7b54a' : '#8fc7b9') : side === 'home' ? homeColor : awayColor;
        ctx.fill();
        ctx.lineWidth = Math.max(1.2, r * .28);
        ctx.strokeStyle = live.carrier?.side === side && live.carrier.slot === slot ? '#fff' : 'rgba(255,255,255,.55)';
        ctx.stroke();
      });
    }
    const [bx, by] = P(live.ball.u, live.ball.v);
    ctx.beginPath(); ctx.arc(bx + r * .2, by + r * .25, r * .55, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fill();
    ctx.beginPath(); ctx.arc(bx, by, r * .55, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.lineWidth = Math.max(1, r * .16); ctx.strokeStyle = '#252921'; ctx.stroke();
    const carrier = live.carrier && live.match[live.carrier.side].lineup[live.carrier.slot];
    if (carrier && !live.flash) {
      const size = Math.max(10, Math.min(14, small * .035));
      ctx.font = `700 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
      const text = shortName(carrier), tw = ctx.measureText(text).width + size;
      let lx = Math.min(w - tw - 4, Math.max(4, bx - tw / 2)), ly = by - r * 1.4 - size * 1.5;
      if (ly < 4) ly = by + r * 1.4;
      ctx.fillStyle = live.carrier.side === 'home' ? homeColor : awayColor;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(lx, ly, tw, size * 1.45, size * .4); else ctx.rect(lx, ly, tw, size * 1.45);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, lx + size / 2, ly + size * .74);
    }
    if (live.flash) {
      const size = Math.min(w / (live.flash.text.length * .62), small * .2);
      ctx.font = `800 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = reduced() ? 1 : Math.min(1, live.flash.t * 2);
      ctx.lineWidth = size * .14;
      ctx.strokeStyle = '#fff';
      ctx.strokeText(live.flash.text, w / 2, h / 2);
      ctx.fillStyle = live.flash.side === 'home' ? homeColor : live.flash.side === 'away' ? awayColor : '#252921';
      ctx.fillText(live.flash.text, w / 2, h / 2);
      ctx.globalAlpha = 1;
      ctx.textAlign = 'start';
    }
  }

  // ---- Shared shell callbacks ----
  // Restart replays a live match. A difficulty change ends it and draws new opponents.
  function restart() {
    if (ui.difficulty !== lastDifficulty) {
      lastDifficulty = ui.difficulty;
      if (live) { stopLive(); view = 'match'; }
      offerList = null;
      render();
      ui.announce(`${ui.difficulty[0].toUpperCase() + ui.difficulty.slice(1)} difficulty. New opponents ready.`);
      return;
    }
    if (live?.done) endMatch();
    else if (live) kickOff(live.opponent);
  }
  function closeSheet() {
    const key = picker ? `slot-${picker.slot}` : detail ? (opening ? `flip-${opening.results.findIndex(result => result.card.id === detail)}` : `card-${detail}`) : null;
    picker = detail = null;
    render(key);
  }
  function escape() {
    if (picker || detail) closeSheet();
    else if (live && !live.done) togglePause();
  }
  const actions = {
    tab: el => setView(el.dataset.value),
    era: el => { filter.era = el.dataset.value; render(); },
    nation: el => { filter.nation = el.dataset.value; render(); },
    tier: el => { tier = el.dataset.value; render(); },
    open: () => openPack(tier, filter),
    'open-again': () => openPack(opening.tier, opening.filter),
    flip: el => reveal(Number(el.dataset.value)),
    'reveal-all': revealAll,
    'opening-done': () => { opening = null; render('open'); },
    card: el => { detail = el.dataset.value; render('close'); },
    formation: el => setFormation(el.dataset.value),
    auto: autoPick,
    slot: el => { picker = { slot: Number(el.dataset.value), fitsOnly: true }; render('close'); },
    fits: () => { picker.fitsOnly = !picker.fitsOnly; render('fits'); },
    assign: el => assign(el.dataset.value),
    close: closeSheet,
    'album-set': el => { albumSet = el.dataset.value.split('-'); render('album-back'); },
    'album-back': () => { const key = `cell-${albumSet.join('-')}`; albumSet = null; render(key); },
    'pack-for': el => { const [nation, era] = el.dataset.value.split('-'); filter = { nation, era }; opening = null; setView('packs'); },
    play: el => { const offer = offerList?.[Number(el.dataset.value)]; if (offer && myRating().complete) kickOff(offer); },
    shuffle: () => { offerList = null; render('shuffle'); },
    mentality: el => { if (!live || live.done) return; live.match.mentality = Number(el.dataset.value); updateLiveButtons(); },
    speed: () => { if (!live) return; live.speed = matchSpeed = live.speed === 4 ? 1 : live.speed * 2; updateLiveButtons(); },
    skip,
    'lab-mode': el => { labMode = el.dataset.value; render(`lab-mode-${labMode}`); },
    'lab-era': el => { labFilter.era = el.dataset.value; render(); },
    'lab-nation': el => { labFilter.nation = el.dataset.value; render(); },
    evolve: el => evolve(el.dataset.value),
    craft: el => craft(el.dataset.value),
    dissolve: el => confirmFirst(el, 'dissolve-' + el.dataset.value, () => dissolve([el.dataset.value])),
    'dissolve-commons': el => confirmFirst(el, 'commons', () => {
      const inXI = new Set(save.xi.filter(Boolean));
      dissolve(save.owned.filter(id => !inXI.has(id) && L.byId[id].rarity === 'common'));
    })
  };
  board.addEventListener('click', event => {
    const target = event.target.closest('[data-action]');
    if (!target || !board.contains(target) || target.disabled) return;
    actions[target.dataset.action]?.(target);
  });
  // Arrow keys move between tabs, chips, and segmented buttons within a group.
  board.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    const group = event.target.closest('.fc-tabs, .fc-chips, .fc-seg, .fc-tiers');
    if (!group) return;
    const items = [...group.querySelectorAll('button:not(:disabled)')], index = items.indexOf(event.target);
    if (index < 0) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
    items[next].focus();
    if (group.classList.contains('fc-tabs')) items[next].click();
  });
  let tilted = null;
  function tilt(card, x, y) {
    if (tilted && tilted !== card) { tilted.classList.remove('is-tilting'); ['--rx', '--ry', '--mx', '--my'].forEach(name => tilted.style.removeProperty(name)); }
    tilted = card;
    if (!card) return;
    const box = card.getBoundingClientRect(), px = (x - box.left) / box.width, py = (y - box.top) / box.height;
    card.classList.add('is-tilting');
    card.style.setProperty('--rx', ((.5 - py) * 16).toFixed(2) + 'deg');
    card.style.setProperty('--ry', ((px - .5) * 20).toFixed(2) + 'deg');
    card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
    card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
  }
  board.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduced()) return;
    const host = event.target.closest('.fc-card-button, .fc-flip.is-open, .fc-detail .fc-card');
    tilt(host ? (host.matches('.fc-card') ? host : host.querySelector('.fc-card')) : null, event.clientX, event.clientY);
  });
  board.addEventListener('pointerleave', () => tilt(null));

  let resetTimer = 0;
  resetButton.addEventListener('click', () => {
    if (!resetTimer) {
      resetButton.textContent = 'Tap again to reset';
      resetTimer = setTimeout(() => { resetTimer = 0; resetButton.textContent = 'Reset club'; }, 4000);
      return;
    }
    clearTimeout(resetTimer);
    resetTimer = 0;
    resetButton.textContent = 'Reset club';
    stopLive();
    save = freshSave();
    owned = new Set(save.owned);
    opening = picker = detail = albumSet = offerList = null;
    view = 'squad';
    persist();
    render(null);
    ui.announce('New club. A starter XI has signed.');
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && live && !live.paused && !live.done) togglePause(); });
  window.addEventListener('blur', () => { if (live && !live.paused && !live.done) togglePause(); });
  OGInput.bind({ surface: board, pause: escape, restart, swipe: false });
  // A host page that keeps a copy of the club elsewhere offers it here once it
  // has loaded (detail: the stored save, or null). The newer copy wins.
  window.addEventListener('football-cards:remote-save', event => {
    const remote = normalize(event.detail);
    if (remote && remote.savedAt > save.savedAt) {
      if (live) return;
      save = remote;
      owned = new Set(save.owned);
      opening = picker = detail = albumSet = offerList = null;
      persist(false);
      render(null);
      ui.announce('Your saved club has been restored.');
    } else if (!remote || save.savedAt > remote.savedAt) persist(false);
  });
  persist(false);
  render(null);
  // Tells a host page the game is listening for a remote copy.
  window.dispatchEvent(new Event('football-cards:ready'));
})();
