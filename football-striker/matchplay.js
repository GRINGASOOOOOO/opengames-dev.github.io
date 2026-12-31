/* Football Striker match day: a playable top-down match. You control your own
   player with a joystick, PASS, SHOOT and your equipped skill moves; teammates,
   opponents and keepers are run by a small AI. The pitch is about two screens
   long and scrolls with play; the radar shows the whole of it. */
const StrikerMatch = (() => {
  let S = null;
  // The goal (D52): GOAL is half its width, BAR the crossbar's height (38 and 24 before; a real goal to this
  // pitch's scale would be about 45 and 30).
  const PL = 1320, PWD = 840, M = 132, GOAL = 48, BAR = 30, HALF = 225;
  // Your team-mates' pace (D51): a little quicker than the same rating on the other side, and they run (MATE_RUN) to
  // a spot well away, up with an attack or back when it breaks down, and carry the ball at MATE_CARRY, not a jog.
  const MATE_PACE = 1.06, MATE_RUN = 1.12, MATE_BACK = 1, MATE_CARRY = 1;
  // How much slower the keeper is to a team-mate's shot within 4 s of your pass (D52), as b.slow.
  const ASSIST_SLOW = .22;
  const STAND = M - 44; // depth of the stands around the pitch (the rest is boards and run-off)
  const FW = PL + M * 2, FH = PWD + M * 2;
  const FORMATION = [[.04, .5], [.24, .14], [.2, .38], [.2, .62], [.24, .86], [.42, .5], [.54, .3], [.54, .7], [.76, .16], [.8, .5], [.76, .84]];
  const SLOT = { ST: 9, LW: 8, RW: 10, CAM: 6, CM: 7, CDM: 5, LB: 1, RB: 4, CB: 2 };
  // Squad numbers by formation slot, printed on the backs of shirts.
  const SHIRT_NUMBERS = [1, 3, 5, 4, 2, 6, 10, 8, 11, 9, 7];
  const JOY = { x: 70, y: 288, r: 42 };
  const PASS_BTN = { x: 536, y: 226, r: 24 }, SHOOT_BTN = { x: 482, y: 302, r: 27 }, CROSS_BTN = { x: 549, y: 296, r: 21 };
  const DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const rnd = Math.random;
  const GROUND = 1.15, AIR = .4, GRAV = 620;
  // The penalty area (inBox), the penalty spot, and how far a wall stands back from a free kick.
  const BOX_X = 206, BOX_Y = 252, SPOT = 139, WALL = 115;
  const REFS = ['A. Kovač', 'P. Lindahl', 'R. Mendes', 'J. Hartley', 'S. Okoye', 'T. Brunner', 'L. Ferraro', 'D. Ashcombe', 'M. Varela', 'K. Sato', 'E. Novik', 'C. Duarte'];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const close = (a, b) => { const x = hexRgb(a), y = hexRgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 90; };
  let field = null;

  // ---------- Setup ----------
  function init(s) { S = s; }
  // Slot by position: a striker leads the line, wingers go wide, a playmaker sits behind (slots as in SLOT).
  // The commentator says the name people use (Saka, Vinícius, João Pedro); the league credits the full name.
  const NAMED_SLOTS = { ST: [9, 6, 8, 10], W: [8, 10, 6, 9], CAM: [6, 7, 9], CM: [7, 6, 5] };
  function theirNames(list) {
    const out = {};
    for (const p of list) {
      const slot = (NAMED_SLOTS[p.pos] || NAMED_SLOTS.CM).find(k => !out[k]);
      if (slot != null) out[slot] = { say: p.key || p.name, full: p.name };
    }
    return out;
  }
  function create({ plan, career, kitUs, difficulty, nation, weather = 'sun', hot = false, fit = 1 }) {
    const { L, A } = S;
    const fx = L.effects(career), s = k => L.norm(career.stats[k]);
    const diff = { easy: -5, normal: 0, hard: 4 }[difficulty] || 0;
    const usR = L.teamStrength(career, plan.us), themR = plan.them.rating + diff;
    let kitThem = plan.them.colors;
    if (close(kitThem[0], kitUs[0])) kitThem = close(kitThem[1], kitUs[0]) ? (close('#f4f2e8', kitUs[0]) ? ['#252921', '#e07b39'] : ['#f4f2e8', '#252921']) : [kitThem[1], kitThem[0]];
    const gkUs = close('#b9d24a', kitThem[0]) ? ['#8fc1e3', '#252921'] : ['#b9d24a', '#252921'];
    const gkThem = close('#e07b39', kitUs[0]) ? ['#d94f8a', '#252921'] : ['#e07b39', '#252921'];
    const rng = L.seeded([...String(plan.them.id) + plan.us.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7));
    const names = L.TEAMMATES.slice().sort(() => rng() - .5);
    // The other side's named forwards (D48): real players in the slots that suit them; the rest go by number.
    const theirs = theirNames(L.PEOPLE.players(plan.them.id));
    const mySlot = SLOT[career.playPos];
    const players = [];
    for (const team of [0, 1]) FORMATION.forEach((_, slot) => {
      const human = team === 0 && slot === mySlot;
      const r = (team ? themR : usR + (human ? 0 : fx.mateRating || 0)) + (rng() * 6 - 3);
      players.push({
        team, slot, gk: slot === 0, human, r, x: 0, y: 0, vx: 0, vy: 0, dir: team ? 'left' : 'right', anim: 0, stun: 0, cd: 0, think: 0,
        speed: human ? (114 + (s('sprintSpeed') * .6 + s('acceleration') * .4) * 50) * (1 + (fx.tapPower || 0)) : (128 + (r - 60) * 1.5) * (team ? 1 : MATE_PACE),
        look: human ? career.look : { ...StrikerWorld.randomLook(rng), number: SHIRT_NUMBERS[slot] }, acc: human ? S.equippedAcc() : {},
        kit: slot === 0 ? (team ? gkThem : gkUs) : team ? kitThem : kitUs,
        name: human ? career.name.split(' ').pop() : team ? theirs[slot]?.say || '' : names[slot], full: team ? theirs[slot]?.full : undefined
      });
    });
    const me = players.find(p => p.human);
    const role = plan.role, entry = role === 'Starter' ? 0 : role === 'Rotation' ? 60 : 75;
    const score = [0, 0];
    if (entry) { const [a, b] = L.simScore(usR, themR, rng, .72 * entry / 90); score[0] = plan.isHome ? a : b; score[1] = plan.isHome ? b : a; }
    const m = {
      plan, fx, nation, usR, themR, players, me, entry, score, kits: [kitUs, kitThem],
      my: { pass: (s('shortPass') * .6 + s('vision') * .4), shoot: s('finishing'), power: s('shotPower'), long: s('longShots'), drib: (s('ballControl') + s('flair') + s('agility')) / 3, ctrl: s('ballControl'), agility: s('agility'), flair: s('flair'), tackle: (s('tackling') + s('footballIQ')) / 2, strength: s('strength'), stamina: s('stamina'), cross: s('crossing') },
      ball: { x: PL / 2, y: PWD / 2, z: 0, vx: 0, vy: 0, vz: 0, owner: null, last: null, lastTeam: -1, noPick: null, noPickT: 0, intended: null, type: '' },
      phase: 'pre', half: entry >= 45 ? 2 : 1, clock: entry ? (entry - (entry >= 45 ? 45 : 0)) / 45 * HALF : 0, t: 0,
      cam: { x: (FW - 640) / 2, y: (FH - 360) / 2 }, log: [], popups: [], out: { goals: 0, assists: 0, stops: 0, misses: 0, passes: 0, passDone: 0, skills: 0, theirs: [] }, baseFx: fx, liveOn: [], psT: 0, specCd: {}, lostT: 0, giveGoT: 0, rushT: 0, lastContrib: -99,
      holdT: 0, holdPass: 0, foulT: 0, foulK: 0, sambaT: 0, lgShot: null, lgPass: null, lgGuardT: 0, lgGuardK: 1, lgTrail: null, dozeT: 0, zoneT: 0, zoneK: 1, dashT: 0, dashK: 1, wall: null, buff: null,
      stamina: 1, charge: 0, charging: false, callT: 0, skillCd: 0, cutCd: 0, lastDir: { x: 1, y: 0 }, dirAge: 0, sprinting: false, tackleCd: 0, inv: 0, burst: 0, idle: 0, skillT: 0, aim: { x: 1, y: 0 },
      poss: [1, 1], shots: [0, 0], passes: [0, 0], passDone: [0, 0], talk: 'calm', assistArm: null, wait: 0, nextKick: 0, skillPage: 0
    };
    // The day (D41): the weather, how fresh your legs are, and the referee.
    m.weather = weather; m.wet = weather === 'rain'; m.hot = !!hot && weather === 'sun';
    m.fit = clamp(fit, 0, 1); m.riskK = 1 + (1 - m.fit) * .9; m.staCap = .7 + .3 * m.fit; m.stamina = m.staCap;
    const strict = .75 + rnd() * .55;
    m.ref = { name: REFS[Math.floor(rnd() * REFS.length)], strict, word: strict > 1.12 ? 'strict' : strict < .88 ? 'lenient' : 'fair' };
    m.fouls = [0, 0]; m.yel = [0, 0]; m.red = [0, 0]; m.offsides = [0, 0]; m.pen = null; m.knock = false;
    // The referee on the pitch: black, or yellow when a side plays in a dark kit.
    const dark = [kitUs[0], kitThem[0]].some(c => close(c, '#1d1f22'));
    m.refP = { x: PL / 2, y: PWD / 2 - 90, vx: 0, vy: 0, dir: 'down', anim: 0, speed: 150, look: { ...StrikerWorld.randomLook(rng), number: null }, kit: dark ? ['#e8d44a', '#1d1f22'] : ['#1d1f22', '#1d1f22'] };
    Object.assign(m.out, { yellow: 0, red: null, injury: null, fouled: 0, fouls: 0, pens: 0, penGoals: 0, offsides: 0, fkGoals: 0, fkShots: 0 });
    // Free-kick styles beyond Curl and Driven come from specialties (D42).
    m.fkExtra = [fx.fkKnuckle && 'knuckle', fx.fkUnder && 'under'].filter(Boolean);
    m.crunchT = 0; m.crunchR = 0; m.onsideT = 0;
    if (entry) m.shots = [score[0] + Math.round(rng() * 5 * entry / 90), score[1] + Math.round(rng() * 5 * entry / 90)];
    // Evening and night matches are played under floodlights.
    const hour = S.wd ? S.wd().hour : 15;
    m.night = hour >= 18.5 || hour < 6;
    m.parts = []; m.trail = []; m.shake = 0; m.ripple = null;
    kickoff(m, entry >= 45 ? 1 : 0);
    if (entry) say(m, `${entry}' You come off the bench. ${plan.us.short || plan.us.name} ${m.score[0]}–${m.score[1]} ${plan.them.short || plan.them.name}.`);
    return m;
  }
  function minute(m) { return Math.min(90, (m.half - 1) * 45 + m.clock / HALF * 45); }
  // Playstyles that switch on and off with the score and the clock (rules in persona.js).
  function playstyles(m) {
    const { L } = S, p = S.career && S.career()?.persona;
    if (!p || !L.PE) return;
    const plan = m.plan;
    const st = { minute: minute(m), diff: m.score[0] - m.score[1], home: !!plan.isHome, stronger: m.themR > m.usR + 1, big: L.PE.isBig(plan), passDone: m.out.passDone, talk: m.talk, contribAgo: minute(m) - m.lastContrib };
    const live = L.PE.live(p, st), lg = L.LG && S.career().legends ? L.LG.live(S.career().legends, st) : null;
    if (lg) { for (const k in lg.fx) live.fx[k] = (live.fx[k] || 0) + lg.fx[k]; live.on.push(...lg.on); }
    const fx = { ...m.baseFx };
    for (const k in live.fx) fx[k] = (fx[k] || 0) + live.fx[k];
    m.fx = fx;
    const was = new Set(m.liveOn.map(o => o.id));
    const fresh = live.on.filter(o => !was.has(o.id)).map(o => o.name);
    if (fresh.length) { popup(m, `★ ${fresh.join(' · ')}`, '#f2e3a0'); say(m, `${Math.floor(minute(m))}' ${fresh.join(' and ')} kick${fresh.length > 1 ? '' : 's'} in.`); }
    m.liveOn = live.on;
  }
  function say(m, line) { m.log.unshift({ text: line, t: 4.5 }); m.log.length = Math.min(m.log.length, 3); if (S) S.announce(line); }
  function popup(m, text, color, big) { m.popups.push({ text, color: color || '#f4f2e8', t: big ? 2 : 1.1, big }); }
  // Formation spots in the kick-off shape: everyone in their own half.
  function kickoff(m, team) {
    for (const p of m.players) {
      const [along, across] = FORMATION[p.slot];
      const x = 16 + along * PL * .5;
      p.x = p.team ? PL - x : x; p.y = across * PWD; p.vx = p.vy = 0; p.stun = 0; p.dir = p.team ? 'left' : 'right';
      if (p.gk) gkReset(p);
    }
    const b = m.ball;
    Object.assign(b, { x: PL / 2, y: PWD / 2, z: 0, vx: 0, vy: 0, vz: 0, owner: null, intended: null, type: '', passTeam: null, passHuman: false, safeT: 0 });
    m.wall = null;
    // The centre-forward kicks off (whoever is left up front if he was sent off).
    let taker = m.players.find(p => p.team === team && p.slot === 9) || m.players.filter(p => p.team === team && !p.gk).sort((a, c) => c.slot - a.slot)[0];
    if (team === 0 && m.me.slot >= 8) taker = m.me;
    taker.x = PL / 2 + (team ? 10 : -10); taker.y = PWD / 2;
    give(m, taker);
  }
  function give(m, p) {
    const b = m.ball, offside = p.human && b.offside && !b.owner && b.lastTeam === p.team;
    b.offside = false;
    if (offside) { callOffside(m, p); return; }
    if (p.team !== b.lastTeam && p.team === 1) m.assistArm = null;
    // Collecting your own knock-on (Panna, Knock and Run, Up and Over): a moment clear of tackles.
    if (p.human && b.type === 'knock' && b.safeFor === p && !b.owner) m.inv = Math.max(m.inv, .5);
    if (b.passTeam != null) { if (p.team === b.passTeam) { m.passDone[p.team]++; if (b.passHuman) m.out.passDone++; } b.passTeam = null; b.passHuman = false; }
    b.owner = p; b.last = p; b.lastTeam = p.team; b.intended = null; b.vx = b.vy = b.vz = 0; b.z = 0; b.curve = b.wobble = null; b.slow = 0; b.safeT = 0; b.cross = null;
    if (m.wall && p !== m.wall.mate) m.wall = null;
    p.think = .3 + rnd() * .3;
    if (m.oneTwo && m.oneTwo.mate === p) p.think = .16;
  }

  // ---------- Simulation ----------
  function update(m, dt, inp) {
    // A special-shot cinematic (cinematics.js) or your goal celebration (celebrate.js) holds the whole match still until it ends.
    if (m.cine) { cineStep(m, dt); return null; }
    if (m.celeb) { celebStep(m, dt); return null; }
    m.t += dt;
    effects(m, dt);
    for (const pp of m.popups) pp.t -= dt;
    m.popups = m.popups.filter(pp => pp.t > 0);
    if (m.cardShow && (m.cardShow.t -= dt) <= 0) m.cardShow = null;
    if (m.refP && m.phase !== 'pre') refStep(m, dt);
    for (const l of m.log) l.t -= dt;
    // A player shown a red card leaves the pitch.
    if (m.players.some(p => p.sentOff && !p.human)) m.players = m.players.filter(p => !p.sentOff || p.human);
    if (m.phase === 'goal' || m.phase === 'restart') {
      m.wait -= dt;
      for (const p of m.players) {
        if (p.gk) { keeper(m, p, dt, true); continue; }
        if (!p.human || m.phase === 'goal') { const tg = p === m.ball.owner ? p : target(m, p); steer(p, tg, .6); move(m, p, dt); }
      }
      setPiece(m);
      if (m.wait <= 0) { if (m.phase === 'goal') kickoff(m, m.nextKick); m.phase = 'live'; }
      camera(m, dt);
      return null;
    }
    // A direct free kick being lined up (D42): the clock is stopped.
    if (m.phase === 'fk') { fkStep(m, dt, inp); camera(m, dt); return null; }
    // Injured or sent off: you leave the pitch, and the rest of the match is simulated (game.js asks).
    if (m.phase === 'off') { m.wait -= dt; camera(m, dt); return null; }
    if (m.phase !== 'live') { camera(m, dt); return null; }
    m.clock += dt;
    m.psT -= dt;
    if (m.psT <= 0) { m.psT = .25; playstyles(m); }
    if (m.ball.owner) m.poss[m.ball.owner.team] += dt;
    if (m.half === 1 && m.clock >= HALF) { m.phase = 'ht'; m.charging = false; say(m, `Half time. ${m.score[0]}–${m.score[1]}.`); return 'ht'; }
    if (m.half === 2 && m.clock >= HALF) { m.phase = 'ft'; m.charging = false; return 'ft'; }
    human(m, dt, inp);
    if (m.phase !== 'live') { camera(m, dt); return null; }
    // In the Zone: everyone else (and the loose ball) runs slow.
    const zk = m.zoneT > 0 ? m.zoneK : 1;
    ai(m, dt * zk);
    ballStep(m, dt * zk);
    fkWatch(m);
    penaltyStep(m, dt);
    m.passPlan = m.ball.owner === m.me ? previewPass(m) : null;
    m.crossPlan = m.ball.owner === m.me ? previewCross(m) : null;
    camera(m, dt);
    return null;
  }
  function move(m, p, dt) {
    p.x = clamp(p.x + p.vx * dt, -24, PL + 24); p.y = clamp(p.y + p.vy * dt, -20, PWD + 20);
    const sp = Math.hypot(p.vx, p.vy);
    if (p.fx === undefined) { p.fx = p.team ? -1 : 1; p.fy = 0; p.off = 8; }
    if (sp > 6) {
      p.dir = Math.abs(p.vx) > Math.abs(p.vy) ? (p.vx > 0 ? 'right' : 'left') : (p.vy > 0 ? 'down' : 'up'); p.anim += sp * dt / 7;
      // Facing (and the ball at your feet) turns round smoothly; quicker for agile players.
      const rate = p.human && m.ball.owner === p ? 8 + 8 * m.my.agility : 14;
      const want = Math.atan2(p.vy, p.vx), now = Math.atan2(p.fy, p.fx), diff = ((want - now + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const a = now + clamp(diff, -rate * dt, rate * dt);
      p.fx = Math.cos(a); p.fy = Math.sin(a);
    }
  }
  function steer(p, t, k = 1) {
    const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy);
    if (d < 4) { p.vx = p.vy = 0; return; }
    const sp = p.speed * k * (d < 30 ? d / 30 : 1);
    p.vx = dx / d * sp; p.vy = dy / d * sp;
  }
  // Where a player should be: their formation spot, shifted with the ball.
  function target(m, p) {
    const [along, across] = FORMATION[p.slot], b = m.ball;
    if (p.gk) return keeperSpot(m, p);
    const attacking = b.owner ? b.owner.team === p.team : b.lastTeam === p.team;
    const bx = p.team ? PL - b.x : b.x;
    let x = along * PL * .64 + (bx - PL / 2) * .5 + (attacking ? 105 * along : -40);
    if (p.team === 0 && m.talk === 'attack') x += 50;
    if (p.team === 0 && m.talk === 'tight') x -= 50;
    if (p.team === 0 && m.holdT > 0) x += 80;
    if (attacking && along > .7) x += 54;
    x = clamp(x, 40, PL - 100);
    const y = clamp(across * PWD + (b.y - PWD / 2) * .24, 18, PWD - 18);
    // With you wide in their final third, ready to cross (D50), the forwards attack the box.
    const run = p.team === 0 && b.owner === m.me && !p.human && boxRun(m, p);
    if (run) return run;
    return { x: p.team ? PL - x : x, y };
  }
  // Runs into the box for your cross: the striker to the near-centre, the far winger to the back post,
  // the far midfielder to the edge of the box. The winger on your side stays wide.
  const crossSpot = m => m.me.x > PL - 430 && Math.abs(m.me.y - PWD / 2) > 130;
  function boxRun(m, p) {
    if (!crossSpot(m)) return null;
    const side = m.me.y < PWD / 2 ? -1 : 1, far = q => (FORMATION[q.slot][1] - .5) * side < 0;
    const sway = Math.sin(m.t * 1.3 + p.slot) * 10;
    if (p.slot === SLOT.ST) return { x: PL - 140 + sway, y: PWD / 2 + side * 22 };
    if ((p.slot === 8 || p.slot === 10) && far(p)) return { x: PL - 120 + sway, y: PWD / 2 - side * 72 };
    if ((p.slot === 6 || p.slot === 7) && far(p)) return { x: PL - 236 + sway, y: PWD / 2 - side * 30 };
    return null;
  }
  // Where the keeper stands: on the line from the middle of his goal to the ball, further off his line as play
  // comes near, so he narrows the angle and takes the near post when the ball is wide.
  function keeperSpot(m, p) {
    const gx = p.team ? PL : 0, c = PWD / 2, f = p.team ? -1 : 1, b = m.ball, o = b.owner || b;
    // Facing a penalty: on his line, in the middle of the goal.
    if (m.pen && !m.pen.taken && m.pen.team !== p.team) return { x: gx + f * 7, y: c };
    const dx = Math.max(1, (o.x - gx) * f), dy = o.y - c, d = Math.hypot(dx, dy);
    const out = d < 460 ? 12 + 22 * (1 - d / 460) : 12 + 14 * Math.min(1, (d - 460) / 500);
    return { x: gx + f * (8 + out * Math.max(.3, dx / d)), y: clamp(c + dy / d * out * 1.25, c - GOAL + 5, c + GOAL - 5) };
  }
  // The player you control.
  function human(m, dt, inp) {
    const p = m.me, b = m.ball, has = b.owner === p;
    m.callT -= dt; m.skillCd -= dt; m.tackleCd -= dt; m.inv -= dt; m.burst -= dt; m.skillT -= dt; p.stun -= dt; m.lostT -= dt; m.giveGoT -= dt; m.rushT -= dt;
    for (const k in m.specCd) m.specCd[k] -= dt;
    m.holdT -= dt; m.foulT -= dt; m.sambaT -= dt; m.lgGuardT -= dt; m.dozeT -= dt; m.zoneT -= dt; m.dashT -= dt; m.crunchT -= dt; m.onsideT -= dt;
    const len = Math.hypot(inp.x, inp.y);
    if (len > .2) m.aim = { x: inp.x / len, y: inp.y / len };
    const sprint = (inp.sprint || (!has && inp.shoot) || len > .95) && m.stamina > .04;
    const spotKick = m.pen && !m.pen.taken && m.pen.taker === p;
    if (spotKick) { p.vx = p.vy = 0; m.sprinting = false; }
    else if (p.stun > 0) { p.vx *= .85; p.vy *= .85; }
    else if (len > .15) {
      m.idle = 0;
      // With the ball: close control when jogging, longer knock-ons (quicker, but loose) when sprinting.
      // p.speed holds the match-long pace; live playstyles that add pace (tapPower) scale it from here.
      const sp = p.speed * (m.knock ? .92 : 1) * (1 + (m.fx.tapPower || 0)) / (1 + (m.baseFx.tapPower || 0)) * (sprint ? 1.25 : 1) * (m.burst > 0 ? 1.35 + .2 * (m.fx.burstBoost || 0) : 1) * (m.giveGoT > 0 ? 1 + (m.fx.giveGo || 0) : 1) * (m.rushT > 0 ? 1 + (m.fx.celebRush || 0) : 1) * (m.dashT > 0 ? m.dashK : 1) * (m.dozeT > 0 ? 1.1 : 1) * (has ? (sprint ? .94 : .86) : 1) * (.72 + .28 * Math.min(1, m.stamina * 2.5));
      const k = Math.min(1, len);
      let ux = inp.x / len, uy = inp.y / len;
      // A pass on its way to you: your run bends to meet it, so it is not cut out behind you.
      if (!b.owner && b.intended === p) {
        const q = meetPoint(m, p), qx = q.x - p.x, qy = q.y - p.y, qd = Math.hypot(qx, qy);
        if (qd > 3) { ux = ux * .35 + qx / qd * .65; uy = uy * .35 + qy / qd * .65; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul; }
      }
      p.vx = ux * sp * k; p.vy = uy * sp * k;
      if (has) cut(m, ux, uy, dt);
      if (sprint) m.stamina = Math.max(0, m.stamina - dt * .11 * (1.3 - .6 * m.my.stamina) * (1 + (m.fx.staminaDrain || 0)) * (m.hot ? 1.2 : 1));
      // Sprinting flat out on empty legs for long can pull a muscle (more likely when you came in tired).
      if (sprint && m.stamina < .06) {
        if (!m.redT) popup(m, 'Tired legs: ease off the sprint', '#f3dcd6');
        m.redT = (m.redT || 0) + dt;
        if (m.redT > 4 && rnd() < dt * .00018 * m.riskK) { hurt(m, 1, 'hamstring', 'pulls up holding a hamstring'); return; }
      }
    } else {
      p.vx = p.vy = 0; m.idle += dt;
      // A pass on its way to you: step across to meet it. Left alone for a moment, you drift back into position.
      if (!b.owner && b.intended === p) steer(p, meetPoint(m, p), .9);
      else if (!has && m.idle > 1.6) steer(p, target(m, p), .6);
    }
    if (!sprint) m.stamina = Math.min(m.staCap, m.stamina + dt * .045 * (1 + (m.fx.staminaRegen || 0)) * (m.hot ? .85 : 1));
    if (m.stamina > .25) m.redT = 0;
    m.sprinting = sprint && len > .15;
    m.cutCd -= dt;
    move(m, p, dt);
    // Bulldozer: defenders you run into go down.
    if (m.dozeT > 0 && has) for (const o of m.players) {
      if (o.team !== 1 || o.gk || o.stun > 0) continue;
      const d = dist(o, p);
      if (d < 17) { o.stun = .7; o.vx = (o.x - p.x) / (d || 1) * 170; o.vy = (o.y - p.y) / (d || 1) * 170; popup(m, 'Flattened!', '#f2c94c'); OGAudio.play('hit'); }
    }
    if (has && inp.shoot) { m.charging = true; m.charge = Math.min(1, m.charge + dt / .9); }
    else if (m.charging) { m.charging = false; if (has) shoot(m, p, Math.max(.25, m.charge), inp); m.charge = 0; }
    if (!has) { m.charging = false; m.charge = 0; }
  }
  // A sharp change of direction with the ball can wrong-foot the nearest defender.
  function cut(m, ux, uy, dt) {
    const p = m.me, dot = ux * m.lastDir.x + uy * m.lastDir.y;
    const samba = m.sambaT > 0;
    if (dot < .25 && m.cutCd <= 0) {
      let opp = null, od = samba ? 46 : 30;
      for (const o of m.players) if (o.team === 1 && !o.gk && o.stun <= 0 && dist(o, p) < od) { od = dist(o, p); opp = o; }
      if (opp) {
        m.cutCd = samba ? .3 : 1;
        // On a wet pitch a sharp turn at full speed can put you on the floor.
        if (m.wet && m.sprinting && !samba && rnd() < .07 * (1.4 - m.my.agility)) { p.stun = .45; popup(m, 'Slipped!', '#cfe0ea'); m.dirAge = 0; m.lastDir = { x: ux, y: uy }; return; }
        // Samba Feet: every sharp turn wrong-foots him.
        if (samba || rnd() < clamp(.25 + .4 * m.my.agility + .15 * m.my.flair + (m.fx.cutChance || 0) - (opp.r - 62) * .01 + (m.wet ? .08 : 0), .1, .9)) {
          opp.stun = samba ? 1 : .45 * (1 + 2 * (m.fx.cutChance || 0)); opp.vx = m.lastDir.x * opp.speed * .6; opp.vy = m.lastDir.y * opp.speed * .6;
          if (m.fx.burstBoost) m.burst = Math.max(m.burst, .3 * (1 + m.fx.burstBoost));
          popup(m, 'Wrong-footed!', '#f2c94c'); OGAudio.play('move');
        }
      }
    }
    m.dirAge = dot > .9 ? m.dirAge + dt : 0;
    if (m.dirAge > .1 || dot < .25) m.lastDir = { x: ux, y: uy };
  }
  // PASS button: pass with the ball, call for it when a teammate has it, tackle otherwise.
  function action(m) {
    if (m.cine || m.celeb) { skipCine(m); return; }
    if (m.phase === 'fk') { fkShort(m); return; }
    if (m.phase !== 'live') return;
    const p = m.me, b = m.ball;
    if (b.owner === p && m.pen && !m.pen.taken) { popup(m, 'Penalty: hold SHOOT, aim up or down', '#cfe0ea'); return; }
    if (b.owner === p) { humanPass(m); return; }
    if (b.owner && b.owner.team === 0) { m.callT = 1.8; popup(m, 'Calling for it!', '#cfe0ea'); return; }
    if (m.tackleCd > 0 || p.stun > 0) return;
    // Snapback: just lost the ball, so your tackles come quicker and surer.
    const snap = m.lostT > 0 ? m.fx.counterTackle || 0 : 0, reach = (m.fx.tackleReach || 0) + (m.crunchT > 0 ? m.crunchR : 0);
    m.tackleCd = snap || m.crunchT > 0 ? .3 : .45;
    const opp = b.owner && b.owner.team === 1 ? b.owner : null;
    if (opp && opp.holding) return;
    if (opp && dist(p, opp) < 26 + reach) {
      const chance = clamp(.3 + m.my.tackle * .45 + (m.fx.tackleWindow || 0) + snap - (opp.r - 62) * .01, .15, .92);
      // Through the back of him, or lunging and missing, gives a foul away (D41).
      // Crunch (Ramos's specialty): for a few seconds every tackle wins it, cleanly.
      const back = behindOf(p, opp), won = m.crunchT > 0 || rnd() < chance;
      // Booked, you go in more carefully.
      const foulP = ((won ? (back ? .1 : .015) : (back ? .25 : .08)) * (1.3 - .6 * m.my.tackle) + (m.wet ? .03 : 0)) * (inBox(0, opp.x, opp.y) ? .45 : 1) * (m.out.yellow ? .6 : 1);
      if (m.crunchT <= 0 && rnd() < foulP) { myFoul(m, opp, back); return; }
      if (won) { give(m, p); opp.stun = .7 * (1 + (m.fx.tackleStun || 0)); m.out.stops++; popup(m, 'Won it!', '#9fd0a8'); OGAudio.play('hit'); if (rnd() < .5) say(m, `${Math.floor(minute(m))}' Great tackle by ${p.name}.`); }
      else { p.stun = m.wet ? .8 : .55; popup(m, m.wet ? 'Slid past him' : 'Missed tackle', '#f3dcd6'); }
      return;
    }
    if (!b.owner && dist(p, b) < 30 + reach && b.z < 18) {
      if (b.lastTeam === 1) m.out.stops++;
      give(m, p);
    }
  }
  // ---------- Passing ----------
  // Who your pass goes to: the teammate best matching the direction you aim, weighed by how open they are.
  function passPick(m, anyWay) {
    const p = m.me, aim = m.aim, b = m.ball;
    let best = null, bs = -1e9;
    for (const t of m.players) {
      if (t.team !== 0 || t === p) continue;
      const dx = t.x - b.x, dy = t.y - b.y, d = Math.hypot(dx, dy);
      if (d < 22 || d > 700) continue;
      // Anyone roughly the way you aim is a candidate; nearer the line counts for much more.
      // With nobody that way, the best lay-off in any direction.
      const cos = anyWay ? 0 : (dx * aim.x + dy * aim.y) / d;
      if (cos < -.2) continue;
      const lane = laneBlock(m, b, t, 15), lob = lane && lane < .7 && d > 130;
      const marked = openness(m, t) < 18;
      const score = (cos > .25 ? 120 + cos * cos * 260 : cos * 120) + Math.min(110, openness(m, t)) * .7 - Math.max(0, d - 120) * .19 + dx * .04
        - (lane ? (lob ? 45 : 160) : 0) - (marked ? 60 : 0) - (t.gk ? 140 : 0);
      if (score > bs) { bs = score; best = t; }
    }
    return best || (anyWay ? null : passPick(m, true));
  }
  function previewPass(m) {
    const t = passPick(m);
    return t ? { t, ...planPass(m, m.me, t) } : null;
  }
  // How a pass is played: along the ground to feet, into space ahead of a runner, or lofted over a blocked lane.
  function planPass(m, p, t) {
    const b = m.ball, dir = p.team ? -1 : 1;
    const lane = laneBlock(m, b, t, 15);
    // Lead a moving receiver: aim where they will be when the ball gets there.
    const lead = t.human ? .6 : 1;
    let x = t.x, y = t.y, T = 0, speed = 0;
    for (let i = 0; i < 3; i++) {
      const d = Math.hypot(x - b.x, y - b.y);
      speed = groundSpeed(d); T = groundTime(d, speed);
      x = clamp(t.x + t.vx * T * lead, 4, PL - 4); y = clamp(t.y + t.vy * T * lead, 4, PWD - 4);
    }
    let kind = 'ground';
    // A through ball: a teammate ahead of you with grass in front of them gets the ball played into their run.
    const ahead = (t.x - b.x) * dir;
    if (!t.gk && ahead > 30 && (t.human || FORMATION[t.slot][0] >= .5) && (p.human || rnd() < (p.team ? .2 : .45))) {
      for (const run of [100, 66, 36]) {
        const q = { x: t.x + dir * run, y: clamp(t.y + (PWD / 2 - t.y) * .08, 10, PWD - 10) };
        if (q.x < 16 || q.x > PL - 16) continue;
        const mine = dist(t, q);
        if (m.players.some(o => o.team !== t.team && dist(o, q) < mine + 22)) continue;
        if (blocked(m, b, q, 15)) continue;
        const d = Math.hypot(q.x - b.x, q.y - b.y);
        x = q.x; y = q.y; speed = groundSpeed(d) * .94; T = groundTime(d, speed); kind = 'through';
        break;
      }
    }
    const d = Math.hypot(x - b.x, y - b.y);
    if (kind === 'ground' && lane && lane < .7 && d > 130) {
      const vz = clamp(150 + d * .2, 170, 320), air = 2 * vz / GRAV;
      const lx = clamp(t.x + t.vx * air * lead, 4, PL - 4), ly = clamp(t.y + t.vy * air * lead, 4, PWD - 4), ld = Math.hypot(lx - b.x, ly - b.y);
      return { kind: 'lob', x: lx, y: ly, vz, T: air, speed: clamp(ld * AIR / (1 - Math.exp(-AIR * air)), 120, 820) };
    }
    return { kind, x, y, vz: 0, T, speed };
  }
  // Ground passes arrive with a little pace left; the ball loses GROUND × distance on the way.
  const groundSpeed = d => clamp(150 + d * .15 + GROUND * d, 200, 860);
  const groundTime = (d, v0) => { const ve = v0 - GROUND * d; return ve > 20 ? Math.log(v0 / ve) / GROUND : 2; };
  function humanPass(m) {
    const p = m.me, aim = m.aim, t = passPick(m);
    m.assistArm = { t: m.t };
    // Hold-Up Play: the pass after you shield it is truer.
    // Drag and Switch, The Pause (D44): the pass just after is truer (and longer, or firmer).
    const look = m.lgPass && m.t < m.lgPass.until ? m.lgPass : null;
    m.lgPass = null; m.lgPassNow = look;
    const acc = .6 + m.my.pass * .38 + (m.fx.passWindow || 0) + (m.holdT > 0 ? m.holdPass : 0) + (look ? look.acc : 0);
    m.holdPass = 0;
    if (m.fx.giveGo) m.giveGoT = 1.1;
    if (t) { launch(m, p, t, planPass(m, p, t), acc); m.oneTwo = { mate: t, t: m.t }; return; }
    // Nobody that way: knock it into space for whoever gets there first.
    const b = m.ball, d = 200, tx = clamp(b.x + aim.x * d, 8, PL - 8), ty = clamp(b.y + aim.y * d, 8, PWD - 8);
    kick(m, p, tx, ty, groundSpeed(d) * .85, 'pass', null, acc);
  }
  function openness(m, t) { let d = 999; for (const o of m.players) if (o.team !== t.team) d = Math.min(d, dist(o, t)); return d; }
  // Is an opponent standing in the lane between a and t? laneBlock says how far along (0 = clear, up to .92 = by the receiver).
  function laneBlock(m, a, t, w = 13) {
    const team = a.team ?? m.ball.lastTeam;
    const dx = t.x - a.x, dy = t.y - a.y, L2 = dx * dx + dy * dy || 1;
    let worst = 0;
    for (const o of m.players) {
      if (o.team === team) continue;
      const u = ((o.x - a.x) * dx + (o.y - a.y) * dy) / L2;
      if (u < .08 || u > .92) continue;
      if (Math.hypot(a.x + dx * u - o.x, a.y + dy * u - o.y) < w) worst = Math.max(worst, u);
    }
    return worst;
  }
  const blocked = (m, a, t, w) => laneBlock(m, a, t, w) > 0;
  function passTo(m, p, t, acc) { launch(m, p, t, planPass(m, p, t), acc); }
  function launch(m, p, t, plan, acc) {
    const b = m.ball, dx = plan.x - b.x, dy = plan.y - b.y, d = Math.hypot(dx, dy) || 1;
    // Long Ball: long passes lose less accuracy. Laser Pass: your ground passes go firmer.
    const look = p.human ? m.lgPassNow : null;
    if (p.human) m.lgPassNow = null;
    const err = (1 - clamp(acc, 0, 1)) * (p.human && d > 300 ? 1 - (look && look.long ? 1 : m.fx.longPass || 0) : 1);
    if (p.human && plan.kind !== 'lob' && plan.kind !== 'whip') plan = { ...plan, speed: plan.speed * (1 + (m.fx.passSpeed || 0) + (look ? look.firm : 0)) };
    const off = (rnd() * 2 - 1) * err * d * (plan.kind === 'lob' ? .3 : plan.kind === 'whip' ? .2 : .12);
    const ex = plan.x - dy / d * off, ey = plan.y + dx / d * off, ed = Math.hypot(ex - b.x, ey - b.y) || 1;
    const speed = plan.speed * (1 + (rnd() * 2 - 1) * err * .16);
    b.owner = null; b.vx = (ex - b.x) / ed * speed; b.vy = (ey - b.y) / ed * speed; b.vz = plan.vz; b.curve = b.wobble = null; b.slow = 0; b.safeT = 0; b.cross = null;
    if (p.human) zoneOff(m);
    b.last = p; b.lastTeam = p.team; b.noPick = p; b.noPickT = .2; b.intended = t; b.type = 'pass'; b.kickT = m.t;
    b.passTeam = p.team; b.passHuman = !!p.human;
    // A teammate's pass to you while you stand offside is flagged when you play it (not from a throw-in, corner or goal kick).
    b.offside = !!(t && t.human && !p.human && p.team === t.team && !m.noOff && offsideAt(m, t)); m.noOff = false;
    m.passes[p.team]++; if (p.human) { m.out.passes++; if (plan.kind === 'lob' || plan.kind === 'through') popup(m, plan.kind === 'lob' ? 'Lofted pass' : 'Through ball', '#cfe0ea'); }
    OGAudio.play('move');
  }
  function kick(m, p, tx, ty, speed, type, intended, acc = .8) {
    const b = m.ball;
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1;
    const off = (rnd() * 2 - 1) * (1 - clamp(acc, 0, 1)) * d * .16;
    const ex = tx + -dy / d * off, ey = ty + dx / d * off, ed = Math.hypot(ex - b.x, ey - b.y) || 1;
    b.owner = null; b.vx = (ex - b.x) / ed * speed; b.vy = (ey - b.y) / ed * speed; b.vz = type === 'shot' ? b.vz : d > 360 ? 120 : 0; b.curve = b.wobble = null; b.dip = 0; b.skid = false; b.slow = 0; b.safeT = 0; b.cross = null;
    if (p.human) zoneOff(m);
    b.last = p; b.lastTeam = p.team; b.noPick = p; b.noPickT = .2; b.intended = intended; b.type = type; b.kickT = m.t;
    b.passTeam = type === 'pass' ? p.team : null; b.passHuman = type === 'pass' && p.human; b.offside = false; m.noOff = false;
    if (type === 'pass') { m.passes[p.team]++; if (p.human) m.out.passes++; }
    OGAudio.play('move');
  }
  // ---------- Crossing (D50) ----------
  // In their half, CROSS plays the ball into the box: at the team-mate there the stick points at most (weighed
  // by how free they are and how close to goal), or into the space by the penalty spot when nobody is there.
  // Whipped in to head height, or driven low when the team-mate is close (a cut-back). A team-mate who meets it
  // near goal heads or volleys it first time; the defender marking him may win it, and a defender who gets
  // there first heads it away. Crossing (the stat) and the delivery perks make it truer.
  const CROSS_HEAD = 18, CROSS_FROM = PL * .55, crossT = d => clamp(d / 560, .42, .8);
  const canCross = m => m.phase === 'live' && m.ball.owner === m.me && !(m.pen && !m.pen.taken) && m.me.x >= CROSS_FROM;
  function crossPick(m) {
    const p = m.me, aim = m.aim;
    let best = null, bs = -1e9;
    for (const t of m.players) {
      if (t.team !== 0 || t === p || t.gk || t.sentOff) continue;
      if (t.x < PL - 300 || Math.abs(t.y - PWD / 2) > 270) continue;
      const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy);
      if (d < 50 || d > 640) continue;
      const cos = (dx * aim.x + dy * aim.y) / d;
      const score = cos * 90 + Math.min(80, openness(m, t)) * .9 - Math.hypot(PL - t.x, PWD / 2 - t.y) * .25 + (inBox(1, t.x, t.y) ? 40 : 0);
      if (score > bs) { bs = score; best = t; }
    }
    return best;
  }
  function planCross(m, t) {
    const p = m.me, b = m.ball;
    let x = PL - SPOT - 10, y = PWD / 2 + (p.y < PWD / 2 ? 30 : -30);
    if (t) {
      const T0 = crossT(dist(b, t));
      x = clamp(t.x + t.vx * T0 * .8, PL - 280, PL - 16); y = clamp(t.y + t.vy * T0 * .8, PWD / 2 - 250, PWD / 2 + 250);
    }
    const d = Math.hypot(x - b.x, y - b.y);
    if (t && d < 140) { const speed = groundSpeed(d) * 1.05; return { kind: 'low', x, y, vz: 0, T: groundTime(d, speed), speed }; }
    // Flight time T (whipped: quicker and flatter than a lofted pass), then the lift that brings it down to head
    // height at the target, and the pace that covers the distance through the air.
    const T = crossT(d), vz = (CROSS_HEAD + GRAV * T * T / 2) / T;
    return { kind: 'whip', x, y, vz, T, speed: d * AIR / (1 - Math.exp(-AIR * T)) };
  }
  function previewCross(m) {
    if (!canCross(m)) return null;
    const t = crossPick(m);
    return { t, ...planCross(m, t) };
  }
  function cross(m) {
    if (m.cine || m.celeb) { skipCine(m); return false; }
    if (m.phase !== 'live' || m.ball.owner !== m.me) return false;
    if (m.pen && !m.pen.taken) return hint(m, 'Penalty: hold SHOOT, aim up or down');
    if (m.me.x < CROSS_FROM) return hint(m, 'Get into their half to cross');
    const p = m.me, b = m.ball, t = crossPick(m), plan = planCross(m, t);
    m.assistArm = { t: m.t };
    const q = clamp(.5 + m.my.cross * .45 + (m.fx.crossSlow || 0) * 1.5, .3, .97);
    launch(m, p, t, plan, q);
    b.cross = { kind: plan.kind, q };
    m.charging = false; m.charge = 0;
    m.out.crosses = (m.out.crosses || 0) + 1;
    popup(m, plan.kind === 'low' ? 'Cut-back!' : 'Cross!', '#cfe0ea');
    return true;
  }
  // The ball reaches a player: a first-time header or volley, a header clear, or (false) just a touch.
  function crossMeet(m, p) {
    const b = m.ball, c = b.cross;
    b.cross = null;
    if (p.team !== b.lastTeam) { if (b.z < 6) return false; headClear(m, p, b.lastTeam === 0); return true; }
    const goalX = p.team ? 0 : PL, dGoal = Math.hypot(goalX - p.x, PWD / 2 - p.y), head = b.z >= 8;
    if (dGoal > 300) return false;
    // The defender with him can get there first.
    let opp = null, od = 22;
    for (const o of m.players) if (o.team !== p.team && !o.gk && o.stun <= 0 && dist(o, p) < od) { od = dist(o, p); opp = o; }
    if (opp && head && rnd() < clamp(.42 + (opp.r - p.r) * .02 - c.q * .25, .1, .6)) { headClear(m, opp, p.team === 0); return true; }
    const acc = clamp((p.r - 40) / 55 + c.q * .2 - dGoal / 900 + (p.team === 0 ? (m.fx.assistBoost || 0) * .5 : 0), .2, .92);
    // Placed away from the keeper, mostly: met first time, he has had no time to set himself.
    const gk = m.players.find(o => o.gk && o.team !== p.team), away = gk ? (gk.y > PWD / 2 ? -1 : 1) : 1;
    const aimY = PWD / 2 + (rnd() < .75 ? away : -away) * (GOAL - 7) * (.6 + rnd() * .4), z0 = b.z;
    b.vz = head ? -30 + rnd() * 70 : 20 + rnd() * 70;
    kick(m, p, goalX + (p.team ? -30 : 30), aimY + (rnd() * 2 - 1) * (1 - acc) * 34, head ? 440 + rnd() * 140 : 500 + rnd() * 160, 'shot', null, 1);
    // Met first time off a good delivery, the keeper is still moving across: slower to react (as a special shot is).
    b.z = z0; b.slow = .06 + c.q * .2;
    m.shots[p.team]++;
    if (p.team === 0) m.out.crossHits = (m.out.crossHits || 0) + 1;
    popup(m, head ? 'Header!' : 'First time!', '#f2c94c');
    say(m, `${Math.floor(minute(m))}' ${p.name || (p.team ? m.plan.them.name : m.plan.us.name)} ${head ? 'heads' : 'volleys'} it at goal!`);
    OGAudio.play('hit');
    return true;
  }
  function headClear(m, p, ours) {
    const b = m.ball, dir = p.team ? -1 : 1, z0 = b.z;
    const tx = clamp(p.x + dir * (110 + rnd() * 90), 8, PL - 8), ty = clamp(p.y + (rnd() - .5) * 180, 8, PWD - 8);
    kick(m, p, tx, ty, 260 + rnd() * 120, 'clear', null, 1);
    b.z = z0; b.vz = 120 + rnd() * 80;
    popup(m, ours ? 'Headed clear' : 'Cleared!', ours ? '#f3dcd6' : '#9fd0a8');
    if (ours && rnd() < .5) say(m, `${Math.floor(minute(m))}' The cross is headed away.`);
  }

  // Where the ball will be after tau seconds: in the air, then a soft landing, then rolling.
  function ballAt(m, tau) {
    // Flight under gravity and air drag, then bounces (a lofted pass dies on landing), then a roll.
    const b = m.ball, pass = b.type === 'pass' || b.type === 'knock';
    let x = b.x, y = b.y, z = b.z, vx = b.vx, vy = b.vy, vz = b.vz, t = tau;
    for (let n = 0; n < 4 && (z > 0 || vz > 0); n++) {
      const land = (vz + Math.sqrt(vz * vz + 2 * GRAV * z)) / GRAV;
      if (t <= land) { const f = (1 - Math.exp(-AIR * t)) / AIR; return { x: x + vx * f, y: y + vy * f, z: z + vz * t - GRAV * t * t / 2 }; }
      const f = (1 - Math.exp(-AIR * land)) / AIR, e = Math.exp(-AIR * land), hit = vz - GRAV * land;
      x += vx * f; y += vy * f; vx *= e; vy *= e; t -= land; z = 0;
      if (pass && hit < -60) { vx *= m.wet ? .5 : .35; vy *= m.wet ? .5 : .35; }
      vz = hit < -60 ? -hit * (m.wet ? .32 : .45) : 0;
    }
    const f1 = (1 - Math.exp(-GROUND * t)) / GROUND;
    return { x: x + vx * f1, y: y + vy * f1, z: 0 };
  }

  // Where along the ball's path a player can first get to it.
  function meetPoint(m, p) {
    let q = { x: m.ball.x, y: m.ball.y };
    for (let tau = .05; tau <= 1.8; tau += .05) {
      q = ballAt(m, tau);
      q.x = clamp(q.x, 0, PL); q.y = clamp(q.y, 0, PWD);
      if (q.z <= 22 && Math.hypot(q.x - p.x, q.y - p.y) <= p.speed * tau + 8) break;
    }
    return q;
  }
  function shoot(m, p, power, inp) {
    const b = m.ball, goalX = p.team ? -30 : PL + 30;
    burst(m, b.x, b.y, 6, ['#9fc78a', '#f4f2e8'], 'turf');
    // Team-mates (D52) mostly go for the side of the goal away from the keeper; the other side picks a corner at random.
    const k = !p.human && p.team === 0 ? m.players.find(o => o.gk && o.team === 1) : null;
    const side = k ? (k.y > PWD / 2 ? -1 : 1) * (rnd() < .8 ? 1 : -1) : rnd() < .5 ? -1 : 1;
    const aimY = p.human && Math.abs(inp.y) > .25 ? PWD / 2 + Math.sign(inp.y) * (GOAL - 6) * Math.min(1, Math.abs(inp.y) * 1.2) : PWD / 2 + side * (k ? (GOAL - 7) * (.7 + rnd() * .3) : (GOAL - 9) * (.5 + rnd() * .5));
    const d = Math.hypot((p.team ? 0 : PL) - p.x, aimY - p.y);
    let acc, speed;
    if (p.human) {
      acc = m.my.shoot * .55 + (d > 280 ? m.my.long : m.my.shoot) * .3 + m.my.power * .15;
      speed = 340 + power * 340 * (.6 + .4 * m.my.power);
      // From the spot a full-blooded strike rises less (it can still fly over the bar).
      b.vz = (40 + power * 150) * (m.pen && m.pen.taker === p ? .62 : 1);
    } else {
      // Incisive Pass: team-mates finish your passes better.
      const fed = p.team === 0 && m.assistArm && m.t - m.assistArm.t < 8 ? m.fx.assistBoost || 0 : 0;
      acc = clamp((p.r - 40) / 55 + fed, .3, .95);
      // Your team-mates (D52) strike it harder and lower.
      speed = p.team ? 420 + rnd() * 200 : 470 + rnd() * 180;
      b.vz = p.team ? 50 + rnd() * 70 : 30 + rnd() * 60;
    }
    // Open Up and Step-Over Strike (D44): a shot just after is truer, the strike harder.
    const set = p.human && m.lgShot && m.t < m.lgShot.until ? m.lgShot : null;
    if (p.human) m.lgShot = null;
    if (set) { speed *= 1 + set.power; popup(m, set.name, '#f2c94c'); }
    const err = (rnd() * 2 - 1) * ((1 - acc) * 36 + (p.human && power > .9 ? 20 : 0)) * (p.human ? aimFactor(m, p, d) : 1 + d / 480) * (m.pen && m.pen.taker === p ? .55 : 1) * (set ? 1 - set.acc : 1);
    kick(m, p, goalX, aimY + err, speed, 'shot', null, 1);
    // A team-mate's shot soon after your pass (D52): the defence is still pulled apart, and the keeper slower to set.
    if (!p.human && p.team === 0 && m.assistArm && m.t - m.assistArm.t < 4) b.slow = ASSIST_SLOW;
    m.shots[p.team]++;
    if (p.team === 1) blockShot(m, p);
    if (p.human) { m.myShot = true; popup(m, power > .9 ? 'Power shot!' : 'Shot!', '#f2c94c'); }
    else if (rnd() < .5) say(m, `${Math.floor(minute(m))}' ${p.team ? p.name || m.plan.them.name : p.name} shoots!`);
  }
  // How much your shot error shrinks: Clinical, Long Ranger, Poacher and Composure.
  function aimFactor(m, p, d) {
    return (1 + d / 480 * (1 - (m.fx.longShot || 0))) * (1 - (m.fx.aimSteady || 0)) * (inBox(1, p.x, p.y) ? 1 - (m.fx.boxAim || 0) : 1) * (openness(m, p) < 32 ? 1 - (m.fx.pressureAim || 0) : 1);
  }
  // Shot Blocker: throw yourself in front of a shot from close by.
  function blockShot(m, p) {
    const me = m.me, b = m.ball, chance = m.fx.blockChance || 0;
    if (!chance || me.stun > 0 || dist(me, p) > 48 || me.x > p.x + 4 || rnd() >= chance) return;
    b.vx *= -.25; b.vy = (rnd() - .5) * 240; b.vz = 50; b.last = me; b.lastTeam = 0; b.type = 'block';
    m.out.stops++; popup(m, 'Blocked!', '#9fd0a8'); OGAudio.play('hit');
  }
  // Special moves from playstyles (persona.js): the special shots (Power Shot, Curve Shot, Chip Shot and
  // Knuckleball) and the skill-move specials (trick below). Returns whether it was played.
  const SHOTS = { power: 1, curve: 1, chip: 1, knuckle: 1 };
  // A special move's data: a playstyle's (persona.js) or, for 'lg:' keys, a specialty's (legends.js, D42).
  function specOf(key, fx) {
    const { L } = S, c = S.career && S.career();
    if (!c) return null;
    if (key.startsWith('lg:')) {
      // With the Recharge and Power upgrades from the legend's tree (D43).
      const r = L.LG && c.legends && L.LG.special(c.legends, key.slice(3), fx);
      return r ? { sp: r.sp, lv: r.tier, color: r.color, name: r.legend.short } : null;
    }
    const ps = L.PE && L.PE.PLAYSTYLE[key], lv = ps && ps.special ? L.PE.level(c.persona, key) : 0;
    return lv ? { sp: ps.special, lv, color: L.PE.TRAIT[ps.trait].color, trait: ps.trait } : null;
  }
  function special(m, key) {
    const { L } = S, p = m.me, b = m.ball, info = specOf(key, m.fx), lv = info ? info.lv : 0;
    if (m.cine || m.phase !== 'live' || !lv || (m.specCd[key] || 0) > 0) return false;
    const sp = info.sp, at = v => v[lv - 1], c0 = PWD / 2;
    // At a penalty only a special shot will do.
    if (m.pen && !m.pen.taken && !SHOTS[sp.kind]) return false;
    if (!SHOTS[sp.kind]) {
      // Shoulder Barge and Crunch are played without the ball, In Behind either way; the rest with it.
      if ((sp.any ? false : sp.offBall ? b.owner === p : b.owner !== p) || p.stun > 0) return false;
      const r = trick(m, sp, at, S.A ? S.A.mix(info.color, '#ffffff', .35) : '#f2c94c');
      if (!r) return false;
      m.specCd[key] = at(sp.cd);
      if (typeof r === 'string') popup(m, r, '#f3dcd6'); // first, so it sits above the name
      popup(m, sp.name + '!', '#f2c94c', true);
      OGAudio.play('success');
      return true;
    }
    if (b.owner !== p) return false;
    m.specCd[key] = at(sp.cd);
    // Aim with the stick; otherwise the far post.
    const aimY = Math.abs(m.aim.y) > .25 ? c0 + Math.sign(m.aim.y) * (GOAL - 7) * Math.min(1, Math.abs(m.aim.y) * 1.2) : c0 + (p.y < c0 ? 1 : -1) * (GOAL - 8);
    const d = Math.hypot(PL - p.x, aimY - p.y);
    const acc = m.my.shoot * .55 + (d > 280 ? m.my.long : m.my.shoot) * .3 + m.my.power * .15;
    const ty = aimY + (rnd() * 2 - 1) * (1 - acc) * 36 * aimFactor(m, p, d) * at(sp.err);
    const base = (340 + 340 * (.6 + .4 * m.my.power)) * at(sp.speed);
    burst(m, b.x, b.y, 8, ['#9fc78a', '#f4f2e8'], 'turf');
    if (sp.kind === 'chip') {
      // Up and over: high over the keeper where he stands, dropping under the bar on the goal line.
      const k = m.players.find(o => o.gk && o.team === 1), a = clamp(k.x - b.x, 20, PL - b.x - 4), bl = Math.max(30, PL - b.x);
      const h = clamp(9 + rnd() * 9 + (rnd() - .3) * 14 * at(sp.err), 4, 40), R = 58 / h;
      const xl = Math.max(PL + 3, (R * bl * PL - a * (b.x + a)) / Math.max(1, R * bl - a) || PL + 3);
      const s1 = Math.hypot(PL - b.x, ty - b.y), r = bl / (Math.min(xl, PL + 40) - b.x);
      const lineZ = T => { const t1 = -Math.log(1 - r * (1 - Math.exp(-AIR * T))) / AIR; return GRAV * t1 * (T - t1) / 2; };
      let lo = .25, hi = 2.6;
      for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (lineZ(mid) < h) lo = mid; else hi = mid; }
      const T = (lo + hi) / 2, land = s1 / r;
      b.vz = GRAV * T / 2;
      kick(m, p, PL + 30, ty, land * AIR / (1 - Math.exp(-AIR * T)), 'shot', null, 1);
    } else if (sp.kind === 'curve') {
      // Struck outside the post and bent back in: a sideways pull worked out by trying it.
      const out = Math.sign(ty - c0) || 1, wide = ty + out * clamp(d * .16, 26, 80), speed = base * .82;
      b.vz = riseTo(d, speed, 8 + rnd() * 12);
      kick(m, p, PL + 30, wide, speed, 'shot', null, 1);
      const v = { vx: b.vx, vy: b.vy, vz: b.vz };
      let a0 = 0, a1 = -out * 400, y0 = curveAt(b, v, a0), y1 = curveAt(b, v, a1);
      for (let i = 0; i < 4 && y0 != null && y1 != null && Math.abs(y1 - y0) > .01; i++) { const a2 = a1 + (ty - y1) * (a1 - a0) / (y1 - y0); a0 = a1; y0 = y1; a1 = clamp(a2, -2400, 2400); y1 = curveAt(b, v, a1); }
      b.curve = { ay: a1, t: 2.5 };
    } else {
      // A rising strike that crosses the line under the bar.
      const speed = sp.kind === 'power' ? base : base * .9;
      b.vz = riseTo(d, speed, sp.kind === 'power' ? 9 + rnd() * 12 : 5 + rnd() * 14);
      kick(m, p, PL + 30, ty, speed, 'shot', null, 1);
      if (sp.kind === 'knuckle') b.wobble = { amp: 900, f: 10 + rnd() * 3, ph: rnd() * 6.28 };
    }
    b.slow = at(sp.slow);
    m.shots[0]++; m.myShot = true;
    if (!cineStart(m, key, info, sp)) { popup(m, sp.name + '!', '#f2c94c', true); OGAudio.play('success'); }
    return true;
  }
  // Your goal celebration (D45): a full-screen scene of you doing it (a still card when motion is reduced
  // or the setting is Short; nothing when it is Off). The Celebrate tree's perks pay off here too.
  function celebStart(m, id, min) {
    const c = S.career(), mode = (c.settings && c.settings.celebrate) || 'full';
    if (m.fx.celebStamina) m.stamina = Math.min(m.staCap, m.stamina + m.fx.celebStamina);
    if (m.fx.celebRush) m.rushT = 15;
    m.out.celebs = (m.out.celebs || 0) + 1;
    if (mode === 'off' || typeof StrikerCelebrate === 'undefined' || !StrikerCelebrate.has(id)) return false;
    const still = mode === 'short' || !!(typeof OG !== 'undefined' && OG.reducedMotion && OG.reducedMotion.matches);
    m.charging = false;
    m.celeb = { id, min, t: 0, T: StrikerCelebrate.length(still), still };
    return true;
  }
  function celebStep(m, dt) {
    const c = m.celeb, t0 = c.t;
    c.t += dt;
    if (!c.still && t0 <= 1.2 && c.t > 1.2) OGAudio.play('flip');
    if (c.t >= c.T) m.celeb = null;
  }
  // The full-screen scene for a special shot (D40). The shot is already struck; the match waits,
  // and goes on with the ball in flight once the scene ends or is skipped.
  function cineStart(m, key, info, sp) {
    if (typeof StrikerCine === 'undefined' || !StrikerCine.has(sp.kind)) return false;
    const { A } = S, tc = info.color;
    const still = !!(typeof OG !== 'undefined' && OG.reducedMotion && OG.reducedMotion.matches);
    m.charging = false;
    m.cine = { id: key, kind: sp.kind, name: sp.name, trait: info.trait, tc, color: A && A.mix ? A.mix(tc, '#ffffff', .2) : tc, t: 0, T: StrikerCine.length(still), still };
    return true;
  }
  function cineStep(m, dt) {
    const c = m.cine, t0 = c.t;
    c.t += dt;
    for (const [at, snd] of c.still ? [[0, 'success']] : StrikerCine.sounds(c.kind)) if (t0 <= at && c.t > at) OGAudio.play(snd);
    if (c.t >= c.T) m.cine = null;
  }
  // Skipping jumps to the closing flash; a tap in the first quarter second is taken as the button press.
  function skipCine(m) {
    const c = m.cine || m.celeb;
    if (!c || c.t < .25) return false;
    c.t = Math.max(c.t, c.T - (c.still ? .05 : .2));
    return true;
  }
  // Skill-move specials. false: it cannot be played now (a hint says why, no recharge); true: played;
  // a string: played, with that line shown under its name.
  function trick(m, sp, at, color) {
    const p = m.me, b = m.ball, ax = m.aim.x, ay = m.aim.y;
    const opps = m.players.filter(o => o.team === 1 && !o.gk && o.stun <= 0);
    // Within r of you and roughly the way you face (cos of the angle off your aim above `cos`).
    const ahead = (o, r, cos) => { const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy) || 1; return d < r && (dx * ax + dy * ay) / d > cos; };
    const timed = (kind, T) => { m.buff = { kind, color, until: m.t + T }; };
    const boost = v => v * (1 + (m.fx.burstBoost || 0));
    switch (sp.kind) {
      case 'panna': {
        // Through his legs: the ball rolls on behind him and only you can get it.
        let o = null, od = 1e9;
        for (const q of opps) if (ahead(q, at(sp.range), .2) && dist(q, p) < od) { od = dist(q, p); o = q; }
        if (!o) return hint(m, 'No defender close');
        o.stun = at(sp.stun); o.vx = o.vy = 0;
        loose(m, p, o.x + (o.x - p.x) / od * 30, o.y + (o.y - p.y) / od * 30, 2.6, .9);
        m.inv = .7; m.burst = Math.max(m.burst, boost(.8)); m.out.skills++;
        return true;
      }
      case 'knock': {
        // Knock it into space and sprint after it; anyone just in front has to turn first.
        const D = at(sp.dist);
        for (const q of opps) if (ahead(q, 60, .3)) q.stun = Math.max(q.stun, .5);
        loose(m, p, p.x + ax * D, p.y + ay * D, 2.2, .9);
        m.dashT = 1.3; m.dashK = at(sp.dash); timed('knock', 1.3);
        return true;
      }
      case 'wall': {
        // To the nearest team-mate who is not behind you; he plays it back first time into your run.
        let mate = null, md = at(sp.range);
        for (const t of m.players) if (t.team === 0 && !t.human && !t.gk && t.stun <= 0 && t.x > p.x - 60) { const d = dist(t, p); if (d > 30 && d < md) { md = d; mate = t; } }
        if (!mate) return hint(m, 'No team-mate close');
        launch(m, p, mate, { kind: 'ground', x: mate.x, y: mate.y, vz: 0, T: 0, speed: groundSpeed(md) * 1.15 }, 1);
        b.safeT = 1.5; b.safeFor = mate;
        m.wall = { mate, t: m.t }; m.assistArm = { t: m.t };
        m.burst = Math.max(m.burst, at(sp.burst));
        return true;
      }
      case 'nolook': {
        const t = passPick(m);
        if (!t) return hint(m, 'Nobody to find');
        const plan = planPass(m, p, t);
        launch(m, p, t, plan, 1);
        b.safeT = Math.min(2.2, (plan.T || 1) + .5); b.safeFor = t;
        m.assistArm = { t: m.t }; m.oneTwo = { mate: t, t: m.t };
        if (m.fx.giveGo) m.giveGoT = 1.1;
        for (const o of opps) if (dist(o, p) < 90) o.stun = Math.max(o.stun, at(sp.stun));
        return true;
      }
      case 'holdup': {
        const T = at(sp.dur);
        m.inv = Math.max(m.inv, T); m.holdT = T + 1.5; m.holdPass = at(sp.pass); timed('holdup', T);
        return true;
      }
      case 'foul': m.foulT = at(sp.dur); m.foulK = at(sp.chance); timed('foul', m.foulT); return true;
      case 'lift': {
        // Flicked over everyone close in front, landing just beyond the furthest of them.
        const beat = opps.filter(o => ahead(o, at(sp.range), .3));
        if (!beat.length) return hint(m, 'No defender close');
        let far = 0;
        for (const o of beat) { far = Math.max(far, (o.x - p.x) * ax + (o.y - p.y) * ay); o.stun = at(sp.stun); o.vx = o.vy = 0; }
        loose(m, p, p.x + ax * (far + 34), p.y + ay * (far + 34), 0, 1.1, .6);
        m.inv = .6; m.burst = Math.max(m.burst, boost(.7)); m.out.skills++;
        return beat.length > 1 ? `Over ${beat.length} of them` : true;
      }
      case 'samba': m.sambaT = at(sp.dur); m.cutCd = 0; timed('samba', m.sambaT); return true;
      case 'barge': {
        const o = b.owner;
        if (!o || o.team !== 1 || o.gk || o.holding) return false;
        const d = dist(o, p) || 1;
        if (d > at(sp.range)) return hint(m, 'Get closer');
        if (rnd() < clamp(at(sp.win) + (m.my.strength - .5) * .2 - (o.r - 62) * .01, .3, .98)) {
          give(m, p); o.stun = 1.3; o.vx = (o.x - p.x) / d * 150; o.vy = (o.y - p.y) / d * 150;
          m.out.stops++; m.tackleCd = .3; OGAudio.play('hit');
          return true;
        }
        p.stun = .4;
        return 'Bounced off him';
      }
      // Outfield tackles bounce off you (tryTackle); a keeper coming out can still smother it.
      case 'bulldoze': { const T = at(sp.dur); m.dozeT = T; timed('bulldoze', T); return true; }
      case 'round': {
        // Shape to go one way, then take it the other: he goes down on the wrong side.
        const k = m.players.find(o => o.gk && o.team === 1);
        if (!k || k.holding || k.gs !== 'guard' || k.x < p.x + 8 || dist(k, p) > at(sp.range)) return hint(m, 'Get nearer the keeper');
        const side = Math.abs(ay) > .25 ? Math.sign(ay) : p.y < k.y ? -1 : 1;
        gkState(k, 'down', { s: -side, tilt: .9, tiltT: 1.45, pitchT: .4, legs: 'tuck', arms: 'aim', phi: .3, downT: at(sp.down) });
        k.vx = 0; k.vy = -side * 150; k.plan = null; k.cd = 1.2;
        p.y = clamp(p.y + side * 10, 0, PWD); m.inv = .8; m.burst = Math.max(m.burst, boost(1)); m.out.skills++;
        return true;
      }
      case 'zone': { const T = at(sp.dur); m.zoneT = T; m.zoneK = at(sp.slow); timed('zone', T); return true; }
      // ---------- Specialty moves (D42) ----------
      case 'elastico': {
        // Outside, then inside: the man in front lunges the wrong way and you go past him, ball at your feet.
        let o = null, od = 1e9;
        for (const q of opps) if (ahead(q, at(sp.range), .2) && dist(q, p) < od) { od = dist(q, p); o = q; }
        if (!o) return hint(m, 'No defender close');
        const side = Math.abs(ay) > .3 ? Math.sign(ay) : p.y < o.y ? -1 : 1;
        o.stun = at(sp.stun); o.vx = -ax * 40; o.vy = -side * 90;
        p.y = clamp(p.y + side * 12, 4, PWD - 4);
        m.inv = .8; m.burst = Math.max(m.burst, boost(.9)); m.skillT = .35; m.out.skills++;
        return true;
      }
      case 'voom': { const T = at(sp.dur); m.dashT = T; m.dashK = at(sp.dash); m.onsideT = T + .6; timed('voom', T); return true; }
      case 'crunch': { const T = at(sp.dur); m.crunchT = T; m.crunchR = at(sp.reach); m.tackleCd = 0; timed('crunch', T); return true; }
      case 'roulette': {
        // A full turn on the ball: everyone close is left behind.
        const beat = opps.filter(o => dist(o, p) < at(sp.range));
        if (!beat.length) return hint(m, 'No defender close');
        for (const o of beat) { o.stun = at(sp.stun); o.vx = o.vy = 0; }
        m.inv = .9; m.burst = Math.max(m.burst, boost(.7)); m.skillT = .5; m.out.skills++;
        return beat.length > 1 ? `Away from ${beat.length} of them` : true;
      }
    }
    return false;
  }
  function hint(m, text) { popup(m, text, '#f3dcd6'); return false; }
  // In the Zone ends when the ball leaves your feet.
  function zoneOff(m) { if (m.zoneT > 0) { m.zoneT = 0; if (m.buff && m.buff.kind === 'zone') m.buff = null; } }
  // A ball you knock on for yourself: along the ground at k × the distance per second, or flicked up for `air`
  // seconds to land on the spot. Only you (and keepers) can take it for `safe` seconds.
  function loose(m, p, tx, ty, k, safe, air) {
    const b = m.ball;
    tx = clamp(tx, 8, PL - 8); ty = clamp(ty, 8, PWD - 8);
    const d = Math.hypot(tx - b.x, ty - b.y) || 1;
    kick(m, p, tx, ty, air ? d * AIR / (1 - Math.exp(-AIR * air)) : clamp(d * k, 150, 520), 'knock', p, 1);
    if (air) { b.vz = GRAV * air / 2; b.z = 1; }
    b.safeT = safe; b.safeFor = p;
  }
  function wallReturn(m, p) {
    const me = m.me, b = m.ball;
    const q = { x: clamp(me.x + 70, 8, PL - 8), y: clamp(me.y + clamp(me.vy, -120, 120) * .3, 8, PWD - 8) }, d = Math.hypot(q.x - b.x, q.y - b.y);
    launch(m, p, me, { kind: 'ground', x: q.x, y: q.y, vz: 0, T: 0, speed: groundSpeed(d) }, 1);
    b.safeT = 1.6; b.safeFor = me; b.offside = false;
    popup(m, 'Wall pass!', '#cfe0ea');
  }
  // ---------- The referee (D41) ----------
  // How often a challenge on you is a foul (from behind, or from the front), and one between the other players.
  const FOUL_BEHIND = .34, FOUL_FRONT = .09, AI_FOUL = .2;
  // Is p behind q, as q faces?
  function behindOf(p, q) { const d = dist(p, q) || 1, fx = q.fx ?? (q.team ? -1 : 1), fy = q.fy ?? 0; return ((p.x - q.x) * fx + (p.y - q.y) * fy) / d < -.2; }
  // Was the fouler the last outfield defender between the man he fouled and goal (denying an obvious chance)?
  function lastMan(m, fouler, victim) {
    const goalX = victim.team ? 0 : PL;
    return !m.players.some(q => q.team === fouler.team && q !== fouler && !q.gk && !q.sentOff && Math.abs(q.x - goalX) < Math.abs(victim.x - goalX));
  }
  const cardName = (m, p) => p.human || p.name ? p.name : `${m.plan.them.short || m.plan.them.name}'s number ${p.look.number || ''}`.trim();
  // A card: two yellows make a red. A red card for you ends your match; another player leaves the pitch.
  function book(m, p, kind) {
    const min = Math.floor(minute(m)) + 1;
    let red = kind === 'red', second = false;
    if (!red) { p.yc = (p.yc || 0) + 1; m.yel[p.team]++; if (p.yc >= 2) { red = true; second = true; } }
    if (red) m.red[p.team]++;
    popup(m, red ? (second ? 'Second yellow · RED' : 'RED CARD') : 'Yellow card', red ? '#e0483a' : '#f2c94c', true);
    say(m, `${min}' ${red ? 'Red card' : 'Yellow card'} for ${cardName(m, p)}${second ? ', a second booking' : ''}. Referee ${m.ref.name}.`);
    m.cardShow = { red, t: 1.6 };
    if (p.human) { if (red) { m.out.red = second ? 'second' : 'straight'; leave(m, 'red'); } else m.out.yellow = 1; }
    else if (red) { p.sentOff = true; if (m.ball.owner === p) m.ball.owner = null; if (p.team) m.themR -= 4; else m.usR -= 4; }
  }
  // You leave the pitch, hurt or sent off; game.js shows why and simulates the rest.
  function leave(m, why) { m.phase = 'off'; m.offWhy = why; m.charging = false; m.charge = 0; m.wait = 1; m.pen = null; m.me.vx = m.me.vy = 0; }
  // You are hurt: a knock you run off (a day or two after), or an injury that ends your match.
  function hurt(m, sev, id, line) {
    const min = Math.floor(minute(m)) + 1, me = m.me;
    m.out.injury = Math.max(m.out.injury ?? -1, sev);
    if (id) m.out.injuryId = id;
    if (sev === 0) { m.knock = true; popup(m, 'Took a knock', '#f3dcd6'); say(m, `${min}' ${me.name} ${line || 'takes a knock'} but plays on.`); return; }
    popup(m, 'Injured!', '#e0483a', true);
    say(m, `${min}' ${me.name} ${line || 'is hurt'} and has to come off.`);
    OGAudio.play('failure');
    leave(m, 'injury');
  }
  // Brought down: a free kick (or a penalty in their box), maybe a card for him, and now and then a knock for you.
  // how.special: Draw the Foul worked. how.behind: he came through the back of you.
  function fouled(m, o, how = {}) {
    const me = m.me, min = Math.floor(minute(m)) + 1;
    if (how.special) { m.foulT = 0; if (m.buff && m.buff.kind === 'foul') m.buff = null; }
    o.stun = 1.6; me.stun = Math.max(me.stun, .45);
    m.fouls[o.team]++; m.out.fouled++;
    const pen = inBox(1, me.x, me.y), dogso = !pen && me.x > PL * .66 && Math.abs(me.y - PWD / 2) < 240 && lastMan(m, o, me);
    say(m, pen ? `${min}' ${me.name} is brought down in the box. Penalty!` : `${min}' ${me.name} is brought down. Free kick.`);
    OGAudio.play('hit');
    if (dogso && rnd() < .35 * m.ref.strict) book(m, o, 'red');
    else if (rnd() < ((how.behind ? .32 : .1) + (how.special ? .12 : 0)) * m.ref.strict) book(m, o, 'yellow');
    // A bad one can hurt: more often from behind, and on tired legs.
    if (!how.special && rnd() < .05 * m.riskK * (how.behind ? 1.6 : 1)) {
      const r = rnd();
      hurt(m, r < .62 ? 0 : r < .92 ? 1 : 2, null, r < .62 ? 'takes a knock' : 'stays down after the challenge');
      if (m.phase === 'off') return;
    }
    if (pen) penalty(m, 0);
    else restart(m, 0, clamp(me.x, 12, PL - 12), clamp(me.y, 6, PWD - 6), 'Free kick!');
  }
  // You gave a foul away.
  function myFoul(m, o, back) {
    const me = m.me, min = Math.floor(minute(m)) + 1;
    m.fouls[0]++; m.out.fouls++;
    o.stun = .9; me.stun = Math.max(me.stun, .35);
    const pen = inBox(0, o.x, o.y), dogso = !pen && o.x < PL * .34 && Math.abs(o.y - PWD / 2) < 240 && lastMan(m, me, o);
    popup(m, pen ? 'Foul in the box!' : 'Foul', '#f3dcd6');
    say(m, `${min}' Foul by ${me.name}${pen ? ' in the box. Penalty' : back ? ', from behind' : ''}.`);
    OGAudio.play('hit');
    if (dogso && rnd() < .35 * m.ref.strict) book(m, me, 'red');
    else if (rnd() < ((back ? .16 : .05) + (pen ? .1 : 0)) * m.ref.strict) book(m, me, 'yellow');
    if (m.phase === 'off') return;
    if (pen) penalty(m, 1); else restart(m, 1, clamp(o.x, 12, PL - 12), clamp(o.y, 6, PWD - 6), 'Free kick');
  }
  function aiFoul(m, p, o) {
    m.fouls[p.team]++; o.stun = .6; p.stun = .3;
    const pen = inBox(p.team, o.x, o.y);
    OGAudio.play('hit');
    if (rnd() < (behindOf(p, o) ? .25 : .08) * m.ref.strict) book(m, p, 'yellow');
    if (pen) { say(m, `${Math.floor(minute(m)) + 1}' Penalty to ${o.team ? m.plan.them.name : m.plan.us.name}!`); penalty(m, o.team); return; }
    popup(m, 'Foul', '#f3dcd6');
    restart(m, o.team, clamp(o.x, 12, PL - 12), clamp(o.y, 6, PWD - 6), 'Free kick');
  }
  // A penalty: the ball on the spot, everyone else out of the box, the keeper on his line.
  // You take your team's; their best named forward (D48), or else their best player, takes theirs.
  function penalty(m, team) {
    const x = team ? SPOT : PL - SPOT, y = PWD / 2, f = team ? -1 : 1;
    const taker = team === 0 ? m.me : m.players.filter(p => p.team === 1 && !p.gk && !p.sentOff).sort((a, c) => (c.name ? 1 : 0) - (a.name ? 1 : 0) || c.r - a.r)[0];
    if (!taker) return;
    restart(m, team, x, y, 'PENALTY!', false, taker);
    taker.x = x - f * 8; taker.y = y; taker.fx = f; taker.fy = 0; taker.off = 8; taker.vx = taker.vy = 0;
    m.pen = { team, taker, taken: false, t: 0 };
    m.wait = 1.4;
    if (team === 0) m.out.pens++;
    setPiece(m);
    m.popups = m.popups.filter(pp => pp.text !== 'PENALTY!');
    popup(m, 'PENALTY!', '#f2c94c', true);
  }
  // Set pieces: at a penalty only the taker and the keepers are in the box; at a free kick the other side stands back.
  function setPiece(m) {
    const pen = m.pen, b = m.ball;
    if (pen && !pen.taken) {
      const edge = pen.team ? BOX_X + 12 : PL - BOX_X - 12;
      for (const p of m.players) if (p !== pen.taker && !p.gk && (pen.team ? p.x < edge : p.x > edge)) { p.x = edge; p.vx = 0; }
      return;
    }
    if (!m.fk || m.phase !== 'restart') return;
    for (const p of m.players) {
      if (p.team === m.fk.team || p.gk) continue;
      const d = dist(p, b);
      if (d < WALL) { const ux = d > 1 ? (p.x - b.x) / d : (m.fk.team ? -1 : 1), uy = d > 1 ? (p.y - b.y) / d : 0; p.x = clamp(b.x + ux * WALL, 0, PL); p.y = clamp(b.y + uy * WALL, 0, PWD); }
    }
  }
  // The penalty is taken once the ball leaves the taker's feet; play goes on a moment later.
  function penaltyStep(m, dt) {
    const pen = m.pen;
    if (!pen) return;
    pen.t += dt;
    if (!pen.taken) {
      if (m.ball.owner === pen.taker) { setPiece(m); return; }
      pen.taken = true; pen.t = 0;
      // From twelve yards there is no time to read it: the keeper picks a side as it is struck.
      const b = m.ball, k = m.players.find(o => o.gk && o.team !== pen.team && o.gs === 'guard');
      if (k && b.type === 'shot' && Math.abs(b.vx) > 60) {
        const r = rnd(), side = r < .43 ? -1 : r < .86 ? 1 : 0, T = Math.abs(k.x - b.x) / Math.abs(b.vx);
        k.plan = b.kickT;
        if (side) gkDive(m, k, PWD / 2 + side * (GOAL - 9 - rnd() * 8), 3 + rnd() * 18, T + .05, k.x);
        else { k.act = PWD / 2; k.arms = 'ready'; }
      }
      return;
    }
    if (pen.t > 2.5 || (m.ball.owner && m.ball.owner !== pen.taker)) m.pen = null;
  }
  // Offside: in their half, ahead of the ball and beyond the second-last defender (the keeper counts) as a teammate passes.
  function offsideAt(m, p) {
    if (p.human && m.onsideT > 0) return false;
    const f = p.team ? -1 : 1, b = m.ball;
    if ((p.x - PL / 2) * f <= 0 || (p.x - b.x) * f <= 2) return false;
    const deep = m.players.filter(o => o.team !== p.team && !o.sentOff).map(o => o.x * f).sort((a, c) => c - a);
    return deep.length > 1 && p.x * f > deep[1] + 3;
  }
  // Where the offside line is for team: the second-last defender's x.
  function offsideLine(m, team) {
    const f = team ? -1 : 1, deep = m.players.filter(o => o.team !== team && !o.sentOff).map(o => o.x * f).sort((a, c) => c - a);
    return deep.length > 1 ? Math.max(PL / 2 * f, deep[1]) * f : null;
  }
  function callOffside(m, p) {
    m.offsides[p.team]++; if (p.human) m.out.offsides++;
    popup(m, 'Offside!', '#f3dcd6', true);
    say(m, `${Math.floor(minute(m)) + 1}' Offside: ${cardName(m, p)} was beyond the last defender.`);
    restart(m, 1 - p.team, clamp(p.x, 12, PL - 12), clamp(p.y, 6, PWD - 6), 'Offside');
  }
  // The lift a shot needs to be at height h when it has gone d (air drag on the way).
  // ---------- Free kicks (D42) ----------
  // In shooting range and not too wide, a free kick is a set piece of its own: a wall of two to
  // five, the keeper off-centre on the open side, and the taker aiming from behind the ball. You
  // pick a style, aim at a point in the goal and set the power; the flight is real (it clears the
  // wall or it does not), and the keeper only reads it once it is past the wall.
  const FK_RANGE = 420, WALL_TOP = 17, WALL_JUMP = 5, WALL_GAP = 6.5;
  const FK_STYLES = {
    curl: { name: 'Curl', about: 'Bends round or over the wall', speed: [300, 560], bend: 1, err: 1 },
    driven: { name: 'Driven', about: 'Hit hard and flat', speed: [380, 700], bend: 0, err: 1.5 },
    knuckle: { name: 'Knuckle', about: 'No spin: it dips and wobbles', speed: [400, 660], bend: 0, dip: 260, wobble: 420, err: 1.15, slow: .25 },
    under: { name: 'Under', about: 'Low, under the jumping wall', speed: [340, 560], bend: 0, low: true, err: .9 }
  };
  const fkStyles = m => ['curl', 'driven', ...(m.fkExtra || [])];
  // Wall players leave the ground as it is struck: up to 6 px, for half a second.
  const jumpAt = t => Math.max(0, Math.sin(Math.PI * clamp((t - .1) / .5, 0, 1)));
  function fkDirect(m, team, x, y) {
    const gx = team ? 0 : PL, f = team ? -1 : 1, D = Math.hypot(gx - x, PWD / 2 - y);
    return D <= FK_RANGE && (gx - x) * f > 60 && Math.abs(y - PWD / 2) < (gx - x) * f * 1.15 + 30 && !inBox(1 - team, x, y);
  }
  function fkSetup(m, team, x, y) {
    const gx = team ? 0 : PL, f = team ? -1 : 1, c = PWD / 2, b = m.ball, def = 1 - team;
    const D = Math.hypot(gx - x, c - y), taker = team === 0 ? m.me : m.players.filter(p => p.team === 1 && !p.gk && !p.sentOff).sort((a, q) => q.r - a.r)[0];
    if (!taker) return false;
    // The wall covers the near post: lined up on a point a little inside it (the middle when central).
    const near = Math.abs(y - c) < 24 ? (rnd() < .5 ? -1 : 1) : Math.sign(y - c);
    const aimY = Math.abs(y - c) < 24 ? c + near * GOAL * .2 : c + near * GOAL * .45;
    const wl = Math.hypot(gx - x, aimY - y), w = { x: (gx - x) / wl, y: (aimY - y) / wl }, pw = { x: -w.y, y: w.x };
    const wc = { x: x + w.x * WALL, y: y + w.y * WALL }, n = D < 230 ? 5 : D < 300 ? 4 : D < 360 ? 3 : 2;
    const pool = m.players.filter(p => p.team === def && !p.gk && !p.human && !p.sentOff).sort((a, q) => dist(a, wc) - dist(q, wc));
    const members = pool.slice(0, n).map((p, i) => {
      const l = (i - (n - 1) / 2) * WALL_GAP;
      p.x = wc.x + pw.x * l; p.y = wc.y + pw.y * l; p.vx = p.vy = 0; p.stun = 0; p.jz = 0; p.dir = team ? 'right' : 'left';
      return { p, l, jump: rnd() < .85 };
    });
    // Everyone else: four attackers on the edge of the box, each marked from the goal side; the rest stand back.
    const spots = [[150, -110], [138, -40], [150, 40], [138, 110]];
    const att = m.players.filter(p => p.team === team && !p.gk && p !== taker && !p.sentOff && !p.human).sort((a, q) => Math.abs(a.x - gx) - Math.abs(q.x - gx));
    const mark = pool.slice(n);
    spots.forEach(([dx, dy], i) => {
      const a = att[i], d = mark[i];
      if (a) { a.x = gx - f * dx; a.y = c + dy; a.vx = a.vy = 0; }
      if (d) { d.x = gx - f * (dx - 16); d.y = c + dy + (i < 2 ? 6 : -6); d.vx = d.vy = 0; }
    });
    for (const p of m.players) if (!p.gk && p !== taker && !members.some(q => q.p === p) && dist(p, { x, y }) < WALL) { const d = dist(p, { x, y }) || 1; p.x = clamp(x + (p.x - x) / d * WALL, 4, PL - 4); p.y = clamp(y + (p.y - y) / d * WALL, 4, PWD - 4); }
    // The keeper on his line, a step towards the side the wall leaves open.
    const k = m.players.find(p => p.gk && p.team === def);
    if (k) { gkReset(k); k.x = gx - f * 8; k.y = c - near * GOAL * .14; k.vx = k.vy = 0; k.act = k.y; }
    for (const p of m.players) if (p.gk && p !== k) gkReset(p);
    // The taker a few steps behind the ball.
    const ux = (gx - x) / D, uy = (c - y) / D;
    Object.assign(b, { x, y, z: 0, vx: 0, vy: 0, vz: 0, owner: taker, curve: null, wobble: null, dip: 0, skid: false, slow: 0, safeT: 0, intended: null, offside: false });
    b.last = taker; b.lastTeam = team;
    taker.x = x - ux * 16; taker.y = y - uy * 16; taker.fx = ux; taker.fy = uy; taker.off = 16; taker.vx = taker.vy = 0; taker.stun = 0;
    m.fk = { team, direct: true, x, y, gx, f, D, w, pw, wc, near, half: (n - 1) / 2 * WALL_GAP + 3.5, members, k, taker, style: 'curl', aim: { u: -near * .55, v: .72 }, charge: 0, charging: false, t: 0, band: null, bandKey: '' };
    m.pen = null; m.phase = 'fk'; m.charging = false; m.charge = 0;
    camera(m, 1); // a cut to the free kick, as on television
    popup(m, `Free kick · ${Math.round(D / 12.6)}m`, '#f4f2e8', true);
    say(m, `${Math.floor(minute(m)) + 1}' A free kick ${Math.round(D / 12.6)} metres out${team ? ` for ${m.plan.them.name}` : ''}. ${n} in the wall.`);
    return true;
  }
  const fkAcc = (m, p) => p.human ? clamp(m.my.long * .45 + m.my.shoot * .25 + m.my.flair * .15 + m.my.power * .15 + (m.fx.fkSkill || 0), .1, 1) : clamp((p.r - 52) / 60, .15, .75);
  const fkBendK = (m, p, st) => !st.bend ? 0 : p.human ? 140 + 160 * (m.my.flair * .5 + m.my.long * .5) * (1 + (m.fx.fkSkill || 0)) : 200;
  // Fly a free kick exactly as ballStep would (curl, dip, wobble, bounces and drag), noting where it
  // crosses the wall's line (sideways from the wall's middle, height, time) and the goal line.
  function fkFly(m, fk, v, o, from) {
    let x = from ? from.x : fk.x, y = from ? from.y : fk.y, z = from ? from.z : 0, vx = v.vx, vy = v.vy, vz = v.vz, t = 0, ct = o.ct ?? 2.5, ph = o.wob ? o.wob.ph : 0;
    const dt = 1 / 60, r = { wall: null, goal: null, pts: o.pts ? [] : null };
    let s0 = (x - fk.x) * fk.w.x + (y - fk.y) * fk.w.y;
    for (let i = 0; i < 150; i++) {
      if (o.ay && ct > 0) { vy += o.ay * dt; ct -= dt; }
      if (o.wob) vy += Math.sin(ph += o.wob.f * dt) * o.wob.amp * dt;
      x += vx * dt; y += vy * dt;
      if (o.dip && z > 0) vz -= o.dip * dt;
      vz -= GRAV * dt; z += vz * dt; t += dt;
      if (z < 0) { z = 0; vz = Math.abs(vz) > 60 ? -vz * (m.wet ? .32 : .45) : 0; }
      const k = Math.exp(-(z > 0 ? AIR : o.skid ? .45 : GROUND) * dt); vx *= k; vy *= k;
      if (r.pts) r.pts.push({ x, y, z, t });
      const s1 = (x - fk.x) * fk.w.x + (y - fk.y) * fk.w.y;
      if (!r.wall && s0 < WALL && s1 >= WALL) r.wall = { l: (x - fk.wc.x) * fk.pw.x + (y - fk.wc.y) * fk.pw.y, z, t };
      s0 = s1;
      if ((x - fk.gx) * fk.f >= 0) { r.goal = { y, z, t }; return r; }
    }
    return r;
  }
  // The man in the wall a ball at sideways offset l and height z meets at time t, if any (over the
  // top, past the end, or under the feet of a jumping wall all get through).
  function wallHit(fk, l, z, t) {
    if (Math.abs(l) > fk.half) return null;
    let best = null;
    for (const w of fk.members) if (!best || Math.abs(w.l - l) < Math.abs(best.l - l)) best = w;
    if (!best || best.p.sentOff) return null;
    const lift = best.jump ? WALL_JUMP * jumpAt(t) : 0;
    return z < WALL_TOP + lift && z + 2.5 >= lift ? best : null;
  }
  // The line of the strike: the marker (u across, ±1 at the posts; v up, 1 at the bar) is where the
  // ball goes when it is hit at the middle of the power bar, curl included. Harder rises higher and
  // bends less; softer drops sooner (into the wall) and bends more.
  const FK_REF = .55;
  function fkLine(m, fk, st, u, v, bendK) {
    const c = PWD / 2, ty = c + u * GOAL, tz = st.low ? 0 : clamp(v, .04, 1.6) * BAR;
    const sRef = st.speed[0] + (st.speed[1] - st.speed[0]) * FK_REF, dip = st.dip || 0;
    const d = Math.hypot(fk.gx - fk.x, ty - fk.y), q = AIR * d / sRef, T = q < .97 ? -Math.log(1 - q) / AIR : 4;
    const vz = st.low ? 30 : (tz + (GRAV + dip) * T * T / 2) / T;
    const side = Math.sign(ty - fk.y) || -fk.near, ay = bendK ? side * bendK : 0;
    const dirAt = a => { const dx = fk.gx - fk.x, dy = ty + a - fk.y, l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l }; };
    const o = { ay, dip, skid: !!st.low };
    let a = 0;
    if (ay) {
      // Aim off the target by the bend, found by trying it.
      const fly = a => { const w = dirAt(a); return fkFly(m, fk, { vx: w.x * sRef, vy: w.y * sRef, vz }, o).goal?.y; };
      let a0 = -side * Math.min(60, d * .15), a1 = a0 * .5, y0 = fly(a0), y1 = fly(a1);
      for (let i = 0; i < 6 && y0 != null && y1 != null && Math.abs(y1 - y0) > .01; i++) {
        const a2 = clamp(a1 + (ty - y1) * (a1 - a0) / (y1 - y0), -200, 200);
        a0 = a1; y0 = y1; a1 = a2; y1 = fly(a1);
      }
      a = a1;
    }
    return { dir: dirAt(a), r: vz / sRef, ay, dip, o, d };
  }
  function fkAim(m, fk, st, u, v, power, bendK, line) {
    const L0 = line || fkLine(m, fk, st, u, v, bendK);
    const speed = st.speed[0] + (st.speed[1] - st.speed[0]) * clamp(power, 0, 1), q = AIR * L0.d / speed;
    return { vx: L0.dir.x * speed, vy: L0.dir.y * speed, vz: st.low ? 30 : L0.r * speed, ay: L0.ay, dip: L0.dip, speed, T: q < .97 ? -Math.log(1 - q) / AIR : 4, o: L0.o };
  }
  // Which powers put the planned shot on target (clearing the wall, under the bar): the meter's green.
  function fkBand(m, fk) {
    const st = FK_STYLES[fk.style], key = `${fk.style}|${fk.aim.u.toFixed(2)}|${fk.aim.v.toFixed(2)}`;
    if (fk.bandKey === key) return fk.band;
    const bk = fkBendK(m, fk.taker, st), band = [], line = fkLine(m, fk, st, fk.aim.u, fk.aim.v, bk);
    for (let i = 0; i <= 20; i++) {
      const L0 = fkAim(m, fk, st, fk.aim.u, fk.aim.v, i / 20, bk, line), r = fkFly(m, fk, L0, L0.o);
      const blocked = r.wall && fk.members.some(w => w.jump || !st.low) && wallHit({ ...fk, members: fk.members.map(w => ({ ...w, jump: true })) }, r.wall.l, r.wall.z, r.wall.t);
      band.push(!blocked && !!r.goal && Math.abs(r.goal.y - PWD / 2) < GOAL - 2 && r.goal.z < BAR - 1);
    }
    fk.band = band; fk.bandKey = key;
    return band;
  }
  function fkStep(m, dt, inp) {
    const fk = m.fk;
    fk.t += dt;
    for (const p of m.players) { p.vx = p.vy = 0; if (p.gk) gkEase(p, dt, p === fk.k ? .75 : 0); }
    if (fk.team === 0) {
      // Aim from behind the ball: right on the stick is right in the goal, up is higher.
      const st = FK_STYLES[fk.style];
      fk.aim.u = clamp(fk.aim.u + inp.x * dt * 1.1, -1.5, 1.5);
      fk.aim.v = st.low ? .04 : clamp(fk.aim.v - inp.y * dt * 1.1, .04, 1.6);
      if (inp.shoot) { fk.charging = true; fk.charge = Math.min(1, fk.charge + dt / 1.1); }
      else if (fk.charging) { fkStrike(m, Math.max(.05, fk.charge)); return; }
      return;
    }
    // Their taker: a curler at the side the keeper leaves, or over the wall at the near post.
    if (fk.t < 1.6) return;
    const options = [['curl', -fk.near * (.55 + rnd() * .25), .55 + rnd() * .35], ['curl', fk.near * (.6 + rnd() * .2), .75 + rnd() * .15], ['driven', -fk.near * (.4 + rnd() * .3), .35 + rnd() * .3]];
    let pick = null;
    for (const [style, u, v] of options.sort(() => rnd() - .5)) {
      fk.style = style; fk.aim = { u, v };
      const band = fkBand(m, fk), on = band.map((ok, i) => ok ? i : -1).filter(i => i >= 0);
      if (on.length) { pick = on[Math.floor(on.length * (.45 + rnd() * .5))] / 20; break; }
    }
    // Not every taker judges it: a third of the time the power is a guess.
    fkStrike(m, pick != null && rnd() < .67 ? pick : .2 + rnd() * .7);
  }
  function fkStrike(m, power) {
    const fk = m.fk, st = FK_STYLES[fk.style], p = fk.taker, b = m.ball;
    // Your aim is only as true as your technique; more power, longer range and some styles miss more.
    const acc = fkAcc(m, p), spread = (.08 + (1 - acc) * .35) * st.err * (.75 + .5 * power) * (.6 + fk.D / 600) * (p.human ? 1 : 1.25);
    const tri = () => rnd() + rnd() - 1;
    // The strike itself is never quite the power you meant, either.
    power = clamp(power + tri() * (.02 + (1 - acc) * .06), 0, 1);
    const L0 = fkAim(m, fk, st, fk.aim.u + tri() * spread * 1.4, fk.aim.v + tri() * spread * 1.2, power, fkBendK(m, p, st));
    b.x = fk.x; b.y = fk.y; b.z = 0; b.owner = p; b.vz = L0.vz;
    burst(m, b.x, b.y, 8, ['#9fc78a', '#f4f2e8'], 'turf');
    kick(m, p, b.x + L0.vx, b.y + L0.vy, L0.speed, 'shot', null, 1);
    b.curve = L0.ay ? { ay: L0.ay, t: 2.5 } : null; b.dip = st.dip || 0; b.skid = !!st.low; b.slow = st.slow || 0;
    b.wobble = st.wobble ? { amp: st.wobble, f: 9 + rnd() * 3, ph: rnd() * 6.28 } : null;
    // Only the keepers can touch it until it reaches the goal line; the wall is checked on its own.
    b.safeT = Math.min(2, L0.T + .05); b.safeFor = null;
    m.fkShot = { kickT: b.kickT, fk, k: fk.k, passed: false, read: false, readAt: 0 };
    if (fk.k) { fk.k.plan = b.kickT; fk.k.act = fk.k.y; }
    m.shots[fk.team]++;
    if (p.human) { m.myShot = true; m.out.fkShots = (m.out.fkShots || 0) + 1; popup(m, `${st.name}!`, '#f2c94c'); }
    else say(m, `${Math.floor(minute(m)) + 1}' ${m.plan.them.name} go for goal from the free kick.`);
    m.fk = null; m.phase = 'live';
  }
  // Take it short instead: a normal restart, with you on the ball.
  function fkShort(m) {
    const fk = m.fk;
    if (!fk || fk.team !== 0) return;
    m.fk = { team: 0 }; m.phase = 'restart'; m.wait = .15;
    give(m, m.me);
    popup(m, 'Short free kick', '#cfe0ea');
  }
  function fkStyle(m, i) {
    const fk = m.fk, ids = fkStyles(m);
    if (!fk || fk.team !== 0 || !ids[i]) return false;
    fk.style = ids[i];
    if (FK_STYLES[fk.style].low) fk.aim.v = .04; else if (fk.aim.v < .2) fk.aim.v = .6;
    return true;
  }
  // In flight: the wall jumps, the ball gets past it or not, and the keeper reads it once it is through.
  function fkWatch(m) {
    const s = m.fkShot;
    if (!s) return;
    const b = m.ball, fk = s.fk, t = m.t - s.kickT;
    for (const w of fk.members) w.p.jz = w.jump ? WALL_JUMP * jumpAt(t) : 0;
    if (t > 2.4 || b.owner || b.kickT !== s.kickT) { for (const w of fk.members) w.p.jz = 0; m.fkShot = null; return; }
    if (!s.passed && (b.x - fk.x) * fk.w.x + (b.y - fk.y) * fk.w.y >= WALL) {
      s.passed = true;
      const l = (b.x - fk.wc.x) * fk.pw.x + (b.y - fk.wc.y) * fk.pw.y, hit = wallHit(fk, l, b.z, t);
      if (hit) {
        // Into the wall: it breaks loose.
        b.vx = -b.vx * (.12 + rnd() * .2) + (rnd() - .5) * 60; b.vy = (rnd() - .5) * 220; b.vz = 40 + rnd() * 90; b.z = Math.max(b.z, 2);
        b.curve = b.wobble = null; b.dip = 0; b.skid = false; b.slow = 0; b.safeT = 0; b.type = 'block'; b.last = hit.p; b.lastTeam = hit.p.team; b.kickT = m.t;
        popup(m, 'Into the wall!', '#f3dcd6'); OGAudio.play('hit');
        for (const w of fk.members) w.p.jz = 0;
        m.fkShot = null;
        return;
      }
      // Over the wall he is unsighted for a moment longer.
      s.readAt = m.t + (s.k ? gkReact(m, s.k) : 0) + (Math.abs(l) < fk.half + 10 ? (b.z < 6 ? .16 : .1) : .03);
    }
    if (s.passed && !s.read && m.t >= s.readAt) { s.read = true; if (s.k) fkKeeper(m, s.k); }
  }
  // The keeper's read: where the real (curling, dipping) flight crosses in front of him.
  function fkKeeper(m, k) {
    const b = m.ball, c = PWD / 2, f = k.team ? -1 : 1, gx = k.team ? PL : 0;
    if (k.gs !== 'guard' || k.holding || k.stun > 0) return;
    const r = fkFly(m, m.fkShot.fk, { vx: b.vx, vy: b.vy, vz: b.vz }, { ay: b.curve ? b.curve.ay : 0, ct: b.curve ? b.curve.t : 0, dip: b.dip, skid: b.skid, wob: b.wobble ? { ...b.wobble } : null, pts: true }, b);
    if (!r.goal || Math.abs(r.goal.y - c) > GOAL + 5 || r.goal.z > BAR + 5) return; // going wide or over: he leaves it
    let at = null, bd = 1e9;
    for (const q of r.pts) { const d = Math.hypot(q.x - k.x, q.y - k.y); if ((q.x - k.x) * f < 12 && d < bd) { bd = d; at = q; } }
    at = at || { x: gx, y: r.goal.y, z: r.goal.z, t: r.goal.t };
    const err = (rnd() - .5) * 2 * clamp(4 - (k.r - 60) * .12, 1, 5) * (1 + (b.slow || 0) * 3) * (b.wobble ? 1.8 : 1);
    const ty = at.y + err, dy = ty - k.y;
    if (Math.abs(dy) <= 6 && at.z <= 20) { k.act = ty; k.arms = at.z < 5 ? 'ready' : 'chest'; }
    else if (Math.abs(dy) <= 9 && at.z > 20) { gkState(k, 'jump', { vz: clamp(Math.sqrt(2 * GK_G * Math.max(2, at.z - 21)), 90, 230), arms: 'up', legs: 'jump' }); k.vy = dy / Math.max(.1, at.t); }
    else gkDive(m, k, ty, at.z, at.t, at.x);
  }
  function riseTo(d, speed, h) {
    const t = -Math.log(Math.max(.05, 1 - AIR * d / speed)) / AIR;
    return (h + GRAV * t * t / 2) / t;
  }
  // Where a curled shot crosses the goal line, flying exactly as ballStep moves it.
  function curveAt(b, v, ay) {
    let x = b.x, y = b.y, z = b.z, vx = v.vx, vy = v.vy, vz = v.vz;
    const dt = 1 / 60;
    for (let i = 0; i < 240; i++) {
      vy += ay * dt;
      x += vx * dt; y += vy * dt; vz -= GRAV * dt; z += vz * dt;
      if (z < 0) { z = 0; vz = Math.abs(vz) > 60 ? -vz * .45 : 0; }
      const f = Math.exp(-(z > 0 ? AIR : GROUND) * dt); vx *= f; vy *= f;
      if (x >= PL) return y;
    }
    return null;
  }
  // ---------- Legends' skill moves (D44) ----------
  // How a legend's move is played: in the legend's colour, surer (+8%) and stronger (+8% a mastery
  // level, so +40% at 5) while that legend is your active specialty.
  function legendTouch(m, mv) {
    const { L } = S, c = S.career && S.career(), l = L.LG && L.LG.LEGEND[mv.legend];
    if (!l) return null;
    const lg = c && c.legends, active = !!lg && lg.active === mv.legend, lv = active ? L.LG.level(lg, mv.legend) : 0;
    // `ink`: the colour lightened, to read on the grass (Ronaldo's green, Ramos's blue).
    return { color: l.color, ink: S.A && S.A.mix ? S.A.mix(l.color, '#ffffff', .4) : l.color, k: 1 + .08 * lv, chance: active ? .08 : 0, lv };
  }
  // Each move's own effect, after the generic beat (the man close stunned, a burst). Returns a line to
  // show under its name, or nothing.
  function legendTrick(m, mv, { k, color }) {
    const p = m.me, ax = m.aim.x, ay = m.aim.y;
    const opps = m.players.filter(o => o.team === 1 && !o.gk);
    const ahead = (o, r, cos) => { const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy) || 1; return d < r && (dx * ax + dy * ay) / d > cos; };
    const nearest = (r, cos = -2) => { let o = null, od = 1e9; for (const q of opps) if (ahead(q, r, cos) && dist(q, p) < od) { od = dist(q, p); o = q; } return o; };
    const side = Math.abs(ay) > .3 ? Math.sign(ay) : p.y < PWD / 2 ? 1 : -1;
    const shift = d => { p.y = clamp(p.y + side * d, 4, PWD - 4); };
    const buff = (kind, T) => { m.buff = { kind, color, until: m.t + T }; };
    const stun = (o, t) => { o.stun = Math.max(o.stun, t * k); o.vx *= .2; o.vy *= .2; };
    switch (mv.trick) {
      case 'dance': {
        // Samba Shuffle: everyone near freezes; their tackles are weaker for a while.
        const near = opps.filter(o => dist(o, p) < 60 * k);
        for (const o of near) stun(o, .7);
        m.lgGuardT = 2 * k; m.lgGuardK = .55; buff('dance', 2 * k);
        return near.length > 1 ? `Away from ${near.length} of them` : null;
      }
      case 'nutmeg': {
        // Cheeky Nutmeg: through his legs; he turns the wrong way and you run on to it.
        const o = nearest(48, .2);
        if (!o) { shift(8); return null; }
        const d = dist(o, p) || 1;
        stun(o, 1.1); o.vx = -ax * 60; o.vy = -ay * 60;
        loose(m, p, o.x + (o.x - p.x) / d * 32, o.y + (o.y - p.y) / d * 32, 2.6, 1);
        m.inv = Math.max(m.inv, .7);
        return 'Through the legs!';
      }
      case 'lob': {
        // Samba Lob: up over his head, down on the far side.
        const o = nearest(56, .2);
        if (!o) { shift(8); return null; }
        stun(o, .9);
        loose(m, p, p.x + ax * 72, p.y + ay * 72, 0, 1.3, .55);
        m.inv = Math.max(m.inv, .8);
        return 'Over his head!';
      }
      case 'bridge': {
        // Bridge: the ball one side of him, you round the other.
        const o = nearest(60, .2);
        if (!o) { shift(8); return null; }
        stun(o, 1);
        loose(m, p, o.x + ax * 44 + side * -ay * 14, o.y + ay * 44 + side * ax * 14, 2.4, 1.2);
        m.dashT = Math.max(m.dashT, .9); m.dashK = 1.2 * Math.min(k, 1.2);
        return 'Round him!';
      }
      case 'glide': {
        // Glide Turn: a burst that lasts, and a breath back.
        shift(10);
        m.dashT = 1.5 * k; m.dashK = 1.18; m.stamina = Math.min(1, m.stamina + .1 * k); buff('glide', 1.5 * k);
        return null;
      }
      case 'finesse': case 'strike': {
        // Open Up and Step-Over Strike: the next shot, soon, is truer (and harder for the strike).
        shift(6);
        const fin = mv.trick === 'finesse', T = (fin ? 1.6 : 1.4) * k;
        m.lgShot = { until: m.t + T, acc: Math.min(.7, (fin ? .4 : .35) * k), power: fin ? 0 : .1, name: mv.name };
        buff('shot', T);
        return 'Shoot now!';
      }
      case 'freeze': {
        // Stutter Step: the man in front is frozen; you go.
        const o = nearest(64, .1);
        if (o) stun(o, 1.3);
        m.burst = Math.max(m.burst, .9 * k); m.dashT = Math.max(m.dashT, .8); m.dashK = Math.max(m.dashK || 1, 1.15);
        return o ? 'Frozen!' : null;
      }
      case 'chop': {
        // Machine Chop: across him sharply; a lunge at you just after is often a foul.
        shift(16);
        for (const o of opps) if (dist(o, p) < 48 * k) stun(o, .8);
        m.foulT = Math.max(m.foulT, 1.6 + m.inv); m.foulK = Math.max(m.foulK || 0, .5 * Math.min(k, 1.4)); buff('foul', 1.6 + m.inv);
        return null;
      }
      case 'barge': {
        // Shoulder Drop: the closest man is knocked off balance.
        const o = nearest(34);
        if (o) { const d = dist(o, p) || 1; stun(o, 1); o.vx = (o.x - p.x) / d * 160; o.vy = (o.y - p.y) / d * 160; }
        m.inv = Math.max(m.inv, 1);
        return o ? 'Off balance!' : null;
      }
      case 'shield': {
        // Iron Shield: nobody takes it off you for a moment, and the pass after is truer.
        m.inv = Math.max(m.inv, 1.6 * k); m.holdT = 1.6 * k + 1.5; m.holdPass = .15 * k; buff('shield', 1.6 * k);
        return null;
      }
      case 'switch': case 'pause': {
        // Drag and Switch, The Pause: a better pass in the next seconds.
        const pause = mv.trick === 'pause', T = (pause ? 2.5 : 2) * k;
        if (pause) { p.vx = p.vy = 0; for (const o of opps) if (dist(o, p) < 80 * k) stun(o, .8); }
        m.lgPass = { until: m.t + T, acc: Math.min(.4, (pause ? .3 : .25) * k), long: !pause, firm: pause ? .15 : 0, name: mv.name };
        buff('pass', T);
        return 'Look up!';
      }
      case 'swerve': {
        // Heel to Heel: a sharp change of direction past those in front.
        shift(18);
        for (const o of opps) if (ahead(o, 60 * k, 0)) stun(o, .9);
        return null;
      }
      case 'velvet': {
        // Velvet Drag: past the closest man, and tackles bounce off for a while.
        shift(12);
        const o = nearest(44);
        if (o) stun(o, 1);
        m.lgGuardT = 2.5 * k; m.lgGuardK = .4; buff('velvet', 2.5 * k);
        return null;
      }
    }
    shift(8);
    return null;
  }
  function skill(m, id) {
    const { L } = S;
    const p = m.me, b = m.ball;
    if (m.cine || m.phase !== 'live' || b.owner !== p || m.skillCd > 0 || (m.pen && !m.pen.taken)) return false;
    const mv = L.MOVES[id], lg = mv.legend ? legendTouch(m, mv) : null;
    m.skillCd = .7 * (1 - (m.fx.skillCdCut || 0));
    const chance = clamp(.42 + m.my.drib * .5 + (m.fx.comboWindow || 0) + (m.fx.controlTight || 0) - (mv.stars - 1) * .05 + (lg ? lg.chance : 0), .2, .96);
    if (rnd() < chance) {
      const showboat = m.fx.skillStun || 0;
      m.inv = .45 + .1 * mv.stars; m.burst = (.5 + .08 * mv.stars) * (1 + (m.fx.burstBoost || 0)); m.skillT = .4; m.skillName = mv.name;
      for (const o of m.players) if (o.team === 1 && dist(o, p) < 50 * (1 + showboat * .4)) o.stun = (.4 + .12 * mv.stars) * (1 + showboat);
      const side = m.aim.y >= 0 ? 1 : -1;
      // A legend's move (D44) plays its own trick instead of the sidestep, in the legend's colour.
      const line = lg ? legendTrick(m, mv, lg) : null;
      if (!lg) p.y = clamp(p.y + side * 8, 0, PWD);
      popup(m, mv.name + '!', lg ? lg.ink : '#f2c94c', true);
      if (typeof line === 'string') m.popups[m.popups.length - 1].sub = line;
      if (lg) m.lgTrail = { color: lg.color, until: m.t + 1.2 };
      m.out.skills++;
      OGAudio.play('success');
      return true;
    }
    b.owner = null; b.vx = (rnd() - .5) * 120; b.vy = (rnd() - .5) * 120; b.noPick = p; b.noPickT = .5; b.last = p; b.lastTeam = 0;
    m.out.misses++; m.lostT = 4; popup(m, 'Lost it!', '#f3dcd6'); OGAudio.play('failure');
    return false;
  }
  // Teammates, opponents and keepers.
  function ai(m, dt) {
    const b = m.ball, owner = b.owner;
    const chase = [null, null];
    const held = owner && owner.holding;
    for (const team of [0, 1]) {
      if (owner && owner.team === team) continue;
      if (held) continue;
      let best = null, bd = 1e9;
      for (const p of m.players) { if (p.team !== team || p.gk || p.human || p.stun > 0) continue; const d = dist(p, b); if (d < bd) { bd = d; best = p; } }
      // Your teammates leave the ball to you when you are clearly closer.
      // (Not an opponent's pass in flight: the nearest of them still tries to read it.)
      if (team === 0 && dist(m.me, b) + 30 < bd && m.idle < 1.6 && !(!owner && b.type === 'pass' && b.lastTeam === 1)) best = null;
      // A pass in flight belongs to its receiver; the rest of the team stays in shape.
      if (!owner && b.intended && b.intended.team === team) best = b.intended.human ? null : b.intended;
      chase[team] = best;
    }
    // The defender nearest a pass's receiver tries to nip in front of them.
    let marker = null;
    if (!owner && b.intended && b.type === 'pass') {
      let md = 95;
      for (const p of m.players) { if (p.team === b.intended.team || p.gk || p.human || p.stun > 0 || p === chase[p.team]) continue; const d = dist(p, b.intended); if (d < md) { md = d; marker = p; } }
    }
    for (const p of m.players) {
      if (p.human) continue;
      if (p.gk) { keeper(m, p, dt); continue; }
      p.stun -= dt; p.cd -= dt;
      if (p.stun > 0) { p.vx *= Math.exp(-4 * dt); p.vy *= Math.exp(-4 * dt); move(m, p, dt); continue; }
      if (p === owner) { aiOwner(m, p, dt); move(m, p, dt); continue; }
      const opp = owner && owner.team !== p.team ? owner : null;
      // Receivers react to a pass after a beat (quicker for better players); markers read it at once.
      if (!owner && p === marker) steer(p, meetPoint(m, p), 1.05);
      else if (!owner && b.intended === p && m.t - b.kickT > clamp(.12 + (78 - p.r) * .012 + (p.team ? .25 : 0), .08, .7)) steer(p, meetPoint(m, p), 1.05);
      else if (p === chase[p.team]) {
        // Close down the man on the ball, or read the pass and step into its path.
        steer(p, opp ? { x: opp.x, y: opp.y } : b.type === 'pass' ? meetPoint(m, p) : { x: b.x + b.vx * .25, y: b.y + b.vy * .25 }, 1.15);
        if (opp && dist(p, opp) < 16 && p.cd <= 0) tryTackle(m, p, opp);
      } else if (opp && !opp.holding && dist(p, opp) < (opp.human ? 100 : 66) && FORMATION[p.slot][0] < .5) {
        steer(p, { x: (opp.x + (p.team ? PL - 12 : 12)) / 2 * .2 + opp.x * .8, y: opp.y }, .9);
        if (dist(p, opp) < 16 && p.cd <= 0) tryTackle(m, p, opp);
      } else {
        const t = target(m, p), far = Math.hypot(t.x - p.x, t.y - p.y) > 70;
        steer(p, t, p.team === 0 && far ? (owner && owner.team === 0 ? MATE_RUN : MATE_BACK) : .82);
      }
      move(m, p, dt);
    }
  }
  function tryTackle(m, p, owner) {
    p.cd = .6;
    let chance = .2 + (p.r - owner.r) * .012 + (p.team === 0 ? m.fx.mateTackle || 0 : 0);
    // Challenges between the other players are now and then fouls too.
    if (!owner.human && !owner.gk && rnd() < AI_FOUL * (m.wet ? 1.15 : 1) * (inBox(p.team, owner.x, owner.y) ? .25 : 1)) { aiFoul(m, p, owner); return; }
    if (owner.human) {
      // Draw the Foul: he comes through the back of you.
      if (m.foulT > 0 && m.inv <= 0 && rnd() < m.foulK) { fouled(m, p, { special: true }); return; }
      // A knock-on that runs away from your feet is easier to poke away.
      const exposed = Math.max(0, (owner.off || 8) - 9);
      chance = m.inv > 0 || m.dozeT > 0 ? 0 : clamp(.32 + (p.r - 62) * .012 - m.my.drib * .15 - m.my.strength * .06 - (m.fx.strengthBoost || 0) * .5 + exposed * .025, .06, .62);
      // Shielding: standing over the ball with your back to him.
      const d = dist(p, owner) || 1, behind = ((p.x - owner.x) * owner.fx + (p.y - owner.y) * owner.fy) / d < -.2;
      if (behind && Math.hypot(owner.vx, owner.vy) < 30) chance *= .55 - .25 * m.my.strength;
      // A late or clumsy challenge (D41): from behind, on you at speed, on a wet pitch.
      if (m.inv <= 0 && m.dozeT <= 0 && rnd() < (behind ? FOUL_BEHIND : FOUL_FRONT) * (m.burst > 0 || m.sprinting ? 1.4 : 1) * (m.wet ? 1.15 : 1) * (inBox(1, owner.x, owner.y) ? .45 : 1)) { fouled(m, p, { behind }); return; }
      if (m.sambaT > 0) chance *= .6;
      if (m.lgGuardT > 0) chance *= m.lgGuardK;
    }
    if (rnd() < chance) {
      give(m, p); owner.stun = .5;
      if (owner.human) { m.out.misses++; m.lostT = 4; popup(m, 'Dispossessed', '#f3dcd6'); }
    }
  }
  function aiOwner(m, p, dt) {
    const b = m.ball, goalX = p.team ? 0 : PL;
    // Their penalty: a short run-up, then a firm shot at a corner.
    if (m.pen && !m.pen.taken && m.pen.taker === p) { p.vx = p.vy = 0; if (m.pen.t > 1.1) shoot(m, p, 1, { x: 0, y: 0 }); return; }
    // Wall Pass: the return comes first time.
    if (m.wall && m.wall.mate === p) { const w = m.wall; m.wall = null; if (m.t - w.t < 3 && m.me.stun <= 0) { wallReturn(m, p); return; } }
    // Your team-mates (D52) put a chance away instead of passing it: an open goal at once, a clear sight of goal
    // in range after a moment's look.
    const chance = p.team === 0 && !(m.pen && !m.pen.taken) ? shotChance(m, p) : null;
    if (chance === 'open') { shoot(m, p, .8, { x: 0, y: 0 }); return; }
    if (chance === 'clear' && p.think > .3) p.think = .12 + rnd() * .18;
    // Dribble towards goal, sliding away from the nearest opponent.
    let rx = 0, ry = 0;
    for (const o of m.players) { if (o.team === p.team) continue; const d = dist(o, p); if (d < 50) { rx += (p.x - o.x) / d * (50 - d); ry += (p.y - o.y) / d * (50 - d); } }
    steer(p, { x: goalX + (p.team ? 90 : -90), y: PWD / 2 + (p.y - PWD / 2) * .6 + ry * .8 }, p.team ? .86 : MATE_CARRY);
    p.think -= dt;
    if (p.think > 0) return;
    p.think = .35 + rnd() * .45;
    const dGoal = Math.hypot(goalX - p.x, PWD / 2 - p.y), pressure = openness(m, p);
    // Opponents pick their moment a little more carefully, so better passing does not flood your goal.
    const fed = p.team === 0 && m.assistArm && m.t - m.assistArm.t < 8 ? m.fx.assistBoost || 0 : 0;
    if (chance === 'clear') {
      // Unmarked and still a way out, he carries it closer first; closed down or close in, he shoots. He does not pass it.
      const roomy = dGoal > 170 && pressure > 50;
      if (!roomy || rnd() < .15) shoot(m, p, .8, { x: 0, y: 0 });
      return;
    }
    if (dGoal < 230 && Math.abs(p.y - PWD / 2) < 190 && rnd() < (p.team ? .2 : .3) + (m.talk === 'attack' && p.team === 0 ? .08 : 0) + fed * .6) { shoot(m, p, .8, { x: 0, y: 0 }); return; }
    if (p.team === 0 && m.me.stun <= 0 && dist(p, m.me) < 660) {
      // You called for it, or you passed and ran on for the return (a one-two).
      const me = m.me, ot = m.oneTwo && m.oneTwo.mate === p && m.t - m.oneTwo.t < 3 + (m.fx.giveGo ? 1.5 : 0);
      const runningOn = ot && me.x - p.x > 10 && Math.hypot(me.vx, me.vy) > 50;
      const block = laneBlock(m, p, me), lane = (!block || (block < .7 && dist(p, me) > 130)) && openness(m, me) > 18;
      // They mostly wait while you stand offside.
      if ((m.callT > 0 || runningOn) && lane && (!offsideAt(m, me) || rnd() < .3)) { passTo(m, p, me, .92); m.callT = 0; m.oneTwo = null; if (runningOn) popup(m, 'One-two!', '#cfe0ea'); return; }
    }
    if (pressure < 38 || rnd() < .26) { const t = bestTarget(m, p); if (t) { passTo(m, p, t, clamp(.4 + (p.r - 50) / 80 + (p.team === 0 ? m.fx.matePass || 0 : 0), .35, .92)); return; } }
  }
  // How clear a shot p has (D52): 'open' when the keeper is out of the way, 'clear' when the goal is in range and
  // in view with no defender in the way, otherwise null.
  function shotChance(m, p) {
    const gx = p.team ? 0 : PL, c = PWD / 2, f = p.team ? -1 : 1, dx = (gx - p.x) * f, d = Math.hypot(gx - p.x, c - p.y);
    if (dx < 8 || d > 300) return null;
    // The goal mouth as seen from here: too narrow from a tight angle.
    if (Math.abs(Math.atan2(c + GOAL - p.y, dx) - Math.atan2(c - GOAL - p.y, dx)) < .2) return null;
    const ux = (gx - p.x) / d, uy = (c - p.y) / d;
    for (const o of m.players) {
      if (o.team === p.team || o.gk || o.sentOff || o.stun > 0) continue;
      const along = (o.x - p.x) * ux + (o.y - p.y) * uy, off = Math.abs((o.x - p.x) * uy - (o.y - p.y) * ux);
      if (along > 4 && along < d && off < 12 + along * .08) return null;
    }
    const k = m.players.find(o => o.gk && o.team !== p.team);
    if (!k || ['dive', 'down', 'rise', 'smother'].includes(k.gs)) return 'open';
    const kAlong = (k.x - p.x) * ux + (k.y - p.y) * uy, kOff = Math.abs((k.x - p.x) * uy - (k.y - p.y) * ux);
    return kAlong < 0 || kOff > GOAL * .9 ? 'open' : 'clear';
  }
  function bestTarget(m, p, backOk) {
    let best = null, bs = -60;
    for (const t of m.players) {
      if (t.team !== p.team || t === p || t.gk) continue;
      const d = dist(p, t);
      if (d < 40 || d > 600) continue;
      const fwd = p.team ? p.x - t.x : t.x - p.x;
      if (!backOk && fwd < -180) continue;
      const block = laneBlock(m, p, t), open = openness(m, t);
      const score = fwd * .45 + Math.min(150, open) * .6 - d * .15 + (t.human && open > 24 ? 30 : 0) - (open < 18 ? 60 : 0) - (block ? (d > 130 && block < .7 && !p.team ? 45 : 150) : 0) - (t.human && offsideAt(m, t) ? 120 : 0);
      if (score > bs) { bs = score; best = t; }
    }
    return best;
  }
  // ---------- Goalkeepers ----------
  // A keeper's body is a set of joints (forward, across, height from the ground under his hips), posed from a few
  // numbers: how far he crouches, how far he tilts over to side s as he dives, how far he pitches forward, and the
  // height of his hips. The same joints draw him and decide whether the ball meets his gloves, arms, body or legs.
  const GK_G = 760, GK_TILT = 7.5, GK_STAND = 10.8, GK_LIE = 3.2;
  const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const KEEP = { gs: 'guard', gt: 0, hz: GK_STAND, vz: 0, tilt: 0, tiltT: 0, pitch: 0, pitchT: 0, s: 1, crouch: 0, arms: 'down', legs: 'stand', k: 0, holding: false, plan: null, act: 0, sent: false };
  function gkReset(p) { Object.assign(p, KEEP); }
  function gkState(p, gs, o) { p.gs = gs; p.gt = 0; p.k = 0; p.sent = false; Object.assign(p, o); }
  function gkBody(p) {
    const c = p.crouch, s = p.s, legs = p.legs, arms = p.arms, k = p.k, fr = Math.floor(p.anim) % 4;
    const lean = legs === 'split' || legs === 'tuck' ? .6 : 2.2 * c, drop = 2.5 * c;
    const J = { hipA: [0, -1.2, 0], hipB: [0, 1.2, 0] };
    const set = (l, spread) => {
      const hh = 10.3 - drop, kf = Math.sqrt(Math.max(.2, 27 - (hh / 2) ** 2));
      return [[.3 + kf * .9, l * spread * .9, -hh / 2], [0, l * spread, -hh]];
    };
    if (legs === 'split') {
      // Diving: the leg on the side he dives to is straight, the other trails.
      const straight = l => [[.8, l * 1.3, -5], [.4, l * 1.4, -10.2]], trail = l => [[2, l * 1.5, -4.3], [-1.6, l * 1.9, -8.1]];
      [J.kneeA, J.ankA] = s > 0 ? trail(-1) : straight(-1); [J.kneeB, J.ankB] = s > 0 ? straight(1) : trail(1);
    } else if (legs === 'tuck') {
      J.kneeA = [2.8, -1.5, -4]; J.ankA = [-.4, -1.7, -7.4]; J.kneeB = [3.2, 1.5, -3.6]; J.ankB = [0, 1.7, -7];
    } else if (legs === 'kick') {
      J.kneeA = [.4, -1.4, -5.1]; J.ankA = [0, -1.6, -10.3];
      const a = (-45 + 125 * k) * Math.PI / 180, bend = (75 - 70 * k) * Math.PI / 180, kn = [5.2 * Math.sin(a), 1.4, -5.2 * Math.cos(a)];
      J.kneeB = kn; J.ankB = [kn[0] + 5.1 * Math.sin(a - bend), 1.6, kn[2] - 5.1 * Math.cos(a - bend)];
    } else if (legs === 'run') {
      const st = fr === 1 ? 1 : fr === 3 ? -1 : 0;
      J.kneeA = [.6 + st * 1.6, -1.4, -5]; J.ankA = [st * 2.4, -1.5, -10.3 + (st < 0 ? .8 : 0)];
      J.kneeB = [.6 - st * 1.6, 1.4, -5]; J.ankB = [-st * 2.4, 1.5, -10.3 + (st > 0 ? .8 : 0)];
    } else if (legs === 'jump') {
      J.kneeA = [1.6, -1.5, -4.8]; J.ankA = [-.4, -1.4, -9.4]; J.kneeB = [1.1, 1.5, -5]; J.ankB = [-.8, 1.5, -9.8];
    } else {
      // Standing or set; shuffling steps open and close the feet.
      const spread = 1.6 + 1.8 * c + (fr === 1 ? .9 : fr === 3 ? -.5 : 0);
      [J.kneeA, J.ankA] = set(-1, spread); [J.kneeB, J.ankB] = set(1, spread);
    }
    J.neck = [lean, 0, 7.3 - .4 * c]; J.head = [lean * 1.25, 0, 10.4 - .5 * c];
    J.shA = [lean * .85, -2.5, 6.2 - .3 * c]; J.shB = [lean * .85, 2.5, 6.2 - .3 * c];
    // Arms: an elbow and a hand offset from each shoulder (across mirrored for the far arm).
    const AR = {
      down: [[.3, .6, -3.3], [.4, .1, -3.3]], ready: [[2, 1.2, -2.4], [2.1, .6, -1.9]], up: [[.4, .2, 4.6], [.4, -.3, 4.2]],
      reach: [[1.3, .1, 4.4], [1.4, -.4, 4]], chest: [[1.9, .6, -2.6], [1.4, -1.6, 1.4]], wide: [[.3, 2.2, -1.8], [.3, 2.8, -.6]]
    };
    const arm = (side, [d1, d2]) => {
      const l = side === 'A' ? -1 : 1, sh = J['sh' + side], el = [sh[0] + d1[0], sh[1] + l * d1[1], sh[2] + d1[2]];
      J['el' + side] = el; J['ha' + side] = [el[0] + d2[0], el[1] + l * d2[1], el[2] + d2[2]];
    };
    if (arms === 'aim') {
      // Both arms stretched at angle phi from the line of his body towards side s (0 = above his head), hands together.
      const ph = p.phi || 0, dir = [.25, s * Math.sin(ph), Math.cos(ph)], sm = [lean * .85, 0, 6.2 - .3 * c];
      const hand = [sm[0] + 9 * dir[0], sm[1] + 9 * dir[1], sm[2] + 9 * dir[2]];
      for (const [side, l] of [['A', -1], ['B', 1]]) {
        const sh = J['sh' + side];
        J['el' + side] = [(sh[0] + hand[0]) / 2 + .6, (sh[1] + hand[1]) / 2 + l * .5 * Math.cos(ph), (sh[2] + hand[2]) / 2];
        J['ha' + side] = [hand[0] + l * .9, hand[1] + l * .7 * Math.cos(ph), hand[2] - l * .7 * s * Math.sin(ph)];
      }
    } else if (arms === 'throw') { arm('A', [[2, .6, -1.5], [2.2, .4, -.8]]); arm('B', [lerp3([-1.8, .4, 2.6], [1.8, .3, 3], k), lerp3([-1.6, .2, 3.2], [2.6, .1, 1.2], k)]); }
    else if (arms === 'run') { const st = fr === 1 ? 1 : fr === 3 ? -1 : 0; arm('A', [[-st * 1.3, .5, -3], [.6, 0, -3]]); arm('B', [[st * 1.3, .5, -3], [.6, 0, -3]]); }
    else { arm('A', AR[arms] || AR.down); arm('B', AR[arms] || AR.down); }
    // Pitch forward, tilt over to side s, then lift to the height of the hips.
    const cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), ct = Math.cos(p.tilt), st = Math.sin(p.tilt);
    for (const n in J) {
      const [a0, l0, h0] = J[n], a1 = a0 * cp + h0 * sp, h1 = -a0 * sp + h0 * cp;
      J[n] = [a1, l0 * ct + s * h1 * st, -s * l0 * st + h1 * ct + p.hz];
    }
    return J;
  }
  const gkHands = J => lerp3(J.haA, J.haB, .5);
  // A keeper's shadow: every limb cast onto the grass (along the sun, or straight down under floodlights),
  // drawn solid off screen and laid down at one strength so overlapping limbs do not darken it.
  let gkShadowCv = null;
  function gkShadow(g, sx, sy, q, f, night) {
    if (typeof document === 'undefined') return;
    if (!gkShadowCv) { gkShadowCv = document.createElement('canvas'); gkShadowCv.width = 84; gkShadowCv.height = 64; }
    const c = gkShadowCv.getContext('2d'), J = q.J, ox = 28, oy = 32, kx = night ? 0 : .32, ky = night ? 0 : .06;
    c.clearRect(0, 0, 84, 64); c.strokeStyle = '#000'; c.lineCap = 'round'; c.lineJoin = 'round';
    const G = j => [ox + f * j[0] + (j[2] + q.lift) * kx, oy + j[1] + (j[2] + q.lift) * ky];
    const line = (w, ...js) => { c.lineWidth = w; c.beginPath(); js.forEach((j, i) => { const [x, y] = G(j); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); };
    line(3.2, J.ankA, J.kneeA, J.hipA); line(3.2, J.ankB, J.kneeB, J.hipB);
    line(5, lerp3(J.hipA, J.hipB, .5), J.neck); line(4.8, J.neck, J.head);
    line(2.6, J.shA, J.elA, J.haA); line(2.6, J.shB, J.elB, J.haB);
    g.globalAlpha = night ? .17 : .2; g.drawImage(gkShadowCv, Math.round(sx) - ox, Math.round(sy) - oy + 1); g.globalAlpha = 1;
  }
  // The pose to draw, rounded so the painted frames can be reused; lift raises a pose clear of the ground
  // (a jump, the top of a dive) so it fits the painted frame.
  function gkPose(p) {
    const q = {
      legs: p.legs, arms: p.arms, s: p.tilt > .05 ? p.s : 1, crouch: Math.round(p.crouch * 4) / 4,
      k: p.arms === 'throw' || p.legs === 'kick' ? Math.round(p.k * 8) / 8 : 0, phi: p.arms === 'aim' ? Math.round((p.phi || 0) * 6) / 6 : 0,
      anim: p.legs === 'run' || p.legs === 'stand' ? Math.floor(p.anim) % 4 : 0,
      pitch: Math.round(p.pitch * 10) / 10, tilt: Math.round(p.tilt * 10) / 10, hz: Math.round(p.hz)
    };
    let J = gkBody(q), low = 99;
    for (const n in J) low = Math.min(low, J[n][2]);
    const lift = Math.max(0, Math.floor(low - .5));
    if (lift) { q.hz -= lift; J = gkBody(q); }
    return { J, lift, key: [q.legs, q.arms, q.s, q.crouch, q.k, q.phi, q.anim, q.pitch, q.tilt, q.hz].join() };
  }
  // The parts the ball can hit, as capsules whose radius includes the ball's.
  function gkParts(J) {
    const hip = lerp3(J.hipA, J.hipB, .5);
    return [
      { part: 'hand', a: J.haA, b: J.haA, r: 4.2 }, { part: 'hand', a: J.haB, b: J.haB, r: 4.2 },
      { part: 'body', a: hip, b: J.head, r: 5.2 },
      { part: 'arm', a: J.shA, b: J.haA, r: 3.3 }, { part: 'arm', a: J.shB, b: J.haB, r: 3.3 },
      { part: 'leg', a: J.hipA, b: J.ankA, r: 3.6 }, { part: 'leg', a: J.hipB, b: J.ankB, r: 3.6 }
    ];
  }
  // Closest distance between segments p1–q1 and p2–q2 (3D).
  function segDist(p1, q1, p2, q2) {
    const d1 = [q1[0] - p1[0], q1[1] - p1[1], q1[2] - p1[2]], d2 = [q2[0] - p2[0], q2[1] - p2[1], q2[2] - p2[2]], r = [p1[0] - p2[0], p1[1] - p2[1], p1[2] - p2[2]];
    const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
    let s = 0, t = 0;
    if (a < 1e-9 && e < 1e-9) return Math.sqrt(dot(r, r));
    if (a < 1e-9) t = clamp(f / e, 0, 1);
    else {
      const c = dot(d1, r);
      if (e < 1e-9) s = clamp(-c / a, 0, 1);
      else {
        const b = dot(d1, d2), den = a * e - b * b;
        s = den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0;
        t = (b * s + f) / e;
        if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
      }
    }
    const cx = p1[0] + d1[0] * s - p2[0] - d2[0] * t, cy = p1[1] + d1[1] * s - p2[1] - d2[1] * t, cz = p1[2] + d1[2] * s - p2[2] - d2[2] * t;
    return Math.hypot(cx, cy, cz);
  }
  const inBox = (team, x, y) => (team ? x > PL - 206 : x < 206) && Math.abs(y - PWD / 2) < 252;
  // Reaction time. Shots here fly about half again as fast as real ones, so this is scaled down to match.
  // A special shot (b.slow) makes their keeper slower still.
  const gkReact = (m, k) => clamp(.07 - (k.r - 62) * .002, .035, .11) * (k.team ? 1.1 + (m.fx.keeperSlow || 0) : .85) + (k.team ? (m.ball.slow || 0) * .5 : 0);
  const gkSpeed = (m, k) => (190 + (k.r - 60) * 3) * (k.team ? (.96 - (m.fx.keeperSlow || 0) * .5) * (1 - (m.ball.slow || 0) * .6) : 1.08);
  // Where a loose ball heading for his goal will cross the plane through the keeper, square to the pitch.
  function crossing(m, k) {
    const b = m.ball, f = k.team ? -1 : 1, gx = k.team ? PL : 0, c = PWD / 2;
    if (b.owner || b.lastTeam === k.team || -b.vx * f < 80 || (b.x - k.x) * f < -4 || (b.x - k.x) * f > 620) return null;
    // If it is going in, the point of its path nearest him (from a tight angle that can be beside or behind him).
    let at = null, bd = 1e9;
    for (let tau = 0; tau <= 1.6; tau += .02) {
      const q = ballAt(m, tau), d = Math.hypot(q.x - k.x, q.y - k.y);
      if ((q.x - k.x) * f < 12 && d < bd) { bd = d; at = { x: q.x, y: q.y, z: q.z, T: tau }; }
      if ((q.x - gx) * f <= 0) return Math.abs(q.y - c) < GOAL + 5 && q.z < BAR + 5 ? at || { x: q.x, y: q.y, z: q.z, T: tau } : null;
    }
    return null;
  }

  // Launch a dive so his gloves meet the ball at (y, z) in T seconds, as far as his spring allows.
  function gkDive(m, k, y, z, T, x = k.x) {
    const f = k.team ? -1 : 1, dy = y - k.y, s = dy < 0 ? -1 : 1;
    T = Math.max(.08, T);
    // Hips at the right height when the ball arrives: a spring for a high ball, a collapse for a low one near him.
    const hzT = z < 8 ? 4.5 : clamp(z * .55, 6, 18);
    const Ta = T * .85, vz = clamp((hzT - k.hz + GK_G * Ta * Ta / 2) / Ta, -60, 240);
    const tiltT = clamp(Math.acos(clamp((z - hzT) / 15, -1, 1)), .55, 1.5), rate = clamp(tiltT / (T * .85), GK_TILT, 13);
    const tc = Math.min(tiltT, rate * T), reach = 15 * Math.sin(tc) + 1.5;
    const v = Math.min(gkSpeed(m, k), Math.max(0, Math.abs(dy) + 3 - reach) / T * 1.1 + 12);
    // Arms aimed from his shoulders at where the ball will be, in the frame of his tilted body.
    const dl = Math.abs(dy) - v * T - 6.2 * Math.sin(tc), dh = z + 1.5 - hzT - 6.2 * Math.cos(tc);
    const phi = clamp(Math.atan2(dl, dh) - tc, -.3, 2.3);
    gkState(k, 'dive', { s, tiltT, rate, vz, T, hzT, phi, legs: 'split', arms: 'aim', pitchT: .38, crouch: 0 });
    k.vy = s * v; k.vx = clamp((x - k.x) / T, -110, 110) + f * 12;
  }
  // The ball meets the keeper: he holds it, or it comes off him.
  function gkSave(m, k, part) {
    const b = m.ball, f = k.team ? -1 : 1, speed = Math.hypot(b.vx, b.vy);
    const stretched = k.gs === 'dive' && k.tilt > .95 && part === 'hand';
    const hands = part !== 'leg' && k.gs !== 'down' && k.gs !== 'rise' && inBox(k.team, b.x, b.y);
    const sure = clamp(.97 - Math.max(0, speed - 230) / 600 - (stretched ? .3 : 0) - (part === 'arm' ? .2 : 0) + (k.r - 66) * .012 - (b.slow || 0) - (m.wet ? .1 : 0), 0, .95);
    const shot = b.type === 'shot', mine = b.last && b.last.human;
    b.x = clamp(b.x, 1, PL - 1);
    if ((k.gs === 'guard' || k.gs === 'jump') && speed < 260) {
      // A slow ball is simply gathered (with his feet outside his box).
      give(m, k);
      if (inBox(k.team, b.x, b.y)) { k.holding = true; k.holdT = .8 + rnd() * 1.2; if (k.gs === 'guard') gkState(k, 'hold', { arms: 'chest' }); }
      if (shot) popup(m, 'Saved!', '#cfe0ea');
      return;
    }
    if (hands && rnd() < sure) {
      give(m, k); k.holding = true; k.holdT = .7 + rnd() * 1.1;
      if (k.gs === 'guard') gkState(k, 'hold', { arms: 'chest' });
      if (shot) popup(m, stretched ? 'What a save!' : 'Saved!', '#cfe0ea');
    } else {
      // Parried: off the gloves towards the side he dived to, or off his body back into play; a high one tipped over.
      const tip = part === 'hand' && b.z > 20 && rnd() < .6, side = k.gs === 'dive' ? k.s : Math.sign(b.y - k.y) || (rnd() < .5 ? -1 : 1);
      // A hand parry goes wide, towards the side he dived to; off his body it drops in front of him.
      b.vx = tip ? -f * (40 + rnd() * 50) : f * Math.abs(b.vx) * (part === 'hand' ? .04 + rnd() * .16 : .28 + rnd() * .22);
      b.vy = b.vy * .3 + side * (part === 'hand' ? 120 + rnd() * 160 : 20 + rnd() * 90);
      b.vz = tip ? 150 + rnd() * 60 : 30 + rnd() * 70;
      b.last = k; b.lastTeam = k.team; b.type = 'parry'; b.intended = null; b.noPick = k; b.noPickT = .35; b.kickT = m.t; b.passTeam = null;
      if (shot) popup(m, tip ? 'Tipped over!' : stretched ? 'What a save!' : part === 'hand' ? 'Saved!' : 'Blocked!', '#cfe0ea');
      burst(m, b.x, b.y, 5, ['#f4f2e8', '#9fc78a'], 'turf');
    }
    if (shot) { if (rnd() < .7) say(m, `${Math.floor(minute(m))}' ${mine ? 'Saved by the keeper!' : k.team ? 'Saved by the keeper!' : 'Your keeper saves it!'}`); OGAudio.play('hit'); }
  }
  // The ball's path this frame against the keeper's body.
  function gkTouch(m, k, from) {
    const b = m.ball, f = k.team ? -1 : 1;
    if (b.owner || (b.noPick === k && b.noPickT > 0) || Math.abs(b.x - k.x) > 50 || Math.abs(b.y - k.y) > 50) return false;
    if (b.lastTeam === k.team && b.type !== 'parry') return false; // his own side's passes are played with his feet
    const J = gkBody(k), loc = (x, y, z) => [(x - k.x) * f, y - k.y, z + 1.5];
    const a = loc(from.x, from.y, from.z), c = loc(b.x, b.y, b.z);
    for (const pt of gkParts(J)) if (segDist(a, c, pt.a, pt.b) < pt.r) { gkSave(m, k, pt.part); return true; }
    return false;
  }
  // Bring a keeper's pose (crouch, tilt, pitch, hips) towards what his state wants.
  function gkEase(p, dt, crouch, hz) {
    const e = Math.min(1, dt * 10);
    p.crouch += (crouch - p.crouch) * e; p.tilt += (p.tiltT - p.tilt) * e; p.pitch += (p.pitchT - p.pitch) * e;
    p.hz += ((hz ?? GK_STAND - 2.5 * p.crouch) - p.hz) * e;
  }
  function keeper(m, p, dt, idle) {
    if (!p.gs) gkReset(p);
    const b = m.ball, gx = p.team ? PL : 0, c = PWD / 2, f = p.team ? -1 : 1;
    p.gt += dt; p.cd -= dt; p.stun -= dt;
    p.s = p.s || 1;
    switch (p.gs) {
      case 'dive': {
        p.tilt = Math.min(p.tiltT, p.tilt + (p.rate || GK_TILT) * dt); p.pitch += (p.pitchT - p.pitch) * Math.min(1, dt * 8);
        p.vz -= GK_G * dt; p.hz += p.vz * dt;
        // At full stretch before the ball arrives he holds his height for it (low dives skim the grass).
        if (p.vz < 0 && p.gt < p.T + .04 && p.hz < p.hzT) { p.hz = p.hzT; p.vz = -1; }
        if (p.hz < GK_LIE + .6) { p.hz = GK_LIE + .6; p.vz = Math.max(0, p.vz); }
        if (p.vz <= 0 && p.gt > (p.T || 0) + .04 && p.hz <= GK_LIE + .7 + 7.6 * Math.cos(p.tilt)) {
          gkState(p, 'down', { tiltT: 1.45, pitchT: .4, legs: 'tuck', arms: p.holding ? 'chest' : 'aim', phi: Math.min(p.phi || 0, .4), downT: .3 + clamp(70 - p.r, 0, 20) * .01 });
          p.vy *= .45; p.vx *= .3;
        }
        move(m, p, dt);
        return;
      }
      case 'smother': {
        p.pitch = Math.min(p.pitchT, p.pitch + 9 * dt); p.hz += (GK_LIE + 1 - p.hz) * Math.min(1, dt * 9);
        if (p.gt > .22) { gkState(p, 'down', { tiltT: 0, pitchT: 1.4, legs: 'tuck', downT: .38 }); p.vx *= .3; p.vy *= .3; }
        move(m, p, dt);
        return;
      }
      case 'down': {
        gkEase(p, dt, 0, GK_LIE);
        p.vx *= Math.exp(-7 * dt); p.vy *= Math.exp(-7 * dt);
        if (p.arms === 'aim') p.phi += (.1 - p.phi) * Math.min(1, dt * 6);
        if (p.gt > p.downT) gkState(p, 'rise', { tiltT: 0, pitchT: 0, legs: 'stand', arms: p.holding ? 'chest' : 'down' });
        move(m, p, dt);
        return;
      }
      case 'rise': {
        p.vx = p.vy = 0;
        const e = Math.min(1, dt * 9);
        p.tilt += -p.tilt * e; p.pitch += -p.pitch * e; p.crouch += (.6 - p.crouch) * e; p.hz += (GK_STAND - 1.5 - p.hz) * e;
        if (p.gt > .26) { gkState(p, p.holding ? 'hold' : 'guard', { tilt: 0, pitch: 0, tiltT: 0, pitchT: 0, arms: p.holding ? 'chest' : 'ready' }); }
        return;
      }
      case 'jump': {
        p.vz -= GK_G * dt; p.hz += p.vz * dt; p.vx *= Math.exp(-3 * dt); p.vy *= Math.exp(-3 * dt);
        if (p.vz < 0 && p.hz <= GK_STAND) { p.hz = GK_STAND; gkState(p, p.holding ? 'hold' : 'guard', { legs: 'stand', arms: p.holding ? 'chest' : 'ready' }); }
        move(m, p, dt);
        return;
      }
      case 'hold': {
        // Walk out with the ball, then throw it to a free teammate or punt it upfield.
        p.arms = 'chest'; p.crouch += -p.crouch * Math.min(1, dt * 8); p.hz = GK_STAND - 2.5 * p.crouch;
        const spot = { x: gx + f * 60, y: clamp(p.y, c - 70, c + 70) };
        const moving = dist(p, spot) > 6 && p.gt < p.holdT;
        p.legs = moving ? 'run' : 'stand';
        if (moving) steer(p, spot, .42); else p.vx = p.vy = 0;
        move(m, p, dt);
        if (idle || p.gt < p.holdT) return;
        let t = bestTarget(m, p, true);
        if (p.team === 0 && m.callT > 0 && m.me.stun <= 0 && dist(p, m.me) < 330 && openness(m, m.me) > 24) t = m.me;
        if (t && dist(p, t) < 330 && openness(m, t) > 26) gkState(p, 'throw', { target: t, arms: 'throw', legs: 'stand' });
        else gkState(p, 'punt', { arms: 'wide', legs: 'kick' });
        p.vx = p.vy = 0;
        return;
      }
      case 'throw': {
        p.k = Math.min(1, p.gt / .34);
        if (!p.sent && p.k >= .6) {
          p.sent = true; p.holding = false;
          const t = p.target, d = dist(p, t);
          if (d < 190) b.z = 2;
          passTo(m, p, t, .93);
          if (d >= 190) { b.vz = 70; b.z = Math.max(b.z, 9); }
          if (t.human) popup(m, 'Keeper throws it to you', '#cfe0ea');
        }
        if (p.gt > .45) gkState(p, 'guard', { arms: 'down', legs: 'stand' });
        return;
      }
      case 'punt': {
        p.k = Math.min(1, p.gt / .5);
        if (!p.sent && p.k >= .62) {
          p.sent = true; p.holding = false; b.z = 3;
          kick(m, p, gx + f * (PL * .42 + rnd() * 140), c + (rnd() - .5) * 380, 640, 'pass', null, .75);
          b.vz = 240;
        }
        if (p.gt > .6) gkState(p, 'guard', { arms: 'down', legs: 'stand' });
        return;
      }
      case 'kick': {
        p.k = Math.min(1, p.gt / .32);
        if (!p.sent && p.k >= .55) {
          p.sent = true;
          const t = bestTarget(m, p, true);
          if (b.owner === p) { if (t) passTo(m, p, t, .85); else kick(m, p, gx + f * PL * .4, c + (rnd() - .5) * 300, 560, 'pass', null, .7); }
        }
        if (p.gt > .42) gkState(p, 'guard', { arms: 'down', legs: 'stand' });
        return;
      }
    }
    // Guarding the goal.
    p.legs = 'stand'; p.tiltT = 0; p.pitchT = 0;
    if (m.fkShot && m.fkShot.k === p && !b.owner && !idle) { gkEase(p, dt, .8); p.arms = 'ready'; steer(p, { x: p.x, y: p.act ?? p.y }, .7); move(m, p, dt); return; }
    if (b.owner === p) {
      // The ball at his feet (a goal kick or a back-pass): look up, then play it.
      p.vx = p.vy = 0; p.think -= dt; gkEase(p, dt, 0); p.arms = 'down';
      if (!idle && p.think <= 0) gkState(p, 'kick', { legs: 'kick', arms: 'wide' });
      move(m, p, dt);
      return;
    }
    if (idle) { gkEase(p, dt, 0); p.arms = 'down'; steer(p, keeperSpot(m, p), .6); move(m, p, dt); return; }
    const o = b.owner, danger = (o && o.team !== p.team && Math.abs(o.x - gx) < 420) || (!o && b.lastTeam !== p.team && Math.abs(b.x - gx) < 420);
    // A shot: after his reaction time he sets, steps, jumps or dives for it.
    const X = p.stun > 0 ? null : crossing(m, p);
    if (X && p.plan !== b.kickT && m.t - b.kickT >= gkReact(m, p)) {
      p.plan = b.kickT;
      const err = (rnd() - .5) * 2 * clamp(4 - (p.r - 60) * .12, 1, 5) * (Math.hypot(b.vx, b.vy) > 520 ? 1.2 : 1) * (1 + (b.slow || 0) * 3);
      const ty = X.y + err, dy = ty - p.y;
      if (Math.abs(dy) <= 6 && X.z <= 20) { p.act = ty; p.arms = X.z < 5 ? 'ready' : 'chest'; }
      else if (Math.abs(dy) <= 9 && X.z > 20) { gkState(p, 'jump', { vz: clamp(Math.sqrt(2 * GK_G * Math.max(2, X.z - 21)), 90, 230), arms: 'up', legs: 'jump' }); p.vy = dy / Math.max(.1, X.T); move(m, p, dt); return; }
      else if (Math.abs(dy) < 6 + 70 * X.T && X.T > .32) { p.act = ty; p.arms = 'ready'; }
      else { gkDive(m, p, ty, X.z, X.T, X.x); move(m, p, dt); return; }
    }
    if (X && p.plan === b.kickT) {
      // Braced for the shot he has read: shuffle across into its path.
      gkEase(p, dt, X.z < 5 ? 1 : .7);
      steer(p, { x: p.x, y: p.act || p.y }, .7);
      move(m, p, dt);
      return;
    }
    p.arms = danger ? 'ready' : 'down';
    let spot = keeperSpot(m, p), k = .8, crouch = danger ? .75 : 0;
    if (o && o.team !== p.team && !(m.pen && !m.pen.taken) && Math.abs(o.x - gx) < 150 && Math.abs(o.y - c) < 160) {
      // One on one: rush out and spread himself, then go down at the attacker's feet.
      spot = o; k = 1; crouch = .4;
      if (dist(p, o) < 21 && p.cd <= 0) {
        p.cd = 1;
        const win = rnd() < (o.human ? (m.inv > 0 ? 0 : .5 - m.my.drib * .15) : .45);
        const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy) || 1;
        gkState(p, 'smother', { pitchT: 1.4, tiltT: 0, legs: 'tuck', arms: 'reach', crouch: 0 });
        p.vx = dx / d * 170; p.vy = dy / d * 170;
        if (win) { give(m, p); p.holding = true; p.holdT = .4 + rnd() * .6; o.stun = .4; if (o.human) { m.out.misses++; popup(m, 'Keeper takes it', '#f3dcd6'); } }
        move(m, p, dt);
        return;
      }
    } else if (!o && b.lastTeam !== p.team && (b.z > 12 || b.vz > 40)) {
      // A high ball dropping into his area: come and claim it, jumping for it at the end.
      let claim = false;
      for (let tau = .05; tau < 1.6; tau += .05) {
        const q = ballAt(m, tau);
        if (q.z < 30 && tau > .1) {
          if (inBox(p.team, q.x, q.y) && Math.abs(q.x - gx) < 130 && Math.hypot(q.x - p.x, q.y - p.y) < p.speed * (tau + .2)) { spot = q; k = 1; claim = true; }
          break;
        }
      }
      if (claim && dist(p, b) < 22 && b.z > 16 && b.z < 40 && b.vz < 80) { gkState(p, 'jump', { vz: 170, arms: 'up', legs: 'jump' }); move(m, p, dt); return; }
    } else if (!o && Math.abs(b.x - gx) < 90 && Math.abs(b.y - c) < 110 && Math.hypot(b.vx, b.vy) < 160) { spot = b; k = 1; }
    gkEase(p, dt, Math.hypot(p.vx, p.vy) > 90 ? 0 : crouch);
    steer(p, spot, k * (crouch > .5 && spot !== b ? .75 : 1));
    move(m, p, dt);
  }
  function ballStep(m, dt) {
    const b = m.ball;
    if (b.owner) {
      const o = b.owner;
      if (o.gk && o.holding) {
        // In his gloves (dropping it onto his foot as he punts).
        const h = gkHands(gkBody(o)), f = o.team ? -1 : 1;
        const drop = o.gs === 'punt' ? clamp((o.k - .25) / .35, 0, 1) : 0;
        b.x = clamp(o.x + f * (h[0] + 1.8), 3, PL - 3); b.y = o.y + h[1] + .5; b.z = Math.max(1.5, h[2] * (1 - drop) + 2 * drop);
        return;
      }
      if (o.fx === undefined) { o.fx = o.team ? -1 : 1; o.fy = 0; o.off = 8; }
      const moving = Math.hypot(o.vx, o.vy) > 20;
      let want = !o.human ? 8 : !moving ? 6 : m.sprinting ? 10 + (1 - m.my.ctrl) * 7 : 7 + (1 - m.my.ctrl) * 3;
      if (o.human) want = 6 + (want - 6) * (1 - (m.fx.touchTight || 0));
      o.off += (want - o.off) * Math.min(1, 8 * dt);
      const swirl = o.human && m.skillT > 0 ? Math.sin(m.skillT * 30) * 5 : 0;
      b.x = o.x + o.fx * o.off + swirl; b.y = o.y + o.fy * o.off * .7 + 2; b.z = 0;
      // A keeper who claims the ball behind his line brings it back into play: his kick is never an own goal.
      if (o.gk) b.x = clamp(b.x, 3, PL - 3);
      return;
    }
    const from = { x: b.x, y: b.y, z: b.z };
    // Curled and knuckled shots: a sideways pull while in flight.
    if (b.curve) { b.vy += b.curve.ay * dt; if ((b.curve.t -= dt) <= 0) b.curve = null; }
    if (b.wobble) b.vy += Math.sin(b.wobble.ph += b.wobble.f * dt) * b.wobble.amp * dt;
    b.x += b.vx * dt; b.y += b.vy * dt;
    // Topspin (a dipping free kick) pulls it down faster.
    if (b.dip && b.z > 0) b.vz -= b.dip * dt;
    b.vz -= 620 * dt; b.z += b.vz * dt;
    if (b.z < 0) {
      b.z = 0;
      // A lofted pass loses pace when it lands, so it sits up for the receiver.
      if ((b.type === 'pass' || b.type === 'knock') && b.vz < -60) { b.vx *= m.wet ? .5 : .35; b.vy *= m.wet ? .5 : .35; }
      if (m.wet && b.vz < -60) burst(m, b.x, b.y, 5, ['#cfe0ea', '#f4f2e8'], 'turf');
      b.vz = Math.abs(b.vz) > 60 ? -b.vz * (m.wet ? .32 : .45) : 0;
    }
    // A free kick under the wall skids on across the grass.
    const f = Math.exp(-(b.z > 0 ? .4 : b.skid ? .45 : 1.15) * dt); b.vx *= f; b.vy *= f;
    b.noPickT -= dt; b.safeT -= dt;
    // The ball against the keepers' gloves, arms, bodies and legs.
    for (const k of m.players) if (k.gk && gkTouch(m, k, from)) { if (b.owner) return; break; }
    if (b.x > PL || b.x < 0) {
      const team = b.x > PL ? 0 : 1;
      if (Math.abs(b.y - PWD / 2) < GOAL && b.z < BAR) { goal(m, team); return; }
      if (b.type === 'shot' && b.last && b.last.human) { m.out.misses++; popup(m, b.z >= BAR ? 'Over the bar!' : 'Wide!', '#f3dcd6'); }
      const defending = 1 - team, side = b.x > PL ? PL : 0;
      if (b.lastTeam === defending) restart(m, team, side + (team ? 6 : -6), b.y < PWD / 2 ? 6 : PWD - 6, 'Corner');
      else restart(m, defending, side + (defending ? -60 : 60), PWD / 2, 'Goal kick', true);
      return;
    }
    if (b.y < 0 || b.y > PWD) { restart(m, 1 - b.lastTeam, clamp(b.x, 12, PL - 12), b.y < 0 ? 3 : PWD - 3, 'Throw-in'); return; }
    const speed = Math.hypot(b.vx, b.vy);
    // Nobody stays the receiver of a pass that has died away from them.
    if (b.intended && speed < 90 && dist(b.intended, b) > 40) b.intended = null;
    let best = null, bd = 1e9;
    for (const p of m.players) {
      if (p.stun > 0 || (p === b.noPick && b.noPickT > 0)) continue;
      // A ball a skill-move special plays (knock-ons, the wall pass, the no-look pass) is only for its player at first.
      if (b.safeT > 0 && p !== b.safeFor && !p.gk) continue;
      if (p.gk && p.gs !== 'guard' && p.gs !== 'jump') continue;
      const mine = p === b.intended, d = dist(p, b) - (mine ? 6 : 0) - (p.human && !mine ? m.fx.interceptReach || 0 : 0);
      const hands = p.gk && inBox(p.team, b.x, b.y) && !(b.lastTeam === p.team && b.type === 'pass');
      if (d > (p.gk ? (hands ? 15 : 12) : mine ? (p.human ? 12 : 9) : b.type === 'pass' ? 12 : 11) || b.z > (p.gk ? (hands ? (p.gs === 'jump' ? 40 : 26) : 10) : mine && b.vz <= 0 ? 26 : 16) || d >= bd) continue;
      // A firm pass is hard to cut out: the odds are per second the ball spends within reach.
      const rate = p.human ? 26 : speed < 420 ? 16 : 8;
      let can;
      if (b.type === 'pass') {
        // A lofted pass on its way up is out of reach of everyone but its receiver.
        if (!mine && b.vz > 30) continue;
        can = mine || p.gk || speed < 260 || (p.team === b.lastTeam ? speed < 420 : rnd() < 1 - Math.exp(-rate * (b.passHuman ? 1 - (m.fx.passSpeed || 0) : 1) * dt));
      } else can = speed < 300 || p.gk || (p.team !== b.lastTeam && rnd() < (p.human ? .7 : .35)) || (p.human && speed < 420);
      if (can) { best = p; bd = d; }
    }
    if (best) {
      // A special shot will not just stick: it has to be held like any save, and often spills.
      if (best.gk && b.type === 'shot' && b.slow > 0 && speed > 380) { gkSave(m, best, 'hand'); return; }
      if (best.human && b.lastTeam === 1 && b.type === 'pass') { m.out.stops++; popup(m, 'Intercepted!', '#9fd0a8'); }
      const hands = best.gk && inBox(best.team, b.x, b.y) && !(b.lastTeam === best.team && b.type === 'pass');
      if (b.cross && !best.gk && !best.human && crossMeet(m, best)) return;
      if (best.gk && b.cross && best.team !== b.lastTeam) popup(m, 'Claimed', best.team ? '#f3dcd6' : '#9fd0a8');
      give(m, best);
      if (hands) { best.holding = true; best.holdT = .8 + rnd() * 1.2; if (best.gs === 'guard') gkState(best, 'hold', { arms: 'chest' }); }
    }
  }
  function restart(m, team, x, y, label, gk, who = null) {
    const b = m.ball;
    let taker = who, bd = 1e9;
    if (!taker) for (const p of m.players) { if (p.team !== team || p.sentOff || (gk ? !p.gk : p.gk)) continue; const d = Math.hypot(p.x - x, p.y - y) - (p.human ? 60 : 0); if (d < bd) { bd = d; taker = p; } }
    // Set-piece state (D41): no offside straight from a throw-in, corner or goal kick; the wall stands back at a free kick.
    m.pen = null; m.fk = /^Free kick/.test(label) ? { team } : null; m.noOff = /^(Throw-in|Corner|Goal kick)/.test(label);
    for (const p of m.players) if (p.gk) gkReset(p);
    taker.x = clamp(x, -6, PL + 6); taker.y = clamp(y, -4, PWD + 4);
    Object.assign(b, { x, y, z: 0, vx: 0, vy: 0, vz: 0, passTeam: null, passHuman: false, curve: null, wobble: null, dip: 0, skid: false, slow: 0, safeT: 0 });
    m.fkShot = null;
    m.wall = null;
    give(m, taker);
    taker.think = .9;
    m.phase = 'restart'; m.wait = .8;
    if (m.fk) setPiece(m);
    if (m.fk && fkDirect(m, team, x, y) && fkSetup(m, team, x, y)) return;
    popup(m, label, '#f4f2e8');
  }
  function goal(m, team) {
    const b = m.ball, scorer = b.last, min = Math.floor(minute(m)) + 1;
    m.score[team]++;
    const own = scorer && scorer.team !== team;
    if (team === 0) {
      if (scorer && scorer.human && m.fkShot && b.kickT === m.fkShot.kickT) { m.out.fkGoals = (m.out.fkGoals || 0) + 1; popup(m, 'Free-kick goal!', '#f2e3a0'); }
      if (scorer && scorer.human) {
        m.out.goals++; m.lastContrib = minute(m); popup(m, 'GOAL!', '#f2c94c', true);
        const cel = S.L.celebrationFor ? S.L.celebrationFor(S.career()) : 'Knee slide';
        say(m, `${min}' GOAL! ${scorer.name} scores! ${cel}!`);
        celebStart(m, cel, min);
      }
      else {
        if (!own && m.assistArm && m.t - m.assistArm.t < 8 + (m.fx.assistBoost ? 4 : 0)) { m.out.assists++; m.lastContrib = minute(m); popup(m, 'Assist!', '#9fd0a8'); }
        popup(m, 'GOAL!', '#f2c94c', true); say(m, `${min}' GOAL! ${own ? 'An own goal' : `${scorer.name} scores`} for ${m.plan.us.name}.`);
      }
      OGAudio.play('success');
    } else {
      const by = !own && scorer && scorer.team === 1 && scorer.name ? scorer : null;
      if (by) m.out.theirs.push(by.full || by.name);
      popup(m, `${m.plan.them.short || 'They'} score`, '#f3dcd6', true);
      say(m, `${min}' ${m.plan.them.name} score${by ? `: ${by.name}` : own ? ', an own goal' : ''}.`); OGAudio.play('failure');
    }
    m.assistArm = null;
    burst(m, b.x, b.y, 70, m.kits[team], 'confetti');
    m.shake = .45; m.ripple = { side: team ? 0 : 1, t: .9, y: b.y };
    b.vx *= .15; b.vy *= .15;
    m.phase = 'goal'; m.wait = 2.2; m.nextKick = 1 - team;
  }
  // The referee keeps up with play from a diagonal, to one side of the ball and a little behind it.
  function refStep(m, dt) {
    const r = m.refP, b = m.ball, o = b.owner || b;
    const t = { x: clamp(o.x - (o.team === 1 ? -50 : 50), 30, PL - 30), y: clamp(o.y + (o.y < PWD / 2 ? 110 : -110), 20, PWD - 20) };
    if (m.cardShow) { t.x = r.x; t.y = r.y; }
    steer(r, t, dist(r, t) > 120 ? 1.1 : .7);
    move(m, r, dt);
  }
  function camera(m, dt) {
    const b = m.ball, me = m.me, fk = m.phase === 'fk' && m.fk;
    const fx = fk ? fk.x * .55 + fk.gx * .45 : (b.owner ? b.owner.x : b.x) * .7 + me.x * .3, fy = fk ? fk.y * .7 + PWD / 2 * .3 : (b.owner ? b.owner.y : b.y) * .7 + me.y * .3;
    const tx = clamp(fx + M - 320, 0, FW - 640), ty = clamp(fy + M - 190, 0, FH - 360);
    const k = Math.min(1, dt * 4);
    m.cam.x += (tx - m.cam.x) * k; m.cam.y += (ty - m.cam.y) * k;
  }
  function simulateRest(m) {
    const { L } = S;
    const rest = (90 - minute(m)) / 90;
    // Sent off yourself: ten men for the rest of it.
    const us = m.usR - (m.out.red ? 4 : 0);
    if (rest > 0) { const [a, b] = L.simScore(us, m.themR, Math.random, .72 * rest); m.score[0] += a; m.score[1] += b; }
    m.half = 2; m.clock = HALF; m.phase = 'ft';
    say(m, 'Full time.');
  }
  function teamTalk(m, choice) {
    m.talk = choice; m.half = 2; m.clock = 0; m.phase = 'live';
    kickoff(m, 1);
    say(m, `46' Second half. ${choice === 'attack' ? 'You urged the team to go for it.' : choice === 'tight' ? 'You told the team to stay compact.' : choice === 'lift' ? 'Your speech lifted the whole dressing room.' : 'You kept everyone calm.'}`);
    m.psT = 0;
  }

  // ---------- Effects (look only; the match never reads them) ----------
  function burst(m, x, y, n, colors, kind) {
    if (!m.parts || (typeof OG !== 'undefined' && OG.reducedMotion && OG.reducedMotion.matches)) return;
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, sp = kind === 'confetti' ? 40 + rnd() * 160 : 20 + rnd() * 50;
      m.parts.push({ x, y, z: kind === 'confetti' ? 20 + rnd() * 30 : 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .6, vz: kind === 'confetti' ? 60 + rnd() * 120 : 30 + rnd() * 40, t: kind === 'confetti' ? 1.6 + rnd() * .8 : .35 + rnd() * .2, color: colors[i % colors.length], kind });
    }
  }
  function effects(m, dt) {
    if (!m.parts) return;
    for (const q of m.parts) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vz -= (q.kind === 'confetti' ? 90 : 300) * dt; q.z = Math.max(0, q.z + q.vz * dt); q.vx *= Math.exp(-1.5 * dt); q.vy *= Math.exp(-1.5 * dt); }
    m.parts = m.parts.filter(q => q.t > 0);
    m.shake = Math.max(0, m.shake - dt);
    if (m.ripple) { m.ripple.t -= dt; if (m.ripple.t <= 0) m.ripple = null; }
    const b = m.ball;
    m.trail.unshift({ x: b.x, y: b.y - b.z, fast: !b.owner && Math.hypot(b.vx, b.vy) > 280 });
    m.trail.length = Math.min(m.trail.length, 5);
  }

  // ---------- Drawing ----------
  // The ground: mown stripes both ways, a little wear, the lines, the boards and the empty stands.
  function makeField() {
    const c = document.createElement('canvas'); c.width = FW; c.height = FH;
    const g = c.getContext('2d');
    let seed = 11; const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    // Stands: concrete tiers rising away from the pitch, roof edge outside.
    g.fillStyle = '#3b4146'; g.fillRect(0, 0, FW, FH);
    const tierRows = Math.floor(STAND / 6);
    for (let k = 0; k < tierRows; k++) {
      const shade = 70 + k * 3, col = `rgb(${shade}, ${shade + 6}, ${shade + 10})`;
      g.fillStyle = col;
      const d = STAND - k * 6; // distance of this row from the stand's inner edge
      g.fillRect(STAND - d, STAND - d, FW - 2 * (STAND - d), 5);
      g.fillRect(STAND - d, FH - STAND + d - 5, FW - 2 * (STAND - d), 5);
      g.fillRect(STAND - d, STAND - d, 5, FH - 2 * (STAND - d));
      g.fillRect(FW - STAND + d - 5, STAND - d, 5, FH - 2 * (STAND - d));
    }
    g.fillStyle = '#23282c'; g.fillRect(0, 0, FW, 6); g.fillRect(0, FH - 6, FW, 6); g.fillRect(0, 0, 6, FH); g.fillRect(FW - 6, 0, 6, FH);
    // Aisles cut through the tiers
    g.fillStyle = '#2f3438';
    for (let x = 90; x < FW - 60; x += 150) { g.fillRect(x, 6, 4, STAND - 6); g.fillRect(x, FH - STAND, 4, STAND - 6); }
    for (let y = 120; y < FH - 60; y += 160) { g.fillRect(6, y, STAND - 6, 4); g.fillRect(FW - STAND, y, STAND - 6, 4); }
    // Floodlight towers in the corners
    for (const [fx, fy] of [[14, 14], [FW - 30, 14], [14, FH - 30], [FW - 30, FH - 30]]) {
      g.fillStyle = '#1f2326'; g.fillRect(fx, fy, 16, 16);
      g.fillStyle = '#e9eef0'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.fillRect(fx + 2 + i * 5, fy + 2 + j * 5, 3, 3);
    }
    // Walkway, then the grass run-off
    g.fillStyle = '#5c6266'; g.fillRect(STAND, STAND, FW - 2 * STAND, FH - 2 * STAND);
    const grassX = STAND + 8, grassY = STAND + 8, gw = FW - 2 * grassX, gh = FH - 2 * grassY;
    g.fillStyle = '#4f7c45'; g.fillRect(grassX, grassY, gw, gh);
    for (let x = M; x < M + PL; x += 88) { g.fillStyle = ((x - M) / 88) % 2 ? '#5a8a4e' : '#527f47'; g.fillRect(x, M, Math.min(88, M + PL - x), PWD); }
    // Cross-mowing: every other band across is a shade lighter.
    g.fillStyle = '#ffffff0d'; for (let y = M; y < M + PWD; y += 168) g.fillRect(M, y, PL, 84);
    // Grass grain and wear in the goalmouths and centre circle.
    for (let i = 0; i < 20000; i++) { g.fillStyle = r() < .5 ? '#00000012' : '#ffffff10'; g.fillRect(grassX + Math.floor(r() * gw), grassY + Math.floor(r() * gh), r() < .7 ? 2 : 1, 1); }
    const wear = (x, y, rx, ry) => { const grad = g.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry)); grad.addColorStop(0, 'rgba(176, 160, 104, .35)'); grad.addColorStop(1, 'rgba(176, 160, 104, 0)'); g.save(); g.translate(x, y); g.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry)); g.translate(-x, -y); g.fillStyle = grad; g.beginPath(); g.arc(x, y, Math.max(rx, ry), 0, Math.PI * 2); g.fill(); g.restore(); };
    wear(M + 26, M + PWD / 2, 40, 62); wear(M + PL - 26, M + PWD / 2, 40, 62); wear(M + PL / 2, M + PWD / 2, 32, 22);
    // Touchline wear where the wingers run, and the linesmen's tracks.
    wear(M + PL * .3, M + 10, 120, 8); wear(M + PL * .7, M + PWD - 10, 120, 8);
    // Advertising boards round the pitch
    const ads = ['PRO SPORT', 'TECHZONE', 'AUTOCITY', 'FRESHMART', 'LUMIÈRE', 'PRIME ESTATES', 'ATELIER'];
    const adCol = ['#2f5f8a', '#252921', '#b8483a', '#3c7a4a', '#7a6a4a', '#2f6b5e', '#5b3a6e'];
    for (const y of [M - 28, M + PWD + 16]) for (let i = 0, x = M - 20; x < M + PL + 10; i++, x += 128) {
      g.fillStyle = '#00000040'; g.fillRect(x + 2, y + 12, 124, 3);
      g.fillStyle = adCol[i % adCol.length]; g.fillRect(x, y, 124, 12);
      g.fillStyle = '#ffffff22'; g.fillRect(x, y, 124, 2);
      if (typeof StrikerFont !== 'undefined') { const t = ads[i % ads.length], w = StrikerFont.measure(t, 9); StrikerFont.draw(g, t, x + 62 - w / 2, y + 10, { size: 9, color: '#f4f2e8' }); }
    }
    for (const x of [M - 40, M + PL + 28]) for (let i = 0, y = M; y < M + PWD; i++, y += 112) {
      if (Math.abs(y + 52 - (M + PWD / 2)) < 70) continue; // leave room behind the goal
      g.fillStyle = adCol[(i + 3) % adCol.length]; g.fillRect(x, y, 12, 104); g.fillStyle = '#ffffff22'; g.fillRect(x, y, 2, 104);
    }
    // Dugouts on the far side
    for (const dx of [-200, 120]) { g.fillStyle = '#2b3136'; g.fillRect(M + PL / 2 + dx, M + PWD + 32, 80, 14); g.fillStyle = '#8fc1e355'; g.fillRect(M + PL / 2 + dx + 2, M + PWD + 34, 76, 4); }
    // Lines
    const L = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(M + x1, M + y1); g.lineTo(M + x2, M + y2); g.stroke(); };
    g.strokeStyle = '#f4f2e8'; g.lineWidth = 2;
    g.strokeRect(M, M, PL, PWD);
    L(PL / 2, 0, PL / 2, PWD);
    g.beginPath(); g.arc(M + PL / 2, M + PWD / 2, 114, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#f4f2e8'; g.fillRect(M + PL / 2 - 2, M + PWD / 2 - 2, 4, 4);
    for (const side of [0, 1]) {
      const x0 = side ? PL : 0, s = side ? -1 : 1;
      // Marked to scale: penalty area, six-yard box, spot and arc, corner arcs.
      g.strokeRect(M + (side ? PL - 206 : 0), M + PWD / 2 - 252, 206, 504);
      g.strokeRect(M + (side ? PL - 69 : 0), M + PWD / 2 - 115, 69, 230);
      g.fillRect(M + x0 + s * 138 - 2, M + PWD / 2 - 2, 4, 4);
      g.beginPath(); g.arc(M + x0 + s * 138, M + PWD / 2, 114, side ? Math.PI * .7 : -Math.PI * .3, side ? Math.PI * 1.3 : Math.PI * .3); g.stroke();
      for (const cy of [0, PWD]) {
        const a0 = side ? (cy ? Math.PI : Math.PI / 2) : (cy ? -Math.PI / 2 : 0);
        g.beginPath(); g.arc(M + x0, M + cy, 12, a0, a0 + Math.PI / 2); g.stroke();
        // Corner flags
        g.fillStyle = '#f4f2e8'; g.fillRect(M + x0 - 1, M + cy - 12, 2, 12); g.fillStyle = '#e0483a'; g.fillRect(M + x0 + 1, M + cy - 12, 6, 4);
      }
      // Goal: net with depth, posts and their shadow
      const gx = M + x0 + (side ? 0 : -22);
      g.fillStyle = '#00000030'; g.fillRect(gx + (side ? 4 : 4), M + PWD / 2 - GOAL + 4, 22, GOAL * 2);
      g.fillStyle = '#f4f2e826'; g.fillRect(gx, M + PWD / 2 - GOAL, 22, GOAL * 2);
      g.strokeStyle = '#f4f2e866'; g.lineWidth = 1;
      for (let k = 0; k <= GOAL * 2; k += 5) L(x0 + (side ? 0 : -22), PWD / 2 - GOAL + k, x0 + (side ? 22 : 0), PWD / 2 - GOAL + k);
      for (let k = 0; k <= 22; k += 5) L(x0 + (side ? k : -k), PWD / 2 - GOAL, x0 + (side ? k : -k), PWD / 2 + GOAL);
      g.strokeStyle = '#f4f2e8'; g.lineWidth = 3;
      L(x0, PWD / 2 - GOAL, x0 + (side ? 22 : -22), PWD / 2 - GOAL); L(x0, PWD / 2 + GOAL, x0 + (side ? 22 : -22), PWD / 2 + GOAL);
      L(x0 + (side ? 22 : -22), PWD / 2 - GOAL, x0 + (side ? 22 : -22), PWD / 2 + GOAL);
      g.lineWidth = 2;
    }
    return c;
  }
  // The crowd, in three poses (still, swaying, arms up), mostly in the home side's colours with the away end behind one goal.
  function makeCrowd(m) {
    const frames = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = FW; c.height = FH; return c; });
    const gs = frames.map(c => c.getContext('2d'));
    let seed = 5 + Math.floor(m.usR * 13); const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const home = m.plan.isHome ? m.kits[0] : m.kits[1], away = m.plan.isHome ? m.kits[1] : m.kits[0];
    const skins = ['#f2d3b8', '#e2b48c', '#c99368', '#a86f47', '#7d4f31', '#55331f'], other = ['#f4f2e8', '#252921', '#3f5a7a', '#7a7f86', '#b9a77a'];
    const awayEnd = m.plan.isHome ? 'right' : 'left';
    const seatRows = Math.floor(STAND / 6);
    const fan = (x, y, end) => {
      if (r() < .14) return;
      const kit = end ? away : home, shirt = r() < .65 ? kit[r() < .7 ? 0 : 1] : other[Math.floor(r() * other.length)], skin = skins[Math.floor(r() * skins.length)];
      const sway = r() < .5, cheers = r() < .7;
      gs.forEach((g, f) => {
        const dy = f === 1 && sway ? -1 : f === 2 && cheers ? -2 : 0;
        g.fillStyle = shirt; g.fillRect(x, y + 2 + dy, 3, 3);
        g.fillStyle = skin; g.fillRect(x + 1, y + dy, 2, 2);
        if (f === 2 && cheers) { g.fillStyle = skin; g.fillRect(x - 1, y - 2 + dy, 1, 2); g.fillRect(x + 3, y - 2 + dy, 1, 2); }
      });
    };
    for (let k = 0; k < seatRows - 1; k++) {
      const d = STAND - k * 6 - 6; // row distance from the walkway
      for (let x = STAND - d + 4; x < FW - (STAND - d) - 6; x += 4) { fan(x, STAND - d - 2, false); fan(x, FH - STAND + d - 4, false); }
      for (let y = STAND - d + 8; y < FH - (STAND - d) - 10; y += 5) { fan(STAND - d - 2, y, awayEnd === 'left'); fan(FW - STAND + d - 2, y, awayEnd === 'right'); }
    }
    return frames;
  }
  function draw(m, o) {
    const { A, C } = S, g = S.ctx();
    if (!field) field = makeField();
    if (!m.crowd) m.crowd = makeCrowd(m);
    const still = OG.reducedMotion.matches;
    const shake = still ? 0 : m.shake * 8;
    const cx = Math.round(clamp(m.cam.x + (rnd() - .5) * shake, 0, FW - 640)), cy = Math.round(clamp(m.cam.y + (rnd() - .5) * shake, 0, FH - 360)), ox = M - cx, oy = M - cy;
    g.imageSmoothingEnabled = false;
    g.drawImage(field, cx, cy, 640, 360, 0, 0, 640, 360);
    // The crowd sways, and jumps up when a goal goes in.
    const cheering = m.phase === 'goal';
    const pose = still ? 0 : cheering ? 1 + Math.floor(m.t * 8) % 2 : Math.floor(m.t * 2.5) % 2;
    g.drawImage(m.crowd[pose], cx, cy, 640, 360, 0, 0, 640, 360);
    // Rain darkens the grass and the stands.
    if (m.wet) { g.fillStyle = 'rgba(24, 40, 66, .16)'; g.fillRect(0, 0, 640, 360); }
    // The net bulges where the ball went in.
    if (m.ripple && !still) {
      const gxs = m.ripple.side ? PL : -22, k = m.ripple.t;
      g.strokeStyle = '#ffffffaa'; g.lineWidth = 1;
      for (let i = 0; i < 4; i++) { const yy = M + m.ripple.y - 16 + i * 10 - cy; g.beginPath(); g.moveTo(M + gxs - cx, yy); g.quadraticCurveTo(M + gxs + 11 - cx + Math.sin(m.t * 30 + i) * 6 * k, yy + 4, M + gxs + 22 - cx, yy); g.stroke(); }
    }
    const b = m.ball;
    // Where a cross would go (D50): a gold dashed ring under the team-mate, or a gold mark on the spot;
    // off the screen, a gold arrow at its edge points the way.
    const cp = m.crossPlan;
    if (cp && b.owner === m.me && m.phase === 'live') {
      const pulse = still ? 1 : .7 + Math.sin(m.t * 6 + 1) * .3, rx = (cp.t ? cp.t.x : cp.x) + ox, ry = (cp.t ? cp.t.y : cp.y) + oy + 1;
      g.globalAlpha = pulse; g.strokeStyle = g.fillStyle = '#f2c94c'; g.lineWidth = 1.5;
      if (rx > 8 && rx < 632 && ry > 30 && ry < 352) {
        g.setLineDash([2, 2]);
        g.beginPath(); g.ellipse(rx, ry, 13, 6.5, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
        if (!cp.t) { g.beginPath(); g.moveTo(rx - 3, ry - 3); g.lineTo(rx + 3, ry + 3); g.moveTo(rx + 3, ry - 3); g.lineTo(rx - 3, ry + 3); g.stroke(); }
      } else {
        const px = b.x + ox, py = b.y + oy, a = Math.atan2(ry - py, rx - px);
        const ex = clamp(rx, 14, 626), ey = clamp(ry, 38, 346);
        g.save(); g.translate(ex, ey); g.rotate(a);
        g.beginPath(); g.moveTo(7, 0); g.lineTo(-5, -6); g.lineTo(-2, 0); g.lineTo(-5, 6); g.closePath(); g.fill();
        g.strokeStyle = '#23352d'; g.lineWidth = 1; g.stroke();
        g.restore();
      }
      g.globalAlpha = 1;
    }
    // Who your pass will go to: a ring under them, and for a through ball the spot it is played into.
    const pp = m.passPlan;
    if (pp && b.owner === m.me && m.phase === 'live') {
      const pulse = still ? 1 : .75 + Math.sin(m.t * 8) * .25, tx = pp.t.x + ox, ty = pp.t.y + oy + 1;
      g.globalAlpha = pulse; g.strokeStyle = '#cfe0ea'; g.lineWidth = 2;
      if (pp.kind === 'lob') g.setLineDash([3, 3]);
      g.beginPath(); g.ellipse(tx, ty, 10, 5, 0, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
      if (pp.kind === 'through') {
        const lx = pp.x + ox, ly = pp.y + oy;
        g.setLineDash([2, 4]); g.beginPath(); g.moveTo(tx, ty); g.lineTo(lx, ly); g.stroke(); g.setLineDash([]);
        g.beginPath(); g.moveTo(lx - 3, ly - 3); g.lineTo(lx + 3, ly + 3); g.moveTo(lx + 3, ly - 3); g.lineTo(lx - 3, ly + 3); g.stroke();
      }
      g.globalAlpha = 1;
    }
    // You are offside while a teammate has the ball: the line he would be flagged against, as on TV.
    const mate = b.owner && b.owner.team === 0 && !b.owner.human && !b.owner.gk;
    if (mate && m.phase === 'live' && offsideAt(m, m.me)) {
      const lx = Math.round(offsideLine(m, 0) + ox);
      g.globalAlpha = .8; g.strokeStyle = '#e0483a'; g.lineWidth = 1; g.setLineDash([4, 3]);
      g.beginPath(); g.moveTo(lx + .5, oy); g.lineTo(lx + .5, oy + PWD); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    }
    const items = m.players.map(p => ({ y: p.y, p }));
    items.push({ y: b.y + .5, ball: true });
    if (m.refP) items.push({ y: m.refP.y, ref: true });
    items.sort((a, c) => a.y - c.y);
    for (const it of items) {
      if (it.ref) {
        const r = m.refP, sx = r.x + ox, sy = r.y + oy;
        if (sx < -20 || sx > 660 || sy < -10 || sy > 390) continue;
        g.fillStyle = m.night ? '#0000001a' : '#00000024'; g.beginPath(); g.ellipse(sx + (m.night ? 0 : 6), sy + 1, 8, 2.4, .25, 0, Math.PI * 2); g.fill();
        A.walker(g, sx, sy, r.look, r.kit, {}, r.dir, Math.hypot(r.vx, r.vy) > 6 && !still ? Math.floor(r.anim) % 4 : 0, ['#1d1f22', '#1d1f22']);
        // A card held up high.
        if (m.cardShow) { g.fillStyle = '#23352d'; g.fillRect(Math.round(sx) + 5, Math.round(sy) - 38, 1, 10); g.fillStyle = m.cardShow.red ? '#e0483a' : '#f2c94c'; g.fillRect(Math.round(sx) + 3, Math.round(sy) - 45, 6, 8); }
        continue;
      }
      if (it.ball) {
        g.fillStyle = '#00000040'; g.beginPath(); g.ellipse(b.x + ox + 1 + b.z * .3, b.y + oy + 2, 3, 1.5, 0, 0, Math.PI * 2); g.fill();
        // A hard-hit ball leaves a short streak.
        // A legend's move (D44): a short trail in the legend's colour.
        if (!still && m.lgTrail && m.t < m.lgTrail.until) { g.fillStyle = m.lgTrail.color; m.trail.forEach((q, i) => { if (i) { g.globalAlpha = .5 - i * .09; g.fillRect(Math.round(q.x + ox) - 1, Math.round(q.y + oy) - 2, 3, 3); } }); g.globalAlpha = 1; }
        if (!still) m.trail.forEach((q, i) => { if (i && q.fast) { g.fillStyle = `rgba(255, 255, 255, ${.28 - i * .05})`; g.beginPath(); g.arc(q.x + ox, q.y + oy - 1, 3 - i * .4, 0, Math.PI * 2); g.fill(); } });
        A.ball(g, b.x + ox, b.y + oy - b.z - 1, 3);
        continue;
      }
      const p = it.p, sx = p.x + ox, sy = p.y + oy;
      if (sx < -20 || sx > 660 || sy < -10 || sy > 390) continue;
      // Shadows: the sun's, or four faint ones under the floodlights.
      if (m.night) { g.fillStyle = '#0000001a'; for (const [dx, dy] of [[-5, -2], [5, -2], [-5, 2], [5, 2]]) { g.beginPath(); g.ellipse(sx + dx, sy + dy, 6, 2, 0, 0, Math.PI * 2); g.fill(); } }
      else { g.fillStyle = '#00000024'; g.beginPath(); g.ellipse(sx + 6, sy + 1, 8, 2.4, .25, 0, Math.PI * 2); g.fill(); }
      if (b.owner === p) { g.strokeStyle = p.team ? '#f3dcd6aa' : '#f2c94caa'; g.lineWidth = 1; g.beginPath(); g.ellipse(sx, sy, 9, 4, 0, 0, Math.PI * 2); g.stroke(); }
      // A timed special at work (Hold-Up Play, Samba Feet, Bulldozer...): a pulsing ring in its trait colour.
      if (p.human && m.buff && m.t < m.buff.until) { g.globalAlpha = still ? 1 : .65 + Math.sin(m.t * 10) * .35; g.strokeStyle = m.buff.color; g.lineWidth = 2; g.beginPath(); g.ellipse(sx, sy, 13, 6, 0, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; }
      const moving = Math.hypot(p.vx, p.vy) > 6 && !still;
      const shimmy = p.human && m.skillT > 0 ? Math.round(Math.sin(m.skillT * 40) * 3) : 0;
      if (p.gk && p.gs && !(p.gs === 'guard' && Math.hypot(p.vx, p.vy) > 70 && p.crouch < .35)) {
        // The keeper's jointed body over its own shadow: lying, he sits on it; in the air, it falls away from him.
        const f = p.team ? -1 : 1, q = gkPose(p);
        gkShadow(g, sx, sy, q, f, m.night);
        A.goalie(g, sx, sy - q.lift, q.key, q.J, p.look, p.kit, f);
      } else A.walker(g, sx + shimmy, sy - Math.round(p.jz || 0), p.look, p.kit, p.acc || {}, p.dir, moving ? Math.floor(p.anim) % 4 : 0, m.nation);
      if (p.stun > 0 && !p.human && !p.gk) { g.fillStyle = '#f2c94c'; g.fillRect(Math.round(sx) - 5, Math.round(sy) - 31, 2, 2); g.fillRect(Math.round(sx) + 3, Math.round(sy) - 33, 2, 2); }
      if (p.human) {
        const bob = still ? 0 : Math.round(Math.sin(m.t * 6) * 1.5);
        g.fillStyle = '#f2c94c'; g.beginPath(); g.moveTo(sx, sy - 29 + bob); g.lineTo(sx - 5, sy - 36 + bob); g.lineTo(sx + 5, sy - 36 + bob); g.fill();
        S.text(p.name, sx, sy - 39 + bob, { size: 8, color: '#f8f7f2', align: 'center', shadow: '#23352d' });
        // Booked: a yellow card beside your name. Offside: a red tag.
        if (m.out.yellow) { g.fillStyle = '#f2c94c'; g.fillRect(Math.round(sx + S.measure(p.name, 8) / 2) + 3, Math.round(sy) - 46 + bob, 4, 6); }
        if (mate && m.phase === 'live' && offsideAt(m, p)) S.text('OFFSIDE', sx, sy - 48 + bob, { size: 8, color: '#e0483a', align: 'center', shadow: '#23352d' });
        if (m.pen && !m.pen.taken && m.pen.taker === p && m.phase === 'live') S.text('Aim ↑ ↓ · hold SHOOT', sx, sy + 16, { size: 8, color: '#f2c94c', align: 'center', shadow: '#23352d' });
        if (m.stamina < .98) { g.fillStyle = '#23352daa'; g.fillRect(Math.round(sx) - 10, Math.round(sy) + 4, 20, 3); g.fillStyle = m.stamina < .3 ? '#e0483a' : '#9fd0a8'; g.fillRect(Math.round(sx) - 10, Math.round(sy) + 4, Math.round(20 * m.stamina), 3); }
        if (m.charging) { g.fillStyle = '#23352dcc'; g.fillRect(Math.round(sx) - 13, Math.round(sy) - 50, 26, 5); g.fillStyle = m.charge > .9 ? '#e0483a' : '#f2c94c'; g.fillRect(Math.round(sx) - 12, Math.round(sy) - 49, Math.round(24 * m.charge), 3); }
      } else if (p.team === 0 && b.owner === p && m.callT > 0) S.text('!', sx, sy - 31, { size: 9, color: '#cfe0ea', align: 'center' });
      else if (pp && pp.t === p && b.owner === m.me && m.phase === 'live' && pp.kind !== 'ground') S.text(pp.kind === 'lob' ? 'LOB' : 'THROUGH', sx, sy - 31, { size: 8, color: '#cfe0ea', align: 'center', shadow: '#23352d' });
    }
    // Confetti and kicked-up turf
    for (const q of m.parts) {
      g.globalAlpha = Math.min(1, q.t * 2); g.fillStyle = q.color;
      const px = Math.round(q.x + ox), py = Math.round(q.y + oy - q.z);
      if (q.kind === 'confetti') g.fillRect(px, py, 2, 1 + (Math.floor(m.t * 12 + q.vx) & 1)); else g.fillRect(px, py, 2, 2);
    }
    g.globalAlpha = 1;
    if (m.wet) rain(g, m, still, ox, oy);
    // Under the floodlights the stands fall into shadow and the pitch stays bright.
    if (m.night) {
      if (!nightMask) nightMask = makeNightMask();
      g.drawImage(nightMask, cx, cy, 640, 360, 0, 0, 640, 360);
      g.globalCompositeOperation = 'lighter';
      for (const [fx, fy] of [[22, 22], [FW - 22, 22], [22, FH - 22], [FW - 22, FH - 22]]) {
        const sx = fx - cx, sy = fy - cy;
        if (sx < -120 || sx > 760 || sy < -120 || sy > 480) continue;
        const grad = g.createRadialGradient(sx, sy, 2, sx, sy, 110);
        grad.addColorStop(0, 'rgba(255, 250, 230, .55)'); grad.addColorStop(1, 'rgba(255, 250, 230, 0)');
        g.fillStyle = grad; g.fillRect(sx - 110, sy - 110, 220, 220);
      }
      g.globalCompositeOperation = 'source-over';
    }
    if (!vignette) vignette = makeVignette();
    g.drawImage(vignette, 0, 0);
    // In the Zone: a cool wash over the slowed world.
    if (m.zoneT > 0 && m.phase === 'live') { g.fillStyle = 'rgba(120, 170, 230, .15)'; g.fillRect(0, 0, 640, 360); }
    if (m.cine && typeof StrikerCine !== 'undefined') StrikerCine.draw(g, m, S);
    else if (m.celeb && typeof StrikerCelebrate !== 'undefined') StrikerCelebrate.draw(g, m, S);
    else hud(m, o);
  }
  // Rain: streaks falling across the screen and splashes on the grass (still, with reduced motion).
  function rain(g, m, still, ox, oy) {
    const t = still ? 0 : m.t;
    g.strokeStyle = m.night ? 'rgba(225, 235, 255, .42)' : 'rgba(205, 220, 240, .36)'; g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i < (still ? 60 : 120); i++) {
      const h = Math.imul(i + 1, 2654435761) >>> 0, k = 1 + (i % 3) * .25;
      const x = ((h % 720) - t * 70 * k) % 720, y = (((h >>> 9) % 400) + t * 480 * k) % 400 - 20;
      const sx = x < 0 ? x + 720 : x;
      g.moveTo(sx - 40, y); g.lineTo(sx - 43, y + 8 * k);
    }
    g.stroke();
    if (still) return;
    g.fillStyle = 'rgba(220, 232, 248, .5)';
    for (let i = 0; i < 26; i++) {
      const step = Math.floor(t * 5 + i * .37), h = Math.imul(step * 31 + i + 7, 2246822519) >>> 0, a = (t * 5 + i * .37) % 1;
      const x = h % 640, y = 40 + (h >>> 10) % 300;
      g.globalAlpha = .55 * (1 - a); g.fillRect(x - Math.round(a * 3), y, 1 + Math.round(a * 6), 1);
    }
    g.globalAlpha = 1;
  }
  let nightMask = null, vignette = null;
  function makeNightMask() {
    const c = document.createElement('canvas'); c.width = FW; c.height = FH;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(10, 16, 40, .5)'; g.fillRect(0, 0, FW, FH);
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = 'rgba(0, 0, 0, .7)'; g.fillRect(STAND, STAND, FW - 2 * STAND, FH - 2 * STAND);
    g.fillStyle = 'rgba(0, 0, 0, .55)'; g.fillRect(M - 10, M - 10, PL + 20, PWD + 20);
    return c;
  }
  function makeVignette() {
    const c = document.createElement('canvas'); c.width = 640; c.height = 360;
    const g = c.getContext('2d'), grad = g.createRadialGradient(320, 180, 170, 320, 180, 400);
    grad.addColorStop(0, 'rgba(10, 18, 14, 0)'); grad.addColorStop(1, 'rgba(10, 18, 14, .26)');
    g.fillStyle = grad; g.fillRect(0, 0, 640, 360);
    return c;
  }
  function hud(m, o) {
    const { A, C, L } = S, g = S.ctx(), plan = m.plan;
    // Scoreboard
    S.panel(206, 4, 228, 24, { fill: '#23352de6', stroke: 'transparent', radius: 6 });
    const crest = (side, x) => plan.intl ? A.flag(g, side.id, x, 9, 18, 13) : A.badge(g, x + 2, 7, 13, side.colors);
    crest(plan.us, 212); crest(plan.them, 408);
    S.text(plan.us.short || plan.us.name, 236, 21, { size: 10, color: C.chalk, max: 50 });
    S.text(`${m.score[0]} – ${m.score[1]}`, 320, 22, { size: 13, color: C.chalk, align: 'center' });
    S.text(plan.them.short || plan.them.name, 404, 21, { size: 10, color: C.chalk, align: 'right', max: 50 });
    // Cards so far, under each side's name.
    for (const team of [0, 1]) {
      const cards = [...Array(Math.min(5, m.yel[team] || 0)).fill('#f2c94c'), ...Array(Math.min(3, m.red[team] || 0)).fill('#e0483a')];
      cards.forEach((col, i) => { g.fillStyle = col; g.fillRect(team ? 400 - i * 6 : 236 + i * 6, 31, 4, 6); });
    }
    S.panel(292, 30, 56, 14, { fill: '#f8f7f2', stroke: 'transparent', radius: 4 });
    S.text(m.phase === 'pre' ? 'KO' : m.phase === 'ht' ? 'HT' : m.phase === 'ft' ? 'FT' : `${Math.floor(minute(m))}'`, 320, 41, { size: 9, align: 'center' });
    const line = m.log.find(l => l.t > 0);
    if (line && m.phase !== 'pre') { const w = Math.min(420, S.measure(line.text, 9) + 16); S.panel(320 - w / 2, 48, w, 15, { fill: '#23352dcc', stroke: 'transparent', radius: 7 }); S.text(line.text, 320, 59, { size: 9, color: C.chalk, align: 'center', max: 404 }); }
    // Radar
    const rw = 112, rh = Math.round(112 * PWD / PL), rx = 6, ry = 6;
    S.panel(rx - 2, ry - 2, rw + 4, rh + 4, { fill: '#23352dcc', stroke: 'transparent', radius: 4 });
    g.strokeStyle = '#f4f2e866'; g.lineWidth = 1; g.strokeRect(rx + .5, ry + .5, rw - 1, rh - 1); g.beginPath(); g.moveTo(rx + rw / 2, ry); g.lineTo(rx + rw / 2, ry + rh); g.stroke();
    for (const p of m.players) { g.fillStyle = p.human ? '#f2c94c' : p.team ? '#e0483a' : '#cfe0ea'; const s = p.human ? 3 : 2; g.fillRect(Math.round(rx + p.x / PL * rw) - 1, Math.round(ry + p.y / PWD * rh) - 1, s, s); }
    g.fillStyle = '#ffffff'; g.fillRect(Math.round(rx + m.ball.x / PL * rw), Math.round(ry + m.ball.y / PWD * rh), 2, 2);
    // Popups
    m.popups.forEach((pp, i) => { const a = Math.min(1, pp.t * 2); g.globalAlpha = a; S.text(pp.text, 320, pp.big ? 128 - i * 4 : 96 + i * 12, { size: pp.big ? 30 : 13, color: pp.color, align: 'center', shadow: '#23352d' }); if (pp.sub) S.text(pp.sub, 320, 146 - i * 4, { size: 12, color: '#f8f7f2', align: 'center', shadow: '#23352d' }); g.globalAlpha = 1; });
    // Playstyles working right now, in their trait colours.
    if (m.phase !== 'pre' && m.phase !== 'ft') (m.liveOn || []).slice(0, 4).forEach((o, i) => {
      const icon = typeof StrikerPsIcons !== 'undefined' && StrikerPsIcons.ICONS[o.id];
      const w = S.measure(o.name, 8) + (icon ? 26 : 14), x = 634 - w, y = 27 + i * 19;
      S.panel(x, y, w, 17, { fill: o.color + 'e6', stroke: 'transparent', radius: 6 });
      if (icon) StrikerPsIcons.draw(g, o.id, x + 3, y + 1, 1, o.color);
      S.text(o.name, icon ? x + 21 : x + w / 2, y + 12, { size: 8, color: '#f8f7f2', align: icon ? 'left' : 'center' });
    });
    if (m.phase === 'fk' && m.fk) fkHud(m, o);
    else if (m.phase === 'live' || m.phase === 'restart' || m.phase === 'goal') controls(m, o);
    if (o.overlay) o.overlay(m);
  }
  // ---------- The free-kick screen (D42) ----------
  // A view from behind the ball: goal, keeper and wall in perspective, the aim marker in the goal,
  // and a power meter whose green part is the power that clears the wall and dips under the bar.
  const FKV = { x: 166, y: 70, w: 308, h: 172 };
  function fkProject(fk) {
    // A camera 70 px behind the ball, a little above head height, looking at the middle of the goal; the goal is
    // always drawn 192 px wide. Right on screen is the taker's right.
    const back = 70, eye = 20, depth = fk.D + back, f = 96 * depth / GOAL, cx = FKV.x + FKV.w / 2, hy = FKV.y + 40;
    const ux = (fk.gx - fk.x) / fk.D, uy = (PWD / 2 - fk.y) / fk.D;
    return (x, y, z) => {
      const dx = x - fk.x, dy = y - fk.y, s = Math.max(8, dx * ux + dy * uy + back), k = f / s;
      return { x: cx + (dy * ux - dx * uy) * k, y: hy + (eye - z) * k, k, s };
    };
  }
  function fkHud(m, o) {
    const { C, L } = S, g = S.ctx(), fk = m.fk, ours = fk.team === 0;
    if (!ours) {
      S.panel(220, 300, 200, 36, { fill: '#23352de6', stroke: 'transparent', radius: 8 });
      S.text(`${m.plan.them.short || m.plan.them.name} free kick`, 320, 316, { size: 10, color: C.chalk, align: 'center' });
      S.text(`${Math.round(fk.D / 12.6)}m out · ${fk.members.length} in your wall`, 320, 329, { size: 8, color: '#f4f2e8aa', align: 'center' });
      return;
    }
    const st = FK_STYLES[fk.style], P = fkProject(fk), c = PWD / 2, f = fk.f, A = S.A;
    // The view: a dark frame, the stand and its crowd, advertising boards, striped grass.
    S.panel(FKV.x - 3, FKV.y - 3, FKV.w + 6, FKV.h + 6, { fill: '#23352d', stroke: 'transparent', radius: 6 });
    g.save(); g.beginPath(); g.rect(FKV.x, FKV.y, FKV.w, FKV.h); g.clip();
    const base = P(fk.gx, c, 0), edge = Math.round(base.y - 4 * base.k), top = FKV.y;
    g.fillStyle = m.night ? '#262b33' : '#5d6a73'; g.fillRect(FKV.x, top, FKV.w, edge - top);
    for (let i = 0; i < 140; i++) { const cx = FKV.x + (i * 37 + (i >> 3) * 11) % FKV.w, cy = top + 2 + (i * 29) % Math.max(4, edge - top - 12); g.fillStyle = ['#e0483a', '#f2c94c', '#f4f2e8', '#cfe0ea', '#252921', '#d94f8a'][i % 6]; g.fillRect(cx, cy, 2, 2); }
    g.fillStyle = '#23352d'; g.fillRect(FKV.x, edge - 8, FKV.w, 8);
    for (let x = FKV.x; x < FKV.x + FKV.w; x += 44) { g.fillStyle = m.kits[(x >> 4) & 1][0]; g.fillRect(x + 2, edge - 7, 40, 6); }
    g.fillStyle = m.night ? '#2f5a32' : '#4f8f4a'; g.fillRect(FKV.x, edge, FKV.w, FKV.h);
    for (let i = 0; i < 8; i += 2) { const a = P(fk.gx - f * i * 40, c, 0), b2 = P(fk.gx - f * (i + 1) * 40, c, 0); g.fillStyle = '#ffffff12'; g.fillRect(FKV.x, Math.round(a.y), FKV.w, Math.max(1, Math.round(b2.y - a.y))); }
    // The goal: net, posts and bar.
    const gl = P(fk.gx, c - GOAL, 0), gr = P(fk.gx, c + GOAL, 0), tl = P(fk.gx, c - GOAL, BAR), tr = P(fk.gx, c + GOAL, BAR);
    const x0 = Math.min(gl.x, gr.x), x1 = Math.max(gl.x, gr.x), yb = Math.round((gl.y + gr.y) / 2), yt = Math.round((tl.y + tr.y) / 2);
    g.fillStyle = '#f4f2e822'; g.fillRect(x0, yt, x1 - x0, yb - yt);
    g.strokeStyle = '#f4f2e844'; g.lineWidth = 1;
    for (let x = x0; x < x1; x += 5) { g.beginPath(); g.moveTo(x + .5, yt); g.lineTo(x + .5, yb); g.stroke(); }
    for (let y = yt; y < yb; y += 5) { g.beginPath(); g.moveTo(x0, y + .5); g.lineTo(x1, y + .5); g.stroke(); }
    g.fillStyle = '#f8f7f2'; const pw2 = Math.max(2, Math.round(base.k * 1.2));
    g.fillRect(x0 - pw2, yt - pw2, pw2, yb - yt + pw2); g.fillRect(x1, yt - pw2, pw2, yb - yt + pw2); g.fillRect(x0 - pw2, yt - pw2, x1 - x0 + pw2 * 2, pw2);
    // The keeper and the wall, far to near, as figures in their kits: boots, socks, legs, shorts, shirt, head and hair.
    const figs = [];
    if (fk.k) figs.push({ p: fk.k, h: 19, kit: fk.k.kit });
    for (const w of fk.members) figs.push({ p: w.p, h: WALL_TOP, kit: w.p.kit });
    figs.map(q => ({ ...q, at: P(q.p.x, q.p.y, 0) })).sort((a, b2) => b2.at.s - a.at.s).forEach(q => {
      const a = q.at, k = a.k, hw = 2.6 * k, h = q.h * k, x = a.x, y = a.y - (q.p.jz || 0) * k, look = q.p.look || {};
      const box = (x0, y0, w, hh, col) => { g.fillStyle = col; g.fillRect(Math.round(x0), Math.round(y0), Math.max(1, Math.round(w)), Math.max(1, Math.round(hh))); };
      g.fillStyle = '#00000030'; g.beginPath(); g.ellipse(x, a.y, hw * 1.3, k * 1.2, 0, 0, Math.PI * 2); g.fill();
      const skin = A.SKIN[look.skin] || A.SKIN[1], hair = (A.HAIR[look.hairColor] || A.HAIR[0]).slice(0, 7), sock = q.p.gk ? q.kit[0] : q.kit[1] || '#f4f2e8';
      for (const sx of [-1, 1]) {
        box(x + sx * hw * .45 - hw * .28, y - h * .06, hw * .56, h * .06, '#252921');
        box(x + sx * hw * .45 - hw * .25, y - h * .22, hw * .5, h * .16, sock);
        box(x + sx * hw * .45 - hw * .22, y - h * .34, hw * .44, h * .12, skin);
      }
      box(x - hw * .9, y - h * .5, hw * 1.8, h * .18, q.kit[1] || '#252921');
      box(x - hw, y - h * .84, hw * 2, h * .36, q.kit[0]);
      // Arms: down in front for the wall, out wide for the keeper.
      if (q.p.gk) { box(x - hw * 1.9, y - h * .82, hw * .9, h * .1, q.kit[0]); box(x + hw, y - h * .82, hw * .9, h * .1, q.kit[0]); box(x - hw * 2.1, y - h * .84, hw * .35, h * .12, '#f4f2e8'); box(x + hw * 1.75, y - h * .84, hw * .35, h * .12, '#f4f2e8'); }
      else { box(x - hw * 1.2, y - h * .82, hw * .3, h * .3, skin); box(x + hw * .9, y - h * .82, hw * .3, h * .3, skin); box(x - hw * .5, y - h * .54, hw, h * .06, skin); }
      g.fillStyle = skin; g.beginPath(); g.arc(x, y - h * .92, hw * .5, 0, Math.PI * 2); g.fill();
      g.fillStyle = hair; g.beginPath(); g.arc(x, y - h * .94, hw * .52, Math.PI, Math.PI * 2); g.fill();
    });
    // The aim marker: where in the goal you are going for.
    const A0 = P(fk.gx, c + fk.aim.u * GOAL, fk.aim.v * BAR);
    g.strokeStyle = '#f2c94c'; g.lineWidth = 2; g.beginPath(); g.arc(A0.x, A0.y, 5, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(A0.x - 9, A0.y); g.lineTo(A0.x - 4, A0.y); g.moveTo(A0.x + 4, A0.y); g.lineTo(A0.x + 9, A0.y); g.moveTo(A0.x, A0.y - 9); g.lineTo(A0.x, A0.y - 4); g.moveTo(A0.x, A0.y + 4); g.lineTo(A0.x, A0.y + 9); g.stroke();
    // The ball at your feet, at the bottom of the view.
    A.ball(g, FKV.x + FKV.w / 2, FKV.y + FKV.h - 10, 7);
    g.restore();
    S.text(`Free kick · ${Math.round(fk.D / 12.6)}m · ${fk.members.length} in the wall`, FKV.x + 6, FKV.y + 12, { size: 9, color: '#f8f7f2', shadow: '#23352d' });
    // Power meter with the green band.
    const band = fkBand(m, fk), mx = FKV.x + 24, my = FKV.y + FKV.h + 10, mw = FKV.w - 48;
    S.panel(mx - 4, my - 3, mw + 8, 13, { fill: '#23352de6', stroke: 'transparent', radius: 4 });
    for (let i = 0; i <= 20; i++) if (band[i]) { g.fillStyle = '#5fbf6a'; g.fillRect(Math.round(mx + (i - .5) / 20 * mw), my, Math.ceil(mw / 20) + 1, 7); }
    g.fillStyle = fk.charge > .95 ? '#e0483a' : '#f2c94c'; g.fillRect(mx, my + 2, Math.round(mw * fk.charge), 3);
    g.fillStyle = '#f8f7f2'; g.fillRect(Math.round(mx + mw * fk.charge) - 1, my - 2, 2, 11);
    S.text('Power', mx - 8, my + 7, { size: 8, color: '#f4f2e8cc', align: 'right', shadow: '#23352d' });
    S.text(`${st.name}: ${st.about}`, 320, my + 24, { size: 8, color: '#f4f2e8', align: 'center', shadow: '#23352d', max: 300 });
    // Controls: the stick aims, SHOOT holds for power, PASS takes it short, the column picks the style.
    const { C: CC } = S;
    g.fillStyle = '#23352d66'; g.beginPath(); g.arc(JOY.x, JOY.y, JOY.r + 6, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#f8f7f2cc'; g.lineWidth = 2; g.beginPath(); g.arc(JOY.x, JOY.y, JOY.r + 6, 0, Math.PI * 2); g.stroke();
    const k = o.stick || { x: 0, y: 0 };
    g.fillStyle = '#f8f7f2'; g.beginPath(); g.arc(JOY.x + k.x * JOY.r * .7, JOY.y + k.y * JOY.r * .7, 12, 0, Math.PI * 2); g.fill();
    S.text('Aim', JOY.x, JOY.y - JOY.r - 10, { size: 9, color: CC.chalk, align: 'center', shadow: '#23352d' });
    S.button('m-pass', PASS_BTN.x - PASS_BTN.r, PASS_BTN.y - PASS_BTN.r, PASS_BTN.r * 2, PASS_BTN.r * 2, 'SHORT', { control: true, radius: PASS_BTN.r, size: 9, onPress: () => action(m) });
    S.button('m-shoot', SHOOT_BTN.x - SHOOT_BTN.r, SHOOT_BTN.y - SHOOT_BTN.r, SHOOT_BTN.r * 2, SHOOT_BTN.r * 2, 'SHOOT', { control: true, hold: 'shoot', radius: SHOOT_BTN.r, size: 10 });
    if (o.keys) { S.text('Space', PASS_BTN.x, PASS_BTN.y + PASS_BTN.r + 9, { size: 8, color: '#f8f7f2cc', align: 'center', shadow: '#23352d' }); S.text('hold K', SHOOT_BTN.x, SHOOT_BTN.y + SHOOT_BTN.r + 9, { size: 8, color: '#f8f7f2cc', align: 'center', shadow: '#23352d' }); }
    S.text('Style', 610, 130, { size: 9, color: CC.chalk, align: 'center', shadow: '#23352d' });
    fkStyles(m).forEach((id, i) => {
      const y = 140 + i * 40, on = fk.style === id, sty = FK_STYLES[id];
      S.button('m-fk-' + id, 590, y, 40, 36, '', { control: true, radius: 5, onPress: () => fkStyle(m, i) });
      if (on) { g.strokeStyle = '#f2c94c'; g.lineWidth = 2; S.rr(590, y, 40, 36, 5); g.stroke(); }
      fkGlyph(g, id, 610, y + 13, on ? '#f2c94c' : '#f4f2e8');
      S.text(sty.name, 610, y + 30, { size: 8, color: on ? '#f2c94c' : '#f4f2e8cc', align: 'center', max: 38 });
      if (o.keys) S.text(String(i + 1), 594, y + 9, { size: 8, color: '#f8f7f299' });
    });
  }
  // A small drawing of each style's flight.
  function fkGlyph(g, id, x, y, col) {
    g.strokeStyle = col; g.lineWidth = 2; g.beginPath();
    if (id === 'curl') { g.moveTo(x - 10, y + 6); g.quadraticCurveTo(x - 6, y - 10, x + 10, y - 2); }
    else if (id === 'driven') { g.moveTo(x - 10, y + 4); g.lineTo(x + 10, y - 3); }
    else if (id === 'knuckle') { g.moveTo(x - 10, y + 5); for (let i = 1; i <= 8; i++) g.lineTo(x - 10 + i * 2.5, y + 5 - i * 1.2 + (i % 2 ? -2 : 2)); }
    else { g.moveTo(x - 10, y + 6); g.lineTo(x + 10, y + 6); g.moveTo(x - 4, y - 4); g.lineTo(x - 4, y + 2); g.moveTo(x + 1, y - 4); g.lineTo(x + 1, y + 2); }
    g.stroke();
    g.fillStyle = col; g.beginPath(); g.arc(id === 'under' ? x + 10 : x + 10, id === 'under' ? y + 6 : id === 'driven' ? y - 3 : y - 2, 2.5, 0, Math.PI * 2); g.fill();
  }
  // The on-screen controls from the sketch: joystick, PASS, SHOOT and the skill moves column.
  function controls(m, o) {
    const { C, L } = S, g = S.ctx();
    const has = m.ball.owner === m.me, mate = m.ball.owner && m.ball.owner.team === 0 && !has;
    // Joystick with four arrow triangles
    g.fillStyle = '#23352d66'; g.beginPath(); g.arc(JOY.x, JOY.y, JOY.r + 6, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#f8f7f2cc'; g.lineWidth = 2; g.beginPath(); g.arc(JOY.x, JOY.y, JOY.r + 6, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#f8f7f2cc';
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const tx = JOY.x + dx * (JOY.r - 6), ty = JOY.y + dy * (JOY.r - 6);
      g.beginPath(); g.moveTo(tx + dx * 8, ty + dy * 8); g.lineTo(tx - dy * 7 - dx * 2, ty + dx * 7 - dy * 2); g.lineTo(tx + dy * 7 - dx * 2, ty - dx * 7 - dy * 2); g.fill();
    }
    const k = o.stick || { x: 0, y: 0 };
    g.fillStyle = '#f8f7f2'; g.beginPath(); g.arc(JOY.x + k.x * JOY.r * .7, JOY.y + k.y * JOY.r * .7, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#23352d55'; g.beginPath(); g.arc(JOY.x + k.x * JOY.r * .7, JOY.y + k.y * JOY.r * .7, 7, 0, Math.PI * 2); g.fill();
    // PASS and SHOOT
    const passLabel = has ? 'PASS' : mate ? 'CALL' : 'TACKLE', shootLabel = has ? 'SHOOT' : 'SPRINT';
    S.button('m-pass', PASS_BTN.x - PASS_BTN.r, PASS_BTN.y - PASS_BTN.r, PASS_BTN.r * 2, PASS_BTN.r * 2, passLabel, { control: true, radius: PASS_BTN.r, size: 10, onPress: () => action(m) });
    S.button('m-shoot', SHOOT_BTN.x - SHOOT_BTN.r, SHOOT_BTN.y - SHOOT_BTN.r, SHOOT_BTN.r * 2, SHOOT_BTN.r * 2, shootLabel, { control: true, hold: 'shoot', radius: SHOOT_BTN.r, size: 10 });
    // CROSS (D50): lit when you have the ball in their half.
    S.button('m-cross', CROSS_BTN.x - CROSS_BTN.r, CROSS_BTN.y - CROSS_BTN.r, CROSS_BTN.r * 2, CROSS_BTN.r * 2, 'CROSS', { control: true, radius: CROSS_BTN.r, size: 9, disabled: !canCross(m), onPress: () => cross(m) });
    if (o.keys) { S.text('Space', PASS_BTN.x, PASS_BTN.y + PASS_BTN.r + 9, { size: 8, color: '#f8f7f2cc', align: 'center', shadow: '#23352d' }); S.text('hold K', SHOOT_BTN.x, SHOOT_BTN.y + SHOOT_BTN.r + 9, { size: 8, color: '#f8f7f2cc', align: 'center', shadow: '#23352d' }); S.text('L', CROSS_BTN.x, CROSS_BTN.y + CROSS_BTN.r + 9, { size: 8, color: '#f8f7f2cc', align: 'center', shadow: '#23352d' }); }
    // Skill moves column
    const moves = o.moves || [];
    S.text('Skill', 610, 120, { size: 9, color: C.chalk, align: 'center', shadow: '#23352d' });
    S.text('moves', 610, 130, { size: 9, color: C.chalk, align: 'center', shadow: '#23352d' });
    const per = 5, pages = Math.max(1, Math.ceil(moves.length / per)), page = Math.min(m.skillPage, pages - 1);
    S.button('m-skillpage', 590, 134, 40, 16, pages > 1 ? '▲' : '', { control: true, size: 9, radius: 5, disabled: pages < 2, onPress: () => { m.skillPage = (page + 1) % pages; } });
    for (let i = 0; i < per; i++) {
      const id = moves[page * per + i], y = 154 + i * 40;
      if (!id) { S.rr(590, y, 40, 36, 5); g.strokeStyle = '#f8f7f255'; g.lineWidth = 1; g.stroke(); continue; }
      if (id.startsWith('sp:')) {
        // A special move: its own button, with a recharge count.
        const key = id.slice(3), info = specOf(key);
        if (!info) continue;
        const sp = info.sp, cd = m.specCd[key] || 0;
        const theirs = m.ball.owner && m.ball.owner.team === 1 && !m.ball.owner.gk, ready = (sp.any ? true : sp.offBall ? theirs : has) && cd <= 0;
        S.button('m-skill-' + id, 590, y, 40, 36, '', { control: true, radius: 5, disabled: !ready, onPress: () => special(m, key) });
        // Its icon (a playstyle's, or a specialty's emblem), greyed with the seconds left while it recharges.
        if (typeof StrikerPsIcons !== 'undefined') StrikerPsIcons.draw(g, key, 602, y + 3, 1, info.color, { dim: !ready });
        if (cd > 0) S.text(Math.ceil(cd) + 's', 610, y + 15, { size: 9, color: '#f8f7f2', align: 'center', shadow: '#23352d' });
        S.text(sp.short, 610, y + 29, { size: 8, color: ready ? '#f2c94c' : '#f4f2e877', align: 'center', max: 38 });
        if (o.keys) S.text(String(page * per + i + 1), 594, y + 9, { size: 8, color: '#f8f7f299' });
        continue;
      }
      const mv = L.MOVES[id], lc = mv.legend && L.LG ? L.LG.LEGEND[mv.legend].color : null;
      S.button('m-skill-' + id, 590, y, 40, 36, '', { control: true, radius: 5, disabled: !has || m.skillCd > 0, onPress: () => skill(m, id) });
      // A legend's move (D44): a stripe and stars in the legend's colour.
      if (lc) { g.fillStyle = has ? lc : lc + '66'; g.fillRect(591, y + 1, 38, 3); }
      S.text(mv.name.split(' ').slice(-1)[0].slice(0, 7), 610, y + 15, { size: 8, color: has ? C.chalk : '#f4f2e877', align: 'center', max: 38 });
      S.text('★'.repeat(mv.stars), 610, y + 26, { size: 8, color: has ? lc || C.gold : '#d9a44166', align: 'center', max: 38 });
      if (o.keys) S.text(String(page * per + i + 1), 594, y + 9, { size: 8, color: '#f8f7f299' });
    }
    if (!moves.length) S.text('none', 610, 176, { size: 8, color: '#f4f2e899', align: 'center' });
  }
  const inJoystick = p => Math.hypot(p.x - JOY.x, p.y - JOY.y) < JOY.r + 30 || (p.x < 200 && p.y > 200);
  const stickFrom = p => { const dx = p.x - JOY.x, dy = p.y - JOY.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / JOY.r); return { x: dx / d * k, y: dy / d * k }; };
  return { init, create, update, draw, action, cross, canCross, skill, special, skipCine, simulateRest, teamTalk, minute, inJoystick, stickFrom, offsideAt, offsideLine, penalty, fkStyle, FK_STYLES, fkStyles, fkDirect, fkBand, freeKick: (m, team, x, y) => restart(m, team, x, y, 'Free kick'), PL, PWD, HALF, SLOT, SPOT, WALL, GOAL, BAR };
})();
if (typeof module !== 'undefined') module.exports = StrikerMatch;
