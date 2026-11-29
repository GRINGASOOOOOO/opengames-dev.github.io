/* Football Striker training drills and match moments. Each drill owns its own
   simulation in 640×360 game units; the game supplies drawing helpers (G) and input. */
const StrikerDrills = (() => {
  const A = StrikerArt, C = A.C;
  const W = 640, H = 360;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const tri = t => 1 - Math.abs(((t % 2) + 2) % 2 - 1);
  const medalFor = (value, [b, s, g]) => value >= g ? 3 : value >= s ? 2 : value >= b ? 1 : 0;
  const ARROW = { up: '↑', down: '↓', left: '←', right: '→' };

  function hud(ctx, G, left, right) {
    ctx.fillStyle = '#23352de6'; ctx.fillRect(0, 0, W, 30);
    G.text(left, 12, 20, { size: 13, weight: 700, color: C.chalk });
    if (right) G.text(right, W - 12, 20, { size: 13, weight: 700, color: C.chalk, align: 'right' });
  }
  function say(d, text, color = C.chalk, time = 1) { d.msg = { text, color, t: time }; }
  function drawMsg(ctx, G, d, y = 78) {
    if (!d.msg || d.msg.t <= 0) return;
    ctx.font = `800 24px 'Trebuchet MS', 'Segoe UI', sans-serif`;
    const w = ctx.measureText(d.msg.text).width + 32;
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
        // Stands
        for (let i = 0; i < 26; i++) { ctx.fillStyle = i % 2 ? '#b7c6c4' : '#a8b9b6'; ctx.fillRect(((i * 40 - cam * .4) % 1040 + 1040) % 1040 - 40, 76, 40, 56); }
        for (let i = 0; i < 60; i++) { ctx.fillStyle = ['#b8483a', '#2f5f8a', '#d9a441', '#f4f2e8'][i % 4]; ctx.fillRect(((i * 23 - cam * .4) % 1380 + 1380) % 1380 - 20, 86 + (i * 7) % 40, 5, 5); }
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
        const frame = Math.floor(this.t * 9) % 4;
        A.runner(ctx, gx, 202, 3, cfg.mentor.look, cfg.mentor.kit, {}, this.state === 'run' ? frame : 1, 1, undefined, .55);
        G.text(cfg.mentor.nick, gx + 24, 160, { size: 10, color: '#f4f2e8' });
        A.runner(ctx, 40 + this.x * scale - cam, 274, 3, cfg.look, cfg.kit, cfg.acc, this.state === 'run' ? this.step % 4 : 1, 1, cfg.nation);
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
        if (this.phase === 'play' && this.state === 'set' && !(this.msg && this.msg.t > 0)) G.text(this.cd > .7 ? 'Ready…' : 'Set…', W / 2, 116, { size: 30, weight: 800, align: 'center', color: C.ink });
        if (this.go > 0) G.text('GO!', W / 2, 116, { size: 38, weight: 800, align: 'center', color: C.orange });
        drawMsg(ctx, G, this, 108);
        if (this.phase === 'play') {
          pad(G, 'left-foot', 16, 286, 150, 64, 'Left foot', () => this.tap('left'));
          pad(G, 'right-foot', W - 166, 286, 150, 64, 'Right foot', () => this.tap('right'));
        }
      }
    };
    return d;
  }

  // ---------- Shooting: finishing, power, long range, match chances ----------
  function shoot(cfg) {
    const s = cfg.s, fx = cfg.fx, bonus = cfg.bonus || {};
    const variant = cfg.variant || 'finishing';
    const long = variant === 'long' || variant === 'longshot';
    const moment = cfg.mode === 'moment';
    const goal = long ? { x: 200, y: 92, w: 240, h: 80 } : { x: 160, y: 66, w: 320, h: 108 };
    const aimStat = long ? s.longShots : s.finishing;
    const dd = cfg.d;
    const aimSpeed = Math.max(.35, (1.15 + .7 * dd) * (1 - .35 * aimStat - (fx.aimSteady || 0) - (bonus.aim || 0)));
    const period = 1.05 * (1 + .5 * s.shotPower + (fx.powerSlow || 0)) / (1 + .25 * dd);
    const sweet = [.68, .68 + .1 + .12 * s.shotPower];
    const shots = moment ? 1 : 5;
    const targetR = 15 * (1 + (fx.targetSize || 0));
    const targets = variant === 'finishing' ? [[goal.x + 24, goal.y + 22], [goal.x + goal.w - 24, goal.y + 22], [goal.x + 24, goal.y + goal.h - 20], [goal.x + goal.w - 24, goal.y + goal.h - 20]] : [];
    const speedMark = 100 + 6 * cfg.tier;
    const d = {
      title: moment ? (long ? 'Long-range strike' : 'Shot on goal') : { finishing: 'Finishing school', power: 'Power shooting', long: 'Long-range shooting' }[variant],
      how: [
        'First lock your aim as the target sways over the goal.',
        'Then stop the power meter in the green band. Too much skies it.',
        variant === 'finishing' ? 'Hit the corner circles for bonus points.' : variant === 'power' ? `Shots over ${speedMark} km/h earn a bonus.` : moment ? 'One chance. Make it count.' : 'From range every goal is worth more.'
      ],
      controls: 'Space / tap · twice per shot',
      phase: 'intro', shot: 0, points: 0, goals: 0, t: rand(0, 6), state: 'aim', aim: null, power: 0, tp: 0, flight: null, keeperX: 0, keeperDive: 0, log: [],
      begin() { this.phase = 'play'; this.reset(); },
      reset() { this.state = 'aim'; this.aim = null; this.tp = 0; this.flight = null; this.keeperX = goal.x + goal.w / 2; this.keeperY = goal.y + goal.h - 4; this.keeperDive = 0; },
      reticle() {
        const t = this.t * aimSpeed;
        return { x: goal.x + goal.w / 2 + goal.w * .6 * Math.sin(t * 2.1 + 1.3), y: goal.y + goal.h / 2 + goal.h * .62 * Math.sin(t * 3.05) };
      },
      act() {
        if (this.phase !== 'play' || this.ending != null) return;
        if (this.state === 'aim') { this.aim = this.reticle(); this.state = 'power'; this.tp = 0; }
        else if (this.state === 'power') { this.power = tri(this.tp / period); this.strike(); }
      },
      dir() {},
      pointer(kind) { if (kind === 'down') this.act(); },
      strike() {
        const p = this.power;
        const err = (1 - aimStat) * 14 + (long ? 6 : 0);
        const a = rand(0, Math.PI * 2), r = Math.abs(rand(-1, 1) + rand(-1, 1)) * err / 2;
        let tx = this.aim.x + Math.cos(a) * r, ty = this.aim.y + Math.sin(a) * r;
        if (p > sweet[1] + .04) ty -= (p - sweet[1]) * 260;
        const kmh = Math.round(55 + 75 * Math.min(p, sweet[1]) + 25 * s.shotPower + (long ? 20 * s.longShots : 0) + (p >= sweet[0] && p <= sweet[1] ? 8 : 0));
        const time = (long ? .8 : .6) * 110 / kmh;
        this.flight = { tx, ty, t: 0, time, kmh, weak: p < .35 };
        this.state = 'flight';
      },
      update(dt) {
        this.t += dt;
        if (tick(this, dt)) return;
        if (this.state === 'power') this.tp += dt;
        if (this.state === 'flight') {
          const f = this.flight;
          f.t += dt;
          const react = (.32 - .08 * dd + (long ? .03 : 0)) * (1 + (fx.keeperSlow || 0) + (bonus.keeper || 0));
          if (f.t > react) {
            const speed = (260 + (long ? 130 : 160) * dd) * (f.weak ? 1.6 : 1) * (long ? .58 : 1);
            // The keeper dives toward the shot but never leaves the goal mouth.
            const aimX = clamp(f.tx, goal.x + 8, goal.x + goal.w - 8), aimY = clamp(f.ty + 18, goal.y + 40, goal.y + goal.h - 4);
            const dx = aimX - this.keeperX, dy = aimY - this.keeperY, len = Math.hypot(dx, dy) || 1;
            const step = Math.min(len, speed * dt);
            this.keeperX += dx / len * step; this.keeperY += dy / len * step;
            this.keeperDive = clamp((this.keeperX - (goal.x + goal.w / 2)) / (goal.w / 2), -1, 1);
          }
          if (f.t >= f.time) this.resolve();
        }
        if (this.state === 'after') { this.after -= dt; if (this.after <= 0) { if (this.shot >= shots) this.finish(); else this.reset(); } }
      },
      resolve() {
        const f = this.flight;
        const reach = (20 + 10 * dd) * (long ? .8 : 1) * (f.weak ? 1.6 : 1);
        const inside = f.tx > goal.x + 4 && f.tx < goal.x + goal.w - 4 && f.ty > goal.y + 4 && f.ty < goal.y + goal.h;
        const wood = !inside && f.tx > goal.x - 4 && f.tx < goal.x + goal.w + 4 && f.ty > goal.y - 4 && f.ty < goal.y + goal.h;
        let text, color = C.chalk, scored = false;
        if (wood) text = 'Off the woodwork!';
        else if (!inside) text = f.ty < goal.y ? 'Over the bar' : 'Wide';
        else if (Math.hypot(f.tx - this.keeperX, f.ty - (this.keeperY - 18)) < reach || Math.hypot(f.tx - this.keeperX, f.ty - this.keeperY) < reach) text = 'Saved!';
        else { text = 'GOAL!'; color = C.gold; scored = true; }
        let pts = 0;
        if (scored) { this.goals++; pts += long ? 3 : 2; }
        if (scored && targets.some(([cx, cy]) => Math.hypot(f.tx - cx, f.ty - cy) < targetR + 3)) { pts++; text = 'Top bins!'; }
        if (variant === 'power' && (scored || text === 'Saved!') && f.kmh >= speedMark) { pts++; text += ` ${f.kmh} km/h`; }
        this.points += pts;
        this.shot++;
        this.log.push(scored);
        OGAudio.play(scored ? 'success' : 'failure');
        say(this, text, color, 1);
        this.state = 'after'; this.after = 1;
        this.lastSpeed = f.kmh;
      },
      finish() {
        if (moment) end(this, { success: this.goals > 0, summary: this.goals ? 'Goal!' : 'No goal' }, .2);
        else {
          const marks = long ? [6, 9, 12] : [5, 8, 11];
          end(this, { medal: medalFor(this.points, marks), score: this.points / 15, summary: `${this.goals} of ${shots} scored · ${this.points} points`, detail: `Bronze ${marks[0]} · Silver ${marks[1]} · Gold ${marks[2]} points` }, .2);
        }
      },
      draw(ctx, G) {
        A.turf(ctx, 0, 0, W, H, 40);
        ctx.fillStyle = '#4b7a42'; ctx.fillRect(0, 0, W, goal.y - 10);
        ctx.fillStyle = '#3d6637'; for (let i = 0; i < 32; i++) ctx.fillRect(i * 20, 8 + (i % 3) * 6, 12, goal.y - 30);
        ctx.fillStyle = C.chalk; ctx.fillRect(0, goal.y + goal.h, W, 2);
        if (!long) { ctx.strokeStyle = C.chalk; ctx.lineWidth = 2; ctx.strokeRect(goal.x - 90, goal.y + goal.h, goal.w + 180, 120); ctx.strokeRect(goal.x - 30, goal.y + goal.h, goal.w + 60, 44); }
        // Net and frame
        ctx.fillStyle = '#e9efe4'; ctx.fillRect(goal.x, goal.y, goal.w, goal.h);
        ctx.strokeStyle = '#c5cfc0'; ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = goal.x; x <= goal.x + goal.w; x += 10) { ctx.moveTo(x + .5, goal.y); ctx.lineTo(x + .5, goal.y + goal.h); }
        for (let y = goal.y; y <= goal.y + goal.h; y += 10) { ctx.moveTo(goal.x, y + .5); ctx.lineTo(goal.x + goal.w, y + .5); }
        ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(goal.x - 5, goal.y - 5, goal.w + 10, 5); ctx.fillRect(goal.x - 5, goal.y - 5, 5, goal.h + 5); ctx.fillRect(goal.x + goal.w, goal.y - 5, 5, goal.h + 5);
        for (const [cx, cy] of targets) { ctx.strokeStyle = C.orange; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, targetR, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = '#bd411c25'; ctx.fill(); }
        A.keeper(ctx, this.keeperX, this.keeperY + 2, long ? 2 : 2.4, this.keeperDive);
        // Ball
        const start = { x: 330, y: long ? 300 : 286 };
        if (this.state === 'flight' || this.state === 'after') {
          const f = this.flight, u = clamp(f.t / f.time, 0, 1);
          const bx = start.x + (f.tx - start.x) * u, by = start.y + (f.ty - start.y) * u - Math.sin(u * Math.PI) * 18;
          A.ball(ctx, bx, by, 8 - 4 * u);
        } else A.ball(ctx, start.x, start.y, 8);
        A.runner(ctx, start.x - 28, start.y + 26, 3, cfg.look, cfg.kit, cfg.acc, this.state === 'power' ? 0 : 1, 1, cfg.nation);
        if (this.state === 'aim' && this.phase === 'play') {
          const r = this.reticle();
          ctx.strokeStyle = C.orange; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(r.x, r.y, 9, 0, Math.PI * 2); ctx.moveTo(r.x - 15, r.y); ctx.lineTo(r.x + 15, r.y); ctx.moveTo(r.x, r.y - 15); ctx.lineTo(r.x, r.y + 15); ctx.stroke();
        }
        if (this.aim && this.state !== 'aim') { ctx.strokeStyle = '#bd411c99'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(this.aim.x, this.aim.y, 7, 0, Math.PI * 2); ctx.stroke(); }
        // Power meter
        const mx = 580, my = 110, mh = 170;
        G.panel(mx - 10, my - 26, 42, mh + 36, { fill: '#23352dcc', stroke: 'transparent' });
        G.text('Power', mx + 11, my - 10, { size: 10, align: 'center', color: C.chalk });
        ctx.fillStyle = '#ffffff25'; ctx.fillRect(mx, my, 22, mh);
        ctx.fillStyle = '#2f7a4acc'; ctx.fillRect(mx, my + mh * (1 - sweet[1]), 22, mh * (sweet[1] - sweet[0]));
        ctx.fillStyle = '#b8483a88'; ctx.fillRect(mx, my, 22, mh * (1 - sweet[1] - .04));
        const pw = this.state === 'power' ? tri(this.tp / period) : this.state === 'aim' ? 0 : this.power;
        ctx.fillStyle = C.gold; ctx.fillRect(mx - 4, my + mh * (1 - pw) - 2, 30, 4);
        const right = moment ? '' : `Shot ${Math.min(this.shot + 1, shots)} / ${shots} · ${this.points} pts`;
        hud(ctx, G, moment ? this.title : `${this.title} · ${cfg.mentor.nick}`, right);
        if (variant === 'power' && this.lastSpeed) G.text(`${this.lastSpeed} km/h`, 20, 56, { size: 14, weight: 700, color: C.chalk });
        if (!moment) this.log.forEach((g, i) => { ctx.fillStyle = g ? C.gold : '#ffffff40'; ctx.beginPath(); ctx.arc(24 + i * 18, 330, 6, 0, Math.PI * 2); ctx.fill(); });
        drawMsg(ctx, G, this, 228);
        if (this.phase === 'play') pad(G, 'shoot', W / 2 + 70, 296, 150, 54, this.state === 'aim' ? 'Lock aim' : this.state === 'power' ? 'Shoot!' : '…', () => this.act());
      }
    };
    return d;
  }

  // ---------- Skill move combos (lesson) and take-ons (match) ----------
  function comboWindow(cfg, move) {
    return (1 + .45 * move.combo.length) * (1 + .5 * cfg.s.flair + (cfg.fx.comboWindow || 0)) * (1 - .35 * cfg.d);
  }
  function arrows(G, id, onDir) {
    const xs = { left: 176, up: 250, down: 324, right: 398 };
    for (const name of ['left', 'up', 'down', 'right']) G.button(id + name, xs[name], 294, 66, 56, ARROW[name], { onPress: () => onDir(name), control: true, size: 24 });
  }
  function duelScene(ctx, G, cfg, d) {
    A.turf(ctx, 0, 0, W, H, 36);
    ctx.fillStyle = C.chalk; ctx.fillRect(0, 250, W, 2);
    const t = d.anim || 0;
    const px = 230 + (d.status === 'success' ? Math.min(1, t * 1.6) * 210 : 0);
    const defX = d.status === 'fail' ? 330 - Math.min(1, t * 2) * 40 : 380 - (d.approach || 0) * 40;
    const frame = Math.floor((cfg.clock || 0) * 8) % 4;
    A.runner(ctx, defX, 262, 3, cfg.oppLook || { skin: 2, hair: 1, hairColor: 0, boots: 0 }, cfg.oppKit || ['#3f6377', '#f4f2e8'], {}, d.status === 'success' ? 1 : frame, -1);
    A.runner(ctx, px, 262, 3, cfg.look, cfg.kit, cfg.acc, d.status === 'fail' ? 1 : frame, 1, cfg.nation);
    let bx = px + 22, by = 258;
    if (d.status === 'success') { const u = Math.min(1, t * 1.6); bx = px + 22; by = 258 - Math.sin(u * Math.PI) * (d.move && d.move.stars >= 4 ? 70 : 20); }
    if (d.status === 'fail') { bx = defX - 30; }
    A.ball(ctx, bx, by, 6);
  }
  function combo(cfg) {
    const pool = cfg.moves.length ? cfg.moves : [];
    const prompts = [];
    const count = 8;
    for (let i = 0; i < count; i++) prompts.push(pool[i % pool.length]);
    prompts.sort(() => Math.random() - .5);
    const max = prompts.reduce((sum, move) => sum + 100 + 25 * move.stars, 0);
    const d = {
      title: 'Samba school',
      how: [`${cfg.mentor.nick} calls a skill move. Enter its arrows in order before the bar runs out.`, 'One wrong arrow and the defender takes the ball.', cfg.trial ? 'Moves you have not unlocked yet appear as practice.' : 'Harder moves score more.'],
      controls: 'Arrow keys / WASD · tap the arrows',
      phase: 'intro', index: 0, entered: 0, left: 0, status: 'input', anim: 0, points: 0, landed: 0, move: null,
      begin() { this.phase = 'play'; this.next(); },
      next() {
        this.move = prompts[this.index]; this.entered = 0; this.window = comboWindow(cfg, this.move); this.left = this.window; this.status = 'input'; this.anim = 0; this.approach = 0;
      },
      dir(name) {
        if (this.phase !== 'play' || this.status !== 'input' || this.ending != null) return;
        if (this.move.combo[this.entered] === name) {
          this.entered++; OGAudio.play('move');
          if (this.entered === this.move.combo.length) {
            this.status = 'success'; this.landed++;
            this.points += 100 + 25 * this.move.stars - Math.round(25 * (1 - this.left / this.window));
            say(this, this.move.name + '!', C.gold, .9); OGAudio.play('hit');
          }
        } else { this.status = 'fail'; say(this, 'Wrong input — tackled!', C.chalk, .9); OGAudio.play('failure'); }
      },
      act() {},
      update(dt) {
        cfg.clock = (cfg.clock || 0) + dt;
        if (tick(this, dt)) return;
        if (this.status === 'input') {
          this.left -= dt; this.approach = 1 - this.left / this.window;
          if (this.left <= 0) { this.status = 'fail'; say(this, 'Too slow — tackled!', C.chalk, .9); OGAudio.play('failure'); }
        } else {
          this.anim += dt;
          if (this.anim > 1) {
            this.index++;
            if (this.index >= prompts.length) end(this, { medal: medalFor(this.points / max, [.45, .65, .82]), score: this.points / max, summary: `${this.landed} of ${prompts.length} moves landed · ${this.points} points`, detail: 'Bronze 45% · Silver 65% · Gold 82% of the maximum' }, .3);
            else this.next();
          }
        }
      },
      draw(ctx, G) {
        duelScene(ctx, G, cfg, this);
        hud(ctx, G, `${this.title} · ${cfg.mentor.nick}`, `Move ${Math.min(this.index + 1, prompts.length)} / ${prompts.length} · ${this.points} pts`);
        if (this.move && this.phase === 'play') moveCard(ctx, G, this.move, this.entered, this.left / this.window, this.status);
        drawMsg(ctx, G, this, 166);
        if (this.phase === 'play') arrows(G, 'combo-', name => this.dir(name));
      }
    };
    return d;
  }
  function moveCard(ctx, G, move, entered, frac, status) {
    G.panel(170, 40, 300, 86, { fill: '#f8f7f2f0' });
    G.text(move.name, 186, 64, { size: 17, weight: 800 });
    G.text('★'.repeat(move.stars), 454, 64, { size: 14, color: C.gold, align: 'right', weight: 700 });
    move.combo.forEach((name, i) => {
      const x = 186 + i * 46;
      ctx.fillStyle = i < entered ? C.accent : status === 'fail' && i === entered ? C.bad : '#e6e7dc';
      ctx.beginPath(); ctx.roundRect(x, 74, 40, 30, 6); ctx.fill();
      G.text(ARROW[name], x + 20, 96, { size: 18, weight: 800, align: 'center', color: i < entered ? C.chalk : C.ink });
    });
    ctx.fillStyle = '#e6e7dc'; ctx.fillRect(186, 112, 268, 6);
    ctx.fillStyle = frac < .3 ? C.bad : C.accent; ctx.fillRect(186, 112, 268 * clamp(frac, 0, 1), 6);
  }
  function takeon(cfg) {
    const s = cfg.s;
    const runChance = clamp(.3 + .5 * (s.acceleration + s.agility) / 2 - .25 * cfg.d, .12, .85);
    const d = {
      title: 'Take on your marker',
      how: ['Pick one of your equipped skill moves, then enter its arrows in time.', `Or knock it past and run: about ${Math.round(runChance * 100)}% with your pace.`, 'Fancier moves set up a better shot.'],
      controls: 'Tap a move or 1–5 · then arrows',
      phase: 'intro', status: 'choose', move: null, entered: 0, left: 0, anim: 0,
      begin() { this.phase = 'play'; },
      choose(move) {
        if (this.status !== 'choose' || this.phase !== 'play') return;
        if (!move) {
          const ok = Math.random() < runChance;
          this.status = ok ? 'success' : 'fail'; this.anim = 0; this.move = null;
          say(this, ok ? 'Knocked past them!' : 'Shoulder barge — lost it', ok ? C.gold : C.chalk, 1);
          OGAudio.play(ok ? 'hit' : 'failure');
          return;
        }
        this.move = move; this.entered = 0; this.window = comboWindow(cfg, move); this.left = this.window; this.status = 'input';
      },
      wantsUI() { return this.phase === 'play' && this.status === 'choose'; },
      key(n) { if (this.status === 'choose') { if (n <= cfg.moves.length) this.choose(cfg.moves[n - 1]); else if (n === cfg.moves.length + 1) this.choose(null); } },
      dir(name) {
        if (this.status !== 'input') return;
        if (this.move.combo[this.entered] === name) {
          this.entered++; OGAudio.play('move');
          if (this.entered === this.move.combo.length) { this.status = 'success'; this.anim = 0; say(this, this.move.name + '!', C.gold, 1); OGAudio.play('hit'); }
        } else { this.status = 'fail'; this.anim = 0; say(this, 'Wrong input — dispossessed', C.chalk, 1); OGAudio.play('failure'); }
      },
      act() {},
      update(dt) {
        cfg.clock = (cfg.clock || 0) + dt;
        if (tick(this, dt)) return;
        if (this.status === 'input') { this.left -= dt; this.approach = 1 - this.left / this.window; if (this.left <= 0) { this.status = 'fail'; this.anim = 0; say(this, 'Too slow — dispossessed', C.chalk, 1); OGAudio.play('failure'); } }
        else if (this.status !== 'choose') {
          this.anim += dt;
          if (this.anim > 1.1) {
            const stars = this.move ? this.move.stars : 0;
            end(this, { success: this.status === 'success', bonus: { keeper: .06 * stars, aim: .05 * stars }, move: this.move?.name, summary: this.status === 'success' ? 'Beat your marker' : 'Lost the ball' }, 0);
          }
        }
      },
      draw(ctx, G) {
        duelScene(ctx, G, cfg, this);
        hud(ctx, G, this.title, '');
        if (this.phase !== 'play') return;
        if (this.status === 'choose') {
          G.panel(110, 40, 420, 30 + Math.ceil((cfg.moves.length + 1) / 3) * 46, { fill: '#f8f7f2f0' });
          G.text('Choose your move', 126, 62, { size: 14, weight: 800 });
          const options = [...cfg.moves, null];
          options.forEach((move, i) => {
            const col = i % 3, row = Math.floor(i / 3);
            G.button('takeon-' + i, 122 + col * 134, 72 + row * 46, 128, 40, move ? `${i + 1}. ${move.name}` : `${i + 1}. Knock & run`, { sub: move ? '★'.repeat(move.stars) : Math.round(runChance * 100) + '%', onPress: () => this.choose(move) });
          });
        } else if (this.move) moveCard(ctx, G, this.move, this.entered, this.status === 'input' ? this.left / this.window : 0, this.status);
        drawMsg(ctx, G, this, 166);
        if (this.status === 'input') arrows(G, 'takeon-', name => this.dir(name));
      }
    };
    return d;
  }

  // ---------- Slalom dribble ----------
  function slalom(cfg) {
    const s = cfg.s, fx = cfg.fx;
    const fast = cfg.variant === 'fast';
    const gates = 18, spacing = 120 - 25 * cfg.d;
    const speed = (130 + 80 * cfg.d) * (fast ? 1.25 : 1);
    const gap = (92 - 40 * cfg.d) + 26 * s.ballControl - (fast ? 8 : 0);
    const steer = 170 + 150 * s.agility;
    const lag = 5 + 7 * s.ballControl + 10 * (fx.controlTight || 0);
    const wobble = (1 - s.ballControl) * 13 * (1 - (fx.controlTight || 0));
    const left = 150, right = 490, py = 290;
    const centers = [];
    let c = 320;
    const shift = (170 + 150 * (.3 + .4 * cfg.d)) * spacing / speed * .9;
    for (let i = 0; i < gates; i++) { c = clamp(c + rand(-1, 1) * shift, left + gap / 2 + 14, right - gap / 2 - 14); centers.push(c); }
    const d = {
      title: fast ? 'Quick-feet slalom' : 'Silk slalom',
      how: ['Steer the ball between each pair of cones.', 'Knock a cone and the gate does not count.', 'Better Ball Control keeps the ball closer to your feet.'],
      controls: 'Hold ← / → · drag or hold the arrows',
      phase: 'intro', w: 0, x: 320, vx: 0, bx: 320, t: 0, next: 0, clean: 0, hit: false, slow: 0, target: null, results: [], centers,
      begin() { this.phase = 'play'; },
      dir() {}, act() {},
      pointer(kind, x) { if (kind === 'down' || kind === 'move') this.target = x; if (kind === 'up') this.target = null; },
      update(dt, input) {
        this.t += dt;
        if (tick(this, dt)) return;
        const want = input.held.left && !input.held.right ? -1 : input.held.right && !input.held.left ? 1 : this.target != null ? clamp((this.target - this.x) / 30, -1, 1) : 0;
        const tv = want * steer;
        this.vx += clamp(tv - this.vx, -1600 * dt, 1600 * dt);
        this.x = clamp(this.x + this.vx * dt, left + 8, right - 8);
        this.bx += (this.x - this.bx) * Math.min(1, lag * dt);
        const ballX = this.bx + Math.sin(this.t * 7) * wobble;
        this.slow = Math.max(0, this.slow - dt);
        this.w += speed * (this.slow > 0 ? .5 : 1) * dt;
        // Cone contact near the gate line.
        if (this.next < gates) {
          const gy = py - 26 - ((this.next + 1) * spacing - this.w);
          const cx = centers[this.next];
          if (Math.abs(gy - (py - 26)) < 10) {
            for (const cone of [cx - gap / 2, cx + gap / 2]) {
              if (!this.hit && (Math.abs(ballX - cone) < 9 || Math.abs(this.x - cone) < 8)) {
                this.hit = true; this.slow = .6; this.bx += ballX < cone ? -14 : 14; say(this, 'Clipped a cone', C.chalk, .6); OGAudio.play('failure');
              }
            }
          }
          if ((this.next + 1) * spacing <= this.w) {
            const ok = !this.hit && ballX > cx - gap / 2 + 4 && ballX < cx + gap / 2 - 4;
            if (ok) { this.clean++; OGAudio.play('move'); } else if (!this.hit) { say(this, 'Missed the gate', C.chalk, .6); }
            this.results.push(ok);
            this.next++; this.hit = false;
            if (this.next >= gates) {
              const f = this.clean / gates;
              end(this, { medal: medalFor(f, [.5, .7, .88]), score: f, summary: `${this.clean} of ${gates} gates clean`, detail: 'Bronze 9 · Silver 13 · Gold 16 gates' }, .8);
            }
          }
        }
        this.ballX = ballX;
      },
      draw(ctx, G) {
        A.hturf(ctx, 0, 0, W, H, 30, this.w);
        ctx.fillStyle = '#3d6637'; ctx.fillRect(0, 0, left - 12, H); ctx.fillRect(right + 12, 0, W - right - 12, H);
        ctx.fillStyle = C.chalk; ctx.fillRect(left - 12, 0, 2, H); ctx.fillRect(right + 10, 0, 2, H);
        for (let i = this.next; i < gates; i++) {
          const gy = py - 26 - ((i + 1) * spacing - this.w);
          if (gy < -20) break;
          for (const cone of [centers[i] - gap / 2, centers[i] + gap / 2]) {
            ctx.fillStyle = '#e07b39'; ctx.beginPath(); ctx.moveTo(cone, gy - 10); ctx.lineTo(cone + 7, gy + 5); ctx.lineTo(cone - 7, gy + 5); ctx.fill();
            ctx.fillStyle = '#f4f2e8'; ctx.fillRect(cone - 4, gy - 3, 8, 2);
          }
        }
        A.ball(ctx, this.ballX ?? this.bx, py - 26, 6);
        A.dot(ctx, this.x, py, cfg.kit, cfg.look, 1.7);
        hud(ctx, G, `${this.title} · ${cfg.mentor.nick}`, `Gate ${Math.min(this.next + 1, gates)} / ${gates} · ${this.clean} clean`);
        drawMsg(ctx, G, this, 90);
        if (this.phase === 'play') {
          pad(G, 'steer-left', 16, 286, 110, 64, '◀', null, 'left');
          pad(G, 'steer-right', W - 126, 286, 110, 64, '▶', null, 'right');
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
        this.defs.forEach(df => { const p = this.defPos(df, this.t); A.dot(ctx, p.x, p.y, opp, null, 1.5); });
        this.mates.forEach((m, i) => {
          const p = this.matePos(m, this.t);
          A.dot(ctx, p.x, p.y, cfg.kit, { skin: 2, hair: 1, hairColor: i % 3 }, 1.5, i === this.sel ? '#f4f2e866' : '');
          if (m.key) G.text('★', p.x, p.y - 12, { size: 14, align: 'center', color: C.gold, weight: 800 });
        });
        // Presser closing in
        const press = 1 - this.left / clock;
        A.dot(ctx, from.x + 40 - press * 26, from.y - 80 + press * 64, opp, null, 1.5);
        A.dot(ctx, from.x, from.y + 6, cfg.kit, cfg.look, 1.6);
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

  // ---------- Crossing ----------
  function cross(cfg) {
    const s = cfg.s, fx = cfg.fx, moment = cfg.mode === 'moment';
    const rounds = moment ? 1 : 6;
    const side = cfg.side === 'right' ? 1 : -1;
    const from = { x: 320 + side * 260, y: 262 };
    const speed = Math.max(.25, (1 + .6 * cfg.d) * (1 - .35 * s.crossing - (fx.crossSlow || 0)));
    const reach = 20 + 12 * s.crossing;
    const d = {
      title: moment ? 'Cross from the wing' : 'Crossing clinic',
      how: ['A marker sweeps across the box. Stop it on a free runner.', 'The runner must reach the ball before a defender.', 'Better Crossing slows the marker and widens the target.'],
      controls: 'Space / tap to cross',
      phase: 'intro', round: 0, wins: 0, t: 0, u: 0, ball: null, after: 0, runners: [], defs: [],
      begin() { this.phase = 'play'; this.setup(); },
      setup() {
        const spots = [[280, 104], [360, 118], [320, 150]];
        const n = moment ? 2 : 2 + (Math.random() < .5 ? 1 : 0);
        this.runners = spots.slice(0, n).sort(() => Math.random() - .5).map(([x, y]) => ({ x: x + rand(-30, 30), y: 250, tx: x + rand(-14, 14), ty: y + rand(-8, 8), v: rand(70, 100) }));
        this.defs = this.runners.map(r => ({ x: r.x + rand(-20, 20), y: 172, lag: rand(.5, .9) * (1 - .2 * cfg.d) + .2 * cfg.d, off: rand(-1, 1) * (26 - 14 * cfg.d) }));
        this.u = rand(0, 2); this.ball = null; this.after = 0; this.lockT = 0;
      },
      marker() { const k = tri(this.u); return { x: 220 + 200 * (side < 0 ? k : 1 - k), y: 120 + 26 * Math.sin(this.u * 2.4) }; },
      act() {
        if (this.phase !== 'play' || this.ball || this.after > 0 || this.ending != null) return;
        const m = this.marker(), err = (1 - s.crossing) * 18;
        this.ball = { sx: from.x, sy: from.y, tx: m.x + rand(-err, err), ty: m.y + rand(-err, err), t: 0, time: .75 };
        OGAudio.play('move');
      },
      dir() {},
      pointer(kind) { if (kind === 'down') this.act(); },
      update(dt) {
        if (tick(this, dt)) return;
        this.t += dt;
        if (!this.ball && this.after <= 0) this.u += dt * speed;
        for (const r of this.runners) { const dx = r.tx - r.x, dy = r.ty - r.y, len = Math.hypot(dx, dy); if (len > 1) { r.x += dx / len * Math.min(len, r.v * dt); r.y += dy / len * Math.min(len, r.v * dt); } else { r.x = r.tx + Math.sin(this.t * 3 + r.tx) * 6; } }
        this.defs.forEach((df, i) => { const r = this.runners[i]; df.x += (r.x + df.off - df.x) * Math.min(1, df.lag * 3 * dt); df.y += (r.y - 12 - df.y) * Math.min(1, df.lag * 3 * dt); });
        if (this.ball) {
          const b = this.ball; b.t += dt;
          if (b.t >= b.time) {
            const dr = Math.min(...this.runners.map(r => Math.hypot(r.x - b.tx, r.y - b.ty)));
            const dd = Math.min(...this.defs.map(df => Math.hypot(df.x - b.tx, df.y - b.ty)));
            const ok = dr < reach && dr < dd + 4;
            if (ok) this.wins++;
            this.last = ok;
            say(this, ok ? (moment ? 'Great ball in!' : 'Header — GOAL!') : dd < dr ? 'Cleared' : 'Nobody there', ok ? C.gold : C.chalk, .9);
            OGAudio.play(ok ? 'success' : 'failure');
            this.ball = null; this.after = 1.1;
          }
        } else if (this.after > 0) {
          this.after -= dt;
          if (this.after <= 0) {
            this.round++;
            if (this.round >= rounds) {
              if (moment) end(this, { success: this.last, summary: this.last ? 'Teammate on the end of it' : 'Cross cleared' }, 0);
              else end(this, { medal: medalFor(this.wins, [2, 3, 5]), score: this.wins / rounds, summary: `${this.wins} of ${rounds} crosses converted`, detail: 'Bronze 2 · Silver 3 · Gold 5' }, .2);
            } else this.setup();
          }
        }
      },
      draw(ctx, G) {
        A.hturf(ctx, 0, 0, W, H, 30);
        ctx.strokeStyle = C.chalk; ctx.lineWidth = 2;
        ctx.strokeRect(150, 52, 340, 140); ctx.strokeRect(250, 52, 140, 46); ctx.fillStyle = C.chalk; ctx.fillRect(0, 52, W, 2);
        ctx.fillStyle = '#e9efe4'; ctx.fillRect(290, 38, 60, 14); ctx.fillStyle = '#fff'; ctx.fillRect(286, 36, 4, 16); ctx.fillRect(350, 36, 4, 16);
        ctx.fillRect(318, 150, 4, 4);
        const opp = cfg.oppKit || ['#3f6377', '#f4f2e8'];
        A.keeper(ctx, 320, 68, 1, 0);
        this.defs.forEach(df => A.dot(ctx, df.x, df.y, opp, null, 1.5));
        this.runners.forEach((r, i) => A.dot(ctx, r.x, r.y, cfg.kit, { skin: (i * 2) % 6, hair: 1, hairColor: i }, 1.5));
        if (this.phase === 'play' && !this.ball && this.after <= 0) {
          const m = this.marker();
          ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(m.x, m.y, reach * .7, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#d9a44140'; ctx.fill();
        }
        A.dot(ctx, from.x, from.y + 8, cfg.kit, cfg.look, 1.6);
        if (this.ball) {
          const b = this.ball, u = b.t / b.time;
          A.ball(ctx, b.sx + (b.tx - b.sx) * u, b.sy + (b.ty - b.sy) * u - Math.sin(u * Math.PI) * 60, 5 + Math.sin(u * Math.PI) * 3);
        } else A.ball(ctx, from.x - side * 10, from.y, 5);
        hud(ctx, G, moment ? this.title : `${this.title} · ${cfg.mentor.nick}`, moment ? '' : `Cross ${Math.min(this.round + 1, rounds)} / ${rounds} · ${this.wins} converted`);
        drawMsg(ctx, G, this, 214);
        if (this.phase === 'play') pad(G, 'cross', W / 2 - 75, 296, 150, 54, 'Cross!', () => this.act());
      }
    };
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
        A.turf(ctx, 0, 0, W, H, 36);
        ctx.fillStyle = C.chalk; ctx.fillRect(0, 260, W, 2);
        ctx.fillStyle = '#ffffff22'; ctx.fillRect(me + 30, 200, 82, 70);
        G.text('tackle zone', me + 71, 196, { size: 10, align: 'center', color: '#f4f2e8aa' });
        const frame = Math.floor(this.t * 9) % 4;
        A.runner(ctx, me, 268, 3, cfg.look, cfg.kit, cfg.acc, this.state === 'run' ? 1 : 0, 1, cfg.nation);
        A.runner(ctx, this.ax, 268, 3, cfg.oppLook || { skin: 3, hair: 2, hairColor: 0, boots: 2 }, cfg.oppKit || ['#3f6377', '#f4f2e8'], {}, frame, -1);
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
        A.turf(ctx, 0, 0, W, H, 36);
        ctx.fillStyle = C.chalk; ctx.fillRect(0, 270, W, 2);
        const shift = clamp(this.n, -1, 1) * 30;
        const frame = Math.floor(this.t * 8) % 4;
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
        for (const [x, y] of [[500, 90], [510, 130], [590, 85], [575, 125]]) { ctx.fillStyle = '#f4f2e860'; ctx.fillText('x', x, y); }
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
  return { create, medalFor };
})();
