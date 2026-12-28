/* Football Striker skill-tree screen: nine trees on a pannable board with a detail panel. */
const StrikerTreeView = S => {
  const { L, A, C } = S;
  const TR = StrikerTrees;
  const VX = 12, VY = 82, VW = 440, VH = 270; // viewport
  const COL = 100, ROW = 40, NW = 90, NH = 30, LEFT = 78, TOP = 26;
  const pos = node => [LEFT + node.x * COL, TOP + node.y * ROW];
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
    if (y - scr.panY < TOP) scr.panY = y - TOP;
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
  function draw() {
    const scr = S.scr(), c = S.career(), g = S.ctx();
    S.menuBg();
    S.header('Skill trees', () => scr.back === 'world' ? S.go('world') : scr.back === 'legends' ? S.go('legends') : S.go('phone', { focus: 'app-skills' }), `${c.sp} skill point${c.sp === 1 ? '' : 's'} · level ${c.level}`);
    const tabs = TR.TREE_LIST;
    const tw = (616 - (tabs.length - 1) * 4) / tabs.length;
    tabs.forEach(([id, label], i) => {
      const { nodes } = nodesFor(id);
      const ready = nodes.some(n => stateOf(n) === 'ready');
      S.button('tab-' + id, 12 + i * (tw + 4), 46, tw, 30, label, { size: 11, selected: scr.tab === id, sub: nodes.length ? progress(nodes) : '–', onPress: () => { scr.tab = id; scr.sel = null; scr.panX = 0; scr.panY = 0; } });
      if (ready) { g.fillStyle = C.gold; g.beginPath(); g.arc(12 + i * (tw + 4) + tw - 7, 52, 3, 0, Math.PI * 2); g.fill(); }
    });
    const { nodes, rows } = nodesFor(scr.tab);
    clampPan(scr, nodes);
    // Viewport
    S.panel(VX, VY, VW, VH, { fill: '#f1efe6', radius: 8 });
    g.save(); S.rr(VX, VY, VW, VH, 8); g.clip();
    const ox = VX - scr.panX, oy = VY - scr.panY;
    // Dotted grid
    g.fillStyle = '#dedfd4';
    for (let x = (ox % 20 + 20) % 20; x < VW; x += 20) for (let y = (oy % 20 + 20) % 20; y < VH; y += 20) g.fillRect(VX + x, VY + y, 1, 1);
    // Row bands and labels
    rows.forEach(([label, r], i) => {
      const y = oy + TOP + r * ROW - 5;
      if (i % 2 === 0) { g.fillStyle = '#e9e7dc'; g.fillRect(VX, y, VW, (rows[i + 1] ? rows[i + 1][1] - r : 1.2) * ROW); }
      S.text(label, ox + 8, y + 20, { size: 10, color: C.muted, max: LEFT - 12 });
    });
    if (scr.tab === 'moves') for (let s = 1; s <= 5; s++) { const x = ox + LEFT + (s - 1) * COL; S.text('★'.repeat(s), x + NW / 2, VY + 13, { size: 10, color: '#a87b1c', align: 'center' }); S.text(`Lv ${L.MOVE_LEVEL[s]}`, x + NW / 2, VY + 22, { size: 8, color: C.muted, align: 'center' }); }
    // Links
    for (const n of nodes) for (const id of n.req.nodes || []) {
      const from = nodes.find(m => m.id === id);
      if (!from) continue;
      const [ax, ay] = pos(from), [bx, by] = pos(n);
      const done = c.unlocked[from.id];
      g.strokeStyle = done ? C.accent : '#b9bcb0'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(ox + ax + NW, oy + ay + NH / 2); const mx = ox + (ax + NW + bx) / 2; g.lineTo(mx, oy + ay + NH / 2); g.lineTo(mx, oy + by + NH / 2); g.lineTo(ox + bx, oy + by + NH / 2); g.stroke();
    }
    if (!nodes.length) {
      S.text('No club tree yet', VX + 24, VY + 60, { size: 16, color: C.ink });
      S.wrapText('Sign a professional contract to open a club tree. Every club has a playing style (Possession, High Press, Counter-Attack, Fortress, Flair, Direct) with two branches and club-life perks. Points spent here come back if you transfer.', VX + 24, VY + 86, VW - 48, 14, { size: 11, color: C.muted });
    }
    const pulse = OG.reducedMotion.matches ? 1 : .6 + Math.sin(S.now() * 4) * .4;
    for (const n of nodes) {
      const [nx, ny] = pos(n), x = ox + nx, y = oy + ny;
      if (x + NW < VX || x > VX + VW || y + NH < VY + 18 || y > VY + VH) continue;
      const st = stateOf(n), sel = scr.sel === n.id;
      const fill = st === 'done' ? C.accent : st === 'ready' ? '#fffdf7' : st === 'restricted' ? '#e6e2d6' : '#efefe8';
      S.button('node-' + n.id, x, y, NW, NH, '', { radius: 7, onPress: () => press(n), noFocusRing: false });
      S.rr(x, y, NW, NH, 7); g.fillStyle = fill; g.fill();
      g.strokeStyle = sel ? C.orange : st === 'ready' ? C.gold : st === 'done' ? C.accentDark : '#cfcfc4'; g.lineWidth = sel ? 2 : st === 'ready' ? 1 + pulse : 1; g.stroke();
      if (st === 'restricted') { g.save(); S.rr(x, y, NW, NH, 7); g.clip(); g.strokeStyle = '#d2cdbf'; g.lineWidth = 1; for (let k = -NH; k < NW; k += 7) { g.beginPath(); g.moveTo(x + k, y + NH); g.lineTo(x + k + NH, y); g.stroke(); } g.restore(); }
      const ink = st === 'done' ? C.chalk : st === 'locked' || st === 'restricted' ? '#8b8e84' : C.ink;
      kindGlyph(n, x + 4, y + 5, ink);
      S.text(n.name, x + 20, y + 13, { size: 9, color: ink, max: NW - 24 });
      const sub = st === 'done' ? '✓ unlocked' : st === 'restricted' ? 'restricted' : n.kind === 'move' ? `${'★'.repeat(n.stars)} · ${n.cost} SP` : `${n.cost} SP`;
      S.text(sub, x + 20, y + 24, { size: 8, color: st === 'done' ? '#cfe5dc' : st === 'ready' ? '#a87b1c' : '#9a9d92', max: NW - 24 });
    }
    g.restore();
    // Scroll bars
    const [cw, ch] = extent(nodes);
    if (ch > VH) { const h = VH * VH / ch, y = VY + (VH - h) * (scr.panY / (ch - VH)); S.rr(VX + VW - 5, y + 2, 3, h - 4, 2); g.fillStyle = '#9a9d9288'; g.fill(); }
    if (cw > VW) { const w = VW * VW / cw, x = VX + (VW - w) * (scr.panX / (cw - VW)); S.rr(x + 2, VY + VH - 5, w - 4, 3, 2); g.fillStyle = '#9a9d9288'; g.fill(); }
    if (ch > VH || cw > VW) S.text('Drag to pan', VX + VW - 8, VY + VH - 8, { size: 8, color: '#9a9d92', align: 'right' });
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
      OGAudio.play('success'); S.save(); S.announce(`${n.name} unlocked`);
      if (n.kind === 'callup') S.phone.onEvent('callup');
    }
  }
  function reqLines(n) {
    const c = S.career(), req = n.req || {}, out = [];
    if (n.restricted) out.push([n.restricted, false]);
    if (req.level) out.push([`Level ${req.level}`, c.level >= req.level]);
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
  function detail(nodes) {
    const scr = S.scr(), c = S.career(), g = S.ctx();
    const x = 460, y = VY, w = 168, h = VH;
    S.panel(x, y, w, h, { radius: 8 });
    let n = nodes.find(m => m.id === scr.sel);
    if (!n) {
      const t = TR.TREE_LIST.find(([id]) => id === scr.tab)[1];
      S.text(t, x + 12, y + 22, { size: 14, color: C.ink });
      const blurb = {
        moves: `Skill moves for your positions. A ${c.position} can use ${L.POSITIONS[c.position].moves.length} of ${Object.keys(L.MOVES).length}. Others are restricted until you learn that position in All-Round.`,
        position: `${L.POSITIONS[c.position].name} mastery: three branches of six perks, plus kit.`,
        allround: `Learn ${L.POSITIONS[c.position].learn.join(', ')} to become an All-Round player. Each one opens new moves and a slot.`,
        physical: 'Energy, efficiency and athletic perks for life in the city.',
        mentality: 'Composure, leadership and big-game temperament.',
        fame: 'Followers, sponsors, wages and discounts.',
        country: `${L.COUNTRY[c.country].name}: national pride, heritage and international duty.`,
        club: c.youth ? 'Opens when you sign a professional contract.' : `${L.CLUBS[c.club].name} play ${L.STYLES[L.CLUBS[c.club].style].name}.`
      }[scr.tab];
      S.wrapText(blurb, x + 12, y + 42, w - 24, 12, { size: 10, color: C.muted });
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
    const st = stateOf(n);
    S.text(n.name, x + 12, y + 20, { size: 12, color: C.ink, max: w - 24 });
    S.text({ move: `${n.stars}★ skill move`, perk: 'Perk', acc: 'Accessory', learn: 'Position', callup: 'International' }[n.kind], x + 12, y + 34, { size: 9, color: C.accent });
    let ty = S.wrapText(n.desc || '', x + 12, y + 50, w - 24, 11, { size: 9, color: C.muted, maxLines: 5 });
    if (n.kind === 'move') {
      const t = typeof StrikerDrills !== 'undefined' ? StrikerDrills.trickOf(n.move) : null;
      if (t) { S.panel(x + 12, ty + 2, w - 24, 20, { fill: C.ink, stroke: 'transparent', radius: 5 }); S.text(`${t.label} · beats a ${t.beats}`, x + 20, ty + 16, { size: 10, color: t.color, max: w - 40 }); ty += 30; }
    }
    ty += 4;
    S.text('Requires', x + 12, ty + 6, { size: 9, color: C.ink });
    reqLines(n).slice(0, 7).forEach(([label, ok], i) => S.text(`${ok ? '✓' : '×'} ${label}`, x + 12, ty + 20 + i * 11, { size: 9, color: ok ? C.good : C.bad, max: w - 24 }));
    const reason = L.lockReason(c, n);
    if (n.kind === 'move' && st === 'done') {
      const on = c.equipped.includes(n.move);
      S.button('equip', x + 12, y + h - 44, w - 24, 34, on ? 'Unequip' : 'Equip', { primary: !on, sub: `${c.equipped.length}/${L.moveSlots(c)} slots`, onPress: () => { if (!L.toggleEquip(c, n.move)) S.toast('All slots are full'); else S.save(); } });
    } else if (n.acc && st === 'done') {
      const on = !!c.acc[n.acc];
      S.button('equip', x + 12, y + h - 44, w - 24, 34, on ? 'Take off' : 'Wear', { primary: !on, sub: 'Match kit accessory', onPress: () => { c.acc[n.acc] = !on; S.save(); } });
    } else S.button('unlock', x + 12, y + h - 44, w - 24, 34, st === 'done' ? 'Unlocked' : 'Unlock', { primary: !reason, disabled: !!reason, sub: st === 'done' ? '' : reason || `${n.cost} SP`, onPress: () => unlock(n) });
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
  function cycle(step) {
    const scr = S.scr(), list = TR.TREE_LIST.map(t => t[0]);
    scr.tab = list[(list.indexOf(scr.tab) + step + list.length) % list.length]; scr.sel = null; scr.panX = 0; scr.panY = 0;
    S.focus('tab-' + scr.tab);
  }
  return { draw, pointer, wheel, cycle, viewport: { x: VX, y: VY, w: VW, h: VH } };
};
if (typeof module !== 'undefined') module.exports = StrikerTreeView;
