/* Football Striker training drills and match moments. Each drill owns its own
   simulation in 640×360 game units; the game supplies drawing helpers (G) and input. */
const StrikerDrills = (() => {
  const A = StrikerArt, C = A.C;
  const W = 640, H = 360;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const tri = t => 1 - Math.abs(((t % 2) + 2) % 2 - 1);
  const medalFor = (value, [b, s, g]) => value >= g ? 3 : value >= s ? 2 : value >= b ? 1 : 0;
  // Random faces for the other players in a drill.
  const looks = n => Array.from({ length: n }, () => ({ skin: Math.floor(rand(0, 6)), hair: Math.floor(rand(0, 10)), hairColor: Math.floor(rand(0, 6)), boots: Math.floor(rand(0, 5)), beard: Math.random() < .25 ? 1 + Math.floor(rand(0, 4)) : 0 }));

  function hud(ctx, G, left, right) {
    ctx.fillStyle = '#23352de6'; ctx.fillRect(0, 0, W, 30);
    G.text(left, 12, 20, { size: 13, weight: 700, color: C.chalk });
    if (right) G.text(right, W - 12, 20, { size: 13, weight: 700, color: C.chalk, align: 'right' });
  }
  function say(d, text, color = C.chalk, time = 1) { d.msg = { text, color, t: time }; }
  function drawMsg(ctx, G, d, y = 78) {
    if (!d.msg || d.msg.t <= 0) return;
    const w = StrikerFont.measure(d.msg.text, 24) + 32;
    ctx.fillStyle = '#23352dd9'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, y - 24, w, 36, 8); ctx.fill();
    G.text(d.msg.text, W / 2, y + 2, { size: 24, weight: 800, color: d.msg.color, align: 'center' });
  }
  function tick(d, dt) {
    if (d.msg) d.msg.t -= dt;
    if (d.ending != null) { d.ending -= dt; if (d.ending <= 0) d.phase = 'done'; return true; }
    return d.phase !== 'play';
  }
  function end(d, result, delay = 1.1) { d.result = result; d.ending = delay; }
  // A big tappable control in the bottom strip.
  function pad(G, id, x, y, w, h, label, onPress, hold) { G.button(id, x, y, w, h, label, { onPress, hold, control: true }); }
  // A training ground seen from the side: sky, the town and trees beyond, boards, then the pitch
  // stretching towards you in widening mown bands. Drawn once and reused.
  let sideImg = null;
  function sideScene(ctx) {
    if (!sideImg) {
      sideImg = document.createElement('canvas'); sideImg.width = W; sideImg.height = H;
      const g = sideImg.getContext('2d');
      let seed = 21; const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
      const sky = g.createLinearGradient(0, 0, 0, 130); sky.addColorStop(0, '#9cc7dc'); sky.addColorStop(1, '#dbe9e4');
      g.fillStyle = sky; g.fillRect(0, 0, W, 132);
      // Clouds
      g.fillStyle = '#ffffffb0';
      for (const [cx, cy, cw] of [[90, 52, 70], [300, 40, 90], [520, 60, 60]]) { g.fillRect(cx, cy, cw, 8); g.fillRect(cx + 10, cy - 6, cw - 26, 6); g.fillRect(cx + 24, cy - 10, cw - 52, 4); }
      // Town skyline
      for (let x = 0; x < W;) { const bw = 18 + Math.floor(r() * 30), bh = 18 + Math.floor(r() * 46); g.fillStyle = r() < .5 ? '#a9bcc0' : '#b7c7c8'; g.fillRect(x, 124 - bh, bw, bh); g.fillStyle = '#cfdcdc'; for (let wy = 128 - bh; wy < 118; wy += 7) for (let wx = x + 3; wx < x + bw - 4; wx += 6) if (r() < .5) g.fillRect(wx, wy, 2, 3); x += bw + 2; }
      // Tree line
      for (let x = -10; x < W + 10; x += 14) { const th = 10 + Math.floor(r() * 12); g.fillStyle = r() < .5 ? '#4f7d45' : '#5b8a4f'; g.beginPath(); g.arc(x, 130 - th / 2, th / 1.4, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#466f3f'; g.fillRect(0, 124, W, 10);
      // Advertising boards
      const adCol = ['#2f5f8a', '#b8483a', '#3c7a4a', '#252921', '#d9a441'];
      for (let x = 0, i = 0; x < W; x += 96, i++) { g.fillStyle = adCol[i % adCol.length]; g.fillRect(x, 134, 94, 12); g.fillStyle = '#ffffff30'; g.fillRect(x, 134, 94, 2); g.fillStyle = '#f4f2e8aa'; g.fillRect(x + 18, 139, 58, 3); }
      // Pitch: mown bands that widen towards you
      let y = 146, band = 6, k = 0;
      while (y < H) { g.fillStyle = k % 2 ? '#527f47' : '#5a8a4e'; g.fillRect(0, y, W, band); y += band; band = Math.round(band * 1.22) + 1; k++; }
      for (let i = 0; i < 2600; i++) { const yy = 146 + Math.floor(r() * (H - 146)); g.fillStyle = r() < .5 ? '#00000014' : '#ffffff12'; g.fillRect(Math.floor(r() * W), yy, yy > 260 ? 2 : 1, 1); }
      // A goal far off on the left and cones by the boards
      g.fillStyle = '#f4f2e8'; g.fillRect(40, 118, 2, 30); g.fillRect(96, 118, 2, 30); g.fillRect(40, 118, 58, 2);
      g.fillStyle = '#f4f2e830'; g.fillRect(42, 120, 54, 28);
      for (const cx of [430, 470, 510]) { g.fillStyle = '#e07b39'; g.beginPath(); g.moveTo(cx, 148); g.lineTo(cx + 4, 156); g.lineTo(cx - 4, 156); g.fill(); }
    }
    ctx.drawImage(sideImg, 0, 0);
  }

  // A strip of seated fans for side-on stadium scenes.
  let crowdImg = null;
  function crowdStrip() {
    if (crowdImg) return crowdImg;
    crowdImg = document.createElement('canvas'); crowdImg.width = 640; crowdImg.height = 56;
    const g = crowdImg.getContext('2d');
    let seed = 13; const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let k = 0; k < 8; k++) { const v = 150 + k * 6; g.fillStyle = `rgb(${v}, ${v + 12}, ${v + 10})`; g.fillRect(0, k * 7, 640, 7); }
    const shirts = ['#b8483a', '#2f5f8a', '#d9a441', '#f4f2e8', '#3c7a4a', '#252921', '#c96b8a'], skins = ['#f2d3b8', '#e2b48c', '#c99368', '#a86f47', '#7d4f31'];
    for (let k = 0; k < 7; k++) for (let x = 2; x < 638; x += 5) {
      if (r() < .15) continue;
      const y = 2 + k * 7;
      g.fillStyle = shirts[Math.floor(r() * shirts.length)]; g.fillRect(x, y + 2, 4, 4);
      g.fillStyle = skins[Math.floor(r() * skins.length)]; g.fillRect(x + 1, y, 2, 2);
    }
    g.fillStyle = '#6b7a78'; g.fillRect(0, 52, 640, 4);
    return crowdImg;
  }

  // ---------- Sprint and endurance run ----------
  function sprint(cfg) {
    const endurance = cfg.variant === 'endurance';
    const s = cfg.s, fx = cfg.fx;
    const dist = endurance ? 120 : 60;
    const gold = (endurance ? [23.5, 22, 20.5, 19, 17.5] : [9.6, 9.0, 8.4, 7.9, 7.4])[cfg.tier - 1] * cfg.ease;
    const marks = endurance ? [gold + 3.5, gold + 1.6, gold] : [gold + 1.5, gold + .7, gold];
    const vmax = 7 + 4 * s.sprintSpeed, accel = 2.5 + 3.5 * s.acceleration;
    const zone = 5.2 + 1.8 * s.stamina;
    const d = {
      title: endurance ? 'Endurance run' : 'Sprint duel',
      how: endurance
        ? [`Run ${dist} m. Tap left and right feet in turn.`, 'Stay in the green pace zone or your stamina drains.', 'Empty legs slow you right down. Save a burst for the finish.']
        : [`Race ${cfg.mentor.name} over ${dist} m.`, 'Wait for GO, then tap left and right feet in turn.', 'Same foot twice makes you stumble.'],
      controls: '← / → or A / D · tap the foot buttons',
      phase: 'intro', t: 0, x: 0, v: 0, cad: 0, last: '', stamina: 1, tired: 0, cd: 0, step: 0, falseStarts: 0, go: 0,
      begin() { this.phase = 'play'; this.state = 'set'; this.cd = rand(1.4, 2.3); },
      tap(foot) {
        if (this.phase !== 'play' || this.ending != null) return;
        if (this.state === 'set') { this.falseStarts++; say(this, 'False start!', C.gold, 1); this.cd = rand(1.4, 2.2); return; }
        if (foot === this.last) { this.v *= .82; say(this, 'Same foot!', C.gold, .6); return; }
        this.last = foot; this.cad += 1; this.step++;
      },
      dir(name) { if (name === 'left' || name === 'right') this.tap(name); },
      act() {},
      update(dt) {
        if (tick(this, dt)) return;
        if (this.state === 'set') { this.cd -= dt; if (this.cd <= 0) { this.state = 'run'; this.go = .8; } return; }
        this.go -= dt;
        this.t += dt;
        this.cad *= Math.exp(-dt * 2.2);
        const rate = this.cad * 2.2 * (1 + (fx.tapPower || 0));
        if (endurance) {
          if (this.tired > 0) { this.tired -= dt; if (this.tired <= 0) this.stamina = .3; }
          else if (rate > zone) {
            this.stamina -= (rate - zone) * .055 * dt * (1 + (fx.staminaDrain || 0)) * (1.25 - .5 * s.stamina);
            if (this.stamina <= 0) { this.stamina = 0; this.tired = 2.2; say(this, 'Out of gas!', C.gold, 1); }
          } else this.stamina = Math.min(1, this.stamina + .06 * dt);
        }
        const target = vmax * Math.min(1, rate / 7.5) * (this.tired > 0 ? .45 : 1);
        const dv = target - this.v;
        this.v += dv > 0 ? Math.min(dv, accel * dt) : Math.max(dv, -accel * 1.6 * dt);
        this.x += this.v * dt;
        if (this.x >= dist) {
          this.x = dist;
          const medal = medalFor(-this.t, marks.map(m => -m));
          const beat = this.t <= gold;
          say(this, beat ? `${this.t.toFixed(2)} s — you beat ${cfg.mentor.nick}!` : `${this.t.toFixed(2)} s`, beat ? C.gold : C.chalk, 2);
          end(this, { medal, score: clamp((marks[0] * 1.25 - this.t) / (marks[0] * 1.25 - gold), 0, 1), summary: `${this.t.toFixed(2)} s over ${dist} m`, detail: `Bronze ${marks[0].toFixed(1)} s · Silver ${marks[1].toFixed(1)} s · Gold ${marks[2].toFixed(1)} s` }, 1.4);
        }
      },
      ghostX() {
        const u = clamp(this.t / gold, 0, 1);
        return dist * (u < .2 ? 2.5 * u * u : u - .1) / .9;
      },
      draw(ctx, G) {
        const scale = endurance ? 9 : 10;
        const cam = clamp(this.x * scale - 180, 0, dist * scale - 380);
        ctx.fillStyle = C.sky; ctx.fillRect(0, 0, W, 132);
        // Stands with a crowd, scrolling a little slower than the track
        const crowd = crowdStrip(), off = ((cam * .4) % crowd.width + crowd.width) % crowd.width;
        ctx.drawImage(crowd, -off, 76); ctx.drawImage(crowd, crowd.width - off, 76);
        ctx.fillStyle = '#c0644a'; ctx.fillRect(0, 132, W, 150);
        ctx.fillStyle = '#4f7d45'; ctx.fillRect(0, 282, W, 78);
        ctx.fillStyle = '#f4f2e8';
        for (const ly of [132, 207, 280]) ctx.fillRect(0, ly, W, 2);
        for (let m = 0; m <= dist; m += 10) {
          const mx = 40 + m * scale - cam;
          if (mx < -40 || mx > W + 40) continue;
          ctx.fillStyle = m === dist ? '#f4f2e8' : '#f4f2e880';
          ctx.fillRect(mx, 132, m === dist ? 4 : 2, 150);
          G.text(m + ' m', mx + 4, 146, { size: 10, color: '#f4f2e8' });
        }
        const gx = 40 + this.ghostX() * scale - cam;
        A.runner(ctx, gx, 202, 3, cfg.mentor.look, cfg.mentor.kit, {}, this.state === 'run' ? (this.t * 9) % 4 : -1, 1, undefined, .55);
        G.text(cfg.mentor.nick, gx + 24, 160, { size: 10, color: '#f4f2e8' });
        A.runner(ctx, 40 + this.x * scale - cam, 274, 3, cfg.look, cfg.kit, cfg.acc, this.state === 'run' ? this.step % 4 : -1, 1, cfg.nation);
        hud(ctx, G, `${this.title} · ${cfg.mentor.nick}`, `${this.t.toFixed(2)} s · ${Math.max(0, dist - this.x).toFixed(0)} m to go`);
        // Cadence meter
        const rate = this.cad * 2.2 * (1 + (fx.tapPower || 0));
        G.panel(170, 36, 300, 34, { fill: '#23352dcc', stroke: 'transparent' });
        G.text('Pace', 180, 57, { size: 11, color: C.chalk });
        ctx.fillStyle = '#ffffff25'; ctx.fillRect(220, 46, 236, 14);
        if (endurance) { ctx.fillStyle = '#2f7a4a99'; ctx.fillRect(220 + 236 * (zone - 1.2) / 9, 46, 236 * 1.2 / 9, 14); }
        ctx.fillStyle = C.gold; ctx.fillRect(220, 46, 236 * clamp(rate / 9, 0, 1), 14);
        if (endurance) {
          G.panel(480, 36, 150, 34, { fill: '#23352dcc', stroke: 'transparent' });
          G.text('Stamina', 490, 57, { size: 11, color: C.chalk });
          ctx.fillStyle = '#ffffff25'; ctx.fillRect(546, 46, 74, 14);
          ctx.fillStyle = this.tired > 0 ? C.bad : this.stamina < .3 ? C.gold : '#7fc28e'; ctx.fillRect(546, 46, 74 * this.stamina, 14);
        }
        if ((this.phase === 'play' && this.state === 'set' && !(this.msg && this.msg.t > 0)) || this.go > 0) G.panel(W / 2 - 80, 86, 160, 42, { fill: '#f8f7f2ee', stroke: 'transparent' });
        if (this.phase === 'play' && this.state === 'set' && !(this.msg && this.msg.t > 0)) G.text(this.cd > .7 ? 'Ready…' : 'Set…', W / 2, 116, { size: 30, weight: 800, align: 'center', color: C.ink });
        if (this.go > 0) G.text('GO!', W / 2, 118, { size: 38, weight: 800, align: 'center', color: C.orange });
        drawMsg(ctx, G, this, 108);
        if (this.phase === 'play') {
          pad(G, 'left-foot', 16, 286, 150, 64, 'Left foot', () => this.tap('left'));
          pad(G, 'right-foot', W - 166, 286, 150, 64, 'Right foot', () => this.tap('right'));
        }
      }
    };
    return d;
  }

  // ---------- Shooting: aim, pick the shot, hold for power ----------
  const SHOTS = {
    place: { label: 'PLACE', sub: 'curl it · 1', err: .7, speed: [70, 50], keeper: .9 },
    power: { label: 'POWER', sub: 'drive it · 2', err: 2.2, speed: [74, 56], keeper: 1.35 },
    chip: { label: 'CHIP', sub: 'lift it · 3', err: 1.3, speed: [44, 24], keeper: 1.3 }
  };
  function shoot(cfg) {
    const s = cfg.s, fx = cfg.fx, bonus = cfg.bonus || {}, dd = cfg.d;
    const variant = cfg.variant || 'finishing';
    const long = variant === 'long' || variant === 'longshot';
    const moment = cfg.mode === 'moment';
    const goal = long ? { x: 200, y: 92, w: 240, h: 80 } : { x: 160, y: 66, w: 320, h: 108 };
    const aimStat = long ? s.longShots : s.finishing;
    const steady = Math.max(.2, 1 - (fx.aimSteady || 0) - (bonus.aim || 0));
    const sway = (3 + 13 * (1 - aimStat)) * steady;
    const sweetHi = Math.min(.95, .72 + .12 * s.shotPower + .1 * (fx.powerSlow || 0)), sweetLo = sweetHi - .2;
    const chargeTime = .85 * (1 + .3 * (fx.powerSlow || 0));
    const targetR = 15 * (1 + (fx.targetSize || 0));
    const corners = variant === 'finishing' ? [[goal.x + 24, goal.y + 22], [goal.x + goal.w - 24, goal.y + 22], [goal.x + 24, goal.y + goal.h - 20], [goal.x + goal.w - 24, goal.y + goal.h - 20]] : [];
    const speedMark = 100 + 6 * (cfg.tier || 3);
    const opp = cfg.oppKit || ['#3f6377', '#f4f2e8'];
    const S = (label, o = {}) => ({ label, ox: 0, out: 0, wall: false, press: 0, ...o });
    const side = () => (Math.random() < .5 ? -1 : 1);
    const plans = {
      finishing: [S('Edge of the box'), S('Angled from the left', { ox: -1 }), S('Angled from the right', { ox: 1 }), S('One-on-one: the keeper rushes out', { out: .7 }), S('Quick, a defender is closing!', { press: 1.7 - .4 * dd, ox: rand(-.5, .5) })],
      power: [S('Hit it hard'), S('Hit it hard', { ox: rand(-.5, .5) }), S('First time, quick!', { press: 1.5 - .3 * dd }), S('Hit it hard', { ox: rand(-.5, .5) }), S('Through on the keeper', { out: .5 })],
      long: [S('From 25 metres'), S('Free kick: over or round the wall', { wall: true, ox: -.5 }), S('From 30 metres, angled', { ox: side() * .6 }), S('Free kick: over or round the wall', { wall: true, ox: .5 }), S('From range, a defender closing', { press: 2 - .4 * dd })],
      shot: [S('Through on goal: the keeper comes out', { out: .6, press: 2.6 - .6 * dd })],
      longshot: [S('Space to shoot from range', { press: 2.8 - .6 * dd, ox: rand(-.4, .4) })]
    };
    const scenes = plans[variant] || plans.finishing;
    const shots = scenes.length;
    const marks = long || variant === 'power' ? [6, 9, 12] : [5, 8, 11];
    const d = {
      title: moment ? (long ? 'Long-range strike' : 'Shot on goal') : { finishing: 'Finishing school', power: 'Power shooting', long: 'Long-range shooting' }[variant],
      how: [
        'Aim with the arrows or by dragging. The ring sways, more as you power up; Finishing steadies it.',
        'Hold PLACE, POWER or CHIP (or 1/2/3 then hold K, or Space twice) and let go in the green band. Too much skies it.',
        variant === 'finishing' ? 'Place it in the corners, and chip a keeper who rushes out. Corner circles score extra.' : variant === 'power' ? `Shots over ${speedMark} km/h earn a bonus.` : long ? 'Beat the wall by going over it or round it. Every goal from range is worth 3.' : 'One chance. Make it count.'
      ],
      controls: 'Arrows / drag to aim · hold PLACE, POWER or CHIP',
      phase: 'intro', shot: 0, points: 0, goals: 0, t: rand(0, 6), state: 'aim', type: 'place', charge: 0, spaceCharge: false, flight: null, log: [], scene: scenes[0],
      begin() { this.phase = 'play'; this.reset(); },
      reset() {
        const sc = this.scene = scenes[this.shot];
        this.state = 'aim'; this.charge = 0; this.flight = null; this.spaceCharge = false; this.pressT = sc.press;
        this.aim = { x: goal.x + goal.w / 2 - sc.ox * goal.w * .25, y: goal.y + goal.h / 2 };
        this.keeperX = goal.x + goal.w / 2 + sc.ox * goal.w * .18; this.keeperY = goal.y + goal.h - 4;
        this.dive = null; this.kd = null; this.post = null;
        this.wall = sc.wall ? { x: goal.x + goal.w / 2 + sc.ox * 46, top: goal.y + goal.h * .44, w: 104 } : null;
      },
      reticle() {
        const k = (1 + 1.3 * this.charge) * (this.pressT > 0 && this.pressT < 1 ? 1.35 : 1);
        return { x: this.aim.x + Math.sin(this.t * 3.3) * sway * k, y: this.aim.y + Math.sin(this.t * 2.6 + 1.3) * sway * .8 * k };
      },
      key(n) { const t = ['place', 'power', 'chip'][n - 1]; if (t && this.state === 'aim') this.type = t; },
      act() {
        if (this.phase !== 'play' || this.ending != null || this.state !== 'aim') return;
        if (!this.spaceCharge) this.spaceCharge = true; else { this.spaceCharge = false; this.strike(); }
      },
      dir() {},
      pointer(kind, x, y) { if ((kind === 'down' || kind === 'move') && y < 280 && this.state === 'aim') this.aim = { x: clamp(x, goal.x - 30, goal.x + goal.w + 30), y: clamp(y, goal.y - 30, goal.y + goal.h + 10) }; },
      strike() {
        const T = SHOTS[this.type], p = Math.max(.2, this.charge), sc = this.scene, at = this.reticle();
        // Shooting across goal from an angle, or past the top of the green band, costs accuracy.
        const farSide = sc.ox && Math.sign(at.x - (goal.x + goal.w / 2)) === -Math.sign(sc.ox);
        // A chip needs a softer touch than the green band.
        const over = Math.max(0, p - (this.type === 'chip' ? sweetHi - .12 : sweetHi));
        const err = (3 + (1 - aimStat) * 20) * T.err * (1 + over * 3) * steady * (farSide ? 1 + .4 * Math.abs(sc.ox) : 1) + (long ? 6 : 0);
        const a = rand(0, Math.PI * 2), r = Math.abs(rand(-1, 1) + rand(-1, 1)) * err / 2;
        let tx = at.x + Math.cos(a) * r, ty = at.y + Math.sin(a) * r;
        if (over > .02) ty -= over * 240 * (this.type === 'chip' ? .6 : 1);
        if (this.type === 'power') ty -= Math.max(0, p - .5) * 50; // a driven shot rises
        const sweet = p >= sweetLo && p <= sweetHi + .02;
        const kmh = Math.round(T.speed[0] + T.speed[1] * Math.min(p, sweetHi) + 25 * s.shotPower * (this.type === 'chip' ? .3 : 1) + (long ? 12 * s.longShots : 0) + (sweet ? 8 : 0));
        const time = (long ? .85 : .62) * 110 / kmh * (this.type === 'chip' ? 1.35 : 1);
        this.flight = { tx, ty, t: 0, time, kmh, weak: p < .35, type: this.type };
        this.state = 'flight'; this.charge = 0;
        OGAudio.play('hit');
      },
      update(dt, input) {
        this.t += dt;
        if (tick(this, dt)) return;
        const held = (input && input.held) || {};
        if (this.state === 'aim') {
          const ax = (held.right ? 1 : 0) - (held.left ? 1 : 0), ay = (held.down ? 1 : 0) - (held.up ? 1 : 0);
          if (ax || ay) this.aim = { x: clamp(this.aim.x + ax * 170 * dt, goal.x - 30, goal.x + goal.w + 30), y: clamp(this.aim.y + ay * 170 * dt, goal.y - 30, goal.y + goal.h + 10) };
          const pad = held.place ? 'place' : held.power ? 'power' : held.chip ? 'chip' : null;
          if (pad) this.type = pad;
          const charging = !!pad || !!held.shoot || this.spaceCharge;
          if (charging) { this.charge = Math.min(1, this.charge + dt / chargeTime); this.wasCharging = true; }
          else if (this.wasCharging) { this.wasCharging = false; this.strike(); return; }
          if (this.pressT > 0) {
            this.pressT -= dt;
            if (this.pressT <= 0) { this.log.push(false); this.shot++; say(this, 'Closed down! Too slow', C.chalk, 1); OGAudio.play('failure'); this.state = 'after'; this.after = 1; this.lastText = 'blocked'; }
          }
        } else if (this.state === 'flight') {
          const f = this.flight, sc = this.scene;
          f.t += dt;
          const react = (.31 - .1 * dd + (long ? .03 : 0)) * (1 + (fx.keeperSlow || 0) + (bonus.keeper || 0));
          if (f.t > react) {
            const speed = (230 + (long ? 110 : 170) * dd) * (f.weak ? 1.6 : 1) * (long ? .62 : 1);
            const homeY = goal.y + goal.h - 4;
            // A keeper who has come out cannot get back for a ball lifted over him.
            const lifted = f.type === 'chip' && sc.out > .3;
            const aimX = clamp(f.tx, goal.x + 8, goal.x + goal.w - 8), aimY = lifted ? Math.max(homeY - 8, f.ty + 18) : clamp(f.ty + 18, goal.y + 40, homeY);
            const dx = aimX - this.keeperX, dy = aimY - this.keeperY, len = Math.hypot(dx, dy) || 1, step = Math.min(len, speed * dt);
            this.keeperX += dx / len * step; this.keeperY += dy / len * step;
            if (!this.dive) this.dive = this.plan(f, speed, aimX, aimY);
          }
          this.pose(dt);
          if (f.t >= f.time) this.resolve();
        } else if (this.state === 'after') {
          this.after -= dt; this.pose(dt); this.ballAfter(dt);
          if (this.after <= 0) { if (this.shot >= shots) this.finish(); else this.reset(); }
        }
      },
      // The keeper's body (feet point, lean) through the dive, then the landing, lying and getting up.
      pose(dt) {
        const P = this.dive;
        if (!P) return;
        const f = this.flight, ease = k => Math.sin(Math.min(1, k) * Math.PI / 2);
        if (this.state === 'flight') {
          // Push off: fast across at first, a small extra lift mid-flight, the lean coming on through the dive.
          const k = clamp((f.t - P.t0) / P.T, 0, 1), e = ease(k), bump = Math.abs(P.ang) > .3 ? 4 * P.u * 4 * k * (1 - k) : 0;
          this.kd = { x: P.x0 + (P.fx - P.x0) * e, y: P.g0 + (P.fy - P.g0) * e - bump, ang: P.ang * Math.min(1, k * 1.35) };
          return;
        }
        const kd = this.kd || (this.kd = { x: P.fx, y: P.fy, ang: P.ang }), t = 1 - this.after;
        if (P.close && Math.abs(P.ang) < .3) { kd.y += (P.g0 - kd.y) * Math.min(1, dt * 12); kd.ang *= Math.exp(-dt * 10); return; }
        // Down onto his side under gravity, roll flat, lie there, then get back up.
        const s = Math.sign(P.ang) || 1;
        kd.vy = (kd.vy || 0) + 1500 * dt; kd.y = Math.min(P.g0, kd.y + kd.vy * dt);
        if (t < .62) { const want = s * 1.42; kd.ang += (want - kd.ang) * Math.min(1, dt * 14); kd.x -= s * dt * 40 * (kd.y < P.g0 ? 1 : 0); }
        else kd.ang += (0 - kd.ang) * Math.min(1, dt * 9);
      },
      // What the ball does once it reaches the goal: into the net, held, parried wide, tipped over, or away.
      ballAfter(dt) {
        const b = this.post;
        if (!b || b.held) return;
        b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r = Math.max(2.4, b.r + b.dr * dt);
        if (b.floor != null && b.y > b.floor) { b.y = b.floor; b.vy = -b.vy * .3; b.vx *= .5; }
        b.a = Math.max(0, b.a - b.fade * dt);
      },
      // How far from his body the keeper gets to a shot (a keeper off his line covers more of the goal).
      reach(f) {
        const sc = this.scene, chipOver = f.type === 'chip' && sc.out > .3 && f.ty < goal.y + goal.h * .62;
        const reach = (16 + (long ? 9 : 12) * dd) * (long ? .85 : 1) * (f.weak ? 1.6 : 1) * SHOTS[f.type].keeper * (1 + sc.out * 3) * (chipOver ? .4 : 1);
        return { reach, chipOver };
      },
      // The dive he makes once he has read the shot: where his body springs to so that his gloves end on the
      // ball (a save) or as near as he gets (a goal). The save itself is decided in resolve(); this only animates it.
      plan(f, speed, aimX, aimY) {
        const sc = this.scene, left = Math.max(0, f.time - f.t), dx = aimX - this.keeperX, dy = aimY - this.keeperY;
        const len = Math.hypot(dx, dy) || 1, step = Math.min(len, speed * left), kx = this.keeperX + dx / len * step, ky = this.keeperY + dy / len * step;
        const { reach } = this.reach(f);
        let near = [kx, ky - 18], bd = Math.hypot(f.tx - kx, f.ty - ky + 18);
        if (Math.hypot(f.tx - kx, f.ty - ky) < bd) { near = [kx, ky]; bd = Math.hypot(f.tx - kx, f.ty - ky); }
        const k = bd < reach ? 1 : reach / bd, hx = near[0] + (f.tx - near[0]) * k, hy = near[1] + (f.ty - near[1]) * k;
        const u = (long ? 2 : 2.4) * (1 + sc.out * .45) * 30 / 22, L = 22 * u, x0 = this.keeperX, g0 = this.keeperY + 2 + sc.out * 42;
        const d = hx - x0, h = g0 - hy, close = Math.abs(d) < 7 * u;
        // Lean towards the ball; never so upright that his feet would leave the ground by more than a spring allows.
        let ang = close ? 0 : clamp(Math.atan2(d, Math.max(4, h - 6 * u)), -1.45, 1.45);
        const spring = 9 * u;
        if (!close && h - L * Math.cos(ang) > spring) ang = Math.sign(d) * Math.max(Math.abs(ang), Math.acos(clamp((h - spring) / L, -1, 1)));
        let fx = close ? x0 + d * .8 : hx - L * Math.sin(ang), fy = close ? hy + (h > L ? L : 13 * u) : hy + L * Math.cos(ang);
        fy = clamp(fy, g0 - spring, g0);
        return { x0, g0, fx, fy, ang, u, L, close, catchY: hy, t0: f.t, T: Math.max(.08, left) };
      },
      resolve() {
        const f = this.flight, sc = this.scene, T = SHOTS[f.type];
        const inside = f.tx > goal.x + 4 && f.tx < goal.x + goal.w - 4 && f.ty > goal.y + 4 && f.ty < goal.y + goal.h;
        const wood = !inside && f.tx > goal.x - 4 && f.tx < goal.x + goal.w + 4 && f.ty > goal.y - 4 && f.ty < goal.y + goal.h;
        const w = this.wall;
        const { reach, chipOver } = this.reach(f);
        let text, color = C.chalk, scored = false;
        if (w && Math.abs(f.tx - w.x) < w.w / 2 && f.ty > w.top - 2) text = 'Into the wall';
        else if (wood) text = 'Off the woodwork!';
        else if (!inside) text = f.ty < goal.y ? 'Over the bar' : 'Wide';
        // A keeper off his line narrows the angle: he covers more of the goal (his reach is bigger).
        else if (Math.hypot(f.tx - this.keeperX, f.ty - (this.keeperY - 18)) < reach || Math.hypot(f.tx - this.keeperX, f.ty - this.keeperY) < reach) text = 'Saved!';
        else { text = 'GOAL!'; color = C.gold; scored = true; }
        let pts = 0;
        if (scored) { this.goals++; pts += long ? 3 : 2; }
        if (scored && corners.some(([cx, cy]) => Math.hypot(f.tx - cx, f.ty - cy) < targetR + 3)) { pts++; text = 'Top bins!'; }
        if (scored && chipOver) { pts++; text = 'What a chip!'; }
        if (variant === 'power' && (scored || text === 'Saved!') && f.kmh >= speedMark) { pts++; text += ` ${f.kmh} km/h`; }
        this.points += pts; this.shot++; this.log.push(scored);
        // The ball's last moments: it ripples the net and drops, sticks in his gloves, is parried round the post or
        // tipped over, or flies on past the frame.
        const post = this.post = { x: f.tx, y: f.ty, vx: 0, vy: 0, g: 0, r: 4, dr: 0, a: 1, fade: 0, floor: null, held: false };
        const dv = this.dive, dir = dv ? Math.sign(dv.ang) || (f.tx < this.keeperX ? -1 : 1) : 1;
        if (scored) Object.assign(post, { vx: rand(-10, 10), vy: 10, g: 300, dr: -1.5, floor: goal.y + goal.h - 3 });
        else if (text === 'Saved!' || text.startsWith('Saved!')) {
          const hard = f.type === 'power' && !f.weak, high = f.ty < goal.y + 26;
          if (dv && dv.close) {
            // Straight at him: usually gathered into his body; a hard one comes back off him towards you.
            if (Math.random() < (hard ? .45 : .88)) post.held = true;
            else Object.assign(post, { vx: rand(-50, 50), vy: rand(60, 110), g: 120, dr: 7, fade: .9 });
          } else if (!hard && Math.random() < .6) post.held = true;
          else if (high) Object.assign(post, { vx: dir * rand(10, 40), vy: -220, g: 330, dr: -2.5, fade: 1.4 });
          else Object.assign(post, { vx: dir * rand(170, 260), vy: -rand(40, 140), g: 420, dr: 2, fade: .9 });
        } else if (text === 'Off the woodwork!') Object.assign(post, { vx: (f.tx < goal.x + goal.w / 2 ? 1 : -1) * rand(60, 140), vy: rand(40, 90), g: 300, dr: 5, fade: .8 });
        else if (text === 'Into the wall') Object.assign(post, { vx: rand(-60, 60), vy: 60, g: 500, dr: 3, fade: .9 });
        else Object.assign(post, { vx: (f.tx - 330) * .6, vy: f.ty < goal.y ? -140 : -20, g: 120, dr: -2, fade: 1.6 });
        OGAudio.play(scored ? 'success' : 'failure');
        say(this, text, color, 1);
        this.state = 'after'; this.after = 1; this.lastSpeed = f.kmh;
      },
      finish() {
        if (moment) end(this, { success: this.goals > 0, summary: this.goals ? 'Goal!' : 'No goal' }, .2);
        else end(this, { medal: medalFor(this.points, marks), score: this.points / 15, summary: `${this.goals} of ${shots} scored · ${this.points} points`, detail: `Bronze ${marks[0]} · Silver ${marks[1]} · Gold ${marks[2]} points` }, .2);
      },
      draw(ctx, G) {
        const sc = this.scene, playing = this.phase === 'play';
        A.turf(ctx, 0, 0, W, H, 40);
        ctx.fillStyle = '#4b7a42'; ctx.fillRect(0, 0, W, goal.y - 10);
        ctx.fillStyle = '#3d6637'; for (let i = 0; i < 32; i++) ctx.fillRect(i * 20, 8 + (i % 3) * 6, 12, goal.y - 30);
        ctx.fillStyle = C.chalk; ctx.fillRect(0, goal.y + goal.h, W, 2);
        if (!long) { ctx.strokeStyle = C.chalk; ctx.lineWidth = 2; ctx.strokeRect(goal.x - 90, goal.y + goal.h, goal.w + 180, 120); ctx.strokeRect(goal.x - 30, goal.y + goal.h, goal.w + 60, 44); }
        ctx.fillStyle = '#e9efe4'; ctx.fillRect(goal.x, goal.y, goal.w, goal.h);
        ctx.strokeStyle = '#c5cfc0'; ctx.lineWidth = 1; ctx.beginPath();
        for (let x = goal.x; x <= goal.x + goal.w; x += 10) { ctx.moveTo(x + .5, goal.y); ctx.lineTo(x + .5, goal.y + goal.h); }
        for (let y = goal.y; y <= goal.y + goal.h; y += 10) { ctx.moveTo(goal.x, y + .5); ctx.lineTo(goal.x + goal.w, y + .5); }
        ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(goal.x - 5, goal.y - 5, goal.w + 10, 5); ctx.fillRect(goal.x - 5, goal.y - 5, 5, goal.h + 5); ctx.fillRect(goal.x + goal.w, goal.y - 5, 5, goal.h + 5);
        for (const [cx, cy] of corners) { ctx.strokeStyle = C.orange; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, targetR, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = '#bd411c25'; ctx.fill(); }
        const ks = (long ? 2 : 2.4) * (1 + sc.out * .45);
        const kd = this.kd, g0 = this.dive ? this.dive.g0 : this.keeperY + 2 + sc.out * 42;
        if (kd) {
          // Off the ground his shadow stays on the grass under him, stretched along his body.
          const sa = Math.sin(kd.ang), lift = g0 - kd.y, U = ks * 30 / 22;
          ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(.08, .16 - lift * .002)})`; ctx.beginPath();
          ctx.ellipse(kd.x + sa * 10 * U, g0 + 1, (5 + Math.abs(sa) * 9) * U, 1.4 * ks, 0, 0, Math.PI * 2); ctx.fill();
          A.keeper(ctx, kd.x, kd.y, ks, kd.ang / 1.15);
        } else A.keeper(ctx, this.keeperX, g0 + (playing && this.state === 'aim' && Math.sin(this.t * 5) > .3 ? 1 : 0), ks, 0);
        // The wall stands in front of the keeper.
        if (this.wall) { const faces = this.wallLooks || (this.wallLooks = looks(5)); for (let i = 0; i < 4; i++) A.keeper(ctx, this.wall.x - this.wall.w / 2 + 13 + i * 26, goal.y + goal.h + 8, long ? 2.2 : 2.6, 0, opp, faces[i], 'wall'); }
        // Ball
        const start = { x: 330 + sc.ox * 120, y: long ? 282 : 276 };
        if (this.state === 'after' && this.post) {
          const b = this.post;
          if (b.held && this.kd) {
            // In his gloves: above his head on a dive, at his chest when he took it standing.
            const kd = this.kd, U = ks * 30 / 22, up = Math.abs(kd.ang) > .1 ? 21 * U : this.dive && this.dive.g0 - this.dive.catchY < 12 * U ? 11 * U : 13 * U;
            A.ball(ctx, kd.x + Math.sin(kd.ang) * up, kd.y - Math.cos(kd.ang) * up, 4);
          } else if (b.a > 0) { ctx.globalAlpha = b.a; A.ball(ctx, b.x, b.y, b.r); ctx.globalAlpha = 1; }
        } else if (this.flight && (this.state === 'flight' || this.state === 'after')) {
          const f = this.flight, u = clamp(f.t / f.time, 0, 1), arc = f.type === 'chip' ? 70 : 18;
          A.ball(ctx, start.x + (f.tx - start.x) * u, start.y + (f.ty - start.y) * u - Math.sin(u * Math.PI) * arc, 8 - 4 * u);
        } else A.ball(ctx, start.x, start.y, 8);
        A.runner(ctx, start.x - 22, start.y + 14, 2.4, cfg.look, cfg.kit, cfg.acc, this.charge > 0 ? 2 : -1, 1, cfg.nation);
        // A defender closing you down
        if (playing && this.state === 'aim' && sc.press > 0) {
          const u = clamp(1 - this.pressT / sc.press, 0, 1);
          A.keeper(ctx, start.x + 150 - u * 110, start.y + 16, 2, 0, opp, (this.wallLooks || (this.wallLooks = looks(5)))[4], 'press');
        }
        if (playing && this.state === 'aim') {
          const r = this.reticle();
          ctx.strokeStyle = C.orange; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(r.x, r.y, 9, 0, Math.PI * 2); ctx.moveTo(r.x - 15, r.y); ctx.lineTo(r.x + 15, r.y); ctx.moveTo(r.x, r.y - 15); ctx.lineTo(r.x, r.y + 15); ctx.stroke();
          G.text(SHOTS[this.type].label, r.x, r.y - 20, { size: 10, align: 'center', color: C.chalk, weight: 700, shadow: '#23352d' });
        }
        // Power meter with its green band
        const mx = 590, my = 100, mh = 170;
        G.panel(mx - 10, my - 26, 42, mh + 36, { fill: '#23352dcc', stroke: 'transparent' });
        G.text('Power', mx + 11, my - 10, { size: 10, align: 'center', color: C.chalk });
        ctx.fillStyle = '#ffffff25'; ctx.fillRect(mx, my, 22, mh);
        ctx.fillStyle = '#2f7a4acc'; ctx.fillRect(mx, my + mh * (1 - sweetHi), 22, mh * (sweetHi - sweetLo));
        ctx.fillStyle = '#b8483a88'; ctx.fillRect(mx, my, 22, mh * (1 - sweetHi - .02));
        ctx.fillStyle = C.gold; ctx.fillRect(mx - 4, my + mh * (1 - this.charge) - 2, 30, 4);
        hud(ctx, G, moment ? this.title : `${this.title} · ${cfg.mentor.nick}`, moment ? '' : `Shot ${Math.min(this.shot + 1, shots)} / ${shots} · ${this.points} pts`);
        if (playing) G.text(sc.label, 12, 48, { size: 12, color: C.chalk, weight: 700, shadow: '#23352d' });
        if (playing && sc.press > 0 && this.state === 'aim') {
          ctx.fillStyle = '#23352dcc'; ctx.fillRect(12, 56, 150, 8);
          ctx.fillStyle = this.pressT < 1 ? C.bad : C.gold; ctx.fillRect(13, 57, 148 * clamp(this.pressT / sc.press, 0, 1), 6);
        }
        if (variant === 'power' && this.lastSpeed) G.text(`${this.lastSpeed} km/h`, 12, 80, { size: 14, weight: 700, color: C.chalk });
        if (!moment) this.log.forEach((g, i) => { ctx.fillStyle = g ? C.gold : '#ffffff40'; ctx.beginPath(); ctx.arc(24 + i * 18, 330, 6, 0, Math.PI * 2); ctx.fill(); });
        drawMsg(ctx, G, this, 228);
        if (playing) {
          ['place', 'power', 'chip'].forEach((t, i) => {
            const x = 270 + i * 108, T = SHOTS[t];
            G.button('shot-' + t, x, 294, 100, 54, T.label, { sub: T.sub, control: true, hold: t, disabled: this.state !== 'aim' });
            if (this.type === t && this.state === 'aim') { ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - 2, 292, 104, 58, 9); ctx.stroke(); }
          });
          if (this.state === 'aim') G.text('Drag to aim', 150, 330, { size: 10, align: 'center', color: '#f4f2e8aa' });
        }
      }
    };
    return d;
  }

  // ---------- Skill move clips ----------
  // A skill move is a short clip of a jointed player and a real ball (skills.js); the drills play it at
  // the player's spot, facing th, mirrored by s.
  const SKC = () => (typeof StrikerSkills !== 'undefined' ? StrikerSkills : null);
  const whoOf = cfg => cfg._who || (cfg._who = { look: cfg.look, kit: cfg.kit, acc: cfg.acc || {}, nation: cfg.nation, key: JSON.stringify([cfg.look, cfg.kit, cfg.acc || {}, cfg.nation]) });
  // Clip space (forward, to his right) to the screen.
  const clipDir = (T, v) => [Math.cos(T.th) * v[0] - Math.sin(T.th) * T.s * v[1], Math.sin(T.th) * v[0] + Math.cos(T.th) * T.s * v[1]];
  // The ball as the drills draw it (its centre on screen) at clip time t.
  function clipBall(T, t) { const q = SKC().place(T.c, t, T.x0, T.y0, T.th, T.s); return { x: q.ball[0], y: q.ball[1] - q.ball[2], z: q.ball[2] - SKC().R, gy: q.ball[1] }; }
  function drawClip(ctx, cfg, T, t) {
    const SK = SKC(), c = T.c, held = c.rel == null || t < c.rel, q = SK.place(c, t, T.x0, T.y0, T.th, T.s);
    const ball = () => {
      const bz = q.ball[2] - SK.R;
      ctx.fillStyle = '#00000038'; ctx.beginPath(); ctx.ellipse(Math.round(q.ball[0] + 1 + bz * .3), Math.round(q.ball[1] + 1), 3, 1.5, 0, 0, Math.PI * 2); ctx.fill();
      A.ball(ctx, q.ball[0], q.ball[1] - q.ball[2], 3);
    };
    if (!held && q.ball[1] < q.y) ball();
    SK.draw(ctx, q.x, q.y, c, Math.min(t, c.dur), T.th, T.s, whoOf(cfg), { ball: held });
    if (!held && q.ball[1] >= q.y) ball();
    return q;
  }

  // ---------- Skill moves (lesson): Joga Bonito ----------
  // Defenders run at you one after another. Each shows how he will try to win the ball (a tell),
  // and always does exactly that; answer with the trick that beats it, as he reaches the gold ring.
  const TELLS = {
    slide: { word: 'SLIDE', counter: 'flick', color: '#e07b39' },
    lunge: { word: 'LUNGE', counter: 'cut', color: '#5aa9d6' },
    block: { word: 'BLOCK', counter: 'nutmeg', color: '#f2c94c' },
    charge: { word: 'CHARGE', counter: 'spin', color: '#e0483a' }
  };
  const TRICKS = {
    flick: { label: 'FLICK', beats: 'slide', ids: ['juggle', 'heelflick', 'ballhop', 'rainbow', 'sombrero', 'aroundworld', 'seal', 'flickvolley'], basic: 'Flick Over', basicId: 'sombrero' },
    cut: { label: 'CUT', beats: 'lunge', ids: ['bodyfeint', 'stepover', 'revstep', 'doublestep', 'elastico', 'revelastico', 'tripleelastico', 'lanechange', 'croqueta', 'feintexit', 'chop', 'hocus', 'fakeshot', 'fakepass', 'rabona'], basic: 'Quick Cut', basicId: 'feintexit' },
    nutmeg: { label: 'NUTMEG', beats: 'block', ids: ['nutmeg', 'stopgo', 'ballroll', 'heelroll', 'dragheel'], basic: 'Nutmeg', basicId: 'nutmeg' },
    spin: { label: 'SPIN', beats: 'charge', ids: ['roulette', 'spin', 'berba', 'tornado', 'cruyff', 'shield', 'heelchop', 'scoop', 'dragback'], basic: 'Quick Spin', basicId: 'roulette' }
  };
  const TRICK_ORDER = ['flick', 'cut', 'nutmeg', 'spin'];
  // A tell's symbol: low chevrons for a slide, a side arrow for a lunge, a wall for a block, a burst for a charge.
  function tellIcon(ctx, kind, x, y, color, side = 1) {
    ctx.fillStyle = color; x = Math.round(x); y = Math.round(y);
    if (kind === 'slide') for (const dy of [-4, 1]) { ctx.beginPath(); ctx.moveTo(x - 6, y + dy); ctx.lineTo(x, y + dy + 5); ctx.lineTo(x + 6, y + dy); ctx.lineTo(x + 6, y + dy + 2); ctx.lineTo(x, y + dy + 7); ctx.lineTo(x - 6, y + dy + 2); ctx.fill(); }
    else if (kind === 'lunge') { ctx.beginPath(); ctx.moveTo(x + side * 8, y); ctx.lineTo(x + side * 1, y - 6); ctx.lineTo(x + side * 1, y - 2); ctx.lineTo(x - side * 7, y - 2); ctx.lineTo(x - side * 7, y + 2); ctx.lineTo(x + side * 1, y + 2); ctx.lineTo(x + side * 1, y + 6); ctx.fill(); }
    else if (kind === 'block') { ctx.fillRect(x - 8, y - 2, 16, 4); ctx.fillRect(x - 8, y - 6, 3, 12); ctx.fillRect(x + 5, y - 6, 3, 12); }
    else { ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = i % 2 ? 3 : 8; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.fill(); }
  }
  function combo(cfg) {
    const s = cfg.s, fx = cfg.fx, dd = cfg.d;
    const ROUNDS = 8, ME = { x: 320, y: 284 };
    // The move you use for each answer: your best known move of that kind, or a basic one.
    const pick = family => {
      const T = TRICKS[family], mine = (cfg.moves || []).filter(m => T.ids.includes(m.id)).sort((a, b) => b.stars - a.stars)[0];
      return mine ? { name: mine.name, stars: mine.stars, id: mine.id } : { name: T.basic, stars: 1, id: T.basicId };
    };
    const tricks = Object.fromEntries(TRICK_ORDER.map(f => [f, pick(f)]));
    const kinds = Object.keys(TELLS);
    const plan = [];
    for (let i = 0; i < ROUNDS; i++) plan.push(i < 4 ? kinds[i] : kinds[Math.floor(Math.random() * 4)]);
    for (let i = 0; i < 4; i++) { const j = Math.floor(Math.random() * 4); [plan[i], plan[j]] = [plan[j], plan[i]]; }
    // Timing: answer while he is between the outer ring and the red one; the gold band is perfect.
    const FAR = 72 + 16 * s.flair + 30 * (fx.comboWindow || 0), NEAR = 22;
    const PERFECT = [30 - 2 * s.flair, 44 + 5 * s.flair + 8 * (fx.comboWindow || 0)];
    const worth = (family, i) => 100 + 20 * tricks[family].stars + 50 + 10 * i;
    const max = plan.reduce((n, kind, i) => n + worth(TELLS[kind].counter, i), 0);
    const opp = cfg.oppKit || ['#3f6377', '#f4f2e8'], faces = looks(ROUNDS);
    const d = {
      title: 'Joga Bonito',
      how: [
        `Defenders run at you. Each one shows how he will come: SLIDE, LUNGE, BLOCK or CHARGE.`,
        'Answer with the trick that beats it: FLICK a slide, CUT past a lunge, NUTMEG a block, SPIN off a charge.',
        'Do it as he reaches the gold ring. Better skill moves you know score more.'
      ],
      controls: 'Tap FLICK, CUT, NUTMEG or SPIN · or keys 1–4',
      phase: 'intro', index: 0, points: 0, beaten: 0, perfect: 0, streak: 0, best: 0, t: 0, state: 'wait', anim: 0, log: [], used: new Set(),
      begin() { this.phase = 'play'; this.next(); },
      next() {
        const kind = plan[this.index];
        this.def = {
          x: 320 + rand(-40, 40), y: 70, look: faces[this.index], side: Math.random() < .5 ? -1 : 1,
          v: (64 + 46 * dd) * (1 + .05 * this.index) * rand(.92, 1.08), delay: rand(.5, .9),
          kind
        };
        this.state = 'wait'; this.anim = 0; this.answer = null; this.clip = null; this.ball = { x: ME.x, y: ME.y - 6, z: 0 };
      },
      gap() { return Math.hypot(this.def.x - ME.x, this.def.y - (ME.y - 10)); },
      key(n) { const f = TRICK_ORDER[n - 1]; if (f) this.trick(f); },
      act() {}, dir() {},
      trick(family) {
        if (this.phase !== 'play' || this.state !== 'wait' || this.ending != null) return;
        const df = this.def, gap = this.gap();
        if (df.delay > 0 || gap > FAR) return this.fail('Too early. He read it', 'early');
        if (TELLS[df.kind].counter !== family) return this.fail(`Wrong trick. ${TRICKS[TELLS[df.kind].counter].label} beats a ${TELLS[df.kind].word.toLowerCase()}`, 'wrong');
        const sweet = gap >= PERFECT[0] && gap <= PERFECT[1];
        const T = tricks[family];
        this.streak++; this.best = Math.max(this.best, this.streak); this.beaten++; if (sweet) this.perfect++;
        this.used.add(family);
        const pts = 100 + 20 * T.stars + (sweet ? 50 : Math.round(25 * (1 - Math.min(1, Math.abs(gap - (PERFECT[0] + PERFECT[1]) / 2) / FAR)))) + 10 * (this.streak - 1);
        this.points += pts; this.log.push(sweet ? 'perfect' : 'good');
        this.state = 'success'; this.anim = 0; this.answer = family;
        // Play the move itself: cut away from his lunge, otherwise to either side.
        const c = SKC() && T.id && SKC().clip(T.id);
        this.clip = c ? { c, th: -Math.PI / 2, s: (family === 'cut' ? -df.side : Math.random() < .5 ? 1 : -1) * c.side, x0: ME.x, y0: ME.y } : null;
        say(this, `${T.name}!${sweet ? ' Perfect' : ''}${this.streak > 1 ? ` · streak ${this.streak}` : ''}`, C.gold, .9);
        OGAudio.play(sweet ? 'success' : 'hit');
      },
      fail(text, why) {
        this.state = 'fail'; this.anim = 0; this.streak = 0; this.log.push(why);
        say(this, text, C.chalk, 1.1); OGAudio.play('failure');
      },
      update(dt) {
        this.t += dt;
        if (tick(this, dt)) return;
        const df = this.def;
        if (this.state === 'wait') {
          df.delay -= dt;
          if (df.delay <= 0) {
            const dx = ME.x - df.x, dy = ME.y - 10 - df.y, len = Math.hypot(dx, dy) || 1;
            // He speeds up as he commits.
            const v = df.v * (this.gap() < 60 ? 1.5 : 1);
            df.x += dx / len * v * dt; df.y += dy / len * v * dt;
          }
          if (this.gap() < NEAR) this.fail(`Too late. ${TELLS[df.kind].word === 'BLOCK' ? 'He stood you up' : 'Tackled!'}`, 'late');
        } else {
          this.anim += dt;
          const u = Math.min(1, this.anim / .9), b = this.ball;
          const K = this.state === 'success' && this.clip;
          if (K) {
            // The clip has the ball; after it he runs on (and a flicked ball comes down ahead of him).
            const c = K.c, end = SKC().place(c, c.dur, K.x0, K.y0, K.th, K.s), run = Math.max(0, this.anim - c.dur) * 110;
            K.rx = end.x; K.ry = end.y - run;
            if (c.rel != null || this.anim <= c.dur) { const q = clipBall(K, this.anim); b.x = q.x; b.y = q.y + q.z; b.z = q.z; }
            else { const q = clipBall(K, c.dur), k = Math.min(1, (this.anim - c.dur) / .12); b.x = q.x + (K.rx - q.x) * k; b.y = q.y + (K.ry - 8 - q.y) * k; b.z = 0; }
            const f = this.answer;
            if (f === 'flick') df.y += 20 * dt; else if (f === 'cut') df.x += df.side * 30 * dt; else if (f === 'spin') df.x += (df.x < 320 ? -1 : 1) * 30 * dt;
          } else if (this.state === 'success') {
            const f = this.answer;
            if (f === 'flick') { b.z = Math.sin(u * Math.PI) * 34; b.y = ME.y - 6 - u * 120; df.y += 20 * dt; }
            else if (f === 'nutmeg') { b.y = ME.y - 6 - u * 130; b.x = df.x; }
            else if (f === 'cut') { b.x = ME.x - df.side * 26 * Math.sin(u * Math.PI / 2); b.y = ME.y - 6 - u * 110; df.x += df.side * 30 * dt; }
            else { b.x = ME.x + Math.sin(u * Math.PI * 2) * 12; b.y = ME.y - 6 - u * 110; df.x += (df.x < 320 ? -1 : 1) * 30 * dt; }
          } else if (this.state === 'fail') { b.x += (df.x - b.x) * Math.min(1, 6 * dt); b.y += (df.y + 4 - b.y) * Math.min(1, 6 * dt); }
          if (this.anim > (this.state === 'success' && this.clip ? Math.max(1.15, this.clip.c.dur + .35) : 1.15)) {
            this.index++;
            if (this.index >= ROUNDS) {
              const f = this.points / max;
              end(this, { medal: medalFor(f, [.45, .65, .82]), score: clamp(f, 0, 1), summary: `${this.beaten} of ${ROUNDS} beaten · ${this.perfect} perfect · ${this.points} points`, detail: `Best streak ${this.best} · Bronze 45% · Silver 65% · Gold 82%` }, .3);
            } else this.next();
          }
        }
      },
      draw(ctx, G) {
        beachCourt(ctx);
        const df = this.def, playing = this.phase === 'play';
        if (playing && this.state === 'wait') {
          ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff70'; ctx.beginPath(); ctx.arc(ME.x, ME.y - 10, FAR, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = C.gold; ctx.globalAlpha = .4; ctx.lineWidth = PERFECT[1] - PERFECT[0]; ctx.beginPath(); ctx.arc(ME.x, ME.y - 10, (PERFECT[0] + PERFECT[1]) / 2, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
          ctx.lineWidth = 2; ctx.strokeStyle = '#e0483aaa'; ctx.beginPath(); ctx.arc(ME.x, ME.y - 10, NEAR, 0, Math.PI * 2); ctx.stroke();
        }
        if (df) {
          const committing = this.state === 'wait' && this.gap() < 60, T = TELLS[df.kind];
          const run = this.state === 'wait' && df.delay <= 0 ? Math.floor(this.t * 10) % 4 : 0;
          ctx.save(); ctx.translate(Math.round(df.x), Math.round(df.y));
          // The challenge itself: down on the floor, leg out, arms wide or shoulder dropped.
          if ((committing || this.state !== 'wait') && df.kind === 'slide') ctx.rotate(this.state === 'success' ? 1.4 : 1.2);
          if ((committing || this.state !== 'wait') && df.kind === 'charge') ctx.rotate(-.25);
          const lean = committing && df.kind === 'lunge' ? df.side * 5 : 0;
          A.walker(ctx, lean, 0, df.look, opp, {}, df.kind === 'lunge' && committing ? (df.side > 0 ? 'right' : 'left') : 'down', run);
          if (df.kind === 'block' && (committing || this.state !== 'wait')) { ctx.fillStyle = opp[0]; ctx.fillRect(-10, -17, 4, 2); ctx.fillRect(6, -17, 4, 2); ctx.fillStyle = A.SKIN[df.look.skin] || A.SKIN[1]; ctx.fillRect(-12, -17, 2, 2); ctx.fillRect(10, -17, 2, 2); }
          ctx.restore();
          // The tell: a badge over his head with the symbol and the word.
          if (playing && this.state === 'wait' && df.delay <= 0) {
            const bx = df.x, by = df.y - 40;
            ctx.fillStyle = '#23352de6'; ctx.beginPath(); ctx.roundRect(bx - 34, by - 11, 68, 20, 6); ctx.fill();
            ctx.strokeStyle = T.color; ctx.lineWidth = 2; ctx.stroke();
            tellIcon(ctx, df.kind, bx - 22, by - 1, T.color, df.side);
            G.text(T.word, bx + 6, by + 4, { size: 9, color: C.chalk, align: 'center', weight: 700 });
          }
        }
        const run = this.state === 'success' ? Math.min(1, this.anim * 1.3) : 0;
        const spinDirs = ['up', 'right', 'down', 'left'];
        const meDir = this.state === 'success' && this.answer === 'spin' && this.anim < .5 ? spinDirs[Math.floor(this.anim * 16) % 4] : 'up';
        const meX = ME.x + (this.state === 'success' && this.answer === 'cut' ? -df.side * 26 * Math.sin(run * Math.PI / 2) : 0);
        const K = this.state === 'success' && this.clip, b = this.ball;
        if (K && this.anim <= K.c.dur) drawClip(ctx, cfg, K, this.anim);
        else if (K) {
          A.walker(ctx, K.rx, K.ry, cfg.look, cfg.kit, cfg.acc, 'up', Math.floor(this.t * 10) % 4, cfg.nation);
          if (b.z > 1) { ctx.fillStyle = '#00000030'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 2, 3, 1.5, 0, 0, Math.PI * 2); ctx.fill(); }
          A.ball(ctx, b.x, b.y - b.z, 3);
        } else {
          A.walker(ctx, meX, ME.y - run * 110, cfg.look, cfg.kit, cfg.acc, meDir, this.state === 'success' ? Math.floor(this.t * 10) % 4 : 0, cfg.nation);
          if (b.z > 1) { ctx.fillStyle = '#00000030'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 2, 3, 1.5, 0, 0, Math.PI * 2); ctx.fill(); }
          A.ball(ctx, b.x, b.y - b.z, 4);
        }
        hud(ctx, G, `${this.title} · ${cfg.mentor.nick}`, `Defender ${Math.min(this.index + 1, ROUNDS)} / ${ROUNDS} · ${this.points} pts`);
        this.log.forEach((k, i) => { ctx.fillStyle = k === 'perfect' ? C.gold : k === 'good' ? '#cfe0ea' : '#ffffff40'; ctx.beginPath(); ctx.arc(24 + i * 18, 44, 6, 0, Math.PI * 2); ctx.fill(); });
        if (this.streak > 1 && playing) G.text(`Streak ×${this.streak}`, 616, 48, { size: 11, color: C.gold, align: 'right', weight: 700 });
        drawMsg(ctx, G, this, 150);
        if (playing) TRICK_ORDER.forEach((f, i) => {
          const x = 76 + i * 124, T = TRICKS[f], beats = TELLS[T.beats];
          G.button('trick-' + f, x, 296, 116, 56, '', { control: true, disabled: this.state !== 'wait', onPress: () => this.trick(f) });
          tellIcon(ctx, T.beats, x + 16, 312, beats.color, 1);
          G.text(`${i + 1} ${T.label}`, x + 64, 316, { size: 12, color: C.chalk, align: 'center', weight: 800 });
          G.text(tricks[f].name, x + 58, 330, { size: 8, color: '#f4f2e8bb', align: 'center', max: 104 });
          G.text(`beats ${beats.word.toLowerCase()}`, x + 58, 343, { size: 8, color: beats.color, align: 'center' });
        });
      }
    };
    d.next();
    return d;
  }
  // A beach court: sea and surf at the top, sand with footprints, painted lines, palm shade.
  let beachImg = null;
  function beachCourt(ctx) {
    if (!beachImg) {
      beachImg = document.createElement('canvas'); beachImg.width = W; beachImg.height = H;
      const g = beachImg.getContext('2d');
      let seed = 17; const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
      const sea = g.createLinearGradient(0, 0, 0, 62); sea.addColorStop(0, '#2f7fae'); sea.addColorStop(1, '#5fb0c9');
      g.fillStyle = sea; g.fillRect(0, 0, W, 62);
      g.fillStyle = '#ffffff55'; for (let i = 0; i < 40; i++) g.fillRect(Math.floor(r() * W), 34 + Math.floor(r() * 24), 6 + Math.floor(r() * 10), 1);
      g.fillStyle = '#f4f2e8'; for (let x = 0; x < W; x += 3) g.fillRect(x, 60 + Math.round(Math.sin(x * .07) * 2), 3, 3);
      g.fillStyle = '#e8d6a6'; g.fillRect(0, 64, W, H - 64);
      for (let i = 0; i < 3800; i++) { g.fillStyle = r() < .5 ? '#cdb784' : '#f4e6bf'; g.fillRect(Math.floor(r() * W), 64 + Math.floor(r() * (H - 64)), 1, 1); }
      for (let i = 0; i < 40; i++) { g.fillStyle = '#c9b27e'; const x = Math.floor(r() * W), y = 70 + Math.floor(r() * 220); g.fillRect(x, y, 2, 3); g.fillRect(x + 4, y + 5, 2, 3); }
      // Court lines (rope lines on the sand) and the goal at the far end
      g.strokeStyle = '#3f7fa8'; g.lineWidth = 2; g.strokeRect(120, 76, 400, 300); g.beginPath(); g.arc(320, 76, 60, 0, Math.PI); g.stroke();
      g.fillStyle = '#f4f2e8'; g.fillRect(290, 66, 60, 3); g.fillRect(290, 66, 3, 12); g.fillRect(347, 66, 3, 12);
      g.fillStyle = '#f4f2e830'; g.fillRect(293, 69, 54, 9);
      // Palm shadows
      g.fillStyle = 'rgba(80, 60, 30, .18)';
      for (const [px, py] of [[40, 150], [590, 230]]) for (let i = 0; i < 6; i++) { g.save(); g.translate(px, py); g.rotate(i * Math.PI / 3 + .3); g.beginPath(); g.ellipse(18, 0, 22, 5, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    }
    ctx.drawImage(beachImg, 0, 0);
  }
  // ---------- Take-on: a one-on-one against your marker ----------
  function takeon(cfg) {
    const s = cfg.s, fx = cfg.fx, dd = cfg.d, moves = (cfg.moves || []).slice(0, 5);
    const limit = 6.4 - 1.4 * dd;
    const pace = 82 + 46 * (s.sprintSpeed * .6 + s.acceleration * .4);
    const close = 5 + (1 - s.ballControl) * 3 - 2 * (fx.controlTight || 0), knock = 15 + (1 - s.ballControl) * 9;
    const turnRate = 7 + 7 * s.agility;
    const defSpeed = 95 + 40 * dd, react = .1;
    const opp = cfg.oppKit || ['#3f6377', '#f4f2e8'], [defLook, coverLook] = looks(2);
    const cutChance = clamp(.3 + .45 * s.agility + .15 * s.flair - .25 * dd, .1, .85);
    const moveChance = mv => clamp(.42 + .25 * s.ballControl + .25 * s.flair + (fx.comboWindow || 0) + (fx.controlTight || 0) - (mv.stars - 1) * .06 - .12 * dd, .15, .95);
    const d = {
      title: 'Take on your marker',
      how: [
        'Get past the defender with the ball before help arrives.',
        'Sprint knocks the ball further ahead: quicker, but he can poke it away. Cut sharply to wrong-foot him.',
        moves.length ? 'Skill moves (buttons or 1–5) leave him for dead when they land; harder moves, better chance after.' : 'Equip skill moves in your skill trees to use them here.'
      ],
      controls: 'Arrows / drag to move · hold Shift or SPRINT · 1–5 skill moves',
      phase: 'intro', t: 0, state: 'play', stick: null,
      me: { x: 320, y: 318, vx: 0, vy: 0, fx: 0, fy: -1, off: 6, burst: 0, protect: 0, anim: 0 },
      def: { x: 320, y: 190, vx: 0, vy: 0, stun: 0, lunge: 0, cd: .8, anim: 0, dir: 'down' },
      hist: [], lastIn: { x: 0, y: 0 }, trick: null, lastDir: { x: 0, y: -1 }, dirAge: 0, cutCd: 0, moveCd: 0, stars: 0, moveName: null, beatT: 0,
      begin() { this.phase = 'play'; },
      act() {},
      dir() {},
      key(n) { if (moves[n - 1]) this.skill(moves[n - 1]); },
      pointer(kind, x, y) {
        if (kind === 'down' && x < 460 && y > 40) this.stick = { ox: x, oy: y, x, y };
        else if (kind === 'move' && this.stick) { this.stick.x = x; this.stick.y = y; }
        else if (kind === 'up') this.stick = null;
      },
      ballPos() {
        if (this.trick) { const q = clipBall(this.trick, this.trick.t); return { x: q.x, y: q.y, z: q.z }; }
        const m = this.me; return { x: m.x + m.fx * m.off, y: m.y + m.fy * m.off + 2, z: 0 };
      },
      // The clip moves him and the ball; defenders bite on the sell; a failed move goes wrong at its key touch.
      trickStep(dt) {
        const T = this.trick, c = T.c, m = this.me, df = this.def, t0 = T.t;
        T.t += dt;
        if (!T.loose) {
          const q = SKC().place(c, Math.min(T.t, c.dur), T.x0, T.y0, T.th, T.s);
          const nx = clamp(q.x, 132, 508), ny = clamp(q.y, 60, 330);
          m.vx = (nx - m.x) / Math.max(dt, 1e-3); m.vy = (ny - m.y) / Math.max(dt, 1e-3); m.x = nx; m.y = ny; m.fx = q.fx; m.fy = q.fy;
          m.anim += Math.hypot(m.vx, m.vy) * dt / 7;
        }
        for (const sl of c.sells) {
          if (sl.t <= t0 || sl.t > T.t || !T.ok) continue;
          T.sold++;
          if (T.sold === 1) { say(this, T.mv.name + '!', C.gold, .8); OGAudio.play('success'); }
          if (Math.hypot(df.x - m.x, df.y - m.y) < 70) {
            const d = clipDir(T, sl.dir), dl = Math.hypot(d[0], d[1]);
            df.stun = Math.max(df.stun, .55 + .12 * T.mv.stars); df.lunge = 0;
            df.vx = dl > .1 ? d[0] / dl * 70 : 0; df.vy = dl > .1 ? d[1] / dl * 40 : 0;
          }
        }
        if (!T.ok && c.key > t0 && c.key <= T.t) { this.trick = null; this.finish(false, `Lost it on the ${T.mv.name}`); return; }
        if (T.t < c.dur) return;
        const q = clipBall(T, T.t), gap = Math.hypot(q.x - m.x, q.y + q.z - m.y);
        if (c.rel != null && T.t < c.dur + .5 && (q.z > 2 || gap > 11)) {
          // A flicked ball is still on its way down: he is free to run on to it.
          if (!T.loose) { T.loose = true; const w = clipDir(T, c.endV); m.vx = w[0]; m.vy = w[1]; }
          return;
        }
        // Back under control: the ball is where the move left it, and he goes.
        const dx = q.x - m.x, dy = q.y + q.z - 2 - m.y, d = Math.hypot(dx, dy);
        if (d > 1) { m.fx = dx / d; m.fy = dy / d; }
        m.off = clamp(d, 4, 14);
        if (!T.loose) { const w = clipDir(T, c.endV); m.vx = w[0]; m.vy = w[1]; }
        if (T.ok) { m.burst = .6; m.protect = Math.max(m.protect, .4); }
        this.trick = null;
      },
      finish(ok, text, color) {
        if (this.state !== 'play') return;
        this.state = ok ? 'won' : 'lost';
        say(this, text, color || (ok ? C.gold : C.chalk), 1.1);
        OGAudio.play(ok ? 'hit' : 'failure');
        const stars = this.stars, gap = Math.hypot(this.def.x - this.me.x, this.def.y - this.me.y);
        end(this, ok
          ? { success: true, bonus: { keeper: Math.min(.35, .05 + .06 * stars + Math.min(60, gap) * .002), aim: Math.min(.3, .04 + .05 * stars) }, move: this.moveName, summary: this.moveName ? `Beat your marker with a ${this.moveName}` : 'Beat your marker' }
          : { success: false, summary: 'Lost the ball' }, 1);
      },
      skill(mv) {
        if (this.phase !== 'play' || this.state !== 'play' || this.moveCd > 0 || this.trick) return;
        const me = this.me, df = this.def, dist = Math.hypot(df.x - me.x, df.y - me.y), c = SKC() && mv.id && SKC().clip(mv.id);
        if (c) {
          // The move plays out: which way he goes is where the stick points across him, or away from the defender.
          const th = SKC().snap(Math.atan2(me.fy, me.fx)), rx = -Math.sin(th), ry = Math.cos(th);
          const lat = this.lastIn.x * rx + this.lastIn.y * ry, dl = (df.x - me.x) * rx + (df.y - me.y) * ry;
          const want = Math.abs(lat) > .3 ? Math.sign(lat) : dl > 0 ? -1 : 1, ok = Math.random() < moveChance(mv);
          this.trick = { c, mv, ok, t: 0, x0: me.x, y0: me.y, th, s: want * c.side, sold: 0 };
          this.moveCd = c.dur + .3;
          if (ok) { me.protect = c.dur + .2; this.stars = Math.max(this.stars, mv.stars); this.moveName = mv.name; if (!c.sells.length) { say(this, mv.name + '!', C.gold, .8); OGAudio.play('success'); } }
          return;
        }
        this.moveCd = .8;
        if (Math.random() < moveChance(mv)) {
          if (dist < 64 && df.stun <= 0) { df.stun = .55 + .12 * mv.stars; df.lunge = 0; df.vx = -this.me.fx * 40; df.vy = -this.me.fy * 20; }
          this.me.burst = .6; this.me.protect = .5; this.stars = Math.max(this.stars, mv.stars); this.moveName = mv.name;
          say(this, mv.name + '!', C.gold, .8); OGAudio.play('success');
        } else this.finish(false, `Lost it on the ${mv.name}`);
      },
      update(dt, input) {
        this.t += dt;
        if (tick(this, dt)) return;
        const m = this.me, df = this.def, held = (input && input.held) || {};
        // Input: keys or the touch stick
        let ix = (held.right ? 1 : 0) - (held.left ? 1 : 0), iy = (held.down ? 1 : 0) - (held.up ? 1 : 0);
        if (this.stick) { const sx = (this.stick.x - this.stick.ox) / 30, sy = (this.stick.y - this.stick.oy) / 30, sl = Math.hypot(sx, sy); if (sl > .2) { ix = sx / Math.max(1, sl); iy = sy / Math.max(1, sl); } }
        const il = Math.hypot(ix, iy);
        this.lastIn = il > .2 ? { x: ix / il, y: iy / il } : this.lastIn;
        if (this.state !== 'play') { if (this.trick) { this.trick.t = Math.min(this.trick.c.dur, this.trick.t + dt); return; } m.vx *= .9; m.vy *= .9; df.vx *= .9; df.vy *= .9; m.x += m.vx * dt; m.y += m.vy * dt; df.x += df.vx * dt; df.y += df.vy * dt; return; }
        m.burst -= dt; m.protect -= dt; this.cutCd -= dt; this.moveCd -= dt;
        const sprint = !!held.run || !!held.sprint;
        if (this.trick) { this.trickStep(dt); if (this.state !== 'play') return; }
        if (this.trick && !this.trick.loose) { /* the clip has him */ }
        else if (il > .2) {
          const ux = ix / il, uy = iy / il;
          // A sharp change of direction near him can wrong-foot the defender.
          const dot = ux * this.lastDir.x + uy * this.lastDir.y;
          if (dot < .25 && this.cutCd <= 0 && df.stun <= 0 && Math.hypot(df.x - m.x, df.y - m.y) < 44) {
            this.cutCd = .9;
            if (Math.random() < cutChance) { df.stun = .5; df.lunge = 0; df.vx = this.lastDir.x * 70; df.vy = this.lastDir.y * 30; say(this, 'Wrong-footed him!', C.gold, .8); OGAudio.play('move'); }
          }
          this.dirAge = dot > .9 ? this.dirAge + dt : 0;
          if (this.dirAge > .1 || dot < .25) this.lastDir = { x: ux, y: uy };
          const sp = pace * (sprint ? 1.3 : 1) * (m.burst > 0 ? 1.35 : 1) * .94 * Math.min(1, il);
          m.vx = ux * sp; m.vy = uy * sp;
          // Facing turns at a rate set by agility, so the ball swings round with you.
          const want = Math.atan2(uy, ux), now = Math.atan2(m.fy, m.fx);
          let diff = ((want - now + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          const a = now + clamp(diff, -turnRate * dt, turnRate * dt);
          m.fx = Math.cos(a); m.fy = Math.sin(a);
        } else { m.vx *= Math.exp(-10 * dt); m.vy *= Math.exp(-10 * dt); }
        if (!this.trick || this.trick.loose) {
          m.x = clamp(m.x + m.vx * dt, 132, 508); m.y = clamp(m.y + m.vy * dt, 60, 330);
          m.anim += Math.hypot(m.vx, m.vy) * dt / 7;
        }
        // Close control while jogging; sprinting knocks it further ahead.
        const want = Math.hypot(m.vx, m.vy) < 20 ? close * .8 : sprint ? knock : close;
        if (!this.trick) m.off += (want - m.off) * Math.min(1, 7 * dt);
        const ball = this.ballPos(), exposed = this.trick ? (this.trick.loose ? 6 : 0) : Math.max(0, m.off - close - 3);
        // The defender reacts to where you were a moment ago and stays goal-side.
        this.hist.push({ t: this.t, x: m.x, y: m.y });
        while (this.hist.length > 2 && this.hist[1].t <= this.t - react) this.hist.shift();
        const seen = this.hist[0];
        if (df.stun > 0) { df.stun -= dt; df.vx *= Math.exp(-3 * dt); df.vy *= Math.exp(-3 * dt); }
        else if (ball.z < 6 && (df.lunge > 0 || Math.hypot(ball.x - df.x, ball.y - df.y) < 10)) {
          // A lunge, or you ran the ball into him: he wins it more often when it is loose, and far more
          // often when you run straight into a defender who is set and waiting.
          const set = df.lunge <= 0;
          df.lunge -= dt;
          const dx = ball.x - df.x, dy = ball.y - df.y, len = Math.hypot(dx, dy) || 1;
          df.vx = dx / len * 200; df.vy = dy / len * 200;
          if (len < 10) {
            df.lunge = 0; df.cd = 1.1;
            const win = m.protect > 0 ? 0 : clamp(.42 + .25 * dd + exposed * .035 - .2 * s.ballControl - .1 * s.strength - (fx.strengthBoost || 0) * .5 + (set ? .3 : 0), .05, .92);
            if (Math.random() < win) { this.trick = null; this.finish(false, exposed > 4 ? 'Poked away. Too heavy a touch!' : 'Tackled!'); return; }
            df.stun = .6; df.vx *= .3; df.vy *= .3; say(this, 'He missed. Go!', C.gold, .7);
          } else if (df.lunge <= 0) df.stun = .4;
        } else {
          const gx = 320 - seen.x, gy = 52 - seen.y, gl = Math.hypot(gx, gy) || 1;
          const tx = seen.x + gx / gl * 26, ty = seen.y + gy / gl * 26;
          // He jogs out to meet you, then jockeys a step off and matches your pace.
          const far = Math.hypot(m.x - df.x, m.y - df.y) > 64 || this.t < .6;
          const dx = tx - df.x, dy = ty - df.y, len = Math.hypot(dx, dy), sp = defSpeed * (far ? .5 : sprint ? 1.15 : 1);
          df.vx = len > 1 ? dx / len * Math.min(sp, len * 8) : 0; df.vy = len > 1 ? dy / len * Math.min(sp, len * 8) : 0;
          df.cd -= dt;
          // He commits when the ball is in reach, much more readily when it is loose.
          const near = Math.hypot(ball.x - df.x, ball.y - df.y);
          if (near < 24 && df.cd <= 0 && Math.random() < 1 - Math.exp(-(exposed > 4 ? 6 : 1.4 + 1.6 * dd) * dt)) { df.lunge = .28; df.cd = 1.1; }
        }
        df.x = clamp(df.x + df.vx * dt, 120, 520); df.y = clamp(df.y + df.vy * dt, 56, 340);
        df.anim += Math.hypot(df.vx, df.vy) * dt / 7;
        df.dir = Math.abs(df.vx) > Math.abs(df.vy) + 10 ? (df.vx > 0 ? 'right' : 'left') : 'down';
        // Past him: goal-side of the defender with the ball.
        if (m.y < df.y - 14 || m.y < 70) { this.finish(true, this.moveName ? `${this.moveName}, you're through!` : 'Past him, through on goal!'); return; }
        if (this.t >= limit) this.finish(false, 'Help arrived. Closed down');
      },
      draw(ctx, G) {
        A.hturf(ctx, 0, 0, W, H, 30);
        ctx.strokeStyle = C.chalk; ctx.lineWidth = 2;
        ctx.strokeRect(150, 52, 340, 140); ctx.strokeRect(246, 52, 148, 48);
        ctx.beginPath(); ctx.arc(320, 192, 44, 0, Math.PI); ctx.stroke();
        ctx.fillStyle = C.chalk; ctx.fillRect(0, 52, W, 2); ctx.fillRect(318, 148, 4, 4);
        ctx.fillStyle = '#e9efe4'; ctx.fillRect(290, 36, 60, 16); ctx.fillStyle = '#fff'; ctx.fillRect(286, 34, 4, 18); ctx.fillRect(350, 34, 4, 18); ctx.fillRect(286, 34, 68, 3);
        A.walker(ctx, 320, 64, coverLook, ['#b9d24a', '#252921'], {}, 'down', 0);
        const m = this.me, df = this.def, playing = this.phase === 'play';
        // Help arriving from the side as time runs out
        const left = clamp(1 - this.t / limit, 0, 1);
        if (playing && left < .4) A.walker(ctx, 540 - (1 - left / .4) * 120, m.y - 30, defLook, opp, {}, 'left', Math.floor(this.t * 9) % 4);
        const md = Math.abs(m.vx) > Math.abs(m.vy) ? (m.vx > 0 ? 'right' : 'left') : m.vy > 0 ? 'down' : 'up';
        const ball = this.ballPos(), lost = this.state === 'lost', K = this.trick && !this.trick.loose && !lost ? this.trick : null;
        const people = [
          { y: m.y, f: () => K ? drawClip(ctx, cfg, K, K.t) : A.walker(ctx, m.x, m.y, cfg.look, cfg.kit, cfg.acc, Math.hypot(m.vx, m.vy) > 5 ? md : 'up', Math.hypot(m.vx, m.vy) > 5 ? Math.floor(m.anim) % 4 : 0, cfg.nation) },
          { y: df.y, f: () => { A.walker(ctx, df.x, df.y, defLook, opp, {}, df.dir, Math.hypot(df.vx, df.vy) > 5 ? Math.floor(df.anim) % 4 : 0); if (df.stun > 0) { ctx.fillStyle = C.gold; ctx.fillRect(Math.round(df.x) - 6, Math.round(df.y) - 30, 2, 2); ctx.fillRect(Math.round(df.x) + 4, Math.round(df.y) - 32, 2, 2); } } }
        ].sort((a, b) => a.y - b.y);
        for (const p of people) p.f();
        if (!K) {
          if (ball.z > 1 && !lost) { ctx.fillStyle = '#00000030'; ctx.beginPath(); ctx.ellipse(ball.x + 1, ball.y + ball.z + 2, 3, 1.5, 0, 0, Math.PI * 2); ctx.fill(); }
          A.ball(ctx, lost ? df.x : ball.x, lost ? df.y + 3 : ball.y, this.trick ? 3 : 4);
        }
        if (playing && this.state === 'play' && m.off > close + 7) G.text('loose!', ball.x, ball.y + 14, { size: 9, align: 'center', color: C.gold, weight: 700 });
        hud(ctx, G, this.title, '');
        if (playing) {
          G.text('Help arriving', W - 12, 46, { size: 10, align: 'right', color: C.chalk });
          ctx.fillStyle = '#23352dcc'; ctx.fillRect(W - 132, 52, 120, 8);
          ctx.fillStyle = left < .3 ? C.bad : C.gold; ctx.fillRect(W - 131, 53, 118 * left, 6);
          // Touch stick
          const st = this.stick, bx = st ? st.ox : 84, by = st ? st.oy : 286;
          ctx.fillStyle = '#23352d55'; ctx.beginPath(); ctx.arc(bx, by, 34, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#f8f7f2aa'; ctx.lineWidth = 2; ctx.stroke();
          const kx = st ? clamp(st.x - st.ox, -30, 30) : 0, ky = st ? clamp(st.y - st.oy, -30, 30) : 0;
          ctx.fillStyle = '#f8f7f2'; ctx.beginPath(); ctx.arc(bx + kx, by + ky, 11, 0, Math.PI * 2); ctx.fill();
          if (!st) G.text('drag', bx, by + 48, { size: 9, align: 'center', color: '#f8f7f2cc' });
          pad(G, 'takeon-sprint', 430, 290, 100, 58, 'SPRINT', null, 'run');
          moves.forEach((mv, i) => {
            G.button('takeon-move-' + i, 546, 70 + i * 46, 86, 40, mv.name.split(' ').slice(-1)[0].slice(0, 9), { sub: `${i + 1} · ${'★'.repeat(mv.stars)}`, control: true, disabled: this.moveCd > 0 || this.state !== 'play', onPress: () => this.skill(mv) });
          });
          if (!moves.length) G.text('No skill moves equipped', 588, 80, { size: 9, align: 'center', color: '#f8f7f2aa' });
        }
        drawMsg(ctx, G, this, 120);
      }
    };
    return d;
  }

  // ---------- Dribbling course: gates, tight lanes and defenders ----------
  function slalom(cfg) {
    const s = cfg.s, fx = cfg.fx, dd = cfg.d, fast = cfg.variant === 'fast';
    const LEFT = 150, RIGHT = 490, PY = 262;
    const pace = (92 + 30 * s.acceleration) * (fast ? 1.12 : 1);
    const lateral = 150 + 120 * s.agility;
    const lag = 6 + 8 * s.ballControl + 10 * (fx.controlTight || 0);
    const close = 4 + 3 * (1 - s.ballControl), jog = 7 + 5 * (1 - s.ballControl), knock = 15 + 9 * (1 - s.ballControl);
    const wobbleK = (1 - s.ballControl) * (1 - (fx.controlTight || 0));
    const gap = (56 - 18 * dd) + 20 * s.ballControl;
    const laneW = (44 - 10 * dd) + 12 * s.ballControl, laneBend = 18 + 12 * dd;
    const defSpeed = 95 + 60 * dd;
    const opp = cfg.oppKit || ['#3f6377', '#f4f2e8'], defLooks = looks(4);
    const cutChance = clamp(.35 + .45 * s.agility + .1 * s.flair - .2 * dd, .15, .9);
    // Build the course from sections, bottom to top.
    const items = [];
    let at = 150, centre = 320;
    const shift = range => { centre = clamp(centre + rand(-range, range), LEFT + 60, RIGHT - 60); return centre; };
    const sections = {
      gate: () => { items.push({ type: 'gate', d: at, c: shift(100), g: gap }); at += 112 - 22 * dd; },
      lane: () => { const c = shift(40), len = 160; items.push({ type: 'lane', d: at, d2: at + len, c, w: laneW, bend: laneBend * (Math.random() < .5 ? -1 : 1) }); at += len + 70; },
      open: () => { at += 90; }, // a clear stretch of grass between sections
      def: () => { at += 40; items.push({ type: 'def', d: at, x: shift(30), home: centre, state: 'wait', stun: 0, lunge: 0, cd: 0, vx: 0, look: defLooks[items.filter(i => i.type === 'def').length % 4] }); at += 150; }
    };
    // Neither course has poles any more (removed at the player's request); open grass keeps gate pairs apart.
    const plan = fast
      ? ['gate', 'open', 'def', 'gate', 'gate', 'open', 'def', 'lane', 'gate', 'def', 'gate']
      : ['gate', 'gate', 'lane', 'gate', 'open', 'gate', 'def', 'gate', 'lane', 'gate', 'def', 'gate'];
    for (const kind of plan) sections[kind]();
    const LENGTH = at + 60;
    const worth = { gate: 1, lane: 3, def: 2 };
    // Lanes bend in an S, so you have to steer through them with the ball close.
    const laneAt = (it, k) => it.c + it.bend * Math.sin(clamp((k - it.d) / (it.d2 - it.d), 0, 1) * Math.PI * 1.5);
    const maxPoints = items.reduce((n, it) => n + worth[it.type], 0);
    const par = LENGTH / (pace * 1.02);
    const d = {
      title: fast ? 'Quick-feet course' : 'Silk dribbling course',
      how: [
        'Dribble up the course: through the cone gates, along the tight lanes and past the defenders.',
        'Sprint (↑) is quicker but your touches get longer: knocked cones and easy tackles. Slow down (↓) for tight spots.',
        'Cut sharply the other way in front of a defender to wrong-foot him. Better Ball Control keeps the ball closer.'
      ],
      controls: '← / → steer · ↑ or Shift sprint · ↓ slow · drag or the pads',
      phase: 'intro', t: 0, dist: 0, x: centre, vx: 0, bx: centre, off: jog, steer: 0, lastSign: 0, signT: 0, stun: 0, target: null,
      points: 0, timeBonus: 0, items, counts: { gate: [0, 0], lane: [0, 0], def: [0, 0] }, log: [],
      begin() { this.phase = 'play'; this.x = this.bx = items[0].type === 'gate' ? items[0].c : 320; },
      dir() {}, act() {},
      pointer(kind, x, y) { if ((kind === 'down' || kind === 'move') && y < 280) this.target = x; if (kind === 'up') this.target = null; },
      ball() { return { x: this.bx + Math.sin(this.t * 7) * this.wobble, d: this.dist + this.off }; },
      score(it, ok, text) {
        const pts = ok ? worth[it.type] : 0;
        this.points += pts; this.counts[it.type][1]++; if (ok) this.counts[it.type][0]++;
        this.log.push(ok);
        if (text) say(this, text, ok ? C.gold : C.chalk, .7);
        OGAudio.play(ok ? 'move' : 'failure');
      },
      update(dt, input) {
        this.t += dt;
        if (tick(this, dt)) return;
        const held = (input && input.held) || {};
        const sprint = !!(held.up || held.run), slow = !sprint && !!held.down;
        let want = held.left && !held.right ? -1 : held.right && !held.left ? 1 : this.target != null ? clamp((this.target - this.x) / 30, -1, 1) : 0;
        if (this.stun > 0) { this.stun -= dt; want = 0; }
        // Steering: slower to turn at a sprint, sharper when slowed down.
        const tv = want * lateral * (sprint ? .75 : slow ? 1.15 : 1);
        this.vx += clamp(tv - this.vx, -1600 * dt, 1600 * dt);
        this.x = clamp(this.x + this.vx * dt, LEFT + 8, RIGHT - 8);
        const v = pace * (sprint ? 1.45 : slow ? .6 : 1) * (this.stun > 0 ? .3 : 1);
        this.dist += v * dt;
        this.off += ((sprint ? knock : slow ? close : jog) - this.off) * Math.min(1, 8 * dt);
        this.bx += (this.x - this.bx) * Math.min(1, lag * dt);
        this.wobble = wobbleK * (sprint ? 10 : slow ? 2 : 5);
        // A quick change of direction (held for a moment one way, then the other).
        const sign = Math.sign(want);
        let cut = false;
        if (sign && sign !== this.lastSign) { cut = this.lastSign !== 0 && this.signT > .12; this.lastSign = sign; this.signT = 0; } else this.signT += dt;
        const b = this.ball();
        for (const it of items) {
          if (it.done || it.d > this.dist + 220) continue;
          if (it.type === 'gate') {
            if (Math.abs(b.d - it.d) < 8 && !it.hit) for (const cone of [it.c - it.g / 2, it.c + it.g / 2]) if (Math.abs(b.x - cone) < 7 || (Math.abs(this.dist - it.d) < 8 && Math.abs(this.x - cone) < 7)) { it.hit = true; this.stun = Math.max(this.stun, .25); say(this, 'Clipped a cone', C.chalk, .6); OGAudio.play('failure'); }
            if (b.d >= it.d) { it.done = true; const ok = !it.hit && b.x > it.c - it.g / 2 + 4 && b.x < it.c + it.g / 2 - 4; this.score(it, ok, it.hit ? '' : ok ? '' : 'Missed the gate'); }
          } else if (it.type === 'lane') {
            const bc = laneAt(it, b.d), pc = laneAt(it, this.dist), inBall = b.d >= it.d && b.d <= it.d2, inMe = this.dist >= it.d && this.dist <= it.d2;
            // The ball must stay between the cones; your body only fails it by running through the line.
            if (!it.failed && ((inBall && Math.abs(b.x - bc) > it.w / 2 - 4) || (inMe && Math.abs(this.x - pc) > it.w / 2 + 4))) { it.failed = true; this.stun = Math.max(this.stun, .3); say(this, 'Knocked the lane cones', C.chalk, .7); OGAudio.play('failure'); }
            if (b.d > it.d2) { it.done = true; this.score(it, !it.failed && b.d - it.d2 < 400, it.failed ? '' : 'Clean through the lane!'); }
          } else if (it.type === 'def') this.defender(it, b, dt, cut, sprint);
        }
        if (this.dist >= LENGTH) {
          this.timeBonus = clamp(Math.round((par - this.t) * 1.5), 0, 6);
          this.points += this.timeBonus;
          // The time bonus adds up to 6; allow for about a seventh of the course's points from it.
          const f = this.points / (maxPoints * 8 / 7);
          const c = this.counts;
          end(this, { medal: medalFor(f, [.5, .7, .86]), score: clamp(f, 0, 1), summary: `${this.points} points · ${this.t.toFixed(1)} s`, detail: `Gates ${c.gate[0]}/${c.gate[1]} · lanes ${c.lane[0]}/${c.lane[1]} · defenders ${c.def[0]}/${c.def[1]} · time +${this.timeBonus}` }, .9);
        }
      },
      // A defender steps across to block the ball and tackles when it is within reach, much more
      // readily when your touch is long. Beat him by going round him or wrong-footing him.
      defender(it, b, dt, cut, sprint) {
        if (it.state === 'wait' && it.d - this.dist < 120) it.state = 'active';
        if (it.state !== 'active') return;
        const ahead = it.d - b.d;
        if (cut && it.stun <= 0 && ahead > 0 && ahead < 60 && Math.random() < cutChance) {
          it.stun = .5; it.vx = -Math.sign(this.vx || 1) * 140; say(this, 'Wrong-footed him!', C.gold, .7); OGAudio.play('move');
        }
        if (it.stun > 0) { it.stun -= dt; it.x = clamp(it.x + it.vx * dt, LEFT + 6, RIGHT - 6); it.vx *= Math.exp(-3 * dt); }
        else {
          const goal = clamp(b.x, it.home - 70, it.home + 70), dx = goal - it.x;
          it.x += clamp(dx, -defSpeed * dt, defSpeed * dt);
          it.cd -= dt;
          const near = Math.hypot(b.x - it.x, (it.d - b.d) * .8);
          const loose = Math.max(0, this.off - jog - 2);
          if (near < 12 || (near < 22 && it.cd <= 0 && Math.random() < 1 - Math.exp(-(loose > 3 ? 6 : 1.3 + 1.5 * dd) * dt))) {
            it.cd = 1;
            const win = clamp(.38 + .25 * dd + loose * .035 - .25 * s.ballControl - .1 * s.strength - (fx.strengthBoost || 0) * .5 + (near < 12 ? .2 : 0), .05, .9);
            if (Math.random() < win) {
              it.state = 'won'; it.done = true; this.score(it, false, loose > 3 ? 'Poked away! Too heavy a touch' : 'Tackled!');
              this.stun = .9; this.off = close;
              return;
            }
            it.stun = .6; it.vx = (it.x < b.x ? -1 : 1) * 60; say(this, 'He missed!', C.gold, .6);
          }
        }
        if (b.d > it.d + 10) { it.state = 'beaten'; it.done = true; this.score(it, true, 'Past him!'); }
      },
      draw(ctx, G) {
        A.hturf(ctx, 0, 0, W, H, 30, this.dist);
        ctx.fillStyle = '#3d6637'; ctx.fillRect(0, 0, LEFT - 12, H); ctx.fillRect(RIGHT + 12, 0, W - RIGHT - 12, H);
        ctx.fillStyle = C.chalk; ctx.fillRect(LEFT - 12, 0, 2, H); ctx.fillRect(RIGHT + 10, 0, 2, H);
        const sy = dist => PY - (dist - this.dist);
        // Finish line
        const fy = sy(LENGTH);
        if (fy > -10 && fy < H) for (let x = LEFT - 10; x < RIGHT + 10; x += 10) { ctx.fillStyle = ((x - LEFT) / 10) % 2 ? '#f4f2e8' : '#252921'; ctx.fillRect(x, fy - 4, 10, 4); ctx.fillStyle = ((x - LEFT) / 10) % 2 ? '#252921' : '#f4f2e8'; ctx.fillRect(x, fy, 10, 4); }
        const cone = (x, y, col = '#e07b39', small) => { const k = small ? .7 : 1; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - 10 * k); ctx.lineTo(x + 7 * k, y + 5 * k); ctx.lineTo(x - 7 * k, y + 5 * k); ctx.fill(); ctx.fillStyle = '#f4f2e8'; ctx.fillRect(x - 4 * k, y - 3 * k, 8 * k, 2); };
        const later = [];
        for (const it of items) {
          const y = sy(it.d);
          if (it.type === 'lane') {
            const y2 = sy(it.d2);
            if (y < -20 || y2 > H + 20) continue;
            ctx.fillStyle = it.failed ? '#b8483a22' : '#8fc1e322';
            for (let k = it.d; k < it.d2; k += 4) { const c = laneAt(it, k); ctx.fillRect(c - it.w / 2, sy(k) - 4, it.w, 4); }
            for (let k = it.d; k <= it.d2; k += 20) for (const side of [-1, 1]) cone(laneAt(it, k) + side * it.w / 2, sy(k), it.failed ? '#9aa39a' : '#5aa9d6', true);
            continue;
          }
          if (y < -30 || y > H + 30) continue;
          if (it.type === 'gate') for (const side of [-1, 1]) cone(it.c + side * it.g / 2, y, it.done ? '#e07b3966' : '#e07b39');
          else if (it.type === 'def') later.push({ y, f: () => { A.walker(ctx, it.x, y, it.look, opp, {}, 'down', it.state === 'active' && Math.abs(it.vx) > 5 ? Math.floor(this.t * 9) % 4 : 0); if (it.stun > 0) { ctx.fillStyle = C.gold; ctx.fillRect(Math.round(it.x) - 6, Math.round(y) - 30, 2, 2); ctx.fillRect(Math.round(it.x) + 4, Math.round(y) - 32, 2, 2); } } });
        }
        later.push({ y: PY, f: () => A.walker(ctx, this.x, PY, cfg.look, cfg.kit, cfg.acc, 'up', this.phase === 'play' ? Math.floor(this.dist / 9) % 4 : 0, cfg.nation) });
        later.sort((a, c) => a.y - c.y).forEach(p => p.f());
        const b = this.ball();
        A.ball(ctx, b.x, sy(b.d), 4);
        hud(ctx, G, `${this.title} · ${cfg.mentor.nick}`, `${this.points} pts · ${this.t.toFixed(1)} s`);
        // Progress along the course
        ctx.fillStyle = '#23352dcc'; ctx.fillRect(LEFT, 36, RIGHT - LEFT, 6);
        ctx.fillStyle = C.gold; ctx.fillRect(LEFT, 36, (RIGHT - LEFT) * clamp(this.dist / LENGTH, 0, 1), 6);
        drawMsg(ctx, G, this, 96);
        if (this.phase === 'play') {
          pad(G, 'steer-left', 16, 286, 96, 64, '◀', null, 'left');
          pad(G, 'steer-right', 118, 286, 96, 64, '▶', null, 'right');
          pad(G, 'drib-slow', W - 214, 286, 96, 64, 'SLOW', null, 'down');
          pad(G, 'drib-sprint', W - 112, 286, 96, 64, 'SPRINT', null, 'up');
        }
      }
    };
    return d;
  }

  // ---------- Passing ----------
  function pass(cfg) {
    const s = cfg.s, fx = cfg.fx, moment = cfg.mode === 'moment';
    const rounds = moment ? 1 : 8;
    const ballSpeed = 300 + 200 * s.shortPass;
    const clock = 3.2 + 1.6 * s.vision + (fx.passClock || 0);
    const interceptR = 12 + 6 * cfg.d;
    const from = { x: 320, y: 318 };
    const d = {
      title: moment ? 'Through ball' : 'Passing lanes',
      how: moment ? ['Tap the striker (★) to play them in. Wait for a green lane.', 'Other teammates are a safe pass but no chance.'] : ['Tap a teammate to pass. Green lanes are open; red lanes get cut out.', 'Passes to the ★ runner are worth double.', 'Pass before the presser closes you down.'],
      controls: 'Tap a teammate · or ← / → and Space',
      phase: 'intro', round: 0, points: 0, done: 0, t: 0, left: clock, sel: 0, ball: null, mates: [], defs: [], after: 0,
      begin() { this.phase = 'play'; this.setup(); },
      setup() {
        const zones = moment ? [[150, 150], [320, 90], [490, 150]] : [[130, 160], [260, 120], [390, 120], [510, 160]];
        const key = moment ? 1 : Math.floor(Math.random() * zones.length);
        this.mates = zones.map(([x, y], i) => ({ bx: x + rand(-25, 25), by: (i === key ? y - 40 : y + rand(-15, 25)), ph: rand(0, 6), key: i === key }));
        const defCount = moment ? 3 : 3 + Math.round(cfg.d * 2);
        this.defs = Array.from({ length: defCount }, (_, i) => ({ cx: 140 + (i + .5) * (360 / defCount) + rand(-20, 20), y: rand(170, 250), amp: rand(50, 110), w: (.9 + 1.1 * cfg.d) * (1 - (fx.passWindow || 0)) * rand(.8, 1.2), ph: rand(0, 6) }));
        this.left = clock; this.ball = null; this.sel = key; this.after = 0;
      },
      matePos(m, t) { return { x: m.bx + Math.sin(t * 1.3 + m.ph) * 14, y: m.by + Math.cos(t * .9 + m.ph) * 8 }; },
      defPos(df, t) { return { x: df.cx + Math.sin(t * df.w + df.ph) * df.amp, y: df.y }; },
      blocked(i) {
        const target = this.matePos(this.mates[i], this.t);
        const dist = Math.hypot(target.x - from.x, target.y - from.y), time = dist / ballSpeed;
        for (let u = 0; u <= 1.0001; u += .05) {
          const t = this.t + time * u, bx = from.x + (target.x - from.x) * u, by = from.y + (target.y - from.y) * u;
          if (this.defs.some(df => { const p = this.defPos(df, t); return Math.hypot(p.x - bx, p.y - by) < interceptR; })) return true;
        }
        return false;
      },
      passTo(i) {
        if (this.phase !== 'play' || this.ball || this.after > 0 || this.ending != null) return;
        const target = this.matePos(this.mates[i], this.t);
        this.ball = { x: from.x, y: from.y, tx: target.x, ty: target.y, i, u: 0, time: Math.hypot(target.x - from.x, target.y - from.y) / ballSpeed };
        OGAudio.play('move');
      },
      dir(name) { if (name === 'left') this.sel = (this.sel + this.mates.length - 1) % this.mates.length; if (name === 'right') this.sel = (this.sel + 1) % this.mates.length; },
      act() { this.passTo(this.sel); },
      pointer(kind, x, y) {
        if (kind !== 'down') return;
        let best = -1, bd = 34;
        this.mates.forEach((m, i) => { const p = this.matePos(m, this.t), dd = Math.hypot(p.x - x, p.y - y); if (dd < bd) { bd = dd; best = i; } });
        if (best >= 0) { this.sel = best; this.passTo(best); }
      },
      outcome(ok, text, gained) {
        this.after = 1; this.points += gained; if (ok) this.done++;
        say(this, text, ok ? C.gold : C.chalk, .9);
        OGAudio.play(ok ? 'success' : 'failure');
        this.lastOk = ok;
      },
      update(dt) {
        if (tick(this, dt)) return;
        this.t += dt;
        if (this.after > 0) {
          this.after -= dt;
          if (this.after <= 0) {
            this.round++;
            if (this.round >= rounds) {
              if (moment) end(this, { success: this.lastKey, safe: this.lastOk && !this.lastKey, summary: this.lastKey ? 'Striker played in' : this.lastOk ? 'Safe pass' : 'Pass cut out' }, 0);
              else { const max = rounds * 2; end(this, { medal: medalFor(this.points / max, [.4, .6, .8]), score: this.points / max, summary: `${this.done} of ${rounds} passes completed · ${this.points} points`, detail: 'Bronze 40% · Silver 60% · Gold 80% of the maximum' }, .2); }
            } else this.setup();
          }
          return;
        }
        if (this.ball) {
          const b = this.ball;
          b.u += dt / b.time;
          b.x = from.x + (b.tx - from.x) * Math.min(1, b.u); b.y = from.y + (b.ty - from.y) * Math.min(1, b.u);
          const hit = this.defs.find(df => { const p = this.defPos(df, this.t); return Math.hypot(p.x - b.x, p.y - b.y) < interceptR; });
          if (hit) { this.ball = null; this.lastKey = false; this.outcome(false, 'Intercepted!', 0); return; }
          if (b.u >= 1) { const key = this.mates[b.i].key; this.ball = null; this.lastKey = key; this.outcome(true, key ? 'Defence split!' : 'Completed', key ? 2 : 1); }
          return;
        }
        this.left -= dt;
        if (this.left <= 0) { this.lastKey = false; this.outcome(false, 'Closed down!', 0); }
      },
      draw(ctx, G) {
        A.hturf(ctx, 0, 0, W, H, 30);
        ctx.strokeStyle = C.chalk; ctx.lineWidth = 2;
        ctx.strokeRect(190, -2, 260, 70); ctx.strokeRect(255, -2, 130, 26);
        ctx.beginPath(); ctx.arc(320, H + 10, 70, Math.PI, 0); ctx.stroke();
        const opp = cfg.oppKit || ['#3f6377', '#f4f2e8'];
        if (this.phase === 'play' && !this.ball && this.after <= 0) {
          this.mates.forEach((m, i) => {
            const p = this.matePos(m, this.t), open = !this.blocked(i);
            ctx.strokeStyle = open ? '#9fe0a8' : '#f08a7a'; ctx.lineWidth = i === this.sel ? 4 : 2; ctx.setLineDash([6, 6]);
            ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.setLineDash([]);
          });
        }
        if (!this.faces) this.faces = looks(8);
        this.defs.forEach((df, i) => { const p = this.defPos(df, this.t); A.walker(ctx, p.x, p.y + 8, this.faces[i % 8], opp, {}, Math.cos(this.t * df.w + df.ph) > 0 ? 'right' : 'left', Math.floor(this.t * 8 + i) % 4); });
        this.mates.forEach((m, i) => {
          const p = this.matePos(m, this.t);
          if (i === this.sel) { ctx.strokeStyle = '#f4f2e8cc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p.x, p.y + 8, 10, 4, 0, 0, Math.PI * 2); ctx.stroke(); }
          A.walker(ctx, p.x, p.y + 8, this.faces[(i + 4) % 8], cfg.kit, {}, 'down', Math.floor(this.t * 6 + i) % 4);
          if (m.key) G.text('★', p.x, p.y - 12, { size: 14, align: 'center', color: C.gold, weight: 800 });
        });
        // Presser closing in
        const press = 1 - this.left / clock;
        A.walker(ctx, from.x + 40 - press * 26, from.y - 72 + press * 64, this.faces[7], opp, {}, 'down', Math.floor(this.t * 9) % 4);
        A.walker(ctx, from.x, from.y + 14, cfg.look, cfg.kit, cfg.acc, 'up', 0, cfg.nation);
        if (this.ball) A.ball(ctx, this.ball.x, this.ball.y, 5); else A.ball(ctx, from.x + 8, from.y - 6, 5);
        hud(ctx, G, moment ? this.title : `${this.title} · ${cfg.mentor.nick}`, moment ? '' : `Pass ${Math.min(this.round + 1, rounds)} / ${rounds} · ${this.points} pts`);
        if (this.phase === 'play') {
          ctx.fillStyle = '#23352dcc'; ctx.fillRect(20, 300, 130, 14);
          ctx.fillStyle = this.left < 1 ? C.bad : C.gold; ctx.fillRect(22, 302, 126 * clamp(this.left / clock, 0, 1), 10);
          G.text('Time on the ball', 20, 294, { size: 10, color: C.chalk });
        }
        drawMsg(ctx, G, this, 150);
      }
    };
    return d;
  }

  // ---------- Crossing: run the wing, aim at a run, choose the delivery ----------
  const facing = (vx, vy, fallback) => Math.abs(vx) + Math.abs(vy) < 1 ? fallback : Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up');
  const CROSS_TYPES = {
    low: { label: 'Low', sub: 'driven · 1', speed: 430, peak: 4, reach: 15, finish: .56, verb: 'first-time finish' },
    whip: { label: 'Whip', sub: 'curls in · 2', speed: 330, peak: 26, reach: 19, finish: .5, verb: 'header' },
    float: { label: 'Float', sub: 'hangs up · 3', speed: 235, peak: 62, reach: 23, finish: .36, verb: 'header' }
  };
  function cross(cfg) {
    const s = cfg.s, fx = cfg.fx, moment = cfg.mode === 'moment', dd = cfg.d;
    const rounds = moment ? 1 : 6;
    const side = cfg.side === 'right' ? 1 : -1;
    const laneX = 320 + side * 262, BYLINE = 56;
    const runSpeed = 60 + 34 * (s.acceleration + s.sprintSpeed) / 2;
    const fbSpeed = (50 + 34 * dd) * (1 - (fx.crossSlow || 0));
    const errBase = 4 + (1 - s.crossing) * 40;
    const stepTo = (p, tx, ty, speed, dt) => { const dx = tx - p.x, dy = ty - p.y, len = Math.hypot(dx, dy); const st = Math.min(len, speed * dt); p.vx = len > .5 ? dx / len * speed : 0; p.vy = len > .5 ? dy / len * speed : 0; if (len > .01) { p.x += dx / len * st; p.y += dy / len * st; } };
    const opp = cfg.oppKit || ['#3f6377', '#f4f2e8'], gkKit = ['#b9d24a', '#252921'];
    const mateLooks = looks(3), oppLooks = looks(4);
    const d = {
      title: moment ? 'Cross from the wing' : 'Crossing clinic',
      how: [
        'Run the wing and cross before the full-back blocks you.',
        'Aim the ring at a teammate\'s run (dashed lines). Green: he beats his marker to it.',
        'Low (1) is quick but can be cut out. Whip (2) curls in. Float (3) hangs for the far post.'
      ],
      controls: 'Arrows / tap to aim · 1 Low · 2 or Space Whip · 3 Float',
      phase: 'intro', round: 0, points: 0, goals: 0, t: 0, log: [],
      begin() { this.phase = 'play'; },
      setup() {
        this.state = 'run'; this.rt = 0; this.ball = null; this.shot = null; this.after = 0;
        this.crosser = { x: laneX, y: 268, vx: 0, vy: 0 };
        this.fb = { x: 320 + side * 118, y: 150, vx: 0, vy: 0 };
        const near = 320 + side * 32, far = 320 - side * 44;
        const runs = [
          { sx: 320 + side * 24, sy: 214, tx: near + rand(-8, 8), ty: 80 + rand(-4, 10), delay: rand(.3, .8) },
          { sx: 320 - side * 30, sy: 236, tx: 320 + rand(-16, 16), ty: 142 + rand(-8, 10), delay: rand(1, 1.7) },
          { sx: 320 - side * 118, sy: 206, tx: far + rand(-8, 8), ty: 88 + rand(-4, 12), delay: rand(.6, 1.3) }
        ];
        this.runners = runs.map((r, i) => ({ x: r.sx + rand(-10, 10), y: r.sy, tx: r.tx, ty: r.ty, ox: r.tx, oy: r.ty, delay: r.delay, wait: 0, v: rand(66, 86), vx: 0, vy: 0, look: mateLooks[i] }));
        // Markers stay goal-side of their runner and lag a little behind each change of pace.
        this.defs = this.runners.map((r, i) => ({ x: r.x + rand(-6, 6), y: r.y - 14, vx: 0, vy: 0, lag: (2 + 2.8 * dd) * rand(.8, 1.2), off: (Math.random() < .5 ? -1 : 1) * rand(7, 14 - 5 * dd), look: oppLooks[i] }));
        this.keeper = { x: 320, y: 62, vx: 0, vy: 0 };
        if (!this.aim) this.aim = { x: 320, y: 130 };
      },
      act() { this.deliver('whip'); },
      key(n) { const kind = ['low', 'whip', 'float'][n - 1]; if (kind) this.deliver(kind); },
      dir() {},
      pointer(kind, x, y) { if ((kind === 'down' || kind === 'move') && y < 286 && y > 34) this.aim = { x: clamp(x, 130, 510), y: clamp(y, 58, 220) }; },
      // Runners and markers for one step. Runners make their run, then keep moving to lose their marker;
      // once the ball is in the air the nearest one attacks it, and markers close in on it.
      stepPlayers(dt, rt, runners, defs, target, u = 0) {
        const near = target ? runners.reduce((a, r) => Math.hypot(r.x - target.x, r.y - target.y) < Math.hypot(a.x - target.x, a.y - target.y) ? r : a) : null;
        for (const r of runners) {
          if (rt < r.delay) { r.vx = r.vy = 0; continue; }
          if (r === near && Math.hypot(r.x - target.x, r.y - target.y) < 46) { stepTo(r, target.x, target.y, r.v * 1.1, dt); continue; }
          if (Math.hypot(r.tx - r.x, r.ty - r.y) < 1) {
            r.wait += dt;
            if (r.wait > .45) { r.wait = 0; const back = r.tx !== r.ox || r.ty !== r.oy; r.tx = back ? r.ox : r.ox + rand(-24, 24); r.ty = back ? r.oy : r.oy + rand(12, 26); }
          }
          stepTo(r, r.tx, r.ty, r.v, dt);
        }
        defs.forEach((df, i) => {
          const r = runners[i], k = Math.min(1, df.lag * dt), ox = df.x, oy = df.y;
          df.x += (r.x + df.off - df.x) * k; df.y += (r.y - 9 - df.y) * k;
          // Markers watch their man and only read the flight late.
          if (target && u > .5 && Math.hypot(df.x - target.x, df.y - target.y) < 40) { const dx = target.x - df.x, dy = target.y - df.y, len = Math.hypot(dx, dy) || 1, st = Math.min(len, 46 * dt * (1 + dd)); df.x += dx / len * st; df.y += dy / len * st; }
          df.vx = (df.x - ox) / dt; df.vy = (df.y - oy) / dt;
        });
      },
      // Who wins the ball where it drops: a runner arriving at pace has the edge; a standing one is marked.
      contest(runners, defs, x, y, kind) {
        const T = CROSS_TYPES[kind];
        let best = null, dr = 1e9, dm = 1e9;
        for (const r of runners) { const dist = Math.hypot(r.x - x, r.y - y); if (dist < dr) { dr = dist; best = r; } }
        for (const df of defs) dm = Math.min(dm, Math.hypot(df.x - x, df.y - y));
        const moving = best && Math.hypot(best.vx, best.vy) > 30;
        return { best, dr, dm, reach: dr <= T.reach, win: dr <= T.reach && dr - (moving ? 12 : 0) + 6 * dd < dm };
      },
      // Would a teammate win this delivery at the ring if it went in now? Plays the flight forward (no aiming error).
      good(kind = 'whip') {
        const c = this.crosser, a = this.aim, T = CROSS_TYPES[kind];
        const sx = c.x - side * 7, sy = c.y - 5, time = Math.hypot(a.x - sx, a.y - sy) / T.speed + (kind === 'float' ? .15 : 0);
        const kd = Math.hypot(this.keeper.x - a.x, this.keeper.y - a.y);
        if (kind === 'float' && a.y < 100 && a.x > 246 && a.x < 394) return false;
        if (kind === 'whip' && kd < 24) return false;
        const runners = this.runners.map(r => ({ ...r })), defs = this.defs.map(df => ({ ...df }));
        let rt = this.rt;
        for (let t = 0; t < time; t += 1 / 30) {
          rt += 1 / 30; this.stepPlayers(1 / 30, rt, runners, defs, a, t / time);
          if (kind === 'low') { const u = t / time, bx = sx + (a.x - sx) * u, by = sy + (a.y - sy) * u; if (u > .12 && u < .9 && (defs.some(df => Math.hypot(df.x - bx, df.y - by) < 10) || Math.hypot(this.keeper.x - bx, this.keeper.y - by) < 13)) return false; }
        }
        return this.contest(runners, defs, a.x, a.y, kind).win;
      },
      deliver(kind) {
        if (this.phase !== 'play' || this.state !== 'run' || this.ending != null) return;
        const T = CROSS_TYPES[kind], c = this.crosser;
        const sx = c.x - side * 7, sy = c.y - 5;
        const dist = Math.hypot(this.aim.x - sx, this.aim.y - sy);
        // Crossing under pressure, or from deep, is less accurate.
        const press = Math.max(0, 46 - Math.hypot(this.fb.x - c.x, this.fb.y - c.y)) * .35;
        const err = (errBase * (kind === 'low' ? .7 : kind === 'float' ? 1.15 : 1) + press) * (.6 + dist / 420);
        const a = rand(0, Math.PI * 2), r = Math.abs(rand(-1, 1) + rand(-1, 1)) / 2 * err;
        const tx = clamp(this.aim.x + Math.cos(a) * r, 40, 600), ty = clamp(this.aim.y + Math.sin(a) * r, 36, 270);
        const time = Math.max(.28, Math.hypot(tx - sx, ty - sy) / T.speed + (kind === 'float' ? .15 : 0));
        this.ball = { kind, sx, sy, tx, ty, t: 0, time, cx: (sx + tx) / 2, cy: (sy + ty) / 2 - (kind === 'whip' ? 34 : kind === 'float' ? 12 : 0) };
        this.state = 'flight';
        this.kind = kind;
        OGAudio.play('move');
      },
      ballAt(u) {
        const b = this.ball, v = 1 - u;
        return { x: v * v * b.sx + 2 * v * u * b.cx + u * u * b.tx, y: v * v * b.sy + 2 * v * u * b.cy + u * u * b.ty, z: CROSS_TYPES[b.kind].peak * Math.sin(Math.PI * Math.min(1, u)) };
      },
      outcome(kind, text) {
        const pts = { goal: 3, saved: 1, over: 1 }[kind] || 0;
        this.points += pts; if (kind === 'goal') this.goals++;
        this.last = kind; this.log.push(kind);
        say(this, text, kind === 'goal' ? C.gold : C.chalk, 1.2);
        OGAudio.play(kind === 'goal' ? 'success' : pts ? 'hit' : 'failure');
        this.state = 'after'; this.after = 1.3;
      },
      land() {
        const b = this.ball, T = CROSS_TYPES[b.kind];
        const kd = Math.hypot(this.keeper.x - b.tx, this.keeper.y - b.ty);
        const sixYard = b.ty < 100 && b.tx > 246 && b.tx < 394;
        if ((b.kind === 'float' && sixYard && Math.random() < .8 - kd / 160) || (b.kind === 'whip' && kd < 24 && Math.random() < .65) || (b.kind === 'low' && kd < 15)) return this.outcome('keeper', 'Keeper claims it');
        const { best, dr, dm, win } = this.contest(this.runners, this.defs, b.tx, b.ty, b.kind);
        if (dr > T.reach && dm > T.reach) return this.outcome('miss', b.ty > 215 || b.tx < 130 || b.tx > 510 ? 'Overhit, out of play' : 'Nobody there');
        if (!win) return this.outcome('cleared', 'Cleared by the defender');
        // A teammate gets on the end of it: his chance depends on the spot, his space and the delivery.
        const free = clamp((dm - dr) / 20, 0, 1), near = clamp(1.25 - Math.hypot(b.tx - 320, b.ty - 60) / 150, .3, 1);
        const p = clamp(T.finish * near * (.75 + .5 * free) * (1.1 - .25 * dd), .08, .92);
        const roll = Math.random(), result = roll < p ? 'goal' : roll < p + (1 - p) * .55 ? 'saved' : 'over';
        const gx = clamp(320 + rand(-26, 26), 294, 346);
        this.shot = { sx: b.tx, sy: b.ty, tx: result === 'over' ? gx + rand(-40, 40) : gx, ty: result === 'over' ? 26 : result === 'saved' ? 58 : 44, t: 0, result, verb: T.verb, who: best };
        this.state = 'finish';
      },
      update(dt, input) {
        if (tick(this, dt)) return;
        this.t += dt;
        const held = (input && input.held) || {};
        const ax = (held.right ? 1 : 0) - (held.left ? 1 : 0), ay = (held.down ? 1 : 0) - (held.up ? 1 : 0);
        if (this.state === 'run' && (ax || ay)) this.aim = { x: clamp(this.aim.x + ax * 190 * dt, 130, 510), y: clamp(this.aim.y + ay * 190 * dt, 58, 220) };
        if (this.state === 'run') this.hint = { low: this.good('low'), whip: this.good('whip'), float: this.good('float') };
        const move = (p, tx, ty, speed) => stepTo(p, tx, ty, speed, dt);
        if (this.state === 'run' || this.state === 'flight') {
          this.rt += dt;
          this.stepPlayers(dt, this.rt, this.runners, this.defs, this.ball ? { x: this.ball.tx, y: this.ball.ty } : null, this.ball ? this.ball.t / this.ball.time : 0);
          const kx = clamp(320 + side * 14 + (this.ball ? (this.ball.tx - 320) * .3 : 0), 298, 342);
          move(this.keeper, kx, 62, 90);
        }
        if (this.state === 'run') {
          const c = this.crosser;
          if (c.y > BYLINE + 16) move(c, laneX, BYLINE + 16, runSpeed);
          else move(c, laneX - side * 26, BYLINE + 16, runSpeed * .5);
          // The full-back comes across to show you down the line and block the cross.
          move(this.fb, c.x - side * 4, c.y - 13, fbSpeed);
          if (Math.hypot(this.fb.x - c.x, this.fb.y - c.y) < 15) { this.ball = null; this.outcome('blocked', 'Blocked! Cross earlier'); }
        } else if (this.state === 'flight') {
          const b = this.ball;
          b.t += dt;
          const u = b.t / b.time, p = this.ballAt(Math.min(1, u));
          this.crosser.vx = this.crosser.vy = 0;
          // A low ball can be cut out on its way through.
          if (b.kind === 'low' && u > .12 && u < .9) {
            if (this.defs.some(df => Math.hypot(df.x - p.x, df.y - p.y) < 9) || Math.hypot(this.fb.x - p.x, this.fb.y - p.y) < 9) { this.outcome('cutout', 'Cut out!'); return; }
            if (Math.hypot(this.keeper.x - p.x, this.keeper.y - p.y) < 12) { this.outcome('keeper', 'Keeper gathers'); return; }
          }
          if (u >= 1) this.land();
        } else if (this.state === 'finish') {
          const sh = this.shot;
          sh.t += dt;
          if (sh.result === 'saved') { const dx = sh.tx - this.keeper.x; this.keeper.x += clamp(dx, -140 * dt, 140 * dt); }
          if (sh.t >= .38) this.outcome(sh.result, sh.result === 'goal' ? `GOAL! ${sh.verb === 'header' ? 'Bullet header' : 'Tucked away'}!` : sh.result === 'saved' ? `Great ball, ${sh.verb} saved` : `Great ball, ${sh.verb} over`);
        } else if (this.state === 'after') {
          this.after -= dt;
          if (this.after <= 0) {
            this.round++;
            if (this.round < rounds) { this.setup(); return; }
            const chance = ['goal', 'saved', 'over'].includes(this.last);
            if (moment) end(this, { success: chance, summary: this.last === 'goal' ? 'Your cross was scored' : chance ? 'Great ball in' : 'Cross did not find a teammate' }, 0);
            else end(this, { medal: medalFor(this.points, [4, 8, 11]), score: this.points / (rounds * 3), summary: `${this.goals} goals from ${rounds} crosses · ${this.points} points`, detail: 'Goal 3 · chance 1 · Bronze 4 · Silver 8 · Gold 11' }, .2);
          }
        }
      },
      draw(ctx, G) {
        A.hturf(ctx, 0, 0, W, H, 30);
        ctx.strokeStyle = C.chalk; ctx.lineWidth = 2;
        ctx.strokeRect(150, 52, 340, 140); ctx.strokeRect(246, 52, 148, 48);
        ctx.beginPath(); ctx.arc(320, 192, 44, 0, Math.PI); ctx.stroke();
        ctx.fillStyle = C.chalk; ctx.fillRect(0, 52, W, 2); ctx.fillRect(318, 148, 4, 4);
        ctx.fillRect(laneX + side * 30, 52, 2, H - 52);
        ctx.fillStyle = '#e9efe4'; ctx.fillRect(290, 36, 60, 16); ctx.fillStyle = '#fff'; ctx.fillRect(286, 34, 4, 18); ctx.fillRect(350, 34, 4, 18); ctx.fillRect(286, 34, 68, 3);
        const playing = this.phase === 'play';
        // Runs still to come, as dashed lines
        if (playing && this.state === 'run') {
          ctx.strokeStyle = '#f4f2e866'; ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
          for (const r of this.runners) if (Math.hypot(r.tx - r.x, r.ty - r.y) > 4) { ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.tx, r.ty); ctx.stroke(); }
          ctx.setLineDash([]);
        }
        const frame = p => Math.hypot(p.vx || 0, p.vy || 0) > 5 ? Math.floor(this.t * 9) % 4 : 0;
        const people = [
          ...this.runners.map(r => ({ y: r.y, f: () => A.walker(ctx, r.x, r.y, r.look, cfg.kit, {}, facing(r.vx, r.vy, 'up'), frame(r), cfg.nation) })),
          ...this.defs.map(df => ({ y: df.y, f: () => A.walker(ctx, df.x, df.y, df.look, opp, {}, facing(df.vx, df.vy, 'down'), frame(df)) })),
          { y: this.keeper.y, f: () => A.walker(ctx, this.keeper.x, this.keeper.y, oppLooks[3], gkKit, {}, 'down', frame(this.keeper)) },
          { y: this.fb.y, f: () => A.walker(ctx, this.fb.x, this.fb.y, oppLooks[2], opp, {}, facing(this.fb.vx, this.fb.vy, 'down'), frame(this.fb)) },
          { y: this.crosser.y, f: () => A.walker(ctx, this.crosser.x, this.crosser.y, cfg.look, cfg.kit, cfg.acc, facing(this.crosser.vx, this.crosser.vy, side > 0 ? 'left' : 'right'), frame(this.crosser), cfg.nation) }
        ].sort((a, b) => a.y - b.y);
        for (const p of people) p.f();
        // Aim ring: green when a runner should win the ball there.
        if (playing && this.state === 'run') {
          const hint = this.hint || {}, ok = hint.low || hint.whip || hint.float, col = ok ? '#7fe08e' : C.gold;
          ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([2, 4]);
          ctx.beginPath(); ctx.moveTo(this.crosser.x, this.crosser.y - 4); ctx.quadraticCurveTo((this.crosser.x + this.aim.x) / 2, (this.crosser.y + this.aim.y) / 2 - 30, this.aim.x, this.aim.y); ctx.stroke(); ctx.setLineDash([]);
          ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(this.aim.x, this.aim.y, 12, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(this.aim.x - 18, this.aim.y); ctx.lineTo(this.aim.x - 8, this.aim.y); ctx.moveTo(this.aim.x + 8, this.aim.y); ctx.lineTo(this.aim.x + 18, this.aim.y); ctx.stroke();
          // Which deliveries would work here: L(ow), W(hip), F(loat).
          ['low', 'whip', 'float'].forEach((kind, i) => G.text('LWF'[i], this.aim.x - 12 + i * 12, this.aim.y + 25, { size: 9, align: 'center', weight: 700, color: hint[kind] ? '#7fe08e' : '#f4f2e855' }));
        }
        // Ball
        if (this.state === 'run') A.ball(ctx, this.crosser.x - side * 4, this.crosser.y - 6, 4);
        else if (this.state === 'flight') {
          const p = this.ballAt(Math.min(1, this.ball.t / this.ball.time));
          ctx.fillStyle = '#00000035'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 4, 2, 0, 0, Math.PI * 2); ctx.fill();
          A.ball(ctx, p.x, p.y - p.z, 4 + p.z / 22);
        } else if (this.shot) {
          const sh = this.shot, u = clamp(sh.t / .38, 0, 1);
          A.ball(ctx, sh.sx + (sh.tx - sh.sx) * u, sh.sy + (sh.ty - sh.sy) * u - Math.sin(u * Math.PI) * 8, 4);
        }
        hud(ctx, G, moment ? this.title : `${this.title} · ${cfg.mentor.nick}`, moment ? '' : `Cross ${Math.min(this.round + 1, rounds)} / ${rounds} · ${this.points} pts`);
        if (!moment) this.log.forEach((k, i) => { ctx.fillStyle = k === 'goal' ? C.gold : ['saved', 'over'].includes(k) ? '#cfe0ea' : '#ffffff40'; ctx.beginPath(); ctx.arc(24 + i * 18, 44, 6, 0, Math.PI * 2); ctx.fill(); });
        if (playing && this.state === 'run') {
          const gap = Math.hypot(this.fb.x - this.crosser.x, this.fb.y - this.crosser.y);
          if (gap < 46) G.text('Closing in!', this.crosser.x - side * 4, this.crosser.y - 35, { size: 10, align: 'center', color: C.gold, weight: 700 });
        }
        drawMsg(ctx, G, this, 250);
        if (playing) ['low', 'whip', 'float'].forEach((kind, i) => {
          const T = CROSS_TYPES[kind];
          G.button('cross-' + kind, 150 + i * 116, 296, 108, 52, T.label, { sub: T.sub, control: true, disabled: this.state !== 'run', onPress: () => this.deliver(kind) });
          if (this.state === 'run' && this.hint && this.hint[kind]) { ctx.strokeStyle = '#7fe08e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(150 + i * 116 - 2, 294, 112, 56, 9); ctx.stroke(); }
        });
      }
    };
    d.setup();
    return d;
  }

  // ---------- Tackling ----------
  function tackle(cfg) {
    const s = cfg.s, fx = cfg.fx, moment = cfg.mode === 'moment';
    const total = moment ? 1 : 6;
    const exposedFor = (.34 + .18 * s.tackling) * (1 + (fx.tackleWindow || 0)) * (1 - .3 * cfg.d);
    const reveal = s.footballIQ * .7 + (fx.iqReveal || 0);
    const me = 150;
    const d = {
      title: moment ? 'One-on-one defending' : 'The wall',
      how: ['The attacker pushes the ball ahead with each touch.', 'A dot flashes just before each touch. Tackle while the ball is loose (glowing) and in the zone.', 'Fake touches flick back quickly. Football IQ helps you spot them (?).'],
      controls: 'Space / tap to tackle',
      phase: 'intro', n: 0, wins: 0, ax: 600, v: 0, touch: null, nextTouch: 0, gotReal: false, after: 0, t: 0,
      begin() { this.phase = 'play'; this.spawn(); },
      spawn() { this.ax = 620; this.v = 85 + 50 * cfg.d + rand(-8, 8); this.touch = null; this.nextTouch = rand(.3, .6); this.gotReal = false; this.after = 0; this.state = 'run'; },
      act() {
        if (this.phase !== 'play' || this.state !== 'run' || this.ending != null) return;
        const dx = this.ax - me;
        let ok = false, text;
        if (dx > 120) text = 'Too early — skinned!';
        else if (this.touch && this.touch.real && this.touch.t < exposedFor) { ok = true; text = 'Clean tackle!'; }
        else if (this.touch && !this.touch.real) text = 'Sold by the fake!';
        else text = 'Mistimed — beaten!';
        this.judge(ok, text);
      },
      judge(ok, text) {
        this.state = ok ? 'won' : 'lost'; this.after = 1.1; if (ok) this.wins++;
        say(this, text, ok ? C.gold : C.chalk, 1); OGAudio.play(ok ? 'success' : 'failure');
      },
      dir() {},
      pointer(kind) { if (kind === 'down') this.act(); },
      update(dt) {
        this.t += dt;
        if (tick(this, dt)) return;
        if (this.after > 0) {
          this.after -= dt;
          if (this.state === 'lost') this.ax -= 160 * dt;
          if (this.after <= 0) {
            this.n++;
            if (this.n >= total) {
              if (moment) end(this, { success: this.wins > 0, summary: this.wins ? 'Won the ball' : 'Beaten' }, 0);
              else end(this, { medal: medalFor(this.wins, [2, 3, 5]), score: this.wins / total, summary: `${this.wins} of ${total} tackles won`, detail: 'Bronze 2 · Silver 3 · Gold 5' }, .2);
            } else this.spawn();
          }
          return;
        }
        this.ax -= this.v * dt;
        const dx = this.ax - me;
        if (this.touch) { this.touch.t += dt; if (this.touch.t > (this.touch.real ? exposedFor : .18) + .05) this.touch = null; }
        this.nextTouch -= dt;
        if (this.nextTouch <= 0 && !this.touch) {
          const inRange = dx < 112 && dx > 30;
          const mustBeReal = inRange && !this.gotReal && dx < 95;
          const real = mustBeReal || Math.random() > .15 + .35 * cfg.d;
          if (real && inRange) this.gotReal = true;
          this.touch = { real, t: 0, tell: !real && Math.random() < reveal };
          this.nextTouch = rand(.6, .85) * (1 - .2 * cfg.d);
        }
        if (dx < 24) this.judge(false, 'Beaten for pace!');
      },
      draw(ctx, G) {
        sideScene(ctx);
        ctx.fillStyle = C.chalk; ctx.fillRect(0, 260, W, 2);
        ctx.fillStyle = '#ffffff22'; ctx.fillRect(me + 30, 200, 82, 70);
        G.text('tackle zone', me + 71, 196, { size: 10, align: 'center', color: '#f4f2e8aa' });
        A.runner(ctx, me, 268, 3, cfg.look, cfg.kit, cfg.acc, this.state === 'run' ? -1 : 0, 1, cfg.nation);
        A.runner(ctx, this.ax, 268, 3, cfg.oppLook || { skin: 3, hair: 2, hairColor: 0, boots: 2 }, cfg.oppKit || ['#3f6377', '#f4f2e8'], {}, (this.t * 9) % 4, -1);
        // Every touch is telegraphed by a short wind-up.
        if (this.state === 'run' && !this.touch && this.nextTouch < .18) G.text('•', this.ax - 4, 196, { size: 22, weight: 800, color: C.chalk, align: 'center' });
        let bx = this.ax - 24, glow = false;
        if (this.touch) {
          const k = this.touch.real ? Math.min(1, this.touch.t / .08) : Math.sin(Math.min(1, this.touch.t / .18) * Math.PI);
          bx -= k * 22; glow = true;
          if (this.touch.tell) G.text('?', this.ax - 10, 190, { size: 20, weight: 800, color: C.gold, align: 'center' });
        }
        if (this.state === 'won') bx = me + 20;
        if (glow && this.state === 'run') { ctx.fillStyle = '#d9a44166'; ctx.beginPath(); ctx.arc(bx, 262, 13, 0, Math.PI * 2); ctx.fill(); }
        A.ball(ctx, bx, 262, 6);
        hud(ctx, G, moment ? this.title : `${this.title} · ${cfg.mentor.nick}`, moment ? '' : `Attacker ${Math.min(this.n + 1, total)} / ${total} · ${this.wins} won`);
        drawMsg(ctx, G, this, 110);
        if (this.phase === 'play') pad(G, 'tackle', W / 2 - 75, 296, 150, 54, 'Tackle!', () => this.act());
      }
    };
    return d;
  }

  // ---------- Shoulder-to-shoulder strength ----------
  function strength(cfg) {
    const s = cfg.s, fx = cfg.fx, moment = cfg.mode === 'moment';
    const duels = moment ? 1 : 3, limit = 8;
    const push = (.05 + .045 * s.strength) * (1 + (fx.strengthBoost || 0));
    const force = .22 + .28 * cfg.d;
    const d = {
      title: moment ? 'Shoulder to shoulder' : 'Tank battle',
      how: ['Tap Push quickly to move the bar to your side.', 'When you see “Spin!”, stop pushing or you fall over.', 'Reach your end before the time runs out.'],
      controls: 'Space / tap Push',
      phase: 'intro', k: 0, wins: 0, pts: 0, n: 0, left: limit, spin: 0, warn: 0, nextSpin: 0, after: 0, t: 0,
      begin() { this.phase = 'play'; this.spawn(); },
      spawn() { this.n = 0; this.left = limit; this.spin = 0; this.warn = 0; this.nextSpin = rand(2, 3.2); this.after = 0; this.state = 'duel'; },
      act() {
        if (this.phase !== 'play' || this.state !== 'duel' || this.ending != null) return;
        if (this.spin > 0) { this.n -= .25; say(this, 'Fell for the spin!', C.chalk, .6); OGAudio.play('failure'); this.spin = 0; return; }
        this.n += push; OGAudio.play('move');
      },
      dir() {},
      pointer(kind) { if (kind === 'down') this.act(); },
      judge(win) {
        this.state = win ? 'won' : 'lost'; this.after = 1.1;
        if (win) { this.wins++; this.pts += 2 + (this.left > 2 ? 1 : 0); }
        say(this, win ? 'Bullied them off it!' : 'Muscled out', win ? C.gold : C.chalk, 1);
        OGAudio.play(win ? 'success' : 'failure');
      },
      update(dt) {
        this.t += dt;
        if (tick(this, dt)) return;
        if (this.after > 0) {
          this.after -= dt;
          if (this.after <= 0) {
            this.k++;
            if (this.k >= duels) {
              if (moment) end(this, { success: this.wins > 0, summary: this.wins ? 'Won the duel' : 'Lost the duel' }, 0);
              else end(this, { medal: medalFor(this.pts, [2, 4, 7]), score: this.pts / 9, summary: `${this.wins} of ${duels} duels won · ${this.pts} points`, detail: 'Win = 2 points, +1 with 2 s to spare. Bronze 2 · Silver 4 · Gold 7' }, .2);
            } else this.spawn();
          }
          return;
        }
        this.left -= dt;
        this.n -= force * (1 + .35 * Math.sin(this.t * 2.3)) * dt * .5;
        if (this.warn > 0) { this.warn -= dt; if (this.warn <= 0) this.spin = .5; }
        else if (this.spin > 0) { this.spin -= dt; }
        else { this.nextSpin -= dt; if (this.nextSpin <= 0) { this.warn = .55 * (1 - .3 * cfg.d); this.nextSpin = rand(2.6, 4); } }
        if (this.n >= 1) this.judge(true);
        else if (this.n <= -1) this.judge(false);
        else if (this.left <= 0) this.judge(this.n > 0);
      },
      draw(ctx, G) {
        sideScene(ctx);
        ctx.fillStyle = C.chalk; ctx.fillRect(0, 270, W, 2);
        const shift = clamp(this.n, -1, 1) * 30;
        const frame = (this.t * 8) % 4;
        A.runner(ctx, 345 + shift, 276, 3, cfg.oppLook || { skin: 4, hair: 0, hairColor: 0, boots: 0 }, cfg.oppKit || ['#3f6377', '#f4f2e8'], {}, frame, 1, undefined, .92);
        A.runner(ctx, 300 + shift, 280, 3, cfg.look, cfg.kit, cfg.acc, (frame + 2) % 4, 1, cfg.nation);
        A.ball(ctx, 380 + shift, 272, 6);
        G.panel(120, 40, 400, 54, { fill: '#23352dcc', stroke: 'transparent' });
        G.text('Them', 134, 60, { size: 11, color: C.chalk }); G.text('You', 506, 60, { size: 11, color: C.chalk, align: 'right' });
        ctx.fillStyle = '#b8483a88'; ctx.fillRect(170, 66, 150, 14); ctx.fillStyle = '#2f7a4a99'; ctx.fillRect(320, 66, 150, 14);
        ctx.fillStyle = C.gold; ctx.fillRect(318 + clamp(this.n, -1, 1) * 150, 60, 5, 26);
        if (this.state === 'duel' && this.phase === 'play') {
          ctx.fillStyle = '#ffffff30'; ctx.fillRect(170, 88, 300, 3); ctx.fillStyle = C.chalk; ctx.fillRect(170, 88, 300 * clamp(this.left / limit, 0, 1), 3);
        }
        if (this.warn > 0 || this.spin > 0) G.text('Spin!', W / 2, 140, { size: 30, weight: 800, align: 'center', color: C.orange });
        hud(ctx, G, moment ? this.title : `${this.title} · ${cfg.mentor.nick}`, moment ? '' : `Duel ${Math.min(this.k + 1, duels)} / ${duels} · ${this.pts} pts`);
        drawMsg(ctx, G, this, 190);
        if (this.phase === 'play') pad(G, 'push', W / 2 - 75, 296, 150, 54, 'Push!', () => this.act());
      }
    };
    return d;
  }

  // ---------- Tactics quiz ----------
  function quiz(cfg) {
    const s = cfg.s;
    const maxTier = cfg.tier <= 1 ? 1 : cfg.tier <= 3 ? 2 : 3;
    const bank = StrikerLogic.QUESTIONS.filter(q => q.tier <= maxTier).sort(() => Math.random() - .5)
      .sort((a, b) => (b.tier === maxTier) - (a.tier === maxTier));
    const picked = bank.slice(0, 5).sort(() => Math.random() - .5).map(q => {
      const order = [0, 1, 2].sort(() => Math.random() - .5);
      return { q: q.q, answers: order.map(i => q.answers[i]), correct: order.indexOf(0) };
    });
    const time = 12 * (1 + .4 * s.footballIQ) * (1 - .25 * cfg.d);
    const d = {
      title: 'Tactics class',
      how: [`${cfg.mentor.nick} asks five questions about the game.`, 'Answer before the clock runs out. Quick answers earn a bonus.', 'Higher Football IQ gives you more time.'],
      controls: 'Tap an answer · ↑ / ↓ and Space · 1–3',
      phase: 'intro', i: 0, left: time, pts: 0, right: 0, picked: -1, after: 0,
      begin() { this.phase = 'play'; },
      wantsUI() { return this.phase === 'play' && this.picked < 0; },
      key(n) { if (n >= 1 && n <= 3) this.answer(n - 1); },
      answer(index) {
        if (this.picked >= 0 || this.phase !== 'play' || this.ending != null) return;
        this.picked = index;
        const ok = index === picked[this.i].correct;
        if (ok) { this.right++; this.pts += 2 + (this.left > time / 2 ? 1 : 0); }
        OGAudio.play(ok ? 'success' : 'failure');
        this.after = 1.5;
      },
      dir() {}, act() {},
      update(dt) {
        if (tick(this, dt)) return;
        if (this.picked >= 0) {
          this.after -= dt;
          if (this.after <= 0) {
            this.i++; this.picked = -1; this.left = time;
            if (this.i >= picked.length) end(this, { medal: medalFor(this.pts, [6, 9, 12]), score: this.pts / 15, summary: `${this.right} of 5 correct · ${this.pts} points`, detail: 'Correct = 2 points, +1 if quick. Bronze 6 · Silver 9 · Gold 12' }, .1);
          }
          return;
        }
        this.left -= dt;
        if (this.left <= 0) { this.picked = 3; this.after = 1.5; OGAudio.play('failure'); }
      },
      draw(ctx, G) {
        ctx.fillStyle = '#2b3f36'; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = '#f4f2e830'; ctx.lineWidth = 2;
        ctx.strokeRect(470, 60, 150, 100); ctx.beginPath(); ctx.moveTo(545, 60); ctx.lineTo(545, 160); ctx.stroke();
        ctx.beginPath(); ctx.arc(545, 110, 18, 0, Math.PI * 2); ctx.stroke();
        for (const [x, y] of [[500, 90], [510, 130], [590, 85], [575, 125]]) G.text('x', x, y, { size: 13, color: '#f4f2e860' });
        hud(ctx, G, `${this.title} · ${cfg.mentor.nick}`, `Question ${Math.min(this.i + 1, 5)} / 5 · ${this.pts} pts`);
        const item = picked[Math.min(this.i, picked.length - 1)];
        if (this.phase !== 'play' || !item) return;
        G.wrap(item.q, 24, 66, 430, 21, { size: 17, weight: 700, color: C.chalk });
        ctx.fillStyle = '#ffffff20'; ctx.fillRect(24, 150, 430, 5);
        ctx.fillStyle = this.left < 3 ? C.bad : C.gold; ctx.fillRect(24, 150, 430 * clamp(this.left / time, 0, 1), 5);
        item.answers.forEach((answer, k) => {
          const state = this.picked < 0 ? '' : k === item.correct ? 'good' : k === this.picked ? 'bad' : 'dim';
          G.button('answer-' + k, 24, 168 + k * 58, 592, 50, `${k + 1}. ${answer}`, { onPress: () => this.answer(k), state, align: 'left' });
        });
        if (this.picked === 3) G.text("Time's up", 600, 150, { size: 13, weight: 700, color: C.gold, align: 'right' });
      }
    };
    return d;
  }

  const FACTORIES = { sprint, endurance: cfg => sprint({ ...cfg, variant: 'endurance' }), finishing: cfg => shoot({ ...cfg, variant: 'finishing' }), power: cfg => shoot({ ...cfg, variant: 'power' }), long: cfg => shoot({ ...cfg, variant: 'long' }), shot: cfg => shoot({ ...cfg, variant: 'shot' }), longshot: cfg => shoot({ ...cfg, variant: 'longshot' }), combo, takeon, slalom, pass, cross, tackle, strength, quiz };
  function create(type, cfg) { return FACTORIES[type](cfg); }
  // Which Joga Bonito trick a skill move counts as, for menus and the skill trees.
  function trickOf(id) {
    const key = TRICK_ORDER.find(f => TRICKS[f].ids.includes(id));
    return key ? { key, label: TRICKS[key].label, beats: TELLS[TRICKS[key].beats].word.toLowerCase(), color: TELLS[TRICKS[key].beats].color } : null;
  }
  // Shared pieces for the side games in minigames.js.
  const kit = { hud, say, drawMsg, tick, end, pad, crowdStrip };
  return { create, medalFor, trickOf, kit };
})();
if (typeof module !== 'undefined') module.exports = StrikerDrills;
