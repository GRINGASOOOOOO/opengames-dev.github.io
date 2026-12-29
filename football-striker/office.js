/* Football Striker manager's office screen (D46): the room, the manager behind the desk, the talk so
   far, topic buttons and a box to type a question in your own words. The manager's answers and their
   effects come from StrikerManager; the text box itself is a real input that game.js places over the
   canvas (see placeAskInput). On claude.ai, tools/claude-manager-brain.js may let Claude answer typed
   questions (D47): the answer streams into the bubble, the club's decisions still follow the game's
   rules, and the built-in manager answers whenever Claude is off, not allowed or fails. */
const StrikerOffice = S => {
  const { L, A, C } = S;
  const M = StrikerManager;
  const career = () => S.career();
  // The talk lasts while you stay in the same week at the same club; leaving the room keeps it.
  let talkKey = '', items = [], pending = null, page = 0, choices = null, congratulated = '';
  const PANEL = { x: 244, y: 46, w: 388, h: 216 };
  const INPUT = { x: 244, y: 268, w: 318, h: 26 };
  const ROWS = [300, 328];
  const keyOf = c => `${c.club}:${c.season}:${c.week}`;
  const think = () => (OG.reducedMotion.matches ? 0 : .45);
  // The desk nameplate holds about 76 px: the full name, else "M. Allegri", else the surname ("van den Brom") (D48).
  const plateName = name => {
    const parts = String(name).split(' ');
    for (const t of [name, parts.length > 1 ? `${parts[0][0]}. ${parts.slice(1).join(' ')}` : name, parts.slice(1).join(' '), parts[parts.length - 1]]) if (t && S.measure(t, 8) <= 76) return t;
    return parts[parts.length - 1];
  };
  const brain = () => (typeof window !== 'undefined' && window.StrikerOfficeBrain) || null;
  const BRAIN_ERR = {
    not_granted: 'Claude is not allowed here, so the built-in manager answers.', sampling_disabled: 'Claude is not available here, so the built-in manager answers.',
    rate_limited: 'Claude is busy right now: the built-in manager answered.', session_expired: 'Sign in to Claude again to use it. The built-in manager answered.',
    refused: 'Claude would not answer that: the built-in manager did.'
  };

  function enter() {
    const c = career(), key = keyOf(c);
    if (key !== talkKey) { if (pending?.live) pending.ctl?.abort(); talkKey = key; items = []; choices = null; page = 0; pending = null; }
    if (!items.length) push('boss', M.open(c).says);
    else if (c.renewed === c.season && congratulated !== key && !c.talks) { congratulated = key; push('boss', 'New contract signed. Good. Now repay it on the pitch.'); }
    S.save();
  }
  function push(who, text) {
    items.push({ who, text });
    if (items.length > 30) items.shift();
    if (who === 'boss') S.announce(`${M.manager(career()).name}: ${text}`);
  }
  // One exchange: your line now, the manager's after a moment's thought.
  function run(r) {
    if (!r) return;
    if (r.you) push('me', r.you);
    choices = null;
    pending = { r, at: S.now() + think() };
    S.save();
  }
  function settle() {
    if (!pending) return;
    if (pending.live) return settleLive();
    if (S.now() < pending.at) return;
    const r = pending.r;
    pending = null;
    finish(r);
  }
  function finish(r) {
    push('boss', r.says);
    choices = r.options && r.options.length ? r.options : null;
    page = 0;
    S.focus(choices ? 'office-opt-0' : null);
    if (r.action === 'talks') {
      const t = M.backTalks(career());
      if (t.error) S.toast(t.error);
      else S.startTalks(career().club, { name: 'office' });
    } else if (r.action === 'clubs') S.go('clubs', { from: { name: 'office' }, page: 0 });
    S.save();
  }
  const ask = act => run(M.talk(career(), act));
  function send(text) {
    const clean = String(text || '').trim().slice(0, 140);
    if (!clean || pending) return false;
    if (brain()?.usable()) askClaude(clean);
    else run(M.hear(career(), clean));
    return true;
  }
  // Claude's answer arrives as it is written; a decision it asked for is already made.
  function askClaude(text) {
    const c = career(), job = { live: true, asked: text, text: '', done: false, decided: null, ctl: typeof AbortController === 'function' ? new AbortController() : null };
    push('me', text);
    choices = null;
    pending = job;
    brain().ask(c, items.slice(-12), { signal: job.ctl?.signal, onText: t => { job.text = t; }, onDecision: r => { job.decided = r; S.save(); } }).then(({ text: says }) => {
      M.notice(c, text);
      job.result = { says, options: job.decided?.options || [], action: job.decided?.action || null };
      job.done = true;
    }, e => {
      job.decided = e?.decided || job.decided;
      if (e?.code === 'cancelled') job.stopped = true;
      else job.error = e || { code: 'upstream_error' };
      job.done = true;
    });
    S.save();
  }
  function settleLive() {
    const job = pending;
    if (!job.done) return;
    pending = null;
    if (job.result) return finish(job.result);
    // Stopped or failed: a decision already made stands; otherwise the built-in manager answers.
    if (job.error) S.toast(job.error.code === 'rate_limited' && job.error.reason === 'usage_limit' ? 'You have reached your Claude limit for now: the built-in manager answered.' : BRAIN_ERR[job.error.code] || 'Claude did not answer: the built-in manager did.');
    if (job.decided) return finish({ says: job.decided.says, options: job.decided.options, action: job.decided.action });
    if (job.stopped) { S.focus(null); return; }
    const r = M.hear(career(), job.asked);
    if (r) finish({ says: r.says, options: r.options, action: r.action });
  }

  // ---------- The room ----------
  function room(g, mgr, c) {
    const x0 = 8, y0 = 46, w = 228, h = 210;
    g.save();
    S.rr(x0, y0, w, h, 8); g.clip();
    g.fillStyle = '#d8d0bf'; g.fillRect(x0, y0, w, h);
    g.fillStyle = '#cbc2ae'; g.fillRect(x0, y0 + 120, w, 4);
    g.fillStyle = '#b9ab90'; g.fillRect(x0, y0 + 124, w, h - 124);
    // Window onto the training pitch.
    g.fillStyle = '#5b4a38'; g.fillRect(x0 + 10, y0 + 10, 76, 58);
    g.fillStyle = C.sky; g.fillRect(x0 + 13, y0 + 13, 70, 28);
    g.fillStyle = C.turf; g.fillRect(x0 + 13, y0 + 41, 70, 24);
    g.fillStyle = C.turfDark; for (let i = 0; i < 70; i += 14) g.fillRect(x0 + 13 + i, y0 + 41, 7, 24);
    g.fillStyle = '#f4f2e8cc'; g.fillRect(x0 + 13, y0 + 52, 70, 1); g.fillRect(x0 + 47, y0 + 41, 1, 24);
    g.fillStyle = '#f4f2e8'; g.fillRect(x0 + 22, y0 + 44, 2, 6); g.fillRect(x0 + 72, y0 + 44, 2, 6);
    g.fillStyle = '#5b4a38'; g.fillRect(x0 + 47, y0 + 13, 2, 52); g.fillRect(x0 + 13, y0 + 39, 70, 2);
    // Tactics board with the manager's formation.
    const bx = x0 + 100, by = y0 + 8, bw = 118, bh = 74;
    g.fillStyle = '#3d4246'; g.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
    g.fillStyle = '#2f6b4a'; g.fillRect(bx, by, bw, bh);
    g.strokeStyle = '#f4f2e8aa'; g.lineWidth = 1; g.strokeRect(bx + 4.5, by + 4.5, bw - 9, bh - 9);
    g.beginPath(); g.moveTo(bx + bw / 2 + .5, by + 5); g.lineTo(bx + bw / 2 + .5, by + bh - 5); g.stroke();
    g.beginPath(); g.arc(bx + bw / 2 + .5, by + bh / 2, 9, 0, Math.PI * 2); g.stroke();
    // The formation, attacking to the right: keeper, then each line spread top to bottom.
    const lines = mgr.formation.split('-').map(Number), cols = lines.length;
    g.fillStyle = '#f4f2e8'; g.fillRect(bx + 8, by + bh / 2 - 2, 4, 4);
    lines.forEach((n, i) => { for (let k = 0; k < n; k++) { const px = bx + 24 + i * (bw - 36) / Math.max(1, cols - 1), py = by + 9 + (k + .5) * (bh - 18) / n; g.fillStyle = C.gold; g.fillRect(Math.round(px) - 2, Math.round(py) - 2, 4, 4); } });
    g.strokeStyle = '#f4f2e8'; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(bx + 46, by + bh - 14); g.quadraticCurveTo(bx + 70, by + bh - 4, bx + 92, by + bh - 18); g.stroke(); g.setLineDash([]);
    S.text(mgr.formation, bx + 7, by + 13, { size: 8, color: '#f4f2e8' });
    // A cabinet with the trophies the club has won while you are here, and the club flag.
    const cups = Math.min(4, (c.trophies || []).length);
    g.fillStyle = '#6b4a31'; g.fillRect(x0 + 6, y0 + 96, 40, 60); g.fillStyle = '#e9e2d2'; g.fillRect(x0 + 9, y0 + 99, 34, 50);
    g.fillStyle = '#6b4a31'; g.fillRect(x0 + 9, y0 + 123, 34, 2);
    for (let i = 0; i < Math.max(1, cups); i++) {
      const tx = x0 + 12 + (i % 2) * 16, ty = y0 + 104 + Math.floor(i / 2) * 24, col = cups ? C.gold : '#a9aeb1';
      g.fillStyle = col; g.fillRect(tx, ty, 8, 7); g.fillRect(tx + 3, ty + 7, 2, 4); g.fillRect(tx + 1, ty + 11, 6, 3);
      g.fillStyle = A.darker(col, .8); g.fillRect(tx - 2, ty + 1, 2, 3); g.fillRect(tx + 8, ty + 1, 2, 3);
    }
    g.fillStyle = '#3d4246'; g.fillRect(x0 + 204, y0 + 92, 2, 60);
    g.fillStyle = mgr.kit[0]; g.fillRect(x0 + 206, y0 + 94, 16, 11); g.fillStyle = mgr.kit[1]; g.fillRect(x0 + 206, y0 + 105, 16, 4);
    // The manager, behind the desk.
    g.fillStyle = '#4b3f35'; g.fillRect(x0 + 64, y0 + 112, 100, 40); g.fillStyle = '#3a3029'; g.fillRect(x0 + 64, y0 + 112, 100, 3);
    A.portrait(g, x0 + 50, y0 + 58, 4, mgr.look, mgr.kit, {}, undefined, mgr.outfit);
    const dy = y0 + 150;
    g.fillStyle = '#7a5236'; g.fillRect(x0 + 6, dy, w - 12, 8);
    g.fillStyle = '#5f3f29'; g.fillRect(x0 + 10, dy + 8, w - 20, h - 158);
    g.fillStyle = '#4b3120'; g.fillRect(x0 + 10, dy + 8, w - 20, 2);
    g.fillStyle = '#f4f2e8'; g.fillRect(x0 + 22, dy - 4, 26, 4); g.fillStyle = '#dedfd4'; g.fillRect(x0 + 26, dy - 6, 24, 3);
    g.fillStyle = '#2b2f33'; g.fillRect(x0 + 160, dy - 14, 34, 14); g.fillStyle = '#7fb3c9'; g.fillRect(x0 + 162, dy - 12, 30, 10); g.fillStyle = '#3d4246'; g.fillRect(x0 + 156, dy - 1, 42, 2);
    g.fillStyle = '#f4f2e8'; g.fillRect(x0 + 62, dy - 7, 7, 7); g.fillStyle = mgr.kit[0]; g.fillRect(x0 + 63, dy - 5, 5, 2);
    // Nameplate.
    g.fillStyle = '#d9a441'; g.fillRect(x0 + 74, dy + 18, 80, 13); g.fillStyle = '#7a5a1f'; g.fillRect(x0 + 74, dy + 30, 80, 1);
    S.text(plateName(mgr.name), x0 + 114, dy + 28, { size: 8, color: '#3a2a10', align: 'center', max: 76 });
    g.restore();
  }

  // ---------- The talk ----------
  function bubbles(g, mgr) {
    const { x, y, w, h } = PANEL;
    S.panel(x, y, w, h, { fill: '#fffdf7' });
    g.save(); S.rr(x, y, w, h, 8); g.clip();
    const size = 10, lh = 12, maxW = 300, pad = 7, B = brain(), strip = B && B.state === 'ready';
    if (strip) { g.restore(); g.save(); S.rr(x, y + 22, w, h - 22, 8); g.clip(); }
    const list = items.slice();
    if (pending) list.push({ who: 'boss', text: pending.live && pending.text ? pending.text : null });
    let by = y + h - 8;
    for (let i = list.length - 1; i >= 0 && by > y + (strip ? 22 : 0); i--) {
      const it = list[i], boss = it.who === 'boss';
      const rows = it.text == null ? ['…'] : S.lines(it.text, maxW - pad * 2, size);
      const bw = it.text == null ? 40 : Math.min(maxW, Math.max(...rows.map(r => S.measure(r, size))) + pad * 2 + 2);
      const bh = rows.length * lh + 10 + (boss ? 11 : 0);
      by -= bh;
      const bx = boss ? x + 8 : x + w - 8 - bw;
      S.panel(bx, by, bw, bh, { fill: boss ? '#f1efe6' : C.accent, stroke: boss ? C.line : C.accentDark, radius: 7 });
      let ty = by + 12;
      if (boss) { S.text(mgr.name, bx + pad, ty - 1, { size: 8, color: C.accent, max: bw - pad * 2 }); ty += 11; }
      if (it.text == null) {
        const t = S.now() * 3;
        for (let k = 0; k < 3; k++) { g.fillStyle = k === Math.floor(t) % 3 ? C.ink : '#a9aeb1'; g.fillRect(bx + 12 + k * 7, ty - 5, 4, 4); }
      } else rows.forEach((r, k) => S.text(r, bx + pad, ty + k * lh, { size, color: boss ? C.ink : '#f8f7f2' }));
      by -= 6;
    }
    g.restore();
    if (strip) {
      g.fillStyle = C.line; g.fillRect(x + 6, y + 21, w - 12, 1);
      S.text(B.on ? (pending?.live ? 'Claude is answering…' : 'Claude answers what you type') : 'The built-in manager answers what you type', x + 10, y + 15, { size: 8, color: B.on ? C.accent : C.muted, max: w - 140 });
      S.button('office-brain', x + w - 112, y + 4, 106, 15, B.on ? 'Use built-in' : 'Use Claude', { size: 8, disabled: !!pending, onPress: () => { const on = B.toggle(); S.toast(on ? 'Claude will answer typed questions.' : 'The built-in manager will answer typed questions.'); } });
    }
  }
  const TOPIC_PAGES = [['form', 'minutes', 'contract', 'transfers', 'players', 'match', 'target'], ['captain', 'table', 'position', 'fitness', 'country', 'boss']];
  function chips() {
    const x = PANEL.x, w = PANEL.w, n = 4, gap = 4, cw = (w - gap * (n - 1)) / n, ch = 24;
    const cell = (i, id, label, o) => S.button(id, x + (i % n) * (cw + gap), ROWS[Math.floor(i / n)], cw, ch, label, { size: 9, ...o });
    if (pending) {
      if (pending.live) S.button('office-stop', x + w / 2 - 50, ROWS[0] + 6, 100, ch, 'Stop', { size: 9, onPress: () => { if (pending?.live) pending.ctl?.abort(); } });
      else S.text('…', x + w / 2, ROWS[0] + 30, { size: 12, color: C.muted, align: 'center' });
      return;
    }
    if (choices) {
      const list = choices.slice(0, 7);
      list.forEach((o, i) => cell(i, 'office-opt-' + i, o.label, { primary: o.primary, onPress: () => ask(o.act) }));
      cell(list.length, 'office-else', 'Something else', { onPress: () => { choices = null; page = 0; S.focus('office-t-form'); } });
      return;
    }
    const topics = TOPIC_PAGES[page].map(id => M.TOPICS.find(t => t.id === id));
    topics.forEach((t, i) => cell(i, 'office-t-' + t.id, t.label, { onPress: () => ask({ topic: t.id }) }));
    cell(topics.length, 'office-more', page ? '◀ Back' : 'More ▶', { onPress: () => { page = 1 - page; S.focus(page ? 'office-t-captain' : 'office-t-form'); } });
  }
  function info(c, mgr) {
    const x = 8, y = 262, w = 228, h = 90, o = L.office(c);
    S.panel(x, y, w, h);
    S.text(mgr.name, x + 10, y + 17, { size: 12, max: w - 20 });
    S.text(`${mgr.title} · ${mgr.styleName}${mgr.age ? ` · ${mgr.age}` : ''}`, x + 10, y + 30, { size: 9, color: C.muted, max: w - 20 });
    S.text('Trust', x + 10, y + 46, { size: 9, color: C.muted });
    S.bar(x + 44, y + 40, 120, 7, o.trust / 100, o.trust >= 60 ? C.good : o.trust >= 35 ? C.gold : C.bad);
    S.text(L.trustWord(o.trust), x + 172, y + 47, { size: 9, max: 50 });
    const bits = M.status(c);
    (bits.length ? bits : [`"${mgr.motto}"`]).slice(0, 3).forEach((b, i) => S.text(b, x + 10, y + 62 + i * 11, { size: 9, color: bits.length ? C.ink : C.muted, max: w - 20 }));
  }
  function draw() {
    const g = S.ctx(), c = career(), scr = S.scr();
    if (!scr.ready) { scr.ready = true; enter(); }
    settle();
    const mgr = M.manager(c);
    S.menuBg();
    S.header("Manager's office", () => S.go('world'), `${L.team(c.league, c.club)?.name || ''}`);
    room(g, mgr, c);
    info(c, mgr);
    bubbles(g, mgr);
    S.button('office-send', INPUT.x + INPUT.w + 6, INPUT.y, PANEL.w - INPUT.w - 6, INPUT.h, 'Ask ▶', { size: 10, primary: true, disabled: !!pending, onPress: () => S.askSend() });
    if (!S.askShown()) S.button('office-type', INPUT.x, INPUT.y, INPUT.w, INPUT.h, 'Type a question…', { size: 10, align: 'left', onPress: () => S.askFocus() });
    chips();
  }
  return { draw, send, ask, INPUT, reset: () => { if (pending?.live) pending.ctl?.abort(); talkKey = ''; items = []; pending = null; choices = null; }, log: () => items.slice(), waiting: () => !!pending, live: () => pending?.live ? pending.text : null };
};
if (typeof module !== 'undefined') module.exports = StrikerOffice;
