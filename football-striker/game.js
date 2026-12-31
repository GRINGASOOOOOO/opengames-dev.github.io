(() => {
  const PSI = StrikerPsIcons, L = StrikerLogic, A = StrikerArt, D = StrikerDrills, MG = StrikerMinigames, WD = StrikerWorld, SH = StrikerShop, F = StrikerFont, MT = StrikerMatch, C = A.C;
  // The game draws into a fixed 640×360 pixel buffer; CSS scales it with crisp pixels.
  const W = 640, H = 360;
  const SAVE_KEY = 'football-striker:career';
  // The career you replaced last (new career or loaded code), and any save this version could not read: never thrown away.
  const BACKUP_KEY = 'football-striker:career-backup', KEPT_KEY = 'football-striker:career-unreadable';
  const clamp = L.clamp;
  const canvas = document.getElementById('board');
  canvas.width = W; canvas.height = H;
  const playArea = canvas.parentElement;
  const statOvr = document.getElementById('ovr'), statLevel = document.getElementById('level'), statWeek = document.getElementById('week');
  const ctx = canvas.getContext('2d');
  let buttons = [], focusId = null, hoverId = null, keyboardMode = false;
  let career = null, scr = { name: 'title' }, match = null, paused = false, now = 0, last = 0, frameId = 0, toastMsg = null, banner = null, changedAt = 0;
  // Open-world state: the generated city, the player (on foot or driving), camera, people to talk to, and the open dialog.
  let world = null, pl = null, npcs = [], dialog = null, joy = null, moveTarget = null, saveTimer = 0, promptKey = '';
  const cam = { x: 0, y: 0 };
  const held = { left: false, right: false, up: false, down: false, run: false, shoot: false };
  const holdPointers = new Map();
  let dragPointer = null;
  const ui = OG.createUI({ restart, togglePause });

  const FIRST = ['Leo', 'Kai', 'Sami', 'Noah', 'Theo', 'Iker', 'Rafa', 'Yusuf', 'Malik', 'Joao', 'Enzo', 'Luca', 'Arda', 'Kenji', 'Mateus', 'Ollie', 'Femi', 'Zayn', 'Hugo', 'Nico', 'Ade', 'Remy', 'Tomas', 'Ji-ho', 'Amara', 'Tariq'];
  const LAST = ['Silva', 'Okafor', 'Moreno', 'Bakker', 'Rossi', 'Fischer', 'Dubois', 'Tanaka', 'Kim', 'Haddad', 'Mensah', 'Costa', 'Novak', 'Walker', 'Diaz', 'Sow', 'Benali', 'Park', 'Hughes', 'Ferreira'];
  const SHORT_NAME = { USA: 'USA', KOR: 'S. Korea', NED: 'Netherlands' };
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const randomName = () => pick(FIRST) + ' ' + pick(LAST);
  const ord = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  const money = SH.money;
  // What activities cost. Hours pass only when you do something; walking and driving are free.
  const COST = { lesson: [2, 30], training: [2, 20], pickup: [1, 15], gym: [1.5, 25], keepy: [.5, 8], crossbar: [.5, 8], volley: [1, 12], quiz: [1, 0], run: [.5, 12] };
  const TAXI = 20, HOTEL = 90;
  const PLACE = { home: 'Home', hotel: 'Hotel', stadium: 'Stadium', training: 'Training ground', office: "Manager's office", cafe: 'Café', sport: 'Pro Sport', barber: 'Barber', museum: 'Football Museum', airport: 'Airport', gym: 'Gym', trainpitch: 'training ground', park: 'park', track: 'running track', beach: 'beach', fashion: 'Atelier', jeweller: 'Lumière', tech: 'TechZone', cars: 'AutoCity Motors', estate: 'Prime Estates', market: 'FreshMart', restaurant: 'restaurant', physio: 'Physio clinic', bank: 'Bank', agency: 'Sports agency', tv: 'TV studio' };

  // ---------- Saving ----------
  // The career's own content, without its save time (to tell a real change from a repeat save).
  const bodyOf = c => { const { savedAt, ...rest } = c; void savedAt; return JSON.stringify(rest); };
  let lastBody = '';
  function save() {
    if (!career) return;
    if (pl && world && !pl.car) Object.assign(career.world, { x: Math.round(pl.x), y: Math.round(pl.y), dir: pl.dir });
    const body = bodyOf(career);
    if (body !== lastBody || !career.savedAt) { career.savedAt = Date.now(); lastBody = body; }
    const json = JSON.stringify(career);
    OG.storage.set(SAVE_KEY, json);
    announceSave(json);
    syncStats();
  }
  // A page host that keeps saves somewhere else as well (the claude.ai page keeps them in your Claude
  // account) listens for each save, and can hand a newer career back with a football-striker:load event.
  function announceSave(json) { try { window.dispatchEvent(new CustomEvent('football-striker:saved', { detail: json })); } catch { /* no events: nothing to tell */ } }
  let cloud = null, cloudWait = 0;
  function load() { return L.validate(OG.storage.get(SAVE_KEY, '')); }
  // Some browser views (private windows, embedded previews) refuse to store anything.
  const storageOK = (() => {
    try { const k = 'opengames:football-striker:probe'; localStorage.setItem(k, '1'); const ok = localStorage.getItem(k) === '1'; localStorage.removeItem(k); return ok; } catch { return false; }
  })();
  let unreadable = false;
  function keepBackup() { const raw = OG.storage.get(SAVE_KEY, ''); if (raw && L.validate(raw)) OG.storage.set(BACKUP_KEY, raw); }

  // ---------- Save codes: move a career to a new version of the game or another device ----------
  const CODE = 'FS1:', CODE_Z = 'FSZ1:';
  const toB64 = bytes => { let out = ''; for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(out); };
  const fromB64 = str => Uint8Array.from(atob(str), ch => ch.charCodeAt(0));
  const squeeze = (bytes, Stream) => new Response(new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'))).arrayBuffer().then(b => new Uint8Array(b));
  async function encodeSave(c) {
    const bytes = new TextEncoder().encode(JSON.stringify(c));
    let body = CODE + toB64(bytes);
    if (typeof CompressionStream === 'function') { try { body = CODE_Z + toB64(await squeeze(bytes, CompressionStream)); } catch { /* plain code instead */ } }
    return `Football Striker save · ${c.name} · ${c.playPos} · ${L.ovr(c)} OVR · season ${L.seasonLabel(c.season)} week ${c.week}\n${body}`;
  }
  // Accepts a save code (with or without its title line) or a raw save.
  async function decodeSave(text) {
    const t = String(text || '').trim();
    if (t.startsWith('{')) return L.validate(t);
    const flat = t.replace(/\s+/g, ''), z = flat.indexOf(CODE_Z), plain = flat.indexOf(CODE);
    if (z >= 0) {
      if (typeof DecompressionStream !== 'function') throw new Error('old browser');
      return L.validate(new TextDecoder().decode(await squeeze(fromB64(flat.slice(z + CODE_Z.length)), DecompressionStream)));
    }
    if (plain >= 0) return L.validate(new TextDecoder().decode(fromB64(flat.slice(plain + CODE.length))));
    return null;
  }
  function syncStats() {
    statOvr.textContent = career ? String(L.ovr(career)) : '–';
    statLevel.textContent = career ? String(career.level) : '–';
    statWeek.textContent = career ? `${Math.min(career.week, L.seasonLength(career))}/${L.seasonLength(career)}` : '–';
  }

  // ---------- Drawing helpers (pixel font) ----------
  function fit(str, size, max) {
    if (!max || F.measure(str, size) <= max) return str;
    while (str.length > 1 && F.measure(str + '…', size) > max) str = str.slice(0, -1);
    return str + '…';
  }
  function text(str, x, y, o = {}) {
    const size = o.size || 13;
    str = fit(String(str), size, o.max);
    const w = F.measure(str, size);
    const px = Math.round(x - (o.align === 'center' ? w / 2 : o.align === 'right' ? w : 0)), py = Math.round(y);
    if (o.shadow) F.draw(ctx, str, px + 1, py + 1, { size, color: o.shadow });
    F.draw(ctx, str, px, py, { size, color: o.color || C.ink, bold: (o.weight || 400) >= 800 });
    return w;
  }
  function lines(str, width, size = 13) {
    const out = [];
    let line = '';
    for (const word of String(str).split(' ')) {
      const test = line ? line + ' ' + word : word;
      if (F.measure(test, size) > width && line) { out.push(line); line = word; } else line = test;
    }
    if (line) out.push(line);
    return out;
  }
  function wrap(str, x, y, width, lh, o = {}) {
    const list = lines(str, width, o.size || 13);
    list.forEach((line, i) => {
      if (o.maxLines && i >= o.maxLines) return;
      text(o.maxLines && i === o.maxLines - 1 && list.length > o.maxLines ? line + '…' : line, x, y, o);
      y += lh;
    });
    return y;
  }
  const countLines = (str, width, size) => lines(str, width, size).length;
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h), r); }
  function panel(x, y, w, h, o = {}) {
    rr(x, y, w, h, o.radius ?? 8);
    ctx.fillStyle = o.fill || C.card; ctx.fill();
    if (o.stroke !== 'transparent') { ctx.strokeStyle = o.stroke || C.line; ctx.lineWidth = 1; ctx.stroke(); }
  }
  function bar(x, y, w, h, frac, color = C.accent, bg = '#e6e7dc') {
    ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color; ctx.fillRect(x, y, Math.round(w * clamp(frac, 0, 1)), h);
  }
  function button(id, x, y, w, h, label, o = {}) {
    const b = { id, x, y, w, h, onPress: o.onPress, hold: o.hold, disabled: !!o.disabled };
    buttons.push(b);
    const focused = keyboardMode && focusId === id, hovered = !keyboardMode && hoverId === id && !o.disabled;
    let fill = C.card, stroke = C.line, color = C.ink, sub = C.muted;
    if (o.dark) { fill = '#ffffff14'; stroke = '#ffffff33'; color = C.chalk; sub = '#f4f2e8aa'; }
    if (o.ghost) { fill = 'transparent'; stroke = 'transparent'; }
    if (o.control) { fill = held[o.hold] ? '#2f6b5ee6' : '#23352dcc'; stroke = '#f4f2e855'; color = C.chalk; sub = '#f4f2e8aa'; }
    if (o.primary) { fill = C.ink; stroke = C.ink; color = C.paper; sub = '#d8d9cf'; }
    if (o.selected) { fill = C.tint; stroke = C.accent; }
    if (o.state === 'good') { fill = '#d9eedd'; stroke = C.good; }
    if (o.state === 'bad') { fill = '#f3dcd6'; stroke = C.bad; }
    if (o.state === 'dim') color = C.muted;
    if (o.disabled) { fill = o.control || o.dark ? '#ffffff10' : o.ghost ? 'transparent' : '#efefe8'; stroke = o.dark ? '#ffffff22' : o.ghost ? 'transparent' : C.line; color = o.dark ? '#f4f2e877' : '#8b8e84'; }
    if (hovered) fill = o.ghost ? '#ffffff22' : o.primary ? '#454b3e' : o.control ? '#2f6b5ecc' : o.dark ? '#ffffff26' : o.selected ? '#d3e6df' : '#f1f1ea';
    rr(x, y, w, h, o.radius ?? 7);
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = o.selected ? 2 : 1; ctx.stroke();
    const size = o.size || (h >= 50 ? 16 : h >= 34 ? 13 : 12);
    const cap = 7 * F.scaleFor(size);
    const left = o.align === 'left';
    const tx = left ? x + (o.pad || 10) : x + w / 2;
    const ty = o.sub ? y + h / 2 - 2 : y + h / 2 + cap / 2;
    if (label !== '' && label != null) text(label, tx, ty, { size, color, align: left ? 'left' : 'center', max: w - (o.right ? 50 : 12) - (o.pad ? o.pad - 10 : 0) });
    if (o.sub) text(o.sub, tx, y + h / 2 + 10, { size: 9, color: o.subColor || sub, align: left ? 'left' : 'center', max: w - 12 - (o.pad ? o.pad - 10 : 0) });
    if (o.right) text(o.right, x + w - 8, y + h / 2 + 4, { size: 10, color: o.rightColor || sub, align: 'right' });
    if (focused && !o.control) { rr(x - 2, y - 2, w + 4, h + 4, (o.radius ?? 7) + 2); ctx.strokeStyle = C.orange; ctx.lineWidth = 2; ctx.stroke(); }
    return b;
  }
  const G = { text, wrap, button, panel, bar };
  function medal(x, y, r, level) {
    const colors = [null, C.bronze, C.silver, C.gold];
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (level) { ctx.fillStyle = colors[level]; ctx.fill(); ctx.strokeStyle = A.darker(colors[level], .7); ctx.lineWidth = Math.max(1, r / 4); ctx.stroke(); }
    else { ctx.strokeStyle = '#b9bcb0'; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  function header(title, back, right) {
    ctx.fillStyle = C.night; ctx.fillRect(0, 0, W, 40);
    if (back) button('back', 8, 7, 70, 26, '← Back', { size: 11, dark: true, onPress: back });
    text(title, back ? 90 : 14, 27, { size: 17, color: C.chalk, max: right ? 330 : 520 });
    if (right) text(right, W - 12, 25, { size: 11, color: C.chalk, align: 'right', max: 220 });
  }
  function menuBg() {
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#2f6b5e14'; ctx.lineWidth = 2;
    ctx.strokeRect(24, 56, 592, 290);
    ctx.beginPath(); ctx.moveTo(320, 56); ctx.lineTo(320, 346); ctx.stroke();
    ctx.beginPath(); ctx.arc(320, 201, 46, 0, Math.PI * 2); ctx.stroke();
  }
  function tabs(list, current, onPick, y = 46) {
    const w = Math.min(124, (W - 24 - (list.length - 1) * 6) / list.length);
    list.forEach(([id, label], i) => button('tab-' + id, 12 + i * (w + 6), y, w, 28, label, { size: 11, selected: id === current, onPress: () => onPick(id) }));
  }
  function toast(message) { toastMsg = { text: message, t: 3.2 }; ui.announce(message); }
  function notify(message) { banner = { text: message, t: 3.5 }; OGAudio.play('flip'); }

  // ---------- Career helpers ----------
  const country = () => L.COUNTRY[career.country];
  const nation = () => country().kit;
  const myTeam = () => L.team(career.league, career.club);
  const clubKit = () => myTeam().colors;
  function equippedAcc() {
    const owned = L.ownedAccessories(career), acc = {};
    for (const key of owned) if (career.acc[key]) acc[key] = true;
    return acc;
  }
  const outfit = () => SH.outfitItems(career);
  const norms = () => Object.fromEntries(L.ALL_SUBS.map(k => [k, L.norm(career.stats[k])]));
  const moveObj = id => ({ id, ...L.MOVES[id] });
  function drillConfig(extra) {
    const diff = ui.difficulty;
    const base = extra.tier ? (extra.tier - 1) / 4 : extra.d ?? .4;
    return {
      mode: 'lesson', tier: 3, ...extra,
      d: clamp(base + ({ easy: -.15, normal: 0, hard: .12 })[diff], 0, 1),
      ease: ({ easy: 1.06, normal: 1, hard: .96 })[diff],
      s: norms(), fx: L.effects(career), look: career.look, kit: extra.kit || clubKit(), acc: equippedAcc(), nation: nation()
    };
  }
  function lessonDrill(mentor, tier) {
    const cfg = drillConfig({ tier, mentor, variant: mentor.variant });
    if (mentor.drill === 'combo') {
      const known = L.knownMoves(career).map(moveObj);
      const pool = [...L.movePool(career)].map(moveObj).sort((a, b) => a.stars - b.stars);
      cfg.moves = known.slice();
      for (const move of pool) { if (cfg.moves.length >= 3) break; if (!cfg.moves.some(m => m.id === move.id)) { cfg.moves.push(move); cfg.trial = true; } }
    }
    if (mentor.drill === 'cross') cfg.side = ['RW', 'RB'].includes(career.playPos) ? 'right' : 'left';
    return D.create(mentor.drill, cfg);
  }

  // ---------- Calendar, energy, money and weather ----------
  const wd = () => career.world;
  const clock = h => { const mins = Math.round(h * 60); return `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`; };
  const dayName = d => L.DAYS[(d ?? wd().day) - 1];
  const seasonOver = () => career.week > L.seasonLength(career);
  // Two league matches a week: midweek any time on Tuesday or Wednesday, and at the
  // weekend any time on Saturday or Sunday. Cup ties are on Thursday or Friday of cup
  // weeks. In weeks with a Champions League (or other continental) match, that is on
  // Tuesday or Wednesday and the league's midweek match moves to Thursday or Friday.
  // Returns 'euro', 'mid', 'cup', 'weekend' or null.
  const midDay = () => L.euroWeek(career) ? L.CUP_DAY : L.MIDWEEK_DAY;
  function matchWindow() {
    if (seasonOver()) return null;
    const w = wd(), slot = L.matchSlot(career), tie = L.cupTie(career), efx = L.euroFixture(career);
    if (efx && efx.week === career.week && w.day >= L.MIDWEEK_DAY && w.day <= L.MIDWEEK_DAY + 1 && !w.played) return 'euro';
    if (tie && tie.week === career.week && w.day >= L.CUP_DAY && w.day <= L.CUP_DAY + 1 && !w.played) return 'cup';
    if (slot === 'mid' && w.day >= midDay() && w.day <= midDay() + 1) return 'mid';
    if (slot === 'weekend' && w.day >= L.MATCH_DAY && !w.played) return 'weekend';
    return null;
  }
  const isMatchDay = () => !!matchWindow();
  const lastChance = () => { const m = matchWindow(), d = wd().day; return m === 'euro' ? d === L.MIDWEEK_DAY + 1 : m === 'mid' ? d === midDay() + 1 : m === 'cup' ? d === L.CUP_DAY + 1 : m === 'weekend' && d === 7; };
  const missedDay = () => ({ euro: 'Wednesday', mid: midDay() === L.CUP_DAY ? 'Friday' : 'Wednesday', cup: 'Friday' })[matchWindow()] || 'Sunday';
  // The fixture for today's match window.
  const windowFixture = () => ({ cup: () => L.cupTie(career), euro: () => L.euroFixture(career) })[matchWindow()]?.() || L.fixture(career);
  const matchesDone = () => `${career.league.next}:${career.cup ? career.cup.rounds.filter(r => r.res).length : 0}:${career.euro ? career.euro.days.filter(d => d.res).length : 0}`;
  const intlToday = () => wd().day === L.INTL_DAY ? L.intlFixture(career) : null;
  // Injured (any match) or suspended (club matches): you watch from the stands instead (D41).
  const sidelined = () => L.unavailable(career, !!intlToday());
  const injuredWhy = () => career.injury ? `Injured · ${career.injury.days} day${career.injury.days > 1 ? 's' : ''} to go` : '';
  const homeName = () => L.CITY[wd().home].name;
  const maxE = () => L.maxEnergy(career);
  const energyCost = e => Math.round(e * (1 - clamp(L.effects(career).energySave || 0, 0, .5)));
  // Why an activity cannot happen now, or '' when it can.
  function blockReason(hours, energy = 0, cost = 0) {
    const w = wd();
    if (cost && career.money < cost) return `Needs ${money(cost)}`;
    if (energy && w.energy < energyCost(energy)) return `Needs ${energyCost(energy)} energy`;
    return '';
  }
  function spend(hours, energy = 0, cost = 0) {
    const w = wd();
    w.hour = Math.round((w.hour + hours) * 4) / 4;
    w.energy = clamp(w.energy - energyCost(energy), 0, maxE());
    career.money -= cost;
    // No curfew: the clock simply runs on past midnight into the next day.
    while (w.hour >= 24) { w.hour -= 24; nextDay(); }
  }
  // Moves the calendar on one day. Leaving Wednesday or Sunday without playing that
  // match means the team played without you; leaving Thursday skips international duty.
  function nextDay() {
    const w = wd();
    if (lastChance() && matchWindow() === 'euro') {
      const missed = L.missEuro(career);
      if (missed) toast(`The team played the ${career.euro.short} match without you (${missed.for}–${missed.against}${missed.pens ? `, ${missed.pens[0]}–${missed.pens[1]} on penalties` : ''}).`);
    } else if (lastChance() && matchWindow() === 'cup') {
      const missed = L.missCup(career);
      if (missed) toast(`The team played the cup tie without you (${missed.for}–${missed.against}${missed.pens ? `, ${missed.pens[0]}–${missed.pens[1]} on penalties` : ''}).`);
    } else if (lastChance()) {
      const weekend = matchWindow() === 'weekend', missed = L.missMatch(career);
      if (missed) toast(`The team played without you (${missed.for}–${missed.against}).`);
      if (weekend) {
        const events = L.advanceWeek(career);
        w.played = true;
        if (missed) PH.onEvent('payday', { net: L.weeklyIncome(career).wage });
        if (events.includes('moved')) movedNow();
        if (events.includes('season')) { w.day = 7; return 'season'; }
      }
    }
    // This week's continental matchday is played on Wednesday night, with or without your
    // club (after the weekend match the season has already moved on to next week).
    if (w.day >= L.MIDWEEK_DAY + 1 && !w.played && !seasonOver()) L.euroCatchUp(career, Math.random, career.week);
    const intl = intlToday();
    if (intl) {
      career.intl.done[intl.key] = true;
      if (career.injury) L.message(career, 'Withdrawn from the squad', 'Injured, you stayed at home this time. The national team understands.');
      else { career.rep = Math.max(0, career.rep - 3); L.message(career, 'Missed international duty', 'You did not report to the national team camp.'); }
    }
    if (L.healDay(career)) toast('Fit again: back in full training');
    w.day = w.day % 7 + 1; w.daily = {};
    if (w.day === 1) w.played = false;
    return '';
  }
  const costText = (hours, energy, cost) => [hours ? `${hours} h` : '', energy ? `${energyCost(energy)} energy` : '', cost ? money(cost) : ''].filter(Boolean).join(' · ');
  function weatherOn(cityId, day, week = career.week) {
    const c = L.CITY[cityId], r = L.seeded([...cityId].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) + career.season * 977 + week * 53 + day * 7)();
    const rain = c.warm ? .1 : .28, cloud = c.warm ? .25 : .55;
    return r < rain ? 'rain' : r < cloud ? 'cloud' : 'sun';
  }
  const weather = () => world ? weatherOn(world.city.id, wd().day) : 'sun';
  const weatherGlyph = () => ({ sun: '☀', cloud: '☁', rain: '☁' })[weather()];
  function sleep(kind) {
    const w = wd();
    const doneBefore = matchesDone(), missing = lastChance() && missedDay();
    // Going to bed after midnight still wakes you the same morning.
    if (w.hour >= 8) nextDay();
    w.hour = 8; w.energy = kind === 'bench' ? Math.round(maxE() * .6) : maxE();
    const missed = missing && matchesDone() !== doneBefore;
    dialog = null;
    if (pl) pl.car = null;
    save();
    if (seasonOver()) { go('season'); return; }
    go('world');
    PH.onEvent('morning');
    toast(missed ? `The team played without you on ${missing}. ${dayName()} morning.` : `${dayName()} ${L.dateText(career)} · energy ${w.energy}`);
  }

  // ---------- Screens ----------
  function go(name, data = {}) {
    scr = { name, ...data };
    toastMsg = null;
    changedAt = performance.now();
    focusId = data.focus || null;
    hoverId = null;
    if (name !== 'world') { joy = null; moveTarget = null; }
    const spoken = { worldcup: career?.wc ? `World Cup ${career.wc.year}` : '', gala: "Ballon d'Or night", office: "Manager's office", title: 'Title screen', create: 'Create your player', world: career && world ? `${world.city.name}. ${dayName()} ${clock(wd().hour)}.` : '', phone: 'Phone', mentors: 'Mentors', mentor: 'Mentor', trees: 'Skill trees', legendtree: 'Legend skill tree', player: 'Player', league: 'League table', inbox: 'Transfers and inbox', clubs: 'Talk to clubs', talk: 'Contract talks', season: 'Season review', result: 'Training result', match: 'Match day', map: 'City map', calendar: 'Calendar', airport: 'Airport', shop: 'Shop', museum: 'Football Museum', help: 'How to play', home: 'Home', bank: 'Bank', agency: 'Sports agency', tv: 'TV studio', wardrobe: 'Wardrobe', savecode: 'Save code' }[name];
    if (spoken) ui.announce(spoken);
    syncStats();
  }

  // The title screen: a floodlit stadium at night, seen from the halfway line.
  let titleImg = null;
  function titleBackdrop() {
    if (titleImg) return titleImg;
    titleImg = document.createElement('canvas'); titleImg.width = W; titleImg.height = H;
    const g = titleImg.getContext('2d');
    let seed = 3; const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const sky = g.createLinearGradient(0, 0, 0, 130); sky.addColorStop(0, '#0d1626'); sky.addColorStop(1, '#253a52');
    g.fillStyle = sky; g.fillRect(0, 0, W, 130);
    for (let i = 0; i < 60; i++) { g.fillStyle = r() < .3 ? '#f4f2e8cc' : '#f4f2e855'; g.fillRect(Math.floor(r() * W), Math.floor(r() * 90), 1, 1); }
    // Stands, packed, in the dark under the roof
    g.fillStyle = '#161d24'; g.fillRect(0, 112, W, 8);
    for (let k = 0; k < 13; k++) { const y = 120 + k * 6, v = 34 + k * 3; g.fillStyle = `rgb(${v}, ${v + 6}, ${v + 12})`; g.fillRect(0, y, W, 6); }
    const shirts = ['#b8483a', '#f4f2e8', '#2f5f8a', '#d9a441', '#3c7a4a', '#252921', '#8fc1e3'], skins = ['#c99368', '#e2b48c', '#7d4f31', '#f2d3b8', '#a86f47'];
    for (let k = 0; k < 12; k++) for (let x = 2; x < W - 2; x += 4) {
      if (r() < .1) continue;
      const y = 121 + k * 6, dim = k < 4 ? '99' : k < 8 ? 'bb' : 'dd';
      g.fillStyle = shirts[Math.floor(r() * shirts.length)] + dim; g.fillRect(x, y + 2, 3, 3);
      g.fillStyle = skins[Math.floor(r() * skins.length)] + dim; g.fillRect(x + 1, y, 2, 2);
    }
    // Floodlight towers and their beams
    for (const tx of [34, W - 50]) {
      g.fillStyle = '#121820'; g.fillRect(tx + 6, 56, 4, 64);
      g.fillStyle = '#1d252e'; g.fillRect(tx - 4, 44, 24, 14);
      g.fillStyle = '#fff8dc'; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) g.fillRect(tx - 2 + i * 6, 46 + j * 6, 4, 4);
      const beam = g.createLinearGradient(tx, 54, W / 2, 300); beam.addColorStop(0, 'rgba(255, 248, 220, .14)'); beam.addColorStop(1, 'rgba(255, 248, 220, 0)');
      g.fillStyle = beam; g.beginPath(); g.moveTo(tx + 8, 54); g.lineTo(tx < W / 2 ? W * .75 : W * .25, H); g.lineTo(tx < W / 2 ? W * .15 : W * .85, H); g.closePath(); g.fill();
    }
    // A soft shade behind the name so it stands out from the crowd
    const shade = g.createRadialGradient(320, 132, 20, 320, 132, 230);
    shade.addColorStop(0, 'rgba(10, 16, 28, .62)'); shade.addColorStop(1, 'rgba(10, 16, 28, 0)');
    g.save(); g.translate(320, 132); g.scale(1, .42); g.translate(-320, -132); g.fillStyle = shade; g.fillRect(60, -100, 520, 470); g.restore();
    // Boards, then the pitch in widening mown bands, the halfway line and centre circle
    const adCol = ['#2f5f8a', '#b8483a', '#3c7a4a', '#252921', '#d9a441', '#5b3a6e'];
    for (let x = 0, i = 0; x < W; x += 80, i++) { g.fillStyle = adCol[i % adCol.length]; g.fillRect(x, 198, 78, 10); g.fillStyle = '#ffffff30'; g.fillRect(x, 198, 78, 2); }
    let y = 208, band = 8, k = 0;
    while (y < H) { g.fillStyle = k % 2 ? '#4f7d45' : '#578a4c'; g.fillRect(0, y, W, band); y += band; band = Math.round(band * 1.25) + 1; k++; }
    for (let i = 0; i < 2600; i++) { const yy = 208 + Math.floor(r() * (H - 208)); g.fillStyle = r() < .5 ? '#00000016' : '#ffffff12'; g.fillRect(Math.floor(r() * W), yy, yy > 280 ? 2 : 1, 1); }
    g.strokeStyle = '#f4f2e8cc'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 212); g.lineTo(W, 212); g.stroke();
    g.beginPath(); g.moveTo(320, 212); g.lineTo(320, H); g.stroke();
    g.beginPath(); g.ellipse(320, 300, 170, 52, 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#f4f2e8'; g.fillRect(317, 298, 6, 4);
    return titleImg;
  }
  function drawTitle() {
    ctx.drawImage(titleBackdrop(), 0, 0);
    const still = OG.reducedMotion.matches;
    if (!still) {
      // Camera flashes in the crowd, and the floodlights shimmer.
      for (let i = 0; i < 3; i++) { const fx = (Math.sin(now * 3.1 + i * 7.3) * .5 + .5) * W, fy = 124 + ((i * 37 + Math.floor(now * 4) * 13) % 70); if (Math.sin(now * 17 + i * 3) > .8) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(fx), fy, 2, 2); } }
      ctx.globalCompositeOperation = 'lighter';
      for (const tx of [42, W - 42]) { const grad = ctx.createRadialGradient(tx, 51, 2, tx, 51, 46); grad.addColorStop(0, `rgba(255, 248, 220, ${.45 + Math.sin(now * 2 + tx) * .05})`); grad.addColorStop(1, 'rgba(255, 248, 220, 0)'); ctx.fillStyle = grad; ctx.fillRect(tx - 46, 5, 92, 92); }
      ctx.globalCompositeOperation = 'source-over';
    }
    const x = still ? 470 : ((now * 110) % 820) - 90;
    A.runner(ctx, x, 344, 3, { skin: 3, hair: 2, hairColor: 0, boots: 2 }, ['#2f6b5e', '#f4f2e8'], { headband: true }, still ? -1 : (now * 6) % 4, 1);
    A.ball(ctx, x + 26, 340, 6);
    text('FOOTBALL', 320, 92, { size: 22, color: C.chalk, align: 'center', shadow: '#0d1626' });
    text('STRIKER', 324, 158, { size: 72, color: '#23352d', align: 'center' });
    text('STRIKER', 320, 154, { size: 72, color: C.gold, align: 'center' });
    panel(150, 166, 340, 20, { fill: '#0d1626b0', stroke: 'transparent', radius: 10 });
    text('Build a player. Explore the world. Learn from legends.', 320, 180, { size: 13, color: C.chalk, align: 'center' });
    text('Unofficial fan game · real names used for fun · not endorsed by any player, club or league', 320, 352, { size: 9, color: '#f4f2e8aa', align: 'center' });
    const checking = cloud === 'checking' && performance.now() < cloudWait;
    const synced = cloud === 'on' || cloud === 'saving' || cloud === 'saved';
    const warn = checking ? 'Looking for your saved career…' : synced ? 'Your career saves automatically to your Claude account.' : !storageOK ? 'This browser view cannot keep saves. Use Save code to keep your career.' : unreadable ? 'This version could not open your old save. It is kept safe on this device.' : '';
    if (warn && !scr.confirm) { panel(110, 336 - 22, 420, 18, { fill: '#23352de6', stroke: 'transparent', radius: 6 }); text(warn, 320, 327, { size: 9, color: synced ? C.chalk : C.gold, align: 'center', max: 410 }); }
    if (scr.confirm) {
      panel(170, 200, 300, 120, { fill: '#f8f7f2f5' });
      wrap('Start a new career? Your current career is replaced (Save code can bring it back).', 190, 228, 260, 16, { size: 12 });
      button('cancel', 190, 268, 120, 38, 'Keep career', { onPress: () => { scr.confirm = false; focusId = 'continue'; } });
      button('replace', 330, 268, 120, 38, 'Replace', { primary: true, onPress: startCreate });
      return;
    }
    const saved = career;
    if (saved) {
      button('continue', 220, 202, 200, 50, 'Continue career', { primary: true, disabled: checking, sub: `${saved.name} · ${saved.playPos} · ${L.ovr(saved)} OVR`, onPress: continueCareer });
      button('new', 220, 260, 200, 38, 'New career', { disabled: checking, onPress: () => { scr.confirm = true; focusId = 'cancel'; } });
    } else button('new', 220, 214, 200, 50, 'New career', { primary: true, disabled: checking, sub: checking ? 'Checking for a saved career' : 'Create your player', onPress: startCreate });
    button('savecode', 526, 10, 104, 26, 'Save code', { size: 11, dark: true, onPress: () => openSaveCode('title') });
  }
  function continueCareer() {
    if (seasonOver()) { go('season'); return; }
    enterCity(wd().city, 'saved');
    go('world');
  }

  // Character creation
  function startCreate() {
    go('create', { step: 1, draft: { name: randomName(), country: 'ENG', position: 'ST', look: { skin: 2, hair: 1, hairColor: 0, beard: 0, boots: 0, number: 9, foot: 'Right', height: 'Average', celebration: L.CELEBRATIONS[0] } } });
    nameInput.value = scr.draft.name;
  }
  function draftCareer() { return L.newCareer({ ...scr.draft, name: scr.draft.name || 'Player' }); }
  function drawCreate() {
    menuBg();
    const step = scr.step, dr = scr.draft;
    const titles = ['Who are you?', 'Position', 'Your look', 'Ready'];
    header(`New player · ${titles[step - 1]}`, () => step > 1 ? (scr.step--, focusId = null) : go('title'), `Step ${step} of 4`);
    const next = (label = 'Next', disabled = false, sub) => button('next', 510, 312, 118, 40, label, { primary: true, disabled, sub, onPress: () => { if (step < 4) { scr.step++; focusId = 'next'; } else beginCareer(); } });
    if (step === 1) {
      text('Name', 24, 62, { size: 11, color: C.muted });
      button('random-name', 334, 70, 96, 34, 'Random', { size: 11, onPress: () => { dr.name = randomName(); nameInput.value = dr.name; } });
      text('Country', 24, 124, { size: 11, color: C.muted });
      text('Your home city, and which clubs scout you first.', 90, 124, { size: 10, color: C.muted });
      L.COUNTRIES.forEach((c, i) => {
        const x = 24 + (i % 6) * 100, y = 132 + Math.floor(i / 6) * 54;
        button('country-' + c.id, x, y, 94, 48, '', { selected: dr.country === c.id, onPress: () => { dr.country = c.id; } });
        A.flag(ctx, c.id, x + 33, y + 7, 28, 18);
        text(SHORT_NAME[c.id] || c.name, x + 47, y + 40, { size: 10, align: 'center', max: 86 });
      });
      const c = L.COUNTRY[dr.country];
      const scouts = [c.league ? `${L.LEAGUES[c.league].name} (home)` : null, ...c.links.map(id => L.LEAGUES[id]?.name || id)].filter(Boolean);
      text(`${c.heritage.name}: ${c.heritage.desc} · You grow up in ${L.CITY[L.HOME_CITY[c.id]].name}.`, 24, 314, { size: 10, max: 476 });
      text(`Scouted most by: ${scouts.join(', ')}`, 24, 334, { size: 10, color: C.muted, max: 476 });
      next('Next', !dr.name.trim(), !dr.name.trim() ? 'Enter a name' : '');
    } else if (step === 2) {
      A.turf(ctx, 24, 50, 190, 300, 30);
      ctx.strokeStyle = '#f4f2e8aa'; ctx.lineWidth = 2;
      ctx.strokeRect(30, 56, 178, 288); ctx.beginPath(); ctx.moveTo(30, 200); ctx.lineTo(208, 200); ctx.stroke();
      ctx.beginPath(); ctx.arc(119, 200, 22, 0, Math.PI * 2); ctx.stroke(); ctx.strokeRect(74, 56, 90, 34); ctx.strokeRect(74, 310, 90, 34);
      for (const id of L.POSITION_ORDER) {
        const p = L.POSITIONS[id];
        button('pos-' + id, 24 + p.x * 190 - 24, 50 + p.y * 300 - 14, 48, 28, id, { size: 11, selected: dr.position === id, onPress: () => { dr.position = id; } });
      }
      const p = L.POSITIONS[dr.position], preview = draftCareer();
      panel(228, 50, 400, 254);
      text(p.name, 244, 76, { size: 17 });
      text(p.line, 244, 94, { size: 10, color: C.muted });
      L.MAINS.forEach((main, i) => {
        const value = L.mainStat(preview.stats, main), y = 108 + i * 20;
        text(L.MAIN_LABEL[main], 244, y + 9, { size: 10 });
        bar(310, y + 2, 150, 8, (value - 20) / 79);
        text(value, 470, y + 9, { size: 10 });
      });
      text(`${L.ovr(preview)} OVR`, 612, 76, { size: 17, align: 'right', color: C.accent });
      text(`Skill moves · ${p.slots} slots · ${p.moves.length} available`, 244, 222, { size: 10 });
      wrap(p.moves.slice(0, 14).map(id => L.MOVES[id].name).join(', ') + (p.moves.length > 14 ? '…' : ''), 244, 236, 370, 11, { size: 9, color: C.muted, maxLines: 2 });
      wrap(`All-round paths: ${p.learn.join(', ')}. Learning a position opens its skill moves. Match moments: ${[...new Set(p.moments)].map(m => ({ attack: 'take-ons', shot: 'finishing', longshot: 'long shots', pass: 'through balls', cross: 'crosses', tackle: 'tackles', strength: 'duels' })[m]).join(', ')}.`, 244, 266, 370, 12, { size: 9, color: C.muted, maxLines: 3 });
      button('prev', 228, 312, 100, 40, 'Back', { onPress: () => { scr.step--; } });
      next();
    } else if (step === 3) {
      const look = dr.look;
      A.turf(ctx, 24, 50, 190, 254, 30);
      A.portrait(ctx, 55, 54, 8, look, ['#2f6b5e', '#f4f2e8'], {});
      A.runner(ctx, 90, 296, 4, look, ['#2f6b5e', '#f4f2e8'], {}, OG.reducedMotion.matches ? -1 : (now * 6) % 4, look.foot === 'Left' ? -1 : 1);
      ctx.save(); ctx.translate(170, 292); ctx.scale(2, 2); A.walker(ctx, 0, 0, look, ['#2f6b5e', '#f4f2e8'], {}, ['down', 'right', 'up', 'left'][Math.floor(now * 1.2) % 4], Math.floor(now * 6) % 4); ctx.restore();
      const row = (label, y) => text(label, 232, y + 16, { size: 10, color: C.muted });
      const rowY = i => 46 + i * 29;
      const cycle = (id, y, list, get, set) => {
        button(id + '-prev', 330, y, 36, 24, '◀', { size: 10, onPress: () => set((get() + list.length - 1) % list.length) });
        text(list[get()], 430, y + 16, { size: 11, align: 'center', max: 120 });
        button(id + '-next', 494, y, 36, 24, '▶', { size: 10, onPress: () => set((get() + 1) % list.length) });
      };
      row('Skin', rowY(0));
      A.SKIN.forEach((color, i) => { button('skin-' + i, 330 + i * 40, rowY(0), 36, 24, '', { selected: look.skin === i, onPress: () => { look.skin = i; } }); ctx.fillStyle = color; ctx.fillRect(337 + i * 40, rowY(0) + 5, 22, 14); });
      row('Hair', rowY(1)); cycle('hair', rowY(1), A.HAIR_NAMES, () => look.hair, v => { look.hair = v; });
      row('Hair colour', rowY(2));
      A.HAIR.forEach((color, i) => { button('hc-' + i, 330 + i * 36, rowY(2), 32, 24, '', { selected: look.hairColor === i, onPress: () => { look.hairColor = i; } }); ctx.fillStyle = color; ctx.fillRect(336 + i * 36, rowY(2) + 5, 20, 14); });
      row('Beard', rowY(3)); cycle('beard', rowY(3), A.BEARD_NAMES, () => look.beard || 0, v => { look.beard = v; });
      row('Boots', rowY(4));
      A.BOOTS.slice(0, 5).forEach((color, i) => { button('boots-' + i, 330 + i * 40, rowY(4), 36, 24, '', { selected: look.boots === i, onPress: () => { look.boots = i; } }); ctx.fillStyle = color; ctx.fillRect(337 + i * 40, rowY(4) + 5, 22, 14); ctx.strokeStyle = C.line; ctx.strokeRect(337.5 + i * 40, rowY(4) + 5.5, 21, 13); });
      row('Height', rowY(5));
      Object.entries(L.HEIGHTS).forEach(([name, h], i) => button('height-' + name, 330 + i * 96, rowY(5), 90, 24, `${name} ${h.cm}`, { size: 10, selected: look.height === name, onPress: () => { look.height = name; } }));
      row('Strong foot', rowY(6));
      ['Left', 'Right'].forEach((foot, i) => button('foot-' + foot, 330 + i * 96, rowY(6), 90, 24, foot, { size: 10, selected: look.foot === foot, onPress: () => { look.foot = foot; } }));
      row('Shirt number', rowY(7));
      button('num-prev', 330, rowY(7), 36, 24, '◀', { size: 10, onPress: () => { look.number = look.number <= 1 ? 99 : look.number - 1; } });
      text(look.number, 430, rowY(7) + 16, { size: 13, align: 'center' });
      button('num-next', 494, rowY(7), 36, 24, '▶', { size: 10, onPress: () => { look.number = look.number >= 99 ? 1 : look.number + 1; } });
      row('Celebration', rowY(8)); cycle('celeb', rowY(8), L.CELEBRATIONS, () => Math.max(0, L.CELEBRATIONS.indexOf(look.celebration)), v => { look.celebration = L.CELEBRATIONS[v]; });
      button('prev', 228, 312, 100, 40, 'Back', { onPress: () => { scr.step--; } });
      next();
    } else {
      const preview = draftCareer(), c = L.COUNTRY[dr.country], p = L.POSITIONS[dr.position];
      A.turf(ctx, 24, 50, 250, 254, 30);
      A.portrait(ctx, 40, 62, 6, dr.look, ['#2f6b5e', '#f4f2e8'], {});
      A.flag(ctx, c.id, 160, 66, 42, 28);
      text(L.ovr(preview), 238, 124, { size: 34, color: C.gold, align: 'center' });
      text(dr.position, 238, 142, { size: 13, color: C.chalk, align: 'center' });
      text(dr.name, 40, 196, { size: 17, color: C.chalk, max: 220 });
      text(`${p.name} · ${c.name}`, 40, 214, { size: 10, color: C.chalk, max: 220 });
      text(`#${dr.look.number} · ${dr.look.foot} foot · ${L.HEIGHTS[dr.look.height].cm} cm · Age 17`, 40, 230, { size: 10, color: C.chalk, max: 226 });
      text(`Celebration: ${dr.look.celebration}`, 40, 246, { size: 10, color: '#f4f2e8cc', max: 226 });
      ['PAC', 'SHO', 'DRI', 'PAS', 'DEF'].forEach((label, i) => {
        const x = 40 + i * 44;
        text(label, x, 270, { size: 9, color: '#f4f2e8bb' });
        text(L.mainStat(preview.stats, L.MAINS[i]), x, 294, { size: 17, color: C.chalk });
      });
      panel(290, 50, 338, 254);
      text('Your story starts here', 306, 76, { size: 16 });
      let y = wrap(`You live in ${L.CITY[L.HOME_CITY[c.id]].name} and play for ${preview.league.teams[0].name} in the ${c.name} U18 league.`, 306, 98, 306, 14, { size: 11 });
      const scouts = [c.league ? L.LEAGUES[c.league].name : null, ...c.links.map(id => L.LEAGUES[id].name)].filter(Boolean);
      y = wrap(`Scouts who watch ${c.name} most: ${scouts.join(', ')}.`, 306, y + 6, 306, 14, { size: 11, color: C.muted });
      y = wrap('Walk or drive around big cities, find real legends and stars, and fly abroad to train with them. Only their lessons raise your stats. Be at your stadium by 15:00 every Saturday.', 306, y + 6, 306, 14, { size: 11, color: C.muted });
      wrap(L.DISCLAIMER, 306, 282, 306, 10, { size: 8, color: C.muted, maxLines: 2 });
      button('prev', 290, 312, 100, 40, 'Back', { onPress: () => { scr.step--; } });
      next('Start career');
    }
  }
  function beginCareer() {
    const dr = scr.draft;
    keepBackup();
    career = L.newCareer({ ...dr, name: dr.name.trim().slice(0, 18) || 'Player' });
    enterCity(wd().home, 'home');
    save();
    go('world');
    PH.onEvent('start');
    dialog = { title: `Welcome to ${world.city.name}`, text: `You live here and play for ${myTeam().name}. Walk with the arrow keys or drag on the left of the screen. Press Space or tap A to talk and enter places. Your phone (M) has messages, the map, skills and the calendar.`, options: [{ label: "Let's go", primary: true, onPress: () => { dialog = null; } }] };
    focusId = 'dialog-0';
  }

  // ---------- Mentors ----------
  const mentorSorted = () => L.MENTORS.slice().sort((a, b) => L.mentorUnlockLevel(career, a) - L.mentorUnlockLevel(career, b) || a.name.localeCompare(b.name));
  function drawMentors() {
    menuBg();
    header('Mentors', () => scr.back === 'world' ? go('world') : go('phone', { focus: 'app-mentors' }), `${L.MENTORS.length} legends and stars`);
    const list = mentorSorted();
    const pages = Math.ceil(list.length / 8);
    const page = clamp(scr.page || 0, 0, pages - 1);
    list.slice(page * 8, page * 8 + 8).forEach((m, i) => {
      const x = 12 + (i % 4) * 155, y = 48 + Math.floor(i / 4) * 136, w = 149, h = 130;
      const need = L.mentorUnlockLevel(career, m), locked = career.level < need, here = world && world.city.id === m.at;
      button('mentor-' + m.id, x, y, w, h, '', { selected: here, onPress: () => go('mentor', { id: m.id, back: page, view: true }) });
      ctx.save(); rr(x + 6, y + 6, 54, 60, 6); ctx.clip(); A.turf(ctx, x + 6, y + 6, 54, 60, 12); A.portrait(ctx, x + 9, y + 9, 3, m.look, m.kit, m.acc || {}); ctx.restore();
      A.flag(ctx, m.country, x + 68, y + 10, 24, 16);
      text(m.kind, x + 68, y + 40, { size: 9, color: m.kind === 'Legend' ? C.orange : C.accent });
      text(here ? 'In this city' : L.CITY[m.at].name, x + 68, y + 54, { size: 9, color: here ? C.accent : C.muted, max: 76 });
      text(m.name, x + 8, y + 82, { size: 10, max: w - 16 });
      text(m.stats.map(s => L.LABEL[s]).join(' · '), x + 8, y + 98, { size: 8, color: C.muted, max: w - 16 });
      text(`Drill: ${({ finishing: 'Finishing', strength: 'Strength', cross: 'Crossing', power: 'Power shot', sprint: 'Sprint', tackle: 'Tackling', quiz: 'Football IQ', slalom: 'Dribbling', pass: 'Passing', long: 'Long shots', endurance: 'Endurance', combo: 'Skill moves' })[m.drill]}`, x + 8, y + 110, { size: 8, color: '#8a6416', max: w - 16 });
      const medals = career.medals[m.id] || [];
      for (let k = 0; k < 5; k++) medal(x + 13 + k * 12, y + 122, 4, medals[k] || 0);
      if (locked) {
        ctx.fillStyle = '#f8f7f2c8'; rr(x + 1, y + 1, w - 2, h - 2, 7); ctx.fill();
        panel(x + 18, y + 52, w - 36, 24, { fill: C.ink, stroke: 'transparent', radius: 12 });
        text(`Unlocks at level ${need}`, x + w / 2, y + 68, { size: 10, align: 'center', color: C.paper });
      }
    });
    if (pages > 1) {
      button('page-prev', 12, 326, 80, 28, '◀ Prev', { size: 11, disabled: page === 0, onPress: () => { scr.page = page - 1; } });
      text(`Page ${page + 1} of ${pages}`, 320, 345, { size: 10, color: C.muted, align: 'center' });
      button('page-next', 548, 326, 80, 28, 'Next ▶', { size: 11, disabled: page === pages - 1, onPress: () => { scr.page = page + 1; } });
    }
  }
  function drawMentor() {
    menuBg();
    const m = L.MENTOR[scr.id];
    const here = !scr.view && world && world.city.id === m.at;
    header(m.name, () => scr.view ? go('mentors', { page: scr.back || 0, focus: 'mentor-' + m.id }) : go('world'), here ? `${dayName()} ${clock(wd().hour)} · ${wd().energy} energy` : `Based in ${L.CITY[m.at].name}`);
    ctx.save(); rr(12, 50, 236, 300, 8); ctx.clip(); A.turf(ctx, 12, 50, 236, 300, 24); ctx.restore();
    A.portrait(ctx, 82, 58, 6, m.look, m.kit, m.acc || {});
    text(m.name, 24, 186, { size: 13, color: C.chalk, max: 210 });
    text(m.kind, 24, 202, { size: 10, color: C.gold });
    A.flag(ctx, m.country, 24, 210, 24, 16);
    text(`${(L.COUNTRY[m.country] || L.EXTRA_FLAGS[m.country]).name} · ${L.CITY[m.at].name}`, 54, 222, { size: 9, color: C.chalk, max: 180 });
    panel(22, 236, 216, 106, { fill: '#f8f7f2f2' });
    const locked = career.level < L.mentorUnlockLevel(career, m);
    const said = locked ? `Come back when you reach level ${L.mentorUnlockLevel(career, m)}.` : here ? `“${m.intro}”` : `Find ${m.nick} at the ${npcPlaceFor(m)} in ${L.CITY[m.at].name}. Fly there from any airport.`;
    wrap(said, 34, 256, 194, 13, { size: 10, maxLines: 5 });
    text(`Teaches ${m.stats.map(s => L.LABEL[s]).join(' and ')}`, 34, 334, { size: 9, color: C.accent, max: 194 });
    const [hours, energy] = COST.lesson;
    for (let tier = 1; tier <= 5; tier++) {
      const state = L.lessonState(career, m, tier), y = 50 + (tier - 1) * 54;
      const [p0, s0] = L.lessonGain(tier, state.medal || 0), [p3, s3] = L.lessonGain(tier, 3);
      const reason = here ? injuredWhy() || blockReason(hours, energy) : `Meet in ${L.CITY[m.at].name}`;
      let sub;
      if (!state.open) sub = `Locked · ${state.reason}`;
      else if (reason) sub = reason;
      else if (state.medal === 3) sub = `Gold earned · replay for practice · ${costText(hours, energy)}`;
      else sub = `Gold: +${p3 - p0} ${L.LABEL[m.stats[0]]}, +${s3 - s0} ${L.LABEL[m.stats[1]]} · ${costText(hours, energy)}`;
      button('lesson-' + tier, 260, y, 368, 48, `Lesson ${tier} · ${L.LESSON_NAME[tier - 1]}`, { align: 'left', size: 12, sub, disabled: !state.open || !!reason, onPress: () => openLesson(m, tier) });
      for (let k = 1; k <= 3; k++) medal(560 + k * 18, y + 24, 6, (state.medal || 0) >= k ? k : 0);
    }
    text(here ? 'A better medal gives bigger stat gains. Replays only add a little XP.' : 'Lessons happen in person. Book a flight at the airport.', 260, 336, { size: 9, color: C.muted, max: 368 });
  }
  function openLesson(mentor, tier) {
    go('drill', { lesson: { mentor: mentor.id, tier }, drill: lessonDrill(mentor, tier), focus: 'start' });
    ui.announce(`${mentor.name}, lesson ${tier}. ${scr.drill.title}.`);
  }
  function drawDrill() {
    const d = scr.drill;
    d.draw(ctx, G);
    if (d.phase !== 'intro') return;
    ctx.fillStyle = '#23352d88'; ctx.fillRect(0, 0, W, H);
    const n = (scr.context ? countLines(scr.context, 360, 11) : 0) + d.how.reduce((k, line) => k + countLines(line, 360, 11), 0);
    const height = 124 + n * 14 + d.how.length * 2, top = Math.round((H - height) / 2);
    panel(120, top, 400, height);
    text(d.title, 140, top + 32, { size: 20 });
    let y = top + 54;
    if (scr.context) { y = wrap(scr.context, 140, y, 360, 14, { size: 11, color: C.orange }); y += 4; }
    for (const line of d.how) y = wrap(line, 140, y, 360, 14, { size: 11 }) + 2;
    text(d.controls, 140, y + 6, { size: 10, color: C.muted, max: 360 });
    const by = top + height - 52;
    const charge = scr.lesson ? COST.lesson : scr.side ? COST[scr.side.kind] : null;
    if (scr.lesson) button('drill-back', 140, by, 110, 38, 'Back', { onPress: () => go('mentor', { id: scr.lesson.mentor, focus: 'lesson-' + scr.lesson.tier }) });
    else if (scr.side && !scr.started) button('drill-back', 140, by, 110, 38, 'Not now', { onPress: () => go('world') });
    button('start', 390, by, 110, 38, scr.lesson ? 'Start' : 'Play', { primary: true, sub: charge && !scr.started ? costText(charge[0], charge[1]) : '', onPress: () => {
      if (charge && !scr.started) { spend(charge[0], charge[1]); scr.started = true; save(); }
      d.begin(); focusId = null; canvas.focus({ preventScroll: true });
    } });
  }
  function drillDone() {
    const d = scr.drill;
    if (scr.lesson) {
      const { mentor, tier } = scr.lesson;
      const before = { ...career.stats };
      const outcome = L.applyLesson(career, mentor, tier, d.result.medal);
      save();
      go('result', { lesson: scr.lesson, result: d.result, outcome, before, focus: 'done' });
      ui.announce(`${['No medal', 'Bronze', 'Silver', 'Gold'][d.result.medal]}. ${d.result.summary}.`);
    } else if (scr.side) sideStep(d.result);
  }
  function drawResult() {
    menuBg();
    const { result, outcome, before, lesson } = scr;
    const m = L.MENTOR[lesson.mentor];
    header(`${m.name} · Lesson ${lesson.tier}`, null, `${dayName()} ${clock(wd().hour)} · ${wd().energy} energy`);
    panel(110, 52, 420, 296);
    const level = result.medal;
    medal(170, 112, 32, level);
    text(['Keep at it', 'Bronze medal', 'Silver medal', 'Gold medal'][level], 216, 104, { size: 20 });
    text(result.summary, 216, 124, { size: 11, color: C.muted, max: 300 });
    text(result.detail || '', 216, 140, { size: 10, color: C.muted, max: 300 });
    let y = 172;
    const gains = Object.entries(outcome.gains);
    if (gains.length) gains.forEach(([sub, amount]) => {
      text(`${L.LABEL[sub]}`, 130, y + 9, { size: 11 });
      bar(250, y + 1, 200, 9, (career.stats[sub] - 20) / 79, C.gold);
      bar(250, y + 1, 200, 9, (before[sub] - 20) / 79, C.accent, 'transparent');
      text(`${career.stats[sub]} (+${amount})`, 460, y + 9, { size: 11, color: C.good });
      y += 22;
    });
    else { text(level ? 'You matched your best medal. No new stat gains this time.' : 'No medal, no stat gains. Try again when you have the energy.', 130, y + 9, { size: 10, color: C.muted, max: 380 }); y += 22; }
    text(`+${outcome.xp} XP · Level ${career.level}${outcome.bonusSp ? ' · +1 skill point for gold' : ''} · Workhorse instinct +${outcome.improved ? 4 + level : 1}`, 130, y + 16, { size: 11, color: C.accent, max: 380 });
    outcome.levels.forEach((lv, i) => text(`Level up! Level ${lv.level} · +${lv.points} skill points · +${lv.pp} PP`, 130, y + 34 + i * 14, { size: 11, color: C.orange }));
    if (outcome.urges) text('Your Workhorse instinct boils over: open Persona on your phone', 130, y + 34 + outcome.levels.length * 14, { size: 10, color: C.orange, max: 380 });
    const reason = blockReason(...COST.lesson);
    button('again', 130, 300, 160, 38, 'Train again', { sub: reason || costText(...COST.lesson), disabled: !!reason || !L.lessonState(career, m, lesson.tier).open, onPress: () => openLesson(m, lesson.tier) });
    button('done', 350, 300, 160, 38, 'Done', { primary: true, onPress: () => go('mentor', { id: m.id, focus: 'lesson-' + lesson.tier }) });
  }

  // Player
  const PLAYER_TABS = [['stats', 'Stats'], ['moves', 'Skill moves'], ['positions', 'Positions'], ['career', 'Career']];
  function drawPlayer() {
    menuBg();
    header(`${career.name}`, () => scr.back === 'world' ? go('world') : go('phone', { focus: 'app-player' }), `${L.ovr(career)} OVR · ${career.playPos} · ${L.repTitle(career.rep)}`);
    tabs(PLAYER_TABS, scr.tab, id => { scr.tab = id; });
    if (scr.tab === 'stats') {
      L.MAINS.forEach((main, i) => {
        const x = 12 + i * 124, value = L.mainStat(career.stats, main);
        panel(x, 82, 118, 158);
        text(L.MAIN_LABEL[main].toUpperCase(), x + 10, 100, { size: 10, color: C.muted });
        text(value, x + 108, 106, { size: 24, align: 'right', color: C.accent });
        bar(x + 10, 114, 98, 4, (value - 20) / 79);
        L.SUBS[main].forEach((sub, k) => {
          const y = 140 + k * 32;
          text(L.LABEL[sub], x + 10, y, { size: 9, max: 76 });
          text(career.stats[sub], x + 108, y, { size: 11, align: 'right' });
          bar(x + 10, y + 5, 98, 4, (career.stats[sub] - 20) / 79, C.gold);
        });
      });
      panel(12, 248, 616, 104);
      text('Overall by position', 24, 266, { size: 10, color: C.muted });
      L.POSITION_ORDER.forEach((pos, i) => {
        const x = 24 + i * 67, playable = L.playablePositions(career).includes(pos);
        rr(x, 274, 60, 28, 6); ctx.fillStyle = pos === career.playPos ? C.accent : playable ? C.tint : '#efefe8'; ctx.fill();
        text(`${pos} ${L.overall(career.stats, pos)}`, x + 30, 292, { size: 10, align: 'center', color: pos === career.playPos ? C.chalk : playable ? C.ink : C.muted });
      });
      const t = career.totals;
      text(`Career: ${t.apps} apps · ${t.goals} goals · ${t.assists} assists · ${t.tackles} stops · ${t.motm} star ratings · ${career.intl.caps} caps · ${career.trophies.length} trophies · ${(career.awards || []).length} awards`, 24, 324, { size: 9, max: 592 });
      text(`Form ${career.form} · ${L.HEIGHTS[career.look.height || 'Average'].cm} cm · ${money(career.money)} · ${career.life.followers.toLocaleString('en-GB')} followers · stats only grow through mentor lessons`, 24, 340, { size: 9, color: C.muted, max: 592 });
    } else if (scr.tab === 'moves') {
      const slots = L.moveSlots(career), known = L.knownMoves(career);
      text(`Equipped ${career.equipped.length} of ${slots} slots`, 12, 98, { size: 13 });
      for (let i = 0; i < slots; i++) { rr(220 + i * 22, 86, 16, 16, 4); ctx.fillStyle = i < career.equipped.length ? C.accent : '#e6e7dc'; ctx.fill(); }
      known.slice(0, 20).forEach((id, i) => {
        const move = L.MOVES[id], on = career.equipped.includes(id);
        button('equip-' + id, 12 + (i % 4) * 156, 110 + Math.floor(i / 4) * 36, 150, 32, move.name, { size: 10, selected: on, sub: `${'★'.repeat(move.stars)}${D.trickOf(id) ? ' · ' + D.trickOf(id).label : ''}${on ? ' · on' : ''}`, onPress: () => {
          if (!L.toggleEquip(career, id)) toast(`All ${slots} slots are full. Unequip a move first.`); else save();
        } });
      });
      if (!known.length) text('No skill moves unlocked yet.', 12, 130, { size: 11, color: C.muted });
      panel(12, 296, 616, 56);
      wrap(`Equipped moves appear in match take-ons. A ${career.position} can learn ${L.POSITIONS[career.position].moves.length} of ${Object.values(L.MOVES).filter(mv => !mv.legend).length} moves. The rest are restricted until you become an All-Round player by learning another position in Skill trees.`, 24, 314, 592, 12, { size: 9, color: C.muted });
    } else if (scr.tab === 'positions') {
      text('Choose the position you play in matches', 12, 98, { size: 13 });
      L.playablePositions(career).forEach((pos, i) => {
        button('play-' + pos, 12 + i * 150, 110, 144, 52, `${pos} · ${L.overall(career.stats, pos)} OVR`, { selected: career.playPos === pos, sub: i ? 'Learned position' : 'Natural position', onPress: () => { career.playPos = pos; save(); } });
      });
      panel(12, 176, 616, 176, { fill: career.learned.length ? C.tint : C.card });
      text(career.learned.length ? 'All-Round Player' : 'Specialist', 28, 202, { size: 16, color: career.learned.length ? C.accent : C.ink });
      wrap(career.learned.length
        ? `You can play ${L.playablePositions(career).join(', ')}. You may equip skill moves from every position you know, and each learned position adds a move slot. Your position decides which match moments you get.`
        : `Right now you can only play ${career.position} and use its skill moves. Learn ${L.POSITIONS[career.position].learn.join(', ')} in Skill trees · All-Round (from level 6) to become an All-Round player.`, 28, 224, 580, 14, { size: 11, color: C.muted });
    } else {
      panel(12, 82, 616, 270);
      text('Season by season', 24, 102, { size: 12 });
      const cols = [['Season', 24], ['Club', 92], ['Apps', 360], ['G', 400], ['A', 436], ['Avg', 480], ['Pos', 520], ['Finish', 600]];
      cols.forEach(([label, x], i) => text(label, x, 122, { size: 9, color: C.muted, align: i > 1 ? 'right' : 'left' }));
      career.history.slice(-12).forEach((h, i) => {
        const y = 140 + i * 16;
        text(`${L.seasonLabel(h.season)}`, 24, y, { size: 9 });
        text(h.club, 92, y, { size: 9, max: 230 });
        [h.apps, h.goals, h.assists, h.avg || '–', h.pos || '', ord(h.place)].forEach((v, k) => text(v, cols[k + 2][1], y, { size: 9, align: 'right', color: k === 5 && h.place === 1 ? '#8a6416' : C.ink }));
      });
      if (!career.history.length) text('Your first season is still being written.', 24, 144, { size: 10, color: C.muted });
    }
  }

  // Persona: traits and playstyles
  function rankText(p, id) {
    const r = L.PE.rankOf(p, id);
    return r === 0 ? '★ CORE · playstyles to Lv3' : r === 1 ? 'SIDE · playstyles to Lv1' : p.pts[id] ? 'Locked · rank ' + (r + 1) : 'Locked';
  }
  // What one more point in a trait would do to your Core and Side.
  function rankShift(p, id) {
    const PE = L.PE, before = PE.ranking(p).slice(0, 2), q = { ...p, pts: { ...p.pts }, at: { ...p.at } };
    PE.raise(q, id);
    const after = PE.ranking(q).slice(0, 2), name = PE.TRAIT[id].name;
    if (after[0] === id && before[0] !== id) return `${name} becomes your Core`;
    if (after[1] === id && before[1] !== id) return `${name} becomes your Side`;
    if (before[1] && !after.includes(before[1])) return `${PE.TRAIT[before[1]].name} drops out`;
    return '';
  }
  function afterRankChange(before) {
    const PE = L.PE, p = career.persona, now = PE.ranking(p).slice(0, 2), who = PE.persona(p);
    if (now[0] !== before[0]) toast(`${PE.TRAIT[now[0]].name} is your Core: its playstyles go to level 3. You are ${who.title}`);
    else if (now[1] !== before[1]) toast(`${PE.TRAIT[now[1]].name} is your Side: its playstyles go to level 1. You are ${who.title}`);
    else return false;
    return true;
  }
  // ---------- Specialties (D42; dark list-and-detail layout D43) ----------
  // Left: the five legends with a lock until unlocked. Right: the selected one, with a large
  // portrait (grey while locked), its signature move, and the unlock criteria or its mastery.
  // Below: make it active, and open its own skill tree (not in the Skills app).
  const LEGEND_KEY = { skills: 'Skill moves', assists: 'Assists', fkGoals: 'Free-kick goals', goals: 'Goals', titles: 'League titles', goldenBoot: 'Golden Boots', tackles: 'Balls won', penGoals: 'Penalty goals', finals: 'Finals won', bestAvg: 'Season average', euros: 'Continental titles' };
  const legendArt = new Map();
  // A legend's portrait at 160×180, in colour or in grey.
  function legendPortrait(l, grey) {
    const key = l.id + (grey ? ':grey' : '');
    if (legendArt.has(key)) return legendArt.get(key);
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 180;
    const g = cv.getContext('2d');
    A.portrait(g, 0, 0, 10, { boots: 0, number: 10, ...l.portrait.look }, l.portrait.kit, l.portrait.acc || {}, ['#f4f2e8', '#b8483a'], null);
    if (grey) {
      const im = g.getImageData(0, 0, 160, 180), d = im.data;
      for (let k = 0; k < d.length; k += 4) { const v = Math.round((d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11) * .92 + 14); d[k] = d[k + 1] = d[k + 2] = v; }
      g.putImageData(im, 0, 0);
    }
    legendArt.set(key, cv);
    return cv;
  }
  // A button for the dark screens: button() for the hit area and focus ring, painted over.
  function darkBtn(id, x, y, w, h, label, o = {}) {
    button(id, x, y, w, h, '', { dark: true, disabled: o.disabled, onPress: o.onPress });
    rr(x, y, w, h, 7);
    ctx.fillStyle = o.disabled ? '#24282f' : o.primary ? (o.color || '#2f8f7f') : '#2e343d'; ctx.fill();
    ctx.strokeStyle = o.disabled ? '#30353d' : o.primary ? A.mix(o.color || '#2f8f7f', '#ffffff', .3) : '#454c57'; ctx.lineWidth = 1; ctx.stroke();
    text(label, x + w / 2, y + h / 2 + 4, { size: o.size || 11, color: o.disabled ? '#7d8691' : '#f6f4ee', align: 'center', max: w - 12 });
  }
  const lockGlyph = (x, y, color) => { const r = A.grid(ctx, x, y, 1); r(2, 0, 5, 1, color); r(1, 1, 1, 4, color); r(7, 1, 1, 4, color); r(0, 5, 9, 6, color); r(4, 7, 1, 2, '#15181d'); };
  function drawLegends() {
    const LG = L.LG, lg = career.legends, open = LG.IDS.filter(id => lg.open[id]).length;
    const backTo = () => scr.back === 'persona' ? go('persona', { back: scr.back0 }) : scr.back === 'world' ? go('world') : go('phone', { focus: 'app-legends' });
    const sel = LG.LEGEND[scr.sel] ? scr.sel : LG.LEGEND[scr.pick] ? scr.pick : lg.active || LG.IDS[0], l = LG.LEGEND[sel], isOpen = !!lg.open[sel];
    if (isOpen && !lg.seen[sel]) { lg.seen[sel] = true; save(); }
    const TEAL = '#4fd1c5', DIM = '#8d96a1';
    // Background and top bar
    const bg = ctx.createLinearGradient(0, 0, 0, 360); bg.addColorStop(0, '#191c21'); bg.addColorStop(1, '#0f1114');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, 360);
    ctx.fillStyle = '#0b0d10'; ctx.fillRect(0, 0, W, 40);
    button('back', 8, 7, 70, 26, '← Back', { size: 11, dark: true, onPress: backTo });
    button('legends-persona', 88, 8, 64, 24, '', { ghost: true, onPress: () => go('persona', { back: scr.back === 'persona' ? scr.back0 : scr.back }) });
    text('Persona', 120, 25, { size: 11, color: DIM, align: 'center' });
    text('Specialties', 166, 27, { size: 16, color: '#f6f4ee' });
    ctx.fillStyle = '#ffffff22'; ctx.fillRect(156, 12, 1, 18);
    text(`${open} of 5 unlocked`, W - 12, 20, { size: 10, color: '#f6f4ee', align: 'right' });
    text(`${career.sp} skill point${career.sp === 1 ? '' : 's'} · level ${career.level}`, W - 12, 32, { size: 8, color: DIM, align: 'right' });
    // The list
    LG.LEGENDS.forEach((x, i) => {
      const y = 52 + i * 50, on = !!lg.open[x.id], act = lg.active === x.id, picked = sel === x.id, lv = LG.level(lg, x.id);
      button('legend-' + x.id, 16, y, 218, 44, '', { ghost: true, onPress: () => { scr.sel = x.id; } });
      if (picked) { rr(16, y, 218, 44, 4); ctx.fillStyle = '#1e2329'; ctx.fill(); ctx.strokeStyle = TEAL; ctx.lineWidth = 1.5; ctx.stroke(); }
      else if (i) { ctx.fillStyle = '#2a2f36'; ctx.fillRect(22, y - 3, 206, 1); }
      text(x.title, 30, y + 20, { size: 13, color: picked ? '#ffffff' : on ? '#e3e1da' : '#b9bec5', max: 150 });
      const sub = on ? `${act ? 'Active · ' : ''}Mastery ${lv}/5` : `${x.short} · ${LG.challenges(career, x.id).filter(c => c.done).length}/3 done`;
      text(sub, 30, y + 34, { size: 8, color: act ? A.mix(x.color, '#ffffff', .25) : DIM, max: 150 });
      if (on) PSI.draw(ctx, 'lg:' + x.id, 204, y + 10, 1.5, x.color);
      else lockGlyph(212, y + 16, '#7d8691');
    });
    wrap('Specialties add their own skill tree, a signature move and five mastery levels.', 20, 318, 210, 11, { size: 9, color: '#b9bec5', maxLines: 2 });
    text('Only one can be active at a time.', 20, 342, { size: 9, color: TEAL });
    // The detail panel
    const px = 246, py = 52, pw = 382, ph = 262;
    const pg = ctx.createLinearGradient(px, py, px + pw, py + ph); pg.addColorStop(0, '#2a2e35'); pg.addColorStop(1, '#202329');
    rr(px, py, pw, ph, 8); ctx.fillStyle = pg; ctx.fill();
    // The portrait, rising from the bottom right, faded into the panel.
    ctx.save(); rr(px, py, pw, ph, 8); ctx.clip();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = isOpen ? 1 : .9;
    ctx.drawImage(legendPortrait(l, !isOpen), px + pw - 176, py + ph - 180);
    ctx.globalAlpha = 1;
    const fade = ctx.createLinearGradient(px + pw - 186, 0, px + pw - 130, 0); fade.addColorStop(0, '#262a31'); fade.addColorStop(1, '#262a3100');
    ctx.fillStyle = fade; ctx.fillRect(px + pw - 190, py, 64, ph);
    ctx.restore();
    // The tab in the corner: a lock, or the emblem once unlocked.
    rr(px + pw - 52, py, 44, 20, 5); ctx.fillStyle = '#3a3f47'; ctx.fill();
    if (isOpen) PSI.draw(ctx, 'lg:' + l.id, px + pw - 38, py + 2, 1, l.color); else lockGlyph(px + pw - 34, py + 5, '#d8dbe0');
    text(l.title.toUpperCase(), px + 16, py + 28, { size: 16, color: '#ffffff', max: 220 });
    text(`Inspired by ${l.name}`, px + 16, py + 42, { size: 10, color: TEAL, max: 220 });
    let ty = wrap(l.blurb, px + 16, py + 60, 182, 11, { size: 9, color: '#c9ccd1', maxLines: 4 });
    text(l.special.name, px + 16, ty + 10, { size: 10, color: '#ffffff' });
    wrap(LG.moveText(l, 1) + '.', px + 16, ty + 24, 182, 10, { size: 8, color: '#b9bec5', maxLines: 4 });
    if (!isOpen) {
      text('Unlock criteria:', px + 16, py + 190, { size: 9, color: '#c9ccd1' });
      LG.challenges(career, l.id).forEach((c, i) => {
        const y = py + 206 + i * 16;
        text(`${c.done ? '✓ ' : ''}${LEGEND_KEY[c.key] || c.label}`, px + 16, y, { size: 9, color: c.done ? '#6fcf8f' : '#e3e1da', max: 120 });
        const have = c.key === 'bestAvg' ? (c.have ? c.have.toFixed(1) : '–') : String(Math.min(c.have, c.need));
        const need = ` / ${c.need}`, nw = F.measure(need, 9);
        text(need, px + 192, y, { size: 9, color: '#9aa3ad', align: 'right' });
        text(have, px + 192 - nw, y, { size: 9, color: c.done ? '#6fcf8f' : '#e2b84f', align: 'right' });
      });
    } else {
      const mt = LG.meter(lg, l.id), lv = mt.lv, act = lg.active === l.id, next = l.levels[Math.min(4, lv)];
      text(`Mastery ${lv}/5`, px + 16, py + 186, { size: 10, color: '#ffffff' });
      bar(px + 86, py + 180, 106, 5, lv >= 5 ? 1 : mt.into, l.color, '#3a3f47');
      text(lv >= 5 ? 'Mastered: every level is yours' : `${mt.span} XP to level ${lv + 1}: ${next.name}`, px + 16, py + 200, { size: 8, color: '#b9bec5', max: 182 });
      const phrase = fx => L.PE.words(fx).join(', ');
      wrap(LG.levelText(l.id, Math.min(5, lv + (lv >= 5 ? 0 : 1)), phrase) + '.', px + 16, py + 213, 182, 10, { size: 8, color: DIM, maxLines: 2 });
      wrap(act ? `Earns mastery from ${l.feeds}.` : 'Make it active to earn mastery and use its levels.', px + 16, py + 239, 182, 10, { size: 8, color: act ? TEAL : '#e2b84f', maxLines: 2 });
    }
    // Below the panel
    const act = lg.active === l.id, cx = px + pw / 2;
    if (!isOpen) darkBtn('legend-active', cx - 155, 322, 150, 28, 'Locked', { disabled: true });
    else darkBtn('legend-active', cx - 155, 322, 150, 28, act ? 'Active' : `Make ${l.short} active`, { primary: !act, disabled: act, color: A.darker(l.color, .85), onPress: () => { if (L.setLegend(career, l.id)) { save(); toast(`${l.short} is your active specialty`); } } });
    darkBtn('legend-tree', cx + 5, 322, 150, 28, `${l.short}'s skill tree`, { primary: isOpen, color: '#2f8f7f', onPress: () => go('legendtree', { legend: l.id, tab: 'lg:' + l.id, from: { back: scr.back, back0: scr.back0 } }) });
  }
  function drawPersona() {
    const PE = L.PE, p = career.persona, who = PE.persona(p);
    menuBg();
    header('Persona', () => scr.back === 'world' ? go('world') : go('phone', { focus: 'app-persona' }), `${p.pp} PP to spend`);
    button('persona-legends', 404, 7, 120, 26, 'Specialties ★', { size: 10, dark: true, onPress: () => go('legends', { back: 'persona', back0: scr.back }) });
    const sel = PE.TRAIT[scr.trait] ? scr.trait : who.core || 'rebel', T = PE.TRAIT[sel];
    // Traits
    PE.TRAITS.forEach((t, i) => {
      const y = 48 + i * 44, rank = PE.rankOf(p, t.id), inv = PE.investInfo(p, t.id);
      button('trait-' + t.id, 12, y, 196, 40, '', { selected: sel === t.id, onPress: () => { if (scr.trait !== t.id) scr.ps = null; scr.trait = t.id; } });
      rr(17, y + 6, 4, 28, 2); ctx.fillStyle = t.color; ctx.fill();
      text(t.name, 28, y + 15, { size: 11, max: 120 });
      text(rankText(p, t.id), 28, y + 27, { size: 8, color: rank === 0 ? '#8a6416' : rank === 1 ? C.accent : C.muted, max: 140 });
      text(p.pts[t.id], 200, y + 20, { size: 14, align: 'right', color: rank >= 0 && rank < 2 ? t.color : C.muted });
      text('pts', 200, y + 30, { size: 8, align: 'right', color: C.muted });
      bar(28, y + 32, 140, 3, p.inst[t.id] / 100, t.color, '#e6e7dc');
      button('invest-' + t.id, 212, y + 4, 32, 32, '+1', { size: 11, disabled: !inv.ok, onPress: () => {
        const before = PE.ranking(p).slice(0, 2);
        if (!L.investTrait(career, t.id)) { toast(inv.why); return; }
        scr.trait = t.id; save();
        if (!afterRankChange(before)) toast(`+1 ${t.name} · ${p.pts[t.id]} points`);
      } });
    });
    // Fresh start
    const cost = PE.resetCost(career.level), canReset = p.paid > 0 && career.money >= cost;
    button('persona-reset', 12, 316, 232, 36, scr.confirmReset ? 'Tap again to confirm' : 'Fresh start (sports psychologist)', { size: 10, state: scr.confirmReset ? 'bad' : undefined, sub: p.paid ? `${money(cost)} · refunds ${p.paid} PP · urge points are lost` : 'Nothing spent yet', disabled: !canReset, onPress: () => {
      if (!scr.confirmReset) { scr.confirmReset = true; return; }
      scr.confirmReset = false;
      const r = L.resetPersona(career);
      if (r) { save(); toast(`Fresh start: ${r.refund} PP back for ${money(r.cost)}`); }
    } });
    // Selected trait, or an urge waiting for an answer
    if (p.urges.length) {
      const u = p.urges[0], t = PE.TRAIT[u], shift = rankShift(p, u);
      panel(252, 48, 376, 48, { fill: t.color, stroke: 'transparent' });
      text(`${t.name} urge${p.urges.length > 1 ? ` · ${p.urges.length} waiting` : ''}`, 262, 64, { size: 11, color: C.chalk, max: 222 });
      wrap(`Your play has been pure ${t.name}. Embrace it: +1 ${t.name} point, free${shift ? ` (${shift})` : ''}. Let it go: +${PE.LET_GO_XP} XP.`, 262, 77, 226, 9, { size: 8, color: C.chalk });
      const answer = yes => {
        const before = PE.ranking(p).slice(0, 2), r = L.resolveUrge(career, 0, yes);
        save();
        if (!r) return;
        scr.trait = r.trait;
        if (yes) { toast(r.pp ? `${t.name} is maxed: +1 PP instead` : `Embraced: +1 ${t.name}`); afterRankChange(before); }
        else toast(`Let go: +${PE.LET_GO_XP} XP${r.levels.length ? ` · Level ${career.level}!` : ''}`);
      };
      button('urge-yes', 494, 54, 64, 36, 'Embrace', { size: 10, dark: true, onPress: () => answer(true) });
      button('urge-no', 562, 54, 60, 36, 'Let go', { size: 10, dark: true, onPress: () => answer(false) });
    } else {
      panel(252, 48, 376, 48);
      text(T.name, 262, 65, { size: 13, color: T.color, max: 150 });
      text(rankText(p, sel), 618, 65, { size: 9, align: 'right', color: PE.rankOf(p, sel) === 0 ? '#8a6416' : C.muted, max: 200 });
      text(T.blurb, 262, 79, { size: 8, max: 356 });
      text(`Instinct ${Math.floor(p.inst[sel])}/100: ${T.feeds}`, 262, 90, { size: 8, color: C.muted, max: 356 });
    }
    // Playstyles of the selected trait: a list, and the chosen one in detail
    const list = PE.of(sel), cur = list.find(ps => ps.id === scr.ps) || list[0], top = PE.cap(p, sel);
    const pips = (id, x, y) => {
      const own = PE.owned(p, id), act = PE.level(p, id);
      for (let k = 0; k < 3; k++) {
        rr(x + k * 11, y, 9, 9, 2);
        ctx.fillStyle = k < act ? T.color : k < own ? '#b9bcb0' : k < top ? '#f8f7f2' : '#e6e7dc'; ctx.fill();
        ctx.strokeStyle = k < top ? T.color : C.line; ctx.lineWidth = 1; ctx.stroke();
      }
    };
    // Eight a trait: compact rows of icon, name, kind and level pips.
    list.forEach((ps, i) => {
      const x = 252, y = 102 + i * 21, w = 164, own = PE.owned(p, ps.id), act = PE.level(p, ps.id);
      button('ps-' + ps.id, x, y, w, 20, '', { selected: cur === ps, radius: 5, onPress: () => { scr.ps = ps.id; } });
      PSI.draw(ctx, ps.id, x + 3, y + 2, 1, T.color, { dim: !act });
      text(ps.name, x + 23, y + 9, { size: 9, max: w - 65, color: act ? C.ink : C.muted });
      const state = own > act ? (act ? `Lv${act} of ${own} works` : `Lv${own} asleep`) : PE.KIND(ps);
      text(state, x + 23, y + 18, { size: 8, max: w - 65, color: own > act ? C.bad : ps.special ? C.orange : C.muted });
      pips(ps.id, x + w - 38, y + 6);
    });
    {
      const x = 422, y = 102, w = 206, own = PE.owned(p, cur.id), act = PE.level(p, cur.id), info = PE.upgradeInfo(p, cur.id);
      panel(x, y, w, 166, { stroke: act ? T.color : C.line });
      // Its icon, twice size, on a tile in the trait colour.
      rr(x + 6, y + 6, 36, 36, 6); ctx.fillStyle = act ? A.mix(T.color, '#ffffff', .82) : '#ecede5'; ctx.fill();
      PSI.draw(ctx, cur.id, x + 8, y + 8, 2, T.color, { dim: !act });
      text(cur.name, x + 48, y + 16, { size: 11, max: w - 54, color: act ? T.color : C.ink });
      text(cur.special ? 'Special: a match button' : PE.KIND(cur), x + 48, y + 27, { size: 8, max: w - 54, color: C.orange });
      let ly = Math.max(y + 47, wrap(cur.about, x + 48, y + 38, w - 54, 9, { size: 8, color: C.muted, maxLines: 2 })) + 3;
      for (let lv = 1; lv <= 3; lv++) {
        const color = lv <= act ? C.ink : lv <= own ? C.bad : lv <= top ? '#6b6f66' : '#a9ab9f';
        ly = wrap(`Lv${lv}${lv > top ? ' (locked)' : ''}: ${PE.describe(cur.id, lv, true)}`, x + 8, ly, w - 16, 9, { size: 8, color, maxLines: 3 }) + 2;
      }
      button('ps-up', x + 6, y + 144, w - 12, 18, info.ok ? `${own ? 'Upgrade to' : 'Learn'} Lv${info.next} · ${info.cost} PP` : info.why, { size: 8, radius: 5, primary: info.ok, disabled: !info.ok, onPress: () => {
        if (!L.upgradePlaystyle(career, cur.id)) return;
        save();
        toast(cur.special && PE.owned(p, cur.id) === 1 ? `${cur.name} learned: its button appears with your skill moves in matches` : `${cur.name} level ${PE.owned(p, cur.id)}`);
      } });
    }
    // Who you are: the title, the signature of your two traits, and any clash
    panel(252, 276, 376, 76, { fill: who.core ? C.tint : C.card });
    if (!who.core) {
      text('No persona yet', 262, 294, { size: 13 });
      wrap(`Put PP into traits. Your top trait is your Core (playstyles up to level 3), the second your Side (level 1); a tie goes to the trait that got there first. Level 2 needs ${PE.NEED[1]} points in the trait, level 3 needs ${PE.NEED[2]}. You earn 1 PP each level (2 every fifth).`, 262, 308, 356, 10, { size: 8, color: C.muted });
    } else {
      text(who.title, 262, 294, { size: 13, max: 200 });
      text(`★ ${PE.TRAIT[who.core].name} ${p.pts[who.core]}${who.side ? ` · ${PE.TRAIT[who.side].name} ${p.pts[who.side]}` : ''}`, 618, 294, { size: 9, color: C.muted, align: 'right', max: 160 });
      if (who.pair) {
        const head = `Signature · ${who.pair.name}${who.ready ? '' : ` (needs Core ${PE.SIGNATURE[0]} and Side ${PE.SIGNATURE[1]})`}: `;
        const y2 = wrap(head + PE.describePair(who.pair) + '. ' + who.pair.about, 262, 309, 356, 10, { size: 8, color: who.ready ? C.ink : C.muted, maxLines: who.clash ? 2 : 4 });
        if (who.clash) wrap(PE.CLASH_TEXT, 262, y2, 356, 10, { size: 8, color: C.bad, maxLines: 2 });
      } else wrap('Put points into a second trait to pick your Side: every pair of traits has its own signature, and some pairs clash.', 262, 309, 356, 10, { size: 8, color: C.muted });
    }
  }

  // League
  function drawLeague() {
    menuBg();
    header(career.league.name, () => scr.back === 'world' ? go('world') : go('phone', { focus: 'app-league' }), `Season ${L.seasonLabel(career.season)}`);
    panel(12, 48, 404, 304);
    // The Golden Boot race (D41): the league's top scorers, you among them.
    button('league-scorers', 150, 54, 78, 16, scr.scorers ? 'Table ▶' : 'Top scorers ▶', { size: 8, radius: 5, onPress: () => { scr.scorers = !scr.scorers; } });
    if (scr.scorers) {
      text('Golden Boot', 24, 66, { size: 9, color: C.muted }); text('Goals', 400, 66, { size: 9, color: C.muted, align: 'right' });
      const rows = L.topScorers(career, 12);
      rows.forEach((r, i) => {
        const y = 74 + i * 22, mine = r.me, t = L.team(career.league, r.team);
        if (mine) { rr(18, y, 392, 20, 6); ctx.fillStyle = C.tint; ctx.fill(); }
        text(mine && i >= 12 ? '…' : i + 1, 24, y + 14, { size: 10 });
        if (t) A.badge(ctx, 42, y + 3, 14, t.colors);
        text(r.name, 64, y + 14, { size: 10, max: 180, color: mine ? C.accent : C.ink });
        text(r.club, 260, y + 14, { size: 9, color: C.muted, max: 90 });
        text(r.goals, 400, y + 14, { size: 11, align: 'right' });
      });
    } else {
    const cols = [['P', 266], ['W', 292], ['D', 316], ['L', 340], ['GD', 368], ['Pts', 400]];
    text('#', 24, 66, { size: 9, color: C.muted });
    text('Team', 72, 66, { size: 9, color: C.muted });
    cols.forEach(([label, x]) => text(label, x, 66, { size: 9, color: C.muted, align: 'right' }));
    const table = L.standings(career.league), step = Math.min(42, 276 / table.length);
    table.forEach((row, i) => {
      const y = 72 + i * step, mine = row.team.id === career.club;
      if (mine) { rr(18, y, 392, step - 2, 6); ctx.fillStyle = C.tint; ctx.fill(); }
      text(i + 1, 24, y + step / 2 + 4, { size: 10 });
      A.badge(ctx, 42, y + 3, Math.min(18, step - 8), row.team.colors);
      text(row.team.name, 72, y + step / 2 + (step > 30 ? -1 : 4), { size: 10, max: 180 });
      if (step > 30) text(`${row.team.rating} rated`, 72, y + step / 2 + 11, { size: 8, color: C.muted });
      [row.p, row.w, row.d, row.l, row.gf - row.ga, row.pts].forEach((value, k) => text(k === 4 && value > 0 ? '+' + value : value, cols[k][1], y + step / 2 + 4, { size: 10, align: 'right' }));
    });
    }
    panel(424, 48, 204, 304);
    text('Fixtures', 436, 66, { size: 10, color: C.muted });
    if (career.euro) button('league-europe', 488, 54, 66, 18, `${career.euro.id} ▶`, { size: 8, radius: 5, onPress: () => go('europe', { back: 'league', leagueBack: scr.back }) });
    if (career.cup) button('league-cup', 560, 54, 60, 18, 'Cup ▶', { size: 8, radius: 5, onPress: () => go('cup', { back: 'league', leagueBack: scr.back }) });
    // Two a week, so show the fourteen around the next one.
    const lg = career.league, rows = 14, first = clamp(lg.next - 4, 0, Math.max(0, lg.fixtures.length - rows));
    for (let i = first; i < Math.min(lg.fixtures.length, first + rows); i++) {
      const f = L.fixtureAt(career, i), res = L.clubResult(career, i), y = 84 + (i - first) * 19;
      const week = lg.plan.findIndex(rs => rs.includes(i)) + 1, mid = lg.plan[week - 1].length > 1 && lg.plan[week - 1][0] === i;
      text(`W${week} ${mid ? (L.euroWeek(career, week) ? 'Thu' : 'Tue') : 'Sat'}`, 436, y, { size: 8, color: C.muted });
      text(`${f.isHome ? 'H' : 'A'} ${f.them.name}`, 476, y, { size: 9, color: i === lg.next ? C.orange : C.ink, max: 112 });
      if (res) {
        const mine = f.isHome ? res.hg : res.ag, theirs = f.isHome ? res.ag : res.hg;
        text(`${mine}–${theirs}`, 616, y, { size: 9, align: 'right', color: mine > theirs ? C.good : mine < theirs ? C.bad : C.muted });
      } else if (i === lg.next) text('next', 616, y, { size: 9, align: 'right', color: C.orange });
    }
  }

  // The cup: every round's ties, drawn afresh each round as in the real cups.
  function drawCup() {
    menuBg();
    const cup = career.cup, back = () => scr.back === 'world' ? go('world') : scr.back === 'league' ? go('league', { back: scr.leagueBack }) : go('phone', { focus: 'app-cup' });
    header(cup ? cup.name : 'Cup', back, cup ? `${L.seasonLabel(cup.season)}${L.cupStatus(career) ? ' · ' + L.cupStatus(career) : ''}` : '');
    if (!cup) { panel(12, 48, 616, 60); text('No cup for you this season. A new one starts next season.', 28, 82, { size: 11, color: C.muted }); return; }
    const me = cup.teams.findIndex(t => t.id === career.club), n = cup.rounds.length, colW = Math.floor((616 - (n - 1) * 8) / n);
    const first = cup.rounds[0].ties.length, top = 70, area = 272;
    cup.rounds.forEach((round, k) => {
      const x = 12 + k * (colW + 8), count = first >> k, slot = area / count, bh = Math.min(32, slot - 4);
      text(round.name, x + 2, 58, { size: 10, color: round.res ? C.muted : C.ink, max: colW - 50 });
      text(`week ${round.week}`, x + colW - 2, 58, { size: 8, color: C.muted, align: 'right' });
      for (let i = 0; i < count; i++) {
        const y = Math.round(top + slot * (i + .5) - bh / 2), pair = round.ties?.[i], res = round.res?.[i], mine = pair && pair.includes(me);
        panel(x, y, colW, bh, { fill: mine ? C.tint : C.card, stroke: mine ? C.accent : C.line, radius: 4 });
        if (!pair) { text('Draw to come', x + 6, y + bh / 2 + 3, { size: 8, color: C.muted }); continue; }
        pair.forEach((t, j) => {
          const team = cup.teams[t], lost = res && res.win !== t, ty = y + bh / 2 - 3 + j * 12;
          text(team.name, x + 6, ty, { size: 8, color: lost ? C.muted : t === me ? C.accent : C.ink, max: colW - 44 });
          if (res) text(`${j ? res.ag : res.hg}${res.pens ? ` (${res.pens[j]})` : ''}`, x + colW - 5, ty, { size: 8, align: 'right', color: lost ? C.muted : C.ink });
        });
      }
      if (k === n - 1 && cup.winner != null) {
        const y = Math.round(top + area / 2 + bh / 2 + 18);
        text('Winners', x + colW / 2, y, { size: 9, color: C.muted, align: 'center' });
        text(cup.teams[cup.winner].name, x + colW / 2, y + 16, { size: 12, color: '#8a6416', align: 'center', max: colW - 8 });
      }
    });
    text('Single matches, straight to penalties if level. Ties are on Thursday or Friday of the week shown.', 12, 352, { size: 8, color: C.muted, max: 616 });
  }

  // The Champions League (or the continent's competition): the league phase table or the
  // groups, your matches, and the knockout bracket with both legs and the aggregate.
  function drawEurope() {
    menuBg();
    const euro = career.euro, back = () => scr.back === 'world' ? go('world') : scr.back === 'league' ? go('league', { back: scr.leagueBack }) : go('phone', { focus: 'app-europe' });
    const status = L.euroStatus(career);
    header(euro ? euro.name : 'Champions League', back, euro ? `${L.seasonLabel(euro.season)}${status ? ' · ' + status : ''}` : '');
    if (!euro) {
      panel(12, 48, 616, 60);
      text(career.youth ? 'Sign your first professional contract to play in your continent\'s champions competition.' : 'No continental competition for you this season. A new one starts next season.', 28, 82, { size: 11, color: C.muted, max: 590 });
      return;
    }
    const me = euro.teams.findIndex(t => t.id === career.club), stageName = euro.phase === 'groups' ? 'Groups' : 'League phase';
    const tab = euro.phase ? scr.tab || (euro.ko[0].ties ? 'ko' : 'phase') : 'ko';
    if (euro.phase) {
      button('eu-phase', 12, 48, 110, 20, stageName, { size: 9, radius: 5, primary: tab === 'phase', onPress: () => { scr.tab = 'phase'; } });
      button('eu-ko', 128, 48, 110, 20, 'Knockouts', { size: 9, radius: 5, primary: tab === 'ko', onPress: () => { scr.tab = 'ko'; } });
    }
    if (tab === 'phase') {
      if (euro.phase === 'groups') euro.groups.forEach((g, k) => {
        const x = 12 + (k % 2) * 184, y = 76 + Math.floor(k / 2) * 138;
        panel(x, y, 178, 132);
        text(`Group ${'ABCD'[k]}`, x + 10, y + 16, { size: 10, color: C.muted });
        [['P', 124], ['GD', 148], ['Pts', 170]].forEach(([l, cx]) => text(l, x + cx, y + 16, { size: 8, color: C.muted, align: 'right' }));
        L.phaseTable(euro, g).forEach((row, i) => {
          const t = euro.teams[row.i], ry = y + 24 + i * 26, mine = row.i === me;
          if (mine) { rr(x + 4, ry, 170, 24, 5); ctx.fillStyle = C.tint; ctx.fill(); }
          if (i === 2) { ctx.fillStyle = C.line; ctx.fillRect(x + 6, ry - 1, 166, 1); }
          A.badge(ctx, x + 8, ry + 4, 15, t.colors);
          text(t.name, x + 28, ry + 15, { size: 9, max: 82, color: mine ? C.accent : C.ink });
          [row.p, row.gf - row.ga, row.pts].forEach((v, j) => text(j === 1 && v > 0 ? '+' + v : v, x + [124, 148, 170][j], ry + 15, { size: 9, align: 'right' }));
        });
      });
      else {
        panel(12, 74, 360, 278);
        text('#', 22, 88, { size: 8, color: C.muted });
        text('Club', 58, 88, { size: 8, color: C.muted });
        const cols = [['P', 258], ['W', 278], ['D', 296], ['L', 314], ['GD', 338], ['Pts', 362]];
        cols.forEach(([l, cx]) => text(l, cx, 88, { size: 8, color: C.muted, align: 'right' }));
        L.phaseTable(euro, euro.teams.map((_, i) => i)).forEach((row, i) => {
          const t = euro.teams[row.i], y = 92 + i * 14.5, mine = row.i === me;
          if (mine) { rr(16, y, 352, 14, 4); ctx.fillStyle = C.tint; ctx.fill(); }
          if (i === 8) { ctx.fillStyle = C.accent; ctx.fillRect(18, y - 1, 348, 1); }
          text(i + 1, 22, y + 10, { size: 8, color: i < 8 ? C.ink : C.muted });
          A.badge(ctx, 38, y + 2, 10, t.colors);
          text(t.name, 58, y + 10, { size: 8, max: 160, color: mine ? C.accent : C.ink });
          [row.p, row.w, row.d, row.l, row.gf - row.ga, row.pts].forEach((v, j) => text(j === 4 && v > 0 ? '+' + v : v, cols[j][1], y + 10, { size: 8, align: 'right' }));
        });
      }
      // Your matches, all the way through.
      panel(380, 74, 248, 278);
      text(me >= 0 ? 'Your matches' : 'Your club is not in it', 392, 92, { size: 10, color: C.muted });
      if (me < 0) { wrap(`Finish in the top ${L.CONTINENTAL[L.LEAGUES[career.league.id].region].slots[career.league.id]} of the ${L.LEAGUES[career.league.id].name} to play in it next season.`, 392, 112, 224, 12, { size: 9 }); return; }
      let y = 110;
      euro.days.forEach(day => {
        const i = day.fx ? day.fx.findIndex(p => p.includes(me)) : -1;
        if (i < 0 || y > 340) return;
        const [h, a] = day.fx[i], home = h === me, opp = euro.teams[home ? a : h], next = L.euroFixture(career)?.day === euro.days.indexOf(day);
        text(`W${day.week} ${L.euroDayCode(euro, day)}`, 392, y, { size: 8, color: C.muted });
        text(`${day.stage === euro.ko.length - 1 ? 'v' : home ? 'H' : 'A'} ${opp.name}`, 446, y, { size: 9, max: 132, color: next ? C.orange : C.ink });
        if (day.res) { const [hg, ag] = day.res[i], us = home ? hg : ag, them = home ? ag : hg; text(`${us}–${them}`, 616, y, { size: 9, align: 'right', color: us > them ? C.good : us < them ? C.bad : C.muted }); }
        else if (next) text('next', 616, y, { size: 9, align: 'right', color: C.orange });
        y += 19;
      });
      return;
    }
    // Knockouts: a column a round, both legs and the aggregate in each tie.
    const top = euro.phase ? 76 : 50, n = euro.ko.length, colW = Math.floor((616 - (n - 1) * 8) / n), area = 352 - 18 - top, first = euro.ko[0].legs ? (euro.phase ? 4 : 8) : 4;
    euro.ko.forEach((round, k) => {
      const x = 12 + k * (colW + 8), count = first >> k, slot = (area - 12) / count, bh = Math.min(34, slot - 4);
      const legs = euro.days.filter(d => d.stage === k);
      text(round.name, x + 2, top + 8, { size: 10, color: round.win ? C.muted : C.ink, max: colW - 54 });
      text(`wk ${legs.map(d => d.week).join(', ')}`, x + colW - 2, top + 8, { size: 8, color: C.muted, align: 'right' });
      for (let i = 0; i < count; i++) {
        const y = Math.round(top + 14 + slot * (i + .5) - bh / 2), tie = round.ties?.[i], mine = tie && tie.includes(me);
        panel(x, y, colW, bh, { fill: mine ? C.tint : C.card, stroke: mine ? C.accent : C.line, radius: 4 });
        if (!tie) { text(k === 0 && euro.phase ? (euro.phase === 'groups' ? 'Group winner v runner-up' : 'From the top eight') : 'To be decided', x + 6, y + bh / 2 + 3, { size: 8, color: C.muted, max: colW - 10 }); continue; }
        tie.forEach((t, j) => {
          const team = euro.teams[t], lost = round.win && round.win[i] !== t, ty = y + bh / 2 - 3 + j * 12;
          const goals = legs.map(d => d.res ? d.res[i][d.fx[i][0] === t ? 0 : 1] : null).filter(g => g != null);
          text(team.name, x + 6, ty, { size: 8, color: lost ? C.muted : t === me ? C.accent : C.ink, max: colW - 64 });
          if (goals.length) {
            const agg = goals.reduce((a, b) => a + b, 0), pens = round.pens?.[i];
            text(`${goals.length > 1 ? goals.join(' ') + ' · ' : ''}${agg}${pens ? ` (${pens[j]})` : ''}`, x + colW - 5, ty, { size: 8, align: 'right', color: lost ? C.muted : C.ink });
          }
        });
      }
      if (k === n - 1 && euro.winner != null) {
        const y = Math.round(top + 14 + (area - 12) / 2 + bh / 2 + 18);
        text('Winners', x + colW / 2, y, { size: 9, color: C.muted, align: 'center' });
        text(euro.teams[euro.winner].name, x + colW / 2, y + 16, { size: 12, color: '#8a6416', align: 'center', max: colW - 8 });
      }
    });
    const legsText = euro.ko[0].legs > 1 ? 'Two legs and the aggregate (penalties if level), then a one-match final.' : 'One-off ties, penalties if level.';
    text(`${euro.phase === 'league' ? 'Top eight go through. ' : euro.phase === 'groups' ? 'Top two of each group go through. ' : ''}${legsText} Tue or Wed.`, 12, 352, { size: 8, color: C.muted, max: 616 });
  }

  // Inbox and transfers
  function offerCard(offer, i, x, y, w, onSign, onTalk) {
    const club = L.CLUBS[offer.club], league = L.LEAGUES[club.league], blocked = !!career.deal;
    panel(x, y, w, 62);
    A.badge(ctx, x + 10, y + 10, 30, club.colors, club.short);
    text(club.name, x + 50, y + 22, { size: 11, max: w - 160 });
    text(`${league.name} · ${'★'.repeat(club.tier)} · ${L.CITY[club.city].name}`, x + 50, y + 37, { size: 9, color: C.muted, max: w - 156 });
    text(`${offer.role} · ${money(L.offerTerms(career, offer.club).wage)} a week · ${offer.link === 'home' ? 'home league' : offer.link === 'scouted' ? 'scouted you' : 'abroad'}`, x + 50, y + 52, { size: 9, color: offer.link === 'abroad' ? C.orange : C.accent, max: w - 156 });
    button('sign-' + i, x + w - 96, y + 8, 84, 22, 'Sign', { primary: true, size: 11, disabled: blocked, onPress: onSign });
    button('talk-' + i, x + w - 96, y + 34, 84, 20, 'Negotiate', { size: 10, disabled: blocked, onPress: onTalk });
  }
  // The contract you have, or the move you have agreed.
  function contractLine() {
    const k = career.contract, d = career.deal;
    if (d) return [`Agreed: you join ${L.CLUBS[d.club].name} ${d.at === 'mid' ? `in week ${L.windowWeek(career)}` : 'in the summer'} · ${money(d.wage)} a week`, C.accent];
    if (career.youth) return [`Academy player · ${money(300)} a week`, C.muted];
    if (!k) return ['', C.muted];
    const last = k.until <= career.season;
    return [`Contract: ${L.CLUBS[k.club].name} · ${money(k.wage)} a week · until ${L.seasonLabel(k.until)}${last ? ' · final year' : ''}`, last ? C.orange : C.muted];
  }
  const windowNote = () => ({ open: 'Window open: moves happen now', before: `Agreed moves happen in week ${L.windowWeek(career)}`, after: 'Agreed moves happen in the summer', summer: 'Summer window open' })[L.transferWindow(career)];
  function startTalks(clubId, from) {
    const t = L.openTalks(career, clubId);
    if (t.error) { toast(t.error); return; }
    save();
    go('talk', { from, ask: { wage: t.offer.wage, years: t.offer.years, bonus: t.offer.bonus }, step: Math.max(50, Math.round(t.offer.wage * .05 / 50) * 50) });
  }
  function drawInbox() {
    menuBg();
    header('Transfers & inbox', () => scr.back === 'world' ? go('world') : go('phone', { focus: 'app-transfers' }), career.offers.length ? `${career.offers.length} offer${career.offers.length > 1 ? 's' : ''}` : '');
    const [line, color] = contractLine();
    panel(12, 46, 616, 30);
    text(line, 24, 65, { size: 10, color, max: 440 });
    button('negotiate', 472, 50, 150, 22, 'Talk to any club ▶', { size: 10, primary: !career.offers.length, onPress: () => go('clubs', { from: { name: 'inbox', back: scr.back }, page: 0 }) });
    let y = 80;
    if (career.offers.length) {
      text(`Transfer offers · window closes after week ${L.windowWeek(career) + 1}`, 12, y + 12, { size: 10, color: C.orange });
      career.offers.forEach((offer, i) => offerCard(offer, i, 12 + (i % 2) * 312, y + 18 + Math.floor(i / 2) * 66, 304, () => {
        const club = L.CLUBS[offer.club];
        L.joinClub(career, offer.club);
        enterCity(wd().home, 'home');
        PH.send('agent', `Done deal! Welcome to ${club.name}. I found you a club flat in ${L.CITY[club.city].name}.`);
        save(); go('world'); toast(`Signed for ${club.name}! Welcome to ${world.city.name}.`);
      }, () => startTalks(offer.club, { name: 'inbox', back: scr.back })));
      y += 20 + Math.ceil(career.offers.length / 2) * 66;
    }
    const per = Math.max(1, Math.floor((338 - y) / 44));
    const pages = Math.max(1, Math.ceil(career.inbox.length / per));
    const page = clamp(scr.page || 0, 0, pages - 1);
    career.inbox.slice(page * per, page * per + per).forEach((msg, i) => {
      const my = y + 4 + i * 44;
      panel(12, my, 616, 40);
      text(msg.title, 24, my + 16, { size: 11, max: 480 });
      text(msg.when, 616, my + 16, { size: 9, color: C.muted, align: 'right' });
      text(msg.body, 24, my + 31, { size: 9, color: C.muted, max: 590 });
    });
    if (pages > 1) {
      button('page-prev', 12, 330, 70, 26, '◀', { size: 11, disabled: page === 0, onPress: () => { scr.page = page - 1; } });
      button('page-next', 558, 330, 70, 26, '▶', { size: 11, disabled: page === pages - 1, onPress: () => { scr.page = page + 1; } });
    }
  }
  // Every club, by league or by interest: talk to any of them, at any moment of the season.
  const LEVEL_COLOR = { keen: '#2f7d4a', interested: '#2f6b5e', doubtful: '#c0702a' };
  function backTo(from) {
    if (from?.name === 'season' || from?.name === 'agency' || from?.name === 'office') go(from.name);
    else if (from?.name === 'clubs') go('clubs', from.clubs);
    else go('inbox', { back: from?.back, page: 0 });
  }
  function drawClubs() {
    menuBg();
    const from = scr.from;
    header('Talk to clubs', () => backTo(from), windowNote());
    const [line, color] = contractLine();
    text(line, 12, 58, { size: 10, color, max: 616 });
    if (career.deal) {
      const d = career.deal, club = L.CLUBS[d.club];
      panel(12, 70, 616, 120);
      A.badge(ctx, 28, 86, 40, club.colors, club.short);
      text(`Agreed: ${club.name}`, 82, 100, { size: 15, max: 520 });
      text(`${L.LEAGUES[club.league].name} · ${L.CITY[club.city].name} · ${L.roleFor(L.ovr(career), L.clubRating(club))}`, 82, 118, { size: 10, color: C.muted, max: 520 });
      text(`${money(d.wage)} a week · ${d.years} season${d.years > 1 ? 's' : ''} · ${money(d.bonus)} signing bonus · joins ${d.at === 'mid' ? `in week ${L.windowWeek(career)}` : 'in the summer'}`, 82, 136, { size: 10, color: C.accent, max: 530 });
      text('While a move is agreed, talks with other clubs are closed.', 28, 166, { size: 9, color: C.muted });
      button('deal-off', 448, 152, 168, 26, 'Call it off (−15 rep)', { size: 10, state: 'bad', onPress: () => { L.cancelDeal(career); save(); toast('Deal called off.'); } });
      return;
    }
    const pages = ['Interested in you', ...Object.values(L.LEAGUES).map(lg => lg.name)];
    const page = (scr.page + pages.length) % pages.length;
    button('cl-prev', 12, 66, 34, 24, '◀', { size: 11, onPress: () => { scr.page = page - 1; } });
    button('cl-next', 594, 66, 34, 24, '▶', { size: 11, onPress: () => { scr.page = page + 1; } });
    text(pages[page], 320, 83, { size: 13, align: 'center' });
    text(`${page + 1}/${pages.length}`, 580, 83, { size: 8, color: C.muted, align: 'right' });
    let rows;
    if (page === 0) {
      const all = L.interestedClubs(career);
      rows = [...all.filter(r => r.renew), ...all.filter(r => !r.renew).slice(0, 9)];
    } else rows = Object.values(L.LEAGUES)[page - 1].clubs.map(c => ({ id: c.id, ...L.clubInterest(career, c.id) }));
    const cols = [['Club', 40], ['League', 196], ['Level', 292], ['Role', 352], ['Wage', 412], ['Interest', 482]];
    cols.forEach(([label, x]) => text(label, x, 104, { size: 8, color: C.muted }));
    rows.forEach((row, i) => {
      const club = L.CLUBS[row.id], y = 110 + i * 23, talking = career.talks?.club === row.id;
      panel(12, y, 616, 21, { radius: 5, fill: row.renew ? C.tint : C.card });
      A.badge(ctx, 18, y + 3, 15, club.colors);
      text(row.renew ? `${club.name} (yours)` : club.name, 40, y + 15, { size: 10, max: 150 });
      text(L.LEAGUES[club.league].name, 196, y + 15, { size: 8, color: C.muted, max: 90 });
      text(`${'★'.repeat(club.tier)} ${L.clubRating(club)}`, 292, y + 15, { size: 8, color: '#8a6416' });
      text(L.roleFor(L.ovr(career), L.clubRating(club)), 352, y + 15, { size: 8, max: 56 });
      text(`${money(L.marketWage(career, row.id))}`, 412, y + 15, { size: 8, color: C.muted, max: 66 });
      const label = row.level === 'no' ? row.reason : row.renew ? 'New contract' : row.offer ? 'Offer made' : L.TALK_LEVELS[row.level].label;
      text(label, 482, y + 15, { size: 8, color: row.level === 'no' ? C.muted : row.offer ? C.good : LEVEL_COLOR[row.level], max: 84 });
      button('cl-talk-' + row.id, 570, y + 2, 54, 17, talking ? 'Resume' : 'Talk', { size: 9, radius: 5, primary: talking, disabled: row.level === 'no', onPress: () => startTalks(row.id, { name: 'clubs', clubs: { from, page } }) });
    });
    if (!rows.length) text('No club is interested this week. Train, play well, or hire an agent.', 320, 160, { size: 10, color: C.muted, align: 'center' });
    text('Wage: about what the club would pay you a week. Interest changes every week. An agent finds more clubs.', 12, 352, { size: 8, color: C.muted, max: 616 });
  }
  function drawTalk() {
    menuBg();
    const t = career.talks;
    if (!t) { backTo(scr.from); return; }
    const club = L.CLUBS[t.club], ask = scr.ask, step = scr.step || 50;
    header(t.renew ? 'New contract talks' : `Talks: ${club.name}`, () => backTo(scr.from), t.renew ? 'Your club' : `They are: ${L.TALK_LEVELS[t.level].label.toLowerCase()}`);
    panel(12, 48, 300, 202);
    A.badge(ctx, 24, 58, 34, club.colors, club.short);
    text(club.name, 68, 72, { size: 13, max: 236 });
    text(`${L.LEAGUES[club.league].name} · ${L.CITY[club.city].name}`, 68, 87, { size: 9, color: C.muted, max: 236 });
    text(`${L.roleFor(L.ovr(career), L.clubRating(club))} · ${L.clubRating(club)} rated · you ${L.ovr(career)}`, 68, 100, { size: 9, color: C.accent, max: 236 });
    text(t.renew ? 'Their new offer' : 'Their offer', 24, 126, { size: 11, color: C.orange });
    const start = career.week > L.seasonLength(career) ? career.season + 1 : career.season;
    [['Wage a week', money(t.offer.wage)], ['Seasons', `${t.offer.years} (to ${L.seasonLabel(start + t.offer.years - 1)})`], ['Signing bonus', money(t.offer.bonus)]].forEach(([label, value], i) => {
      text(label, 24, 148 + i * 22, { size: 10, color: C.muted }); text(value, 300, 148 + i * 22, { size: 12, align: 'right' });
    });
    const when = t.renew ? 'Starts now' : { open: 'You move now', before: `You move in week ${L.windowWeek(career)}, when the window opens`, after: 'You move in the summer', summer: 'You move this summer' }[L.transferWindow(career)];
    text(when, 24, 222, { size: 9, color: C.accent, max: 276 });
    if (!career.youth && career.contract) text(`Now: ${money(career.contract.wage)} a week until ${L.seasonLabel(career.contract.until)}`, 24, 238, { size: 9, color: C.muted, max: 276 });
    panel(324, 48, 304, 202);
    text('Your demands', 336, 72, { size: 11, color: C.orange });
    const rows = [
      ['wage', 'Wage a week', money(ask.wage), step, 50, 1e7],
      ['years', 'Seasons', String(ask.years), 1, 1, 5],
      ['bonus', 'Signing bonus', money(ask.bonus), Math.max(50, Math.round(t.offer.wage / 50) * 50), 0, 1e8]
    ];
    rows.forEach(([key, label, value, d, lo, hi], i) => {
      const y = 86 + i * 44;
      text(label, 336, y + 16, { size: 10, color: C.muted });
      button(`ask-${key}-down`, 440, y + 2, 30, 24, '−', { size: 13, disabled: ask[key] - d < lo, onPress: () => { ask[key] = Math.max(lo, ask[key] - d); } });
      text(value, 532, y + 19, { size: 12, align: 'center' });
      button(`ask-${key}-up`, 594, y + 2, 30, 24, '+', { size: 13, disabled: ask[key] + d > hi, onPress: () => { ask[key] = Math.min(hi, ask[key] + d); } });
    });
    if (t.hint) text(`Your agent: they could go to about ${money(t.hint)} a week`, 336, 238, { size: 9, color: C.accent, max: 284 });
    panel(12, 256, 616, 40);
    text(`“${t.line}”`, 24, 280, { size: 11, max: 470 });
    text('Patience', 518, 274, { size: 8, color: C.muted });
    for (let i = 0; i < t.start; i++) text('♥', 518 + i * 16, 290, { size: 15, color: i < t.patience ? C.bad : '#c9cbc0' });
    const done = r => {
      const club = L.CLUBS[r.club || t.club];
      if (r.kind === 'renewed') { save(); backTo(scr.from); toast(`New contract: ${money(r.terms.wage)} a week until ${L.seasonLabel(r.until)}.`); return; }
      if (r.kind === 'moved') {
        enterCity(wd().home, 'home');
        PH.send('agent', `Done deal! Welcome to ${club.name}. I found you a club flat in ${L.CITY[club.city].name}.`);
        save(); go('world'); toast(`Signed for ${club.name}! Welcome to ${world.city.name}.`); return;
      }
      PH.send('agent', `Agreed with ${club.name}: ${money(r.terms.wage)} a week. You join them ${r.at === 'mid' ? `when the window opens in week ${L.windowWeek(career)}` : 'in the summer'}.`);
      save(); backTo(scr.from); toast(`Agreed! You join ${club.name} ${r.at === 'mid' ? `in week ${L.windowWeek(career)}` : 'in the summer'}.`);
    };
    button('talk-accept', 12, 304, 200, 34, 'Accept their offer', { primary: true, onPress: () => done(L.agree(career)) });
    button('talk-counter', 220, 304, 200, 34, 'Counter-offer', { onPress: () => {
      const r = L.counterOffer(career, ask);
      if (r.result === 'accepted') done(L.agree(career));
      else if (r.result === 'broken') { save(); backTo(scr.from); toast(t.renew ? 'The board ended the talks. Try again in four weeks.' : `${club.name} walked away from the talks.`); }
      else save();
    } });
    button('talk-leave', 428, 304, 200, 34, 'Walk away', { onPress: () => { career.talks = null; save(); backTo(scr.from); } });
    text('Ask within their limit and they say yes. Ask too much and they lose patience.', 12, 352, { size: 8, color: C.muted, max: 616 });
  }
  function drawSeason() {
    menuBg();
    if (!career.pendingSeason) { career.pendingSeason = L.endSeason(career); save(); }
    const sum = career.pendingSeason;
    header(`Season ${L.seasonLabel(career.season)} review`, null, `Age ${career.age}`);
    panel(12, 50, 250, 300, { fill: sum.champion ? '#f5ecd3' : C.card });
    text(sum.champion ? 'Champions!' : `Finished ${ord(sum.place)}`, 28, 84, { size: 22, color: sum.champion ? '#8a6416' : C.ink });
    text(sum.clubName, 28, 104, { size: 11, max: 220 });
    text(career.league.name, 28, 120, { size: 9, color: C.muted, max: 220 });
    [['Apps', sum.apps], ['Goals', sum.goals], ['Assists', sum.assists], ['Stops', sum.tackles], ['Avg rating', sum.avg || '–']].forEach(([label, value], i) => {
      text(label, 28, 144 + i * 18, { size: 11, color: C.muted }); text(value, 246, 144 + i * 18, { size: 13, align: 'right' });
    });
    const lines = [], su = L.summer(career), last = career.history[career.history.length - 1];
    // The biggest news first (D49): the Ballon d'Or and the World Cup, then the season's awards (D41).
    const awards = (last?.season === career.season ? last.awards : sum.awards?.list) || [];
    const bd = awards.find(a => a.startsWith("Ballon d'Or")), wcAwards = awards.filter(a => a.startsWith('World Cup '));
    if (bd && su?.gala?.seen) lines.push([`★ ${bd}`, '#8a6416']);
    else if (su?.gala?.seen && su.gala.place) lines.push([`Ballon d'Or: ${L.ord(su.gala.place)}`, C.muted]);
    if (su?.wc && !su.wcLeft) lines.push([`${su.wc.winner === career.country ? '★ ' : ''}World Cup ${su.wc.year}: ${L.wcStatus(career)}`, su.wc.winner === career.country ? '#8a6416' : C.muted]);
    if (wcAwards.length) lines.push([`★ World Cup ${wcAwards.map(a => a.replace(/^World Cup /, '').replace(/ \(.*\)$/, '')).join(', ')}`, '#8a6416']);
    for (const a of awards) if (a !== bd && !wcAwards.includes(a)) lines.push([`★ ${a}`, '#8a6416']);
    if (sum.cup?.status) lines.push([`${sum.cup.name}: ${sum.cup.status}`, sum.cup.status === 'Winners' ? '#8a6416' : C.muted]);
    if (sum.euro?.status && sum.euro.status !== 'Not in it') lines.push([`${sum.euro.name}: ${sum.euro.status}`, sum.euro.status === 'Winners' ? '#8a6416' : C.muted]);
    if (sum.qualify) lines.push([`Next season: ${sum.qualify}!`, C.accent]);
    lines.slice(0, 4).forEach(([t, color], i) => text(t, 28, 232 + i * 14, { size: 10, color, max: 220 }));
    text(`Overall ${L.ovr(career)} · Level ${career.level} · ${L.repTitle(career.rep)}`, 28, 290, { size: 10, max: 220 });
    text(`Trophies: ${career.trophies.length} · ${money(career.money)}`, 28, 308, { size: 10, color: C.muted, max: 220 });
    text(career.youth ? 'Pick your first professional club →' : 'Sign for a new club or stay →', 28, 334, { size: 10, color: C.accent, max: 220 });
    if (su && (su.wcLeft || su.galaLeft)) { summerCards(su); return; }
    text('Summer transfer window', 276, 66, { size: 13 });
    const finish = (clubId, terms) => {
      if (clubId) L.joinClub(career, clubId, Math.random, terms);
      delete career.pendingSeason;
      L.startSeason(career);
      enterCity(wd().home, 'home');
      save();
      go('world');
      toast(`Season ${L.seasonLabel(career.season)} · ${world.city.name}`);
    };
    // A move agreed during the season (or in talks just now) happens here.
    if (career.deal) {
      const d = career.deal, club = L.CLUBS[d.club];
      panel(276, 76, 352, 150);
      A.badge(ctx, 290, 90, 36, club.colors, club.short);
      text(`Agreed: ${club.name}`, 338, 104, { size: 13, max: 280 });
      text(`${L.LEAGUES[club.league].name} · ${L.CITY[club.city].name}`, 338, 120, { size: 9, color: C.muted, max: 280 });
      text(`${money(d.wage)} a week · ${d.years} season${d.years > 1 ? 's' : ''} · ${money(d.bonus)} bonus`, 290, 148, { size: 10, color: C.accent, max: 324 });
      button('deal-join', 290, 160, 324, 34, `Join ${club.name}`, { primary: true, onPress: () => finish(d.club, d) });
      button('deal-off', 290, 200, 324, 20, 'Call it off (−15 rep)', { size: 9, state: 'bad', onPress: () => { L.cancelDeal(career); save(); } });
      return;
    }
    const shown = career.offers.slice(0, 3);
    shown.forEach((offer, i) => offerCard(offer, i, 276, 76 + i * 66, 352, () => finish(offer.club), () => startTalks(offer.club, { name: 'season' })));
    const y = 76 + shown.length * 66;
    const canStay = !career.youth || !career.offers.length;
    button('season-talk', 276, y, canStay ? 172 : 352, 30, career.offers.length > 3 ? `All ${career.offers.length} offers and talks ▶` : 'Talk to any club ▶', { size: 11, onPress: () => go('clubs', { from: { name: 'season' }, page: 0 }) });
    if (canStay) button('stay', 456, y, 172, 30, career.youth ? 'Stay in the academy' : `Stay at ${myTeam().name}`, { size: 11, onPress: () => finish(null) });
  }

  // The summer before the window (D49): the World Cup in its years, then the Ballon d'Or night.
  function summerCards(su) {
    text('Summer', 276, 66, { size: 13 });
    let y = 76;
    const me = career.country, name = L.COUNTRY[me].name;
    if (su.wc) {
      const wc = su.wc, gi = wc.groups.findIndex(g => g.includes(me));
      panel(276, y, 352, 122, { fill: su.wcLeft ? '#f5ecd3' : C.card });
      A.flag(ctx, me, 290, y + 12, 30, 21);
      text(`World Cup ${wc.year}`, 330, y + 22, { size: 14 });
      text(L.hostNames(wc.year), 330, y + 36, { size: 9, color: C.muted, max: 284 });
      text(gi < 0 ? `${name} did not qualify: watch it on TV.` : su.wcLeft ? `${name} are in Group ${L.GROUP_LETTERS[gi]} · ${wc.squad ? 'you are in the squad!' : 'you are not in the squad'}` : `${name}: ${L.wcStatus(career)}`, 290, y + 58, { size: 10, max: 324 });
      if (su.wcLeft) text(gi < 0 || !wc.squad ? 'Follow it, or simulate it to the final.' : `First match ${L.wcDate(wc, 0)}: ${L.wcFixture(career)?.them.name ? `against ${L.wcFixture(career).them.name}` : ''}`, 290, y + 74, { size: 9, color: C.muted, max: 324 });
      button('to-wc', 290, y + 82, su.wcLeft && (gi < 0 || !wc.squad) ? 210 : 324, 32, su.wcLeft ? (gi >= 0 && wc.squad ? 'To the World Cup' : 'Watch the World Cup') : 'Results', { primary: su.wcLeft, size: 11, onPress: () => go('worldcup', {}) });
      if (su.wcLeft && (gi < 0 || !wc.squad)) button('wc-skip', 506, y + 82, 108, 32, 'Skip it', { size: 10, onPress: () => { L.wcSimulate(career, true); save(); } });
      y += 130;
    }
    panel(276, y, 352, 110, { fill: su.gala ? '#1d1428' : C.card, stroke: su.gala ? '#d9a441' : C.line });
    SU.trophy(ctx, 306, y + 40, .9);
    text("Ballon d'Or night", 334, y + 24, { size: 14, color: su.gala ? '#d9a441' : C.ink });
    if (!su.gala) text('After the World Cup.', 334, y + 40, { size: 10, color: C.muted });
    else {
      text(su.gala.place ? 'You are one of the 30 nominees!' : career.youth ? 'Academy players are not nominated yet: watch it on TV.' : 'You are not nominated this year: watch it on TV.', 334, y + 40, { size: 10, color: '#f4f2e8', max: 280 });
      text('Paris · the world\'s best player of the season', 334, y + 54, { size: 9, color: '#f4f2e8aa', max: 280 });
      button('to-gala', 290, y + 66, 210, 32, su.gala.place ? 'Go to the gala' : 'Watch on TV', { primary: true, size: 11, onPress: () => { SU.reset(); go('gala', { focus: su.gala.place ? 'gala-in' : 'gala-next' }); } });
      button('gala-skip-all', 506, y + 66, 108, 32, 'Skip it', { size: 10, dark: true, onPress: () => { su.gala.seen = true; save(); } });
    }
  }

  // ---------- Open world ----------
  const PREF = { sprint: ['beach', 'track', 'park'], endurance: ['track', 'beach', 'park'], finishing: ['trainpitch', 'park'], power: ['trainpitch', 'park'], long: ['park', 'trainpitch'], combo: ['park', 'beach', 'plaza'], slalom: ['park', 'beach', 'track'], pass: ['trainpitch', 'park'], cross: ['trainpitch', 'park'], tackle: ['gym', 'trainpitch'], strength: ['gym', 'trainpitch', 'track'], quiz: ['museum', 'cafe'] };
  const CHAT = ['Lovely day for a kickabout.', 'The park pitch is free if you fancy a game.', 'Have you been to the Football Museum? Your trophies could end up there one day.', 'Traffic is terrible today.', 'My cousin plays in an academy too!', 'The café does a great smoothie before training.', 'They say famous players train people here sometimes.', 'Mind the cars at the crossings!', 'The market square is busy on weekends.', 'Did you see the new boots at Pro Sport?'];
  const CHAT_FAMOUS = name => [`Wait… you're ${name}! Can I get a selfie?`, `Big game this Saturday, ${name}. Score one for me!`, 'My kids have your shirt!', 'I saw your highlights last week. Unreal.', 'Sign for my club, please!'];
  // Which stadiums stand in a city, and which one is yours.
  function stadiumsFor(cityId) {
    const home = cityId === wd().home;
    const list = L.clubsIn(cityId).map(c => ({ id: c.id, name: c.name, short: c.short, colors: c.colors, mine: !career.youth && c.id === career.club }));
    const shared = { milan: ['ITA0', 'ITA2'], rome: ['ITA5', 'ITA6'], rio: ['BRA0', 'BRA4'] }[cityId];
    if (shared) { const [a, b] = shared, keep = list.find(s => s.id === a); const other = list.find(s => s.id === b); if (keep && other) { keep.name = `${keep.name} & ${other.name}`; keep.mine ||= other.mine; keep.ids = [a, b]; list.splice(list.indexOf(other), 1); } }
    if (home && career.youth) {
      const t = myTeam(), parent = list.find(s => s.id === t.parent || (s.ids || []).includes(t.parent));
      if (parent) parent.mine = true; else list.unshift({ id: t.id, name: t.name.replace(' U18', ''), short: t.short, colors: t.colors, mine: true });
    }
    if (!list.length) { const c = L.CITY[cityId], k = L.COUNTRY[c.country]; list.push({ id: 'nat', name: `${c.name} Stadium`, colors: k ? k.kit : ['#2f5f8a', '#f4f2e8'] }); }
    return list;
  }
  const myGate = () => world.stadiums.find(g => g.club.mine) || null;
  function enterCity(cityId, at) {
    const w = wd();
    w.city = cityId;
    world = WD.generate(L.CITY[cityId], { home: cityId === w.home, stadiums: stadiumsFor(cityId) });
    const spot = at === 'saved' && w.x != null ? { x: w.x, y: w.y - 8 } : at === 'airport' ? world.spawn.airport : at === 'hotel' ? world.spawn.hotel : world.spawn.home;
    pl = { x: spot.x, y: spot.y + 8, dir: at === 'saved' ? w.dir || 'down' : 'down', dist: 0, moving: false, car: null, speed: 0 };
    if (!WD.canStand(world, pl.x, pl.y)) { const s = world.spawn.home; pl.x = s.x; pl.y = s.y + 8; }
    placeCar();
    dialog = null; pet = null; guest = null; race = null;
    setupNpcs();
    snapCamera();
  }
  // Your car waits at home; it stays where you parked it in your home city.
  function placeCar() {
    const l = career.life;
    if (!l.car || !world) return;
    if (!l.carAt || l.carAt.city !== wd().home) l.carAt = { city: wd().home, x: world.parking.x, y: world.parking.y, dir: 'down' };
  }
  const carHere = () => { const l = career.life; return l.car && l.carAt && l.carAt.city === world.city.id && !pl.car ? l.carAt : null; };
  function setupNpcs() {
    npcs = [];
    const usedSpots = new Set();
    L.MENTORS.filter(m => m.at === world.city.id).forEach((mentor, k) => {
      let spot = null;
      for (const kind of PREF[mentor.drill]) { spot = world.spots.find(s => s.kind === kind && !usedSpots.has(s)); if (spot) break; }
      spot ||= world.spots.find(s => s.kind === 'park' && !usedSpots.has(s)) || world.spawn.home;
      usedSpots.add(spot);
      const door = ['gym', 'museum', 'cafe'].includes(spot.kind);
      npcs.push({ type: 'mentor', id: mentor.id, x: spot.x + (door ? 28 : 0) + k * 4, y: spot.y + (door ? 2 : 0), dir: 'down', look: { ...mentor.look }, kit: mentor.kit, acc: mentor.acc || {}, place: PLACE[spot.kind] || 'park' });
    });
    const pp = world.parkPitch, shop = world.spots.find(s => s.kind === 'sport');
    const rng = L.seeded(world.city.id.length * 97 + career.week);
    npcs.push({ type: 'kidquest', x: pp.x - 30, y: pp.y + pp.h - 6, dir: 'right', look: { ...WD.randomLook(rng), beard: 0, kid: true }, kit: ['#e07b39', '#252921'], pants: '#3f5a7a' });
    if (shop) npcs.push({ type: 'shopquest', x: shop.x + 30, y: shop.y + 2, dir: 'left', look: WD.randomLook(rng), kit: ['#f4f2e8', '#3f5a7a'], pants: '#252921' });
    // Side jobs and side games: who offers them and where they stand.
    const spot = kind => world.spots.find(s => s.kind === kind), place = kind => world.places.find(p => p.kind === kind);
    const hotel = spot('hotel') || world.spawn.hotel, home = world.spawn.home, track = spot('track'), beach = spot('beach'), tp = spot('trainpitch');
    const square = place('plaza') || place('landmark') || { x: pp.x + pp.w / 2, y: pp.y - 40 };
    const person = (type, x, y, dir, kit, extra) => npcs.push({ type, x, y, dir, look: WD.randomLook(rng), kit, pants: '#252921', ...extra });
    person('dogquest', home.x + 44, home.y + 18, 'left', ['#7a9a6a', '#3f5a7a'], { pants: '#3f5a7a' });
    person('tourist', hotel.x - 34, hotel.y + 8, 'right', ['#e8a0b8', '#b9a77a'], { outfit: WD.randomOutfit(rng) });
    person('selfiequest', square.x + 26, square.y + 6, 'left', ['#d94f8a', '#252921']);
    person('runclub', track ? track.x + 34 : pp.x - 34, track ? track.y + 6 : pp.y + 30, 'down', ['#2fb38a', '#252921']);
    person('freestyler', pp.x + pp.w + 24, pp.y + 22, 'left', ['#252921', '#d9a441'], { look: { ...WD.randomLook(rng), beard: 0 } });
    person('crossbar', tp ? tp.x - 40 : pp.x + pp.w / 2, tp ? tp.y + 10 : pp.y + pp.h + 16, 'down', ['#f2c94c', '#252921']);
    person('tennis', beach ? beach.x + 40 : pp.x + pp.w + 24, beach ? beach.y + 12 : pp.y + pp.h - 12, 'left', ['#e07b39', '#f4f2e8']);
    for (const n of npcs) Object.assign(n, standNear(n.x, n.y));
  }
  const NEAR = [[0, 0], [-12, 0], [12, 0], [0, 12], [0, -12], [-24, 0], [24, 0], [0, 24], [0, -24], [-36, 0], [36, 0], [0, 36], [0, -36], [-48, 0], [48, 0], [-60, 0], [60, 0], [0, 48]];
  function standNear(x, y) { for (const [dx, dy] of NEAR) if (WD.canStand(world, x + dx, y + dy)) return { x: x + dx, y: y + dy }; return { x, y }; }
  const npcPlaceFor = m => { const n = npcs.find(x => x.type === 'mentor' && x.id === m.id); return n ? n.place : PLACE[(PREF[m.drill] || [])[0]] || 'park'; };
  function questState() {
    const w = wd(), key = `${world.city.id}:${career.season}:${career.week}`;
    if (!w.quests[key]) {
      const targets = ['stadium', 'training', 'museum', 'gym', 'airport', 'cafe', 'tv', 'hotel'].filter(kind => world.spots.some(s => s.kind === kind));
      w.quests = { [key]: { ball: 'new', ballPos: WD.randomGrassSpot(world), delivery: 'new', target: pick(targets) } };
    }
    return questExtras(w.quests[key]);
  }

  // ---------- Side jobs: a runaway dog, a lost tourist, a selfie tour, the run club and stickers ----------
  const DOG_NAMES = ['Biscuit', 'Rocky', 'Luna', 'Pepper', 'Bruno', 'Coco', 'Nala', 'Max'];
  const DOG_COATS = ['#b98a56', '#3d3a36', '#e8d8b8', '#8a5a3a', '#d9a441'];
  const SIGHTS = ['landmark', 'plaza', 'beach', 'river', 'district', 'stadium', 'museum', 'track', 'airport', 'tv'];
  const GAME_NPC = { freestyler: 'keepy', crossbar: 'crossbar', tennis: 'volley' };
  // Live state that is not saved: the dog and tourist on screen, a run in progress, and a job pinned from the phone.
  let pet = null, guest = null, race = null, pinned = null, flashT = 0, stickerNear = false;
  const far = (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y) > d;
  const nearestTo = list => list.reduce((best, p) => !best || Math.hypot(p.x - pl.x, p.y - pl.y) < Math.hypot(best.x - pl.x, best.y - pl.y) ? p : best, null);
  // Weeks saved before these jobs existed get them on first look.
  function questExtras(q) {
    if (q.dog) return q;
    const sights = world.places.filter(p => SIGHTS.includes(p.kind)), mixed = sights.slice().sort(() => Math.random() - .5), picks = [];
    for (const spread of [260, 0]) for (const p of mixed) if (picks.length < 3 && !picks.includes(p) && picks.every(o => far(o, p, spread) && o.label !== p.label)) picks.push(p);
    const hotel = world.spots.find(s => s.kind === 'hotel') || world.spawn.hotel, tours = sights.filter(p => far(p, hotel, 400)), to = pick(tours.length ? tours : sights);
    Object.assign(q, {
      dog: 'new', dogName: pick(DOG_NAMES), dogCoat: pick(DOG_COATS), dogPos: null,
      tourist: to ? 'new' : 'none', tourTo: to ? { label: to.label, x: to.x, y: to.y } : null,
      selfie: picks.length >= 2 ? 'new' : 'none', selfieAt: picks.map(p => ({ label: p.label, x: p.x, y: p.y })), selfieGot: [],
      run: 'new'
    });
    return q;
  }
  // Every side job this week: its state, what to do next and where. The HUD objective and the phone use it.
  function jobs() {
    const q = questState(), by = type => npcs.find(n => n.type === type), found = stickersFound().length, rest = q.selfieAt.filter((p, i) => !q.selfieGot.includes(i));
    const best = career.life.runs[world.city.id];
    return [
      { key: 'ball', name: 'Lost ball', state: q.ball, active: q.ball === 'search' || q.ball === 'found', status: { new: 'A kid by the park pitch lost a ball', search: 'Find the lost ball (see your map)', found: 'Return the ball to the kid in the park', done: 'Ball returned' }[q.ball], target: q.ball === 'search' ? q.ballPos : q.ball !== 'done' ? by('kidquest') : null },
      { key: 'delivery', name: 'Boot delivery', state: q.delivery, active: q.delivery === 'carrying', status: q.delivery === 'new' ? 'Pro Sport needs a courier' : q.delivery === 'carrying' ? `Deliver the boots to the ${PLACE[q.target]}` : 'Boots delivered', target: q.delivery === 'new' ? by('shopquest') : q.delivery === 'carrying' ? world.spots.find(s => s.kind === q.target) : null },
      { key: 'dog', name: 'Runaway dog', state: q.dog, active: q.dog === 'chase' || q.dog === 'caught', status: { new: 'A dog owner near the homes needs help', chase: `Catch ${q.dogName}! (see your map)`, caught: `Take ${q.dogName} back to the owner`, done: `${q.dogName} is home` }[q.dog], target: q.dog === 'chase' ? pet || q.dogPos : q.dog !== 'done' ? by('dogquest') : null },
      { key: 'tourist', name: 'Lost tourist', state: q.tourist, active: q.tourist === 'escort', status: q.tourist === 'new' ? 'A tourist by the hotel is lost' : q.tourist === 'escort' ? `Show the tourist to the ${q.tourTo.label}` : 'Tourist found the way', target: q.tourist === 'new' ? by('tourist') : q.tourist === 'escort' ? q.tourTo : null },
      { key: 'selfie', name: 'Selfie tour', state: q.selfie, active: q.selfie === 'active', status: q.selfie === 'new' ? 'An influencer wants a selfie tour' : q.selfie === 'active' ? `Selfie tour ${q.selfieGot.length}/${q.selfieAt.length}: next, ${nearestTo(rest)?.label}` : 'Selfie tour posted', target: q.selfie === 'new' ? by('selfiequest') : q.selfie === 'active' ? nearestTo(rest) : null },
      { key: 'run', name: 'Run club', state: q.run, active: false, status: q.run === 'new' ? 'Run the weekly loop with the run club' : `Loop done${best != null ? ` · best ${best.toFixed(1)} s` : ''}`, target: by('runclub') },
      { key: 'stickers', name: 'Sticker hunt', state: found >= 5 ? 'done' : 'new', active: false, status: `${found} of 5 stickers found in ${world.city.name}`, target: null }
    ].filter(j => j.state !== 'none');
  }
  // Moves along x and y separately so bodies slide along walls instead of sticking.
  function moveBody(o, vx, vy, step) {
    let moved = false;
    if (WD.canStand(world, o.x + vx * step, o.y)) { o.x += vx * step; moved = true; }
    if (WD.canStand(world, o.x, o.y + vy * step)) { o.y += vy * step; moved = true; }
    return moved;
  }
  // A dog on a lead or a tourist walks a step behind you, and rides along in the car.
  function follow(o, dt, gap) {
    const dx = pl.x - o.x, dy = pl.y - o.y, d = Math.hypot(dx, dy);
    o.hidden = !!pl.car;
    if (pl.car || d > 240) { o.x = pl.x; o.y = pl.y; o.moving = false; return; }
    if (d <= gap) { o.moving = false; return; }
    const step = Math.min(d - gap, 175 * dt), vx = dx / d, vy = dy / d;
    o.moving = moveBody(o, vx, vy, step);
    if (!o.moving && d > gap + 40) { o.x = pl.x; o.y = pl.y; }
    if (o.moving) { o.dist += step; o.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up'); if (Math.abs(vx) > .3) o.face = vx > 0 ? 1 : -1; }
  }
  function dogSpot(owner) {
    let p = WD.randomGrassSpot(world);
    for (let i = 0; i < 60 && (!far(p, owner, 350) || far(p, owner, 1100) || !reachable(p)); i++) p = WD.randomGrassSpot(world);
    return p;
  }
  const newPet = (q, at) => ({ x: at.x, y: at.y, face: 1, dir: 'down', dist: 0, moving: false, t: 0, run: 0, wander: null, tired: false, coat: q.dogCoat });
  // The runaway dog sniffs about until you get close, then bolts, jinking, and tires after a few seconds.
  function updatePet(dt, q) {
    if (q.dog === 'caught') { pet ||= newPet(q, { x: pl.x - 14, y: pl.y + 4 }); follow(pet, dt, 18); return; }
    if (q.dog !== 'chase') { pet = null; return; }
    pet ||= newPet(q, q.dogPos || dogSpot(pl));
    const dx = pet.x - pl.x, dy = pet.y - pl.y, d = Math.hypot(dx, dy) || 1;
    if (!pl.car && d < 14) { q.dog = 'caught'; OGAudio.play('success'); toast(`Caught ${q.dogName}! Take them back to the owner.`); save(); return; }
    let vx = 0, vy = 0, sp = 0;
    if (d < 100 && !pl.car) {
      pet.run += dt;
      const a = Math.atan2(dy, dx) + Math.sin(pet.run * 3.1) * .7;
      vx = Math.cos(a); vy = Math.sin(a); sp = pet.run > 3.5 ? 64 : 116;
      if (pet.run > 3.5 && !pet.tired) { pet.tired = true; toast(`${q.dogName} is tiring!`); }
    } else {
      pet.run = Math.max(0, pet.run - dt * .5); if (pet.run < 1) pet.tired = false;
      if ((pet.t -= dt) <= 0) { pet.t = 1 + Math.random() * 2; pet.wander = Math.random() < .35 ? null : Math.random() * Math.PI * 2; }
      if (pet.wander != null) { vx = Math.cos(pet.wander); vy = Math.sin(pet.wander); sp = 34; }
    }
    pet.moving = false;
    if (sp) {
      const step = sp * dt;
      pet.moving = moveBody(pet, vx, vy, step) || moveBody(pet, -vy, vx, step) || moveBody(pet, vy, -vx, step);
      if (!pet.moving) pet.wander = null;
      else { pet.dist += step; if (Math.abs(vx) > .2) pet.face = vx > 0 ? 1 : -1; }
    }
  }
  // Walkable tiles, for timing the run club by its real route and keeping the dog and stickers
  // where you can reach them.
  const cellOf = p => clamp(Math.floor(p.x / WD.T), 0, world.MW - 1) + clamp(Math.floor(p.y / WD.T), 0, world.MH - 1) * world.MW;
  function walkGrid() {
    const T = WD.T, MW = world.MW, MH = world.MH;
    return (world.walk ||= (() => { const g = new Uint8Array(MW * MH); for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) g[y * MW + x] = WD.canStand(world, x * T + 8, y * T + 12) ? 1 : 0; return g; })());
  }
  // Steps from a to every tile, or only until b is reached; -1 where you cannot get.
  function flood(a, b) {
    const MW = world.MW, size = MW * world.MH, grid = walkGrid(), start = cellOf(a), goal = b ? cellOf(b) : -1;
    const dist = new Int32Array(size).fill(-1), queue = new Int32Array(size);
    let head = 0, tail = 0;
    dist[start] = 0; queue[tail++] = start;
    while (head < tail) {
      const c = queue[head++];
      if (c === goal) break;
      const x = c % MW;
      for (const n of [x > 0 ? c - 1 : -1, x < MW - 1 ? c + 1 : -1, c - MW, c + MW]) if (n >= 0 && n < size && dist[n] < 0 && (grid[n] || n === goal)) { dist[n] = dist[c] + 1; queue[tail++] = n; }
    }
    return dist;
  }
  function walkDist(a, b) { const d = flood(a, b)[cellOf(b)]; return d < 0 ? Infinity : d * WD.T; }
  const reachable = p => (world.reach ||= flood(world.spawn.home))[cellOf(p)] >= 0;
  // The run club loop: four flags spread around the coach, then back. The clock allows a steady run.
  function startRun(coach) {
    const start = { x: coach.x, y: coach.y + 16, label: 'the finish' };
    const stops = world.places.filter(p => !far(p, coach, 760) && far(p, coach, 140))
      .map(p => ({ ...standNear(p.x, p.y + 12), label: p.label, a: Math.atan2(p.y - coach.y, p.x - coach.x) }))
      .filter(p => WD.canStand(world, p.x, p.y)).sort((a, b) => a.a - b.a);
    const n = Math.min(4, stops.length), cps = [];
    let len = 0, prev = start;
    for (let i = 0; i < n; i++) {
      const p = stops[Math.floor((i + Math.random() * .7) * stops.length / n)], d = walkDist(prev, p);
      if (!Number.isFinite(d) || cps.includes(p)) continue;
      cps.push(p); len += d; prev = p;
    }
    const back = walkDist(prev, start);
    if (!cps.length || !Number.isFinite(back)) { toast('The run club is resting today'); return; }
    cps.push(start); len += back;
    const limit = Math.ceil(len / 138 + 5);
    spend(...COST.run);
    race = { cps, i: 0, t: 0, limit };
    dialog = null; save(); OGAudio.play('move');
    toast(`Go! ${cps.length} flags in ${limit} s. Hold Shift to run.`);
  }
  function finishRun() {
    const q = questState(), t = race.t, w = wd(), runs = career.life.runs, id = world.city.id, best = runs[id], record = best == null || t < best;
    if (record) runs[id] = Math.round(t * 10) / 10;
    race = null; OGAudio.play('success');
    let line;
    if (q.run !== 'done') { q.run = 'done'; career.form = clamp(career.form + 3, 0, 100); line = `The run club cheers you in. +3 form · ${reward(80, 2, 25)}`; }
    else {
      const first = !w.daily.run, xp = first ? 10 : 4, lv = L.addXP(career, xp);
      w.daily.run = true; if (first) career.form = clamp(career.form + 1, 0, 100); save();
      line = `+${xp} XP${first ? ' · +1 form' : ''}${lv.length ? ` · Level ${career.level}!` : ''}`;
    }
    openDialog({ title: record ? `New best: ${t.toFixed(1)} s` : `Run complete: ${t.toFixed(1)} s`, text: `${line}${!record ? ` Best here ${best.toFixed(1)} s.` : ''}`, options: [leave('Nice')] });
  }
  // Five stickers hide on grass, sand and paths in every city; find a whole set for a bonus.
  function stickerSpots() {
    if (world.stickers) return world.stickers;
    const rng = L.seeded([...world.city.id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 11) + 4241), list = [];
    for (let i = 0; i < 120 && list.length < 5; i++) { const p = WD.randomGrassSpot(world, rng); if (list.every(o => far(o, p, 220)) && reachable(p)) list.push(p); }
    return (world.stickers = list);
  }
  const stickersFound = (id = world.city.id) => career.life.stickers[id] || [];
  const stickerSets = () => Object.values(career.life.stickers).filter(list => list.length >= 5).length;
  function collectSticker(i) {
    const id = world.city.id, list = (career.life.stickers[id] ||= []);
    if (list.includes(i)) return;
    list.push(i); OGAudio.play('success');
    const lv = L.addXP(career, 10), level = lv.length ? ` · Level ${career.level}!` : '';
    if (list.length >= 5) {
      career.money += 150; career.rep = Math.min(1000, career.rep + 3); L.logMoney(career, 'Sticker set', 150);
      openDialog({ title: `${world.city.name} sticker set!`, text: `All five ${world.city.name} stickers found. +${money(150)} · +3 reputation · +10 XP${level}. Sets complete: ${stickerSets()}.`, options: [leave('Nice')] });
    } else toast(`Sticker found! ${list.length} of 5 in ${world.city.name} · +10 XP${level}`);
    save();
  }
  // Runs every frame in the city: the dog, the tourist, a run in progress and stickers underfoot.
  function updateSide(dt) {
    const q = questState();
    updatePet(dt, q);
    if (q.tourist === 'escort') {
      if (!guest) { const n = npcs.find(x => x.type === 'tourist'); guest = { x: pl.x - 16, y: pl.y + 4, dir: 'down', face: 1, dist: 0, moving: false, look: n.look, kit: n.kit, outfit: n.outfit }; }
      follow(guest, dt, 20);
      if (!pl.car && !far(pl, q.tourTo, 56) && !dialog) {
        q.tourist = 'done'; OGAudio.play('success');
        const portrait = { look: guest.look, kit: guest.kit, outfit: guest.outfit };
        guest = null;
        openDialog({ title: 'A happy tourist', portrait, text: `"The ${q.tourTo.label}! Thank you, please take this." ${reward(90, 2, 15)}`, options: [leave('Enjoy!')] });
      }
    } else guest = null;
    if (race) {
      if (pl.car) { race = null; OGAudio.play('failure'); toast('The run club is on foot. Run called off.'); }
      else {
        race.t += dt;
        if (!far(pl, race.cps[race.i], 26)) { race.i++; OGAudio.play('move'); if (race.i >= race.cps.length) finishRun(); }
        else if (race.t > race.limit) { race = null; OGAudio.play('failure'); toast('Out of time! Talk to the coach to try again.'); }
      }
    }
    stickerNear = false;
    if (!pl.car) {
      const found = stickersFound();
      stickerSpots().forEach((p, i) => { if (found.includes(i)) return; const d = Math.hypot(p.x - pl.x, p.y - pl.y); if (d < 14) collectSticker(i); else if (d < 140) stickerNear = true; });
    }
  }
  // ---------- Side games: keepy-uppy, the crossbar challenge, football tennis and quiz night ----------
  const GAME_TEXT = {
    keepy: '"Keepy-uppy challenge! Forty-five seconds: foot, thigh and head. Ten in a row earns a bonus."',
    crossbar: '"Crossbar challenge: five shots from the edge of the box. Ring the bar, not the net."',
    volley: '"Football tennis, first to five. One touch to get it back over the net. You in?"',
    quiz: 'Quiz night! Five football questions, with a cash prize for a good score once a night.'
  };
  const quizNight = () => wd().hour >= 18 && wd().hour < 23;
  const bestText = (kind, v) => kind === 'volley' ? (v > 0 ? `won by ${v}` : `lost by ${-v}`) : `${v} points`;
  function gameSpot(kind) {
    if (kind === 'quiz') return { status: 'Quiz night at the café, 18:00 to 23:00', target: world.spots.find(s => s.kind === 'cafe') };
    const n = npcs.find(x => GAME_NPC[x.type] === kind);
    return n && { status: `${L.SIDE_GAMES[kind].name}: look for the ★`, target: n };
  }
  function gameDialog(kind, portrait) {
    const rec = career.life.games[kind], reason = (kind !== 'quiz' && injuredWhy()) || blockReason(...COST[kind]);
    const best = rec && rec.best != null ? ` Your best: ${bestText(kind, rec.best)}${rec.medal ? `, ${['', 'bronze', 'silver', 'gold'][rec.medal]}` : ''}.` : '';
    const options = [{ label: 'Play', sub: reason || costText(...COST[kind]), primary: !reason, disabled: !!reason, onPress: () => startGame(kind) }];
    if (kind === 'quiz') options.push({ label: 'Order', sub: 'Café menu', onPress: () => { dialog = null; go('shop', { kind: 'cafe', cat: null, page: 0 }); } });
    options.push(leave('Not now'));
    openDialog({ title: L.SIDE_GAMES[kind].name, portrait, text: GAME_TEXT[kind] + best, options });
  }
  function startGame(kind) {
    dialog = null;
    if (pinned === 'game:' + kind) pinned = null;
    const extra = kind === 'quiz' ? { tier: clamp(Math.ceil(career.level / 8), 1, 5), mentor: { name: 'Quiz night', nick: 'The quizmaster' } } : { d: clamp(.15 + career.level * .012, .15, .6), court: world.spots.some(s => s.kind === 'beach') ? 'beach' : 'park' };
    const cfg = drillConfig({ mode: 'moment', ...extra }), drill = kind === 'quiz' ? D.create('quiz', cfg) : MG.create(kind, cfg);
    if (kind === 'quiz') drill.title = 'Quiz night';
    const first = !wd().daily['game:' + kind], stat = L.LABEL[L.SIDE_GAMES[kind].stat];
    go('drill', { side: { kind, seq: [kind], step: 0, game: true }, drill, context: `${first ? 'First game today: full XP.' : 'Played today already: half XP.'} Your first silver and gold here each add 1 ${stat}.`, focus: 'start' });
  }
  function gameDone(kind, result) {
    const w = wd(), key = 'game:' + kind, first = !w.daily[key];
    w.daily[key] = (w.daily[key] || 0) + 1;
    if (kind === 'quiz') result.best = Math.round((result.score || 0) * 15);
    const out = L.sideGame(career, kind, result, first);
    const cash = kind === 'quiz' && first ? [0, 40, 100, 220][out.medal] : 0;
    if (cash) { career.money += cash; L.logMoney(career, 'Quiz night prize', cash); }
    if (first && out.medal) career.form = clamp(career.form + 1, 0, 100);
    save();
    go('world');
    const bits = [`${['No medal', 'Bronze', 'Silver', 'Gold'][out.medal]}`, `+${out.xp} XP`, cash ? `${money(cash)} prize` : '', first && out.medal ? '+1 form' : '', out.stat ? `${out.statName} +${out.stat}` : '', out.newBest ? 'New best!' : '', out.levels.length ? `Level ${career.level}!` : '', out.urges ? `${L.PE.TRAIT[out.trait].name} urge: open Persona` : ''].filter(Boolean);
    const reason = blockReason(...COST[kind]), canAgain = kind !== 'quiz' || quizNight();
    openDialog({ title: L.SIDE_GAMES[kind].name, text: `${result.summary}. ${bits.join(' · ')}`, options: [...(canAgain ? [{ label: 'Play again', sub: reason || costText(...COST[kind]), disabled: !!reason, onPress: () => startGame(kind) }] : []), leave('Back to the city')] });
  }
  function snapCamera() {
    cam.x = clamp(Math.round(pl.x - W / 2), 0, world.PW - W);
    cam.y = clamp(Math.round(pl.y - 10 - H / 2), 0, world.PH - H);
  }
  const kitNow = () => clubKit();
  function openLessonFor(id) {
    const m = L.MENTOR[id];
    for (let tier = 1; tier <= 5; tier++) { const s = L.lessonState(career, m, tier); if (s.open && s.medal < 3) return tier; }
    return 0;
  }
  function updatePlayer(dt) {
    if (dialog) { pl.moving = false; pl.speed = 0; return; }
    let vx = (held.right ? 1 : 0) - (held.left ? 1 : 0), vy = (held.down ? 1 : 0) - (held.up ? 1 : 0), run = held.run;
    if (vx || vy) moveTarget = null;
    if (joy) {
      const dx = joy.x - joy.ox, dy = joy.y - joy.oy, len = Math.hypot(dx, dy);
      if (len > 6) { vx = dx / len; vy = dy / len; run = len > 34; }
    } else if (moveTarget && !vx && !vy) {
      const dx = moveTarget.x - pl.x, dy = moveTarget.y - pl.y, len = Math.hypot(dx, dy);
      if (len < 3) moveTarget = null; else { vx = dx / len; vy = dy / len; run = run || len > 140; }
    }
    const len = Math.hypot(vx, vy);
    if (pl.car) {
      // Arcade driving: the car turns to face the input and builds up speed.
      const top = 190 * pl.car.speed * (run ? 1.25 : 1);
      if (len) {
        const dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up');
        if (dir !== pl.dir && WD.canDrive(world, pl.x, pl.y, dir)) { pl.dir = dir; pl.speed *= .5; }
        pl.speed = Math.min(top, pl.speed + 260 * dt);
      } else pl.speed = Math.max(0, pl.speed - 420 * dt);
      const [ux, uy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[pl.dir];
      const step = pl.speed * dt;
      if (step) {
        if (WD.canDrive(world, pl.x + ux * step, pl.y + uy * step, pl.dir)) { pl.x += ux * step; pl.y += uy * step; pl.dist += step; }
        else { if (pl.speed > 120) OGAudio.play('hit'); pl.speed = 0; moveTarget = null; }
      }
      pl.moving = pl.speed > 1;
    } else if (len) {
      vx /= len; vy /= len;
      const step = (run ? 138 : 82) * (1 + (L.effects(career).walkSpeed || 0)) * dt;
      let moved = false;
      if (WD.canStand(world, pl.x + vx * step, pl.y)) { pl.x += vx * step; moved = true; }
      if (WD.canStand(world, pl.x, pl.y + vy * step)) { pl.y += vy * step; moved = true; }
      if (!moved) moveTarget = null;
      pl.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up');
      if (moved) pl.dist += step;
      pl.moving = moved;
    } else pl.moving = false;
    const q = questState();
    if (q.ball === 'search' && !pl.car && Math.hypot(q.ballPos.x - pl.x, q.ballPos.y - pl.y) < 16) { q.ball = 'found'; OGAudio.play('success'); toast('Found the ball! Take it back to the kid in the park.'); save(); }
    updateSide(dt);
    for (const n of npcs) if (Math.hypot(n.x - pl.x, n.y - pl.y) < 70) { const dx = pl.x - n.x, dy = pl.y - n.y; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); }
    snapCamera();
  }
  function enterCar() {
    const at = carHere(), item = SH.carOf(career);
    if (!at || !item) return;
    pl.car = item; pl.x = at.x; pl.y = at.y; pl.dir = at.dir || 'down'; pl.speed = 0;
    career.life.carAt = null;
    OGAudio.play('move'); toast(`Driving your ${item.name} · Space to get out`);
  }
  function exitCar() {
    const item = pl.car;
    const spots = [[0, 24], [0, -24], [24, 0], [-24, 0], [0, 36], [36, 0], [-36, 0], [0, -36]];
    for (const [dx, dy] of spots) if (WD.canStand(world, pl.x + dx, pl.y + dy)) {
      career.life.carAt = { city: world.city.id, x: Math.round(pl.x), y: Math.round(pl.y), dir: pl.dir };
      pl.car = null; pl.x += dx; pl.y += dy; pl.speed = 0;
      if (world.city.id !== wd().home) { career.life.carAt = null; toast(`The club driver takes your ${item.name} home`); }
      save(); return;
    }
    toast('No room to get out here');
  }
  // Everything the player can talk to or enter from where they stand.
  function interactables() {
    const list = [];
    if (pl.car) return [{ x: pl.x, y: pl.y, r: 999, kind: 'exitcar' }];
    for (const s of world.spots) if (s.kind && s.r) list.push({ x: s.x, y: s.y, r: s.r, kind: s.kind, spot: s });
    const q = questState();
    for (const n of npcs) if (n.type !== 'tourist' || q.tourist === 'new') list.push({ x: n.x, y: n.y, r: 22, kind: n.type, npc: n });
    if (q.selfie === 'active') q.selfieAt.forEach((p, i) => { if (!q.selfieGot.includes(i)) list.push({ x: p.x, y: p.y, r: 48, kind: 'selfie', idx: i, label: p.label }); });
    world.fans.forEach(f => list.push({ x: f.x, y: f.y, r: 18, kind: 'fan', fan: f }));
    const captain = world.kids[0];
    list.push({ x: captain.x, y: captain.y, r: 22, kind: 'pickup' });
    const car = carHere();
    if (car) list.push({ x: car.x, y: car.y + 4, r: 26, kind: 'mycar' });
    for (const wk of world.walkers) list.push({ x: wk.x, y: wk.y, r: 16, kind: 'chat', walker: wk });
    return list;
  }
  function nearest() {
    if (!pl) return null;
    let best = null, bd = Infinity;
    // Doors and named people win over passers-by who happen to walk past.
    // Selfie spots win over the doors they stand by, so the tour can always be finished.
    for (const t of interactables()) { const raw = Math.hypot(t.x - pl.x, t.y - pl.y), d = raw + (t.kind === 'chat' ? 30 : t.kind === 'selfie' ? -40 : 0); if (raw < t.r && d < bd) { bd = d; best = t; } }
    return best;
  }
  const nearestPlace = () => { let best = 'Street', bd = 260; for (const p of world.places) { const d = Math.hypot(p.x - pl.x, p.y - pl.y); if (d < bd) { bd = d; best = p.label; } } return best; };
  const placeName = kind => world.spots.find(s => s.kind === kind)?.label;
  function promptLabel(t) {
    const q = questState();
    if (t.spot && q.delivery === 'carrying' && t.kind === q.target) return 'Deliver the boots';
    if (t.kind === 'stadium') return t.spot.club.mine ? 'Your stadium' : t.spot.label;
    if (t.kind === 'restaurant') return t.spot.label;
    if (t.kind === 'selfie') return `Selfie at ${t.label}`;
    if (t.kind === 'cafe' && quizNight()) return 'Café · quiz night';
    return { mentor: `Talk to ${t.npc ? L.MENTOR[t.npc.id]?.name : ''}`, home: 'Go home', hotel: 'Hotel', training: 'Training ground', office: "Manager's office", cafe: 'Café', sport: 'Pro Sport', fashion: 'Atelier fashion', jeweller: 'Lumière jewellers', tech: 'TechZone', cars: 'AutoCity Motors', estate: 'Prime Estates', market: 'FreshMart', physio: 'Physio clinic', bank: 'Bank', agency: 'Sports agency', tv: 'TV studio', barber: 'Barber', museum: 'Football Museum', airport: 'Airport · flights', gym: 'Gym', kidquest: 'Talk to the kid', shopquest: 'Talk to the shop owner', dogquest: 'Talk to the dog owner', tourist: 'Talk to the tourist', selfiequest: 'Talk to the influencer', runclub: 'Run club', freestyler: 'Keepy-uppy challenge', crossbar: 'Crossbar challenge', tennis: 'Football tennis', fan: 'Sign an autograph', pickup: 'Join the street game', chat: 'Chat', mycar: `Drive your ${SH.carOf(career)?.name || 'car'}`, exitcar: 'Get out of the car' }[t.kind] || 'Look';
  }
  function openDialog(d) { dialog = d; focusId = 'dialog-0'; changedAt = performance.now(); ui.announce(`${d.title}. ${d.text}`); }
  const closeDialog = () => { dialog = null; };
  const leave = (label = 'Leave') => ({ label, onPress: closeDialog });
  function reward(cash, rep, xp) {
    career.money += cash; career.rep = Math.min(1000, career.rep + rep);
    L.logMoney(career, 'Side job', cash);
    const levels = L.addXP(career, xp);
    save();
    return `+${money(cash)} · +${rep} reputation · +${xp} XP${levels.length ? ` · Level ${career.level}!` : ''}`;
  }
  const SHOP_KINDS = ['sport', 'fashion', 'jeweller', 'tech', 'cars', 'estate', 'market', 'restaurant', 'cafe', 'physio', 'barber'];
  function interact(t) {
    if (!t) return;
    const w = wd(), q = questState(), atHome = world.city.id === w.home, first = career.name.split(' ')[0];
    if (t.spot && q.delivery === 'carrying' && t.kind === q.target) {
      q.delivery = 'done';
      OGAudio.play('success');
      openDialog({ title: 'Delivery complete', text: `They sign for the boots. "Cheers, ${first}!" ${reward(120, 2, 15)}`, options: [leave('Nice')] });
      return;
    }
    if (t.kind === 'cafe' && quizNight()) { gameDialog('quiz'); return; }
    if (SHOP_KINDS.includes(t.kind)) {
      if (t.kind === 'estate' && career.youth) { openDialog({ title: 'Prime Estates', text: 'Academy players live in club digs. Come back when you sign a professional contract.', options: [leave()] }); return; }
      go('shop', { kind: t.kind, cat: null, page: 0 }); return;
    }
    switch (t.kind) {
      case 'exitcar': exitCar(); return;
      case 'mycar': enterCar(); return;
      case 'mentor': go('mentor', { id: t.npc.id, focus: 'lesson-' + (openLessonFor(t.npc.id) || 1) }); return;
      case 'home': go('home', { focus: lastChance() ? 'home-leave' : 'home-sleep' }); return;
      case 'bank': go('bank'); return;
      case 'agency': go('agency'); return;
      case 'office':
        // Your manager works at your club's training ground (D46).
        if (!atHome) openDialog({ title: "Manager's office", text: `A local club's offices. Your own manager works at the training ground in ${homeName()}.`, options: [leave()] });
        else go('office');
        return;
      case 'tv': go('tv'); return;
      case 'hotel': {
        const broke = career.money < HOTEL;
        openDialog({ title: 'Hotel', text: atHome ? 'A comfortable room, though your own bed is free.' : `A room for the night costs ${money(HOTEL)}. ${lastChance() ? 'Careful: your match is today.' : ''}`, options: [
          { label: 'Book a room', sub: broke ? `Needs ${money(HOTEL)}` : `${money(HOTEL)} · full energy`, primary: !broke, disabled: broke, onPress: () => { career.money -= HOTEL; L.logMoney(career, 'Hotel', -HOTEL); sleep('hotel'); } },
          ...(broke ? [{ label: 'Lobby sofa', sub: 'Free · 60% energy', onPress: () => sleep('bench') }] : []), leave()] }); return;
      }
      case 'stadium': {
        const fx = windowFixture(), mine = t.spot.club.mine;
        if (mine && atHome && isMatchDay() && fx && sidelined()) sitOutDialog();
        else if (mine && atHome && isMatchDay() && fx) openDialog({ title: fx.euro ? `${fx.short}: ${fx.stage.toLowerCase()}!` : fx.cup ? `${fx.cupName} ${fx.roundName.toLowerCase()}!` : 'Match day!', text: fx.isHome ? `${fx.home.name} vs ${fx.away.name}. Kick off whenever you are ready.` : `Away at ${fx.them.name}. The team bus leaves whenever you are ready.`, options: [{ label: fx.isHome ? 'Play the match' : 'Board the team bus', primary: true, onPress: () => { dialog = null; startMatch(fx); } }, leave('Not yet')] });
        else if (mine && atHome) openDialog({ title: t.spot.label, text: fx ? `Next match: the weekend, ${fx.isHome ? 'at home to' : 'away at'} ${fx.them.name}. Play it any time on Saturday or Sunday.` : 'The season is over.', options: [{ label: 'League table', onPress: () => { dialog = null; go('league', { back: 'world' }); } }, { label: 'Club shop', sub: 'Shirts and scarves', onPress: () => { dialog = null; go('shop', { kind: 'sport', cat: 'training' }); } }, leave()] });
        else openDialog({ title: t.spot.label, text: t.spot.club.id === 'nat' ? 'The national stadium. Internationals are played in places like this.' : `${t.spot.label} play here. Your own club plays in ${homeName()}.`, options: [leave()] });
        return;
      }
      case 'training': {
        let textLine, options = [leave()];
        if (!atHome) textLine = `A local club trains here. Your club trains in ${homeName()}.`;
        else {
          // Squad training is open every day, as often as your energy allows.
          const reason = injuredWhy() || blockReason(...COST.training), done = w.daily.trainCount || 0;
          textLine = done ? `Session ${done + 1} today. Extra sessions still help, a little less each time (form ${career.form}).` : `Squad training. Impress the manager to raise your form (now ${career.form}). Better form helps you start matches.`;
          options = [{ label: 'Train with the squad', sub: reason || costText(...COST.training), primary: !reason, disabled: !!reason, onPress: () => startSide('training') }, leave()];
        }
        openDialog({ title: 'Training ground', text: textLine, options }); return;
      }
      case 'gym': {
        const reason = blockReason(...COST.gym), first = !w.daily.gym;
        openDialog({ title: 'Gym', text: `Weights, bikes and a recovery pool. A session keeps you sharp: +${first ? 4 : 2} form.`, options: [{ label: 'Work out', sub: reason || costText(...COST.gym), primary: !reason, disabled: !!reason, onPress: () => { spend(...COST.gym); w.daily.gym = (w.daily.gym || 0) + 1; career.form = clamp(career.form + (first ? 4 : 2), 0, 100); const xp = first ? 10 : 5, lv = L.addXP(career, xp); save(); dialog = null; toast(`Good session. Form ${career.form} · +${xp} XP${lv.length ? ` · Level ${career.level}!` : ''}`); } }, leave()] }); return;
      }
      case 'museum': go('museum'); return;
      case 'airport': go('airport', { sel: w.city === w.home ? null : w.home, region: L.CITY[w.city].country && ['BRA', 'ARG', 'USA', 'MEX'].includes(L.CITY[w.city].country) ? 'americas' : ['NGA', 'SEN', 'MAR', 'JPN', 'KOR'].includes(L.CITY[w.city].country) ? 'world' : 'europe' }); return;
      case 'fan': {
        const key = 'fan' + t.fan.id;
        if (w.daily[key]) { openDialog({ title: 'Fan', text: 'Thanks again! See you Saturday!', options: [leave('Bye')] }); return; }
        w.daily[key] = true; career.rep = Math.min(1000, career.rep + 1); career.life.followers += 5; save();
        openDialog({ title: 'Fan', text: career.rep >= 150 ? `"${first}! Sign my shirt, please!" You sign it and pose for a photo. +1 reputation` : `"Are you in the academy? I'll remember your name!" You sign a scrap of paper. +1 reputation`, options: [leave('Bye')] }); return;
      }
      case 'pickup': {
        const reason = injuredWhy() || blockReason(...COST.pickup);
        openDialog({ title: 'Street football', text: '"We need one more! Beat our last defender and score, if you can."', options: [{ label: 'Play', sub: reason || costText(...COST.pickup), primary: !reason, disabled: !!reason, onPress: () => startSide('pickup') }, leave('Not now')] }); return;
      }
      case 'kidquest': {
        const portrait = { look: t.npc.look, kit: t.npc.kit };
        if (q.ball === 'new') openDialog({ title: 'A worried kid', portrait, text: '"I kicked my ball over a fence somewhere in the city. Can you find it? It is on some grass. Check your phone map!"', options: [{ label: 'I will find it', primary: true, onPress: () => { q.ball = 'search'; save(); dialog = null; } }, leave('Not now')] });
        else if (q.ball === 'search') openDialog({ title: 'A worried kid', portrait, text: '"Any luck? The map on your phone shows where it landed."', options: [leave('Still looking')] });
        else if (q.ball === 'found') { q.ball = 'done'; OGAudio.play('success'); openDialog({ title: 'A happy kid', portrait, text: `"My ball! Thank you!" ${reward(60, 3, 15)}`, options: [leave('No problem')] }); }
        else openDialog({ title: 'Kid', portrait, text: '"Thanks again! The others are playing at the pitch."', options: [leave('Bye')] });
        return;
      }
      case 'shopquest': {
        const portrait = { look: t.npc.look, kit: t.npc.kit };
        if (q.delivery === 'new') openDialog({ title: 'Pro Sport manager', portrait, text: `"Could you take these boots to the ${PLACE[q.target]}? They ordered them this morning. I will pay ${money(120)}."`, options: [{ label: 'Take the boots', primary: true, onPress: () => { q.delivery = 'carrying'; save(); dialog = null; toast(`Deliver the boots to the ${PLACE[q.target]}`); } }, leave('Not now')] });
        else if (q.delivery === 'carrying') openDialog({ title: 'Pro Sport manager', portrait, text: `"The ${PLACE[q.target]} is waiting for them!"`, options: [leave('On my way')] });
        else openDialog({ title: 'Pro Sport manager', portrait, text: '"Thanks for the help this week. Come in and look at the new boots!"', options: [leave('Bye')] });
        return;
      }
      case 'dogquest': {
        const portrait = { look: t.npc.look, kit: t.npc.kit }, name = q.dogName;
        if (q.dog === 'new') openDialog({ title: 'A worried owner', portrait, text: `"${name} slipped the lead and bolted! Fast, but tires quickly. Could you catch my dog?"`, options: [{ label: 'I will catch them', primary: true, onPress: () => { q.dog = 'chase'; q.dogPos = dogSpot(t.npc); pet = null; save(); dialog = null; toast(`${name} is on your map. Run to catch up!`); } }, leave('Not now')] });
        else if (q.dog === 'chase') openDialog({ title: 'A worried owner', portrait, text: `"Any sign of ${name}? Your map shows where. Run, or you will never catch up!"`, options: [leave('On it')] });
        else if (q.dog === 'caught') { q.dog = 'done'; pet = null; OGAudio.play('success'); openDialog({ title: 'A happy owner', portrait, text: `"${name}! Thank you so much!" ${reward(70, 2, 20)}`, options: [leave('Good dog')] }); }
        else openDialog({ title: 'Dog owner', portrait, text: `"${name} has not left my side since. Thanks again!"`, options: [leave('Bye')] });
        return;
      }
      case 'tourist': {
        const portrait = { look: t.npc.look, kit: t.npc.kit, outfit: t.npc.outfit };
        openDialog({ title: 'A lost tourist', portrait, text: `"Excuse me! I am looking for the ${q.tourTo.label}. Could you show me the way?"`, options: [{ label: 'Follow me', primary: true, onPress: () => { q.tourist = 'escort'; guest = null; save(); dialog = null; toast(`Lead the tourist to the ${q.tourTo.label}`); } }, leave('Sorry, busy')] });
        return;
      }
      case 'selfiequest': {
        const portrait = { look: t.npc.look, kit: t.npc.kit }, names = q.selfieAt.map(p => p.label), rest = q.selfieAt.filter((p, i) => !q.selfieGot.includes(i)).map(p => p.label);
        const list = n => n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0];
        if (q.selfie === 'new') openDialog({ title: 'Influencer', portrait, text: `"A real footballer for my city challenge! Take selfies at ${list(names)} and I will share them."`, options: [{ label: 'Deal', primary: true, onPress: () => { q.selfie = 'active'; save(); dialog = null; toast('Selfie spots are on your map'); } }, leave('Not now')] });
        else if (q.selfie === 'active') openDialog({ title: 'Influencer', portrait, text: `"${q.selfieGot.length} of ${names.length} done! Still to go: ${list(rest)}."`, options: [leave('On my way')] });
        else openDialog({ title: 'Influencer', portrait, text: '"Your tour went viral! Everyone wants a selfie with you now."', options: [leave('Bye')] });
        return;
      }
      case 'selfie': {
        q.selfieGot.push(t.idx); flashT = .35; OGAudio.play('flip');
        const l = career.life;
        l.followers += 40;
        l.photos.push({ city: world.city.id, label: t.label, when: `S${career.season} W${career.week} ${dayName()}`, x: Math.round(pl.x), y: Math.round(pl.y), hour: w.hour });
        if (l.photos.length > 24) l.photos.shift();
        if (q.selfieGot.length >= q.selfieAt.length) {
          q.selfie = 'done'; l.followers += 200; OGAudio.play('success');
          openDialog({ title: 'Selfie tour done', text: `The influencer shares your city tour and it goes viral. +240 followers · ${reward(60, 3, 20)}`, options: [leave('Nice')] });
        } else { save(); toast(`Selfie at ${t.label} · ${q.selfieGot.length} of ${q.selfieAt.length} · +40 followers`); }
        return;
      }
      case 'runclub': {
        const portrait = { look: t.npc.look, kit: t.npc.kit }, best = career.life.runs[world.city.id];
        if (race) { openDialog({ title: 'Run club', portrait, text: '"Keep going! Follow the flags and come back here."', options: [{ label: 'Give up', onPress: () => { race = null; dialog = null; } }, leave('Run on')] }); return; }
        const reason = blockReason(...COST.run);
        openDialog({ title: 'Run club', portrait, text: `"${q.run === 'done' ? 'Back for more? Beat your time.' : 'Our weekly loop: reach every flag and get back here before the clock runs out.'} Hold Shift, or push the stick all the way, to run."${best != null ? ` Best here: ${best.toFixed(1)} s.` : ''}`, options: [{ label: 'Start the run', sub: reason || costText(...COST.run), primary: !reason, disabled: !!reason, onPress: () => startRun(t.npc) }, leave('Not now')] });
        return;
      }
      case 'freestyler': case 'crossbar': case 'tennis': gameDialog(GAME_NPC[t.kind], { look: t.npc.look, kit: t.npc.kit }); return;
      case 'chat': {
        const famous = career.rep >= 150 || career.life.followers > 5000;
        const line = pick(famous ? CHAT_FAMOUS(first) : CHAT);
        openDialog({ title: 'Passer-by', portrait: { look: t.walker.look, kit: [t.walker.outfit.top.color, t.walker.outfit.bottom.color], outfit: t.walker.outfit }, text: line, options: [leave('Bye')] }); return;
      }
    }
  }
  // Squad training and street football reuse the match-moment drills.
  function startSide(kind) {
    dialog = null;
    const moment = kind === 'pickup' ? 'attack' : pick(L.POSITIONS[career.playPos].moments);
    const seq = moment === 'attack' ? ['takeon', 'shot'] : [moment];
    go('drill', { side: { kind, seq, step: 0 }, drill: sideDrill(kind, seq[0]), context: kind === 'training' ? 'Squad training: the manager is watching. Do well to raise your form.' : 'Street football in the park. Get past the last defender, then score.', focus: 'start' });
  }
  function sideDrill(kind, type, bonus) {
    const cfg = drillConfig({ mode: 'moment', d: kind === 'pickup' ? .1 : .3, oppKit: kind === 'pickup' ? ['#e07b39', '#252921'] : ['#f2c94c', '#252921'], bonus, mentor: { name: '', nick: '' } });
    if (type === 'takeon') cfg.moves = career.equipped.filter(id => L.movePool(career).has(id)).map(moveObj);
    if (type === 'cross') cfg.side = ['RW', 'RB'].includes(career.playPos) ? 'right' : 'left';
    return D.create(type, cfg);
  }
  function sideStep(result) {
    const s = scr.side, w = wd();
    if (s.game) { gameDone(s.kind, result); return; }
    if (s.seq[s.step] === 'takeon' && result.success) {
      s.step++;
      go('drill', { side: s, started: true, drill: sideDrill(s.kind, 'shot', result.bonus), context: 'Through on goal. Finish it!', focus: 'start' });
      return;
    }
    const ok = !!result.success;
    let title, body;
    if (s.kind === 'training') {
      // The first session of the day counts most; later ones still help.
      const n = w.daily.trainCount = (w.daily.trainCount || 0) + 1, k = n === 1 ? 1 : n === 2 ? .6 : .4;
      const gain = Math.max(1, Math.round((ok ? 8 : 3) * k * (1 + (L.effects(career).formGain || 0))));
      career.form = clamp(career.form + gain, 0, 100);
      const xp = Math.round((ok ? 25 : 10) * k), lv = L.addXP(career, xp);
      title = ok ? 'The manager is impressed' : 'Solid session';
      body = `Form ${career.form} (+${gain}) · +${xp} XP${lv.length ? ` · Level ${career.level}!` : ''}. Train again whenever you like.`;
    } else {
      const n = w.daily.pickup = (w.daily.pickup || 0) + 1;
      career.rep = Math.min(1000, career.rep + (ok && n === 1 ? 2 : 0));
      const lv = L.addXP(career, ok ? (n === 1 ? 20 : 10) : 5);
      title = ok ? 'Golazo in the park!' : 'The kids win this time';
      body = `${ok ? 'The kids cheer. +2 reputation · ' : ''}+${ok ? 20 : 8} XP${lv.length ? ` · Level ${career.level}!` : ''}`;
    }
    save();
    go('world');
    openDialog({ title, text: body, options: [leave('Back to the city')] });
  }
  function objective() {
    const w = wd(), atHome = world.city.id === w.home;
    const gate = myGate(), airport = world.spawn.airport;
    if (seasonOver()) return { text: 'Season over: open your phone' };
    if (race) return { text: `Run club: flag ${race.i + 1} of ${race.cps.length}${race.i === race.cps.length - 1 ? ' (the finish)' : ''}`, target: race.cps[race.i] };
    const out = (isMatchDay() || intlToday()) && sidelined();
    if (out) return { text: `${out.short}: the team plays without you (Match button)` };
    if (isMatchDay()) {
      const win = matchWindow(), tie = win === 'cup' && L.cupTie(career), efx = win === 'euro' && L.euroFixture(career);
      const what = efx ? `${efx.short} ${efx.code.startsWith('MD') ? efx.code.replace('MD', 'matchday ') : efx.stage.split(',')[0].toLowerCase()}` : tie ? `${tie.cupName} ${tie.roundName.toLowerCase()}` : win === 'mid' ? 'Midweek match' : 'Match weekend';
      return { text: lastChance() ? `${tie || efx ? what : 'Match'} today: press Match when you are ready` : `${what}: play it today or tomorrow (Match button)`, target: atHome ? gate : null };
    }
    if (intlToday()) return { text: `${intlToday().wcq ? intlToday().label : 'International duty'} today: press Match to join the squad` };
    if (w.energy < 15) return { text: atHome ? 'Tired: go home and sleep' : 'Tired: sleep at the hotel', target: atHome ? world.spawn.home : world.spawn.hotel };
    // A job pinned on the phone comes first, then any job already under way.
    const list = jobs(), pin = pinned && (pinned.startsWith('game:') ? gameSpot(pinned.slice(5)) : list.find(j => j.key === pinned && j.state !== 'done' && j.target));
    if (pin && pin.target) return { text: pin.status, target: pin.target };
    const live = list.find(j => j.active && j.target);
    if (live) return { text: live.status, target: live.target };
    const mentor = npcs.find(n => n.type === 'mentor' && openLessonFor(n.id));
    if (mentor && wd().energy >= energyCost(COST.lesson[1])) return { text: `Train with ${L.MENTOR[mentor.id].name} at the ${mentor.place}`, target: mentor };
    if (career.sp > 0) return { text: `${career.sp} skill point${career.sp > 1 ? 's' : ''} to spend: open your phone` };
    if (PH.unread()) return { text: `${PH.unread()} unread message${PH.unread() > 1 ? 's' : ''} on your phone` };
    if (atHome && !w.daily.trainCount) return { text: 'Train with the squad at the training ground', target: world.spots.find(s => s.kind === 'training') };
    const open = list.filter(j => j.state === 'new' && j.target);
    if (open.length) return { text: `${open.length} side job${open.length > 1 ? 's' : ''} in ${world.city.name}: see Activities on your phone`, target: nearestTo(open.map(j => j.target)) };
    return { text: 'Explore, shop, or fly to meet more mentors', target: airport };
  }
  function marker(x, y, color, label) {
    panel(x - 7, y - 8, 14, 14, { fill: color, stroke: 'transparent', radius: 7 });
    text(label, x, y + 3, { size: 9, color: C.ink, align: 'center' });
  }
  function worldExtras() {
    const list = [{ x: pl.x, y: pl.y + (pl.car ? 8 : 0), draw: (sx, sy) => {
      if (pl.car) { A.car(ctx, sx, sy - 8, pl.car.color, pl.dir, pl.car.body); return; }
      A.walker(ctx, sx, sy, career.look, kitNow(), {}, pl.dir, pl.moving ? Math.floor(pl.dist / 7) % 4 : 0, nation(), undefined, outfit());
      const q = questState();
      if (q.delivery === 'carrying') { ctx.fillStyle = '#b98a56'; ctx.fillRect(Math.round(sx) - 5, Math.round(sy) - 31, 10, 7); ctx.fillStyle = '#7a5434'; ctx.fillRect(Math.round(sx) - 5, Math.round(sy) - 28, 10, 1); }
      if (q.ball === 'found') A.ball(ctx, sx + 7, sy - 3, 3);
      if (weather() === 'rain') { ctx.fillStyle = '#26365e'; ctx.fillRect(Math.round(sx) - 9, Math.round(sy) - 27, 18, 3); ctx.fillRect(Math.round(sx) - 7, Math.round(sy) - 29, 14, 2); ctx.fillStyle = '#3d4246'; ctx.fillRect(Math.round(sx), Math.round(sy) - 24, 1, 6); }
    } }];
    const car = carHere();
    if (car) list.push({ x: car.x, y: car.y + 6, draw: (sx, sy) => A.car(ctx, sx, sy - 6, SH.carOf(career).color, car.dir, SH.carOf(career).body) });
    const q = questState(), daily = wd().daily;
    for (const n of npcs) if (n.type !== 'tourist' || q.tourist === 'new') list.push({ x: n.x, y: n.y, draw: (sx, sy) => {
      A.walker(ctx, sx, sy, n.look, n.kit, n.acc || {}, n.dir, 0, undefined, n.pants, n.outfit);
      if (n.type === 'mentor') { const locked = career.level < L.mentorUnlockLevel(career, L.MENTOR[n.id]); marker(sx, sy - 35, locked ? '#b9bcb0' : openLessonFor(n.id) ? C.gold : '#9fd0a8', locked ? '…' : '!'); }
      if (n.type === 'kidquest' && (q.ball === 'new' || q.ball === 'found')) marker(sx, sy - 35, '#8fc1e3', '?');
      if (n.type === 'shopquest' && q.delivery === 'new') marker(sx, sy - 35, '#8fc1e3', '?');
      const ask = { dogquest: q.dog === 'new' ? '?' : q.dog === 'caught' ? '!' : '', tourist: '?', selfiequest: q.selfie === 'new' ? '?' : '' }[n.type];
      if (ask) marker(sx, sy - 35, ask === '!' ? C.gold : '#8fc1e3', ask);
      if (n.type === 'runclub') marker(sx, sy - 35, q.run === 'done' ? '#9fd0a8' : C.gold, '★');
      if (GAME_NPC[n.type]) marker(sx, sy - 35, daily['game:' + GAME_NPC[n.type]] ? '#9fd0a8' : C.gold, '★');
    } });
    if (pet && !pet.hidden) list.push({ x: pet.x, y: pet.y, draw: (sx, sy) => {
      if (q.dog === 'caught') { ctx.strokeStyle = '#b8483a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx + 5 * pet.face, sy - 9); ctx.lineTo(Math.round(pl.x - cam.x) + 5, Math.round(pl.y - cam.y) - 12); ctx.stroke(); }
      A.dog(ctx, sx, sy, pet.face, pet.moving ? pet.dist / 5 : 0, pet.coat);
    } });
    if (guest && !guest.hidden) list.push({ x: guest.x, y: guest.y, draw: (sx, sy) => A.walker(ctx, sx, sy, guest.look, guest.kit, {}, guest.dir, guest.moving ? Math.floor(guest.dist / 7) % 4 : 0, undefined, undefined, guest.outfit) });
    if (q.selfie === 'active') q.selfieAt.forEach((p, i) => { if (!q.selfieGot.includes(i)) list.push({ x: p.x, y: p.y, draw: (sx, sy) => marker(sx, sy - 22, '#e8a0b8', '♥') }); });
    if (race) race.cps.forEach((p, i) => { if (i >= race.i && i <= race.i + 1) list.push({ x: p.x, y: p.y - 6, draw: (sx, sy) => {
      const next = i === race.i, y = sy + 6;
      ctx.strokeStyle = next ? C.gold : '#f4f2e888'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(sx, y, 22, 9, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#3d4246'; ctx.fillRect(sx + 20, y - 30, 2, 30);
      ctx.fillStyle = next ? C.gold : '#f4f2e8'; ctx.fillRect(sx + 22, y - 30, 12, 9);
      text(i === race.cps.length - 1 ? 'F' : i + 1, sx + 28, y - 23, { size: 8, color: C.ink, align: 'center' });
    } }); });
    const found = stickersFound(), twinkle = OG.reducedMotion.matches ? 0 : Math.floor(now * 3);
    stickerSpots().forEach((p, i) => { if (!found.includes(i)) list.push({ x: p.x, y: p.y - 2, draw: (sx, sy) => {
      const x = Math.round(sx), y = Math.round(sy) - 4;
      ctx.fillStyle = '#00000030'; ctx.fillRect(x - 3, y + 5, 7, 2);
      ctx.fillStyle = '#f8f7f2'; ctx.fillRect(x - 3, y - 4, 6, 8); ctx.fillStyle = L.COUNTRY[world.city.country]?.kit[0] === '#f4f2e8' ? L.COUNTRY[world.city.country].kit[1] : L.COUNTRY[world.city.country]?.kit[0] || C.orange; ctx.fillRect(x - 2, y - 3, 4, 3); ctx.fillStyle = '#b9bcb0'; ctx.fillRect(x - 2, y + 1, 4, 1);
      if ((twinkle + i) % 4 === 0) { ctx.fillStyle = '#fff6c8'; ctx.fillRect(x + 3, y - 7, 1, 3); ctx.fillRect(x + 2, y - 6, 3, 1); }
    } }); });
    if (q.ball === 'search') list.push({ x: q.ballPos.x, y: q.ballPos.y, draw: (sx, sy) => A.ball(ctx, sx, sy - 3, 4) });
    return list;
  }
  // Billboards advertise you once you are famous enough.
  function billboard(g, x, y, w, h) {
    const famous = career.rep >= 150 || career.life.followers >= 3000;
    g.fillStyle = famous ? C.night : '#2f5f8a'; g.fillRect(x, y, w, h);
    if (famous) {
      g.save(); g.beginPath(); g.rect(x, y, 26, h); g.clip(); A.portrait(g, x + 2, y + 1, 1.5, career.look, kitNow(), {}, nation(), outfit()); g.restore();
      text(career.name.split(' ').pop().toUpperCase(), x + 28, y + 12, { size: 8, color: C.gold, max: w - 30 });
      text(career.life.agent ? 'Boots · Pro Sport' : 'Play like a pro', x + 28, y + 22, { size: 7, color: C.chalk, max: w - 30 });
    } else { text('PRO SPORT', x + w / 2, y + 12, { size: 8, color: '#f4f2e8', align: 'center' }); text('New boots in store', x + w / 2, y + 22, { size: 7, color: '#cfe0ea', align: 'center', max: w - 4 }); }
  }
  function drawWorldBehind() { WD.draw(ctx, world, cam, worldExtras(), { hour: wd().hour, text, weather: weather(), billboard, still: OG.reducedMotion.matches }); }
  function drawMinimap(x, y, w, h, big) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    panel(x - 2, y - 2, w + 4, h + 4, { fill: '#23352de6', stroke: 'transparent', radius: 5 });
    ctx.drawImage(world.mini, x, y, w, h);
    const sx = w / world.PW, sy = h / world.PH;
    if (!big) { ctx.strokeStyle = '#f8f7f2aa'; ctx.lineWidth = 1; ctx.strokeRect(Math.round(x + cam.x * sx) + .5, Math.round(y + cam.y * sy) + .5, Math.round(W * sx), Math.round(H * sy)); }
    const dot = (px, py, color, r = 2) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x + px * sx - r), Math.round(y + py * sy - r), r * 2, r * 2); };
    for (const n of npcs) if (n.type === 'mentor') dot(n.x, n.y, C.gold, big ? 3 : 1.5);
    const q = questState();
    if (q.ball === 'search') dot(q.ballPos.x, q.ballPos.y, '#ffffff', big ? 3 : 1.5);
    if (q.dog === 'chase') { const d = pet || q.dogPos; if (d) dot(d.x, d.y, '#e8d8b8', big ? 3 : 1.5); }
    if (q.selfie === 'active') q.selfieAt.forEach((p, i) => { if (!q.selfieGot.includes(i)) dot(p.x, p.y, '#e8a0b8', big ? 3 : 1.5); });
    if (race) dot(race.cps[race.i].x, race.cps[race.i].y, C.gold, big ? 3 : 1.5);
    const car = carHere();
    if (car) dot(car.x, car.y, '#8fc1e3', big ? 3 : 1.5);
    const obj = objective();
    if (obj.target) dot(obj.target.x, obj.target.y, '#8fc1e3', big ? 3 : 1.5);
    dot(pl.x, pl.y, C.orange, big ? 3 : 2);
    ctx.restore();
  }
  function phoneIcon(x, y, color = C.chalk) {
    ctx.fillStyle = color; rr(x - 7, y - 11, 14, 22, 3); ctx.fill();
    ctx.fillStyle = '#23352d'; ctx.fillRect(x - 5, y - 8, 10, 14);
    ctx.fillStyle = color; ctx.fillRect(x - 2, y + 8, 4, 1);
  }
  function drawWorld() {
    drawWorldBehind();
    const w = wd();
    // Player card
    panel(8, 8, 222, 54, { fill: '#f8f7f2ee', stroke: 'transparent' });
    ctx.save(); rr(12, 12, 40, 46, 6); ctx.clip(); A.turf(ctx, 12, 12, 40, 46, 10); A.portrait(ctx, 16, 15, 2, career.look, kitNow(), {}, nation(), outfit()); ctx.restore();
    text(career.name, 60, 24, { size: 11, max: 96 });
    // Injured: a red cross on your picture; suspended: a red card.
    if (career.injury) { panel(38, 12, 14, 14, { fill: '#f8f7f2', stroke: 'transparent', radius: 3 }); ctx.fillStyle = C.bad; ctx.fillRect(43, 14, 4, 10); ctx.fillRect(40, 17, 10, 4); }
    else if (career.ban > 0) { ctx.fillStyle = '#e0483a'; ctx.fillRect(42, 13, 8, 11); ctx.fillStyle = '#f8f7f2'; ctx.fillRect(42, 13, 8, 1); }
    text(`${L.ovr(career)} ${career.playPos} · Lv ${career.level} · Form ${career.form}`, 60, 37, { size: 9, color: C.muted, max: 164 });
    text(money(career.money), 224, 24, { size: 10, color: '#8a6416', align: 'right' });
    text('Energy', 60, 53, { size: 8, color: C.muted });
    bar(96, 47, 126, 6, w.energy / maxE(), w.energy < 25 ? C.bad : w.energy < 50 ? C.gold : C.good);
    // Clock
    panel(436, 8, 196, 44, { fill: '#23352de6', stroke: 'transparent' });
    text(`${dayName()} ${clock(w.hour)}`, 446, 30, { size: 16, color: C.chalk });
    text(weatherGlyph(), 572, 30, { size: 16, color: weather() === 'sun' ? C.gold : '#cfe0ea' });
    text(`${L.dateText(career)} · ${world.city.name}`, 446, 45, { size: 9, color: '#f4f2e8cc', max: 150 });
    A.flag(ctx, world.city.country, 600, 16, 24, 16);
    drawMinimap(532, 60, 98, Math.round(98 * world.PH / world.PW));
    const unread = PH.unread();
    button('phone', 478, 60, 46, 44, '', { dark: true, radius: 8, onPress: openPhone });
    phoneIcon(501, 78); text('Phone', 501, 100, { size: 8, color: C.chalk, align: 'center' });
    if (unread || career.sp) { panel(512, 58, 14, 12, { fill: C.bad, stroke: 'transparent', radius: 6 }); text(unread + (career.sp ? 1 : 0) > 9 ? '9+' : unread || career.sp, 519, 67, { size: 8, color: '#fff', align: 'center' }); }
    if ((isMatchDay() || intlToday()) && !dialog) {
      const out = sidelined();
      button('play-match', 478, 108, 46, 30, 'Match', { size: 9, primary: !out, radius: 7, sub: out ? (out.why === 'injured' ? 'injured' : 'banned') : intlToday() ? 'country' : 'play', onPress: playMatchNow });
      ctx.fillStyle = C.gold; if (!OG.reducedMotion.matches && Math.floor(now * 2) % 2) ctx.fillRect(518, 106, 6, 6);
    }
    // Objective
    const obj = objective();
    const ow = Math.min(420, F.measure(obj.text, 10) + 36);
    panel(8, 68, ow, 20, { fill: '#23352dd9', stroke: 'transparent', radius: 10 });
    ctx.fillStyle = C.gold; ctx.fillRect(16, 75, 6, 6);
    text(obj.text, 28, 82, { size: 10, color: C.chalk, max: ow - 30 });
    if (obj.target && !dialog) {
      const tx = obj.target.x - cam.x, ty = obj.target.y - 12 - cam.y;
      if (tx < 16 || tx > W - 16 || ty < 100 || ty > H - 16) {
        const cx = W / 2, cy = H / 2 + 20, a = Math.atan2(ty - cy, tx - cx);
        const ex = clamp(cx + Math.cos(a) * 400, 24, W - 24);
        const ey = clamp(cy + Math.sin(a) * 400, ex > 466 ? 152 : 104, ex > 540 ? 266 : H - 24);
        ctx.save(); ctx.translate(Math.round(ex), Math.round(ey)); ctx.rotate(a);
        ctx.fillStyle = '#23352dcc'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-4, -6); ctx.lineTo(-4, 6); ctx.fill();
        ctx.restore();
      } else if (!OG.reducedMotion.matches) {
        ctx.fillStyle = C.gold; const bob = Math.round(Math.sin(now * 5) * 2);
        ctx.beginPath(); ctx.moveTo(tx, ty - 29 + bob); ctx.lineTo(tx - 5, ty - 37 + bob); ctx.lineTo(tx + 5, ty - 37 + bob); ctx.fill();
      }
    }
    if (pl.car) { panel(8, 92, 150, 18, { fill: '#23352dd9', stroke: 'transparent', radius: 9 }); text(`${pl.car.name} · ${Math.round(pl.speed / 4)} km/h`, 16, 104, { size: 9, color: C.chalk, max: 138 }); }
    if (race) {
      const left = Math.max(0, race.limit - race.t);
      panel(8, 92, 176, 18, { fill: left < 10 ? '#b8483ae6' : '#23352dd9', stroke: 'transparent', radius: 9 });
      text(`Run club · flag ${Math.min(race.i + 1, race.cps.length)}/${race.cps.length} · ${left.toFixed(1)} s`, 16, 104, { size: 9, color: C.chalk, max: 160 });
    } else if (stickerNear) {
      panel(8, pl.car ? 114 : 92, 150, 18, { fill: '#23352dd9', stroke: 'transparent', radius: 9 });
      text('★ A sticker glints nearby', 16, pl.car ? 126 : 104, { size: 9, color: C.gold, max: 138 });
    }
    if (flashT > 0) { ctx.fillStyle = `rgba(255, 255, 255, ${clamp(flashT / .35, 0, 1) * .85})`; ctx.fillRect(0, 0, W, H); }
    if (dialog) { drawDialog(); return; }
    const t = nearest();
    const label = t ? promptLabel(t) : '';
    if (label !== promptKey) { promptKey = label; if (label) ui.announce(label + '. Press Space.'); }
    if (t) {
      const pw = F.measure(label, 11) + 64;
      panel(W / 2 - pw / 2, 300, pw, 26, { fill: '#f8f7f2f2', stroke: 'transparent', radius: 13 });
      panel(W / 2 - pw / 2 + 5, 304, 36, 18, { fill: C.ink, stroke: 'transparent', radius: 9 });
      text(keyboardMode ? 'Space' : 'A', W / 2 - pw / 2 + 23, 317, { size: 9, color: C.paper, align: 'center' });
      text(label, W / 2 - pw / 2 + 48, 317, { size: 11 });
    }
    button('act', 566, 280, 62, 62, 'A', { control: true, radius: 31, size: 24, disabled: !t, onPress: () => interact(nearest()) });
    if (joy) {
      ctx.strokeStyle = '#f8f7f2aa'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 34, 0, Math.PI * 2); ctx.stroke();
      const dx = joy.x - joy.ox, dy = joy.y - joy.oy, len = Math.min(34, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
      ctx.fillStyle = '#f8f7f2cc'; ctx.beginPath(); ctx.arc(joy.ox + Math.cos(a) * len, joy.oy + Math.sin(a) * len, 14, 0, Math.PI * 2); ctx.fill();
    }
  }
  function drawDialog() {
    const d = dialog, x = 16, y = 208, w = 608, h = 144;
    panel(x, y, w, h, { fill: '#f8f7f2f7' });
    let tx = x + 16;
    if (d.portrait) {
      ctx.save(); rr(x + 12, y + 12, 64, 74, 6); ctx.clip(); A.turf(ctx, x + 12, y + 12, 64, 74, 16); A.portrait(ctx, x + 12, y + 14, 4, d.portrait.look, d.portrait.kit, {}, undefined, d.portrait.outfit ? { top: d.portrait.outfit.top, hat: d.portrait.outfit.hat, glasses: d.portrait.outfit.glasses } : null); ctx.restore();
      tx = x + 88;
    }
    text(d.title, tx, y + 28, { size: 14, max: w - (tx - x) - 16 });
    wrap(d.text, tx, y + 48, w - (tx - x) - 20, 14, { size: 11, maxLines: 3 });
    const n = d.options.length, bw = Math.min(190, (w - 32 - (n - 1) * 8) / n);
    d.options.forEach((o, i) => button('dialog-' + i, x + w - 16 - (n - i) * bw - (n - 1 - i) * 8, y + h - 50, bw, 40, o.label, { primary: o.primary, sub: o.sub, disabled: o.disabled, size: 12, onPress: o.onPress }));
  }
  // Tracks a side job or game from the phone: the HUD objective and arrow point to it.
  function pinJob(key) { pinned = key; go('world'); toast(`Tracking: ${objective().text}`); }
  function openPhone() { if (scr.name === 'world' && !dialog) go('phone', { focus: null }); }

  // ---------- Modules: phone, skill trees, shops ----------
  const S = {
    L, SH, A, C, ctx: () => ctx, text, wrapText: wrap, lines, measure: (s, size) => F.measure(s, size), panel, rr, button, bar, header, menuBg, medal, toast, notify,
    go, scr: () => scr, focus: id => { focusId = id; }, focusId: () => focusId, keyboard: () => keyboardMode, now: () => now, announce: m => ui.announce(m),
    career: () => career, world: () => world, cam: () => cam, pl: () => pl, save, clock, dayName, wd, weatherGlyph, weatherOn, myTeam, kitNow, nation, outfit, equippedAcc,
    nearestPlace, placeName, blockReason, spend, sleep, isMatchDay: lastChance, drawWorldBehind, placeCar, openSaveCode: from => openSaveCode(from), storageOK,
    jobs: () => jobs(), pinJob: key => pinJob(key), stickerSets: () => stickerSets(), bestText: (kind, v) => bestText(kind, v)
  };
  MT.init(S);
  const PH = StrikerPhone(S);
  S.phone = PH;
  const TV = StrikerTreeView(S);
  const ST = StrikerStores(S);
  S.startTalks = (club, from) => startTalks(club, from);
  const OF = StrikerOffice(S);
  S.startWcMatch = fx => startWorldCupMatch(fx);
  const SU = StrikerSummer(S);

  function drawMap() {
    menuBg();
    header(`${world.city.name} · Map`, () => scr.back === 'phone' ? go('phone', { focus: 'app-map' }) : go('world'), `Taxi ${money(TAXI)} · 15 min`);
    const mw = 432, mh = Math.min(298, Math.round(432 * world.PH / world.PW)), mx = 14, my = 48 + Math.round((298 - mh) / 2);
    const scale = Math.min(mw / world.PW, 298 / world.PH), w = Math.round(world.PW * scale), h = Math.round(world.PH * scale);
    drawMinimap(mx, my, w, h, true);
    void mh;
    const sx = w / world.PW, sy = h / world.PH;
    const places = [...world.places];
    npcs.filter(n => n.type === 'mentor').forEach(n => places.unshift({ kind: 'mentor', label: `${L.MENTOR[n.id].name}`, x: n.x, y: n.y }));
    const q = questState();
    if (q.ball === 'search') places.unshift({ kind: 'ball', label: 'Lost ball', x: q.ballPos.x, y: q.ballPos.y });
    if (q.dog === 'chase' && (pet || q.dogPos)) places.unshift({ kind: 'ball', label: `${q.dogName} the dog`, x: (pet || q.dogPos).x, y: (pet || q.dogPos).y });
    for (const p of places) {
      if (p.kind === 'mentor' || p.kind === 'ball') continue;
      const px = mx + p.x * sx, py = my + p.y * sy;
      ctx.fillStyle = C.ink; ctx.fillRect(Math.round(px) - 2, Math.round(py) - 2, 4, 4);
    }
    text('You', mx + pl.x * sx + 6, my + pl.y * sy + 4, { size: 9, color: C.orange, shadow: '#23352d' });
    text('Taxi to', 456, 60, { size: 10, color: C.muted });
    const per = 13, pages = Math.ceil(places.length / per), page = clamp(scr.page || 0, 0, pages - 1);
    places.slice(page * per, page * per + per).forEach((p, i) => {
      const reason = blockReason(.25, 0, TAXI);
      button('taxi-' + (page * per + i), 456, 66 + i * 20, 172, 18, p.label, { size: 9, align: 'left', pad: 8, disabled: !!reason, radius: 5, onPress: () => taxi(p) });
    });
    if (pages > 1) { button('page-prev', 456, 330, 84, 20, '◀', { size: 9, disabled: page === 0, onPress: () => { scr.page = page - 1; } }); button('page-next', 544, 330, 84, 20, '▶', { size: 9, disabled: page === pages - 1, onPress: () => { scr.page = page + 1; } }); }
  }
  function taxi(p) {
    const reason = blockReason(.25, 0, TAXI);
    if (reason) { toast(reason); return; }
    const cost = Math.round(TAXI * (1 - (L.effects(career).travelDiscount || 0)));
    spend(.25, 0, cost);
    L.logMoney(career, 'Taxi', -cost);
    if (pl.car) { pl.car = null; career.life.carAt = null; placeCar(); }
    let x = p.x, y = p.y + 10;
    for (let i = 0; i < 40 && !WD.canStand(world, x, y); i++) { x += (i % 2 ? -1 : 1) * (i + 1) * 4; }
    pl.x = x; pl.y = y; pl.dir = 'down';
    snapCamera(); save(); go('world'); toast(`Taxi to ${p.label}`);
  }
  function drawCalendar() {
    menuBg();
    const w = wd(), n = L.seasonLength(career);
    header('Calendar', () => scr.back === 'phone' ? go('phone', { focus: 'app-calendar' }) : go('world'), `${L.dateText(career)} · week ${Math.min(career.week, n)} of ${n}`);
    const rounds = L.weekRounds(career), intl = L.intlFixture(career);
    const midFx = rounds.length > 1 ? L.fixtureAt(career, rounds[0]) : null, fx = rounds.length ? L.fixtureAt(career, rounds[rounds.length - 1]) : null;
    const midOpen = midFx && career.league.next === rounds[0];
    const tie = L.cupTie(career), cupFx = tie && tie.week === career.week ? tie : null;
    const efx = L.euroFixture(career), euroFx = efx && efx.week === career.week ? efx : null, ew = L.euroWeek(career), mid = ew ? L.CUP_DAY : L.MIDWEEK_DAY;
    const cupShort = name => ({ 'Round of 16': 'R16', 'Quarter-final': 'QF', 'Semi-final': 'SF', Final: 'Final' })[name] || name;
    for (let d = 1; d <= 7; d++) {
      const x = 12 + (d - 1) * 88, today = d === w.day;
      panel(x, 48, 82, 100, { fill: today ? C.tint : C.card, stroke: today ? C.accent : C.line });
      text(L.DAYS[d - 1], x + 8, 64, { size: 12 });
      text(L.dateText(career, d).split(' ').slice(1).join(' '), x + 8, 76, { size: 8, color: C.muted });
      text({ sun: '☀', cloud: '☁', rain: '☁' }[weatherOn(world.city.id, d)], x + 72, 66, { size: 10, color: C.muted, align: 'right' });
      const list = [];
      if (d === 1) list.push(['Payday', C.good]);
      list.push(['Training', C.muted]);
      if (d === L.MIDWEEK_DAY && euroFx) list.push([`${career.euro.id} ${euroFx.code}`, C.orange], [`${euroFx.final ? 'v' : euroFx.isHome ? 'vs' : 'at'} ${euroFx.them.short}`, C.ink]);
      if (d === L.MIDWEEK_DAY + 1 && euroFx) list.push(['or play today', C.muted]);
      if (d === mid && midFx) list.push(['Midweek', C.bad], [`${midFx.isHome ? 'vs' : 'at'} ${midFx.them.short}`, C.ink]);
      if (d === mid + 1 && midOpen) list.push(['or play today', C.muted]);
      if (d === L.INTL_DAY && intl) list.push([`Intl vs ${intl.them.short}`, C.orange]);
      if (d === L.CUP_DAY && cupFx) list.push([`Cup ${cupShort(cupFx.roundName)}`, C.orange], [`${cupFx.final ? 'v' : cupFx.isHome ? 'vs' : 'at'} ${cupFx.them.short}`, C.ink]);
      if (d === L.CUP_DAY + 1 && cupFx) list.push(['or play today', C.muted]);
      if (d === L.MATCH_DAY && fx) list.push(['Match day', C.bad], [`${fx.isHome ? 'vs' : 'at'} ${fx.them.short}`, C.ink]);
      if (d === 7) list.push([fx && !w.played ? 'or play today' : 'Rest day', C.muted]);
      list.forEach(([t, color], i) => text(t, x + 8, 94 + i * 13, { size: 9, color, max: 70 }));
    }
    text('Season', 12, 166, { size: 10, color: C.muted });
    const perRow = n > 10 ? Math.ceil(n / 2) : n, cw = Math.floor((616 - (perRow - 1) * 4) / perRow);
    career.league.plan.forEach((week, i) => {
      const x = 12 + (i % perRow) * (cw + 4), y = 172 + Math.floor(i / perRow) * 40, current = i + 1 === career.week;
      panel(x, y, cw, 36, { fill: current ? C.tint : C.card, stroke: current ? C.accent : C.line, radius: 5 });
      text(`W${i + 1}`, x + 4, y + 11, { size: 8, color: C.muted });
      const cupRound = career.cup && career.cup.rounds.find(r => r.week === i + 1);
      const eDay = career.euro && career.euro.season === career.season && career.euro.days.find(x => x.week === i + 1);
      if (eDay && (!cupRound || L.euroWeek(career, i + 1))) text(`★${L.euroDayCode(career.euro, eDay)}`, x + cw - 3, y + 11, { size: 8, align: 'right', color: L.euroWeek(career, i + 1) ? C.orange : C.muted });
      else if (cupRound) {
        const k = career.cup.rounds.indexOf(cupRound), me = career.cup.teams.findIndex(t => t.id === career.club);
        const mine = cupRound.res ? cupRound.ties.some(p => p.includes(me)) : !career.cup.out && !career.cup.tied && (!tie || tie.round <= k);
        text(cupShort(cupRound.name), x + cw - 3, y + 11, { size: 8, align: 'right', color: mine ? C.orange : C.muted });
      }
      week.forEach((r, k) => {
        const f = L.fixtureAt(career, r), res = L.clubResult(career, r), ly = y + 22 + k * 11;
        text(`${f.isHome ? 'H' : 'A'} ${f.them.short}`, x + 4, ly, { size: 8, max: cw - 26 });
        if (res) { const a = f.isHome ? res.hg : res.ag, b = f.isHome ? res.ag : res.hg; text(`${a}–${b}`, x + cw - 3, ly, { size: 8, align: 'right', color: a > b ? C.good : a < b ? C.bad : C.muted }); }
        else if (r === career.league.next) text('next', x + cw - 3, ly, { size: 8, align: 'right', color: C.orange });
      });
    });
    const pay = L.weeklyIncome(career);
    panel(12, 258, 616, 94);
    text('This week', 26, 276, { size: 12 });
    text(`Wage ${money(pay.wage)}${pay.sponsor ? ` + sponsors ${money(pay.sponsor)}` : ''}${pay.rent ? ` − rent ${money(pay.rent)}` : ''} every Monday · win bonus ${money(Math.round(pay.wage * .25))}`, 26, 292, { size: 9, color: C.muted, max: 590 });
    text('Form', 26, 314, { size: 10 }); bar(64, 307, 160, 7, career.form / 100, career.form >= 60 ? C.good : C.gold);
    text(`${career.form}`, 232, 314, { size: 10 });
    text('Energy', 290, 314, { size: 10 }); bar(336, 307, 160, 7, w.energy / maxE(), C.good); text(`${Math.round(w.energy)}/${maxE()}`, 504, 314, { size: 10 });
    wrap(`League: Tue or Wed, and Sat or Sun. ${career.euro ? `★ ${career.euro.short}: Tue or Wed, with that week's league match on Thu or Fri. ` : ''}Cup ties: Thu or Fri. Internationals: Thursdays of weeks ${L.intlWeeks(career).join(' and ')} (if called up).`, 26, 332, 590, 11, { size: 9, color: C.muted, maxLines: 2 });
  }

  // ---------- Airport ----------
  const LAND = [
    [[-168, 65], [-140, 70], [-95, 72], [-75, 60], [-55, 50], [-66, 44], [-80, 30], [-82, 25], [-97, 26], [-105, 20], [-90, 15], [-83, 9], [-78, 8], [-100, 17], [-110, 23], [-117, 32], [-125, 40], [-125, 50], [-140, 59], [-160, 58]],
    [[-80, 10], [-60, 10], [-50, 0], [-35, -6], [-40, -22], [-48, -28], [-58, -38], [-65, -55], [-72, -50], [-72, -30], [-70, -18], [-80, -5]],
    [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [0, 50], [5, 53], [8, 57], [5, 62], [15, 69], [28, 71], [40, 67], [40, 55], [30, 45], [28, 41], [22, 37], [15, 38], [12, 44], [8, 44], [3, 42], [-1, 37]],
    [[-17, 15], [-17, 21], [-10, 30], [-6, 36], [10, 37], [20, 32], [32, 31], [35, 28], [43, 12], [51, 12], [42, -2], [40, -15], [35, -25], [20, -35], [15, -28], [12, -6], [9, 4], [-8, 5], [-15, 10]],
    [[40, 67], [70, 73], [110, 77], [140, 72], [170, 68], [160, 60], [140, 52], [135, 43], [127, 38], [122, 40], [122, 30], [110, 20], [105, 10], [100, 13], [92, 22], [80, 10], [73, 20], [60, 25], [50, 30], [45, 40], [40, 55]],
    [[130, 32], [135, 34], [140, 36], [142, 40], [141, 45], [138, 38], [133, 34]],
    [[114, -22], [122, -18], [132, -12], [142, -11], [150, -23], [153, -28], [148, -38], [138, -35], [130, -32], [115, -34]],
    [[-5, 50], [1, 51], [2, 53], [-2, 57], [-5, 58], [-3, 55], [-5, 54]]
  ];
  const REGIONS = [['europe', 'Europe', c => c.lon > -20 && c.lon < 40 && c.lat > 35], ['americas', 'Americas', c => c.lon < -30], ['world', 'Africa & Asia', c => !(c.lon > -20 && c.lon < 40 && c.lat > 35) && c.lon >= -30]];
  function flightInfo(dest) {
    const w = wd(), f = L.flight(w.city, dest), arrive = w.hour + f.hours;
    const disc = 1 - (L.effects(career).travelDiscount || 0);
    const cost = dest === w.home && career.money < f.cost ? 0 : Math.round(f.cost * disc);
    let reason = '';
    if (dest === w.city) reason = 'You are here';
    else if (career.money < cost) reason = `Needs ${money(cost)}`;
    return { ...f, cost, arrive, overnight: arrive >= 24, reason };
  }
  function fly(dest) {
    const info = flightInfo(dest), w = wd();
    if (info.reason) { toast(info.reason); return; }
    career.money -= info.cost;
    if (info.cost) L.logMoney(career, `Flight to ${L.CITY[dest].name}`, -info.cost);
    if (pl.car) { pl.car = null; career.life.carAt = null; }
    spend(info.hours, 10);
    enterCity(dest, 'airport');
    save();
    if (seasonOver()) { go('season'); return; }
    go('world');
    toast(`Landed in ${world.city.name} · ${dayName()} ${clock(w.hour)}${info.cost === 0 ? ' · the club paid' : ''}`);
  }
  function drawAirport() {
    const w = wd();
    ctx.fillStyle = '#dfe9ec'; ctx.fillRect(0, 0, W, H);
    header('Airport · Departures', () => go('world'), `${dayName()} ${clock(w.hour)} · ${money(career.money)}`);
    const mx = 12, my = 48, mw = 400, mh = 228;
    panel(mx, my, mw, mh, { fill: '#8fc1d8', stroke: 'transparent', radius: 6 });
    const proj = (lon, lat) => [mx + (lon + 170) / 340 * mw, my + (75 - lat) / 135 * mh];
    ctx.save(); rr(mx, my, mw, mh, 6); ctx.clip();
    ctx.fillStyle = '#d7dfc0'; ctx.strokeStyle = '#a9b58e'; ctx.lineWidth = 1;
    for (const shape of LAND) { ctx.beginPath(); shape.forEach(([lon, lat], i) => { const [x, y] = proj(lon, lat); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    const here = L.CITY[w.city], [hx, hy] = proj(here.lon, here.lat);
    if (scr.sel && scr.sel !== w.city) {
      const dest = L.CITY[scr.sel], [dx, dy] = proj(dest.lon, dest.lat);
      ctx.strokeStyle = C.orange; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + dx) / 2, Math.min(hy, dy) - 30, dx, dy); ctx.stroke(); ctx.setLineDash([]);
    }
    for (const c of L.CITIES) {
      const [x, y] = proj(c.lon, c.lat), mentor = L.MENTORS.some(m => m.at === c.id);
      ctx.fillStyle = c.id === w.city ? C.orange : c.id === scr.sel ? C.ink : mentor ? C.gold : '#f8f7f2';
      const r = c.id === w.city || c.id === scr.sel ? 3 : 2;
      ctx.fillRect(Math.round(x) - r, Math.round(y) - r, r * 2, r * 2);
    }
    ctx.restore();
    text('Gold: mentor city · Orange: you are here', mx + 8, my + mh - 8, { size: 8, color: '#23352d' });
    scr.region ||= 'europe';
    REGIONS.forEach(([id, label], i) => button('region-' + id, 420 + i * 70, 46, 66, 20, label, { size: 8, selected: scr.region === id, onPress: () => { scr.region = id; scr.page = 0; } }));
    const cities = L.CITIES.filter(REGIONS.find(r => r[0] === scr.region)[2]).sort((a, b) => (b.id === w.home) - (a.id === w.home) || L.MENTORS.some(m => m.at === b.id) - L.MENTORS.some(m => m.at === a.id) || a.name.localeCompare(b.name));
    const per = 20, pages = Math.ceil(cities.length / per), page = clamp(scr.page || 0, 0, pages - 1);
    cities.slice(page * per, page * per + per).forEach((c, i) => {
      const mentor = L.MENTORS.some(m => m.at === c.id);
      button('city-' + c.id, 420 + (i % 2) * 105, 70 + Math.floor(i / 2) * 20, 101, 18, c.name.replace('Rio de Janeiro', 'Rio'), { size: 9, align: 'left', pad: 6, radius: 5, selected: scr.sel === c.id, right: c.id === w.home ? '⌂' : mentor ? '★' : '', rightColor: mentor ? '#a87b1c' : C.accent, onPress: () => { scr.sel = c.id; } });
    });
    if (pages > 1) { button('page-prev', 420, 272, 101, 16, '◀', { size: 8, disabled: page === 0, onPress: () => { scr.page = page - 1; } }); button('page-next', 525, 272, 101, 16, '▶', { size: 8, disabled: page === pages - 1, onPress: () => { scr.page = page + 1; } }); }
    panel(12, 282, 400, 70);
    if (scr.sel) {
      const c = L.CITY[scr.sel], info = flightInfo(scr.sel), mentors = L.MENTORS.filter(m => m.at === c.id), clubs = L.clubsIn(c.id);
      A.flag(ctx, c.country, 24, 294, 30, 20);
      text(c.name, 62, 308, { size: 14, max: 200 });
      text(`${info.hours} h · ${info.km.toLocaleString('en-GB')} km · ${info.cost ? money(info.cost) : 'club pays'} · ${info.overnight ? `lands ${dayName(w.day % 7 + 1)} ${clock(info.arrive - 24)}` : `lands ${clock(info.arrive)}`}`, 24, 328, { size: 9, color: C.muted, max: 270 });
      text(mentors.length ? `Mentors: ${mentors.map(m => m.name).join(', ')}` : clubs.length ? `Clubs: ${clubs.map(k => k.name).join(', ')}` : c.id === w.home ? 'Your home and your club' : 'No mentor lives here', 24, 344, { size: 9, color: mentors.length ? '#8a6416' : C.muted, max: 270 });
      button('fly', 300, 292, 102, 50, 'Fly', { primary: !info.reason, disabled: !!info.reason, sub: info.reason || 'Board now', onPress: () => fly(scr.sel) });
    } else text('Choose a destination on the right.', 26, 322, { size: 11, color: C.muted });
    const intl = intlToday();
    if (intl) button('intl', 420, 292, 208, 60, 'National team camp', { primary: true, sub: `${intl.home.name} vs ${intl.them.name} · free`, onPress: () => startMatch(intl) });
    else { panel(420, 292, 208, 60); wrap('Flights cost money and time. Long flights land the next morning. Mentors only teach in person.', 430, 308, 190, 12, { size: 9, color: C.muted }); }
  }

  // ---------- Museum and help ----------
  function drawMuseum() {
    menuBg();
    header('Football Museum', () => go('world'), world.city.name);
    panel(12, 50, 400, 300);
    text('Your career', 26, 72, { size: 13 });
    const cols = [['Season', 26], ['Club', 92], ['Apps', 276], ['G', 306], ['A', 334], ['Avg', 368], ['Pos', 400]];
    cols.forEach(([label, x], i) => text(label, x, 92, { size: 9, color: C.muted, align: i > 1 ? 'right' : 'left' }));
    const rows = career.history.slice(-12);
    if (!rows.length) text('Your first season is still being written.', 26, 116, { size: 10, color: C.muted });
    rows.forEach((h, i) => {
      const y = 110 + i * 18;
      text(`${2025 + h.season} · ${h.age}`, 26, y, { size: 9 });
      text(h.club, 92, y, { size: 9, max: 150 });
      [h.apps, h.goals, h.assists, h.avg || '–', ord(h.place)].forEach((v, k) => text(v, cols[k + 2][1], y, { size: 9, align: 'right', color: k === 4 && h.place === 1 ? '#8a6416' : C.ink }));
    });
    panel(424, 50, 204, 300, { fill: '#f5ecd3' });
    text('Trophy cabinet', 438, 72, { size: 13, color: '#8a6416' });
    // Trophies, then the season's individual awards (D41; Player of the Month is in your inbox).
    const shelf = [...career.trophies.map(t => [t, 3]), ...(career.awards || []).filter(a => !/of the Month/.test(a.name)).map(a => [`${a.name.replace(/ \(.*\)/, '')} ${L.seasonLabel(a.season)}`, 2])];
    if (!shelf.length) wrap('Empty for now. Win a league to put your first trophy here.', 438, 94, 176, 13, { size: 10, color: C.muted });
    shelf.slice(-7).forEach(([t, kind], i) => { medal(446, 94 + i * 20, 6, kind); text(t, 458, 98 + i * 20, { size: 9, max: 164 }); });
    const t = career.totals;
    [['Appearances', t.apps], ['Goals', t.goals], ['Assists', t.assists], ['Star ratings', t.motm], ['Caps', career.intl.caps], ['Followers', career.life.followers.toLocaleString('en-GB')]].forEach(([label, value], i) => { text(label, 438, 248 + i * 16, { size: 10, color: C.muted }); text(value, 614, 248 + i * 16, { size: 10, align: 'right' }); });
  }
  function drawHelp() {
    menuBg();
    header('How to play', () => scr.back === 'phone' ? go('phone', { focus: 'app-help' }) : go('world'));
    const blocks = [
      ['Move and drive', 'Arrow keys or WASD; Shift runs. On touch, drag on the left or tap a spot. Buy a car at AutoCity Motors and drive it around your home city.'],
      ['Talk and enter', 'Walk up to people and doors, then press Space, E or the A button. Shops, the bank, agency, TV studio and your home all open inside. The manager\'s office is next to the training ground: ask about anything, or type your own question. On claude.ai, Claude can answer what you type.'],
      ['Your week', 'Do things in any order; there is no curfew. League: Tue or Wed, and Sat or Sun. Cup ties: Thu or Fri. Champions League: Tue or Wed, and that week the league match moves to Thu or Fri. Press Match to play. Wages come after the weekend match.'],
      ['Getting better', 'Only mentor lessons raise stats; mentors are real legends in their cities. Levels give skill points for nine skill trees (one of them for goal celebrations), and PP for the Persona app: your top trait unlocks playstyles to level 3, your second to level 1. Specialties of five legends unlock through career challenges (Specialty app), each with its own skill tree of perks, skill moves, street wear, celebrations and kit.'],
      ['Life off the pitch', 'Clothes, watches and cars raise your style; followers bring sponsors. Food restores energy. Talk contracts with any club at any time: Transfers app, or the agency. Moves happen when a window opens.'],
      ['World Cup and Ballon d\'Or', 'A World Cup every four years, in the summers of 2030, 2034 and on: with Call-Up you play the qualifiers in the two seasons before it, then the tournament. After every season, the Ballon d\'Or night: be one of the 30 nominees and walk the red carpet.'],
      ['Matches', 'Joystick or arrows move you. PASS (Space) goes to the ringed teammate, calls for it or tackles. Hold SHOOT (K) to shoot. CROSS (L) in their half whips it into the box for a team-mate to head or volley. Skill moves: 1–5. A free kick in range: aim with the stick, pick a style (1–4), hold SHOOT and let go in the green, or PASS to take it short.'],
      ['Music', 'Phone, Music: your list of songs (Pain, The Largest, Ni**as in Paris, Sugar on My Tongue, 90210, Pink + White, Father Stretch My Hands, Pt. 1). The game has no recordings: tap + on a song to add your own file of it, and it plays as you play. Find it searches YouTube.']
    ];
    // Six blocks a page (D53: a seventh and eighth had run off the bottom).
    const per = 6, pages = Math.ceil(blocks.length / per), page = Math.min(scr.page || 0, pages - 1);
    if (pages > 1) button('help-page', W - 108, 7, 96, 26, page < pages - 1 ? `More ${page + 1}/${pages} ▶` : `◀ Page 1/${pages}`, { size: 10, dark: true, onPress: () => { scr.page = page < pages - 1 ? page + 1 : 0; } });
    // A page with fewer rows gives each block more room.
    const shown = blocks.slice(page * per, page * per + per), rows = Math.ceil(shown.length / 2), ph = Math.floor(306 / rows) - 6;
    shown.forEach(([title, body], i) => {
      const x = 12 + (i % 2) * 312, y = 48 + Math.floor(i / 2) * (ph + 6);
      panel(x, y, 304, ph);
      text(title, x + 12, y + 20, { size: 12, color: C.accent });
      wrap(body, x + 12, y + 38, 280, 12, { size: 10, maxLines: Math.floor((ph - 40) / 12) + 1 });
    });
  }

  // ---------- Match day: a playable match (matchplay.js) ----------
  let mjoy = null, padDir = null;
  const kitUs = () => match.plan.intl ? country().kit : clubKit();
  function startMatch(fx) {
    if (pl && pl.car) { pl.car = null; career.life.carAt = null; placeCar(); }
    dialog = null;
    const plan = L.planMatch(career, fx);
    // The day's weather, the afternoon heat in a warm city, and how fresh you are (energy).
    const hour = wd().hour, hot = !!L.CITY[world.city.id].warm && hour >= 11 && hour < 17.5;
    match = MT.create({ plan, career, kitUs: fx.intl ? country().kit : clubKit(), difficulty: ui.difficulty, nation: nation(), weather: weather(), hot, fit: clamp(wd().energy / maxE() * 1.25, 0, 1) });
    match.slot = fx.intl ? null : matchWindow();
    go('match', { focus: 'kickoff' });
  }
  // A World Cup match (D49): played from the tournament screen, in the summer, mostly under floodlights.
  function startWorldCupMatch(fx) {
    dialog = null;
    const plan = L.planMatch(career, fx);
    match = MT.create({ plan, career, kitUs: country().kit, difficulty: ui.difficulty, nation: nation(), weather: 'sun', hot: fx.wc.day === 0, fit: 1 });
    match.night = fx.wc.day > 0;
    match.slot = 'wc';
    go('match', { focus: 'kickoff' });
  }
  // Injured or suspended on a match day: watch from the stands (no penalty), now or by letting the day pass.
  function sitOutDialog() {
    const why = sidelined(), intl = intlToday() && !isMatchDay();
    openDialog({ title: why.short, text: `${why.text}. ${intl ? 'You are withdrawn from the national squad.' : 'The team plays without you, with no penalty.'}${why.why === 'banned' ? ' Each match you sit out serves one match of the ban.' : ' Rest and see the physio (Fitness app) to get back sooner.'}`, options: [{ label: intl ? 'Withdraw' : 'Watch from the stands', sub: intl ? 'No penalty' : '2 h', primary: true, onPress: sitOutNow }, leave('Not now')] });
  }
  function sitOutNow() {
    dialog = null;
    const intl = intlToday();
    if (intl && !isMatchDay()) { career.intl.done[intl.key] = true; L.message(career, 'Withdrawn from the squad', 'Injured, you stayed at home this time. The national team understands.'); save(); toast('Withdrawn from the national squad'); return; }
    const win = matchWindow(), w = wd();
    const missed = win === 'euro' ? L.missEuro(career) : win === 'cup' ? L.missCup(career) : L.missMatch(career);
    spend(2);
    if (missed) toast(`From the stands: ${missed.for}–${missed.against}${missed.pens ? `, ${missed.pens[0]}–${missed.pens[1]} on penalties` : ''}`);
    if (win === 'weekend') {
      const before = career.money, events = L.advanceWeek(career);
      w.played = true;
      PH.onEvent('payday', { net: career.money - before });
      if (events.includes('window')) PH.onEvent('offers', { count: career.offers.length });
      if (events.includes('moved')) movedNow();
      weekNews(events);
      save();
      if (events.includes('season')) { go('season'); return; }
    }
    save();
  }
  // Player of the Month arrives with the week's news.
  function weekNews(events) {
    if (events.includes('potm') && career.potm) { PH.send('agent', `${career.potm.name}! An average of ${career.potm.avg} over ${career.potm.games} matches. Sponsors are calling.`); toast(`★ ${career.potm.name}!`); }
  }
  // The Match button: the club takes you to the stadium (and flies you home) whenever you are ready.
  function playMatchNow() {
    if (sidelined()) { sitOutDialog(); return; }
    const intl = intlToday();
    if (intl) { startMatch(intl); return; }
    if (!isMatchDay()) return;
    if (world.city.id !== wd().home) { enterCity(wd().home, 'home'); toast('The club flew you home'); }
    const gate = myGate();
    if (gate) { pl.x = gate.x; pl.y = gate.y + 12; snapCamera(); }
    startMatch(windowFixture());
  }
  function matchInput() {
    let x = (held.right ? 1 : 0) - (held.left ? 1 : 0), y = (held.down ? 1 : 0) - (held.up ? 1 : 0);
    if (padDir && padDir.until > now && !x && !y) [x, y] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[padDir.dir];
    if (mjoy) ({ x, y } = MT.stickFrom(mjoy));
    else { const len = Math.hypot(x, y); if (len) { x /= len; y /= len; } }
    return { x, y, sprint: held.run, shoot: held.shoot };
  }
  // A direct free kick (D42) is aimed with the same stick and buttons as open play.
  const matchLive = () => scr.name === 'match' && match && (match.phase === 'live' || match.phase === 'fk') && !paused;
  function finishMatch() {
    const m = match;
    const formBefore = career.form;
    m.result = L.finishMatch(career, m.plan, { ...m.out, talk: m.talk, for: m.score[0], against: m.score[1] });
    m.result.formChange = career.form - formBefore;
    PH.onEvent('match', { rating: m.result.rating, goals: m.out.goals });
    save();
    focusId = 'ft-continue';
    const pens = m.result.cup?.pens || m.result.euro?.pens;
    ui.announce(`Full time. ${m.plan.us.name} ${m.score[0]}, ${m.plan.them.name} ${m.score[1]}${pens ? `. Penalties ${pens[0]}–${pens[1]}` : ''}. Your rating ${m.result.rating}.`);
  }
  // The window opened on a move agreed earlier: off to the new city.
  function movedNow() {
    const club = L.CLUBS[career.club];
    enterCity(wd().home, 'home');
    PH.send('agent', `The window is open and the move is done. Welcome to ${club.name}! I found you a club flat in ${L.CITY[club.city].name}.`);
  }
  function leaveMatch() {
    const m = match, w = wd();
    match = null; mjoy = null;
    if (m.plan.wc) { save(); go('worldcup', { tab: m.result.wc?.progress === 'group' || m.result.wc?.place ? 'group' : 'ko' }); toast(m.result.wc ? m.result.wc.text : 'Back to the camp'); return; }
    if (m.plan.intl) { spend(3); save(); go('world'); toast(m.result.wcq ? qualLine(m.result.wcq) : 'Back from international duty'); return; }
    if (m.slot === 'mid' || m.slot === 'cup' || m.slot === 'euro') {
      spend(2); w.energy = clamp(w.energy - 30, 0, maxE()); save(); go('world');
      const c = m.result.cup, e = m.result.euro;
      toast(e ? euroLine(e, m.plan) + (L.matchSlot(career) === 'mid' ? '. League match on Thursday or Friday.' : '.') : !c ? 'Rest up. Next match at the weekend.' : c.won ? `${m.plan.cupName} winners!` : c.through ? `Through to the ${c.next.toLowerCase()}!` : `Out of the ${m.plan.cupName}.`);
      return;
    }
    const before = career.money;
    const events = L.advanceWeek(career);
    w.played = true; spend(2); w.energy = clamp(w.energy - 30, 0, maxE());
    PH.onEvent('payday', { net: career.money - before - (m.result.bonus || 0) });
    if (events.includes('window')) PH.onEvent('offers', { count: career.offers.length });
    if (events.includes('moved')) movedNow();
    save();
    if (events.includes('season')) { go('season'); return; }
    go('world');
    weekNews(events);
    if (events.includes('moved')) { toast(`The window is open: you are a ${myTeam().name} player! Welcome to ${world.city.name}.`); return; }
    toast(events.includes('window') ? 'Transfer window open: check your phone' : `Rest up. Next match on ${L.euroWeek(career) || L.weekRounds(career).length > 1 ? 'Tuesday or Wednesday' : 'Saturday or Sunday'}.`);
  }
  // What a qualifier meant (D49).
  function qualLine(q) {
    const st = q.status;
    if (q.round === 3) return q.playoff.win ? 'Through to the World Cup!' : 'Out in the play-off: no World Cup this time';
    if (!st.done) return `${L.ord(st.place)} in the qualifying group`;
    return st.place <= 2 ? 'Qualified for the World Cup!' : st.place === 3 ? 'Third: a World Cup play-off is next' : 'Out of the World Cup';
  }
  // What a continental result means: the table, the aggregate, or the next round.
  function euroLine(e, plan) {
    if (e.progress === 'won') return `${plan.compName} winners!`;
    if (e.progress === 'out') return `Out of the ${plan.short}${e.agg && e.leg ? ` (${e.agg[0]}–${e.agg[1]} on aggregate)` : ''}`;
    if (e.progress === 'qualified' || e.progress === 'through') return `Through to the ${e.next.toLowerCase()}${e.agg && e.leg ? ` (${e.agg[0]}–${e.agg[1]} on aggregate)` : ''}`;
    if (e.place) return `${L.ord(e.place)} in the ${plan.stage.startsWith('Group') ? 'group' : 'league phase'}`;
    return 'First leg done: the tie is decided in the second';
  }
  // The match skill column: special shots from playstyles first, then your equipped skill moves.
  const matchMoves = () => [...L.LG.specials(career.legends).map(id => 'sp:lg:' + id), ...L.PE.specials(career.persona).map(id => 'sp:' + id), ...career.equipped.filter(id => L.movePool(career).has(id))];
  function drawMatch() {
    const m = match;
    MT.draw(m, { stick: mjoy ? MT.stickFrom(mjoy) : matchInput(), keys: keyboardMode, moves: matchMoves(), overlay: matchOverlay });
  }
  function matchOverlay(m) {
    const plan = m.plan, us = plan.us, them = plan.them;
    if (m.phase === 'live') { button('m-sim', 556, 6, 78, 18, 'Sim to FT ▶▶', { size: 8, dark: true, radius: 5, onPress: () => { MT.simulateRest(m); finishMatch(); } }); return; }
    if (m.phase === 'pre') {
      ctx.fillStyle = '#23352d88'; ctx.fillRect(0, 0, W, H);
      panel(150, 56, 340, 260);
      text(plan.intl ? plan.label || 'International friendly' : plan.euro ? `${plan.short} · ${plan.stage}${plan.final ? '' : ` · ${plan.isHome ? 'home' : 'away'}`}${plan.first ? ` · first leg ${plan.first[0]}–${plan.first[1]}` : ''}` : plan.cup ? `${plan.cupName} · ${plan.roundName}${plan.final ? '' : ` · ${plan.isHome ? 'home' : 'away'}`} · penalties if level` : `${plan.isHome ? 'Home' : 'Away'} · ${m.slot === 'mid' ? 'midweek' : 'weekend'} · matchday ${career.league.next + 1} of ${career.league.fixtures.length}`, 170, 80, { size: 11, color: C.orange, max: 300 });
      text(`${us.name} vs ${them.name}`, 170, 100, { size: 13, max: 300 });
      const gp = !plan.intl && career.office?.club === career.club && career.office.plan, gpName = gp && gp.season === career.season && career.week - gp.week <= 1 ? L.GAME_PLANS[gp.id]?.name : '';
      text(`You play ${career.playPos} · ${plan.role}${m.entry ? ` · on at ${m.entry}'` : ''} · team ${Math.round(m.usR)} vs ${Math.round(m.themR)}${gpName ? ` · plan: ${gpName}` : ''}`, 170, 118, { size: 9, color: C.muted, max: 300 });
      // The conditions (D41): weather, floodlights, the referee and your legs.
      const sky = m.wet ? 'Rain' : m.hot ? 'Hot sun' : m.weather === 'cloud' ? 'Cloudy' : 'Clear';
      text(`${sky}${m.night ? ' · floodlights' : ''} · Referee ${m.ref.name} (${m.ref.word}) · ${m.fit < .8 ? 'tired legs' : 'fresh legs'}`, 170, 133, { size: 9, color: C.accent, max: 300 });
      const lines = [
        'Move: joystick or arrows; full push or Shift sprints. Turn sharply to wrong-foot a defender.',
        'PASS (Space or J) to the ringed teammate, aim to pick another. SHOOT: hold K, aim, let go.',
        'CROSS (L) in their half: whipped into the box (gold ring) for a team-mate to head or volley.',
        'Skill moves (right, or keys 1–5): beat the defender in front of you.'
      ];
      const extra = [m.wet && 'Wet pitch: the ball skids on, keepers spill more, sharp turns can slip.', m.hot && 'Heat: you tire sooner.', m.fit < .8 && 'Low energy: you tire sooner and risk injury. Rest before match days.'].filter(Boolean);
      let y = 148;
      for (const l of [...lines, ...extra.slice(0, 1)]) y = wrap(l, 170, y, 300, 11, { size: 9 }) + 3;
      button('m-simall', 170, 270, 120, 34, 'Simulate', { sub: 'Skip the match', onPress: () => { m.phase = 'live'; MT.simulateRest(m); finishMatch(); } });
      button('kickoff', 350, 270, 120, 34, 'Kick off', { primary: true, onPress: () => { m.phase = 'live'; focusId = null; canvas.focus({ preventScroll: true }); } });
    } else if (m.phase === 'off') {
      // Sent off or injured: you leave the pitch and the rest of the match is simulated.
      const red = m.offWhy === 'red';
      ctx.fillStyle = '#23352d99'; ctx.fillRect(0, 0, W, H);
      panel(160, 92, 320, 176);
      if (red) { ctx.fillStyle = '#e0483a'; ctx.fillRect(180, 108, 16, 22); } else { ctx.fillStyle = C.bad; ctx.fillRect(185, 108, 6, 22); ctx.fillRect(177, 116, 22, 6); }
      text(red ? 'Sent off' : 'Injured', 208, 127, { size: 20, color: C.bad });
      wrap(red ? `${m.out.red === 'second' ? 'A second yellow card' : 'A straight red card'} from referee ${m.ref.name}. Your team plays on with ten men, and you are banned for the next ${m.out.red === 'second' ? 'club match' : 'two club matches'}.` : `You cannot carry on and are helped off; a substitute comes on. The medical team will look at you after the match.`, 180, 152, 280, 13, { size: 10, maxLines: 4 });
      text(`${us.short || us.name} ${m.score[0]} – ${m.score[1]} ${them.short || them.name} · ${Math.floor(MT.minute(m))}'`, 180, 214, { size: 10, color: C.muted, max: 280 });
      if (m.wait <= 0) button('off-continue', 300, 224, 160, 34, 'Simulate the rest', { primary: true, onPress: () => { MT.simulateRest(m); finishMatch(); } });
    } else if (m.phase === 'ht') {
      ctx.fillStyle = '#23352d99'; ctx.fillRect(0, 0, W, H);
      panel(120, 82, 400, 200);
      text('Half time · team talk', 140, 112, { size: 16 });
      const total = m.poss[0] + m.poss[1];
      text(`${us.name} ${m.score[0]} – ${m.score[1]} ${them.name} · possession ${Math.round(m.poss[0] / total * 100)}% · shots ${m.shots[0]}–${m.shots[1]}`, 140, 132, { size: 9, color: C.muted, max: 360 });
      wrap('The manager asks you to speak. How should the team play the second half?', 140, 156, 360, 14, { size: 11 });
      // Leaders with Half-Time Speech get a fourth talk that lifts them too.
      const talks = [['tight', 'Stay compact', 'Defend deeper'], ['calm', 'Keep calm', 'No change'], ['attack', 'Go for it', 'Push higher'], ...(L.PE.hasSpeech(career.persona) ? [['lift', 'Lift them', 'Your speech']] : [])];
      const tw = talks.length > 3 ? 90 : 120;
      talks.forEach(([id, label, sub], i) => button('talk-' + id, 138 + i * (tw + 4), 214, tw, 50, label, { sub, size: talks.length > 3 ? 11 : 12, primary: id === 'calm', onPress: () => { MT.teamTalk(m, id); focusId = null; } }));
    } else if (m.phase === 'ft' && m.result) {
      const r = m.result, total = m.poss[0] + m.poss[1];
      ctx.fillStyle = '#23352d99'; ctx.fillRect(0, 0, W, H);
      panel(140, 54, 360, 294);
      const cup = r.cup, eu = r.euro, wcr = r.wc, wq = r.wcq, pens = cup?.pens || eu?.pens || (plan.wc?.ko && wcr?.pens) || wq?.pens, decided = cup || (eu && eu.agg) || plan.wc?.ko || wq?.round === 3;
      const wonIt = cup ? cup.through : eu?.agg ? eu.progress !== 'out' : plan.wc?.ko && wcr ? ['through', 'won', 'third'].includes(wcr.progress) : wq?.round === 3 ? !!wq.playoff?.win : r.win;
      text(pens ? (wonIt ? 'Won on penalties' : 'Lost on penalties') : r.win ? 'Victory' : r.draw ? 'Draw' : 'Defeat', 160, 86, { size: pens ? 17 : 20, color: wonIt ? C.good : r.draw && !decided ? C.ink : C.bad, max: 230 });
      text(`${us.name} ${m.score[0]} – ${m.score[1]} ${them.name}${pens ? ` · pens ${pens[0]}–${pens[1]}` : ''}`, 160, 106, { size: 10, max: 230 });
      if (cup) text(cup.won ? `${plan.cupName} winners!` : cup.through ? `Through to the ${cup.next.toLowerCase()}` : `Out of the ${plan.cupName}`, 160, 122, { size: 9, color: cup.through ? C.orange : C.muted, max: 230 });
      if (eu) text(euroLine(eu, plan), 160, 122, { size: 9, color: eu.progress === 'out' ? C.muted : C.orange, max: 230 });
      if (wcr) text(wcr.text, 160, 122, { size: 9, color: wcr.out || wcr.progress === 'runners-up' || wcr.progress === 'fourth' ? C.muted : C.orange, max: 230 });
      if (wq) text(qualLine(wq), 160, 122, { size: 9, color: wq.status.place <= 2 || wq.playoff?.win ? C.orange : C.muted, max: 230 });
      panel(400, 68, 84, 58, { fill: C.night, stroke: 'transparent', radius: 6 });
      text(r.rating.toFixed(1), 442, 104, { size: 24, color: r.rating >= 8 ? C.gold : C.chalk, align: 'center' });
      text(r.rating >= 8.5 ? 'star player' : 'rating', 442, 120, { size: 9, color: C.chalk, align: 'center' });
      [['Goals', m.out.goals], ['Assists', m.out.assists], ['Tackles and interceptions', m.out.stops], ['Possession', `${Math.round(m.poss[0] / total * 100)}%`], ['Shots', `${m.shots[0]}–${m.shots[1]}`], ['Your passes', m.out.passes ? `${m.out.passDone}/${m.out.passes}` : '–'], ['Reputation', '+' + r.repGain], [cup ? 'Cup prize' : eu ? 'Prize money' : 'Win bonus', r.bonus ? `+${money(r.bonus)}` : '–'], ['Form', `${career.form} (${r.formChange >= 0 ? '+' : ''}${r.formChange})`]].forEach(([label, value], i) => {
        text(label, 160, 140 + i * 17, { size: 10, color: C.muted }); text(value, 380, 140 + i * 17, { size: 10, align: 'right' });
      });
      // Cards and injuries first (D41), then level-ups and urges.
      const notes = [], d = r.disc || {};
      if (d.red) notes.push([d.ban ? `Sent off: banned for ${d.ban} club match${d.ban > 1 ? 'es' : ''}` : plan.wc && career.wc?.ban ? 'Sent off: you miss the next World Cup match' : 'Sent off', C.bad, 10]);
      else if (d.yellow) notes.push([`Booked · ${d.yellows} this season${d.ban ? ': banned next match' : ` (${L.YELLOW_LIMIT} = a ban)`}`, '#8a6416', 10]);
      if (r.injury) notes.push([`Injured: ${r.injury.name.toLowerCase()}, ${r.injury.days} day${r.injury.days > 1 ? 's' : ''} out`, C.bad, 10]);
      r.levels.forEach(lv => notes.push([`Level up! Level ${lv.level} · +${lv.points} SP · +${lv.pp} PP`, C.orange, 10]));
      // Free kicks and specialties (D42).
      if (m.out.fkGoals) notes.push([m.out.fkGoals > 1 ? `${m.out.fkGoals} free-kick goals!` : 'A free-kick goal!', '#8a6416', 10]);
      const lgr = r.legends || {};
      (lgr.opened || []).forEach(id => notes.push([`Specialty unlocked: ${L.LG.LEGEND[id].name}!`, '#a8781f', 10]));
      (lgr.levels || []).forEach(up => notes.push([`${L.LG.LEGEND[up.id].short} mastery ${up.lv}: ${up.name}`, L.LG.LEGEND[up.id].color, 9]));
      if (lgr.xp && !(lgr.levels || []).length) notes.push([`${L.LG.LEGEND[lgr.id].short} mastery +${lgr.xp} XP`, C.muted, 9]);
      const urges = r.persona?.urges || [];
      if (urges.length) notes.push([`${[...new Set(urges)].map(id => L.PE.TRAIT[id].name).join(' and ')} urge${urges.length > 1 ? 's' : ''}: open Persona`, C.accent, 9]);
      notes.slice(0, 4).forEach(([t, color, size], i) => text(t, 160, 290 + i * 13, { size, color, max: 190 }));
      button('ft-continue', 356, 302, 130, 36, 'Continue', { primary: true, onPress: leaveMatch });
    }
  }

  // The Skills app's trees, or a legend's own tree (D43): both pan and switch with Q and E.
  const treeScreen = () => scr.name === 'trees' || scr.name === 'legendtree';
  const SCREENS = { worldcup: () => SU.drawWorldCup(), gala: () => SU.drawGala(), office: () => OF.draw(), title: drawTitle, create: drawCreate, world: drawWorld, phone: () => PH.draw(), map: drawMap, calendar: drawCalendar, airport: drawAirport, shop: () => ST.drawShop(), home: () => ST.drawHome(), bank: () => ST.drawBankHall(), agency: () => ST.drawAgency(), tv: () => ST.drawTV(), wardrobe: () => ST.drawWardrobe(), museum: drawMuseum, help: drawHelp, mentors: drawMentors, mentor: drawMentor, drill: drawDrill, result: drawResult, trees: () => TV.draw(), legendtree: () => TV.draw(), persona: drawPersona, legends: drawLegends, player: drawPlayer, league: drawLeague, cup: drawCup, europe: drawEurope, inbox: drawInbox, clubs: drawClubs, talk: drawTalk, season: drawSeason, match: drawMatch, savecode: drawSaveCode };

  // ---------- Rendering ----------
  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    buttons = [];
    const freeRoam = (scr.name === 'world' && !dialog) || matchLive();
    if (freeRoam) focusId = null;
    ctx.save();
    try { (SCREENS[scr.name] || drawTitle)(); } finally { ctx.restore(); }
    if (keyboardMode && !drillOwnsInput() && !freeRoam) {
      const usable = buttons.filter(b => !b.disabled && b.onPress);
      if (usable.length && !usable.some(b => b.id === focusId)) focusId = usable[0].id;
    }
    if (banner && banner.t > 0 && career && ['world', 'shop', 'map', 'home'].includes(scr.name)) {
      // Phone notifications slide in between the player card and the clock.
      const bw = 196, bx = 236, by = 6 - Math.round(Math.max(0, (banner.t - 3.2) * 80));
      const msg = lines(banner.text, bw - 34, 9);
      panel(bx, by, bw, 36, { fill: '#f8f7f2f5', stroke: C.line, radius: 8 });
      panel(bx + 6, by + 10, 16, 16, { fill: '#3c7a4a', stroke: 'transparent', radius: 4 });
      ctx.fillStyle = '#f8f7f2'; ctx.fillRect(bx + 9, by + 14, 10, 6); ctx.fillRect(bx + 10, by + 20, 3, 2);
      msg.slice(0, 2).forEach((line, i) => text(i === 1 && msg.length > 2 ? fit(line + '…', 9, bw - 34) : line, bx + 28, by + 15 + i * 11, { size: 9 }));
    }
    if (toastMsg && toastMsg.t > 0) {
      const w = Math.min(600, F.measure(toastMsg.text, 11) + 28), ty = scr.name === 'world' ? 116 : H - 44;
      panel(W / 2 - w / 2, ty, w, 28, { fill: C.ink, stroke: 'transparent', radius: 7 });
      text(toastMsg.text, W / 2, ty + 18, { size: 11, color: C.paper, align: 'center', max: 584 });
    }
    placeNameInput();
    placeSavePanel();
    placeAskInput();
  }
  const view = { draw: render };

  // ---------- Save code screen: canvas header and text, real DOM box and buttons (copy, paste and files need them) ----------
  const savePanel = document.createElement('div');
  savePanel.className = 'save-panel'; savePanel.hidden = true;
  savePanel.innerHTML = '<textarea class="save-code" spellcheck="false" autocomplete="off" aria-label="Save code" placeholder="Paste a save code here, then tap Load code"></textarea>'
    + '<div class="save-actions"><button type="button" data-act="copy">Copy code</button><button type="button" data-act="load" class="primary">Load code</button>'
    + '<button type="button" data-act="file">Save as file</button><button type="button" data-act="open">Open file</button><button type="button" data-act="undo" hidden>Bring back replaced career</button></div>'
    + '<p class="save-status" role="status" aria-live="polite"></p><input type="file" accept=".txt,.json,text/plain,application/json" hidden>';
  playArea.appendChild(savePanel);
  const codeBox = savePanel.querySelector('textarea'), saveStatus = savePanel.querySelector('.save-status'), fileInput = savePanel.querySelector('input[type=file]');
  const act = name => savePanel.querySelector(`[data-act=${name}]`);
  function openSaveCode(from) {
    if (career && world) save();
    go('savecode', { back: from, code: '', pending: null });
    codeBox.value = ''; saveStatus.textContent = career ? 'Making your code…' : 'No career on this device yet. Paste a code to load one.';
    act('copy').disabled = act('file').disabled = !career;
    const backup = L.validate(OG.storage.get(BACKUP_KEY, ''));
    act('undo').hidden = !backup; act('undo').textContent = backup ? `Bring back ${backup.name}` : '';
    if (career) encodeSave(career).then(code => { if (scr.name !== 'savecode') return; scr.code = code; codeBox.value = code; saveStatus.textContent = `Code ready for ${career.name}. Copy it and keep it safe.`; });
  }
  function leaveSaveCode() {
    if (scr.back === 'phone' && career && world) { go('phone', { focus: null }); PH.open?.('settings'); }
    else go('title', { focus: 'savecode' });
  }
  async function copyCode() {
    if (!scr.code) return;
    codeBox.value = scr.code;
    let ok = false;
    try { await navigator.clipboard.writeText(scr.code); ok = true; } catch { /* fall back to the selection */ }
    if (!ok) { codeBox.focus(); codeBox.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } }
    saveStatus.textContent = ok ? 'Copied! Paste it somewhere safe, like your Notes app.' : 'Select all the text in the box and copy it.';
  }
  function useCareer(next, note, fromHost) {
    keepBackup();
    career = next; world = null; pl = null; match = null; dialog = null;
    if (career.pendingSeason && !seasonOver()) delete career.pendingSeason;
    if (!fromHost || !career.savedAt) career.savedAt = Date.now();
    lastBody = bodyOf(career);
    OG.storage.set(SAVE_KEY, JSON.stringify(career));
    announceSave(JSON.stringify(career));
    unreadable = false;
    syncStats();
    go('title', { focus: 'continue' });
    toast(note);
  }
  async function loadCode(text) {
    let next = null;
    try { next = await decodeSave(text); }
    catch (error) { saveStatus.textContent = error && error.message === 'old browser' ? 'This browser is too old to open that code. Try another browser.' : 'That code did not work. Check you copied all of it.'; return; }
    if (scr.name !== 'savecode') return;
    if (!next) { saveStatus.textContent = text.trim() && text !== scr.code ? 'That code did not work. Check you copied all of it.' : 'Paste a save code into the box first.'; return; }
    if (career && scr.pending !== text) {
      scr.pending = text;
      saveStatus.textContent = `This replaces ${career.name} with ${next.name} (${next.playPos}, ${L.ovr(next)} OVR). Tap Load code again to confirm.`;
      return;
    }
    useCareer(next, `Career loaded: ${next.name}`);
  }
  savePanel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || scr.name !== 'savecode') return;
    const name = button.dataset.act;
    if (name === 'copy') copyCode();
    else if (name === 'load') loadCode(codeBox.value);
    else if (name === 'open') fileInput.click();
    else if (name === 'undo') { const backup = L.validate(OG.storage.get(BACKUP_KEY, '')); if (backup) useCareer(backup, `Career restored: ${backup.name}`); }
    else if (name === 'file' && scr.code) {
      try {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([scr.code], { type: 'text/plain' }));
        link.download = `football-striker-${career.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
        document.body.appendChild(link); link.click(); link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 2000);
        saveStatus.textContent = 'Save file made. If nothing downloaded, use Copy code instead.';
      } catch { saveStatus.textContent = 'Files are blocked here. Use Copy code instead.'; }
    }
  });
  codeBox.addEventListener('input', () => { scr.pending = null; });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    try { const text = await file.text(); codeBox.value = text; scr.pending = null; loadCode(text); }
    catch { saveStatus.textContent = 'That file could not be read.'; }
  });
  function drawSaveCode() {
    menuBg();
    header('Save code', leaveSaveCode, storageOK ? 'Saves itself on this device too' : 'This view cannot save: keep a code');
    wrap('Your save code holds your whole career. Copy it and keep it somewhere safe, like your Notes app. When you get a new version of the game or play on another device, open Save code there, paste the code into the box and tap Load code.', 24, 62, 592, 14, { size: 11 });
  }
  function placeSavePanel() {
    const show = scr.name === 'savecode' && !paused;
    if (savePanel.hidden === show) savePanel.hidden = !show;
    if (!show) { if (savePanel.contains(document.activeElement)) canvas.focus({ preventScroll: true }); return; }
    const scale = canvas.clientWidth / W;
    Object.assign(savePanel.style, { left: canvas.offsetLeft + 24 * scale + 'px', top: canvas.offsetTop + 118 * scale + 'px', width: 592 * scale + 'px', height: 230 * scale + 'px', fontSize: Math.max(11, 12 * scale) + 'px' });
  }

  const nameInput = document.createElement('input');
  Object.assign(nameInput, { id: 'player-name', type: 'text', maxLength: 18, autocomplete: 'off', spellcheck: false, className: 'name-input', hidden: true });
  nameInput.setAttribute('aria-label', 'Player name');
  playArea.appendChild(nameInput);
  nameInput.addEventListener('input', () => { if (scr.draft) scr.draft.name = nameInput.value; });
  nameInput.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); canvas.focus({ preventScroll: true }); } });
  // The manager's office: a real text box for questions in your own words (D46).
  const askInput = document.createElement('input');
  Object.assign(askInput, { id: 'ask-manager', type: 'text', maxLength: 140, autocomplete: 'off', spellcheck: true, className: 'name-input ask-input', hidden: true, placeholder: 'Ask the manager anything…', enterKeyHint: 'send' });
  askInput.setAttribute('aria-label', 'Ask the manager a question');
  playArea.appendChild(askInput);
  const askSend = () => { if (OF.send(askInput.value)) askInput.value = ''; };
  askInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); askSend(); }
    else if (event.key === 'Escape') { event.preventDefault(); canvas.focus({ preventScroll: true }); }
  });
  S.askSend = askSend;
  S.askFocus = () => { if (!askInput.hidden) askInput.focus({ preventScroll: true }); };
  S.askShown = () => !askInput.hidden;
  function placeAskInput() {
    const show = scr.name === 'office' && !paused && !dialog && !!career;
    if (askInput.hidden === show) askInput.hidden = !show;
    if (!show) { if (document.activeElement === askInput) canvas.focus({ preventScroll: true }); return; }
    const scale = canvas.clientWidth / W, r = OF.INPUT;
    Object.assign(askInput.style, { left: canvas.offsetLeft + r.x * scale + 'px', top: canvas.offsetTop + r.y * scale + 'px', width: r.w * scale + 'px', height: r.h * scale + 'px', fontSize: Math.max(12, 11 * scale) + 'px' });
  }
  function placeNameInput() {
    const show = scr.name === 'create' && scr.step === 1 && !paused;
    if (nameInput.hidden === show) nameInput.hidden = !show;
    if (!show) { if (document.activeElement === nameInput) canvas.focus({ preventScroll: true }); return; }
    const scale = canvas.clientWidth / W;
    Object.assign(nameInput.style, { left: canvas.offsetLeft + 24 * scale + 'px', top: canvas.offsetTop + 70 * scale + 'px', width: 300 * scale + 'px', height: 34 * scale + 'px', fontSize: Math.max(12, 15 * scale) + 'px' });
  }
  // Show the 640×360 buffer at a whole-number scale when the page is not in focus mode.
  function snapScale() {
    const page = document.body;
    page.style.removeProperty('--board-size');
    if (page.classList.contains('is-focused')) return;
    const natural = playArea.getBoundingClientRect().width;
    const k = Math.floor((natural - 16) / W);
    if (k >= 1) page.style.setProperty('--board-size', `${W * k + 16}px`);
  }
  let snapQueued = false;
  const queueSnap = () => { if (snapQueued) return; snapQueued = true; requestAnimationFrame(() => { snapQueued = false; snapScale(); render(); }); };
  window.addEventListener('resize', queueSnap);
  new MutationObserver(queueSnap).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  // ---------- Input ----------
  function press(b) {
    if (!b || b.disabled || !b.onPress) return;
    OGAudio.play('move');
    b.onPress();
  }
  function moveFocus(dir) {
    const list = buttons.filter(b => !b.disabled && b.onPress);
    if (!list.length) return;
    const current = list.find(b => b.id === focusId);
    if (!current) { focusId = list[0].id; return; }
    const cx = current.x + current.w / 2, cy = current.y + current.h / 2;
    let best = null, bestScore = Infinity;
    for (const b of list) {
      if (b === current) continue;
      const dx = b.x + b.w / 2 - cx, dy = b.y + b.h / 2 - cy;
      const main = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy;
      const cross = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
      if (main <= 2) continue;
      const score = main + cross * 2.2;
      if (score < bestScore) { bestScore = score; best = b; }
    }
    if (best) focusId = best.id;
  }
  const drillOwnsInput = () => scr.name === 'drill' && scr.drill.phase === 'play' && !(scr.drill.wantsUI && scr.drill.wantsUI());
  const roaming = () => scr.name === 'world' && !dialog;
  function onDirection(dir) {
    if (paused) return;
    keyboardMode = true;
    // Gamepad and D-pad directions arrive as repeats; hold each one briefly.
    if (matchLive()) { padDir = { dir, until: now + .2 }; return; }
    if (drillOwnsInput()) scr.drill.dir(dir);
    else if (!roaming()) moveFocus(dir);
    view.draw();
  }
  function onAction() {
    if (paused) { togglePause(); return; }
    // A held or doubled key should not also confirm the next screen.
    if (performance.now() - changedAt < 300 && !drillOwnsInput() && !matchLive()) return;
    keyboardMode = true;
    if (matchLive()) { MT.action(match); return; }
    if (drillOwnsInput()) scr.drill.act();
    else if (roaming()) interact(nearest());
    else press(buttons.find(b => b.id === focusId));
    view.draw();
  }
  function toGame(event) {
    const box = canvas.getBoundingClientRect();
    return { x: (event.clientX - box.left) / box.width * W, y: (event.clientY - box.top) / box.height * H };
  }
  // Pointer capture is optional; some synthetic or cancelled pointers cannot be captured.
  const capture = id => { try { canvas.setPointerCapture(id); } catch { /* Keep handling the pointer without capture. */ } };
  const hit = p => { for (let i = buttons.length - 1; i >= 0; i--) { const b = buttons[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b; } return null; };
  let panPointer = null, panMoved = 0, panStart = null;
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || paused) return;
    event.preventDefault();
    canvas.focus({ preventScroll: true });
    keyboardMode = false;
    const p = toGame(event), b = hit(p);
    // A tap anywhere skips a special-shot cinematic (D40) or a goal celebration (D45).
    if (scr.name === 'match' && match && (match.cine || match.celeb)) { MT.skipCine(match); view.draw(); return; }
    if (b && b.hold) { held[b.hold] = true; holdPointers.set(event.pointerId, b.hold); capture(event.pointerId); return; }
    if (matchLive() && !b && MT.inJoystick(p)) { mjoy = { id: event.pointerId, x: p.x, y: p.y }; capture(event.pointerId); return; }
    // On the skill-tree board a drag pans; a short tap still presses the node under it.
    if (treeScreen() && TV.pointer('down', p)) { panPointer = event.pointerId; panMoved = 0; panStart = { p, b }; capture(event.pointerId); return; }
    if (b) { focusId = b.id; press(b); view.draw(); return; }
    if (roaming()) {
      if (event.pointerType !== 'mouse' && p.x < 300 && p.y > 96) { joy = { id: event.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y }; capture(event.pointerId); }
      else if (p.y > 96) moveTarget = { x: p.x + cam.x, y: p.y + cam.y + 6 };
      return;
    }
    if (scr.name === 'drill' && scr.drill.phase === 'play' && scr.drill.pointer) {
      scr.drill.pointer('down', p.x, p.y); dragPointer = event.pointerId; capture(event.pointerId);
    }
  });
  canvas.addEventListener('pointermove', event => {
    const p = toGame(event);
    if (event.pointerType === 'mouse') { const b = hit(p); hoverId = b ? b.id : null; canvas.style.cursor = b && !b.disabled ? 'pointer' : treeScreen() && scr.drag ? 'grabbing' : ''; if (keyboardMode && event.movementX + event.movementY) keyboardMode = false; }
    if (joy && joy.id === event.pointerId) { joy.x = p.x; joy.y = p.y; }
    if (mjoy && mjoy.id === event.pointerId) { mjoy.x = p.x; mjoy.y = p.y; }
    if (panPointer === event.pointerId) { panMoved = Math.max(panMoved, Math.hypot(p.x - panStart.p.x, p.y - panStart.p.y)); TV.pointer('move', p); }
    if (dragPointer === event.pointerId && scr.name === 'drill' && scr.drill.pointer) scr.drill.pointer('move', p.x, p.y);
  });
  function release(event) {
    const key = holdPointers.get(event.pointerId);
    if (key) { held[key] = false; holdPointers.delete(event.pointerId); }
    if (joy && joy.id === event.pointerId) joy = null;
    if (mjoy && mjoy.id === event.pointerId) mjoy = null;
    if (panPointer === event.pointerId) {
      panPointer = null; TV.pointer('up');
      if (panMoved < 5 && panStart.b && event.type === 'pointerup') { focusId = panStart.b.id; press(panStart.b); }
      panStart = null; view.draw();
    }
    if (dragPointer === event.pointerId) { dragPointer = null; if (scr.name === 'drill' && scr.drill.pointer) scr.drill.pointer('up'); }
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('pointerleave', () => { hoverId = null; });
  canvas.addEventListener('wheel', event => { if (!treeScreen()) return; event.preventDefault(); TV.wheel(event.shiftKey ? event.deltaY : event.deltaX, event.shiftKey ? 0 : event.deltaY); view.draw(); }, { passive: false });
  const HELD = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', Shift: 'run', k: 'shoot', x: 'shoot' };
  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input, select, textarea, .game-settings, .save-panel')) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (HELD[key]) held[HELD[key]] = true;
    if (roaming() && !paused && !event.repeat) {
      if (key === 'e') { keyboardMode = true; interact(nearest()); }
      if (key === 'm' || key === 'Tab') { event.preventDefault(); openPhone(); }
    } else if (scr.name === 'phone' && (key === 'm' || key === 'Tab') && !event.repeat) { event.preventDefault(); go('world'); }
    if (matchLive() && !event.repeat) {
      if (key === 'j') MT.action(match);
      if ((key === 'l' || key === 'c') && match.phase === 'live') { keyboardMode = true; MT.cross(match); }
      if (/^[1-9]$/.test(key) && match.phase === 'fk') MT.fkStyle(match, Number(key) - 1);
      else if (/^[1-9]$/.test(key)) { const moves = matchMoves(); const id = moves[(match.skillPage * 5) + Number(key) - 1] || moves[Number(key) - 1]; if (id) id.startsWith('sp:') ? MT.special(match, id.slice(3)) : MT.skill(match, id); }
    }
    if (treeScreen() && !event.repeat && (key === 'q' || key === 'e' || key === '[' || key === ']')) { keyboardMode = true; TV.cycle(key === 'q' || key === '[' ? -1 : 1); view.draw(); }
    if (/^[1-9]$/.test(key) && !event.repeat && !paused && scr.name === 'drill' && scr.drill.phase === 'play' && scr.drill.key) { scr.drill.key(Number(key)); keyboardMode = true; }
  });
  window.addEventListener('keyup', event => { const key = event.key.length === 1 ? event.key.toLowerCase() : event.key; if (HELD[key]) { held[HELD[key]] = false; padDir = null; } });
  const releaseAll = () => { for (const k in held) held[k] = false; holdPointers.clear(); joy = null; mjoy = null; };
  OGInput.bind({ surface: canvas, direction: onDirection, action: onAction, pause: togglePause, restart: () => restart(true), swipe: false });

  // ---------- Lifecycle ----------
  const timedPlay = () => (scr.name === 'drill' && scr.drill.phase === 'play' && scr.drill.ending == null) || (scr.name === 'match' && ['live', 'goal', 'restart'].includes(match?.phase));
  function togglePause() {
    paused = !paused;
    ui.setPaused(paused);
    releaseAll();
    if (paused) {
      cancelAnimationFrame(frameId); frameId = 0;
      ui.showOverlay('Paused', timedPlay() ? 'The clock is stopped.' : '', 'Resume', togglePause);
      placeNameInput();
    } else { ui.hideOverlay(); wake(); }
  }
  // Restart replays the current training drill. The city, matches and menus have nothing to restart.
  function restart() {
    if (paused) { paused = false; ui.setPaused(false); ui.hideOverlay(); }
    if (scr.name === 'drill' && scr.lesson) {
      const m = L.MENTOR[scr.lesson.mentor];
      scr.drill = lessonDrill(m, scr.lesson.tier);
      focusId = 'start';
      ui.announce('Drill restarted');
    } else if (scr.name === 'drill' || scr.name === 'match') ui.announce('Match moments cannot be restarted');
    wake();
  }
  function update(dt) {
    if (toastMsg) toastMsg.t -= dt;
    if (banner) banner.t -= dt;
    if (flashT > 0) flashT -= dt;
    if (scr.name === 'drill') {
      scr.drill.update(dt, { held });
      if (scr.drill.phase === 'done') drillDone();
    } else if (scr.name === 'match' && match) {
      const ev = MT.update(match, dt, matchInput());
      if (ev === 'ht') focusId = 'talk-calm';
      if (ev === 'ft') finishMatch();
    }
    if (career && seasonOver() && scr.name === 'world' && !dialog) go('season');
    if (world && pl && (scr.name === 'world' || scr.name === 'phone')) {
      WD.update(world, dt, { x: pl.x, y: pl.y, car: !!pl.car });
      if (scr.name === 'world') updatePlayer(dt);
      saveTimer -= dt;
      if (saveTimer <= 0) { saveTimer = 8; save(); }
    }
  }
  function frame(t) {
    frameId = 0;
    if (paused || document.hidden) return;
    const dt = Math.min(.05, Math.max(0, (t - last) / 1000));
    last = t; now += dt;
    update(dt);
    view.draw();
    frameId = requestAnimationFrame(frame);
  }
  function wake() { if (!frameId && !paused && !document.hidden) { last = performance.now(); frameId = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', () => {
    releaseAll();
    if (document.hidden) { if (career && world) save(); if (!paused && timedPlay()) togglePause(); }
    else wake();
  });
  window.addEventListener('blur', () => { releaseAll(); if (!paused && timedPlay()) togglePause(); });
  window.addEventListener('pagehide', () => { if (career) save(); });

  career = load();
  if (career) lastBody = bodyOf(career);
  window.addEventListener('football-striker:cloud', event => {
    cloud = event.detail && event.detail.state;
    if (cloud === 'checking') cloudWait = performance.now() + 6000;
    if (scr.name === 'title') view.draw();
  });
  // The host's copy wins when it is newer and you are not in the middle of playing.
  window.addEventListener('football-striker:load', event => {
    const next = event.detail && event.detail.json ? L.validate(event.detail.json) : null;
    const newer = next && (!career || (next.savedAt || 0) > (career.savedAt || 0));
    if (newer && (!career || scr.name === 'title' || scr.name === 'create')) useCareer(next, `Career loaded from your Claude account: ${next.name}`, true);
    else if (career) announceSave(JSON.stringify(career));
  });
  {
    const raw = OG.storage.get(SAVE_KEY, '');
    if (raw && !career) { unreadable = true; if (!OG.storage.get(KEPT_KEY, '')) OG.storage.set(KEPT_KEY, raw); }
  }
  if (career && career.pendingSeason && !seasonOver()) delete career.pendingSeason;
  syncStats();
  go('title', { focus: career ? 'continue' : 'new' });
  snapScale();
  view.draw();
  wake();
})();
