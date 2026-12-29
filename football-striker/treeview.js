/* Football Striker skill-tree screen: the Skills app's nine trees on a pannable board with a detail
   panel. The same board, dark and with no tabs, is each legend's own tree (D43), opened from the
   Specialties screen ('legendtree': scr.legend is the legend's id, scr.tab its tree 'lg:<id>'). */
const StrikerTreeView = S => {
  const { L, A, C } = S;
  const TR = StrikerTrees;
  const VX = 12, VY = 82, VW = 440, VH = 270; // viewport
  const COL = 100, ROW = 40, NW = 90, NH = 30, LEFT = 78;
  const legendMode = () => !!S.scr().legend;
  const top = () => legendMode() ? 18 : 26;
  const pos = node => [LEFT + node.x * COL, top() + node.y * ROW];
  // Colours: the light Skills app, or a dark board in the legend's colour.
  function theme() {
    if (!legendMode()) return {
      board: '#f1efe6', dot: '#dedfd4', band: '#e9e7dc', label: C.muted, link: '#b9bcb0', linkDone: C.accent,
      done: C.accent, doneStroke: C.accentDark, ready: '#fffdf7', restricted: '#e6e2d6', idle: '#efefe8', idleStroke: '#cfcfc4',
      inkDone: C.chalk, inkLocked: '#8b8e84', ink: C.ink, subDone: '#cfe5dc', subReady: '#a87b1c', sub: '#9a9d92',
      panel: C.card, panelStroke: C.line, title: C.ink, muted: C.muted, accent: C.accent, good: C.good, bad: C.bad, chip: C.ink
    };
    const col = L.LG.LEGEND[S.scr().legend].color;
    return {
      board: '#1a1e24', dot: '#2a3038', band: '#1f242b', label: '#8f98a3', link: '#3a414b', linkDone: col,
      done: A.darker(col, .8), doneStroke: A.mix(col, '#ffffff', .3), ready: '#2c333d', restricted: '#22262d', idle: '#22272e', idleStroke: '#343b45',
      inkDone: '#fbfaf5', inkLocked: '#6f7882', ink: '#e9e7de', subDone: A.mix(col, '#ffffff', .6), subReady: '#e2b84f', sub: '#7d8691',
      panel: '#22262d', panelStroke: '#343a43', title: '#f1efe6', muted: '#9aa3ad', accent: '#4fd1c5', good: '#6fcf8f', bad: '#e5806f', chip: '#15181d'
    };
  }
  function nodesFor(tab) {
    const t = L.trees(S.career());
    return { nodes: t.nodes.filter(n => n.tree === tab), rows: t.rows[tab] || [] };
  }
  function extent(nodes) {
    let w = 0, h = 0;
    for (const n of nodes) { const [x, y] = pos(n); w = Math.max(w, x + NW + 16); h = Math.max(h, y + NH + 16); }
    return [w, h];
  }
  function clampPan(scr, nodes) {
    const [w, h] = extent(nodes);
    scr.panX = L.clamp(scr.panX || 0, 0, Math.max(0, w - VW));
    scr.panY = L.clamp(scr.panY || 0, 0, Math.max(0, h - VH));
  }
  // Keep a node in view (keyboard focus or selection).
  function reveal(scr, node, nodes) {
    const [x, y] = pos(node);
    if (x - scr.panX < 8) scr.panX = x - 8;
    if (x + NW - scr.panX > VW - 8) scr.panX = x + NW - VW + 8;
    if (y - scr.panY < top()) scr.panY = y - top();
    if (y + NH - scr.panY > VH - 8) scr.panY = y + NH - VH + 8;
    clampPan(scr, nodes);
  }
  const progress = nodes => `${nodes.filter(n => S.career().unlocked[n.id]).length}/${nodes.length}`;
  function stateOf(node) {
    const c = S.career();
    if (c.unlocked[node.id]) return 'done';
    if (node.restricted) return 'restricted';
    const reason = L.lockReason(c, node);
    if (!reason) return 'ready';
    if (/skill point/.test(reason)) return 'poor';
    return 'locked';
  }
  // The shop item a legend's node gives (street wear, memorabilia or boots).
  const itemOf = n => n.item ? S.SH.ITEM[n.item] : n.kind === 'boots' ? S.SH.ITEM['boots-' + n.boots] : null;
  // A dark-board button: S.button for the hit area and focus ring, painted here.
  function darkButton(id, x, y, w, h, label, o = {}) {
    const g = S.ctx(), col = L.LG.LEGEND[S.scr().legend].color;
    S.button(id, x, y, w, h, '', { dark: true, disabled: o.disabled, onPress: o.onPress });
    S.rr(x, y, w, h, 7);
    g.fillStyle = o.disabled ? '#2a2f37' : o.primary ? col : '#323843'; g.fill();
    g.strokeStyle = o.disabled ? '#3a414b' : o.primary ? A.mix(col, '#ffffff', .3) : '#4a525e'; g.lineWidth = 1; g.stroke();
    const ink = o.disabled ? '#7d8691' : '#fbfaf5';
    S.text(label, x + w / 2, o.sub ? y + h / 2 - 1 : y + h / 2 + 4, { size: o.size || 11, color: ink, align: 'center', max: w - 12 });
    if (o.sub) S.text(o.sub, x + w / 2, y + h / 2 + 10, { size: 8, color: o.disabled ? '#6f7882' : '#e8e6dccc', align: 'center', max: w - 12 });
  }
  function draw() {
    const scr = S.scr(), c = S.career(), g = S.ctx(), th = theme(), dark = legendMode();
    const back = () => dark ? S.go('legends', { pick: scr.legend, ...(scr.from || {}) }) : scr.back === 'world' ? S.go('world') : scr.back === 'legends' ? S.go('legends') : S.go('phone', { focus: 'app-skills' });
    const spText = `${c.sp} skill point${c.sp === 1 ? '' : 's'} · level ${c.level}`;
    if (dark) {
      const l = L.LG.LEGEND[scr.legend];
      scr.tab = 'lg:' + l.id;
      g.fillStyle = '#121418'; g.fillRect(0, 0, 640, 360);
      S.header(`${l.title} · skill tree`, back, spText);
      // The banner: emblem, who it is, how far you are.
      const { nodes } = nodesFor(scr.tab), open = L.LG.isOpen(c.legends, l.id), lv = L.LG.level(c.legends, l.id);
      S.panel(12, 46, 616, 30, { fill: '#1c2026', stroke: '#2c323a', radius: 7 });
      if (typeof StrikerPsIcons !== 'undefined') StrikerPsIcons.draw(g, 'lg:' + l.id, 18, 49, 1.5, l.color, { dim: !open });
      S.text(`Inspired by ${l.name}`, 48, 60, { size: 10, color: th.accent });
      S.text(open ? `Mastery ${lv}/5${c.legends.active === l.id ? ' · active' : ''}` : `Locked: complete ${l.short}'s challenges first`, 48, 71, { size: 8, color: open ? th.muted : '#e2b84f' });
      S.text(`${progress(nodes)} unlocked`, 620, 65, { size: 10, color: th.title, align: 'right' });
      S.text('Q / E: another legend', 520, 65, { size: 8, color: '#6f7882', align: 'right' });
    } else {
      S.menuBg();
      S.header('Skill trees', back, spText);
      const tabs = TR.TREE_LIST;
      const tw = (616 - (tabs.length - 1) * 4) / tabs.length;
      tabs.forEach(([id, label], i) => {
        const { nodes } = nodesFor(id);
        const ready = nodes.some(n => stateOf(n) === 'ready');
        S.button('tab-' + id, 12 + i * (tw + 4), 46, tw, 30, label, { size: 11, selected: scr.tab === id, sub: nodes.length ? progress(nodes) : '–', onPress: () => { scr.tab = id; scr.sel = null; scr.panX = 0; scr.panY = 0; } });
        if (ready) { g.fillStyle = C.gold; g.beginPath(); g.arc(12 + i * (tw + 4) + tw - 7, 52, 3, 0, Math.PI * 2); g.fill(); }
      });
    }
    const { nodes, rows } = nodesFor(scr.tab);
    clampPan(scr, nodes);
    // Viewport
    S.panel(VX, VY, VW, VH, { fill: th.board, stroke: dark ? '#2c323a' : undefined, radius: 8 });
    g.save(); S.rr(VX, VY, VW, VH, 8); g.clip();
    const ox = VX - scr.panX, oy = VY - scr.panY;
    // Dotted grid
    g.fillStyle = th.dot;
    for (let x = (ox % 20 + 20) % 20; x < VW; x += 20) for (let y = (oy % 20 + 20) % 20; y < VH; y += 20) g.fillRect(VX + x, VY + y, 1, 1);
    // Row bands and labels
    rows.forEach(([label, r], i) => {
      const y = oy + top() + r * ROW - 5;
      if (i % 2 === 0) { g.fillStyle = th.band; g.fillRect(VX, y, VW, (rows[i + 1] ? rows[i + 1][1] - r : 1.2) * ROW); }
      S.text(label, ox + 8, y + 20, { size: dark ? 9 : 10, color: th.label, max: LEFT - 12 });
    });
    if (scr.tab === 'moves') for (let s = 1; s <= 5; s++) { const x = ox + LEFT + (s - 1) * COL; S.text('★'.repeat(s), x + NW / 2, VY + 13, { size: 10, color: '#a87b1c', align: 'center' }); S.text(`Lv ${L.MOVE_LEVEL[s]}`, x + NW / 2, VY + 22, { size: 8, color: C.muted, align: 'center' }); }
    // Links
    for (const n of nodes) for (const id of n.req.nodes || []) {
      const from = nodes.find(m => m.id === id);
      if (!from) continue;
      const [ax, ay] = pos(from), [bx, by] = pos(n);
      const done = c.unlocked[from.id];
      g.strokeStyle = done ? th.linkDone : th.link; g.lineWidth = 2;
      g.beginPath(); g.moveTo(ox + ax + NW, oy + ay + NH / 2); const mx = ox + (ax + NW + bx) / 2; g.lineTo(mx, oy + ay + NH / 2); g.lineTo(mx, oy + by + NH / 2); g.lineTo(ox + bx, oy + by + NH / 2); g.stroke();
    }
    if (!nodes.length) {
      S.text('No club tree yet', VX + 24, VY + 60, { size: 16, color: C.ink });
      S.wrapText('Sign a professional contract to open a club tree. Every club has a playing style (Possession, High Press, Counter-Attack, Fortress, Flair, Direct) with two branches and club-life perks. Points spent here come back if you transfer.', VX + 24, VY + 86, VW - 48, 14, { size: 11, color: C.muted });
    }
    const pulse = OG.reducedMotion.matches ? 1 : .6 + Math.sin(S.now() * 4) * .4;
    for (const n of nodes) {
      const [nx, ny] = pos(n), x = ox + nx, y = oy + ny;
      if (x + NW < VX || x > VX + VW || y + NH < VY + (dark ? 4 : 18) || y > VY + VH) continue;
      const st = stateOf(n), sel = scr.sel === n.id;
      const fill = st === 'done' ? th.done : st === 'ready' ? th.ready : st === 'restricted' ? th.restricted : th.idle;
      S.button('node-' + n.id, x, y, NW, NH, '', { radius: 7, onPress: () => press(n), noFocusRing: false });
      S.rr(x, y, NW, NH, 7); g.fillStyle = fill; g.fill();
      g.strokeStyle = sel ? C.orange : st === 'ready' ? C.gold : st === 'done' ? th.doneStroke : th.idleStroke; g.lineWidth = sel ? 2 : st === 'ready' ? 1 + pulse : 1; g.stroke();
      if (st === 'restricted') { g.save(); S.rr(x, y, NW, NH, 7); g.clip(); g.strokeStyle = '#d2cdbf'; g.lineWidth = 1; for (let k = -NH; k < NW; k += 7) { g.beginPath(); g.moveTo(x + k, y + NH); g.lineTo(x + k + NH, y); g.stroke(); } g.restore(); }
      const ink = st === 'done' ? th.inkDone : st === 'locked' || st === 'restricted' ? th.inkLocked : th.ink;
      const item = itemOf(n);
      if (item) { g.save(); if (st === 'locked') g.globalAlpha = .45; A.icon(g, item, x + 3, y + 7, 16); g.restore(); }
      else kindGlyph(n, x + 4, y + 5, ink);
      S.text(n.name, x + 20, y + 13, { size: 9, color: ink, max: NW - 24 });
      const sub = st === 'done' ? '✓ unlocked' : st === 'restricted' ? 'restricted' : n.kind === 'move' ? `${'★'.repeat(n.stars)} · ${n.cost} SP` : `${n.cost} SP`;
      S.text(sub, x + 20, y + 24, { size: 8, color: st === 'done' ? th.subDone : st === 'ready' ? th.subReady : th.sub, max: NW - 24 });
    }
    g.restore();
    // Scroll bars
    const [cw, ch] = extent(nodes);
    if (ch > VH) { const h = VH * VH / ch, y = VY + (VH - h) * (scr.panY / (ch - VH)); S.rr(VX + VW - 5, y + 2, 3, h - 4, 2); g.fillStyle = '#9a9d9288'; g.fill(); }
    if (cw > VW) { const w = VW * VW / cw, x = VX + (VW - w) * (scr.panX / (cw - VW)); S.rr(x + 2, VY + VH - 5, w - 4, 3, 2); g.fillStyle = '#9a9d9288'; g.fill(); }
    if (ch > VH || cw > VW) S.text('Drag to pan', VX + VW - 8, VY + VH - 8, { size: 8, color: th.sub, align: 'right' });
    // Keyboard focus follows into view and selects.
    const focus = S.focusId();
    if (focus && focus.startsWith('node-') && S.keyboard()) {
      const n = nodes.find(m => 'node-' + m.id === focus);
      if (n && scr.sel !== n.id) { scr.sel = n.id; reveal(scr, n, nodes); }
    }
    detail(nodes);
  }
  function kindGlyph(n, x, y, color) {
    const g = S.ctx(), r = A.grid(g, x, y, 1);
    if (n.kind === 'move') { r(5, 1, 3, 3, color); r(3, 4, 7, 2, color); r(5, 6, 3, 4, color); r(4, 10, 2, 3, color); r(8, 10, 2, 3, color); r(1, 15, 3, 3, color); }
    else if (n.kind === 'acc') { r(2, 5, 9, 8, color); r(4, 2, 1, 3, color); r(8, 2, 1, 3, color); r(4, 2, 5, 1, color); }
    else if (n.kind === 'learn') { r(1, 1, 11, 2, color); r(1, 15, 11, 2, color); r(1, 1, 2, 16, color); r(10, 1, 2, 16, color); r(5, 7, 3, 3, color); }
    else if (n.kind === 'callup') { r(1, 2, 11, 7, color); r(1, 2, 1, 15, color); }
    else if (n.kind === 'celeb') { r(5, 3, 3, 3, color); r(5, 6, 3, 5, color); r(2, 1, 2, 2, color); r(9, 1, 2, 2, color); r(3, 3, 2, 3, color); r(8, 3, 2, 3, color); r(4, 11, 2, 5, color); r(7, 11, 2, 5, color); }
    else if (n.kind === 'sig') { r(6, 1, 4, 2, color); r(5, 3, 4, 2, color); r(4, 5, 7, 2, color); r(6, 7, 4, 2, color); r(5, 9, 3, 2, color); r(4, 11, 2, 3, color); r(3, 14, 2, 2, color); }
    else { r(5, 1, 3, 3, color); r(2, 5, 9, 3, color); r(5, 8, 3, 6, color); r(3, 14, 7, 2, color); }
  }
  function press(n) {
    const scr = S.scr(), c = S.career();
    if (scr.sel === n.id && !L.lockReason(c, n)) { unlock(n); return; }
    scr.sel = n.id;
  }
  function unlock(n) {
    const c = S.career();
    if (L.unlock(c, n.id)) {
      OGAudio.play('success'); S.save();
      const where = n.kind === 'wear' ? ' · in your wardrobe' : n.kind === 'boots' ? ' · in your boot bag' : n.kind === 'celeb' ? ' · your new celebration' : n.kind === 'gear' ? ' · at home' : '';
      S.announce(`${n.name} unlocked${where}`);
      if (n.kind === 'callup') S.phone.onEvent('callup');
    }
  }
  function reqLines(n) {
    const c = S.career(), req = n.req || {}, out = [];
    if (n.restricted) out.push([n.restricted, false]);
    if (req.legend) out.push([`${L.LG.LEGEND[req.legend].short}'s specialty`, L.LG.isOpen(c.legends, req.legend)]);
    if (req.level) out.push([`Level ${req.level}`, c.level >= req.level]);
    if (req.mastery) out.push([`Mastery ${req.mastery}`, L.LG.level(c.legends, req.legend) >= req.mastery]);
    if (req.ovr) out.push([`${req.ovr} overall`, L.ovr(c) >= req.ovr]);
    if (req.rep) out.push([`${req.rep} reputation`, c.rep >= req.rep]);
    if (req.apps) out.push([`${req.apps} club apps (${c.apps})`, c.apps >= req.apps]);
    if (req.caps) out.push([`${req.caps} caps (${c.intl.caps})`, c.intl.caps >= req.caps]);
    if (req.learned) out.push([`${req.learned} learned position${req.learned > 1 ? 's' : ''}`, c.learned.length >= req.learned]);
    if (req.anyMove) out.push([`Any ${req.anyMove}★ move`, Object.keys(c.unlocked).some(id => id.startsWith('move:') && L.MOVES[id.slice(5)]?.stars >= req.anyMove)]);
    if ((req.nodes || []).length) out.push(['Previous skill', req.nodes.every(id => c.unlocked[id])]);
    out.push([`${n.cost} skill point${n.cost > 1 ? 's' : ''}`, c.sp >= n.cost || !!c.unlocked[n.id]]);
    return out;
  }
  const KIND = { move: null, perk: 'Perk', acc: 'Accessory', learn: 'Position', callup: 'International', sig: 'Signature upgrade', wear: 'Street wear', gear: 'Memorabilia', celeb: 'Celebration', boots: 'Signature boots' };
  function detail(nodes) {
    const scr = S.scr(), c = S.career(), g = S.ctx(), th = theme(), dark = legendMode();
    const x = 460, y = VY, w = 168, h = VH;
    S.panel(x, y, w, h, { radius: 8, fill: th.panel, stroke: th.panelStroke });
    let n = nodes.find(m => m.id === scr.sel);
    if (!n && dark) {
      const l = L.LG.LEGEND[scr.legend];
      S.text(l.title, x + 12, y + 22, { size: 14, color: th.title, max: w - 24 });
      S.wrapText(`Six rows of unlocks for ${l.short}'s style: perks, upgrades to ${l.special.name}, skill moves, street wear, celebrations, and kit and gear. Some need a mastery level as well. The three skill moves are ${l.short}'s alone, each with its own effect, and stronger with every mastery level while ${l.short} is active.`, x + 12, y + 42, w - 24, 12, { size: 10, color: th.muted, maxLines: 14 });
      S.text('Select an unlock to see it.', x + 12, y + h - 16, { size: 9, color: '#6f7882' });
      return;
    }
    if (!n) {
      const t = TR.TREE_LIST.find(([id]) => id === scr.tab)[1];
      S.text(t, x + 12, y + 22, { size: 14, color: C.ink });
      const blurb = {
        moves: `Skill moves for your positions. A ${c.position} can use ${L.POSITIONS[c.position].moves.length} of ${Object.values(L.MOVES).filter(mv => !mv.legend).length}. Others are restricted until you learn that position in All-Round.`,
        position: `${L.POSITIONS[c.position].name} mastery: three branches of six perks, plus kit.`,
        allround: `Learn ${L.POSITIONS[c.position].learn.join(', ')} to become an All-Round player. Each one opens new moves and a slot.`,
        physical: 'Energy, efficiency and athletic perks for life in the city.',
        mentality: 'Composure, leadership and big-game temperament.',
        fame: 'Followers, sponsors, wages and discounts.',
        celebrate: 'Unlock celebrations, and perks that pay off when you score. Pick yours below.',
        country: `${L.COUNTRY[c.country].name}: national pride, heritage and international duty.`,
        club: c.youth ? 'Opens when you sign a professional contract.' : `${L.CLUBS[c.club].name} play ${L.STYLES[L.CLUBS[c.club].style].name}.`
      }[scr.tab];
      S.wrapText(blurb, x + 12, y + 42, w - 24, 12, { size: 10, color: C.muted });
      if (scr.tab === 'celebrate') celebPicker(x, y, w, h);
      if (scr.tab === 'allround' || scr.tab === 'moves') {
        A.turf(g, x + 24, y + 130, 120, 120, 20);
        g.strokeStyle = '#f4f2e8aa'; g.lineWidth = 1; g.strokeRect(x + 28.5, y + 134.5, 111, 111);
        for (const id of L.POSITION_ORDER) {
          const p = L.POSITIONS[id], px = x + 24 + p.x * 120, py = y + 130 + p.y * 120;
          const mine = id === c.position, learned = c.learned.includes(id), can = L.POSITIONS[c.position].learn.includes(id);
          g.fillStyle = mine ? C.orange : learned ? C.gold : can ? '#f4f2e8' : '#f4f2e855';
          g.fillRect(px - 11, py - 6, 22, 12);
          S.text(id, px, py + 4, { size: 8, color: mine ? C.chalk : C.ink, align: 'center' });
        }
      }
      return;
    }
    const st = stateOf(n), item = itemOf(n);
    S.text(n.name, x + 12, y + 20, { size: 12, color: th.title, max: w - 24 });
    S.text(n.kind === 'move' ? `${n.stars}★ skill move` : KIND[n.kind] || 'Perk', x + 12, y + 34, { size: 9, color: th.accent });
    let ty = y + 50;
    if (item) {
      // A big look at the item.
      S.panel(x + 12, ty - 8, 40, 40, { fill: dark ? '#2c323a' : '#f1efe6', stroke: 'transparent', radius: 6 });
      A.icon(g, item, x + 16, ty - 4, 32);
      ty = S.wrapText(n.desc || '', x + 58, ty + 2, w - 70, 11, { size: 9, color: th.muted, maxLines: 4 });
      ty = Math.max(ty, y + 92);
    } else ty = S.wrapText(n.desc || '', x + 12, ty, w - 24, 11, { size: 9, color: th.muted, maxLines: 5 });
    // A celebration plays in a little window (D45).
    if (n.kind === 'celeb' && typeof StrikerCelebrate !== 'undefined') {
      const still = OG.reducedMotion.matches;
      S.panel(x + 12, ty, w - 24, 84, { fill: dark ? '#2c323a' : '#f1efe6', stroke: 'transparent', radius: 6 });
      StrikerCelebrate.preview(g, S, n.celeb, x + 14, ty + 2, w - 28, 80, S.now(), c.look, S.kitNow(), c.acc, still);
      ty += 88;
    }
    if (n.kind === 'move') {
      const t = typeof StrikerDrills !== 'undefined' ? StrikerDrills.trickOf(n.move) : null;
      if (t) { S.panel(x + 12, ty + 2, w - 24, 20, { fill: th.chip, stroke: 'transparent', radius: 5 }); S.text(`${t.label} · beats a ${t.beats}`, x + 20, ty + 16, { size: 10, color: t.color, max: w - 40 }); ty += 30; }
    }
    ty += 4;
    S.text('Requires', x + 12, ty + 6, { size: 9, color: th.title });
    reqLines(n).slice(0, Math.max(1, Math.min(7, Math.floor((y + h - 50 - (ty + 20)) / 11) + 1))).forEach(([label, ok], i) => S.text(`${ok ? '✓' : '×'} ${label}`, x + 12, ty + 20 + i * 11, { size: 9, color: ok ? th.good : th.bad, max: w - 24 }));
    const reason = L.lockReason(c, n), bx = x + 12, by = y + h - 44, bw = w - 24;
    const btn = (id, label, o) => dark ? darkButton(id, bx, by, bw, 34, label, o) : S.button(id, bx, by, bw, 34, label, o);
    if (n.kind === 'move' && st === 'done') {
      const on = c.equipped.includes(n.move);
      btn('equip', on ? 'Unequip' : 'Equip', { primary: !on, sub: `${c.equipped.length}/${L.moveSlots(c)} slots`, onPress: () => { if (!L.toggleEquip(c, n.move)) S.toast('All slots are full'); else S.save(); } });
    } else if (n.acc && st === 'done') {
      const on = !!c.acc[n.acc];
      btn('equip', on ? 'Take off' : 'Wear', { primary: !on, sub: 'Match kit accessory', onPress: () => { c.acc[n.acc] = !on; S.save(); } });
    } else if (n.kind === 'wear' && st === 'done') {
      const on = c.life.outfit[item.slot] === item.id, optional = !['top', 'bottom', 'shoes'].includes(item.slot);
      btn('equip', on ? (optional ? 'Take off' : 'Wearing') : 'Wear', { primary: !on, disabled: on && !optional, sub: 'Street wear · Wardrobe', onPress: () => { c.life.outfit[item.slot] = on ? null : item.id; S.save(); } });
    } else if (n.kind === 'boots' && st === 'done') {
      const on = c.look.boots === n.boots;
      btn('equip', on ? 'Wearing' : 'Wear', { primary: !on, disabled: on, sub: 'For drills and matches', onPress: () => { c.look.boots = n.boots; S.save(); } });
    } else if (n.kind === 'celeb' && st === 'done') {
      const on = c.look.celebration === n.celeb;
      btn('equip', on ? 'Your celebration' : 'Use it', { primary: !on, disabled: on, sub: 'After every goal you score', onPress: () => { c.look.celebration = n.celeb; S.save(); } });
    } else if (n.fx && n.fx.celebMix && st === 'done') {
      const on = c.look.celebration === L.MIX;
      btn('equip', on ? 'Mixing' : 'Use Mix', { primary: !on, disabled: on, sub: 'A different celebration each goal', onPress: () => { c.look.celebration = L.MIX; S.save(); } });
    } else if (n.kind === 'gear' && st === 'done') btn('unlock', 'At home', { disabled: true, sub: `+${item.style} style` });
    else btn('unlock', st === 'done' ? 'Unlocked' : 'Unlock', { primary: !reason, disabled: !!reason, sub: st === 'done' ? '' : reason || `${n.cost} SP`, onPress: () => unlock(n) });
  }
  // The Celebrate tab with nothing selected: your celebration playing, and arrows through every one you
  // have (standard, legends' and this tree's, then Mix once Encore is unlocked).
  function celebPicker(x, y, w, h) {
    if (typeof StrikerCelebrate === 'undefined') return;
    const c = S.career(), g = S.ctx(), list = [...L.celebrations(c), ...(L.effects(c).celebMix ? [L.MIX] : [])];
    const cur = list.includes(c.look.celebration) ? c.look.celebration : list[0], i = list.indexOf(cur);
    const mix = cur === L.MIX, still = OG.reducedMotion.matches;
    const shown = mix ? list[Math.floor(S.now() / 3.6) % (list.length - 1)] : cur;
    S.panel(x + 12, y + 96, w - 24, 118, { fill: '#f1efe6', stroke: 'transparent', radius: 6 });
    StrikerCelebrate.preview(g, S, shown, x + 14, y + 98, w - 28, 114, S.now(), c.look, S.kitNow(), c.acc, still);
    S.text(mix ? `Mix · ${shown}` : cur, x + w / 2, y + 230, { size: 11, color: C.ink, align: 'center', max: w - 60 });
    S.text(`${i + 1} of ${list.length}`, x + w / 2, y + 243, { size: 8, color: C.muted, align: 'center' });
    const set = step => { c.look.celebration = list[(i + step + list.length) % list.length]; S.save(); };
    S.button('celeb-prev', x + 12, y + 218, 26, 28, '<', { size: 12, onPress: () => set(-1) });
    S.button('celeb-next', x + w - 38, y + 218, 26, 28, '>', { size: 12, onPress: () => set(1) });
  }
  // Panning by dragging inside the board.
  function pointer(type, p) {
    const scr = S.scr();
    if (type === 'down') { if (p.x >= VX && p.x <= VX + VW && p.y >= VY && p.y <= VY + VH) { scr.drag = { x: p.x, y: p.y, px: scr.panX || 0, py: scr.panY || 0 }; return true; } return false; }
    if (type === 'move' && scr.drag) { scr.panX = scr.drag.px - (p.x - scr.drag.x); scr.panY = scr.drag.py - (p.y - scr.drag.y); clampPan(scr, nodesFor(scr.tab).nodes); }
    if (type === 'up') scr.drag = null;
    return !!scr.drag;
  }
  function wheel(dx, dy) { const scr = S.scr(); scr.panX = (scr.panX || 0) + dx; scr.panY = (scr.panY || 0) + dy; clampPan(scr, nodesFor(scr.tab).nodes); }
  // Q and E: the next tree, or on a legend's tree the next legend.
  function cycle(step) {
    const scr = S.scr();
    if (legendMode()) {
      const ids = L.LG.IDS;
      scr.legend = ids[(ids.indexOf(scr.legend) + step + ids.length) % ids.length]; scr.tab = 'lg:' + scr.legend; scr.sel = null; scr.panX = 0; scr.panY = 0;
      return;
    }
    const list = TR.TREE_LIST.map(t => t[0]);
    scr.tab = list[(list.indexOf(scr.tab) + step + list.length) % list.length]; scr.sel = null; scr.panX = 0; scr.panY = 0;
    S.focus('tab-' + scr.tab);
  }
  return { draw, pointer, wheel, cycle, viewport: { x: VX, y: VY, w: VW, h: VH } };
};
if (typeof module !== 'undefined') module.exports = StrikerTreeView;
