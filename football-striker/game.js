(() => {
  const L = StrikerLogic, A = StrikerArt, D = StrikerDrills, WD = StrikerWorld, C = A.C;
  const W = 640, H = 360, FONT = "'Trebuchet MS', 'Segoe UI', sans-serif";
  const SAVE_KEY = 'football-striker:career';
  const clamp = L.clamp;
  const canvas = document.getElementById('board');
  const playArea = canvas.parentElement;
  const statOvr = document.getElementById('ovr'), statLevel = document.getElementById('level'), statWeek = document.getElementById('week');
  let ctx = null, buttons = [], focusId = null, hoverId = null, keyboardMode = false;
  let career = null, scr = { name: 'title' }, match = null, paused = false, now = 0, last = 0, frameId = 0, toastMsg = null, changedAt = 0;
  // Open-world state: the generated city, the player on foot, camera, people to talk to, and the open dialog.
  let world = null, pl = null, npcs = [], dialog = null, joy = null, moveTarget = null, saveTimer = 0, promptKey = '';
  const cam = { x: 0, y: 0 };
  const held = { left: false, right: false, up: false, down: false, run: false };
  const holdPointers = new Map();
  let dragPointer = null;
  const ui = OG.createUI({ restart, togglePause });
  const view = OG.canvasView(canvas, render);

  const FIRST = ['Leo', 'Kai', 'Sami', 'Noah', 'Theo', 'Iker', 'Rafa', 'Yusuf', 'Malik', 'Joao', 'Enzo', 'Luca', 'Arda', 'Kenji', 'Mateus', 'Ollie', 'Femi', 'Zayn', 'Hugo', 'Nico', 'Ade', 'Remy', 'Tomas', 'Ji-ho', 'Amara', 'Tariq'];
  const LAST = ['Silva', 'Okafor', 'Moreno', 'Bakker', 'Rossi', 'Fischer', 'Dubois', 'Tanaka', 'Kim', 'Haddad', 'Mensah', 'Costa', 'Novak', 'Walker', 'Diaz', 'Sow', 'Benali', 'Park', 'Hughes', 'Ferreira'];
  const SHORT_NAME = { USA: 'USA', KOR: 'S. Korea', NED: 'Netherlands' };
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const randomName = () => pick(FIRST) + ' ' + pick(LAST);
  const ord = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  // What activities cost. Hours pass only when you do something; walking is free.
  const COST = { lesson: [2, 30], training: [2, 20], pickup: [1, 15], gym: [1.5, 25] };
  const TAXI = 20, HOTEL = 90, LATE = 23;
  const BOOT_SHOP = [[5, 'Flamingo', 250], [6, 'Silver', 300], [7, 'Violet', 350], [8, 'Mint', 350], [9, 'Sunburst', 400]];
  const PLACE = { home: 'Home', hotel: 'Hotel', stadium: 'Stadium', training: 'Training ground', cafe: 'Café', boots: 'Boot Room', barber: 'Barber', museum: 'Football Museum', airport: 'Airport', gym: 'Gym', trainpitch: 'training ground', park: 'park', track: 'running track', beach: 'beach' };

  // ---------- Saving ----------
  function save() {
    if (!career) return;
    if (pl && world) Object.assign(career.world, { x: Math.round(pl.x), y: Math.round(pl.y), dir: pl.dir });
    OG.storage.set(SAVE_KEY, JSON.stringify(career));
    syncStats();
  }
  function load() { return L.validate(OG.storage.get(SAVE_KEY, '')); }
  function syncStats() {
    statOvr.textContent = career ? String(L.ovr(career)) : '–';
    statLevel.textContent = career ? String(career.level) : '–';
    statWeek.textContent = career ? `${Math.min(career.week, 10)}/10` : '–';
  }

  // ---------- Drawing helpers ----------
  const font = (size, weight = 400) => `${weight} ${size}px ${FONT}`;
  function text(str, x, y, o = {}) {
    str = String(str);
    ctx.font = font(o.size || 13, o.weight);
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = 'alphabetic';
    if (o.max && ctx.measureText(str).width > o.max) {
      while (str.length > 1 && ctx.measureText(str + '…').width > o.max) str = str.slice(0, -1);
      str += '…';
    }
    if (o.shadow) { ctx.fillStyle = o.shadow; ctx.fillText(str, x + 1, y + 1); }
    ctx.fillStyle = o.color || C.ink;
    ctx.fillText(str, x, y);
    return ctx.measureText(str).width;
  }
  function wrap(str, x, y, width, lh, o = {}) {
    ctx.font = font(o.size || 13, o.weight);
    let line = '', lines = 0;
    for (const word of String(str).split(' ')) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > width && line) {
        if (o.maxLines && lines === o.maxLines - 1) { text(line + '…', x, y, o); return y + lh; }
        text(line, x, y, o); y += lh; lines++; line = word;
      } else line = test;
    }
    if (line) { text(line, x, y, o); y += lh; }
    return y;
  }
  function countLines(str, width, size, weight) {
    ctx.font = font(size, weight);
    let line = '', lines = 1;
    for (const word of String(str).split(' ')) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > width && line) { lines++; line = word; } else line = test;
    }
    return lines;
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function panel(x, y, w, h, o = {}) {
    rr(x, y, w, h, o.radius ?? 10);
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
    if (o.control) { fill = held[o.hold] ? '#2f6b5ee6' : '#23352dcc'; stroke = '#f4f2e855'; color = C.chalk; sub = '#f4f2e8aa'; }
    if (o.primary) { fill = C.ink; stroke = C.ink; color = C.paper; sub = '#d8d9cf'; }
    if (o.selected) { fill = C.tint; stroke = C.accent; }
    if (o.state === 'good') { fill = '#d9eedd'; stroke = C.good; }
    if (o.state === 'bad') { fill = '#f3dcd6'; stroke = C.bad; }
    if (o.state === 'dim') color = C.muted;
    if (o.disabled) { fill = o.control || o.dark ? '#ffffff10' : '#efefe8'; stroke = o.dark ? '#ffffff22' : C.line; color = o.dark ? '#f4f2e877' : '#8b8e84'; }
    if (hovered) fill = o.primary ? '#454b3e' : o.control ? '#2f6b5ecc' : o.dark ? '#ffffff26' : o.selected ? '#d3e6df' : '#f1f1ea';
    rr(x, y, w, h, o.radius ?? 9);
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = o.selected ? 2 : 1; ctx.stroke();
    const size = o.size || (h >= 50 ? 16 : h >= 34 ? 14 : 12);
    const left = o.align === 'left';
    const tx = left ? x + (o.pad || 12) : x + w / 2;
    const ty = o.sub ? y + h / 2 - 1 : y + h / 2 + size * .36;
    if (label) text(label, tx, ty, { size, weight: 700, color, align: left ? 'left' : 'center', max: w - (o.right ? 60 : 16) - (o.pad ? o.pad - 12 : 0) });
    if (o.sub) text(o.sub, tx, y + h / 2 + 12, { size: 10.5, color: o.subColor || sub, align: left ? 'left' : 'center', max: w - 16 - (o.pad ? o.pad - 12 : 0) });
    if (o.right) text(o.right, x + w - 10, y + h / 2 + 4, { size: 11, weight: 700, color: o.rightColor || sub, align: 'right' });
    if (focused && !o.control) { rr(x - 3, y - 3, w + 6, h + 6, (o.radius ?? 9) + 3); ctx.strokeStyle = C.orange; ctx.lineWidth = 3; ctx.stroke(); }
    return b;
  }
  const G = { text, wrap, button, panel, bar };
  function medal(x, y, r, level) {
    const colors = [null, C.bronze, C.silver, C.gold];
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (level) { ctx.fillStyle = colors[level]; ctx.fill(); ctx.strokeStyle = A.darker(colors[level], .7); ctx.lineWidth = Math.max(1, r / 4); ctx.stroke(); }
    else { ctx.strokeStyle = '#b9bcb0'; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  function coin(x, y, amount, color = C.ink) {
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(x + 5, y - 4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a87b1c'; ctx.fillRect(x + 4, y - 7, 2, 6);
    return text(Number(amount).toLocaleString('en-US'), x + 13, y, { size: 11.5, weight: 800, color }) + 13;
  }
  function header(title, back, right) {
    ctx.fillStyle = C.night; ctx.fillRect(0, 0, W, 40);
    if (back) button('back', 8, 6, 74, 28, '← Back', { size: 12, dark: true, onPress: back });
    text(title, back ? 94 : 14, 26, { size: 17, weight: 800, color: C.chalk, max: right ? 360 : 520 });
    if (right) text(right, W - 14, 26, { size: 12, weight: 700, color: C.chalk, align: 'right' });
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
    list.forEach(([id, label], i) => button('tab-' + id, 12 + i * (w + 6), y, w, 30, label, { size: 12, selected: id === current, onPress: () => onPick(id) }));
  }
  function toast(message) { toastMsg = { text: message, t: 3.2 }; ui.announce(message); }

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

  // ---------- Calendar, energy and money ----------
  const wd = () => career.world;
  const clock = h => { const mins = Math.round(h * 60); return `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`; };
  const dayName = d => L.DAYS[(d ?? wd().day) - 1];
  const isMatchDay = () => wd().day === L.MATCH_DAY && !wd().played && career.week <= 10;
  const intlToday = () => wd().day === L.INTL_DAY ? L.intlFixture(career) : null;
  const homeName = () => L.CITY[wd().home].name;
  // Why an activity cannot happen now, or '' when it can.
  function blockReason(hours, energy = 0, money = 0) {
    const w = wd();
    if (money && career.money < money) return `Needs ${money} cash`;
    if (energy && w.energy < energy) return `Needs ${energy} energy`;
    if (w.hour + hours > LATE) return 'Too late today';
    if (isMatchDay() && w.hour + hours > L.KICKOFF) return 'Match at 15:00';
    return '';
  }
  function spend(hours, energy = 0, money = 0) {
    const w = wd();
    w.hour = Math.round((w.hour + hours) * 4) / 4;
    w.energy = clamp(w.energy - energy, 0, 100);
    career.money -= money;
  }
  const costText = (hours, energy, money) => [hours ? `${hours} h` : '', energy ? `${energy} energy` : '', money ? `${money} cash` : ''].filter(Boolean).join(' · ');
  function sleep(kind) {
    const w = wd();
    let missed = null;
    if (isMatchDay()) {
      missed = L.missMatch(career);
      const events = L.advanceWeek(career);
      w.played = true;
      if (events.includes('season')) { w.day = 7; }
    }
    const intl = intlToday();
    if (intl) { career.intl.done[intl.key] = true; career.rep = Math.max(0, career.rep - 3); L.message(career, 'Missed international duty', 'You did not report to the national team camp.'); }
    w.day = w.day % 7 + 1; w.hour = 8; w.energy = kind === 'bench' ? 60 : 100; w.daily = {};
    if (w.day === 1) w.played = false;
    dialog = null;
    save();
    if (career.week > 10) { go('season'); return; }
    toast(missed ? `You slept through the match (${missed.for}–${missed.against}). ${dayName()} morning.` : `${dayName()} morning · energy ${w.energy}`);
  }

  // ---------- Screens ----------
  function go(name, data = {}) {
    scr = { name, ...data };
    toastMsg = null;
    changedAt = performance.now();
    focusId = data.focus || null;
    hoverId = null;
    if (name !== 'world') { joy = null; moveTarget = null; }
    const spoken = { title: 'Title screen', create: 'Create your player', world: career && world ? `${world.city.name}. ${dayName()} ${clock(wd().hour)}.` : '', phone: 'Phone', mentors: 'Mentors', mentor: 'Mentor', trees: 'Skill trees', player: 'Player', league: 'League table', inbox: 'Inbox', season: 'Season review', result: 'Training result', match: 'Match day', map: 'City map', calendar: 'Calendar', airport: 'Airport', shop: 'Shop', museum: 'Football Museum', help: 'How to play' }[name];
    if (spoken) ui.announce(spoken);
    syncStats();
  }

  function drawTitle() {
    A.turf(ctx, 0, 0, W, H, 40);
    ctx.strokeStyle = '#f4f2e855'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(320, 430, 150, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeRect(150, -10, 340, 70);
    const still = OG.reducedMotion.matches;
    const x = still ? 470 : ((now * 110) % 820) - 90;
    A.runner(ctx, x, 344, 3, { skin: 3, hair: 2, hairColor: 0, boots: 2 }, ['#2f6b5e', '#f4f2e8'], { headband: true }, still ? 1 : Math.floor(now * 9) % 4, 1);
    A.ball(ctx, x + 26, 340, 6);
    text('FOOTBALL', 320, 92, { size: 22, weight: 800, color: C.chalk, align: 'center' });
    ctx.save(); ctx.translate(4, 4);
    text('STRIKER', 320, 156, { size: 72, weight: 900, color: '#23352d', align: 'center' }); ctx.restore();
    text('STRIKER', 320, 156, { size: 72, weight: 900, color: C.gold, align: 'center' });
    text('Build a player. Explore the world. Learn from legends.', 320, 182, { size: 14, color: C.chalk, align: 'center' });
    if (scr.confirm) {
      panel(170, 200, 300, 120, { fill: '#f8f7f2f5' });
      wrap('Start a new career? Your current career will be replaced.', 190, 228, 260, 18, { size: 14, weight: 700 });
      button('cancel', 190, 268, 120, 38, 'Keep career', { onPress: () => { scr.confirm = false; focusId = 'continue'; } });
      button('replace', 330, 268, 120, 38, 'Replace', { primary: true, onPress: startCreate });
      return;
    }
    const saved = career;
    if (saved) {
      button('continue', 220, 202, 200, 50, 'Continue career', { primary: true, sub: `${saved.name} · ${saved.playPos} · ${L.ovr(saved)} OVR`, onPress: continueCareer });
      button('new', 220, 260, 200, 38, 'New career', { onPress: () => { scr.confirm = true; focusId = 'cancel'; } });
    } else button('new', 220, 214, 200, 50, 'New career', { primary: true, sub: 'Create your player', onPress: startCreate });
  }
  function continueCareer() {
    if (career.week > 10) { go('season'); return; }
    enterCity(wd().city, 'saved');
    go('world');
  }

  // Character creation
  function startCreate() {
    go('create', { step: 1, draft: { name: randomName(), country: 'ENG', position: 'ST', look: { skin: 2, hair: 1, hairColor: 0, boots: 0, number: 9, foot: 'Right', height: 'Average', celebration: L.CELEBRATIONS[0] } } });
    nameInput.value = scr.draft.name;
  }
  function draftCareer() { return L.newCareer({ ...scr.draft, name: scr.draft.name || 'Player' }); }
  function drawCreate() {
    menuBg();
    const step = scr.step, dr = scr.draft;
    const titles = ['Who are you?', 'Choose your position', 'Your look', 'Ready for kick-off'];
    header(`Create your player · ${titles[step - 1]}`, () => step > 1 ? (scr.step--, focusId = null) : go('title'), `Step ${step} of 4`);
    const next = (label = 'Next', disabled = false, sub) => button('next', 510, 310, 118, 42, label, { primary: true, disabled, sub, onPress: () => { if (step < 4) { scr.step++; focusId = 'next'; } else beginCareer(); } });
    if (step === 1) {
      text('Name', 24, 62, { size: 12, weight: 700, color: C.muted });
      button('random-name', 334, 70, 96, 34, 'Random', { size: 12, onPress: () => { dr.name = randomName(); nameInput.value = dr.name; } });
      text('Country', 24, 124, { size: 12, weight: 700, color: C.muted });
      text('Your home city, and which clubs scout you first.', 90, 124, { size: 11, color: C.muted });
      L.COUNTRIES.forEach((c, i) => {
        const x = 24 + (i % 6) * 100, y = 132 + Math.floor(i / 6) * 54;
        button('country-' + c.id, x, y, 94, 48, '', { selected: dr.country === c.id, onPress: () => { dr.country = c.id; } });
        A.flag(ctx, c.id, x + 33, y + 7, 28, 18);
        text(SHORT_NAME[c.id] || c.name, x + 47, y + 40, { size: 11, weight: 700, align: 'center', max: 86 });
      });
      const c = L.COUNTRY[dr.country];
      const scouts = [c.league ? `${c.name} (home)` : null, ...c.links.map(id => L.COUNTRY[id]?.name || id)].filter(Boolean);
      text(`${c.heritage.name}: ${c.heritage.desc} · You grow up in ${L.CITY[L.HOME_CITY[c.id]].name}.`, 24, 314, { size: 12, weight: 700, max: 476 });
      text(`Scouted most by: ${scouts.join(', ')}`, 24, 334, { size: 12, color: C.muted, max: 476 });
      next('Next', !dr.name.trim(), !dr.name.trim() ? 'Enter a name' : '');
    } else if (step === 2) {
      A.turf(ctx, 24, 50, 190, 300, 30);
      ctx.strokeStyle = '#f4f2e8aa'; ctx.lineWidth = 2;
      ctx.strokeRect(30, 56, 178, 288); ctx.beginPath(); ctx.moveTo(30, 200); ctx.lineTo(208, 200); ctx.stroke();
      ctx.beginPath(); ctx.arc(119, 200, 22, 0, Math.PI * 2); ctx.stroke(); ctx.strokeRect(74, 56, 90, 34); ctx.strokeRect(74, 310, 90, 34);
      for (const id of L.POSITION_ORDER) {
        const p = L.POSITIONS[id];
        button('pos-' + id, 24 + p.x * 190 - 24, 50 + p.y * 300 - 14, 48, 28, id, { size: 12, selected: dr.position === id, onPress: () => { dr.position = id; } });
      }
      const p = L.POSITIONS[dr.position], preview = draftCareer();
      panel(228, 50, 400, 252);
      text(p.name, 244, 76, { size: 19, weight: 800 });
      text(p.line, 244, 96, { size: 12, color: C.muted });
      L.MAINS.forEach((main, i) => {
        const value = L.mainStat(preview.stats, main), y = 116 + i * 20;
        text(L.MAIN_LABEL[main], 244, y + 9, { size: 11, weight: 700 });
        bar(310, y, 150, 10, (value - 20) / 79);
        text(value, 470, y + 9, { size: 11, weight: 700 });
      });
      text(`${L.ovr(preview)} OVR`, 612, 76, { size: 18, weight: 800, align: 'right', color: C.accent });
      text(`Skill moves · ${p.slots} slots`, 500, 126, { size: 11, weight: 700 });
      p.moves.forEach((id, i) => text(`${'★'.repeat(L.MOVES[id].stars)} ${L.MOVES[id].name}`, 500, 144 + i * 15, { size: 10.5, color: C.muted, max: 124 }));
      wrap(`All-round paths: ${p.learn.join(', ')}. Learning a position opens its skill moves.`, 244, 236, 240, 16, { size: 11.5, color: C.muted });
      wrap(`Match moments: ${[...new Set(p.moments)].map(m => ({ attack: 'take-ons', shot: 'finishing', longshot: 'long shots', pass: 'through balls', cross: 'crosses', tackle: 'tackles', strength: 'duels' })[m]).join(', ')}.`, 244, 274, 370, 16, { size: 11.5, color: C.muted });
      button('prev', 228, 310, 100, 42, 'Back', { onPress: () => { scr.step--; } });
      next();
    } else if (step === 3) {
      const look = dr.look;
      A.turf(ctx, 24, 50, 190, 250, 30);
      A.portrait(ctx, 55, 54, 8, look, ['#2f6b5e', '#f4f2e8'], {});
      A.runner(ctx, 90, 294, 4, look, ['#2f6b5e', '#f4f2e8'], {}, OG.reducedMotion.matches ? 1 : Math.floor(now * 6) % 4, look.foot === 'Left' ? -1 : 1);
      ctx.save(); ctx.translate(170, 290); ctx.scale(2, 2); A.walker(ctx, 0, 0, look, ['#2f6b5e', '#f4f2e8'], {}, ['down', 'right', 'up', 'left'][Math.floor(now * 1.2) % 4], Math.floor(now * 6) % 4); ctx.restore();
      const row = (label, y) => text(label, 232, y + 19, { size: 12, weight: 700, color: C.muted });
      const rowY = i => 48 + i * 32;
      row('Skin', rowY(0));
      A.SKIN.forEach((color, i) => { button('skin-' + i, 330 + i * 48, rowY(0), 42, 28, '', { selected: look.skin === i, onPress: () => { look.skin = i; } }); ctx.fillStyle = color; ctx.fillRect(338 + i * 48, rowY(0) + 6, 26, 16); });
      row('Hair', rowY(1));
      button('hair-prev', 330, rowY(1), 40, 28, '◀', { onPress: () => { look.hair = (look.hair + 6) % 7; } });
      text(A.HAIR_NAMES[look.hair], 430, rowY(1) + 19, { size: 14, weight: 700, align: 'center' });
      button('hair-next', 490, rowY(1), 40, 28, '▶', { onPress: () => { look.hair = (look.hair + 1) % 7; } });
      row('Hair colour', rowY(2));
      A.HAIR.forEach((color, i) => { button('hc-' + i, 330 + i * 48, rowY(2), 42, 28, '', { selected: look.hairColor === i, onPress: () => { look.hairColor = i; } }); ctx.fillStyle = color; ctx.fillRect(338 + i * 48, rowY(2) + 6, 26, 16); });
      row('Boots', rowY(3));
      A.BOOTS.slice(0, 5).forEach((color, i) => { button('boots-' + i, 330 + i * 48, rowY(3), 42, 28, '', { selected: look.boots === i, onPress: () => { look.boots = i; } }); ctx.fillStyle = color; ctx.fillRect(338 + i * 48, rowY(3) + 6, 26, 16); ctx.strokeStyle = C.line; ctx.strokeRect(338.5 + i * 48, rowY(3) + 6.5, 25, 15); });
      row('Height', rowY(4));
      Object.entries(L.HEIGHTS).forEach(([name, h], i) => button('height-' + name, 330 + i * 96, rowY(4), 90, 28, `${name} · ${h.cm}`, { size: 11, selected: look.height === name, onPress: () => { look.height = name; } }));
      row('Strong foot', rowY(5));
      ['Left', 'Right'].forEach((foot, i) => button('foot-' + foot, 330 + i * 96, rowY(5), 90, 28, foot, { size: 12, selected: look.foot === foot, onPress: () => { look.foot = foot; } }));
      row('Shirt number', rowY(6));
      button('num-prev', 330, rowY(6), 40, 28, '◀', { onPress: () => { look.number = look.number <= 1 ? 99 : look.number - 1; } });
      text(look.number, 430, rowY(6) + 20, { size: 16, weight: 800, align: 'center' });
      button('num-next', 490, rowY(6), 40, 28, '▶', { onPress: () => { look.number = look.number >= 99 ? 1 : look.number + 1; } });
      row('Celebration', rowY(7));
      const ci = L.CELEBRATIONS.indexOf(look.celebration);
      button('celeb-prev', 330, rowY(7), 40, 28, '◀', { onPress: () => { look.celebration = L.CELEBRATIONS[(ci + L.CELEBRATIONS.length - 1) % L.CELEBRATIONS.length]; } });
      text(look.celebration, 430, rowY(7) + 19, { size: 13, weight: 700, align: 'center', max: 110 });
      button('celeb-next', 490, rowY(7), 40, 28, '▶', { onPress: () => { look.celebration = L.CELEBRATIONS[(ci + 1) % L.CELEBRATIONS.length]; } });
      text(look.height === 'Short' ? 'Short: quicker and nimbler, weaker in duels.' : look.height === 'Tall' ? 'Tall: stronger in duels, a little slower.' : 'Average height: balanced.', 540, rowY(4) + 12, { size: 9.5, color: C.muted, max: 96 });
      button('prev', 228, 310, 100, 42, 'Back', { onPress: () => { scr.step--; } });
      next();
    } else {
      const preview = draftCareer(), c = L.COUNTRY[dr.country], p = L.POSITIONS[dr.position];
      A.turf(ctx, 24, 50, 250, 252, 30);
      A.portrait(ctx, 40, 62, 6, dr.look, ['#2f6b5e', '#f4f2e8'], {});
      A.flag(ctx, c.id, 160, 66, 42, 28);
      text(L.ovr(preview), 238, 120, { size: 34, weight: 900, color: C.gold, align: 'center' });
      text(dr.position, 238, 140, { size: 13, weight: 800, color: C.chalk, align: 'center' });
      text(dr.name, 40, 196, { size: 19, weight: 800, color: C.chalk, max: 220 });
      text(`${p.name} · ${c.name}`, 40, 214, { size: 12, color: C.chalk, max: 220 });
      text(`#${dr.look.number} · ${dr.look.foot} foot · ${L.HEIGHTS[dr.look.height].cm} cm · Age 17`, 40, 232, { size: 12, color: C.chalk, max: 226 });
      text(`Celebration: ${dr.look.celebration}`, 40, 248, { size: 11, color: '#f4f2e8cc', max: 226 });
      ['PAC', 'SHO', 'DRI', 'PAS', 'DEF'].forEach((label, i) => {
        const x = 40 + i * 44;
        text(label, x, 270, { size: 10, weight: 700, color: '#f4f2e8bb' });
        text(L.mainStat(preview.stats, L.MAINS[i]), x, 292, { size: 18, weight: 900, color: C.chalk });
      });
      panel(290, 50, 338, 252);
      text('Your story starts here', 306, 76, { size: 16, weight: 800 });
      let y = wrap(`You live in ${L.CITY[L.HOME_CITY[c.id]].name} and play for ${preview.league.teams[0].name} in the ${c.name} Youth League.`, 306, 100, 306, 18, { size: 13 });
      const scouts = [c.league ? L.LEAGUES[c.league].name : null, ...c.links.map(id => L.LEAGUES[id].name)].filter(Boolean);
      y = wrap(`Scouts who watch ${c.name} most: ${scouts.join(', ')}.`, 306, y + 6, 306, 18, { size: 13, color: C.muted });
      y = wrap('Walk the city, find mentors and fly to meet legends abroad. Only their lessons raise your stats. Be at your stadium by 15:00 every Saturday.', 306, y + 6, 306, 18, { size: 13, color: C.muted });
      button('prev', 290, 310, 100, 42, 'Back', { onPress: () => { scr.step--; } });
      next('Start career');
    }
  }
  function beginCareer() {
    const dr = scr.draft;
    career = L.newCareer({ ...dr, name: dr.name.trim().slice(0, 18) || 'Player' });
    enterCity(wd().home, 'home');
    save();
    go('world');
    dialog = { title: `Welcome to ${world.city.name}`, text: `You live here and play for ${myTeam().name}. Walk with the arrow keys or drag on the left of the screen. Press Space or tap A to talk and enter places. Your phone has the map, skills and calendar.`, options: [{ label: "Let's go", primary: true, onPress: () => { dialog = null; } }] };
    focusId = 'dialog-0';
  }

  // ---------- Mentors ----------
  const mentorSorted = () => L.MENTORS.slice().sort((a, b) => L.mentorUnlockLevel(career, a) - L.mentorUnlockLevel(career, b));
  function drawMentors() {
    menuBg();
    header('Mentors', () => go('phone', { focus: 'app-mentors' }), 'Meet each mentor in their city');
    const list = mentorSorted();
    const pages = Math.ceil(list.length / 8);
    const page = clamp(scr.page || 0, 0, pages - 1);
    list.slice(page * 8, page * 8 + 8).forEach((m, i) => {
      const x = 12 + (i % 4) * 155, y = 50 + Math.floor(i / 4) * 136, w = 149, h = 130;
      const need = L.mentorUnlockLevel(career, m), locked = career.level < need, here = world && world.city.id === m.at;
      button('mentor-' + m.id, x, y, w, h, '', { selected: here, onPress: () => go('mentor', { id: m.id, back: page, view: true }) });
      ctx.save(); rr(x + 6, y + 6, 54, 60, 6); ctx.clip(); A.turf(ctx, x + 6, y + 6, 54, 60, 12); A.portrait(ctx, x + 9, y + 9, 3, m.look, m.kit, {}); ctx.restore();
      A.flag(ctx, m.country, x + 68, y + 10, 24, 16);
      text(m.kind, x + 68, y + 42, { size: 10, weight: 700, color: m.kind === 'Legend' ? C.orange : C.accent });
      text(here ? 'In this city' : L.CITY[m.at].name, x + 68, y + 56, { size: 10, weight: here ? 800 : 400, color: here ? C.accent : C.muted, max: 76 });
      text(m.name, x + 8, y + 84, { size: 13, weight: 800, max: w - 16 });
      text(`“${m.nick}”`, x + 8, y + 99, { size: 11, weight: 700, color: '#8a6416', max: w - 16 });
      text(m.stats.map(s => L.LABEL[s]).join(' · '), x + 8, y + 113, { size: 10, color: C.muted, max: w - 16 });
      const medals = career.medals[m.id] || [];
      for (let k = 0; k < 5; k++) medal(x + 13 + k * 12, y + 122, 4, medals[k] || 0);
      if (locked) {
        ctx.fillStyle = '#f8f7f2c8'; rr(x + 1, y + 1, w - 2, h - 2, 9); ctx.fill();
        panel(x + 18, y + 52, w - 36, 26, { fill: C.ink, stroke: 'transparent', radius: 13 });
        text(`Unlocks at level ${need}`, x + w / 2, y + 69, { size: 11.5, weight: 800, align: 'center', color: C.paper });
      }
    });
    if (pages > 1) {
      button('page-prev', 12, 326, 80, 28, '◀ Prev', { size: 12, disabled: page === 0, onPress: () => { scr.page = page - 1; } });
      text(`Page ${page + 1} of ${pages}`, 320, 345, { size: 12, color: C.muted, align: 'center' });
      button('page-next', 548, 326, 80, 28, 'Next ▶', { size: 12, disabled: page === pages - 1, onPress: () => { scr.page = page + 1; } });
    }
  }
  function mentorSpotLabel(m) {
    const npc = npcs.find(n => n.type === 'mentor' && n.id === m.id);
    return npc ? npc.place : PLACE[(PREF[m.drill] || [])[0]] || 'city';
  }
  function drawMentor() {
    menuBg();
    const m = L.MENTOR[scr.id];
    const here = !scr.view && world && world.city.id === m.at;
    header(`${m.name} · ${m.nick}`, () => scr.view ? go('mentors', { page: scr.back || 0, focus: 'mentor-' + m.id }) : go('world'), here ? `${dayName()} ${clock(wd().hour)} · ${wd().energy} energy` : `Lives in ${L.CITY[m.at].name}`);
    ctx.save(); rr(12, 50, 236, 300, 10); ctx.clip(); A.turf(ctx, 12, 50, 236, 300, 24); ctx.restore();
    A.portrait(ctx, 82, 58, 6, m.look, m.kit, {});
    text(m.name, 24, 186, { size: 16, weight: 800, color: C.chalk, max: 210 });
    text(`“${m.nick}”`, 24, 204, { size: 13, weight: 700, color: C.gold });
    A.flag(ctx, m.country, 24, 212, 24, 16);
    text(`${m.kind} · ${L.CITY[m.at].name}`, 54, 225, { size: 11, color: C.chalk, max: 180 });
    panel(22, 238, 216, 104, { fill: '#f8f7f2f2' });
    const locked = career.level < L.mentorUnlockLevel(career, m);
    const said = locked ? `Come back when you reach level ${L.mentorUnlockLevel(career, m)}. Then we will talk.` : here ? m.intro : `Find me at the ${PLACE[(PREF[m.drill] || [])[0]] || 'park'} in ${L.CITY[m.at].name}. Fly there from any airport.`;
    wrap(said, 34, 260, 194, 17, { size: 12.5 });
    text(`Teaches ${m.stats.map(s => L.LABEL[s]).join(' and ')}`, 34, 332, { size: 10.5, weight: 700, color: C.accent, max: 194 });
    const [hours, energy] = COST.lesson;
    for (let tier = 1; tier <= 5; tier++) {
      const state = L.lessonState(career, m, tier), y = 50 + (tier - 1) * 54;
      const [p0, s0] = L.lessonGain(tier, state.medal || 0), [p3, s3] = L.lessonGain(tier, 3);
      const reason = here ? blockReason(hours, energy) : `Meet in ${L.CITY[m.at].name}`;
      let sub;
      if (!state.open) sub = `Locked · ${state.reason}`;
      else if (reason) sub = reason;
      else if (state.medal === 3) sub = `Gold earned · replay for practice · ${costText(hours, energy)}`;
      else sub = `Gold: +${p3 - p0} ${L.LABEL[m.stats[0]]}, +${s3 - s0} ${L.LABEL[m.stats[1]]} · ${costText(hours, energy)}`;
      button('lesson-' + tier, 260, y, 368, 48, `Lesson ${tier} · ${L.LESSON_NAME[tier - 1]}`, { align: 'left', sub, disabled: !state.open || !!reason, onPress: () => openLesson(m, tier) });
      for (let k = 1; k <= 3; k++) medal(560 + k * 18, y + 24, 6, (state.medal || 0) >= k ? k : 0);
    }
    text(here ? 'A better medal gives bigger stat gains. Replays only add a little XP.' : 'Lessons happen in person. Book a flight at the airport.', 260, 336, { size: 11, color: C.muted, max: 368 });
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
    const lines = (scr.context ? countLines(scr.context, 360, 13, 700) : 0) + d.how.reduce((n, line) => n + countLines(line, 360, 13), 0);
    const height = 132 + lines * 18 + d.how.length * 2, top = Math.round((H - height) / 2);
    panel(120, top, 400, height);
    text(d.title, 140, top + 32, { size: 21, weight: 800 });
    let y = top + 54;
    if (scr.context) { y = wrap(scr.context, 140, y, 360, 18, { size: 13, weight: 700, color: C.orange }); y += 4; }
    for (const line of d.how) y = wrap(line, 140, y, 360, 18, { size: 13 }) + 2;
    text(d.controls, 140, y + 6, { size: 12, color: C.muted, max: 360 });
    const by = top + height - 54;
    const charge = scr.lesson ? COST.lesson : scr.side ? COST[scr.side.kind] : null;
    if (scr.lesson) button('drill-back', 140, by, 110, 40, 'Back', { onPress: () => go('mentor', { id: scr.lesson.mentor, focus: 'lesson-' + scr.lesson.tier }) });
    else if (scr.side && !scr.started) button('drill-back', 140, by, 110, 40, 'Not now', { onPress: () => go('world') });
    button('start', 390, by, 110, 40, scr.lesson ? 'Start' : 'Play', { primary: true, sub: charge && !scr.started ? costText(charge[0], charge[1]) : '', onPress: () => {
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
    else momentStep(d.result);
  }
  function drawResult() {
    menuBg();
    const { result, outcome, before, lesson } = scr;
    const m = L.MENTOR[lesson.mentor];
    header(`${m.nick} · Lesson ${lesson.tier}`, null, `${dayName()} ${clock(wd().hour)} · ${wd().energy} energy`);
    panel(110, 52, 420, 296);
    const level = result.medal;
    medal(170, 112, 32, level);
    text(['Keep at it', 'Bronze medal', 'Silver medal', 'Gold medal'][level], 216, 104, { size: 22, weight: 800 });
    text(result.summary, 216, 124, { size: 13, color: C.muted, max: 300 });
    text(result.detail || '', 216, 142, { size: 11, color: C.muted, max: 300 });
    let y = 172;
    const gains = Object.entries(outcome.gains);
    if (gains.length) gains.forEach(([sub, amount]) => {
      text(`${L.LABEL[sub]}`, 130, y + 9, { size: 12, weight: 700 });
      bar(250, y, 200, 10, (career.stats[sub] - 20) / 79, C.gold);
      bar(250, y, 200, 10, (before[sub] - 20) / 79, C.accent, 'transparent');
      text(`${career.stats[sub]} (+${amount})`, 460, y + 9, { size: 12, weight: 800, color: C.good });
      y += 22;
    });
    else { text(level ? 'You matched your best medal. No new stat gains this time.' : 'No medal, no stat gains. Try again when you have the energy.', 130, y + 9, { size: 12, color: C.muted, max: 380 }); y += 22; }
    text(`+${outcome.xp} XP · Level ${career.level}`, 130, y + 16, { size: 12, weight: 700, color: C.accent });
    outcome.levels.forEach((lv, i) => text(`Level up! Level ${lv.level} · +${lv.points} skill point${lv.points > 1 ? 's' : ''}`, 130, y + 36 + i * 16, { size: 12, weight: 800, color: C.orange }));
    const reason = blockReason(...COST.lesson);
    button('again', 130, 300, 160, 38, 'Train again', { sub: reason || costText(...COST.lesson), disabled: !!reason || !L.lessonState(career, m, lesson.tier).open, onPress: () => openLesson(m, lesson.tier) });
    button('done', 350, 300, 160, 38, 'Done', { primary: true, onPress: () => go('mentor', { id: m.id, focus: 'lesson-' + lesson.tier }) });
  }

  // Skill trees
  const TREE_TABS = [['moves', 'Skill moves'], ['perks', 'Perks & gear'], ['allround', 'All-Round'], ['country', 'Country'], ['club', 'Club']];
  function nodeButton(node, x, y, w, h) {
    const done = !!career.unlocked[node.id], reason = L.lockReason(career, node);
    const sub = done ? '✓ Unlocked' : reason ? reason.replace('Unlock the previous skill first', 'Needs previous').replace(/^Needs (\d) skill points?$/, '$1 SP needed') : `${node.cost} SP · ready`;
    button('node-' + node.id, x, y, w, h, node.name, { size: 12, sub, selected: scr.sel === node.id, subColor: done ? C.good : reason ? C.muted : C.accent, onPress: () => { scr.sel = node.id; } });
    if (done) { ctx.fillStyle = C.accent; ctx.fillRect(x + 1, y + 6, 3, h - 12); }
  }
  function link(a, b) {
    ctx.strokeStyle = '#b9bcb0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo((a[0] + b[0]) / 2, a[1]); ctx.lineTo((a[0] + b[0]) / 2, b[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }
  function graph(nodes) {
    const pos = node => [40 + node.col * 200, 96 + node.row * 82];
    for (const node of nodes) for (const id of node.req.nodes || []) {
      const from = nodes.find(n => n.id === id);
      if (from) { const [ax, ay] = pos(from), [bx, by] = pos(node); link([ax + 170, ay + 23], [bx, by + 23]); }
    }
    nodes.forEach(node => { const [x, y] = pos(node); nodeButton(node, x, y, 170, 46); });
  }
  function drawTrees() {
    menuBg();
    header('Skill trees', () => go('phone', { focus: 'app-skills' }), `${career.sp} skill point${career.sp === 1 ? '' : 's'}`);
    tabs(TREE_TABS, scr.tab, id => { scr.tab = id; scr.sel = null; });
    let nodes = [];
    if (scr.tab === 'moves') {
      nodes = L.positionNodes(career).filter(n => n.tab === 'moves');
      for (let star = 1; star <= 5; star++) {
        const x = 12 + (star - 1) * 124;
        text('★'.repeat(star), x + 59, 96, { size: 13, color: '#a87b1c', align: 'center', weight: 800 });
        text(`Level ${L.MOVE_LEVEL[star]}+ · ${L.MOVE_COST[star]} SP`, x + 59, 108, { size: 9.5, color: C.muted, align: 'center' });
        nodes.filter(n => n.stars === star).forEach((n, k) => nodeButton(n, x, 114 + k * 42, 118, 38));
      }
      text(`${career.position} moves${career.learned.length ? ' + ' + career.learned.join(', ') : ''}. Other positions' moves stay locked until you learn them in All-Round.`, 12, 280, { size: 10.5, color: C.muted, max: 616 });
    } else if (scr.tab === 'perks') {
      nodes = L.positionNodes(career).filter(n => n.tab === 'perks');
      text(`${L.POSITIONS[career.position].name} perks`, 40, 90, { size: 12, weight: 800, color: C.muted });
      text('Gear', 40, 172, { size: 12, weight: 800, color: C.muted });
      graph(nodes.map(n => ({ ...n, row: n.row ? 1.08 : .08 })));
    } else if (scr.tab === 'allround') {
      nodes = L.positionNodes(career).filter(n => n.tab === 'allround');
      A.turf(ctx, 12, 84, 130, 196, 24);
      ctx.strokeStyle = '#f4f2e8aa'; ctx.lineWidth = 2; ctx.strokeRect(16, 88, 122, 188);
      const spot = id => [12 + L.POSITIONS[id].x * 130, 84 + L.POSITIONS[id].y * 196];
      const [px, py] = spot(career.position);
      for (const n of nodes) { const [x, y] = spot(n.pos); ctx.strokeStyle = career.learned.includes(n.pos) ? C.gold : '#f4f2e8aa'; ctx.setLineDash(career.learned.includes(n.pos) ? [] : [4, 4]); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]); }
      for (const n of nodes) { const [x, y] = spot(n.pos); ctx.fillStyle = career.learned.includes(n.pos) ? C.gold : '#f4f2e8'; ctx.fillRect(x - 13, y - 9, 26, 18); text(n.pos, x, y + 4, { size: 10, weight: 800, align: 'center' }); }
      ctx.fillStyle = C.orange; ctx.fillRect(px - 15, py - 10, 30, 20); text(career.position, px, py + 4, { size: 10, weight: 800, align: 'center', color: C.chalk });
      nodes.forEach((n, i) => nodeButton(n, 154, 86 + i * 50, 230, 44));
      panel(396, 84, 232, 196, { fill: career.learned.length ? C.tint : C.card });
      text(career.learned.length ? 'All-Round Player' : 'Specialist', 410, 108, { size: 15, weight: 800, color: career.learned.length ? C.accent : C.ink });
      wrap('Each position has its own skill moves. Learn a second position to unlock its moves, gain a move slot, and switch to it in Player · Positions.', 410, 128, 206, 16, { size: 11.5, color: C.muted });
      text(`Playable: ${L.playablePositions(career).join(', ')}`, 410, 268, { size: 11.5, weight: 700, max: 206 });
    } else if (scr.tab === 'country') {
      nodes = L.countryNodes(career);
      A.flag(ctx, career.country, 586, 86, 36, 24);
      graph(nodes);
    } else {
      nodes = L.clubNodes(career);
      if (!nodes.length) {
        panel(40, 96, 560, 120);
        text('No club tree yet', 60, 126, { size: 16, weight: 800 });
        wrap('Sign a professional contract to open a club tree. Every club plays a style (Possession, High Press, Counter-Attack, Fortress, Flair, Direct) with its own skills. Points spent here come back if you transfer.', 60, 150, 520, 18, { size: 12.5, color: C.muted });
      } else {
        const club = L.CLUBS[career.club];
        text(`${club.name} · ${L.STYLES[club.style].name} style · ${career.apps} apps here`, 40, 90, { size: 12, weight: 800, color: C.muted });
        graph(nodes.map(n => ({ ...n, row: n.row + .08 })));
      }
    }
    if (!scr.sel && nodes.length) scr.sel = nodes[0].id;
    const node = nodes.find(n => n.id === scr.sel);
    panel(12, 290, 616, 62);
    if (node) {
      const done = !!career.unlocked[node.id], reason = L.lockReason(career, node);
      text(node.name, 24, 310, { size: 14, weight: 800, max: 450 });
      text(node.desc, 24, 328, { size: 11.5, color: C.muted, max: 470 });
      text(done ? 'Unlocked' : reason || `Costs ${node.cost} skill point${node.cost > 1 ? 's' : ''}`, 24, 345, { size: 11, weight: 700, color: done ? C.good : reason ? C.bad : C.accent, max: 470 });
      button('unlock', 504, 300, 114, 42, done ? 'Unlocked' : 'Unlock', { primary: !done && !reason, disabled: done || !!reason, sub: done ? '' : `${node.cost} SP`, onPress: () => {
        if (L.unlock(career, node.id)) { OGAudio.play('success'); save(); ui.announce(`${node.name} unlocked`); }
      } });
    }
  }

  // Player
  const PLAYER_TABS = [['stats', 'Stats'], ['moves', 'Skill moves'], ['locker', 'Locker'], ['positions', 'Positions']];
  function drawPlayer() {
    menuBg();
    header(`${career.name}`, () => scr.back === 'world' ? go('world') : go('phone', { focus: 'app-player' }), `${L.ovr(career)} OVR · ${career.playPos} · ${L.repTitle(career.rep)}`);
    tabs(PLAYER_TABS, scr.tab, id => { scr.tab = id; });
    if (scr.tab === 'stats') {
      L.MAINS.forEach((main, i) => {
        const x = 12 + i * 124, value = L.mainStat(career.stats, main);
        panel(x, 84, 118, 156);
        text(L.MAIN_LABEL[main].toUpperCase(), x + 10, 104, { size: 11, weight: 800, color: C.muted });
        text(value, x + 108, 108, { size: 26, weight: 900, align: 'right', color: C.accent });
        bar(x + 10, 116, 98, 5, (value - 20) / 79);
        L.SUBS[main].forEach((sub, k) => {
          const y = 140 + k * 32;
          text(L.LABEL[sub], x + 10, y, { size: 10.5, weight: 700, max: 76 });
          text(career.stats[sub], x + 108, y, { size: 12, weight: 800, align: 'right' });
          bar(x + 10, y + 6, 98, 4, (career.stats[sub] - 20) / 79, C.gold);
        });
      });
      panel(12, 248, 616, 104);
      text('Overall by position', 24, 268, { size: 12, weight: 800, color: C.muted });
      L.POSITION_ORDER.forEach((pos, i) => {
        const x = 24 + i * 67, playable = L.playablePositions(career).includes(pos);
        rr(x, 276, 60, 30, 7); ctx.fillStyle = pos === career.playPos ? C.accent : playable ? C.tint : '#efefe8'; ctx.fill();
        text(`${pos} ${L.overall(career.stats, pos)}`, x + 30, 296, { size: 11.5, weight: 800, align: 'center', color: pos === career.playPos ? C.chalk : playable ? C.ink : C.muted });
      });
      const t = career.totals;
      text(`Career: ${t.apps} apps · ${t.goals} goals · ${t.assists} assists · ${t.tackles} stops · ${t.motm} star ratings · ${career.intl.caps} caps · ${career.trophies.length} trophies`, 24, 330, { size: 11.5, max: 592 });
      text(`Form ${career.form} · ${L.HEIGHTS[career.look.height || 'Average'].cm} cm · ${career.money.toLocaleString('en-US')} cash · Stats only grow through mentor lessons.`, 24, 346, { size: 10.5, color: C.muted, max: 592 });
    } else if (scr.tab === 'moves') {
      const slots = L.moveSlots(career), known = L.knownMoves(career);
      text(`Equipped ${career.equipped.length} of ${slots} slots`, 12, 100, { size: 14, weight: 800 });
      for (let i = 0; i < slots; i++) { rr(220 + i * 22, 88, 16, 16, 4); ctx.fillStyle = i < career.equipped.length ? C.accent : '#e6e7dc'; ctx.fill(); }
      known.forEach((id, i) => {
        const move = L.MOVES[id], on = career.equipped.includes(id);
        button('equip-' + id, 12 + (i % 4) * 156, 112 + Math.floor(i / 4) * 46, 150, 40, move.name, { size: 12, selected: on, sub: `${'★'.repeat(move.stars)} · ${move.combo.map(d => L.ARROW[d]).join('')}${on ? ' · equipped' : ''}`, onPress: () => {
          if (!L.toggleEquip(career, id)) toast(`All ${slots} slots are full. Unequip a move first.`); else save();
        } });
      });
      if (!known.length) text('No skill moves unlocked yet.', 12, 130, { size: 13, color: C.muted });
      panel(12, 292, 616, 60);
      wrap(`Equipped moves appear in match take-ons. A ${career.position} can learn ${L.POSITIONS[career.position].moves.length} moves. Moves from other positions are restricted until you become an All-Round player by learning that position in Skill trees.`, 24, 312, 592, 16, { size: 11.5, color: C.muted });
    } else if (scr.tab === 'locker') {
      ctx.save(); rr(12, 84, 200, 268, 10); ctx.clip(); A.turf(ctx, 12, 84, 200, 268, 24); ctx.restore();
      const acc = equippedAcc();
      A.portrait(ctx, 64, 94, 6, career.look, clubKit(), acc, nation());
      A.runner(ctx, 112, 340, 4, career.look, clubKit(), acc, OG.reducedMotion.matches ? 1 : Math.floor(now * 6) % 4, career.look.foot === 'Left' ? -1 : 1, nation());
      const owned = L.ownedAccessories(career);
      const GROUP_NAMES = { ST: 'striker', W: 'winger', CAM: 'attacking mid', CM: 'midfield', CDM: 'holding mid', CB: 'centre-back', FB: 'full-back' };
      const where = key => {
        if (L.positionNodes(career).find(n => n.acc === key)) return 'Unlock in Perks & gear';
        if (L.countryNodes(career).find(n => n.acc === key)) return 'Unlock in Country tree';
        if (key === 'captainArmband') return 'Unlock in Club tree';
        const groups = Object.entries(L.GROUP_TREE).filter(([, tree]) => tree.gear.includes(key)).map(([id]) => GROUP_NAMES[id]);
        return `Gear for ${groups.join(' and ')} players`;
      };
      Object.entries(L.ACCESSORIES).forEach(([key, name], i) => {
        const has = owned.has(key), on = has && career.acc[key];
        button('acc-' + key, 224 + (i % 2) * 204, 84 + Math.floor(i / 2) * 45, 198, 40, name, { size: 12, selected: on, disabled: !has, sub: has ? (on ? 'Wearing · tap to remove' : 'Tap to wear') : where(key), onPress: () => { career.acc[key] = !career.acc[key]; save(); } });
      });
    } else {
      text('Choose the position you play in matches', 12, 100, { size: 14, weight: 800 });
      L.playablePositions(career).forEach((pos, i) => {
        button('play-' + pos, 12 + i * 150, 112, 144, 54, `${pos} · ${L.overall(career.stats, pos)} OVR`, { selected: career.playPos === pos, sub: i ? 'Learned position' : 'Natural position', onPress: () => { career.playPos = pos; save(); } });
      });
      panel(12, 180, 616, 172, { fill: career.learned.length ? C.tint : C.card });
      text(career.learned.length ? 'All-Round Player' : 'Specialist', 28, 206, { size: 16, weight: 800, color: career.learned.length ? C.accent : C.ink });
      wrap(career.learned.length
        ? `You can play ${L.playablePositions(career).join(', ')}. You may equip skill moves from every position you know, and each learned position adds a move slot. Your position decides which match moments you get.`
        : `Right now you can only play ${career.position} and use its skill moves. Learn ${L.POSITIONS[career.position].learn.join(', ')} in Skill trees · All-Round (from level 6) to become an All-Round player.`, 28, 228, 580, 18, { size: 12.5, color: C.muted });
    }
  }

  // League
  function drawLeague() {
    menuBg();
    header(career.league.name, () => scr.back === 'world' ? go('world') : go('phone', { focus: 'app-league' }), `Season ${career.season}`);
    panel(12, 50, 404, 300);
    const cols = [['P', 266], ['W', 292], ['D', 316], ['L', 340], ['GD', 368], ['Pts', 400]];
    text('#', 24, 72, { size: 11, weight: 800, color: C.muted });
    text('Team', 72, 72, { size: 11, weight: 800, color: C.muted });
    cols.forEach(([label, x]) => text(label, x, 72, { size: 11, weight: 800, color: C.muted, align: 'right' }));
    L.standings(career.league).forEach((row, i) => {
      const y = 82 + i * 42, mine = row.team.id === career.club;
      if (mine) { rr(18, y, 392, 38, 7); ctx.fillStyle = C.tint; ctx.fill(); }
      text(i + 1, 24, y + 24, { size: 13, weight: 800 });
      A.badge(ctx, 40, y + 7, 20, row.team.colors);
      text(row.team.name, 72, y + 18, { size: 12.5, weight: mine ? 800 : 700, max: 170 });
      text(`${row.team.rating} rated`, 72, y + 32, { size: 10, color: C.muted });
      [row.p, row.w, row.d, row.l, row.gf - row.ga, row.pts].forEach((value, k) => text(k === 4 && value > 0 ? '+' + value : value, cols[k][1], y + 24, { size: 12.5, weight: k === 5 ? 800 : 400, align: 'right' }));
    });
    panel(424, 50, 204, 300);
    text('Your fixtures', 436, 70, { size: 12, weight: 800, color: C.muted });
    const index = career.league.teams.findIndex(t => t.id === career.club);
    career.league.fixtures.forEach((round, i) => {
      const pair = round.find(([h, a]) => h === index || a === index), home = pair[0] === index;
      const opp = career.league.teams[home ? pair[1] : pair[0]];
      const res = career.league.results.find(r => r.week === i + 1 && (r.home === career.club || r.away === career.club));
      const y = 92 + i * 25.5;
      text(`W${i + 1}`, 436, y, { size: 11, color: C.muted });
      text(`${home ? 'H' : 'A'} ${opp.name}`, 466, y, { size: 11.5, weight: i + 1 === career.week ? 800 : 400, max: 110 });
      if (res) {
        const mine = home ? res.hg : res.ag, theirs = home ? res.ag : res.hg;
        text(`${mine}–${theirs}`, 616, y, { size: 11.5, weight: 800, align: 'right', color: mine > theirs ? C.good : mine < theirs ? C.bad : C.muted });
      } else if (i + 1 === career.week) text('next', 616, y, { size: 10.5, weight: 700, align: 'right', color: C.orange });
    });
  }


  // Inbox and transfers
  function offerCard(offer, i, x, y, w, onSign) {
    const club = L.CLUBS[offer.club], league = L.LEAGUES[club.league];
    panel(x, y, w, 62);
    A.badge(ctx, x + 10, y + 10, 30, club.colors, club.short);
    text(club.name, x + 50, y + 24, { size: 13, weight: 800, max: w - 160 });
    text(`${league.name} · ${'★'.repeat(club.tier)}`, x + 50, y + 40, { size: 10.5, color: C.muted, max: w - 160 });
    text(`${offer.role} · ${L.clubRating(club)} rated · ${L.CITY[L.LEAGUE_CITY[club.league]].name} · ${offer.link === 'home' ? 'home league' : offer.link === 'scouted' ? 'scouted you' : 'abroad'}`, x + 50, y + 55, { size: 10, color: offer.link === 'abroad' ? C.orange : C.accent, max: w - 160 });
    button('sign-' + i, x + w - 100, y + 12, 88, 38, 'Sign', { primary: true, onPress: onSign });
  }
  function drawInbox() {
    menuBg();
    header('Inbox', () => go('phone', { focus: 'app-inbox' }), career.offers.length ? `${career.offers.length} transfer offer${career.offers.length > 1 ? 's' : ''}` : '');
    let y = 50;
    if (career.offers.length) {
      text('Transfer offers · window closes after week 7', 12, y + 14, { size: 12, weight: 800, color: C.orange });
      career.offers.forEach((offer, i) => offerCard(offer, i, 12 + (i % 2) * 312, y + 22 + Math.floor(i / 2) * 68, 304, () => {
        const club = L.CLUBS[offer.club];
        L.joinClub(career, offer.club);
        enterCity(wd().home, 'home');
        save(); go('world'); toast(`Signed for ${club.name}! Welcome to ${world.city.name}.`);
      }));
      y += 26 + Math.ceil(career.offers.length / 2) * 68;
    }
    const per = Math.max(1, Math.floor((338 - y) / 46));
    const pages = Math.max(1, Math.ceil(career.inbox.length / per));
    const page = clamp(scr.page || 0, 0, pages - 1);
    career.inbox.slice(page * per, page * per + per).forEach((msg, i) => {
      const my = y + 4 + i * 46;
      panel(12, my, 616, 42);
      text(msg.title, 24, my + 18, { size: 12.5, weight: 800, max: 480 });
      text(msg.when, 616, my + 18, { size: 10, color: C.muted, align: 'right' });
      text(msg.body, 24, my + 34, { size: 11, color: C.muted, max: 590 });
    });
    if (pages > 1) {
      button('page-prev', 12, 330, 70, 26, '◀', { size: 12, disabled: page === 0, onPress: () => { scr.page = page - 1; } });
      button('page-next', 558, 330, 70, 26, '▶', { size: 12, disabled: page === pages - 1, onPress: () => { scr.page = page + 1; } });
    }
  }
  function drawSeason() {
    menuBg();
    if (!career.pendingSeason) { career.pendingSeason = L.endSeason(career); save(); }
    const sum = career.pendingSeason;
    header(`Season ${career.season} review`, null, `Age ${career.age}`);
    panel(12, 50, 250, 300, { fill: sum.champion ? '#f5ecd3' : C.card });
    text(sum.champion ? 'Champions!' : `Finished ${ord(sum.place)}`, 28, 84, { size: 24, weight: 900, color: sum.champion ? '#8a6416' : C.ink });
    text(sum.clubName, 28, 104, { size: 13, weight: 700, max: 220 });
    text(career.league.name, 28, 120, { size: 11, color: C.muted, max: 220 });
    [['Apps', sum.apps], ['Goals', sum.goals], ['Assists', sum.assists], ['Stops', sum.tackles], ['Avg rating', sum.avg || '–']].forEach(([label, value], i) => {
      text(label, 28, 152 + i * 24, { size: 12.5, color: C.muted }); text(value, 246, 152 + i * 24, { size: 14, weight: 800, align: 'right' });
    });
    text(`Overall ${L.ovr(career)} · Level ${career.level} · ${L.repTitle(career.rep)}`, 28, 290, { size: 11.5, weight: 700, max: 220 });
    text(`Trophies: ${career.trophies.length} · Cash: ${career.money.toLocaleString('en-US')}`, 28, 308, { size: 11.5, color: C.muted, max: 220 });
    text(career.youth ? 'Pick your first professional club →' : 'Sign for a new club or stay →', 28, 334, { size: 12, weight: 800, color: C.accent, max: 220 });
    text('Summer transfer window', 276, 66, { size: 13, weight: 800 });
    const finish = clubId => {
      if (clubId) L.joinClub(career, clubId);
      delete career.pendingSeason;
      L.startSeason(career);
      enterCity(wd().home, 'home');
      save();
      go('world');
      toast(`Season ${career.season} · ${world.city.name}`);
    };
    career.offers.slice(0, 4).forEach((offer, i) => offerCard(offer, i, 276, 76 + i * 66, 352, () => finish(offer.club)));
    if (!career.youth || !career.offers.length) button('stay', 276, 76 + Math.min(4, career.offers.length) * 66, 352, 34, career.youth ? 'Stay in the academy' : `Stay at ${myTeam().name}`, { onPress: () => finish(null) });
  }

  // ---------- Open world ----------
  const PREF = { sprint: ['beach', 'track'], endurance: ['beach', 'track'], finishing: ['trainpitch', 'park'], power: ['trainpitch', 'park'], long: ['trainpitch', 'park'], combo: ['park', 'beach'], slalom: ['park', 'beach'], pass: ['trainpitch', 'park'], cross: ['trainpitch', 'park'], tackle: ['gym', 'trainpitch'], strength: ['gym', 'trainpitch'], quiz: ['museum', 'cafe'] };
  const CHAT = ['Lovely day for a kickabout.', 'The park pitch is free if you fancy a game.', 'Have you been to the Football Museum? Your trophies could end up there one day.', 'Traffic is terrible today.', 'My cousin plays in an academy too!', 'The café does a great smoothie before training.', 'They say a legend trains people here sometimes.', 'Mind the cars at the crossings!'];
  const CHAT_FAMOUS = name => [`Wait… you're ${name}! Can I get a selfie?`, `Big game this Saturday, ${name}. Score one for me!`, 'My kids have your shirt!', 'I saw your highlights last week. Unreal.'];
  function stadiumFor(cityId) {
    if (cityId === wd().home) { const t = myTeam(); return { name: t.name, colors: t.colors }; }
    const leagueId = Object.keys(L.LEAGUE_CITY).find(k => L.LEAGUE_CITY[k] === cityId);
    if (leagueId) { const top = L.LEAGUES[leagueId].clubs[0]; return { name: top.name, colors: top.colors }; }
    const c = L.CITY[cityId];
    return { name: `${c.name} FC`, colors: L.COUNTRY[c.country].kit };
  }
  function enterCity(cityId, at) {
    const w = wd();
    w.city = cityId;
    world = WD.generate(L.CITY[cityId], { home: cityId === w.home, stadium: stadiumFor(cityId) });
    const spot = at === 'saved' && w.x != null ? { x: w.x, y: w.y - 8 } : at === 'airport' ? world.spawn.airport : at === 'hotel' ? world.spawn.hotel : world.spawn.home;
    pl = { x: spot.x, y: spot.y + 8, dir: at === 'saved' ? w.dir || 'down' : 'down', dist: 0, moving: false, carry: false };
    if (!WD.canStand(world, pl.x, pl.y)) { const s = world.spawn.home; pl.x = s.x; pl.y = s.y + 8; }
    dialog = null;
    setupNpcs();
    snapCamera();
  }
  function setupNpcs() {
    npcs = [];
    const mentor = L.MENTORS.find(m => m.at === world.city.id);
    if (mentor) {
      let spot = null;
      for (const kind of PREF[mentor.drill]) { spot = world.spots.find(s => s.kind === kind); if (spot) break; }
      spot ||= world.spawn.home;
      const door = ['gym', 'museum', 'cafe'].includes(spot.kind);
      npcs.push({ type: 'mentor', id: mentor.id, x: spot.x + (door ? 28 : 0), y: spot.y + (door ? 2 : 0), dir: 'down', look: { ...mentor.look, boots: 0 }, kit: mentor.kit, place: PLACE[spot.kind] || 'park' });
    }
    const pp = world.parkPitch, boots = world.spots.find(s => s.kind === 'boots');
    const rng = L.seeded(world.city.id.length * 97 + career.week);
    npcs.push({ type: 'kidquest', x: pp.x - 30, y: pp.y + pp.h - 6, dir: 'right', look: WD.randomLook(rng), kit: ['#e07b39', '#252921'], pants: '#3f5a7a' });
    npcs.push({ type: 'shopquest', x: boots.x + 30, y: boots.y + 2, dir: 'left', look: WD.randomLook(rng), kit: ['#f4f2e8', '#3f5a7a'], pants: '#252921' });
    for (const n of npcs) if (!WD.canStand(world, n.x, n.y)) { n.x -= 16; }
  }
  function questState() {
    const w = wd(), key = `${world.city.id}:${career.season}:${career.week}`;
    if (!w.quests[key]) {
      const targets = ['stadium', 'training', 'museum', 'gym', 'airport', 'cafe'].filter(kind => world.spots.some(s => s.kind === kind));
      w.quests = { [key]: { ball: 'new', ballPos: WD.randomGrassSpot(world), delivery: 'new', target: pick(targets) } };
    }
    return w.quests[key];
  }
  function snapCamera() {
    cam.x = clamp(Math.round(pl.x - W / 2), 0, WD.PW - W);
    cam.y = clamp(Math.round(pl.y - 10 - H / 2), 0, WD.PH - H);
  }
  const kitNow = () => clubKit();
  function openLessonFor(id) {
    const m = L.MENTOR[id];
    for (let tier = 1; tier <= 5; tier++) { const s = L.lessonState(career, m, tier); if (s.open && s.medal < 3) return tier; }
    return 0;
  }
  function updatePlayer(dt) {
    if (dialog) { pl.moving = false; return; }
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
    if (len) {
      vx /= len; vy /= len;
      const step = (run ? 138 : 82) * dt;
      let moved = false;
      if (WD.canStand(world, pl.x + vx * step, pl.y)) { pl.x += vx * step; moved = true; }
      if (WD.canStand(world, pl.x, pl.y + vy * step)) { pl.y += vy * step; moved = true; }
      if (!moved) moveTarget = null;
      pl.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up');
      if (moved) pl.dist += step;
      pl.moving = moved;
    } else pl.moving = false;
    const q = questState();
    if (q.ball === 'search' && Math.hypot(q.ballPos.x - pl.x, q.ballPos.y - pl.y) < 16) { q.ball = 'found'; OGAudio.play('success'); toast('Found the ball! Take it back to the kid in the park.'); save(); }
    for (const n of npcs) if (Math.hypot(n.x - pl.x, n.y - pl.y) < 70) { const dx = pl.x - n.x, dy = pl.y - n.y; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); }
    snapCamera();
  }
  // Everything the player can talk to or enter from where they stand.
  function interactables() {
    const list = [];
    for (const s of world.spots) if (s.kind && s.r) list.push({ x: s.x, y: s.y, r: s.r, kind: s.kind, spot: s });
    for (const n of npcs) list.push({ x: n.x, y: n.y, r: 22, kind: n.type, npc: n });
    world.fans.forEach(f => list.push({ x: f.x, y: f.y, r: 18, kind: 'fan', fan: f }));
    const captain = world.kids[0];
    list.push({ x: captain.x, y: captain.y, r: 22, kind: 'pickup' });
    for (const wk of world.walkers) list.push({ x: wk.x, y: wk.y, r: 16, kind: 'chat', walker: wk });
    return list;
  }
  function nearest() {
    if (!pl) return null;
    let best = null, bd = Infinity;
    // Doors and named people win over passers-by who happen to walk past.
    for (const t of interactables()) { const raw = Math.hypot(t.x - pl.x, t.y - pl.y), d = raw + (t.kind === 'chat' ? 30 : 0); if (raw < t.r && d < bd) { bd = d; best = t; } }
    return best;
  }
  function promptLabel(t) {
    const q = questState();
    if (t.spot && q.delivery === 'carrying' && t.kind === q.target) return 'Deliver the boots';
    return { mentor: `Talk to ${t.npc ? L.MENTOR[t.npc.id]?.name : ''}`, home: 'Go home', hotel: 'Hotel', stadium: 'Stadium', training: 'Training ground', cafe: 'Café', boots: 'Boot Room', barber: 'Barber', museum: 'Football Museum', airport: 'Airport · flights', gym: 'Gym', kidquest: 'Talk to the kid', shopquest: 'Talk to the shop owner', fan: 'Sign an autograph', pickup: 'Join the street game', chat: 'Chat' }[t.kind] || 'Look';
  }
  function openDialog(d) { dialog = d; focusId = 'dialog-0'; changedAt = performance.now(); ui.announce(`${d.title}. ${d.text}`); }
  const closeDialog = () => { dialog = null; };
  const leave = (label = 'Leave') => ({ label, onPress: closeDialog });
  function reward(money, rep, xp) {
    career.money += money; career.rep = Math.min(1000, career.rep + rep);
    const levels = L.addXP(career, xp);
    save();
    return `+${money} cash · +${rep} reputation · +${xp} XP${levels.length ? ` · Level ${career.level}!` : ''}`;
  }
  function interact(t) {
    if (!t) return;
    const w = wd(), q = questState(), atHome = world.city.id === w.home, first = career.name.split(' ')[0];
    if (t.spot && q.delivery === 'carrying' && t.kind === q.target) {
      q.delivery = 'done';
      OGAudio.play('success');
      openDialog({ title: 'Delivery complete', text: `The kit man signs for the boots. "Cheers, ${first}!" ${reward(120, 2, 15)}`, options: [leave('Nice')] });
      return;
    }
    switch (t.kind) {
      case 'mentor': go('mentor', { id: t.npc.id, focus: 'lesson-' + (openLessonFor(t.npc.id) || 1) }); return;
      case 'home': openDialog({ title: 'Home', text: isMatchDay() ? 'It is match day! If you sleep now you will miss the game.' : `${dayName()} ${clock(w.hour)}. Sleep to restore your energy. Tomorrow is ${dayName(w.day % 7 + 1)}.`, options: [
        { label: 'Sleep', sub: isMatchDay() ? 'Miss the match' : 'Until 08:00', primary: !isMatchDay(), onPress: () => sleep('home') },
        { label: 'Locker', sub: 'Kit and accessories', onPress: () => { dialog = null; go('player', { tab: 'locker', back: 'world' }); } }, leave()] }); return;
      case 'hotel': {
        const broke = career.money < HOTEL;
        openDialog({ title: 'Hotel', text: atHome ? 'A comfortable room, though your own bed is free.' : `A room for the night costs ${HOTEL}. ${isMatchDay() ? 'Careful: it is match day.' : ''}`, options: [
          { label: 'Book a room', sub: broke ? `Needs ${HOTEL} cash` : `${HOTEL} cash · full energy`, primary: !broke, disabled: broke, onPress: () => { career.money -= HOTEL; sleep('hotel'); } },
          ...(broke ? [{ label: 'Lobby sofa', sub: 'Free · 60 energy', onPress: () => sleep('bench') }] : []), leave()] }); return;
      }
      case 'stadium': {
        const fx = L.fixture(career);
        if (atHome && isMatchDay() && fx) openDialog({ title: 'Match day!', text: `${fx.home.name} vs ${fx.away.name}, kick-off 15:00. The squad is in the dressing room.`, options: [{ label: 'Play the match', primary: true, onPress: () => { dialog = null; startMatch(fx); } }, leave('Not yet')] });
        else if (atHome) openDialog({ title: stadiumFor(world.city.id).name, text: fx ? `Next match: Saturday 15:00, ${fx.isHome ? 'at home to' : 'away at'} ${fx.them.name}. Report here on match day.` : 'The season is over.', options: [{ label: 'League table', onPress: () => { dialog = null; go('league', { back: 'world' }); } }, leave()] });
        else openDialog({ title: stadiumFor(world.city.id).name, text: `A famous ground. Your own club plays in ${homeName()}.`, options: [leave()] });
        return;
      }
      case 'training': {
        let textLine, options = [leave()];
        if (!atHome) textLine = `${stadiumFor(world.city.id).name} train here. Your club trains in ${homeName()}.`;
        else if (w.day > 5) textLine = 'No squad training at the weekend.';
        else if (w.daily.training) textLine = 'You already trained with the squad today. The manager noticed.';
        else {
          const reason = blockReason(...COST.training);
          textLine = `Squad training. Impress the manager to raise your form (now ${career.form}). Better form helps you start matches.`;
          options = [{ label: 'Train with the squad', sub: reason || costText(...COST.training), primary: !reason, disabled: !!reason, onPress: () => startSide('training') }, leave()];
        }
        openDialog({ title: 'Training ground', text: textLine, options }); return;
      }
      case 'gym': {
        const reason = w.daily.gym ? 'Done today' : blockReason(...COST.gym);
        openDialog({ title: 'Gym', text: 'Weights, bikes and a recovery pool. A session keeps you sharp: +4 form.', options: [{ label: 'Work out', sub: reason || costText(...COST.gym), primary: !reason, disabled: !!reason, onPress: () => { spend(...COST.gym); w.daily.gym = true; career.form = clamp(career.form + 4, 0, 100); const lv = L.addXP(career, 10); save(); dialog = null; toast(`Good session. Form ${career.form} · +10 XP${lv.length ? ` · Level ${career.level}!` : ''}`); } }, leave()] }); return;
      }
      case 'cafe': case 'boots': case 'barber': go('shop', { kind: t.kind, draft: { hair: career.look.hair, hairColor: career.look.hairColor } }); return;
      case 'museum': go('museum'); return;
      case 'airport': go('airport', { sel: w.city === w.home ? null : w.home }); return;
      case 'fan': {
        const key = 'fan' + t.fan.id;
        if (w.daily[key]) { openDialog({ title: 'Fan', text: 'Thanks again! See you Saturday!', options: [leave('Bye')] }); return; }
        w.daily[key] = true; career.rep = Math.min(1000, career.rep + 1); save();
        openDialog({ title: 'Fan', text: career.rep >= 150 ? `"${first}! Sign my shirt, please!" You sign it. +1 reputation` : `"Are you in the academy? I'll remember your name!" You sign a scrap of paper. +1 reputation`, options: [leave('Bye')] }); return;
      }
      case 'pickup': {
        if (w.daily.pickup) { openDialog({ title: 'Street football', text: '"Good game earlier! Come back tomorrow."', options: [leave('Bye')] }); return; }
        const reason = blockReason(...COST.pickup);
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
        if (q.delivery === 'new') openDialog({ title: 'Boot Room owner', portrait, text: `"Could you take these boots to the ${PLACE[q.target]}? The kit man ordered them. I will pay 120."`, options: [{ label: 'Take the boots', primary: true, onPress: () => { q.delivery = 'carrying'; save(); dialog = null; toast(`Deliver the boots to the ${PLACE[q.target]}`); } }, leave('Not now')] });
        else if (q.delivery === 'carrying') openDialog({ title: 'Boot Room owner', portrait, text: `"The ${PLACE[q.target]} is waiting for them!"`, options: [leave('On my way')] });
        else openDialog({ title: 'Boot Room owner', portrait, text: '"Thanks for the help this week. Come in and look at the new boots!"', options: [leave('Bye')] });
        return;
      }
      case 'chat': {
        const famous = career.rep >= 150;
        const line = pick(famous ? CHAT_FAMOUS(first) : CHAT);
        openDialog({ title: 'Passer-by', portrait: { look: t.walker.look, kit: t.walker.kit }, text: line, options: [leave('Bye')] }); return;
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
    if (s.seq[s.step] === 'takeon' && result.success) {
      s.step++;
      go('drill', { side: s, started: true, drill: sideDrill(s.kind, 'shot', result.bonus), context: 'Through on goal. Finish it!', focus: 'start' });
      return;
    }
    const ok = !!result.success;
    let title, body;
    if (s.kind === 'training') {
      w.daily.training = true;
      career.form = clamp(career.form + (ok ? 8 : 3), 0, 100);
      const lv = L.addXP(career, ok ? 25 : 10);
      title = ok ? 'The manager is impressed' : 'Solid session';
      body = `Form ${career.form} · +${ok ? 25 : 10} XP${lv.length ? ` · Level ${career.level}!` : ''}. Good form helps you start on Saturday.`;
    } else {
      w.daily.pickup = true;
      career.rep = Math.min(1000, career.rep + (ok ? 2 : 0));
      const lv = L.addXP(career, ok ? 20 : 8);
      title = ok ? 'Golazo in the park!' : 'The kids win this time';
      body = `${ok ? 'The kids cheer. +2 reputation · ' : ''}+${ok ? 20 : 8} XP${lv.length ? ` · Level ${career.level}!` : ''}`;
    }
    save();
    go('world');
    openDialog({ title, text: body, options: [leave('Back to the city')] });
  }
  function objective() {
    const w = wd(), atHome = world.city.id === w.home;
    const gate = world.spots.find(s => s.kind === 'stadium'), airport = world.spawn.airport;
    if (career.week > 10) return { text: 'Season over: open your phone' };
    if (isMatchDay()) return atHome ? { text: 'Match day! Be at the stadium by 15:00', target: gate } : { text: `Match day! Fly home to ${homeName()} before 15:00`, target: airport };
    if (intlToday()) return { text: 'International duty today: go to the airport', target: airport };
    if (w.hour >= LATE - .5 || w.energy < 15) return { text: atHome ? 'Tired: go home and sleep' : 'Tired: sleep at the hotel', target: atHome ? world.spawn.home : world.spawn.hotel };
    if (!atHome && w.day >= 5) return { text: `Fly home to ${homeName()} before Saturday`, target: airport };
    const q = questState();
    if (q.delivery === 'carrying') return { text: `Deliver the boots to the ${PLACE[q.target]}`, target: world.spots.find(s => s.kind === q.target) };
    if (q.ball === 'found') return { text: 'Return the ball to the kid in the park', target: npcs.find(n => n.type === 'kidquest') };
    if (q.ball === 'search') return { text: 'Find the lost ball (see your map)', target: q.ballPos };
    const mentor = npcs.find(n => n.type === 'mentor');
    if (mentor && openLessonFor(mentor.id) && wd().energy >= COST.lesson[1]) return { text: `Train with ${L.MENTOR[mentor.id].nick} at the ${mentor.place}`, target: mentor };
    if (career.sp > 0) return { text: `${career.sp} skill point${career.sp > 1 ? 's' : ''} to spend: open your phone` };
    if (atHome && w.day <= 5 && !w.daily.training) return { text: 'Train with the squad at the training ground', target: world.spots.find(s => s.kind === 'training') };
    return { text: 'Explore, or fly to meet more mentors', target: airport };
  }
  function marker(x, y, color, label) {
    panel(x - 7, y - 8, 14, 14, { fill: color, stroke: 'transparent', radius: 7 });
    text(label, x, y + 3, { size: 10, weight: 900, color: C.ink, align: 'center' });
  }
  function worldExtras() {
    const list = [{ x: pl.x, y: pl.y, draw: (sx, sy) => {
      A.walker(ctx, sx, sy, career.look, kitNow(), equippedAcc(), pl.dir, pl.moving ? Math.floor(pl.dist / 7) % 4 : 0, nation());
      const q = questState();
      if (q.delivery === 'carrying') { ctx.fillStyle = '#b98a56'; ctx.fillRect(Math.round(sx) - 5, Math.round(sy) - 31, 10, 7); ctx.fillStyle = '#7a5434'; ctx.fillRect(Math.round(sx) - 5, Math.round(sy) - 28, 10, 1); }
      if (q.ball === 'found') A.ball(ctx, sx + 7, sy - 3, 3);
    } }];
    const q = questState();
    for (const n of npcs) list.push({ x: n.x, y: n.y, draw: (sx, sy) => {
      A.walker(ctx, sx, sy, n.look, n.kit, {}, n.dir, 0, undefined, n.pants);
      if (n.type === 'mentor') { const locked = career.level < L.mentorUnlockLevel(career, L.MENTOR[n.id]); marker(sx, sy - 32, locked ? '#b9bcb0' : openLessonFor(n.id) ? C.gold : '#9fd0a8', locked ? '…' : '!'); }
      if (n.type === 'kidquest' && (q.ball === 'new' || q.ball === 'found')) marker(sx, sy - 32, '#8fc1e3', '?');
      if (n.type === 'shopquest' && q.delivery === 'new') marker(sx, sy - 32, '#8fc1e3', '?');
    } });
    if (q.ball === 'search') list.push({ x: q.ballPos.x, y: q.ballPos.y, draw: (sx, sy) => A.ball(ctx, sx, sy - 3, 4) });
    return list;
  }
  function drawMinimap(x, y, w, h, big) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    panel(x - 2, y - 2, w + 4, h + 4, { fill: '#23352de6', stroke: 'transparent', radius: 6 });
    ctx.drawImage(world.mini, x, y, w, h);
    const sx = w / WD.PW, sy = h / WD.PH;
    if (!big) { ctx.strokeStyle = '#f8f7f2aa'; ctx.lineWidth = 1; ctx.strokeRect(x + cam.x * sx + .5, y + cam.y * sy + .5, W * sx, H * sy); }
    const dot = (px, py, color, r = 2.5) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + px * sx, y + py * sy, r, 0, Math.PI * 2); ctx.fill(); };
    const mentor = npcs.find(n => n.type === 'mentor');
    if (mentor) dot(mentor.x, mentor.y, C.gold, big ? 5 : 2.5);
    const q = questState();
    if (q.ball === 'search') dot(q.ballPos.x, q.ballPos.y, '#ffffff', big ? 5 : 2.5);
    const obj = objective();
    if (obj.target) dot(obj.target.x, obj.target.y, '#8fc1e3', big ? 5 : 2.5);
    dot(pl.x, pl.y, C.orange, big ? 5 : 3);
    ctx.restore();
  }
  function phoneIcon(x, y, color = C.chalk) {
    ctx.fillStyle = color; rr(x - 7, y - 11, 14, 22, 3); ctx.fill();
    ctx.fillStyle = '#23352d'; ctx.fillRect(x - 5, y - 8, 10, 14);
    ctx.fillStyle = color; ctx.fillRect(x - 2, y + 8, 4, 1);
  }
  function drawWorld() {
    WD.draw(ctx, world, cam, worldExtras(), wd().hour, text);
    const w = wd();
    // Player card
    panel(8, 8, 216, 54, { fill: '#f8f7f2ee', stroke: 'transparent' });
    ctx.save(); rr(12, 12, 40, 46, 7); ctx.clip(); A.turf(ctx, 12, 12, 40, 46, 10); A.portrait(ctx, 16, 15, 2, career.look, kitNow(), equippedAcc(), nation()); ctx.restore();
    text(career.name, 60, 25, { size: 12.5, weight: 800, max: 92 });
    text(`${L.ovr(career)} ${career.playPos} · Lv ${career.level} · Form ${career.form}`, 60, 39, { size: 10, color: C.muted, max: 156 });
    coin(156, 25, career.money);
    text('Energy', 60, 54, { size: 9.5, weight: 700, color: C.muted });
    bar(96, 48, 120, 7, w.energy / 100, w.energy < 25 ? C.bad : w.energy < 50 ? C.gold : C.good);
    // Clock
    panel(436, 8, 196, 44, { fill: '#23352de6', stroke: 'transparent' });
    text(`${dayName()} ${clock(w.hour)}`, 448, 30, { size: 17, weight: 800, color: C.chalk });
    text(`Week ${Math.min(career.week, 10)} · ${world.city.name}`, 448, 45, { size: 10, color: '#f4f2e8cc', max: 142 });
    A.flag(ctx, world.city.country, 600, 16, 24, 16);
    drawMinimap(532, 60, 98, 67);
    button('phone', 478, 60, 46, 44, '', { dark: true, radius: 10, onPress: openPhone });
    phoneIcon(501, 78); text('Phone', 501, 100, { size: 8.5, weight: 700, color: C.chalk, align: 'center' });
    // Objective
    const obj = objective();
    ctx.font = font(11, 700);
    const ow = Math.min(420, ctx.measureText(obj.text).width + 38);
    panel(8, 68, ow, 22, { fill: '#23352dd9', stroke: 'transparent', radius: 11 });
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(19, 79, 3.5, 0, Math.PI * 2); ctx.fill();
    text(obj.text, 28, 83, { size: 11, weight: 700, color: C.chalk, max: ow - 30 });
    if (obj.target && !dialog) {
      const tx = obj.target.x - cam.x, ty = obj.target.y - 12 - cam.y;
      if (tx < 16 || tx > W - 16 || ty < 100 || ty > H - 16) {
        const cx = W / 2, cy = H / 2 + 20, a = Math.atan2(ty - cy, tx - cx);
        const ex = clamp(cx + Math.cos(a) * 400, 24, W - 24);
        // Keep the arrow clear of the minimap, phone and A button.
        const ey = clamp(cy + Math.sin(a) * 400, ex > 466 ? 142 : 104, ex > 540 ? 266 : H - 24);
        ctx.save(); ctx.translate(ex, ey); ctx.rotate(a);
        ctx.fillStyle = '#23352dcc'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-4, -6); ctx.lineTo(-4, 6); ctx.fill();
        ctx.restore();
      } else if (!OG.reducedMotion.matches) {
        ctx.fillStyle = C.gold; const bob = Math.sin(now * 5) * 2;
        ctx.beginPath(); ctx.moveTo(tx, ty - 26 + bob); ctx.lineTo(tx - 5, ty - 34 + bob); ctx.lineTo(tx + 5, ty - 34 + bob); ctx.fill();
      }
    }
    if (dialog) { drawDialog(); return; }
    const t = nearest();
    const label = t ? promptLabel(t) : '';
    if (label !== promptKey) { promptKey = label; if (label) ui.announce(label + '. Press Space.'); }
    if (t) {
      ctx.font = font(12, 700);
      const pw = ctx.measureText(label).width + 64;
      panel(W / 2 - pw / 2, 300, pw, 28, { fill: '#f8f7f2f2', stroke: 'transparent', radius: 14 });
      panel(W / 2 - pw / 2 + 5, 304, 34, 20, { fill: C.ink, stroke: 'transparent', radius: 10 });
      text(keyboardMode ? 'Space' : 'A', W / 2 - pw / 2 + 22, 318, { size: 10, weight: 800, color: C.paper, align: 'center' });
      text(label, W / 2 - pw / 2 + 46, 319, { size: 12, weight: 700 });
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
      ctx.save(); rr(x + 12, y + 12, 64, 74, 8); ctx.clip(); A.turf(ctx, x + 12, y + 12, 64, 74, 16); A.portrait(ctx, x + 12, y + 14, 4, d.portrait.look, d.portrait.kit, {}); ctx.restore();
      tx = x + 88;
    }
    text(d.title, tx, y + 28, { size: 15, weight: 800, max: w - (tx - x) - 16 });
    wrap(d.text, tx, y + 48, w - (tx - x) - 20, 17, { size: 12.5, maxLines: 3 });
    const n = d.options.length, bw = Math.min(190, (w - 32 - (n - 1) * 8) / n);
    d.options.forEach((o, i) => button('dialog-' + i, x + w - 16 - (n - i) * bw - (n - 1 - i) * 8, y + h - 50, bw, 40, o.label, { primary: o.primary, sub: o.sub, disabled: o.disabled, size: 13, onPress: o.onPress }));
  }
  function openPhone() { if (scr.name === 'world' && !dialog) go('phone', { focus: 'app-player' }); }

  // ---------- Phone and its apps ----------
  const APPS = [
    ['player', 'Player', '#2f6b5e', () => go('player', { tab: 'stats' })],
    ['skills', 'Skill trees', '#b8483a', () => go('trees', { tab: 'moves' })],
    ['map', 'City map', '#2f5f8a', () => go('map')],
    ['calendar', 'Calendar', '#d9a441', () => go('calendar')],
    ['mentors', 'Mentors', '#5b3a6e', () => go('mentors', { page: 0 })],
    ['league', 'League', '#3c7a4a', () => go('league')],
    ['inbox', 'Inbox', '#e07b39', () => go('inbox', { page: 0 })],
    ['help', 'How to play', '#7a7f86', () => go('help')],
    ['quit', 'Save & quit', '#252921', () => { save(); go('title', { focus: 'continue' }); }]
  ];
  function appIcon(id, x, y) {
    ctx.fillStyle = '#f8f7f2'; ctx.strokeStyle = '#f8f7f2'; ctx.lineWidth = 2;
    if (id === 'player') { ctx.beginPath(); ctx.arc(x, y - 4, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x - 8, y + 3, 16, 7); }
    if (id === 'skills') { ctx.beginPath(); ctx.moveTo(x - 7, y + 7); ctx.lineTo(x, y - 6); ctx.lineTo(x + 7, y + 7); ctx.stroke(); for (const [a, b] of [[x, y - 7], [x - 7, y + 7], [x + 7, y + 7]]) { ctx.beginPath(); ctx.arc(a, b, 3, 0, Math.PI * 2); ctx.fill(); } }
    if (id === 'map') { ctx.beginPath(); ctx.arc(x, y - 3, 6, Math.PI, 0); ctx.lineTo(x, y + 9); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#2f5f8a'; ctx.beginPath(); ctx.arc(x, y - 3, 2.5, 0, Math.PI * 2); ctx.fill(); }
    if (id === 'calendar') { ctx.strokeRect(x - 8, y - 7, 16, 15); ctx.fillRect(x - 8, y - 7, 16, 4); ctx.fillRect(x - 4, y + 1, 3, 3); ctx.fillRect(x + 2, y + 1, 3, 3); }
    if (id === 'mentors') { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4 : 9; ctx.lineTo(x + Math.cos(a) * r, y + 1 + Math.sin(a) * r); } ctx.fill(); }
    if (id === 'league') { ctx.fillRect(x - 8, y + 2, 4, 7); ctx.fillRect(x - 2, y - 5, 4, 14); ctx.fillRect(x + 4, y - 1, 4, 10); }
    if (id === 'inbox') { ctx.strokeRect(x - 8, y - 5, 16, 12); ctx.beginPath(); ctx.moveTo(x - 8, y - 5); ctx.lineTo(x, y + 2); ctx.lineTo(x + 8, y - 5); ctx.stroke(); }
    if (id === 'help') text('?', x, y + 7, { size: 18, weight: 900, color: '#f8f7f2', align: 'center' });
    if (id === 'quit') { ctx.beginPath(); ctx.arc(x, y + 1, 7, -Math.PI * .3, Math.PI * 1.3); ctx.stroke(); ctx.fillRect(x - 1, y - 9, 2, 9); }
  }
  function drawPhone() {
    WD.draw(ctx, world, cam, worldExtras(), wd().hour, text);
    ctx.fillStyle = '#16201ccc'; ctx.fillRect(0, 0, W, H);
    rr(196, 10, 248, 340, 24); ctx.fillStyle = '#1d2622'; ctx.fill();
    rr(206, 28, 228, 306, 14); ctx.fillStyle = '#eef1ea'; ctx.fill();
    ctx.fillStyle = '#1d2622'; rr(300, 16, 40, 6, 3); ctx.fill();
    text(`${dayName()} ${clock(wd().hour)}`, 218, 46, { size: 11, weight: 800 });
    text(world.city.name, 422, 46, { size: 10.5, color: C.muted, align: 'right', max: 120 });
    APPS.forEach(([id, label, color, open], i) => {
      const x = 218 + (i % 3) * 70, y = 58 + Math.floor(i / 3) * 84;
      const badge = id === 'inbox' && career.offers.length ? career.offers.length : id === 'skills' && career.sp ? career.sp : 0;
      button('app-' + id, x, y, 64, 78, '', { onPress: open, radius: 12 });
      panel(x + 12, y + 8, 40, 40, { fill: color, stroke: 'transparent', radius: 11 });
      appIcon(id, x + 32, y + 28);
      text(label, x + 32, y + 66, { size: 10, weight: 700, align: 'center', max: 62 });
      if (badge) { panel(x + 44, y + 2, 18, 16, { fill: C.bad, stroke: 'transparent', radius: 8 }); text(badge, x + 53, y + 14, { size: 10, weight: 800, color: '#fff', align: 'center' }); }
    });
    button('phone-close', 262, 306, 116, 24, 'Close', { size: 11, radius: 12, onPress: () => go('world') });
  }
  function drawMap() {
    menuBg();
    header(`${world.city.name} · Map`, () => go('phone', { focus: 'app-map' }), `Taxi ${TAXI} cash · 15 min`);
    drawMinimap(14, 50, 432, 296, true);
    const sx = 432 / WD.PW, sy = 296 / WD.PH;
    const places = [...world.places];
    const mentor = npcs.find(n => n.type === 'mentor');
    if (mentor) places.unshift({ kind: 'mentor', label: `${L.MENTOR[mentor.id].nick} (mentor)`, x: mentor.x, y: mentor.y });
    const q = questState();
    if (q.ball === 'search') places.unshift({ kind: 'ball', label: 'Lost ball', x: q.ballPos.x, y: q.ballPos.y });
    for (const p of places) {
      if (p.kind === 'mentor' || p.kind === 'ball') continue;
      const px = 14 + p.x * sx, py = 50 + p.y * sy;
      panel(px - 3, py - 3, 6, 6, { fill: C.ink, stroke: 'transparent', radius: 3 });
      text(p.label, px + 5, py + 4, { size: 9.5, weight: 800, color: '#f8f7f2', shadow: '#23352d', max: 110 });
    }
    text('You', 14 + pl.x * sx + 7, 50 + pl.y * sy + 4, { size: 9.5, weight: 900, color: C.orange, shadow: '#23352d' });
    text('Taxi to', 456, 62, { size: 12, weight: 800, color: C.muted });
    const step = Math.min(21, 280 / Math.max(1, places.length));
    places.forEach((p, i) => {
      const reason = blockReason(.25, 0, TAXI);
      button('taxi-' + i, 456, 68 + i * step, 172, step - 2, p.label, { size: step < 19 ? 10 : 10.5, align: 'left', pad: 8, disabled: !!reason, radius: 6, onPress: () => taxi(p) });
    });
  }
  function taxi(p) {
    const reason = blockReason(.25, 0, TAXI);
    if (reason) { toast(reason); return; }
    spend(.25, 0, TAXI);
    let x = p.x, y = p.y + 10;
    for (let i = 0; i < 40 && !WD.canStand(world, x, y); i++) { x += (i % 2 ? -1 : 1) * (i + 1) * 4; }
    pl.x = x; pl.y = y; pl.dir = 'down';
    snapCamera(); save(); go('world'); toast(`Taxi to ${p.label}`);
  }
  function drawCalendar() {
    menuBg();
    const w = wd();
    header('Calendar', () => go('phone', { focus: 'app-calendar' }), `Season ${career.season} · Week ${Math.min(career.week, 10)} of 10`);
    const fx = L.fixture(career), intl = L.intlFixture(career);
    for (let d = 1; d <= 7; d++) {
      const x = 12 + (d - 1) * 88, today = d === w.day;
      panel(x, 50, 82, 100, { fill: today ? C.tint : C.card, stroke: today ? C.accent : C.line });
      text(L.DAYS[d - 1], x + 10, 70, { size: 13, weight: 800 });
      if (today) text(clock(w.hour), x + 72, 70, { size: 10.5, weight: 700, color: C.accent, align: 'right' });
      const lines = [];
      if (d === 1) lines.push(['Payday', C.good]);
      if (d <= 5) lines.push(['Training', C.muted]);
      if (d === L.INTL_DAY && intl) lines.push([`Intl vs ${intl.them.short}`, C.orange]);
      if (d === L.MATCH_DAY && fx) lines.push([`Match 15:00`, C.bad], [`${fx.isHome ? 'vs' : 'at'} ${fx.them.short}`, C.ink]);
      if (d === 7) lines.push(['Rest day', C.muted]);
      lines.forEach(([t, color], i) => text(t, x + 10, 90 + i * 15, { size: 10.5, weight: 700, color, max: 66 }));
    }
    text('Season', 12, 172, { size: 12, weight: 800, color: C.muted });
    const index = career.league.teams.findIndex(t => t.id === career.club);
    career.league.fixtures.forEach((round, i) => {
      const x = 12 + i * 62, pair = round.find(([h, a]) => h === index || a === index), home = pair[0] === index;
      const opp = career.league.teams[home ? pair[1] : pair[0]];
      const res = career.league.results.find(r => r.week === i + 1 && (r.home === career.club || r.away === career.club));
      const current = i + 1 === career.week;
      panel(x, 180, 56, 62, { fill: current ? C.tint : C.card, stroke: current ? C.accent : C.line });
      text(`W${i + 1}`, x + 8, 196, { size: 10, weight: 800, color: C.muted });
      text(`${home ? 'H' : 'A'} ${opp.short}`, x + 8, 213, { size: 11, weight: 700 });
      if (res) { const a = home ? res.hg : res.ag, b = home ? res.ag : res.hg; text(`${a}–${b}`, x + 8, 232, { size: 13, weight: 900, color: a > b ? C.good : a < b ? C.bad : C.muted }); }
      else if (current) text('next', x + 8, 232, { size: 11, weight: 800, color: C.orange });
    });
    const pay = L.weeklyIncome(career);
    panel(12, 252, 616, 98);
    text('This week', 26, 274, { size: 13, weight: 800 });
    text(`Wage ${pay.wage.toLocaleString('en-US')}${pay.sponsor ? ` + sponsors ${pay.sponsor}` : ''} every Monday · Win bonus ${Math.round(pay.wage * .25)}`, 26, 294, { size: 11.5, color: C.muted, max: 590 });
    text('Form', 26, 318, { size: 11.5, weight: 700 }); bar(70, 310, 160, 8, career.form / 100, career.form >= 60 ? C.good : C.gold);
    text(`${career.form}`, 238, 318, { size: 11.5, weight: 800 });
    text('Energy', 290, 318, { size: 11.5, weight: 700 }); bar(342, 310, 160, 8, w.energy / 100, C.good); text(`${w.energy}`, 510, 318, { size: 11.5, weight: 800 });
    text(`Be at your stadium in ${homeName()} by 15:00 on Saturday. Sleeping through match day means missing the game.`, 26, 340, { size: 10.5, color: C.muted, max: 590 });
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
  function flightInfo(dest) {
    const w = wd(), f = L.flight(w.city, dest), arrive = w.hour + f.hours;
    const cost = dest === w.home && career.money < f.cost ? 0 : f.cost;
    let reason = '';
    if (dest === w.city) reason = 'You are here';
    else if (career.money < cost) reason = `Needs ${cost} cash`;
    else if (isMatchDay() && (dest !== w.home || arrive > L.KICKOFF - .5)) reason = 'Match day: only flights home that land by 14:30';
    return { ...f, cost, arrive, overnight: arrive > LATE, reason };
  }
  function fly(dest) {
    const info = flightInfo(dest), w = wd();
    if (info.reason) { toast(info.reason); return; }
    career.money -= info.cost;
    if (info.overnight) {
      const intl = intlToday();
      if (intl) { career.intl.done[intl.key] = true; career.rep = Math.max(0, career.rep - 3); }
      w.day = w.day % 7 + 1; w.hour = 9; w.energy = Math.max(w.energy, 70); w.daily = {};
      if (w.day === 1) w.played = false;
    } else spend(info.hours, 10);
    enterCity(dest, 'airport');
    save();
    go('world');
    toast(`Landed in ${world.city.name} · ${dayName()} ${clock(w.hour)}${info.cost === 0 ? ' · the club paid' : ''}`);
  }
  function drawAirport() {
    const w = wd();
    ctx.fillStyle = '#dfe9ec'; ctx.fillRect(0, 0, W, H);
    header('Airport · Departures', () => go('world'), `${dayName()} ${clock(w.hour)} · ${career.money.toLocaleString('en-US')} cash`);
    const mx = 12, my = 48, mw = 400, mh = 228;
    panel(mx, my, mw, mh, { fill: '#8fc1d8', stroke: 'transparent', radius: 8 });
    const proj = (lon, lat) => [mx + (lon + 170) / 340 * mw, my + (75 - lat) / 135 * mh];
    ctx.save(); rr(mx, my, mw, mh, 8); ctx.clip();
    ctx.fillStyle = '#d7dfc0'; ctx.strokeStyle = '#a9b58e'; ctx.lineWidth = 1;
    for (const shape of LAND) { ctx.beginPath(); shape.forEach(([lon, lat], i) => { const [x, y] = proj(lon, lat); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    const here = L.CITY[w.city], [hx, hy] = proj(here.lon, here.lat);
    if (scr.sel && scr.sel !== w.city) {
      const dest = L.CITY[scr.sel], [dx, dy] = proj(dest.lon, dest.lat);
      ctx.strokeStyle = C.orange; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + dx) / 2, Math.min(hy, dy) - 30, dx, dy); ctx.stroke(); ctx.setLineDash([]);
    }
    for (const c of L.CITIES) {
      const [x, y] = proj(c.lon, c.lat), mentor = L.MENTORS.find(m => m.at === c.id);
      ctx.fillStyle = c.id === w.city ? C.orange : c.id === scr.sel ? C.ink : mentor ? C.gold : '#f8f7f2';
      ctx.beginPath(); ctx.arc(x, y, c.id === w.city || c.id === scr.sel ? 4.5 : 3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#23352d'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.restore();
    text('Gold: a mentor lives there · Orange: you are here', mx + 8, my + mh - 8, { size: 9.5, weight: 700, color: '#23352d' });
    L.CITIES.forEach((c, i) => {
      const mentor = L.MENTORS.find(m => m.at === c.id);
      button('city-' + c.id, 420 + (i % 2) * 105, 48 + Math.floor(i / 2) * 23, 101, 21, c.name.replace('Rio de Janeiro', 'Rio'), { size: 10.5, align: 'left', pad: 7, radius: 6, selected: scr.sel === c.id, right: c.id === w.home ? '⌂' : mentor ? '★' : '', rightColor: mentor ? '#a87b1c' : C.accent, onPress: () => { scr.sel = c.id; } });
    });
    panel(12, 282, 400, 70);
    if (scr.sel) {
      const c = L.CITY[scr.sel], info = flightInfo(scr.sel), mentor = L.MENTORS.find(m => m.at === c.id);
      A.flag(ctx, c.country, 24, 294, 30, 20);
      text(c.name, 62, 308, { size: 15, weight: 800, max: 200 });
      text(`${info.hours} h · ${info.km.toLocaleString('en-US')} km · ${info.cost ? info.cost + ' cash' : 'club pays'} · ${info.overnight ? `overnight, lands ${dayName(w.day % 7 + 1)} 09:00` : `lands ${clock(info.arrive)}`}`, 24, 328, { size: 11, color: C.muted, max: 270 });
      text(mentor ? `Mentor: ${mentor.name} “${mentor.nick}”` : c.id === w.home ? 'Your home and your club' : 'No mentor lives here', 24, 344, { size: 11, weight: 700, color: mentor ? '#8a6416' : C.muted, max: 270 });
      button('fly', 300, 292, 102, 50, 'Fly', { primary: !info.reason, disabled: !!info.reason, sub: info.reason || 'Board now', onPress: () => fly(scr.sel) });
    } else text('Choose a destination on the right or on the map.', 26, 322, { size: 12.5, color: C.muted });
    const intl = intlToday();
    if (intl) button('intl', 420, 282, 208, 70, 'National team camp', { primary: true, sub: `${intl.home.name} vs ${intl.them.name} · free`, onPress: () => startMatch(intl) });
    else { panel(420, 282, 208, 70); wrap('Flights cost cash and time. Long flights land the next morning. Mentors only teach in person.', 432, 302, 186, 15, { size: 10.5, color: C.muted }); }
  }

  // ---------- Shops, museum and help ----------
  const FOOD = [['Espresso', 15, 8, 0], ['Sandwich', 30, 18, 0], ['Smoothie', 25, 22, 2], ['Pasta plate', 45, 30, 0]];
  function drawShop() {
    menuBg();
    const kind = scr.kind, w = wd();
    header(PLACE[kind], () => go('world'), `${dayName()} ${clock(w.hour)} · ${career.money.toLocaleString('en-US')} cash`);
    if (kind === 'cafe') {
      text('What can I get you?', 24, 74, { size: 16, weight: 800 });
      FOOD.forEach(([name, energy, price, form], i) => {
        const reason = career.money < price ? `Needs ${price} cash` : w.energy >= 100 ? 'Energy is full' : blockReason(.25);
        button('food-' + i, 24 + (i % 2) * 300, 90 + Math.floor(i / 2) * 70, 290, 60, name, { align: 'left', sub: reason || `+${energy} energy${form ? ` · +${form} form` : ''} · ${price} cash · 15 min`, disabled: !!reason, onPress: () => {
          career.money -= price; w.energy = Math.min(100, w.energy + energy); career.form = clamp(career.form + form, 0, 100); spend(.25); save(); OGAudio.play('eat'); toast(`${name}: energy ${w.energy}`);
        } });
      });
      text(`Energy ${w.energy} / 100`, 24, 250, { size: 13, weight: 700 }); bar(24, 258, 300, 10, w.energy / 100, C.good);
      text('Food tops up energy so you can fit in another lesson. Sleep restores it fully.', 24, 290, { size: 11.5, color: C.muted });
    } else if (kind === 'boots') {
      text('Your boots', 24, 70, { size: 14, weight: 800 });
      A.BOOTS.forEach((color, i) => {
        const owned = career.boots.includes(i), shopItem = BOOT_SHOP.find(b => b[0] === i), on = career.look.boots === i;
        const x = 24 + (i % 5) * 120, y = 82 + Math.floor(i / 5) * 92;
        const price = shopItem ? shopItem[2] : 0;
        button('boot-' + i, x, y, 112, 84, '', { selected: on, disabled: !owned && career.money < price, onPress: () => {
          if (!owned) { career.money -= price; career.boots.push(i); OGAudio.play('success'); }
          career.look.boots = i; save();
        } });
        ctx.fillStyle = color; rr(x + 30, y + 14, 52, 22, 6); ctx.fill(); ctx.fillStyle = '#00000030'; ctx.fillRect(x + 30, y + 30, 52, 6);
        ctx.fillStyle = '#f8f7f2'; for (let s = 0; s < 4; s++) ctx.fillRect(x + 40 + s * 9, y + 20, 5, 2);
        text(shopItem ? shopItem[1] : ['Classic black', 'White', 'Orange', 'Blue', 'Lime'][i], x + 56, y + 56, { size: 11.5, weight: 800, align: 'center', max: 104 });
        text(on ? 'Wearing' : owned ? 'Owned · tap to wear' : `${price} cash`, x + 56, y + 72, { size: 10, color: on ? C.accent : owned ? C.muted : C.orange, align: 'center' });
      });
      text('New colours are cosmetic. Earn cash from wages, win bonuses, sponsors and side jobs.', 24, 286, { size: 11.5, color: C.muted });
    } else {
      const dr = scr.draft;
      ctx.save(); rr(24, 54, 180, 200, 10); ctx.clip(); A.turf(ctx, 24, 54, 180, 200, 20); A.portrait(ctx, 50, 66, 8, { ...career.look, hair: dr.hair, hairColor: dr.hairColor }, clubKit(), equippedAcc(), nation()); ctx.restore();
      text('Style', 224, 80, { size: 13, weight: 800 });
      button('hair-prev', 224, 90, 44, 34, '◀', { onPress: () => { dr.hair = (dr.hair + 6) % 7; } });
      text(A.HAIR_NAMES[dr.hair], 324, 113, { size: 15, weight: 800, align: 'center' });
      button('hair-next', 380, 90, 44, 34, '▶', { onPress: () => { dr.hair = (dr.hair + 1) % 7; } });
      text('Colour', 224, 150, { size: 13, weight: 800 });
      A.HAIR.forEach((color, i) => { button('hc-' + i, 224 + i * 50, 160, 44, 34, '', { selected: dr.hairColor === i, onPress: () => { dr.hairColor = i; } }); ctx.fillStyle = color; ctx.fillRect(233 + i * 50, 168, 26, 18); });
      const changed = dr.hair !== career.look.hair || dr.hairColor !== career.look.hairColor;
      const reason = !changed ? 'Pick a new look' : career.money < 60 ? 'Needs 60 cash' : blockReason(1);
      button('cut', 224, 214, 200, 44, 'Get the cut', { primary: !reason, disabled: !!reason, sub: reason || '60 cash · 1 h', onPress: () => {
        career.money -= 60; career.look.hair = dr.hair; career.look.hairColor = dr.hairColor; spend(1); save(); OGAudio.play('success'); go('world'); toast('Fresh cut!');
      } });
    }
  }
  function drawMuseum() {
    menuBg();
    header('Football Museum', () => go('world'), world.city.name);
    panel(12, 50, 400, 300);
    text('Your career', 26, 74, { size: 14, weight: 800 });
    const cols = [['Season', 26], ['Club', 82], ['Apps', 266], ['G', 300], ['A', 330], ['Avg', 366], ['Pos', 398]];
    cols.forEach(([label, x], i) => text(label, x, 96, { size: 10.5, weight: 800, color: C.muted, align: i > 1 ? 'right' : 'left' }));
    const rows = career.history.slice(-9);
    if (!rows.length) text('Your first season is still being written.', 26, 120, { size: 12, color: C.muted });
    rows.forEach((h, i) => {
      const y = 116 + i * 22;
      text(`S${h.season} · ${h.age}`, 26, y, { size: 11.5, weight: 700 });
      text(h.club, 82, y, { size: 11.5, max: 150 });
      [h.apps, h.goals, h.assists, h.avg || '–', ord(h.place)].forEach((v, k) => text(v, cols[k + 2][1], y, { size: 11.5, align: 'right', weight: k === 4 && h.place === 1 ? 800 : 400, color: k === 4 && h.place === 1 ? '#8a6416' : C.ink }));
    });
    panel(424, 50, 204, 300, { fill: '#f5ecd3' });
    text('Trophy cabinet', 438, 74, { size: 14, weight: 800, color: '#8a6416' });
    if (!career.trophies.length) wrap('Empty for now. Win a league to put your first trophy here.', 438, 96, 176, 16, { size: 11.5, color: C.muted });
    career.trophies.slice(-6).forEach((t, i) => { medal(446, 96 + i * 24, 7, 3); text(t, 460, 100 + i * 24, { size: 11, weight: 700, max: 160 }); });
    const t = career.totals;
    [['Appearances', t.apps], ['Goals', t.goals], ['Assists', t.assists], ['Star ratings', t.motm], ['Caps', career.intl.caps]].forEach(([label, value], i) => { text(label, 438, 256 + i * 18, { size: 11.5, color: C.muted }); text(value, 614, 256 + i * 18, { size: 12, weight: 800, align: 'right' }); });
  }
  function drawHelp() {
    menuBg();
    header('How to play', () => go('phone', { focus: 'app-help' }));
    const blocks = [
      ['Move', 'Arrow keys or WASD; hold Shift to run. On touch, drag on the left of the screen. You can also click or tap a spot to walk there.'],
      ['Talk and enter', 'Walk up to people and doors, then press Space, E or the A button.'],
      ['Your week', 'Lessons, squad training and street games cost time and energy. Sleep at home (or a hotel) to start the next day. Every Saturday be at your stadium by 15:00. Wages arrive on Monday.'],
      ['Getting better', 'Only mentor lessons raise stats. Mentors live in different cities: book flights at the airport. Levels give skill points for your trees.'],
      ['Side jobs', 'Kids lose their balls, shop owners need deliveries, fans want autographs. They pay cash, XP and reputation.'],
      ['Phone', 'Press M or Tab, or tap the phone: stats, skills, city map with taxis, calendar, mentors, league and offers.']
    ];
    blocks.forEach(([title, body], i) => {
      const x = 12 + (i % 2) * 312, y = 50 + Math.floor(i / 2) * 100;
      panel(x, y, 304, 94);
      text(title, x + 14, y + 22, { size: 13, weight: 800, color: C.accent });
      wrap(body, x + 14, y + 40, 278, 15, { size: 11.5, maxLines: 4 });
    });
  }

  // ---------- Match day ----------
  const FORMATION = [[.04, .5], [.24, .14], [.2, .38], [.2, .62], [.24, .86], [.42, .5], [.54, .3], [.54, .7], [.76, .16], [.8, .5], [.76, .84]];
  const SLOT = { ST: 9, LW: 8, RW: 10, CAM: 6, CM: 7, CDM: 5, LB: 1, RB: 4, CB: 2 };
  const FILLER = [
    (m, us, them) => `${us.name} keep the ball patiently.`,
    (m, us, them) => `Half-chance for ${them.name}, straight at the keeper.`,
    (m, us, them) => `The crowd gets behind ${us.name}.`,
    (m, us, them) => `${them.name} press high and win a corner. Cleared.`,
    (m, us, them) => `A long spell of possession for ${m.stats.poss >= 50 ? us.name : them.name}.`,
    (m, us, them) => 'Yellow card for a cynical foul in midfield.'
  ];
  function lineup(plan) {
    const rng = L.seeded([...String(plan.us.id)].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7));
    const names = L.TEAMMATES.slice().sort(() => rng() - .5);
    const slot = SLOT[career.playPos];
    return FORMATION.map((_, i) => i === slot ? career.name.split(' ').pop() : names[i]);
  }
  function startMatch(fx) {
    const plan = L.planMatch(career, fx);
    const strength = L.teamStrength(career, fx.us);
    const poss = clamp(Math.round(50 + (strength - fx.them.rating) * 1.1 + (Math.random() - .5) * 8), 30, 70);
    const goals = side => plan.events.filter(e => e.type === 'goal' && e.side === side).length;
    const shotsUs = goals('us') + 4 + Math.round(Math.random() * 5 + (poss - 50) / 6), shotsThem = goals('them') + 4 + Math.round(Math.random() * 5 + (50 - poss) / 6);
    match = { plan, fx, phase: 'pre', minute: 0, next: 0, score: [0, 0], log: [], out: { goals: 0, assists: 0, stops: 0, misses: 0 }, fast: false, holder: 9, side: 'us', ballX: 320, ballY: 160, swap: 0, flash: 0, filler: 3, half: false, stats: { poss, shots: [Math.max(1, shotsUs), Math.max(1, shotsThem)] }, names: lineup(plan) };
    go('match', { focus: 'kickoff' });
  }
  const kitUs = () => match.plan.intl ? country().kit : clubKit();
  function matchLog(line) { match.log.unshift(line); match.log.length = Math.min(match.log.length, 4); ui.announce(line); }
  function advanceMatch(dt) {
    const m = match;
    const before = m.minute;
    m.minute = Math.min(90, m.minute + dt * (m.fast ? 16 : 4));
    m.flash = Math.max(0, m.flash - dt);
    m.swap -= dt;
    if (m.swap <= 0) {
      m.swap = .7;
      if (Math.random() < (m.side === 'us' ? .3 : .3 * m.stats.poss / 50)) m.side = m.side === 'us' ? 'them' : 'us';
      m.holder = 1 + Math.floor(Math.random() * 10);
    }
    while (m.next < m.plan.events.length && m.plan.events[m.next].minute <= m.minute) {
      const ev = m.plan.events[m.next++];
      if (ev.type === 'goal') {
        if (ev.side === 'us') { m.score[0]++; matchLog(`${ev.minute}' GOAL! ${ev.scorer} scores for ${m.plan.us.name}.`); }
        else { m.score[1]++; matchLog(`${ev.minute}' ${m.plan.them.name} score.`); }
        m.flash = 1.2; m.side = ev.side === 'us' ? 'us' : 'them';
        OGAudio.play(ev.side === 'us' ? 'success' : 'failure');
      } else { m.phase = 'moment'; m.pending = ev; m.fast = false; focusId = 'moment-play'; ui.announce(`${ev.minute} minutes. Key moment.`); return; }
    }
    m.filler -= dt * (m.fast ? 4 : 1);
    if (m.filler <= 0) { m.filler = 3 + Math.random() * 2.5; if (m.minute > 2 && m.minute < 88) matchLog(`${Math.floor(m.minute)}' ${pick(FILLER)(m, m.plan.us, m.plan.them)}`); }
    if (!m.half && before < 45 && m.minute >= 45) { m.minute = 45; m.half = true; m.phase = 'ht'; m.fast = false; focusId = 'talk-calm'; ui.announce(`Half time. ${m.score[0]} to ${m.score[1]}.`); return; }
    if (m.minute >= 90) { m.phase = 'ft'; finishMatch(); }
  }
  // The half-time talk changes how the second half plays out.
  function teamTalk(choice) {
    const m = match, rng = Math.random;
    m.plan.events = m.plan.events.filter((e, i) => i < m.next || !(e.type === 'goal' && e.minute > 45));
    let [a, b] = L.simScore(L.teamStrength(career, m.plan.us), m.plan.them.rating, rng, .36);
    if (choice === 'attack') { if (rng() < .45) a++; if (rng() < .35) b++; }
    if (choice === 'tight') { if (a && rng() < .2) a--; if (b && rng() < .5) b--; }
    for (let i = 0; i < a; i++) m.plan.events.push({ minute: 46 + Math.floor(rng() * 44), side: 'us', type: 'goal', scorer: pick(L.TEAMMATES) });
    for (let i = 0; i < b; i++) m.plan.events.push({ minute: 46 + Math.floor(rng() * 44), side: 'them', type: 'goal' });
    const done = m.plan.events.slice(0, m.next), rest = m.plan.events.slice(m.next).sort((x, y) => x.minute - y.minute || (x.side === 'me' ? -1 : 1));
    m.plan.events = [...done, ...rest];
    m.phase = 'live';
    matchLog(`46' Second half. ${choice === 'attack' ? 'You urged the team to go for it.' : choice === 'tight' ? 'You told the team to stay compact.' : 'You kept everyone calm.'}`);
  }
  const MOMENT_TEXT = {
    attack: 'You pick the ball up 25 yards out with one defender to beat.',
    shot: 'A loose ball drops to you in the box!',
    longshot: 'The ball sits up for you 30 yards out…',
    pass: 'You find space in midfield. The striker is making a run.',
    cross: 'You are free on the wing. Runners are attacking the box.',
    tackle: 'Their winger is running straight at you!',
    strength: 'A long ball forward — it is you against their big striker.'
  };
  function momentDrill(type, bonus) {
    const m = match;
    const cfg = drillConfig({ mode: 'moment', d: m.plan.difficulty, kit: kitUs(), oppKit: m.plan.them.colors, bonus, mentor: { name: '', nick: '' } });
    if (type === 'takeon') cfg.moves = career.equipped.filter(id => L.movePool(career).has(id)).map(moveObj);
    if (type === 'cross') cfg.side = ['RW', 'RB'].includes(career.playPos) ? 'right' : 'left';
    return D.create(type, cfg);
  }
  function startMoment() {
    const ev = match.pending;
    const seq = ev.moment === 'attack' ? ['takeon', 'shot'] : [ev.moment];
    match.moment = { ev, seq, step: 0, move: null };
    go('drill', { drill: momentDrill(seq[0]), context: `${ev.minute}' · ${MOMENT_TEXT[ev.moment]}`, focus: 'start' });
  }
  function momentStep(result) {
    const mo = match.moment, type = mo.seq[mo.step];
    if (type === 'takeon' && result.success) {
      mo.step++; mo.move = result.move;
      go('drill', { drill: momentDrill('shot', result.bonus), context: `${mo.ev.minute}' · ${result.move ? 'Your ' + result.move + ' leaves them behind.' : 'You are through!'} Now finish it.`, focus: 'start' });
      return;
    }
    const m = match, out = m.out, min = mo.ev.minute, fxs = L.effects(career);
    const mate = pick(L.TEAMMATES);
    const done = line => { matchLog(line); m.phase = 'live'; m.moment = null; go('match'); };
    const ev = mo.ev.moment;
    if (ev === 'attack' || ev === 'shot' || ev === 'longshot') {
      if (result.success) { out.goals++; m.score[0]++; m.flash = 1.2; return done(`${min}' GOAL! ${ev === 'longshot' ? 'What a strike from distance' : mo.move ? `A ${mo.move}, then a cool finish` : 'You finish it off'}. ${career.look.celebration || 'Knee slide'}!`); }
      out.misses++;
      return done(type === 'takeon' ? `${min}' Dispossessed trying to beat your marker.` : `${min}' Chance gone, no goal.`);
    }
    if (ev === 'pass' || ev === 'cross') {
      if (result.success) {
        if (Math.random() < .72 + (fxs.assistChance || 0)) { out.assists++; m.score[0]++; m.flash = 1.2; return done(`${min}' ASSIST! Your ${ev === 'pass' ? 'through ball' : 'cross'} sets up ${mate}. GOAL!`); }
        return done(`${min}' Great ${ev === 'pass' ? 'pass' : 'delivery'}, but ${mate} cannot finish.`);
      }
      if (result.safe) return done(`${min}' You keep it simple and recycle possession.`);
      out.misses++;
      return done(`${min}' Your ${ev === 'pass' ? 'pass is cut out' : 'cross is cleared'}.`);
    }
    if (result.success) { out.stops++; return done(`${min}' ${ev === 'strength' ? 'You bully the striker off the ball' : 'Perfectly timed tackle'}. Danger over.`); }
    out.misses++;
    if (Math.random() < .45) { m.score[1]++; m.flash = 1.2; return done(`${min}' Beaten, and ${m.plan.them.name} score.`); }
    return done(`${min}' Beaten, but they waste the chance.`);
  }
  function finishMatch() {
    const m = match;
    const formBefore = career.form;
    m.result = L.finishMatch(career, m.plan, { ...m.out, for: m.score[0], against: m.score[1] });
    m.result.formChange = career.form - formBefore;
    save();
    focusId = 'ft-continue';
    ui.announce(`Full time. ${m.plan.us.name} ${m.score[0]}, ${m.plan.them.name} ${m.score[1]}. Your rating ${m.result.rating}.`);
  }
  function leaveMatch() {
    const m = match, w = wd();
    match = null;
    if (m.plan.intl) { w.hour = Math.max(w.hour, 21); save(); go('world'); toast('Back from international duty'); return; }
    const events = L.advanceWeek(career);
    w.played = true; w.hour = Math.max(w.hour, 17.5); w.energy = clamp(w.energy - 30, 0, 100);
    save();
    if (events.includes('season')) { go('season'); return; }
    go('world');
    toast(events.includes('window') ? 'Transfer window open: check your phone inbox' : 'Rest up. The next match is next Saturday.');
  }
  function drawMatch() {
    const m = match, plan = m.plan, us = plan.us, them = plan.them;
    A.turf(ctx, 0, 0, W, H, 32, '#4f7d45', '#4a7641');
    ctx.fillStyle = C.night; ctx.fillRect(0, 0, W, 48);
    const crest = (side, x) => plan.intl ? A.flag(ctx, side.id, x, 12, 34, 22) : A.badge(ctx, x + 6, 6, 24, side.colors);
    crest(us, 20); text(us.name, 62, 30, { size: 14, weight: 800, color: C.chalk, max: 170 });
    crest(them, 586); text(them.name, 578, 30, { size: 14, weight: 800, color: C.chalk, align: 'right', max: 170 });
    panel(262, 6, 116, 36, { fill: '#f8f7f2', stroke: 'transparent', radius: 8 });
    text(`${m.score[0]} – ${m.score[1]}`, 320, 32, { size: 22, weight: 900, align: 'center' });
    text(m.phase === 'pre' ? 'Kick-off' : m.phase === 'ft' ? 'Full time' : m.phase === 'ht' ? 'Half time' : `${Math.floor(m.minute)}'`, 320, 60, { size: 13, weight: 800, color: C.chalk, align: 'center' });
    if (m.phase !== 'pre') {
      const f = m.phase === 'ft' ? 1 : m.minute / 90;
      const shots = [Math.max(m.score[0], Math.round(m.stats.shots[0] * f)), Math.max(m.score[1], Math.round(m.stats.shots[1] * f))];
      text(`Possession ${m.stats.poss}%`, 20, 60, { size: 10.5, weight: 700, color: C.chalk });
      text(`Shots ${shots[0]}–${shots[1]}`, 620, 60, { size: 10.5, weight: 700, color: C.chalk, align: 'right' });
    }
    // Mini pitch
    const px = 130, py = 66, pw = 380, ph = 170;
    ctx.strokeStyle = '#f4f2e8aa'; ctx.lineWidth = 2;
    ctx.strokeRect(px, py, pw, ph); ctx.beginPath(); ctx.moveTo(px + pw / 2, py); ctx.lineTo(px + pw / 2, py + ph); ctx.stroke();
    ctx.beginPath(); ctx.arc(px + pw / 2, py + ph / 2, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeRect(px, py + ph / 2 - 40, 44, 80); ctx.strokeRect(px + pw - 44, py + ph / 2 - 40, 44, 80);
    const t = OG.reducedMotion.matches ? 0 : now;
    const shiftUs = m.side === 'us' ? .06 : -.04, shiftThem = m.side === 'them' ? .06 : -.04;
    const spot = (f, i, mine) => {
      const along = i === 0 ? f[0] : f[0] * .9 + (m.phase === 'pre' ? -.02 : mine ? shiftUs : shiftThem);
      const x = mine ? px + along * pw * (m.phase === 'pre' ? .5 : 1) : px + (1 - along) * pw, y = py + (mine ? f[1] : 1 - f[1]) * ph;
      return [x + Math.sin(t * 1.3 + i) * 3, y + Math.cos(t * 1.1 + i * 2) * 3];
    };
    const mySlot = SLOT[career.playPos];
    if (m.phase !== 'pre') FORMATION.forEach((f, i) => { const [x, y] = spot(f, i, false); A.dot(ctx, x, y, i ? them.colors : ['#b9d24a', '#252921'], null, .8); });
    FORMATION.forEach((f, i) => { const [x, y] = spot(f, i, true); A.dot(ctx, x, y, i ? kitUs() : ['#e07b39', '#252921'], i === mySlot ? career.look : null, .8, i === mySlot ? '#f4f2e8aa' : ''); if (m.phase === 'pre') text(m.names[i], x, y + 16, { size: 9.5, weight: i === mySlot ? 900 : 700, color: i === mySlot ? C.gold : C.chalk, align: 'center', shadow: '#23352d' }); });
    if (m.phase !== 'pre') {
      const [hx, hy] = spot(FORMATION[m.holder], m.holder, m.side === 'us');
      m.ballX += (hx - m.ballX) * .12; m.ballY += (hy + 4 - m.ballY) * .12;
      A.ball(ctx, m.ballX, m.ballY, 3);
    } else {
      panel(px + pw / 2 + 20, py + 20, pw / 2 - 40, ph - 40, { fill: '#23352dcc', stroke: 'transparent' });
      text(plan.intl ? 'International friendly' : `${plan.isHome ? 'Home' : 'Away'} · Week ${career.week}`, px + pw * .75, py + 46, { size: 12, weight: 800, color: C.gold, align: 'center' });
      text(`You: ${plan.role}`, px + pw * .75, py + 68, { size: 12, weight: 700, color: C.chalk, align: 'center' });
      text(`Team ${Math.round(L.teamStrength(career, us))} vs ${them.rating}`, px + pw * .75, py + 88, { size: 11.5, color: C.chalk, align: 'center' });
      text(`Form ${career.form} · Energy ${wd().energy}`, px + pw * .75, py + 108, { size: 11.5, color: C.chalk, align: 'center' });
      text(`${them.short} line up ${['4-3-3', '4-4-2', '3-5-2', '4-2-3-1'][them.rating % 4]}`, px + pw * .75, py + 128, { size: 11, color: '#f4f2e8bb', align: 'center' });
    }
    if (m.flash > 0) text('GOAL!', 320, 160, { size: 40, weight: 900, color: C.gold, align: 'center' });
    // Ticker
    panel(12, 246, 616, 64, { fill: '#f8f7f2f0' });
    m.log.slice(0, 3).forEach((line, i) => text(line, 24, 266 + i * 17, { size: i ? 11.5 : 12.5, weight: i ? 400 : 700, color: i ? C.muted : C.ink, max: 590 }));
    if (!m.log.length) text(plan.intl ? `International friendly · ${us.name} vs ${them.name}` : `Starting XI · you play ${career.playPos} · ${plan.role}`, 24, 266, { size: 12.5, weight: 700 });
    if (m.phase === 'pre') {
      text(`${plan.role === 'Starter' ? 'You start. Expect three key moments.' : plan.role === 'Rotation' ? 'You come off the bench around the hour.' : 'You are on the bench. You may get one late chance.'}`, 24, 286, { size: 11.5, color: C.muted, max: 400 });
      button('kickoff', 506, 318, 122, 36, 'Kick off', { primary: true, onPress: () => { m.phase = 'live'; matchLog(`1' Kick-off: ${us.name} vs ${them.name}.`); } });
    } else if (m.phase === 'live') {
      button('fast', 470, 318, 158, 36, m.fast ? 'Normal speed' : 'Skip ahead ▸▸', { onPress: () => { m.fast = !m.fast; } });
      const nextMoment = plan.events.slice(m.next).find(e => e.type === 'moment');
      text(nextMoment ? 'Key moments come to you automatically.' : 'No more key moments this match.', 24, 340, { size: 11.5, color: C.chalk });
    } else if (m.phase === 'ht') {
      ctx.fillStyle = '#23352d99'; ctx.fillRect(0, 48, W, H - 48);
      panel(120, 82, 400, 200);
      text('Half time · team talk', 140, 112, { size: 17, weight: 800 });
      text(`${us.name} ${m.score[0]} – ${m.score[1]} ${them.name} · possession ${m.stats.poss}%`, 140, 134, { size: 12, color: C.muted, max: 360 });
      wrap('The manager asks you to speak. How should the team play the second half?', 140, 158, 360, 17, { size: 12.5 });
      [['tight', 'Stay compact', 'Fewer goals'], ['calm', 'Keep calm', 'No change'], ['attack', 'Go for it', 'More goals']].forEach(([id, label, sub], i) => button('talk-' + id, 138 + i * 124, 214, 120, 50, label, { sub, size: 13, primary: id === 'calm', onPress: () => teamTalk(id) }));
    } else if (m.phase === 'moment') {
      ctx.fillStyle = '#23352d99'; ctx.fillRect(0, 48, W, H - 48);
      panel(150, 96, 340, 170);
      text(`${m.pending.minute}' · Key moment`, 170, 126, { size: 13, weight: 800, color: C.orange });
      wrap(MOMENT_TEXT[m.pending.moment], 170, 150, 300, 20, { size: 16, weight: 700 });
      button('moment-play', 330, 212, 140, 40, 'Play it', { primary: true, onPress: startMoment });
    } else if (m.phase === 'ft') {
      const r = m.result;
      ctx.fillStyle = '#23352d99'; ctx.fillRect(0, 48, W, H - 48);
      panel(140, 62, 360, 286);
      text(r.win ? 'Victory' : r.draw ? 'Draw' : 'Defeat', 160, 94, { size: 22, weight: 900, color: r.win ? C.good : r.draw ? C.ink : C.bad });
      text(`${us.name} ${m.score[0]} – ${m.score[1]} ${them.name}`, 160, 116, { size: 12.5, weight: 700, max: 230 });
      panel(400, 76, 84, 58, { fill: C.night, stroke: 'transparent', radius: 8 });
      text(r.rating.toFixed(1), 442, 110, { size: 26, weight: 900, color: r.rating >= 8 ? C.gold : C.chalk, align: 'center' });
      text(r.rating >= 8.5 ? 'star player' : 'rating', 442, 126, { size: 10, color: C.chalk, align: 'center' });
      [['Goals', m.out.goals], ['Assists', m.out.assists], ['Stops', m.out.stops], ['Reputation', '+' + r.repGain], ['Win bonus', r.bonus ? `+${r.bonus} cash` : '–'], ['Form', `${career.form} (${r.formChange >= 0 ? '+' : ''}${r.formChange})`]].forEach(([label, value], i) => {
        text(label, 160, 152 + i * 20, { size: 12.5, color: C.muted }); text(value, 380, 152 + i * 20, { size: 13, weight: 800, align: 'right' });
      });
      r.levels.forEach((lv, i) => text(`Level up! Level ${lv.level} · +${lv.points} skill point${lv.points > 1 ? 's' : ''}`, 160, 284 + i * 16, { size: 12, weight: 800, color: C.orange }));
      button('ft-continue', 356, 300, 130, 38, 'Continue', { primary: true, onPress: leaveMatch });
    }
  }

  const SCREENS = { title: drawTitle, create: drawCreate, world: drawWorld, phone: drawPhone, map: drawMap, calendar: drawCalendar, airport: drawAirport, shop: drawShop, museum: drawMuseum, help: drawHelp, mentors: drawMentors, mentor: drawMentor, drill: drawDrill, result: drawResult, trees: drawTrees, player: drawPlayer, league: drawLeague, inbox: drawInbox, season: drawSeason, match: drawMatch };

  // ---------- Rendering ----------
  function render(context, width, height) {
    if (!context) return;
    ctx = context;
    ctx.save();
    ctx.scale(width / W, height / H);
    buttons = [];
    const freeRoam = scr.name === 'world' && !dialog;
    if (freeRoam) focusId = null;
    try { (SCREENS[scr.name] || drawTitle)(); } catch (error) { ctx.restore(); throw error; }
    if (keyboardMode && !drillOwnsInput() && !freeRoam) {
      const usable = buttons.filter(b => !b.disabled && b.onPress);
      if (usable.length && !usable.some(b => b.id === focusId)) focusId = usable[0].id;
    }
    if (toastMsg && toastMsg.t > 0) {
      ctx.font = font(13, 700);
      const w = Math.min(600, ctx.measureText(toastMsg.text).width + 28), ty = scr.name === 'world' ? 96 : H - 46;
      panel(W / 2 - w / 2, ty, w, 32, { fill: C.ink, stroke: 'transparent', radius: 8 });
      text(toastMsg.text, W / 2, ty + 21, { size: 13, weight: 700, color: C.paper, align: 'center', max: 580 });
    }
    ctx.restore();
    placeNameInput(width / W);
  }
  const nameInput = document.createElement('input');
  Object.assign(nameInput, { id: 'player-name', type: 'text', maxLength: 18, autocomplete: 'off', spellcheck: false, className: 'name-input', hidden: true });
  nameInput.setAttribute('aria-label', 'Player name');
  playArea.appendChild(nameInput);
  nameInput.addEventListener('input', () => { if (scr.draft) scr.draft.name = nameInput.value; });
  nameInput.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); canvas.focus({ preventScroll: true }); } });
  function placeNameInput(scale) {
    const show = scr.name === 'create' && scr.step === 1 && !paused;
    if (nameInput.hidden === show) nameInput.hidden = !show;
    if (!show) { if (document.activeElement === nameInput) canvas.focus({ preventScroll: true }); return; }
    Object.assign(nameInput.style, { left: canvas.offsetLeft + 24 * scale + 'px', top: canvas.offsetTop + 70 * scale + 'px', width: 300 * scale + 'px', height: 34 * scale + 'px', fontSize: Math.max(12, 15 * scale) + 'px' });
  }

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
    if (drillOwnsInput()) scr.drill.dir(dir);
    else if (!roaming()) moveFocus(dir);
    view.draw();
  }
  function onAction() {
    if (paused) { togglePause(); return; }
    // A held or doubled key should not also confirm the next screen.
    if (performance.now() - changedAt < 300 && !drillOwnsInput()) return;
    keyboardMode = true;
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
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || paused) return;
    event.preventDefault();
    canvas.focus({ preventScroll: true });
    keyboardMode = false;
    const p = toGame(event), b = hit(p);
    if (b && b.hold) { held[b.hold] = true; holdPointers.set(event.pointerId, b.hold); capture(event.pointerId); return; }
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
    if (event.pointerType === 'mouse') { const b = hit(p); hoverId = b ? b.id : null; canvas.style.cursor = b && !b.disabled ? 'pointer' : ''; if (keyboardMode && event.movementX + event.movementY) keyboardMode = false; }
    if (joy && joy.id === event.pointerId) { joy.x = p.x; joy.y = p.y; }
    if (dragPointer === event.pointerId && scr.name === 'drill' && scr.drill.pointer) scr.drill.pointer('move', p.x, p.y);
  });
  function release(event) {
    const key = holdPointers.get(event.pointerId);
    if (key) { held[key] = false; holdPointers.delete(event.pointerId); }
    if (joy && joy.id === event.pointerId) joy = null;
    if (dragPointer === event.pointerId) { dragPointer = null; if (scr.name === 'drill' && scr.drill.pointer) scr.drill.pointer('up'); }
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('pointerleave', () => { hoverId = null; });
  const HELD = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', Shift: 'run' };
  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input, select, textarea, .game-settings')) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (HELD[key]) held[HELD[key]] = true;
    if (roaming() && !paused && !event.repeat) {
      if (key === 'e') { keyboardMode = true; interact(nearest()); }
      if (key === 'm' || key === 'Tab') { event.preventDefault(); openPhone(); }
    } else if (scr.name === 'phone' && (key === 'm' || key === 'Tab') && !event.repeat) { event.preventDefault(); go('world'); }
    if (/^[1-9]$/.test(key) && !event.repeat && !paused && scr.name === 'drill' && scr.drill.phase === 'play' && scr.drill.key) { scr.drill.key(Number(key)); keyboardMode = true; }
  });
  window.addEventListener('keyup', event => { const key = event.key.length === 1 ? event.key.toLowerCase() : event.key; if (HELD[key]) held[HELD[key]] = false; });
  const releaseAll = () => { for (const k in held) held[k] = false; holdPointers.clear(); joy = null; };
  OGInput.bind({ surface: canvas, direction: onDirection, action: onAction, pause: togglePause, restart: () => restart(true), swipe: false });

  // ---------- Lifecycle ----------
  const timedPlay = () => (scr.name === 'drill' && scr.drill.phase === 'play' && scr.drill.ending == null) || (scr.name === 'match' && match?.phase === 'live');
  function togglePause() {
    paused = !paused;
    ui.setPaused(paused);
    releaseAll();
    if (paused) {
      cancelAnimationFrame(frameId); frameId = 0;
      ui.showOverlay('Paused', timedPlay() ? 'The clock is stopped.' : '', 'Resume', togglePause);
      placeNameInput(1);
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
    if (scr.name === 'drill') {
      scr.drill.update(dt, { held });
      if (scr.drill.phase === 'done') drillDone();
    } else if (scr.name === 'match' && match && match.phase === 'live') advanceMatch(dt);
    if (world && pl && (scr.name === 'world' || scr.name === 'phone')) {
      WD.update(world, dt, pl);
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

  career = load();
  if (career && career.pendingSeason && career.week <= 10) delete career.pendingSeason;
  syncStats();
  go('title', { focus: career ? 'continue' : 'new' });
  view.draw();
  wake();
})();
