/* Football Striker rules and data. Pure functions with injectable randomness. */
const StrikerLogic = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const MAINS = ['pace', 'shot', 'dribble', 'pass', 'defense'];
  const MAIN_LABEL = { pace: 'Pace', shot: 'Shot', dribble: 'Dribble', pass: 'Pass', defense: 'Defense' };
  const SUBS = {
    pace: ['acceleration', 'sprintSpeed', 'stamina'],
    shot: ['shotPower', 'finishing', 'longShots'],
    dribble: ['ballControl', 'flair', 'agility'],
    pass: ['vision', 'shortPass', 'crossing'],
    defense: ['tackling', 'footballIQ', 'strength']
  };
  const LABEL = {
    acceleration: 'Acceleration', sprintSpeed: 'Sprint Speed', stamina: 'Stamina',
    shotPower: 'Shot Power', finishing: 'Finishing', longShots: 'Long Shots',
    ballControl: 'Ball Control', flair: 'Flair', agility: 'Agility',
    vision: 'Vision', shortPass: 'Short Passing', crossing: 'Crossing',
    tackling: 'Tackling', footballIQ: 'Football IQ', strength: 'Strength'
  };
  const ALL_SUBS = MAINS.flatMap(main => SUBS[main]);

  // Skill moves: combos use the four directions. Stars set cost, level and difficulty.
  const MOVES = {
    ballroll: { name: 'Ball Roll', stars: 1, combo: ['left', 'left'] },
    dragback: { name: 'Drag Back', stars: 1, combo: ['down', 'up'] },
    fakeshot: { name: 'Fake Shot', stars: 1, combo: ['right', 'left'] },
    stepover: { name: 'Step Over', stars: 2, combo: ['up', 'right', 'up'] },
    cruyff: { name: 'Cruyff Turn', stars: 2, combo: ['down', 'left', 'up'] },
    shield: { name: 'Shield Turn', stars: 2, combo: ['down', 'down', 'right'] },
    heelchop: { name: 'Heel Chop', stars: 2, combo: ['right', 'down', 'left'] },
    roulette: { name: 'Roulette', stars: 3, combo: ['down', 'right', 'up', 'left'] },
    croqueta: { name: 'La Croqueta', stars: 3, combo: ['left', 'right', 'left'] },
    nutmeg: { name: 'Nutmeg', stars: 3, combo: ['up', 'down', 'up'] },
    elastico: { name: 'Elastico', stars: 4, combo: ['right', 'down', 'left', 'up'] },
    spin: { name: 'Spin Turn', stars: 4, combo: ['up', 'left', 'down', 'right'] },
    rabona: { name: 'Rabona', stars: 4, combo: ['right', 'right', 'down', 'left'] },
    rainbow: { name: 'Rainbow Flick', stars: 5, combo: ['down', 'up', 'up', 'down', 'up'] },
    sombrero: { name: 'Sombrero Flick', stars: 5, combo: ['up', 'up', 'down', 'left', 'right'] }
  };
  const MOVE_COST = [0, 1, 1, 2, 2, 3];
  const MOVE_LEVEL = [0, 1, 3, 5, 8, 12];

  const PERKS = {
    poacher: { name: 'Poacher', desc: 'Keepers react later to your shots.', fx: { keeperSlow: .12 } },
    finesse: { name: 'Finesse', desc: 'Corner targets are 25% bigger.', fx: { targetSize: .25 } },
    fox: { name: 'Fox in the Box', desc: 'One extra chance in every match.', fx: { extraMoment: 1 } },
    speedster: { name: 'Speed Merchant', desc: 'Each sprint step carries 8% more.', fx: { tapPower: .08 } },
    whip: { name: 'Whipped Cross', desc: 'The cross marker moves 15% slower.', fx: { crossSlow: .15 } },
    cutinside: { name: 'Cut Inside', desc: 'Your aim sways 12% less.', fx: { aimSteady: .12 } },
    playmaker: { name: 'Playmaker', desc: 'Defenders close passing lanes 15% slower.', fx: { passWindow: .15 } },
    trivela: { name: 'Trivela', desc: 'The power meter moves 12% slower.', fx: { powerSlow: .12 } },
    finalball: { name: 'Final Ball', desc: 'Teammates finish your chances more often.', fx: { assistChance: .1 } },
    boxtobox: { name: 'Box-to-Box', desc: 'Tire 20% slower on endurance runs.', fx: { staminaDrain: -.2 } },
    dictator: { name: 'Tempo Setter', desc: '+1.5 s on every pass clock.', fx: { passClock: 1.5 } },
    rangefinder: { name: 'Range Finder', desc: 'Your aim sways 10% less.', fx: { aimSteady: .1 } },
    anchor: { name: 'Anchor', desc: 'Tackle window 15% wider.', fx: { tackleWindow: .15 } },
    reader: { name: 'Reader', desc: 'Spot fake touches much sooner.', fx: { iqReveal: .3 } },
    destroyer: { name: 'Destroyer', desc: 'Stronger in shoulder duels.', fx: { strengthBoost: .15 } },
    rock: { name: 'The Rock', desc: 'Much stronger in shoulder duels.', fx: { strengthBoost: .2 } },
    lastditch: { name: 'Last-Ditch', desc: 'Tackle window 15% wider.', fx: { tackleWindow: .15 } },
    organiser: { name: 'Organiser', desc: 'Your team plays 1.5 rating stronger.', fx: { teamBoost: 1.5 } },
    overlap: { name: 'Overlap', desc: 'The cross marker moves 12% slower.', fx: { crossSlow: .12 } },
    recovery: { name: 'Recovery Pace', desc: 'Each sprint step carries 8% more.', fx: { tapPower: .08 } },
    lockdown: { name: 'Lockdown', desc: 'Tackle window 12% wider.', fx: { tackleWindow: .12 } }
  };

  const ACCESSORIES = {
    headband: 'Headband', hairband: 'Alice Band', longSleeves: 'Long Sleeves', armSleeve: 'Arm Sleeve',
    snood: 'Snood', sockTape: 'Sock Tape', gloves: 'Gloves', captainArmband: "Captain's Armband",
    goldBoots: 'Gold Boots', nationalWristband: 'National Wristband', nationalBoots: 'National Boots'
  };

  // weights: overall rating; profile: starting bonus per main stat; moments: match chances.
  const POSITIONS = {
    ST: { name: 'Striker', line: 'Lead the line and finish chances.', x: .5, y: .13, group: 'ST',
      profile: { pace: 6, shot: 12, dribble: 6, pass: -2, defense: -14 }, bias: { finishing: 4 },
      weights: { pace: 2, shot: 4, dribble: 2.5, pass: 1, defense: .3 },
      moves: ['ballroll', 'dragback', 'fakeshot', 'stepover', 'roulette', 'rabona', 'sombrero'], slots: 4,
      learn: ['CAM', 'LW', 'RW'], moments: ['attack', 'attack', 'shot', 'longshot'] },
    LW: { name: 'Left Winger', line: 'Beat full-backs and deliver.', x: .17, y: .24, group: 'W',
      profile: { pace: 12, shot: 2, dribble: 10, pass: 2, defense: -14 }, bias: { acceleration: 3, flair: 2 },
      weights: { pace: 3.5, shot: 2, dribble: 3.5, pass: 1.5, defense: .3 },
      moves: ['ballroll', 'fakeshot', 'stepover', 'heelchop', 'elastico', 'spin', 'rainbow'], slots: 5,
      learn: ['RW', 'ST', 'LB'], moments: ['attack', 'cross', 'attack', 'cross'] },
    RW: { name: 'Right Winger', line: 'Beat full-backs and deliver.', x: .83, y: .24, group: 'W',
      profile: { pace: 12, shot: 2, dribble: 10, pass: 2, defense: -14 }, bias: { acceleration: 3, flair: 2 },
      weights: { pace: 3.5, shot: 2, dribble: 3.5, pass: 1.5, defense: .3 },
      moves: ['ballroll', 'fakeshot', 'stepover', 'heelchop', 'elastico', 'spin', 'rainbow'], slots: 5,
      learn: ['LW', 'ST', 'RB'], moments: ['attack', 'cross', 'attack', 'cross'] },
    CAM: { name: 'Attacking Midfielder', line: 'Unlock defences between the lines.', x: .5, y: .32, group: 'CAM',
      profile: { pace: 2, shot: 4, dribble: 8, pass: 10, defense: -10 }, bias: { vision: 4 },
      weights: { pace: 1.5, shot: 2, dribble: 3, pass: 3.5, defense: .5 },
      moves: ['ballroll', 'dragback', 'roulette', 'croqueta', 'nutmeg', 'elastico', 'rabona'], slots: 5,
      learn: ['CM', 'ST', 'LW', 'RW'], moments: ['pass', 'attack', 'longshot', 'pass'] },
    CM: { name: 'Central Midfielder', line: 'Run the game box to box.', x: .5, y: .5, group: 'CM',
      profile: { pace: 0, shot: 0, dribble: 3, pass: 9, defense: 2 }, bias: { shortPass: 3, stamina: 2 },
      weights: { pace: 1.5, shot: 1.5, dribble: 2, pass: 3.5, defense: 2 },
      moves: ['ballroll', 'dragback', 'cruyff', 'croqueta', 'roulette'], slots: 3,
      learn: ['CDM', 'CAM'], moments: ['pass', 'tackle', 'longshot', 'pass'] },
    CDM: { name: 'Defensive Midfielder', line: 'Shield the back line and win it back.', x: .5, y: .64, group: 'CDM',
      profile: { pace: -2, shot: -8, dribble: -2, pass: 5, defense: 11 }, bias: { footballIQ: 3, tackling: 2 },
      weights: { pace: 1.2, shot: .5, dribble: 1.2, pass: 2.5, defense: 4 },
      moves: ['dragback', 'cruyff', 'shield', 'croqueta'], slots: 2,
      learn: ['CB', 'CM'], moments: ['tackle', 'pass', 'tackle', 'strength'] },
    LB: { name: 'Left Back', line: 'Defend the flank, then overlap.', x: .14, y: .72, group: 'FB',
      profile: { pace: 10, shot: -10, dribble: 0, pass: 3, defense: 7 }, bias: { stamina: 3, crossing: 2 },
      weights: { pace: 3, shot: .3, dribble: 1.5, pass: 2, defense: 3.2 },
      moves: ['ballroll', 'dragback', 'stepover', 'heelchop', 'cruyff'], slots: 3,
      learn: ['CB', 'LW'], moments: ['tackle', 'cross', 'tackle', 'attack'] },
    RB: { name: 'Right Back', line: 'Defend the flank, then overlap.', x: .86, y: .72, group: 'FB',
      profile: { pace: 10, shot: -10, dribble: 0, pass: 3, defense: 7 }, bias: { stamina: 3, crossing: 2 },
      weights: { pace: 3, shot: .3, dribble: 1.5, pass: 2, defense: 3.2 },
      moves: ['ballroll', 'dragback', 'stepover', 'heelchop', 'cruyff'], slots: 3,
      learn: ['CB', 'RW'], moments: ['tackle', 'cross', 'tackle', 'attack'] },
    CB: { name: 'Centre-Back', line: 'Win duels and organise the defence.', x: .5, y: .8, group: 'CB',
      profile: { pace: -2, shot: -14, dribble: -8, pass: -2, defense: 14 }, bias: { strength: 4, tackling: 2 },
      weights: { pace: 1.5, shot: .2, dribble: .5, pass: 1.2, defense: 5 },
      moves: ['dragback', 'cruyff', 'shield'], slots: 2,
      learn: ['CDM', 'LB', 'RB'], moments: ['tackle', 'strength', 'tackle', 'pass'] }
  };
  const POSITION_ORDER = ['ST', 'LW', 'RW', 'CAM', 'CM', 'CDM', 'LB', 'RB', 'CB'];
  const GROUP_TREE = {
    ST: { perks: ['poacher', 'finesse', 'fox'], gear: ['headband', 'goldBoots'] },
    W: { perks: ['speedster', 'cutinside', 'whip'], gear: ['longSleeves', 'hairband'] },
    CAM: { perks: ['playmaker', 'trivela', 'finalball'], gear: ['armSleeve', 'sockTape'] },
    CM: { perks: ['boxtobox', 'dictator', 'rangefinder'], gear: ['snood', 'sockTape'] },
    CDM: { perks: ['anchor', 'reader', 'destroyer'], gear: ['snood', 'gloves'] },
    CB: { perks: ['rock', 'lastditch', 'organiser'], gear: ['headband', 'captainArmband'] },
    FB: { perks: ['recovery', 'lockdown', 'overlap'], gear: ['sockTape', 'longSleeves'] }
  };

  // Countries: links are the leagues whose scouts know the country best.
  const COUNTRIES = [
    { id: 'ENG', name: 'England', region: 'europe', league: 'ENG', links: ['NED', 'USA'], trait: { strength: 4, crossing: 2 }, kit: ['#f4f2e8', '#26365e'], nat: 81, heritage: { name: 'Bulldog Spirit', desc: 'Stronger in duels and slower to tire.', fx: { strengthBoost: .1, staminaDrain: -.1 } } },
    { id: 'ESP', name: 'Spain', region: 'europe', league: 'ESP', links: ['POR', 'ITA'], trait: { shortPass: 4, ballControl: 2 }, kit: ['#b8483a', '#d9a441'], nat: 82, heritage: { name: 'Tiki-Taka Touch', desc: 'Defenders close passing lanes 15% slower.', fx: { passWindow: .15 } } },
    { id: 'FRA', name: 'France', region: 'europe', league: 'FRA', links: ['ENG', 'ITA'], trait: { acceleration: 4, agility: 2 }, kit: ['#26365e', '#f4f2e8'], nat: 83, heritage: { name: 'Va-Va-Vite', desc: 'Each sprint step carries 8% more.', fx: { tapPower: .08 } } },
    { id: 'GER', name: 'Germany', region: 'europe', league: 'GER', links: ['ENG', 'NED'], trait: { footballIQ: 4, stamina: 2 }, kit: ['#f4f2e8', '#252921'], nat: 80, heritage: { name: 'Efficiency', desc: 'Keepers react later to your shots.', fx: { keeperSlow: .1 } } },
    { id: 'ITA', name: 'Italy', region: 'europe', league: 'ITA', links: ['ESP', 'FRA'], trait: { tackling: 4, footballIQ: 2 }, kit: ['#2f5f8a', '#f4f2e8'], nat: 79, heritage: { name: 'Catenaccio', desc: 'Tackle window 15% wider.', fx: { tackleWindow: .15 } } },
    { id: 'POR', name: 'Portugal', region: 'europe', league: 'POR', links: ['ESP', 'ENG'], trait: { shotPower: 4, flair: 2 }, kit: ['#8a2f3c', '#3c7a4a'], nat: 80, heritage: { name: 'Knuckleball', desc: 'The power meter moves 15% slower.', fx: { powerSlow: .15 } } },
    { id: 'NED', name: 'Netherlands', region: 'europe', league: 'NED', links: ['ENG', 'GER'], trait: { vision: 4, shortPass: 2 }, kit: ['#e07b39', '#252921'], nat: 78, heritage: { name: 'Total Football', desc: 'Easier passing lanes and tackles.', fx: { passWindow: .08, tackleWindow: .08 } } },
    { id: 'BEL', name: 'Belgium', region: 'europe', league: null, links: ['NED', 'FRA', 'ENG'], trait: { finishing: 4, vision: 2 }, kit: ['#b8483a', '#252921'], nat: 77, cities: ['Antwerp', 'Ghent', 'Liège', 'Bruges', 'Charleroi', 'Leuven'], heritage: { name: 'Golden Generation', desc: '+10% XP from everything.', fx: { xpBoost: .1 } } },
    { id: 'CRO', name: 'Croatia', region: 'europe', league: null, links: ['GER', 'ITA'], trait: { stamina: 4, vision: 2 }, kit: ['#b8483a', '#f4f2e8'], nat: 77, cities: ['Zagreb', 'Split', 'Rijeka', 'Osijek', 'Zadar', 'Pula'], heritage: { name: 'Chequered Heart', desc: 'Tire 20% slower on endurance runs.', fx: { staminaDrain: -.2 } } },
    { id: 'BRA', name: 'Brazil', region: 'samerica', league: 'BRA', links: ['POR', 'ESP'], trait: { flair: 4, ballControl: 2 }, kit: ['#d9a441', '#2f5f8a'], nat: 83, heritage: { name: 'Ginga', desc: 'Skill move windows 20% longer.', fx: { comboWindow: .2 } } },
    { id: 'ARG', name: 'Argentina', region: 'samerica', league: null, links: ['ESP', 'ITA', 'BRA'], trait: { ballControl: 4, finishing: 2 }, kit: ['#8fc1e3', '#f4f2e8'], nat: 83, cities: ['Rosario', 'Córdoba', 'La Plata', 'Mendoza', 'Avellaneda', 'Santa Fe'], heritage: { name: 'Potrero', desc: 'The ball stays 15% closer when dribbling.', fx: { controlTight: .15 } } },
    { id: 'USA', name: 'United States', region: 'namerica', league: 'USA', links: ['ENG', 'GER'], trait: { stamina: 4, strength: 2 }, kit: ['#f4f2e8', '#26365e'], nat: 74, heritage: { name: 'Never Say Die', desc: '+0.2 to every match rating.', fx: { ratingBoost: .2 } } },
    { id: 'MEX', name: 'Mexico', region: 'namerica', league: null, links: ['USA', 'ESP'], trait: { agility: 4, shortPass: 2 }, kit: ['#3c7a4a', '#f4f2e8'], nat: 75, cities: ['Guadalajara', 'Monterrey', 'Puebla', 'Toluca', 'León', 'Tijuana'], heritage: { name: 'Lucha Agility', desc: 'Tighter dribbling and longer skill windows.', fx: { controlTight: .1, comboWindow: .08 } } },
    { id: 'NGA', name: 'Nigeria', region: 'africa', league: null, links: ['ENG', 'FRA', 'POR'], trait: { sprintSpeed: 4, strength: 2 }, kit: ['#3c7a4a', '#f4f2e8'], nat: 75, cities: ['Lagos', 'Kano', 'Enugu', 'Ibadan', 'Kaduna', 'Port Harcourt'], heritage: { name: 'Lightning Legs', desc: 'Each sprint step carries 10% more.', fx: { tapPower: .1 } } },
    { id: 'SEN', name: 'Senegal', region: 'africa', league: null, links: ['FRA', 'ITA'], trait: { strength: 4, acceleration: 2 }, kit: ['#f4f2e8', '#3c7a4a'], nat: 76, cities: ['Dakar', 'Thiès', 'Ziguinchor', 'Saint-Louis', 'Kaolack', 'Mbour'], heritage: { name: "Lion's Strength", desc: 'Much stronger in shoulder duels.', fx: { strengthBoost: .2 } } },
    { id: 'MAR', name: 'Morocco', region: 'africa', league: null, links: ['FRA', 'NED', 'ESP'], trait: { agility: 4, footballIQ: 2 }, kit: ['#b8483a', '#3c7a4a'], nat: 77, cities: ['Casablanca', 'Rabat', 'Fès', 'Marrakesh', 'Tangier', 'Agadir'], heritage: { name: 'Atlas Craft', desc: 'Longer skill windows and tighter touch.', fx: { comboWindow: .1, controlTight: .08 } } },
    { id: 'JPN', name: 'Japan', region: 'asia', league: 'JPN', links: ['GER', 'NED'], trait: { stamina: 2, shortPass: 4 }, kit: ['#26365e', '#f4f2e8'], nat: 76, heritage: { name: 'Precision', desc: 'Your aim sways 15% less.', fx: { aimSteady: .15 } } },
    { id: 'KOR', name: 'South Korea', region: 'asia', league: null, links: ['GER', 'ENG', 'JPN'], trait: { stamina: 4, acceleration: 2 }, kit: ['#b8483a', '#252921'], nat: 75, cities: ['Seoul', 'Busan', 'Incheon', 'Daegu', 'Ulsan', 'Suwon'], heritage: { name: 'Engine', desc: 'Tire 20% slower and sprint a little harder.', fx: { staminaDrain: -.2, tapPower: .04 } } }
  ];
  const COUNTRY = Object.fromEntries(COUNTRIES.map(c => [c.id, c]));

  const STYLES = {
    possession: { name: 'Possession', a: { name: 'Tiki-Taka', desc: 'Defenders close passing lanes 15% slower.', fx: { passWindow: .15 } }, b: { name: 'Metronome', desc: '+1.5 s on every pass clock.', fx: { passClock: 1.5 } } },
    press: { name: 'High Press', a: { name: 'Gegenpress', desc: 'Tackle window 12% wider.', fx: { tackleWindow: .12 } }, b: { name: 'Relentless', desc: 'Tire 20% slower on endurance runs.', fx: { staminaDrain: -.2 } } },
    counter: { name: 'Counter-Attack', a: { name: 'Lightning Break', desc: 'Each sprint step carries 8% more.', fx: { tapPower: .08 } }, b: { name: 'Clinical Counter', desc: 'Keepers react later to your shots.', fx: { keeperSlow: .1 } } },
    fortress: { name: 'Fortress', a: { name: 'Back-Line Drill', desc: 'Tackle window 10% wider.', fx: { tackleWindow: .1 } }, b: { name: 'Aerial Threat', desc: 'The cross marker moves 12% slower.', fx: { crossSlow: .12 } } },
    flair: { name: 'Flair', a: { name: 'Joga Bonito', desc: 'Skill move windows 15% longer.', fx: { comboWindow: .15 } }, b: { name: 'Showtime', desc: '+10% XP from everything.', fx: { xpBoost: .1 } } },
    direct: { name: 'Direct', a: { name: 'Route One', desc: 'The power meter moves 12% slower.', fx: { powerSlow: .12 } }, b: { name: 'Target Man', desc: 'Stronger in shoulder duels.', fx: { strengthBoost: .15 } } }
  };

  const L = (id, name, mod, region, clubs) => ({ id, name, mod, region, clubs: clubs.map(([n, short, tier, c1, c2, style], i) => ({ id: id + i, league: id, name: n, short, tier, colors: [c1, c2], style })) });
  const LEAGUES = Object.fromEntries([
    L('ENG', 'England · First Division', 3, 'europe', [['Thameside Lions', 'TSL', 5, '#b8483a', '#f4f2e8', 'possession'], ['Mersey Mariners', 'MER', 4, '#2f5f8a', '#f4f2e8', 'counter'], ['Northbridge City', 'NBC', 4, '#7fb3d5', '#23352d', 'press'], ['Kingsport Rovers', 'KPR', 3, '#3c6045', '#d9a441', 'direct'], ['Ashworth Town', 'ASH', 2, '#5b3a6e', '#d9a441', 'fortress'], ['Fenwick Albion', 'FEN', 1, '#d9a441', '#252921', 'direct']]),
    L('ESP', 'Spain · Primera', 3, 'europe', [['Imperial Castilla', 'IMC', 5, '#f4f2e8', '#d9a441', 'flair'], ['Costa Brava CF', 'CBR', 4, '#2f5f8a', '#b8483a', 'possession'], ['Puerto Azul', 'PAZ', 3, '#4a8bc2', '#f4f2e8', 'counter'], ['Andalucía Toros', 'AND', 3, '#3c7a4a', '#f4f2e8', 'press'], ['Valle Verde', 'VVD', 2, '#6e8b3d', '#252921', 'fortress'], ['Sierra Norte', 'SNT', 1, '#8a4b2f', '#f4f2e8', 'direct']]),
    L('ITA', 'Italy · Serie Prima', 2, 'europe', [['Milano Stella', 'MST', 5, '#252921', '#2f5f8a', 'fortress'], ['Roma Aurora', 'RAU', 4, '#8a2f3c', '#d9a441', 'counter'], ['Torino Granito', 'TGR', 3, '#6b2a2a', '#f4f2e8', 'fortress'], ['Laguna Venezia', 'LVE', 3, '#2f6b5e', '#d9a441', 'possession'], ['Sardegna Mare', 'SAR', 2, '#3f6377', '#f4f2e8', 'counter'], ['Adriatica Calcio', 'ADR', 1, '#4a8bc2', '#252921', 'direct']]),
    L('GER', 'Germany · Erste Liga', 2, 'europe', [['Bavaria Kronen', 'BAV', 5, '#b8483a', '#2f5f8a', 'press'], ['Ruhr Kohle', 'RUH', 4, '#d9a441', '#252921', 'press'], ['Nordhafen SV', 'NHF', 3, '#2f5f8a', '#f4f2e8', 'direct'], ['Rheinbrücke FC', 'RHB', 3, '#b8483a', '#f4f2e8', 'counter'], ['Schwarzwald 09', 'SWZ', 2, '#3c6045', '#252921', 'fortress'], ['Elbtal FC', 'ELB', 1, '#7a7f86', '#f4f2e8', 'direct']]),
    L('FRA', 'France · Division Une', 1, 'europe', [['Paris Étoile', 'PET', 5, '#26365e', '#b8483a', 'flair'], ["Côte d'Azur", 'CAZ', 4, '#4a8bc2', '#f4f2e8', 'counter'], ['Lyon Lumière', 'LYL', 3, '#f4f2e8', '#b8483a', 'possession'], ['Bretagne Atlantique', 'BRE', 3, '#252921', '#f4f2e8', 'press'], ['Alsace Cigognes', 'ALS', 2, '#b8483a', '#f4f2e8', 'fortress'], ['Provence Olive', 'PRO', 1, '#6e8b3d', '#d9a441', 'counter']]),
    L('POR', 'Portugal · Liga Um', 0, 'europe', [['Lisboa Navegantes', 'LIS', 5, '#b8483a', '#f4f2e8', 'flair'], ['Porto Ribeira', 'RIB', 4, '#2f5f8a', '#f4f2e8', 'press'], ['Minho Verde', 'MIN', 3, '#3c7a4a', '#f4f2e8', 'counter'], ['Algarve Sol', 'ALG', 2, '#d9a441', '#2f5f8a', 'flair'], ['Douro Vinhas', 'DOU', 2, '#6b2a4a', '#f4f2e8', 'possession'], ['Madeira Ilha', 'MAD', 1, '#2f6b5e', '#d9a441', 'direct']]),
    L('NED', 'Netherlands · Eredivisie', 0, 'europe', [['Amstel Kanaal', 'AMS', 5, '#b8483a', '#f4f2e8', 'possession'], ['Maas Haven', 'MAA', 4, '#f4f2e8', '#b8483a', 'press'], ['Polder Molens', 'PLD', 3, '#e07b39', '#252921', 'possession'], ['Utrecht Tulpen', 'UTU', 2, '#b8483a', '#d9a441', 'flair'], ['Friesland Noord', 'FRN', 2, '#2f5f8a', '#f4f2e8', 'fortress'], ['Zeeland Dijk', 'ZEE', 1, '#3f6377', '#d9a441', 'direct']]),
    L('BRA', 'Brazil · Série Ouro', 0, 'samerica', [['Rio Atlântico', 'RIO', 5, '#d9a441', '#3c7a4a', 'flair'], ['Paulista Garoa', 'PAU', 4, '#252921', '#f4f2e8', 'press'], ['Bahia Coqueiros', 'BAH', 3, '#2f5f8a', '#b8483a', 'flair'], ['Minas Serra', 'MSE', 3, '#252921', '#d9a441', 'counter'], ['Rio Negro', 'RNA', 2, '#3c7a4a', '#f4f2e8', 'direct'], ['Pampa Gaúcho', 'PGA', 1, '#b8483a', '#2f5f8a', 'fortress']]),
    L('USA', 'USA · National League', -3, 'namerica', [['Hudson Empire', 'HUD', 5, '#26365e', '#b8483a', 'possession'], ['Bay Bridge FC', 'BAY', 4, '#e07b39', '#252921', 'counter'], ['Lone Star SC', 'LSS', 3, '#8a2f3c', '#f4f2e8', 'direct'], ['Rocky Peaks', 'RCK', 3, '#5b3a6e', '#d9a441', 'press'], ['Great Lakes FC', 'GLK', 2, '#3f6377', '#f4f2e8', 'fortress'], ['Gulf Coast United', 'GCU', 1, '#4a8bc2', '#e07b39', 'flair']]),
    L('JPN', 'Japan · J-Premier', -4, 'asia', [['Edo Thunder', 'EDO', 5, '#26365e', '#d9a441', 'press'], ['Kansai Phoenix', 'KAN', 4, '#b8483a', '#252921', 'counter'], ['Hokkaido Snow', 'HOK', 3, '#f4f2e8', '#3f6377', 'fortress'], ['Kyushu Volcano', 'KYU', 3, '#e07b39', '#252921', 'direct'], ['Shikoku Waves', 'SHI', 2, '#4a8bc2', '#f4f2e8', 'possession'], ['Tohoku Cedar', 'TOH', 1, '#3c6045', '#f4f2e8', 'counter']])
  ].map(league => [league.id, league]));
  const CLUBS = Object.fromEntries(Object.values(LEAGUES).flatMap(league => league.clubs).map(club => [club.id, club]));
  const clubRating = club => 56 + club.tier * 5 + LEAGUES[club.league].mod;

  // Cities you can walk around. Each league plays in its country's main city.
  const STYLE = {
    brick: { walls: ['#a8594a', '#b8705a', '#8f4f44', '#c9a88a', '#9c6b55'], roofs: ['#4f5560', '#5c4a44', '#3f454f'] },
    stone: { walls: ['#e2d3b6', '#d9c3a0', '#efe4cf', '#cdb89a', '#e8dcc6'], roofs: ['#b8603f', '#a8523a', '#c9764e'] },
    bright: { walls: ['#f0d9a8', '#e8b6a0', '#bfe0d8', '#f3efe4', '#e0c4e8', '#f2c98a'], roofs: ['#c9764e', '#7a9a6a', '#d9a441', '#b8603f'] },
    modern: { walls: ['#cfd6dc', '#b9c4cc', '#e6e9ec', '#a9b8c4', '#d8d2c8'], roofs: ['#5a6670', '#3f4a54', '#6b7a86'] }
  };
  const CITIES = [
    ['london', 'London', 'ENG', 51.5, -.1, 'river', 'round', 'clock', 'brick'],
    ['madrid', 'Madrid', 'ESP', 40.4, -3.7, 'none', 'round', 'arch', 'stone'],
    ['barcelona', 'Barcelona', 'ESP', 41.4, 2.2, 'sea', 'palm', 'fountain', 'stone'],
    ['milan', 'Milan', 'ITA', 45.5, 9.2, 'none', 'pine', 'arch', 'stone'],
    ['munich', 'Munich', 'GER', 48.1, 11.6, 'river', 'pine', 'clock', 'stone'],
    ['marseille', 'Marseille', 'FRA', 43.3, 5.4, 'sea', 'palm', 'statue', 'stone'],
    ['lisbon', 'Lisbon', 'POR', 38.7, -9.1, 'sea', 'round', 'wheel', 'bright'],
    ['amsterdam', 'Amsterdam', 'NED', 52.4, 4.9, 'river', 'round', 'wheel', 'brick'],
    ['antwerp', 'Antwerp', 'BEL', 51.2, 4.4, 'river', 'round', 'clock', 'brick'],
    ['zagreb', 'Zagreb', 'CRO', 45.8, 16, 'none', 'pine', 'statue', 'stone'],
    ['rio', 'Rio de Janeiro', 'BRA', -22.9, -43.2, 'sea', 'palm', 'statue', 'bright'],
    ['rosario', 'Rosario', 'ARG', -32.9, -60.6, 'river', 'round', 'statue', 'bright'],
    ['newyork', 'New York', 'USA', 40.7, -74, 'river', 'round', 'statue', 'modern'],
    ['guadalajara', 'Guadalajara', 'MEX', 20.7, -103.3, 'none', 'palm', 'fountain', 'bright'],
    ['lagos', 'Lagos', 'NGA', 6.5, 3.4, 'sea', 'palm', 'fountain', 'bright'],
    ['dakar', 'Dakar', 'SEN', 14.7, -17.4, 'sea', 'palm', 'statue', 'bright'],
    ['casablanca', 'Casablanca', 'MAR', 33.6, -7.6, 'sea', 'palm', 'clock', 'bright'],
    ['tokyo', 'Tokyo', 'JPN', 35.7, 139.7, 'river', 'blossom', 'pagoda', 'modern'],
    ['seoul', 'Seoul', 'KOR', 37.6, 127, 'river', 'blossom', 'pagoda', 'modern']
  ].map(([id, name, country, lat, lon, water, trees, landmark, style]) => ({ id, name, country, lat, lon, water, trees, landmark, style: STYLE[style], warm: Math.abs(lat) < 36 }));
  const CITY = Object.fromEntries(CITIES.map(c => [c.id, c]));
  const LEAGUE_CITY = { ENG: 'london', ESP: 'madrid', ITA: 'milan', GER: 'munich', FRA: 'marseille', POR: 'lisbon', NED: 'amsterdam', BRA: 'rio', USA: 'newyork', JPN: 'tokyo' };
  const HOME_CITY = { ENG: 'london', ESP: 'madrid', FRA: 'marseille', GER: 'munich', ITA: 'milan', POR: 'lisbon', NED: 'amsterdam', BEL: 'antwerp', CRO: 'zagreb', BRA: 'rio', ARG: 'rosario', USA: 'newyork', MEX: 'guadalajara', NGA: 'lagos', SEN: 'dakar', MAR: 'casablanca', JPN: 'tokyo', KOR: 'seoul' };
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const MATCH_DAY = 6, INTL_DAY = 3, KICKOFF = 15;
  function distanceKm(a, b) {
    const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(x));
  }
  function flight(fromId, toId) {
    const km = distanceKm(CITY[fromId], CITY[toId]);
    return { km: Math.round(km), hours: clamp(Math.round((1 + km / 750) * 2) / 2, 1.5, 14), cost: Math.round((60 + km * .045) / 10) * 10 };
  }
  const HEIGHTS = { Short: { cm: 168, mods: { agility: 3, acceleration: 2, strength: -4 } }, Average: { cm: 180, mods: {} }, Tall: { cm: 192, mods: { strength: 4, agility: -2, acceleration: -1 } } };
  const CELEBRATIONS = ['Knee slide', 'Backflip', 'Arms wide', 'Heart hands', 'Corner-flag dance', 'Calm shrug'];

  // Mentors are original characters. Legends need a higher level unless they share your country.
  const MENTORS = [
    { id: 'price', at: 'london', name: 'Danny Price', nick: 'Hawkeye', country: 'ENG', kind: 'Current star', city: 'London', drill: 'cross', stats: ['crossing', 'vision'], unlock: 1, look: { skin: 1, hair: 1, hairColor: 2 }, kit: ['#b8483a', '#f4f2e8'], intro: 'Crossing is geometry. Pick the runner, not the space.' },
    { id: 'ruiz', at: 'madrid', name: 'Mateo Ruiz', nick: 'El Cohete', country: 'ARG', kind: 'Current star', city: 'Madrid', drill: 'long', stats: ['longShots', 'shotPower'], unlock: 1, look: { skin: 2, hair: 3, hairColor: 0 }, kit: ['#f4f2e8', '#d9a441'], intro: 'From thirty yards, the keeper is just a spectator. Strike it clean.' },
    { id: 'takeda', at: 'tokyo', name: 'Ren Takeda', nick: 'Swift', country: 'JPN', kind: 'Current star', city: 'Tokyo', drill: 'slalom', variant: 'fast', stats: ['agility', 'acceleration'], unlock: 1, look: { skin: 0, hair: 4, hairColor: 0 }, kit: ['#26365e', '#d9a441'], intro: 'Quick feet, quicker decisions. Keep up if you can.' },
    { id: 'brooks', at: 'newyork', name: 'Tyler Brooks', nick: 'The Motor', country: 'USA', kind: 'Current star', city: 'New York', drill: 'endurance', stats: ['stamina', 'sprintSpeed'], unlock: 1, look: { skin: 3, hair: 0, hairColor: 0 }, kit: ['#26365e', '#b8483a'], intro: 'Anyone can sprint once. Do it in the 90th minute.' },
    { id: 'obi', at: 'lagos', name: 'Emeka Obi', nick: 'Lightning', country: 'NGA', kind: 'Legend', city: 'Lagos', drill: 'sprint', stats: ['acceleration', 'sprintSpeed'], unlock: 2, look: { skin: 4, hair: 5, hairColor: 0 }, kit: ['#3c7a4a', '#f4f2e8'], intro: 'The first three steps win the race. Left, right, left — no wasted feet.' },
    { id: 'moreau', at: 'marseille', name: 'Yanis Moreau', nick: 'Silk', country: 'FRA', kind: 'Legend', city: 'Marseille', drill: 'slalom', stats: ['ballControl', 'agility'], unlock: 2, look: { skin: 3, hair: 2, hairColor: 0 }, kit: ['#26365e', '#f4f2e8'], intro: 'The ball is a friend. Keep it close and it never leaves you.' },
    { id: 'almeida', at: 'lisbon', name: 'Rui Almeida', nick: 'Thunderfoot', country: 'POR', kind: 'Legend', city: 'Lisbon', drill: 'power', stats: ['shotPower', 'longShots'], unlock: 3, look: { skin: 1, hair: 1, hairColor: 0 }, kit: ['#8a2f3c', '#3c7a4a'], intro: 'Hit through the ball. Power without control is just noise.' },
    { id: 'becker', at: 'munich', name: 'Lars Becker', nick: 'The Iceman', country: 'GER', kind: 'Legend', city: 'Munich', drill: 'finishing', stats: ['finishing', 'footballIQ'], unlock: 3, look: { skin: 0, hair: 1, hairColor: 3 }, kit: ['#f4f2e8', '#252921'], intro: 'Calm head, low corners. The net does the celebrating.' },
    { id: 'dewit', at: 'amsterdam', name: 'Joost de Wit', nick: 'The Architect', country: 'NED', kind: 'Legend', city: 'Amsterdam', drill: 'pass', stats: ['vision', 'shortPass'], unlock: 4, look: { skin: 0, hair: 3, hairColor: 2 }, kit: ['#e07b39', '#252921'], intro: 'Find the lane before it opens. Then the pass plays itself.' },
    { id: 'bassani', at: 'milan', name: 'Franco Bassani', nick: 'Il Muro', country: 'ITA', kind: 'Legend', city: 'Milan', drill: 'tackle', stats: ['tackling', 'strength'], unlock: 4, look: { skin: 1, hair: 0, hairColor: 5 }, kit: ['#2f5f8a', '#f4f2e8'], intro: 'Patience. Wait for the heavy touch, then take everything.' },
    { id: 'ribeiro', at: 'rio', name: 'Dudu Ribeiro', nick: 'O Mágico', country: 'BRA', kind: 'Legend', city: 'Rio de Janeiro', drill: 'combo', stats: ['flair', 'agility'], unlock: 5, look: { skin: 3, hair: 6, hairColor: 0 }, kit: ['#d9a441', '#2f5f8a'], intro: 'Football is music. Feel the rhythm, then play the trick.' },
    { id: 'han', at: 'seoul', name: 'Han Jae-won', nick: 'The Engine', country: 'KOR', kind: 'Legend', city: 'Seoul', drill: 'endurance', stats: ['stamina', 'strength'], unlock: 5, look: { skin: 0, hair: 1, hairColor: 0 }, kit: ['#b8483a', '#252921'], intro: 'Pace yourself. The race is won by the one who still has legs.' },
    { id: 'diallo', at: 'dakar', name: 'Moussa Diallo', nick: 'The Tank', country: 'SEN', kind: 'Legend', city: 'Dakar', drill: 'strength', stats: ['strength', 'stamina'], unlock: 6, look: { skin: 5, hair: 0, hairColor: 0 }, kit: ['#f4f2e8', '#3c7a4a'], intro: 'Lower your shoulder, hold your ground — and never fall for a spin.' },
    { id: 'arrieta', at: 'barcelona', name: 'Iñigo Arrieta', nick: 'El Profesor', country: 'ESP', kind: 'Legend', city: 'Barcelona', drill: 'quiz', stats: ['footballIQ', 'vision'], unlock: 6, look: { skin: 1, hair: 5, hairColor: 5 }, kit: ['#b8483a', '#d9a441'], intro: 'Legs fade. Understanding the game never does. Answer quickly.' }
  ];
  const MENTOR = Object.fromEntries(MENTORS.map(m => [m.id, m]));
  const LESSON_LEVEL = [1, 3, 6, 10, 14];
  const LESSON_NAME = ['Basics', 'Sharpen', 'Under Pressure', 'Elite', 'Masterclass'];

  const QUESTIONS = [
    ['How many players does each team start a match with?', ['11', '10', '12'], 1],
    ['A player is offside if, when the ball is played, they are in the opponent half and…', ['Nearer the goal line than the ball and the second-last defender', 'Behind the ball', 'Level with the second-last defender'], 1],
    ['You cannot be offside directly from a…', ['Throw-in', 'Free kick', 'Through ball'], 1],
    ['You lead 1–0 in the 89th minute and win the ball by the corner flag. Best move?', ['Shield it near the flag and run the clock', 'Shoot from the byline', 'Force a pass through the middle'], 1],
    ['How long is a match, not counting stoppage time?', ['90 minutes', '80 minutes', '100 minutes'], 1],
    ['A penalty is given for a defensive foul committed…', ['Inside your own penalty area', 'Anywhere in your own half', 'Inside the centre circle'], 1],
    ['Two yellow cards for one player in a match mean…', ['A red card', 'A free kick only', 'Nothing more'], 1],
    ['Defending a 1v1, where should you show the attacker?', ['Towards the touchline or their weaker foot', 'Straight into the middle', 'Towards your own goal'], 1],
    ['In a 4-3-3, who usually stretches the pitch wide?', ['The wingers', 'The centre-backs', 'The holding midfielder'], 1],
    ['You win the ball and the opponents are out of shape. Usually best to…', ['Attack quickly before they recover', 'Pass back to your keeper', 'Wait for them to reset'], 1],
    ['Back to goal with a defender tight behind you. Smart first move?', ['Hold it up and lay it off', 'Turn straight into the defender', 'Kick it out for a throw'], 1],
    ['The opposing full-back keeps bombing forward. Where is the space?', ['Behind them, in the channel they left', 'In front of your own box', 'Wide on your own flank'], 2],
    ['A teammate is free at the back post; a defender guards the near post. Best cross?', ['Float it to the back post', 'Drill it at the near post', 'Cut it back to the keeper'], 2],
    ["What does 'playing between the lines' mean?", ["Finding space between the opponent's midfield and defence", 'Running along the touchline', 'Staying level with your defenders'], 2],
    ['You are the CDM and your centre-back steps out to press. You should…', ['Drop in to cover the space they left', 'Push forward to join the attack', 'Follow your own marker everywhere'], 2],
    ["What is 'gegenpressing'?", ['Pressing straight after losing the ball', 'Dropping deep to defend', 'Fouling to stop counters'], 2],
    ['A low block means a team…', ['Defends deep and compact near its own box', "Presses in the opponent's half", 'Plays three strikers'], 2],
    ['Inverted wingers usually play on…', ['The side opposite their strong foot', 'Their strong-foot side', 'The middle only'], 2],
    ['Your striker leads a high press on the keeper. Best run?', ['Curve the run to cut off one passing option', 'Sprint straight at the keeper', 'Stay on the halfway line'], 2],
    ['When should a striker run in behind?', ['As the passer looks up, staying onside until it is played', 'After the ball has been played', 'Only when the defender is watching'], 2],
    ['Their tall striker wins every header. Best plan?', ['Stop crosses at the source and win second balls', 'Leave them alone in the box', 'Play a high line with no pressure on the ball'], 2],
    ['Down to 10 players, the usual adjustment is to…', ['Stay compact and keep the lines close', 'Push everyone forward', 'Leave one flank empty'], 2],
    ["What is a 'third-man run'?", ['A run that receives the ball from a player who got it from someone else', 'The third substitute coming on', 'A run by the third-choice striker'], 3],
    ["The main job of a 'false nine' is to…", ['Drop deep from striker to drag defenders out', 'Stay on the last defender', 'Man-mark the playmaker'], 3],
    ['Which is a direct free kick offence?', ['A careless trip', 'Dangerous play without contact', 'A keeper holding the ball too long'], 3],
    ['A goal kick may be taken from…', ['Anywhere inside the goal area', 'The penalty spot', 'The edge of the box only'], 3],
    ['Overloading one flank is useful because…', ['It draws defenders over and opens the far side', 'It makes the pitch smaller for you', 'Offside stops applying'], 3],
    ['Which restart can be scored from directly?', ['A corner kick', 'An indirect free kick', 'A throw-in'], 3],
    ['Ball on the far wing. Where should the near-side full-back be?', ['Tucked in near the centre-backs', 'Hugging the near touchline', 'Up front with the striker'], 3],
    ["A 'double pivot' describes…", ['Two holding midfielders side by side', 'Two strikers rotating', 'Two keepers in a squad'], 3]
  ].map(([q, answers, tier]) => ({ q, answers, tier }));

  const TEAMMATES = ['Ortega', 'Novak', 'Haddad', 'Keane', 'Moretti', 'Sato', 'Lindgren', 'Mensah', 'Costa', 'Byrne', 'Petrov', 'Okoro', 'Vidal', 'Kim', 'Laurent', 'Weber'];

  // ---------- Stats ----------
  const mainStat = (stats, main) => Math.round(SUBS[main].reduce((sum, sub) => sum + stats[sub], 0) / 3);
  function overall(stats, position) {
    const weights = POSITIONS[position].weights;
    let total = 0, weight = 0;
    for (const main of MAINS) { total += mainStat(stats, main) * weights[main]; weight += weights[main]; }
    return Math.round(total / weight);
  }
  const ovr = career => overall(career.stats, career.playPos);
  const norm = value => clamp((value - 40) / 59, 0, 1);

  function newCareer({ name, country, position, look }) {
    const c = COUNTRY[country], p = POSITIONS[position];
    const stats = {};
    const height = HEIGHTS[look.height] ? look.height : 'Average';
    for (const main of MAINS) for (const sub of SUBS[main]) stats[sub] = clamp(46 + p.profile[main] + (p.bias[sub] || 0) + (c.trait[sub] || 0) + (HEIGHTS[height].mods[sub] || 0), 25, 72);
    const home = HOME_CITY[country];
    const career = {
      v: 2, name, country, position, playPos: position, look: { skin: 2, hair: 1, hairColor: 0, boots: 0, number: 9, foot: 'Right', celebration: CELEBRATIONS[0], ...look, height }, stats,
      money: 600, form: 60, boots: [0, 1, 2, 3, 4], world: freshWorld(home),
      level: 1, xp: 0, sp: 2, rep: 0, unlocked: {}, learned: [], equipped: [], acc: {},
      medals: {}, season: 1, week: 1, sessions: 2, age: 17, club: null, youth: true, league: null,
      apps: 0, totals: { apps: 0, goals: 0, assists: 0, tackles: 0, motm: 0 }, seasonStats: freshSeason(),
      history: [], trophies: [], offers: [], inbox: [], intl: { called: false, caps: 0, goals: 0, done: {} }
    };
    // Every career starts with the position's first one-star move, equipped.
    const first = p.moves.find(id => MOVES[id].stars === 1);
    career.unlocked['move:' + first] = true;
    career.equipped = [first];
    career.league = youthLeague(country);
    career.club = career.league.teams[0].id;
    message(career, 'Welcome to the academy', `${career.league.teams[0].name} have handed you a youth contract. Train with mentors, play well, and the scouts will come.`);
    return career;
  }
  const freshSeason = () => ({ apps: 0, goals: 0, assists: 0, tackles: 0, ratingSum: 0 });
  const freshWorld = home => ({ city: home, home, day: 1, hour: 8, energy: 100, x: null, y: null, dir: 'down', played: false, daily: {}, quests: {} });
  const homeCityFor = career => career.youth ? HOME_CITY[career.country] : LEAGUE_CITY[CLUBS[career.club].league];
  function message(career, title, body) {
    career.inbox.unshift({ title, body, when: `S${career.season} · W${career.week}` });
    career.inbox.length = Math.min(career.inbox.length, 14);
  }

  // ---------- Levels and XP ----------
  const xpNeeded = level => 80 + 40 * level;
  function addXP(career, amount) {
    const gained = [];
    career.xp += Math.round(amount * (1 + (effects(career).xpBoost || 0)));
    while (career.level < 40 && career.xp >= xpNeeded(career.level)) {
      career.xp -= xpNeeded(career.level);
      career.level++;
      const points = career.level % 5 === 0 ? 2 : 1;
      career.sp += points;
      gained.push({ level: career.level, points });
    }
    if (career.level >= 40) career.xp = 0;
    return gained;
  }
  const REP_TITLES = [[0, 'Unknown'], [50, 'Prospect'], [150, 'Rising Star'], [300, 'Established'], [500, 'Star'], [750, 'World Class'], [900, 'Icon']];
  const repTitle = rep => (REP_TITLES.filter(([min]) => rep >= min).pop() || REP_TITLES[0])[1];

  // ---------- Skill trees ----------
  function positionNodes(career) {
    const nodes = [];
    const seen = new Set();
    for (const pos of [career.position, ...career.learned]) {
      for (const id of POSITIONS[pos].moves) {
        if (seen.has(id)) continue;
        seen.add(id);
        const move = MOVES[id];
        nodes.push({ id: 'move:' + id, tab: 'moves', kind: 'move', move: id, name: move.name, stars: move.stars, via: pos, cost: MOVE_COST[move.stars], req: { level: MOVE_LEVEL[move.stars] }, desc: `${'★'.repeat(move.stars)} skill move${pos === career.position ? '' : ' · learned from ' + pos}. Input: ${move.combo.map(d => ARROW[d]).join(' ')}` });
      }
    }
    const tree = GROUP_TREE[POSITIONS[career.position].group];
    tree.perks.forEach((id, i) => nodes.push({ id: 'perk:' + id, tab: 'perks', kind: 'perk', perk: id, name: PERKS[id].name, desc: PERKS[id].desc, cost: i + 1, req: { level: [1, 4, 9][i], nodes: i ? ['perk:' + tree.perks[i - 1]] : [] }, col: i, row: 0 }));
    tree.gear.forEach((id, i) => nodes.push({ id: 'acc:' + id, tab: 'perks', kind: 'acc', acc: id, name: ACCESSORIES[id], desc: 'Accessory for your kit. Toggle it in the Player locker.', cost: i + 1, req: { level: [2, 12][i], nodes: i ? ['acc:' + tree.gear[0]] : [] }, col: i, row: 1 }));
    POSITIONS[career.position].learn.forEach(pos => {
      const learned = career.learned.includes(pos);
      nodes.push({ id: 'learn:' + pos, tab: 'allround', kind: 'learn', pos, name: 'Learn ' + pos, desc: `Play as ${POSITIONS[pos].name}. Opens its skill moves (${POSITIONS[pos].moves.filter(m => !POSITIONS[career.position].moves.includes(m)).map(m => MOVES[m].name).join(', ') || 'none new'}) and +1 move slot.`, cost: 3, req: { level: learned ? 0 : 6 + 5 * career.learned.length } });
    });
    return nodes;
  }
  function countryNodes(career) {
    const c = COUNTRY[career.country];
    return [
      { id: 'ctry:colours', kind: 'acc', acc: 'nationalWristband', name: 'National Colours', desc: `${/^[AEIOU]/.test(c.name) ? 'An' : 'A'} ${c.name} wristband for your kit.`, cost: 1, req: { level: 1 }, col: 0, row: 0 },
      { id: 'ctry:heritage', kind: 'perk', name: c.heritage.name, desc: c.heritage.desc, fx: c.heritage.fx, cost: 1, req: { level: 2 }, col: 0, row: 1 },
      { id: 'ctry:boots', kind: 'acc', acc: 'nationalBoots', name: 'National Boots', desc: `Boots in ${c.name} colours.`, cost: 2, req: { level: 4, nodes: ['ctry:colours'] }, col: 1, row: 0 },
      { id: 'ctry:callup', kind: 'callup', name: 'Call-Up', desc: `Join the ${c.name} squad. Two international matches each season, big reputation gains.`, cost: 2, req: { level: 6, ovr: 66, rep: 80, nodes: ['ctry:heritage'] }, col: 1, row: 1 },
      { id: 'ctry:hero', kind: 'perk', name: 'National Hero', desc: '+10% XP and +0.2 match rating.', fx: { xpBoost: .1, ratingBoost: .2 }, cost: 3, req: { level: 12, ovr: 76, caps: 3, nodes: ['ctry:callup', 'ctry:boots'] }, col: 2, row: 0.5 }
    ].map(node => ({ ...node, tab: 'country' }));
  }
  function clubNodes(career) {
    if (career.youth) return [];
    const club = CLUBS[career.club], style = STYLES[club.style], key = 'club:' + club.id + ':';
    return [
      { id: key + 'a', kind: 'perk', name: style.a.name, desc: style.a.desc, fx: style.a.fx, cost: 1, req: { level: 1 }, col: 0, row: 0 },
      { id: key + 'fans', kind: 'perk', name: 'Fan Favourite', desc: '+25% reputation from matches.', fx: { repBoost: .25 }, cost: 1, req: { level: 1, apps: 2 }, col: 0, row: 1 },
      { id: key + 'b', kind: 'perk', name: style.b.name, desc: style.b.desc, fx: style.b.fx, cost: 2, req: { level: 3, apps: 4, nodes: [key + 'a'] }, col: 1, row: 0 },
      { id: key + 'captain', kind: 'acc', acc: 'captainArmband', name: 'Club Captain', desc: "Captain's armband and +1 team rating.", fx: { teamBoost: 1 }, cost: 2, req: { level: 5, apps: 10, nodes: [key + 'fans'] }, col: 1, row: 1 },
      { id: key + 'icon', kind: 'perk', name: 'Club Icon', desc: '+1 skill move slot while you play here.', fx: { moveSlots: 1 }, cost: 3, req: { level: 8, apps: 18, nodes: [key + 'b', key + 'captain'] }, col: 2, row: 0.5 }
    ].map(node => ({ ...node, tab: 'club' }));
  }
  const ARROW = { up: '↑', down: '↓', left: '←', right: '→' };
  const allNodes = career => [...positionNodes(career), ...countryNodes(career), ...clubNodes(career)];

  function lockReason(career, node) {
    if (career.unlocked[node.id]) return 'Unlocked';
    const req = node.req || {};
    if (req.level && career.level < req.level) return `Reach level ${req.level}`;
    if (req.ovr && ovr(career) < req.ovr) return `Reach ${req.ovr} overall`;
    if (req.rep && career.rep < req.rep) return `Reach ${req.rep} reputation`;
    if (req.apps && career.apps < req.apps) return `Play ${req.apps} matches for this club`;
    if (req.caps && career.intl.caps < req.caps) return `Win ${req.caps} international caps`;
    const missing = (req.nodes || []).find(id => !career.unlocked[id]);
    if (missing) return 'Unlock the previous skill first';
    if (career.sp < node.cost) return `Needs ${node.cost} skill point${node.cost > 1 ? 's' : ''}`;
    return '';
  }
  function unlock(career, nodeId) {
    const node = allNodes(career).find(item => item.id === nodeId);
    if (!node || lockReason(career, node)) return false;
    career.sp -= node.cost;
    career.unlocked[node.id] = true;
    if (node.kind === 'learn') career.learned.push(node.pos);
    if (node.kind === 'acc') career.acc[node.acc] = true;
    if (node.kind === 'callup') { career.intl.called = true; message(career, 'International call-up', `You are in the ${COUNTRY[career.country].name} squad. Internationals are in weeks 3 and 7.`); }
    if (node.kind === 'move' && career.equipped.length < moveSlots(career)) career.equipped.push(node.move);
    return true;
  }
  function effects(career) {
    const fx = {};
    const add = more => { for (const key in more) fx[key] = (fx[key] || 0) + more[key]; };
    for (const node of allNodes(career)) {
      if (!career.unlocked[node.id]) continue;
      if (node.kind === 'perk' && node.perk) add(PERKS[node.perk].fx);
      if (node.fx) add(node.fx);
    }
    return fx;
  }
  const moveSlots = career => POSITIONS[career.position].slots + career.learned.length + (effects(career).moveSlots || 0);
  function movePool(career) {
    const pool = new Set();
    for (const pos of [career.position, ...career.learned]) POSITIONS[pos].moves.forEach(id => pool.add(id));
    return pool;
  }
  const knownMoves = career => [...movePool(career)].filter(id => career.unlocked['move:' + id]);
  function toggleEquip(career, id) {
    const at = career.equipped.indexOf(id);
    if (at >= 0) { career.equipped.splice(at, 1); return true; }
    if (!career.unlocked['move:' + id] || !movePool(career).has(id) || career.equipped.length >= moveSlots(career)) return false;
    career.equipped.push(id);
    return true;
  }
  function ownedAccessories(career) {
    const owned = new Set();
    for (const node of allNodes(career)) if (node.kind === 'acc' && career.unlocked[node.id]) owned.add(node.acc);
    return owned;
  }
  const playablePositions = career => [career.position, ...career.learned];

  // ---------- Mentors ----------
  function mentorUnlockLevel(career, mentor) { return mentor.country === career.country ? 1 : mentor.unlock; }
  function lessonState(career, mentor, tier) {
    const medals = career.medals[mentor.id] || [];
    const need = Math.max(LESSON_LEVEL[tier - 1], mentorUnlockLevel(career, mentor));
    if (career.level < need) return { open: false, reason: `Level ${need}` };
    if (tier > 1 && !medals[tier - 2]) return { open: false, reason: `Finish lesson ${tier - 1}` };
    return { open: true, medal: medals[tier - 1] || 0 };
  }
  const lessonGain = (tier, medal) => medal ? [medal + Math.floor(tier / 2), Math.ceil((medal + Math.floor(tier / 2)) / 2)] : [0, 0];
  function applyLesson(career, mentorId, tier, medal) {
    medal = clamp(Math.round(Number(medal) || 0), 0, 3);
    const mentor = MENTOR[mentorId];
    const medals = career.medals[mentorId] ||= [0, 0, 0, 0, 0];
    const previous = medals[tier - 1];
    const best = Math.max(previous, medal);
    const [p0, s0] = lessonGain(tier, previous), [p1, s1] = lessonGain(tier, best);
    medals[tier - 1] = best;
    const gains = {};
    const raise = (sub, amount) => {
      if (amount <= 0) return;
      const before = career.stats[sub];
      career.stats[sub] = Math.min(99, before + amount);
      if (career.stats[sub] > before) gains[sub] = career.stats[sub] - before;
    };
    raise(mentor.stats[0], p1 - p0);
    raise(mentor.stats[1], s1 - s0);
    const improved = best > previous;
    if (improved) career.rep = Math.min(1000, career.rep + medal * 2);
    // Full XP only when a medal improves, so replays cannot farm levels.
    const xp = improved ? 30 + 15 * tier + medal * 10 : 10;
    const levels = addXP(career, xp);
    return { gains, levels, medal, improved, xp };
  }

  // ---------- Leagues ----------
  function roundRobin(n) {
    const order = [...Array(n).keys()], rounds = [];
    for (let r = 0; r < n - 1; r++) {
      const pairs = [];
      for (let i = 0; i < n / 2; i++) {
        const a = order[i], b = order[n - 1 - i];
        pairs.push((r + i) % 2 ? [b, a] : [a, b]);
      }
      rounds.push(pairs);
      order.splice(1, 0, order.pop());
    }
    return [...rounds, ...rounds.map(pairs => pairs.map(([a, b]) => [b, a]))];
  }
  const freshTable = teams => Object.fromEntries(teams.map(team => [team.id, { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }]));
  function youthLeague(countryId) {
    const c = COUNTRY[countryId];
    let teams;
    if (c.league) {
      const clubs = LEAGUES[c.league].clubs;
      const order = [3, 0, 1, 2, 4, 5];
      teams = order.map((index, i) => ({ id: 'Y' + i, name: clubs[index].name + ' U18', short: clubs[index].short, colors: clubs[index].colors, rating: 48 + Math.round(clubs[index].tier * 1.6), parent: clubs[index].id }));
    } else {
      const palette = [[c.kit[0], c.kit[1]], ['#2f5f8a', '#f4f2e8'], ['#b8483a', '#252921'], ['#3c6045', '#d9a441'], ['#5b3a6e', '#f4f2e8'], ['#d9a441', '#252921']];
      teams = c.cities.map((city, i) => ({ id: 'Y' + i, name: city + ' Academy', short: city.replace(/[^A-Za-zÀ-ÿ]/g, '').slice(0, 3).toUpperCase(), colors: palette[i], rating: [52, 55, 50, 53, 49, 51][i] }));
    }
    return { id: 'youth', name: `${c.name} · Youth League`, teams, table: freshTable(teams), fixtures: roundRobin(6), results: [] };
  }
  function proLeague(leagueId) {
    const league = LEAGUES[leagueId];
    const teams = league.clubs.map(club => ({ id: club.id, name: club.name, short: club.short, colors: club.colors, rating: clubRating(club) }));
    return { id: leagueId, name: league.name, teams, table: freshTable(teams), fixtures: roundRobin(6), results: [] };
  }
  function poisson(lambda, rng) {
    const limit = Math.exp(-lambda);
    let k = 0, p = 1;
    do { k++; p *= rng(); } while (p > limit && k < 12);
    return k - 1;
  }
  function simScore(home, away, rng, scale = 1) {
    const lh = clamp(1.3 * Math.exp((home - away) / 15) + .15, .2, 4) * scale;
    const la = clamp(1.3 * Math.exp((away - home) / 15) - .1, .15, 4) * scale;
    return [poisson(lh, rng), poisson(la, rng)];
  }
  function record(league, homeId, awayId, hg, ag) {
    const h = league.table[homeId], a = league.table[awayId];
    h.p++; a.p++; h.gf += hg; h.ga += ag; a.gf += ag; a.ga += hg;
    if (hg > ag) { h.w++; a.l++; h.pts += 3; } else if (hg < ag) { a.w++; h.l++; a.pts += 3; } else { h.d++; a.d++; h.pts++; a.pts++; }
  }
  function standings(league) {
    return league.teams.map(team => ({ team, ...league.table[team.id] }))
      .sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || x.team.name.localeCompare(y.team.name));
  }
  const team = (league, id) => league.teams.find(item => item.id === id);
  function fixture(career) {
    const league = career.league;
    const round = league.fixtures[career.week - 1];
    if (!round) return null;
    const index = league.teams.findIndex(item => item.id === career.club);
    const pair = round.find(([h, a]) => h === index || a === index);
    const home = league.teams[pair[0]], away = league.teams[pair[1]];
    return { home, away, isHome: pair[0] === index, us: pair[0] === index ? home : away, them: pair[0] === index ? away : home, round: career.week - 1 };
  }
  function intlFixture(career, rng = Math.random) {
    const c = COUNTRY[career.country];
    const key = career.season + ':' + career.week;
    if (!career.intl.called || ![3, 7].includes(career.week) || career.intl.done[key]) return null;
    const others = COUNTRIES.filter(item => item.id !== c.id);
    const opp = others[Math.floor(seeded(career.season * 31 + career.week)() * others.length)];
    const mine = { id: c.id, name: c.name, short: c.id, colors: c.kit, rating: c.nat };
    const them = { id: opp.id, name: opp.name, short: opp.id, colors: opp.kit, rating: opp.nat };
    return { home: mine, away: them, isHome: true, us: mine, them, intl: true, key };
  }
  const formEdge = career => ((career.form ?? 60) - 60) / 10;
  function squadRole(career, rating) {
    const diff = ovr(career) - rating + formEdge(career);
    return diff >= -3 ? 'Starter' : diff >= -8 ? 'Rotation' : 'Bench';
  }
  function teamStrength(career, side) {
    const role = squadRole(career, side.rating);
    const share = role === 'Starter' ? .3 : role === 'Rotation' ? .15 : .06;
    return side.rating + clamp((ovr(career) - side.rating) * share, -3, 6) + (effects(career).teamBoost || 0) + formEdge(career) * .6;
  }
  // Plan a match: background goals plus the player's key moments.
  function planMatch(career, fx, rng = Math.random) {
    const role = squadRole(career, fx.us.rating);
    const fxs = effects(career);
    const count = (role === 'Starter' ? 3 : role === 'Rotation' ? 2 : 1) + (fxs.extraMoment || 0);
    const first = role === 'Starter' ? 6 : role === 'Rotation' ? 56 : 72;
    const us = teamStrength(career, fx.us), them = fx.them.rating;
    const [hg, ag] = fx.isHome ? simScore(us, them, rng, .72) : simScore(them, us, rng, .72);
    const ours = fx.isHome ? hg : ag, theirs = fx.isHome ? ag : hg;
    const events = [];
    for (let i = 0; i < ours; i++) events.push({ minute: 1 + Math.floor(rng() * 90), side: 'us', type: 'goal', scorer: TEAMMATES[Math.floor(rng() * TEAMMATES.length)] });
    for (let i = 0; i < theirs; i++) events.push({ minute: 1 + Math.floor(rng() * 90), side: 'them', type: 'goal' });
    const pool = POSITIONS[career.playPos].moments;
    const span = (88 - first) / count;
    for (let i = 0; i < count; i++) {
      events.push({ minute: Math.round(first + span * i + rng() * span * .8), side: 'me', type: 'moment', moment: pool[Math.floor(rng() * pool.length)] });
    }
    events.sort((a, b) => a.minute - b.minute || (a.side === 'me' ? -1 : 1));
    return { role, events, us: fx.us, them: fx.them, isHome: fx.isHome, intl: !!fx.intl, key: fx.key, difficulty: clamp((them - us + 8) / 24, 0, 1) };
  }
  // Rating from moment outcomes and the result.
  function rateMatch(career, outcome) {
    let rating = 6 + (outcome.goals * 1.1) + (outcome.assists * .8) + (outcome.stops * .5) - (outcome.misses * .3);
    rating += outcome.for > outcome.against ? .3 : outcome.for < outcome.against ? -.3 : 0;
    rating += effects(career).ratingBoost || 0;
    return Math.round(clamp(rating, 3, 10) * 10) / 10;
  }
  function finishMatch(career, plan, outcome, rng = Math.random) {
    const rating = rateMatch(career, outcome);
    const win = outcome.for > outcome.against, draw = outcome.for === outcome.against;
    const fxs = effects(career);
    const repGain = Math.max(1, Math.round(((rating - 5.5) * 6 + (win ? 4 : 0) + outcome.goals * 4 + (plan.intl ? 10 : 0)) * (1 + (fxs.repBoost || 0))));
    career.rep = Math.min(1000, career.rep + repGain);
    const levels = addXP(career, 30 + rating * 8 + (win ? 20 : draw ? 8 : 0) + (plan.intl ? 25 : 0));
    const s = career.seasonStats, t = career.totals;
    if (plan.intl) {
      career.intl.done[plan.key] = true;
      career.intl.caps++;
      career.intl.goals += outcome.goals;
    } else {
      s.apps++; s.goals += outcome.goals; s.assists += outcome.assists; s.tackles += outcome.stops; s.ratingSum += rating;
      career.apps++;
      const fx = fixture(career);
      record(career.league, fx.home.id, fx.away.id, fx.isHome ? outcome.for : outcome.against, fx.isHome ? outcome.against : outcome.for);
      career.league.results.push({ week: career.week, home: fx.home.id, away: fx.away.id, hg: fx.isHome ? outcome.for : outcome.against, ag: fx.isHome ? outcome.against : outcome.for });
      simulateOthers(career.league, career.week - 1, career.club, rng);
    }
    t.apps++; t.goals += outcome.goals; t.assists += outcome.assists; t.tackles += outcome.stops;
    if (rating >= 8.5) t.motm++;
    const bonus = win ? Math.round(weeklyIncome(career).wage * (plan.intl ? .5 : .25)) : 0;
    career.money += bonus;
    career.form = clamp(Math.round((career.form ?? 60) + (rating >= 8 ? 8 : rating >= 7 ? 5 : rating >= 6 ? 1 : -6)), 0, 100);
    return { rating, repGain, levels, win, draw, bonus };
  }
  function simulateOthers(league, roundIndex, skipId, rng) {
    for (const [h, a] of league.fixtures[roundIndex]) {
      const home = league.teams[h], away = league.teams[a];
      if (home.id === skipId || away.id === skipId) continue;
      const [hg, ag] = simScore(home.rating, away.rating, rng);
      record(league, home.id, away.id, hg, ag);
      league.results.push({ week: roundIndex + 1, home: home.id, away: away.id, hg, ag });
    }
  }
  function weeklyIncome(career) {
    const wage = career.youth ? 300 : Math.max(600, Math.round((clubRating(CLUBS[career.club]) - 50) * 140));
    return { wage, sponsor: career.rep >= 150 ? Math.round(career.rep / 3) : 0 };
  }
  // Sleeping through match day: the team plays without you.
  function missMatch(career, rng = Math.random) {
    const fx = fixture(career);
    if (!fx) return null;
    const [hg, ag] = simScore(fx.home.id === career.club ? fx.home.rating - 2 : fx.home.rating, fx.away.id === career.club ? fx.away.rating - 2 : fx.away.rating, rng);
    record(career.league, fx.home.id, fx.away.id, hg, ag);
    career.league.results.push({ week: career.week, home: fx.home.id, away: fx.away.id, hg, ag });
    simulateOthers(career.league, career.week - 1, career.club, rng);
    career.rep = Math.max(0, career.rep - 8);
    career.form = clamp((career.form ?? 60) - 15, 0, 100);
    const ours = fx.isHome ? hg : ag, theirs = fx.isHome ? ag : hg;
    message(career, 'You missed the match', `${fx.us.name} ${ours}–${theirs} ${fx.them.name} without you. The manager is not impressed.`);
    return { for: ours, against: theirs };
  }
  // After the club match: next week, pay, windows, and season end.
  function advanceWeek(career, rng = Math.random) {
    career.week++;
    career.sessions = 2;
    const pay = weeklyIncome(career);
    career.money = (career.money || 0) + pay.wage + pay.sponsor;
    career.form = Math.round((career.form ?? 60) + (60 - (career.form ?? 60)) * .15);
    if (career.world) career.world.played = false;
    message(career, 'Payday', `+${pay.wage} wage${pay.sponsor ? ` and +${pay.sponsor} from sponsors` : ''}.`);
    const events = [];
    if (career.week === 6) {
      const offers = transferOffers(career, rng, false);
      career.offers = offers.map(offer => ({ ...offer, window: 'mid' }));
      if (offers.length) { message(career, 'Transfer window open', `${offers.length} club${offers.length > 1 ? 's have' : ' has'} made an offer. The window closes after week 7.`); events.push('window'); }
    }
    if (career.week === 8) career.offers = career.offers.filter(offer => offer.window !== 'mid');
    if (career.week > 10) events.push('season');
    return events;
  }
  function seasonSummary(career) {
    const table = standings(career.league);
    const place = table.findIndex(row => row.team.id === career.club) + 1;
    const s = career.seasonStats;
    return { place, table, apps: s.apps, goals: s.goals, assists: s.assists, tackles: s.tackles, avg: s.apps ? Math.round(s.ratingSum / s.apps * 10) / 10 : 0, champion: place === 1, clubName: team(career.league, career.club).name };
  }
  function endSeason(career, rng = Math.random) {
    const summary = seasonSummary(career);
    career.history.push({ season: career.season, age: career.age, club: summary.clubName, apps: summary.apps, goals: summary.goals, assists: summary.assists, avg: summary.avg, place: summary.place, pos: career.playPos });
    if (summary.champion) career.trophies.push(`${career.league.name} ${career.season}`);
    career.offers = transferOffers(career, rng, career.youth).map(offer => ({ ...offer, window: 'summer' }));
    return summary;
  }
  // Interest depends on ability, reputation and, above all at first, where you are from.
  function transferOffers(career, rng = Math.random, guaranteed = false) {
    const rating = ovr(career), c = COUNTRY[career.country];
    const parent = career.youth ? career.league.teams.find(item => item.id === career.club)?.parent : null;
    const rows = [];
    for (const league of Object.values(LEAGUES)) for (const club of league.clubs) {
      if (club.id === career.club) continue;
      const r = clubRating(club);
      let link = league.id === c.league ? 30 : c.links.includes(league.id) ? 18 : league.region === c.region ? 4 : -16;
      if (link < 0) link += Math.min(16, career.rep / 40);
      const fit = rating - r;
      if (fit < -9 || fit > 16) continue;
      const score = 40 + link + fit * 2 + career.rep / 25 + (club.tier - 3) * 3 + (club.id === parent ? 30 : 0) + (rng() * 20 - 10);
      rows.push({ club: club.id, score, link });
    }
    rows.sort((a, b) => b.score - a.score);
    let picked = rows.filter(row => row.score > 52).slice(0, 4);
    if (guaranteed && picked.length < 2) {
      const fallback = rows.length ? rows : Object.values(CLUBS).map(club => ({ club: club.id, score: -Math.abs(clubRating(club) - rating) + (club.league === c.league || c.links.includes(club.league) ? 40 : 0), link: 0 })).sort((a, b) => b.score - a.score);
      for (const row of fallback) { if (picked.length >= 2) break; if (!picked.includes(row)) picked.push(row); }
    }
    return picked.map(row => ({ club: row.club, role: roleFor(rating, clubRating(CLUBS[row.club])), link: row.link >= 30 ? 'home' : row.link >= 18 ? 'scouted' : 'abroad' }));
  }
  const roleFor = (rating, clubRatingValue) => { const d = rating - clubRatingValue; return d >= -3 ? 'Starter' : d >= -8 ? 'Rotation' : 'Bench'; };
  function joinClub(career, clubId, rng = Math.random) {
    const old = career.youth ? null : CLUBS[career.club];
    // Club skills stay with the club; their points come back.
    if (old) {
      for (const node of clubNodes(career)) if (career.unlocked[node.id]) { career.sp += node.cost; delete career.unlocked[node.id]; }
    }
    const fromYouth = career.youth;
    career.youth = false;
    career.club = clubId;
    career.apps = 0;
    career.offers = [];
    const club = CLUBS[clubId];
    const midSeason = career.week > 1 && career.week <= 10;
    career.league = proLeague(club.league);
    if (midSeason) for (let round = 0; round < career.week - 1; round++) simulateOthers(career.league, round, null, rng);
    if (midSeason) {
      // Our new club's earlier results stand; this season's personal stats carry over.
    }
    const owned = ownedAccessories(career);
    for (const key of Object.keys(career.acc)) if (!owned.has(key)) delete career.acc[key];
    career.equipped = career.equipped.filter(id => career.unlocked['move:' + id]).slice(0, moveSlots(career));
    if (career.world) {
      career.world.home = LEAGUE_CITY[club.league];
      career.world.city = career.world.home;
      career.world.x = career.world.y = null;
    }
    message(career, `Signed for ${club.name}`, `${fromYouth ? 'Your first professional contract' : 'A new chapter'} in ${LEAGUES[club.league].name}. The club has moved you to ${CITY[LEAGUE_CITY[club.league]].name}. Expected role: ${roleFor(ovr(career), clubRating(club))}.`);
  }
  function startSeason(career) {
    career.season++;
    career.age++;
    career.week = 1;
    career.sessions = 2;
    career.seasonStats = freshSeason();
    career.offers = [];
    career.league = career.youth ? youthLeague(career.country) : proLeague(CLUBS[career.club].league);
    if (career.world) Object.assign(career.world, { day: 1, hour: 8, energy: 100, played: false, daily: {} });
    message(career, `Season ${career.season} begins`, `Age ${career.age}. ${career.league.name}.`);
  }
  function seeded(seed) {
    let s = seed >>> 0 || 1;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function validate(data) {
    try {
      const career = typeof data === 'string' ? JSON.parse(data) : data;
      if (career && career.v === 1) {
        // Version 1 saves predate the open world: give them a city, a wallet and form.
        career.v = 2;
        career.money = 600; career.form = 60; career.boots = [0, 1, 2, 3, 4];
        career.look = { skin: 2, hair: 1, hairColor: 0, boots: 0, number: 9, foot: 'Right', height: 'Average', celebration: CELEBRATIONS[0], ...career.look };
        career.world = freshWorld(career.youth ? HOME_CITY[career.country] : LEAGUE_CITY[CLUBS[career.club]?.league] || HOME_CITY[career.country]);
      }
      if (!career || career.v !== 2 || !COUNTRY[career.country] || !POSITIONS[career.position] || !career.league?.teams?.length) return null;
      for (const sub of ALL_SUBS) if (!Number.isFinite(career.stats?.[sub])) return null;
      for (const key of ['level', 'xp', 'sp', 'rep', 'week', 'season', 'age', 'apps', 'money', 'form']) if (!Number.isFinite(career[key])) return null;
      const w = career.world;
      if (!w || !CITY[w.city] || !CITY[w.home] || !Number.isFinite(w.day) || !Number.isFinite(w.hour) || !Number.isFinite(w.energy)) return null;
      w.day = clamp(Math.round(w.day), 1, 7); w.hour = clamp(w.hour, 6, 30); w.energy = clamp(w.energy, 0, 100);
      w.daily ||= {}; w.quests ||= {};
      if (!Array.isArray(career.boots)) career.boots = [0, 1, 2, 3, 4];
      if (!career.league.teams.some(item => item.id === career.club)) return null;
      if (!POSITIONS[career.playPos] || ![career.position, ...career.learned].includes(career.playPos)) career.playPos = career.position;
      return career;
    } catch { return null; }
  }

  return {
    clamp, MAINS, MAIN_LABEL, SUBS, LABEL, ALL_SUBS, MOVES, MOVE_COST, MOVE_LEVEL, PERKS, ACCESSORIES, POSITIONS, POSITION_ORDER,
    GROUP_TREE, COUNTRIES, COUNTRY, LEAGUES, CITIES, CITY, LEAGUE_CITY, HOME_CITY, DAYS, MATCH_DAY, INTL_DAY, KICKOFF, HEIGHTS, CELEBRATIONS,
    distanceKm, flight, weeklyIncome, missMatch, homeCityFor, freshWorld, CLUBS, STYLES, MENTORS, MENTOR, LESSON_LEVEL, LESSON_NAME, QUESTIONS, TEAMMATES, ARROW,
    mainStat, overall, ovr, norm, newCareer, message, xpNeeded, addXP, repTitle, clubRating,
    positionNodes, countryNodes, clubNodes, allNodes, lockReason, unlock, effects, moveSlots, movePool, knownMoves, toggleEquip,
    ownedAccessories, playablePositions, mentorUnlockLevel, lessonState, lessonGain, applyLesson,
    roundRobin, youthLeague, proLeague, simScore, standings, team, fixture, intlFixture, squadRole, teamStrength, planMatch, rateMatch,
    finishMatch, advanceWeek, seasonSummary, endSeason, transferOffers, roleFor, joinClub, startSeason, seeded, validate
  };
})();
if (typeof module !== 'undefined') module.exports = StrikerLogic;
