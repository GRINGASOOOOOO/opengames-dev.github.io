/* Football Striker skill moves: every trick is a short clip of a jointed player and a real ball.
   A clip is written as keys for the body (where the hips are, which way they face, how low they sit
   and how far they lean), keys for each foot (planted on the grass, swinging, or riding on the ball)
   and touches on the ball (which foot, which part of the foot, and the ball's new velocity).
   The ball is then simulated with the match's gravity, bounce and grass friction between touches,
   and every foot that touches it is put exactly where the ball is at that moment. Knees come from
   two-bone IK, the hips drop when the feet spread, planted feet stay put and the arms swing against
   the legs for balance. Clips are built once, sampled at 30 frames a second, and drawn from any of
   16 directions, mirrored for the other side. Positions are in pixels: x forward, y to the player's
   right, z up; the screen shows a point at (x, y − z). */
const StrikerSkills = (() => {
  const FPS = 30, SIM = 240, R = 3, THIGH = 5.2, SHIN = 5.1, LEG = THIGH + SHIN, ANK = .9, HIPW = 1.25, SHW = 2.5;
  const UARM = 3.5, FARM = 3.2, FOOT = 1.7, GRAV = 620, DEG = Math.PI / 180, HZ = 10.2, DIRS = 16;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const rz = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2] || 0]; };
  const behind = (yaw, gap = 7, side = 0) => { const a = yaw * DEG; return [-Math.cos(a) * gap - Math.sin(a) * side, -Math.sin(a) * gap + Math.cos(a) * side]; };
  const rot = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a); return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c))); };

  // Monotone cubic interpolation: smooth, never overshoots, and holds still between equal keys
  // (so a planted foot does not slide). lin extends the ends in a straight line.
  function pchip(ts, vs, lin) {
    const n = ts.length;
    if (!n) return () => 0;
    if (n === 1) return () => vs[0];
    const h = [], d = [], m = [];
    for (let i = 0; i < n - 1; i++) { h[i] = Math.max(1e-6, ts[i + 1] - ts[i]); d[i] = (vs[i + 1] - vs[i]) / h[i]; }
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) m[i] = 0;
      else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
    }
    return t => {
      if (t <= ts[0]) return lin ? vs[0] + m[0] * (t - ts[0]) : vs[0];
      if (t >= ts[n - 1]) return lin ? vs[n - 1] + m[n - 1] * (t - ts[n - 1]) : vs[n - 1];
      let i = 0; while (t > ts[i + 1]) i++;
      const s = (t - ts[i]) / h[i], s2 = s * s, s3 = s2 * s;
      return (2 * s3 - 3 * s2 + 1) * vs[i] + (s3 - 2 * s2 + s) * h[i] * m[i] + (-2 * s3 + 3 * s2) * vs[i + 1] + (s3 - s2) * h[i] * m[i + 1];
    };
  }

  // Where the ankle sits against the ball for a touch with one part of the foot, pushing the ball along u
  // (a flat unit vector). sg is +1 for the right foot and −1 for the left. Returns the ankle offset from
  // the ball's centre, the way the foot points (yaw) and how far the toe is raised (pitch).
  function contact(sg, part, u, o = {}) {
    const ang = Math.atan2(u[1], u[0]);
    let f, off, z = ANK + .3, pitch = 0;
    if (part === 'inside') { f = ang + sg * 90 * DEG; off = add(mul(u, -(R + .9)), mul(rz([1, 0, 0], f), -1)); z = ANK + .4; }
    else if (part === 'outside') { f = ang - sg * 90 * DEG; off = add(mul(u, -(R + .9)), mul(rz([1, 0, 0], f), -.9)); }
    else if (part === 'laces') { f = ang; off = mul(u, -(R + FOOT + .4)); z = ANK + .6; pitch = -18; }
    else if (part === 'toe') { f = ang; off = mul(u, -(R + FOOT - .3)); z = ANK - .1; pitch = 6; }
    else if (part === 'heel') { f = ang + Math.PI; off = mul(u, -(R + 1.1)); }
    else if (part === 'sole') { f = o.yaw != null ? o.yaw * DEG : ang; off = mul(rz([1, 0, 0], f), -.7); return { off, zr: true, z: R + ANK - .3, yaw: f, pitch: o.pitch != null ? o.pitch : -8 }; }
    else if (part === 'up') { f = o.yaw != null ? o.yaw * DEG : ang; off = mul(rz([1, 0, 0], f), -1.1); return { off, zr: true, z: -(R + ANK + .1), yaw: f, pitch: o.pitch != null ? o.pitch : 4 }; }
    else if (part === 'calf') { f = o.yaw != null ? o.yaw * DEG : ang; off = mul(rz([1, 0, 0], f), R + .3); return { off, zr: true, z: -1.4, yaw: f, pitch: o.pitch != null ? o.pitch : -35 }; }
    else { f = ang; off = mul(u, -(R + 1)); }
    if (o.yaw != null && part !== 'sole') f = o.yaw * DEG;
    return { off: [off[0], off[1], 0], z: o.z != null ? o.z : z, yaw: f, pitch: o.pitch != null ? o.pitch : pitch };
  }

  // ---------- Building a clip ----------
  function build(id, def) {
    const rk = [{ t: 0, x: 0, y: 0, yaw: 0, hz: HZ, lean: 10, roll: 0, twist: 0, bal: .25 }], fk = { L: [], R: [] }, ev = [], sells = [];
    const st = { dur: def.dur, ball: [8, 1.2], bv: [52, 0, 0], rel: null, key: null, side: def.side || 1, shot: !!def.shot };
    const k = {
      // Body keys: x, y absolute, or b: [dx, dy] from the ball; yaw, roll, lean and twist in degrees.
      B(t, o) { const at = rk.find(q => Math.abs(q.t - t) < 1e-6); if (at) Object.assign(at, o); else rk.push({ t, ...o }); return k; },
      // Foot keys: o: [dx, dy, z] from the ball, b: [forward, across, z] from the body, w: [x, y, z], or hold.
      F(f, t, o) { fk[f].push({ t, pri: 2, ...o }); return k; },
      // A plant on the grass beside the ball.
      P(f, t, dx, dy, o = {}) { fk[f].push({ t, pri: 2, o: [dx, dy, ANK], ...o }); return k; },
      T(t, f, part, v, o = {}) { ev.push({ kind: 'touch', t, f, part, v, o }); return k; },
      // The sole (or another part) rides on the ball while it rolls along path: [[t, dx, dy, dz]] from where it was at t0.
      S(t0, t1, f, path, o = {}) { ev.push({ kind: 'stick', t: t0, t1, f, path, o }); return k; },
      // Running steps: up to a plant of foot f at time tp, or from time t0 with foot f first.
      run(tp, f, T = .15) { const other = f === 'L' ? 'R' : 'L'; for (let i = 1; tp - i * T > -.7; i++) gaits.push({ f: i % 2 ? other : f, t: tp - i * T, T }); return k; },
      out(t0, f, T = .14) { const other = f === 'L' ? 'R' : 'L'; for (let i = 0; t0 + i * T < st.dur + .35; i++) gaits.push({ f: i % 2 ? other : f, t: t0 + i * T, T }); return k; },
      sell(t, dir) { sells.push({ t, dir }); return k; },
      rel(t) { st.rel = t; return k; },
      key(t) { st.key = t; return k; },
      ball(p, v) { st.ball = p; st.bv = v; return k; },
      // Still running in: hips behind the ball, upright, facing ahead.
      A(t, dx, dy) { return k.B(t, { b: [dx, dy], yaw: 0, roll: 0, lean: 10, hz: HZ, twist: 0, bal: .25 }); },
      // Away: hips gap behind the ball along the way out, running.
      X(t, yaw, gap, o = {}) { return k.B(t, { b: behind(yaw, gap), yaw, roll: 0, twist: 0, lean: 15, hz: 10, bal: .3, ...o }); }
    };
    const gaits = [];
    def.make(k);
    const dur = st.dur;
    ev.sort((a, b) => a.t - b.t);
    if (st.key == null) { const ts = ev.filter(e => e.part !== 'head'); st.key = ts.length ? ts[ts.length - 1].t : dur / 2; }

    // 1. The ball: simulated between touches, guided along a path under a foot, gravity and bounces as in the match.
    const N = Math.ceil((dur + .6) * SIM);
    const BX = new Float32Array(N + 1), BY = new Float32Array(N + 1), BZ = new Float32Array(N + 1), BV = [];
    const patches = [];
    let p = [st.ball[0], st.ball[1], R], v = st.bv.slice(), w = [0, 0, 0];
    let pc = [[0, 0, 1], norm([.8, -.3, -.5]), norm([-.75, .2, -.6])];
    let stick = null, ei = 0, relV = null, keyV = null;
    const touches = [];
    for (let i = 0; i <= N; i++) {
      const t = i / SIM;
      while (ei < ev.length && Math.round(ev[ei].t * SIM) <= i) {
        const e = ev[ei++];
        if (e.kind === 'touch') {
          touches.push({ t: e.t, f: e.f, part: e.part, p: p.slice(), v: e.v.slice(), dv: sub(e.v, v), o: e.o });
          v = e.v.slice();
          if (Math.abs(e.t - st.key) < 1e-6) keyV = v.slice();
          const hv = Math.hypot(v[0], v[1]);
          w = hv > 1 ? mul(norm([-v[1], v[0], 0]), (v[2] > 40 ? -.6 : 1) * hv / R) : [0, 0, 0];
        } else {
          const P0 = p.slice(), ts = [e.t, ...e.path.map(q => q[0])];
          const ch = [0, 1, 2].map(c => pchip(ts, [0, ...e.path.map(q => q[c + 1] || 0)]));
          stick = { e, P0, at: tt => [P0[0] + ch[0](tt), P0[1] + ch[1](tt), P0[2] + ch[2](tt)] };
          touches.push({ t: e.t, f: e.f, part: e.o.part || 'sole', p: p.slice(), v: [0, 0, 0], o: e.o, stick: true, t1: e.t1 });
        }
      }
      if (stick && t >= stick.e.t1 - 1e-9) {
        const a = stick.at(stick.e.t1), b = stick.at(stick.e.t1 - .02);
        v = stick.e.o.v ? stick.e.o.v.slice() : mul(sub(a, b), 50);
        const hv = Math.hypot(v[0], v[1]); w = hv > 1 ? mul(norm([-v[1], v[0], 0]), hv / R) : [0, 0, 0];
        stick = null;
      }
      if (st.rel != null && relV == null && t >= st.rel - 1e-9) relV = v.slice();
      BX[i] = p[0]; BY[i] = p[1]; BZ[i] = p[2]; BV[i] = v;
      if (i % (SIM / FPS) === 0) patches.push(pc.map(q => q.slice()));
      const dt = 1 / SIM;
      if (stick) {
        const np = stick.at(t + dt); v = mul(sub(np, p), SIM); p = np;
        const hv = Math.hypot(v[0], v[1]); w = hv > 1 ? mul(norm([-v[1], v[0], 0]), hv / R) : [0, 0, 0];
      } else {
        p = add(p, mul(v, dt));
        if (p[2] > R + .01 || v[2] > 0) { v[2] -= GRAV * dt; const f = Math.exp(-.4 * dt); v[0] *= f; v[1] *= f; }
        else {
          const hv = Math.hypot(v[0], v[1]);
          if (hv > 0) { const nv = Math.max(0, hv - (20 + .9 * hv) * dt); v[0] *= nv / hv; v[1] *= nv / hv; }
          w = hv > 1 ? mul(norm([-v[1], v[0], 0]), hv / R) : [0, 0, 0];
        }
        if (p[2] < R) { p[2] = R; v[2] = Math.abs(v[2]) > 60 ? -v[2] * .45 : 0; }
      }
      const wl = len(w);
      if (wl > 1e-3) { const ax = mul(w, 1 / wl); pc = pc.map(q => rot(q, ax, wl / SIM)); }
    }
    const ballAt = t => { const i = clamp(Math.round(t * SIM), 0, N); return [BX[i], BY[i], BZ[i]]; };

    // 2. The body: monotone curves through its keys (ball-relative keys become absolute first).
    rk.sort((a, b) => a.t - b.t);
    for (const q of rk) {
      if (q.b) { const bp = ballAt(q.t); q.x = bp[0] + q.b[0]; q.y = bp[1] + q.b[1]; }
      if (q.bt) { const bp = ballAt(q.bt[0]); q.x = bp[0] + q.bt[1]; q.y = bp[1] + q.bt[2]; }
    }
    const chan = (name, lin) => { const ks = rk.filter(q => q[name] != null); return pchip(ks.map(q => q.t), ks.map(q => q[name]), lin); };
    const C = { x: chan('x', true), y: chan('y', true), yaw: chan('yaw'), hz: chan('hz'), lean: chan('lean'), roll: chan('roll'), twist: chan('twist'), bal: chan('bal') };
    const root = t => [C.x(t), C.y(t), 0];
    const yawAt = t => C.yaw(t) * DEG;

    // 3. The feet: authored keys, running steps, touches (with a wind-up and a follow-through) and rides on the ball.
    for (const g of gaits) {
      const sg = g.f === 'R' ? 1 : -1, tm = g.t + .4 * g.T, ya = yawAt(tm);
      const at = add(root(tm), rz([0, sg * 1.3, 0], ya));
      fk[g.f].push({ t: g.t, pri: 0, w: [at[0], at[1], ANK], yaw: ya / DEG + sg * 6, pitch: 8 });
      fk[g.f].push({ t: g.t + .72 * g.T, pri: 0, w: [at[0], at[1], ANK], yaw: ya / DEG + sg * 6, pitch: -22 });
    }
    for (const tc of touches) {
      const sg = tc.f === 'R' ? 1 : -1, o = tc.o || {};
      if (tc.f !== 'L' && tc.f !== 'R') continue;
      if (tc.stick) {
        const e = ev.find(q => q.kind === 'stick' && q.t === tc.t), part = o.part || 'sole';
        const times = [e.t, ...e.path.map(q => q[0])], rides = [];
        for (let i = 0, n = times.length; i < n - 1; i++) times.push((times[i] + times[i + 1]) / 2);
        times.sort((a, b) => a - b);
        for (const t of times) {
          const u0 = sub(ballAt(t + .012), ballAt(t - .012)), moving = Math.hypot(u0[0], u0[1]) > .03;
          const u = moving ? norm([u0[0], u0[1], 0]) : rides.length ? rides[rides.length - 1].u : rz([1, 0, 0], yawAt(t));
          const c = contact(sg, part, u, { yaw: o.yaw != null ? o.yaw : part === 'sole' ? yawAt(t) / DEG + sg * (o.toe || 0) : undefined, pitch: o.pitch });
          rides.push({ t, pri: 3, o: [c.off[0], c.off[1], c.zr ? c.z : c.z - R], zr: true, yaw: c.yaw / DEG, pitch: c.pitch, u });
        }
        fk[tc.f].push(...rides);
        const lift = o.lift != null ? o.lift : 1.8, first = rides[0], end = rides[rides.length - 1];
        if (o.pre !== false) fk[tc.f].push({ t: e.t - (o.preT || .06), pri: 1, o: [first.o[0] - 1.6 * first.u[0], first.o[1] - 1.6 * first.u[1], first.o[2] + lift], zr: first.zr, yaw: first.yaw, pitch: first.pitch });
        if (o.post !== false) fk[tc.f].push({ t: e.t1 + .06, pri: 1, from: { t: e.t1, o: end.o, zr: end.zr }, up: lift, yaw: end.yaw, pitch: 0 });
        continue;
      }
      // The foot pushes along the change in the ball's velocity (a ball rolling across is redirected, not just hit).
      const dh = Math.hypot(tc.dv[0], tc.dv[1]), hv = Math.hypot(tc.v[0], tc.v[1]);
      const u = dh > 8 ? [tc.dv[0] / dh, tc.dv[1] / dh, 0] : hv > 1 ? [tc.v[0] / hv, tc.v[1] / hv, 0] : rz([1, 0, 0], yawAt(tc.t));
      const c = contact(sg, tc.part, u, o);
      fk[tc.f].push({ t: tc.t, pri: 3, o: [c.off[0], c.off[1], c.zr ? c.z : c.z - R], zr: true, yaw: c.yaw / DEG, pitch: c.pitch, touch: true });
      const wind = o.wind != null ? o.wind : 2.6, back = o.back || u;
      const cz = c.zr ? tc.p[2] + c.z : tc.p[2] - R + c.z;
      if (o.pre !== false) fk[tc.f].push({ t: tc.t - (o.preT || .06), pri: 1, o: [c.off[0] - back[0] * wind, c.off[1] - back[1] * wind, cz + (o.preZ != null ? o.preZ : .9)], yaw: c.yaw / DEG, pitch: c.pitch, fix: tc.t });
      if (o.post !== false) fk[tc.f].push({ t: tc.t + (o.postT || .05), pri: 1, w: add(add(tc.p, [c.off[0], c.off[1], 0]), [u[0] * (o.follow || 2.4), u[1] * (o.follow || 2.4), 0]), wz: cz + (o.postZ != null ? o.postZ : .8), yaw: c.yaw / DEG, pitch: c.pitch });
    }
    const feet = {};
    let slide = 0;
    for (const f of ['L', 'R']) {
      const sg = f === 'R' ? 1 : -1;
      let ks = fk[f].slice().sort((a, b) => a.t - b.t || b.pri - a.pri);
      // Close keys: the stronger one wins (a touch over a wind-up over a running step).
      const kept = [];
      for (const q of ks) {
        const near = kept.find(r => Math.abs(r.t - q.t) < (q.pri === 0 || r.pri === 0 ? .03 : .02));
        if (!near) kept.push(q);
        else if (q.pri > near.pri) kept[kept.indexOf(near)] = q;
      }
      ks = kept.sort((a, b) => a.t - b.t);
      // Running steps inside an authored stretch are dropped (the author has that foot then).
      const auth = ks.filter(q => q.pri > 0);
      if (auth.length) {
        const a0 = auth[0].t, a1 = auth[auth.length - 1].t;
        ks = ks.filter(q => q.pri > 0 || q.t < a0 - .05 || q.t > a1 + .05);
      }
      const res = [];
      for (const q of ks) {
        let pos, yaw = q.yaw, pitch = q.pitch || 0;
        if (q.hold && res.length) { const pr = res[res.length - 1]; pos = pr.p.slice(); if (yaw == null) yaw = pr.yaw; if (q.pitch == null) pitch = pr.pitch; }
        else if (q.oz) { const bp = ballAt(q.t); pos = add(bp, q.oz); }
        else if (q.o) { const bp = ballAt(q.fix != null ? q.fix : q.t); pos = [bp[0] + q.o[0], bp[1] + q.o[1], (q.zr ? bp[2] : 0) + q.o[2]]; }
        else if (q.from) { const bp = ballAt(q.from.t); pos = [bp[0] + q.from.o[0], bp[1] + q.from.o[1], (q.from.zr ? bp[2] : 0) + q.from.o[2] + q.up]; }
        else if (q.b) { const r0 = root(q.t), y0 = yawAt(q.t); pos = add(r0, rz([q.b[0], q.b[1], 0], y0)); pos[2] = q.b[2]; }
        else if (q.w) { pos = q.w.slice(); if (q.wz != null) pos[2] = q.wz; }
        else continue;
        if (yaw == null) yaw = yawAt(q.t) / DEG + sg * 7;
        res.push({ t: q.t, p: pos, yaw, pitch, pri: q.pri });
      }
      // Keep yaw continuous, and lift the foot in an arc when it moves along the grass from one plant to the next.
      for (let i = 1; i < res.length; i++) { while (res[i].yaw - res[i - 1].yaw > 180) res[i].yaw -= 360; while (res[i].yaw - res[i - 1].yaw < -180) res[i].yaw += 360; }
      const arcs = [];
      for (let i = 1; i < res.length; i++) {
        const a = res[i - 1], b = res[i], d = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]);
        if (a.p[2] < 1.6 && b.p[2] < 1.6 && d > 2.2 && b.t - a.t > .05) {
          const mid = lerp(a.p, b.p, .5); mid[2] = Math.max(a.p[2], b.p[2]) + Math.min(3.4, .3 * d + .7);
          arcs.push({ t: (a.t + b.t) / 2, p: mid, yaw: (a.yaw + b.yaw) / 2, pitch: 4, pri: -1 });
        }
      }
      const all = [...res, ...arcs].sort((a, b) => a.t - b.t);
      const ts = all.map(q => q.t);
      feet[f] = { keys: all, x: pchip(ts, all.map(q => q.p[0])), y: pchip(ts, all.map(q => q.p[1])), z: pchip(ts, all.map(q => q.p[2])), yaw: pchip(ts, all.map(q => q.yaw)), pitch: pchip(ts, all.map(q => q.pitch)) };
    }

    // 4. Frames: hips, knees by IK, feet, torso, arms and head, plus the ball and its spin.
    const frames = [], nf = Math.round(dur * FPS);
    let over = 0;
    // Away from its touches a foot goes round the ball, never through it.
    const win = { L: [], R: [] };
    for (const tc of touches) {
      const span = tc.stick ? [tc.t - .05, tc.t1 + .05] : [tc.t - .07, tc.t + .06 + ((tc.o && tc.o.grip) || 0)];
      for (const f of tc.f === 'X' ? ['L', 'R'] : [tc.f]) if (win[f]) win[f].push(span);
    }
    const gate = (f, t) => { let g = 1; for (const [a, b] of win[f]) g = Math.min(g, (t < a ? a - t : t > b ? t - b : 0) / .06); return clamp(g, 0, 1); };
    const footAt = (f, t) => {
      const F = feet[f], yaw = F.yaw(t) * DEG, pitch = F.pitch(t) * DEG, g = gate(f, t);
      let a = [F.x(t), F.y(t), Math.max(ANK - .15, F.z(t))];
      if (g > 0) {
        const bp = ballAt(t), fd = [Math.cos(yaw) * Math.cos(pitch), Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch)];
        const ab = add(mul(fd, FOOT), [0, 0, -.45]), q = clamp(dot(sub(bp, a), ab) / dot(ab, ab), 0, 1);
        const dv = sub(add(a, mul(ab, q)), bp), d = len(dv), need = R + .6;
        if (d < need) {
          let n = d > 1e-3 ? mul(dv, 1 / d) : [0, 0, 1];
          if (n[2] < 0 && a[2] < 1.6) n = Math.hypot(n[0], n[1]) > .05 ? norm([n[0], n[1], 0]) : [0, 0, 1];
          a = add(a, mul(n, (need - d) * g));
          a[2] = Math.max(ANK - .15, a[2]);
        }
      }
      return { a, yaw, pitch };
    };
    for (let i = 0; i <= nf + (st.rel != null ? Math.round(.5 * FPS) : 0); i++) {
      const t = i / FPS, ya = yawAt(t), fw = rz([1, 0, 0], ya), rt = rz([0, 1, 0], ya), up = [0, 0, 1];
      const FL = footAt('L', t), FR = footAt('R', t);
      let hz = C.hz(t);
      const pel0 = root(t);
      // The hips come down when a foot on the grass would otherwise be out of reach.
      for (const [Ft, sg] of [[FL, -1], [FR, 1]]) {
        if (Ft.a[2] > 2.2) continue;
        const hp = add(pel0, mul(rt, sg * HIPW)), dh = Math.hypot(Ft.a[0] - hp[0], Ft.a[1] - hp[1]), reach = LEG * .985;
        if (dh < reach) hz = Math.min(hz, Ft.a[2] + Math.sqrt(reach * reach - dh * dh));
      }
      hz = Math.max(hz, C.hz(t) - 3.2);
      const pel = [pel0[0], pel0[1], hz];
      const J = {};
      const lean = C.lean(t) * DEG, roll = C.roll(t) * DEG, tw = C.twist(t) * DEG, bal = C.bal(t);
      for (const [n, Ft, sg] of [['A', FL, -1], ['B', FR, 1]]) {
        const hip = add(pel, mul(rt, sg * HIPW));
        let an = Ft.a, d = sub(an, hip), dl = len(d);
        if (dl > LEG * .999) { if (t <= dur) over = Math.max(over, dl - LEG); an = add(hip, mul(d, LEG * .999 / dl)); d = sub(an, hip); dl = LEG * .999; }
        const u = mul(d, 1 / dl), fd = [Math.cos(Ft.yaw), Math.sin(Ft.yaw), 0];
        let pole = sub(add(fd, [0, 0, .35]), mul(u, dot(add(fd, [0, 0, .35]), u)));
        if (len(pole) < .1) pole = sub(up, mul(u, u[2]));
        pole = norm(pole);
        const along = (THIGH * THIGH - SHIN * SHIN + dl * dl) / (2 * dl), hgt = Math.sqrt(Math.max(0, THIGH * THIGH - along * along));
        const knee = add(add(hip, mul(u, along)), mul(pole, hgt));
        const fdir = [Math.cos(Ft.yaw) * Math.cos(Ft.pitch), Math.sin(Ft.yaw) * Math.cos(Ft.pitch), Math.sin(Ft.pitch)];
        let toe = add(an, add(mul(fdir, FOOT), [0, 0, -.45]));
        if (toe[2] < .25) toe[2] = .25;
        J['hip' + n] = hip; J['knee' + n] = knee; J['ank' + n] = an; J['toe' + n] = toe;
      }
      // Torso: lean forward, roll to the side, shoulders twisted against the hips.
      const spine = norm(add(add(mul(fw, Math.sin(lean)), mul(rt, Math.sin(roll))), [0, 0, Math.cos(lean) * Math.cos(roll)]));
      const shc = add(pel, mul(spine, 6.2)), sy = ya + tw;
      const lat = norm([-Math.sin(sy), Math.cos(sy), -Math.sin(roll) * .6]);
      J.shA = add(shc, mul(lat, -SHW)); J.shB = add(shc, mul(lat, SHW));
      J.neck = add(pel, mul(spine, 7.3));
      J.head = add(J.neck, mul(norm(add(mul(spine, .55), [0, 0, .45])), 3.05));
      J.pelvis = pel;
      // Arms: out for balance, and each swinging against the opposite leg.
      const sfw = rz([1, 0, 0], sy);
      for (const [n, sg, opp] of [['A', -1, J.ankB], ['B', 1, J.ankA]]) {
        const sh = J['sh' + n], fo = dot(sub(opp, pel), fw);
        const swing = clamp(fo / 6, -1, 1) * (1 - .5 * bal), spread = clamp(bal + Math.abs(roll) * .8, 0, 1.2);
        const ud = norm(add(add(mul([0, 0, -1], 1 - .55 * spread), mul(lat, sg * (.22 + .85 * spread))), mul(sfw, .6 * swing)));
        const el = add(sh, mul(ud, UARM));
        const fd = norm(add(add(mul(ud, .45), mul(sfw, .55 + .3 * swing)), add([0, 0, .3 * spread], mul(lat, sg * .25 * spread))));
        J['el' + n] = el; J['ha' + n] = add(el, mul(fd, FARM));
      }
      const fy = ya + tw * 1.3;
      J.face = [Math.cos(fy), Math.sin(fy), 0];
      const bp = ballAt(t);
      J.ball = bp;
      frames.push({ t, J, root: pel0, yaw: ya, ball: bp, patch: patches[Math.min(patches.length - 1, i)] });
    }
    // Planted feet must not slide: measured for the tests.
    for (const f of ['L', 'R']) {
      const ks = feet[f].keys;
      for (let i = 1; i < ks.length; i++) {
        const a = ks[i - 1], b = ks[i];
        if (a.p[2] < 1.2 && b.p[2] < 1.2 && Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) < 1e-6) {
          for (let t = a.t; t <= b.t; t += .01) { const q = footAt(f, t).a; slide = Math.max(slide, Math.hypot(q[0] - a.p[0], q[1] - a.p[1])); }
        }
      }
    }
    const last = frames[nf], prev = frames[Math.max(0, nf - 2)];
    const endV = [(last.root[0] - prev.root[0]) * FPS / 2, (last.root[1] - prev.root[1]) * FPS / 2];
    const velAt = t => { const i = clamp(Math.round(t * SIM), 0, N); return BV[i] || [0, 0, 0]; };
    return {
      id, dur, frames, nf, side: st.side, shot: st.shot, rel: st.rel, relV, key: st.key, keyV,
      sells: sells.sort((a, b) => a.t - b.t), touches, exitYaw: last.yaw, endV, over, slide,
      rootAt: t => root(clamp(t, 0, dur)), yawAt: t => yawAt(clamp(t, 0, dur)), ballAt, velAt
    };
  }

  // ---------- The moves ----------
  // Each is written for its natural side (side +1 goes or turns to the player's right; the match mirrors it).
  // run() gives the running steps up to the first plant and out() the steps away; A, B and X keys move the
  // hips, mostly relative to the ball (b: [dx, dy]); T is a touch, S a roll of the ball under a foot; P plants
  // a foot beside the ball; sell is when a defender who reads the fake bites.
  const DEFS = {
    // ----- Feints -----
    // Body feint: the left foot steps out wide and the body drops over it, then the outside of the right
    // foot takes the ball away to the right.
    bodyfeint: { dur: .62, make: k => {
      k.ball([8.5, 1], [44, 0, 0]);
      k.run(.1, 'R').P('R', .1, -2.6, 3.8).F('R', .3, { hold: 1 });
      k.P('L', .26, .6, -5.4, { yaw: -30 }).F('L', .44, { hold: 1 });
      k.A(.1, -5.2, -.4).B(.26, { b: [-3.4, -2.4], roll: -16, yaw: -12, hz: 9.3, bal: .9, lean: 14 }).sell(.24, [.2, -1]);
      k.T(.38, 'R', 'outside', [56, 44, 0]);
      k.B(.38, { b: [-3.6, -1.6], roll: -4, yaw: 0, hz: 9.4 }).B(.48, { b: behind(32, 5), yaw: 22, roll: 9, hz: 9.7, bal: .5 }).X(.62, 36, 6.2);
      k.out(.46, 'R');
    } },
    // Fake shot: a big backswing as if to shoot, the foot stops over the ball, and its inside cuts it away.
    fakeshot: { dur: .68, side: -1, make: k => {
      k.ball([8.5, 1.4], [40, 0, 0]);
      k.run(.16, 'L').P('L', .16, -.8, -4.2, { yaw: -6 }).F('L', .5, { hold: 1 });
      k.F('R', .26, { b: [-6, 2.2, 6.4], pitch: -55 }).F('R', .34, { o: [-2.6, 3, 3.2], yaw: 12, pitch: -12 });
      k.T(.4, 'R', 'inside', [30, -62, 0], { pre: false });
      k.A(.16, -4.4, -1.2).B(.26, { b: [-4, -1.4], lean: -2, twist: -20, bal: .8 }).B(.34, { b: [-3.6, -1.2], lean: 18, twist: 6, bal: .6, hz: 9.6 }).sell(.32, [.6, .8]);
      k.B(.46, { b: behind(-60, 4.4), yaw: -40, roll: -8, lean: 12, hz: 9.5, twist: 0 }).X(.68, -62, 6.2);
      k.out(.48, 'R');
    } },
    // Stop and go: the sole stops the ball dead and the body checks, then the sole rolls it on and he bursts away.
    stopgo: { dur: .72, make: k => {
      k.ball([8.5, .8], [48, 0, 0]);
      k.run(.12, 'L').P('L', .12, -2.2, -4).F('L', .48, { hold: 1 });
      k.S(.18, .36, 'R', [[.25, 1.8, 0], [.36, 1.9, 0]], { v: [0, 0, 0], post: false });
      k.F('R', .42, { hold: 1 });
      k.S(.44, .52, 'R', [[.52, 4.4, 0]], { v: [96, 2, 0], pre: false });
      k.A(.12, -5.2, -.8).B(.24, { b: [-4.6, -.8], lean: -2, hz: 10.6, bal: .4 }).B(.42, { b: [-4.4, -.8], lean: 0, hz: 10.6 }).sell(.32, [-1, 0]);
      k.B(.52, { b: [-4.6, -.8], lean: 22, hz: 9.4, bal: .5 }).X(.72, 1, 6, { lean: 20 });
      k.out(.58, 'L');
    } },
    // Feint and exit: a jab step to the left, the right foot steps across, and the inside of the left foot
    // sends the ball off to the right.
    feintexit: { dur: .64, make: k => {
      k.ball([8.5, .6], [44, 0, 0]);
      k.run(.1, 'R').P('R', .1, -2.6, 4).F('R', .28, { hold: 1 });
      k.P('L', .22, .2, -5.2, { yaw: -35 }).F('L', .32, { hold: 1 });
      k.P('R', .36, -.4, 4.4, { yaw: 30 }).F('R', .54, { hold: 1 });
      k.T(.44, 'L', 'inside', [60, 42, 0]);
      k.A(.1, -5.2, -.4).B(.22, { b: [-3.8, -2.2], roll: -13, yaw: -16, hz: 9.3, bal: .8 }).sell(.2, [.1, -1]);
      k.B(.36, { b: [-3.6, -.2], roll: 8, yaw: 8, hz: 9.4 }).B(.48, { b: behind(34, 4.6), yaw: 28, roll: 10, hz: 9.6, bal: .6 }).X(.64, 35, 6.2, { lean: 16 });
      k.out(.54, 'L');
    } },
    // Fake pass: the inside of the right foot shapes to pass left and stops short; the sole drags the ball right.
    fakepass: { dur: .66, make: k => {
      k.ball([8.5, 1.4], [32, 0, 0]);
      k.run(.14, 'L').P('L', .14, -1.2, -4.2).F('L', .3, { hold: 1 }).P('L', .4, -1.6, -4.4).F('L', .52, { hold: 1 });
      k.F('R', .24, { b: [-4.2, 3.4, 2.8], yaw: 70 }).F('R', .31, { o: [-3.4, 2.4, .9], yaw: 80 }).F('R', .35, { hold: 1 });
      k.S(.4, .5, 'R', [[.5, 1.6, 5]], { v: [46, 44, 0], lift: 1.2, preT: .04 });
      k.A(.14, -4.8, -1).B(.24, { b: [-4.4, -1.2], twist: 16, bal: .5 }).B(.33, { b: [-4, -1.2], twist: -8, lean: 12, hz: 9.7 }).sell(.31, [.2, -1]);
      k.B(.45, { b: [-3.2, -1.4], yaw: 18, roll: 8, hz: 9.6, bal: .6, twist: 0 }).X(.66, 42, 6);
      k.out(.56, 'R');
    } },
    // Ronaldo chop: the left leg swings back as if to cross, comes round the front of the ball, and the
    // inside chops it back behind the right leg; he turns with it.
    chop: { dur: .7, make: k => {
      k.ball([8.5, -.4], [30, 0, 0]);
      k.run(.18, 'R').P('R', .18, 2.4, 4.4, { yaw: 14 }).F('R', .48, { hold: 1 });
      k.F('L', .27, { b: [-5.6, -2.4, 5.6], pitch: -45 });
      k.T(.36, 'L', 'inside', [-34, 54, 0], { wind: 2.4, preZ: 1.4 });
      k.A(.18, -2.8, -.6).B(.27, { b: [-2.8, -.8], twist: -16, lean: 4, bal: .7 }).B(.36, { b: [-1.4, -.4], twist: 10, lean: 14, hz: 9.5, yaw: 20, roll: 6, bal: .8 }).sell(.32, [1, -.3]);
      k.B(.48, { b: behind(110, 3), yaw: 80, roll: 10, hz: 9.5, twist: 0 }).X(.7, 112, 5.6);
      k.out(.48, 'L');
    } },
    // Hocus pocus: the right sole drags the ball back behind the left leg as he pivots, and the outside of the
    // left foot sends it away the other way.
    hocus: { dur: .76, side: -1, make: k => {
      k.ball([8.5, .8], [40, 0, 0]);
      k.run(.12, 'L').P('L', .12, -2.4, -3.6).F('L', .4, { hold: 1 });
      k.S(.18, .36, 'R', [[.36, -6.4, -4.2]], { v: [-18, -40, 0] });
      k.P('R', .42, .4, 1.2).F('R', .6, { hold: 1 });
      k.T(.46, 'L', 'outside', [-30, -58, 0]);
      k.A(.12, -4.8, -.8).B(.22, { b: [-4, -.8], bal: .5 }).B(.36, { b: [.6, 1.6], yaw: -40, roll: -6, hz: 9.8, bal: .7 }).sell(.3, [1, .4]);
      k.B(.46, { b: [1.8, 3], yaw: -90, roll: -6, hz: 9.5, bal: .8 }).X(.76, -118, 5.6);
      k.out(.56, 'L');
    } },

    // ----- Turns -----
    // Drag back: the right sole pulls the ball back under the body, which turns round on the left foot.
    dragback: { dur: .74, make: k => {
      k.ball([8.5, 1], [44, 0, 0]);
      k.run(.12, 'L').P('L', .12, -2, -4).F('L', .46, { hold: 1 });
      k.S(.2, .36, 'R', [[.36, -7, .6]], { v: [-46, 4, 0] });
      k.A(.12, -4.8, -.8).B(.2, { b: [-4.2, -.9], lean: 0, hz: 10.4, bal: .45 }).B(.36, { b: [.8, -1.4], lean: -6, yaw: 50, bal: .6 })
        .B(.48, { b: [2.6, -.6], yaw: 130, lean: 6, hz: 9.8 }).X(.74, 178, 5.8).sell(.28, [1, 0]);
      k.out(.46, 'R');
    } },
    // Cruyff turn: the left leg shapes to strike, wraps round the front of the ball, and the inside drags it
    // back behind the right leg as he turns.
    cruyff: { dur: .72, make: k => {
      k.ball([8.5, -.6], [34, 0, 0]);
      k.run(.18, 'R').P('R', .18, 1.6, 4.2, { yaw: 8 }).F('R', .5, { hold: 1 });
      k.F('L', .27, { b: [-5.8, -2.2, 5.6], pitch: -45 }).F('L', .32, { o: [.6, -4.8, 2.6] });
      k.T(.4, 'L', 'inside', [-52, 30, 0]);
      k.A(.18, -3.2, -.8).B(.27, { b: [-3.4, -.8], twist: -16, lean: 2, bal: .7 }).B(.38, { b: [-2, -.4], twist: 8, lean: 14, hz: 9.5, bal: .7 }).sell(.34, [1, -.3]);
      k.B(.5, { b: [.4, -1], yaw: 90, roll: 8, hz: 9.6, twist: 0 }).X(.72, 150, 5.6);
      k.out(.5, 'L');
    } },
    // Shield turn: side-on with arms out, the right sole rolls the ball across as he turns his back on the defender.
    shield: { dur: .76, make: k => {
      k.ball([8.5, 1], [44, 0, 0]);
      k.run(.12, 'L').P('L', .12, -2, -4).F('L', .42, { hold: 1 });
      k.S(.18, .44, 'R', [[.32, -.6, 3.2], [.44, -.4, 6.6]], { v: [8, 50, 0] });
      k.A(.12, -4.8, -.8).B(.22, { b: [-4, -1], hz: 10, bal: .6 }).B(.34, { b: [-2.6, -2.6], yaw: 45, roll: -8, hz: 9.4, bal: 1 })
        .B(.44, { b: [-1.4, -4], yaw: 80, roll: -6, hz: 9.4, bal: .9 }).sell(.3, [.4, -.8]);
      k.B(.56, { b: behind(84, 4.6), yaw: 86, roll: 2, hz: 9.8, bal: .4 }).X(.76, 86, 6);
      k.out(.5, 'R');
    } },
    // Heel chop: the left foot steps past the ball and its heel chops it back behind the right leg.
    heelchop: { dur: .7, make: k => {
      k.ball([8.5, -.8], [30, 0, 0]);
      k.run(.18, 'R').P('R', .18, 1.8, 4.2).F('R', .48, { hold: 1 });
      k.F('L', .26, { o: [2.6, -4.4, 2.6] });
      k.T(.34, 'L', 'heel', [-44, 42, 0]);
      k.A(.18, -3, -.6).B(.26, { b: [-2.2, -.8], lean: 10, hz: 9.8, bal: .6 }).B(.34, { b: [-1.2, -.4], yaw: 20, roll: 8, hz: 9.4, bal: .8 }).sell(.3, [1, -.2]);
      k.B(.46, { b: [1.2, -1], yaw: 95, roll: 6, hz: 9.6 }).X(.7, 132, 5.6);
      k.out(.48, 'L');
    } },
    // Roulette: the right sole drags the ball back as he spins round it, then the left sole drags it on
    // as he completes the turn, and he is away.
    roulette: { dur: .86, make: k => {
      k.ball([8.5, .8], [34, 0, 0]);
      k.run(.12, 'L').P('L', .12, -2.2, -3.6).F('L', .34, { hold: 1 });
      k.S(.18, .36, 'R', [[.36, -2.6, 1.8]], { v: [0, 0, 0] });
      k.F('R', .42, { b: [.2, 1.4, .9] }).F('R', .62, { hold: 1 });
      k.S(.46, .62, 'L', [[.62, 4.6, .6]], { v: [58, 14, 0] });
      k.A(.12, -4.6, -.8).B(.2, { b: [-4, -1], bal: .5 }).B(.36, { b: [2.4, -1.6], yaw: 160, hz: 9.8, bal: .9, roll: 4 })
        .B(.46, { b: [2.6, .2], yaw: 230, hz: 9.6, bal: .9 }).B(.62, { b: [-3, .4], yaw: 345, hz: 9.6, bal: .7 }).sell(.3, [1, -.5]);
      k.X(.86, 374, 5.8);
      k.out(.7, 'R');
    } },
    // Scoop turn: the right foot steps round the front of the ball and its inside scoops it back as he turns.
    scoop: { dur: .72, side: -1, make: k => {
      k.ball([8.5, .6], [36, 0, 0]);
      k.run(.14, 'L').P('L', .14, -1.6, -5.4).F('L', .46, { hold: 1 });
      k.F('R', .24, { o: [3, 2.6, 2.4] });
      k.S(.3, .44, 'R', [[.44, -3.2, -1.6]], { part: 'inside', v: [-48, -16, 0], pre: false });
      k.A(.14, -4.4, -.6).B(.24, { b: [-3.4, .2], yaw: -10, roll: -4, bal: .6 }).B(.36, { b: [-1.6, .8], yaw: -70, roll: -8, hz: 9.5, bal: .8 })
        .B(.46, { b: [1.6, 2], yaw: -140, roll: -4, hz: 9.6 }).sell(.32, [1, .3]);
      k.X(.72, -160, 5.8);
      k.out(.5, 'R');
    } },
    // Spin turn: the right sole drags the ball back while he spins on the left foot, and he goes the other way.
    spin: { dur: .66, make: k => {
      k.ball([8.5, .8], [40, 0, 0]);
      k.run(.12, 'L').P('L', .12, -2, -3.8).F('L', .32, { hold: 1 });
      k.S(.18, .34, 'R', [[.34, -3.4, 2.4]], { v: [-50, 10, 0] });
      k.A(.12, -4.8, -.8).B(.2, { b: [-4, -1], bal: .5 }).B(.34, { b: [2.2, -1.6], yaw: 150, lean: 4, hz: 9.8, bal: .9, roll: 6 }).sell(.26, [1, 0]);
      k.B(.46, { b: behind(172, 4.4), yaw: 172, roll: 0, hz: 9.7 }).X(.66, 174, 6);
      k.out(.4, 'R');
    } },
    // Berba spin: the right sole drags the ball back as he spins, and the left heel flicks it on as he comes round.
    berba: { dur: .82, make: k => {
      k.ball([8.5, .8], [34, 0, 0]);
      k.run(.12, 'L').P('L', .12, -2.2, -3.6).F('L', .34, { hold: 1 });
      k.S(.18, .36, 'R', [[.36, -2.4, 1.6]], { v: [0, 0, 0] });
      k.F('R', .42, { b: [.2, 1.4, .9] }).F('R', .6, { hold: 1 });
      k.T(.52, 'L', 'heel', [56, 34, 0]);
      k.A(.12, -4.6, -.8).B(.2, { b: [-4, -1], bal: .5 }).B(.36, { b: [2.2, -1.4], yaw: 160, hz: 9.7, bal: .9 })
        .B(.52, { b: [-1.6, -1.6], yaw: 230, roll: -6, hz: 9.6 }).sell(.3, [1, -.3]);
      k.B(.64, { b: behind(31, 4), yaw: 320, roll: 4, hz: 9.7 }).X(.82, 391, 6);
      k.out(.64, 'L');
    } },
    // Tornado spin: a fake drag back with the right sole, then a full turn the other way, the left sole
    // dragging the ball back and the right sole taking it on.
    tornado: { dur: .9, side: -1, make: k => {
      k.ball([8.5, .2], [36, 0, 0]);
      k.run(.12, 'L').P('L', .12, -2.2, -3.6).F('L', .3, { hold: 1 });
      k.S(.18, .28, 'R', [[.28, -.8, 0]], { v: [0, 0, 0] });
      k.F('R', .34, { b: [.2, 1.4, .9] }).F('R', .46, { hold: 1 });
      k.S(.36, .5, 'L', [[.5, -2.6, -1.8]], { v: [0, 0, 0] });
      k.F('L', .56, { b: [.2, -1.4, .9] }).F('L', .72, { hold: 1 });
      k.S(.58, .72, 'R', [[.72, 4.6, -.8]], { v: [56, -16, 0] });
      k.A(.12, -4.6, -.6).B(.22, { b: [-4.4, -.6], lean: -4, hz: 10.4, bal: .5 }).sell(.24, [-1, 0])
        .B(.36, { b: [-3.6, .6], yaw: -40, hz: 9.8, bal: .8 }).B(.5, { b: [2.4, 1.4], yaw: -170, hz: 9.6, bal: .9, roll: -4 })
        .B(.58, { b: [2.6, -.2], yaw: -230, hz: 9.6 }).B(.72, { b: [-3, -.4], yaw: -340, hz: 9.6, bal: .7 });
      k.X(.9, -375, 5.8);
      k.out(.78, 'L');
    } },

    // ----- Rolls -----
    // Ball roll: the right sole rolls the ball across the body and he shuffles sideways with it.
    ballroll: { dur: .64, side: -1, make: k => {
      k.ball([8.5, 1.4], [40, 0, 0]);
      k.run(.12, 'L').P('L', .12, -2.6, -3.8).F('L', .28, { hold: 1 });
      k.S(.18, .46, 'R', [[.32, .6, -4.2], [.46, 1.2, -8.6]], { v: [26, -42, 0] });
      k.P('L', .36, -1.2, -4.6).F('L', .5, { hold: 1 });
      k.A(.12, -4.8, -1).B(.24, { b: [-4.4, -.6], yaw: -6, bal: .6, hz: 10 }).B(.38, { b: [-4.2, .6], yaw: -14, roll: -6, hz: 9.8, bal: .7 })
        .B(.46, { b: [-4, 1.2], yaw: -22, roll: -4 }).sell(.28, [.6, .6]);
      k.X(.64, -56, 5.8);
      k.out(.54, 'R');
    } },
    // Lane change: a roll across with the right sole, then the left foot pushes it straight on in the new lane.
    lanechange: { dur: .66, side: -1, make: k => {
      k.ball([8.5, 1.4], [40, 0, 0]);
      k.run(.12, 'L').P('L', .12, -2.4, -3.8).F('L', .3, { hold: 1 });
      k.S(.18, .32, 'R', [[.32, .8, -5.6]], { v: [10, -30, 0] });
      k.F('R', .38, { b: [.6, 1.3, .9] }).F('R', .5, { hold: 1 });
      k.T(.44, 'L', 'laces', [72, -14, 0], { wind: 2.4 });
      k.A(.12, -4.8, -1).B(.24, { b: [-4.4, -.4], yaw: -4, bal: .5 }).B(.34, { b: [-4.4, .6], yaw: -10, roll: -6, hz: 9.7, bal: .7 }).sell(.26, [.3, .9]);
      k.B(.44, { b: [-5.2, .8], yaw: -10, roll: -2, lean: 16, hz: 9.6 }).X(.66, -12, 6, { lean: 16 });
      k.out(.52, 'L');
    } },
    // La croqueta: the inside of the right foot slips the ball across to the left, whose inside takes it straight on.
    croqueta: { dur: .58, side: -1, make: k => {
      k.ball([8.5, 1.2], [40, 0, 0]);
      k.run(.1, 'L').P('L', .1, -2.4, -4).F('L', .2, { hold: 1 });
      k.T(.2, 'R', 'inside', [8, -64, 0], { wind: 1.8 });
      k.T(.32, 'L', 'inside', [58, -24, 0], { wind: 1.6 });
      k.F('R', .3, { b: [.4, 1.2, .9] }).F('R', .44, { hold: 1 });
      k.A(.1, -5, -.8).B(.2, { b: [-4.2, .2], roll: 6, hz: 9.8, bal: .6 }).B(.32, { b: [-4, 1.6], roll: -8, yaw: -10, hz: 9.6, bal: .7 }).sell(.18, [.2, 1]);
      k.B(.44, { b: behind(-22, 5), yaw: -20, roll: -3, hz: 9.8 }).X(.58, -22, 6);
      k.out(.44, 'L');
    } },
    // Drag to heel: the right sole drags the ball back, then the right heel sends it behind the left leg.
    dragheel: { dur: .76, side: -1, make: k => {
      k.ball([8.5, 1], [40, 0, 0]);
      k.run(.12, 'L').P('L', .12, -2, -4).F('L', .28, { hold: 1 });
      k.S(.18, .32, 'R', [[.32, -5, .2]], { v: [0, 0, 0] });
      k.P('L', .38, .4, -3.4).F('L', .56, { hold: 1 });
      k.T(.44, 'R', 'heel', [-22, -58, 0]);
      k.A(.12, -4.8, -.8).B(.22, { b: [-4, -.8], lean: 2, bal: .5 }).B(.32, { b: [-.6, -1], lean: 0, hz: 10.2, bal: .6 })
        .B(.44, { b: [-.4, .4], yaw: -30, roll: -6, hz: 9.6, bal: .8 }).sell(.38, [1, .4]);
      k.B(.6, { b: behind(-110, 4.2), yaw: -100, roll: -2, hz: 9.8 }).X(.76, -110, 5.8);
      k.out(.56, 'R');
    } },
    // Heel to ball roll: the right heel flicks the ball across behind the left leg, then the left sole rolls it on.
    heelroll: { dur: .78, side: -1, make: k => {
      k.ball([8.5, .6], [40, 0, 0]);
      k.run(.14, 'L').P('L', .14, -.8, -3.6).F('L', .34, { hold: 1 });
      k.F('R', .22, { o: [2.6, 2.6, 2.2] });
      k.T(.28, 'R', 'heel', [-6, -46, 0]);
      k.S(.42, .58, 'L', [[.58, 1.4, -5.6]], { v: [40, -40, 0] });
      k.F('R', .4, { b: [.4, 1.3, .9] }).F('R', .6, { hold: 1 });
      k.A(.14, -4.2, -.6).B(.28, { b: [-1.8, 1], yaw: -10, roll: -4, hz: 9.8, bal: .6 }).B(.42, { b: [-2.6, 2.2], yaw: -24, roll: -6, hz: 9.6, bal: .7 })
        .B(.58, { b: [-3.2, 3.2], yaw: -40, roll: -4 }).sell(.3, [.3, .9]);
      k.X(.78, -45, 5.8);
      k.out(.64, 'R');
    } },

    // ----- Step-overs -----
    // Step over: the left foot circles over the front of the ball and lands wide (a fake to the left),
    // then the outside of the right foot takes it away to the right.
    stepover: { dur: .64, make: k => {
      k.ball([8.5, .8], [34, 0, 0]);
      k.run(.1, 'R').P('R', .1, -1.2, 4.2).F('R', .36, { hold: 1 });
      k.F('L', .16, { o: [-1.8, -1.6, 5.2] }).F('L', .21, { o: [1.2, 1.4, 5.8] }).F('L', .26, { o: [3, -1.5, 4.6] }).P('L', .31, 1.8, -5.4, { yaw: -22 }).F('L', .5, { hold: 1 });
      k.A(.1, -5, -.6).B(.2, { b: [-4, -1], roll: -4, yaw: -4 }).B(.31, { b: [-2.8, -2.6], roll: -14, yaw: -12, hz: 9.4, bal: .85 })
        .B(.4, { b: [-3.4, -2], roll: -6, yaw: -4, hz: 9.4 }).sell(.29, [.25, -1]);
      k.T(.43, 'R', 'outside', [50, 46, 0]);
      k.B(.5, { b: behind(30, 5), yaw: 24, roll: 8, hz: 9.7, bal: .55 }).X(.64, 40, 6.2);
      k.out(.53, 'R');
    } },
    // Reverse step over: the right foot circles over the ball from the outside in and lands across it
    // (a fake to the left), then the outside of the same foot takes it away to the right.
    revstep: { dur: .68, make: k => {
      k.ball([8.5, .8], [34, 0, 0]);
      k.run(.1, 'L').P('L', .1, -1.2, -4.2).F('L', .32, { hold: 1 }).P('L', .4, -1.4, -4.6).F('L', .5, { hold: 1 });
      k.F('R', .17, { o: [-1.2, 3.6, 4.6] }).F('R', .22, { o: [1.4, 1.4, 5.8] }).F('R', .27, { o: [2.8, -1.6, 4.4] }).P('R', .32, 1.4, -4.6, { yaw: -20 }).F('R', .36, { hold: 1 });
      k.T(.45, 'R', 'outside', [52, 46, 0], { wind: 1.6 });
      k.A(.1, -5, -.6).B(.2, { b: [-3.8, -.6], roll: 3 }).B(.32, { b: [-2.8, -1.6], roll: -12, yaw: -10, hz: 9.4, bal: .85 }).sell(.3, [.2, -1]);
      k.B(.45, { b: [-3.6, -.8], roll: 4, yaw: 10, hz: 9.5 }).B(.54, { b: behind(32, 5), yaw: 28, roll: 8, hz: 9.7, bal: .5 }).X(.68, 40, 6.2);
      k.out(.54, 'R');
    } },
    // Double step over: the right foot circles over (a fake right), then the left (a fake left), then the
    // outside of the right foot takes it away to the right.
    doublestep: { dur: .82, make: k => {
      k.ball([8.5, .8], [46, 0, 0]);
      k.run(.1, 'L').P('L', .1, -2.4, -4.2).F('L', .25, { hold: 1 });
      k.F('R', .16, { o: [.6, -1.4, 5.6] }).F('R', .21, { o: [2.8, 1.6, 4.6] }).P('R', .27, 1.4, 5.2, { yaw: 22 }).F('R', .5, { hold: 1 });
      k.F('L', .36, { o: [.6, 1.4, 5.6] }).F('L', .41, { o: [2.8, -1.6, 4.6] }).P('L', .47, 1.4, -5.2, { yaw: -22 }).F('L', .68, { hold: 1 });
      k.T(.58, 'R', 'outside', [54, 46, 0]);
      k.A(.1, -5, -.6).B(.27, { b: [-2.8, 1.4], roll: 12, yaw: 10, hz: 9.4, bal: .8 }).sell(.25, [.2, 1]);
      k.B(.37, { b: [-3.2, 0], roll: 0, yaw: 0, hz: 9.8 }).B(.47, { b: [-2.8, -1.4], roll: -12, yaw: -10, hz: 9.4, bal: .85 }).sell(.45, [.2, -1]);
      k.B(.58, { b: [-3.6, -1], roll: 2, yaw: 6, hz: 9.5 }).B(.66, { b: behind(32, 5), yaw: 28, roll: 8, hz: 9.7, bal: .5 }).X(.82, 40, 6.2);
      k.out(.66, 'R');
    } },
    // Elastico: the outside of the right foot pushes the ball right, then the foot wraps round behind it and
    // the inside snaps it back to the left.
    elastico: { dur: .6, side: -1, make: k => {
      k.ball([8.5, 2], [36, 0, 0]);
      k.run(.12, 'L').P('L', .12, -1.4, -4.2).F('L', .25, { hold: 1 }).P('L', .33, -3.6, -3).F('L', .44, { hold: 1 });
      k.T(.2, 'R', 'outside', [30, 36, 0], { wind: 1.6 }).F('R', .25, { o: [-3.8, -.4, 2.4], yaw: 10 }).T(.3, 'R', 'inside', [46, -62, 0], { pre: false, follow: 1.6 });
      k.A(.12, -4.8, -1.4).B(.22, { b: [-4, -2], roll: 9, yaw: 8, hz: 9.6, bal: .7 }).B(.32, { b: [-3.6, .4], roll: -10, yaw: -20, hz: 9.4, bal: .8 }).sell(.22, [.2, 1]);
      k.B(.44, { b: behind(-50, 4.6), yaw: -42, roll: -4, hz: 9.8 }).X(.6, -52, 6);
      k.out(.42, 'R');
    } },
    // Reverse elastico: the inside of the right foot pushes the ball left, then the outside snaps it back right.
    revelastico: { dur: .6, make: k => {
      k.ball([8.5, .4], [36, 0, 0]);
      k.run(.12, 'L').P('L', .12, -1.4, -4.6).F('L', .25, { hold: 1 }).P('L', .33, -1.6, -5.4).F('L', .38, { hold: 1 });
      k.T(.2, 'R', 'inside', [30, -34, 0], { wind: 1.6 }).F('R', .25, { o: [-3.8, .6, 2.4], yaw: -10 }).T(.3, 'R', 'outside', [46, 62, 0], { pre: false, follow: 3 });
      k.A(.12, -4.8, -.4).B(.22, { b: [-4.2, .6], roll: -9, yaw: -8, hz: 9.6, bal: .7 }).B(.32, { b: [-3.8, -1.6], roll: 10, yaw: 20, hz: 9.4, bal: .8 }).sell(.22, [.2, -1]);
      k.B(.44, { b: behind(50, 4.6), yaw: 42, roll: 4, hz: 9.8 }).X(.6, 52, 6);
      k.out(.44, 'L');
    } },
    // Triple elastico: outside, inside, outside, the ball snaking left and right before he goes.
    tripleelastico: { dur: .7, make: k => {
      k.ball([8.5, 1], [36, 0, 0]);
      k.run(.12, 'L').P('L', .12, -1.4, -4.4).F('L', .24, { hold: 1 }).P('L', .3, -3.2, -4.2).F('L', .36, { hold: 1 }).P('L', .44, -1.6, -4.8).F('L', .54, { hold: 1 });
      k.T(.2, 'R', 'outside', [30, 32, 0], { wind: 1.6 }).F('R', .25, { o: [-3.8, -.4, 2.4], yaw: 10 }).T(.3, 'R', 'inside', [26, -40, 0], { pre: false });
      k.F('R', .35, { o: [-3.8, .4, 2.4], yaw: -10 }).T(.4, 'R', 'outside', [46, 62, 0], { pre: false, follow: 3 });
      k.A(.12, -4.8, -1).B(.22, { b: [-4, -1.8], roll: 8, yaw: 6, hz: 9.6, bal: .7 }).B(.32, { b: [-3.8, .4], roll: -9, yaw: -10, hz: 9.4, bal: .8 })
        .B(.42, { b: [-3.6, -1.6], roll: 10, yaw: 20, hz: 9.4, bal: .8 }).sell(.22, [.2, 1]).sell(.32, [.2, -1]);
      k.B(.54, { b: behind(50, 4.6), yaw: 44, roll: 4, hz: 9.8 }).X(.7, 52, 6);
      k.out(.54, 'L');
    } },

    // ----- Flicks -----
    // Ball juggle: the toe scoops it up, the laces keep it up, and the left foot knocks it on.
    juggle: { dur: 1.06, make: k => {
      k.ball([8.5, .8], [32, 0, 0]);
      k.run(.12, 'L').P('L', .12, -1.4, -3.8).F('L', .3, { hold: 1 });
      k.T(.2, 'R', 'toe', [30, 0, 132], { wind: 1.6, preZ: .2 });
      k.F('R', .34, { b: [.4, 1.3, .9] }).F('R', .46, { hold: 1 });
      k.T(.59, 'R', 'up', [32, 0, 126], { wind: 1.4, preZ: -1 });
      k.P('L', .52, -.6, -3.4).F('L', .76, { hold: 1 });
      k.P('R', .74, .6, 3.4).F('R', 1.06, { hold: 1 });
      k.T(.95, 'L', 'up', [86, 0, 78], { wind: 2, preZ: -1 });
      k.rel(.95).sell(.6, [0, 0]);
      k.A(.12, -4.8, -.8).B(.2, { b: [-4.4, -.8], lean: 6, bal: .5 }).B(.4, { b: [-3.8, -.6], lean: 2, bal: .6 }).B(.59, { b: [-3.8, -.6], lean: 0, bal: .7, hz: 10 })
        .B(.8, { b: [-3.6, -.2], lean: 2, bal: .6 }).B(.95, { b: [-4, 1.2], lean: 4, hz: 9.8, bal: .7 }).B(1.06, { bt: [.95, -1, 1.2], lean: 12, hz: 10, bal: .4 });
    } },
    // Heel flick: the right foot steps past the ball and the heel flicks it up behind the left leg.
    heelflick: { dur: .72, side: -1, make: k => {
      k.ball([8.5, .8], [40, 0, 0]);
      k.run(.14, 'L').P('L', .14, -.8, -3.8).F('L', .56, { hold: 1 });
      k.F('R', .22, { o: [2.6, 2.8, 2.4] });
      k.T(.3, 'R', 'heel', [-8, -54, 80]);
      k.A(.14, -4.2, -.6).B(.24, { b: [-2, .4], lean: 12, hz: 9.8, bal: .6 }).B(.32, { b: [-1.2, 1.6], yaw: -20, roll: -6, hz: 9.6, bal: .8 }).sell(.28, [.4, .8]);
      k.B(.5, { b: behind(-95, 4.2), yaw: -80, roll: -2, hz: 9.8 }).X(.72, -92, 5.8);
      k.out(.52, 'R');
    } },
    // Nutmeg: a half step to sell it, then the toe pokes the ball firmly through and he runs round.
    nutmeg: { dur: .66, make: k => {
      k.ball([8.5, .6], [40, 0, 0]);
      k.run(.12, 'R').P('R', .12, -2.2, 4).F('R', .28, { hold: 1 });
      k.P('L', .24, -.6, -4.8, { yaw: -20 }).F('L', .44, { hold: 1 });
      k.T(.36, 'R', 'toe', [150, 2, 0], { wind: 3 });
      k.rel(.36).sell(.3, [0, 0]);
      k.A(.12, -4.8, -.6).B(.24, { b: [-4, -1.8], roll: -10, yaw: -8, hz: 9.6, bal: .6 }).B(.36, { b: [-4.4, -1], roll: -2, yaw: 0, lean: 16, hz: 9.5 });
      k.B(.5, { bt: [.36, 1, 5], yaw: 30, roll: 6, lean: 16, hz: 9.8, bal: .5 }).B(.66, { bt: [.36, 9, 6], yaw: 2, roll: 0, lean: 18, hz: 10, bal: .3 });
      k.out(.46, 'R');
    } },
    // Ball hop: both feet squeeze the ball and he hops forward with it between his ankles.
    ballhop: { dur: .76, make: k => {
      k.ball([8.5, .2], [34, 0, 0]);
      k.run(.12, 'L').P('L', .12, .2, -3.6).F('L', .24, { hold: 1 });
      k.P('R', .2, -.2, 3.6).F('R', .24, { hold: 1 });
      k.T(.27, 'X', 'squeeze', [42, 0, 96], { grip: .26 });
      for (const [t, dz] of [[.27, -1.4], [.34, -1.2], [.42, -1], [.5, -1.2]]) { k.F('L', t, { oz: [-.4, -3.6, dz] }); k.F('R', t, { oz: [-.4, 3.6, dz] }); }
      k.P('L', .6, -2.6, -3.4).F('L', .7, { hold: 1 }).P('R', .62, -2.2, 3.4).F('R', .7, { hold: 1 });
      k.A(.12, -4.6, -.2).B(.24, { b: [-1.2, -.2], hz: 9.2, lean: 14, bal: .6 }).B(.27, { b: [-1, 0], hz: 9.4 }).B(.42, { b: [-1, 0], hz: 14, lean: 6, bal: .9 })
        .B(.58, { b: [-2.6, 0], hz: 9.4, lean: 14 }).sell(.3, [0, 0]).X(.76, 0, 5.4);
      k.out(.7, 'L');
    } },
    // Rabona: the right leg swings round behind the left and its laces push the ball away to the left.
    rabona: { dur: .7, side: -1, make: k => {
      k.ball([8.5, -2], [38, 0, 0]);
      k.run(.28, 'L').P('L', .28, 1, 3, { yaw: -10 }).F('L', .5, { hold: 1 });
      k.F('R', .3, { b: [-5.6, 3.8, 5.2], pitch: -40 }).F('R', .34, { b: [-2.8, 2.2, 3.2] });
      k.T(.4, 'R', 'laces', [46, -66, 0], { wind: 2 });
      k.A(.28, -3.6, 1.4).B(.32, { b: [-3.6, 1.6], twist: -14, roll: 6, bal: .8 }).B(.4, { b: [-3.4, 1.8], twist: 14, roll: -4, lean: 14, hz: 9.4, bal: .9 }).sell(.34, [1, .4]);
      k.B(.52, { b: behind(-55, 4.4), yaw: -40, roll: -6, hz: 9.7, twist: 0 }).X(.7, -55, 6);
      k.out(.52, 'R');
    } },
    // Rainbow flick: the right sole rolls the ball back onto the left heel, which carries it up the back of
    // the leg and flicks it over his head; he runs on underneath it.
    rainbow: { dur: .96, make: k => {
      k.ball([8.5, 0], [40, 0, 0]);
      k.run(.12, 'L').P('L', .12, -1.2, -2.6, { yaw: -2 }).F('L', .28, { hold: 1 });
      k.S(.17, .29, 'R', [[.29, -5.6, -.6]], { v: [0, 0, 0] });
      k.P('R', .38, 2.6, 2.2).F('R', .5, { hold: 1 });
      k.S(.3, .42, 'L', [[.42, .8, 0, 6]], { part: 'calf', yaw: 0, pre: false, v: [74, 0, 214] });
      k.F('L', .5, { b: [-4, -1.4, 7], pitch: -60 });
      k.rel(.42).sell(.4, [0, 0]);
      k.A(.12, -4.6, -.4).B(.29, { b: [-2.2, -.5], lean: 6, hz: 10.4, bal: .45 }).B(.42, { b: [-1.6, -.3], lean: 24, hz: 9.6, bal: .8 })
        .B(.62, { bt: [.42, 8, 0], lean: 12, hz: 10, bal: .5 }).B(.96, { bt: [.42, 28, 0], lean: 12, bal: .3 });
      k.out(.62, 'L');
    } },
    // Sombrero flick: the toe lifts the ball, and as it drops the laces flick it up and over the defender.
    sombrero: { dur: .82, make: k => {
      k.ball([8.5, .6], [36, 0, 0]);
      k.run(.12, 'L').P('L', .12, -1.6, -3.8).F('L', .5, { hold: 1 });
      k.T(.2, 'R', 'toe', [26, 0, 118], { wind: 1.6, preZ: .2 });
      k.F('R', .32, { b: [.4, 1.3, .9] }).F('R', .44, { hold: 1 });
      k.T(.54, 'R', 'up', [72, 0, 196], { wind: 1.4, preZ: -1.2 });
      k.rel(.54).sell(.5, [0, 0]);
      k.A(.12, -4.8, -.6).B(.2, { b: [-4.4, -.8], lean: 6, bal: .5 }).B(.4, { b: [-4.4, -.8], lean: 4, bal: .6 }).B(.54, { b: [-4.4, -.8], lean: -2, hz: 9.8, bal: .8 })
        .B(.68, { bt: [.54, 4, -.8], lean: 12, hz: 10, bal: .5 }).B(.82, { bt: [.54, 12, -.8], lean: 14, bal: .3 });
      k.out(.62, 'R');
    } },
    // Around the world: the toe lifts the ball, the right foot circles all the way round it in the air,
    // then knocks it on.
    aroundworld: { dur: .74, make: k => {
      k.ball([8.5, .6], [30, 0, 0]);
      k.run(.12, 'L').P('L', .12, -1.4, -3.6).F('L', .56, { hold: 1 });
      k.T(.2, 'R', 'toe', [20, 0, 96], { wind: 1.6, preZ: .2 });
      k.F('R', .26, { oz: [-1.2, 4.4, -2.4] }).F('R', .31, { oz: [2.8, 3.6, -1.4] }).F('R', .36, { oz: [4.6, -.6, -1] }).F('R', .41, { oz: [.8, -4.6, -1.4] }).F('R', .45, { oz: [-3.6, -1.8, -2.8] });
      k.T(.49, 'R', 'up', [76, 0, 88], { pre: false });
      k.rel(.49).sell(.36, [0, 0]);
      k.A(.12, -4.6, -.6).B(.2, { b: [-4.2, -.8], lean: 6, bal: .6 }).B(.36, { b: [-3.8, -.6], lean: 0, hz: 10, bal: .9, roll: -6 }).B(.49, { b: [-4, -.6], lean: 4, hz: 9.8, bal: .8, roll: 0 })
        .B(.62, { bt: [.49, 0, -.6], lean: 12, hz: 10, bal: .5 }).B(.74, { bt: [.49, 5, -.6], lean: 14, bal: .3 });
      k.out(.58, 'R');
    } },
    // Seal dribble: the toe flicks the ball up onto his forehead and he runs on with it bouncing there,
    // then nods it down in front of him.
    seal: { dur: 1.1, make: k => {
      k.ball([8.5, .4], [34, 0, 0]);
      k.run(.12, 'L').P('L', .12, -1.2, -3.6).F('L', .26, { hold: 1 });
      k.T(.18, 'R', 'toe', [32, 0, 190], { wind: 1.6, preZ: .2 });
      k.T(.62, 'H', 'head', [42, 0, 100]).T(.94, 'H', 'head', [80, 0, 70]);
      k.rel(.94).sell(.5, [0, 0]);
      k.A(.12, -4.8, -.4).B(.18, { b: [-4.6, -.4], lean: 4, bal: .5 }).B(.4, { b: [-2, -.2], lean: -4, hz: 10.2, bal: .9 })
        .B(.62, { b: [-.4, -.1], lean: -6, bal: 1 }).B(.94, { b: [-.4, -.1], lean: -6, bal: 1 }).B(1.1, { bt: [.94, 1, 0], lean: 10, bal: .5 });
      k.out(.38, 'R');
    } },
    // Flick up volley: the toe lifts the ball, and he volleys it on the way down.
    flickvolley: { dur: .82, shot: true, make: k => {
      k.ball([8.5, .6], [32, 0, 0]);
      k.run(.12, 'L').P('L', .12, -1.4, -3.8).F('L', .3, { hold: 1 });
      k.T(.2, 'R', 'toe', [18, 0, 150], { wind: 1.6, preZ: .2 });
      k.F('R', .34, { b: [.4, 1.3, .9] }).F('R', .44, { hold: 1 });
      k.P('L', .5, -.4, -4).F('L', .76, { hold: 1 });
      k.F('R', .57, { b: [-5.4, 2, 6], pitch: -50 });
      k.T(.65, 'R', 'laces', [300, 0, 30], { wind: 4, preZ: 1 });
      k.rel(.65).sell(.5, [0, 0]);
      k.A(.12, -4.6, -.6).B(.2, { b: [-4.2, -.8], lean: 6, bal: .5 }).B(.44, { b: [-4.4, -.8], lean: 2, bal: .6 }).B(.57, { b: [-4.8, -.4], lean: -4, twist: -18, bal: .9, hz: 9.8 })
        .B(.65, { b: [-4.6, -.6], lean: 8, twist: 12, bal: .8, hz: 9.6 }).B(.82, { bt: [.65, -1, -.6], lean: 10, twist: 0, hz: 10, bal: .4 });
      k.out(.74, 'R');
    } }
  };
  const ALIAS = {};
  const built = {};
  function clip(id) {
    const d = DEFS[id] || DEFS[ALIAS[id]];
    if (!d) return null;
    if (!built[id]) built[id] = build(id, d);
    return built[id];
  }
  const snap = th => Math.round(th / (Math.PI * 2 / DIRS)) * (Math.PI * 2 / DIRS);
  // Where the clip puts the player and the ball in the world at time t: origin (x0, y0), facing th, mirror s.
  function place(c, t, x0, y0, th, s) {
    // The body stops at the end of the clip; a released ball flies on a little longer.
    const tt = clamp(t, 0, c.dur), tb = clamp(t, 0, c.rel != null ? c.dur + .55 : c.dur), r = c.rootAt(tt), b = c.ballAt(tb), v = c.velAt(tb);
    const w = q => { const p = rz([q[0], s * q[1], 0], th); return [x0 + p[0], y0 + p[1]]; };
    const pr = w(r), pb = w(b), vv = rz([v[0], s * v[1], 0], th);
    const ya = th + s * c.yawAt(tt);
    return { x: pr[0], y: pr[1], ball: [pb[0], pb[1], b[2]], bv: [vv[0], vv[1], v[2]], yaw: ya, fx: Math.cos(ya), fy: Math.sin(ya) };
  }
  // The world joints of one frame, relative to the point under the hips.
  function pose(c, fi, th, s, withBall) {
    const fr = c.frames[clamp(fi, 0, c.frames.length - 1)], J = {}, r = fr.root;
    const w = q => rz([q[0] - r[0], s * (q[1] - r[1]), q[2]], th);
    for (const n in fr.J) if (n !== 'face' && n !== 'ball') J[n] = w(fr.J[n]);
    const f = rz([fr.J.face[0], s * fr.J.face[1], 0], th); J.face = f;
    if (withBall) { J.ball = w(fr.ball); J.patch = fr.patch.map(q => rz([q[0], s * q[1], q[2]], th)); }
    return J;
  }
  const shadowCache = new Map();
  // Draws the player at frame time t with his shadow (and the ball, until it is released to the match).
  function draw(ctx, sx, sy, c, t, th, s, who, o = {}) {
    const A = typeof StrikerArt !== 'undefined' ? StrikerArt : null;
    if (!A || typeof document === 'undefined') return;
    const fi = clamp(Math.round(t * FPS), 0, c.frames.length - 1), ai = ((Math.round(th / (Math.PI * 2 / DIRS)) % DIRS) + DIRS) % DIRS;
    const withBall = o.ball !== false;
    const key = c.id + '|' + fi + '|' + ai + '|' + s + '|' + (withBall ? 1 : 0) + '|' + (who.key || '');
    const J = pose(c, fi, ai * Math.PI * 2 / DIRS, s, withBall);
    const skey = key + '|' + (o.night ? 1 : 0);
    let sh = shadowCache.get(skey);
    if (!sh) {
      if (shadowCache.size > 1500) shadowCache.clear();
      sh = shadowOf(J, o.night, withBall);
      shadowCache.set(skey, sh);
    }
    ctx.globalAlpha = o.night ? .17 : .2; ctx.drawImage(sh, Math.round(sx) - sh.ox, Math.round(sy) - sh.oy + 1); ctx.globalAlpha = 1;
    if (withBall) {
      // The ball's own shadow, darker and sharper than the body's.
      const b = J.ball, k = o.night ? 0 : .3;
      ctx.fillStyle = '#00000040'; ctx.beginPath(); ctx.ellipse(Math.round(sx + b[0] + 1 + (b[2] - R) * k), Math.round(sy + b[1] + 1), 3, 1.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    A.athlete(ctx, sx, sy, key, J, who.look, who.kit, who.acc || {}, who.nation);
  }
  // Every limb cast onto the grass along the sun (or straight down under floodlights), drawn solid
  // off screen and laid down at one strength.
  function shadowOf(J, night, withBall) {
    const cv = document.createElement('canvas'); cv.width = 96; cv.height = 64;
    const g = cv.getContext('2d'), ox = 40, oy = 32, kx = night ? 0 : .32, ky = night ? 0 : .06;
    g.strokeStyle = '#000'; g.lineCap = 'round'; g.lineJoin = 'round';
    const G = j => [ox + j[0] + j[2] * kx, oy + j[1] + j[2] * ky];
    const line = (wd, ...js) => { g.lineWidth = wd; g.beginPath(); js.forEach((j, i) => { const [x, y] = G(j); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); };
    line(3, J.toeA, J.ankA, J.kneeA, J.hipA); line(3, J.toeB, J.ankB, J.kneeB, J.hipB);
    line(5, J.pelvis, J.neck); line(4.6, J.neck, J.head); line(3.2, J.shA, J.shB);
    line(2.2, J.shA, J.elA, J.haA); line(2.2, J.shB, J.elB, J.haB);
    cv.ox = ox; cv.oy = oy;
    return cv;
  }
  return { clip, place, pose, draw, snap, build, contact, ids: () => Object.keys(DEFS), FPS, R, DIRS, ANK, LEG };
})();
if (typeof module !== 'undefined') module.exports = StrikerSkills;
