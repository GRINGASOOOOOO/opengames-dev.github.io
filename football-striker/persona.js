/* Football Striker personality: six traits you put persona points (PP) into, and the
   playstyles they unlock. The trait with the most points is your Core (its playstyles go up
   to level 3); the next is your Side (level 1); the rest are locked. Ties go to the trait
   that reached the total first. How you play fills each trait's instinct, and a full meter
   becomes an urge you can embrace (+1 point there, free) or let go, so the personality you
   build and the one your football shows keep pulling on each other. Pure data and rules. */
const StrikerPersona = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const TRAITS = [
    { id: 'rebel', name: 'Rebel', color: '#b8483a', noun: 'Renegade', adj: 'Defiant', blurb: 'Direct, quick and fearless. Best when the game turns against them.', feeds: 'shining in defeat, away upsets, talking back' },
    { id: 'team', name: 'Team Player', color: '#3c7a4a', noun: 'Playmaker', adj: 'Selfless', blurb: 'The passer. Makes everyone better; every pass builds a chance.', feeds: 'completed passes, assists, loyalty' },
    { id: 'leader', name: 'Leader', color: '#26365e', noun: 'Captain', adj: 'Commanding', blurb: 'Lifts the whole team: team-mates play better around them.', feeds: 'wins, team talks, finals, owning mistakes' },
    { id: 'showman', name: 'Showman', color: '#d94f8a', noun: 'Entertainer', adj: 'Flashy', blurb: 'The dribbler and trickster: skills, turns and curled shots.', feeds: 'skill moves, home goals, keepy-uppy, fans' },
    { id: 'grinder', name: 'Workhorse', color: '#e07b39', noun: 'Grafter', adj: 'Relentless', blurb: 'Physical and tireless: wins the ball back, hard to knock off it.', feeds: 'tackles, mentor lessons, extra work' },
    { id: 'cold', name: 'Ice Cold', color: '#2f5f8a', noun: 'Assassin', adj: 'Ruthless', blurb: 'The finisher: power, precision and nerve in front of goal.', feeds: 'goals, star ratings, big games, crossbar' }
  ];
  const TRAIT = Object.fromEntries(TRAITS.map(t => [t.id, t]));
  const IDS = TRAITS.map(t => t.id);
  const MAX_POINTS = 15;
  const NEED = [1, 4, 7];          // points in the trait for playstyle levels 1, 2 and 3
  const CAP = [3, 1];              // highest playstyle level for the Core and the Side trait
  const SIGNATURE = [5, 3];        // Core and Side points that switch on the pair's signature
  const URGES = 3;                 // urges that can wait at once
  const START_PP = 2;
  const LET_GO_XP = 40;
  const KIND = ps => ps.special ? 'Special move' : ps.live ? WHEN[ps.when].label : 'Always on';
  // When a live effect is on during a match. s: minute, diff (our goals minus theirs), home,
  // stronger (their team is better), big (a rated 78+ side, a final or a knockout), passDone, talk.
  const WHEN = {
    losing: { label: 'When losing', test: s => s.diff < 0 },
    underdog: { label: 'Against stronger teams', test: s => s.stronger },
    passing: { label: 'After 4 good passes', test: s => s.passDone >= 4 },
    rally: { label: "From 60' if not winning", test: s => s.minute >= 60 && s.diff <= 0 },
    speech: { label: 'After your half-time speech', test: s => s.talk === 'lift' },
    home: { label: 'At home', test: s => s.home },
    late60: { label: "From 60'", test: s => s.minute >= 60 },
    late75: { label: "From 75'", test: s => s.minute >= 75 },
    late80: { label: "From 80'", test: s => s.minute >= 80 },
    clutch: { label: "From 75' if not winning", test: s => s.minute >= 75 && s.diff <= 0 },
    big: { label: 'In big games', test: s => s.big },
    contrib: { label: 'For 10 minutes after you score or assist', test: s => s.contribAgo <= 10 }
  };
  // Playstyles: what you can do on the pitch. fx: always on (values by level). live: only in
  // matches while `when` holds. special: a special move button in matches (see matchplay.js).
  const PLAYSTYLES = [
    // Rebel: pace and nerve
    { id: 'speedster', trait: 'rebel', name: 'Speedster', about: 'Way faster, with or without the ball.', fx: { tapPower: [.07, .12, .18] } },
    { id: 'quickstep', trait: 'rebel', name: 'Quick Step', about: 'Explode away after every trick and turn.', fx: { burstBoost: [.3, .55, .8] } },
    { id: 'knuckle', trait: 'rebel', name: 'Knuckleball', about: 'A shot with no spin that wobbles and dips.', special: { name: 'Knuckleball', short: 'Knuckle', kind: 'knuckle', cd: [10, 8, 6], speed: [1.1, 1.15, 1.2], slow: [.2, .3, .4], err: [1.15, 1, .85] } },
    { id: 'against', trait: 'rebel', name: 'Against the World', about: 'A goal down is when you come alive.', when: 'losing', live: { aimSteady: [.04, .07, .1], strengthBoost: [.04, .07, .1] } },
    { id: 'giant', trait: 'rebel', name: 'Giant Killer', about: 'Bigger names only make you hungrier.', when: 'underdog', live: { tapPower: [.03, .05, .08], comboWindow: [.03, .06, .09] } },
    { id: 'snapback', trait: 'rebel', name: 'Snapback', about: 'Lose the ball and you want it back at once.', fx: { counterTackle: [.15, .22, .3] } },
    { id: 'panna', trait: 'rebel', name: 'Panna', about: 'Through his legs and gone before he turns.', special: { name: 'Panna', short: 'Panna', kind: 'panna', cd: [9, 7, 6], range: [44, 52, 60], stun: [1, 1.3, 1.6] } },
    { id: 'knockrun', trait: 'rebel', name: 'Knock and Run', about: 'Knock it past them and win the race.', special: { name: 'Knock and Run', short: 'Knock', kind: 'knock', cd: [9, 7, 6], dist: [120, 140, 160], dash: [1.25, 1.35, 1.45] } },
    // Team Player: passing
    { id: 'incisive', trait: 'team', name: 'Incisive Pass', about: 'Pinpoint passes that team-mates score from.', fx: { passWindow: [.06, .1, .15], assistBoost: [.12, .2, .3], assistRating: [.1, .15, .2] } },
    { id: 'laser', trait: 'team', name: 'Laser Pass', about: 'Firm passes that fly past defenders.', fx: { passSpeed: [.1, .17, .25] } },
    { id: 'longball', trait: 'team', name: 'Long Ball', about: 'Switches and lofted balls land on a team-mate.', fx: { longPass: [.3, .5, .7] } },
    { id: 'givego', trait: 'team', name: 'Give and Go', about: 'Pass and sprint: the one-two comes back.', fx: { giveGo: [.12, .2, .28] } },
    { id: 'linkup', trait: 'team', name: 'Link-Up Play', about: 'Once the ball has been moving, you find the gaps.', when: 'passing', live: { aimSteady: [.03, .06, .09], comboWindow: [.02, .04, .06] } },
    { id: 'tempo', trait: 'team', name: 'Tempo Setter', about: 'The whole team passes better when you play.', fx: { matePass: [.05, .08, .12], teamBoost: [.3, .6, 1] } },
    { id: 'wallpass', trait: 'team', name: 'Wall Pass', about: 'Bounce it off a team-mate and run on to the return.', special: { name: 'Wall Pass', short: 'Wall', kind: 'wall', cd: [8, 7, 6], range: [220, 260, 300], burst: [.6, .8, 1] } },
    { id: 'nolook', trait: 'team', name: 'No-Look Pass', about: 'Look one way, pass the other.', special: { name: 'No-Look Pass', short: 'No-Look', kind: 'nolook', cd: [8, 7, 6], stun: [.5, .7, .9] } },
    // Leader: the team around you
    { id: 'armband', trait: 'leader', name: 'Armband', about: 'Team-mates raise their game around you.', fx: { mateRating: [1, 2, 3], teamBoost: [.5, 1, 1.5] } },
    { id: 'rally', trait: 'leader', name: 'Rallying Cry', about: 'Late on and not winning, you drag them forward.', when: 'rally', live: { tackleWindow: [.04, .07, .1], staminaDrain: [-.1, -.15, -.2] } },
    { id: 'speech', trait: 'leader', name: 'Half-Time Speech', about: 'Adds a fourth team talk, Lift them, that lifts you too.', when: 'speech', live: { passWindow: [.03, .05, .07], tackleWindow: [.03, .05, .07], aimSteady: [.02, .04, .06] } },
    { id: 'organiser', trait: 'leader', name: 'Organiser', about: 'You set the press: team-mates win the ball back more.', fx: { mateTackle: [.05, .08, .12] } },
    { id: 'composure', trait: 'leader', name: 'Composure', about: 'A defender in your face changes nothing.', fx: { pressureAim: [.08, .13, .18] } },
    { id: 'talisman', trait: 'leader', name: 'Talisman', about: 'Score or assist and you are unstoppable for a while.', when: 'contrib', live: { aimSteady: [.03, .05, .08], passWindow: [.03, .05, .08], tapPower: [.02, .03, .05] } },
    { id: 'holdup', trait: 'leader', name: 'Hold-Up Play', about: 'Back to goal, nobody gets near it while the team pushes up.', special: { name: 'Hold-Up Play', short: 'Hold-Up', kind: 'holdup', cd: [10, 9, 8], dur: [1.5, 2, 2.5], pass: [.1, .15, .2] } },
    { id: 'drawfoul', trait: 'leader', name: 'Draw the Foul', about: 'Invite the tackle and win the free kick.', special: { name: 'Draw the Foul', short: 'Foul', kind: 'foul', cd: [12, 10, 8], dur: [2, 2.5, 3], chance: [.7, .85, 1] } },
    // Showman: dribbling and flair
    { id: 'trickster', trait: 'showman', name: 'Trickster', about: 'Better dribbling: tricks come off and recharge faster.', fx: { comboWindow: [.06, .1, .15], skillCdCut: [.15, .25, .35], touchTight: [.2, .35, .5] } },
    { id: 'curve', trait: 'showman', name: 'Curve Shot', about: 'Bend it round the keeper into the far corner.', special: { name: 'Curve Shot', short: 'Curler', kind: 'curve', cd: [10, 8, 6], speed: [1, 1.03, 1.06], slow: [.1, .15, .2], err: [.8, .6, .45] } },
    { id: 'chip', trait: 'showman', name: 'Chip Shot', about: 'Lift it over a keeper who comes off his line.', special: { name: 'Chip Shot', short: 'Chip', kind: 'chip', cd: [9, 7, 5], speed: [1, 1, 1], slow: [0, .05, .1], err: [.8, .6, .45] } },
    { id: 'wrongfoot', trait: 'showman', name: 'Wrong-Foot', about: 'Sharp turns leave defenders on the floor.', fx: { cutChance: [.1, .16, .22] } },
    { id: 'showboat', trait: 'showman', name: 'Showboat', about: 'Beaten defenders stay beaten; pundits love it.', fx: { skillStun: [.2, .35, .5], skillRating: [.05, .08, .12] } },
    { id: 'showtime', trait: 'showman', name: 'Showtime', about: 'Your own crowd, your own stage.', when: 'home', live: { comboWindow: [.03, .05, .08], aimSteady: [.02, .04, .06] } },
    { id: 'upover', trait: 'showman', name: 'Up and Over', about: 'Flick it over everyone in front and run round them.', special: { name: 'Up and Over', short: 'Flick', kind: 'lift', cd: [9, 7, 6], range: [60, 70, 80], stun: [.7, .9, 1.1] } },
    { id: 'samba', trait: 'showman', name: 'Samba Feet', about: 'For a few seconds every turn leaves a man behind.', special: { name: 'Samba Feet', short: 'Samba', kind: 'samba', cd: [11, 10, 9], dur: [3, 3.5, 4] } },
    // Workhorse: physical and defending
    { id: 'bruiser', trait: 'grinder', name: 'Bruiser', about: 'More physical: win it back, and nobody knocks you off it.', fx: { strengthBoost: [.06, .1, .15], tackleWindow: [.05, .08, .12], tackleStun: [.2, .35, .5] } },
    { id: 'engine', trait: 'grinder', name: 'Engine', about: 'Ninety minutes at full speed.', fx: { staminaDrain: [-.12, -.2, -.3], staminaRegen: [.2, .35, .5] } },
    { id: 'ballhawk', trait: 'grinder', name: 'Ball Hawk', about: 'You read passes before they are played.', fx: { interceptReach: [3, 5, 7] } },
    { id: 'reach', trait: 'grinder', name: 'Long Legs', about: 'Tackles from further away than anyone expects.', fx: { tackleReach: [4, 7, 10] } },
    { id: 'neversay', trait: 'grinder', name: 'Never Say Die', about: 'Legs others lost at 70 minutes, you still have.', when: 'late75', live: { tapPower: [.03, .05, .08], strengthBoost: [.04, .07, .1] } },
    { id: 'block', trait: 'grinder', name: 'Shot Blocker', about: 'Throw yourself in front of their shots.', fx: { blockChance: [.15, .25, .35] } },
    { id: 'barge', trait: 'grinder', name: 'Shoulder Barge', about: 'Without the ball: shoulder the man on it off it.', special: { name: 'Shoulder Barge', short: 'Barge', kind: 'barge', offBall: true, cd: [8, 7, 6], range: [34, 40, 46], win: [.75, .85, .95] } },
    { id: 'bulldozer', trait: 'grinder', name: 'Bulldozer', about: 'Run straight through them.', special: { name: 'Bulldozer', short: 'Dozer', kind: 'bulldoze', cd: [12, 11, 10], dur: [1, 1.2, 1.4] } },
    // Ice Cold: finishing
    { id: 'power', trait: 'cold', name: 'Power Shot', about: 'A rocket the keeper barely sees.', special: { name: 'Power Shot', short: 'Power', kind: 'power', cd: [10, 8, 6], speed: [1.3, 1.4, 1.5], slow: [.3, .4, .5], err: [1, .9, .8] } },
    { id: 'clinical', trait: 'cold', name: 'Clinical', about: 'Calm, precise finishing.', fx: { aimSteady: [.05, .09, .13] } },
    { id: 'poacher', trait: 'cold', name: 'Poacher', about: 'Deadly inside the box.', fx: { boxAim: [.1, .16, .22], goalRating: [.1, .15, .2] } },
    { id: 'longshot', trait: 'cold', name: 'Long Ranger', about: 'Distance does not bother you.', fx: { longShot: [.3, .45, .6] } },
    { id: 'biggame', trait: 'cold', name: 'Big Game Player', about: 'Finals, giants and knockouts bring out your best.', when: 'big', live: { keeperSlow: [.04, .07, .1], aimSteady: [.03, .05, .07] }, fx: { bigGame: [.1, .2, .3] } },
    { id: 'late', trait: 'cold', name: 'Late Show', about: 'The last ten minutes belong to you.', when: 'late80', live: { aimSteady: [.04, .07, .1], keeperSlow: [.03, .05, .08] } },
    { id: 'roundgk', trait: 'cold', name: 'Round the Keeper', about: 'Send the keeper the wrong way and walk it in.', special: { name: 'Round the Keeper', short: 'Round', kind: 'round', cd: [10, 8, 7], range: [130, 150, 170], down: [.9, 1.1, 1.3] } },
    { id: 'zone', trait: 'cold', name: 'In the Zone', about: 'The game slows down for everyone but you.', special: { name: 'In the Zone', short: 'Zone', kind: 'zone', cd: [14, 12, 10], dur: [2, 2.5, 3], slow: [.6, .55, .5] } }
  ];
  const PLAYSTYLE = Object.fromEntries(PLAYSTYLES.map(p => [p.id, p]));
  const of = trait => PLAYSTYLES.filter(p => p.trait === trait);
  // Signatures: one per pair of Core and Side traits (in either order). Clashing pairs
  // pull against each other: ratings swing harder both ways and you learn faster.
  const PAIRS = {
    'rebel+team': { name: 'Robin Hood', about: 'Steal it, then share it.', when: 'losing', live: { passWindow: .08 } },
    'rebel+leader': { name: 'Mutiny', about: 'You lead, but only your way.', clash: true, when: 'rally', live: { aimSteady: .06, tackleWindow: .06 } },
    'rebel+showman': { name: 'Maverick', about: 'Losing just means more space for tricks.', when: 'losing', live: { comboWindow: .08 }, fx: { followerBoost: .2 } },
    'rebel+grinder': { name: 'Street Fighter', about: 'Nobody pushes you off the ball.', fx: { strengthBoost: .08 } },
    'rebel+cold': { name: 'Gunslinger', about: 'Shoot first, ask later.', fx: { keeperSlow: .05, aimSteady: .03 } },
    'team+leader': { name: 'Heartbeat', about: 'The team plays around you.', fx: { teamBoost: 1.5 } },
    'team+showman': { name: 'Magician', about: 'Tricks that end in a pass.', fx: { passWindow: .05, comboWindow: .05 } },
    'team+grinder': { name: 'Water Carrier', about: 'Win it, give it, run again.', fx: { staminaDrain: -.15, passWindow: .03 } },
    'team+cold': { name: 'Split Mind', about: 'Pass or shoot? Both, eventually.', clash: true, when: 'passing', live: { aimSteady: .08 } },
    'leader+showman': { name: 'Talisman', about: 'The face of the club.', fx: { ratingBoost: .2, followerBoost: .1 } },
    'leader+grinder': { name: 'Warrior', about: 'First into every tackle in the second half.', when: 'late60', live: { tackleWindow: .08, strengthBoost: .06 } },
    'leader+cold': { name: 'Captain Clutch', about: 'When it matters, you take responsibility.', when: 'clutch', live: { aimSteady: .1 } },
    'showman+grinder': { name: 'Chaos Engine', about: 'Flicks and sprints, all day long.', clash: true, fx: { comboWindow: .05, staminaDrain: -.1 } },
    'showman+cold': { name: 'Showstopper', about: 'The bigger the stage, the bigger the show.', when: 'big', live: { comboWindow: .06 }, fx: { bigGame: .3 } },
    'grinder+cold': { name: 'Silent Killer', about: 'Unseen for 75 minutes, then decisive.', when: 'late75', live: { aimSteady: .06, tapPower: .04 } }
  };
  const CLASH_FX = { volatile: .25, xpBoost: .15 };
  const pairKey = (a, b) => [a, b].sort((x, y) => IDS.indexOf(x) - IDS.indexOf(y)).join('+');

  // ---------- State ----------
  function fresh(pp = START_PP) {
    const zero = () => Object.fromEntries(IDS.map(id => [id, 0]));
    return { pp, paid: 0, pts: zero(), at: zero(), seq: 0, lv: {}, inst: zero(), urges: [] };
  }
  // Older saves and anything odd in a save: a valid persona with every field.
  function normalize(p, level = 1) {
    if (!p || typeof p !== 'object') return fresh(START_PP + Math.max(0, Math.round(level) - 1));
    const out = fresh(0), num = v => Number.isFinite(v) ? v : 0;
    out.pp = Math.max(0, Math.round(num(p.pp)));
    out.paid = Math.max(0, Math.round(num(p.paid)));
    out.seq = Math.max(0, Math.round(num(p.seq)));
    for (const id of IDS) {
      out.pts[id] = clamp(Math.round(num(p.pts?.[id])), 0, MAX_POINTS);
      out.at[id] = Math.max(0, Math.round(num(p.at?.[id])));
      out.inst[id] = clamp(num(p.inst?.[id]), 0, 100);
    }
    for (const ps of PLAYSTYLES) { const v = clamp(Math.round(num(p.lv?.[ps.id])), 0, 3); if (v) out.lv[ps.id] = v; }
    // Playstyles that no longer exist (the first list, before D37) give back the PP they cost.
    for (const [id, v] of Object.entries(p.lv || {})) {
      if (PLAYSTYLE[id]) continue;
      const n = clamp(Math.round(num(v)), 0, 3), back = n * (n + 1) / 2;
      out.pp += back; out.paid = Math.max(0, out.paid - back);
    }
    out.urges = Array.isArray(p.urges) ? p.urges.filter(id => TRAIT[id]).slice(0, URGES) : [];
    return out;
  }

  // ---------- Ranks ----------
  // Most points first; on a tie, the trait that reached its total first.
  function ranking(p) {
    return IDS.filter(id => p.pts[id] > 0).sort((a, b) => p.pts[b] - p.pts[a] || p.at[a] - p.at[b] || IDS.indexOf(a) - IDS.indexOf(b));
  }
  const rankOf = (p, trait) => ranking(p).indexOf(trait);
  const cap = (p, trait) => CAP[rankOf(p, trait)] || 0;
  const RANK_NAME = ['Core', 'Side'];
  function owned(p, id) { return p.lv[id] || 0; }
  // A playstyle works at its owned level, held down to what the trait's rank allows.
  // Levels above that rest dormant and wake again when the trait climbs back.
  const level = (p, id) => Math.min(owned(p, id), cap(p, PLAYSTYLE[id].trait));
  function raise(p, trait) {
    p.pts[trait]++;
    p.at[trait] = ++p.seq;
  }
  function investInfo(p, trait) {
    if (!TRAIT[trait]) return { ok: false, why: 'Unknown trait' };
    if (p.pts[trait] >= MAX_POINTS) return { ok: false, why: `${TRAIT[trait].name} is maxed` };
    if (p.pp < 1) return { ok: false, why: 'No persona points: level up to earn more' };
    return { ok: true, cost: 1 };
  }
  function invest(p, trait) {
    if (!investInfo(p, trait).ok) return false;
    p.pp--; p.paid++;
    raise(p, trait);
    return true;
  }
  function upgradeInfo(p, id) {
    const ps = PLAYSTYLE[id];
    if (!ps) return { ok: false, why: 'Unknown playstyle' };
    const t = TRAIT[ps.trait], have = owned(p, id), next = have + 1, cost = next, top = cap(p, ps.trait);
    if (have >= 3) return { ok: false, next: 3, why: 'Maxed' };
    if (top === 0) return { ok: false, next, cost, why: `Needs ${t.name} as Core or Side` };
    if (next > top) return { ok: false, next, cost, why: 'Side traits stop at Lv1' };
    if (p.pts[ps.trait] < NEED[next - 1]) return { ok: false, next, cost, why: `Needs ${NEED[next - 1]} ${t.name} points` };
    if (p.pp < cost) return { ok: false, next, cost, why: `Needs ${cost} PP` };
    return { ok: true, next, cost };
  }
  function upgrade(p, id) {
    const info = upgradeInfo(p, id);
    if (!info.ok) return false;
    p.pp -= info.cost; p.paid += info.cost;
    p.lv[id] = info.next;
    return true;
  }
  // A fresh start: every PP you spent comes back; points from embraced urges are lost.
  const resetCost = level => 1500 + level * 250;
  function reset(p) {
    const back = p.paid;
    const n = fresh(p.pp + back);
    n.inst = { ...p.inst }; n.urges = [...p.urges];
    Object.assign(p, n);
    return back;
  }

  // ---------- Persona: who the ranks say you are ----------
  function persona(p) {
    const [core, side] = ranking(p);
    if (!core) return { core: null, side: null, title: 'No persona yet', pair: null, signature: null, ready: false, clash: false };
    const title = side ? `The ${TRAIT[side].adj} ${TRAIT[core].noun}` : `The ${TRAIT[core].noun}`;
    const pair = side ? PAIRS[pairKey(core, side)] : null;
    const ready = !!pair && p.pts[core] >= SIGNATURE[0] && p.pts[side] >= SIGNATURE[1];
    return { core, side, title, pair, signature: pair && pair.name, ready, clash: !!pair?.clash };
  }
  const at = (v, lv) => Array.isArray(v) ? v[lv - 1] : v;
  function addInto(fx, more, lv = 1) { for (const k in more) fx[k] = (fx[k] || 0) + at(more[k], lv); }
  // Always-on effects, added to the rest of the game's effects.
  function effects(p) {
    const fx = {};
    if (!p) return fx;
    for (const ps of PLAYSTYLES) { const lv = level(p, ps.id); if (lv && ps.fx) addInto(fx, ps.fx, lv); }
    const who = persona(p);
    if (who.ready && who.pair.fx) addInto(fx, who.pair.fx);
    if (who.clash) addInto(fx, CLASH_FX);
    return fx;
  }
  // Match effects that switch on and off with the score and the clock.
  function live(p, s) {
    const fx = {}, on = [];
    if (!p) return { fx, on };
    for (const ps of PLAYSTYLES) {
      const lv = level(p, ps.id);
      if (!lv || !ps.live || !WHEN[ps.when].test(s)) continue;
      addInto(fx, ps.live, lv);
      on.push({ id: ps.id, name: ps.name, color: TRAIT[ps.trait].color, lv });
    }
    const who = persona(p);
    if (who.ready && who.pair.live && WHEN[who.pair.when].test(s)) {
      addInto(fx, who.pair.live);
      on.push({ id: 'sig', name: who.pair.name, color: TRAIT[who.core].color, lv: 0 });
    }
    return { fx, on };
  }
  const hasSpeech = p => !!p && level(p, 'speech') > 0;
  // Special moves you can use: they join your skill moves in matches.
  const specials = p => p ? PLAYSTYLES.filter(ps => ps.special && level(p, ps.id) > 0).map(ps => ps.id) : [];

  // ---------- Instinct: how you play pulls on who you are ----------
  // Returns how many new urges the gain made. A full meter waits while the urge list is full.
  function gain(p, trait, amount) {
    if (!p || !TRAIT[trait] || !(amount > 0)) return 0;
    p.inst[trait] += amount;
    const made = settle(p, trait);
    p.inst[trait] = Math.min(100, p.inst[trait]);
    return made;
  }
  // Full meters that were waiting become urges once there is room.
  function settle(p, only) {
    let made = 0;
    for (const id of only ? [only] : IDS) while (p.inst[id] >= 100 && p.urges.length < URGES) { p.urges.push(id); p.inst[id] -= 100; made++; }
    return made;
  }
  // What a match says about you: instinct for each trait. Tuned so a season of matches
  // brings a dozen or so urges, mostly for the traits you actually play like.
  function readMatch(plan, out, rating) {
    const win = out.for > out.against, big = isBig(plan);
    const amounts = {
      rebel: (!win && rating >= 7 ? 8 : 0) + (win && !plan.isHome && plan.them.rating > plan.us.rating ? 8 : 0) + (out.misses || 0),
      team: (out.passDone || 0) * .5 + (out.assists || 0) * 5,
      leader: (win ? 3 : 0) + (out.talk && out.talk !== 'calm' ? 3 : 0) + (plan.final ? 6 : 0),
      showman: (out.skills || 0) * 1.5 + (out.goals || 0) * (plan.isHome ? 3 : 1.5),
      grinder: (out.stops || 0) * 2,
      cold: (out.goals || 0) * (big ? 6 : 3) + (rating >= 8.5 ? 5 : 0)
    };
    for (const k of IDS) amounts[k] = Math.round(amounts[k] * 10) / 10;
    return amounts;
  }
  function afterMatch(p, plan, out, rating) {
    const amounts = readMatch(plan, out, rating), urges = [];
    for (const id of IDS) { const n = gain(p, id, amounts[id]); for (let i = 0; i < n; i++) urges.push(id); }
    return { amounts, urges };
  }
  const isBig = plan => !!plan && (plan.them.rating >= 78 || !!plan.final || (!!plan.cup && plan.round >= 2) || (!!plan.euro && !!plan.leg));

  // ---------- Effect wording ----------
  const pct = v => Math.round(Math.abs(v) * 100) + '%';
  const PHRASE = {
    aimSteady: v => `shots ${pct(v)} steadier`, strengthBoost: v => `${pct(v)} stronger on the ball`, keeperSlow: v => `keepers ${pct(v)} slower`,
    tapPower: v => `${pct(v)} quicker`, comboWindow: v => `skill moves ${pct(v)} surer`, controlTight: v => `close control +${pct(v)}`,
    passWindow: v => `passes ${pct(v)} truer`, tackleWindow: v => `tackles ${pct(v)} surer`, staminaDrain: v => `sprints ${pct(v)} less tiring`,
    wageBoost: v => `wages +${pct(v)}`, sponsorBoost: v => `sponsor money +${pct(v)}`, followerBoost: v => `followers +${pct(v)}`,
    teamBoost: v => `team strength +${v}`, formGuard: v => `form drops ${pct(v)} smaller`, formGain: v => `form gains +${pct(v)}`,
    repBoost: v => `reputation +${pct(v)}`, assistRating: v => `+${v} rating per assist`, skillRating: v => `+${v} rating per skill move`,
    goalRating: v => `+${v} rating per goal`, bigGame: v => `+${v} rating in big games`, ratingBoost: v => `+${v} match rating`,
    maxEnergy: v => `+${v} max energy`, energySave: v => `days ${pct(v)} less tiring`, xpBoost: v => `+${pct(v)} XP`, volatile: v => `ratings swing ${pct(v)} harder`,
    burstBoost: v => `bursts ${pct(v)} longer and quicker`, counterTackle: v => `tackles ${pct(v)} surer for 4s after losing the ball`,
    assistBoost: v => `team-mates finish your passes ${pct(v)} better`, passSpeed: v => `passes ${pct(v)} firmer, harder to cut out`,
    longPass: v => `long passes ${pct(v)} more accurate`, giveGo: v => `${pct(v)} faster for a second after each pass`,
    matePass: v => `team-mates pass ${pct(v)} better`, mateRating: v => `team-mates +${v} rating in matches`, mateTackle: v => `team-mates tackle ${pct(v)} better`,
    pressureAim: v => `shots ${pct(v)} steadier with a defender close`, skillCdCut: v => `skill moves recharge ${pct(v)} faster`,
    touchTight: v => `ball ${pct(v)} closer at a sprint`, cutChance: v => `sharp turns +${pct(v)} to wrong-foot`, skillStun: v => `beaten defenders down ${pct(v)} longer`,
    tackleStun: v => `tackled players down ${pct(v)} longer`, staminaRegen: v => `stamina back ${pct(v)} faster`, interceptReach: v => `+${v} reach to cut out passes`,
    tackleReach: v => `+${v} tackle reach`, blockChance: v => `${pct(v)} chance to block shots near you`, boxAim: v => `shots in the box ${pct(v)} steadier`,
    longShot: v => `distance costs ${pct(v)} less accuracy`,
    // Specialties (D42)
    fkSkill: v => `free kicks ${pct(v)} truer`, fkUnder: () => 'the Under free kick (low, under the jumping wall)', fkKnuckle: () => 'the Knuckle free kick (no spin, it dips and wobbles)'
  };
  const SPECIAL_WORDS = { power: 'a rising rocket', curve: 'bends in round the keeper', chip: 'lofted over a keeper off his line', knuckle: 'wobbles and dips' };
  // Skill-move specials: what each does at a level (match distances in metres, about 12.6 px each).
  const metres = px => Math.round(px / 12.6) + 'm', secs = v => `${v}s`;
  const MOVE_WORDS = {
    panna: (sp, lv) => `through the legs of a defender within ${metres(at(sp.range, lv))}, who is beaten for ${secs(at(sp.stun, lv))}`,
    knock: (sp, lv) => `knock it ${metres(at(sp.dist, lv))} ahead and sprint ${pct(at(sp.dash, lv) - 1)} faster after it; nobody else can touch it at first`,
    wall: (sp, lv) => `a one-two off a team-mate within ${metres(at(sp.range, lv))}; nobody can cut out either pass`,
    nolook: (sp, lv) => `a pass nobody can read or cut out; defenders near you fooled for ${secs(at(sp.stun, lv))}`,
    holdup: (sp, lv) => `shield it for ${secs(at(sp.dur, lv))}, untackleable, while team-mates push up; your next pass ${pct(at(sp.pass, lv))} truer`,
    foul: (sp, lv) => `for ${secs(at(sp.dur, lv))} a tackle on you is ${at(sp.chance, lv) >= 1 ? 'always a foul' : `a foul ${pct(at(sp.chance, lv))} of the time`}: free kick`,
    lift: (sp, lv) => `flick it over every defender within ${metres(at(sp.range, lv))} in front; they are beaten for ${secs(at(sp.stun, lv))}`,
    samba: (sp, lv) => `for ${secs(at(sp.dur, lv))} every sharp turn leaves a defender on the floor, and tackles on you are harder`,
    barge: (sp, lv) => `without the ball: knock the man on it off it from ${metres(at(sp.range, lv))}, about ${pct(at(sp.win, lv))} of the time`,
    bulldoze: (sp, lv) => `no defender can tackle you for ${secs(at(sp.dur, lv))}; you are 10% quicker and anyone you run into goes down`,
    round: (sp, lv) => `with the keeper within ${metres(at(sp.range, lv))}: send him the wrong way, down for ${secs(at(sp.down, lv))}`,
    zone: (sp, lv) => `everyone else slows to ${pct(at(sp.slow, lv))} for ${secs(at(sp.dur, lv))}, until the ball leaves your feet`
  };
  // "Bends in round the keeper, keeper 0.05s late, aim 20% truer, every 10s"
  function specialWords(sp, lv) {
    if (MOVE_WORDS[sp.kind]) return `${cap1(MOVE_WORDS[sp.kind](sp, lv))}, every ${at(sp.cd, lv)}s`;
    const bits = [SPECIAL_WORDS[sp.kind]], speed = at(sp.speed, lv), slow = at(sp.slow, lv), err = at(sp.err, lv);
    if (speed > 1) bits.push(`${pct(speed - 1)} faster`);
    if (slow) bits.push(`keeper ${(slow / 2).toFixed(2)}s late`);
    if (err !== 1) bits.push(err < 1 ? `aim ${pct(1 - err)} truer` : `aim ${pct(err - 1)} wilder`);
    return `${cap1(bits.join(', '))}, every ${at(sp.cd, lv)}s`;
  }
  const cap1 = str => str ? str[0].toUpperCase() + str.slice(1) : str;
  function words(fx, lv = 1) { return Object.keys(fx).map(k => (PHRASE[k] || (v => `${k} ${v}`))(at(fx[k], lv))); }
  // One line for a playstyle at a level: "When losing: shots 7% steadier, 7% stronger on the ball".
  // bare: leave out the "When losing:" lead-in (for a screen that shows it once).
  function describe(id, lv, bare) {
    const ps = PLAYSTYLE[id], bits = [];
    if (ps.special) return specialWords(ps.special, lv);
    if (ps.live) bits.push(bare ? cap1(words(ps.live, lv).join(', ')) : `${WHEN[ps.when].label}: ${words(ps.live, lv).join(', ')}`);
    if (ps.fx) bits.push(cap1(words(ps.fx, lv).join(', ')));
    return bits.join('. ');
  }
  function describePair(pair) {
    const bits = [];
    if (pair.live) bits.push(`${WHEN[pair.when].label}: ${words(pair.live).join(', ')}`);
    if (pair.fx) bits.push(cap1(words(pair.fx).join(', ')));
    return bits.join('. ');
  }
  const CLASH_TEXT = `Clash: your two sides pull against each other. ${cap1(words(CLASH_FX).join(', '))}.`;

  // ---------- Story: the people around you react to who you are ----------
  // trait: [id, instinct] feeds the matching trait when you pick that reply.
  const REACTIONS = {
    rebel: { from: 'manager', text: 'You ignored my instructions again today.', choices: [{ label: 'I won us the game', trait: ['rebel', 12], fx: { form: 1 }, answer: 'Results talk. For now.' }, { label: 'Sorry, boss', trait: ['team', 12], answer: 'Good. We do it together.' }] },
    team: { from: 'captain', text: 'The lads love playing with you. Want the free kicks next week?', choices: [{ label: 'You take them', trait: ['team', 12], answer: 'Proper teammate.' }, { label: 'Give them to me', trait: ['cold', 12], answer: 'Ha! Fine, they are yours.' }] },
    leader: { from: 'manager', text: 'The young players look up to you. Will you talk to them before the next match?', choices: [{ label: 'Of course', trait: ['leader', 12], fx: { form: 2 }, answer: 'That is why you wear the armband in my head.' }, { label: 'Not my job', trait: ['rebel', 12], answer: 'Think about it.' }] },
    showman: { from: 'fan', text: 'Your skills are all over Pitchgram! One trick for the camera?', choices: [{ label: 'Show them', trait: ['showman', 12], fx: { followers: 120 }, answer: 'The internet is losing it!' }, { label: 'Football first', trait: ['grinder', 12], answer: 'Respect.' }] },
    grinder: { from: 'physio', text: 'You ran further than anyone again. Ice bath, or are you going to argue?', choices: [{ label: 'Extra session instead', trait: ['grinder', 12], fx: { energy: -10, form: 1 }, answer: 'Unbelievable. Fine.' }, { label: 'Ice bath', trait: ['cold', 12], fx: { energy: 15 }, answer: 'Sensible.' }] },
    cold: { from: 'agent', text: 'A journalist wants to know how you stay so calm in front of goal.', choices: [{ label: 'I just finish', trait: ['cold', 12], fx: { rep: 1 }, answer: 'They will print that in bold.' }, { label: 'The team makes it easy', trait: ['team', 12], answer: 'Humble. The fans will like it.' }] }
  };

  return {
    TRAITS, TRAIT, IDS, PLAYSTYLES, PLAYSTYLE, PAIRS, WHEN, NEED, CAP, SIGNATURE, MAX_POINTS, URGES, START_PP, LET_GO_XP, CLASH_FX, CLASH_TEXT, REACTIONS, RANK_NAME, KIND,
    of, pairKey, fresh, normalize, ranking, rankOf, cap, owned, level, raise, investInfo, invest, upgradeInfo, upgrade, resetCost, reset,
    persona, effects, live, hasSpeech, specials, gain, settle, readMatch, afterMatch, isBig, words, describe, describePair
  };
})();
if (typeof module !== 'undefined') module.exports = StrikerPersona;
