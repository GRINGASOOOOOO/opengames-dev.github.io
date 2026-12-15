/* Football Striker side games: quick mini-games found around the city, for the days
   between matches. Each follows the drill contract in drills.js: intro, play, then a
   result with a medal. Coordinates are 640×360 game units. */
const StrikerMinigames = (() => {
  const A = StrikerArt, C = A.C, D = StrikerDrills, { hud, say, drawMsg, tick, end, pad } = D.kit;
  const W = 640, H = 360;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const look = () => ({ skin: Math.floor(rand(0, 6)), hair: Math.floor(rand(0, 10)), hairColor: Math.floor(rand(0, 6)), boots: Math.floor(rand(0, 5)), beard: Math.random() < .25 ? 1 + Math.floor(rand(0, 4)) : 0 });

  // ---------- Backdrops, drawn once ----------
  const cache = {};
  function backdrop(kind) {
    if (cache[kind] || typeof document === 'undefined') return cache[kind];
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    let seed = kind.length * 977 + 5; const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const beach = kind === 'beach';
    const sky = g.createLinearGradient(0, 0, 0, 190); sky.addColorStop(0, beach ? '#76b6dc' : '#9cc7dc'); sky.addColorStop(1, beach ? '#d9eef2' : '#dbe9e4');
    g.fillStyle = sky; g.fillRect(0, 0, W, 200);
    g.fillStyle = '#ffffffb0';
    for (const [cx, cy, cw] of [[70, 52, 80], [330, 40, 100], [520, 68, 64]]) { g.fillRect(cx, cy, cw, 8); g.fillRect(cx + 10, cy - 6, cw - 26, 6); g.fillRect(cx + 24, cy - 10, cw - 52, 4); }
    if (beach) {
      // Sea, surf and sand
      g.fillStyle = '#3f8fb8'; g.fillRect(0, 150, W, 42);
      g.fillStyle = '#5aa7cc'; for (let y = 156; y < 190; y += 7) for (let x = Math.floor(r() * 30); x < W; x += 40 + Math.floor(r() * 30)) g.fillRect(x, y, 14 + Math.floor(r() * 10), 1);
      g.fillStyle = '#f4f2e8'; for (let x = 0; x < W; x += 6) g.fillRect(x, 190 + Math.round(Math.sin(x / 23) * 2), 6, 2);
      g.fillStyle = '#e8d3a0'; g.fillRect(0, 193, W, H - 193);
      for (let i = 0; i < 2200; i++) { const y = 193 + Math.floor(r() * (H - 193)); g.fillStyle = r() < .5 ? '#c9b27e66' : '#fff6d866'; g.fillRect(Math.floor(r() * W), y, y > 280 ? 2 : 1, 1); }
      // Parasols along the back
      for (const [x, col] of [[60, '#b8483a'], [180, '#2f5f8a'], [470, '#d9a441'], [590, '#3c7a4a']]) { g.fillStyle = '#7a5434'; g.fillRect(x, 186, 2, 18); g.fillStyle = col; g.beginPath(); g.moveTo(x - 16, 190); g.quadraticCurveTo(x + 1, 172, x + 18, 190); g.fill(); }
    } else {
      for (let x = 0; x < W;) { const bw = 18 + Math.floor(r() * 30), bh = 18 + Math.floor(r() * 46); g.fillStyle = r() < .5 ? '#a9bcc0' : '#b7c7c8'; g.fillRect(x, 150 - bh, bw, bh); g.fillStyle = '#cfdcdc'; for (let wy = 154 - bh; wy < 144; wy += 7) for (let wx = x + 3; wx < x + bw - 4; wx += 6) if (r() < .5) g.fillRect(wx, wy, 2, 3); x += bw + 2; }
      for (let x = -10; x < W + 10; x += 14) { const th = 12 + Math.floor(r() * 14); g.fillStyle = r() < .5 ? '#4f7d45' : '#5b8a4f'; g.beginPath(); g.arc(x, 160 - th / 2, th / 1.3, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#466f3f'; g.fillRect(0, 156, W, 12);
      let y = 168, band = 6, k = 0;
      while (y < H) { g.fillStyle = k % 2 ? '#527f47' : '#5a8a4e'; g.fillRect(0, y, W, band); y += band; band = Math.round(band * 1.2) + 1; k++; }
      for (let i = 0; i < 2400; i++) { const yy = 168 + Math.floor(r() * (H - 168)); g.fillStyle = r() < .5 ? '#00000014' : '#ffffff12'; g.fillRect(Math.floor(r() * W), yy, yy > 260 ? 2 : 1, 1); }
      // A bench and a bin by the path
      g.fillStyle = '#7a5434'; g.fillRect(520, 176, 40, 4); g.fillRect(520, 182, 40, 3); g.fillStyle = '#3d4246'; g.fillRect(523, 185, 3, 6); g.fillRect(554, 185, 3, 6);
      g.fillStyle = '#3c5a48'; g.fillRect(96, 178, 9, 12); g.fillStyle = '#2b4436'; g.fillRect(95, 177, 11, 2);
    }
    return (cache[kind] = c);
  }

  // ---------- Keepy-uppy ----------
  // Touch the ball as it drops through your foot, thigh or head. Clean touches go
  // straight up; scuffed ones drift and you have to move under them.
  function keepy(cfg) {
    const s = cfg.s, G0 = 272, grav = 420, R = 6, TIME = 45;
    const reach = 16 + 12 * s.ballControl, speed = 140 + 90 * s.agility;
    const sweet = .45 - .2 * s.ballControl + .1 * cfg.d;
    const marks = [18, 38, 60].map(v => Math.round(v * (.85 + .3 * cfg.d)));
    const ZONES = [
      { id: 'head', label: 'Head', lo: 52, hi: 76, apex: 70, pts: 2 },
      { id: 'thigh', label: 'Thigh', lo: 29, hi: 46, apex: 75, pts: 1 },
      { id: 'foot', label: 'Foot', lo: 2, hi: 26, apex: 85, pts: 1 }
    ];
    const zoneAt = h => ZONES.find(z => h >= z.lo - 3 && h <= z.hi + 3);
    const d = {
      title: 'Keepy-uppy',
      how: ['Keep the ball up for 45 seconds.', 'Touch it as it drops through your foot, thigh or head. Clean, central touches go straight up; scuffed ones drift, so move under them.', 'Clean touches and headers score more. A trick (↑) scores 3 but can spill. Every ten in a row adds 5.'],
      controls: '← / → move · Space touch · ↑ trick · or the buttons',
      phase: 'intro', state: 'hold', t: .8, left: TIME, x: 300, face: 1, walk: 0, moving: false, pose: 0, poseZone: 'foot',
      ball: { x: 314, y: G0 - 46, vx: 0, vy: 0 }, pts: 0, touches: 0, clean: 0, combo: 0, bestCombo: 0, drops: 0, tricks: 0, cool: 0, flash: null,
      begin() { this.phase = 'play'; this.hold(); },
      hold() { this.state = 'hold'; this.t = .7; Object.assign(this.ball, { x: this.x + 14 * this.face, y: G0 - 46, vx: 0, vy: 0 }); },
      dir(name) { if (name === 'up') this.touch(true); },
      act() { this.touch(false); },
      key(n) { if (n === 1) this.touch(false); else if (n === 2) this.touch(true); },
      pointer(kind) { if (kind === 'down') this.touch(false); },
      touch(trick) {
        if (this.phase !== 'play' || this.ending != null || this.state !== 'live' || this.cool > 0) return false;
        const b = this.ball, h = G0 - b.y, dx = b.x - this.x, z = zoneAt(h);
        if (!z || b.vy < -60 || Math.abs(dx) > reach) { this.cool = .2; return false; }
        const q = clamp(1 - Math.abs(h - (z.lo + z.hi) / 2) / ((z.hi - z.lo) / 2 + 3) - Math.abs(dx) / reach * .5, 0, 1);
        this.cool = .12; this.pose = .2; this.poseZone = z.id; this.flash = { x: b.x, y: b.y, t: .2 };
        OGAudio.play('move');
        if (trick && z.id === 'foot') {
          if (q < sweet + .1 - .25 * s.flair) { b.vx = (dx >= 0 ? 1 : -1) * rand(110, 160); b.vy = -rand(180, 230); this.combo = 0; say(this, 'Fluffed the trick!', C.gold, .8); return true; }
          b.vx = (this.x - b.x) * 1.2 + rand(-10, 10); b.vy = -Math.sqrt(2 * grav * 110); this.tricks++;
          this.add(3, 'Around the world!'); return true;
        }
        const clean = q >= sweet;
        b.vy = -Math.sqrt(2 * grav * z.apex * rand(.92, 1.08));
        b.vx = clean ? (this.x - b.x) * 1.4 + rand(-10, 10) : (dx >= 0 ? 1 : -1) * (35 + 110 * (1 - q)) + rand(-15, 15);
        if (clean) this.clean++;
        this.add(z.pts + (clean ? 1 : 0), clean && z.id === 'head' ? 'Header!' : '');
        return true;
      },
      add(n, label) {
        this.pts += n; this.touches++; this.combo++; this.bestCombo = Math.max(this.bestCombo, this.combo);
        if (this.combo % 10 === 0) { this.pts += 5; say(this, `${this.combo} in a row! +5`, C.gold, .9); OGAudio.play('success'); }
        else if (label) say(this, label, C.chalk, .5);
      },
      update(dt, input) {
        if (tick(this, dt)) return;
        const held = (input && input.held) || {}, b = this.ball;
        this.left -= dt; this.cool -= dt; this.pose -= dt;
        if (this.flash && (this.flash.t -= dt) <= 0) this.flash = null;
        const ax = (held.right ? 1 : 0) - (held.left ? 1 : 0);
        this.moving = !!ax;
        if (ax) { this.face = ax; this.x = clamp(this.x + ax * speed * dt, 50, 590); this.walk += dt * 9; }
        if (this.state === 'hold') {
          b.x = this.x + 14 * this.face; b.y = G0 - 46;
          if ((this.t -= dt) <= 0) this.state = 'live';
        } else {
          b.vy += grav * dt; b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.x < 16 || b.x > W - 16) { b.vx = -b.vx * .5; b.x = clamp(b.x, 16, W - 16); }
          if (b.y >= G0 - R && b.vy > 0) {
            b.y = G0 - R; b.vy = -b.vy * .35; b.vx *= .7;
            if (this.state === 'live') { this.state = 'drop'; this.t = .9; this.drops++; this.combo = 0; say(this, 'Dropped it', C.gold, .7); OGAudio.play('failure'); }
          }
          if (this.state === 'drop' && (this.t -= dt) <= 0) this.hold();
        }
        if (this.left <= 0 && this.ending == null) {
          this.left = 0;
          const medal = D.medalFor(this.pts, marks);
          say(this, `${this.pts} points`, medal ? C.gold : C.chalk, 1.6);
          end(this, { medal, score: clamp(this.pts / marks[2], 0, 1), best: this.pts, summary: `${this.touches} touches · best run ${this.bestCombo} · ${this.pts} points`, detail: `Bronze ${marks[0]} · Silver ${marks[1]} · Gold ${marks[2]} points` }, 1.4);
        }
      },
      draw(ctx, G) {
        ctx.drawImage(backdrop('park'), 0, 0);
        const b = this.ball, h = G0 - b.y, inReach = Math.abs(b.x - this.x) <= reach && b.vy > -60;
        // Height guide: the three touch zones at body height, lit when the ball is in one.
        ctx.fillStyle = '#23352d99'; ctx.fillRect(12, G0 - 80, 54, 82);
        for (const z of ZONES) {
          const on = this.state === 'live' && h >= z.lo - 3 && h <= z.hi + 3;
          ctx.fillStyle = on ? (inReach ? '#7fc28e' : C.gold) : '#f4f2e833'; ctx.fillRect(16, G0 - z.hi, 6, z.hi - z.lo);
          G.text(z.label, 26, G0 - (z.lo + z.hi) / 2 + 3, { size: 8, color: on ? C.chalk : '#f4f2e8aa' });
        }
        if (h >= 0 && h <= 80) { ctx.fillStyle = '#f4f2e8'; ctx.fillRect(14, Math.round(b.y) - 1, 10, 2); }
        const k = clamp(1 - h / 260, .35, 1);
        ctx.fillStyle = '#00000030'; ctx.beginPath(); ctx.ellipse(b.x, G0, 7 * k, 2 * k, 0, 0, Math.PI * 2); ctx.fill();
        const hop = this.pose > 0 && this.poseZone === 'head' ? 3 : 0;
        const frame = this.pose > 0 ? (this.poseZone === 'thigh' ? 1.5 : this.poseZone === 'foot' ? 0 : -1) : this.moving ? this.walk % 4 : -1;
        A.runner(ctx, this.x, G0 - hop, 3, cfg.look, cfg.kit, cfg.acc, frame, this.face, cfg.nation);
        A.ball(ctx, b.x, b.y, R);
        if (this.flash) { ctx.strokeStyle = '#f4f2e8cc'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(this.flash.x, this.flash.y, 9 + (0.2 - this.flash.t) * 30, 0, Math.PI * 2); ctx.stroke(); }
        hud(ctx, G, `Keepy-uppy · ${this.combo} in a row`, `${Math.ceil(this.left)} s · ${this.pts} pts`);
        if (this.phase === 'play' && this.state === 'hold' && !this.touches && !(this.msg && this.msg.t > 0)) G.text('Ready…', W / 2, 108, { size: 24, weight: 800, align: 'center', color: C.ink });
        drawMsg(ctx, G, this, 100);
        if (this.phase === 'play') {
          pad(G, 'keepy-left', 16, 290, 88, 60, '◀', null, 'left');
          pad(G, 'keepy-right', 110, 290, 88, 60, '▶', null, 'right');
          pad(G, 'keepy-trick', W - 206, 290, 92, 60, 'TRICK', () => this.touch(true));
          pad(G, 'keepy-touch', W - 108, 290, 92, 60, 'TOUCH', () => this.touch(false));
        }
      }
    };
    return d;
  }

  // ---------- Crossbar challenge ----------
  // From the edge of the box: stop the sweeping marker across, then up, and try to
  // ring the bar. The wind changes every shot.
  function crossbar(cfg) {
    const s = cfg.s, SHOTS = 5;
    const GL = 200, GR = 440, BAR = 150, GROUND = 230, SX = 320, SY = 330;
    const rateX = 1.8 + 1.2 * cfg.d - .7 * s.longShots, rateY = 1.9 + 1.2 * cfg.d - .7 * s.shotPower;
    const spread = 1.5 + 4 * (1 - s.longShots);
    const marks = [3, 7, 11];
    const d = {
      title: 'Crossbar challenge',
      how: [`Five shots from the edge of the box. Hit the crossbar, not the net.`, 'Press once to stop the marker across the goal, then again to set the height. Mind the wind.', 'Bar 2 points, dead centre 3, the corner by a post 4. A post scores 1.'],
      controls: 'Space or tap to stop each marker',
      phase: 'intro', shot: 0, pts: 0, bars: 0, state: 'aimX', u: rand(0, 6), v: 0, mx: SX, my: 190, t: 0, wind: 0, ball: { x: SX, y: SY, r: 9 }, log: [],
      begin() { this.phase = 'play'; this.next(); },
      next() {
        this.state = 'aimX'; this.u = rand(0, 6); this.t = 0;
        this.wind = this.shot === 0 ? 0 : Math.round(rand(-3, 3.99) - .5);
        Object.assign(this.ball, { x: SX, y: SY, r: 9 });
      },
      dir() {}, key(n) { if (n === 1) this.act(); },
      pointer(kind) { if (kind === 'down') this.act(); },
      act() {
        if (this.phase !== 'play' || this.ending != null) return;
        if (this.state === 'aimX') { this.state = 'aimY'; this.v = -Math.PI / 2; OGAudio.play('move'); }
        else if (this.state === 'aimY') {
          this.state = 'runup'; this.t = 0; OGAudio.play('move');
          const n = () => (Math.random() + Math.random() - 1) * spread;
          this.tx = this.mx + this.wind * 7 + n(); this.ty = this.my + n() * .6;
        }
      },
      resolve() {
        const { tx, ty } = this, onBar = tx >= GL - 4 && tx <= GR + 4 && Math.abs(ty - BAR) <= 5;
        const onPost = !onBar && (Math.abs(tx - GL) <= 6 || Math.abs(tx - GR) <= 6) && ty > BAR && ty < GROUND + 2;
        let pts = 0, label, kind;
        if (onBar) {
          const corner = tx < GL + 16 || tx > GR - 16, centre = Math.abs(tx - SX) <= 40;
          pts = corner ? 4 : centre ? 3 : 2; kind = 'bar'; this.bars++;
          label = corner ? 'Off the corner! +4' : centre ? 'Dead centre! +3' : 'Crossbar! +2';
          OGAudio.play('hit');
        } else if (onPost) { pts = 1; kind = 'post'; label = 'Post! +1'; OGAudio.play('hit'); }
        else if (tx > GL && tx < GR && ty > BAR && ty < GROUND) { kind = 'net'; label = 'In the net. No points'; OGAudio.play('failure'); }
        else { kind = 'miss'; label = ty < BAR ? 'Over the bar' : 'Wide'; OGAudio.play('failure'); }
        this.pts += pts; this.kind = kind; this.log.push(kind);
        say(this, label, pts ? C.gold : C.chalk, 1.1);
        this.state = 'after'; this.t = 0;
      },
      update(dt) {
        if (tick(this, dt)) return;
        this.t += dt;
        if (this.state === 'aimX') { this.u += dt * rateX; this.mx = SX + 165 * Math.sin(this.u); this.my = BAR; }
        else if (this.state === 'aimY') { this.v += dt * rateY; this.my = 162 + 66 * Math.sin(this.v); }
        else if (this.state === 'runup') { if (this.t >= .4) { this.state = 'fly'; this.t = 0; } }
        else if (this.state === 'fly') {
          const u = clamp(this.t / .8, 0, 1), e = 1 - (1 - u) * (1 - u);
          this.ball.x = SX + (this.tx - SX) * e; this.ball.y = SY + (this.ty - SY) * e - 24 * Math.sin(Math.PI * u); this.ball.r = 9 - 5.5 * e;
          if (u >= 1) this.resolve();
        } else if (this.state === 'after') {
          const b = this.ball, u = clamp(this.t / .9, 0, 1);
          if (this.kind === 'bar') { b.x = this.tx + (this.tx - SX) * .3 * u; b.y = this.ty + (GROUND + 70 - this.ty) * u - 70 * Math.sin(Math.PI * u); b.r = 3.5 + 4 * u; }
          else if (this.kind === 'post') { b.x = this.tx + (this.tx < SX ? -1 : 1) * 70 * u; b.y = this.ty + (GROUND + 20 - this.ty) * u - 20 * Math.sin(Math.PI * u); b.r = 3.5 + 1.5 * u; }
          else if (this.kind === 'net') { b.y = Math.min(GROUND - 4, this.ty + 10 * u + 30 * u * u); b.r = 3.5 - .5 * u; }
          else { b.x = this.tx + (this.tx - SX) * .3 * u; b.y = this.ty - 30 * u; b.r = 3.5 - 1.5 * u; }
          if (this.t >= 1.4) {
            this.shot++;
            if (this.shot >= SHOTS) {
              const medal = D.medalFor(this.pts, marks);
              end(this, { medal, score: clamp(this.pts / marks[2], 0, 1), best: this.pts, summary: `${this.bars} of ${SHOTS} off the bar · ${this.pts} points`, detail: `Bronze ${marks[0]} · Silver ${marks[1]} · Gold ${marks[2]} points` }, .3);
            } else this.next();
          }
        }
      },
      draw(ctx, G) {
        ctx.drawImage(backdrop('park'), 0, 0, W, 170, 0, 0, W, 170);
        // Boards behind the goal, then the pitch running towards you.
        const ad = ['#2f5f8a', '#b8483a', '#3c7a4a', '#252921', '#d9a441', '#5b3a6e', '#2f5f8a'];
        for (let i = 0; i < 7; i++) { ctx.fillStyle = ad[i]; ctx.fillRect(i * 92, 196, 90, 16); ctx.fillStyle = '#f4f2e8aa'; ctx.fillRect(i * 92 + 18, 202, 54, 3); }
        ctx.fillStyle = '#4f7d45'; ctx.fillRect(0, 170, W, 26);
        let y = 212, band = 4, k = 0;
        while (y < H) { ctx.fillStyle = k % 2 ? '#527f47' : '#5a8a4e'; ctx.fillRect(0, y, W, band); y += band; band = Math.round(band * 1.25) + 1; k++; }
        ctx.strokeStyle = '#f4f2e8cc'; ctx.lineWidth = 2;
        const line = pts => { ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); ctx.stroke(); };
        line([[0, GROUND], [W, GROUND]]);
        line([[236, GROUND], [222, 252], [418, 252], [404, GROUND]]);
        line([[120, GROUND], [40, 300], [600, 300], [520, GROUND]]);
        ctx.beginPath(); ctx.ellipse(SX, 300, 70, 16, 0, 0, Math.PI); ctx.stroke();
        ctx.fillStyle = '#f4f2e8'; ctx.fillRect(SX - 2, 284, 4, 2);
        // Net, then the frame
        const back = { l: 214, r: 426, t: BAR + 6, b: GROUND - 10 }, ripple = this.kind === 'net' && this.state === 'after' ? Math.max(0, 1 - this.t) * 4 : 0;
        ctx.fillStyle = '#f4f2e824'; ctx.fillRect(GL, BAR, GR - GL, GROUND - BAR);
        ctx.strokeStyle = '#f4f2e855'; ctx.lineWidth = 1;
        for (let x = back.l; x <= back.r; x += 8) { ctx.beginPath(); ctx.moveTo(x, back.t); ctx.lineTo(x + (x === back.l ? 0 : ripple * Math.sin(x)), back.b); ctx.stroke(); }
        for (let yy = back.t; yy <= back.b; yy += 8) { ctx.beginPath(); ctx.moveTo(back.l, yy); ctx.lineTo(back.r, yy); ctx.stroke(); }
        line([[GL, BAR], [back.l, back.t], [back.l, back.b], [GL, GROUND]]); line([[GR, BAR], [back.r, back.t], [back.r, back.b], [GR, GROUND]]);
        ctx.fillStyle = '#00000030'; ctx.fillRect(GL - 3, GROUND - 1, GR - GL + 8, 3);
        ctx.fillStyle = '#f8f7f2'; ctx.fillRect(GL - 3, BAR - 3, 5, GROUND - BAR + 3); ctx.fillRect(GR - 2, BAR - 3, 5, GROUND - BAR + 3); ctx.fillRect(GL - 3, BAR - 3, GR - GL + 6, 5);
        ctx.fillStyle = '#d6d4c8'; ctx.fillRect(GL - 3, BAR + 1, GR - GL + 6, 1);
        // Aim markers
        if (this.phase === 'play' && (this.state === 'aimX' || this.state === 'aimY')) {
          ctx.strokeStyle = C.gold; ctx.lineWidth = 2;
          if (this.state === 'aimX') { ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(this.mx, 96); ctx.lineTo(this.mx, GROUND); ctx.stroke(); ctx.setLineDash([]); }
          else { ctx.beginPath(); ctx.moveTo(this.mx - 16, this.my); ctx.lineTo(this.mx + 16, this.my); ctx.stroke(); }
          ctx.beginPath(); ctx.arc(this.mx, this.my, spread + 5, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = C.gold; ctx.fillRect(this.mx - 1, this.my - 1, 3, 3);
        }
        // You, from behind, then the ball
        const b = this.ball, run = this.state === 'runup' ? clamp(this.t / .4, 0, 1) : this.state === 'aimX' || this.state === 'aimY' ? 0 : 1;
        ctx.fillStyle = '#00000030'; ctx.beginPath(); ctx.ellipse(b.x, b.y + b.r * .8, b.r, b.r * .3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.translate(Math.round(276 + 30 * run), Math.round(360 - 10 * run)); ctx.scale(2.5, 2.5);
        A.walker(ctx, 0, 0, cfg.look, cfg.kit, cfg.acc, 'up', this.state === 'runup' ? Math.floor(this.t * 12) % 4 : 0, cfg.nation);
        ctx.restore();
        if (this.state !== 'after' || this.kind !== 'miss' || this.t < .9) A.ball(ctx, b.x, b.y, b.r);
        hud(ctx, G, `Crossbar challenge · shot ${Math.min(this.shot + 1, SHOTS)} of ${SHOTS}`, `${this.pts} pts`);
        // Wind and the shots so far
        G.panel(W - 132, 36, 120, 26, { fill: '#23352dcc', stroke: 'transparent' });
        G.text(this.wind ? `Wind ${this.wind < 0 ? '◀' : '▶'} ${Math.abs(this.wind)}` : 'Calm', W - 122, 53, { size: 11, color: C.chalk });
        for (let i = 0; i < SHOTS; i++) { const r = this.log[i]; ctx.fillStyle = r === 'bar' ? C.gold : r === 'post' ? C.silver : r ? '#f4f2e840' : '#23352d88'; ctx.fillRect(W - 60 + i * 9, 44, 6, 10); }
        drawMsg(ctx, G, this, 100);
        if (this.phase === 'play' && (this.state === 'aimX' || this.state === 'aimY')) pad(G, 'crossbar-stop', W - 130, 290, 114, 60, this.state === 'aimX' ? 'STOP' : 'SHOOT', () => this.act());
      }
    };
    return d;
  }

  // ---------- Football tennis ----------
  // One touch each side, one bounce allowed, first to five. The way you are moving
  // when you touch it sets the shot: towards the net drops it short, away sends it deep.
  function volley(cfg) {
    const s = cfg.s, beach = cfg.court === 'beach';
    const G0 = 272, NET = 320, NETH = 40, grav = 620, R = 5, L0 = 36, R0 = W - 36, TO = 5;
    const speed = 150 + 90 * s.agility, reach = 24 + 10 * s.ballControl;
    const aiSpeed = 150 + 80 * cfg.d, aiMiss = .16 - .1 * cfg.d, aiReact = .24 - .1 * cfg.d;
    const opp = { name: cfg.oppName || (beach ? 'Beach champion' : 'Park champion'), look: look(), kit: cfg.oppKit || ['#e07b39', '#252921'] };
    // Speeds that carry the ball from (x, y) to the ground at tx in about T seconds, over the net.
    function launch(b, tx, T) {
      for (let k = 0; k < 12; k++, T += .1) {
        const vx = (tx - b.x) / T, vy = (G0 - R - b.y - .5 * grav * T * T) / T;
        const tn = (NET - b.x) / vx;
        if (tn <= 0 || b.y + vy * tn + .5 * grav * tn * tn < G0 - NETH - R - 6) { b.vx = vx; b.vy = vy; return; }
      }
      b.vx = (tx - b.x) / T; b.vy = (G0 - R - b.y - .5 * grav * T * T) / T;
    }
    const landing = b => { const t = (-b.vy + Math.sqrt(b.vy * b.vy + 2 * grav * Math.max(0, G0 - R - b.y))) / grav; return b.x + b.vx * t; };
    const d = {
      title: 'Football tennis',
      how: [`First to ${TO} against the local ${opp.name.toLowerCase()}. Get it over the net with one touch.`, 'It may bounce once on your side. Touch it with your foot, thigh or head when it is near you.', 'Moving towards the net when you touch it plays it short; moving away sends it deep. Jump on high balls by the net to smash.'],
      controls: '← / → move · Space touch · or the buttons',
      phase: 'intro', state: 'serve', t: 0, server: 'me', score: { me: 0, ai: 0 }, rally: 0, longest: 0,
      me: { x: 150, face: 1, walk: 0, moving: false, pose: 0 }, ai: { x: 490, face: -1, walk: 0, moving: false, pose: 0, wait: 0 },
      ball: { x: 150, y: G0 - 70, vx: 0, vy: 0 }, last: null, bounces: 0, ax: 0,
      begin() { this.phase = 'play'; this.serve(); },
      serve() { this.state = 'serve'; this.t = .9; this.last = null; this.bounces = 0; this.rally = 0; this.me.x = this.server === 'me' ? 120 : 160; this.ai.x = this.server === 'ai' ? 520 : 480; },
      dir() {}, act() { this.touch(); }, key(n) { if (n === 1) this.touch(); },
      pointer(kind) { if (kind === 'down') this.touch(); },
      touch() {
        if (this.phase !== 'play' || this.ending != null || this.state !== 'rally') return false;
        const b = this.ball, m = this.me, h = G0 - b.y, dx = b.x - m.x;
        if (b.x >= NET || this.last === 'me' || Math.abs(dx) > reach || h > 82) return false;
        const q = clamp(1 - Math.abs(h - 32) / 50 - Math.abs(dx) / reach * .3, 0, 1);
        m.pose = .2; OGAudio.play('move');
        this.last = 'me'; this.bounces = 0; this.rally++;
        if (q < .12 && Math.random() < .5) { launch(b, NET - rand(20, 60), .7); say(this, 'Shanked it', C.gold, .6); return true; }
        const smash = h > 56 && m.x > NET - 100 && q > .3;
        const way = this.ax > 0 ? 'short' : this.ax < 0 ? 'deep' : 'mid';
        let tx = way === 'short' ? rand(360, 420) : way === 'deep' ? rand(520, 590) : rand(430, 520);
        tx += rand(-1, 1) * (1 - q) * 80;
        launch(b, smash ? rand(470, 580) : tx, smash ? .5 : (way === 'short' ? .95 : way === 'deep' ? 1.15 : 1.05) * (1 + (1 - q) * .2));
        if (smash) say(this, 'Smash!', C.gold, .6);
        this.ai.wait = aiReact;
        return true;
      },
      aiTouch() {
        const b = this.ball, a = this.ai;
        a.pose = .2; OGAudio.play('move');
        this.last = 'ai'; this.bounces = 0; this.rally++;
        if (Math.random() < aiMiss) { launch(b, Math.random() < .5 ? NET + rand(10, 40) : rand(-30, L0 - 4), .8); return; }
        launch(b, this.me.x > 190 ? rand(70, 150) : rand(220, 300), rand(.95, 1.2));
      },
      point(winner, why) {
        this.score[winner]++; this.longest = Math.max(this.longest, this.rally);
        this.state = 'point'; this.t = 1.4; this.server = winner;
        say(this, winner === 'me' ? `Point! ${why}` : `Their point. ${why}`, winner === 'me' ? C.gold : C.chalk, 1.2);
        OGAudio.play(winner === 'me' ? 'success' : 'failure');
        if (this.score.me >= TO || this.score.ai >= TO) {
          const won = this.score.me > this.score.ai, margin = this.score.me - this.score.ai;
          const medal = won ? (margin >= 3 ? 3 : 2) : this.score.me >= 3 ? 1 : 0;
          end(this, { medal, won, score: clamp(this.score.me / TO, 0, 1), best: margin, summary: `${won ? 'You won' : 'You lost'} ${this.score.me}–${this.score.ai} · longest rally ${this.longest}`, detail: 'Win by 3 for gold, win for silver, score 3 for bronze' }, 1.4);
        }
      },
      update(dt, input) {
        if (tick(this, dt)) return;
        const held = (input && input.held) || {}, b = this.ball, m = this.me, a = this.ai;
        this.ax = (held.right ? 1 : 0) - (held.left ? 1 : 0);
        m.pose -= dt; a.pose -= dt; a.wait -= dt;
        m.moving = !!this.ax && this.state !== 'point';
        if (m.moving) { m.x = clamp(m.x + this.ax * speed * dt, L0 - 10, NET - 14); m.walk += dt * 9; }
        if (this.state === 'serve') {
          const srv = this.server === 'me' ? m : a;
          b.x = srv.x + 10 * srv.face; b.y = G0 - 70; b.vx = b.vy = 0;
          if ((this.t -= dt) <= 0) {
            this.state = 'rally'; this.last = this.server; srv.pose = .2; OGAudio.play('move');
            launch(b, this.server === 'me' ? rand(400, 540) : rand(110, 260), 1.25);
            this.ai.wait = aiReact;
          }
        } else if (this.state === 'rally') {
          const px = b.x;
          b.vy += grav * dt; b.x += b.vx * dt; b.y += b.vy * dt;
          // The net
          if ((px - NET) * (b.x - NET) <= 0 && b.y > G0 - NETH - R) { b.x = px; b.vx = -b.vx * .25; }
          if (b.y >= G0 - R && b.vy > 0) {
            b.y = G0 - R;
            const side = b.x < NET ? 'me' : 'ai', out = b.x < L0 || b.x > R0;
            if (out && !this.bounces) { this.point(this.last === 'me' ? 'ai' : 'me', 'Out'); return; }
            if (side === this.last) { this.point(this.last === 'me' ? 'ai' : 'me', 'Not over'); return; }
            if (++this.bounces >= 2) { this.point(this.last, 'Two bounces'); return; }
            b.vy = -b.vy * .58; b.vx *= .85;
          }
          if (b.x < -20 || b.x > W + 20) { this.point(this.last === 'me' ? (this.bounces ? 'me' : 'ai') : (this.bounces ? 'ai' : 'me'), 'Out'); return; }
          // The opponent reads the flight and moves to meet it.
          let target = 480;
          if (this.last === 'me' && a.wait <= 0) target = b.x > NET && this.bounces ? b.x + b.vx * .2 + 8 : landing(b) + 10;
          else if (this.last === 'me') target = a.x;
          const step = clamp(target - a.x, -aiSpeed * dt, aiSpeed * dt);
          a.moving = Math.abs(step) > .5; a.x = clamp(a.x + step, NET + 14, R0 + 10); if (a.moving) a.walk += dt * 9;
          const ah = G0 - b.y;
          if (b.x > NET && this.last !== 'ai' && Math.abs(b.x - a.x) < 24 && ah > 6 && ah < 64 && (b.vy > -60 || ah < 40)) this.aiTouch();
        } else if (this.state === 'point') {
          b.vy += grav * dt; b.x += b.vx * dt * .5; b.y += b.vy * dt;
          if (b.y >= G0 - R) { b.y = G0 - R; b.vy = -Math.abs(b.vy) * .4; b.vx *= .7; }
          if ((this.t -= dt) <= 0 && this.ending == null) this.serve();
        }
      },
      draw(ctx, G) {
        ctx.drawImage(backdrop(beach ? 'beach' : 'park'), 0, 0);
        const line = beach ? '#2f5f8a' : '#f4f2e8';
        ctx.fillStyle = line; ctx.fillRect(L0, G0 + 1, R0 - L0, 2); ctx.fillRect(L0 - 1, G0 - 3, 2, 8); ctx.fillRect(R0 - 1, G0 - 3, 2, 8);
        // Net
        // Net, seen almost edge-on: the far post sits a little up and to the right.
        const fx = NET + 9, fy = -9;
        ctx.fillStyle = '#3d4246'; ctx.fillRect(fx - 1, G0 - NETH - 4 + fy, 3, NETH + 6);
        ctx.fillStyle = '#25292133'; ctx.beginPath(); ctx.moveTo(NET, G0 - NETH); ctx.lineTo(fx, G0 - NETH + fy); ctx.lineTo(fx, G0 - 8 + fy); ctx.lineTo(NET, G0 - 8); ctx.fill();
        ctx.strokeStyle = '#25292166'; ctx.lineWidth = 1;
        for (let y = G0 - NETH + 5; y < G0 - 8; y += 5) { ctx.beginPath(); ctx.moveTo(NET, y); ctx.lineTo(fx, y + fy); ctx.stroke(); }
        for (let k = 1; k < 3; k++) { const x = NET + k * 3; ctx.beginPath(); ctx.moveTo(x, G0 - NETH + fy * k / 3); ctx.lineTo(x, G0 - 8 + fy * k / 3); ctx.stroke(); }
        ctx.fillStyle = '#f4f2e8'; ctx.beginPath(); ctx.moveTo(NET, G0 - NETH - 1); ctx.lineTo(fx, G0 - NETH - 1 + fy); ctx.lineTo(fx, G0 - NETH + 1 + fy); ctx.lineTo(NET, G0 - NETH + 1); ctx.fill();
        ctx.fillStyle = '#3d4246'; ctx.fillRect(NET - 2, G0 - NETH - 4, 4, NETH + 6);
        const b = this.ball, k = clamp(1 - (G0 - b.y) / 240, .35, 1);
        ctx.fillStyle = '#00000030'; ctx.beginPath(); ctx.ellipse(b.x, G0, 6 * k, 2 * k, 0, 0, Math.PI * 2); ctx.fill();
        const m = this.me, a = this.ai;
        A.runner(ctx, a.x, G0, 2.5, opp.look, opp.kit, {}, a.pose > 0 ? 0 : a.moving ? a.walk % 4 : -1, -1);
        A.runner(ctx, m.x, G0, 2.5, cfg.look, cfg.kit, cfg.acc, m.pose > 0 ? 0 : m.moving ? m.walk % 4 : -1, 1, cfg.nation);
        A.ball(ctx, b.x, b.y, R);
        hud(ctx, G, `Football tennis · first to ${TO}`, `You ${this.score.me} – ${this.score.ai} ${opp.name}`);
        if (this.phase === 'play' && this.state === 'rally' && this.last !== 'me' && b.x < NET) {
          const h = G0 - b.y, near = Math.abs(b.x - m.x) <= reach && h <= 82;
          if (near) { ctx.strokeStyle = '#7fc28e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, 9, 0, Math.PI * 2); ctx.stroke(); }
        }
        drawMsg(ctx, G, this, 100);
        if (this.phase === 'play') {
          pad(G, 'tennis-left', 16, 290, 88, 60, '◀', null, 'left');
          pad(G, 'tennis-right', 110, 290, 88, 60, '▶', null, 'right');
          pad(G, 'tennis-touch', W - 124, 290, 108, 60, 'TOUCH', () => this.touch());
        }
      }
    };
    return d;
  }

  const FACTORIES = { keepy, crossbar, volley };
  const has = type => !!FACTORIES[type];
  function create(type, cfg) { return FACTORIES[type](cfg); }
  return { create, has, backdrop };
})();
if (typeof module !== 'undefined') module.exports = StrikerMinigames;
