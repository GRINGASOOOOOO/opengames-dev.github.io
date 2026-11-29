(() => {
  const L = StrikerLogic, A = StrikerArt, D = StrikerDrills, C = A.C;
  const W = 640, H = 360, FONT = "'Trebuchet MS', 'Segoe UI', sans-serif";
  const SAVE_KEY = 'football-striker:career';
  const clamp = L.clamp;
  const canvas = document.getElementById('board');
  const playArea = canvas.parentElement;
  const statOvr = document.getElementById('ovr'), statLevel = document.getElementById('level'), statWeek = document.getElementById('week');
  let ctx = null, buttons = [], focusId = null, hoverId = null, keyboardMode = false;
  let career = null, scr = { name: 'title' }, match = null, paused = false, now = 0, last = 0, frameId = 0, toastMsg = null, changedAt = 0;
  const held = { left: false, right: false, up: false, down: false };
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

  // ---------- Saving ----------
  function save() { if (career) OG.storage.set(SAVE_KEY, JSON.stringify(career)); syncStats(); }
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
  function toast(message) { toastMsg = { text: message, t: 3 }; ui.announce(message); }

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

  // ---------- Screens ----------
  function go(name, data = {}) {
    scr = { name, ...data };
    toastMsg = null;
    changedAt = performance.now();
    focusId = data.focus || null;
    hoverId = null;
    const spoken = { title: 'Title screen', create: 'Create your player', hub: 'Career hub', mentors: 'Mentors', mentor: 'Mentor', trees: 'Skill trees', player: 'Player', league: 'League table', inbox: 'Inbox', season: 'Season review', result: 'Training result', drill: 'Drill', match: 'Match day' }[name];
    if (spoken && name !== 'drill') ui.announce(spoken + (name === 'hub' && career ? `. Season ${career.season}, week ${Math.min(career.week, 10)}. Overall ${L.ovr(career)}.` : ''));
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
    text('Build a player. Learn from legends. Become one.', 320, 182, { size: 14, color: C.chalk, align: 'center' });
    if (scr.confirm) {
      panel(170, 200, 300, 120, { fill: '#f8f7f2f5' });
      wrap('Start a new career? Your current career will be replaced.', 190, 228, 260, 18, { size: 14, weight: 700 });
      button('cancel', 190, 268, 120, 38, 'Keep career', { onPress: () => { scr.confirm = false; focusId = 'continue'; } });
      button('replace', 330, 268, 120, 38, 'Replace', { primary: true, onPress: startCreate });
      return;
    }
    const saved = career;
    if (saved) {
      button('continue', 220, 202, 200, 50, 'Continue career', { primary: true, sub: `${saved.name} · ${saved.playPos} · ${L.ovr(saved)} OVR`, onPress: () => go(saved.week > 10 ? 'season' : 'hub') });
      button('new', 220, 260, 200, 38, 'New career', { onPress: () => { scr.confirm = true; focusId = 'cancel'; } });
    } else button('new', 220, 214, 200, 50, 'New career', { primary: true, sub: 'Create your player', onPress: startCreate });
  }

  // Character creation
  function startCreate() {
    go('create', { step: 1, draft: { name: randomName(), country: 'ENG', position: 'ST', look: { skin: 2, hair: 1, hairColor: 0, boots: 0, number: 9, foot: 'Right' } } });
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
      text('Where you start shapes which clubs scout you first.', 90, 124, { size: 11, color: C.muted });
      L.COUNTRIES.forEach((c, i) => {
        const x = 24 + (i % 6) * 100, y = 132 + Math.floor(i / 6) * 54;
        button('country-' + c.id, x, y, 94, 48, '', { selected: dr.country === c.id, onPress: () => { dr.country = c.id; } });
        A.flag(ctx, c.id, x + 33, y + 7, 28, 18);
        text(SHORT_NAME[c.id] || c.name, x + 47, y + 40, { size: 11, weight: 700, align: 'center', max: 86 });
      });
      const c = L.COUNTRY[dr.country];
      const scouts = [c.league ? `${c.name} (home)` : null, ...c.links.map(id => L.COUNTRY[id]?.name || id)].filter(Boolean);
      text(`${c.heritage.name}: ${c.heritage.desc}`, 24, 314, { size: 12, weight: 700, max: 470 });
      text(`Scouted most by: ${scouts.join(', ')}`, 24, 334, { size: 12, color: C.muted, max: 470 });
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
      A.portrait(ctx, 55, 56, 8, look, ['#2f6b5e', '#f4f2e8'], {});
      A.runner(ctx, 119, 294, 4, look, ['#2f6b5e', '#f4f2e8'], {}, OG.reducedMotion.matches ? 1 : Math.floor(now * 6) % 4, look.foot === 'Left' ? -1 : 1);
      const row = (label, y) => text(label, 232, y + 20, { size: 12, weight: 700, color: C.muted });
      row('Skin', 52);
      A.SKIN.forEach((color, i) => { button('skin-' + i, 330 + i * 48, 52, 42, 30, '', { selected: look.skin === i, onPress: () => { look.skin = i; } }); ctx.fillStyle = color; ctx.fillRect(338 + i * 48, 58, 26, 18); });
      row('Hair', 92);
      button('hair-prev', 330, 92, 40, 30, '◀', { onPress: () => { look.hair = (look.hair + 6) % 7; } });
      text(A.HAIR_NAMES[look.hair], 430, 112, { size: 14, weight: 700, align: 'center' });
      button('hair-next', 490, 92, 40, 30, '▶', { onPress: () => { look.hair = (look.hair + 1) % 7; } });
      row('Hair colour', 132);
      A.HAIR.forEach((color, i) => { button('hc-' + i, 330 + i * 48, 132, 42, 30, '', { selected: look.hairColor === i, onPress: () => { look.hairColor = i; } }); ctx.fillStyle = color; ctx.fillRect(338 + i * 48, 138, 26, 18); });
      row('Boots', 172);
      A.BOOTS.forEach((color, i) => { button('boots-' + i, 330 + i * 48, 172, 42, 30, '', { selected: look.boots === i, onPress: () => { look.boots = i; } }); ctx.fillStyle = color; ctx.fillRect(338 + i * 48, 178, 26, 18); ctx.strokeStyle = C.line; ctx.strokeRect(338.5 + i * 48, 178.5, 25, 17); });
      row('Strong foot', 212);
      ['Left', 'Right'].forEach((foot, i) => button('foot-' + foot, 330 + i * 96, 212, 90, 30, foot, { size: 12, selected: look.foot === foot, onPress: () => { look.foot = foot; } }));
      row('Shirt number', 252);
      button('num-prev', 330, 252, 40, 30, '◀', { onPress: () => { look.number = look.number <= 1 ? 99 : look.number - 1; } });
      text(look.number, 430, 273, { size: 16, weight: 800, align: 'center' });
      button('num-next', 490, 252, 40, 30, '▶', { onPress: () => { look.number = look.number >= 99 ? 1 : look.number + 1; } });
      button('prev', 228, 310, 100, 42, 'Back', { onPress: () => { scr.step--; } });
      next();
    } else {
      const preview = draftCareer(), c = L.COUNTRY[dr.country], p = L.POSITIONS[dr.position];
      A.turf(ctx, 24, 50, 250, 252, 30);
      A.portrait(ctx, 40, 62, 6, dr.look, ['#2f6b5e', '#f4f2e8'], {});
      A.flag(ctx, c.id, 160, 66, 42, 28);
      text(L.ovr(preview), 238, 120, { size: 34, weight: 900, color: C.gold, align: 'center' });
      text(dr.position, 238, 140, { size: 13, weight: 800, color: C.chalk, align: 'center' });
      text(dr.name, 40, 200, { size: 19, weight: 800, color: C.chalk, max: 220 });
      text(`${p.name} · ${c.name}`, 40, 220, { size: 12, color: C.chalk, max: 220 });
      text(`#${dr.look.number} · ${dr.look.foot} foot · Age 17`, 40, 240, { size: 12, color: C.chalk });
      ['PAC', 'SHO', 'DRI', 'PAS', 'DEF'].forEach((label, i) => {
        const x = 40 + i * 44;
        text(label, x, 264, { size: 10, weight: 700, color: '#f4f2e8bb' });
        text(L.mainStat(preview.stats, L.MAINS[i]), x, 286, { size: 18, weight: 900, color: C.chalk });
      });
      panel(290, 50, 338, 252);
      text('Your story starts here', 306, 76, { size: 16, weight: 800 });
      let y = wrap(`You join ${preview.league.teams[0].name} in the ${c.name} Youth League.`, 306, 100, 306, 18, { size: 13 });
      const scouts = [c.league ? L.LEAGUES[c.league].name : null, ...c.links.map(id => L.LEAGUES[id].name)].filter(Boolean);
      y = wrap(`Scouts who watch ${c.name} most: ${scouts.join(', ')}.`, 306, y + 6, 306, 18, { size: 13, color: C.muted });
      y = wrap('Stats only grow by completing lessons with legends and current stars. Level up in matches and lessons to earn skill points for your trees.', 306, y + 6, 306, 18, { size: 13, color: C.muted });
      button('prev', 290, 310, 100, 42, 'Back', { onPress: () => { scr.step--; } });
      next('Start career');
    }
  }
  function beginCareer() {
    const dr = scr.draft;
    career = L.newCareer({ ...dr, name: dr.name.trim().slice(0, 18) || 'Player' });
    save();
    go('hub', { focus: 'train' });
    toast(`Welcome to ${myTeam().name}!`);
  }

  // Career hub
  function drawHub() {
    menuBg();
    const team = myTeam(), c = country();
    ctx.fillStyle = C.night; ctx.fillRect(0, 0, W, 40);
    A.badge(ctx, 12, 6, 24, team.colors);
    text(team.name, 44, 20, { size: 14, weight: 800, color: C.chalk, max: 300 });
    text(career.league.name, 44, 34, { size: 10, color: '#f4f2e8bb', max: 300 });
    text(`Season ${career.season} · Week ${Math.min(career.week, 10)} of 10`, W - 14, 20, { size: 13, weight: 700, color: C.chalk, align: 'right' });
    text(`Age ${career.age} · ${career.trophies.length} trophies`, W - 14, 34, { size: 10, color: '#f4f2e8bb', align: 'right' });
    // Player card
    panel(12, 50, 220, 300);
    ctx.save(); rr(12, 50, 220, 150, [10, 10, 0, 0]); ctx.clip(); A.turf(ctx, 12, 50, 220, 150, 22); ctx.restore();
    A.portrait(ctx, 66, 66, 7, career.look, team.colors, equippedAcc(), nation());
    A.flag(ctx, c.id, 22, 60, 30, 20);
    panel(176, 58, 48, 50, { fill: '#23352de6', stroke: 'transparent', radius: 8 });
    text(L.ovr(career), 200, 88, { size: 22, weight: 900, color: C.gold, align: 'center' });
    text(career.playPos, 200, 102, { size: 11, weight: 800, color: C.chalk, align: 'center' });
    text(career.name, 24, 222, { size: 16, weight: 800, max: 196 });
    text(`${L.POSITIONS[career.playPos].name} · #${career.look.number}${career.learned.length ? ' · All-Round' : ''}`, 24, 238, { size: 11, color: C.muted, max: 196 });
    text(`${L.repTitle(career.rep)}`, 24, 262, { size: 12, weight: 700 });
    text(`${career.rep} rep`, 220, 262, { size: 11, color: C.muted, align: 'right' });
    bar(24, 268, 196, 6, career.rep / 1000, C.orange);
    text(`Level ${career.level}`, 24, 292, { size: 12, weight: 700 });
    text(`${career.xp} / ${L.xpNeeded(career.level)} XP`, 220, 292, { size: 11, color: C.muted, align: 'right' });
    bar(24, 298, 196, 6, career.xp / L.xpNeeded(career.level));
    text(career.sp ? `${career.sp} skill point${career.sp > 1 ? 's' : ''} to spend` : 'No skill points yet', 24, 324, { size: 12, weight: 700, color: career.sp ? C.accent : C.muted });
    text(`Role: ${L.squadRole(career, team.rating)}`, 24, 340, { size: 11, color: C.muted });
    // Next match
    const intl = L.intlFixture(career), fx = intl || L.fixture(career);
    panel(244, 50, 384, 114);
    if (fx) {
      text(intl ? `International duty · Week ${career.week}` : `Next match · Week ${career.week}`, 258, 70, { size: 11, weight: 700, color: intl ? C.orange : C.muted });
      const home = fx.home, away = fx.away;
      if (intl) A.flag(ctx, home.id, 258, 80, 30, 20); else A.badge(ctx, 260, 78, 26, home.colors);
      text(home.name, 296, 96, { size: 13, weight: 800, max: 112 });
      text('vs', 432, 96, { size: 12, weight: 700, color: C.muted, align: 'center' });
      if (intl) A.flag(ctx, away.id, 448, 80, 30, 20); else A.badge(ctx, 450, 78, 26, away.colors);
      text(away.name, 486, 96, { size: 13, weight: 800, max: 130 });
      text(`${fx.isHome ? 'Home' : 'Away'} · ${L.squadRole(career, fx.us.rating)} · Team ${Math.round(L.teamStrength(career, fx.us))} vs ${fx.them.rating}`, 258, 146, { size: 11, color: C.muted, max: 230 });
      button('play', 506, 118, 112, 38, 'Play match', { primary: true, onPress: () => startMatch(fx) });
    } else text('Season complete', 258, 100, { size: 14, weight: 700 });
    const place = L.standings(career.league).findIndex(row => row.team.id === career.club) + 1;
    const offers = career.offers.length;
    const grid = [
      ['train', 'Train', `${career.sessions} of 2 sessions left`, () => go('mentors', { page: 0 })],
      ['trees', 'Skill trees', career.sp ? `${career.sp} SP to spend` : 'Moves · perks · gear', () => go('trees', { tab: 'moves' })],
      ['player', 'Player', 'Stats · moves · kit', () => go('player', { tab: 'stats' })],
      ['league', 'League', career.league.results.length ? `${ord(place)} of 6` : 'Season starts now', () => go('league')],
      ['inbox', offers ? `Offers (${offers})` : 'Inbox', offers ? 'Clubs want you!' : `${career.inbox.length} message${career.inbox.length === 1 ? '' : 's'}`, () => go('inbox', { page: 0 })],
      ['menu', 'Main menu', 'Saved automatically', () => { save(); go('title', { focus: 'continue' }); }]
    ];
    grid.forEach(([id, label, sub, onPress], i) => button(id, 244 + (i % 3) * 130, 172 + Math.floor(i / 3) * 64, 124, 58, label, { sub, onPress, selected: (id === 'inbox' && offers > 0) || (id === 'trees' && career.sp > 0) }));
    const news = career.inbox[0];
    panel(244, 302, 384, 48);
    if (news) {
      text(news.title, 256, 321, { size: 12, weight: 800, max: 290 });
      text(news.when, 616, 321, { size: 10, color: C.muted, align: 'right' });
      text(news.body, 256, 339, { size: 11, color: C.muted, max: 360 });
    }
  }

  // Mentors
  function drawMentors() {
    menuBg();
    header('Mentors', () => go('hub', { focus: 'train' }), `${career.sessions} of 2 training sessions left this week`);
    const list = L.MENTORS.slice().sort((a, b) => L.mentorUnlockLevel(career, a) - L.mentorUnlockLevel(career, b));
    const pages = Math.ceil(list.length / 8);
    const page = clamp(scr.page || 0, 0, pages - 1);
    list.slice(page * 8, page * 8 + 8).forEach((m, i) => {
      const x = 12 + (i % 4) * 155, y = 50 + Math.floor(i / 4) * 136, w = 149, h = 130;
      const need = L.mentorUnlockLevel(career, m), locked = career.level < need;
      button('mentor-' + m.id, x, y, w, h, '', { onPress: () => go('mentor', { id: m.id, back: page }) });
      ctx.save(); rr(x + 6, y + 6, 54, 60, 6); ctx.clip(); A.turf(ctx, x + 6, y + 6, 54, 60, 12); A.portrait(ctx, x + 9, y + 9, 3, m.look, m.kit, {}); ctx.restore();
      A.flag(ctx, m.country, x + 68, y + 10, 24, 16);
      text(m.kind, x + 68, y + 42, { size: 10, weight: 700, color: m.kind === 'Legend' ? C.orange : C.accent });
      text(m.city, x + 68, y + 56, { size: 10, color: C.muted, max: 76 });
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
  function drawMentor() {
    menuBg();
    const m = L.MENTOR[scr.id];
    header(`${m.name} · ${m.nick}`, () => go('mentors', { page: scr.back || 0, focus: 'mentor-' + m.id }), `${career.sessions} of 2 sessions left`);
    ctx.save(); rr(12, 50, 236, 300, 10); ctx.clip(); A.turf(ctx, 12, 50, 236, 300, 24); ctx.restore();
    A.portrait(ctx, 82, 58, 6, m.look, m.kit, {});
    text(m.name, 24, 186, { size: 16, weight: 800, color: C.chalk, max: 210 });
    text(`“${m.nick}”`, 24, 204, { size: 13, weight: 700, color: C.gold });
    A.flag(ctx, m.country, 24, 212, 24, 16);
    text(`${m.kind} · ${m.city}`, 54, 225, { size: 11, color: C.chalk, max: 180 });
    panel(22, 238, 216, 104, { fill: '#f8f7f2f2' });
    const locked = career.level < L.mentorUnlockLevel(career, m);
    wrap(locked ? `Come back when you reach level ${L.mentorUnlockLevel(career, m)}. Then we will talk.` : m.intro, 34, 260, 194, 17, { size: 12.5 });
    text(`Teaches ${m.stats.map(s => L.LABEL[s]).join(' and ')}`, 34, 332, { size: 10.5, weight: 700, color: C.accent, max: 194 });
    for (let tier = 1; tier <= 5; tier++) {
      const state = L.lessonState(career, m, tier), y = 50 + (tier - 1) * 54;
      const [p0, s0] = L.lessonGain(tier, state.medal || 0), [p3, s3] = L.lessonGain(tier, 3);
      let sub;
      if (!state.open) sub = `Locked · ${state.reason}`;
      else if (state.medal === 3) sub = 'Gold earned · replay for XP';
      else sub = `Gold gives +${p3 - p0} ${L.LABEL[m.stats[0]]}, +${s3 - s0} ${L.LABEL[m.stats[1]]}`;
      if (state.open && !career.sessions) sub = 'No sessions left · play this week’s match';
      button('lesson-' + tier, 260, y, 368, 48, `Lesson ${tier} · ${L.LESSON_NAME[tier - 1]}`, { align: 'left', sub, disabled: !state.open || !career.sessions, onPress: () => openLesson(m, tier) });
      for (let k = 1; k <= 3; k++) medal(560 + k * 18, y + 24, 6, (state.medal || 0) >= k ? k : 0);
    }
    text('Each lesson uses 1 of your 2 weekly sessions.', 260, 336, { size: 11, color: C.muted, max: 368 });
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
    if (scr.lesson) button('drill-back', 140, by, 110, 40, 'Back', { onPress: () => go('mentor', { id: scr.lesson.mentor, focus: 'lesson-' + scr.lesson.tier }) });
    button('start', 390, by, 110, 40, scr.lesson ? 'Start' : 'Play', { primary: true, sub: scr.lesson && !scr.started ? '1 session' : '', onPress: () => {
      if (scr.lesson && !scr.started) { career.sessions--; scr.started = true; save(); }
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
    } else momentStep(d.result);
  }
  function drawResult() {
    menuBg();
    const { result, outcome, before, lesson } = scr;
    const m = L.MENTOR[lesson.mentor];
    header(`${m.nick} · Lesson ${lesson.tier}`, null, `${career.sessions} of 2 sessions left`);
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
    else { text(level ? 'You matched your best medal. No new stat gains this time.' : 'No medal, no stat gains. Try again next session.', 130, y + 9, { size: 12, color: C.muted, max: 380 }); y += 22; }
    text(`+${40 + 20 * lesson.tier + level * 15} XP · Level ${career.level}`, 130, y + 16, { size: 12, weight: 700, color: C.accent });
    outcome.levels.forEach((lv, i) => text(`Level up! Level ${lv.level} · +${lv.points} skill point${lv.points > 1 ? 's' : ''}`, 130, y + 36 + i * 16, { size: 12, weight: 800, color: C.orange }));
    button('again', 130, 300, 160, 38, 'Train again', { sub: career.sessions ? '1 session' : 'No sessions left', disabled: !career.sessions || !L.lessonState(career, m, lesson.tier).open, onPress: () => openLesson(m, lesson.tier) });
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
    header('Skill trees', () => go('hub', { focus: 'trees' }), `${career.sp} skill point${career.sp === 1 ? '' : 's'}`);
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
    header(`${career.name}`, () => go('hub', { focus: 'player' }), `${L.ovr(career)} OVR · ${career.playPos} · ${L.repTitle(career.rep)}`);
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
      text('Stats only grow through mentor lessons. Bars show 20–99.', 24, 346, { size: 10.5, color: C.muted });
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
    header(career.league.name, () => go('hub', { focus: 'league' }), `Season ${career.season}`);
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
    text(`${offer.role} · ${L.clubRating(club)} rated · ${offer.link === 'home' ? 'home league' : offer.link === 'scouted' ? 'scouted you' : 'abroad'}`, x + 50, y + 55, { size: 10, color: offer.link === 'abroad' ? C.orange : C.accent, max: w - 160 });
    button('sign-' + i, x + w - 100, y + 12, 88, 38, 'Sign', { primary: true, onPress: onSign });
  }
  function drawInbox() {
    menuBg();
    header('Inbox', () => go('hub', { focus: 'inbox' }), career.offers.length ? `${career.offers.length} transfer offer${career.offers.length > 1 ? 's' : ''}` : '');
    let y = 50;
    if (career.offers.length) {
      text('Transfer offers · window closes after week 7', 12, y + 14, { size: 12, weight: 800, color: C.orange });
      career.offers.forEach((offer, i) => offerCard(offer, i, 12 + (i % 2) * 312, y + 22 + Math.floor(i / 2) * 68, 304, () => {
        const club = L.CLUBS[offer.club];
        L.joinClub(career, offer.club); save(); go('hub', { focus: 'play' }); toast(`Signed for ${club.name}!`);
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
    text(`Trophies: ${career.trophies.length}`, 28, 308, { size: 11.5, color: C.muted });
    text(career.youth ? 'Pick your first professional club →' : 'Sign for a new club or stay →', 28, 334, { size: 12, weight: 800, color: C.accent, max: 220 });
    text('Summer transfer window', 276, 66, { size: 13, weight: 800 });
    const finish = clubId => {
      if (clubId) L.joinClub(career, clubId);
      delete career.pendingSeason;
      L.startSeason(career);
      save();
      go('hub', { focus: 'play' });
    };
    career.offers.slice(0, 4).forEach((offer, i) => offerCard(offer, i, 276, 76 + i * 66, 352, () => finish(offer.club)));
    if (!career.youth || !career.offers.length) button('stay', 276, 76 + Math.min(4, career.offers.length) * 66, 352, 34, career.youth ? 'Stay in the academy' : `Stay at ${myTeam().name}`, { onPress: () => finish(null) });
  }

  // ---------- Match day ----------
  const FORMATION = [[.04, .5], [.24, .14], [.2, .38], [.2, .62], [.24, .86], [.42, .5], [.54, .3], [.54, .7], [.76, .16], [.8, .5], [.76, .84]];
  const SLOT = { ST: 9, LW: 8, RW: 10, CAM: 6, CM: 7, CDM: 5, LB: 1, RB: 4, CB: 2 };
  function startMatch(fx) {
    const plan = L.planMatch(career, fx);
    match = { plan, fx, phase: 'pre', minute: 0, next: 0, score: [0, 0], log: [], out: { goals: 0, assists: 0, stops: 0, misses: 0 }, fast: false, holder: 9, side: 'us', ballX: 320, ballY: 160, swap: 0, flash: 0 };
    go('match', { focus: 'kickoff' });
  }
  const kitUs = () => match.plan.intl ? country().kit : clubKit();
  function matchLog(line) { match.log.unshift(line); match.log.length = Math.min(match.log.length, 4); ui.announce(line); }
  function advanceMatch(dt) {
    const m = match;
    m.minute = Math.min(90, m.minute + dt * (m.fast ? 16 : 4));
    m.flash = Math.max(0, m.flash - dt);
    m.swap -= dt;
    if (m.swap <= 0) {
      m.swap = .7;
      if (Math.random() < .3) m.side = m.side === 'us' ? 'them' : 'us';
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
    if (m.minute >= 90) { m.phase = 'ft'; finishMatch(); }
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
      if (result.success) { out.goals++; m.score[0]++; m.flash = 1.2; return done(`${min}' GOAL! ${ev === 'longshot' ? 'What a strike from distance' : mo.move ? `A ${mo.move}, then a cool finish` : 'You finish it off'}, ${career.name.split(' ')[0]}!`); }
      out.misses++;
      return done(type === 'takeon' ? `${min}' Dispossessed trying to beat your marker.` : `${min}' Chance gone — no goal.`);
    }
    if (ev === 'pass' || ev === 'cross') {
      if (result.success) {
        if (Math.random() < .72 + (fxs.assistChance || 0)) { out.assists++; m.score[0]++; m.flash = 1.2; return done(`${min}' ASSIST! Your ${ev === 'pass' ? 'through ball' : 'cross'} sets up ${mate} — GOAL!`); }
        return done(`${min}' Great ${ev === 'pass' ? 'pass' : 'delivery'}, but ${mate} cannot finish.`);
      }
      if (result.safe) return done(`${min}' You keep it simple and recycle possession.`);
      out.misses++;
      return done(`${min}' Your ${ev === 'pass' ? 'pass is cut out' : 'cross is cleared'}.`);
    }
    if (result.success) { out.stops++; return done(`${min}' ${ev === 'strength' ? 'You bully the striker off the ball' : 'Perfectly timed tackle'} — danger over.`); }
    out.misses++;
    if (Math.random() < .45) { m.score[1]++; m.flash = 1.2; return done(`${min}' Beaten — and ${m.plan.them.name} score.`); }
    return done(`${min}' Beaten, but they waste the chance.`);
  }
  function finishMatch() {
    const m = match;
    m.result = L.finishMatch(career, m.plan, { ...m.out, for: m.score[0], against: m.score[1] });
    save();
    focusId = 'ft-continue';
    ui.announce(`Full time. ${m.plan.us.name} ${m.score[0]}, ${m.plan.them.name} ${m.score[1]}. Your rating ${m.result.rating}.`);
  }
  function leaveMatch() {
    const m = match;
    match = null;
    if (!m.plan.intl) {
      const events = L.advanceWeek(career);
      save();
      if (events.includes('season')) { go('season'); return; }
      if (events.includes('window')) { go('hub', { focus: 'inbox' }); toast('Transfer window open — check your inbox'); return; }
    }
    save();
    go('hub', { focus: 'play' });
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
    text(m.phase === 'pre' ? 'Kick-off' : m.phase === 'ft' ? 'Full time' : `${Math.floor(m.minute)}'`, 320, 60, { size: 13, weight: 800, color: C.chalk, align: 'center' });
    // Mini pitch
    const px = 130, py = 66, pw = 380, ph = 170;
    ctx.strokeStyle = '#f4f2e8aa'; ctx.lineWidth = 2;
    ctx.strokeRect(px, py, pw, ph); ctx.beginPath(); ctx.moveTo(px + pw / 2, py); ctx.lineTo(px + pw / 2, py + ph); ctx.stroke();
    ctx.beginPath(); ctx.arc(px + pw / 2, py + ph / 2, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeRect(px, py + ph / 2 - 40, 44, 80); ctx.strokeRect(px + pw - 44, py + ph / 2 - 40, 44, 80);
    const t = OG.reducedMotion.matches ? 0 : now;
    const shiftUs = m.side === 'us' ? .06 : -.04, shiftThem = m.side === 'them' ? .06 : -.04;
    const spot = (f, i, mine) => {
      const along = i === 0 ? f[0] : f[0] * .9 + (mine ? shiftUs : shiftThem);
      const x = mine ? px + along * pw : px + (1 - along) * pw, y = py + (mine ? f[1] : 1 - f[1]) * ph;
      return [x + Math.sin(t * 1.3 + i) * 3, y + Math.cos(t * 1.1 + i * 2) * 3];
    };
    const mySlot = SLOT[career.playPos];
    FORMATION.forEach((f, i) => { const [x, y] = spot(f, i, false); A.dot(ctx, x, y, i ? them.colors : ['#b9d24a', '#252921'], null, .8); });
    FORMATION.forEach((f, i) => { const [x, y] = spot(f, i, true); A.dot(ctx, x, y, i ? kitUs() : ['#e07b39', '#252921'], i === mySlot ? career.look : null, .8, i === mySlot ? '#f4f2e8aa' : ''); });
    const [hx, hy] = spot(FORMATION[m.holder], m.holder, m.side === 'us');
    m.ballX += (hx - m.ballX) * .12; m.ballY += (hy + 4 - m.ballY) * .12;
    A.ball(ctx, m.ballX, m.ballY, 3);
    if (m.flash > 0) text('GOAL!', 320, 160, { size: 40, weight: 900, color: C.gold, align: 'center' });
    // Ticker
    panel(12, 246, 616, 64, { fill: '#f8f7f2f0' });
    m.log.slice(0, 3).forEach((line, i) => text(line, 24, 266 + i * 17, { size: i ? 11.5 : 12.5, weight: i ? 400 : 700, color: i ? C.muted : C.ink, max: 590 }));
    if (!m.log.length) text(plan.intl ? `International friendly · ${us.name} vs ${them.name}` : `${plan.isHome ? 'Home' : 'Away'} · You start as: ${plan.role}`, 24, 266, { size: 12.5, weight: 700 });
    if (m.phase === 'pre') {
      text(`${plan.role === 'Starter' ? 'You start. Expect three key moments.' : plan.role === 'Rotation' ? 'You come off the bench around the hour.' : 'You are on the bench. You may get one late chance.'}`, 24, 286, { size: 11.5, color: C.muted, max: 400 });
      button('match-back', 12, 318, 110, 36, 'Back', { onPress: () => { match = null; go('hub', { focus: 'play' }); } });
      button('kickoff', 506, 318, 122, 36, 'Kick off', { primary: true, onPress: () => { m.phase = 'live'; matchLog(`1' Kick-off: ${us.name} vs ${them.name}.`); } });
    } else if (m.phase === 'live') {
      button('fast', 470, 318, 158, 36, m.fast ? 'Normal speed' : 'Skip ahead ▸▸', { onPress: () => { m.fast = !m.fast; } });
      const nextMoment = plan.events.slice(m.next).find(e => e.type === 'moment');
      text(nextMoment ? 'Key moments come to you automatically.' : 'No more key moments this match.', 24, 340, { size: 11.5, color: C.chalk });
    } else if (m.phase === 'moment') {
      ctx.fillStyle = '#23352d99'; ctx.fillRect(0, 48, W, H - 48);
      panel(150, 96, 340, 170);
      text(`${m.pending.minute}' · Key moment`, 170, 126, { size: 13, weight: 800, color: C.orange });
      wrap(MOMENT_TEXT[m.pending.moment], 170, 150, 300, 20, { size: 16, weight: 700 });
      button('moment-play', 330, 212, 140, 40, 'Play it', { primary: true, onPress: startMoment });
    } else if (m.phase === 'ft') {
      const r = m.result;
      ctx.fillStyle = '#23352d99'; ctx.fillRect(0, 48, W, H - 48);
      panel(140, 70, 360, 270);
      text(r.win ? 'Victory' : r.draw ? 'Draw' : 'Defeat', 160, 102, { size: 22, weight: 900, color: r.win ? C.good : r.draw ? C.ink : C.bad });
      text(`${us.name} ${m.score[0]} – ${m.score[1]} ${them.name}`, 160, 124, { size: 12.5, weight: 700, max: 320 });
      panel(400, 84, 84, 58, { fill: C.night, stroke: 'transparent', radius: 8 });
      text(r.rating.toFixed(1), 442, 118, { size: 26, weight: 900, color: r.rating >= 8 ? C.gold : C.chalk, align: 'center' });
      text('rating', 442, 134, { size: 10, color: C.chalk, align: 'center' });
      [['Goals', m.out.goals], ['Assists', m.out.assists], ['Stops', m.out.stops], ['Reputation', '+' + r.repGain]].forEach(([label, value], i) => {
        text(label, 160, 160 + i * 22, { size: 12.5, color: C.muted }); text(value, 380, 160 + i * 22, { size: 13, weight: 800, align: 'right' });
      });
      r.levels.forEach((lv, i) => text(`Level up! Level ${lv.level} · +${lv.points} skill point${lv.points > 1 ? 's' : ''}`, 160, 260 + i * 16, { size: 12, weight: 800, color: C.orange }));
      button('ft-continue', 350, 290, 130, 38, 'Continue', { primary: true, onPress: leaveMatch });
    }
  }

  const SCREENS = { title: drawTitle, create: drawCreate, hub: drawHub, mentors: drawMentors, mentor: drawMentor, drill: drawDrill, result: drawResult, trees: drawTrees, player: drawPlayer, league: drawLeague, inbox: drawInbox, season: drawSeason, match: drawMatch };

  // ---------- Rendering ----------
  function render(context, width, height) {
    if (!context) return;
    ctx = context;
    ctx.save();
    ctx.scale(width / W, height / H);
    buttons = [];
    try { (SCREENS[scr.name] || drawTitle)(); } catch (error) { ctx.restore(); throw error; }
    if (keyboardMode && !drillOwnsInput()) {
      const usable = buttons.filter(b => !b.disabled && b.onPress);
      if (usable.length && !usable.some(b => b.id === focusId)) focusId = usable[0].id;
    }
    if (toastMsg && toastMsg.t > 0) {
      ctx.font = font(13, 700);
      const w = ctx.measureText(toastMsg.text).width + 28;
      panel(W / 2 - w / 2, H - 46, w, 32, { fill: C.ink, stroke: 'transparent', radius: 8 });
      text(toastMsg.text, W / 2, H - 25, { size: 13, weight: 700, color: C.paper, align: 'center' });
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
  function onDirection(dir) {
    if (paused) return;
    keyboardMode = true;
    if (drillOwnsInput()) scr.drill.dir(dir);
    else moveFocus(dir);
    view.draw();
  }
  function onAction() {
    if (paused) { togglePause(); return; }
    // A held or doubled key should not also confirm the next screen.
    if (performance.now() - changedAt < 300 && !drillOwnsInput()) return;
    keyboardMode = true;
    if (drillOwnsInput()) scr.drill.act();
    else press(buttons.find(b => b.id === focusId));
    view.draw();
  }
  function toGame(event) {
    const box = canvas.getBoundingClientRect();
    return { x: (event.clientX - box.left) / box.width * W, y: (event.clientY - box.top) / box.height * H };
  }
  const hit = p => { for (let i = buttons.length - 1; i >= 0; i--) { const b = buttons[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b; } return null; };
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || paused) return;
    event.preventDefault();
    canvas.focus({ preventScroll: true });
    keyboardMode = false;
    const p = toGame(event), b = hit(p);
    if (b && b.hold) { held[b.hold] = true; holdPointers.set(event.pointerId, b.hold); canvas.setPointerCapture(event.pointerId); return; }
    if (b) { focusId = b.id; press(b); view.draw(); return; }
    if (scr.name === 'drill' && scr.drill.phase === 'play' && scr.drill.pointer) {
      scr.drill.pointer('down', p.x, p.y); dragPointer = event.pointerId; canvas.setPointerCapture(event.pointerId);
    }
  });
  canvas.addEventListener('pointermove', event => {
    const p = toGame(event);
    if (event.pointerType === 'mouse') { const b = hit(p); hoverId = b ? b.id : null; canvas.style.cursor = b && !b.disabled ? 'pointer' : ''; if (keyboardMode && event.movementX + event.movementY) keyboardMode = false; }
    if (dragPointer === event.pointerId && scr.name === 'drill' && scr.drill.pointer) scr.drill.pointer('move', p.x, p.y);
  });
  function release(event) {
    const key = holdPointers.get(event.pointerId);
    if (key) { held[key] = false; holdPointers.delete(event.pointerId); }
    if (dragPointer === event.pointerId) { dragPointer = null; if (scr.name === 'drill' && scr.drill.pointer) scr.drill.pointer('up'); }
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('pointerleave', () => { hoverId = null; });
  const HELD = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down' };
  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input, select, textarea, .game-settings')) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (HELD[key]) held[HELD[key]] = true;
    if (/^[1-9]$/.test(key) && !event.repeat && !paused && scr.name === 'drill' && scr.drill.phase === 'play' && scr.drill.key) { scr.drill.key(Number(key)); keyboardMode = true; }
  });
  window.addEventListener('keyup', event => { const key = event.key.length === 1 ? event.key.toLowerCase() : event.key; if (HELD[key]) held[HELD[key]] = false; });
  const releaseAll = () => { for (const k in held) held[k] = false; holdPointers.clear(); };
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
  // Restart replays the current training drill. Matches and menus have nothing to restart.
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
    if (document.hidden) { if (!paused && timedPlay()) togglePause(); }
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
