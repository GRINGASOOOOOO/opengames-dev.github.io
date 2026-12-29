/* Football Striker summer screens (D49): the World Cup hub (your group, every group, the knockout
   rounds, your next match and your tournament) and the Ballon d'Or night (the red carpet, the 30
   nominees, the top three revealed one by one and, if you win, your speech). The rules, results and
   awards come from StrikerLogic; these screens only show them and start your matches. Real players'
   names are the nominees (people.js); the words on the night are the game's. */
const StrikerSummer = S => {
  const { L, A, C, SH } = S;
  const career = () => S.career();
  const GOLD = '#d9a441', DEEP = '#120d1c';

  // ---------- The World Cup ----------
  const flagRow = (g, id, x, y, name, o = {}) => {
    A.flag(g, id, x, y - 8, 14, 10);
    S.text(name, x + 19, y, { size: o.size || 9, color: o.color || C.ink, max: o.max || 120 });
  };
  function groupTable(g, wc, gi, x, y, w, mine) {
    const rows = L.wcTable(wc, gi);
    S.text(`Group ${L.GROUP_LETTERS[gi]}`, x, y, { size: 11 });
    ['P', 'W', 'D', 'L', 'GD', 'Pts'].forEach((h, i) => S.text(h, x + w - 150 + i * 26, y, { size: 8, color: C.muted, align: 'right' }));
    rows.forEach((r, i) => {
      const ry = y + 18 + i * 18, me = r.id === mine, through = wc.day >= 3 && wc.ko[0].ties?.some(t => t.includes(r.id));
      if (me) { g.fillStyle = C.tint; g.fillRect(x - 4, ry - 12, w + 4, 17); }
      flagRow(g, r.id, x, ry, L.NATION[r.id].name, { color: me ? C.accent : C.ink, max: w - 190 });
      if (through) S.text('✓', x + w - 168, ry, { size: 9, color: C.good });
      [r.p, r.w, r.d, r.l, (r.gf - r.ga > 0 ? '+' : '') + (r.gf - r.ga), r.pts].forEach((v, k) => S.text(String(v), x + w - 150 + k * 26, ry, { size: 9, align: 'right', color: k === 5 ? C.ink : C.muted }));
    });
    return y + 18 + rows.length * 18;
  }
  // Your nation's matches so far, from the group and the knockout rounds.
  function myMatches(wc, me) {
    const list = [], gi = wc.groups.findIndex(gr => gr.includes(me));
    if (gi >= 0) wc.gres[gi].forEach((md, d) => md && md.forEach((r, j) => {
      const [a, b] = L.GROUP_MD[d][j];
      const h = wc.groups[gi][a], aw = wc.groups[gi][b];
      if (h === me || aw === me) list.push({ stage: `Matchday ${d + 1}`, them: h === me ? aw : h, score: h === me ? [r.hg, r.ag] : [r.ag, r.hg] });
    }));
    wc.ko.forEach(round => round.res && round.ties.forEach((t, i) => {
      if (!t.includes(me)) return;
      const r = round.res[i], home = t[0] === me;
      list.push({ stage: round.name, them: home ? t[1] : t[0], score: home ? [r.hg, r.ag] : [r.ag, r.hg], pens: r.pens && (home ? r.pens : [r.pens[1], r.pens[0]]) });
    }));
    return list;
  }
  function drawWorldCup() {
    const g = S.ctx(), c = career(), scr = S.scr(), wc = c.wc, me = c.country;
    if (!wc) { S.go('season'); return; }
    S.menuBg();
    S.header(`World Cup ${wc.year}`, () => S.go('season'), L.hostNames(wc.year));
    const inIt = wc.teams.includes(me), gi = wc.groups.findIndex(gr => gr.includes(me));
    const tab = scr.tab || (inIt && wc.day <= 3 ? 'group' : wc.day > 3 ? 'ko' : 'groups');
    [['group', inIt ? 'Your group' : 'Group A'], ['groups', 'All groups'], ['ko', 'Knockouts']].forEach(([id, label], i) =>
      S.button('wc-tab-' + id, 12 + i * 98, 46, 94, 20, label, { size: 9, primary: tab === id, radius: 5, onPress: () => { scr.tab = id; } }));
    S.panel(12, 70, 360, 282);
    if (tab === 'group') {
      const show = gi >= 0 ? gi : 0;
      const y = groupTable(g, wc, show, 24, 90, 336, me);
      if (gi >= 0) {
        S.text(`${L.NATION[me].name}'s matches`, 24, y + 14, { size: 10, color: C.muted });
        const list = myMatches(wc, me);
        if (!list.length) S.text('The first match is on ' + L.wcDate(wc, 0) + '.', 24, y + 32, { size: 9, color: C.muted });
        list.slice(-8).forEach((m, i) => {
          const ry = y + 32 + i * 15, res = m.score[0] > m.score[1] || (m.pens && m.pens[0] > m.pens[1]) ? C.good : m.score[0] < m.score[1] || m.pens ? C.bad : C.muted;
          S.text(m.stage, 24, ry, { size: 8, color: C.muted, max: 90 });
          flagRow(g, m.them, 120, ry, L.NATION[m.them].name, { max: 140 });
          S.text(`${m.score[0]}–${m.score[1]}${m.pens ? ` (${m.pens[0]}–${m.pens[1]} p)` : ''}`, 360, ry, { size: 9, align: 'right', color: res });
        });
      } else S.text(`${L.NATION[me].name} did not qualify.`, 24, y + 16, { size: 10, color: C.muted });
    } else if (tab === 'groups') {
      for (let k = 0; k < 12; k++) {
        const x = 20 + (k % 3) * 118, y = 86 + Math.floor(k / 3) * 66, rows = L.wcTable(wc, k);
        S.text(`Group ${L.GROUP_LETTERS[k]}`, x, y, { size: 9, color: C.muted });
        rows.forEach((r, i) => {
          const ry = y + 13 + i * 12, through = wc.day >= 3 && wc.ko[0].ties?.some(t => t.includes(r.id));
          A.flag(g, r.id, x, ry - 7, 11, 8);
          S.text(r.id, x + 15, ry, { size: 8, color: r.id === me ? C.accent : through || wc.day < 3 ? C.ink : C.muted });
          S.text(String(r.pts), x + 104, ry, { size: 8, align: 'right', color: C.muted });
        });
      }
    } else {
      const k = scr.round ?? Math.max(0, Math.min(5, wc.day - 3 < 0 ? 0 : wc.day >= L.WC_DAYS.length ? 4 : wc.day - 3));
      ['R32', 'R16', 'QF', 'SF', 'Final', '3rd'].forEach((label, i) => S.button('wc-r-' + i, 20 + i * 57, 78, 53, 18, label, { size: 8, primary: k === i, radius: 4, disabled: !wc.ko[i].ties, onPress: () => { scr.round = i; } }));
      const round = wc.ko[k];
      if (!round.ties) S.text('Drawn after the group stage.', 24, 122, { size: 10, color: C.muted });
      else round.ties.forEach((t, i) => {
        const col = round.ties.length > 8 ? i % 2 : 0, row = round.ties.length > 8 ? Math.floor(i / 2) : i, x = 22 + col * 176, y = 114 + row * (round.ties.length > 8 ? 29 : 30);
        const r = round.res?.[i];
        t.forEach((id, j) => {
          const lost = r && r.win !== id;
          A.flag(g, id, x, y - 7 + j * 12, 11, 8);
          S.text(L.NATION[id].name, x + 15, y + j * 12, { size: 8, color: id === me ? C.accent : lost ? C.muted : C.ink, max: 120 });
          if (r) S.text(`${j ? r.ag : r.hg}${r.pens ? ` (${r.pens[j]})` : ''}`, x + 164, y + j * 12, { size: 8, align: 'right', color: lost ? C.muted : C.ink });
        });
      });
    }
    nextCard(g, c, wc);
  }
  // The right side: the next match and what you can do, or the end of the tournament.
  function nextCard(g, c, wc) {
    const x = 380, y = 46, w = 248, me = c.country, fx = L.wcFixture(c), done = wc.day >= L.WC_DAYS.length;
    S.panel(x, y, w, 306);
    if (done) {
      S.text('Champions', x + 14, y + 22, { size: 10, color: C.muted });
      A.flag(g, wc.winner, x + 14, y + 32, 36, 25);
      S.text(L.NATION[wc.winner].name, x + 58, y + 50, { size: 14, color: '#8a6416', max: w - 70 });
      cup(g, x + w - 30, y + 44, .9);
      if (wc.teams.includes(me)) S.text(`${L.NATION[me].name}: ${L.wcStatus(c)}`, x + 14, y + 80, { size: 10, max: w - 28 });
      stats(c, wc, x + 14, y + 104, w - 28);
      wc.awards.forEach((a, i) => S.text(`★ ${a}`, x + 14, y + 190 + i * 14, { size: 9, color: '#8a6416', max: w - 28 }));
      S.button('wc-done', x + 14, y + 252, w - 28, 40, 'Continue', { primary: true, sub: "Next: the Ballon d'Or night", onPress: () => S.go('season') });
      return;
    }
    S.text(L.wcDate(wc, wc.day), x + 14, y + 20, { size: 9, color: C.muted });
    S.text(L.WC_DAYS[wc.day][0], x + 14, y + 34, { size: 11, max: w - 28 });
    if (fx) {
      A.flag(g, fx.us.id, x + 14, y + 46, 30, 21); A.flag(g, fx.them.id, x + w - 44, y + 46, 30, 21);
      S.text('vs', x + w / 2, y + 62, { size: 10, color: C.muted, align: 'center' });
      S.text(fx.us.name, x + 14, y + 84, { size: 10, max: 100 }); S.text(fx.them.name, x + w - 14, y + 84, { size: 10, max: 100, align: 'right' });
      S.text(fx.stage, x + w / 2, y + 100, { size: 9, color: C.muted, align: 'center', max: w - 28 });
      const why = !wc.squad ? ['Not in the squad', 'Unlock Call-Up in the Country tree'] : c.injury ? [`Injured: ${c.injury.days} day${c.injury.days > 1 ? 's' : ''} to go`, 'You watch this one'] : wc.ban ? ['Banned: a red card', 'You miss this match'] : null;
      if (why) {
        S.text(why[0], x + 14, y + 116, { size: 10, color: C.bad, max: w - 28 });
        S.text(why[1], x + 14, y + 129, { size: 8, color: C.muted, max: w - 28 });
        S.button('wc-watch', x + 14, y + 136, w - 28, 32, 'Watch the match', { primary: true, sub: 'Simulated', onPress: () => { L.wcPlayDay(c, null); S.save(); } });
        if (!wc.squad) S.button('wc-end', x + 14, y + 172, w - 28, 26, 'Simulate to the final', { size: 10, onPress: () => { L.wcSimulate(c, true); S.save(); } });
      } else S.button('wc-play', x + 14, y + 118, w - 28, 44, 'Play the match', { primary: true, sub: fx.label.replace(/^World Cup \d+ · /, ''), onPress: () => S.startWcMatch(fx) });
    } else {
      S.text(wc.teams.includes(me) ? `${L.NATION[me].name}: ${L.wcStatus(c).toLowerCase()}.` : `${L.NATION[me].name} did not qualify.`, x + 14, y + 60, { size: 10, max: w - 28 });
      S.text('The tournament goes on without them.', x + 14, y + 76, { size: 9, color: C.muted, max: w - 28 });
      S.button('wc-next', x + 14, y + 92, w - 28, 34, 'Next matchday', { primary: true, sub: 'Simulate it', onPress: () => { L.wcPlayDay(c, null); S.save(); } });
      S.button('wc-end', x + 14, y + 132, w - 28, 30, 'Simulate to the final', { onPress: () => { L.wcSimulate(c, true); S.save(); } });
    }
    stats(c, wc, x + 14, y + 214, w - 28);
  }
  function stats(c, wc, x, y, w) {
    const s = wc.stats;
    S.text('Your World Cup', x, y, { size: 10, color: C.muted });
    [['Matches', s.apps], ['Goals', s.goals], ['Assists', s.assists], ['Average rating', s.apps ? (s.ratingSum / s.apps).toFixed(1) : '–']].forEach(([label, v], i) => {
      S.text(label, x, y + 18 + i * 15, { size: 9, color: C.muted }); S.text(String(v), x + w, y + 18 + i * 15, { size: 10, align: 'right' });
    });
  }
  // A trophy in gold: a ball on a base (the Ballon d'Or) or a cup (the World Cup) is drawn by the caller's choice.
  function trophy(g, cx, cy, k = 1) {
    g.save(); g.translate(cx, cy); g.scale(k, k);
    g.fillStyle = '#7a5a1f'; g.fillRect(-12, 18, 24, 6); g.fillStyle = '#3a2a10'; g.fillRect(-10, 24, 20, 6);
    g.fillStyle = '#b8862b'; g.beginPath(); g.moveTo(-6, 18); g.lineTo(6, 18); g.lineTo(3, 4); g.lineTo(-3, 4); g.fill();
    g.fillStyle = GOLD; g.beginPath(); g.arc(0, -8, 13, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f5d67a'; g.beginPath(); g.arc(-4, -12, 5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff6d0'; g.fillRect(-7, -16, 3, 3);
    g.strokeStyle = '#a8781f'; g.lineWidth = 1; g.beginPath(); g.arc(0, -8, 13, 0, Math.PI * 2); g.stroke();
    g.restore();
  }

  // The World Cup: a plain gold cup with two handles (the game's own, not the real trophy).
  function cup(g, cx, cy, k = 1) {
    g.save(); g.translate(cx, cy); g.scale(k, k);
    g.fillStyle = '#3a2a10'; g.fillRect(-10, 20, 20, 6); g.fillStyle = '#2f7a4a'; g.fillRect(-10, 22, 20, 2);
    g.fillStyle = '#b8862b'; g.fillRect(-3, 6, 6, 14); g.fillRect(-7, 17, 14, 3);
    g.strokeStyle = '#b8862b'; g.lineWidth = 3; g.beginPath(); g.arc(-12, -8, 6, Math.PI * .5, Math.PI * 1.5); g.stroke(); g.beginPath(); g.arc(12, -8, 6, -Math.PI * .5, Math.PI * .5); g.stroke();
    g.fillStyle = GOLD; g.beginPath(); g.moveTo(-13, -18); g.lineTo(13, -18); g.quadraticCurveTo(12, 4, 0, 7); g.quadraticCurveTo(-12, 4, -13, -18); g.fill();
    g.fillStyle = '#f5d67a'; g.fillRect(-9, -15, 4, 14);
    g.fillStyle = '#a8781f'; g.fillRect(-13, -19, 26, 2);
    g.restore();
  }

  // ---------- The Ballon d'Or night ----------
  // Phases: carpet (nominees only) → list (30 to 4) → reveal (3rd, 2nd, then the winner) → speech (you won) → end.
  let night = null;
  function galaOutfit(c) {
    const items = { ...SH.outfitItems(c) }, own = id => SH.ITEM[id] && SH.owns(c, SH.ITEM[id]);
    const top = ['tux-black', 'suit-navy', 'suit-cream'].find(own), bottom = ['trousers-black', 'trousers-navy', 'trousers-cream'].find(own);
    if (top) items.top = SH.ITEM[top];
    if (bottom) items.bottom = SH.ITEM[bottom];
    return { items, top: top ? SH.ITEM[top].name : null };
  }
  function startNight() {
    const c = career(), gala = c.gala, tv = !gala.place;
    night = { season: gala.season, t0: S.now(), phase: tv ? 'list' : 'carpet', tv, page: 0, at: S.now(), reveal: 0, line: null };
  }
  const nextPhase = (phase, extra = {}) => { Object.assign(night, { phase, at: S.now(), ...extra }); speak(); };
  // Screen readers hear each page and each name as it is revealed.
  function speak() {
    const l = career().gala.list, n = i => `${l[i].name}, ${clubOf(l[i])}`;
    if (night.phase === 'list') { const [from, to] = [[29, 21], [20, 12], [11, 3]][night.page]; S.announce(`Nominees ${from + 1} to ${to + 1}: ${l.slice(to, from + 1).reverse().map(x => x.name).join(', ')}`); }
    else if (night.phase === 'reveal') S.announce([null, `Third: ${n(2)}`, `Second: ${n(1)}`, `The Ballon d'Or goes to ${n(0)}`][night.reveal] || '');
  }
  function hall(g, t) {
    const grad = g.createLinearGradient(0, 0, 0, 360); grad.addColorStop(0, DEEP); grad.addColorStop(1, '#2a1838');
    g.fillStyle = grad; g.fillRect(0, 0, 640, 360);
    // Spotlights sweeping the stage.
    for (const [sx, ph] of [[110, 0], [530, 2]]) {
      const tx = 320 + Math.sin(t * .7 + ph) * 120;
      g.fillStyle = '#f5d67a14'; g.beginPath(); g.moveTo(sx - 6, 0); g.lineTo(sx + 6, 0); g.lineTo(tx + 60, 262); g.lineTo(tx - 60, 262); g.fill();
    }
    // Curtains and the valance.
    for (const x0 of [0, 548]) for (let i = 0; i < 92; i += 12) { g.fillStyle = i % 24 ? '#7a1022' : '#9c1a2e'; g.fillRect(x0 + i, 0, 12, 262); }
    g.fillStyle = '#9c1a2e'; g.fillRect(0, 0, 640, 18); g.fillStyle = GOLD; g.fillRect(0, 18, 640, 2);
    // The screen.
    g.fillStyle = GOLD; g.fillRect(164, 30, 312, 176); g.fillStyle = '#0e1830'; g.fillRect(168, 34, 304, 168);
    // The stage.
    g.fillStyle = '#2a1e10'; g.fillRect(0, 248, 640, 30); g.fillStyle = GOLD; g.fillRect(0, 248, 640, 2); g.fillStyle = '#1a120a'; g.fillRect(0, 278, 640, 82);
    // The audience, applauding now and then.
    for (let row = 0; row < 3; row++) for (let i = 0; i < 24; i++) {
      const x = 8 + i * 27 + (row % 2) * 13, y = 300 + row * 22, bob = Math.sin(t * 6 + i * 1.7 + row) > .7 ? -2 : 0;
      g.fillStyle = row === 2 ? '#0a0710' : row ? '#130d1c' : '#1d1428';
      g.beginPath(); g.arc(x, y - 8 + bob, 6, 0, Math.PI * 2); g.fill(); g.fillRect(x - 10, y - 2 + bob, 20, 14);
    }
  }
  function screenTitle(text, sub) {
    S.text(text, 320, 54, { size: 12, color: GOLD, align: 'center', max: 290 });
    if (sub) S.text(sub, 320, 68, { size: 8, color: '#f4f2e8aa', align: 'center', max: 290 });
  }
  const clubOf = n => n.club ? L.CLUBS[n.club].name : 'Academy';
  function drawGala() {
    const g = S.ctx(), c = career(), gala = c.gala, now = S.now();
    if (!gala) { S.go('season'); return; }
    if (!night || night.season !== gala.season) startNight();
    const t = now - night.t0, dt = now - night.at, list = gala.list, year = gala.year;
    if (night.phase === 'carpet') return carpet(g, c, gala, dt);
    hall(g, t);
    if (night.tv) { g.fillStyle = '#00000066'; g.fillRect(0, 0, 640, 26); g.fillStyle = '#e0483a'; g.beginPath(); g.arc(16, 13, 3, 0, Math.PI * 2); g.fill(); S.text(`LIVE · Ballon d'Or ${year} · watching at home`, 24, 17, { size: 9, color: '#e0483a' }); }
    if (night.phase === 'list') {
      // Thirtieth to fourth, nine names a page.
      const pages = [[29, 21], [20, 12], [11, 3]], [from, to] = pages[night.page];
      screenTitle(`Ballon d'Or ${year} · the nominees`, `${from + 1}th to ${to + 1}th`);
      for (let i = from, k = 0; i >= to; i--, k++) {
        const n = list[i], y = 86 + k * 13;
        if (!n) continue;
        S.text(`${i + 1}`, 196, y, { size: 8, color: '#f4f2e8aa', align: 'right' });
        S.text(n.name, 204, y, { size: 8, color: n.me ? GOLD : '#f4f2e8', max: 150 });
        S.text(clubOf(n), 456, y, { size: 8, color: n.me ? GOLD : '#f4f2e8aa', align: 'right', max: 100 });
      }
      trophy(g, 320, 222);
      const more = night.page < pages.length - 1;
      if (dt > 3.2 && more) nextPhase('list', { page: night.page + 1 });
      S.button('gala-next', 470, 316, 160, 34, more ? 'Next' : 'The top three', { primary: !more, dark: true, onPress: () => more ? nextPhase('list', { page: night.page + 1 }) : nextPhase('reveal', { reveal: 0 }) });
      return;
    }
    if (night.phase === 'reveal') {
      // Third, second, a drumroll, and the winner.
      const step = night.reveal, shown = [list[2], list[1]].slice(0, Math.min(2, step));
      screenTitle(`Ballon d'Or ${year}`, step < 2 ? 'The top three' : step === 2 ? 'And the Ballon d\'Or goes to…' : 'Winner');
      shown.forEach((n, i) => {
        const y = 96 + i * 26;
        S.text(i ? '2nd' : '3rd', 196, y, { size: 10, color: '#f4f2e8aa' });
        S.text(n.name, 232, y, { size: 11, color: n.me ? GOLD : '#f4f2e8', max: 200 });
        S.text(clubOf(n), 232, y + 11, { size: 8, color: '#f4f2e8aa', max: 200 });
      });
      if (step >= 3) {
        const n = list[0];
        S.text(n.name, 320, 172, { size: 16, color: GOLD, align: 'center', max: 290 });
        S.text(clubOf(n), 320, 188, { size: 9, color: '#f4f2e8', align: 'center', max: 290 });
        confetti(g, dt);
        if (n.me) { winner(g, c, dt); }
      }
      trophy(g, 320, 222, step >= 3 ? 1.2 : 1);
      if (step < 3 && dt > (step === 2 ? 2 : 1.6)) nextPhase('reveal', { reveal: step + 1 });
      if (step >= 3) {
        if (list[0].me && !gala.speech) return speechButtons(c);
        if (gala.speech) S.text(`"${L.SPEECHES[gala.speech].line}"`, 320, 238, { size: 8, color: '#f4f2e8', align: 'center', max: 600 });
        const note = gala.place === 1 ? (gala.speech ? L.SPEECHES[gala.speech].fx : '') : gala.place ? `You finished ${L.ord(gala.place)}` : 'You were not among the nominees this year';
        if (note) S.text(note, 12, 340, { size: 9, color: GOLD, max: 440 });
        S.button('gala-done', 470, 316, 160, 34, night.tv ? 'Switch off the TV' : 'Leave the gala', { primary: true, onPress: finishNight });
      } else S.button('gala-skip', 470, 316, 160, 34, 'Skip ahead', { dark: true, onPress: () => nextPhase('reveal', { reveal: 3 }) });
    }
  }
  // You on stage with the golden ball.
  function winner(g, c, dt) {
    const { items } = galaOutfit(c), y = 246 - Math.min(1, dt / .6) * 6;
    g.save(); g.translate(250, y); g.scale(3, 3);
    A.walker(g, 0, 0, c.look, S.kitNow(), {}, 'down', 0, S.nation(), undefined, items);
    g.restore();
  }
  function confetti(g, dt) {
    if (OG.reducedMotion.matches) return;
    for (let i = 0; i < 70; i++) {
      const x = (i * 97 + 13) % 640, y = ((dt * (40 + (i % 7) * 12) + i * 37) % 300) - 10;
      g.fillStyle = ['#d9a441', '#f5d67a', '#f4f2e8', '#c8463a'][i % 4]; g.fillRect(x + Math.sin(dt * 3 + i) * 6, y, 3, 2);
    }
  }
  function speechButtons(c) {
    S.text('Your speech: what do you say?', 12, 296, { size: 10, color: GOLD });
    Object.entries(L.SPEECHES).forEach(([id, sp], i) => S.button('speech-' + id, 12 + i * 156, 306, 150, 40, sp.label, { dark: true, size: 10, primary: i === 0, onPress: () => { L.ballonSpeech(c, id); S.save(); S.announce(`${sp.line} ${sp.fx}`); } }));
  }
  function finishNight() {
    const c = career();
    if (c.gala) c.gala.seen = true;
    night = null;
    S.save();
    S.go('season');
  }
  // Outside the theatre: the red carpet, the photographers and you, in your best suit.
  function carpet(g, c, gala, dt) {
    g.fillStyle = '#0d1426'; g.fillRect(0, 0, 640, 360);
    for (let i = 0; i < 40; i++) { g.fillStyle = '#f4f2e8' + (i % 3 ? '55' : 'aa'); g.fillRect((i * 151) % 640, (i * 67) % 120, 1, 1); }
    // The theatre: columns, lit windows and the sign.
    g.fillStyle = '#c9b89a'; g.fillRect(60, 60, 520, 190); g.fillStyle = '#a8977a'; g.fillRect(60, 60, 520, 14);
    for (let i = 0; i < 9; i++) { g.fillStyle = '#e6d8bc'; g.fillRect(84 + i * 58, 96, 12, 154); }
    for (let i = 0; i < 8; i++) { g.fillStyle = Math.sin(dt * 2 + i) > .9 ? '#fff2b0' : '#f5d67a'; g.fillRect(104 + i * 58, 104, 30, 40); }
    g.fillStyle = '#3a2a10'; g.fillRect(220, 74, 200, 20); S.text("BALLON D'OR", 320, 88, { size: 11, color: GOLD, align: 'center' });
    // The carpet, the ropes and the photographers' flashes.
    g.fillStyle = '#a3142c'; g.fillRect(0, 262, 640, 40); g.fillStyle = '#7a0f22'; g.fillRect(0, 262, 640, 3);
    for (let i = 0; i < 12; i++) { g.fillStyle = GOLD; g.fillRect(20 + i * 56, 244, 3, 20); g.fillStyle = '#7a1022'; g.fillRect(23 + i * 56, 248, 53, 2); }
    for (let i = 0; i < 10; i++) {
      const x = 30 + i * 64, flash = !OG.reducedMotion.matches && (Math.floor(dt * 5 + i * 3) % 7 === 0);
      g.fillStyle = '#0a0710'; g.beginPath(); g.arc(x, 318, 7, 0, Math.PI * 2); g.fill(); g.fillRect(x - 11, 325, 22, 35);
      g.fillStyle = '#252921'; g.fillRect(x - 4, 310, 9, 6);
      if (flash) { g.fillStyle = '#ffffffcc'; g.beginPath(); g.arc(x, 312, 9, 0, Math.PI * 2); g.fill(); }
    }
    const { items, top } = galaOutfit(c), walk = Math.min(1, dt / 4.5), x = 60 + walk * 420;
    g.save(); g.translate(x, 290); g.scale(3, 3);
    A.walker(g, 0, 0, c.look, S.kitNow(), {}, walk < 1 ? 'right' : 'down', walk < 1 ? Math.floor(dt * 6) % 4 : 0, S.nation(), undefined, items);
    g.restore();
    g.fillStyle = '#000000aa'; g.fillRect(0, 0, 640, 40);
    S.text(`Ballon d'Or ${gala.year} · Paris`, 12, 17, { size: 12, color: GOLD });
    S.text(`You are one of the 30 nominees.${top ? ` Wearing: ${top}.` : ' (A suit from the clothes shop would look sharp.)'}`, 12, 32, { size: 9, color: '#f4f2e8', max: 616 });
    if (dt > 5) nextPhase('list', { page: 0 });
    S.button('gala-in', 470, 316, 160, 34, 'Go inside', { primary: true, onPress: () => nextPhase('list', { page: 0 }) });
  }

  return { drawWorldCup, drawGala, trophy, cup, reset: () => { night = null; } };
};
if (typeof module !== 'undefined') module.exports = StrikerSummer;
