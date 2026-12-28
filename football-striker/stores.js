/* Football Striker shop screens: interiors, catalogues and the home, bank, agency,
   TV studio and wardrobe screens. Prices and rules live in StrikerShop. */
const StrikerStores = S => {
  const { L, SH, A, C } = S;
  const PER = 12;
  const career = () => S.career();
  const money = SH.money;
  const fx = () => L.effects(career());

  // ---------- Interiors ----------
  function shelf(g, x, y, w, color = '#7a5236') { g.fillStyle = color; g.fillRect(x, y, w, 3); g.fillStyle = A.darker(color, .7); g.fillRect(x, y + 3, w, 1); }
  function keeper(g, x, y, kind) {
    const look = { skin: (kind.length * 3) % 6, hair: kind.length % 10, hairColor: kind.length % 6, beard: kind === 'barber' ? 2 : 0 };
    const top = { sport: '#2f5f8a', fashion: '#252921', jeweller: '#252921', tech: '#4a8bc2', cars: '#3f454f', estate: '#26365e', market: '#3c7a4a', restaurant: '#f4f2e8', cafe: '#7a5236', physio: '#2fb38a', barber: '#b8483a', bank: '#26365e', agency: '#252921', tv: '#5b3a6e' }[kind] || '#2f6b5e';
    g.save(); g.translate(x, y); g.scale(2, 2);
    A.walker(g, 0, 0, look, [top, A.darker(top)], {}, 'down', 0, undefined, undefined, { top: { look: kind === 'restaurant' || kind === 'physio' ? 'shirt' : 'polo', color: top }, bottom: { look: 'trousers', color: '#252921' }, shoes: { color: '#252921' } });
    g.restore();
  }
  function me(g, x, y) { g.save(); g.translate(x, y); g.scale(2, 2); A.walker(g, 0, 0, career().look, S.kitNow(), {}, 'up', 0, S.nation(), undefined, S.outfit()); g.restore(); }
  function interior(kind, h = 92) {
    const g = S.ctx(), shop = SH.SHOPS[kind] || { wall: '#efe4cf', floor: '#b8a58a' }, W = 640, y0 = 40;
    g.fillStyle = shop.wall; g.fillRect(0, y0, W, h);
    g.fillStyle = A.darker(shop.wall, .9); g.fillRect(0, y0 + h - 30, W, 2);
    g.fillStyle = shop.floor; g.fillRect(0, y0 + h - 28, W, 28);
    g.fillStyle = A.darker(shop.floor, .9); for (let x = 0; x < W; x += 24) g.fillRect(x, y0 + h - 28, 1, 28); g.fillRect(0, y0 + h - 14, W, 1);
    const rng = L.seeded(kind.length * 977);
    const r = (x, y, w, hh, c) => { g.fillStyle = c; g.fillRect(x, y0 + y, w, hh); };
    if (kind === 'sport') {
      for (let s = 0; s < 3; s++) { shelf(g, 20, y0 + 18 + s * 16, 200); for (let i = 0; i < 9; i++) { const c = A.BOOTS[(i + s * 3) % 10]; r(26 + i * 22, 12 + s * 16, 12, 5, c); r(26 + i * 22, 9 + s * 16, 5, 3, c); } }
      for (let i = 0; i < 3; i++) { g.save(); g.translate(270 + i * 40, y0 + 64); g.scale(2, 2); A.walker(g, 0, 0, { skin: 6 }, [['#b8483a', '#2f5f8a', '#f4f2e8'][i], '#252921'], {}, 'down', 0); g.restore(); }
      for (let i = 0; i < 6; i++) A.ball(g, 400 + i * 12, y0 + 52, 5);
      r(396, 56, 76, 4, '#3d4246');
    } else if (kind === 'fashion') {
      for (let k = 0; k < 2; k++) { r(20 + k * 190, 16, 170, 2, '#9a9d92'); for (let i = 0; i < 12; i++) { const c = Object.values(SH.COL)[(i + k * 5) % 16]; r(24 + k * 190 + i * 14, 18, 10, 24, c); r(28 + k * 190 + i * 14, 16, 2, 2, '#9a9d92'); } }
      r(410, 8, 40, 54, '#cfe0ea'); r(412, 10, 36, 50, '#e6f2f2'); g.strokeStyle = '#d9a441'; g.lineWidth = 2; g.strokeRect(409, y0 + 7, 42, 56);
      for (let i = 0; i < 2; i++) { g.save(); g.translate(480 + i * 40, y0 + 64); g.scale(2, 2); A.walker(g, 0, 0, { skin: 6 }, ['#f4f2e8', '#252921'], {}, 'down', 0, undefined, undefined, { top: { look: i ? 'suit' : 'jacket', color: i ? '#26365e' : '#7a5236' }, bottom: { look: 'trousers', color: '#252921' }, shoes: { color: '#252921' } }); g.restore(); }
    } else if (kind === 'jeweller') {
      for (let i = 0; i < 4; i++) { r(30 + i * 110, 38, 90, 24, '#3f3a34'); r(32 + i * 110, 30, 86, 10, '#cfe0ea55'); for (let k = 0; k < 5; k++) { r(38 + i * 110 + k * 16, 33, 6, 4, ['#d9a441', '#b9bcc2', '#e6f2f2'][k % 3]); } }
      g.fillStyle = '#fff6c822'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(75 + i * 110, y0); g.lineTo(40 + i * 110, y0 + 62); g.lineTo(110 + i * 110, y0 + 62); g.fill(); }
      if (!OG.reducedMotion.matches) { g.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) if ((S.now() * 3 + i) % 3 < .4) g.fillRect(40 + i * 70, y0 + 32, 2, 2); }
    } else if (kind === 'tech') {
      r(30, 6, 120, 52, '#252921'); r(34, 10, 112, 44, '#4a8bc2'); r(34, 40, 112, 14, '#2f5f8a'); S.text('NEW ULTRA', 90, y0 + 30, { size: 12, color: '#f4f2e8', align: 'center' });
      for (let t = 0; t < 2; t++) { r(200 + t * 150, 48, 120, 8, '#cfd6dc'); for (let i = 0; i < 5; i++) { r(208 + t * 150 + i * 22, 38, 10, 14, '#252921'); r(209 + t * 150 + i * 22, 39, 8, 11, ['#8fc1e3', '#d94f8a', '#b9d24a', '#f2c94c', '#e07b39'][i]); } }
    } else if (kind === 'cars') {
      r(0, 0, 640, 60, '#9fc3d8'); for (let i = 0; i < 9; i++) r(20 + i * 70, 10 + (i % 3) * 8, 40, 50 - (i % 3) * 8, '#7f9fb4'); for (let i = 0; i < 9; i++) r(i * 72, 0, 3, 62, '#cfd6dc');
      g.fillStyle = '#d8d9cf'; g.beginPath(); g.ellipse(320, y0 + h - 14, 110, 12, 0, 0, Math.PI * 2); g.fill();
      const item = S.scr().sel && SH.findItem(S.scr().sel);
      const show = item && item.kind === 'car' ? item : SH.ITEM['car-super'];
      g.save(); g.translate(320, y0 + h - 22); g.scale(3, 3); A.car(g, 0, 0, show.color, 'right', show.body); g.restore();
    } else if (kind === 'estate') {
      for (let i = 0; i < 5; i++) { r(30 + i * 90, 10, 70, 44, '#f8f7f2'); r(34 + i * 90, 14, 62, 36, i % 2 ? '#8fc1e3' : '#cfe0ea'); A.icon(g, { kind: 'home', tier: i }, 50 + i * 90, y0 + 18, 30); }
      r(500, 46, 110, 10, '#7a5236'); r(510, 56, 6, 8, '#5c3d2a'); r(594, 56, 6, 8, '#5c3d2a');
    } else if (kind === 'market') {
      for (let a = 0; a < 4; a++) { r(20 + a * 120, 10, 100, 50, '#e6e7dc'); for (let s = 0; s < 3; s++) { shelf(g, 20 + a * 120, y0 + 24 + s * 14, 100, '#9a9d92'); for (let i = 0; i < 10; i++) r(22 + a * 120 + i * 10, 17 + s * 14, 7, 7, ['#b8483a', '#d9a441', '#3c7a4a', '#4a8bc2', '#e07b39', '#f4f2e8'][Math.floor(rng() * 6)]); } }
      r(520, 30, 90, 30, '#3f454f'); r(524, 34, 82, 10, '#8fc1e3');
    } else if (kind === 'restaurant' || kind === 'cafe') {
      if (kind === 'cafe') { r(20, 8, 120, 40, '#252921'); S.text('MENU', 80, y0 + 22, { size: 10, color: '#f4f2e8', align: 'center' }); for (let i = 0; i < 3; i++) r(30, 28 + i * 6, 60 + (i % 2) * 20, 2, '#f4f2e899'); r(160, 34, 160, 26, '#5c3d2a'); r(180, 20, 30, 14, '#b9bcc2'); r(184, 24, 22, 6, '#3d4246'); r(240, 26, 60, 10, '#cfe0ea88'); for (let i = 0; i < 4; i++) r(246 + i * 13, 30, 8, 5, '#d9a441'); }
      else { for (let i = 0; i < 4; i++) { r(30 + i * 110, 44, 70, 6, '#f4f2e8'); r(30 + i * 110, 50, 70, 4, '#b8483a'); r(62 + i * 110, 38, 4, 6, '#f2c94c'); } r(500, 10, 120, 30, '#3f3a34'); r(510, 16, 100, 6, '#b9bcc2'); }
      for (let i = 0; i < 6; i++) r(20 + i * 104, 4, 30, 3, '#f2c94c55');
    } else if (kind === 'physio') {
      r(30, 40, 120, 12, '#f4f2e8'); r(34, 52, 6, 10, '#9a9d92'); r(140, 52, 6, 10, '#9a9d92'); r(200, 34, 90, 26, '#8fc1e3'); r(204, 38, 82, 18, '#cfe0ea'); r(320, 8, 50, 40, '#f8f7f2'); r(330, 18, 30, 6, '#2fb38a'); r(342, 12, 6, 18, '#2fb38a');
    } else if (kind === 'barber') {
      for (let i = 0; i < 4; i++) { r(30 + i * 120, 6, 70, 34, '#cfe0ea'); r(32 + i * 120, 8, 66, 30, '#e6f2f2'); r(46 + i * 120, 42, 40, 16, '#b8483a'); r(60 + i * 120, 58, 12, 4, '#3d4246'); }
      r(600, 6, 12, 54, '#f4f2e8'); for (let k = 0; k < 6; k++) r(600, 8 + k * 9, 12, 4, k % 2 ? '#2f5f8a' : '#b8483a');
    } else if (kind === 'bank' || kind === 'agency' || kind === 'tv') {
      if (kind === 'tv') { r(0, 0, 640, h - 28, '#252921'); for (let i = 0; i < 5; i++) { g.fillStyle = '#fff6c833'; g.beginPath(); g.moveTo(80 + i * 120, y0); g.lineTo(40 + i * 120, y0 + h - 28); g.lineTo(120 + i * 120, y0 + h - 28); g.fill(); } r(200, 30, 240, 30, '#5b3a6e'); r(210, 34, 220, 4, '#d9a441'); S.text('MATCH NIGHT LIVE', 320, y0 + 52, { size: 12, color: '#f4f2e8', align: 'center' }); }
      else if (kind === 'bank') { for (let i = 0; i < 6; i++) r(20 + i * 104, 6, 10, 56, '#efe4cf'); r(100, 36, 440, 24, '#7a5236'); r(104, 26, 432, 10, '#cfe0ea55'); }
      else { r(40, 8, 140, 50, '#9fc3d8'); r(44, 12, 132, 42, '#cfe0ea'); for (let i = 0; i < 5; i++) r(240 + i * 40, 20, 24, 30, ['#d9a441', '#b9bcc2', '#b07a4a', '#d9a441', '#b9bcc2'][i]); r(500, 40, 110, 14, '#252921'); }
    }
    keeper(g, kind === 'cars' ? 520 : 580, y0 + h - 6, kind);
    me(g, kind === 'cars' ? 140 : 540, y0 + h - 4);
  }

  // ---------- Catalogue ----------
  function itemsFor(kind, cat) { return SH.itemsFor(kind, cat, S.world().city.country); }
  function cardSub(item) {
    const c = career();
    if (item.kind === 'look') return SH.equipped(c, item) ? 'Current look' : money(SH.priceFor(c, item, fx()));
    if (item.kind === 'use') return money(SH.priceFor(c, item, fx()));
    if (SH.owns(c, item)) return SH.equipped(c, item) ? 'In use' : 'Owned';
    return money(SH.priceFor(c, item, fx()));
  }
  function drawShop() {
    const scr = S.scr(), c = career(), kind = scr.kind, shop = SH.SHOPS[kind];
    const name = kind === 'restaurant' ? S.placeName('restaurant') || 'Restaurant' : shop.name;
    S.ctx().fillStyle = C.paper; S.ctx().fillRect(0, 0, 640, 360);
    S.header(name, () => S.go('world'), `${S.dayName()} ${S.clock(c.world.hour)} · ${money(c.money)}`);
    interior(kind);
    const cats = kind === 'restaurant' ? [['mains', `${L.COUNTRY[S.world().city.country]?.name || ''} menu`]] : shop.cats;
    if (!cats.some(([id]) => id === scr.cat)) scr.cat = cats[0][0];
    const items0 = itemsFor(kind, scr.cat || cats[0][0]), paged = items0.length > PER;
    const tw = Math.min(110, ((paged ? 312 : 400) - (cats.length - 1) * 4) / cats.length);
    cats.forEach(([id, label], i) => S.button('cat-' + id, 12 + i * (tw + 4), 138, tw, 24, label, { size: 10, selected: scr.cat === id, onPress: () => { scr.cat = id; scr.page = 0; scr.sel = null; } }));
    const items = itemsFor(kind, scr.cat);
    const pages = Math.max(1, Math.ceil(items.length / PER)), page = L.clamp(scr.page || 0, 0, pages - 1);
    items.slice(page * PER, page * PER + PER).forEach((item, i) => {
      const x = 12 + (i % 4) * 100, y = 168 + Math.floor(i / 4) * 62;
      const owned = item.kind !== 'use' && item.kind !== 'look' && SH.owns(c, item);
      S.button('item-' + item.id, x, y, 96, 58, '', { selected: scr.sel === item.id, onPress: () => { scr.sel = item.id; } });
      A.icon(S.ctx(), item, x + 32, y + 4, 32);
      S.text(item.name, x + 48, y + 45, { size: 8, color: C.ink, align: 'center', max: 90 });
      S.text(cardSub(item), x + 48, y + 55, { size: 8, color: owned ? C.accent : '#a87b1c', align: 'center', max: 90 });
      if (owned) S.text('✓', x + 88, y + 12, { size: 10, color: C.accent, align: 'right' });
    });
    if (pages > 1) {
      S.button('page-prev', 330, 138, 38, 24, '◀', { size: 10, disabled: page === 0, onPress: () => { scr.page = page - 1; } });
      S.button('page-next', 372, 138, 38, 24, '▶', { size: 10, disabled: page === pages - 1, onPress: () => { scr.page = page + 1; } });
    }
    if (!scr.sel && items.length) scr.sel = items[0].id;
    detail(items.find(i => i.id === scr.sel) || items[0]);
  }
  function detail(item) {
    const c = career(), x = 420, y = 138, w = 208, h = 214, g = S.ctx();
    S.panel(x, y, w, h);
    if (!item) return;
    A.icon(g, item, x + 12, y + 10, 48);
    S.text(item.name, x + 68, y + 24, { size: 11, color: C.ink, max: w - 76 });
    S.text(money(SH.priceFor(c, item, fx())) + (item.weekly ? ` + ${money(item.weekly)}/wk` : ''), x + 68, y + 40, { size: 11, color: '#a87b1c', max: w - 76 });
    if ((fx().shopDiscount || 0) > 0 && item.price) S.text(`${Math.round(fx().shopDiscount * 100)}% Fame discount`, x + 68, y + 52, { size: 8, color: C.accent });
    let ty = S.wrapText(item.desc || '', x + 12, y + 74, w - 24, 11, { size: 9, color: C.muted, maxLines: 4 });
    const lines = [];
    if (item.fx && Object.keys(item.fx).length) lines.push([StrikerTrees.describe(item.fx), C.accent]);
    if (item.use) { const u = item.use; lines.push([[u.energy ? `+${u.energy} energy` : '', u.form ? `${u.form > 0 ? '+' : ''}${u.form} form` : '', `${item.minutes || 10} min`].filter(Boolean).join(' · '), u.form < 0 ? C.bad : C.good]); }
    if (item.style) lines.push([`Style +${item.style}`, '#d94f8a']);
    if (item.kind === 'car') lines.push([`Top speed ${Math.round(item.speed * 100)}%`, C.ink]);
    if (item.kind === 'home') lines.push([`In ${S.world().city.name}`, C.ink]);
    if (item.slot) lines.push([`Slot: ${({ top: 'top', bottom: 'bottom', shoes: 'shoes', hat: 'hat', glasses: 'eyewear', watch: 'watch', chain: 'neck' })[item.slot]}`, C.muted]);
    lines.forEach(([t, col], i) => S.text(t, x + 12, ty + 4 + i * 12, { size: 9, color: col, max: w - 24 }));
    const reason = SH.blockReason(c, item, fx());
    const owned = item.kind !== 'use' && item.kind !== 'look' && SH.owns(c, item);
    const timeNeed = (item.minutes || 0) / 60;
    const timeBlock = timeNeed ? S.blockReason(timeNeed) : '';
    if (owned) {
      const can = ['wear', 'boots', 'car'].includes(item.kind) || item.acc;
      const on = SH.equipped(c, item);
      S.button('equip', x + 12, y + h - 46, w - 24, 36, !can ? 'Owned' : on ? (item.kind === 'wear' && ['hat', 'glasses', 'watch', 'chain'].includes(item.slot) ? 'Take off' : 'Wearing') : item.kind === 'car' ? 'Use this car' : 'Wear', { primary: can && !on, disabled: !can || (on && !(item.kind === 'wear' && ['hat', 'glasses', 'watch', 'chain'].includes(item.slot))), onPress: () => { SH.toggle(c, item); S.save(); } });
    } else {
      const label = item.kind === 'use' ? (S.scr().kind === 'physio' ? 'Book' : 'Buy and eat') : item.kind === 'look' ? 'Get it done' : item.kind === 'home' ? (item.mode === 'buy' ? 'Buy home' : 'Rent') : 'Buy';
      const block = reason || timeBlock;
      S.button('buy', x + 12, y + h - 46, w - 24, 36, label, { primary: !block, disabled: !!block, sub: block || money(SH.priceFor(c, item, fx())), onPress: () => buy(item) });
    }
  }
  function buy(item) {
    const c = career();
    const res = SH.buy(c, item, fx());
    if (!res.ok) { S.toast(res.text); return; }
    if (res.minutes) S.spend(res.minutes / 60);
    if (res.use) {
      const max = L.maxEnergy(c);
      if (res.use.energy) c.world.energy = L.clamp(c.world.energy + res.use.energy, 0, max);
      if (res.use.form) c.form = L.clamp(c.form + res.use.form, 0, 100);
      OGAudio.play('eat');
      S.toast(`${res.text} · energy ${Math.round(c.world.energy)}${res.use.form ? ` · form ${c.form}` : ''}`);
    } else { OGAudio.play('success'); S.toast(res.text); }
    if (item.kind === 'car') S.placeCar();
    S.save();
  }

  // ---------- Home ----------
  function drawHome() {
    const c = career(), g = S.ctx(), home = SH.homeOf(c), tier = SH.HOMES.indexOf(SH.HOMES.find(h => h.name === home.name));
    const wallC = ['#d9c3a0', '#efe4cf', '#e6e9ec', '#f3efe4', '#f0d9a8'][tier] || '#efe4cf';
    g.fillStyle = C.paper; g.fillRect(0, 0, 640, 360);
    S.header(home.name + (home.owned ? ' · owned' : tier ? ' · rented' : ''), () => S.go('world'), `${S.dayName()} ${S.clock(c.world.hour)} · energy ${Math.round(c.world.energy)}/${L.maxEnergy(c)}`);
    // Room
    g.fillStyle = wallC; g.fillRect(0, 40, 640, 150);
    g.fillStyle = A.darker(wallC, .85); g.fillRect(0, 150, 640, 2);
    g.fillStyle = ['#9c6b55', '#b8a58a', '#cfd6dc', '#d9cfbb', '#efe4cf'][tier]; g.fillRect(0, 152, 640, 38);
    const hour = c.world.hour, nightSky = hour >= 20 || hour < 7;
    const win = (x, w) => { g.fillStyle = '#f8f7f2'; g.fillRect(x - 3, 54, w + 6, 76); g.fillStyle = nightSky ? '#26365e' : '#8fc1e3'; g.fillRect(x, 57, w, 70); g.fillStyle = nightSky ? '#3f4a64' : '#7f9fb4'; for (let i = 0; i < w / 14; i++) g.fillRect(x + i * 14 + 2, 92 - (i % 3) * 10, 10, 35 + (i % 3) * 10); if (nightSky) { g.fillStyle = '#f5d98a'; for (let i = 0; i < w / 10; i++) g.fillRect(x + 4 + i * 10, 100 + (i % 3) * 6, 2, 2); } };
    win(40, tier >= 3 ? 180 : 70);
    if (tier >= 2) win(tier >= 3 ? 260 : 150, 70);
    // Bed
    const bx = 430; g.fillStyle = '#7a5236'; g.fillRect(bx, 130, 160, 40); g.fillStyle = '#f4f2e8'; g.fillRect(bx + 4, 126, 152, 18); g.fillStyle = ['#2f6b5e', '#26365e', '#b8483a', '#5b3a6e', '#d9a441'][tier]; g.fillRect(bx + 40, 124, 116, 22); g.fillStyle = '#f8f7f2'; g.fillRect(bx + 8, 120, 26, 10);
    // TV and sofa
    g.fillStyle = '#252921'; g.fillRect(250, 72, tier >= 2 ? 110 : 70, 46); g.fillStyle = nightSky ? '#4a8bc2' : '#3f454f'; g.fillRect(254, 76, tier >= 2 ? 102 : 62, 38);
    g.fillStyle = ['#7a7f86', '#3f454f', '#26365e', '#7a1f2b', '#f4f2e8'][tier]; g.fillRect(250, 150, 120, 26); g.fillRect(246, 140, 10, 36); g.fillRect(364, 140, 10, 36);
    // Trophy shelf
    g.fillStyle = '#5c3d2a'; g.fillRect(40, 140, 150, 4);
    c.trophies.slice(-6).forEach((t, i) => { g.fillStyle = '#d9a441'; g.fillRect(48 + i * 24, 124, 10, 12); g.fillRect(44 + i * 24, 120, 18, 4); g.fillRect(50 + i * 24, 136, 6, 4); });
    if (!c.trophies.length) S.text('Trophy shelf (empty)', 115, 156, { size: 8, color: '#5c3d2a', align: 'center' });
    for (let i = 0; i < Math.min(5, c.intl.caps); i++) { g.fillStyle = S.nation()[i % 2]; g.fillRect(44 + i * 12, 104, 8, 8); }
    if (tier >= 4) { g.fillStyle = '#5a9cc2'; g.fillRect(0, 176, 200, 14); g.fillStyle = '#9fd0e8'; g.fillRect(10, 178, 60, 2); }
    me(g, 210, 186);
    // Actions
    S.panel(12, 198, 616, 154);
    S.text(home.desc || 'Your place.', 28, 220, { size: 11, color: C.muted, max: 580 });
    S.text(`Max energy ${L.maxEnergy(c)}${home.energy ? ` (+${home.energy} from your home)` : ''} · style ${SH.styleScore(c)}`, 28, 236, { size: 10, color: C.accent, max: 580 });
    const md = S.isMatchDay();
    const opts = [
      ['sleep', 'Sleep', md ? 'Miss the match!' : 'Until 08:00 · full energy', () => S.sleep('home'), !md],
      ['nap', 'Power nap', S.blockReason(1) || '1 h · +15 energy', () => { S.spend(1); c.world.energy = Math.min(L.maxEnergy(c), c.world.energy + 15); S.save(); S.toast(`Refreshed · energy ${Math.round(c.world.energy)}`); }, false, !!S.blockReason(1)],
      ['cook', 'Cook a healthy meal', S.blockReason(1) || '1 h · +18 energy · +2 form', () => { if (c.world.daily.cook) { S.toast('Already cooked today'); return; } c.world.daily.cook = true; S.spend(1); c.world.energy = Math.min(L.maxEnergy(c), c.world.energy + 18); c.form = L.clamp(c.form + 2, 0, 100); S.save(); OGAudio.play('eat'); S.toast('Chicken, rice and greens · +2 form'); }, false, !!S.blockReason(1) || !!c.world.daily.cook],
      ['wardrobe', 'Wardrobe', 'Clothes and match kit', () => S.go('wardrobe', { back: 'home' })],
      ['games', tier >= 1 ? 'Play video games' : 'Watch TV', S.blockReason(1) || '1 h · relax · +2 form', () => { if (c.world.daily.games) { S.toast('Enough screen time today'); return; } c.world.daily.games = true; S.spend(1); c.form = L.clamp(c.form + 2, 0, 100); S.save(); S.toast('You switch off for an hour · +2 form'); }, false, !!S.blockReason(1) || !!c.world.daily.games],
      ['leave', 'Go outside', '', () => S.go('world')]
    ];
    opts.forEach(([id, label, sub, fn, primary, disabled], i) => S.button('home-' + id, 28 + (i % 3) * 198, 250 + Math.floor(i / 3) * 50, 188, 44, label, { sub, primary, disabled, onPress: fn }));
  }

  // ---------- Bank (branch) ----------
  function drawBankHall() {
    const c = career(), l = c.life, pay = L.weeklyIncome(c);
    S.ctx().fillStyle = C.paper; S.ctx().fillRect(0, 0, 640, 360);
    S.header('Bank', () => S.go('world'), money(c.money));
    interior('bank', 70);
    S.panel(12, 118, 300, 234);
    S.text('Current account', 26, 140, { size: 10, color: C.muted }); S.text(money(c.money), 26, 164, { size: 20, color: C.ink });
    S.text('Savings (1% interest each week)', 26, 186, { size: 10, color: C.muted }); S.text(money(l.savings), 26, 208, { size: 20, color: C.accent });
    [100, 1000, 10000, 100000].forEach((a, i) => {
      S.button('dep-' + i, 26 + i * 70, 222, 64, 26, `+${a >= 1000 ? a / 1000 + 'k' : a}`, { size: 9, disabled: c.money < a, onPress: () => { SH.deposit(c, a); S.save(); } });
      S.button('wd-' + i, 26 + i * 70, 252, 64, 26, `−${a >= 1000 ? a / 1000 + 'k' : a}`, { size: 9, disabled: l.savings < a, onPress: () => { SH.withdraw(c, a); S.save(); } });
    });
    S.button('dep-all', 26, 284, 134, 26, 'Save everything', { size: 9, disabled: c.money <= 0, onPress: () => { SH.deposit(c, c.money); S.save(); } });
    S.button('wd-all', 166, 284, 134, 26, 'Withdraw all', { size: 9, disabled: l.savings <= 0, onPress: () => { SH.withdraw(c, l.savings); S.save(); } });
    S.text(`Weekly in: ${money(pay.wage + pay.sponsor + pay.interest)} · out: ${money(pay.rent + pay.agentFee)}`, 26, 330, { size: 9, color: C.muted, max: 276 });
    S.panel(320, 118, 308, 234);
    S.text('Statement', 334, 140, { size: 11, color: C.ink });
    l.tx.slice(0, 16).forEach((t, i) => { S.text(`${t.when} · ${t.label}`, 334, 158 + i * 12, { size: 9, color: C.ink, max: 210 }); S.text(money(t.amount), 616, 158 + i * 12, { size: 9, color: t.amount < 0 ? C.bad : C.good, align: 'right' }); });
    if (!l.tx.length) S.text('No transactions yet.', 334, 160, { size: 9, color: C.muted });
  }

  // ---------- Sports agency ----------
  function drawAgency() {
    const c = career(), l = c.life;
    S.ctx().fillStyle = C.paper; S.ctx().fillRect(0, 0, 640, 360);
    S.header('Sports agency', () => S.go('world'), `Reputation ${c.rep} · ${money(c.money)}`);
    interior('agency', 70);
    S.text(l.agent ? `Represented by ${SH.AGENTS[l.agent].name}.` : 'You have no agent. An agent finds clubs abroad and negotiates better wages.', 16, 128, { size: 10, color: C.ink, max: 610 });
    Object.entries(SH.AGENTS).forEach(([id, a], i) => {
      const x = 12 + i * 208, y = 140, mine = l.agent === id;
      S.panel(x, y, 200, 172, { fill: mine ? C.tint : C.card, stroke: mine ? C.accent : C.line });
      S.text(a.name, x + 12, y + 20, { size: 11, color: C.ink, max: 176 });
      S.wrapText(a.desc, x + 12, y + 36, 176, 11, { size: 9, color: C.muted, maxLines: 2 });
      [[`Commission ${Math.round(a.cut * 100)}% of wages`, C.ink], [StrikerTrees.describe(a.fx), C.accent], [`Scouting reach +${a.reach}`, C.ink], [`Signing fee ${money(a.fee)}`, C.ink], [`Needs ${a.rep} reputation`, c.rep >= a.rep ? C.good : C.bad]]
        .forEach(([t, col], k) => S.text(t, x + 12, y + 70 + k * 13, { size: 9, color: col, max: 176 }));
      const reason = mine ? 'Your agent' : c.rep < a.rep ? `Needs ${a.rep} reputation` : c.money < a.fee ? `Needs ${money(a.fee)}` : '';
      S.button('agent-' + id, x + 12, y + 132, 176, 32, mine ? 'Signed' : 'Sign', { primary: !reason, disabled: !!reason, sub: reason, onPress: () => { if (SH.signAgent(c, id)) { OGAudio.play('success'); S.phone.send('agent', `Welcome to ${a.name}. I will find you the best deals.`); S.save(); } } });
    });
    S.button('agency-talk', 428, 318, 200, 32, 'Talk to clubs ▶', { size: 11, primary: !!l.agent, onPress: () => S.go('clubs', { from: { name: 'agency' }, page: 0 }) });
    if (l.agent) S.button('release', 12, 318, 200, 32, 'Release your agent', { size: 11, onPress: () => { l.agent = null; S.save(); S.toast('You now represent yourself'); } });
  }

  // ---------- TV studio interviews ----------
  function questions() {
    const c = career(), last = c.league.results.filter(r => r.home === c.club || r.away === c.club).slice(-1)[0];
    const won = last && ((last.home === c.club && last.hg > last.ag) || (last.away === c.club && last.ag > last.hg));
    const lost = last && ((last.home === c.club && last.hg < last.ag) || (last.away === c.club && last.ag < last.hg));
    const fame = (fx().interviewBoost || 0) > 0;
    const club = S.myTeam().name;
    const q = [];
    q.push([last ? (won ? 'A big win last week. What made the difference?' : lost ? 'A tough defeat last time. What went wrong?' : 'A draw last time out. Fair result?') : 'How are you settling in?', [
      ['Credit to the whole team', { rep: 2, form: 1 }], ['I was the best player out there', { followers: 300, rep: -2 }], fame ? ['Hard work all week. The fans deserve it', { rep: 4, followers: 150 }] : ['No comment', { }]]]);
    q.push([c.offers.length ? 'Other clubs are watching you. Will you leave?' : `Are you happy at ${club}?`, [
      ['I only think about this club', { rep: 3 }], ['Never say never', { followers: 200, form: -2 }], ['Ask my agent', { followers: 100 }]]]);
    q.push(['What is your target this season?', [
      [`Win the league with ${club}`, { rep: 2 }], [`Score ${Math.max(10, c.seasonStats.goals + 8)} goals`, { followers: 250 }], ['Improve every single week', { form: 3 }]]]);
    return q;
  }
  function drawTV() {
    const c = career(), scr = S.scr(), key = `${c.season}:${c.week}`;
    S.ctx().fillStyle = C.paper; S.ctx().fillRect(0, 0, 640, 360);
    S.header('TV studio', () => S.go('world'), `${compactNum(c.life.followers)} followers`);
    interior('tv', 92);
    if (c.life.interview === key && !scr.q) {
      S.panel(80, 150, 480, 120);
      S.text('That is a wrap!', 100, 180, { size: 16, color: C.ink });
      S.wrapText('You have done your interview this week. Come back next week; the producers love a good story.', 100, 202, 440, 13, { size: 10, color: C.muted });
      S.button('tv-leave', 400, 230, 140, 32, 'Leave', { primary: true, onPress: () => S.go('world') });
      return;
    }
    const qs = scr.qs ||= questions();
    scr.q ||= 0;
    if (scr.q >= qs.length) {
      S.panel(80, 150, 480, 120);
      S.text('Interview done', 100, 180, { size: 16, color: C.ink });
      S.text(scr.summary || '', 100, 202, { size: 10, color: C.accent, max: 440 });
      S.button('tv-leave', 400, 230, 140, 32, 'Leave', { primary: true, onPress: () => S.go('world') });
      return;
    }
    const [question, answers] = qs[scr.q];
    S.panel(12, 140, 616, 212);
    S.text(`Question ${scr.q + 1} of ${qs.length}`, 28, 162, { size: 10, color: C.orange });
    S.wrapText(question, 28, 182, 580, 16, { size: 14, color: C.ink, maxLines: 2 });
    answers.forEach(([label, eff], i) => S.button('answer-' + i, 28, 216 + i * 42, 584, 36, label, { align: 'left', sub: Object.entries(eff).map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${k}`).join(' · ') || 'Safe answer', onPress: () => {
      if (scr.q === 0) { S.spend(1); c.life.interview = key; }
      if (eff.rep) c.rep = L.clamp(c.rep + eff.rep, 0, 1000);
      if (eff.form) c.form = L.clamp(c.form + eff.form, 0, 100);
      if (eff.followers) c.life.followers = Math.max(0, c.life.followers + Math.round(eff.followers * (1 + (fx().followerBoost || 0))));
      scr.total ||= {}; for (const [k, v] of Object.entries(eff)) scr.total[k] = (scr.total[k] || 0) + v;
      scr.q++;
      if (scr.q >= qs.length) { const fee = 150 + Math.round(c.rep * 2); c.money += fee; L.logMoney(c, 'TV appearance', fee); scr.summary = `Appearance fee ${money(fee)} · ` + Object.entries(scr.total).map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${k}`).join(' · '); OGAudio.play('success'); }
      S.save();
    } }));
  }
  const compactNum = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n);

  // ---------- Wardrobe ----------
  const SLOTS = [['top', 'Top'], ['bottom', 'Bottom'], ['shoes', 'Shoes'], ['hat', 'Hat'], ['glasses', 'Eyewear'], ['watch', 'Watch'], ['chain', 'Neck']];
  function drawWardrobe() {
    const c = career(), scr = S.scr(), g = S.ctx(), l = c.life;
    S.menuBg();
    S.header('Wardrobe', () => S.go(scr.back === 'home' ? 'home' : scr.back === 'world' ? 'world' : 'phone', { focus: 'app-wardrobe' }), `Style ${SH.styleScore(c)}`);
    const tabs = [['outfit', 'Street clothes'], ['kit', 'Match kit'], ['boots', 'Boots']];
    scr.tab ||= 'outfit';
    tabs.forEach(([id, label], i) => S.button('wtab-' + id, 12 + i * 128, 46, 124, 28, label, { size: 11, selected: scr.tab === id, onPress: () => { scr.tab = id; scr.slot = null; } }));
    g.save(); S.rr(12, 82, 180, 270, 10); g.clip(); A.turf(g, 12, 82, 180, 270, 24); g.restore();
    if (scr.tab === 'outfit') {
      A.portrait(g, 54, 92, 6, c.look, S.kitNow(), {}, S.nation(), S.outfit());
      g.save(); g.translate(102, 340); g.scale(3, 3); A.walker(g, 0, 0, c.look, S.kitNow(), {}, ['down', 'right', 'up', 'left'][Math.floor(S.now() * .8) % 4], 0, S.nation(), undefined, S.outfit()); g.restore();
      SLOTS.forEach(([slot, label], i) => {
        const id = l.outfit[slot], item = id ? SH.ITEM[id] : null, y = 82 + i * 38;
        S.button('slot-' + slot, 200, y, 200, 34, '', { selected: scr.slot === slot, onPress: () => { scr.slot = slot; scr.page = 0; } });
        if (item) A.icon(g, item, 206, y + 3, 28);
        S.text(label, 240, y + 14, { size: 9, color: C.muted });
        S.text(item ? item.name : 'None', 240, y + 27, { size: 10, color: C.ink, max: 154 });
      });
      const slot = scr.slot || 'top';
      const owned = SH.ITEMS.filter(it => it.kind === 'wear' && it.slot === slot && l.owned[it.id]);
      S.panel(408, 82, 220, 270);
      S.text(`Your ${SLOTS.find(s => s[0] === slot)[1].toLowerCase()}`, 420, 102, { size: 11, color: C.ink });
      if (['hat', 'glasses', 'watch', 'chain'].includes(slot)) S.button('none', 420, 110, 196, 24, 'Wear nothing', { size: 10, selected: !l.outfit[slot], onPress: () => { l.outfit[slot] = null; S.save(); } });
      // Six to a page: legends' street wear (D43) makes the lists longer.
      const pages = Math.max(1, Math.ceil(owned.length / 6)), page = Math.min(scr.page || 0, pages - 1);
      owned.slice(page * 6, page * 6 + 6).forEach((it, i) => S.button('own-' + it.id, 420, 138 + i * 30, 196, 26, it.name, { size: 9, align: 'left', pad: 34, selected: l.outfit[slot] === it.id, sub: it.legend ? 'Specialty' : '', subColor: '#a8781f', onPress: () => { l.outfit[slot] = it.id; S.save(); } }) && A.icon(g, it, 424, 139 + i * 30, 24));
      if (pages > 1) {
        S.button('own-prev', 420, 320, 44, 24, '‹', { size: 12, disabled: page === 0, onPress: () => { scr.page = page - 1; } });
        S.text(`${page + 1} / ${pages}`, 518, 336, { size: 9, color: C.muted, align: 'center' });
        S.button('own-next', 572, 320, 44, 24, '›', { size: 12, disabled: page >= pages - 1, onPress: () => { scr.page = page + 1; } });
      }
      if (!owned.length) S.wrapText('Nothing yet. Shop at Atelier (clothes) or Lumière (watches and chains).', 420, 150, 196, 12, { size: 9, color: C.muted });
    } else if (scr.tab === 'kit') {
      const acc = S.equippedAcc();
      A.portrait(g, 54, 92, 6, c.look, S.kitNow(), acc, S.nation());
      A.runner(g, 102, 340, 4, c.look, S.kitNow(), acc, OG.reducedMotion.matches ? -1 : (S.now() * 6) % 4, c.look.foot === 'Left' ? -1 : 1, S.nation());
      const owned = L.ownedAccessories(c);
      Object.entries(L.ACCESSORIES).forEach(([key, name], i) => {
        const has = owned.has(key), on = has && c.acc[key];
        S.button('acc-' + key, 200 + (i % 2) * 214, 82 + Math.floor(i / 2) * 44, 208, 40, name, { size: 10, selected: on, disabled: !has, sub: has ? (on ? 'Wearing · tap to remove' : 'Tap to wear') : 'Unlock in the skill trees', onPress: () => { c.acc[key] = !c.acc[key]; S.save(); } });
      });
    } else {
      A.runner(g, 102, 300, 5, c.look, S.kitNow(), {}, -1, 1, S.nation());
      // Up to 15 pairs (10 sold at Pro Sport, 5 from legends' trees): compact rows past 12.
      const pairs = c.boots.slice().sort((a, b) => a - b), rh = pairs.length > 12 ? 53 : 66;
      pairs.forEach((b, i) => {
        const item = SH.ITEM['boots-' + b], on = c.look.boots === b, bx = 200 + (i % 3) * 142, by = 82 + Math.floor(i / 3) * rh;
        S.button('boot-' + b, bx, by, 136, rh - 6, '', { selected: on, onPress: () => { c.look.boots = b; S.save(); } });
        A.icon(g, item, bx + 6, by + 4, rh > 60 ? 32 : 26);
        S.text(item.name, bx + 40, by + 16, { size: 9, color: C.ink, max: 92 });
        S.text(on ? 'Wearing' : item.legend ? 'Specialty' : 'Tap to wear', bx + 40, by + 29, { size: 8, color: on ? C.accent : item.legend ? '#a8781f' : C.muted });
        if (Object.keys(item.fx).length) S.text(StrikerTrees.describe(item.fx), bx + 6, by + rh - 14, { size: 8, color: C.accent, max: 128 });
      });
      if (pairs.length <= 12) S.text('More boots at Pro Sport.', 200, 344, { size: 9, color: C.muted });
    }
  }
  return { drawShop, drawHome, drawBankHall, drawAgency, drawTV, drawWardrobe, interior };
};
if (typeof module !== 'undefined') module.exports = StrikerStores;
