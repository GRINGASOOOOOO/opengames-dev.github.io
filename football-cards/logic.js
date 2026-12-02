/* Football Cards rules: cards, packs, chemistry, team ratings, opponents, and
   a minute-by-minute match model. No DOM access; randomness is injected. */
const FootballLogic = (() => {
  const data = typeof FootballData !== 'undefined' ? FootballData : require('./players.js');
  const { eras, featured, nations, clubs } = data;
  const positions = ['GK', 'RB', 'CB', 'LB', 'DM', 'CM', 'AM', 'RW', 'LW', 'ST'];
  // Positions a player can cover with a small penalty.
  const nearby = {
    GK: [], RB: ['CB', 'LB'], LB: ['CB', 'RB'], CB: ['RB', 'LB', 'DM'], DM: ['CM', 'CB'],
    CM: ['DM', 'AM'], AM: ['CM', 'ST', 'LW', 'RW'], RW: ['LW', 'AM', 'ST'], LW: ['RW', 'AM', 'ST'], ST: ['AM', 'RW', 'LW']
  };
  const rarities = [
    { id: 'legend', name: 'Legend', min: 90, value: 400, gem: '★' },
    { id: 'epic', name: 'Epic', min: 86, value: 150, gem: '▲' },
    { id: 'rare', name: 'Rare', min: 82, value: 60, gem: '◆' },
    { id: 'common', name: 'Common', min: 0, value: 25, gem: '●' }
  ];
  const rank = { common: 0, rare: 1, epic: 2, legend: 3 };
  const rarityOf = ovr => rarities.find(rarity => ovr >= rarity.min);
  const rarityInfo = Object.fromEntries(rarities.map(rarity => [rarity.id, rarity]));
  const eraLabel = era => '’' + era;
  const regions = [...featured, 'WLD'];
  const regionOf = nation => featured.includes(nation) ? nation : 'WLD';
  const regionName = code => code === 'WLD' ? 'World' : code === 'ANY' ? 'Any nation' : nations[code][0];
  const person = card => card.nation + ':' + card.name;

  function hash(text) {
    let value = 2166136261;
    for (const char of text) { value ^= char.codePointAt(0); value = Math.imul(value, 16777619); }
    return value >>> 0;
  }
  function seeded(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) >>> 0;
      let t = seed;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const slug = text => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const pick = (list, rng) => list[Math.floor(rng() * list.length)];

  // Six card stats follow the position's shape around the overall rating.
  const statNames = { outfield: ['PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'PHY'], keeper: ['DIV', 'HAN', 'KIC', 'REF', 'SPD', 'POS'] };
  const shapes = {
    ST: [2, 5, -7, 1, -45, -2], RW: [6, -3, -3, 5, -48, -12], LW: [6, -3, -3, 5, -48, -12],
    AM: [-2, -1, 4, 5, -40, -14], CM: [-6, -8, 5, 0, -14, -4], DM: [-10, -18, -1, -7, 3, 2],
    CB: [-15, -42, -16, -24, 5, 3], RB: [3, -32, -7, -6, 0, -5], LB: [3, -32, -7, -6, 0, -5], GK: [1, -1, -12, 2, -35, 0]
  };
  function statsFor(name, era, pos, ovr) {
    const random = seeded(hash(name + era));
    return shapes[pos].map(offset => Math.max(25, Math.min(99, Math.round(ovr + offset + random() * 7 - 3.5))));
  }

  // A version without a year sits in the middle of its era ('60s → 1965).
  const eraYear = era => (era < '50' ? 2000 : 1900) + Number(era.slice(0, 2)) + 5;
  const cards = [], byId = {};
  for (const line of data.cards.trim().split('\n')) {
    const [, nation, era, list] = line.match(/^([A-Z]{3}) (\d\ds): (.*)$/);
    for (const entry of list.split(';')) {
      const [name, pos, club, rating, year] = entry.trim().split(',');
      const ovr = Number(rating);
      // A second version in the same era gets the club in its id; the first keeps the plain id.
      let id = `${nation.toLowerCase()}-${era}-${slug(name)}`;
      if (byId[id]) id += '-' + slug(club);
      const card = {
        id, name, pos, club, ovr, nation, era, year: year ? Number(year) : eraYear(era),
        region: regionOf(nation), rarity: rarityOf(ovr).id, stats: statsFor(name + (id.endsWith(slug(club)) && year ? club : ''), era, pos, ovr)
      };
      cards.push(card);
      byId[card.id] = card;
    }
  }
  const kitOf = card => clubs[card.club] || nations[card.nation][2];

  // Album sets: one per featured nation and era, plus World per era.
  const setKey = (region, era) => region + '-' + era;
  const setKeys = regions.flatMap(region => eras.map(era => setKey(region, era)));
  const setCards = (region, era) => cards.filter(card => card.region === region && card.era === era);
  const setBonus = 400;

  function pool(filter = {}) {
    const era = filter.era && filter.era !== 'ANY' ? filter.era : null;
    const nation = filter.nation && filter.nation !== 'ANY' ? filter.nation : null;
    return cards.filter(card => (!era || card.era === era) && (!nation || card.region === nation || card.nation === nation));
  }

  // Packs are bought with coins earned in matches. Odds are relative weights;
  // rarities missing from a filtered pool are skipped and the rest rescaled.
  const packs = {
    standard: { name: 'Standard', cost: 300, size: 5, odds: { common: 50, rare: 35, epic: 13, legend: 2 } },
    premium: { name: 'Premium', cost: 800, size: 5, odds: { common: 12, rare: 46, epic: 34, legend: 8 }, guarantee: 'epic' },
    legend: { name: 'Legend', cost: 2000, size: 3, odds: { common: 0, rare: 40, epic: 45, legend: 15 }, guarantee: 'legend' }
  };
  function canOpen(tier, filter) {
    const available = pool(filter), pack = packs[tier];
    if (!pack || !available.length) return false;
    return !pack.guarantee || available.some(card => rank[card.rarity] >= rank[pack.guarantee]);
  }
  function weighted(entries, rng) {
    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = rng() * total;
    for (const [item, weight] of entries) { roll -= weight; if (roll < 0) return item; }
    return entries[entries.length - 1][0];
  }
  // Returns cards sorted from lowest to highest rating, so the best is revealed last.
  function openPack(tier, filter, rng = Math.random) {
    if (!canOpen(tier, filter)) return [];
    const pack = packs[tier], groups = {}, drawn = [];
    for (const card of pool(filter)) (groups[card.rarity] ||= []).push(card);
    for (let i = 0; i < pack.size; i++) {
      const floor = i === 0 && pack.guarantee ? rank[pack.guarantee] : 0;
      const eligible = Object.keys(groups).filter(rarity => rank[rarity] >= floor);
      // Avoid repeats while any eligible rarity still has unseen cards.
      const unseen = eligible.filter(rarity => groups[rarity].some(card => !drawn.includes(card)));
      let options = (unseen.length ? unseen : eligible).map(rarity => [rarity, pack.odds[rarity]]);
      if (!options.some(([, weight]) => weight > 0)) options = options.map(([rarity]) => [rarity, 1]);
      const group = groups[weighted(options, rng)];
      const fresh = group.filter(card => !drawn.includes(card));
      const from = fresh.length ? fresh : group;
      drawn.push(from[Math.floor(rng() * from.length)]);
    }
    return drawn.sort((a, b) => a.ovr - b.ovr || rank[a.rarity] - rank[b.rarity]);
  }

  // Formation slots: [position, x across (0 left, 1 right), y up the pitch (0 own goal)].
  const formations = {
    '4-3-3': [['GK', .5, .04], ['LB', .12, .26], ['CB', .37, .22], ['CB', .63, .22], ['RB', .88, .26], ['CM', .25, .5], ['DM', .5, .44], ['CM', .75, .5], ['LW', .16, .76], ['ST', .5, .84], ['RW', .84, .76]],
    '4-4-2': [['GK', .5, .04], ['LB', .12, .26], ['CB', .37, .22], ['CB', .63, .22], ['RB', .88, .26], ['LW', .12, .56], ['CM', .37, .5], ['CM', .63, .5], ['RW', .88, .56], ['ST', .35, .82], ['ST', .65, .82]],
    '4-2-3-1': [['GK', .5, .04], ['LB', .12, .26], ['CB', .37, .22], ['CB', .63, .22], ['RB', .88, .26], ['DM', .35, .44], ['DM', .65, .44], ['LW', .15, .66], ['AM', .5, .64], ['RW', .85, .66], ['ST', .5, .86]],
    '3-5-2': [['GK', .5, .04], ['CB', .25, .22], ['CB', .5, .22], ['CB', .75, .22], ['LW', .08, .56], ['CM', .3, .58], ['DM', .5, .4], ['CM', .7, .58], ['RW', .92, .56], ['ST', .36, .84], ['ST', .64, .84]]
  };
  function fit(cardPos, slotPos) {
    return cardPos === slotPos ? 'exact' : nearby[slotPos].includes(cardPos) ? 'near' : 'off';
  }
  const fitScale = { exact: 1, near: .94, off: .82 };
  function fitMultiplier(cardPos, slotPos) {
    if ((cardPos === 'GK') !== (slotPos === 'GK')) return .55;
    return fitScale[fit(cardPos, slotPos)];
  }

  // Chemistry per player (0–3): links with teammates from the same nation
  // (2+ / 5+), era (2+ / 5+), and club (1+ / 3+). Off-position players get none;
  // a nearby position caps it at 2.
  function chemistry(lineup, formation) {
    const slots = formations[formation];
    const per = lineup.map((card, i) => {
      if (!card) return 0;
      const level = fit(card.pos, slots[i][0]);
      if (level === 'off') return 0;
      let nation = 0, era = 0, club = 0;
      lineup.forEach((other, j) => {
        if (!other || j === i) return;
        if (other.nation === card.nation) nation++;
        if (other.era === card.era) era++;
        if (other.club === card.club) club++;
      });
      const points = (nation >= 2) + (nation >= 5) + (era >= 2) + (era >= 5) + (club >= 1) + (club >= 3);
      return Math.min(level === 'near' ? 2 : 3, points);
    });
    return { per, total: per.reduce((sum, value) => sum + value, 0) };
  }
  const lineWeights = {
    GK: { gk: 1 }, RB: { def: 1, mid: .2 }, LB: { def: 1, mid: .2 }, CB: { def: 1 }, DM: { def: .6, mid: .7 },
    CM: { mid: 1, def: .2, att: .2 }, AM: { mid: .6, att: .7 }, RW: { att: .9, mid: .3 }, LW: { att: .9, mid: .3 }, ST: { att: 1 }
  };
  // OVR is the plain average shown on screen; match strength uses effective
  // ratings that include position fit and chemistry (+0.8 per point).
  function rate(lineup, formation) {
    const slots = formations[formation], chem = chemistry(lineup, formation);
    const eff = lineup.map((card, i) => card ? card.ovr * fitMultiplier(card.pos, slots[i][0]) + chem.per[i] * .8 : 35);
    const sums = { gk: [0, 0], def: [0, 0], mid: [0, 0], att: [0, 0] };
    slots.forEach(([pos], i) => {
      for (const [line, weight] of Object.entries(lineWeights[pos])) { sums[line][0] += eff[i] * weight; sums[line][1] += weight; }
    });
    const line = key => sums[key][1] ? sums[key][0] / sums[key][1] : 40;
    const filled = lineup.filter(Boolean);
    return {
      ovr: filled.length ? Math.round(filled.reduce((sum, card) => sum + card.ovr, 0) / filled.length) : 0,
      chem: chem.total, per: chem.per, eff, complete: filled.length === 11,
      gk: line('gk'), def: line('def'), mid: line('mid'), att: line('att'),
      value: eff.reduce((sum, value) => sum + value, 0)
    };
  }

  // Greedy placement (natural positions first), then single-card and slot-swap
  // improvements. With a target rating, picks players close to it instead.
  function bestXI(candidates, formation, options = {}) {
    const slots = formations[formation], { target, rng, bias } = options;
    const lineup = Array(11).fill(null), people = new Set(), pairs = [];
    const fitBonus = { exact: 200, near: 100, off: 0 };
    candidates.forEach(card => slots.forEach(([pos], i) => {
      const shape = fitMultiplier(card.pos, pos);
      const base = target == null ? card.ovr * shape : -Math.abs(card.ovr - target) * 2 - (1 - shape) * 60;
      pairs.push([base - (bias ? bias(card) : 0) + (rng ? rng() * 2.5 : 0) + fitBonus[fit(card.pos, pos)], card, i]);
    }));
    pairs.sort((a, b) => b[0] - a[0]);
    for (const [, card, i] of pairs) {
      if (lineup[i] || people.has(person(card))) continue;
      lineup[i] = card;
      people.add(person(card));
    }
    if (target == null) improve(lineup, candidates, formation, bias);
    return lineup;
  }
  function improve(lineup, candidates, formation, bias, passes = 3) {
    const slots = formations[formation];
    const score = () => rate(lineup, formation).value - (bias ? lineup.reduce((sum, card) => sum + (card ? bias(card) : 0), 0) : 0);
    let current = score();
    for (let pass = 0; pass < passes; pass++) {
      let changed = false;
      for (let i = 0; i < 11; i++) {
        for (const card of candidates) {
          if (lineup.includes(card) || fit(card.pos, slots[i][0]) === 'off') continue;
          if (lineup.some((other, j) => j !== i && other && person(other) === person(card))) continue;
          const previous = lineup[i];
          lineup[i] = card;
          const value = score();
          if (value > current + 1e-9) { current = value; changed = true; } else lineup[i] = previous;
        }
        for (let j = i + 1; j < 11; j++) {
          [lineup[i], lineup[j]] = [lineup[j], lineup[i]];
          const value = score();
          if (value > current + 1e-9) { current = value; changed = true; } else [lineup[i], lineup[j]] = [lineup[j], lineup[i]];
        }
      }
      if (!changed) break;
    }
    return lineup;
  }

  // Opponents: a nation or era select picked near a target rating, or a
  // classic nation-and-era XI (gaps filled from neighbouring eras).
  function opponent(kind, key, target, rng = Math.random) {
    const formation = pick(Object.keys(formations), rng);
    let lineup, name;
    if (kind === 'classic') {
      const [nation, era] = key, index = eras.indexOf(era);
      const candidates = pool({ nation }).filter(card => Math.abs(eras.indexOf(card.era) - index) <= 2).concat(pool({ era }).filter(card => card.region !== nation));
      const bias = card => card.region !== nation ? 30 : Math.abs(eras.indexOf(card.era) - index) * 9;
      lineup = bestXI(candidates, formation, { bias });
      name = `${nations[nation][0]} ${eraLabel(era)}`;
    } else if (kind === 'nation') {
      lineup = bestXI(pool({ nation: key }), formation, { target, rng });
      name = `${regionName(key)} Select`;
    } else {
      lineup = bestXI(pool({ era: key }), formation, { target, rng });
      name = `${eraLabel(key)} All-Stars`;
    }
    return { kind, key, name, formation, lineup, ovr: rate(lineup, formation).ovr };
  }
  const difficultyShift = { easy: -4, normal: 0, hard: 3 };
  const difficultyBoost = { easy: -3, normal: 0, hard: 2 };
  function offers(teamOvr, difficulty, rng = Math.random) {
    const shift = difficultyShift[difficulty] ?? 0;
    const list = [-3, 0, 3].map(delta => {
      const target = Math.max(72, Math.min(92, teamOvr + delta + shift));
      const kind = rng() < .5 ? 'nation' : 'era';
      return opponent(kind, kind === 'nation' ? pick(regions, rng) : pick(eras, rng), target, rng);
    });
    list.sort((a, b) => a.ovr - b.ovr);
    list.push(opponent('classic', [pick(featured, rng), pick(eras, rng)], null, rng));
    return list;
  }
  function matchReward(opponentOvr, outcome, difficulty, goals = 0) {
    const scale = { easy: .8, normal: 1, hard: 1.3 }[difficulty] || 1;
    const base = Math.max(100, 120 + 20 * (opponentOvr - 72));
    const share = { win: 1, draw: .45, loss: .2 }[outcome];
    return Math.round(base * share * scale / 5) * 5 + goals * 10;
  }

  // Match model. Each minute may hold one attack. Midfield strength decides
  // who attacks; attack against defence decides whether a shot gets away;
  // the shooter's finishing against the keeper decides the goal.
  function side(team) {
    const rating = rate(team.lineup, team.formation), boost = team.boost || 0;
    return { ...team, rating, gk: rating.gk + boost, def: rating.def + boost, mid: rating.mid + boost, att: rating.att + boost };
  }
  function createMatch(home, away) {
    return { home: side(home), away: side(away), minute: 0, score: [0, 0], mentality: 0, ai: 0, events: [], finished: false };
  }
  const shootWeight = { GK: 0, CB: .4, RB: .35, LB: .35, DM: .5, CM: 1.2, AM: 2.6, RW: 2.6, LW: 2.6, ST: 5 };
  const passWeight = { GK: .2, CB: .8, RB: 1.2, LB: 1.2, DM: 2, CM: 3, AM: 3, RW: 2.5, LW: 2.5, ST: 1 };
  const defendWeight = { GK: 0, CB: 3, RB: 1.6, LB: 1.6, DM: 2.4, CM: 1, AM: .3, RW: .3, LW: .3, ST: .2 };
  const shooting = card => card.pos === 'GK' ? 20 : card.stats[1];
  const defending = card => card.pos === 'GK' ? 30 : card.stats[4];
  function choose(team, weights, rng, exclude = [], quality = () => 1) {
    const slots = formations[team.formation];
    const entries = team.lineup.map((card, i) => [i, card && !exclude.includes(i) ? weights[slots[i][0]] * quality(card) : 0]);
    return weighted(entries.filter(([, weight]) => weight > 0), rng);
  }
  const lines = {
    goal: ['GOAL! {s} finishes it.', 'GOAL! {s} slots it home.', 'GOAL! A thunderbolt from {s}.', 'GOAL! {s} makes no mistake.'],
    save: ['{k} saves from {s}.', 'Great stop by {k} to deny {s}.', '{s} forces a save from {k}.'],
    miss: ['{s} drags it wide.', '{s} fires over.', '{s} cannot find the target.'],
    post: ['{s} hits the post!', 'Off the bar from {s}!'],
    tackle: ['{d} wins it back from {s}.', '{d} reads it and intercepts.', 'Strong tackle by {d}.']
  };
  function attack(match, sideName, rng) {
    const attackers = match[sideName], defenders = match[sideName === 'home' ? 'away' : 'home'];
    const defenceMood = sideName === 'home' ? match.ai : match.mentality;
    const edge = attackers.att - defenders.def + 3 * defenceMood;
    const shooter = choose(attackers, shootWeight, rng, [], card => (shooting(card) / 75) ** 4);
    const chain = [choose(attackers, passWeight, rng, [shooter])];
    if (rng() < .5) chain.push(choose(attackers, passWeight, rng, [shooter, chain[0]]));
    chain.push(shooter);
    const event = { minute: match.minute, side: sideName, chain, player: shooter, other: null, type: 'miss' };
    const keeperSlot = formations[defenders.formation].findIndex(([pos]) => pos === 'GK');
    if (rng() < Math.max(.12, Math.min(.62, .36 - .016 * edge))) {
      event.type = 'tackle';
      event.other = choose(defenders, defendWeight, rng, [], card => (defending(card) / 70) ** 2);
    } else {
      const finish = shooting(attackers.lineup[shooter]);
      if (rng() < Math.max(.28, Math.min(.72, .47 + .012 * (finish - 78)))) {
        const chance = Math.max(.1, Math.min(.7, .37 + .014 * (finish - defenders.gk) + .006 * edge));
        event.type = rng() < chance ? 'goal' : 'save';
        if (event.type === 'save') event.other = keeperSlot;
      } else event.type = rng() < .14 ? 'post' : 'miss';
    }
    if (event.type === 'goal' && chain.length > 1) event.assist = chain[chain.length - 2];
    const name = (team, slot) => team.lineup[slot]?.name || 'A player';
    event.text = pick(lines[event.type], rng)
      .replace('{s}', name(attackers, shooter))
      .replace('{k}', name(defenders, keeperSlot))
      .replace('{d}', event.other == null ? '' : name(defenders, event.other));
    if (event.assist != null) event.text += ` Assist: ${name(attackers, event.assist)}.`;
    return event;
  }
  function playMinute(match, rng = Math.random) {
    if (match.finished) return null;
    match.minute++;
    const m = match.mentality, lead = match.score[0] - match.score[1];
    // The computer side chases a game late on and protects a late lead.
    match.ai = match.minute > 65 && lead > 0 ? 1 : match.minute > 75 && lead < 0 ? -1 : 0;
    const ai = match.ai;
    const chance = .235 * (1 + .14 * Math.max(m, 0) + .14 * Math.max(ai, 0) - .12 * Math.max(-m, 0) - .12 * Math.max(-ai, 0));
    let event = null;
    if (rng() < chance) {
      const home = match.home.mid ** 4 * (1 + .25 * m), away = match.away.mid ** 4 * (1 + .25 * ai);
      event = attack(match, rng() < home / (home + away) ? 'home' : 'away', rng);
      match.events.push(event);
      if (event.type === 'goal') match.score[event.side === 'home' ? 0 : 1]++;
    }
    if (match.minute >= 90) match.finished = true;
    return event;
  }
  function simulate(match, rng = Math.random) {
    while (!match.finished) playMinute(match, rng);
    return match;
  }

  // A new club starts with eleven common players in a 4-3-3.
  function starterXI(rng = Math.random) {
    const formation = '4-3-3', lineup = [];
    for (const [pos] of formations[formation]) {
      const options = cards.filter(card => card.rarity === 'common' && card.pos === pos && !lineup.some(other => person(other) === person(card)));
      lineup.push(pick(options, rng));
    }
    return { formation, lineup };
  }

  // Crafting. Essence comes from duplicates, dissolved cards, and matches, and
  // crafts any missing card. Values follow the card's original rarity.
  const essence = {
    common: { duplicate: 10, dissolve: 15, craft: 60 },
    rare: { duplicate: 25, dissolve: 40, craft: 160 },
    epic: { duplicate: 60, dissolve: 100, craft: 400 },
    legend: { duplicate: 150, dissolve: 300, craft: 1200 }
  };
  const matchEssence = { win: 15, draw: 8, loss: 3 };

  // Career evolution. Every version of a player is a step in one career,
  // ordered by year. A card evolves into the next later version with a higher
  // rating (Santos Neymar into Barcelona Neymar) once it has earned enough XP
  // in your XI, for essence. Later, lower-rated versions come only from packs.
  const careers = {};
  for (const card of cards) (careers[person(card)] ||= []).push(card);
  Object.values(careers).forEach(list => list.sort((a, b) => a.year - b.year || a.ovr - b.ovr));
  const careerOf = card => careers[person(card)];
  function evolutionOf(card) {
    if (card.special) return null;
    const list = careerOf(card), from = list.indexOf(byId[card.id]);
    const target = list.slice(from + 1).find(next => next.ovr > card.ovr);
    if (!target) return null;
    return { target, xpNeeded: 4 + Math.ceil((target.ovr - card.ovr) / 2), cost: Math.max(20, Math.round(essence[target.rarity].craft * .025) * 10) };
  }
  // XP for each home slot: 1 for playing, 1 for a win, 2 per goal, 1 per assist.
  function matchXP(match) {
    const won = match.score[0] > match.score[1];
    const xp = match.home.lineup.map(card => card ? 1 + (won ? 1 : 0) : 0);
    for (const event of match.events) {
      if (event.side !== 'home' || event.type !== 'goal') continue;
      xp[event.player] += 2;
      if (event.assist != null) xp[event.assist] += 1;
    }
    return xp;
  }

  // ---- Penalty shootouts ----
  // Aim and dive are -1 (left), 0 (centre), or 1 (right) from the kicker's view.
  // A keeper who guesses the side saves a little over half; one who stays put saves
  // most centre kicks. Off-target kicks get rarer with better finishing.
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  function penaltyKick(shooter, keeper, aim, dive, rng = Math.random) {
    const finish = shooter && shooter.pos !== 'GK' ? shooter.stats[1] : 50;
    const reach = keeper && keeper.pos === 'GK' ? keeper.ovr : 45;
    if (rng() < (aim === 0 ? .03 : clamp(.09 - (finish - 75) * .003, .02, .16))) return 'miss';
    if (aim === dive) return rng() < (aim === 0 ? .82 : clamp(.58 + (reach - finish) * .012, .35, .8)) ? 'save' : 'goal';
    return rng() < .03 ? 'save' : 'goal';
  }
  const guess = rng => weighted([[-1, 4], [0, 2], [1, 4]], rng);
  // Five kicks each (home first), then sudden death. Best finishers go first.
  function createShootout(home, away) {
    const order = team => team.lineup.map((card, slot) => [slot, card]).filter(([, card]) => card && card.pos !== 'GK')
      .sort((a, b) => b[1].stats[1] - a[1].stats[1]).map(([slot]) => slot);
    const keeper = team => formations[team.formation].findIndex(([pos]) => pos === 'GK');
    return { teams: { home, away }, order: { home: order(home), away: order(away) }, keeper: { home: keeper(home), away: keeper(away) }, kicks: [], score: [0, 0], taken: [0, 0], done: false, winner: null };
  }
  function nextKick(shootout) {
    const side = shootout.taken[0] <= shootout.taken[1] ? 'home' : 'away', other = side === 'home' ? 'away' : 'home', index = side === 'home' ? 0 : 1;
    const order = shootout.order[side], slot = order[shootout.taken[index] % order.length];
    return { side, slot, shooter: shootout.teams[side].lineup[slot], keeper: shootout.teams[other].lineup[shootout.keeper[other]] };
  }
  function takeKick(shootout, aim, dive, rng = Math.random) {
    if (shootout.done) return null;
    const { side, slot, shooter, keeper } = nextKick(shootout), index = side === 'home' ? 0 : 1;
    const result = penaltyKick(shooter, keeper, aim, dive, rng);
    const kick = { side, slot, aim, dive, result };
    shootout.kicks.push(kick);
    shootout.taken[index]++;
    if (result === 'goal') shootout.score[index]++;
    const [h, a] = shootout.score, [th, ta] = shootout.taken;
    const decided = Math.max(th, ta) <= 5 ? h + (5 - th) < a || a + (5 - ta) < h : th === ta && h !== a;
    if (decided) { shootout.done = true; shootout.winner = h > a ? 'home' : 'away'; }
    return kick;
  }
  function autoShootout(home, away, rng = Math.random) {
    const shootout = createShootout(home, away);
    while (!shootout.done) takeKick(shootout, guess(rng), guess(rng), rng);
    return shootout;
  }

  // ---- Cups: eight sides, two groups of four, then semi-finals and a final ----
  // Every cup has an entry fee in coins and pays by how far the club gets.
  const cups = {
    challenge: { name: 'Challenge Cup', entry: 200, prizes: { champion: 1000, final: 400, semi: 200, group: 0 }, pack: 'premium', blurb: 'Select and All-Star sides close to your level.' },
    era: { name: 'Era Cup', entry: 300, prizes: { champion: 1200, final: 500, semi: 250, group: 0 }, pack: 'premium', blurb: 'Seven classic nations from one era.' },
    nations: { name: 'Nations Trophy', entry: 400, prizes: { champion: 1500, final: 600, semi: 300, group: 0 }, pack: 'premium', blurb: 'Classic national sides from every era, near your level.' },
    legends: { name: 'Legends Cup', entry: 800, minOvr: 85, prizes: { champion: 3000, final: 1200, semi: 600, group: 0 }, pack: 'legend', blurb: 'The seven greatest classic sides. Needs an XI of OVR 85.' }
  };
  const cupIds = Object.keys(cups);
  const shuffle = (list, rng) => { const copy = [...list]; for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; } return copy; };
  // A quick strength estimate for a classic side: its best eleven ratings.
  function classicStrength(nation, era) {
    const top = setCards(nation, era).map(card => card.ovr).sort((a, b) => b - a).slice(0, 11);
    return top.reduce((sum, value) => sum + value, 0) / Math.max(1, top.length);
  }
  const cupTeam = team => ({ name: team.name, kind: team.kind, key: team.key, formation: team.formation, ids: team.lineup.map(card => card ? card.id : null), ovr: team.ovr });
  function drawCup(id, myOvr, options = {}, rng = Math.random) {
    const difficulty = options.difficulty || 'normal', target = clamp(myOvr + (difficultyShift[difficulty] ?? 0), 72, 92);
    let rivals;
    if (id === 'challenge') {
      // Seven different Select and All-Star sides, from a little weaker to a little stronger.
      const keys = shuffle([...regions.map(key => ['nation', key]), ...eras.map(key => ['era', key])], rng).slice(0, 7);
      rivals = [-4, -3, -2, -1, 0, 1, 2].map((delta, i) => opponent(keys[i][0], keys[i][1], clamp(target + delta, 72, 92), rng));
    } else if (id === 'era') {
      rivals = shuffle(featured, rng).slice(0, 7).map(nation => opponent('classic', [nation, options.era], null, rng));
    } else if (id === 'nations') {
      rivals = shuffle(featured, rng).slice(0, 7).map(nation => {
        const nearest = [...eras].sort((a, b) => Math.abs(classicStrength(nation, a) - target) - Math.abs(classicStrength(nation, b) - target));
        return opponent('classic', [nation, nearest[rng() < .7 ? 0 : 1]], null, rng);
      });
    } else {
      const best = featured.map(nation => [nation, [...eras].sort((a, b) => classicStrength(nation, b) - classicStrength(nation, a))[0]]);
      best.sort((a, b) => classicStrength(...b) - classicStrength(...a));
      rivals = best.slice(0, 7).map(key => opponent('classic', key, null, rng));
    }
    const teams = [{ name: 'You', me: true }, ...shuffle(rivals, rng).map(cupTeam)];
    return { id, era: id === 'era' ? options.era : null, difficulty, teams, round: 0, results: [] };
  }
  const cupStages = ['Group 1', 'Group 2', 'Group 3', 'Semi-final', 'Final'];
  const groupRounds = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
  const winnerOf = result => result.score[0] > result.score[1] || (result.score[0] === result.score[1] && result.pens?.[0] > result.pens?.[1]) ? result.a : result.b;
  const resultOf = (cup, round, a, b) => cup.results.find(result => result.round === round && result.a === a && result.b === b);
  // Group table: points, goal difference, goals scored, then the draw order.
  function standings(cup, group) {
    const rows = [0, 1, 2, 3].map(i => ({ team: group * 4 + i, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }));
    const row = team => rows.find(entry => entry.team === team);
    for (const result of cup.results) {
      if (result.round > 2 || !row(result.a)) continue;
      const [x, y] = result.score, home = row(result.a), away = row(result.b);
      home.p++; away.p++; home.gf += x; home.ga += y; away.gf += y; away.ga += x;
      if (x > y) { home.w++; away.l++; home.pts += 3; } else if (x < y) { away.w++; home.l++; away.pts += 3; } else { home.d++; away.d++; home.pts++; away.pts++; }
    }
    return rows.sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || a.team - b.team);
  }
  function cupFixtures(cup, round = cup.round) {
    if (round < 3) return [0, 4].flatMap(offset => groupRounds[round].map(([a, b]) => [a + offset, b + offset]));
    if (round === 3) {
      const one = standings(cup, 0), two = standings(cup, 1);
      return [[one[0].team, two[1].team], [two[0].team, one[1].team]];
    }
    if (round === 4) {
      const semis = cupFixtures(cup, 3).map(([a, b]) => resultOf(cup, 3, a, b));
      return semis.every(Boolean) ? [[winnerOf(semis[0]), winnerOf(semis[1])]] : [];
    }
    return [];
  }
  // The club's next fixture in the current round, if it is still in the cup.
  function cupNext(cup) {
    if (cup.round > 4) return null;
    const fixture = cupFixtures(cup).find(pair => pair.includes(0));
    if (!fixture || resultOf(cup, cup.round, ...fixture)) return null;
    return { round: cup.round, a: fixture[0], b: fixture[1], rival: fixture[0] === 0 ? fixture[1] : fixture[0], knockout: cup.round >= 3 };
  }
  function cupSide(cup, index) {
    const team = cup.teams[index];
    return { name: team.name, kind: team.kind, key: team.key, formation: team.formation, lineup: team.ids.map(id => id ? byId[id] : null), ovr: team.ovr };
  }
  // Records the club's result (its goals first, as seen by the club).
  function cupRecord(cup, mine, theirs, pens = null) {
    const next = cupNext(cup);
    if (!next) return null;
    const home = next.a === 0;
    const result = { round: next.round, a: next.a, b: next.b, score: home ? [mine, theirs] : [theirs, mine], pens: pens ? (home ? pens : [pens[1], pens[0]]) : null };
    cup.results.push(result);
    return result;
  }
  function cupSimulate(cup, round, a, b, rng) {
    const home = cupSide(cup, a), away = cupSide(cup, b), match = simulate(createMatch(home, away), rng);
    const result = { round, a, b, score: [...match.score], pens: null };
    if (round >= 3 && match.score[0] === match.score[1]) result.pens = [...autoShootout(home, away, rng).score];
    cup.results.push(result);
  }
  // Plays the rest of the round, then moves on. A club that is knocked out
  // sees the remaining rounds played at once, so every cup has a champion.
  function cupAdvance(cup, rng = Math.random) {
    while (cup.round <= 4) {
      for (const [a, b] of cupFixtures(cup)) if (a !== 0 && b !== 0 && !resultOf(cup, cup.round, a, b)) cupSimulate(cup, cup.round, a, b, rng);
      if (cupFixtures(cup).some(([a, b]) => !resultOf(cup, cup.round, a, b))) return cup;
      cup.round++;
      if (cupNext(cup)) return cup;
    }
    return cup;
  }
  function cupChampion(cup) {
    const final = cup.round > 4 && cupFixtures(cup, 4)[0];
    return final ? winnerOf(resultOf(cup, 4, ...final)) : null;
  }
  // How far the club got: champion, final, semi, or group.
  function cupPlacing(cup) {
    if (cup.round <= 4 && cupNext(cup)) return null;
    if (cupChampion(cup) === 0) return 'champion';
    if (cup.results.some(result => result.round === 4 && (result.a === 0 || result.b === 0))) return 'final';
    if (cup.results.some(result => result.round === 3 && (result.a === 0 || result.b === 0))) return 'semi';
    return 'group';
  }

  // ---- Special events ----
  // Each event has boosted special versions of real cards in its own finish,
  // three objectives that count during normal play, and a challenge match.
  // An objective pays one event card; beating the challenge pays the headline
  // card (the best one) and coins. Nothing is timed: all events stay open.
  const won = s => s.type === 'match' && s.win;
  const events = [
    { id: 'boot', name: 'Golden Boot', boost: 3, blurb: 'The deadliest finishers, sharper than ever.',
      select: free => bestOf(card => free(card) && card.pos === 'ST' && card.ovr >= 88).slice(0, 8),
      objectives: [{ text: 'Score 12 goals', goal: 12, count: s => s.type === 'match' ? s.gf : 0 },
        { text: 'Win by three goals or more', goal: 1, count: s => won(s) && s.gf - s.ga >= 3 ? 1 : 0 },
        { text: 'One player scores a hat-trick', goal: 1, count: s => s.type === 'match' && s.hatTrick ? 1 : 0 }] },
    { id: 'gloves', name: 'Golden Gloves', boost: 3, blurb: 'Keepers who turned shots into saves.',
      select: free => bestOf(card => free(card) && card.pos === 'GK' && card.ovr >= 86).slice(0, 8),
      objectives: [{ text: 'Keep 3 clean sheets', goal: 3, count: s => s.type === 'match' && s.ga === 0 ? 1 : 0 },
        { text: 'Win a match 1–0', goal: 1, count: s => won(s) && s.gf === 1 && s.ga === 0 ? 1 : 0 },
        { text: 'Win a penalty shootout', goal: 1, count: s => s.type === 'match' && s.shootout === 'won' ? 1 : 0 }] },
    { id: 'kids', name: 'Wonderkids', boost: 6, blurb: 'Future greats at the start of their careers.',
      select: () => Object.values(careers).filter(list => list.length > 1 && list[0].ovr <= 84 && Math.max(...list.map(card => card.ovr)) >= 90)
        .sort((a, b) => Math.max(...b.map(card => card.ovr)) - Math.max(...a.map(card => card.ovr)) || a[0].name.localeCompare(b[0].name)).slice(0, 8).map(list => list[0]),
      objectives: [{ text: 'Play 5 matches', goal: 5, count: s => s.type === 'match' ? 1 : 0 },
        { text: 'Evolve a player', goal: 1, count: s => s.type === 'evolve' ? 1 : 0 },
        { text: 'Win with three ’20s players in your XI', goal: 1, count: s => won(s) && (s.eras['20s'] || 0) >= 3 ? 1 : 0 }] },
    { id: 'derby', name: 'Derby Day', boost: 2, blurb: 'Brazil against Argentina, the fiercest rivalry.',
      select: free => ['BRA', 'ARG'].flatMap(nation => bestOf(card => free(card) && card.nation === nation && card.ovr >= 86).slice(0, 4)),
      objectives: [{ text: 'Beat a Classic side', goal: 1, count: s => won(s) && s.kind === 'classic' ? 1 : 0 },
        { text: 'Win with five players from one nation', goal: 1, count: s => won(s) && s.topNation >= 5 ? 1 : 0 },
        { text: 'Win 3 matches', goal: 3, count: s => won(s) ? 1 : 0 }] },
    { id: 'captains', name: 'Captains', boost: 2, blurb: 'Leaders who held their teams together.',
      select: free => bestOf(card => free(card) && ['CB', 'DM', 'CM'].includes(card.pos) && card.ovr >= 90).slice(0, 8),
      objectives: [{ text: 'Keep 2 clean sheets', goal: 2, count: s => s.type === 'match' && s.ga === 0 ? 1 : 0 },
        { text: 'Win on Hard', goal: 1, count: s => won(s) && s.difficulty === 'hard' ? 1 : 0 },
        { text: 'Win with 30 chemistry or more', goal: 1, count: s => won(s) && s.chem >= 30 ? 1 : 0 }] },
    { id: 'fame', name: 'Hall of Fame', boost: 2, blurb: 'The greatest of all time, at their very best.',
      select: () => bestOf(card => card.ovr >= 94).slice(0, 8),
      objectives: [{ text: 'Win a cup', goal: 1, count: s => s.type === 'cup' && s.placing === 'champion' ? 1 : 0 },
        { text: 'Complete an album set', goal: 1, count: s => s.type === 'set' ? 1 : 0 },
        { text: 'Win 10 matches', goal: 10, count: s => won(s) ? 1 : 0 }] }
  ];
  // The best version of each matching player, highest rated first.
  function bestOf(rule) {
    const best = {};
    for (const card of cards) if (rule(card) && (!best[person(card)] || card.ovr > best[person(card)].ovr)) best[person(card)] = card;
    return Object.values(best).sort((a, b) => b.ovr - a.ovr || a.name.localeCompare(b.name));
  }
  const eventById = Object.fromEntries(events.map(event => [event.id, event]));
  // Hall of Fame picks first; the other events skip its players (and each
  // other's), so every event brings different people. Wonderkids are early
  // versions, so they may share a player with another event.
  const specials = [], eventCards = {}, used = new Set();
  for (const id of ['fame', 'boot', 'gloves', 'captains', 'derby', 'kids']) {
    const event = eventById[id], picked = event.select(card => !used.has(person(card)));
    if (id !== 'kids') picked.forEach(card => used.add(person(card)));
    eventCards[event.id] = picked.map(base => {
      const ovr = Math.min(99, base.ovr + event.boost);
      const card = { ...base, id: `ev-${event.id}-${base.id}`, base: base.id, special: event.id, ovr, rarity: rarityOf(ovr).id, stats: base.stats.map(value => Math.min(99, value + event.boost)) };
      byId[card.id] = card;
      specials.push(card);
      return card;
    }).sort((a, b) => b.ovr - a.ovr || a.name.localeCompare(b.name));
  }
  // Adds a summary (a match, an evolution, a finished cup, or a finished set)
  // to every event's objectives; returns the objectives it completes.
  function applyObjectives(progress, summary) {
    const done = [];
    for (const event of events) {
      const state = progress[event.id] ||= { p: [0, 0, 0], won: false };
      event.objectives.forEach((objective, i) => {
        if (state.p[i] >= objective.goal) return;
        state.p[i] = Math.min(objective.goal, state.p[i] + objective.count(summary));
        if (state.p[i] >= objective.goal) done.push({ event: event.id, index: i });
      });
    }
    return done;
  }
  const eventReady = (progress, id) => eventById[id].objectives.every((objective, i) => (progress[id]?.p[i] || 0) >= objective.goal);
  // The challenge side mixes the event's cards into a side above the club's level.
  function eventOpponent(id, myOvr, rng = Math.random) {
    const formation = pick(Object.keys(formations), rng), target = clamp(myOvr + 3, 84, 94);
    const candidates = eventCards[id].concat(cards.filter(card => Math.abs(card.ovr - target) <= 4));
    const lineup = bestXI(candidates, formation, { target, rng, bias: card => card.special ? -120 : 0 });
    return { kind: 'event', key: id, name: `${eventById[id].name} XI`, formation, lineup, ovr: rate(lineup, formation).ovr };
  }
  function matchSummary(match, extra = {}) {
    const [gf, ga] = match.score, scored = {}, nationCount = {}, eraCount = {};
    for (const event of match.events) if (event.side === 'home' && event.type === 'goal') scored[event.player] = (scored[event.player] || 0) + 1;
    for (const card of match.home.lineup) if (card) { nationCount[card.nation] = (nationCount[card.nation] || 0) + 1; eraCount[card.era] = (eraCount[card.era] || 0) + 1; }
    return {
      type: 'match', gf, ga, win: gf > ga || extra.shootout === 'won', hatTrick: Object.values(scored).some(goals => goals >= 3),
      chem: match.home.rating.chem, topNation: Math.max(0, ...Object.values(nationCount)), eras: eraCount, ...extra
    };
  }

  return {
    data, eras, featured, nations, regions, positions, rarities, rarityInfo, cards, byId, packs, formations,
    statNames, difficultyBoost, setBonus, setKeys, essence, matchEssence,
    eraLabel, regionName, regionOf, person, kitOf, rarityOf, setKey, setCards, pool, canOpen, openPack, fit, fitMultiplier,
    chemistry, rate, bestXI, opponent, offers, matchReward, createMatch, playMinute, simulate, starterXI, seeded,
    careerOf, evolutionOf, matchXP, eraYear,
    penaltyKick, penaltyGuess: guess, createShootout, nextKick, takeKick, autoShootout,
    cups, cupIds, cupStages, classicStrength, drawCup, standings, cupFixtures, cupNext, cupSide, cupRecord, cupAdvance, cupChampion, cupPlacing, winnerOf, resultOf,
    events, eventById, eventCards, specials, applyObjectives, eventReady, eventOpponent, matchSummary
  };
})();
if (typeof module !== 'undefined') module.exports = FootballLogic;
