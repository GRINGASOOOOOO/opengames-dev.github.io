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
  // Ratings run up to 130: base cards stop below 100, event cards above 99
  // are Mythic, and those of 110 or more are Galactic. Event cards stop at
  // 120 (eventMax); only the three Super events' cards go beyond it, as
  // Cosmic cards of 121 to 130. Base cards play two above their listed
  // ratings (see regularLift below); the Rare, Epic, and Legend thresholds
  // sit two higher too, so every card keeps the rarity of its listed rating.
  const maxOvr = 130, eventMax = 120, regularLift = 2;
  const rarities = [
    { id: 'cosmic', name: 'Cosmic', min: 121, value: 6000, gem: '✺' },
    { id: 'galactic', name: 'Galactic', min: 110, value: 2500, gem: '✦' },
    { id: 'mythic', name: 'Mythic', min: 100, value: 1000, gem: '❖' },
    { id: 'legend', name: 'Legend', min: 92, value: 400, gem: '★' },
    { id: 'epic', name: 'Epic', min: 88, value: 150, gem: '▲' },
    { id: 'rare', name: 'Rare', min: 84, value: 60, gem: '◆' },
    { id: 'common', name: 'Common', min: 0, value: 25, gem: '●' }
  ];
  const rank = { common: 0, rare: 1, epic: 2, legend: 3, mythic: 4, galactic: 5, cosmic: 6 };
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
        region: regionOf(nation), rarity: rarityOf(ovr + regularLift).id, stats: statsFor(name + (id.endsWith(slug(club)) && year ? club : ''), era, pos, ovr)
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
  const setBonus = 200;

  // A pack's pool: any mix of era, nation (or World), and club (team packs).
  const fits = (card, filter = {}) => {
    const era = filter.era && filter.era !== 'ANY' ? filter.era : null;
    const nation = filter.nation && filter.nation !== 'ANY' ? filter.nation : null;
    return (!era || card.era === era) && (!nation || card.region === nation || card.nation === nation) && (!filter.club || card.club === filter.club);
  };
  const pool = (filter = {}) => cards.filter(card => fits(card, filter));
  // Team packs: clubs with at least twelve cards, the biggest first.
  const teamCounts = {};
  for (const card of cards) teamCounts[card.club] = (teamCounts[card.club] || 0) + 1;
  const teams = Object.keys(teamCounts).filter(club => teamCounts[club] >= 12).sort((a, b) => teamCounts[b] - teamCounts[a] || a.localeCompare(b));

  // Packs are bought with coins earned in matches. Odds are relative weights;
  // rarities missing from a filtered pool are skipped and the rest rescaled.
  // Prices are two and a half times what they were at first (300, 800, 2,000
  // and 1,500 for an event draft), so a pack takes a few wins to pay for.
  // The odds were made harder too: first they were Standard 50/35/13/2 with
  // a 3% event card chance, Premium 12/46/34/8 with 10%, Legend 0/40/45/15
  // with 25%, and a draft's other two cards 55/35/10 (then 68/27/5).
  const packs = {
    standard: { name: 'Standard', cost: 750, size: 5, odds: { common: 62, rare: 28, epic: 9, legend: 1 }, eventChance: .01 },
    premium: { name: 'Premium', cost: 2000, size: 5, odds: { common: 25, rare: 48, epic: 23, legend: 4 }, guarantee: 'epic', eventChance: .05 },
    legend: { name: 'Legend', cost: 5000, size: 3, odds: { common: 0, rare: 55, epic: 37, legend: 8 }, guarantee: 'legend', eventChance: .12 }
  };
  // An event pack holds one card of its event and two Rare or better cards.
  const eventPack = { name: 'Event', cost: 3750, size: 3, odds: { rare: 80, epic: 17, legend: 3 } };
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
    // Sometimes one card is an event card matching the pack (never a headline card).
    if (rng() < (pack.eventChance || 0)) {
      const matching = packSpecials.filter(card => fits(card, filter));
      // The first card keeps the pack's guarantee; another one is swapped.
      const slot = drawn.length > 1 ? 1 + Math.floor(rng() * (drawn.length - 1)) : 0;
      if (matching.length) drawn[slot] = matching[Math.floor(rng() * matching.length)];
    }
    return drawn.sort((a, b) => a.ovr - b.ovr || rank[a.rarity] - rank[b.rarity]);
  }
  // An event pack is a draft of three cards. Only 40% of drafts hold an
  // event card (never the challenge card); the rest are Rare or better. The
  // event's eleven draft cards are in three groups, best first by rating:
  // pool A (the three featured players), pool B (the next four), and the
  // rest (the last four). An event card can be one you have. Per draft, pool
  // A comes in 0.4%, pool B in 1.6%, and one of the rest in 38%; every 50th
  // draft without a pool A player gives one you are missing, and every 20th
  // without a pool B player one of those. Before, every draft held an event
  // card (pool A 1%, pool B 4%), and before the pools a draft always gave a
  // card you were missing while any were left.
  const draftEventChance = .4;
  const draftPools = { a: { name: 'Pool A', size: 3, chance: .004, pity: 50 }, b: { name: 'Pool B', size: 4, chance: .016, pity: 20 } };
  const draftOrder = id => eventCards[id].slice(1).sort((a, b) => b.ovr - a.ovr || a.name.localeCompare(b.name));
  const eventPool = (id, pool) => pool === 'a' ? draftOrder(id).slice(0, 3) : pool === 'b' ? draftOrder(id).slice(3, 7) : draftOrder(id).slice(7);
  const eventFeatured = id => eventPool(id, 'a');
  const poolOf = card => card.special && !eventById[card.special].super ? (eventPool(card.special, 'a').includes(card) ? 'a' : eventPool(card.special, 'b').includes(card) ? 'b' : null) : null;
  // Each of an event's eleven draft cards with its pool and its chance in one
  // draft, best first. They add up to `draftEventChance`.
  function draftOdds(id) {
    const rest = draftEventChance - draftPools.a.chance - draftPools.b.chance;
    return draftOrder(id).map((card, i) => {
      const pool = i < 3 ? 'a' : i < 7 ? 'b' : null;
      return { card, pool, chance: pool ? draftPools[pool].chance / draftPools[pool].size : rest / 4 };
    });
  }
  // With `pool` ('a' or 'b') the draft holds an event card from that pool
  // you are missing; with none missing there it draws as usual.
  function openEventPack(id, rng = Math.random, owned = null, { pool = null } = {}) {
    if (eventById[id].super) return []; // Super cards come only from rounds
    const top = pool ? eventPool(id, pool).filter(card => !owned || !owned.has(card.id)) : [];
    const roll = rng(), drawn = [];
    if (top.length) drawn.push(top[Math.floor(rng() * top.length)]);
    else if (roll < draftEventChance) drawn.push(weighted(draftOdds(id).map(item => [item.card, item.chance]), rng));
    const groups = {};
    for (const card of cards) if (eventPack.odds[card.rarity]) (groups[card.rarity] ||= []).push(card);
    while (drawn.length < eventPack.size) {
      const group = groups[weighted(Object.entries(eventPack.odds), rng)];
      const card = group[Math.floor(rng() * group.length)];
      if (!drawn.includes(card)) drawn.push(card);
    }
    return drawn.sort((a, b) => a.ovr - b.ovr || rank[a.rarity] - rank[b.rarity]);
  }

  // Formation slots: [position, x across (0 left, 1 right), y up the pitch (0 own goal)].
  // Slots are [position, x, y]: x from the left touchline (0) to the right
  // (1), y from your own goal (0) up the pitch. A save's XI is stored by slot,
  // so a formation's slots keep their order once it has shipped.
  const goalie = ['GK', .5, .04], backFour = [['LB', .12, .26], ['CB', .37, .22], ['CB', .63, .22], ['RB', .88, .26]];
  const backThree = [['CB', .25, .22], ['CB', .5, .2], ['CB', .75, .22]], backFive = [['LB', .08, .32], ['CB', .29, .2], ['CB', .5, .18], ['CB', .71, .2], ['RB', .92, .32]];
  const formations = {
    '4-3-3': [goalie, ...backFour, ['CM', .25, .5], ['DM', .5, .44], ['CM', .75, .5], ['LW', .16, .76], ['ST', .5, .84], ['RW', .84, .76]],
    '4-4-2': [goalie, ...backFour, ['LW', .12, .56], ['CM', .37, .5], ['CM', .63, .5], ['RW', .88, .56], ['ST', .35, .82], ['ST', .65, .82]],
    '4-2-3-1': [goalie, ...backFour, ['DM', .35, .44], ['DM', .65, .44], ['LW', .15, .66], ['AM', .5, .64], ['RW', .85, .66], ['ST', .5, .86]],
    '4-1-4-1': [goalie, ...backFour, ['DM', .5, .4], ['LW', .12, .6], ['CM', .37, .56], ['CM', .63, .56], ['RW', .88, .6], ['ST', .5, .85]],
    '4-4-1-1': [goalie, ...backFour, ['LW', .12, .54], ['CM', .37, .48], ['CM', .63, .48], ['RW', .88, .54], ['AM', .5, .7], ['ST', .5, .86]],
    '4-3-2-1': [goalie, ...backFour, ['CM', .25, .48], ['DM', .5, .42], ['CM', .75, .48], ['AM', .32, .7], ['AM', .68, .7], ['ST', .5, .86]],
    '4-1-2-1-2': [goalie, ...backFour, ['DM', .5, .4], ['CM', .3, .52], ['CM', .7, .52], ['AM', .5, .66], ['ST', .36, .84], ['ST', .64, .84]],
    '4-2-2-2': [goalie, ...backFour, ['DM', .35, .44], ['DM', .65, .44], ['AM', .22, .66], ['AM', .78, .66], ['ST', .36, .85], ['ST', .64, .85]],
    '4-2-4': [goalie, ...backFour, ['CM', .37, .48], ['CM', .63, .48], ['LW', .12, .78], ['ST', .37, .85], ['ST', .63, .85], ['RW', .88, .78]],
    '3-5-2': [goalie, ['CB', .25, .22], ['CB', .5, .22], ['CB', .75, .22], ['LW', .08, .56], ['CM', .3, .58], ['DM', .5, .4], ['CM', .7, .58], ['RW', .92, .56], ['ST', .36, .84], ['ST', .64, .84]],
    '3-4-3': [goalie, ...backThree, ['LB', .1, .5], ['CM', .37, .48], ['CM', .63, .48], ['RB', .9, .5], ['LW', .18, .78], ['ST', .5, .85], ['RW', .82, .78]],
    '3-4-1-2': [goalie, ...backThree, ['LB', .1, .5], ['CM', .37, .48], ['CM', .63, .48], ['RB', .9, .5], ['AM', .5, .68], ['ST', .36, .85], ['ST', .64, .85]],
    '5-3-2': [goalie, ...backFive, ['CM', .27, .5], ['DM', .5, .44], ['CM', .73, .5], ['ST', .36, .82], ['ST', .64, .82]],
    '5-4-1': [goalie, ...backFive, ['LW', .12, .56], ['CM', .37, .5], ['CM', .63, .5], ['RW', .88, .56], ['ST', .5, .82]]
  };
  // Each formation's shape in a match: attack, midfield, and defence from 1
  // to 5, always adding up to 9, and width from 1 (narrow) to 5 (wide).
  // Midfield wins the ball; attack against the other side's defence sets how
  // many chances come and how good they are; a low defence also leaves room
  // for counter-attacks. Width trades crosses for play through the middle.
  const formationInfo = {
    '4-3-3': { att: 3, mid: 3, def: 3, width: 4, text: 'Balanced, with two wingers to stretch play.' },
    '4-4-2': { att: 3, mid: 2, def: 4, width: 4, text: 'Two banks of four, and two strikers to aim crosses at.' },
    '4-2-3-1': { att: 2, mid: 4, def: 3, width: 3, text: 'Two holding midfielders and a playmaker control the game.' },
    '4-1-4-1': { att: 2, mid: 4, def: 3, width: 4, text: 'Five across midfield keep the ball; one striker up top.' },
    '4-4-1-1': { att: 2, mid: 3, def: 4, width: 4, text: 'Two banks of four, and a second striker to link the play.' },
    '4-3-2-1': { att: 3, mid: 3, def: 3, width: 1, text: 'Two playmakers behind one striker, all through the middle.' },
    '4-1-2-1-2': { att: 3, mid: 4, def: 2, width: 1, text: 'The diamond owns the middle; the full-backs cover the flanks alone.' },
    '4-2-2-2': { att: 4, mid: 2, def: 3, width: 2, text: 'Two playmakers feed two strikers: direct and narrow.' },
    '4-2-4': { att: 5, mid: 1, def: 3, width: 5, text: 'Four forwards: all-out attack, and a midfield that is easily overrun.' },
    '3-5-2': { att: 3, mid: 4, def: 2, width: 3, text: 'Five in midfield, and space behind the wing-backs.' },
    '3-4-3': { att: 4, mid: 3, def: 2, width: 5, text: 'Wide and bold, three up front and only three at the back.' },
    '3-4-1-2': { att: 4, mid: 3, def: 2, width: 2, text: 'A playmaker and two strikers through the middle; light at the back.' },
    '5-3-2': { att: 2, mid: 2, def: 5, width: 2, text: 'Five at the back, and two strikers waiting to counter.' },
    '5-4-1': { att: 1, mid: 3, def: 5, width: 3, text: 'Park the bus: hard to break down, and few chances of your own.' }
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
    } else if (kind === 'dream') {
      // For the strongest clubs: a side of event cards and the best players.
      lineup = bestXI(packSpecials.concat(cards.filter(card => card.ovr >= 88)), formation, { target, rng });
      name = 'Dream XI';
    } else if (kind === 'nation') {
      lineup = bestXI(pool({ nation: key }).concat(boosted(target, { nation: key })), formation, { target, rng });
      name = `${regionName(key)} Select`;
    } else {
      lineup = bestXI(pool({ era: key }).concat(boosted(target, { era: key })), formation, { target, rng });
      name = `${eraLabel(key)} All-Stars`;
    }
    return { kind, key, name, formation, lineup, ovr: rate(lineup, formation).ovr };
  }
  // Sides for clubs rated above 90 may also field event cards, so even a
  // Mythic or Galactic XI meets a match.
  const boosted = (target, filter) => target > 90 ? packSpecials.filter(card => fits(card, filter)) : [];
  const difficultyShift = { easy: -4, normal: 0, hard: 3 };
  const difficultyBoost = { easy: -3, normal: 0, hard: 2 };
  function offers(teamOvr, difficulty, rng = Math.random) {
    const shift = difficultyShift[difficulty] ?? 0;
    const list = [-3, 0, 3].map(delta => {
      const target = Math.max(72, Math.min(116, teamOvr + delta + shift));
      if (delta > 0 && target > 94) return opponent('dream', null, target, rng);
      const kind = rng() < .5 ? 'nation' : 'era';
      return opponent(kind, kind === 'nation' ? pick(regions, rng) : pick(eras, rng), target, rng);
    });
    list.sort((a, b) => a.ovr - b.ovr);
    list.push(opponent('classic', [pick(featured, rng), pick(eras, rng)], null, rng));
    return list;
  }
  // Coins for a match: a base from the opponent's rating (125 at OVR 72,
  // 20 more a point, never under 100), times the result's share and the
  // difficulty, plus 10 a goal. A normal win over an OVR 80 side pays 285,
  // half what it paid before coins were made harder to earn.
  function matchReward(opponentOvr, outcome, difficulty, goals = 0) {
    const scale = { easy: .8, normal: 1, hard: 1.3 }[difficulty] || 1;
    const base = Math.max(100, 125 + 20 * (opponentOvr - 72));
    const share = { win: 1, draw: .45, loss: .2 }[outcome];
    return Math.round(base * share * scale / 5) * 5 + goals * 10;
  }

  // ---- Play styles ----
  // Each card has up to three play styles, read from its position and stats
  // (and, for Dead Ball, a list of free-kick specialists). Each style nudges
  // one part of the match model. A style's score is how far the stat is above
  // its threshold, as a share of the way to 99; a card keeps its three best,
  // ties going to the earlier style. Event cards carry their base card's
  // styles as plus styles, which count 1.6 times.
  const above = (value, min, top = 99) => value >= min ? Math.min(1, (value - min) / Math.max(1, top - min)) : -1;
  const outfield = card => card.pos !== 'GK';
  const playStyles = [
    { id: 'finisher', name: 'Finisher', text: 'Scores more of the chances that fall to them.', score: card => ['ST', 'RW', 'LW', 'AM'].includes(card.pos) ? above(card.stats[1], 88) : -1 },
    { id: 'dribbler', name: 'Dribbler', text: 'Carries the ball past tackles.', score: card => outfield(card) ? above(card.stats[3], 92) : -1 },
    { id: 'playmaker', name: 'Playmaker', text: 'Finds the pass that opens a defence.', score: card => ['DM', 'CM', 'AM'].includes(card.pos) ? above(card.stats[2], 89) : -1 },
    { id: 'rapid', name: 'Rapid', text: 'Races clear for one-on-ones.', score: card => outfield(card) ? above(card.stats[0], 93) : -1 },
    { id: 'deadball', name: 'Dead Ball', text: 'Takes free kicks, and bends more of them in.', score: card => !outfield(card) ? -1 : freeKickTakers.includes(person(card)) ? 1 : Math.min(above(card.stats[1], 84), above(card.stats[2], 88)) },
    { id: 'longshot', name: 'Long Range', text: 'Shoots from distance, and scores more from there.', score: card => ['DM', 'CM', 'AM', 'RW', 'LW'].includes(card.pos) ? above(card.stats[1], 84) : -1 },
    { id: 'aerial', name: 'Aerial', text: 'Wins headers from crosses and corners.', score: card => ['ST', 'CB'].includes(card.pos) ? above(card.stats[5], 88) : -1 },
    { id: 'crosser', name: 'Crosser', text: 'Whips in crosses for headers.', score: card => ['RB', 'LB'].includes(card.pos) ? above(card.stats[2], 80) : ['RW', 'LW'].includes(card.pos) ? above(card.stats[2], 86) : -1 },
    { id: 'tackler', name: 'Ball Winner', text: 'Wins the ball back more often.', score: card => card.pos === 'CB' ? above(card.stats[4], 90) : ['DM', 'CM', 'RB', 'LB'].includes(card.pos) ? above(card.stats[4], 86) : -1 },
    { id: 'engine', name: 'Engine', text: 'Keeps running when others tire, after 70 minutes.', score: card => ['DM', 'CM', 'RB', 'LB'].includes(card.pos) ? Math.min(above(card.stats[5], 82), above(card.stats[0], 78)) : -1 },
    { id: 'leader', name: 'Leader', text: 'Lifts the team when it is behind.', score: card => ['CB', 'DM', 'CM', 'GK'].includes(card.pos) ? above(card.ovr, 89, 95) : -1 },
    { id: 'spotkick', name: 'Spot-Kick', text: 'Scores more penalties.', score: card => outfield(card) ? above(card.stats[1], 91) : -1 },
    { id: 'shotstopper', name: 'Shot Stopper', text: 'Saves more shots.', score: card => card.pos === 'GK' ? above(card.stats[3], 89) : -1 },
    { id: 'spotsaver', name: 'Penalty Saver', text: 'Saves more penalties.', score: card => card.pos === 'GK' ? above(card.stats[0], 90) : -1 },
    { id: 'commander', name: 'Commander', text: 'Claims crosses, so fewer headers go in.', score: card => card.pos === 'GK' ? above(card.stats[5], 88) : -1 },
    // Added later; a card still keeps only its three best styles.
    { id: 'trickster', name: 'Trickster', text: 'Skill moves that draw fouls: more free kicks and penalties.', score: card => ['RW', 'LW', 'AM', 'ST', 'CM'].includes(card.pos) ? Math.min(above(card.stats[3], 88), above(card.stats[0], 86)) : -1 },
    { id: 'poacher', name: 'Poacher', text: 'Finds space in the box, so more chances fall to them.', score: card => card.pos === 'ST' && card.stats[2] <= 80 ? .9 * above(card.stats[1], 88) : -1 },
    { id: 'clutch', name: 'Clutch', text: 'Finishes better after 80 minutes and in shootouts.', score: card => ['ST', 'AM', 'RW', 'LW', 'CM'].includes(card.pos) ? above(card.ovr, 89, 95) : -1 },
    { id: 'enforcer', name: 'Enforcer', text: 'Wins hard tackles, but picks up more yellow cards.', score: card => ['CB', 'DM', 'CM'].includes(card.pos) ? Math.min(above(card.stats[5], 89), above(card.stats[4], 82)) : -1 },
    { id: 'interceptor', name: 'Interceptor', text: 'Reads passes and cuts out longer moves.', score: card => ['CB', 'DM', 'RB', 'LB'].includes(card.pos) ? Math.min(above(card.stats[4], 86), above(card.stats[2], 76)) : -1 },
    { id: 'technician', name: 'Technician', text: 'Keeps the ball under pressure and links the play.', score: card => ['DM', 'CM', 'AM', 'RW', 'LW', 'ST'].includes(card.pos) ? Math.min(above(card.stats[3], 87), above(card.stats[2], 87)) : -1 },
    { id: 'sweeper', name: 'Sweeper Keeper', text: 'Rushes out to stop breakaways.', score: card => card.pos === 'GK' ? .8 * above(card.stats[4], 52, 61) : -1 },
    { id: 'distributor', name: 'Distributor', text: 'Starts attacks from the back: a little more of the ball.', score: card => card.pos === 'GK' ? .8 * above(card.stats[2], 75, 81) : -1 }
  ];
  const playStyleById = Object.fromEntries(playStyles.map(style => [style.id, style]));
  const styleCache = {};
  function stylesOf(card) {
    if (!card) return [];
    if (styleCache[card.id]) return styleCache[card.id];
    const base = card.base ? byId[card.base] : card;
    const list = playStyles.map((style, i) => [style.id, style.score(base), i]).filter(([, value]) => value >= 0)
      .sort((a, b) => b[1] - a[1] || a[2] - b[2]).slice(0, 3).map(([id]) => ({ id, plus: Boolean(card.special) }));
    return styleCache[card.id] = list;
  }
  // 0 without the style, 1 with it, 1.6 with the plus style.
  const styleOf = (card, id) => { const found = stylesOf(card).find(style => style.id === id); return found ? (found.plus ? 1.6 : 1) : 0; };

  // ---- Managers and tactics ----
  // A manager decides how a side plays. Each tactic changes how much of the
  // ball a side keeps, how it builds an attack (short passes, long balls,
  // crosses, dribbles), where it shoots from, how hard it presses, and how
  // high its defence stands. `fx` holds the full-strength effects; a
  // manager's rating sets how strongly the side plays the plan (55% at 79,
  // 100% at 97), and adds a little strength (up to +1.4). A side with no
  // manager plays Balanced.
  //   hold      share of the ball (a multiplier on midfield's pull)
  //   volume    chances made with the ball; stifle: chances allowed
  //   chain     passes before the final ball [fewest, most]; route: how
  //   header, long, breakaway, quality: more of a kind of chance, better chances
  //   carry     keeps the ball in the move; press: wins it back, more so
  //             against long chains of passes
  //   line      defensive line 1 (deep) to 5 (high): a high line is caught
  //             by counters and catches more offsides; run: runs in behind
  //             a high line, for more breakaways
  //   counter   how often a won ball becomes a counter-attack
  //   fouls, drawn, tire, block, offside: fouls given away and won, legs,
  //             blocked shots, runs in behind
  //   passes    passes a minute with the ball; acc: how many find a teammate
  const balancedFx = { hold: 1, volume: 1, stifle: 1, chain: [1, 2], route: 'short', header: 0, long: 0, breakaway: 0, quality: 0, carry: 0, press: 0, line: 3, run: 0, counter: 1, fouls: 1, drawn: 0, tire: 1, block: 0, offside: 0, passes: 6, acc: .83 };
  const tactics = {
    balanced: { name: 'Balanced', text: 'No set plan: a mix of short and long passes, crosses, and shots.', fx: {} },
    tiki: { name: 'Tiki-Taka', text: 'Short passes and patience: keeps the ball, works the clearest chances, and rarely shoots from distance or crosses.',
      fx: { hold: 1.4, volume: .7, chain: [3, 6], header: -.06, long: -.08, quality: .01, carry: .02, press: .02, line: 4, counter: .8, fouls: .9, tire: .9, passes: 11, acc: .91 } },
    press: { name: 'High Press', text: 'Hunts the ball high up the pitch: wins it back fast, above all from sides that pass short, and breaks at once. Fouls more and tires late.',
      fx: { hold: 1.05, volume: .95, breakaway: .02, press: .07, line: 5, counter: 1.5, fouls: 1.4, tire: 1.5, passes: 6, acc: .8 } },
    direct: { name: 'Route One', text: 'Long balls straight to the strikers: skips the press, wins headers and flick-ons, and gives the ball away often.',
      fx: { hold: .8, volume: 1.6, chain: [1, 1], route: 'long', header: .1, long: .03, breakaway: .02, quality: -.014, carry: -.02, line: 2, run: .05, offside: .05, passes: 3.5, acc: .66 } },
    wing: { name: 'Wing Play', text: 'Width and crosses: the ball goes out to the flanks and into the box, for plenty of headers.',
      fx: { volume: 1.15, route: 'wide', header: .17, long: -.04, passes: 6, acc: .8 } },
    counter: { name: 'Counter-Attack', text: 'Sits deep and strikes on the break: little of the ball, few chances given away, and fast breakaways against high lines.',
      fx: { hold: .72, volume: .85, stifle: .8, breakaway: .1, quality: .05, line: 1, run: .06, counter: 2.8, tire: .95, block: .02, offside: .03, passes: 4, acc: .78 } },
    bolt: { name: 'Catenaccio', text: 'A locked door: a deep, packed defence that blocks shots, gives away very little, and waits for its chance.',
      fx: { hold: .85, volume: .75, stifle: .65, long: .02, breakaway: .03, press: .02, line: 1, counter: 1.4, fouls: 1.15, tire: .85, block: .08, passes: 4.5, acc: .8 } },
    total: { name: 'Total Football', text: 'Everyone attacks and everyone defends: defenders join the passing, lots of the ball, and chances at both ends.',
      fx: { hold: 1.2, volume: 1, stifle: 1.21, chain: [2, 4], route: 'mixed', long: .02, quality: .012, carry: .02, press: .03, line: 5, tire: 1.15, passes: 8.5, acc: .87 } },
    shoot: { name: 'Shoot on Sight', text: 'Shoots early and from anywhere: plenty of long shots and fewer clear chances.',
      fx: { hold: .95, volume: 1.4, header: -.02, long: .26, passes: 5, acc: .79 } },
    flair: { name: 'Joga Bonito', text: 'Dribbles and tricks: beats defenders one on one, keeps the ball in the move, and wins free kicks and penalties.',
      fx: { hold: 1.05, stifle: 1.03, chain: [2, 3], route: 'dribble', header: -.03, breakaway: .02, carry: .035, drawn: .05, passes: 7, acc: .85 } }
  };
  const tacticIds = Object.keys(tactics);
  // A tactic's effects at a strength from 0 (Balanced) to 1 (the full plan).
  const multipliers = ['hold', 'volume', 'stifle', 'counter', 'fouls', 'tire'];
  function planOf(id, k = 1) {
    const fx = { ...balancedFx, ...(tactics[id] || tactics.balanced).fx }, plan = { id: tactics[id] ? id : 'balanced', k, route: k > 0 ? fx.route : 'short' };
    for (const key of Object.keys(balancedFx)) {
      if (key === 'route') continue;
      if (key === 'chain') plan.chain = fx.chain.map((n, i) => Math.round(balancedFx.chain[i] + k * (n - balancedFx.chain[i])));
      else plan[key] = balancedFx[key] + k * (fx[key] - balancedFx[key]);
    }
    return plan;
  }
  // Managers, from the data file: a card of their own, with a rating, a
  // tactic, a nation, an era, and the side they are best known for.
  const nationByName = Object.fromEntries(Object.entries(nations).map(([code, [name]]) => [name, code]));
  const managers = (data.managers || '').trim().split('\n').filter(Boolean).map(line => {
    const [head, rest] = line.split(': '), [nation, era] = head.split(' '), [names, tactic, club, rating] = rest.split(','), [name, short] = names.split('|');
    const ovr = Number(rating);
    return { id: 'mgr-' + slug(name), manager: true, name, short: short || name, nation, era, tactic, club, ovr, rarity: rarityOf(ovr).id, region: regionOf(nation) };
  });
  const managerById = Object.fromEntries(managers.map(manager => [manager.id, manager]));
  // A manager's kit: the club's colours, or the national side's.
  const managerKit = manager => clubs[manager.club] || nations[nationByName[manager.club] || manager.nation][2];
  const managerStrength = manager => clamp(.55 + .025 * (manager.ovr - 79), .55, 1);
  const managerBoost = manager => Math.round(.08 * Math.max(0, manager.ovr - 80) * 10) / 10;
  // A computer side's tactic comes from its name, so a side always plays the
  // same way; harder sides play it more strongly.
  const tacticStrength = { easy: .55, normal: .75, hard: .9 };
  function opponentTactic(name, difficulty = 'normal') {
    const plans = tacticIds.filter(id => id !== 'balanced');
    return { tactic: plans[hash(String(name)) % plans.length], intensity: tacticStrength[difficulty] ?? .75 };
  }
  // Each tactic's clearest matchups, from 2,500 simulated matches a pairing
  // (both sides at full strength): up to two tactics it beats, and two it
  // loses to, by a tenth of a point a game or more. Every tactic averages
  // 1.33 to 1.38 points a game against the field, and Balanced 1.28.
  const tacticEdges = {
    tiki: { strong: ['wing', 'flair'], weak: ['press', 'bolt'] },
    press: { strong: ['tiki', 'total'], weak: ['counter'] },
    direct: { strong: [], weak: ['tiki', 'shoot'] },
    wing: { strong: ['counter'], weak: ['tiki'] },
    counter: { strong: ['press', 'total'], weak: ['flair', 'tiki'] },
    bolt: { strong: ['tiki', 'counter'], weak: [] },
    total: { strong: [], weak: ['press', 'counter'] },
    shoot: { strong: ['direct'], weak: [] },
    flair: { strong: ['counter', 'direct'], weak: ['tiki', 'press'] }
  };
  // Manager packs: one manager each, from one tactic or from all of them.
  // Odds by rarity, as for player packs: Common 60%, Rare 28%, Epic 10%,
  // Legend 2%. A duplicate pays coins and essence.
  const managerPack = { cost: 3000, anyCost: 2000, odds: { common: 60, rare: 28, epic: 10, legend: 2 } };
  const managerValue = { common: 150, rare: 300, epic: 600, legend: 1200 };
  const managerPool = tactic => managers.filter(manager => !tactic || manager.tactic === tactic);
  function openManagerPack(tactic = null, rng = Math.random) {
    const groups = {};
    for (const manager of managerPool(tactic)) (groups[manager.rarity] ||= []).push(manager);
    const options = Object.keys(groups).map(rarity => [rarity, managerPack.odds[rarity] || 0]).filter(([, weight]) => weight > 0);
    if (!options.length) return [];
    const group = groups[weighted(options, rng)];
    return [group[Math.floor(rng() * group.length)]];
  }
  // A new club's first manager: a Common one.
  const starterManager = (rng = Math.random) => pick(managers.filter(manager => manager.rarity === 'common'), rng);

  // Match model, minute by minute, paced like a real match: about a dozen
  // shots a side (a quarter of them blocked, a third on target), ten or so
  // fouls, two bookings, five corners, and a couple of offsides. Each minute
  // holds at most one moment that matters. Midfield, and the formation's
  // numbers there, decides who has the ball; attack against defence, and
  // the two shapes, decides how many chances come and whether a shot gets
  // away; the shooter's finishing against the keeper decides the goal. A
  // chance is open play, a long shot, a header from a cross or a corner, or
  // a breakaway. A won ball can spring a counter-attack the next minute,
  // and a corner can bring a header. Fouls stop attacks and book players; a
  // second booking or a bad foul is a red card, and that side plays on a
  // player short. Legs tire after the hour (fitter sides tire less), so
  // more goals come late, and each half gets stoppage time. Each side's play
  // styles nudge these odds.
  const pace = { attack: .38, foul: .32, corner: .07 };
  function side(team) {
    // The manager's tactic (or a computer side's), at the strength they play it.
    const manager = team.manager ? managerById[team.manager] : null;
    const plan = manager ? planOf(manager.tactic, managerStrength(manager)) : planOf(tactics[team.tactic] ? team.tactic : 'balanced', team.tactic ? clamp(team.intensity ?? .75, 0, 1) : 0);
    const rating = rate(team.lineup, team.formation), boost = (team.boost || 0) + (manager ? managerBoost(manager) : 0), styles = {};
    for (const card of team.lineup) for (const { id } of stylesOf(card)) styles[id] = (styles[id] || 0) + styleOf(card, id);
    // Stamina from the outfield players' physical stat: 0 tires most, 1 least.
    const legs = team.lineup.filter(card => card && outfield(card)), phy = legs.length ? legs.reduce((sum, card) => sum + card.stats[5], 0) / legs.length : 70;
    return {
      ...team, rating, styles, plan, shape: formationInfo[team.formation], stamina: clamp((phy - 68) / 24, 0, 1), off: [], booked: [],
      gk: rating.gk + boost, def: rating.def + boost, mid: rating.mid + boost, att: rating.att + boost
    };
  }
  // A match may start part-way through (an event challenge's twist): at a
  // later minute, with a score already on the board, as golden goal (the
  // first goal ends it), or with no time left at all (straight to penalties).
  // `plus` counts stoppage minutes; `added` holds each half's stoppage time
  // once it is shown; `quiet` tallies fouls and corners that were not events.
  function createMatch(home, away, start = {}) {
    const score = start.score ? [...start.score] : [0, 0], minute = start.minute || 0;
    return {
      home: side(home), away: side(away), minute, plus: 0, added: [minute >= 45 ? 0 : null, minute >= 90 ? 0 : null], score, start: [...score],
      golden: Boolean(start.golden), mentality: 0, ai: 0, events: [], possession: [0, 0], passing: [[0, 0], [0, 0]], quiet: { fouls: [0, 0], corners: [0, 0] }, next: null, note: null,
      finished: Boolean(start.pens)
    };
  }
  // A clock label: 67, 45+2, 90+4.
  const minuteText = item => item.plus ? `${item.minute}+${item.plus}` : `${item.minute}`;
  const shootWeight = { GK: 0, CB: .4, RB: .35, LB: .35, DM: .5, CM: 1.2, AM: 2.6, RW: 2.6, LW: 2.6, ST: 5 };
  const passWeight = { GK: .2, CB: .8, RB: 1.2, LB: 1.2, DM: 2, CM: 3, AM: 3, RW: 2.5, LW: 2.5, ST: 1 };
  const defendWeight = { GK: 0, CB: 3, RB: 1.6, LB: 1.6, DM: 2.4, CM: 1, AM: .3, RW: .3, LW: .3, ST: .2 };
  const headWeight = { GK: 0, CB: 1.4, RB: .2, LB: .2, DM: .4, CM: .6, AM: .6, RW: .7, LW: .7, ST: 5 };
  const longWeight = { GK: 0, CB: .2, RB: .3, LB: .3, DM: 1.2, CM: 2.4, AM: 2.4, RW: 1.4, LW: 1.4, ST: .6 };
  const crossWeight = { GK: 0, CB: 0, RB: 2, LB: 2, DM: .3, CM: .8, AM: .8, RW: 3, LW: 3, ST: .2 };
  // Who plays the last pass in each tactic's build-up: a long ball from the
  // back, the ball out wide, or anyone at all (defenders too) in Total Football.
  const longBallWeight = { GK: 1.2, CB: 2.5, RB: 1, LB: 1, DM: 1.2, CM: .6, AM: 0, RW: 0, LW: 0, ST: 0 };
  const wideWeight = { GK: 0, CB: 0, RB: 2.5, LB: 2.5, DM: .2, CM: .6, AM: .6, RW: 3, LW: 3, ST: .2 };
  const mixWeight = { GK: .3, CB: 1.6, RB: 1.8, LB: 1.8, DM: 2, CM: 2.4, AM: 2.4, RW: 2, LW: 2, ST: 1.2 };
  // Who commits a foul away from goal, and who goes up for a corner.
  const foulWeight = { GK: 0, CB: 1.4, RB: 1.3, LB: 1.3, DM: 2, CM: 1.5, AM: .8, RW: .8, LW: .8, ST: .9 };
  const cornerWeight = { GK: 0, CB: 3, RB: .3, LB: .3, DM: 1, CM: .8, AM: .5, RW: .4, LW: .4, ST: 4 };
  const shooting = card => card.pos === 'GK' ? 20 : card.stats[1];
  const defending = card => card.pos === 'GK' ? 30 : card.stats[4];
  // Players sent off take no further part.
  function choose(team, weights, rng, exclude = [], quality = () => 1) {
    const slots = formations[team.formation], off = team.off || [];
    const entries = team.lineup.map((card, i) => [i, card && !exclude.includes(i) && !off.includes(i) ? weights[slots[i][0]] * quality(card) : 0]);
    return weighted(entries.filter(([, weight]) => weight > 0), rng);
  }
  // The best outfield player for a set piece: the strongest style first, then the best stats.
  function taker(team, id, value, exclude = []) {
    const off = team.off || [];
    const entries = team.lineup.map((card, slot) => [slot, card]).filter(([slot, card]) => card && outfield(card) && !exclude.includes(slot) && !off.includes(slot));
    entries.sort((a, b) => styleOf(b[1], id) - styleOf(a[1], id) || value(b[1]) - value(a[1]));
    return entries.length ? entries[0][0] : team.lineup.findIndex(Boolean);
  }
  // A side's strength this minute. Legs tire after the hour (fitter sides
  // less); Engines keep the midfield going after 70 minutes; a distributor in
  // goal adds a little to midfield all game; each player sent off costs
  // midfield, attack, and defence.
  function form(match, team) {
    const late = Math.max(0, Math.min(90, match.minute) - 60) / 30, tired = late * (2.4 - 1.6 * (team.stamina ?? .5)) * (team.plan?.tire ?? 1), down = (team.off || []).length;
    const engine = match.minute > 70 ? Math.min(3, .8 * (team.styles.engine || 0)) : 0;
    return { mid: team.mid - tired - 6 * down + .8 * (team.styles.distributor || 0) + engine, att: team.att - tired - 4 * down, def: team.def - tired - 5 * down };
  }
  // Booked players hold back: they are picked for tackles and fouls less
  // often, and a referee is slower to show them a second card.
  const wary = (team, slot) => team.booked.includes(slot) ? .35 : 1;
  // A booking; a second one is a red card. A straight red sends a player off at once.
  function caution(match, defName, slot, event, straight = false) {
    const team = match[defName];
    if (!straight) event.booking = slot;
    if (straight || team.booked.includes(slot)) {
      event.red = slot;
      if (!straight) event.second = true;
      team.off.push(slot);
    } else team.booked.push(slot);
  }
  const lines = {
    goal: ['GOAL! {s} finishes it.', 'GOAL! {s} slots it home.', 'GOAL! A thunderbolt from {s}.', 'GOAL! {s} makes no mistake.'],
    save: ['{k} saves from {s}.', 'Great stop by {k} to deny {s}.', '{s} forces a save from {k}.'],
    miss: ['{s} drags it wide.', '{s} fires over.', '{s} cannot find the target.'],
    post: ['{s} hits the post!', 'Off the bar from {s}!'],
    block: ['{d} blocks {s}’s shot.', '{s} shoots, but {d} gets in the way.', '{s}’s shot is charged down by {d}.'],
    tackle: ['{d} wins it back from {s}.', '{d} reads it and intercepts.', 'Strong tackle by {d}.', '{d} steps in to take it off {s}.'],
    offside: ['Flag up: {s} is offside.', '{s} is caught offside.', '{s} went too early: offside.'],
    foul: ['{d} brings down {s}. Free kick in midfield.', 'Foul by {d} on {s}.', '{d} clips {s} from behind.']
  };
  const kindLines = {
    long: {
      goal: ['GOAL! {s} lets fly from 25 yards, and it flies in!', 'GOAL! A long-range screamer from {s}!'],
      save: ['{s} tries from distance; {k} holds it.', '{k} tips {s}’s long shot over.'],
      miss: ['{s} shoots from range, well over.', '{s}’s long shot sails wide.']
    },
    header: {
      goal: ['GOAL! {s} rises highest and heads it in.', 'GOAL! A towering header from {s}.'],
      save: ['{s} heads it goalwards; {k} claws it away.', '{k} saves {s}’s header.'],
      miss: ['{s} heads it over.', '{s} gets a head to it, but wide.']
    },
    breakaway: {
      goal: ['GOAL! {s} races clear and rounds the keeper.', 'GOAL! {s} is through on goal and buries it.'],
      save: ['{s} is through, but {k} spreads himself to save.', '{k} wins the one-on-one with {s}.'],
      miss: ['{s} races clear but pulls it wide.']
    },
    freekick: {
      goal: ['GOAL! {s} curls the free kick over the wall!', 'GOAL! A perfect free kick from {s}!'],
      save: ['{s}’s free kick is tipped away by {k}.', '{k} saves {s}’s free kick.'],
      miss: ['{s}’s free kick hits the wall.', '{s} curls the free kick just over.']
    },
    penalty: {
      goal: ['GOAL! {s} sends {k} the wrong way from the spot.', 'GOAL! {s} smashes the penalty home.'],
      save: ['PENALTY SAVED! {k} denies {s}.', '{k} guesses right and saves {s}’s penalty!'],
      miss: ['{s} blazes the penalty over!', '{s} hits the penalty wide!']
    }
  };
  const foulLines = { penalty: 'Penalty! {d} fouls {f} in the box.', freekick: 'Free kick: {d} fouls {f} on the edge of the box.' };
  // The commentary line for an event.
  function describe(match, event, rng) {
    const attackers = match[event.side], defenders = match[event.side === 'home' ? 'away' : 'home'];
    const keeperSlot = formations[defenders.formation].findIndex(([pos]) => pos === 'GK');
    const name = (team, slot) => team.lineup[slot]?.name || 'A player';
    let text = pick(kindLines[event.kind]?.[event.type] || lines[event.type], rng);
    if (event.foul != null && event.type !== 'foul') text = foulLines[event.kind] + ' ' + text;
    if (event.setPiece === 'corner') text = `${name(attackers, event.chain[0])} swings in the corner. ${text}`;
    if (event.counter) text = `On the counter! ${text}`;
    // How the manager's tactic made the chance.
    const passer = name(attackers, event.chain[0]);
    const builds = { patient: `Patient build-up, ${event.chain.length - 1} passes. `, long: `Long ball forward from ${passer}. `, wide: `${name(attackers, event.chain[event.chain.length - 2])} takes it down the wing. `,
      overlap: `${name(attackers, event.chain.find(slot => ['CB', 'GK'].includes(formations[attackers.formation][slot][0])))} joins the attack. `, dribble: `${name(attackers, event.player)} dances past a defender. `, press: 'Won back high up the pitch! ' };
    if (event.build && builds[event.build] && event.foul == null) text = builds[event.build] + text;
    if (event.red != null) text += event.second ? ' Second yellow: {d} is sent off!' : ' Red card! {d} is sent off.';
    else if (event.booking != null) text += ' Yellow card for {d}.';
    event.text = text
      .replaceAll('{s}', name(attackers, event.type === 'foul' ? event.fouled : event.player))
      .replaceAll('{f}', name(attackers, event.fouled))
      .replaceAll('{k}', name(defenders, keeperSlot))
      .replaceAll('{d}', event.foul != null ? name(defenders, event.foul) : event.other == null ? '' : name(defenders, event.other));
    if (event.assist != null) event.text += ` Assist: ${name(attackers, event.assist)}.`;
    if (event.corner) event.text += ' Corner.';
    return event;
  }
  // One attack. `mode` is 'corner' (a header from a corner kick) or
  // 'counter' (a quick break from `from`, the player who won the ball).
  function attack(match, sideName, rng, mode = null, from = null, won = null) {
    const defName = sideName === 'home' ? 'away' : 'home', attackers = match[sideName], defenders = match[defName];
    const mine = form(match, attackers), theirs = form(match, defenders), shape = attackers.shape, against = defenders.shape;
    const plan = attackers.plan || planOf('balanced', 0), guard = defenders.plan || planOf('balanced', 0);
    const defenceMood = sideName === 'home' ? match.ai : match.mentality;
    const [scored, conceded] = sideName === 'home' ? match.score : [match.score[1], match.score[0]];
    // Leaders lift a side that is behind.
    const lift = scored < conceded ? Math.min(3, 1.5 * (attackers.styles.leader || 0)) : 0;
    // The shapes meet too: a strong attack against a light defence makes better chances.
    const edge = mine.att - theirs.def + 3 * defenceMood + lift + .8 * (shape.att - against.def);
    const keeperSlot = formations[defenders.formation].findIndex(([pos]) => pos === 'GK'), keeper = defenders.lineup[keeperSlot];
    const card = slot => attackers.lineup[slot];
    const passer = c => 1 + .6 * styleOf(c, 'playmaker') + .4 * styleOf(c, 'technician');
    // How the chance comes, and who it falls to.
    let kind = 'open', shooter, chain, build = won;
    if (mode === 'corner') {
      // The best crosser swings it in; the big players go up for it.
      const kicker = taker(attackers, 'crosser', c => c.stats[2]);
      kind = 'header';
      shooter = choose(attackers, cornerWeight, rng, [kicker], c => (c.stats[5] / 75) ** 3 * (1 + 1.5 * styleOf(c, 'aerial')));
      chain = [kicker, shooter];
    } else if (mode === 'counter') {
      // Straight at goal from the player who won the ball, often through on goal.
      const start = from != null && !attackers.off.includes(from) ? [from] : [];
      shooter = choose(attackers, shootWeight, rng, start, c => (c.stats[0] / 75) ** 3 * (shooting(c) / 75) ** 2 * (1 + .6 * styleOf(c, 'rapid')));
      chain = [...start, shooter];
      if (rng() < .5) chain.splice(chain.length - 1, 0, choose(attackers, passWeight, rng, chain, passer));
      if (rng() < .45 + .15 * styleOf(card(shooter), 'rapid') + 2 * plan.breakaway + 2 * plan.run * Math.max(0, guard.line - 3)) kind = 'breakaway';
    } else {
      // Width trades crosses for play through the middle.
      const roll = rng(), wide = shape.width - 3;
      const header = Math.max(.02, .11 + .02 * wide + Math.min(.12, .03 * (attackers.styles.crosser || 0)) - .03 * styleOf(keeper, 'commander') + plan.header);
      const long = Math.max(.02, .17 - .01 * wide + Math.min(.12, .03 * (attackers.styles.longshot || 0)) + plan.long);
      if (roll < header) { kind = 'header'; shooter = choose(attackers, headWeight, rng, [], c => (c.stats[5] / 75) ** 3 * (1 + 1.5 * styleOf(c, 'aerial'))); }
      else if (roll < header + long) { kind = 'long'; shooter = choose(attackers, longWeight, rng, [], c => (shooting(c) / 75) ** 3 * (1 + 1.5 * styleOf(c, 'longshot'))); }
      else {
        shooter = choose(attackers, shootWeight, rng, [], c => (shooting(c) / 75) ** 4 * (1 + .5 * styleOf(c, 'poacher')));
        if (rng() < .2 * styleOf(card(shooter), 'rapid') * (1 - .3 * styleOf(keeper, 'sweeper')) + .015 * Math.max(0, -wide) + plan.breakaway + plan.run * Math.max(0, guard.line - 3)) kind = 'breakaway';
      }
      if (plan.k === 0) {
        // The build-up: one or two passes; a header comes from a cross.
        chain = [kind === 'header' ? choose(attackers, crossWeight, rng, [shooter], c => 1 + 2 * styleOf(c, 'crosser')) : choose(attackers, passWeight, rng, [shooter], passer)];
        if (rng() < .5) chain.unshift(choose(attackers, passWeight, rng, [shooter, chain[0]], passer));
      } else {
        // The manager's build-up: so many passes, and the last one a long
        // ball from the back, a ball out wide or a cross, or anyone's pass.
        const route = plan.route, passes = plan.chain[0] + Math.floor(rng() * (plan.chain[1] - plan.chain[0] + 1)), weights = route === 'mixed' ? mixWeight : passWeight;
        chain = [route === 'long' ? choose(attackers, longBallWeight, rng, [shooter], c => (c.stats[2] / 75) ** 2)
          : kind === 'header' ? choose(attackers, crossWeight, rng, [shooter], c => 1 + 2 * styleOf(c, 'crosser'))
          : route === 'wide' ? choose(attackers, wideWeight, rng, [shooter], c => 1 + styleOf(c, 'crosser') + .5 * styleOf(c, 'rapid'))
          : choose(attackers, weights, rng, [shooter], passer)];
        for (let i = 1; i < passes; i++) chain.unshift(choose(attackers, weights, rng, [chain[0]], passer));
        build = route === 'long' ? 'long' : route === 'wide' && ['RB', 'LB', 'RW', 'LW'].includes(formations[attackers.formation][chain[chain.length - 1]][0]) ? 'wide'
          : passes >= 4 ? 'patient' : route === 'mixed' && chain.some(slot => ['CB', 'GK'].includes(formations[attackers.formation][slot][0])) ? 'overlap'
          : route === 'dribble' && rng() < .5 ? 'dribble' : null;
      }
      chain.push(shooter);
    }
    const event = { minute: match.minute, plus: match.plus, side: sideName, chain, player: shooter, other: null, type: 'miss', kind, xg: 0 };
    if (mode === 'corner') event.setPiece = 'corner';
    if (mode === 'counter') event.counter = true;
    if (build) event.build = build;
    // Runs in behind are flagged offside now and then (never a long shot or a corner).
    const flag = mode === 'corner' || kind === 'long' ? 0 : Math.max(0, (kind === 'header' ? .06 : .15) + .025 * styleOf(card(shooter), 'rapid') + .02 * styleOf(card(shooter), 'poacher') - (mode === 'counter' ? .05 : 0) + plan.offside + .015 * (guard.line - 3));
    if (rng() < flag) {
      event.type = 'offside';
      return describe(match, event, rng);
    }
    // The defence may win the ball first: dribblers, playmakers, technicians,
    // and rapid players in the move make that harder; ball winners,
    // enforcers, and (against longer moves) interceptors make it easier. A
    // counter catches a defence short, and a corner is played as it comes.
    const carry = Math.min(.08, chain.reduce((sum, slot) => sum + .025 * styleOf(card(slot), 'dribbler') + .02 * styleOf(card(slot), 'playmaker') + .015 * styleOf(card(slot), 'rapid') + .02 * styleOf(card(slot), 'technician'), 0));
    const styles = defenders.styles, press = Math.min(.08, .02 * (styles.tackler || 0) + .015 * (styles.enforcer || 0) + (chain.length > 2 ? .03 : .01) * (styles.interceptor || 0));
    // A pressing side wins the ball more, above all from long chains of short passes.
    const hunt = guard.press * (.3 + .5 * Math.max(0, chain.length - 2)) - plan.carry;
    if (mode !== 'corner' && rng() < clamp(.33 - .011 * edge - .008 * (shape.width - 3) + press - carry + hunt, .12, .6) * (mode === 'counter' ? .6 : 1)) {
      const defender = choose(defenders, defendWeight, rng, [], c => (defending(c) / 70) ** 2 * (1 + styleOf(c, 'tackler') + .6 * styleOf(c, 'enforcer') + .4 * styleOf(c, 'interceptor')) * wary(defenders, defenders.lineup.indexOf(c)));
      event.other = defender;
      // Tricksters in the move draw fouls; enforcers commit more of them.
      const tricks = chain.reduce((sum, slot) => sum + styleOf(card(slot), 'trickster'), 0), hard = styleOf(defenders.lineup[defender], 'enforcer');
      if (rng() < .3 + Math.min(.1, .04 * tricks) + .04 * hard + plan.drawn) {
        // A foul: sometimes a booking (a red card, often, for bringing down
        // a player through on goal), and sometimes a set piece in range
        // (more often when a trickster is brought down).
        event.foul = defender;
        event.fouled = shooter;
        const through = kind === 'breakaway';
        if (through && rng() < .12) caution(match, defName, defender, event, true);
        else if (rng() < (.3 + .15 * hard + (through ? .4 : 0)) * wary(defenders, defender)) caution(match, defName, defender, event);
        const set = rng(), trick = styleOf(card(shooter), 'trickster');
        if (set < .095 + .03 * trick) kind = 'penalty';
        else if (set < .52 + .05 * trick) kind = 'freekick';
        else event.type = 'foul';
        if (event.type !== 'foul') {
          const kicker = kind === 'penalty' ? taker(attackers, 'spotkick', c => c.stats[1]) : taker(attackers, 'deadball', c => c.stats[1] + c.stats[2]);
          Object.assign(event, { kind, chain: [kicker], player: kicker, other: null });
          delete event.counter;
          shooter = kicker;
        }
      } else event.type = 'tackle';
      if (event.type === 'tackle' && rng() < .15) event.corner = true;
    }
    if (!['tackle', 'foul'].includes(event.type)) {
      // The shot: blocked, on target, then past the keeper.
      const shot = card(shooter), finish = kind === 'header' ? (shooting(shot) + shot.stats[5]) / 2 : shooting(shot);
      const stopper = .04 * styleOf(keeper, 'shotstopper');
      let onTarget = clamp(.47 + .012 * (finish - 78), .28, .72), chance = clamp(.31 + .012 * (finish - defenders.gk) + .004 * edge, .1, .7);
      if (kind === 'open') chance += .06 * styleOf(shot, 'finisher') - stopper;
      if (!['penalty', 'freekick'].includes(kind)) chance += plan.quality;
      if (match.minute >= 80 && kind !== 'penalty') chance += .06 * styleOf(shot, 'clutch');
      // A deep defence leaves room to shoot from distance.
      if (kind === 'long') { onTarget += -.12 + .06 * styleOf(shot, 'longshot'); chance += -.12 + .06 * styleOf(shot, 'longshot') - stopper + .015 * (3 - guard.line); }
      if (kind === 'header') { onTarget -= .05; chance += -.04 + .06 * styleOf(shot, 'aerial') - .05 * styleOf(keeper, 'commander'); }
      if (kind === 'breakaway') { onTarget += .1; chance += .1 + .06 * styleOf(shot, 'finisher') - stopper - .06 * styleOf(keeper, 'sweeper'); }
      if (kind === 'freekick') { onTarget = .4 + .08 * styleOf(shot, 'deadball'); chance = .24 + .12 * styleOf(shot, 'deadball') - stopper; }
      if (kind === 'penalty') { onTarget = .9 + .03 * styleOf(shot, 'spotkick'); chance = .82 + .06 * styleOf(shot, 'spotkick') - .08 * styleOf(keeper, 'spotsaver'); }
      onTarget = clamp(onTarget, .2, .97);
      chance = clamp(chance, .06, .95);
      // A packed defence blocks more; nobody blocks a penalty, and a free kick's wall counts as a miss.
      const block = ['penalty', 'freekick'].includes(kind) ? 0 : clamp({ open: .26, long: .3, header: .1, breakaway: .06 }[kind] + .01 * (against.def - 3) + .01 * ((styles.tackler || 0) + (styles.interceptor || 0)) + guard.block, 0, .5);
      event.xg = Math.round((1 - block) * onTarget * chance * 100) / 100;
      if (rng() < block) {
        event.type = 'block';
        event.other = choose(defenders, defendWeight, rng, [], c => (defending(c) / 70) ** 2);
        if (rng() < .42) event.corner = true;
      } else if (rng() < onTarget) {
        event.type = rng() < chance ? 'goal' : 'save';
        if (event.type === 'save') { event.other = keeperSlot; if (rng() < .3) event.corner = true; }
      } else { event.type = rng() < .14 ? 'post' : 'miss'; if (rng() < .1) event.corner = true; }
    }
    if (event.type === 'goal' && event.chain.length > 1) event.assist = event.chain[event.chain.length - 2];
    return describe(match, event, rng);
  }
  // A minute without a chance: a foul away from goal (the side with less
  // of the ball commits more of them), now and then a booking or a red card,
  // or a cross turned behind for a corner. Only cards make an event; the
  // rest is a line of commentary (match.note) and a tally for the stats.
  function loose(match, share, rng) {
    const roll = rng();
    if (roll < pace.foul) {
      const hard = team => (1 + .1 * (team.styles.enforcer || 0)) * (team.plan?.fouls ?? 1), mine = (1 - share) * hard(match.home), theirs = share * hard(match.away);
      const defName = rng() * (mine + theirs) < mine ? 'home' : 'away', sideName = defName === 'home' ? 'away' : 'home';
      const defenders = match[defName], attackers = match[sideName];
      const fouler = choose(defenders, foulWeight, rng, [], c => (1 + .5 * styleOf(c, 'enforcer')) * wary(defenders, defenders.lineup.indexOf(c)));
      const fouled = choose(attackers, passWeight, rng, [], c => 1 + .8 * styleOf(c, 'trickster') + .4 * styleOf(c, 'dribbler'));
      const enforcer = styleOf(defenders.lineup[fouler], 'enforcer');
      const event = { minute: match.minute, plus: match.plus, side: sideName, chain: [fouled], player: fouled, fouled, foul: fouler, other: null, type: 'foul', kind: 'open', xg: 0 };
      if (rng() < .001 + .003 * enforcer) caution(match, defName, fouler, event, true);
      else if (rng() < (.17 + .06 * enforcer) * wary(defenders, fouler)) caution(match, defName, fouler, event);
      if (event.booking != null || event.red != null) return describe(match, event, rng);
      match.quiet.fouls[defName === 'home' ? 0 : 1]++;
      match.note = `Foul by ${defenders.lineup[fouler]?.name || 'a defender'} on ${attackers.lineup[fouled]?.name || 'a forward'}.`;
    } else if (roll < pace.foul + pace.corner) {
      const sideName = rng() < share ? 'home' : 'away';
      match.quiet.corners[sideName === 'home' ? 0 : 1]++;
      match.next = { type: 'corner', side: sideName };
      match.note = `A cross is turned behind. Corner to ${match[sideName].name || 'them'}.`;
    }
    return null;
  }
  function playMinute(match, rng = Math.random) {
    if (match.finished) return null;
    // The clock: stoppage minutes at 45 and 90, then the next minute.
    match.added ||= [null, null];
    match.quiet ||= { fouls: [0, 0], corners: [0, 0] };
    const half = match.minute === 45 ? 0 : match.minute === 90 ? 1 : -1;
    if (half >= 0 && match.plus < (match.added[half] || 0)) match.plus++;
    else {
      if (match.minute === 45) match.next = null;
      match.minute++;
      match.plus = 0;
    }
    match.note = null;
    const m = match.mentality, lead = match.score[0] - match.score[1];
    // The computer side chases a game late on and protects a late lead.
    match.ai = match.minute > 65 && lead > 0 ? 1 : match.minute > 75 && lead < 0 ? -1 : 0;
    const ai = match.ai;
    // Who has the ball: midfield quality, numbers in the shape, and mentality.
    // A pressing side rushes a short-passing side off the ball.
    const rushed = (team, them) => team.plan && them.plan ? 1 - 2.5 * them.plan.press * Math.max(0, (team.plan.chain[0] + team.plan.chain[1]) / 2 - 1.5) / 3 : 1;
    const hold = (team, them, mood) => (form(match, team).mid * (1 + .02 * (team.shape.mid - 3))) ** 4 * (1 + .25 * mood) * (team.plan?.hold ?? 1) * rushed(team, them);
    const home = hold(match.home, match.away, m), away = hold(match.away, match.home, ai), share = home / (home + away);
    match.possession ||= [0, 0];
    match.possession[0] += share;
    match.possession[1] += 1 - share;
    // Passes: each side's tactic sets how many it plays with the ball, and
    // how many find a teammate (fewer against a press, more with the better
    // midfield).
    match.passing ||= [[0, 0], [0, 0]];
    [[match.home, match.away, share], [match.away, match.home, 1 - share]].forEach(([team, them, part], i) => {
      const plan = team.plan || balancedFx, tried = part * plan.passes;
      const acc = clamp(plan.acc + .004 * (form(match, team).mid - form(match, them).mid) - .5 * ((them.plan || balancedFx).press || 0), .5, .96);
      match.passing[i][0] += tried;
      match.passing[i][1] += tried * acc;
    });
    let event = null;
    const next = match.next;
    match.next = null;
    if (next?.type === 'corner') {
      // A corner: a header now and then (less often against a commanding
      // keeper), sometimes played short, most often cleared.
      const defName = next.side === 'home' ? 'away' : 'home', defenders = match[defName];
      const keeper = defenders.lineup[formations[defenders.formation].findIndex(([pos]) => pos === 'GK')], roll = rng();
      if (roll < .3 - .05 * styleOf(keeper, 'commander')) event = attack(match, next.side, rng, 'corner');
      else if (roll < .4) event = attack(match, next.side, rng);
      else match.note = `${defenders.lineup[choose(defenders, headWeight, rng, [], c => c.stats[5])]?.name || 'A defender'} heads the corner clear.`;
    } else if (next?.type === 'counter') event = attack(match, next.side, rng, 'counter', next.from, next.press ? 'press' : null);
    else {
      // How likely a chance is: more as legs tire (from 0.84 of the average
      // at kick-off to 1.16 at the end), more when either side attacks, and
      // more for an attacking shape against a light defence.
      const open = 1 + .14 * Math.max(m, 0) + .14 * Math.max(ai, 0) - .12 * Math.max(-m, 0) - .12 * Math.max(-ai, 0);
      const tempo = .84 + .32 * Math.min(90, match.minute) / 90;
      const volume = (team, them) => (1 + .08 * (team.shape.att - 3) - .045 * (them.shape.def - 3)) * (team.plan?.volume ?? 1) * (them.plan?.stifle ?? 1);
      const hv = share * volume(match.home, match.away), av = (1 - share) * volume(match.away, match.home);
      if (rng() < pace.attack * tempo * open * (hv + av)) event = attack(match, rng() * (hv + av) < hv ? 'home' : 'away', rng);
      else event = loose(match, share, rng);
    }
    if (event) {
      match.events.push(event);
      if (event.type === 'goal') match.score[event.side === 'home' ? 0 : 1]++;
      if (event.type === 'goal' && match.golden) match.finished = true;
      if (event.corner) match.next = { type: 'corner', side: event.side };
      else if (['tackle', 'block'].includes(event.type)) {
        // A won ball can spring a counter: more often against a light
        // defence or a side pushing forward, from a deep shape, and with
        // rapid players to run.
        const won = event.side === 'home' ? 'away' : 'home', lost = match[event.side], gain = match[won], mood = event.side === 'home' ? m : ai;
        // The manager's tactic: counter-attacking and pressing sides break
        // more often, above all against a high line.
        const plan = gain.plan || balancedFx, line = (lost.plan || balancedFx).line;
        const chance = (.1 + Math.min(.06, .02 * (gain.styles.rapid || 0))) * (1 + .1 * (3 - lost.shape.def)) * (1 + .1 * (gain.shape.def - 3)) * (1 + .4 * Math.max(0, mood)) * plan.counter * (1 + .18 * (line - 3));
        if (rng() < chance) match.next = { type: 'counter', side: won, from: event.other, press: plan.press >= .04 && event.type === 'tackle' };
      }
    }
    // Stoppage time, shown when the 45 or 90 minutes are up: a minute or
    // two in the first half and two to four in the second, plus a little
    // for goals, cards, and red cards in that half.
    if (match.plus === 0 && (match.minute === 45 || match.minute === 90)) {
      const k = match.minute === 45 ? 0 : 1;
      if (match.added[k] == null) {
        const inHalf = match.events.filter(item => k ? item.minute > 45 : item.minute <= 45), count = test => inHalf.filter(test).length;
        const extra = .5 * count(item => item.type === 'goal') + .25 * count(item => item.booking != null) + count(item => item.red != null);
        match.added[k] = Math.min(k ? 8 : 4, (k ? 2 : 1) + Math.floor(rng() * (k ? 3 : 2)) + Math.floor(extra));
      }
    }
    if (match.minute >= 90 && match.plus >= (match.added[1] ?? 0)) match.finished = true;
    return event;
  }
  // Match statistics for both sides: [home, away] for each line.
  function matchStats(match) {
    const sides = ['home', 'away'], by = (side, test) => match.events.filter(event => event.side === side && test(event));
    const against = (side, test) => match.events.filter(event => event.side !== side && test(event));
    const shots = side => by(side, event => ['goal', 'save', 'miss', 'post', 'block'].includes(event.type));
    const quiet = match.quiet || { fouls: [0, 0], corners: [0, 0] };
    const total = match.possession ? match.possession[0] + match.possession[1] : 0;
    const possession = total ? Math.round(match.possession[0] / total * 100) : 50;
    return {
      possession: [possession, 100 - possession],
      passes: (match.passing || [[0, 0], [0, 0]]).map(([tried]) => Math.round(tried)),
      accuracy: (match.passing || [[0, 0], [0, 0]]).map(([tried, done]) => tried ? Math.round(done / tried * 100) : 0),
      shots: sides.map(side => shots(side).length),
      onTarget: sides.map(side => by(side, event => ['goal', 'save'].includes(event.type)).length),
      xg: sides.map(side => Math.round(shots(side).reduce((sum, event) => sum + (event.xg || 0), 0) * 10) / 10),
      corners: sides.map((side, i) => by(side, event => event.corner).length + quiet.corners[i]),
      offsides: sides.map(side => by(side, event => event.type === 'offside').length),
      // Fouls and cards belong to the defending side.
      fouls: sides.map((side, i) => against(side, event => event.foul != null).length + quiet.fouls[i]),
      yellow: sides.map(side => against(side, event => event.booking != null).length),
      red: sides.map(side => against(side, event => event.red != null).length),
      saves: sides.map(side => against(side, event => event.type === 'save').length)
    };
  }
  // A mark out of ten for each player of one side: 6.0, plus goals, assists,
  // shots on target, saves, tackles, and blocks, minus bookings, red cards,
  // offsides, and goals conceded by the keeper and defenders, plus a little
  // for a win.
  function playerRatings(match, sideName) {
    const team = match[sideName], slots = formations[team.formation];
    const [mine, theirs] = sideName === 'home' ? match.score : [match.score[1], match.score[0]];
    const marks = team.lineup.map(card => card ? 6 + (mine > theirs ? .4 : mine < theirs ? -.3 : 0) + (card.ovr - 85) * .02 : 0);
    for (const event of match.events) {
      if (event.side === sideName) {
        if (event.type === 'goal') { marks[event.player] += 1.1; if (event.assist != null) marks[event.assist] += .7; }
        if (event.type === 'save' || event.type === 'post') marks[event.player] += .25;
        if (event.type === 'miss') marks[event.player] -= .1;
        if (event.type === 'offside') marks[event.player] -= .05;
      } else {
        if (event.type === 'save' && event.other != null) marks[event.other] += .45;
        if (['tackle', 'block'].includes(event.type) && event.other != null) marks[event.other] += .3;
        if (event.booking != null) marks[event.booking] -= .4;
        if (event.red != null) marks[event.red] -= 1.5;
        if (event.type === 'goal') slots.forEach(([pos], i) => { if (['GK', 'CB', 'RB', 'LB'].includes(pos)) marks[i] -= pos === 'GK' ? .35 : .15; });
      }
    }
    if (theirs === 0) slots.forEach(([pos], i) => { if (['GK', 'CB', 'RB', 'LB'].includes(pos)) marks[i] += pos === 'GK' ? .6 : .3; });
    return marks.map((mark, i) => team.lineup[i] ? Math.round(clamp(mark, 3, 10) * 10) / 10 : null);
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
    legend: { duplicate: 150, dissolve: 300, craft: 1200 },
    mythic: { duplicate: 300, dissolve: 600, craft: 3000 },
    galactic: { duplicate: 600, dissolve: 1200, craft: 6000 },
    cosmic: { duplicate: 1200, dissolve: 2400, craft: 12000 }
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
  // Spot-Kick takers miss and get saved less; Penalty Savers save more.
  function penaltyKick(shooter, keeper, aim, dive, rng = Math.random) {
    const finish = shooter && shooter.pos !== 'GK' ? shooter.stats[1] : 50;
    const reach = keeper && keeper.pos === 'GK' ? keeper.ovr : 45, cool = styleOf(shooter, 'spotkick') + .5 * styleOf(shooter, 'clutch'), saver = styleOf(keeper, 'spotsaver');
    if (rng() < (aim === 0 ? .03 : clamp(.09 - (finish - 75) * .003 - .015 * cool, .02, .16))) return 'miss';
    if (aim === dive) return rng() < (aim === 0 ? .82 : clamp(.58 + (reach - finish) * .012 - .05 * cool + .06 * saver, .35, .8)) ? 'save' : 'goal';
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
  // Prizes are half what they were at first; entry fees are unchanged, so a
  // semi-final exit no longer covers the fee (the cup's match coins do).
  const cups = {
    challenge: { name: 'Challenge Cup', entry: 200, prizes: { champion: 500, final: 200, semi: 100, group: 0 }, pack: 'premium', blurb: 'Select and All-Star sides close to your level.' },
    era: { name: 'Era Cup', entry: 300, prizes: { champion: 600, final: 250, semi: 130, group: 0 }, pack: 'premium', blurb: 'Seven classic nations from one era.' },
    nations: { name: 'Nations Trophy', entry: 400, prizes: { champion: 750, final: 300, semi: 150, group: 0 }, pack: 'premium', blurb: 'Classic national sides from every era, near your level.' },
    legends: { name: 'Legends Cup', entry: 800, minOvr: 85, prizes: { champion: 1500, final: 600, semi: 300, group: 0 }, pack: 'legend', blurb: 'The seven greatest classic sides. Needs an XI of OVR 85.' }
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
    const difficulty = options.difficulty || 'normal', target = clamp(myOvr + (difficultyShift[difficulty] ?? 0), 72, 116);
    let rivals;
    if (id === 'challenge') {
      // Seven different Select and All-Star sides, from a little weaker to a little stronger.
      const keys = shuffle([...regions.map(key => ['nation', key]), ...eras.map(key => ['era', key])], rng).slice(0, 7);
      rivals = [-4, -3, -2, -1, 0, 1, 2].map((delta, i) => opponent(keys[i][0], keys[i][1], clamp(target + delta, 72, 116), rng));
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
  const inMatch = s => s.type === 'match';
  const sum = (tally = {}, keys) => keys.reduce((total, key) => total + (tally[key] || 0), 0);
  const word = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || String(n);
  const demonyms = { BRA: 'Brazilian', ARG: 'Argentine', GER: 'German', ITA: 'Italian', FRA: 'French', ENG: 'English', ESP: 'Spanish', NED: 'Dutch', POR: 'Portuguese', URU: 'Uruguayan' };
  // Objective builders. `count` turns a summary (a match, an evolution, a
  // finished cup, or a completed set) into progress. Regular objectives were
  // made harder (user request, 2026-12-08): a feat is repeated (three times,
  // or twice for rare ones) and a total doubles. `old` keeps the goal before
  // that, so a save can keep the objectives it had already completed.
  const goalTask = (text, goal, count, old = goal) => ({ text, goal, count, old });
  const often = 3, rarely = 2;
  // “Win with five Brazilian players in your XI” becomes “Win 3 matches with …”.
  const winsWith = (what, rule, n = often) => goalTask(`Win ${n} matches with ${what}`, n, s => won(s) && rule(s) ? 1 : 0, 1);
  const task = {
    goals: n => goalTask(`Score ${2 * n} goals`, 2 * n, s => inMatch(s) ? s.gf : 0, n),
    wins: n => goalTask(`Win ${2 * n} matches`, 2 * n, s => won(s) ? 1 : 0, n),
    matches: n => goalTask(`Play ${2 * n} matches`, 2 * n, s => inMatch(s) ? 1 : 0, n),
    clean: n => { const goal = n === 1 ? often : 2 * n; return goalTask(`Keep ${goal} clean sheets`, goal, s => inMatch(s) && s.ga === 0 ? 1 : 0, n); },
    winBy: margin => { const n = margin >= 3 ? rarely : often; return goalTask(`Win ${n} matches by ${word(margin)} goals or more`, n, s => won(s) && s.gf - s.ga >= margin ? 1 : 0, 1); },
    scoreIn: goals => { const n = goals >= 4 ? rarely : often; return goalTask(`Score ${word(goals)} or more in ${n} wins`, n, s => won(s) && s.gf >= goals ? 1 : 0, 1); },
    hatTrick: () => goalTask(`Score ${rarely} hat-tricks`, rarely, s => inMatch(s) && s.hatTrick ? 1 : 0, 1),
    oneNil: () => goalTask(`Win ${rarely} matches 1–0`, rarely, s => won(s) && s.gf === 1 && s.ga === 0 ? 1 : 0, 1),
    shootout: () => goalTask(`Win ${rarely} penalty shootouts`, rarely, s => inMatch(s) && s.shootout === 'won' ? 1 : 0, 1),
    classic: () => goalTask(`Beat ${often} Classic sides`, often, s => won(s) && s.kind === 'classic' ? 1 : 0, 1),
    hard: () => goalTask(`Win ${often} matches on Hard`, often, s => won(s) && s.difficulty === 'hard' ? 1 : 0, 1),
    chem: value => winsWith(`${value} chemistry or more`, s => s.chem >= value),
    giant: () => goalTask(`Beat ${often} sides with a higher OVR`, often, s => won(s) && s.oppOvr > s.myOvr ? 1 : 0, 1),
    comeback: () => goalTask(`Win ${rarely} matches after going behind`, rarely, s => won(s) && s.comeback ? 1 : 0, 1),
    late: () => goalTask(`Score ${rarely} winners after 80 minutes`, rarely, s => won(s) && s.late ? 1 : 0, 1),
    assists: n => goalTask(`Make ${2 * n} assists`, 2 * n, s => inMatch(s) ? s.assists || 0 : 0, n),
    nation: (code, n) => winsWith(`${word(n)} ${demonyms[code]} players in your XI`, s => sum(s.nations, [code]) >= n),
    nationGoals: (code, n) => goalTask(`${demonyms[code]} players score ${2 * n} goals`, 2 * n, s => inMatch(s) ? sum(s.goalsNation, [code]) : 0, n),
    // “A full-back scores a goal” becomes “Full-backs score 2 goals”.
    posGoals: (positions, n, who) => { const goal = n === 1 ? rarely : 2 * n, plural = n === 1 ? `${who.slice(2, 3).toUpperCase()}${who.slice(3)}s` : who;
      return goalTask(`${plural} score ${goal} goals`, goal, s => inMatch(s) ? sum(s.goalsBy, positions) : 0, n); },
    oneNation: n => winsWith(`${word(n)} players from one nation`, s => s.topNation >= n),
    oneClub: n => winsWith(`${word(n)} players from one club`, s => s.topClub >= n),
    eras: n => winsWith(`players from ${word(n)} different eras`, s => Object.keys(s.eras || {}).length >= n),
    old: n => winsWith(`${word(n)} ’60s or ’70s players`, s => sum(s.eras, ['60s', '70s']) >= n),
    world: n => winsWith(`${word(n)} players from World nations`, s => (s.world || 0) >= n),
    twenties: n => winsWith(`${word(n)} ’20s players in your XI`, s => sum(s.eras, ['20s']) >= n),
    club: (club, n) => winsWith(`${word(n)} ${club} players in your XI`, s => sum(s.clubs, [club]) >= n),
    era: (era, n) => winsWith(`${word(n)} ${eraLabel(era)} players in your XI`, s => sum(s.eras, [era]) >= n),
    decades: (list, n) => winsWith(`${word(n)} ${list.map(eraLabel).join(' or ')} players in your XI`, s => sum(s.eras, list) >= n),
    region: (codes, n, who) => winsWith(`${word(n)} ${who} in your XI`, s => sum(s.nations, codes) >= n),
    regionGoals: (codes, n, who) => goalTask(`${who} score ${2 * n} goals`, 2 * n, s => inMatch(s) ? sum(s.goalsNation, codes) : 0, n),
    nationsCount: n => winsWith(`players from ${word(n)} nations`, s => Object.keys(s.nations || {}).length >= n),
    clubs: (list, n, who) => winsWith(`${word(n)} ${who} in your XI`, s => sum(s.clubs, list) >= n),
    worldCup: n => winsWith(`${word(n)} World Cup winners in your XI`, s => (s.worldCup || 0) >= n),
    europe: n => winsWith(`${word(n)} players from European Cup-winning sides`, s => (s.europe || 0) >= n),
    beyond: n => winsWith(`${word(n)} players from clubs outside the top 5 leagues`, s => (s.beyond || 0) >= n),
    ballon: n => winsWith(`${word(n)} Ballon d’Or winners in your XI`, s => (s.ballon || 0) >= n),
    cupWins: n => goalTask(`Win ${2 * n} cup matches`, 2 * n, s => won(s) && s.mode === 'cup' ? 1 : 0, n),
    cup: () => goalTask(`Win ${rarely} cups`, rarely, s => s.type === 'cup' && s.placing === 'champion' ? 1 : 0, 1),
    final: () => goalTask(`Reach ${rarely} cup finals`, rarely, s => s.type === 'cup' && ['champion', 'final'].includes(s.placing) ? 1 : 0, 1),
    set: () => goalTask(`Complete ${rarely} album sets`, rarely, s => s.type === 'set' ? 1 : 0, 1),
    headers: n => { const goal = n === 1 ? often : 2 * n; return goalTask(`Score ${goal} headers`, goal, s => inMatch(s) ? s.kindGoals?.header || 0 : 0, n); },
    longGoals: n => { const goal = n === 1 ? rarely : 2 * n; return goalTask(`Score ${goal} goals from long range`, goal, s => inMatch(s) ? s.kindGoals?.long || 0 : 0, n); },
    fouled: n => goalTask(`Win ${2 * n} free kicks or penalties in shooting range`, 2 * n, s => inMatch(s) ? s.fouled || 0 : 0, n),
    style: (id, n) => winsWith(`${word(n)} ${playStyleById[id].name} players in your XI`, s => (s.styles?.[id] || 0) >= n),
    evolve: () => goalTask(`Evolve ${rarely} players`, rarely, s => s.type === 'evolve' ? 1 : 0, 1),
    // Super event objectives: most need Hard, a strong club, or both.
    hardWinBy: margin => goalTask(`Win by ${word(margin)} goals or more on Hard`, 1, s => won(s) && s.difficulty === 'hard' && s.gf - s.ga >= margin ? 1 : 0),
    hardCup: () => goalTask('Win a cup on Hard', 1, s => s.type === 'cup' && s.placing === 'champion' && s.difficulty === 'hard' ? 1 : 0),
    hardClean: n => goalTask(`Keep ${word(n)} clean sheets on Hard`, n, s => inMatch(s) && s.difficulty === 'hard' && s.ga === 0 ? 1 : 0),
    hardHatTrick: () => goalTask('Score a hat-trick on Hard', 1, s => inMatch(s) && s.difficulty === 'hard' && s.hatTrick ? 1 : 0),
    hardShootout: () => goalTask('Win a penalty shootout on Hard', 1, s => inMatch(s) && s.difficulty === 'hard' && s.shootout === 'won' ? 1 : 0),
    strongWin: ovr => goalTask(`Win on Hard with an XI rated ${ovr} or more`, 1, s => won(s) && s.difficulty === 'hard' && s.myOvr >= ovr ? 1 : 0),
    challenges: n => goalTask(`Win ${word(n)} event challenges`, n, s => s.challenge ? 1 : 0)
  };
  const byRating = (a, b) => b.ovr - a.ovr || a.name.localeCompare(b.name);
  // The best free version of each matching player, highest rated first.
  const top = (free, rule, n = 8) => bestOf(card => free(card) && rule(card)).slice(0, n);
  const nationEvent = (id, name, code, blurb, extra) => ({ id, name, boost: 9, blurb, group: 'Nations',
    select: (free, n) => top(free, card => card.nation === code, n), objectives: [task.nation(code, 5), ...extra] });
  // Regions beyond the ten big nations. Every listed nation is in data.js.
  const regionCodes = {
    asia: ['AUS', 'CHN', 'IRN', 'JPN', 'KOR', 'KSA'],
    celtic: ['IRL', 'NIR', 'SCO', 'WAL'],
    nordic: ['DEN', 'FIN', 'ISL', 'NOR', 'SWE'],
    africa: ['ALG', 'CIV', 'CMR', 'EGY', 'GAB', 'GHA', 'GUI', 'LBR', 'MAR', 'MLI', 'NGA', 'RSA', 'SEN', 'TOG'],
    americas: ['CAN', 'CHI', 'COL', 'CRC', 'ECU', 'MEX', 'PAR', 'PER', 'USA'],
    eastern: ['BIH', 'BUL', 'CRO', 'CZE', 'GEO', 'GRE', 'HUN', 'POL', 'ROU', 'RUS', 'SRB', 'SVK', 'SVN', 'TCH', 'TUR', 'UKR', 'URS', 'YUG']
  };
  const regionEvent = (id, name, blurb, objectives) => ({ id, name, boost: 9, blurb, group: 'Nations',
    select: (free, n) => top(free, card => regionCodes[id].includes(card.nation), n), objectives });
  // A club event takes each player's version at that club.
  const clubEvent = (id, name, club, blurb, extra) => ({ id, name, boost: 9, blurb, group: 'Clubs',
    select: (free, n) => top(free, card => card.club === club, n), objectives: [task.club(club, 3), ...extra] });
  const eraEvent = (id, name, era, blurb, extra) => ({ id, name, boost: 9, blurb, group: 'Eras',
    select: (free, n) => top(free, card => card.era === era, n), objectives: [task.era(era, 5), ...extra] });
  // The outfield players (rated 83 or more) with the highest value of one stat.
  const statEvent = (id, name, stat, blurb, objectives) => ({ id, name, boost: 9, blurb, group: 'Specials', objectives,
    select: (free, n) => bestOf(card => free(card) && card.pos !== 'GK' && card.ovr >= 83)
      .sort((a, b) => b.stats[stat] - a.stats[stat] || b.ovr - a.ovr || a.name.localeCompare(b.name)).slice(0, n) });
  // Clubs in the five big leagues (England, Spain, Italy, Germany, France).
  // Every other club in the game counts as beyond the top 5.
  const leagueClubs = {
    ENG: ['Manchester United', 'Liverpool', 'Chelsea', 'Arsenal', 'Manchester City', 'Tottenham', 'Newcastle', 'Everton', 'Leeds United', 'West Ham',
      'Southampton', 'Crystal Palace', 'Nottingham Forest', 'Aston Villa', 'Leicester City', 'Wolves', 'Wolverhampton', 'Brighton', 'Fulham',
      'Blackburn Rovers', 'Bournemouth', 'Brentford', 'Blackpool', 'Ipswich', 'Swansea', 'Middlesbrough', 'Bolton Wanderers', 'Derby County',
      'Birmingham City', 'Portsmouth', 'Preston North End', 'Sheffield Wednesday', 'QPR', 'Sheffield United', 'Stoke City', 'Coventry City', 'Wigan'],
    ESP: ['Real Madrid', 'Barcelona', 'Atlético Madrid', 'Valencia', 'Real Sociedad', 'Sevilla', 'Deportivo', 'Athletic Club', 'Villarreal', 'Real Betis',
      'Celta Vigo', 'Zaragoza', 'Girona', 'Mallorca', 'Espanyol', 'Sporting Gijón', 'Tenerife', 'Las Palmas', 'Rayo Vallecano', 'Osasuna', 'Málaga', 'Levante'],
    ITA: ['Juventus', 'Inter', 'Milan', 'Roma', 'Napoli', 'Lazio', 'Fiorentina', 'Parma', 'Atalanta', 'Sampdoria', 'Torino', 'Cagliari', 'Udinese', 'Genoa',
      'Bologna', 'Palermo', 'Brescia', 'Verona', 'Vicenza', 'Lecce', 'Como', 'Venezia', 'Perugia'],
    GER: ['Bayern', 'Borussia Dortmund', 'Bayer Leverkusen', 'Borussia Mönchengladbach', 'Eintracht Frankfurt', 'Stuttgart', 'Hamburger SV', 'RB Leipzig',
      'Köln', 'Schalke', 'Werder Bremen', 'Wolfsburg', 'Kaiserslautern', 'Hoffenheim', 'Hertha Berlin', 'Rot-Weiss Essen', 'Nürnberg'],
    FRA: ['PSG', 'Monaco', 'Marseille', 'Lyon', 'Saint-Étienne', 'Nantes', 'Lille', 'Lille OSC', 'Reims', 'Bordeaux', 'Rennes', 'Auxerre', 'Montpellier',
      'Lens', 'Racing Paris', 'Nancy', 'Angers', 'Nice', 'Toulouse', 'Metz', 'Caen', 'Guingamp']
  };
  const top5 = new Set(Object.values(leagueClubs).flat());
  const beyondTop5 = card => !top5.has(card.club);
  // The Dutch clubs in the game, for the Eredivisie event.
  const dutchClubs = ['Ajax', 'PSV', 'Feyenoord', 'Twente', 'Heerenveen', 'FC Amsterdam'];
  const brazilClubs = ['Santos', 'Botafogo', 'Palmeiras', 'Vasco da Gama', 'Flamengo', 'Corinthians', 'Fluminense', 'Cruzeiro', 'Grêmio', 'São Paulo',
    'Atlético Mineiro', 'Internacional', 'Atlético Paranaense'];
  // European Cup and Champions League winners, by the decade of the win
  // (the ’60s also cover the ’50s).
  const europeWinners = {
    '60s': ['Real Madrid', 'Benfica', 'Milan', 'Inter', 'Celtic', 'Manchester United'],
    '70s': ['Feyenoord', 'Ajax', 'Bayern', 'Liverpool', 'Nottingham Forest'],
    '80s': ['Nottingham Forest', 'Liverpool', 'Aston Villa', 'Hamburger SV', 'Juventus', 'Steaua Bucharest', 'Porto', 'PSV', 'Milan'],
    '90s': ['Milan', 'Red Star Belgrade', 'Barcelona', 'Marseille', 'Ajax', 'Juventus', 'Borussia Dortmund', 'Real Madrid', 'Manchester United'],
    '00s': ['Real Madrid', 'Bayern', 'Milan', 'Porto', 'Liverpool', 'Barcelona', 'Manchester United'],
    '10s': ['Inter', 'Barcelona', 'Chelsea', 'Bayern', 'Real Madrid', 'Liverpool'],
    '20s': ['Bayern', 'Chelsea', 'Real Madrid', 'Manchester City', 'PSG']
  };
  const europeSide = card => (europeWinners[card.era] || []).includes(card.club);
  // World Cup winners in the game (squad members), by nation and the decade
  // of the win: 1950 to 1966 under the ’60s.
  const worldCupWinners = `
    URU 60s: Schiaffino, Obdulio Varela, Ghiggia, Míguez, Máspoli, Rodríguez Andrade, William Martínez
    GER 60s: Fritz Walter, Rahn, Morlock, Eckel, Schäfer
    BRA 60s: Pelé, Garrincha, Didi, Nílton Santos, Djalma Santos, Gilmar, Zito, Coutinho, Vavá, Zagallo, Jair da Costa, Pepe, Mauro Ramos, Bellini, Amarildo, Mengálvio
    ENG 60s: Bobby Charlton, Moore, Banks, Greaves, Hurst, Stiles, Peters, Ball, Ray Wilson, Jack Charlton, Hunt, Cohen, Armfield, Springett
    BRA 70s: Pelé, Jairzinho, Rivelino, Tostão, Gérson, Carlos Alberto, Clodoaldo, Félix, Everaldo, Brito, Piazza, Paulo César, Leão, Zé Maria
    GER 70s: Beckenbauer, Gerd Müller, Maier, Breitner, Netzer, Vogts, Heynckes, Overath, Bonhof, Hoeneß, Grabowski, Schwarzenbeck, Hölzenbein, Kleff
    ARG 70s: Kempes, Passarella, Fillol, Ardiles, Houseman, Luque, Bertoni, Gallego, Tarantini, Galván, Olguín, Norberto Alonso, Ricky Villa
    ITA 80s: Zoff, Scirea, Baresi, Paolo Rossi, Cabrini, Tardelli, Bruno Conti, Gentile, Altobelli, Bergomi, Vierchowod
    ARG 80s: Maradona, Passarella, Burruchaga, Valdano, Ruggeri, Batista, Borghi, Pumpido, Brown, Héctor Enrique, Giusti, Olarticoechea, Pasculli
    GER 90s: Matthäus, Klinsmann, Brehme, Kohler, Möller, Häßler, Köpke, Illgner, Buchwald, Riedle, Reuter, Thon
    BRA 90s: Romário, Bebeto, Dunga, Taffarel, Aldair, Mauro Silva, Leonardo, Jorginho, Márcio Santos, Zinho, Cafu, Ronaldo, Raí
    FRA 90s: Zidane, Desailly, Thuram, Deschamps, Blanc, Lizarazu, Barthez, Djorkaeff, Petit, Karembeu, Leboeuf, Dugarry, Henry, Trezeguet, Pires, Vieira
    BRA 00s: Ronaldo, Rivaldo, Ronaldinho, Roberto Carlos, Cafu, Lúcio, Gilberto Silva, Kléberson, Dida, Kaká, Belletti
    ITA 00s: Buffon, Cannavaro, Totti, Pirlo, Nesta, Del Piero, Inzaghi, Toni, Zambrotta, Gattuso, De Rossi, Camoranesi, Materazzi, Gilardino, Grosso, Perrotta, Oddo, Iaquinta, Barzagli
    ESP 10s: Iniesta, Xavi, Sergio Ramos, Busquets, David Silva, Piqué, Casillas, Puyol, Xabi Alonso, David Villa, Fàbregas, Fernando Torres, Pedro, Llorente, Albiol, Jesús Navas, Mata
    GER 10s: Neuer, Kroos, Lahm, Schweinsteiger, Özil, Thomas Müller, Hummels, Boateng, Götze, Klose, Khedira, Höwedes, Draxler, Schürrle, Podolski
    FRA 10s: Griezmann, Kanté, Mbappé, Pogba, Varane, Lloris, Matuidi, Umtiti, Giroud, Lucas Hernández, Mandanda, Pavard, Lemar, Mendy, Dembélé
    ARG 20s: Messi, Lautaro, Julián Álvarez, Emi Martínez, Mac Allister, Cristian Romero, Di María, Enzo Fernández, De Paul, Lisandro, Palacios, Rulli, Paredes, Molina, Tagliafico, Almada`;
  // Each winner's card is their best version from a decade they won it in,
  // or from the nearest decade when they have no card from it (Zoff, 1982).
  const nearestCards = wonEras => Object.entries(wonEras).filter(([key]) => careers[key]).map(([key, won]) => {
    const gap = card => Math.min(...won.map(era => Math.abs(eras.indexOf(card.era) - eras.indexOf(era))));
    const nearest = Math.min(...careers[key].map(gap));
    return careers[key].filter(card => gap(card) === nearest).sort((a, b) => b.ovr - a.ovr)[0];
  });
  const winnerEras = {};
  for (const line of worldCupWinners.trim().split('\n')) {
    const [, nation, era, list] = line.trim().match(/^([A-Z]{3}) (\d\ds): (.*)$/);
    for (const name of list.split(', ')) (winnerEras[nation + ':' + name] ||= []).push(era);
  }
  const worldCupCards = nearestCards(winnerEras);
  const worldCupWinner = card => Boolean(winnerEras[person(card)]);
  // Ballon d’Or winners, by the decade of the award (1956 to 1969 under the
  // ’60s), each written as nation and name.
  const ballonWinners = `
    60s: ENG Matthews, ARG Di Stéfano, FRA Kopa, ESP Luis Suárez, ARG Sívori, TCH Masopust, URS Yashin, SCO Law, POR Eusébio, ENG Bobby Charlton, HUN Albert, NIR Best, ITA Rivera
    70s: GER Gerd Müller, NED Cruyff, GER Beckenbauer, URS Blokhin, DEN Simonsen, ENG Keegan
    80s: GER Rummenigge, ITA Paolo Rossi, FRA Platini, URS Belanov, NED Gullit, NED Van Basten
    90s: GER Matthäus, FRA Papin, NED Van Basten, ITA Roberto Baggio, BUL Stoichkov, LBR Weah, GER Sammer, BRA Ronaldo, FRA Zidane, BRA Rivaldo
    00s: POR Figo, ENG Owen, BRA Ronaldo, CZE Nedvěd, UKR Shevchenko, BRA Ronaldinho, ITA Cannavaro, BRA Kaká, POR Cristiano Ronaldo, ARG Messi
    10s: ARG Messi, POR Cristiano Ronaldo, CRO Modrić
    20s: ARG Messi, FRA Benzema, ESP Rodri, FRA Dembélé`;
  const ballonEras = {};
  for (const line of ballonWinners.trim().split('\n')) {
    const [, era, list] = line.trim().match(/^(\d\ds): (.*)$/);
    for (const entry of list.split(', ')) (ballonEras[entry.slice(0, 3) + ':' + entry.slice(4)] ||= []).push(era);
  }
  const ballonCards = nearestCards(ballonEras);
  const ballonWinner = card => Boolean(ballonEras[person(card)]);
  // Free-kick specialists, in the order the event picks them: each one's best
  // card, wherever they played. The superstars come last, so the specialists
  // lead.
  // The seventh wave's lists. Clubs that won the treble (league, cup, and
  // European Cup), by the decade of the treble, like the European champions:
  // Celtic 1967, Ajax 1972, PSV 1988, Manchester United 1999, Barcelona 2009
  // and 2015, Inter 2010, Bayern 2013 and 2020, Manchester City 2023.
  const trebleWinners = { '60s': ['Celtic'], '70s': ['Ajax'], '80s': ['PSV'], '90s': ['Manchester United'], '00s': ['Barcelona'], '10s': ['Inter', 'Barcelona', 'Bayern'], '20s': ['Bayern', 'Manchester City'] };
  const trebleSide = card => (trebleWinners[card.era] || []).includes(card.club);
  // Each nation's best card, and each big club's best card there, highest
  // rated first; an event takes the first ones still free.
  const firstOf = (list, key) => { const seen = new Set(); return list.filter(card => !seen.has(key(card)) && seen.add(key(card))); };
  const byOvrThenName = (a, b) => b.ovr - a.ovr || a.name.localeCompare(b.name);
  const nationHeroes = firstOf(cards.slice().sort(byOvrThenName), card => card.nation);
  const clubIcons = firstOf(cards.filter(card => teamCounts[card.club] >= 12).sort(byOvrThenName), card => card.club);
  // World Cup winners at their best for a European Cup-winning side.
  const doubleCards = Object.keys(winnerEras).map(key => (careers[key] || []).filter(europeSide).sort(byOvrThenName)[0]).filter(Boolean);
  // The last version of every long career (three cards or more) that peaked
  // at 88 or more, when it came after the peak: legends in their final
  // chapter, not today's stars at their best.
  const lastDances = Object.values(careers).filter(list => list.length >= 3 && Math.max(...list.map(card => card.ovr)) >= 88)
    .map(list => list[list.length - 1]).filter(last => careers[person(last)].some(card => card.ovr > last.ovr));
  // Careers with cards in three decades or more.
  const evergreen = card => new Set(careers[person(card)].map(version => version.era)).size >= 3;
  // Smaller clubs in the five big leagues: eight cards or fewer in the game.
  const giantKiller = card => top5.has(card.club) && teamCounts[card.club] <= 8;
  // The eighth wave's builders. A nation event may join a country to the
  // ones it split from or grew out of (Yugoslavia and Serbia, say); an era
  // event may take careers that crossed from one decade into the next, each
  // player at their best in either one.
  const nationsEvent = (id, name, codes, who, blurb, extra) => ({ id, name, boost: 20, group: 'Nations', blurb,
    select: (free, n) => top(free, card => codes.includes(card.nation), n), objectives: [task.region(codes, 5, who), ...extra] });
  const spans = (card, list) => { const found = new Set(careers[person(card)].map(version => version.era)); return list.every(era => found.has(era)); };
  const decadesEvent = (id, name, list, blurb, extra) => ({ id, name, boost: 20, group: 'Eras', blurb,
    select: (free, n) => top(free, card => list.includes(card.era) && spans(card, list), n), objectives: [task.decades(list, 5), ...extra] });
  const freeKickTakers = ['BRA:Juninho', 'ENG:Beckham', 'BRA:Roberto Carlos', 'ITA:Pirlo', 'BRA:Zico', 'NED:Ronald Koeman', 'ITA:Del Piero', 'BRA:Rivelino',
    'ITA:Zola', 'BRA:Didi', 'ROU:Hagi', 'ITA:Totti', 'YUG:Mihajlović', 'BRA:Branco', 'ENG:Le Tissier', 'JPN:Shunsuke Nakamura', 'URU:Recoba', 'TUR:Çalhanoğlu',
    'BIH:Pjanić', 'FRA:Payet', 'ENG:Trippier', 'BRA:Alex', 'ARG:Dybala', 'ENG:Lampard', 'ENG:Gerrard', 'ITA:Mancini', 'FRA:Platini', 'BRA:Ronaldinho',
    'ITA:Roberto Baggio', 'BRA:Neymar', 'FRA:Henry', 'ARG:Messi', 'POR:Cristiano Ronaldo'];
  // A league event takes each player's version at a club in that league.
  // Players with one play style, the strongest at it first.
  const styleEvent = (id, name, style, blurb, objectives, extra = {}) => ({ id, name, boost: 20, group: 'Specials', blurb, objectives, ...extra,
    select: (free, n) => bestOf(card => free(card) && stylesOf(card).some(found => found.id === style))
      .sort((a, b) => playStyleById[style].score(b) - playStyleById[style].score(a) || byRating(a, b)).slice(0, n) });
  // Players at any of a list of clubs, each at their best there.
  const clubsEvent = (id, name, clubs, blurb, objectives, extra = {}) => ({ id, name, boost: 20, group: 'Clubs', blurb, objectives, ...extra,
    select: (free, n) => top(free, card => clubs.includes(card.club), n) });
  const leagueEvent = (id, name, league, code, blurb, extra) => ({ id, name, short: league, boost: 20, group: 'Leagues & Cups', blurb,
    select: (free, n) => top(free, card => leagueClubs[code].includes(card.club), n), objectives: [task.clubs(leagueClubs[code], 4, `players from ${league} clubs`), ...extra] });
  // Events are listed in this order. Each one's boost is added to its cards'
  // ratings and stats, up to the maximum rating of 120.
  const events = [
    { id: 'fame', name: 'Hall of Fame', boost: 23, group: 'Legends', blurb: 'The greatest of all time, beyond 100.',
      select: (free, n) => top(free, () => true, n),
      objectives: [task.cup(), task.set(), task.wins(10)] },
    { id: 'kings', name: 'Kings of the Era', boost: 17, group: 'Legends', blurb: 'The best player of every era, and one more.',
      select: (free, n) => {
        // First the best of each era, then the best of the rest.
        const picks = [], taken = card => picks.some(other => person(other) === person(card));
        if (n >= eras.length) for (const era of eras) { const best = top(card => free(card) && !taken(card), card => card.era === era, 1)[0]; if (best) picks.push(best); }
        return picks.concat(top(card => free(card) && !taken(card), () => true, n - picks.length));
      },
      objectives: [task.eras(5), task.final(), task.wins(6)] },
    { id: 'boot', name: 'Golden Boot', boost: 9, group: 'Positions', blurb: 'The deadliest finishers, sharper than ever.',
      select: (free, n) => top(free, card => card.pos === 'ST', n),
      objectives: [task.goals(12), task.winBy(3), task.hatTrick()] },
    { id: 'gloves', name: 'Golden Gloves', boost: 9, group: 'Positions', blurb: 'Keepers who turned shots into saves.',
      select: (free, n) => top(free, card => card.pos === 'GK', n),
      objectives: [task.clean(3), task.oneNil(), task.shootout()] },
    { id: 'captains', name: 'Captains', boost: 9, group: 'Positions', blurb: 'Leaders who held their teams together.',
      select: (free, n) => top(free, card => ['CB', 'DM', 'CM'].includes(card.pos), n),
      objectives: [task.clean(2), task.hard(), task.chem(30)] },
    { id: 'kids', name: 'Wonderkids', boost: 12, group: 'Specials', blurb: 'Future greats at the start of their careers.',
      select: (free, n) => Object.values(careers).filter(list => free(list[0]) && list.length > 1 && list[0].ovr <= 84 && Math.max(...list.map(card => card.ovr)) >= 90)
        .sort((a, b) => Math.max(...b.map(card => card.ovr)) - Math.max(...a.map(card => card.ovr)) || a[0].name.localeCompare(b[0].name)).slice(0, n).map(list => list[0]),
      objectives: [task.matches(5), task.evolve(), task.twenties(3)] },
    { id: 'derby', name: 'Derby Day', boost: 9, group: 'Specials', blurb: 'Brazil against Argentina, the fiercest rivalry.',
      select: (free, n) => ['BRA', 'ARG'].flatMap(nation => top(free, card => card.nation === nation, n / 2)),
      objectives: [task.classic(), task.oneNation(5), task.wins(3)] },
    { id: 'playmakers', name: 'Playmakers', boost: 9, group: 'Positions', blurb: 'The passers who made the game look easy.',
      select: (free, n) => bestOf(card => free(card) && ['AM', 'CM'].includes(card.pos) && card.ovr >= 86).sort((a, b) => b.stats[2] - a.stats[2] || b.ovr - a.ovr).slice(0, n),
      objectives: [task.assists(8), task.scoreIn(3), task.chem(25)] },
    { id: 'wingers', name: 'Wing Wizards', boost: 9, group: 'Positions', blurb: 'Pace and tricks down the touchline.',
      select: (free, n) => top(free, card => ['RW', 'LW'].includes(card.pos), n),
      objectives: [task.posGoals(['RW', 'LW'], 5, 'Wingers'), task.winBy(2), task.matches(4)] },
    { id: 'wall', name: 'Iron Wall', boost: 9, group: 'Positions', blurb: 'Centre-backs nobody could get past.',
      select: (free, n) => top(free, card => card.pos === 'CB', n),
      objectives: [task.clean(3), task.posGoals(['CB'], 1, 'A centre-back'), task.giant()] },
    { id: 'engines', name: 'Engine Room', boost: 9, group: 'Positions', blurb: 'Holding midfielders who ran the show.',
      select: (free, n) => top(free, card => card.pos === 'DM', n),
      objectives: [task.matches(6), task.wins(4), task.hard()] },
    { id: 'fullbacks', name: 'Flying Full-Backs', boost: 10, group: 'Positions', blurb: 'Full-backs who attacked as well as they defended.',
      select: (free, n) => top(free, card => ['RB', 'LB'].includes(card.pos), n),
      objectives: [task.posGoals(['RB', 'LB'], 1, 'A full-back'), task.assists(5), task.wins(3)] },
    nationEvent('samba', 'Samba Stars', 'BRA', 'Brazil’s flair, turned up.', [task.nationGoals('BRA', 6), task.winBy(3)]),
    nationEvent('tango', 'Tango Masters', 'ARG', 'Argentina’s artists and fighters.', [task.nationGoals('ARG', 6), task.comeback()]),
    nationEvent('steel', 'German Steel', 'GER', 'Germany never knows when it is beaten.', [task.late(), task.final()]),
    nationEvent('catenaccio', 'Catenaccio', 'ITA', 'Italy’s art of defending.', [task.clean(3), task.oneNil()]),
    nationEvent('champagne', 'Champagne Football', 'FRA', 'France at its most stylish.', [task.nationGoals('FRA', 6), task.cupWins(3)]),
    nationEvent('albion', 'Albion', 'ENG', 'England’s heroes, from 1966 on.', [task.nationGoals('ENG', 6), task.shootout()]),
    nationEvent('tiki', 'Tiki-Taka', 'ESP', 'Spain’s passing, perfected.', [task.chem(28), task.assists(8)]),
    nationEvent('orange', 'Total Football', 'NED', 'The Dutch idea that everyone does everything.', [task.scoreIn(4), task.assists(6)]),
    nationEvent('navigators', 'Navigators', 'POR', 'Portugal’s explorers of the pitch.', [task.nationGoals('POR', 6), task.hatTrick()]),
    nationEvent('garra', 'Garra Charrúa', 'URU', 'Uruguay’s fighting spirit.', [task.comeback(), task.clean(2)]),
    { id: 'world', name: 'World Stars', boost: 9, group: 'Nations', blurb: 'The best from beyond the ten big nations.',
      select: (free, n) => top(free, card => card.region === 'WLD', n),
      objectives: [task.world(5), task.giant(), task.matches(6)] },
    { id: 'retro', name: 'Golden Oldies', boost: 10, group: 'Eras', blurb: 'Heroes of the ’50s, ’60s, and ’70s.',
      select: (free, n) => top(free, card => ['60s', '70s'].includes(card.era), n),
      objectives: [task.old(5), task.goals(10), task.classic()] },
    { id: 'oneclub', name: 'One-Club Heroes', boost: 9, group: 'Specials', blurb: 'Players who gave a whole career to one club.',
      select: (free, n) => top(free, card => new Set(careers[person(card)].map(version => version.club)).size === 1 && card.ovr >= 84, n),
      objectives: [task.oneClub(3), task.clean(1), task.wins(5)] },
    // The second wave of events.
    { id: 'numberten', name: 'Number 10s', boost: 9, group: 'Positions', blurb: 'Artists who played just behind the striker.',
      select: (free, n) => top(free, card => card.pos === 'AM', n),
      objectives: [task.assists(6), task.posGoals(['AM'], 3, 'Attacking midfielders'), task.scoreIn(3)] },
    regionEvent('africa', 'African Lions', 'Power and flair from across Africa.', [task.region(regionCodes.africa, 3, 'African players'), task.regionGoals(regionCodes.africa, 4, 'African players'), task.winBy(2)]),
    regionEvent('asia', 'Asian Tigers', 'Stars from Asia and Australia.', [task.region(regionCodes.asia, 3, 'Asian or Australian players'), task.matches(5), task.goals(8)]),
    regionEvent('nordic', 'Nordic Thunder', 'Scandinavia, Finland, and Iceland.', [task.region(regionCodes.nordic, 3, 'Nordic players'), task.clean(2), task.late()]),
    regionEvent('celtic', 'Celtic Spirit', 'Scotland, Wales, and the island of Ireland.', [task.region(regionCodes.celtic, 3, 'Scottish, Welsh, or Irish players'), task.comeback(), task.clean(2)]),
    regionEvent('eastern', 'Eastern Magic', 'Wizards from the east of Europe, from the Baltic to the Bosporus.', [task.region(regionCodes.eastern, 3, 'players from the east of Europe'), task.assists(6), task.giant()]),
    regionEvent('americas', 'Las Américas', 'Chile, Colombia, Mexico, the USA, and more.', [task.region([...regionCodes.americas, 'BRA', 'ARG', 'URU'], 5, 'players from the Americas'), task.hatTrick(), task.wins(4)]),
    clubEvent('madrid', 'Los Blancos', 'Real Madrid', 'Real Madrid’s all-white royalty.', [task.cup(), task.wins(5)]),
    clubEvent('barca', 'Blaugrana', 'Barcelona', 'Barcelona in blue and claret.', [task.assists(8), task.chem(28)]),
    clubEvent('bayern', 'Bavarian Giants', 'Bayern', 'Bayern’s winning machine.', [task.scoreIn(4), task.final()]),
    clubEvent('milan', 'Rossoneri', 'Milan', 'Milan in red and black.', [task.clean(3), task.cupWins(3)]),
    clubEvent('juve', 'Bianconeri', 'Juventus', 'Juventus in black and white.', [task.oneNil(), task.clean(2)]),
    clubEvent('inter', 'Nerazzurri', 'Inter', 'Inter in black and blue.', [task.giant(), task.shootout()]),
    clubEvent('liverpool', 'Anfield Nights', 'Liverpool', 'Liverpool under the floodlights.', [task.goals(12), task.winBy(3)]),
    clubEvent('united', 'Red Devils', 'Manchester United', 'Manchester United’s never-say-die heroes.', [task.comeback(), task.late()]),
    clubEvent('ajax', 'Ajax School', 'Ajax', 'Amsterdam’s famous academy and its stars.', [task.evolve(), task.assists(6)]),
    eraEvent('eighties', '’80s Icons', '80s', 'Heroes of the 1980s.', [task.goals(10), task.classic()]),
    eraEvent('nineties', '’90s Heroes', '90s', 'Stars of the 1990s.', [task.shootout(), task.wins(4)]),
    eraEvent('millennium', 'Millennium Stars', '00s', 'The 2000s at their brightest.', [task.cupWins(3), task.assists(5)]),
    eraEvent('modern', 'Modern Greats', '10s', 'The best of the 2010s.', [task.scoreIn(3), task.chem(25)]),
    eraEvent('nextgen', 'Next Generation', '20s', 'The rising stars of the 2020s.', [task.winBy(2), task.evolve()]),
    statEvent('speed', 'Speed Demons', 0, 'The fastest players in the game.', [task.goals(10), task.late(), task.winBy(2)]),
    statEvent('magic', 'Street Magic', 3, 'Dribblers who left defenders on the floor.', [task.assists(6), task.hatTrick(), task.scoreIn(4)]),
    statEvent('power', 'Powerhouses', 5, 'Strength that won every duel.', [task.clean(2), task.giant(), task.wins(4)]),
    { id: 'globetrotters', name: 'Globetrotters', boost: 9, group: 'Specials', blurb: 'Stars who played for three clubs or more.',
      select: (free, n) => top(free, card => new Set(careers[person(card)].map(version => version.club)).size >= 3, n),
      objectives: [task.nationsCount(6), task.matches(6), task.cupWins(2)] },
    // The third wave: the top tier, with headline cards rated 120.
    { id: 'worldcup', name: 'World Cup Warriors', boost: 20, group: 'Leagues & Cups', blurb: 'Every one of them lifted the World Cup.',
      select: (free, n) => worldCupCards.filter(free).sort(byRating).slice(0, n),
      objectives: [task.worldCup(5), task.shootout(), task.cup()] },
    { id: 'europe', name: 'Champions of Europe', boost: 20, group: 'Leagues & Cups', blurb: 'The clubs that won the European Cup, in the decades they won it.',
      select: (free, n) => top(free, europeSide, n),
      objectives: [task.europe(4), task.giant(), task.cupWins(3)] },
    { id: 'brasileirao', name: 'Heroes of the Brasileirão', short: 'Brasileirão Heroes', boost: 20, group: 'Leagues & Cups', blurb: 'Legends of Brazil’s own league, from Santos to Flamengo.',
      select: (free, n) => top(free, card => brazilClubs.includes(card.club), n),
      objectives: [task.clubs(brazilClubs, 3, 'players from Brazilian clubs'), task.goals(10), task.hatTrick()] },
    { id: 'chefs', name: 'Italian Chefs', boost: 20, group: 'Nations', blurb: 'Italy’s creators, cooking up chances.',
      select: (free, n) => top(free, card => card.nation === 'ITA' && ['DM', 'CM', 'AM', 'RW', 'LW', 'ST'].includes(card.pos), n),
      objectives: [task.nation('ITA', 3), task.nationGoals('ITA', 5), task.assists(8)] },
    { id: 'beyond', name: 'Stars Beyond the Top 5', short: 'Beyond the Top 5', boost: 20, group: 'Leagues & Cups', blurb: 'Stars of the leagues outside England, Spain, Italy, Germany, and France.',
      select: (free, n) => top(free, beyondTop5, n),
      objectives: [task.beyond(4), task.matches(6), task.winBy(2)] },
    // The fourth wave, also rated up to 120.
    // Every GOAT is rated 120, so the headline is named: Pelé, the King.
    { id: 'goats', name: 'GOATs', boost: 31, group: 'Legends', headline: 'BRA:Pelé', blurb: 'The greatest ever at every position, all rated 120.',
      select: (free, n) => {
        // The best at each position, then the best of the rest.
        const picks = positions.map(pos => top(free, card => card.pos === pos, 1)[0]).filter(Boolean), taken = new Set(picks.map(person));
        return picks.concat(top(card => free(card) && !taken.has(person(card)), () => true, n - picks.length)).slice(0, n);
      },
      objectives: [task.wins(8), task.giant(), task.cup()] },
    { id: 'ballon', name: 'Ballon d’Or Stars', boost: 20, group: 'Legends', blurb: 'Winners of the Ballon d’Or, in the years they won it.',
      select: (free, n) => ballonCards.filter(free).sort(byRating).slice(0, n),
      objectives: [task.ballon(3), task.hatTrick(), task.final()] },
    { id: 'freekick', name: 'Free-Kick Kings', boost: 20, group: 'Specials', blurb: 'Dead-ball artists who bent it over the wall.',
      select: (free, n) => freeKickTakers.map(key => (careers[key] || []).filter(free).sort(byRating)[0]).filter(Boolean).slice(0, n),
      objectives: [task.goals(10), task.late(), task.giant()] },
    { id: 'magicians', name: 'Magicians', boost: 20, group: 'Specials', blurb: 'Dribblers and passers who made the ball disappear.',
      // Ranked by dribbling (counted twice) and passing.
      select: (free, n) => bestOf(card => free(card) && ['CM', 'AM', 'RW', 'LW', 'ST'].includes(card.pos) && card.ovr >= 87)
        .sort((a, b) => 2 * b.stats[3] + b.stats[2] - 2 * a.stats[3] - a.stats[2] || byRating(a, b)).slice(0, n),
      objectives: [task.assists(10), task.scoreIn(4), task.comeback()] },
    { id: 'stars', name: 'Modern Stars', boost: 20, group: 'Eras', blurb: 'Today’s superstars at their peak.',
      select: (free, n) => top(free, card => card.era === '20s', n),
      objectives: [task.era('20s', 6), task.goals(12), task.late()] },
    leagueEvent('premier', 'Premier League Legends', 'Premier League', 'ENG', 'Heroes of England’s top flight.', [task.late(), task.wins(5)]),
    leagueEvent('laliga', 'LaLiga Legends', 'LaLiga', 'ESP', 'Heroes of Spain’s top flight.', [task.assists(8), task.chem(28)]),
    leagueEvent('seriea', 'Serie A Legends', 'Serie A', 'ITA', 'Heroes of Italy’s top flight.', [task.clean(3), task.oneNil()]),
    leagueEvent('bundesliga', 'Bundesliga Legends', 'Bundesliga', 'GER', 'Heroes of Germany’s top flight.', [task.scoreIn(4), task.goals(12)]),
    leagueEvent('ligue1', 'Ligue 1 Legends', 'Ligue 1', 'FRA', 'Heroes of France’s top flight.', [task.winBy(2), task.cupWins(3)]),
    // The fifth wave, also rated up to 120: play-style specialists, El
    // Clásico, and five more clubs.
    styleEvent('tricksters', 'Tricksters', 'trickster', 'Step-overs and nutmegs that left defenders on the floor.', [task.fouled(3), task.style('trickster', 3), task.assists(8)]),
    styleEvent('aerial', 'Kings of the Air', 'aerial', 'Strikers and defenders who owned the sky.', [task.headers(1), task.style('aerial', 2), task.clean(2)], { short: 'Air Kings' }),
    styleEvent('snipers', 'Long-Range Snipers', 'longshot', 'Shots from distance that flew in.', [task.longGoals(1), task.goals(12), task.late()], { short: 'Snipers' }),
    clubsEvent('clasico', 'El Clásico', ['Real Madrid', 'Barcelona'], 'Real Madrid against Barcelona, the biggest club rivalry.', [task.clubs(['Real Madrid', 'Barcelona'], 4, 'Real Madrid or Barcelona players'), task.giant(), task.scoreIn(3)]),
    clubsEvent('chelsea', 'Chelsea Legends', ['Chelsea'], 'The best to wear the blue of west London.', [task.club('Chelsea', 3), task.clean(3), task.cupWins(3)]),
    clubsEvent('arsenal', 'Arsenal Legends', ['Arsenal'], 'North London’s finest, from Highbury to the Emirates.', [task.club('Arsenal', 3), task.assists(8), task.winBy(2)]),
    clubsEvent('city', 'Manchester City Legends', ['Manchester City'], 'Sky blue heroes of Manchester.', [task.club('Manchester City', 3), task.goals(12), task.chem(28)], { short: 'City Legends' }),
    clubsEvent('psg', 'PSG Legends', ['PSG'], 'Stars of the Parc des Princes.', [task.club('PSG', 3), task.nationsCount(6), task.hatTrick()]),
    clubsEvent('dortmund', 'Dortmund Legends', ['Borussia Dortmund'], 'Heroes in front of the Yellow Wall.', [task.club('Borussia Dortmund', 3), task.comeback(), task.scoreIn(4)]),
    clubsEvent('giants', 'Portuguese Giants', ['Benfica', 'Porto', 'Sporting CP'], 'Benfica, Porto, and Sporting, Portugal’s big three.', [task.clubs(['Benfica', 'Porto', 'Sporting CP'], 3, 'Benfica, Porto, or Sporting players'), task.shootout(), task.wins(5)]),
    // The sixth wave, also rated up to 120: six more play styles, two
    // derbies, three clubs, and the Dutch league.
    styleEvent('poachers', 'Fox in the Box', 'poacher', 'Strikers who were always in the right place.', [task.style('poacher', 2), task.posGoals(['ST'], 8, 'Strikers'), task.hatTrick()], { short: 'Fox in the Box' }),
    styleEvent('clutch', 'Big-Game Players', 'clutch', 'Stars who stepped up when it mattered most.', [task.late(), task.comeback(), task.final()], { short: 'Big Game' }),
    styleEvent('enforcers', 'Hard Men', 'enforcer', 'Enforcers nobody wanted to face.', [task.style('enforcer', 2), task.clean(2), task.hard()]),
    styleEvent('crossers', 'Crossing Masters', 'crosser', 'Wide players who whipped in the perfect cross.', [task.style('crosser', 2), task.headers(2), task.assists(8)], { short: 'Crossers' }),
    styleEvent('penalties', 'Twelve Yards', 'spotkick', 'Penalty takers with ice in their veins.', [task.style('spotkick', 3), task.fouled(3), task.shootout()]),
    styleEvent('ballwinners', 'Ball Winners', 'tackler', 'Tacklers who won the ball back, every time.', [task.style('tackler', 3), task.clean(3), task.oneNil()]),
    clubsEvent('spurs', 'Spurs Legends', ['Tottenham'], 'The best of Tottenham, from White Hart Lane on.', [task.club('Tottenham', 3), task.scoreIn(3), task.late()]),
    clubsEvent('atletico', 'Atlético Legends', ['Atlético Madrid'], 'Madrid’s red and white fighters.', [task.club('Atlético Madrid', 3), task.oneNil(), task.comeback()]),
    clubsEvent('rome', 'Derby della Capitale', ['Roma', 'Lazio'], 'Roma against Lazio, the derby of the Eternal City.', [task.clubs(['Roma', 'Lazio'], 3, 'Roma or Lazio players'), task.winBy(2), task.shootout()], { short: 'Rome Derby' }),
    clubsEvent('superclasico', 'Superclásico', ['Boca Juniors', 'River Plate'], 'Boca against River, Buenos Aires split in two.', [task.clubs(['Boca Juniors', 'River Plate'], 3, 'Boca or River players'), task.giant(), task.hatTrick()]),
    clubsEvent('napoli', 'Napoli Legends', ['Napoli'], 'The heroes of Naples, in sky blue.', [task.club('Napoli', 3), task.goals(12), task.cupWins(3)]),
    clubsEvent('eredivisie', 'Eredivisie Legends', dutchClubs, 'Heroes of the Dutch top flight.', [task.clubs(dutchClubs, 4, 'players from Dutch clubs'), task.assists(8), task.scoreIn(4)], { group: 'Leagues & Cups', short: 'Eredivisie' }),
    // The seventh wave, also rated up to 120: six more Legends events and
    // six more Specials.
    { id: 'treble', name: 'Treble Winners', boost: 20, group: 'Legends', blurb: 'League, cup, and Europe, all in one season.',
      select: (free, n) => top(free, trebleSide, n),
      objectives: [task.cup(), task.cupWins(5), task.europe(3)] },
    { id: 'heroes', name: 'National Heroes', boost: 20, group: 'Legends', blurb: 'One hero for each nation, from Brazil to Liberia.',
      select: (free, n) => nationHeroes.filter(free).slice(0, n),
      objectives: [task.nationsCount(6), task.oneNation(5), task.wins(6)] },
    { id: 'icons', name: 'Club Icons', boost: 20, group: 'Legends', blurb: 'The best ever to play for each of the great clubs.',
      select: (free, n) => clubIcons.filter(free).slice(0, n),
      objectives: [task.oneClub(3), task.giant(), task.wins(6)] },
    { id: 'doubles', name: 'Double Champions', boost: 20, group: 'Legends', blurb: 'World champions who also won the European Cup.',
      select: (free, n) => doubleCards.filter(free).sort(byOvrThenName).slice(0, n),
      objectives: [task.worldCup(3), task.europe(3), task.cup()] },
    { id: 'uncrowned', name: 'Uncrowned Kings', boost: 20, group: 'Legends', blurb: 'No World Cup, no Ballon d’Or, still great.',
      select: (free, n) => top(free, card => !worldCupWinner(card) && !ballonWinner(card), n),
      objectives: [task.giant(), task.hard(), task.final()] },
    { id: 'lastdance', name: 'The Last Dance', boost: 20, group: 'Legends', blurb: 'Legends in the final chapter of long careers.',
      select: (free, n) => lastDances.filter(free).sort(byOvrThenName).slice(0, n),
      objectives: [task.comeback(), task.final(), task.matches(8)], short: 'Last Dance' },
    styleEvent('leaders', 'Born Leaders', 'leader', 'Voices that organised a whole team.', [task.style('leader', 2), task.comeback(), task.hard()]),
    styleEvent('sweepers', 'Sweeper Keepers', 'sweeper', 'Keepers who rushed out to play as an extra defender.', [task.clean(3), task.oneNil(), task.shootout()]),
    styleEvent('boxtobox', 'Box to Box', 'engine', 'Midfielders who covered every blade of grass.', [task.style('engine', 3), task.matches(6), task.scoreIn(3)]),
    styleEvent('readers', 'Readers of the Game', 'interceptor', 'Defenders who saw the pass before it was made.', [task.style('interceptor', 3), task.clean(2), task.giant()], { short: 'Readers' }),
    { id: 'evergreens', name: 'Evergreens', boost: 20, group: 'Specials', blurb: 'Careers that ran across three decades or more.',
      select: (free, n) => top(free, evergreen, n),
      objectives: [task.eras(5), task.late(), task.wins(5)] },
    { id: 'giantkillers', name: 'Giant Killers', boost: 20, group: 'Specials', blurb: 'Stars of the smaller clubs in the big five leagues.',
      select: (free, n) => top(free, giantKiller, n),
      objectives: [task.giant(), task.oneNil(), task.winBy(2)] },
    // The eighth wave, also rated up to 120: eight more nations and six more
    // eras.
    nationsEvent('belgium', 'Belgian Diamonds', ['BEL'], 'Belgian players', 'Belgium’s finest, cut and polished.', [task.regionGoals(['BEL'], 5, 'Belgian players'), task.assists(6)]),
    nationsEvent('croatia', 'Vatreni', ['CRO'], 'Croatian players', 'Croatia’s fiery heroes in red and white checks.', [task.shootout(), task.final()]),
    nationsEvent('denmark', 'Danish Dynamite', ['DEN'], 'Danish players', 'Denmark’s explosive talents.', [task.scoreIn(4), task.giant()]),
    nationsEvent('scotland', 'Tartan Army', ['SCO'], 'Scottish players', 'Scotland’s finest, with a roar behind them.', [task.comeback(), task.headers(2)]),
    nationsEvent('poland', 'White Eagles', ['POL'], 'Polish players', 'Poland’s high-flyers, from Lato to Lewandowski.', [task.regionGoals(['POL'], 6, 'Polish players'), task.hatTrick()]),
    nationsEvent('yugoslavia', 'Balkan Maestros', ['YUG', 'SRB'], 'Yugoslav or Serbian players', 'Yugoslavia and Serbia, once called Europe’s Brazil.', [task.assists(8), task.longGoals(1)]),
    nationsEvent('soviet', 'Soviet School', ['URS', 'RUS', 'UKR'], 'Soviet, Russian, or Ukrainian players', 'The USSR, Russia, and Ukraine, from Yashin on.', [task.clean(3), task.goals(12)]),
    nationsEvent('czech', 'Czech Mates', ['TCH', 'CZE', 'SVK'], 'Czech or Slovak players', 'Czechoslovakia, then Czechia and Slovakia.', [task.shootout(), task.winBy(2)]),
    { id: 'fifties', name: 'Fabulous Fifties', boost: 20, group: 'Eras', blurb: 'Pioneers who starred before 1960.',
      select: (free, n) => top(free, card => card.year < 1960, n),
      objectives: [task.era('60s', 5), task.classic(), task.headers(1)] },
    { ...eraEvent('sixties', 'Swinging Sixties', '60s', 'The stars of the 1960s.', [task.hatTrick(), task.clean(2)]), boost: 20 },
    { ...eraEvent('seventies', 'Groovy Seventies', '70s', 'Long hair, short shorts, big talent.', [task.scoreIn(4), task.assists(6)]), boost: 20 },
    decadesEvent('mixtape', 'Mixtape', ['70s', '80s'], 'Careers that ran from the ’70s into the ’80s.', [task.comeback(), task.goals(12)]),
    decadesEvent('y2k', 'Y2K', ['90s', '00s'], 'Careers that crossed into the new millennium.', [task.cupWins(3), task.late()]),
    decadesEvent('thennow', 'Then and Now', ['10s', '20s'], 'Stars of both the 2010s and the 2020s.', [task.evolve(), task.winBy(2)])
  ];
  // ---- Super events ----
  // Three events above all the rest. Their three cards each are Cosmic, rated
  // 123, 126, and 130, beyond every other card, and only their challenges pay
  // them: no pack, draft, or market holds one. Their objectives need Hard, a
  // strong club, or both. The challenge is three rounds, each a match against
  // a side stronger than the club, always on Hard, with its own twist; each
  // round won pays the next card (`players`, in order), the last one a 130.
  // A lost round can be played again.
  const superEvents = [
    { id: 'immortals', name: 'Immortals', group: 'Super', super: true, blurb: 'Three rounds against the greatest sides ever. The prize: Pelé 130.',
      players: ['NED:Cruyff', 'ARG:Maradona', 'BRA:Pelé'], ratings: [123, 126, 130],
      rounds: [['level', 'win'], ['full', 'three'], ['behind', 'win']],
      objectives: [task.challenges(5), task.hardCup(), task.hardWinBy(4)] },
    { id: 'titans', name: 'Titans', group: 'Super', super: true, blurb: 'The modern game’s giants, beyond 120. The prize: Messi 130.',
      players: ['FRA:Mbappé', 'POR:Cristiano Ronaldo', 'ARG:Messi'], ratings: [123, 126, 130],
      rounds: [['knockout', 'win'], ['second', 'two'], ['full', 'brace']],
      objectives: [task.strongWin(112), task.hardHatTrick(), task.challenges(8)] },
    { id: 'guardians', name: 'Guardians', group: 'Super', super: true, blurb: 'The wall nobody broke. The prize: Yashin 130.',
      players: ['ITA:Maldini', 'GER:Beckenbauer', 'URS:Yashin'], ratings: [123, 126, 130],
      rounds: [['level', 'clean'], ['second', 'clean'], ['full', 'clean']],
      objectives: [task.hardClean(5), task.hardShootout(), task.challenges(5)] }
  ];
  events.push(...superEvents);
  // The best version of each matching player, highest rated first.
  function bestOf(rule) {
    const best = {};
    for (const card of cards) if (rule(card) && (!best[person(card)] || card.ovr > best[person(card)].ovr)) best[person(card)] = card;
    return Object.values(best).sort((a, b) => b.ovr - a.ovr || a.name.localeCompare(b.name));
  }
  const eventById = Object.fromEntries(events.map(event => [event.id, event]));
  // Players are picked in waves, in this order, and each event skips players
  // an earlier one took, so every event brings different people. A new wave
  // only picks after every earlier wave is done, so the event cards a club
  // already owns keep their ids. Wonderkids are early versions, so they may
  // share a player with another event. The first two waves pick in two
  // passes (eight cards each, then four more each); an event's headline is
  // the best of its first eight, so it never changes.
  // The third wave may bring back players from earlier events (a World Cup
  // event without Pelé would be odd), but no player is in two of its events.
  // It picks one card per event in turn, twelve times, so the stars are
  // shared out, and its headlines are the best of all twelve.
  // The fourth wave works the same way, but the GOATs pick alone first and
  // the other nine events may bring the same players back. The fifth, sixth,
  // and seventh waves work like the third, except that in the seventh Born
  // Leaders and then Evergreens pick alone first, like the GOATs: only 15
  // players lead and 17 careers span three decades, too few to share.
  const waves = [
    { ids: ['fame', 'boot', 'gloves', 'captains', 'derby', 'kings', 'retro', 'samba', 'tango', 'steel', 'catenaccio', 'champagne', 'albion', 'tiki', 'orange', 'navigators', 'garra', 'world', 'playmakers', 'wingers', 'wall', 'engines', 'fullbacks', 'oneclub', 'kids'], passes: [8, 4], head: 1 },
    { ids: ['asia', 'celtic', 'nordic', 'africa', 'americas', 'eastern', 'madrid', 'barca', 'bayern', 'milan', 'juve', 'inter', 'liverpool', 'united', 'ajax', 'numberten', 'speed', 'magic', 'power', 'globetrotters', 'eighties', 'nineties', 'millennium', 'modern', 'nextgen'], passes: [8, 4], head: 1 },
    { ids: ['worldcup', 'europe', 'brasileirao', 'chefs', 'beyond'], passes: Array(12).fill(1), head: 12, fresh: true },
    { ids: ['goats'], passes: [12], head: 1, fresh: true, rise: 2 },
    { ids: ['ballon', 'freekick', 'magicians', 'stars', 'premier', 'laliga', 'seriea', 'bundesliga', 'ligue1'], passes: Array(12).fill(1), head: 12, fresh: true },
    { ids: ['tricksters', 'aerial', 'snipers', 'clasico', 'chelsea', 'arsenal', 'city', 'psg', 'dortmund', 'giants'], passes: Array(12).fill(1), head: 12, fresh: true },
    { ids: ['poachers', 'clutch', 'enforcers', 'crossers', 'penalties', 'ballwinners', 'spurs', 'atletico', 'rome', 'superclasico', 'napoli', 'eredivisie'], passes: Array(12).fill(1), head: 12, fresh: true },
    { ids: ['leaders'], passes: [12], head: 1, fresh: true },
    { ids: ['evergreens'], passes: [12], head: 1, fresh: true },
    { ids: ['sweepers', 'doubles', 'treble', 'lastdance', 'giantkillers', 'readers', 'boxtobox', 'icons', 'heroes', 'uncrowned'], passes: Array(12).fill(1), head: 12, fresh: true },
    { ids: ['fifties'], passes: [12], head: 1, fresh: true },
    { ids: ['belgium', 'croatia', 'denmark', 'scotland', 'poland', 'yugoslavia', 'soviet', 'czech'], passes: Array(12).fill(1), head: 12, fresh: true },
    { ids: ['mixtape', 'sixties', 'seventies', 'y2k', 'thennow'], passes: Array(12).fill(1), head: 12, fresh: true }
  ];
  const pickOrder = waves.flatMap(wave => wave.ids);
  // Every event's best card reaches at least 110 (Galactic); in the third
  // and fourth waves, 120. All of an event's cards share its boost.
  const specials = [], eventCards = {}, used = new Set(), picked = {}, firstPass = {};
  for (const wave of waves) {
    const taken = wave.fresh ? new Set() : used;
    wave.passes.forEach((n, pass) => {
      for (const id of wave.ids) {
        const own = new Set((picked[id] || []).map(person));
        const list = eventById[id].select(card => !own.has(person(card)) && (id === 'kids' || !taken.has(person(card))), n);
        if (id !== 'kids') list.forEach(card => { taken.add(person(card)); used.add(person(card)); });
        (picked[id] ||= []).push(...list);
      }
      if (pass === wave.head - 1) for (const id of wave.ids) firstPass[id] = picked[id].length;
    });
    // Packs from the third and fourth waves cost twice as much: their cards are Galactic.
    // A wave's rise makes its draft dearer again (the GOATs draft costs
    // double, at the user's request); tierCost keeps what duplicates pay.
    for (const id of wave.ids) {
      const tierCost = wave.fresh ? eventPack.cost * 2 : eventPack.cost;
      Object.assign(eventById[id], { floor: wave.fresh ? eventMax : 110, tierCost, packCost: tierCost * (wave.rise || 1) });
    }
  }
  for (const id of pickOrder) {
    const event = eventById[id];
    event.boost = Math.max(event.boost, event.floor - Math.max(...picked[id].map(card => card.ovr)));
    const made = picked[id].map(base => {
      const ovr = Math.min(eventMax, base.ovr + event.boost);
      const card = { ...base, id: `ev-${event.id}-${base.id}`, base: base.id, special: event.id, ovr, rarity: rarityOf(ovr).id, stats: base.stats.map(value => Math.min(eventMax, value + event.boost)) };
      byId[card.id] = card;
      specials.push(card);
      return card;
    });
    // The headline (the challenge's prize) comes first; the rest follow by rating.
    const headline = made.find(card => person(card) === event.headline) || made.slice(0, firstPass[id]).sort(byRating)[0];
    eventCards[event.id] = [headline, ...made.filter(card => card !== headline).sort(byRating)];
  }
  // Regular cards play two above their listed ratings, stats too (up to 99),
  // which keeps them a little closer to event cards. The lift comes after
  // the events have picked their players, so every event keeps the same
  // cards, and each event's boost drops by two to match: event cards keep
  // their ratings. Play styles are settled first, from the listed stats, so
  // no card gains or loses a style.
  for (const card of specials.concat(cards)) stylesOf(card);
  for (const card of cards) {
    card.ovr += regularLift;
    card.stats = card.stats.map(value => Math.min(99, value + regularLift));
  }
  for (const event of events) if (!event.super) event.boost -= regularLift;
  // Super event cards come from each player's best version, raised to the
  // event's ratings, stats too (up to 130). They keep the base card's play
  // styles, as plus styles. The headline (the 130) comes first, like every
  // event's.
  for (const event of superEvents) {
    const made = event.players.map((key, i) => {
      const base = bestOf(card => person(card) === key)[0], ovr = event.ratings[i];
      const card = { ...base, id: `ev-${event.id}-${base.id}`, base: base.id, special: event.id, ovr, rarity: rarityOf(ovr).id, stats: base.stats.map(value => Math.min(maxOvr, value + ovr - base.ovr)) };
      styleCache[card.id] = stylesOf(base).map(style => ({ id: style.id, plus: true }));
      byId[card.id] = card;
      specials.push(card);
      return card;
    });
    event.boost = made[2].ovr - byId[made[2].base].ovr;
    eventCards[event.id] = made.slice().reverse();
  }
  // The card each round of a Super challenge pays: 123, 126, then 130.
  const superPrize = (id, round) => eventCards[id][2 - round];
  // Event cards that packs may hold: all but each event's headline card,
  // which only its challenge pays, and no Super card.
  const packSpecials = specials.filter(card => !eventById[card.special].super && eventCards[card.special][0] !== card);
  // A regular event's objectives count only while the club has joined it,
  // and only on Normal or Hard: a club may join `eventSlots` at once. Super
  // events always count; their objectives need Hard anyway.
  const eventSlots = 3;
  const eventCounts = (event, summary, joined) => event.super || ((!joined || joined.includes(event.id)) && summary.difficulty !== 'easy');
  // Adds a summary (a match, an evolution, a finished cup, or a finished set)
  // to the objectives of the events it counts for (every event when `joined`
  // is left out); returns the objectives it completes.
  function applyObjectives(progress, summary, joined = null) {
    const done = [];
    for (const event of events) {
      if (!eventCounts(event, summary, joined)) continue;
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
  // ---- Challenge twists ----
  // Every event's challenge plays out its own way: a setup (how the match
  // starts) and a goal (what the win must include). Hard twists face a
  // weaker XI (`twistEdges`, below) so each stays winnable.
  const twistSetups = {
    full: { text: 'A full 90 minutes from 0–0', short: '90 minutes' },
    behind: { text: 'Kick off a goal down', short: '0–1 from kick-off', score: [0, 1] },
    late: { text: '0–1 down with 30 minutes left', short: '0–1 at 60′', minute: 60, score: [0, 1] },
    halftime: { text: '0–2 down at half-time', short: '0–2 at half-time', minute: 45, score: [0, 2] },
    istanbul: { text: '0–3 down at half-time; a draw goes to penalties', short: '0–3 at half-time', minute: 45, score: [0, 3], knockout: true },
    stoppage: { text: '0–1 down with 10 minutes left; a draw goes to penalties', short: '0–1 at 80′', minute: 80, score: [0, 1], knockout: true },
    lead: { text: '1–0 up with 30 minutes left', short: '1–0 at 60′', minute: 60, score: [1, 0] },
    second: { text: 'The second half only, from 0–0', short: 'Second half', minute: 45 },
    level: { text: '1–1 with 20 minutes left', short: '1–1 at 70′', minute: 70, score: [1, 1] },
    blitz: { text: 'The last 15 minutes from 0–0; a draw goes to penalties', short: 'Last 15′', minute: 75, knockout: true },
    knockout: { text: 'A draw goes to penalties', short: 'Knockout', knockout: true },
    golden: { text: 'Golden goal: the first goal wins, and penalties if there is none', short: 'Golden goal', golden: true, knockout: true },
    pens: { text: 'Straight to penalties', short: 'Penalties', minute: 90, pens: true, knockout: true }
  };
  const kinds = (s, ...list) => list.reduce((sum, kind) => sum + (s.kindGoals?.[kind] || 0), 0);
  // Goals of one kind name the play styles that make them likelier, so the
  // challenge page can say how many of the XI help.
  const helped = (goal, ids) => ({ ...goal, helps: ids, aids: card => stylesOf(card).some(style => ids.includes(style.id)) });
  const twistGoals = {
    win: { text: 'Win the match', short: 'Win', test: () => true },
    margin: { text: 'Win by two goals or more', short: 'Win by two', test: s => s.gf - s.ga >= 2 },
    clean: { text: 'Win without conceding', short: 'Clean sheet', test: s => s.ga === s.start[1] },
    three: { text: 'Win with three goals or more', short: 'Score three', test: s => s.gf >= 3 },
    onenil: { text: 'Win 1–0', short: 'Win 1–0', test: s => s.gf === 1 && s.ga === 0 },
    header: helped({ text: 'Win with a headed goal', short: 'Header', test: s => kinds(s, 'header') > 0 }, ['aerial', 'crosser']),
    long: helped({ text: 'Win with a goal from long range', short: 'Long range', test: s => kinds(s, 'long') > 0 }, ['longshot']),
    breakaway: helped({ text: 'Win with a goal on the break', short: 'On the break', test: s => kinds(s, 'breakaway') > 0 }, ['rapid']),
    winner: { text: 'Score the winner after 80 minutes', short: 'Late winner', test: s => s.late },
    two: { text: 'Win with two different scorers', short: 'Two scorers', test: s => new Set(s.scorers.map(person)).size >= 2 },
    brace: { text: 'Win with one player scoring twice', short: 'A brace', test: s => s.topScorer >= 2 },
    assists: { text: 'Win with two assisted goals', short: 'Two assists', test: s => s.assists >= 2 },
    eras: { text: 'Win with scorers from two different eras', short: 'Two eras score', test: s => new Set(s.scorers.map(card => card.era)).size >= 2 },
    nations: { text: 'Win with scorers from two different nations', short: 'Two nations score', test: s => new Set(s.scorers.map(card => card.nation)).size >= 2 },
    nomiss: helped({ text: 'Win without missing a kick', short: 'No misses', test: (s, pens) => Boolean(pens) && pens.kicks.every(kick => kick.side !== 'home' || kick.result === 'goal') }, ['spotkick']),
    save: helped({ text: 'Win with a save from your keeper', short: 'Keeper save', test: (s, pens) => Boolean(pens) && pens.kicks.some(kick => kick.side === 'away' && kick.result === 'save') }, ['spotsaver'])
  };
  // A goal or an assist from a kind of player.
  const bare = who => who.replace(/^an? /, '').replace(/^./, ch => ch.toUpperCase());
  const scorer = (who, test) => ({ text: `Win with a goal from ${who}`, short: `${bare(who)} scores`, test: s => s.scorers.some(test), fits: test });
  const assister = (who, test) => ({ text: `Win with an assist from ${who}`, short: `${bare(who)} assists`, test: s => s.assisters.some(test), fits: test });
  const fromNations = (codes, who) => scorer(who, card => codes.includes(card.nation));
  const fromClubs = (clubs, who) => scorer(who, card => clubs.includes(card.club));
  const fromEras = (list, who) => scorer(who, card => list.includes(card.era));
  const fromPositions = (list, who) => scorer(who, card => list.includes(card.pos));
  const fromStyle = (style, who) => scorer(who, card => stylesOf(card).some(found => found.id === style));
  const challengeTwists = {
    fame: ['full', 'two'], kings: ['full', 'eras'], goats: ['behind', 'brace'], ballon: ['golden', scorer('a Ballon d’Or winner', ballonWinner)],
    treble: ['full', 'three'], heroes: ['full', 'nations'], icons: ['level', 'win'], doubles: ['full', 'brace'], uncrowned: ['halftime', 'win'], lastdance: ['blitz', 'win'],
    boot: ['behind', 'three'], gloves: ['pens', 'save'], captains: ['knockout', 'win'], playmakers: ['full', 'assists'],
    wingers: ['second', fromPositions(['RW', 'LW'], 'a winger')], wall: ['lead', 'clean'], engines: ['full', fromPositions(['CM', 'DM'], 'a central midfielder')],
    fullbacks: ['full', assister('a full-back', card => ['RB', 'LB'].includes(card.pos))], numberten: ['level', fromPositions(['AM'], 'an attacking midfielder')],
    samba: ['second', fromNations(['BRA'], 'a Brazilian')], tango: ['behind', fromNations(['ARG'], 'an Argentine')], steel: ['level', 'winner'],
    catenaccio: ['full', 'clean'], champagne: ['golden', fromNations(['FRA'], 'a French player')], albion: ['full', 'header'], tiki: ['second', 'assists'],
    orange: ['behind', 'two'], navigators: ['lead', fromNations(['POR'], 'a Portuguese player')], garra: ['late', 'win'],
    world: ['full', scorer('a player from a World nation', card => card.region === 'WLD')], africa: ['knockout', fromNations(regionCodes.africa, 'an African player')],
    asia: ['full', fromNations(regionCodes.asia, 'an Asian or Australian player')], nordic: ['level', fromNations(regionCodes.nordic, 'a Nordic player')],
    celtic: ['behind', fromNations(regionCodes.celtic, 'a Scottish, Welsh, or Irish player')], eastern: ['second', fromNations(regionCodes.eastern, 'a player from the east of Europe')],
    americas: ['full', fromNations(regionCodes.americas, 'a player from the Americas')], chefs: ['lead', fromNations(['ITA'], 'an Italian')],
    belgium: ['golden', fromNations(['BEL'], 'a Belgian')], croatia: ['knockout', fromNations(['CRO'], 'a Croatian')], denmark: ['full', fromNations(['DEN'], 'a Dane')],
    scotland: ['knockout', 'header'], poland: ['full', fromNations(['POL'], 'a Polish player')], yugoslavia: ['second', 'long'], soviet: ['knockout', 'clean'], czech: ['pens', 'nomiss'],
    madrid: ['knockout', fromClubs(['Real Madrid'], 'a Real Madrid player')], barca: ['second', fromClubs(['Barcelona'], 'a Barcelona player')], bayern: ['lead', 'three'],
    milan: ['full', fromClubs(['Milan'], 'a Milan player')], juve: ['second', 'clean'], inter: ['lead', fromClubs(['Inter'], 'an Inter player')],
    liverpool: ['istanbul', 'win'], united: ['stoppage', 'win'], ajax: ['second', 'two'], clasico: ['level', fromClubs(['Real Madrid', 'Barcelona'], 'a Real Madrid or Barcelona player')],
    chelsea: ['full', fromClubs(['Chelsea'], 'a Chelsea player')], arsenal: ['behind', fromClubs(['Arsenal'], 'an Arsenal player')], city: ['full', fromClubs(['Manchester City'], 'a Manchester City player')],
    psg: ['golden', fromClubs(['PSG'], 'a PSG player')], dortmund: ['behind', fromClubs(['Borussia Dortmund'], 'a Dortmund player')],
    giants: ['knockout', fromClubs(['Benfica', 'Porto', 'Sporting CP'], 'a Benfica, Porto, or Sporting player')], spurs: ['full', fromClubs(['Tottenham'], 'a Tottenham player')],
    atletico: ['golden', 'win'], rome: ['behind', fromClubs(['Roma', 'Lazio'], 'a Roma or Lazio player')], superclasico: ['knockout', fromClubs(['Boca Juniors', 'River Plate'], 'a Boca or River player')],
    napoli: ['second', fromClubs(['Napoli'], 'a Napoli player')],
    retro: ['level', fromEras(['60s', '70s'], 'a ’60s or ’70s player')], eighties: ['full', fromEras(['80s'], 'an ’80s player')], nineties: ['knockout', fromEras(['90s'], 'a ’90s player')],
    millennium: ['second', fromEras(['00s'], 'an ’00s player')], modern: ['lead', fromEras(['10s'], 'a ’10s player')], nextgen: ['behind', fromEras(['20s'], 'a ’20s player')],
    stars: ['full', fromEras(['20s'], 'a ’20s player')], fifties: ['golden', scorer('a player from before 1960', card => card.year < 1960)], sixties: ['full', fromEras(['60s'], 'a ’60s player')],
    seventies: ['second', fromEras(['70s'], 'a ’70s player')], mixtape: ['behind', fromEras(['70s', '80s'], 'a ’70s or ’80s player')], y2k: ['late', fromEras(['90s', '00s'], 'a ’90s or ’00s player')],
    thennow: ['knockout', fromEras(['10s', '20s'], 'a ’10s or ’20s player')],
    kids: ['blitz', fromEras(['20s'], 'a ’20s player')], derby: ['behind', 'win'], oneclub: ['lead', 'win'], speed: ['full', 'breakaway'],
    magic: ['full', fromStyle('dribbler', 'a Dribbler')], power: ['full', 'margin'], globetrotters: ['second', 'nations'],
    freekick: ['full', fromStyle('deadball', 'a Dead Ball player')], magicians: ['behind', 'assists'], tricksters: ['full', fromStyle('trickster', 'a Trickster')], aerial: ['golden', 'header'], snipers: ['full', 'long'],
    poachers: ['late', fromPositions(['ST'], 'a striker')], clutch: ['blitz', 'winner'], enforcers: ['lead', 'margin'], crossers: ['knockout', 'assists'], penalties: ['pens', 'win'],
    ballwinners: ['level', 'clean'], leaders: ['halftime', 'two'], sweepers: ['knockout', 'onenil'], boxtobox: ['second', fromPositions(['CM', 'DM'], 'a central midfielder')],
    readers: ['late', 'clean'], evergreens: ['behind', 'eras'], giantkillers: ['late', 'two'],
    worldcup: ['knockout', scorer('a World Cup winner', worldCupWinner)], europe: ['second', scorer('a player from a European Cup-winning side', europeSide)],
    brasileirao: ['full', fromClubs(brazilClubs, 'a player from a Brazilian club')], beyond: ['behind', scorer('a player from outside the top 5 leagues', beyondTop5)],
    premier: ['late', fromClubs(leagueClubs.ENG, 'a Premier League player')], laliga: ['full', fromClubs(leagueClubs.ESP, 'a LaLiga player')],
    seriea: ['lead', fromClubs(leagueClubs.ITA, 'a Serie A player')], bundesliga: ['level', fromClubs(leagueClubs.GER, 'a Bundesliga player')],
    ligue1: ['golden', fromClubs(leagueClubs.FRA, 'a Ligue 1 player')], eredivisie: ['second', fromClubs(dutchClubs, 'a player from a Dutch club')]
  };
  // How far each challenge XI sits from its usual strength (three above the
  // club), set from simulated matches: a 96-rated club that builds for the
  // goal meets its twist in about one try in five (17–38%, median 23%), so
  // the hard twists face weaker sides and the easy ones stronger.
  const twistEdges = {
    fame: -7, kings: -7, boot: -8, gloves: 8, captains: 1, kids: -2, derby: -7, playmakers: -4, wingers: -7, wall: 4, engines: -8, fullbacks: -6,
    samba: 2, tango: -6, steel: -11, catenaccio: -15, champagne: 5, albion: -10, tiki: -7, orange: -7, navigators: 5, garra: -12, world: -5,
    retro: -3, oneclub: 3, numberten: -9, africa: 3, asia: -11, nordic: -7, celtic: -7, eastern: -5, americas: -5, madrid: 3, barca: -1, bayern: -9,
    milan: -1, juve: -9, inter: 5, liverpool: -17, united: -13, ajax: -11, eighties: -3, nineties: 3, millennium: 3, modern: 3, nextgen: -5,
    speed: -8, magic: 1, power: -7, globetrotters: -9, worldcup: 1, europe: -5, brasileirao: -4, chefs: 2, beyond: -7, goats: -9, ballon: 2,
    freekick: -3, magicians: -8, stars: -4, premier: -10, laliga: 2, seriea: 3, bundesliga: -5, ligue1: 5, tricksters: -6, aerial: -20, snipers: -12,
    clasico: -5, chelsea: -3, arsenal: -6, city: -5, psg: 5, dortmund: -6, giants: -5, poachers: -13, clutch: -11, enforcers: -5, crossers: 1,
    penalties: 8, ballwinners: -7, spurs: -6, atletico: 2, rome: -7, superclasico: -8, napoli: -5, eredivisie: -4, treble: -7, heroes: -7, icons: -6,
    doubles: -7, uncrowned: -14, lastdance: 3, leaders: -16, sweepers: -13, boxtobox: -17, readers: -13, evergreens: -9, giantkillers: -15,
    belgium: 3, croatia: -3, denmark: -9, scotland: -11, poland: -7, yugoslavia: -15, soviet: -8, czech: 0, fifties: 3, sixties: -5, seventies: -4,
    mixtape: -6, y2k: -11, thennow: 2
  };
  function makeTwist(setupId, goalSpec, edge) {
    const setup = twistSetups[setupId], goal = typeof goalSpec === 'string' ? { id: goalSpec, ...twistGoals[goalSpec] } : { id: 'player', ...goalSpec };
    // `tag` names the twist in a few words: the setup, or the goal when the
    // match is a plain 90 minutes.
    const tag = setupId === 'full' ? goal.short : setup.short;
    return { setup: setupId, goal: goal.id, start: setup, startText: setup.text, short: setup.short, tag, goalText: goal.text, goalShort: goal.short,
      line: setupId === 'full' ? goal.text : `${setup.short} · ${goal.text}`, test: goal.test, fits: goal.fits || null,
      helps: goal.helps ? goal.helps.map(style => playStyleById[style].name) : null, aids: goal.aids || null, edge };
  }
  const twists = {};
  for (const event of events) if (!event.super) twists[event.id] = makeTwist(...challengeTwists[event.id], twistEdges[event.id]);
  // A Super challenge's three rounds, each with its own twist. A round's side
  // is rated the club's level, plus three, plus the round's edge (never below
  // -3, so the side is never weaker than the club, and Hard adds two more on
  // the pitch). It is never below the round's floor (110, 114, 118), so a
  // weaker club meets a side well above it. The edges come from simulated
  // matches: at a club of 116 the rounds are won about 15%, 10%, and 5% of
  // the time (see docs/DECISIONS.md).
  const superEdges = { immortals: [-2, -3, -3], titans: [1, -3, -3], guardians: [-3, 2, -2] };
  const superFloor = [110, 114, 118];
  const superRounds = Object.fromEntries(superEvents.map(event => [event.id, event.rounds.map(([setupId, goalSpec], round) => ({ ...makeTwist(setupId, goalSpec, superEdges[event.id][round]), round }))]));
  // The twist of an event's challenge: for a Super event, the given round's.
  const twistOf = (id, round = 0) => eventById[id].super ? superRounds[id][Math.max(0, Math.min(2, round))] : twists[id];
  // Whether a won challenge met its event's goal. `pens` is the shootout, if any.
  const twistMet = (id, summary, pens = null, round = 0) => Boolean(summary.win) && twistOf(id, round).test(summary, pens);
  // The challenge side mixes the event's cards into a side near the club's
  // level: three above it, plus the twist's edge, and never below 78. Its
  // headline always plays; the event's other cards play while they are within
  // four of the target, so a Galactic event stays near the club instead of a
  // wall of 120s.
  function eventOpponent(id, myOvr, rng = Math.random, round = 0) {
    if (eventById[id].super) return superOpponent(id, round, myOvr, rng);
    const formation = pick(Object.keys(formations), rng), target = clamp(myOvr + 3 + twists[id].edge, 78, 118);
    const own = eventCards[id].filter((card, i) => i === 0 || card.ovr <= target + 4);
    const candidates = own.concat(cards.filter(card => Math.abs(card.ovr - target) <= 4), target > 92 ? packSpecials.filter(card => Math.abs(card.ovr - target) <= 5) : []);
    const lineup = bestXI(candidates, formation, { target, rng, bias: card => card === own[0] ? -400 : card.special === id ? -120 : 0 });
    return { kind: 'event', key: id, name: `${eventById[id].name} XI`, formation, lineup, ovr: rate(lineup, formation).ovr };
  }
  // A Super round's side fields the cards of the rounds so far (the round's
  // prize among them) and fills up with the strongest event cards near its
  // target. No card goes past 130, so the side tops out near 121.
  const superTarget = (id, round, myOvr) => clamp(Math.max(superFloor[round], myOvr + 3 + superRounds[id][round].edge), 100, maxOvr);
  function superOpponent(id, round, myOvr, rng = Math.random) {
    const formation = pick(Object.keys(formations), rng), target = superTarget(id, round, myOvr);
    // Every event card within ten of the target (or of 120, the most any
    // other card reaches) can play, so every position is always filled.
    const own = eventCards[id].slice(2 - round), candidates = own.concat(packSpecials.filter(card => card.ovr >= Math.min(target, eventMax) - 10 && card.ovr <= target + 6));
    const lineup = bestXI(candidates, formation, { target, rng, bias: card => own.includes(card) ? -400 : 0 });
    // Regular cards stop at 120, so a side for a top club can fall short of
    // its target. It then plays as if rated at the target: `lift` is added to
    // its ratings on the pitch, like Hard's boost.
    const rated = rate(lineup, formation).ovr, lift = Math.max(0, target - rated);
    return { kind: 'event', key: id, round, name: `${eventById[id].name} XI`, formation, lineup, ovr: rated + lift, lift };
  }
  function matchSummary(match, extra = {}) {
    const [gf, ga] = match.score, scored = {}, nationCount = {}, eraCount = {}, clubCount = {}, goalsBy = {}, goalsNation = {}, kindGoals = {}, styles = {};
    const scorers = [], assisters = [], start = match.start || [0, 0];
    let assists = 0, [home, away] = start, behind = home < away, late = false, fouled = 0;
    for (const event of match.events) {
      if (event.side === 'home' && event.foul != null && ['penalty', 'freekick'].includes(event.kind)) fouled++;
      if (event.type !== 'goal') continue;
      if (event.side === 'home') {
        kindGoals[event.kind || 'open'] = (kindGoals[event.kind || 'open'] || 0) + 1;
        const card = match.home.lineup[event.player];
        scored[event.player] = (scored[event.player] || 0) + 1;
        if (card) { goalsBy[card.pos] = (goalsBy[card.pos] || 0) + 1; goalsNation[card.nation] = (goalsNation[card.nation] || 0) + 1; scorers.push(card); }
        if (event.assist != null) { assists++; if (match.home.lineup[event.assist]) assisters.push(match.home.lineup[event.assist]); }
        if (home === away && event.minute >= 80) late = true;
        home++;
      } else away++;
      if (home < away) behind = true;
    }
    for (const card of match.home.lineup) if (card) {
      for (const { id } of stylesOf(card)) styles[id] = (styles[id] || 0) + 1;
      nationCount[card.nation] = (nationCount[card.nation] || 0) + 1;
      eraCount[card.era] = (eraCount[card.era] || 0) + 1;
      clubCount[card.club] = (clubCount[card.club] || 0) + 1;
    }
    const win = gf > ga || extra.shootout === 'won';
    return {
      type: 'match', gf, ga, win, hatTrick: Object.values(scored).some(goals => goals >= 3),
      chem: match.home.rating.chem, topNation: Math.max(0, ...Object.values(nationCount)), topClub: Math.max(0, ...Object.values(clubCount)),
      nations: nationCount, eras: eraCount, clubs: clubCount, world: match.home.lineup.filter(card => card && card.region === 'WLD').length,
      worldCup: match.home.lineup.filter(card => card && worldCupWinner(card)).length, europe: match.home.lineup.filter(card => card && europeSide(card)).length,
      beyond: match.home.lineup.filter(card => card && beyondTop5(card)).length, ballon: match.home.lineup.filter(card => card && ballonWinner(card)).length,
      goalsBy, goalsNation, kindGoals, fouled, styles, assists, comeback: win && behind, late: gf > ga && late, start: [...start],
      scorers, assisters, topScorer: Math.max(0, ...Object.values(scored)),
      myOvr: match.home.rating.ovr, oppOvr: match.away.rating.ovr, ...extra
    };
  }

  // ---- Transfer market ----
  // Every card but a challenge prize (an event's headline) can be bought and
  // sold, straight away, at a set price. Base cards are priced by rating,
  // event cards from their event pack's price. Selling pays far less than
  // buying, so the market is for picking a player, not for making coins.
  const niceCoins = value => value < 1000 ? Math.round(value / 10) * 10 : value < 10000 ? Math.round(value / 50) * 50 : Math.round(value / 100) * 100;
  // Challenge prizes never trade: an event's headline, and every Super card.
  const tradeable = card => Boolean(card) && !(card.special && (eventById[card.special].super || eventCards[card.special][0] === card));
  // A base card's first price, by rating: a regular card now costs two and a
  // half times this on the market, the same rise packs and event drafts got.
  // Event cards are priced from their draft, so they rose with it.
  const basePrice = card => Math.max(2.2 * rarityInfo[card.rarity].value, 70 * 1.18 ** (card.ovr - 75));
  const marketRise = 2.5;
  function marketPrice(card) {
    if (card.special) return niceCoins(eventById[card.special].packCost * (1.4 + .08 * (card.ovr - 100)));
    return niceCoins(basePrice(card) * marketRise);
  }
  // What a duplicate pays: its rarity's value, more for the best Legends (30%
  // of their first price, before the market cost more), and
  // for event cards at most 24% of their draft's tier price (900 or 1,800
  // coins, as before packs cost more; the dearer GOATs draft pays the
  // same). Selling a card pays 85% of that, at once: selling everything
  // from a Standard pack returns about 260 coins on average, far less than
  // its 750 price.
  function sellValue(card) {
    const value = rarityInfo[card.rarity].value;
    if (card.special) return Math.min(value, niceCoins(eventById[card.special].tierCost * .24));
    return card.rarity === 'legend' ? Math.max(value, niceCoins(niceCoins(basePrice(card)) * .3)) : value;
  }
  const market = { size: 24, events: 6, refresh: 375, buyNow: 1.1, sale: .85 };
  const salePrice = card => niceCoins(sellValue(card) * market.sale);
  const marketWeights = { common: 1, rare: 4, epic: 4, legend: 1.5 };
  // Positions in four groups, for filtering the market.
  const positionGroups = { GK: ['GK'], DEF: ['CB', 'RB', 'LB'], MID: ['DM', 'CM', 'AM'], ATT: ['RW', 'LW', 'ST'] };
  // Twenty-four players for sale: six event cards and eighteen others,
  // mostly Rare and Epic, each at 80% to 105% of its price, best first.
  function marketListings(rng = Math.random) {
    const picks = [], groups = {};
    for (const card of cards) (groups[card.rarity] ||= []).push(card);
    const draw = list => { for (;;) { const card = list[Math.floor(rng() * list.length)]; if (!picks.some(other => person(other) === person(card))) return card; } };
    for (let i = 0; i < market.events; i++) picks.push(draw(packSpecials));
    while (picks.length < market.size) picks.push(draw(groups[weighted(Object.entries(marketWeights), rng)]));
    return picks.sort(byRating).map(card => ({ id: card.id, r: Math.round((.8 + rng() * .25) * 100) / 100 }));
  }
  const listingPrice = item => niceCoins(marketPrice(byId[item.id]) * item.r);
  // Any card found by search can be bought at once, for 10% over its price:
  // never less than a listing, which runs from 80% to 105%.
  const buyNowPrice = card => niceCoins(marketPrice(card) * market.buyNow);
  // Search by player, club, nation, or event name, accents ignored; best first.
  const fold = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  // With `events`, event cards only; with `group`, one position group (GK,
  // DEF, MID, ATT). Either one lists the best even with an empty search.
  // Search text matches when every word in it appears in the player's name,
  // club, nation, or event, ignoring case and accents, so a surname and a
  // club together find one player.
  function cardMatches(card, query) {
    const words = fold(String(query || '')).split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const fields = [card.name, card.club, nations[card.nation][0], card.special ? eventById[card.special].name : ''].map(fold);
    return words.every(word => fields.some(text => text.includes(word)));
  }
  function marketSearch(query, { events = false, group = null, limit = 60 } = {}) {
    const q = fold(String(query || '').trim()), positions = positionGroups[group];
    if (q.length < 2 && !events && !positions) return [];
    const matches = card => (!positions || positions.includes(card.pos)) && cardMatches(card, q);
    return (events ? packSpecials : cards.concat(packSpecials)).filter(matches).sort(byRating).slice(0, limit);
  }
  // The squad builder's player list for one slot. show is 'FIT' (the slot's
  // own and nearby positions), 'ALL', or a position group; rarity and era are
  // 'ALL' or one of each; events keeps event cards only. Sorts are 'fit'
  // (rating in this slot: OVR × position fit), 'ovr', 'name', and 'new'
  // (the reverse of the list's order, which is the order cards were won).
  const squadSorts = {
    ovr: () => byRating,
    name: () => (a, b) => a.name.localeCompare(b.name) || b.ovr - a.ovr,
    fit: pos => (a, b) => b.ovr * fitMultiplier(b.pos, pos) - a.ovr * fitMultiplier(a.pos, pos) || byRating(a, b)
  };
  function squadChoices(list, slotPos, { query = '', show = 'FIT', rarity = 'ALL', era = 'ALL', events = false, sort = 'fit' } = {}) {
    const group = positionGroups[show];
    const keep = card => (show === 'FIT' ? fit(card.pos, slotPos) !== 'off' : !group || group.includes(card.pos))
      && (rarity === 'ALL' || card.rarity === rarity) && (era === 'ALL' || card.era === era)
      && (!events || Boolean(card.special)) && cardMatches(card, query);
    const kept = list.filter(keep);
    return sort === 'new' ? kept.reverse() : kept.sort((squadSorts[sort] || squadSorts.fit)(slotPos));
  }

  // ---- Club: level, achievements, and recent form ----
  // Club XP comes from matches alone, so a club levels up only at full time:
  // 20 a game, 20 more for a win, 3 a goal, 150 a cup won, and 200 an event
  // won. Level n + 1 needs 100 + 50(n − 1) more XP than level n.
  const maxLevel = 99;
  const clubXP = club => 20 * club.played + 20 * club.wins + 3 * club.gf + 150 * club.trophies + 200 * club.eventsWon;
  const levelStart = n => 100 * (n - 1) + 25 * (n - 1) * (n - 2);
  function clubLevel(xp) {
    let level = 1;
    while (level < maxLevel && xp >= levelStart(level + 1)) level++;
    return { level, xp, from: levelStart(level), to: level < maxLevel ? levelStart(level + 1) : null };
  }
  // Each new level pays 50 coins a level; every fifth adds a Premium pack.
  const levelReward = level => ({ coins: 50 * level, pack: level % 5 === 0 ? 'premium' : null });
  // A club's numbers, worked out from a saved club (and the XI's rating).
  function clubSummary(save, rating = null) {
    const ownedCards = (save.owned || []).map(id => byId[id]).filter(Boolean), record = save.record || {}, tally = save.tally || {};
    const n = value => Number.isFinite(value) && value > 0 ? value : 0;
    return {
      played: n(record.w) + n(record.d) + n(record.l), wins: n(record.w), draws: n(record.d), losses: n(record.l), gf: n(record.gf), ga: n(record.ga),
      trophies: Object.values(save.trophies || {}).reduce((sum, count) => sum + n(count), 0), cupsWon: cupIds.filter(id => n(save.trophies?.[id]) > 0).length,
      eventsWon: Object.values(save.events || {}).filter(state => state?.won).length,
      cards: ownedCards.length, baseCards: ownedCards.filter(card => !card.special).length, eventCards: ownedCards.filter(card => card.special).length,
      galactic: ownedCards.filter(card => card.rarity === 'galactic').length, sets: (save.sets || []).length, packs: n(save.packs), squads: (save.squads || []).length,
      clean: n(tally.clean), hatTricks: n(tally.hat), bigWin: n(tally.big), shootouts: n(tally.pens),
      bought: n(tally.bought), sold: n(tally.sold), crafted: n(tally.crafted), evolved: n(tally.evolved),
      ovr: rating?.complete ? rating.ovr : 0, chem: rating?.complete ? rating.chem : 0
    };
  }
  // Achievements: one-off goals that pay coins once claimed.
  const achievementGroups = ['Matches', 'Cups & events', 'Collection', 'Market & Lab', 'Squad'];
  const achievement = (group, id, name, text, goal, reward, value) => ({ group, id, name, text, goal, reward, value });
  const achievements = [
    achievement('Matches', 'first-win', 'First Win', 'Win a match', 1, 50, c => c.wins),
    achievement('Matches', 'wins-10', 'Winning Habit', 'Win 10 matches', 10, 150, c => c.wins),
    achievement('Matches', 'wins-50', 'Contenders', 'Win 50 matches', 50, 500, c => c.wins),
    achievement('Matches', 'wins-200', 'Dynasty', 'Win 200 matches', 200, 1500, c => c.wins),
    achievement('Matches', 'goals-50', 'Goal Machine', 'Score 50 goals', 50, 150, c => c.gf),
    achievement('Matches', 'goals-250', 'Goal Factory', 'Score 250 goals', 250, 600, c => c.gf),
    achievement('Matches', 'goals-1000', 'Thousand Club', 'Score 1,000 goals', 1000, 2000, c => c.gf),
    achievement('Matches', 'clean-10', 'Brick Wall', 'Keep 10 clean sheets', 10, 250, c => c.clean),
    achievement('Matches', 'hat-trick', 'Hat-Trick Hero', 'Score a hat-trick', 1, 125, c => c.hatTricks),
    achievement('Matches', 'thrashing', 'Thrashing', 'Win by five goals or more', 5, 200, c => c.bigWin),
    achievement('Matches', 'ice-cold', 'Ice Cold', 'Win a penalty shootout', 1, 125, c => c.shootouts),
    achievement('Cups & events', 'silverware', 'Silverware', 'Win a cup', 1, 250, c => c.trophies),
    achievement('Cups & events', 'cabinet', 'Trophy Cabinet', 'Win 10 cups', 10, 1250, c => c.trophies),
    achievement('Cups & events', 'sweep', 'Clean Sweep', `Win all ${cupIds.length} cups`, cupIds.length, 1500, c => c.cupsWon),
    achievement('Cups & events', 'special-guest', 'Special Guest', 'Complete an event', 1, 200, c => c.eventsWon),
    achievement('Cups & events', 'event-regular', 'Event Regular', 'Complete 10 different events', 10, 1000, c => c.eventsWon),
    achievement('Cups & events', 'event-master', 'Event Master', 'Complete 25 different events', 25, 2500, c => c.eventsWon),
    achievement('Collection', 'collector', 'Collector', 'Own 100 cards', 100, 150, c => c.cards),
    achievement('Collection', 'curator', 'Curator', 'Own 500 cards', 500, 750, c => c.cards),
    achievement('Collection', 'museum', 'Museum', 'Own 1,000 cards', 1000, 2000, c => c.cards),
    achievement('Collection', 'full-set', 'Full Set', 'Complete an album set', 1, 100, c => c.sets),
    achievement('Collection', 'set-builder', 'Set Builder', 'Complete 10 album sets', 10, 500, c => c.sets),
    achievement('Collection', 'specials', 'Special Collection', 'Own 25 event cards', 25, 750, c => c.eventCards),
    achievement('Collection', 'galactic', 'Out of This World', 'Own a Galactic card', 1, 250, c => c.galactic),
    achievement('Collection', 'packs-25', 'Pack Addict', 'Open 25 packs', 25, 150, c => c.packs),
    achievement('Collection', 'packs-100', 'Pack Hoarder', 'Open 100 packs', 100, 600, c => c.packs),
    achievement('Market & Lab', 'first-signing', 'First Signing', 'Buy a player on the market', 1, 50, c => c.bought),
    achievement('Market & Lab', 'big-spender', 'Big Spender', 'Buy 25 players on the market', 25, 400, c => c.bought),
    achievement('Market & Lab', 'dealer', 'Wheeler-Dealer', 'Sell 10 players', 10, 200, c => c.sold),
    achievement('Market & Lab', 'craftsman', 'Craftsman', 'Craft 5 cards in the Lab', 5, 200, c => c.crafted),
    achievement('Market & Lab', 'late-bloomer', 'Late Bloomer', 'Evolve 3 players', 3, 250, c => c.evolved),
    achievement('Squad', 'rotation', 'Squad Rotation', 'Have 3 squads', 3, 75, c => c.squads),
    achievement('Squad', 'elite', 'Elite XI', 'Field an XI rated 90 or more', 90, 300, c => c.ovr),
    achievement('Squad', 'galactic-xi', 'Galactic XI', 'Field an XI rated 110 or more', 110, 1250, c => c.ovr),
    achievement('Squad', 'chemistry', 'Perfect Chemistry', 'Reach 33 chemistry in your XI', 33, 300, c => c.chem)
  ];
  const achievementById = Object.fromEntries(achievements.map(item => [item.id, item]));
  function achievementProgress(club, claimed = []) {
    return achievements.map(item => {
      const value = Math.min(item.goal, Math.max(0, Math.floor(item.value(club) || 0)));
      return { ...item, value, done: value >= item.goal, claimed: claimed.includes(item.id) };
    });
  }

  return {
    data, eras, featured, nations, regions, positions, rarities, rarityInfo, cards, byId, packs, eventPack, draftEventChance, draftPools, draftOdds, eventPool, poolOf, formations, formationInfo, minuteText, maxOvr, teams, teamCounts, fits,
    tactics, tacticIds, planOf, managers, managerById, managerKit, managerStrength, managerBoost, opponentTactic, tacticEdges, managerPack, managerValue, managerPool, openManagerPack, starterManager,
    statNames, difficultyBoost, setBonus, setKeys, essence, matchEssence, playStyles, playStyleById, stylesOf, styleOf, matchStats, playerRatings,
    eraLabel, regionName, regionOf, person, kitOf, rarityOf, regularLift, setKey, setCards, pool, canOpen, openPack, openEventPack, eventFeatured, fit, fitMultiplier,
    chemistry, rate, bestXI, opponent, offers, matchReward, createMatch, playMinute, simulate, starterXI, seeded,
    careerOf, evolutionOf, matchXP, eraYear,
    penaltyKick, penaltyGuess: guess, createShootout, nextKick, takeKick, autoShootout,
    cups, cupIds, cupStages, classicStrength, drawCup, standings, cupFixtures, cupNext, cupSide, cupRecord, cupAdvance, cupChampion, cupPlacing, winnerOf, resultOf,
    events, eventById, eventCards, specials, packSpecials, applyObjectives, eventReady, eventSlots, eventCounts, eventOpponent, matchSummary, twists, twistSetups, twistMet,
    eventMax, superEvents, superRounds, superFloor, superPrize, superOpponent, superTarget, twistOf, makeTwist,
    market, marketPrice, sellValue, salePrice, tradeable, marketListings, listingPrice, buyNowPrice, marketSearch, cardMatches, squadChoices, positionGroups, niceCoins,
    top5, leagueClubs, brazilClubs, dutchClubs, trebleWinners, europeWinners, europeSide, worldCupCards, worldCupWinner, worldCupKeys: Object.keys(winnerEras),
    ballonCards, ballonWinner, ballonKeys: Object.keys(ballonEras), freeKickTakers,
    maxLevel, clubXP, levelStart, clubLevel, levelReward, clubSummary, achievementGroups, achievements, achievementById, achievementProgress
  };
})();
if (typeof module !== 'undefined') module.exports = FootballLogic;
