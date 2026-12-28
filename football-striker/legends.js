/* Football Striker specialties (D42): five legends whose way of playing you can take on.
   Each is locked behind three career challenges. Unlocking one opens its own skill tree and
   its mastery, a second personality system beside the persona: you pick one
   unlocked specialty as your active one, and the way you play in matches fills its mastery
   meter through five levels (a passive, a signature move, a live effect, a free-kick style or
   upgrade, and a legend perk). A legend perk you have mastered stays with you whichever
   specialty is active. The names are real; emblems are symbols, never likenesses.
   D43: each legend has its own skill tree (opened from the Specialties screen, not the
   Skills app), six rows and 20 unlocks: perks, signature-move upgrades, skill moves, street
   wear, celebrations, and kit and gear. Street wear, boots and memorabilia are items in
   shop.js that no shop sells. Pure data and rules. */
const StrikerLegends = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // XP for mastery levels 1–5.
  const MASTERY = [50, 140, 280, 480, 760];
  // The signature move's tier: level 2–3 is tier 1, level 4 tier 2, level 5 tier 3.
  const tierOf = lv => lv >= 5 ? 3 : lv >= 4 ? 2 : lv >= 2 ? 1 : 0;
  // When a live effect is on. The same match state as persona.js (minute, diff, home, stronger, big...).
  const WHEN = {
    winning: { label: 'When winning', test: s => s.diff > 0 },
    big: { label: 'In big games', test: s => s.big },
    clutch: { label: "From 75' if not winning", test: s => s.minute >= 75 && s.diff <= 0 },
    late80: { label: "From 80'", test: s => s.minute >= 80 }
  };
  // Challenges read career totals (goals, assists, tackles), what this system counts itself
  // (skill moves, free-kick and penalty goals, titles, finals), awards and season averages.
  const LEGENDS = [
    {
      id: 'magician', name: 'Ronaldinho', short: 'Ronaldinho', title: 'The Magician', color: '#d9a12e', country: 'BRA',
      blurb: 'Football as joy: tricks, no-look passes and free kicks slipped under the wall.',
      portrait: { look: { skin: 4, hair: 3, hairColor: 0 }, kit: ['#f2c94c', '#2f8f5b'], acc: { headband: true } },
      challenges: [['skills', 30, 'Pull off 30 skill moves in matches'], ['assists', 15, 'Make 15 assists'], ['fkGoals', 1, 'Score a direct free kick']],
      xp: { skills: 5, assists: 10, fkGoals: 30, goals: 3 }, feeds: 'skill moves, assists, free-kick goals',
      levels: [
        { name: 'Joga Bonito', fx: { comboWindow: .06, skillCdCut: .12 } },
        { name: 'Elastico', move: true },
        { name: 'Samba Smile', when: 'winning', live: { skillStun: .3, comboWindow: .05 } },
        { name: 'Under the Wall', fx: { fkUnder: 1, fkSkill: .05 }, upgrade: true },
        { name: 'The Magician', legend: true, fx: { followerBoost: .25, skillRating: .1, comboWindow: .04 }, upgrade: true }
      ],
      special: { name: 'Elastico', short: 'Elastico', kind: 'elastico', cd: [9, 7, 6], range: [46, 54, 62], stun: [1, 1.3, 1.6] },
      tree: [['Ginga', { comboWindow: .04 }, 1, 4], ['Toe-Poke', { aimSteady: .04 }, 2, 8], ['Dead-Ball Magic', { fkSkill: .06 }, 2, 12], ['Party Trick', { skillStun: .25 }, 3, 16], ['Golden Smile', { followerBoost: .15, skillRating: .05 }, 3, 20]],
      more: { sponsor: ['Smile Campaign', { followerBoost: .1, sponsorBoost: .05 }], moves: ['sambashuffle', 'cheekynutmeg', 'sambalob'], wear: ['lg-mag-home', 'lg-mag-away', 'lg-mag-track', 'lg-mag-hat'],
        celebs: [['Samba dance', 'A little samba by the corner flag'], ['Hang loose', 'Thumb and little finger out, and the biggest smile in the stadium']], acc: 'headband', boots: 10, gear: 'lg-mag-frame' }
    },
    {
      id: 'king', name: 'Thierry Henry', short: 'Henry', title: 'The King', color: '#cf3f36', country: 'FRA',
      blurb: 'Pace and composure: in behind the defence, then the side-foot into the far corner.',
      portrait: { look: { skin: 4, hair: 5, hairColor: 0, beard: 1 }, kit: ['#cf3f36', '#f4f2e8'] },
      challenges: [['goals', 50, 'Score 50 goals'], ['assists', 20, 'Make 20 assists'], ['titles', 1, 'Win a league title']],
      xp: { goals: 12, assists: 8, wins: 4 }, feeds: 'goals, assists, wins',
      levels: [
        { name: 'Finesse', fx: { boxAim: .08, tapPower: .03 } },
        { name: 'In Behind', move: true },
        { name: 'Big Night', when: 'big', live: { aimSteady: .07, tapPower: .03 } },
        { name: 'Far Corner', fx: { boxAim: .05, longShot: .08 }, upgrade: true },
        { name: 'The King', legend: true, fx: { goalRating: .1, repBoost: .1 }, upgrade: true }
      ],
      special: { name: 'In Behind', short: 'Behind', kind: 'voom', any: true, cd: [12, 10, 8], dur: [2, 2.5, 3], dash: [1.22, 1.28, 1.34] },
      tree: [['Long Stride', { tapPower: .03 }, 1, 4], ['Side-Foot', { boxAim: .05 }, 2, 8], ['Drift Wide', { cutChance: .06 }, 2, 12], ['Cool Head', { pressureAim: .08 }, 3, 16], ['Statue', { repBoost: .08, bigGame: .1 }, 3, 20]],
      more: { sponsor: ['Style Icon', { sponsorBoost: .1, followerBoost: .05 }], moves: ['bridge', 'glideturn', 'openup'], wear: ['lg-king-home', 'lg-king-away', 'lg-king-hoodie', 'lg-king-beanie'],
        celebs: [['Lean on the post', 'Arms folded, leaning on the post as if nothing happened'], ['Statue pose', 'Knees down, arms out, frozen in front of the fans']], acc: 'snood', boots: 11, gear: 'lg-king-ball' }
    },
    {
      id: 'machine', name: 'Cristiano Ronaldo', short: 'CR7', title: 'The Machine', color: '#2f8f5b', country: 'POR',
      blurb: 'Relentless work and power: rockets from distance, knuckleball free kicks and late winners.',
      portrait: { look: { skin: 2, hair: 1, hairColor: 0 }, kit: ['#b8283a', '#2f8f5b'] },
      challenges: [['goals', 100, 'Score 100 goals'], ['goldenBoot', 1, 'Win a Golden Boot'], ['fkGoals', 3, 'Score 3 direct free kicks']],
      xp: { goals: 10, fkGoals: 25, penGoals: 8, motm: 8 }, feeds: 'goals, free-kick goals, penalties, star ratings',
      levels: [
        { name: 'Power Training', fx: { aimSteady: .04, longShot: .06 } },
        { name: 'Rocket', move: true },
        { name: 'Clutch', when: 'clutch', live: { aimSteady: .1, keeperSlow: .05 } },
        { name: 'Knuckleball', fx: { fkKnuckle: 1, fkSkill: .06 }, upgrade: true },
        { name: 'The Machine', legend: true, fx: { goalRating: .1, sponsorBoost: .2, fkSkill: .04 }, upgrade: true }
      ],
      special: { name: 'Rocket', short: 'Rocket', kind: 'power', cd: [10, 8, 6], speed: [1.15, 1.2, 1.25], slow: [.15, .2, .3], err: [.9, .8, .7] },
      tree: [['Ice Baths', { staminaRegen: .08 }, 1, 4], ['Leg Day', { strengthBoost: .05 }, 2, 8], ['The Stance', { fkSkill: .06 }, 2, 12], ['Hang Time', { keeperSlow: .04 }, 3, 16], ['Brand', { sponsorBoost: .12, followerBoost: .1 }, 3, 20]],
      more: { sponsor: ['Brand Empire', { sponsorBoost: .15 }], moves: ['stutter', 'machinechop', 'stepstrike'], wear: ['lg-cr7-home', 'lg-cr7-away', 'lg-cr7-jacket', 'lg-cr7-shades'],
        celebs: [['Spin and land', 'A jump, a half-turn in the air and a landing with arms thrown down'], ['Calm down', 'Palms down to the crowd: relax, I am here']], acc: 'goldBoots', boots: 12, gear: 'lg-cr7-boot' }
    },
    {
      id: 'warrior', name: 'Sergio Ramos', short: 'Ramos', title: 'The Warrior', color: '#3a5ba0', country: 'ESP',
      blurb: 'A defender who scores in the last minute: tackles, penalties and finals.',
      portrait: { look: { skin: 1, hair: 1, hairColor: 0, beard: 2 }, kit: ['#f4f2e8', '#3a5ba0'] },
      challenges: [['tackles', 80, 'Win the ball back 80 times'], ['penGoals', 3, 'Score 3 penalties in matches'], ['finals', 1, 'Win a cup or continental final']],
      xp: { stops: 5, penGoals: 15, wins: 5, clean: 6 }, feeds: 'tackles, penalties, wins, clean sheets',
      levels: [
        { name: 'Iron', fx: { tackleWindow: .06, strengthBoost: .05 } },
        { name: 'Crunch', move: true },
        { name: 'Stoppage Time', when: 'late80', live: { aimSteady: .1, strengthBoost: .1 } },
        { name: 'Organise', fx: { mateTackle: .06, tackleReach: 4 }, upgrade: true },
        { name: 'The Warrior', legend: true, fx: { bigGame: .2, mateRating: 1 }, upgrade: true }
      ],
      special: { name: 'Crunch', short: 'Crunch', kind: 'crunch', offBall: true, cd: [10, 8, 7], dur: [2.5, 3, 3.5], reach: [6, 8, 10] },
      tree: [['Hard Man', { tackleStun: .2 }, 1, 4], ['Panenka', { pressureAim: .06 }, 2, 8], ['Read the Game', { interceptReach: 4 }, 2, 12], ['Armband', { mateRating: 1 }, 3, 16], ['Final Boss', { bigGame: .15 }, 3, 20]],
      more: { sponsor: ["Captain's Deal", { wageBoost: .05, repBoost: .05 }], moves: ['shoulderdrop', 'ironshield', 'dragswitch'], wear: ['lg-ram-home', 'lg-ram-away', 'lg-ram-track', 'lg-ram-chain'],
        celebs: [['Badge thump', 'Two thumps on the badge, then a roar'], ['Roar to the crowd', 'Fists clenched, straight to the away end']], acc: 'captainArmband', boots: 13, gear: 'lg-ram-band' }
    },
    {
      id: 'maestro', name: 'Zinedine Zidane', short: 'Zidane', title: 'The Maestro', color: '#7d63b0', country: 'FRA',
      blurb: 'Grace on the ball: the roulette, the perfect pass, and finals as a stage.',
      portrait: { look: { skin: 1, hair: 5, hairColor: 0, beard: 1 }, kit: ['#2a4a9a', '#f4f2e8'] },
      challenges: [['assists', 30, 'Make 30 assists'], ['bestAvg', 7.5, 'Average 7.5 over a season (10+ matches)'], ['euros', 1, 'Win a continental final']],
      xp: { assists: 12, passDone: .5, skills: 3, bigWin: 15 }, feeds: 'assists, passes, skill moves, big wins',
      levels: [
        { name: 'Velvet Touch', fx: { touchTight: .25, passWindow: .05 } },
        { name: 'Roulette', move: true },
        { name: 'Final Stage', when: 'big', live: { passWindow: .08, comboWindow: .06 } },
        { name: 'Conductor', fx: { matePass: .06, assistBoost: .1 }, upgrade: true },
        { name: 'The Maestro', legend: true, fx: { bigGame: .3, ratingBoost: .1 }, upgrade: true }
      ],
      special: { name: 'Roulette', short: 'Roulette', kind: 'roulette', cd: [9, 7, 6], range: [40, 48, 56], stun: [.9, 1.2, 1.5] },
      tree: [['First Touch', { controlTight: .06 }, 1, 4], ['Volley', { aimSteady: .04 }, 2, 8], ['Vision', { passWindow: .05 }, 2, 12], ['Elegance', { touchTight: .2 }, 3, 16], ['Ballon', { repBoost: .1, ratingBoost: .05 }, 3, 20]],
      more: { sponsor: ['Elegance Campaign', { sponsorBoost: .08, repBoost: .05 }], moves: ['heeltoheel', 'velvetdrag', 'thepause'], wear: ['lg-zid-home', 'lg-zid-away', 'lg-zid-shirt', 'lg-zid-watch'],
        celebs: [['Quiet walk', 'No fuss: a calm walk back to the halfway line'], ['Kiss the ball', 'A kiss for the ball before you hand it back']], acc: 'longSleeves', boots: 14, gear: 'lg-zid-print' }
    }
  ];
  const LEGEND = Object.fromEntries(LEGENDS.map(l => [l.id, l]));
  const IDS = LEGENDS.map(l => l.id);

  function fresh() {
    return { prog: { skills: 0, fkGoals: 0, penGoals: 0, titles: 0, finals: 0, euros: 0 }, open: {}, active: null, xp: {}, seen: {} };
  }
  // An older save: start the counters from what the career already shows.
  function normalize(lg, career) {
    const base = fresh();
    if (!lg || typeof lg !== 'object') {
      lg = base;
      if (career) {
        const t = career.trophies || [], leagueTitles = career.leagueTitles || 0;
        lg.prog.titles = leagueTitles; lg.prog.finals = Math.max(0, t.length - leagueTitles);
      }
    }
    lg.prog = { ...base.prog, ...(lg.prog || {}) };
    for (const k in lg.prog) lg.prog[k] = Number(lg.prog[k]) || 0;
    for (const key of ['open', 'xp', 'seen']) if (!lg[key] || typeof lg[key] !== 'object') lg[key] = {};
    for (const k of Object.keys(lg.open)) if (!LEGEND[k]) delete lg.open[k];
    if (!LEGEND[lg.active] || !lg.open[lg.active]) lg.active = IDS.find(id => lg.open[id]) || null;
    return lg;
  }
  // How far you are on one challenge key.
  function value(career, key) {
    const lg = career.legends || fresh(), t = career.totals || {};
    switch (key) {
      case 'goals': case 'assists': case 'tackles': return t[key] || 0;
      case 'goldenBoot': return (career.awards || []).filter(a => /Golden Boot/.test(a.name || a)).length;
      case 'bestAvg': return Math.max(0, ...(career.history || []).filter(h => h.apps >= 10).map(h => h.avg || 0));
      default: return lg.prog[key] || 0;
    }
  }
  function challenges(career, id) {
    return LEGEND[id].challenges.map(([key, need, label]) => { const have = value(career, key); return { key, need, label, have, done: have >= need }; });
  }
  const isOpen = (lg, id) => !!(lg && lg.open && lg.open[id]);
  // Open every specialty whose three challenges are done. Returns the ones opened just now.
  function check(career) {
    const lg = career.legends, fresh = [];
    if (!lg) return fresh;
    for (const id of IDS) if (!lg.open[id] && challenges(career, id).every(c => c.done)) { lg.open[id] = true; fresh.push(id); if (!lg.active) lg.active = id; }
    return fresh;
  }
  function setActive(lg, id) {
    if (!isOpen(lg, id)) return false;
    lg.active = id;
    return true;
  }
  const xpOf = (lg, id) => (lg && lg.xp[id]) || 0;
  function level(lg, id) {
    if (!isOpen(lg, id)) return 0;
    const xp = xpOf(lg, id);
    let lv = 0;
    while (lv < MASTERY.length && xp >= MASTERY[lv]) lv++;
    return lv;
  }
  // Progress to the next level: { lv, into, span } (span 0 at the top).
  function meter(lg, id) {
    const lv = level(lg, id), xp = xpOf(lg, id), from = lv ? MASTERY[lv - 1] : 0;
    return lv >= MASTERY.length ? { lv, into: 1, span: 0, xp } : { lv, into: (xp - from) / (MASTERY[lv] - from), span: MASTERY[lv] - xp, xp };
  }
  const addInto = (fx, more) => { for (const k in more) fx[k] = (fx[k] || 0) + more[k]; };
  // Always-on effects: the active specialty's levels so far, plus every legend perk you have mastered.
  function effects(lg) {
    const fx = {};
    if (!lg) return fx;
    const act = lg.active && LEGEND[lg.active], lv = act ? level(lg, act.id) : 0;
    if (act) act.levels.slice(0, lv).forEach(l => { if (l.fx && !l.legend) addInto(fx, l.fx); });
    for (const id of IDS) if (level(lg, id) >= 5) addInto(fx, LEGEND[id].levels[4].fx);
    return fx;
  }
  // The level-3 effect, while its condition holds in a match.
  function live(lg, s) {
    const fx = {}, on = [];
    const act = lg && lg.active && LEGEND[lg.active];
    if (!act || level(lg, act.id) < 3) return { fx, on };
    const l = act.levels[2];
    if (WHEN[l.when].test(s)) { addInto(fx, l.live); on.push({ id: 'lg:' + act.id, name: l.name, color: act.color, lv: 3 }); }
    return { fx, on };
  }
  // The signature move of the active specialty, from level 2.
  function specials(lg) {
    const act = lg && lg.active && LEGEND[lg.active];
    return act && level(lg, act.id) >= 2 ? [act.id] : [];
  }
  // { name, short, kind, ..., tier, color } for the match: values are picked by tier there.
  function special(lg, id, fx) {
    const l = LEGEND[id], lv = level(lg, id);
    if (!l || lv < 2 || lg.active !== id) return null;
    return { sp: boosted(l.special, fx), tier: tierOf(lv), color: l.color, legend: l };
  }

  // ---------- A legend's own skill tree (D43) ----------
  const ROWS = ['Perks', 'Signature', 'Skill moves', 'Street wear', 'Celebrations', 'Kit and gear'];
  // Every node of one legend's tree: { key, row, x, kind, name, cost, level, mastery?, fx?, move?, item?, celeb?, desc?, acc?, boots? }.
  // Keys 0–4 are the five D42 perks, so their ids (lg:<legend>:<key>) stay the same in older saves.
  function treeNodes(l) {
    const m = l.more, out = [];
    const push = (row, list) => list.forEach((n, x) => out.push({ row, x, ...n }));
    push(0, l.tree.map(([name, fx, cost, level], x) => ({ key: String(x), kind: 'perk', name, fx, cost, level })));
    push(1, [
      { key: 'sig0', kind: 'sig', name: `${l.special.name} Recharge`, fx: { lgCd: 1.5 }, cost: 2, level: 6, mastery: 2 },
      { key: 'sig1', kind: 'sig', name: `${l.special.name} Power`, fx: { lgBoost: .2 }, cost: 2, level: 12, mastery: 3 },
      { key: 'sig2', kind: 'perk', name: m.sponsor[0], fx: m.sponsor[1], cost: 2, level: 18, mastery: 4 }
    ]);
    push(2, m.moves.map((move, x) => ({ key: 'mv' + x, kind: 'move', move, cost: [1, 2, 3][x], level: [3, 8, 14][x] })));
    push(3, m.wear.map((item, x) => ({ key: 'wear' + x, kind: 'wear', item, cost: 1, level: [2, 5, 9, 13][x] })));
    push(4, m.celebs.map(([celeb, desc], x) => ({ key: 'cel' + x, kind: 'celeb', name: celeb, celeb, desc, cost: 1, level: [3, 10][x] })));
    push(5, [
      { key: 'kit0', kind: 'acc', acc: m.acc, cost: 1, level: 4 },
      { key: 'kit1', kind: 'boots', boots: m.boots, cost: 2, level: 8 },
      { key: 'kit2', kind: 'gear', item: m.gear, cost: 1, level: 16, mastery: 5 }
    ]);
    return out;
  }
  // Skill moves you learned from a legend's tree: usable whatever your position (logic.js movePool).
  function taughtMoves(unlocked) {
    const ids = [];
    for (const l of LEGENDS) l.more.moves.forEach((mv, x) => { if (unlocked && unlocked[`lg:${l.id}:mv${x}`]) ids.push(mv); });
    return ids;
  }
  // Celebrations you unlocked in legends' trees.
  function celebrations(unlocked) {
    const names = [];
    for (const l of LEGENDS) l.more.celebs.forEach(([name], x) => { if (unlocked && unlocked[`lg:${l.id}:cel${x}`]) names.push(name); });
    return names;
  }
  // The signature move with its tree upgrades (fx.lgCd: seconds off the recharge; fx.lgBoost: stronger).
  function boosted(sp, fx) {
    const cd = (fx && fx.lgCd) || 0, k = (fx && fx.lgBoost) || 0;
    if (!cd && !k) return sp;
    const out = { ...sp, cd: sp.cd.map(v => Math.max(3, v - cd)) };
    for (const key of ['range', 'stun', 'dur', 'reach']) if (out[key]) out[key] = out[key].map(v => Math.round(v * (1 + k) * 100) / 100);
    if (out.dash) out.dash = out.dash.map(v => Math.round((1 + (v - 1) * (1 + k)) * 1000) / 1000);
    if (out.speed) out.speed = out.speed.map(v => Math.round(v * (1 + k * .2) * 1000) / 1000);
    if (out.err) out.err = out.err.map(v => Math.round(v * (1 - k * .5) * 1000) / 1000);
    return out;
  }

  // ---------- After a match ----------
  // What a match gives the active specialty. out: the match outcome (goals, assists, stops, skills,
  // passDone, fkGoals, penGoals, for, against).
  function matchXP(l, plan, out, rating) {
    const win = out.for > out.against, big = !!plan && (plan.them.rating >= 78 || !!plan.final || (!!plan.cup && plan.round >= 2) || (!!plan.euro && !!plan.leg));
    const has = { goals: out.goals, assists: out.assists, stops: out.stops, skills: out.skills, passDone: out.passDone, fkGoals: out.fkGoals, penGoals: out.penGoals, wins: win ? 1 : 0, clean: out.against === 0 ? 1 : 0, motm: rating >= 8 ? 1 : 0, bigWin: big && win ? 1 : 0 };
    let xp = Math.max(0, rating - 6) * 4;
    for (const k in l.xp) xp += (has[k] || 0) * l.xp[k];
    return Math.round(xp);
  }
  // Counts the match, feeds the active specialty and opens any specialty now earned.
  function afterMatch(career, plan, out, rating) {
    const lg = career.legends;
    if (!lg) return { xp: 0, levels: [], opened: [] };
    lg.prog.skills += out.skills || 0; lg.prog.fkGoals += out.fkGoals || 0; lg.prog.penGoals += out.penGoals || 0;
    const res = { xp: 0, levels: [], opened: [], id: lg.active };
    if (lg.active && LEGEND[lg.active]) {
      const l = LEGEND[lg.active], before = level(lg, l.id);
      res.xp = matchXP(l, plan, out, rating);
      lg.xp[l.id] = xpOf(lg, l.id) + res.xp;
      for (let lv = before + 1; lv <= level(lg, l.id); lv++) res.levels.push({ id: l.id, lv, name: l.levels[lv - 1].name });
    }
    res.opened = check(career);
    return res;
  }
  // A trophy: 'league', 'cup' or 'euro'. Returns any specialty it opens.
  function trophy(career, kind) {
    const lg = career.legends;
    if (!lg) return [];
    if (kind === 'league') lg.prog.titles++;
    else { lg.prog.finals++; if (kind === 'euro') lg.prog.euros++; }
    return check(career);
  }

  // ---------- Words ----------
  const pct = v => Math.round(Math.abs(v) * 100) + '%', metres = px => Math.round(px / 12.6) + 'm';
  const MOVE_WORDS = {
    elastico: (sp, t) => `outside, then inside: the defender in front within ${metres(sp.range[t - 1])} is beaten for ${sp.stun[t - 1]}s and the ball stays at your feet`,
    voom: (sp, t) => `sprint ${pct(sp.dash[t - 1] - 1)} faster for ${sp.dur[t - 1]}s, with or without the ball, and you are never caught offside`,
    power: (sp, t) => `a rising rocket, ${pct(sp.speed[t - 1] - 1)} faster, keeper ${(sp.slow[t - 1] / 2).toFixed(2)}s late, aim ${pct(1 - sp.err[t - 1])} truer`,
    crunch: (sp, t) => `without the ball: for ${sp.dur[t - 1]}s every tackle you make wins it, with a longer reach`,
    roulette: (sp, t) => `spin away from everyone within ${metres(sp.range[t - 1])}; they are beaten for ${sp.stun[t - 1]}s`
  };
  const cap1 = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const moveText = (l, t) => `${cap1(MOVE_WORDS[l.special.kind](l.special, t))}, every ${l.special.cd[t - 1]}s`;
  // What a mastery level gives, in words. phrase(fx) turns effects into words (persona.js wording).
  function levelText(id, lv, phrase) {
    const l = LEGEND[id], step = l.levels[lv - 1], bits = [];
    if (step.move) bits.push(`Signature move: ${moveText(l, 1)}`);
    if (step.live) bits.push(`${WHEN[step.when].label}: ${phrase(step.live)}`);
    if (step.fx) bits.push(cap1(phrase(step.fx)));
    if (step.upgrade) bits.push(`${l.special.name} upgraded`);
    if (step.legend) bits.push('Stays with you once mastered, whichever specialty is active');
    return bits.join('. ');
  }

  return { LEGENDS, LEGEND, IDS, MASTERY, WHEN, ROWS, treeNodes, taughtMoves, celebrations, boosted, tierOf, fresh, normalize, value, challenges, isOpen, check, setActive, xpOf, level, meter, effects, live, specials, special, matchXP, afterMatch, trophy, moveText, levelText };
})();
if (typeof module !== 'undefined') module.exports = StrikerLegends;
