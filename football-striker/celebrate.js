/* Football Striker goal celebrations (D45). Each celebration is a short animation of your player in
   kit: keyframes of joint angles (arms, legs, trunk, head) and of the whole body (turning, flipping,
   cartwheeling, jumping, travelling), turned into joint positions for StrikerArt.player to paint.
   When you score, a full-screen scene plays it in front of the crowd (skippable; a still card when
   motion is reduced or the setting is Short). The skill trees play a small preview.
   Pure data and drawing: every frame comes from the elapsed time alone. */
const StrikerCelebrate = (() => {
  const W = 640, H = 360, D = Math.PI / 180;
  const T = 3.3, STILL_T = 1.4, IN = .25, OUT = .3;
  // Body sizes in units (a unit is a pixel at the match's scale).
  const THIGH = 5.2, SHIN = 5.1, UPPER = 3.4, FORE = 3.1, TRUNK = 7.3, SHO = 6.1, NECK = 3.1, HIPW = 1.2, SHW = 2.4;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a); return l > 1e-6 ? mul(a, 1 / l) : null; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const rotX = (v, a) => [v[0], v[1] * Math.cos(a) - v[2] * Math.sin(a), v[1] * Math.sin(a) + v[2] * Math.cos(a)];
  const rotY = (v, a) => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
  const rotZ = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
  // Turn unit vector u towards t by angle a (in the plane of the two).
  const toward = (u, t, a) => { const p = norm(sub(t, mul(u, dot(t, u)))) || norm(sub([0, 0, 1], mul(u, u[2]))) || [0, 1, 0]; return add(mul(u, Math.cos(a)), mul(p, Math.sin(a))); };
  // A limb hanging straight down, raised f degrees forwards and a degrees out to its side (s: +1 or -1).
  const limb = (f, a, s) => rotX([s * Math.sin(a * D), 0, -Math.cos(a * D)], f * D);
  const BEND = { fwd: [0, 1, 0], up: [0, 0, 1], in: [-1, 0, 0], out: [1, 0, 0], back: [0, -1, 0], down: [0, 0, -1], face: [-.5, .6, .9], chest: [-.8, .6, .2] };
  // Places a hand goes to (in the trunk's frame: x out to that arm's side, y forwards, z up from the
  // hips), with the way its elbow points. The arm reaches there by two-bone IK.
  const HANDS = {
    mouth: { at: [.4, 2.7, 9.3], pole: [.9, -.2, -1] }, brow: { at: [1, 2.6, 11.1], pole: [1, .2, -.3] }, ear: { at: [3, .5, 10.5], pole: [1, -.2, -.4] },
    heart: { at: [.55, 3.1, 6.7], pole: [1, -.3, -1] }, badge: { at: [-.9, 2.3, 5.9], pole: [1, .2, -1] }, face: { at: [.9, 3.3, 9], pole: [1, -.2, -1] },
    hip: { at: [3.2, .2, 1.7], pole: [1, -.7, 0] }, crossLo: { at: [-1.6, 2.5, 4.6], pole: [1, .3, -1] }, crossHi: { at: [-1.5, 2.1, 5.4], pole: [1, .3, -1] },
    belly: { at: [-.6, 2.5, 3.6], pole: [1, .2, -1] }, head: { at: [.7, .4, 12.6], pole: [1, .2, .2] }, chin: { at: [.3, 2.7, 8.5], pole: [1, .1, -1] }
  };

  // ---------- Poses ----------
  // A pose: whole body (yaw: 0 faces the camera, -90 faces right; flip: + tips backwards; cart: + tips
  // to the right; air: height off the grass; x: across the screen), trunk (p: lean forwards, r: lean to
  // the right, w: twist), head (hp: look up, hr: tilt), arms aA/aB [raise forwards, raise out, elbow]
  // bending towards tA/tB, legs lA/lB [raise forwards, out, knee], mouth open (m > .5).
  // hA/hB: a place from HANDS (or [x, y, z]) the hand goes to instead of the arm's angles.
  const NEUTRAL = { yaw: 0, flip: 0, cart: 0, air: 0, x: 0, p: 0, r: 0, w: 0, hp: 0, hr: 0, aA: [8, 10, 18], aB: [8, 10, 18], lA: [0, 5, 0], lB: [0, 5, 0], m: 0, tA: 'fwd', tB: 'fwd', hA: null, hB: null };
  // Elbow and hand for a shoulder at s0 reaching for t (two bones), the elbow bending towards pole.
  function reach(s0, t, pole) {
    const v = sub(t, s0), d = len(v);
    const dn = Math.max(Math.abs(UPPER - FORE) + .05, Math.min(UPPER + FORE - .05, d)), dir = norm(v) || [0, 0, -1];
    const a = (UPPER * UPPER - FORE * FORE + dn * dn) / (2 * dn), h = Math.sqrt(Math.max(0, UPPER * UPPER - a * a));
    const perp = norm(sub(pole, mul(dir, dot(pole, dir)))) || [0, 0, -1];
    const el = add(add(s0, mul(dir, a)), mul(perp, h));
    return [el, add(el, mul(norm(sub(add(s0, mul(dir, dn)), el)) || dir, FORE))];
  }
  function body(q) {
    // Trunk frame.
    let up = rotY(rotX([0, 0, 1], -q.p * D), q.r * D), lat = rotY([1, 0, 0], q.r * D);
    lat = norm(sub(lat, mul(up, dot(lat, up)))); let fwd = cross(up, lat);
    if (q.w) { const w = q.w * D; [lat, fwd] = [add(mul(lat, Math.cos(w)), mul(fwd, Math.sin(w))), sub(mul(fwd, Math.cos(w)), mul(lat, Math.sin(w)))]; }
    const M = v => add(add(mul(lat, v[0]), mul(fwd, v[1])), mul(up, v[2]));
    const J = { hipA: [HIPW, 0, 0], hipB: [-HIPW, 0, 0] };
    for (const [S, s] of [['A', 1], ['B', -1]]) {
      const [f, a, k] = q['l' + S], th = limb(f, a, s), shin = limb(f - k, a, s), foot = rotX(shin, 90 * D);
      J['knee' + S] = add(J['hip' + S], mul(th, THIGH)); J['ank' + S] = add(J['knee' + S], mul(shin, SHIN)); J['toe' + S] = add(J['ank' + S], mul(foot, 1.5));
    }
    J.neck = mul(up, TRUNK);
    const sc = mul(up, SHO);
    J.shA = add(sc, mul(lat, SHW)); J.shB = sub(sc, mul(lat, SHW));
    for (const [S, s] of [['A', 1], ['B', -1]]) {
      const [f, a, b] = q['a' + S], u = limb(f, a, s), tk = q['t' + S], tv = Array.isArray(tk) ? tk : BEND[tk] || BEND.fwd;
      const fore = toward(u, [tv[0] * s, tv[1], tv[2]], b * D);
      J['el' + S] = add(J['sh' + S], mul(M(u), UPPER)); J['ha' + S] = add(J['el' + S], mul(M(fore), FORE));
      const w = q['w' + S], h = q['h' + S];
      if (w > 0 && h) {
        // Blend the target and the elbow's way from the arm's angles, then reach: the bones keep their length.
        const sh = J['sh' + S], at = M([h.at[0] * s, h.at[1], h.at[2]]), pole = M([h.pole[0] * s, h.pole[1], h.pole[2]]);
        [J['el' + S], J['ha' + S]] = reach(sh, add(mul(J['ha' + S], 1 - w), mul(at, w)), add(mul(sub(J['el' + S], sh), 1 - w), mul(pole, w)));
      }
    }
    const hd = toward(toward(up, mul(fwd, -1), q.hp * D), lat, q.hr * D);
    J.head = add(J.neck, mul(hd, NECK));
    let face = toward(fwd, up, q.hp * D);
    // Whole body: flip, cartwheel and turn about the hips, then onto the grass (and up into the air).
    const keys = ['hipA', 'hipB', 'kneeA', 'kneeB', 'ankA', 'ankB', 'toeA', 'toeB', 'shA', 'shB', 'elA', 'elB', 'haA', 'haB', 'neck', 'head'];
    const turn = v => rotZ(rotY(rotX(v, q.flip * D), q.cart * D), q.yaw * D);
    for (const k of keys) J[k] = turn(J[k]);
    face = turn(face); fwd = turn(fwd);
    let low = 1e9; for (const k of keys) low = Math.min(low, J[k][2] - (k.startsWith('toe') || k.startsWith('ank') ? .3 : k.startsWith('ha') ? .9 : k.startsWith('knee') ? 1 : k === 'head' ? 2.6 : .6));
    for (const k of keys) J[k] = [J[k][0], J[k][1], J[k][2] - low + (q.air || 0)];
    J.face = [face[0], face[1]]; J.fwd = [fwd[0], fwd[1]]; J.mouth = q.m > .5;
    return J;
  }

  // ---------- The celebrations ----------
  // [time, pose] keyframes; values between are eased. `peak`: the moment shown on a still card.
  // `prop`: 'flag' (a corner flag beside you), 'post' (a goalpost behind you), 'ball' (held), 'hearts'.
  const R = (t, o) => [t, o];
  // A run in: n strides from t0 to t1 travelling from x0 to x1 (facing yaw).
  function run(t0, t1, x0, x1, yaw, n = 4, extra = {}) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n, st = i % 2 ? 1 : -1;
      out.push(R(t0 + (t1 - t0) * k, { yaw, x: x0 + (x1 - x0) * k, p: 12, lA: [st * 38, 4, st > 0 ? 55 : 15], lB: [-st * 38, 4, st > 0 ? 15 : 55], aA: [-st * 40, 12, 70], aB: [st * 40, 12, 70], ...extra }));
    }
    return out;
  }
  const UPV = [10, 150, 6], WIDE = [10, 88, 6], DOWN = [6, 12, 14];
  const ANIMS = {
    'Knee slide': { peak: 1.4, keys: [...run(0, .6, -26, -14, -70), R(.75, { yaw: -70, x: -11, p: -6, lA: [10, 8, 95], lB: [-4, 8, 100], aA: [30, 70, 10], aB: [30, 70, 10], m: 1 }),
      R(1.5, { yaw: -65, x: 4, p: -28, hp: 24, lA: [0, 10, 100], lB: [-6, 10, 104], aA: [20, 95, 6], aB: [20, 95, 6], m: 1 }), R(2.1, { yaw: -50, x: 7, p: -30, hp: 28, lA: [0, 10, 100], lB: [-6, 10, 104], aA: [10, 140, 6], aB: [10, 140, 6], m: 1 }), R(3, { yaw: -35, x: 7, p: -26, hp: 22, lA: [0, 10, 100], lB: [-6, 10, 104], aA: [10, 145, 6], aB: [10, 145, 6], m: 1 })] },
    'Backflip': { peak: 1.15, keys: [...run(0, .45, -16, -8, -90, 3), R(.62, { yaw: -90, x: -6, p: 22, lA: [60, 4, 100], lB: [60, 4, 100], aA: [-50, 8, 10], aB: [-50, 8, 10] }),
      R(.8, { yaw: -90, x: -5, air: 4, flip: 40, p: 0, aA: [170, 8, 0], aB: [170, 8, 0], lA: [10, 4, 10], lB: [10, 4, 10] }), R(1.05, { yaw: -90, x: -3, air: 9, flip: 150, lA: [110, 6, 140], lB: [110, 6, 140], aA: [90, 10, 80], aB: [90, 10, 80] }),
      R(1.3, { yaw: -90, x: -1, air: 7, flip: 270, lA: [100, 6, 120], lB: [100, 6, 120], aA: [90, 10, 60], aB: [90, 10, 60] }), R(1.55, { yaw: -90, x: 0, air: 0, flip: 360, p: 25, lA: [55, 6, 95], lB: [55, 6, 95], aA: [60, 20, 20], aB: [60, 20, 20] }),
      R(1.95, { yaw: -60, x: 0, flip: 360, p: -6, hp: 12, aA: UPV, aB: UPV, m: 1 }), R(3, { yaw: -40, x: 0, flip: 360, p: -8, hp: 14, aA: [10, 155, 4], aB: [10, 155, 4], m: 1 })] },
    'Arms wide': { peak: 1.3, keys: [...run(0, .55, -14, -3, -30, 3), R(.8, { yaw: -15, x: -1, p: -4, aA: [10, 60, 10], aB: [10, 60, 10], m: 1 }), R(1.3, { yaw: 0, x: 0, p: -10, hp: 14, aA: WIDE, aB: WIDE, m: 1 }),
      R(2.1, { yaw: 15, x: 0, p: -12, hp: 18, r: 4, aA: [10, 95, 4], aB: [10, 95, 4], m: 1 }), R(3, { yaw: 0, x: 0, p: -12, hp: 18, r: -3, aA: [10, 98, 4], aB: [10, 98, 4], m: 1 })] },
    'Heart hands': { peak: 1.2, prop: 'hearts', keys: [R(0, { yaw: -20, aA: DOWN, aB: DOWN }), R(.6, { yaw: -8, hA: 'heart', hB: 'heart' }), R(1.2, { yaw: 0, hp: 6, hA: 'heart', hB: 'heart' }),
      R(1.9, { yaw: 0, hp: 8, p: -4, hA: [.55, 3.6, 8], hB: [.55, 3.6, 8] }), R(2.5, { yaw: 12, hp: 6, hA: 'heart', hB: 'heart' }), R(3, { yaw: 0, hp: 6, hA: 'heart', hB: 'heart' })] },
    'Corner-flag dance': { peak: .9, prop: 'flag', keys: Array.from({ length: 9 }, (_, i) => { const st = i % 2 ? 1 : -1; return R(i * .36, { yaw: -25, x: -3, r: st * 10, p: 4, lA: [st > 0 ? 30 : 4, 8, st > 0 ? 55 : 18], lB: [st < 0 ? 30 : 4, 8, st < 0 ? 55 : 18], aA: st > 0 ? [150, 30, 30] : [40, 50, 80], aB: st < 0 ? [150, 30, 30] : [40, 50, 80], m: 1 }); }) },
    'Calm shrug': { peak: 1.1, keys: [R(0, { yaw: -10, aA: DOWN, aB: DOWN }), R(.6, { yaw: 0, hr: 10, aA: [16, 24, 95], aB: [16, 24, 95], tA: [.9, .8, .2], tB: [.9, .8, .2], p: -3 }), R(1.1, { yaw: 0, hr: 12, aA: [20, 28, 100], aB: [20, 28, 100], tA: [.9, .8, .2], tB: [.9, .8, .2], p: -4 }),
      R(1.7, { yaw: 5, hr: -4, aA: DOWN, aB: DOWN }), R(2.3, { yaw: 5, hr: -12, aA: [20, 28, 100], aB: [20, 28, 100], tA: [.9, .8, .2], tB: [.9, .8, .2], p: -4 }), R(3, { yaw: 0, hr: -10, aA: [18, 26, 96], aB: [18, 26, 96], tA: [.9, .8, .2], tB: [.9, .8, .2] })] },
    'Jump and spin': { peak: 1.5, keys: [...run(0, .5, -14, -4, -40, 3), R(.68, { yaw: -20, x: -2, p: 18, lA: [55, 8, 95], lB: [55, 8, 95], aA: [-30, 20, 30], aB: [-30, 20, 30] }),
      R(.85, { yaw: 30, x: -1, air: 6, aA: [40, 30, 120], aB: [40, 30, 120], tA: 'chest', tB: 'chest', lA: [20, 4, 40], lB: [10, 4, 30] }), R(1.15, { yaw: 220, x: 0, air: 8, aA: [40, 30, 120], aB: [40, 30, 120], tA: 'chest', tB: 'chest', lA: [30, 4, 60], lB: [20, 4, 50] }),
      R(1.4, { yaw: 360, x: 0, air: 0, p: 10, lA: [25, 18, 45], lB: [25, 18, 45], aA: [10, 40, 10], aB: [10, 40, 10] }), R(1.75, { yaw: 360, p: -10, hp: 16, lA: [4, 20, 6], lB: [4, 20, 6], aA: [4, 38, 4], aB: [4, 38, 4], m: 1 }), R(3, { yaw: 360, p: -12, hp: 18, lA: [4, 20, 6], lB: [4, 20, 6], aA: [4, 40, 4], aB: [4, 40, 4], m: 1 })] },
    'Point to the sky': { peak: 1.3, keys: [R(0, { yaw: -25, aA: DOWN, aB: DOWN }), R(.7, { yaw: -12, hp: 20, aA: [165, 18, 8], aB: DOWN }), R(1.3, { yaw: -5, hp: 34, p: -6, aA: [172, 14, 4], aB: [172, 14, 4] }),
      R(2.1, { yaw: 5, hp: 36, p: -8, aA: [175, 12, 4], aB: [175, 12, 4] }), R(3, { yaw: 0, hp: 30, p: -6, aA: [170, 14, 6], aB: [170, 14, 6] })] },
    // Legends' celebrations (D43)
    'Samba dance': { peak: .95, keys: Array.from({ length: 10 }, (_, i) => { const st = i % 2 ? 1 : -1; return R(i * .32, { yaw: st * 12, x: st * 1.5, r: st * 8, p: 6, lA: [st > 0 ? 40 : 6, 10, st > 0 ? 70 : 20], lB: [st < 0 ? 40 : 6, 10, st < 0 ? 70 : 20], aA: [60, 30, st > 0 ? 100 : 60], aB: [60, 30, st < 0 ? 100 : 60], tA: 'chest', tB: 'chest', hr: st * 6, m: 1 }); }) },
    'Hang loose': { peak: 1, keys: [R(0, { yaw: -15, aA: DOWN, aB: DOWN }), ...Array.from({ length: 8 }, (_, i) => R(.5 + i * .3, { yaw: -5, hp: 8, aA: [100, 20 + (i % 2) * 14, 40], tA: 'up', aB: [40, 18, 110], tB: 'chest', r: (i % 2 ? 4 : -4), m: 1 }))] },
    'Lean on the post': { peak: 1.6, prop: 'post', keys: [R(0, { yaw: -60, x: 3, aA: DOWN, aB: DOWN }), R(.9, { yaw: -60, x: 1, flip: 8, hA: 'crossLo', hB: 'crossHi', lA: [6, -6, 4], lB: [-4, 10, 4] }),
      R(1.6, { yaw: -55, x: 0, flip: 12, hp: 6, hA: 'crossLo', hB: 'crossHi', lA: [10, -10, 6], lB: [-6, 12, 4] }), R(3, { yaw: -45, x: 0, flip: 12, hp: 8, hA: 'crossLo', hB: 'crossHi', lA: [10, -10, 6], lB: [-6, 12, 4] })] },
    'Statue pose': { peak: 1.5, keys: [...run(0, .5, -16, -7, -25, 3), R(.7, { yaw: -20, x: -5, p: -6, lA: [10, 10, 95], lB: [0, 10, 100], aA: [20, 60, 10], aB: [20, 60, 10] }),
      R(1.2, { yaw: -10, x: 0, p: -10, hp: 10, lA: [0, 10, 100], lB: [-4, 10, 102], aA: [8, 82, 4], aB: [8, 82, 4] }), R(3, { yaw: -10, x: 0, p: -10, hp: 10, lA: [0, 10, 100], lB: [-4, 10, 102], aA: [8, 82, 4], aB: [8, 82, 4] })] },
    'Spin and land': { peak: 1.6, keys: [...run(0, .5, 4, 2, 180, 3), R(.68, { yaw: 180, x: 2, p: 16, lA: [50, 8, 90], lB: [50, 8, 90], aA: [-20, 20, 20], aB: [-20, 20, 20] }),
      R(.95, { yaw: 230, x: 1.5, air: 8, aA: [20, 30, 40], aB: [20, 30, 40], lA: [20, 4, 30], lB: [20, 4, 30] }), R(1.2, { yaw: 320, x: .5, air: 5, aA: [10, 40, 20], aB: [10, 40, 20], lA: [15, 10, 20], lB: [15, 10, 20] }),
      R(1.4, { yaw: 360, x: 0, air: 0, p: 8, lA: [30, 22, 55], lB: [30, 22, 55], aA: [10, 30, 10], aB: [10, 30, 10] }), R(1.6, { yaw: 360, p: -6, hp: 10, lA: [6, 24, 10], lB: [6, 24, 10], aA: [-6, 34, 4], aB: [-6, 34, 4], m: 1 }), R(3, { yaw: 360, p: -8, hp: 12, lA: [6, 24, 10], lB: [6, 24, 10], aA: [-8, 36, 4], aB: [-8, 36, 4], m: 1 })] },
    'Calm down': { peak: 1.1, keys: [R(0, { yaw: -15, aA: DOWN, aB: DOWN }), ...Array.from({ length: 7 }, (_, i) => R(.45 + i * .36, { yaw: -5 + (i % 3) * 5, hp: i % 2 ? -6 : 0, p: 4, aA: [50, 22, i % 2 ? 40 : 70], aB: [50, 22, i % 2 ? 40 : 70], tA: 'down', tB: 'down' }))] },
    'Badge thump': { peak: 1.05, keys: [...run(0, .5, -12, -3, -30, 3), R(.75, { yaw: -10, x: -1, aA: [20, 60, 10], hB: [-.6, 4.6, 6.4] }), R(.95, { yaw: -5, x: 0, aA: [20, 70, 10], hB: 'badge', m: 1 }),
      R(1.2, { yaw: -5, aA: [20, 70, 10], hB: [-.6, 4.6, 6.4], m: 1 }), R(1.4, { yaw: -5, aA: [20, 74, 10], hB: 'badge', p: -6, hp: 14, m: 1 }), R(3, { yaw: 0, aA: [24, 80, 10], hB: 'badge', p: -8, hp: 16, m: 1 })] },
    'Roar to the crowd': { peak: 1.2, keys: [R(0, { yaw: -10, aA: DOWN, aB: DOWN }), R(.6, { yaw: 0, p: 8, aA: [6, 85, 80], aB: [6, 85, 80], tA: 'up', tB: 'up', lA: [10, 16, 20], lB: [10, 16, 20], m: 1 }),
      ...Array.from({ length: 6 }, (_, i) => R(1 + i * .33, { yaw: 0, p: 14, r: i % 2 ? 3 : -3, hp: 10, aA: [4, 90, 100], aB: [4, 90, 100], tA: 'up', tB: 'up', lA: [14, 18, 28], lB: [14, 18, 28], m: 1 }))] },
    'Quiet walk': { peak: 1.6, keys: [...Array.from({ length: 7 }, (_, i) => { const st = i % 2 ? 1 : -1; return R(i * .4, { yaw: -90, x: -10 + i * 2.2, hp: -8, p: 2, lA: [st * 22, 4, st > 0 ? 25 : 8], lB: [-st * 22, 4, st > 0 ? 8 : 25], aA: [-st * 16, 10, 20], aB: [st * 16, 10, 20] }); }), R(3, { yaw: -60, x: 4, hp: 4, aA: [120, 20, 30], aB: DOWN })] },
    'Kiss the ball': { peak: 1.3, prop: 'ball', keys: [R(0, { yaw: -15, hA: [.9, 3.4, 5], hB: [.9, 3.4, 5] }), R(.8, { yaw: -10, hA: 'face', hB: 'face', hp: -4 }),
      R(1.3, { yaw: -5, p: 6, hp: -10, hA: 'face', hB: 'face' }), R(2, { yaw: 0, hp: 20, hA: [.9, 1.6, 13.4], hB: [.9, 1.6, 13.4], m: 1 }), R(3, { yaw: 0, hp: 22, hA: [.9, 1.4, 13.6], hB: [.9, 1.4, 13.6], m: 1 })] },
    // The Celebrate tree (D45)
    'Cup the ear': { peak: 1.2, keys: [...run(0, .5, -12, -3, -35, 3), R(.85, { yaw: -15, x: -1, r: 8, hr: -10, hA: 'ear', aB: DOWN }), R(1.2, { yaw: -5, x: 0, r: 12, hr: -14, p: -4, hA: 'ear', aB: [10, 30, 20] }),
      R(2.2, { yaw: 10, r: 14, hr: -16, hA: 'ear', aB: [10, 34, 20] }), R(3, { yaw: 0, r: 12, hr: -14, hA: 'ear', aB: [10, 30, 20] })] },
    'Shush': { peak: 1.1, keys: [...run(0, .5, -12, -2, -30, 3), R(.8, { yaw: -8, x: 0, hB: 'mouth', aA: DOWN }), R(1.1, { yaw: -4, p: 4, hp: -2, hB: 'mouth', aA: DOWN }),
      R(2.2, { yaw: 14, p: 4, hB: 'mouth', aA: DOWN }), R(3, { yaw: 0, p: 4, hB: 'mouth', aA: DOWN })] },
    'Robot': { peak: .9, step: true, keys: [R(0, { yaw: 0, aA: DOWN, aB: DOWN }), R(.4, { yaw: 0, aA: [90, 0, 90], tA: 'up', aB: DOWN }), R(.8, { yaw: 0, w: 25, aA: [90, 0, 90], tA: 'up', aB: [90, 0, 90], tB: 'down' }),
      R(1.2, { yaw: 0, w: -25, hr: 12, aA: [0, 90, 90], tA: 'up', aB: [90, 0, 90], tB: 'down' }), R(1.6, { yaw: 0, w: -25, hr: -12, aA: [0, 90, 90], tA: 'down', aB: [0, 90, 90], tB: 'up' }), R(2, { yaw: 0, w: 0, aA: [90, 0, 0], aB: [90, 0, 0] }),
      R(2.4, { yaw: 0, w: 20, aA: [90, 0, 90], tA: 'up', aB: [90, 0, 90], tB: 'up' }), R(2.8, { yaw: 0, w: 0, aA: [0, 90, 90], tA: 'up', aB: [0, 90, 90], tB: 'up' })] },
    'Airplane': { peak: 1.1, keys: [R(0, { yaw: -60, x: -14, p: 14, aA: [10, 90, 0], aB: [10, 90, 0], lA: [30, 4, 50], lB: [-30, 4, 15] }), R(.5, { yaw: -40, x: -8, p: 14, cart: -14, aA: [10, 90, 0], aB: [10, 90, 0], lA: [-30, 4, 15], lB: [30, 4, 50] }),
      R(1.1, { yaw: -10, x: -1, p: 12, cart: -18, aA: [10, 92, 0], aB: [10, 92, 0], lA: [30, 4, 50], lB: [-30, 4, 15], m: 1 }), R(1.7, { yaw: 30, x: 4, p: 12, cart: 16, aA: [10, 92, 0], aB: [10, 92, 0], lA: [-30, 4, 15], lB: [30, 4, 50], m: 1 }),
      R(2.3, { yaw: 60, x: 8, p: 12, cart: 18, aA: [10, 92, 0], aB: [10, 92, 0], lA: [30, 4, 50], lB: [-30, 4, 15], m: 1 }), R(3, { yaw: 20, x: 9, p: 4, cart: 0, aA: [10, 90, 0], aB: [10, 90, 0], m: 1 })] },
    'Front flip': { peak: 1.1, keys: [...run(0, .45, -16, -8, -90, 3), R(.62, { yaw: -90, x: -6, p: 30, lA: [60, 4, 100], lB: [60, 4, 100], aA: [-40, 8, 10], aB: [-40, 8, 10] }),
      R(.82, { yaw: -90, x: -4, air: 5, flip: -50, aA: [120, 8, 30], aB: [120, 8, 30], lA: [30, 4, 40], lB: [30, 4, 40] }), R(1.05, { yaw: -90, x: -1, air: 9, flip: -170, lA: [115, 6, 140], lB: [115, 6, 140], aA: [100, 10, 90], aB: [100, 10, 90] }),
      R(1.3, { yaw: -90, x: 1, air: 6, flip: -290, lA: [90, 6, 110], lB: [90, 6, 110], aA: [80, 10, 50], aB: [80, 10, 50] }), R(1.5, { yaw: -90, x: 2, flip: -360, p: 24, lA: [50, 6, 90], lB: [50, 6, 90], aA: [60, 20, 20], aB: [60, 20, 20] }),
      R(1.9, { yaw: -60, x: 2, flip: -360, p: -6, hp: 12, aA: UPV, aB: UPV, m: 1 }), R(3, { yaw: -40, x: 2, flip: -360, p: -8, hp: 14, aA: [10, 155, 4], aB: [10, 155, 4], m: 1 })] },
    'Salute': { peak: 1.2, keys: [R(0, { yaw: -20, aA: DOWN, aB: DOWN }), R(.6, { yaw: -8, lA: [0, 2, 0], lB: [0, 2, 0], aA: [4, 8, 4], hB: 'brow', hp: 4 }), R(1.2, { yaw: -4, lA: [0, 2, 0], lB: [0, 2, 0], aA: [2, 6, 2], hB: 'brow', hp: 6 }),
      R(2.4, { yaw: -4, lA: [0, 2, 0], lB: [0, 2, 0], aA: [2, 6, 2], hB: 'brow', hp: 6 }), R(3, { yaw: 0, aA: [2, 6, 2], aB: [30, 40, 60] })] },
    'Fist pump': { peak: .85, keys: [R(0, { yaw: -25, aA: DOWN, aB: DOWN }), ...Array.from({ length: 6 }, (_, i) => R(.4 + i * .42, { yaw: -15 + i * 4, p: i % 2 ? 14 : -4, air: i % 2 ? 0 : 1.5, lA: [i % 2 ? 30 : 6, 10, i % 2 ? 55 : 6], lB: [i % 2 ? 30 : 6, 10, i % 2 ? 55 : 6], aA: i % 2 ? [30, 22, 140] : [110, 20, 100], tA: 'up', aB: [30, 25, 60], m: 1 }))] },
    'Take a bow': { peak: 1.4, keys: [R(0, { yaw: -90, aA: DOWN, aB: DOWN }), R(.7, { yaw: -90, hA: 'belly', aB: [20, 60, 10] }), R(1.4, { yaw: -90, p: 62, hp: -10, hA: 'belly', aB: [-10, 70, 10] }),
      R(2.1, { yaw: -90, p: 62, hp: -10, hA: 'belly', aB: [-10, 70, 10] }), R(2.7, { yaw: -60, p: 0, hp: 10, aA: UPV, aB: UPV, m: 1 }), R(3, { yaw: -50, hp: 12, aA: UPV, aB: UPV, m: 1 })] },
    'Belly slide': { peak: 1.2, keys: [...run(0, .5, -24, -14, -90, 3), R(.7, { yaw: -90, x: -11, flip: -40, p: 20, aA: [150, 10, 10], aB: [150, 10, 10], lA: [-10, 4, 20], lB: [-20, 4, 30] }),
      R(.95, { yaw: -90, x: -7, flip: -82, aA: [175, 10, 4], aB: [175, 10, 4], lA: [-10, 4, 20], lB: [-10, 4, 30], hp: 30, m: 1 }), R(1.9, { yaw: -90, x: 5, flip: -84, aA: [178, 14, 4], aB: [178, 14, 4], lA: [-10, 4, 30], lB: [-10, 4, 40], hp: 34, m: 1 }),
      R(3, { yaw: -90, x: 6, flip: -84, aA: [170, 40, 4], aB: [170, 40, 4], lA: [-10, 4, 60], lB: [-10, 4, 70], hp: 36, m: 1 })] },
    'Cartwheel': { peak: 1.1, keys: [R(0, { yaw: 0, x: -14, aA: [10, 150, 0], aB: [10, 150, 0], lA: [0, 10, 0], lB: [0, 10, 0] }), R(.4, { yaw: 0, x: -12, cart: 40, aA: [6, 155, 0], aB: [6, 155, 0], lA: [0, 36, 0], lB: [0, 36, 0] }),
      R(.8, { yaw: 0, x: -6, cart: 150, aA: [6, 160, 0], aB: [6, 160, 0], lA: [0, 40, 0], lB: [0, 40, 0] }), R(1.2, { yaw: 0, x: 0, cart: 260, aA: [6, 160, 0], aB: [6, 160, 0], lA: [0, 40, 0], lB: [0, 40, 0] }),
      R(1.6, { yaw: 0, x: 5, cart: 360, aA: [6, 155, 0], aB: [6, 155, 0], lA: [0, 20, 0], lB: [0, 20, 0] }), R(2.1, { yaw: 0, x: 6, cart: 360, p: -6, hp: 14, aA: UPV, aB: UPV, lA: [0, 8, 0], lB: [0, 8, 0], m: 1 }), R(3, { yaw: 0, x: 6, cart: 360, p: -8, hp: 16, aA: UPV, aB: UPV, m: 1 })] },
    'Moonwalk': { peak: 1.2, keys: [...Array.from({ length: 8 }, (_, i) => { const st = i % 2 ? 1 : -1; return R(i * .36, { yaw: -90, x: 9 - i * 2.2, p: -2, lA: [st > 0 ? 18 : -4, 4, st > 0 ? 40 : 0], lB: [st < 0 ? 18 : -4, 4, st < 0 ? 40 : 0], hA: 'head', aB: [-20, 14, 30] }); }), R(3, { yaw: -50, x: -8, hA: 'head', aB: [10, 60, 10], m: 1 })] },
    'Point to the fans': { peak: 1.2, keys: [...run(0, .5, -12, -3, -30, 3), R(.8, { yaw: -10, x: -1, aA: [90, 14, 4], aB: [90, 14, 4], m: 1 }), ...Array.from({ length: 5 }, (_, i) => R(1.1 + i * .38, { yaw: i % 2 ? 12 : -12, air: i % 2 ? 1.4 : 0, p: -4, aA: [92, i % 2 ? 24 : 6, 4], aB: [92, i % 2 ? 6 : 24, 4], m: 1 }))] }
  };
  const has = id => !!ANIMS[id];
  const list = () => Object.keys(ANIMS);
  const ease = u => u * u * (3 - 2 * u);
  // The pose at time t (held at the last keyframe).
  function poseAt(id, t) {
    const a = ANIMS[id] || ANIMS['Arms wide'], k = a.keys;
    let i = 0; while (i < k.length - 1 && k[i + 1][0] <= t) i++;
    const A = { ...NEUTRAL, ...k[i][1] }, B = { ...NEUTRAL, ...(k[i + 1] || k[i])[1] };
    const span = (k[i + 1] ? k[i + 1][0] : k[i][0]) - k[i][0], u = span > 0 ? Math.max(0, Math.min(1, (t - k[i][0]) / span)) : 0, e = a.step ? (u < .35 ? 0 : 1) : ease(u);
    const q = {};
    const hand = v => typeof v === 'string' ? HANDS[v] : Array.isArray(v) ? { at: v, pole: [1, -.2, -1] } : null;
    for (const S of ['A', 'B']) {
      const x = hand(A['h' + S]), y = hand(B['h' + S]);
      q['w' + S] = (x ? 1 - e : 0) + (y ? e : 0);
      q['h' + S] = x && y ? { at: x.at.map((v, j) => v + (y.at[j] - v) * e), pole: x.pole.map((v, j) => v + (y.pole[j] - v) * e) } : x || y;
    }
    for (const key in NEUTRAL) {
      if (key === 'hA' || key === 'hB') continue;
      const x = A[key], y = B[key];
      q[key] = Array.isArray(x) && !key.startsWith('t') ? x.map((v, j) => v + (y[j] - v) * e) : typeof x === 'number' ? x + (y - x) * e : e < .5 ? x : y;
    }
    return q;
  }
  // Joint positions at time t, quantised to 15 frames a second so frames can be kept.
  function frame(id, t) {
    const ft = Math.round(t * 15) / 15, q = poseAt(id, ft);
    return { J: body(q), q, key: id + '@' + ft.toFixed(3) };
  }

  // ---------- Drawing ----------
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const k01 = u => Math.max(0, Math.min(1, u));
  function sparkle(g, x, y, r, color) {
    if (r <= 0) return;
    g.fillStyle = color; g.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i % 2 ? r * .22 : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
    g.closePath(); g.fill();
  }
  function heart(g, x, y, s, color) {
    g.fillStyle = color;
    const px = [[1, 0], [2, 0], [4, 0], [5, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [2, 4], [3, 4], [4, 4], [3, 5]];
    for (const [a, b] of px) g.fillRect(Math.round(x + (a - 3) * s), Math.round(y + (b - 3) * s), Math.ceil(s), Math.ceil(s));
  }
  // The player and a prop, feet at (fx, fy), each unit s × u pixels.
  function figure(g, A, id, t, fx, fy, look, kit, acc, u, s, still) {
    const { J, q, key } = frame(id, t), a = ANIMS[id] || {}, unit = u * s;
    const X = fx + q.x * unit, sx = v => X + v[0] * unit, sy = v => fy + (v[1] * .5 - v[2]) * unit;
    // Shadow, smaller and fainter the higher you are.
    const lift = Math.max(0, Math.min(...['ankA', 'ankB', 'kneeA', 'kneeB', 'hipA', 'head'].map(k => J[k][2]))) ;
    g.fillStyle = `rgba(0, 0, 0, ${.28 - Math.min(.18, lift * .02)})`; g.beginPath(); g.ellipse(X, fy + 2, (9 - Math.min(5, lift * .4)) * unit, 2.2 * unit, 0, 0, Math.PI * 2); g.fill();
    if (a.prop === 'post') { g.fillStyle = '#f4f2e8'; g.fillRect(X - 4.6 * unit, fy - 26 * unit, 1.6 * unit, 27 * unit); g.fillStyle = '#c9c7bc'; g.fillRect(X - 3.4 * unit, fy - 26 * unit, .4 * unit, 27 * unit); }
    if (a.prop === 'flag') {
      const px = X + 10 * unit; g.fillStyle = '#e6e2d0'; g.fillRect(px, fy - 20 * unit, .8 * unit, 21 * unit);
      const wave = still ? 0 : Math.sin(t * 9) * 1.2 * unit; g.fillStyle = '#e0483a'; g.beginPath(); g.moveTo(px + .8 * unit, fy - 20 * unit); g.lineTo(px + 6 * unit, fy - 18.5 * unit + wave); g.lineTo(px + .8 * unit, fy - 16.5 * unit); g.closePath(); g.fill();
    }
    if (A && A.player) {
      const prev = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
      A.player(g, X, fy, key, J, look, kit, u, s, acc || {});
      g.imageSmoothingEnabled = prev;
    }
    if (a.prop === 'ball') {
      const m = [(J.haA[0] + J.haB[0]) / 2, (J.haA[1] + J.haB[1]) / 2, (J.haA[2] + J.haB[2]) / 2 + .6], bx = sx(m), by = sy(m), r = 1.9 * unit;
      g.fillStyle = '#f8f7f2'; g.beginPath(); g.arc(bx, by, r, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#252921'; g.lineWidth = Math.max(1, unit * .3); g.stroke();
      g.fillStyle = '#252921'; g.fillRect(Math.round(bx - r * .3), Math.round(by - r * .3), Math.ceil(r * .6), Math.ceil(r * .6));
    }
    if (a.prop === 'hearts' && t > .9) for (let i = 0; i < (still ? 3 : 5); i++) {
      const life = still ? .5 + i * .15 : ((t - .9) * .6 + i * .22) % 1, hx = sx(J.haA) + (rnd(i) - .5) * 30 * s + Math.sin(life * 6 + i) * 4 * s, hy = sy(J.haA) - life * 60 * s;
      g.globalAlpha = 1 - life; heart(g, hx, hy, 1.2 * s, i % 2 ? '#e0483a' : '#f07a8a'); g.globalAlpha = 1;
    }
    return J;
  }
  // A small looping preview (the skill trees): a little pitch with the player in your kit.
  function preview(g, S, id, x, y, w, h, t, look, kit, acc, still) {
    const { A } = S;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = '#1f3a2c'; g.fillRect(x, y, w, h);
    g.fillStyle = '#2b4c3a'; for (let i = 0; i < w; i += 16) g.fillRect(x + i, y + h * .55, 8, h);
    g.fillStyle = '#26303a'; g.fillRect(x, y, w, h * .34);
    for (let i = 0; i < 40; i++) { g.fillStyle = ['#3a4558', '#4a3f52', '#3f5058'][i % 3]; g.fillRect(Math.round(x + rnd(i) * w), Math.round(y + 3 + rnd(i + 40) * (h * .34 - 6)), 2, 2); }
    const tt = still ? (ANIMS[id] || {}).peak || 1.2 : Math.min(3, t % 3.6);
    figure(g, A, id, tt, x + w / 2, y + h - 7, look, kit, acc, h >= 110 ? 3 : 2, 1, !!still);
    g.restore();
  }
  // The full-screen scene after your goal.
  function draw(g, m, S) {
    const c = m.celeb;
    if (!c) return;
    const { A } = S, t = c.t, me = m.me;
    const fade = c.still ? 1 : t < IN ? k01(t / IN) : t > c.T - OUT ? 1 - k01((t - (c.T - OUT)) / OUT) : 1;
    g.save();
    g.globalAlpha = fade;
    // The stand behind the goal line, then the boards and the grass.
    const sky = g.createLinearGradient(0, 0, 0, 170); sky.addColorStop(0, m.night ? '#0d1422' : '#1e2a3c'); sky.addColorStop(1, m.night ? '#1b2333' : '#2c3a4e');
    g.fillStyle = sky; g.fillRect(0, 0, W, 170);
    const tones = ['#2b3550', '#3a3346', '#2f4048', '#463a3a', '#353a52', '#4a4038'];
    for (let i = 0; i < 520; i++) {
      const row = Math.floor(rnd(i + 900) * 9), x = rnd(i) * W, y = 26 + row * 15 + rnd(i + 3) * 4, jump = c.still ? 0 : Math.max(0, Math.sin(t * 8 + i * 1.7)) * 3;
      g.fillStyle = i % 9 === 0 ? m.kits[0][0] : i % 13 === 0 ? m.kits[0][1] : tones[i % 6]; g.fillRect(Math.round(x), Math.round(y - jump), 4, 4);
    }
    // Scarves held up in your colours.
    for (let i = 0; i < 12; i++) { const x = 30 + i * 52 + rnd(i) * 20, y = 60 + rnd(i + 5) * 70, wv = c.still ? 0 : Math.sin(t * 6 + i) * 2; g.fillStyle = m.kits[0][0]; g.fillRect(x, y + wv, 16, 3); g.fillStyle = m.kits[0][1]; g.fillRect(x + 4, y + wv, 3, 3); g.fillRect(x + 10, y + wv, 3, 3); }
    if (!c.still) { const f = Math.floor(t * 18); for (let i = 0; i < 9; i++) { const j = i + f * 9; sparkle(g, rnd(j) * W, 24 + rnd(j + 3) * 140, 2 + rnd(j + 5) * 4, '#ffffff'); } }
    g.fillStyle = '#16202a'; g.fillRect(0, 160, W, 26);
    const boards = ['#f2c94c', '#2f6b5e', '#cf3f36', '#3a5ba0'];
    for (let i = 0; i < 8; i++) { g.fillStyle = boards[(i + Math.floor(c.still ? 0 : t * 1.5)) % 4]; g.fillRect(i * 80, 164, 78, 18); S.text(['GOAL!', 'STRIKER', 'GOAL!', 'FOOTBALL'][i % 4], i * 80 + 39, 177, { size: 9, color: '#16202a', align: 'center' }); }
    const grass = g.createLinearGradient(0, 186, 0, H); grass.addColorStop(0, '#3f7a4a'); grass.addColorStop(1, '#2d5e38');
    g.fillStyle = grass; g.fillRect(0, 186, W, H - 186);
    g.fillStyle = 'rgba(255, 255, 255, .05)'; for (let i = 0; i < 6; i++) g.fillRect(0, 186 + i * 30 + (i % 2) * 15, W, 15);
    g.fillStyle = 'rgba(255, 255, 255, .55)'; g.fillRect(0, 196, W, 2);
    // Light falling on the player.
    const glow = g.createRadialGradient(320, 280, 10, 320, 280, 220); glow.addColorStop(0, 'rgba(255, 244, 200, .22)'); glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
    g.fillStyle = glow; g.fillRect(0, 160, W, 200);
    // The player, painted at 3 pixels a unit and drawn twice as big (about 125 pixels tall).
    const at = c.still ? (ANIMS[c.id] || {}).peak || 1.2 : Math.max(0, t - IN * .5);
    figure(g, A, c.id, at, 320, 318, me.look, me.kit, me.acc, 3, 2, c.still);
    // Confetti in your colours.
    if (!c.still) for (let i = 0; i < 60; i++) {
      const life = (t * (.25 + rnd(i) * .3) + rnd(i + 7)) % 1, x = rnd(i + 11) * W + Math.sin(t * 3 + i) * 12, y = -10 + life * 380;
      g.fillStyle = i % 3 === 0 ? '#f8f7f2' : m.kits[0][i % 2]; g.fillRect(Math.round(x), Math.round(y), i % 2 ? 3 : 2, i % 2 ? 2 : 4);
    }
    // The name of it, and the score.
    const nameIn = c.still ? 1 : k01((t - .3) / .2);
    if (nameIn > 0) {
      g.globalAlpha = fade * nameIn;
      g.fillStyle = 'rgba(10, 14, 18, .6)'; g.fillRect(0, 194 - 0, 0, 0);
      S.text('GOAL!', 320, 44, { size: 13, color: '#f2c94c', align: 'center', shadow: '#16202a' });
      S.text(c.id.toUpperCase() + '!', 320, 78, { size: 30, color: '#f8f7f2', align: 'center', shadow: '#16202a', max: 600 });
      S.text(`${me.name} · ${c.min}' · ${m.plan.us.short || m.plan.us.name} ${m.score[0]}–${m.score[1]} ${m.plan.them.short || m.plan.them.name}`, 320, 100, { size: 11, color: '#f8f7f2cc', align: 'center', shadow: '#16202a', max: 600 });
    }
    g.globalAlpha = 1;
    if (!c.still && t > .3 && t < c.T - OUT) S.text('Tap or press Space to skip', W - 10, H - 10, { size: 8, color: '#f4f2e888', align: 'right' });
    g.restore();
  }
  const length = still => still ? STILL_T : T;
  return { ANIMS, has, list, poseAt, frame, body, draw, preview, length, NEUTRAL, T, STILL_T };
})();
if (typeof module !== 'undefined') module.exports = StrikerCelebrate;
