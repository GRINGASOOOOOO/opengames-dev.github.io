/* Football Striker special-shot cinematics (D40). Firing Power Shot, Curve Shot, Chip Shot or
   Knuckleball freezes the match for a short full-screen scene: a cut-in of your player with the
   move's name, then a scene of its own, then play goes on with the shot already struck.
   Pure drawing: every frame is worked out from the elapsed time alone, so skipping or pausing
   is safe. With reduced motion it is a short still card instead: no flashes, no shaking. */
const StrikerCine = (() => {
  const W = 640, H = 360, BAR = 34;
  const T = 2.3, STILL_T = 1.1, CUT = .9, OUT = .2, SCENE = T - CUT - OUT;
  const SCENES = { power, curve, chip, knuckle };
  // When each scene strikes the ball, as a share of the scene.
  const STRIKE = { power: .3, curve: .12, chip: .1, knuckle: .02 };
  const length = still => still ? STILL_T : T;
  const has = kind => !!SCENES[kind];
  // Sounds by time: a whoosh at the cut-in, a fanfare as the name lands, the strike in the scene.
  const sounds = kind => [[.02, 'flip'], [.36, 'success'], [CUT + SCENE * (STRIKE[kind] || 0) + .01, 'hit']];
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const k01 = u => Math.max(0, Math.min(1, u));
  const ease = u => 1 - Math.pow(1 - k01(u), 3);
  const lerp = (a, b, u) => a + (b - a) * u;

  function draw(g, m, S) {
    const c = m.cine;
    if (!c || !SCENES[c.kind]) return;
    g.save();
    if (c.still) { card(g, m, S, 1, 0); g.restore(); return; }
    const t = c.t;
    if (t < CUT) {
      g.fillStyle = `rgba(10, 12, 16, ${.62 * ease(t / .15)})`; g.fillRect(0, 0, W, H);
      card(g, m, S, ease((t - .05) / .2), t);
    } else if (t < T - OUT) {
      g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
      SCENES[c.kind](g, m, S, (t - CUT) / SCENE, t, c);
      g.restore();
      flash(g, 1 - (t - CUT) / .1, '#ffffff');
    }
    // Letterbox bars come in at the start and leave at the end.
    const bar = BAR * (t < .15 ? ease(t / .15) : t > T - OUT ? 1 - ease((t - (T - OUT)) / OUT) : 1);
    g.fillStyle = '#07090b'; g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar);
    if (t > .3 && t < T - OUT) S.text('Tap or press Space to skip', W - 10, H - 13, { size: 8, color: '#f4f2e888', align: 'right' });
    flash(g, 1 - t / .12, '#ffffff');
    flash(g, t > T - OUT ? 1 - (t - (T - OUT)) / OUT : 0, '#ffffff');
    g.restore();
  }
  function flash(g, a, color) { if (a <= 0) return; g.globalAlpha = Math.min(1, a); g.fillStyle = color; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }

  // The cut-in: a slanted band in the trait colour with rushing lines, your portrait and the move's name.
  function card(g, m, S, slide, t) {
    const { A } = S, c = m.cine, me = m.me, still = c.still;
    if (still) { g.fillStyle = 'rgba(10, 12, 16, .62)'; g.fillRect(0, 0, W, H); }
    const top = 104, bot = 256, lean = 46;
    const band = () => { g.beginPath(); g.moveTo(-20, top + lean); g.lineTo(W + 20, top); g.lineTo(W + 20, bot - lean); g.lineTo(-20, bot); g.closePath(); };
    g.save();
    g.translate(-W * (1 - slide), 0);
    band(); g.fillStyle = c.color; g.fill();
    g.save(); g.clip();
    const shade = g.createLinearGradient(0, top, 0, bot);
    shade.addColorStop(0, 'rgba(255, 255, 255, .16)'); shade.addColorStop(.5, 'rgba(255, 255, 255, 0)'); shade.addColorStop(1, 'rgba(0, 0, 0, .28)');
    g.fillStyle = shade; g.fillRect(-20, top, W + 40, bot - top);
    if (!still) for (let i = 0; i < 26; i++) {
      const y = top + rnd(i) * (bot - top), len = 40 + rnd(i + 50) * 140, sp = 900 + rnd(i + 3) * 900;
      const x = ((rnd(i + 9) * W * 1.6 - t * sp) % (W * 1.6) + W * 1.6) % (W * 1.6) - W * .3;
      g.fillStyle = `rgba(255, 255, 255, ${.16 + rnd(i + 7) * .28})`; g.fillRect(x, y, len, 1 + Math.round(rnd(i + 11) * 2));
    }
    g.restore();
    g.strokeStyle = '#ffffff'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-20, top + lean); g.lineTo(W + 20, top); g.moveTo(-20, bot); g.lineTo(W + 20, bot - lean); g.stroke();
    g.restore();
    // Portrait slides in from the left, a little ahead of the band.
    const px = still ? 66 : lerp(-130, 58, ease((t - .08) / .22)) + 8 * k01((t - .3) / .6), py = 126;
    if (A && A.portrait) {
      g.fillStyle = 'rgba(0, 0, 0, .35)'; g.fillRect(px + 6, py + 6, 96, 108);
      g.fillStyle = '#f8f7f2'; g.fillRect(px - 3, py - 3, 102, 114);
      A.portrait(g, px, py, 6, me.look, me.kit, me.acc || {}, m.nation);
    }
    if (!still && t > .42 && t < .62) sparkle(g, px + 62, py + 48, 10 * Math.sin((t - .42) / .2 * Math.PI), '#ffffff');
    // The move's icon and name slam in.
    const nameIn = still ? 1 : k01((t - .3) / .12);
    if (nameIn > 0) {
      const sc = lerp(2.4, 1, ease(nameIn)), x = 232;
      g.save(); g.globalAlpha = nameIn; g.translate(x, 196); g.scale(sc, sc); g.translate(-x, -196);
      if (typeof StrikerPsIcons !== 'undefined') { g.fillStyle = '#f8f7f2'; g.fillRect(x - 3, 137, 54, 54); StrikerPsIcons.draw(g, c.id, x, 140, 3, c.tc); }
      S.text('SPECIAL SHOT', x + 62, 157, { size: 9, color: '#f8f7f2', shadow: '#23352d' });
      S.text(me.name.toUpperCase(), x + 62, 178, { size: 13, color: '#f8f7f2', shadow: '#23352d', max: 300 });
      S.text(c.name.toUpperCase() + '!', x, 224, { size: 30, color: '#f2c94c', shadow: '#23352d', max: 400 });
      g.restore();
    }
  }
  function sparkle(g, x, y, r, color) {
    if (r <= 0) return;
    g.fillStyle = color; g.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i % 2 ? r * .22 : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
    g.closePath(); g.fill();
  }
  // A big ball: white, with patches that turn with `rot`, light from the upper left.
  function bigBall(g, x, y, r, rot = 0) {
    if (r < 1) return;
    g.save(); g.translate(x, y);
    g.fillStyle = '#f8f7f2'; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
    g.save(); g.clip();
    g.fillStyle = '#252921';
    const pent = (cx, cy, s, a) => { g.beginPath(); for (let i = 0; i < 5; i++) { const q = a + i * 2 * Math.PI / 5; g.lineTo(cx + Math.cos(q) * s, cy + Math.sin(q) * s); } g.closePath(); g.fill(); };
    pent(0, 0, r * .32, rot);
    for (let k = 0; k < 5; k++) { const a = rot + Math.PI / 5 + k * 2 * Math.PI / 5; pent(Math.cos(a) * r * .86, Math.sin(a) * r * .86, r * .3, a); }
    const shade = g.createRadialGradient(-r * .4, -r * .45, r * .1, 0, 0, r * 1.05);
    shade.addColorStop(0, 'rgba(255, 255, 255, .35)'); shade.addColorStop(.6, 'rgba(255, 255, 255, 0)'); shade.addColorStop(1, 'rgba(20, 30, 25, .4)');
    g.fillStyle = shade; g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
    g.strokeStyle = '#252921'; g.lineWidth = Math.max(1, r / 9); g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
    g.restore();
  }
  function grad(g, stops, y0 = 0, y1 = H) {
    const gr = g.createLinearGradient(0, y0, 0, y1);
    stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
    g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0);
  }
  // Manga focus lines rushing in on a point; they flicker thirty times a second.
  function focus(g, cx, cy, color, t, n = 40, inner = 90) {
    const f = Math.floor(t * 30);
    g.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const a = rnd(i + f * 97) * Math.PI * 2, w = .012 + rnd(i * 3 + f) * .03, r0 = inner + rnd(i + f * 13) * 80;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a - w) * 900, cy + Math.sin(a - w) * 900); g.lineTo(cx + Math.cos(a + w) * 900, cy + Math.sin(a + w) * 900); g.closePath(); g.fill();
    }
  }
  // A packed stand: rows of heads, and camera flashes going off.
  function crowd(g, y0, y1, t, base, n = 260) {
    g.fillStyle = base; g.fillRect(0, y0, W, y1 - y0);
    const tones = ['#2b3550', '#3a3346', '#2f4048', '#463a3a', '#353a52'];
    for (let i = 0; i < n; i++) {
      const x = rnd(i) * W, y = y0 + 4 + rnd(i + 900) * (y1 - y0 - 6), bob = Math.sin(t * 9 + i) * .8;
      g.fillStyle = tones[i % 5]; g.fillRect(Math.round(x), Math.round(y + bob), 3, 3);
    }
    const f = Math.floor(t * 20);
    for (let i = 0; i < 7; i++) { const j = i + f * 7; sparkle(g, rnd(j) * W, y0 + 4 + rnd(j + 3) * (y1 - y0 - 8), 2 + rnd(j + 5) * 4, '#ffffff'); }
  }
  // A keeper (or, with pose 'press', a player) cut out as a flat silhouette; kept once made.
  const cuts = new Map();
  function silhouette(g, A, x, y, s, dive, kit, look, color, pose = 'keeper', scale = 1) {
    if (typeof document === 'undefined' || !A || !A.keeper) return;
    const q = Math.round(dive * 10) / 10, key = [s, q, color, pose, kit.join()].join('|');
    let cv = cuts.get(key);
    if (!cv) {
      const N = Math.ceil(80 * s * 30 / 22);
      cv = document.createElement('canvas'); cv.width = cv.height = N;
      const ctx = cv.getContext('2d');
      A.keeper(ctx, N / 2, N * .62, s, q, kit, look, pose);
      ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = color; ctx.fillRect(0, 0, N, N);
      if (cuts.size > 40) cuts.clear();
      cuts.set(key, cv);
    }
    const N = cv.width;
    g.drawImage(cv, x - N / 2 * scale, y - N * .62 * scale, N * scale, N * scale);
  }
  const keeperOf = m => m.players.find(p => p.gk && p.team === 1) || {};
  const gkKit = m => keeperOf(m).kit || ['#e07b39', '#252921'];

  // Power Shot, side on: the run-up, a strike that shakes the screen, and a ball on fire.
  function power(g, m, S, s, t) {
    const { A } = S, me = m.me, hit = STRIKE.power, bx0 = 300, by0 = 262;
    const after = s - hit, fq = Math.floor(t * 60);
    const shake = after > 0 && after < .25 ? (1 - after / .25) * 9 : 0;
    g.translate((rnd(fq) - .5) * shake * 2, (rnd(fq + 5) - .5) * shake * 2);
    // A punch-in on the strike.
    const zoom = after > 0 && after < .2 ? .08 * (1 - after / .2) : 0;
    g.translate(bx0, by0); g.scale(1 + zoom, 1 + zoom); g.translate(-bx0, -by0);
    grad(g, ['#12090a', '#3a140d', '#6a2412']);
    focus(g, bx0, by0 - 20, 'rgba(242, 140, 58, .22)', t, 46, 70);
    g.fillStyle = '#1c0e0b'; g.fillRect(-40, 272, W + 80, 140);
    g.fillStyle = '#e07b3955'; g.fillRect(-40, 272, W + 80, 2);
    // The ball: slow motion off the boot, then gone.
    const u = after / .72, dist = after > 0 ? 120 * u + 420 * u * u * u : 0;
    const bx = bx0 + dist, by = after > 0 ? by0 - 4 - dist / 540 * 56 : by0 + 4;
    if (after > 0) {
      const tail = Math.max(bx0 - 10, bx - 470), len = Math.max(1, bx - tail);
      const yAt = x => by0 - 4 - (x - bx0) / 540 * 56;
      for (const [col, k] of [['#9e2a18', 1], ['#e0562a', .74], ['#f6b23f', .46], ['#fff3cf', .2]]) {
        g.fillStyle = col; g.beginPath();
        const n = 14;
        for (let i = 0; i <= n; i++) { const x = tail + len * i / n, w = 30 * k * (i / n) * (1 + (rnd(i + fq * 3) - .5) * .5); g.lineTo(x, yAt(x) - w); }
        for (let i = n; i >= 0; i--) { const x = tail + len * i / n, w = 30 * k * (i / n) * (1 + (rnd(i + 40 + fq * 3) - .5) * .5); g.lineTo(x, yAt(x) + w); }
        g.closePath(); g.fill();
      }
      for (let i = 0; i < 46; i++) {
        const born = hit + rnd(i) * .6, age = (s - born) / .22;
        if (age < 0 || age > 1) continue;
        const ub = (born - hit) / .72, x = bx0 + 120 * ub + 420 * ub * ub * ub - rnd(i + 1) * 60, y = yAt(x) + (rnd(i + 2) - .5) * 34 - age * 46;
        g.globalAlpha = 1 - age; g.fillStyle = ['#fff3cf', '#f6b23f', '#e0562a', '#9e2a18'][Math.min(3, Math.floor(age * 4))];
        const sz = 6 - age * 4; g.fillRect(Math.round(x), Math.round(y), sz, sz);
      }
      g.globalAlpha = 1;
    }
    // The shooter: the run-up, the leg drawn back, then the strike held through.
    const runX = lerp(176, 262, ease(Math.min(1, s / hit)));
    const frame = s < hit - .06 ? (s * 40) % 4 : s < hit ? 2 : 0;
    if (A && A.runner) A.runner(g, runX, 278, 6, me.look, me.kit, me.acc || {}, frame, 1, m.nation);
    bigBall(g, bx, by, 11, after > 0 ? t * 40 : 0);
    if (after > 0 && after < .2) {
      const k = after / .2;
      g.globalAlpha = 1 - k; sparkle(g, bx0, by0, 90 * (1 - k * .4), '#fff8e0'); sparkle(g, bx0, by0, 50, '#f6b23f');
      g.globalAlpha = 1;
    }
    for (let i = 0; i < 3; i++) {
      const k = (after - i * .05) / .3;
      if (k <= 0 || k >= 1) continue;
      g.strokeStyle = `rgba(255, 243, 207, ${1 - k})`; g.lineWidth = 5 * (1 - k) + 1;
      g.beginPath(); g.ellipse(bx0, by0, 30 + k * 260, 12 + k * 100, 0, 0, Math.PI * 2); g.stroke();
    }
    if (after > 0 && after < .05) flash(g, .7, '#fff8e0');
  }

  // Curve Shot, from behind the shooter: struck wide of the post, it bends back into the top corner.
  function curve(g, m, S, s, t, c) {
    const { A } = S, k = keeperOf(m);
    grad(g, ['#0b1630', '#1d3766'], 0, 100);
    crowd(g, 56, 104, t, '#151b2c');
    grad(g, ['#2f6e40', '#3f8a4f', '#4b9a5a'], 104, H);
    for (let i = 0; i < 9; i++) { const y0 = 104 + i * i * 3.2, y1 = 104 + (i + 1) * (i + 1) * 3.2; if (i % 2) { g.fillStyle = 'rgba(0, 0, 0, .07)'; g.fillRect(0, y0, W, y1 - y0); } }
    for (const fx of [40, 600]) { const gl = g.createRadialGradient(fx, 30, 4, fx, 30, 150); gl.addColorStop(0, 'rgba(255, 250, 225, .6)'); gl.addColorStop(1, 'rgba(255, 250, 225, 0)'); g.fillStyle = gl; g.fillRect(fx - 150, 0, 300, 220); }
    // The goal, its net, and the six-yard line.
    const gl = 196, gr = 524, bar = 100, base = 230;
    g.fillStyle = 'rgba(255, 255, 255, .55)'; g.fillRect(120, base + 22, 400, 2); g.fillRect(gl - 70, base + 2, 2, 20); g.fillRect(gr + 68, base + 2, 2, 20);
    g.fillStyle = 'rgba(0, 0, 0, .2)'; g.fillRect(gl + 6, bar + 6, gr - gl - 8, base - bar - 6);
    g.strokeStyle = 'rgba(255, 255, 255, .38)'; g.lineWidth = 1;
    for (let x = gl + 12; x < gr; x += 12) { g.beginPath(); g.moveTo(x, bar - 14); g.lineTo(x + 6, base - 4); g.stroke(); }
    for (let y = bar; y < base; y += 11) { g.beginPath(); g.moveTo(gl + 8, y - 10); g.lineTo(gr + 8, y - 10); g.stroke(); }
    g.fillStyle = '#f8f7f2'; g.fillRect(gl - 4, bar - 4, 6, base - bar + 4); g.fillRect(gr - 2, bar - 4, 6, base - bar + 4); g.fillRect(gl - 4, bar - 5, gr - gl + 8, 6);
    // The keeper reads the straight line and goes too late.
    const dive = s < .5 ? 0 : ease((s - .5) / .3);
    if (A && A.keeper) A.keeper(g, 360 + dive * 64, base - dive * 22, 3.2, dive, k.kit || ['#e07b39', '#252921'], k.look || null, 'keeper');
    // The path: a curve out wide of the right post and back into the top corner.
    const P0 = [210, 298], P1 = [780, 214], P2 = [480, 118];
    const at = v => [lerp(lerp(P0[0], P1[0], v), lerp(P1[0], P2[0], v), v), lerp(lerp(P0[1], P1[1], v), lerp(P1[1], P2[1], v), v)];
    const rAt = v => lerp(24, 5, Math.pow(v, .7));
    const v = s < STRIKE.curve ? 0 : Math.min(.97, ease((s - STRIKE.curve) / .8) * .97);
    // The straight line it seems to be on, for a moment.
    if (s > STRIKE.curve && s < .55) {
      g.fillStyle = `rgba(255, 255, 255, ${.4 * (1 - s / .55)})`;
      for (let i = 1; i < 18; i += 2) { const q = i / 18; g.fillRect(lerp(P0[0], 700, q), lerp(P0[1], 150, q), 3, 3); }
    }
    if (v > 0) {
      const from = Math.max(0, v - .42), n = 30;
      g.lineCap = 'round';
      for (const [col, wk] of [[c.color + '66', 2.2], [c.color, 1.1], ['#ffffff', .45]]) {
        g.strokeStyle = col;
        for (let i = 0; i < n; i++) {
          const a = from + (v - from) * i / n, b2 = from + (v - from) * (i + 1) / n, [x0, y0] = at(a), [x1, y1] = at(b2);
          g.lineWidth = Math.max(1, rAt(b2) * wk * (i / n)); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        }
      }
      g.lineCap = 'butt';
    }
    const [bx, by] = at(v), r = rAt(v);
    g.strokeStyle = 'rgba(255, 255, 255, .7)'; g.lineWidth = Math.max(1, r / 8);
    for (let i = 0; i < 2; i++) { const a = t * 14 + i * Math.PI; g.beginPath(); g.arc(bx, by, r * 1.35, a, a + 1.3); g.stroke(); }
    bigBall(g, bx, by, r, t * 26);
    const ks = s - STRIKE.curve;
    if (ks > 0 && ks < .1) { g.globalAlpha = 1 - ks / .1; sparkle(g, P0[0], P0[1], 60, '#ffffff'); g.globalAlpha = 1; }
  }

  // Chip Shot, from low down in slow motion: the ball floats over the keeper's hands against the sunset.
  function chip(g, m, S, s, t, c) {
    const { A } = S, k = keeperOf(m);
    grad(g, ['#3d2a6e', '#a8467a', '#f07a6a', '#ffbf72'], 0, 262);
    const sx = 450, sy = 200;
    g.save(); g.translate(sx, sy); g.rotate(t * .25);
    g.fillStyle = 'rgba(255, 244, 200, .12)';
    for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 520, i * Math.PI / 6, i * Math.PI / 6 + .16); g.closePath(); g.fill(); }
    g.restore();
    const sun = g.createRadialGradient(sx, sy, 10, sx, sy, 120); sun.addColorStop(0, 'rgba(255, 246, 205, 1)'); sun.addColorStop(.45, 'rgba(255, 228, 160, .9)'); sun.addColorStop(1, 'rgba(255, 210, 140, 0)');
    g.fillStyle = sun; g.fillRect(sx - 120, sy - 120, 240, 240);
    // A far goal in silhouette, then the grass.
    g.strokeStyle = 'rgba(40, 26, 52, .75)'; g.lineWidth = 4; g.strokeRect(392, 210, 150, 52);
    g.lineWidth = 1; for (let x = 402; x < 542; x += 12) { g.beginPath(); g.moveTo(x, 210); g.lineTo(x, 262); g.stroke(); }
    g.fillStyle = '#1b2f24'; g.fillRect(0, 258, W, 110);
    for (let x = 0; x < W; x += 6) { const h = 4 + rnd(x) * 9; g.beginPath(); g.moveTo(x, 260); g.lineTo(x + 3, 260 - h); g.lineTo(x + 6, 260); g.fill(); }
    // The keeper charges out, then leaps with his arms up as it goes over.
    const jump = s < .3 ? 0 : Math.sin(Math.min(1, (s - .3) / .6) * Math.PI) * 46;
    const reach = s < .3 ? 0 : s < .5 ? .3 : .6;
    silhouette(g, A, 300 + s * 30, 350 - jump, 6, reach, k.kit || ['#e07b39', '#252921'], k.look || null, '#1a1226', 'keeper', lerp(.9, 1.06, s));
    // The ball: up, a slow drift over the top, and down towards the goal.
    const u = k01((s - STRIKE.chip) / (1 - STRIKE.chip)) * 2 - 1, v = .5 + .5 * Math.sign(u) * Math.pow(Math.abs(u), 1.7);
    const at = q => [lerp(96, 470, q), lerp(306, 240, q) - Math.sin(q * Math.PI) * 210];
    for (let i = 1; i <= 9; i++) {
      const q = v - i * .022; if (q < 0) break;
      const [x, y] = at(q); g.fillStyle = `rgba(255, 249, 226, ${.55 - i * .055})`; g.beginPath(); g.arc(x, y, 7 - i * .5, 0, Math.PI * 2); g.fill();
    }
    const [bx, by] = at(v), slow = 1 - Math.min(1, Math.abs(u) / .3);
    if (slow > 0) {
      for (let i = 0; i < 3; i++) { const ph = (t * 1.6 + i / 3) % 1; g.strokeStyle = `rgba(255, 255, 255, ${slow * (1 - ph) * .8})`; g.lineWidth = 2; g.beginPath(); g.arc(bx, by, 12 + ph * 46, 0, Math.PI * 2); g.stroke(); }
      for (let i = 0; i < 5; i++) sparkle(g, bx + Math.cos(i * 1.3 + t * 2) * 30, by + Math.sin(i * 1.7 + t * 2) * 22, 4 * slow, '#fff6d0');
    }
    bigBall(g, bx, by, 10, t * 6);
  }

  // Knuckleball, from the keeper's eyes: no spin, and it dances all the way in.
  function knuckle(g, m, S, s, t, c) {
    const { A } = S, me = m.me, kit = gkKit(m), vx = 320, hz = 150;
    grad(g, ['#0a0f1c', '#18213a'], 0, hz - 26);
    crowd(g, hz - 30, hz, t, '#131a2b', 200);
    grad(g, ['#2a6a3c', '#3c8a4c', '#4a9a58'], hz, H);
    // Mowing stripes and the box, in perspective.
    for (let i = 0; i < 8; i++) { const y0 = hz + i * i * 3.6, y1 = hz + (i + 1) * (i + 1) * 3.6; if (i % 2) { g.fillStyle = 'rgba(0, 0, 0, .08)'; g.fillRect(0, y0, W, y1 - y0); } }
    g.strokeStyle = 'rgba(255, 255, 255, .55)'; g.lineWidth = 2;
    const P = (x, z) => [vx + (x - vx) / z, hz + 220 / z];
    const line = (a, b) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
    line(P(-260, 6), P(900, 6)); line(P(-260, 6), P(-260, 1.4)); line(P(900, 6), P(900, 1.4));
    line(P(130, 1.6), P(510, 1.6)); line(P(130, 1.6), P(130, 1)); line(P(510, 1.6), P(510, 1));
    // The taker, far out, just struck it.
    if (A && A.keeper) A.keeper(g, vx + 6, hz + 40, 1.3, 0, me.kit, me.look, 'press');
    // Heat haze over it all.
    g.strokeStyle = c.color + '30'; g.lineWidth = 1;
    for (let y = 44; y < 330; y += 9) { g.beginPath(); for (let x = 0; x <= W; x += 16) g.lineTo(x + Math.sin(y * .09 + t * 9 + x * .02) * 5, y + Math.sin(x * .05 + t * 7) * 2); g.stroke(); }
    // The ball comes from the boot straight at you, swerving as it comes.
    const q0 = k01((s - STRIKE.knuckle) / (1 - STRIKE.knuckle));
    const pos = q => { const d = .3 + q * 1.15; return [vx + 10 + (Math.sin(q * 17) * 90 + Math.sin(q * 31) * 40) * q * d, hz + 38 + (Math.cos(q * 13) * 50 * q - 10 * q) * d]; };
    const rad = q => 3 + 150 * Math.pow(q, 2.6);
    for (let i = 5; i >= 1; i--) { const q = q0 - i * .028; if (q <= 0) continue; const [x, y] = pos(q); g.globalAlpha = .1 + (5 - i) * .05; g.fillStyle = i % 2 ? c.color : '#7fd8f0'; g.beginPath(); g.arc(x, y, rad(q), 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
    const [bx, by] = pos(q0), r = rad(q0), jx = (rnd(Math.floor(t * 60)) - .5) * 3, jy = (rnd(Math.floor(t * 60) + 3) - .5) * 3;
    g.globalAlpha = .6; g.fillStyle = '#7fd8f0'; g.beginPath(); g.arc(bx - 3 - r * .04, by, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = c.color; g.beginPath(); g.arc(bx + 3 + r * .04, by, r, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    bigBall(g, bx + jx, by + jy, r, .4);
    // The edges close in as it arrives.
    const vg = g.createRadialGradient(320, 180, 120, 320, 180, 420); vg.addColorStop(0, 'rgba(0, 0, 0, 0)'); vg.addColorStop(1, `rgba(0, 0, 0, ${.2 + .5 * q0})`);
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    // Your gloves, a beat behind and going the wrong way.
    const lift = ease((q0 - .1) / .3), gx = -Math.sin((q0 - .08) * 17) * 70 * q0;
    for (const side of [-1, 1]) glove(g, 320 + side * 200 + gx, lerp(430, 300, lift), side, kit);
  }
  function glove(g, x, y, side, kit) {
    const rr = (x0, y0, w, h, r) => { g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x0 + w, y0, x0 + w, y0 + h, r); g.arcTo(x0 + w, y0 + h, x0, y0 + h, r); g.arcTo(x0, y0 + h, x0, y0, r); g.arcTo(x0, y0, x0 + w, y0, r); g.closePath(); };
    const dark = 'rgba(0, 0, 0, .25)';
    g.save(); g.translate(x, y); g.rotate(side * -.16);
    // Cuff, palm and fingers in the keeper's kit colour, the strap in the second.
    g.fillStyle = '#20231c';
    rr(-40, -66, 80, 150, 16); g.fill();
    g.fillStyle = kit[0];
    rr(-35, -30, 70, 80, 12); g.fill();
    for (let i = 0; i < 4; i++) { rr(-35 + i * 18, -62 + (i === 0 || i === 3 ? 8 : 0), 16, 44, 7); g.fill(); }
    g.save(); g.translate(side < 0 ? 30 : -30, 0); g.rotate(side * .5); rr(-8, -18, 16, 40, 7); g.fill(); g.restore();
    g.fillStyle = dark;
    for (let i = 1; i < 4; i++) g.fillRect(-35 + i * 18 - 2, -40, 2, 30);
    g.fillRect(-35, 34, 70, 4);
    g.fillStyle = kit[1] || '#252921'; rr(-37, 40, 74, 26, 6); g.fill();
    g.fillStyle = '#f8f7f2'; g.fillRect(-20, 50, 40, 5);
    g.fillStyle = 'rgba(255, 255, 255, .22)'; rr(-30, -26, 16, 50, 6); g.fill();
    g.restore();
  }

  return { T, STILL_T, CUT, STRIKE, length, has, sounds, draw };
})();
if (typeof module !== 'undefined') module.exports = StrikerCine;
