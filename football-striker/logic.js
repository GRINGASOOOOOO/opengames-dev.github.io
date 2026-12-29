/* Football Striker rules and data. Pure functions with injectable randomness.
   Player, club and league names are real; this is an unofficial fan game. */
const StrikerLogic = (() => {
  const node = typeof module !== 'undefined' && typeof require !== 'undefined';
  const TR = node ? require('./trees.js') : StrikerTrees, SH = node ? require('./shop.js') : StrikerShop, PE = node ? require('./persona.js') : StrikerPersona;
  const LG = node ? require('./legends.js') : StrikerLegends, PP = node ? require('./people.js') : StrikerPeople;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const DISCLAIMER = 'Unofficial fan game. Real player, club and league names are used for fun; dialogue is invented. Not affiliated with or endorsed by any player, club or league.';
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
  const MOVES = TR.MOVES, MOVE_COST = TR.MOVE_COST, MOVE_LEVEL = TR.MOVE_LEVEL, ACCESSORIES = TR.ACCESSORIES, STYLES = TR.STYLES;
  const ARROW = { up: '↑', down: '↓', left: '←', right: '→' };

  // weights: overall rating; profile: starting bonus per main stat; moments: match chances.
  const POSITIONS = {
    ST: { name: 'Striker', line: 'Lead the line and finish chances.', x: .5, y: .13, group: 'ST', profile: { pace: 6, shot: 12, dribble: 6, pass: -2, defense: -14 }, bias: { finishing: 4 }, weights: { pace: 2, shot: 4, dribble: 2.5, pass: 1, defense: .3 }, learn: ['CAM', 'LW', 'RW'], moments: ['attack', 'attack', 'shot', 'longshot'] },
    LW: { name: 'Left Winger', line: 'Beat full-backs and deliver.', x: .17, y: .24, group: 'W', profile: { pace: 12, shot: 2, dribble: 10, pass: 2, defense: -14 }, bias: { acceleration: 3, flair: 2 }, weights: { pace: 3.5, shot: 2, dribble: 3.5, pass: 1.5, defense: .3 }, learn: ['RW', 'ST', 'LB'], moments: ['attack', 'cross', 'attack', 'cross'] },
    RW: { name: 'Right Winger', line: 'Beat full-backs and deliver.', x: .83, y: .24, group: 'W', profile: { pace: 12, shot: 2, dribble: 10, pass: 2, defense: -14 }, bias: { acceleration: 3, flair: 2 }, weights: { pace: 3.5, shot: 2, dribble: 3.5, pass: 1.5, defense: .3 }, learn: ['LW', 'ST', 'RB'], moments: ['attack', 'cross', 'attack', 'cross'] },
    CAM: { name: 'Attacking Midfielder', line: 'Unlock defences between the lines.', x: .5, y: .32, group: 'CAM', profile: { pace: 2, shot: 4, dribble: 8, pass: 10, defense: -10 }, bias: { vision: 4 }, weights: { pace: 1.5, shot: 2, dribble: 3, pass: 3.5, defense: .5 }, learn: ['CM', 'ST', 'LW', 'RW'], moments: ['pass', 'attack', 'longshot', 'pass'] },
    CM: { name: 'Central Midfielder', line: 'Run the game box to box.', x: .5, y: .5, group: 'CM', profile: { pace: 0, shot: 0, dribble: 3, pass: 9, defense: 2 }, bias: { shortPass: 3, stamina: 2 }, weights: { pace: 1.5, shot: 1.5, dribble: 2, pass: 3.5, defense: 2 }, learn: ['CDM', 'CAM'], moments: ['pass', 'tackle', 'longshot', 'pass'] },
    CDM: { name: 'Defensive Midfielder', line: 'Shield the back line and win it back.', x: .5, y: .64, group: 'CDM', profile: { pace: -2, shot: -8, dribble: -2, pass: 5, defense: 11 }, bias: { footballIQ: 3, tackling: 2 }, weights: { pace: 1.2, shot: .5, dribble: 1.2, pass: 2.5, defense: 4 }, learn: ['CB', 'CM'], moments: ['tackle', 'pass', 'tackle', 'strength'] },
    LB: { name: 'Left Back', line: 'Defend the flank, then overlap.', x: .14, y: .72, group: 'FB', profile: { pace: 10, shot: -10, dribble: 0, pass: 3, defense: 7 }, bias: { stamina: 3, crossing: 2 }, weights: { pace: 3, shot: .3, dribble: 1.5, pass: 2, defense: 3.2 }, learn: ['CB', 'LW'], moments: ['tackle', 'cross', 'tackle', 'attack'] },
    RB: { name: 'Right Back', line: 'Defend the flank, then overlap.', x: .86, y: .72, group: 'FB', profile: { pace: 10, shot: -10, dribble: 0, pass: 3, defense: 7 }, bias: { stamina: 3, crossing: 2 }, weights: { pace: 3, shot: .3, dribble: 1.5, pass: 2, defense: 3.2 }, learn: ['CB', 'RW'], moments: ['tackle', 'cross', 'tackle', 'attack'] },
    CB: { name: 'Centre-Back', line: 'Win duels and organise the defence.', x: .5, y: .8, group: 'CB', profile: { pace: -2, shot: -14, dribble: -8, pass: -2, defense: 14 }, bias: { strength: 4, tackling: 2 }, weights: { pace: 1.5, shot: .2, dribble: .5, pass: 1.2, defense: 5 }, learn: ['CDM', 'LB', 'RB'], moments: ['tackle', 'strength', 'tackle', 'pass'] }
  };
  for (const [id, p] of Object.entries(POSITIONS)) { p.id = id; p.moves = TR.MOVE_POOL[p.group]; p.slots = TR.SLOTS[p.group]; }
  const POSITION_ORDER = ['ST', 'LW', 'RW', 'CAM', 'CM', 'CDM', 'LB', 'RB', 'CB'];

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
  const HOME_CITY = { ENG: 'london', ESP: 'madrid', FRA: 'paris', GER: 'munich', ITA: 'milan', POR: 'lisbon', NED: 'amsterdam', BEL: 'brussels', CRO: 'zagreb', BRA: 'rio', ARG: 'buenosaires', USA: 'newyork', MEX: 'mexicocity', NGA: 'lagos', SEN: 'dakar', MAR: 'casablanca', JPN: 'tokyo', KOR: 'seoul' };
  // Flags for mentors from countries you cannot pick as a player.
  const EXTRA_FLAGS = { CIV: { name: "Côte d'Ivoire", kit: ['#e07b39', '#f4f2e8'] }, NOR: { name: 'Norway', kit: ['#c8102e', '#f4f2e8'] }, EGY: { name: 'Egypt', kit: ['#c8102e', '#f4f2e8'] } };

  // Cities you can walk around: [id, name, country, lat, lon, water, trees, landmark, building style, size]
  const STYLE = {
    brick: { walls: ['#a8594a', '#b8705a', '#8f4f44', '#c9a88a', '#9c6b55'], roofs: ['#4f5560', '#5c4a44', '#3f454f'] },
    stone: { walls: ['#e2d3b6', '#d9c3a0', '#efe4cf', '#cdb89a', '#e8dcc6'], roofs: ['#b8603f', '#a8523a', '#c9764e'] },
    bright: { walls: ['#f0d9a8', '#e8b6a0', '#bfe0d8', '#f3efe4', '#e0c4e8', '#f2c98a'], roofs: ['#c9764e', '#7a9a6a', '#d9a441', '#b8603f'] },
    modern: { walls: ['#cfd6dc', '#b9c4cc', '#e6e9ec', '#a9b8c4', '#d8d2c8'], roofs: ['#5a6670', '#3f4a54', '#6b7a86'] }
  };
  const CITIES = [
    ['london', 'London', 'ENG', 51.51, -.13, 'river', 'round', 'clock', 'brick', 'metro'], ['manchester', 'Manchester', 'ENG', 53.48, -2.24, 'river', 'round', 'statue', 'brick', 'city'],
    ['liverpool', 'Liverpool', 'ENG', 53.41, -2.98, 'sea', 'round', 'wheel', 'brick', 'city'], ['newcastle', 'Newcastle', 'ENG', 54.98, -1.61, 'river', 'round', 'statue', 'stone', 'city'],
    ['birmingham', 'Birmingham', 'ENG', 52.49, -1.89, 'none', 'round', 'clock', 'brick', 'city'],
    ['madrid', 'Madrid', 'ESP', 40.42, -3.7, 'none', 'round', 'arch', 'stone', 'metro'], ['barcelona', 'Barcelona', 'ESP', 41.39, 2.17, 'sea', 'palm', 'fountain', 'stone', 'metro'],
    ['bilbao', 'Bilbao', 'ESP', 43.26, -2.93, 'river', 'round', 'statue', 'stone', 'city'], ['sansebastian', 'San Sebastián', 'ESP', 43.32, -1.98, 'sea', 'round', 'statue', 'stone', 'town'],
    ['villarreal', 'Villarreal', 'ESP', 39.94, -.1, 'none', 'palm', 'fountain', 'bright', 'town'], ['seville', 'Seville', 'ESP', 37.39, -5.98, 'river', 'palm', 'clock', 'bright', 'city'],
    ['valencia', 'Valencia', 'ESP', 39.47, -.38, 'sea', 'palm', 'arch', 'stone', 'city'], ['girona', 'Girona', 'ESP', 41.98, 2.82, 'river', 'round', 'arch', 'stone', 'town'],
    ['milan', 'Milan', 'ITA', 45.46, 9.19, 'none', 'pine', 'arch', 'stone', 'metro'], ['turin', 'Turin', 'ITA', 45.07, 7.69, 'river', 'pine', 'statue', 'stone', 'city'],
    ['naples', 'Naples', 'ITA', 40.85, 14.27, 'sea', 'palm', 'statue', 'bright', 'city'], ['rome', 'Rome', 'ITA', 41.9, 12.5, 'river', 'pine', 'arch', 'stone', 'metro'],
    ['bergamo', 'Bergamo', 'ITA', 45.7, 9.67, 'none', 'pine', 'clock', 'stone', 'town'], ['florence', 'Florence', 'ITA', 43.77, 11.26, 'river', 'pine', 'clock', 'stone', 'city'],
    ['bologna', 'Bologna', 'ITA', 44.49, 11.34, 'none', 'pine', 'clock', 'brick', 'city'],
    ['munich', 'Munich', 'GER', 48.14, 11.58, 'river', 'pine', 'clock', 'stone', 'metro'], ['leverkusen', 'Leverkusen', 'GER', 51.03, 6.98, 'river', 'round', 'statue', 'modern', 'town'],
    ['dortmund', 'Dortmund', 'GER', 51.51, 7.47, 'none', 'round', 'statue', 'brick', 'city'], ['leipzig', 'Leipzig', 'GER', 51.34, 12.37, 'river', 'round', 'statue', 'stone', 'city'],
    ['frankfurt', 'Frankfurt', 'GER', 50.11, 8.68, 'river', 'round', 'statue', 'modern', 'city'], ['stuttgart', 'Stuttgart', 'GER', 48.78, 9.18, 'none', 'pine', 'clock', 'stone', 'city'],
    ['freiburg', 'Freiburg', 'GER', 47.99, 7.84, 'none', 'pine', 'clock', 'stone', 'town'], ['wolfsburg', 'Wolfsburg', 'GER', 52.42, 10.79, 'river', 'round', 'statue', 'modern', 'town'],
    ['monchengladbach', 'Mönchengladbach', 'GER', 51.19, 6.44, 'none', 'round', 'fountain', 'brick', 'town'], ['bremen', 'Bremen', 'GER', 53.08, 8.8, 'river', 'round', 'statue', 'brick', 'city'],
    ['paris', 'Paris', 'FRA', 48.86, 2.35, 'river', 'round', 'arch', 'stone', 'metro'], ['marseille', 'Marseille', 'FRA', 43.3, 5.37, 'sea', 'palm', 'statue', 'stone', 'city'],
    ['monaco', 'Monaco', 'FRA', 43.74, 7.42, 'sea', 'palm', 'fountain', 'bright', 'town'], ['lille', 'Lille', 'FRA', 50.63, 3.06, 'none', 'round', 'clock', 'brick', 'city'],
    ['lyon', 'Lyon', 'FRA', 45.76, 4.84, 'river', 'round', 'statue', 'stone', 'city'], ['nice', 'Nice', 'FRA', 43.7, 7.27, 'sea', 'palm', 'fountain', 'bright', 'city'],
    ['lens', 'Lens', 'FRA', 50.43, 2.83, 'none', 'round', 'statue', 'brick', 'town'], ['rennes', 'Rennes', 'FRA', 48.11, -1.68, 'river', 'round', 'clock', 'stone', 'city'],
    ['nantes', 'Nantes', 'FRA', 47.22, -1.55, 'river', 'round', 'statue', 'stone', 'city'], ['strasbourg', 'Strasbourg', 'FRA', 48.57, 7.75, 'river', 'round', 'clock', 'stone', 'city'],
    ['lisbon', 'Lisbon', 'POR', 38.72, -9.14, 'sea', 'round', 'wheel', 'bright', 'metro'], ['porto', 'Porto', 'POR', 41.15, -8.61, 'river', 'round', 'clock', 'bright', 'city'],
    ['braga', 'Braga', 'POR', 41.55, -8.42, 'none', 'round', 'statue', 'stone', 'town'], ['guimaraes', 'Guimarães', 'POR', 41.44, -8.3, 'none', 'round', 'statue', 'stone', 'town'],
    ['famalicao', 'Famalicão', 'POR', 41.41, -8.52, 'none', 'round', 'fountain', 'bright', 'town'], ['viladoconde', 'Vila do Conde', 'POR', 41.35, -8.75, 'sea', 'palm', 'fountain', 'bright', 'town'],
    ['barcelos', 'Barcelos', 'POR', 41.53, -8.62, 'river', 'round', 'statue', 'bright', 'town'], ['estoril', 'Estoril', 'POR', 38.71, -9.4, 'sea', 'palm', 'fountain', 'bright', 'town'],
    ['amsterdam', 'Amsterdam', 'NED', 52.37, 4.9, 'river', 'round', 'wheel', 'brick', 'metro'], ['eindhoven', 'Eindhoven', 'NED', 51.44, 5.47, 'none', 'round', 'statue', 'modern', 'city'],
    ['rotterdam', 'Rotterdam', 'NED', 51.92, 4.48, 'river', 'round', 'clock', 'modern', 'city'], ['alkmaar', 'Alkmaar', 'NED', 52.63, 4.75, 'river', 'round', 'clock', 'brick', 'town'],
    ['enschede', 'Enschede', 'NED', 52.22, 6.89, 'none', 'round', 'statue', 'brick', 'town'], ['utrecht', 'Utrecht', 'NED', 52.09, 5.12, 'river', 'round', 'clock', 'brick', 'city'],
    ['heerenveen', 'Heerenveen', 'NED', 52.96, 5.92, 'none', 'round', 'statue', 'brick', 'town'], ['nijmegen', 'Nijmegen', 'NED', 51.84, 5.85, 'river', 'round', 'statue', 'brick', 'town'],
    ['deventer', 'Deventer', 'NED', 52.26, 6.16, 'river', 'round', 'clock', 'brick', 'town'],
    ['brussels', 'Brussels', 'BEL', 50.85, 4.35, 'none', 'round', 'statue', 'brick', 'city'], ['zagreb', 'Zagreb', 'CRO', 45.81, 15.98, 'none', 'pine', 'statue', 'stone', 'city'],
    ['rio', 'Rio de Janeiro', 'BRA', -22.91, -43.17, 'sea', 'palm', 'statue', 'bright', 'metro'], ['saopaulo', 'São Paulo', 'BRA', -23.55, -46.63, 'river', 'palm', 'clock', 'modern', 'metro'],
    ['santos', 'Santos', 'BRA', -23.96, -46.33, 'sea', 'palm', 'fountain', 'bright', 'city'], ['belohorizonte', 'Belo Horizonte', 'BRA', -19.92, -43.94, 'none', 'palm', 'statue', 'bright', 'city'],
    ['portoalegre', 'Porto Alegre', 'BRA', -30.03, -51.23, 'river', 'palm', 'fountain', 'bright', 'city'],
    ['buenosaires', 'Buenos Aires', 'ARG', -34.6, -58.38, 'river', 'round', 'statue', 'bright', 'metro'], ['rosario', 'Rosario', 'ARG', -32.95, -60.65, 'river', 'round', 'statue', 'bright', 'city'],
    ['newyork', 'New York', 'USA', 40.71, -74.01, 'river', 'round', 'statue', 'modern', 'metro'], ['miami', 'Miami', 'USA', 25.76, -80.19, 'sea', 'palm', 'fountain', 'modern', 'city'],
    ['losangeles', 'Los Angeles', 'USA', 34.05, -118.24, 'sea', 'palm', 'wheel', 'modern', 'metro'], ['seattle', 'Seattle', 'USA', 47.61, -122.33, 'sea', 'pine', 'clock', 'modern', 'city'],
    ['columbus', 'Columbus', 'USA', 39.96, -83, 'river', 'round', 'statue', 'modern', 'city'], ['atlanta', 'Atlanta', 'USA', 33.75, -84.39, 'none', 'round', 'wheel', 'modern', 'city'],
    ['orlando', 'Orlando', 'USA', 28.54, -81.38, 'none', 'palm', 'wheel', 'modern', 'city'], ['cincinnati', 'Cincinnati', 'USA', 39.1, -84.51, 'river', 'round', 'statue', 'brick', 'city'],
    ['mexicocity', 'Mexico City', 'MEX', 19.43, -99.13, 'none', 'palm', 'statue', 'bright', 'metro'], ['guadalajara', 'Guadalajara', 'MEX', 20.67, -103.35, 'none', 'palm', 'fountain', 'bright', 'city'],
    ['lagos', 'Lagos', 'NGA', 6.52, 3.38, 'sea', 'palm', 'fountain', 'bright', 'metro'], ['dakar', 'Dakar', 'SEN', 14.72, -17.47, 'sea', 'palm', 'statue', 'bright', 'city'],
    ['casablanca', 'Casablanca', 'MAR', 33.57, -7.59, 'sea', 'palm', 'clock', 'bright', 'city'],
    ['tokyo', 'Tokyo', 'JPN', 35.68, 139.69, 'river', 'blossom', 'pagoda', 'modern', 'metro'], ['kobe', 'Kobe', 'JPN', 34.69, 135.2, 'sea', 'blossom', 'pagoda', 'modern', 'city'],
    ['yokohama', 'Yokohama', 'JPN', 35.44, 139.64, 'sea', 'blossom', 'wheel', 'modern', 'city'], ['kawasaki', 'Kawasaki', 'JPN', 35.53, 139.7, 'river', 'blossom', 'pagoda', 'modern', 'city'],
    ['kashima', 'Kashima', 'JPN', 35.97, 140.64, 'sea', 'pine', 'pagoda', 'modern', 'town'], ['saitama', 'Saitama', 'JPN', 35.86, 139.65, 'none', 'blossom', 'pagoda', 'modern', 'city'],
    ['hiroshima', 'Hiroshima', 'JPN', 34.39, 132.46, 'river', 'blossom', 'pagoda', 'modern', 'city'], ['osaka', 'Osaka', 'JPN', 34.69, 135.5, 'river', 'blossom', 'pagoda', 'modern', 'metro'],
    ['nagoya', 'Nagoya', 'JPN', 35.18, 136.91, 'none', 'blossom', 'pagoda', 'modern', 'city'],
    ['seoul', 'Seoul', 'KOR', 37.57, 126.98, 'river', 'blossom', 'pagoda', 'modern', 'metro']
  ].map(([id, name, country, lat, lon, water, trees, landmark, style, size]) => ({ id, name, country, lat, lon, water, trees, landmark, style: STYLE[style], styleName: style, size, warm: Math.abs(lat) < 36 }));
  const CITY = Object.fromEntries(CITIES.map(c => [c.id, c]));
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // League matches: midweek on Tuesday or Wednesday, and at the weekend on Saturday or Sunday.
  // Cup ties: Thursday or Friday of cup weeks.
  const MIDWEEK_DAY = 2, CUP_DAY = 4, MATCH_DAY = 6, INTL_DAY = 4, KICKOFF = 15;
  function distanceKm(a, b) {
    const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(x));
  }
  function flight(fromId, toId) {
    const km = distanceKm(CITY[fromId], CITY[toId]);
    return { km: Math.round(km), hours: clamp(Math.round((1 + km / 750) * 2) / 2, 1, 14), cost: Math.round((40 + km * .045) / 10) * 10 };
  }
  const HEIGHTS = { Short: { cm: 168, mods: { agility: 3, acceleration: 2, strength: -4 } }, Average: { cm: 180, mods: {} }, Tall: { cm: 192, mods: { strength: 4, agility: -2, acceleration: -1 } } };
  const ord = n => n + ([, 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
  const CELEBRATIONS = ['Knee slide', 'Backflip', 'Arms wide', 'Heart hands', 'Corner-flag dance', 'Calm shrug', 'Jump and spin', 'Point to the sky'];
  const CELEB_SETTINGS = ['full', 'short', 'off'];

  // Real clubs: [name, short, city, tier, colour, colour, style]
  const L = (id, name, country, mod, region, clubs) => ({ id, name, country, mod, region, clubs: clubs.map(([n, short, city, tier, c1, c2, style], i) => ({ id: id + i, league: id, name: n, short, city, tier, colors: [c1, c2], style })) });
  const LEAGUES = Object.fromEntries([
    L('ENG', 'Premier League', 'England', 3, 'europe', [['Manchester City', 'MCI', 'manchester', 5, '#6cabdd', '#f4f2e8', 'possession'], ['Liverpool', 'LIV', 'liverpool', 5, '#c8102e', '#f4f2e8', 'press'], ['Arsenal', 'ARS', 'london', 5, '#ef0107', '#f4f2e8', 'possession'], ['Chelsea', 'CHE', 'london', 4, '#034694', '#f4f2e8', 'possession'], ['Manchester United', 'MUN', 'manchester', 4, '#da291c', '#252921', 'counter'], ['Tottenham Hotspur', 'TOT', 'london', 4, '#f4f2e8', '#132257', 'press'], ['Newcastle United', 'NEW', 'newcastle', 4, '#252921', '#f4f2e8', 'press'], ['Aston Villa', 'AVL', 'birmingham', 3, '#670e36', '#95bfe5', 'counter'], ['West Ham United', 'WHU', 'london', 2, '#7a263a', '#1bb1e7', 'direct'], ['Everton', 'EVE', 'liverpool', 2, '#003399', '#f4f2e8', 'fortress']]),
    L('ESP', 'LaLiga', 'Spain', 3, 'europe', [['Real Madrid', 'RMA', 'madrid', 5, '#f4f2e8', '#febe10', 'counter'], ['FC Barcelona', 'BAR', 'barcelona', 5, '#a50044', '#004d98', 'possession'], ['Atlético Madrid', 'ATM', 'madrid', 4, '#cb3524', '#f4f2e8', 'fortress'], ['Athletic Club', 'ATH', 'bilbao', 3, '#ee2523', '#f4f2e8', 'press'], ['Real Sociedad', 'RSO', 'sansebastian', 3, '#0067b1', '#f4f2e8', 'possession'], ['Villarreal', 'VIL', 'villarreal', 3, '#fde047', '#005187', 'possession'], ['Real Betis', 'BET', 'seville', 3, '#0bb363', '#f4f2e8', 'flair'], ['Sevilla', 'SEV', 'seville', 3, '#f4f2e8', '#d6001c', 'press'], ['Valencia', 'VAL', 'valencia', 2, '#f4f2e8', '#252921', 'counter'], ['Girona', 'GIR', 'girona', 2, '#cd2534', '#f4f2e8', 'possession']]),
    L('ITA', 'Serie A', 'Italy', 2, 'europe', [['Inter', 'INT', 'milan', 5, '#0068a8', '#252921', 'counter'], ['Juventus', 'JUV', 'turin', 4, '#252921', '#f4f2e8', 'fortress'], ['AC Milan', 'MIL', 'milan', 4, '#fb090b', '#252921', 'counter'], ['Napoli', 'NAP', 'naples', 4, '#12a0d7', '#f4f2e8', 'possession'], ['Atalanta', 'ATA', 'bergamo', 4, '#1e71b8', '#252921', 'press'], ['Roma', 'ROM', 'rome', 3, '#8e1f2f', '#f0bc42', 'fortress'], ['Lazio', 'LAZ', 'rome', 3, '#87d8f7', '#f4f2e8', 'possession'], ['Fiorentina', 'FIO', 'florence', 3, '#482e92', '#f4f2e8', 'possession'], ['Bologna', 'BOL', 'bologna', 3, '#a21c26', '#1a2f48', 'press'], ['Torino', 'TOR', 'turin', 2, '#881f19', '#f4f2e8', 'fortress']]),
    L('GER', 'Bundesliga', 'Germany', 2, 'europe', [['Bayern Munich', 'FCB', 'munich', 5, '#dc052d', '#f4f2e8', 'possession'], ['Bayer Leverkusen', 'B04', 'leverkusen', 4, '#e32221', '#252921', 'possession'], ['Borussia Dortmund', 'BVB', 'dortmund', 4, '#fde100', '#252921', 'counter'], ['RB Leipzig', 'RBL', 'leipzig', 4, '#f4f2e8', '#dd0741', 'press'], ['Eintracht Frankfurt', 'SGE', 'frankfurt', 3, '#252921', '#e1000f', 'counter'], ['VfB Stuttgart', 'VFB', 'stuttgart', 3, '#f4f2e8', '#e32219', 'press'], ['SC Freiburg', 'SCF', 'freiburg', 2, '#252921', '#e2001a', 'fortress'], ['VfL Wolfsburg', 'WOB', 'wolfsburg', 2, '#65b32e', '#f4f2e8', 'counter'], ['Borussia Mönchengladbach', 'BMG', 'monchengladbach', 2, '#f4f2e8', '#252921', 'counter'], ['Werder Bremen', 'SVW', 'bremen', 2, '#1d9053', '#f4f2e8', 'direct']]),
    L('FRA', 'Ligue 1', 'France', 1, 'europe', [['Paris Saint-Germain', 'PSG', 'paris', 5, '#004170', '#da291c', 'possession'], ['Marseille', 'OM', 'marseille', 4, '#f4f2e8', '#2faee0', 'press'], ['Monaco', 'ASM', 'monaco', 4, '#e7182c', '#f4f2e8', 'counter'], ['Lille', 'LIL', 'lille', 3, '#e01e13', '#20325f', 'fortress'], ['Lyon', 'OL', 'lyon', 3, '#f4f2e8', '#da001a', 'flair'], ['Nice', 'NIC', 'nice', 3, '#252921', '#c8102e', 'fortress'], ['Lens', 'RCL', 'lens', 3, '#fbdd00', '#e2001a', 'press'], ['Rennes', 'REN', 'rennes', 2, '#e13327', '#252921', 'counter'], ['Nantes', 'NAN', 'nantes', 2, '#fcd405', '#00a650', 'direct'], ['Strasbourg', 'STR', 'strasbourg', 2, '#009fe3', '#f4f2e8', 'possession']]),
    L('POR', 'Primeira Liga', 'Portugal', 0, 'europe', [['Benfica', 'SLB', 'lisbon', 4, '#e83030', '#f4f2e8', 'possession'], ['FC Porto', 'FCP', 'porto', 4, '#00428c', '#f4f2e8', 'press'], ['Sporting CP', 'SCP', 'lisbon', 4, '#008057', '#f4f2e8', 'flair'], ['Braga', 'SCB', 'braga', 3, '#e2001a', '#f4f2e8', 'counter'], ['Vitória de Guimarães', 'VSC', 'guimaraes', 2, '#f4f2e8', '#252921', 'direct'], ['Boavista', 'BOA', 'porto', 1, '#252921', '#f4f2e8', 'fortress'], ['Famalicão', 'FAM', 'famalicao', 1, '#1e3a8a', '#f4f2e8', 'counter'], ['Rio Ave', 'RAV', 'viladoconde', 1, '#007a3d', '#f4f2e8', 'direct'], ['Gil Vicente', 'GVI', 'barcelos', 1, '#e30613', '#003da5', 'fortress'], ['Estoril', 'EST', 'estoril', 1, '#ffe100', '#1f4e9a', 'possession']]),
    L('NED', 'Eredivisie', 'Netherlands', 0, 'europe', [['PSV', 'PSV', 'eindhoven', 4, '#ed1c24', '#f4f2e8', 'possession'], ['Ajax', 'AJA', 'amsterdam', 4, '#f4f2e8', '#d2122e', 'possession'], ['Feyenoord', 'FEY', 'rotterdam', 4, '#e30613', '#f4f2e8', 'press'], ['AZ Alkmaar', 'AZ', 'alkmaar', 3, '#db0021', '#f4f2e8', 'counter'], ['FC Twente', 'TWE', 'enschede', 3, '#e2001a', '#f4f2e8', 'press'], ['FC Utrecht', 'UTR', 'utrecht', 2, '#f4f2e8', '#e30613', 'direct'], ['Heerenveen', 'HEE', 'heerenveen', 2, '#0055a5', '#f4f2e8', 'flair'], ['NEC Nijmegen', 'NEC', 'nijmegen', 1, '#c8102e', '#00a650', 'counter'], ['Sparta Rotterdam', 'SPA', 'rotterdam', 1, '#e2001a', '#f4f2e8', 'fortress'], ['Go Ahead Eagles', 'GAE', 'deventer', 1, '#e2001a', '#fde100', 'direct']]),
    L('BRA', 'Brasileirão', 'Brazil', 0, 'samerica', [['Flamengo', 'FLA', 'rio', 4, '#c8102e', '#252921', 'flair'], ['Palmeiras', 'PAL', 'saopaulo', 4, '#006437', '#f4f2e8', 'press'], ['Botafogo', 'BOT', 'rio', 3, '#252921', '#f4f2e8', 'counter'], ['São Paulo', 'SAO', 'saopaulo', 3, '#f4f2e8', '#e30613', 'possession'], ['Fluminense', 'FLU', 'rio', 3, '#7a1f3d', '#00613c', 'possession'], ['Atlético Mineiro', 'CAM', 'belohorizonte', 3, '#252921', '#f4f2e8', 'direct'], ['Corinthians', 'COR', 'saopaulo', 3, '#f4f2e8', '#252921', 'fortress'], ['Internacional', 'SCI', 'portoalegre', 2, '#e30613', '#f4f2e8', 'counter'], ['Grêmio', 'GRE', 'portoalegre', 2, '#0d80bf', '#252921', 'direct'], ['Santos', 'SAN', 'santos', 2, '#f4f2e8', '#252921', 'flair']]),
    L('USA', 'MLS', 'United States', -3, 'namerica', [['Inter Miami', 'MIA', 'miami', 3, '#f7b5cd', '#231f20', 'possession'], ['LAFC', 'LAFC', 'losangeles', 3, '#252921', '#c39e6d', 'counter'], ['LA Galaxy', 'LAG', 'losangeles', 3, '#00245d', '#ffd200', 'flair'], ['Columbus Crew', 'CLB', 'columbus', 2, '#fedd00', '#252921', 'possession'], ['Seattle Sounders', 'SEA', 'seattle', 2, '#5d9741', '#005595', 'press'], ['FC Cincinnati', 'CIN', 'cincinnati', 2, '#003087', '#fe5000', 'press'], ['New York City FC', 'NYC', 'newyork', 2, '#6cace4', '#041e42', 'possession'], ['Atlanta United', 'ATL', 'atlanta', 2, '#80000a', '#252921', 'counter'], ['Orlando City', 'ORL', 'orlando', 2, '#633492', '#f4f2e8', 'flair'], ['New York Red Bulls', 'RBNY', 'newyork', 1, '#f4f2e8', '#ed1e36', 'press']]),
    L('JPN', 'J1 League', 'Japan', -4, 'asia', [['Vissel Kobe', 'KOB', 'kobe', 2, '#9b1b30', '#f4f2e8', 'press'], ['Yokohama F. Marinos', 'YFM', 'yokohama', 2, '#004098', '#f4f2e8', 'counter'], ['Kawasaki Frontale', 'KAW', 'kawasaki', 2, '#23b7e5', '#252921', 'possession'], ['Sanfrecce Hiroshima', 'HIR', 'hiroshima', 2, '#5c2d91', '#f4f2e8', 'press'], ['Kashima Antlers', 'KAS', 'kashima', 2, '#b71c1c', '#252921', 'fortress'], ['Urawa Red Diamonds', 'URA', 'saitama', 2, '#e60012', '#252921', 'direct'], ['Gamba Osaka', 'GAM', 'osaka', 1, '#0055a4', '#252921', 'possession'], ['Cerezo Osaka', 'CER', 'osaka', 1, '#e4007f', '#002d62', 'counter'], ['FC Tokyo', 'FCT', 'tokyo', 1, '#0b2a7f', '#e60012', 'flair'], ['Nagoya Grampus', 'NAG', 'nagoya', 1, '#d80c18', '#f2c94c', 'fortress']])
  ].map(league => [league.id, league]));
  const CLUBS = Object.fromEntries(Object.values(LEAGUES).flatMap(league => league.clubs).map(club => [club.id, club]));
  const clubRating = club => 56 + club.tier * 5 + LEAGUES[club.league].mod;
  const clubsIn = cityId => Object.values(CLUBS).filter(club => club.city === cityId);
  // Youth academies for countries without a league here (real clubs' academies).
  const ACADEMIES = {
    BEL: [['Anderlecht', 'AND', '#4b2884', '#f4f2e8'], ['Club Brugge', 'CLU', '#0070c0', '#252921'], ['KRC Genk', 'GNK', '#1e40af', '#f4f2e8'], ['Standard Liège', 'STL', '#e30613', '#f4f2e8'], ['KAA Gent', 'GNT', '#0b3a87', '#f4f2e8'], ['Royal Antwerp', 'ANT', '#e30613', '#f2c94c']],
    CRO: [['Dinamo Zagreb', 'DIN', '#0033a0', '#f4f2e8'], ['Hajduk Split', 'HAJ', '#f4f2e8', '#0033a0'], ['HNK Rijeka', 'RIJ', '#f4f2e8', '#00aeef'], ['NK Osijek', 'OSI', '#0051a5', '#f4f2e8'], ['Lokomotiva Zagreb', 'LOK', '#003da5', '#e30613'], ['HNK Gorica', 'GOR', '#e30613', '#252921']],
    ARG: [['Boca Juniors', 'BOC', '#003da5', '#f2c94c'], ['River Plate', 'RIV', '#f4f2e8', '#e30613'], ['Racing Club', 'RAC', '#8fc1e3', '#f4f2e8'], ['Independiente', 'IND', '#e30613', '#f4f2e8'], ['San Lorenzo', 'SLO', '#0033a0', '#e30613'], ['Estudiantes', 'EDL', '#e30613', '#f4f2e8']],
    MEX: [['Club América', 'AME', '#f2c94c', '#003da5'], ['Chivas', 'CHI', '#e30613', '#f4f2e8'], ['Cruz Azul', 'CRU', '#0033a0', '#f4f2e8'], ['Pumas UNAM', 'PUM', '#002b5c', '#c9a84c'], ['Monterrey', 'MTY', '#002b5c', '#f4f2e8'], ['Tigres UANL', 'TIG', '#f2c94c', '#003da5']],
    NGA: [['Enyimba', 'ENY', '#003da5', '#f4f2e8'], ['Rangers International', 'RAN', '#e30613', '#f4f2e8'], ['Kano Pillars', 'KAN', '#f2c94c', '#3c7a4a'], ['Shooting Stars', 'SHO', '#0033a0', '#f4f2e8'], ['Rivers United', 'RIU', '#3c7a4a', '#f4f2e8'], ['Remo Stars', 'REM', '#e30613', '#f2c94c']],
    SEN: [['ASC Jaraaf', 'JAR', '#3c7a4a', '#f4f2e8'], ['Génération Foot', 'GEF', '#f2c94c', '#252921'], ['Casa Sports', 'CAS', '#e30613', '#f4f2e8'], ['Teungueth FC', 'TFC', '#e07b39', '#252921'], ['AS Pikine', 'PIK', '#003da5', '#f4f2e8'], ['US Gorée', 'GOE', '#e30613', '#f2c94c']],
    MAR: [['Wydad AC', 'WAC', '#e30613', '#f4f2e8'], ['Raja Casablanca', 'RCA', '#00a650', '#f4f2e8'], ['AS FAR', 'FAR', '#252921', '#e30613'], ['RS Berkane', 'RSB', '#e07b39', '#252921'], ['FUS Rabat', 'FUS', '#0033a0', '#f4f2e8'], ['Maghreb Fès', 'MAS', '#f2c94c', '#252921']],
    KOR: [['FC Seoul', 'SEO', '#e30613', '#252921'], ['Ulsan HD', 'ULS', '#003da5', '#f2c94c'], ['Jeonbuk Hyundai Motors', 'JEO', '#00a650', '#f4f2e8'], ['Pohang Steelers', 'POH', '#e30613', '#252921'], ['Suwon Samsung Bluewings', 'SUW', '#003da5', '#f4f2e8'], ['Daegu FC', 'DAE', '#8fc1e3', '#f4f2e8']]
  };

  // Each country's knockout cup: the league's ten clubs and six real clubs from outside it
  // here, rated below the league ([name, short, tier, colour, colour]).
  const CUPS = {
    ENG: ['FA Cup', [['Leeds United', 'LEE', 1, '#f4f2e8', '#1d428a'], ['Sunderland', 'SUN', 1, '#eb172b', '#f4f2e8'], ['Leicester City', 'LEI', 1, '#003090', '#f4f2e8'], ['Southampton', 'SOU', 1, '#d71920', '#f4f2e8'], ['Sheffield Wednesday', 'SHW', 0, '#0e5bab', '#f4f2e8'], ['Wrexham', 'WRE', 0, '#d6001c', '#f4f2e8']]],
    ESP: ['Copa del Rey', [['Celta Vigo', 'CEL', 1, '#8ac3ee', '#f4f2e8'], ['Osasuna', 'OSA', 1, '#d91a21', '#0a346f'], ['Getafe', 'GET', 1, '#005999', '#f4f2e8'], ['Real Zaragoza', 'ZAR', 0, '#f4f2e8', '#0047ab'], ['Racing Santander', 'RAC', 0, '#f4f2e8', '#00a650'], ['Sporting Gijón', 'SPO', 0, '#e30613', '#f4f2e8']]],
    ITA: ['Coppa Italia', [['Genoa', 'GEN', 1, '#a50e2d', '#002e5d'], ['Udinese', 'UDI', 1, '#f4f2e8', '#252921'], ['Parma', 'PAR', 1, '#f4f2e8', '#fcd116'], ['Sampdoria', 'SAM', 0, '#1b5497', '#f4f2e8'], ['Palermo', 'PAL', 0, '#f4a0b8', '#252921'], ['Bari', 'BRI', 0, '#e30613', '#f4f2e8']]],
    GER: ['DFB-Pokal', [['Union Berlin', 'FCU', 1, '#d4011d', '#f4f2e8'], ['Hamburger SV', 'HSV', 1, '#f4f2e8', '#0a3f86'], ['Schalke 04', 'S04', 1, '#004d9d', '#f4f2e8'], ['1. FC Köln', 'KOE', 1, '#f4f2e8', '#e30613'], ['Hertha BSC', 'BSC', 0, '#005ca9', '#f4f2e8'], ['Fortuna Düsseldorf', 'F95', 0, '#e30613', '#f4f2e8']]],
    FRA: ['Coupe de France', [['Saint-Étienne', 'STE', 1, '#00a650', '#f4f2e8'], ['Toulouse', 'TFC', 1, '#5b2c83', '#f4f2e8'], ['Auxerre', 'AUX', 1, '#f4f2e8', '#0060a9'], ['Bordeaux', 'BOR', 0, '#0a2240', '#f4f2e8'], ['Montpellier', 'MTP', 0, '#0a2a5c', '#f58220'], ['Le Havre', 'HAC', 0, '#8fc1e3', '#0a2240']]],
    POR: ['Taça de Portugal', [['Moreirense', 'MOR', 0, '#00a650', '#f4f2e8'], ['Arouca', 'ARO', 0, '#fde047', '#0047ab'], ['Casa Pia', 'CPA', 0, '#252921', '#f4f2e8'], ['Santa Clara', 'SCL', 0, '#e30613', '#f4f2e8'], ['Vitória de Setúbal', 'VSE', 0, '#0bb363', '#f4f2e8'], ['Académica', 'ACA', 0, '#252921', '#f4f2e8']]],
    NED: ['KNVB Cup', [['FC Groningen', 'GRO', 0, '#00a650', '#f4f2e8'], ['PEC Zwolle', 'PEC', 0, '#0057b8', '#f4f2e8'], ['Vitesse', 'VIT', 0, '#fde047', '#252921'], ['Fortuna Sittard', 'FOR', 0, '#fde047', '#00a650'], ['NAC Breda', 'NAC', 0, '#fde047', '#252921'], ['Heracles Almelo', 'HER', 0, '#252921', '#f4f2e8']]],
    BRA: ['Copa do Brasil', [['Vasco da Gama', 'VAS', 1, '#252921', '#f4f2e8'], ['Cruzeiro', 'CRU', 1, '#0033a0', '#f4f2e8'], ['Bahia', 'BAH', 1, '#0033a0', '#e30613'], ['Fortaleza', 'FOR', 1, '#e30613', '#0033a0'], ['Athletico Paranaense', 'CAP', 1, '#e30613', '#252921'], ['Ceará', 'CEA', 0, '#252921', '#f4f2e8']]],
    USA: ['U.S. Open Cup', [['Sacramento Republic', 'SAC', 0, '#8a1538', '#f4f2e8'], ['Louisville City', 'LOU', 0, '#5b2c83', '#f2c94c'], ['Phoenix Rising', 'PHX', 0, '#e30613', '#252921'], ['Tampa Bay Rowdies', 'TBR', 0, '#00a650', '#fde047'], ['Charleston Battery', 'CHS', 0, '#fde047', '#252921'], ['Detroit City', 'DET', 0, '#7a263a', '#f2c94c']]],
    JPN: ["Emperor's Cup", [['Kashiwa Reysol', 'KSW', 1, '#fde047', '#252921'], ['Shimizu S-Pulse', 'SHI', 0, '#f58220', '#f4f2e8'], ['Júbilo Iwata', 'IWA', 0, '#8fc1e3', '#f4f2e8'], ['Sagan Tosu', 'TOS', 0, '#8fc1e3', '#e8a0b8'], ['Albirex Niigata', 'NII', 0, '#f58220', '#0033a0'], ['Avispa Fukuoka', 'FUK', 0, '#0a2a5c', '#f4f2e8']]]
  };
  // Two more academies each for the eight-team under-18 cups of countries without a league here.
  const YOUTH_CUP = {
    BEL: [['Union Saint-Gilloise', 'USG', '#fde047', '#0033a0'], ['Cercle Brugge', 'CER', '#00a650', '#252921']],
    CRO: [['Istra 1961', 'IST', '#fde047', '#00a650'], ['Slaven Belupo', 'SLA', '#0033a0', '#f4f2e8']],
    ARG: [['Vélez Sarsfield', 'VEL', '#f4f2e8', '#0033a0'], ["Newell's Old Boys", 'NOB', '#e30613', '#252921']],
    MEX: [['Toluca', 'TOL', '#e30613', '#f4f2e8'], ['Santos Laguna', 'SAN', '#00a650', '#f4f2e8']],
    NGA: [['Lobi Stars', 'LOB', '#0033a0', '#f4f2e8'], ['Heartland', 'HEA', '#e30613', '#f4f2e8']],
    SEN: [['Diambars', 'DIA', '#f2c94c', '#252921'], ['AS Douanes', 'DOU', '#00a650', '#f4f2e8']],
    MAR: [['Hassania Agadir', 'HUS', '#e30613', '#f2c94c'], ['Ittihad Tanger', 'IRT', '#0033a0', '#f4f2e8']],
    KOR: [['Incheon United', 'INC', '#0033a0', '#252921'], ['Gangwon FC', 'GAN', '#e07b39', '#f4f2e8']]
  };
  const CUP_ROUNDS = { 16: ['Round of 16', 'Quarter-final', 'Semi-final', 'Final'], 8: ['Quarter-final', 'Semi-final', 'Final'] };
  // Each continent's champions competition: which clubs from the leagues here qualify
  // (`slots`, the top of last season's table) and real clubs from outside them
  // ([name, short, rating, nation, colour, colour]). `ko` lists the knockout rounds and
  // their legs; `phase` is a league phase (each club meets two from every pot), a group
  // stage, or none.
  const CONTINENTAL = {
    europe: { id: 'UCL', name: 'Champions League', short: 'Champions League', phase: 'league', ko: [['Quarter-final', 2], ['Semi-final', 2], ['Final', 1]], slots: { ENG: 3, ESP: 3, ITA: 3, GER: 3, FRA: 2, POR: 2, NED: 2 }, extra: [] },
    samerica: { id: 'LIB', name: 'Copa Libertadores', short: 'Libertadores', phase: 'groups', ko: [['Quarter-final', 2], ['Semi-final', 2], ['Final', 1]], slots: { BRA: 5 }, extra: [
      ['River Plate', 'RIV', 74, 'ARG', '#f4f2e8', '#e30613'], ['Boca Juniors', 'BOC', 73, 'ARG', '#003da5', '#f2c94c'], ['Racing Club', 'RAC', 71, 'ARG', '#8fc1e3', '#f4f2e8'], ['Estudiantes', 'EDL', 70, 'ARG', '#e30613', '#f4f2e8'], ['Vélez Sarsfield', 'VEL', 69, 'ARG', '#f4f2e8', '#0033a0'],
      ['Peñarol', 'PEN', 67, 'URU', '#f2c94c', '#252921'], ['Nacional', 'NAC', 66, 'URU', '#f4f2e8', '#0033a0'], ['Independiente del Valle', 'IDV', 68, 'ECU', '#252921', '#0b5cad'], ['LDU Quito', 'LDU', 67, 'ECU', '#f4f2e8', '#e30613'], ['Olimpia', 'OLI', 64, 'PAR', '#f4f2e8', '#252921'], ['Colo-Colo', 'CCO', 64, 'CHI', '#f4f2e8', '#252921']] },
    namerica: { id: 'CCC', name: 'CONCACAF Champions Cup', short: 'Champions Cup', phase: null, ko: [['Round of 16', 2], ['Quarter-final', 2], ['Semi-final', 2], ['Final', 1]], slots: { USA: 5 }, extra: [
      ['Club América', 'AME', 71, 'MEX', '#f2c94c', '#003da5'], ['Monterrey', 'MTY', 70, 'MEX', '#002b5c', '#f4f2e8'], ['Tigres UANL', 'TIG', 70, 'MEX', '#f2c94c', '#003da5'], ['Cruz Azul', 'CRU', 69, 'MEX', '#0033a0', '#f4f2e8'], ['Toluca', 'TOL', 68, 'MEX', '#e30613', '#f4f2e8'], ['Pachuca', 'PAC', 67, 'MEX', '#0033a0', '#f4f2e8'], ['Chivas', 'CHV', 66, 'MEX', '#e30613', '#f4f2e8'],
      ['Vancouver Whitecaps', 'VAN', 62, 'CAN', '#002b5c', '#f4f2e8'], ['Saprissa', 'SAP', 59, 'CRC', '#5b2c83', '#f4f2e8'], ['Alajuelense', 'LDA', 59, 'CRC', '#e30613', '#252921'], ['CD Olimpia', 'OLH', 57, 'HON', '#f4f2e8', '#0033a0']] },
    asia: { id: 'ACL', name: 'AFC Champions League Elite', short: 'ACL Elite', phase: 'league', ko: [['Quarter-final', 1], ['Semi-final', 1], ['Final', 1]], slots: { JPN: 3 }, extra: [
      ['Al-Hilal', 'HIL', 70, 'KSA', '#0047ab', '#f4f2e8'], ['Al-Nassr', 'NAS', 69, 'KSA', '#fde047', '#0033a0'], ['Al-Ittihad', 'ITT', 68, 'KSA', '#fde047', '#252921'], ['Al-Ahli', 'AHL', 68, 'KSA', '#00a650', '#f4f2e8'],
      ['Ulsan HD', 'ULS', 62, 'KOR', '#003da5', '#f2c94c'], ['Jeonbuk Hyundai Motors', 'JEO', 61, 'KOR', '#00a650', '#f4f2e8'], ['Pohang Steelers', 'POH', 60, 'KOR', '#e30613', '#252921'],
      ['Al-Sadd', 'SAD', 61, 'QAT', '#f4f2e8', '#252921'], ['Al-Duhail', 'DUH', 60, 'QAT', '#8a1538', '#f4f2e8'], ['Al-Ain', 'AIN', 61, 'UAE', '#5b2c83', '#f4f2e8'], ['Shabab Al-Ahli', 'SHA', 61, 'UAE', '#e30613', '#252921'],
      ['Shanghai Port', 'SHP', 60, 'CHN', '#e30613', '#f4f2e8'], ['Shanghai Shenhua', 'SHE', 59, 'CHN', '#0033a0', '#f4f2e8'], ['Buriram United', 'BUR', 57, 'THA', '#0033a0', '#e07b39'], ['Central Coast Mariners', 'CCM', 56, 'AUS', '#fde047', '#0033a0']] }
  };

  // Mentors are real legends and current stars. Their lines are invented coaching tips, never quotes.
  const P = (id, name, kind, country, at, drill, stats, unlock, look, intro, extra = {}) => ({ id, name, kind, country, at, drill, stats, unlock, look: { boots: 0, ...look }, intro, ...extra });
  const MENTORS = [
    P('henry', 'Thierry Henry', 'Legend', 'FRA', 'london', 'finishing', ['finishing', 'acceleration'], 3, { skin: 4, hair: 5, hairColor: 0, beard: 1 }, 'Attack the space early. Look at the keeper, then pick the corner he cannot reach.'),
    P('drogba', 'Didier Drogba', 'Legend', 'CIV', 'london', 'strength', ['strength', 'finishing'], 4, { skin: 5, hair: 0, hairColor: 0, beard: 2 }, 'Use your body. Feel the defender first, then hold your ground.'),
    P('beckham', 'David Beckham', 'Legend', 'ENG', 'manchester', 'cross', ['crossing', 'shotPower'], 2, { skin: 1, hair: 1, hairColor: 3, beard: 1 }, 'Strike across the ball. Pick out the runner before he arrives.'),
    P('haaland', 'Erling Haaland', 'Current star', 'NOR', 'manchester', 'power', ['shotPower', 'strength'], 1, { skin: 0, hair: 6, hairColor: 3 }, 'Strong first touch, then hit it hard and low.'),
    P('salah', 'Mohamed Salah', 'Current star', 'EGY', 'liverpool', 'sprint', ['acceleration', 'finishing'], 1, { skin: 3, hair: 2, hairColor: 0, beard: 2 }, 'Explode out of the first step. Speed wins you half a yard.'),
    P('vandijk', 'Virgil van Dijk', 'Current star', 'NED', 'liverpool', 'tackle', ['tackling', 'strength'], 1, { skin: 3, hair: 1, hairColor: 0, beard: 2 }, 'Stay on your feet. Wait for the heavy touch, then take the ball.'),
    P('kane', 'Harry Kane', 'Current star', 'ENG', 'munich', 'finishing', ['finishing', 'longShots'], 1, { skin: 0, hair: 1, hairColor: 1, beard: 1 }, 'Set your body early and pass the ball into the net.'),
    P('robertocarlos', 'Roberto Carlos', 'Legend', 'BRA', 'madrid', 'power', ['shotPower', 'longShots'], 3, { skin: 3, hair: 5, hairColor: 0 }, 'Long run-up, laces through the ball. Trust the swerve.'),
    P('xavi', 'Xavi Hernández', 'Legend', 'ESP', 'barcelona', 'quiz', ['footballIQ', 'vision'], 6, { skin: 1, hair: 1, hairColor: 1, beard: 1 }, 'Think before the ball arrives. The game is about space and time.'),
    P('mbappe', 'Kylian Mbappé', 'Current star', 'FRA', 'paris', 'sprint', ['sprintSpeed', 'acceleration'], 1, { skin: 4, hair: 0, hairColor: 0 }, 'Short steps, then long strides. Accelerate through the line.'),
    P('zidane', 'Zinedine Zidane', 'Legend', 'FRA', 'marseille', 'slalom', ['ballControl', 'vision'], 5, { skin: 1, hair: 5, hairColor: 0, beard: 1 }, 'Keep the ball close. Let it move with you, not away from you.'),
    P('pirlo', 'Andrea Pirlo', 'Legend', 'ITA', 'turin', 'pass', ['vision', 'shortPass'], 4, { skin: 1, hair: 3, hairColor: 0, beard: 2 }, 'Lift your head. Find the pass nobody else sees.'),
    P('maldini', 'Paolo Maldini', 'Legend', 'ITA', 'milan', 'tackle', ['tackling', 'footballIQ'], 4, { skin: 1, hair: 1, hairColor: 5 }, 'Read the attacker. Positioning first, tackle last.'),
    P('totti', 'Francesco Totti', 'Legend', 'ITA', 'rome', 'long', ['longShots', 'vision'], 3, { skin: 1, hair: 1, hairColor: 1, beard: 1 }, 'Keeper off his line? That is your chance from distance.'),
    P('ronaldo', 'Cristiano Ronaldo', 'Current star', 'POR', 'lisbon', 'long', ['longShots', 'shotPower'], 1, { skin: 2, hair: 1, hairColor: 0 }, 'Practise the strike every day. Power, with perfect technique.'),
    P('bergkamp', 'Dennis Bergkamp', 'Legend', 'NED', 'amsterdam', 'pass', ['shortPass', 'ballControl'], 4, { skin: 0, hair: 1, hairColor: 5 }, 'Your first touch decides everything. Make it count.'),
    P('debruyne', 'Kevin De Bruyne', 'Current star', 'BEL', 'brussels', 'cross', ['crossing', 'vision'], 1, { skin: 0, hair: 1, hairColor: 4, beard: 1 }, 'Whip it into the space between the keeper and the defenders.'),
    P('modric', 'Luka Modrić', 'Current star', 'CRO', 'zagreb', 'endurance', ['stamina', 'vision'], 1, { skin: 0, hair: 3, hairColor: 3 }, 'Keep running, keep thinking. Stamina wins the second half.'),
    P('ronaldinho', 'Ronaldinho', 'Legend', 'BRA', 'rio', 'combo', ['flair', 'agility'], 5, { skin: 4, hair: 3, hairColor: 0 }, 'Play with joy. A trick only works if you believe in it.', { acc: { headband: true } }),
    P('messi', 'Lionel Messi', 'Current star', 'ARG', 'rosario', 'slalom', ['agility', 'ballControl'], 1, { skin: 1, hair: 1, hairColor: 1, beard: 2 }, 'Stay low, keep it close, change direction late.', { variant: 'fast' }),
    P('pulisic', 'Christian Pulisic', 'Current star', 'USA', 'newyork', 'endurance', ['stamina', 'acceleration'], 1, { skin: 0, hair: 1, hairColor: 1 }, 'Keep your legs fresh. Pace yourself, then burst.'),
    P('marquez', 'Rafael Márquez', 'Legend', 'MEX', 'guadalajara', 'strength', ['strength', 'tackling'], 2, { skin: 2, hair: 3, hairColor: 0, beard: 1 }, 'Win the duel with your timing and your shoulder.'),
    P('okocha', 'Jay-Jay Okocha', 'Legend', 'NGA', 'lagos', 'combo', ['flair', 'ballControl'], 2, { skin: 5, hair: 0, hairColor: 0, beard: 1 }, 'Football is for fun. Dance with the ball.'),
    P('mane', 'Sadio Mané', 'Current star', 'SEN', 'dakar', 'sprint', ['sprintSpeed', 'stamina'], 1, { skin: 5, hair: 0, hairColor: 0, beard: 1 }, 'Fast feet, fast mind. Run like the game depends on it.'),
    P('hakimi', 'Achraf Hakimi', 'Current star', 'MAR', 'casablanca', 'endurance', ['stamina', 'crossing'], 1, { skin: 3, hair: 2, hairColor: 0, beard: 1 }, 'Up and down the wing all game. Your engine is your weapon.'),
    P('mitoma', 'Kaoru Mitoma', 'Current star', 'JPN', 'tokyo', 'slalom', ['agility', 'acceleration'], 1, { skin: 0, hair: 1, hairColor: 0 }, "Lean, drop the shoulder, go. Study the defender's balance.", { variant: 'fast' }),
    P('son', 'Son Heung-min', 'Current star', 'KOR', 'seoul', 'finishing', ['finishing', 'longShots'], 1, { skin: 0, hair: 1, hairColor: 0 }, 'Both feet. Strike from anywhere.')
  ];
  const SHORT = { xavi: 'Xavi', vandijk: 'Van Dijk', robertocarlos: 'Roberto Carlos', son: 'Son', ronaldinho: 'Ronaldinho', okocha: 'Okocha' };
  for (const m of MENTORS) { m.kit = COUNTRY_KIT(m.country); m.city = CITY[m.at].name; m.nick = SHORT[m.id] || m.name.split(' ').pop(); }
  function COUNTRY_KIT(id) { const c = COUNTRIES.find(item => item.id === id); return c ? c.kit : EXTRA_FLAGS[id].kit; }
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
  const freshSeason = () => ({ apps: 0, goals: 0, assists: 0, tackles: 0, ratingSum: 0, lgApps: 0, lgGoals: 0, yellows: 0, reds: 0, log: [] });
  const freshWorld = home => ({ city: home, home, day: 1, hour: 8, energy: 100, x: null, y: null, dir: 'down', played: false, daily: {}, quests: {} });
  const freshLife = () => ({
    followers: 120, owned: {}, outfit: { top: 'tee-white', bottom: 'jeans-blue', shoes: 'sneaker-white', hat: null, glasses: null, chain: null, watch: null },
    phone: 'basic', cars: [], carAt: null, homes: {}, savings: 0, agent: null, tx: [], posts: [], photos: [], threads: {}, news: [], wallpaper: 0, interview: 0, inCar: false,
    games: {}, stickers: {}, runs: {}
  });
  const homeCityFor = career => career.youth ? HOME_CITY[career.country] : CLUBS[career.club].city;

  function newCareer({ name, country, position, look = {} }) {
    const c = COUNTRY[country], p = POSITIONS[position];
    const stats = {};
    const height = HEIGHTS[look.height] ? look.height : 'Average';
    for (const main of MAINS) for (const sub of SUBS[main]) stats[sub] = clamp(46 + p.profile[main] + (p.bias[sub] || 0) + (c.trait[sub] || 0) + (HEIGHTS[height].mods[sub] || 0), 25, 72);
    const home = HOME_CITY[country];
    const career = {
      v: 3, name, country, position, playPos: position,
      look: { skin: 2, hair: 1, hairColor: 0, beard: 0, boots: 0, number: 9, foot: 'Right', celebration: CELEBRATIONS[0], ...look, height }, stats, settings: { celebrate: 'full' }, office: null,
      money: 600, form: 60, boots: [0, 1, 2, 3, 4], world: freshWorld(home), life: freshLife(),
      level: 1, xp: 0, sp: 3, rep: 0, unlocked: {}, learned: [], equipped: [], acc: {},
      medals: {}, season: 1, week: 1, sessions: 2, age: 17, club: null, youth: true, league: null,
      apps: 0, totals: { apps: 0, goals: 0, assists: 0, tackles: 0, motm: 0 }, seasonStats: freshSeason(),
      history: [], trophies: [], offers: [], inbox: [], intl: { called: false, caps: 0, goals: 0, done: {} },
      contract: null, talks: null, deal: null, talkOff: {}, persona: PE.fresh(), legends: LG.fresh(),
      injury: null, ban: 0, awards: []
    };
    const first = p.moves.find(id => MOVES[id].stars === 1);
    career.unlocked['move:' + first] = true;
    career.equipped = [first];
    career.league = youthLeague(country);
    career.club = career.league.teams[0].id;
    career.cup = newCup(career);
    career.euro = null;
    message(career, 'Welcome to the academy', `${career.league.teams[0].name} have handed you a youth contract. Train with mentors, play well, and the scouts will come.`);
    return career;
  }
  // A specialty opened (D42): news, and the tree row and mastery it brings.
  function legendNews(career, ids) {
    for (const id of ids || []) { const l = LG.LEGEND[id]; message(career, `Specialty unlocked: ${l.name}`, `${l.title}. Its own skill tree is open on the Specialties screen (street wear, skill moves, celebrations and more), and its mastery grows as you play like ${l.short}. Choose your active specialty there too.`); }
  }
  // Pick the active specialty: only that one's mastery perks apply, and only it earns mastery.
  const setLegend = (career, id) => LG.setActive(career.legends, id);
  function message(career, title, body) {
    career.inbox.unshift({ title, body, when: `S${career.season} · W${career.week}` });
    career.inbox.length = Math.min(career.inbox.length, 20);
  }

  // ---------- Calendar ----------
  const seasonLabel = season => `${2025 + season}/${String(2026 + season).slice(-2)}`;
  // The calendar year a season starts in, and a real person's age that autumn (null when the birth year is unknown).
  const yearOf = season => 2025 + season;
  const ageIn = (born, season) => born ? yearOf(season) - born : null;
  const seasonLength = career => career.league ? (career.league.plan || career.league.fixtures).length : 10;
  const intlWeeks = career => { const n = seasonLength(career); return [Math.round(n * .3), Math.round(n * .7)]; };
  function dateFor(season, week, day) {
    const year = 2025 + season;
    const start = new Date(Date.UTC(year, 7, 1));
    while (start.getUTCDay() !== 1) start.setUTCDate(start.getUTCDate() + 1);
    start.setUTCDate(start.getUTCDate() + (week - 1) * 7 + (day - 1));
    return { d: start.getUTCDate(), m: start.getUTCMonth(), y: start.getUTCFullYear() };
  }
  function dateText(career, day = career.world?.day || 1, week = career.week) {
    const dt = dateFor(career.season, Math.min(week, seasonLength(career) + 1), day);
    return `${DAYS[day - 1]} ${dt.d} ${MONTHS[dt.m]}`;
  }

  // ---------- Levels and XP ----------
  const xpNeeded = level => 80 + 40 * level;
  function addXP(career, amount) {
    const gained = [];
    career.xp += Math.round(amount * (1 + (effects(career).xpBoost || 0)));
    while (career.level < 60 && career.xp >= xpNeeded(career.level)) {
      career.xp -= xpNeeded(career.level);
      career.level++;
      const points = career.level % 5 === 0 ? 3 : 2, pp = career.level % 5 === 0 ? 2 : 1;
      career.sp += points;
      if (career.persona) career.persona.pp += pp;
      gained.push({ level: career.level, points, pp });
    }
    if (career.level >= 60) career.xp = 0;
    return gained;
  }
  // Side games around the city: the stat each one trains. Reaching silver and gold for the
  // first time each add 1 to that stat; every play earns XP, the first of the day the most.
  const SIDE_GAMES = {
    keepy: { name: 'Keepy-uppy', stat: 'ballControl' },
    crossbar: { name: 'Crossbar challenge', stat: 'longShots' },
    volley: { name: 'Football tennis', stat: 'agility' },
    quiz: { name: 'Quiz night', stat: 'footballIQ' }
  };
  const SIDE_INSTINCT = { keepy: ['showman', 3], crossbar: ['cold', 3], volley: ['team', 3], quiz: ['leader', 3] };
  function sideGame(career, kind, result, firstToday) {
    const game = SIDE_GAMES[kind], games = (career.life.games ||= {});
    const rec = (games[kind] ||= { plays: 0, best: null, medal: 0 });
    const medal = clamp(Math.round(Number(result.medal) || 0), 0, 3), best = Number.isFinite(result.best) ? result.best : null;
    rec.plays++;
    const newBest = best != null && (rec.best == null || best > rec.best);
    if (newBest) rec.best = best;
    const steps = [2, 3].filter(m => medal >= m && rec.medal < m).length;
    rec.medal = Math.max(rec.medal, medal);
    const before = career.stats[game.stat];
    if (steps) career.stats[game.stat] = Math.min(99, before + steps);
    const xp = Math.round([4, 10, 16, 24][medal] * (firstToday ? 1 : .5));
    const levels = addXP(career, xp);
    const [trait, amount] = SIDE_INSTINCT[kind] || [];
    const urges = trait ? PE.gain(career.persona, trait, firstToday ? amount + medal : 1) : 0;
    return { medal, xp, levels, stat: career.stats[game.stat] - before, statName: LABEL[game.stat], newBest, best: rec.best, urges, trait };
  }
  const REP_TITLES = [[0, 'Unknown'], [50, 'Prospect'], [150, 'Rising Star'], [300, 'Established'], [500, 'Star'], [750, 'World Class'], [900, 'Icon']];
  const repTitle = rep => (REP_TITLES.filter(([min]) => rep >= min).pop() || REP_TITLES[0])[1];

  // ---------- Skill trees ----------
  function treeInfo(career) {
    const club = career.youth ? null : CLUBS[career.club];
    return {
      group: POSITIONS[career.position].group, primary: career.position, learned: career.learned, pool: movePool(career),
      positions: POSITION_ORDER.map(id => ({ id, name: POSITIONS[id].name, group: POSITIONS[id].group })).filter(p => career.learned.includes(p.id) || POSITIONS[career.position].learn.includes(p.id) || p.id === career.position),
      learnable: POSITIONS[career.position].learn, country: COUNTRY[career.country], clubId: club?.id, clubStyle: club?.style, youth: career.youth,
      legends: LG.LEGENDS.map(l => ({ id: l.id, short: l.short, rows: LG.ROWS, nodes: LG.treeNodes(l) })), item: id => SH.ITEM[id]
    };
  }
  const trees = career => TR.build(treeInfo(career));
  const allNodes = career => trees(career).nodes;
  const knowsStars = (career, stars) => Object.keys(career.unlocked).some(id => id.startsWith('move:') && MOVES[id.slice(5)]?.stars >= stars);
  function lockReason(career, node) {
    if (career.unlocked[node.id]) return 'Unlocked';
    if (node.restricted) return node.restricted;
    const req = node.req || {};
    if (req.legend && !LG.isOpen(career.legends, req.legend)) return `Unlock ${LG.LEGEND[req.legend].short}'s specialty first`;
    if (req.level && career.level < req.level) return `Reach level ${req.level}`;
    if (req.mastery && LG.level(career.legends, req.legend) < req.mastery) return `Reach ${LG.LEGEND[req.legend].short} mastery ${req.mastery}`;
    if (req.ovr && ovr(career) < req.ovr) return `Reach ${req.ovr} overall`;
    if (req.rep && career.rep < req.rep) return `Reach ${req.rep} reputation`;
    if (req.apps && career.apps < req.apps) return `Play ${req.apps} matches for this club`;
    if (req.caps && career.intl.caps < req.caps) return `Win ${req.caps} international caps`;
    if (req.learned && career.learned.length < req.learned) return `Learn ${req.learned} position${req.learned > 1 ? 's' : ''} first`;
    if (req.anyMove && !knowsStars(career, req.anyMove)) return `Unlock a ${req.anyMove}★ move first`;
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
    if (node.acc) career.acc[node.acc] = true;
    if (node.kind === 'callup') { career.intl.called = true; const [a, b] = intlWeeks(career); message(career, 'International call-up', `You are in the ${COUNTRY[career.country].name} squad. Internationals are on Thursdays in weeks ${a} and ${b}.`); }
    if (node.kind === 'move') career.unlocked['move:' + node.move] = true; // a legend's move counts as learned
    if (node.kind === 'move' && !career.equipped.includes(node.move) && career.equipped.length < moveSlots(career)) career.equipped.push(node.move);
    // Legends' trees (D43): items go to your wardrobe, boots to your boot bag, a celebration is used at once.
    if ((node.kind === 'wear' || node.kind === 'gear') && career.life) career.life.owned[node.item] = true;
    if (node.kind === 'boots' && !career.boots.includes(node.boots)) career.boots.push(node.boots);
    if (node.kind === 'celeb') career.look.celebration = node.celeb;
    return true;
  }
  // Goal celebrations you can pick: the standard ones, those unlocked in legends' trees and those from
  // the Celebrate tree (D45).
  const treeCelebrations = unlocked => TR.CELEB_TREE.celebs.flatMap((list, r) => list.filter((_, x) => unlocked[`cel:${r}:${x}`]).map(c => c[0]));
  const celebrations = career => [...CELEBRATIONS, ...LG.celebrations(career.unlocked), ...treeCelebrations(career.unlocked)];
  // The celebration for a goal: your chosen one, or with Encore's Mix (D45) a different one each time.
  const MIX = 'Mix';
  function celebrationFor(career, rng = Math.random) {
    const list = celebrations(career), pick = career.look.celebration;
    if (pick === MIX && effects(career).celebMix) return list[Math.floor(rng() * list.length) % list.length];
    return list.includes(pick) ? pick : 'Knee slide';
  }
  // ---------- The manager's office (D46; the talk itself is in manager.js) ----------
  // trust 0–100; a promise of starts, or of a chance to earn them; the game plan for the next match;
  // a goals target for the season; a player you tipped for the next window; signings made on your
  // word; whether you asked to leave; the armband. A new club means a new manager: it all resets.
  const freshOffice = club => ({ club, trust: 50, log: [], asked: {}, promise: null, plan: null, target: null, pitch: null, signings: [], listed: false, captain: null });
  const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
  const GAME_PLANS = {
    press: { name: 'High press', fx: { tackleWindow: .12, mateTackle: .08, staminaDrain: .12 }, about: 'Win it back high up the pitch: your tackles land more and team-mates harry, but you tire faster.' },
    counter: { name: 'Hit them on the break', fx: { burstBoost: .5, passSpeed: .12, longPass: .2 }, about: 'Quick, direct balls into space: faster bursts, firmer passes and truer long balls.' },
    keep: { name: 'Keep the ball', fx: { passWindow: .1, matePass: .08 }, about: 'Short passes and patience: your passes are truer and team-mates pass better.' },
    compact: { name: 'Stay compact', fx: { blockChance: .12, interceptReach: 4, teamBoost: .5 }, about: 'Deep and narrow: more blocked shots and cut-out passes, and a sturdier team.' }
  };
  const TRUST_WORDS = [[90, 'Total'], [75, 'Strong'], [60, 'Good'], [45, 'Fair'], [30, 'Cool'], [0, 'Frosty']];
  const trustWord = v => TRUST_WORDS.find(([at]) => v >= at)[1];
  function office(career) {
    if (!career.office || career.office.club !== career.club) career.office = freshOffice(career.club);
    return career.office;
  }
  const trust = (career, d) => { const o = office(career); o.trust = clamp(Math.round(o.trust + d), 0, 100); return o.trust; };
  // Signings made on your word in the last two seasons make the team around you stronger.
  const officeBoost = career => {
    const o = career.office;
    if (!o || o.club !== career.club) return 0;
    return Math.min(3, (o.signings || []).filter(x => x.club === career.club && x.season >= career.season - 1).length * .6) + (o.captain === career.club ? .5 : 0);
  };
  function effects(career) {
    const fx = {};
    const add = more => { for (const key in more) fx[key] = (fx[key] || 0) + more[key]; };
    for (const node of allNodes(career)) if (career.unlocked[node.id] && node.fx) add(node.fx);
    if (career.life) for (const id of Object.keys(career.life.owned)) { const item = SH.ITEM[id]; if (item && item.fx && SH.isActive(career, item)) add(item.fx); }
    if (career.life?.agent) add(SH.AGENTS[career.life.agent]?.fx || {});
    // The boots you wear (their effects were shown but not applied before D43).
    const boot = SH.ITEM['boots-' + career.look?.boots];
    if (boot && boot.fx) add(boot.fx);
    if (career.persona) add(PE.effects(career.persona));
    if (career.legends) add(LG.effects(career.legends));
    // The game plan agreed in the manager's office holds for the next match (D46).
    const op = career.office?.club === career.club ? career.office.plan : null;
    if (op && GAME_PLANS[op.id] && op.season === career.season && career.week - op.week <= 1) add(GAME_PLANS[op.id].fx);
    return fx;
  }
  // ---------- Persona: traits and playstyles (rules in persona.js) ----------
  const investTrait = (career, trait) => PE.invest(career.persona, trait);
  const upgradePlaystyle = (career, id) => PE.upgrade(career.persona, id);
  const instinct = (career, trait, amount) => PE.gain(career.persona, trait, amount);
  // An urge: embrace it for a free point in that trait (a PP if the trait is maxed), or let it go for XP.
  function resolveUrge(career, index, embrace) {
    const p = career.persona, trait = p?.urges[index];
    if (!trait) return null;
    p.urges.splice(index, 1);
    let levels = [], pp = false;
    if (embrace && p.pts[trait] < PE.MAX_POINTS) PE.raise(p, trait);
    else if (embrace) { p.pp++; pp = true; }
    else levels = addXP(career, PE.LET_GO_XP);
    PE.settle(p);
    return { trait, embrace: !!embrace, pp, levels };
  }
  // A sports psychologist: every PP spent comes back, for a fee.
  function resetPersona(career) {
    const cost = PE.resetCost(career.level), p = career.persona;
    if (!p || !p.paid || career.money < cost) return null;
    career.money -= cost;
    logMoney(career, 'Sports psychologist', -cost);
    return { refund: PE.reset(p), cost };
  }
  const moveSlots = career => POSITIONS[career.position].slots + career.learned.length + (effects(career).moveSlots || 0);
  function movePool(career) {
    const pool = new Set();
    for (const pos of [career.position, ...career.learned]) POSITIONS[pos].moves.forEach(id => pool.add(id));
    for (const id of LG.taughtMoves(career.unlocked)) pool.add(id); // learned from a legend (D43)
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
    for (const node of allNodes(career)) if (node.acc && career.unlocked[node.id]) owned.add(node.acc);
    return owned;
  }
  const playablePositions = career => [career.position, ...career.learned];
  const maxEnergy = career => 100 + (effects(career).maxEnergy || 0) + SH.homeEnergy(career);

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
    let bonusSp = 0;
    if (improved) career.rep = Math.min(1000, career.rep + medal * 2);
    if (improved && best === 3) { career.sp += 1; bonusSp = 1; }
    const xp = improved ? 30 + 15 * tier + medal * 10 : 10;
    const levels = addXP(career, xp);
    // Putting the hours in with a mentor is what a Workhorse does (most when you improve).
    const urges = PE.gain(career.persona, 'grinder', improved ? 4 + medal : 1);
    return { gains, levels, medal, improved, xp, bonusSp, urges };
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
  // Two league rounds a week, so every pair meets four times, as in a ten-club league
  // like Switzerland's. The second pair of meetings comes in a different order.
  function seasonFixtures(n) {
    const first = roundRobin(n), swap = i => i === 0 ? 0 : i % (n - 1) + 1;
    return [...first, ...first.map(pairs => pairs.map(([a, b]) => [swap(a), swap(b)]))];
  }
  // plan[week - 1] lists that week's rounds: [midweek, weekend], or just [weekend].
  const weeklyPlan = rounds => Array.from({ length: Math.ceil(rounds / 2) }, (_, w) => 2 * w + 1 < rounds ? [2 * w, 2 * w + 1] : [2 * w]);
  const freshTable = teams => Object.fromEntries(teams.map(team => [team.id, { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }]));
  function newLeague(id, name, teams) {
    const fixtures = seasonFixtures(teams.length);
    const league = { id, name, teams, table: freshTable(teams), fixtures, plan: weeklyPlan(fixtures.length), next: 0, results: [] };
    league.scorers = rivalScorers(league);
    return league;
  }
  function youthLeague(countryId) {
    const c = COUNTRY[countryId], home = HOME_CITY[countryId];
    let teams;
    if (c.league) {
      const clubs = LEAGUES[c.league].clubs;
      const academy = clubs.find(club => club.city === home) || clubs[0];
      const others = clubs.filter(club => club !== academy).slice(0, 5);
      teams = [academy, ...others].map((club, i) => ({ id: 'Y' + i, name: club.name + ' U18', short: club.short, colors: club.colors, rating: 48 + Math.round(club.tier * 1.6), parent: club.id }));
    } else teams = ACADEMIES[countryId].map(([name, short, c1, c2], i) => ({ id: 'Y' + i, name: name + ' U18', short, colors: [c1, c2], rating: [54, 55, 52, 53, 50, 51][i] }));
    return newLeague('youth', `${c.name} · U18 League`, teams);
  }
  function proLeague(leagueId) {
    const league = LEAGUES[leagueId];
    const teams = league.clubs.map(club => ({ id: club.id, name: club.name, short: club.short, colors: club.colors, rating: clubRating(club), city: club.city }));
    return newLeague(leagueId, `${league.country} · ${league.name}`, teams);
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
  // `mine`: how many of your club's goals you scored yourself (they are not shared out among its other scorers).
  // `theirs`: the other side's scorers by name, from a live match (D48).
  function record(league, homeId, awayId, hg, ag, mine = null, theirs = null) {
    const h = league.table[homeId], a = league.table[awayId];
    const salt = league.results.length * 977 + h.p * 31 + a.p;
    const named = id => theirs?.team === id && Array.isArray(theirs.names) ? theirs.names : [];
    credit(league, homeId, hg - (mine?.team === homeId ? mine.goals : 0), salt, named(homeId));
    credit(league, awayId, ag - (mine?.team === awayId ? mine.goals : 0), salt + 499, named(awayId));
    h.p++; a.p++; h.gf += hg; h.ga += ag; a.gf += ag; a.ga += hg;
    if (hg > ag) { h.w++; a.l++; h.pts += 3; } else if (hg < ag) { a.w++; h.l++; h.pts += 0; a.pts += 3; } else { h.d++; a.d++; h.pts++; a.pts++; }
  }
  function standings(league) {
    return league.teams.map(team => ({ team, ...league.table[team.id] }))
      .sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || x.team.name.localeCompare(y.team.name));
  }
  const team = (league, id) => league.teams.find(item => item.id === id);
  function fixtureAt(career, roundIndex) {
    const league = career.league;
    const round = league.fixtures[roundIndex];
    if (!round) return null;
    const index = league.teams.findIndex(item => item.id === career.club);
    const pair = round.find(([h, a]) => h === index || a === index);
    const home = league.teams[pair[0]], away = league.teams[pair[1]];
    return { home, away, isHome: pair[0] === index, us: pair[0] === index ? home : away, them: pair[0] === index ? away : home, round: roundIndex };
  }
  // The club's next league match, which may be this week's or next week's.
  const fixture = career => fixtureAt(career, career.league.next);
  const weekRounds = (career, week = career.week) => career.league.plan[week - 1] || [];
  // Which of this week's matches comes next: 'mid', 'weekend', or null once both are done.
  function matchSlot(career) {
    const rounds = weekRounds(career), next = career.league.next;
    if (rounds.length > 1 && next === rounds[0]) return 'mid';
    return rounds.length && next === rounds[rounds.length - 1] ? 'weekend' : null;
  }
  const clubResult = (career, roundIndex) => career.league.results.find(r => r.round === roundIndex + 1 && (r.home === career.club || r.away === career.club));
  // ---------- Cup ----------
  function cupTeams(career) {
    const teams = career.league.teams.map(t => ({ id: t.id, name: t.name, short: t.short, colors: t.colors, rating: t.rating }));
    const c = COUNTRY[career.country];
    if (career.youth) {
      if (c.league) {
        const used = new Set(teams.map(t => career.league.teams.find(x => x.id === t.id)?.parent));
        LEAGUES[c.league].clubs.filter(club => !used.has(club.id)).slice(-2).forEach((club, i) => teams.push({ id: 'YC' + i, name: club.name + ' U18', short: club.short, colors: club.colors, rating: 48 + Math.round(club.tier * 1.6) }));
      } else (YOUTH_CUP[c.id] || []).forEach(([name, short, c1, c2], i) => teams.push({ id: 'YC' + i, name: name + ' U18', short, colors: [c1, c2], rating: 49 - i }));
    } else {
      const league = LEAGUES[career.league.id];
      CUPS[league.id][1].forEach(([name, short, tier, c1, c2], i) => teams.push({ id: league.id + 'C' + i, name, short, colors: [c1, c2], rating: 56 + tier * 5 + league.mod }));
    }
    return teams;
  }
  const cupName = career => career.youth ? `${COUNTRY[career.country].name} U18 Cup` : CUPS[career.league.id][0];
  function shuffled(list, rng) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const drawTies = (entrants, rng) => { const a = shuffled(entrants, rng), ties = []; for (let i = 0; i < a.length; i += 2) ties.push([a[i], a[i + 1]]); return ties; };
  // Cup weeks, spread from `from` to the last week and clear of international weeks.
  function cupWeeks(career, rounds, from) {
    const n = seasonLength(career), intl = intlWeeks(career), free = [];
    for (let w = from; w <= n; w++) if (!intl.includes(w)) free.push(w);
    if (free.length < rounds) return null;
    return Array.from({ length: rounds }, (_, k) => free[rounds > 1 ? Math.round(k * (free.length - 1) / (rounds - 1)) : free.length - 1]);
  }
  function newCup(career, rng = Math.random, from = 2) {
    const teams = cupTeams(career), names = CUP_ROUNDS[teams.length], weeks = names && cupWeeks(career, names.length, from);
    if (!weeks) return null;
    const cup = { name: cupName(career), season: career.season, teams, rounds: names.map((name, k) => ({ name, week: weeks[k], ties: k ? null : drawTies(teams.map((_, i) => i), rng), res: null })), apps: 0, out: null, won: false, tied: false, winner: null };
    const fx = cupTie(career, cup);
    if (fx) message(career, `${cup.name} draw`, `${cup.rounds[0].name}: ${fx.isHome ? 'at home to' : 'away at'} ${fx.them.name}, Thursday or Friday of week ${fx.week}.`);
    return cup;
  }
  const myCupIndex = (career, cup = career.cup) => cup.teams.findIndex(t => t.id === career.club);
  // Your next cup tie, if you are still in and it has been drawn.
  function cupTie(career, cup = career.cup) {
    if (!cup || cup.out || cup.won || cup.tied) return null;
    const k = cup.rounds.findIndex(r => !r.res), round = cup.rounds[k];
    if (!round || !round.ties) return null;
    const me = myCupIndex(career, cup), pair = round.ties.find(p => p.includes(me));
    if (!pair) return null;
    const home = cup.teams[pair[0]], away = cup.teams[pair[1]], isHome = pair[0] === me;
    return { home, away, isHome, us: isHome ? home : away, them: isHome ? away : home, cup: true, round: k, roundName: round.name, week: round.week, final: k === cup.rounds.length - 1, cupName: cup.name };
  }
  // Level ties go straight to penalties: five each, then sudden death.
  function shootout(rng, edge = [0, 0]) {
    const p = [.75 + edge[0], .75 + edge[1]], s = [0, 0];
    for (let i = 0; i < 5; i++) for (const t of [0, 1]) {
      if (rng() < p[t]) s[t]++;
      if (s[0] + 4 - i < s[1] || s[1] + (t ? 4 - i : 5 - i) < s[0]) return s;
    }
    while (s[0] === s[1]) { if (rng() < p[0]) s[0]++; if (rng() < p[1]) s[1]++; }
    return s;
  }
  function settleTie(pair, hg, ag, rng, edge) {
    const pens = hg === ag ? shootout(rng, edge) : null;
    return { hg, ag, pens, win: (pens ? pens[0] > pens[1] : hg > ag) ? pair[0] : pair[1] };
  }
  // Plays round k: your tie with the given score (or none), the rest simulated; then draws the next round.
  function playCupRound(career, k, mine, rng) {
    const cup = career.cup, round = cup.rounds[k], me = myCupIndex(career);
    round.res = round.ties.map(pair => {
      if (mine && pair.includes(me)) return settleTie(pair, mine.hg, mine.ag, rng, mine.edge);
      const [hg, ag] = simScore(cup.teams[pair[0]].rating, cup.teams[pair[1]].rating, rng);
      return settleTie(pair, hg, ag, rng, [0, 0]);
    });
    const winners = round.res.map(r => r.win), next = cup.rounds[k + 1];
    if (next) next.ties = drawTies(winners, rng);
    else { cup.winner = winners[0]; if (winners[0] !== me) message(career, `${cup.teams[winners[0]].name} win the ${cup.name}`, `They beat ${cup.teams[round.ties[0].find(i => i !== winners[0])].name} in the final.`); }
    if (!mine) return null;
    const pair = round.ties.find(p => p.includes(me)), res = round.res[round.ties.indexOf(pair)], home = pair[0] === me;
    const through = res.win === me, out = { pens: res.pens && (home ? res.pens : [res.pens[1], res.pens[0]]), through, final: !next, won: through && !next, next: next && through ? next.name : null, prize: 0 };
    if (!through) { cup.out = round.name; message(career, `Out of the ${cup.name}`, `${res.pens ? `Beaten on penalties, ${out.pens[0]}–${out.pens[1]},` : 'Knocked out'} in the ${round.name.toLowerCase()}.`); }
    else if (next) {
      const fx = cupTie(career);
      message(career, `${cup.name} ${next.name.toLowerCase()} draw`, `${fx.isHome ? 'At home to' : 'Away at'} ${fx.them.name}, Thursday or Friday of week ${next.week}.`);
    } else {
      cup.won = true; career.sp += 2;
      career.trophies.push(`${cup.name} ${seasonLabel(career.season)}`);
      message(career, `${cup.name} winners!`, `You lift the ${cup.name}. +2 skill points.`);
      legendNews(career, LG.trophy(career, 'cup'));
    }
    return out;
  }
  // The team plays your cup tie without you.
  function missCup(career, rng = Math.random) {
    const fx = cupTie(career);
    if (!fx) return null;
    const r = t => t.id === career.club ? t.rating - 2 : t.rating;
    const [hg, ag] = simScore(r(fx.home), r(fx.away), rng);
    const out = playCupRound(career, fx.round, { hg, ag, edge: [0, 0] }, rng);
    const why = sitOut(career);
    if (!why) {
      career.rep = Math.max(0, career.rep - 8);
      career.form = clamp((career.form ?? 60) - Math.round(15 * (1 - (effects(career).formGuard || 0))), 0, 100);
    }
    const ours = fx.isHome ? hg : ag, theirs = fx.isHome ? ag : hg;
    message(career, why ? `Cup tie from the stands (${why.short.toLowerCase()})` : 'You missed the cup tie', `${fx.us.name} ${ours}–${theirs} ${fx.them.name}${out.pens ? `, ${out.pens[0]}–${out.pens[1]} on penalties` : ''} without you.`);
    return { for: ours, against: theirs, ...out };
  }
  // Rounds whose week has passed are played, with or without you.
  function cupCatchUp(career, rng = Math.random) {
    const cup = career.cup;
    if (!cup || cup.tied) return;
    for (let k = 0; k < cup.rounds.length; k++) {
      const round = cup.rounds[k];
      if (round.res || !round.ties || round.week >= career.week) continue;
      if (cupTie(career)?.round === k) missCup(career, rng); else playCupRound(career, k, null, rng);
    }
  }
  function cupStatus(career) {
    const cup = career.cup;
    if (!cup || cup.season !== career.season) return null;
    return cup.won ? 'Winners' : cup.tied ? 'Cup-tied' : cup.out ? `Out in the ${cup.out.toLowerCase()}` : cupTie(career) ? `In the ${cupTie(career).roundName.toLowerCase()}` : null;
  }

  // ---------- Champions League (and the other continents' champions cups) ----------
  const continental = career => !career.youth && career.league && LEAGUES[career.league.id] ? CONTINENTAL[LEAGUES[career.league.id].region] : null;
  // Last season's top clubs in your league qualify (and the holders); elsewhere, the strongest.
  function euroEntrants(career, def, rng) {
    const q = career.qualified && career.qualified.season === career.season ? career.qualified : null, teams = [];
    for (const [lid, n] of Object.entries(def.slots)) {
      let ids = q && q.league === lid ? q.clubs.slice(0, n) : LEAGUES[lid].clubs.map(c => ({ id: c.id, s: clubRating(c) + rng() * 6 })).sort((a, b) => b.s - a.s).slice(0, n).map(r => r.id);
      if (q?.holder && CLUBS[q.holder]?.league === lid && !ids.includes(q.holder)) ids[n - 1] = q.holder;
      for (const id of ids) { const c = CLUBS[id]; teams.push({ id, name: c.name, short: c.short, colors: c.colors, rating: clubRating(c), nat: lid }); }
    }
    def.extra.forEach(([name, short, rating, nat, c1, c2], i) => teams.push({ id: `${def.id}X${i}`, name, short, colors: [c1, c2], rating, nat }));
    return teams;
  }
  // Matchdays fall in weeks free of cup ties and internationals, ending in the season's last free week.
  function euroWeeks(career, count, avoid) {
    const n = seasonLength(career), intl = intlWeeks(career), free = [];
    for (let w = 1; w <= n; w++) if (!intl.includes(w) && !avoid.includes(w)) free.push(w);
    return free.length >= count ? free.slice(-count) : null;
  }
  const byRating = teams => teams.map((_, i) => i).sort((a, b) => teams[b].rating - teams[a].rating || a - b);
  const clashes = (teams, pairs) => pairs.filter(([a, b]) => teams[a].nat === teams[b].nat).length;
  // League phase: three pots by rating; every club meets two from each pot, one at home and
  // one away, never a club from its own country if the draw allows.
  function leaguePhase(teams, rng) {
    const order = byRating(teams), size = order.length / 3, pots = [0, 1, 2].map(p => order.slice(p * size, (p + 1) * size));
    let best = null;
    for (let tries = 0; tries < 600 && (!best || best.n); tries++) {
      const P = pots.map(p => shuffled(p, rng));
      const within = P.map(p => [0, 1].map(par => p.map((t, i) => [t, p[(i + 1) % size]]).filter((_, i) => i % 2 === par)));
      const between = (X, Y) => [X.map((t, i) => [t, Y[i]]), Y.map((t, i) => [t, X[(i + 1) % size]])];
      const AB = between(P[0], P[1]), AC = between(P[0], P[2]), BC = between(P[1], P[2]);
      const days = [[...AB[0], ...within[2][0]], [...AB[1], ...within[2][1]], [...AC[0], ...within[1][0]], [...AC[1], ...within[1][1]], [...BC[0], ...within[0][0]], [...BC[1], ...within[0][1]]];
      const n = clashes(teams, days.flat());
      if (!best || n < best.n) best = { days, n };
    }
    return shuffled(best.days, rng);
  }
  // Group stage: four groups of four, one from each pot, playing each other home and away.
  function groupStage(teams, rng) {
    const order = byRating(teams), pots = [0, 1, 2, 3].map(p => order.slice(p * 4, p * 4 + 4));
    let best = null;
    for (let tries = 0; tries < 400 && (!best || best.n); tries++) {
      const P = pots.map(p => shuffled(p, rng)), groups = [0, 1, 2, 3].map(g => P.map(p => p[g]));
      const n = groups.reduce((sum, g) => sum + clashes(teams, g.flatMap((a, i) => g.slice(i + 1).map(b => [a, b]))), 0);
      if (!best || n < best.n) best = { groups, n };
    }
    const rr = roundRobin(4);
    return { groups: best.groups, days: rr.map(round => best.groups.flatMap(g => round.map(([a, b]) => [g[a], g[b]]))) };
  }
  const KO_CODE = { 'Round of 16': 'R16', 'Quarter-final': 'QF', 'Semi-final': 'SF', Final: 'Final' };
  const euroDayLabel = (euro, day) => day.stage < 0 ? `${euro.phase === 'groups' ? 'Group stage' : 'League phase'}, matchday ${day.n}` : `${euro.ko[day.stage].name}${day.leg ? `, ${day.leg === 1 ? 'first' : 'second'} leg` : ''}`;
  const euroDayCode = (euro, day) => day.stage < 0 ? `MD${day.n}` : `${KO_CODE[euro.ko[day.stage].name]}${day.leg ? day.leg : ''}`;
  // Ties list the side at home first (in the first leg); the better seed hosts the second.
  function setTies(euro, k, ties) {
    euro.ko[k].ties = ties;
    for (const day of euro.days) if (day.stage === k) day.fx = ties.map(([a, b]) => day.leg === 2 ? [b, a] : [a, b]);
  }
  const seeded2 = (euro, a, b) => euro.seed.indexOf(a) < euro.seed.indexOf(b) ? [b, a] : [a, b];
  function phaseTable(euro, members) {
    const rows = Object.fromEntries(members.map(i => [i, { i, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }]));
    for (const day of euro.days) if (day.stage < 0 && day.res) day.fx.forEach(([h, a], j) => {
      if (!rows[h] || !rows[a]) return;
      const [hg, ag] = day.res[j], H = rows[h], A = rows[a];
      H.p++; A.p++; H.gf += hg; H.ga += ag; A.gf += ag; A.ga += hg;
      if (hg > ag) { H.w++; A.l++; H.pts += 3; } else if (hg < ag) { A.w++; H.l++; A.pts += 3; } else { H.d++; A.d++; H.pts++; A.pts++; }
    });
    return Object.values(rows).sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || euro.teams[y.i].rating - euro.teams[x.i].rating || x.i - y.i);
  }
  // After the league phase the top eight go through (1st v 8th, 4th v 5th on one side of
  // the draw, 2nd v 7th and 3rd v 6th on the other); after groups, winners meet runners-up.
  function phaseDone(euro) {
    if (euro.phase === 'league') {
      const top = phaseTable(euro, euro.teams.map((_, i) => i)).slice(0, 8).map(r => r.i);
      euro.seed = top;
      setTies(euro, 0, [[top[7], top[0]], [top[4], top[3]], [top[6], top[1]], [top[5], top[2]]]);
    } else {
      const g = euro.groups.map(m => phaseTable(euro, m).map(r => r.i));
      euro.seed = [g[0][0], g[1][0], g[2][0], g[3][0], g[0][1], g[1][1], g[2][1], g[3][1]];
      setTies(euro, 0, [[g[1][1], g[0][0]], [g[3][1], g[2][0]], [g[0][1], g[1][0]], [g[2][1], g[3][0]]]);
    }
  }
  function newEuro(career, rng = Math.random, avoid = null, upTo = 0) {
    const def = continental(career);
    if (!def) return null;
    const teams = euroEntrants(career, def, rng), phaseDays = def.phase ? 6 : 0;
    if (!avoid) avoid = career.cup && career.cup.season === career.season ? career.cup.rounds.map(r => r.week) : cupWeeks(career, 4, 2) || [];
    const weeks = euroWeeks(career, phaseDays + def.ko.reduce((n, [, legs]) => n + legs, 0), avoid);
    if (!weeks) return null;
    const euro = { id: def.id, name: def.name, short: def.short, season: career.season, phase: def.phase, teams, groups: null, seed: null, days: [], ko: def.ko.map(([name, legs]) => ({ name, legs, ties: null, agg: null, pens: null, win: null })), apps: 0, winner: null };
    let w = 0;
    const phase = def.phase === 'league' ? leaguePhase(teams, rng) : def.phase === 'groups' ? groupStage(teams, rng) : null;
    if (phase?.groups) euro.groups = phase.groups;
    (phase?.days || phase || []).forEach((fx, k) => euro.days.push({ week: weeks[w++], stage: -1, n: k + 1, leg: 0, fx, res: null }));
    def.ko.forEach(([, legs], k) => { for (const leg of legs > 1 ? [1, 2] : [0]) euro.days.push({ week: weeks[w++], stage: k, leg, fx: null, res: null }); });
    if (!def.phase) {
      // A seeded draw: the eight strongest each meet one of the rest, at home in the second leg.
      const order = byRating(teams), seeds = order.slice(0, 8), rest = order.slice(8);
      let best = null;
      for (let tries = 0; tries < 200 && (!best || best.n); tries++) { const r = shuffled(rest, rng), ties = shuffled(seeds, rng).map((s, i) => [r[i], s]); const n = clashes(teams, ties); if (!best || n < best.n) best = { ties, n }; }
      euro.seed = order;
      setTies(euro, 0, best.ties);
    }
    // Matchdays already gone (a save from before, or a move to another continent) are played.
    euro.days.forEach((day, d) => { if (day.week <= upTo && !day.res) settleEuroDay(career, euro, d, null, rng); });
    const me = euro.teams.findIndex(t => t.id === career.club), league = LEAGUES[career.league.id];
    if (me >= 0) {
      const fx = euroFixture(career, euro);
      message(career, `${euro.name}!`, `${teams[me].name} are in it.${fx ? ` First up: ${fx.them.name} ${fx.isHome ? 'at home' : 'away'}, Tuesday or Wednesday of week ${fx.week}.` : ''}`);
    } else message(career, `No ${euro.name} this season`, `Finish in the top ${def.slots[league.id]} of the ${league.name} to play in it next season.`);
    return euro;
  }
  const myEuroIndex = (career, euro = career.euro) => euro ? euro.teams.findIndex(t => t.id === career.club) : -1;
  // Your next continental match, if your club is still in it and it has been drawn.
  function euroFixture(career, euro = career.euro) {
    if (!euro || euro.season !== career.season) return null;
    const me = myEuroIndex(career, euro), d = euro.days.findIndex(x => !x.res), day = euro.days[d];
    if (me < 0 || !day || !day.fx) return null;
    const pair = day.fx.find(p => p.includes(me));
    if (!pair) return null;
    const home = euro.teams[pair[0]], away = euro.teams[pair[1]], isHome = pair[0] === me;
    let first = null;
    if (day.leg === 2) {
      const d1 = euro.days.find(x => x.stage === day.stage && x.leg === 1), i = d1.fx.findIndex(p => p.includes(me)), [hg, ag] = d1.res[i];
      first = d1.fx[i][0] === me ? [hg, ag] : [ag, hg];
    }
    return { home, away, isHome, us: isHome ? home : away, them: isHome ? away : home, euro: true, day: d, week: day.week, stage: euroDayLabel(euro, day), code: euroDayCode(euro, day), leg: day.leg, first, final: day.stage === euro.ko.length - 1, compName: euro.name, short: euro.short };
  }
  // Does your club play in Europe (or its continent) this week? Then the league's midweek match moves to Thursday or Friday.
  function euroWeek(career, week = career.week) {
    const euro = career.euro, me = myEuroIndex(career);
    return !!euro && euro.season === career.season && me >= 0 && euro.days.some(d => d.week === week && d.fx && d.fx.some(p => p.includes(me)));
  }
  // Plays one matchday: your match with the given score (or none), the rest simulated; then
  // the table, the draw or the winners once a stage is complete.
  function settleEuroDay(career, euro, d, mine, rng) {
    const day = euro.days[d], me = myEuroIndex(career, euro);
    day.res = day.fx.map(([h, a]) => mine && (h === me || a === me) ? [mine.hg, mine.ag] : simScore(euro.teams[h].rating, euro.teams[a].rating, rng));
    if (euro.days.some(x => x.stage === day.stage && !x.res)) return;
    if (day.stage < 0) { phaseDone(euro); return; }
    const k = day.stage, round = euro.ko[k], legs = euro.days.filter(x => x.stage === k);
    round.agg = round.ties.map((t, i) => legs.reduce(([a, b], x) => { const [hg, ag] = x.res[i]; return x.fx[i][0] === t[0] ? [a + hg, b + ag] : [a + ag, b + hg]; }, [0, 0]));
    round.pens = round.ties.map((t, i) => round.agg[i][0] !== round.agg[i][1] ? null : shootout(rng, mine && t.includes(me) ? (t[0] === me ? [mine.edge || 0, 0] : [0, mine.edge || 0]) : [0, 0]));
    round.win = round.ties.map((t, i) => { const [a, b] = round.pens[i] || round.agg[i]; return a > b ? t[0] : t[1]; });
    const next = euro.ko[k + 1];
    if (next) setTies(euro, k + 1, round.win.reduce((ties, w, i) => i % 2 ? [...ties.slice(0, -1), seeded2(euro, ties[ties.length - 1][0], w)] : [...ties, [w]], []));
    else euro.winner = round.win[0];
  }
  // Your result: progress, the aggregate and penalties of a finished tie, and the news.
  function playEuroDay(career, d, mine, rng) {
    const euro = career.euro, day = euro.days[d], me = myEuroIndex(career);
    settleEuroDay(career, euro, d, mine, rng);
    if (euro.winner != null && day.stage === euro.ko.length - 1 && euro.winner !== me) message(career, `${euro.teams[euro.winner].name} win the ${euro.name}`, 'Champions of the continent.');
    if (!mine) return null;
    const out = { label: euroDayLabel(euro, day), leg: day.leg, progress: null, place: null, agg: null, pens: null, next: null, final: day.stage === euro.ko.length - 1 };
    if (day.stage < 0) {
      const members = euro.groups ? euro.groups.find(g => g.includes(me)) : euro.teams.map((_, i) => i);
      out.place = phaseTable(euro, members).findIndex(r => r.i === me) + 1;
      if (euro.ko[0].ties) {
        const tie = euro.ko[0].ties.find(t => t.includes(me));
        out.progress = tie ? 'qualified' : 'out';
        if (tie) { out.next = euro.ko[0].name; const fx = euroFixture(career); message(career, `Through to the ${euro.ko[0].name.toLowerCase()}s!`, `${ord(out.place)} in the ${euro.groups ? 'group' : 'league phase'}. Next: ${fx.them.name}, ${fx.isHome ? 'at home' : 'away'} first, week ${fx.week}.`); }
        else message(career, `Out of the ${euro.name}`, `Finished ${ord(out.place)} in the ${euro.groups ? 'group' : 'league phase'}.`);
      }
      return out;
    }
    const round = euro.ko[day.stage];
    if (!round.win) return out;
    const i = round.ties.findIndex(t => t.includes(me)), t = round.ties[i], flip = t[0] !== me;
    out.agg = flip ? [round.agg[i][1], round.agg[i][0]] : round.agg[i];
    out.pens = round.pens[i] && (flip ? [round.pens[i][1], round.pens[i][0]] : round.pens[i]);
    const through = round.win[i] === me;
    if (!through) {
      out.progress = 'out';
      message(career, `Out of the ${euro.name}`, `${out.pens ? `Beaten on penalties, ${out.pens[0]}–${out.pens[1]},` : round.legs > 1 ? `Beaten ${out.agg[0]}–${out.agg[1]} on aggregate` : 'Knocked out'} in the ${round.name.toLowerCase()}.`);
    } else if (euro.ko[day.stage + 1]) {
      out.progress = 'through'; out.next = euro.ko[day.stage + 1].name;
      const fx = euroFixture(career);
      message(career, `${euro.name}: into the ${out.next.toLowerCase()}`, `${fx.final ? `The final against ${fx.them.name}` : `${fx.them.name}, ${fx.isHome ? 'at home' : 'away'} first`}, week ${fx.week}.`);
    } else {
      out.progress = 'won'; career.sp += 3;
      career.trophies.push(`${euro.name} ${seasonLabel(euro.season)}`);
      message(career, `${euro.name} winners!`, `You lift the ${euro.name}. +3 skill points.`);
      legendNews(career, LG.trophy(career, 'euro'));
    }
    return out;
  }
  // The team plays your continental match without you.
  function missEuro(career, rng = Math.random) {
    const fx = euroFixture(career);
    if (!fx) return null;
    const r = t => t.id === career.club ? t.rating - 2 : t.rating;
    const [hg, ag] = simScore(r(fx.home), r(fx.away), rng);
    const out = playEuroDay(career, fx.day, { hg, ag, edge: 0 }, rng);
    const why = sitOut(career);
    if (!why) {
      career.rep = Math.max(0, career.rep - 8);
      career.form = clamp((career.form ?? 60) - Math.round(15 * (1 - (effects(career).formGuard || 0))), 0, 100);
    }
    const ours = fx.isHome ? hg : ag, theirs = fx.isHome ? ag : hg;
    message(career, why ? `${fx.compName} match from the stands (${why.short.toLowerCase()})` : `You missed the ${fx.compName} match`, `${fx.us.name} ${ours}–${theirs} ${fx.them.name}${out.pens ? `, ${out.pens[0]}–${out.pens[1]} on penalties` : ''} without you.`);
    return { for: ours, against: theirs, ...out };
  }
  // Matchdays up to `through` are played: yours without you if you missed it.
  function euroCatchUp(career, rng = Math.random, through = career.week - 1) {
    const euro = career.euro;
    if (!euro || euro.season !== career.season) return;
    euro.days.forEach((day, d) => {
      if (day.res || !day.fx || day.week > through) return;
      if (euroFixture(career)?.day === d) missEuro(career, rng); else playEuroDay(career, d, null, rng);
    });
  }
  // How far your club went, worked out from the results.
  function euroStatus(career, euro = career.euro) {
    if (!euro || euro.season !== career.season) return null;
    const me = myEuroIndex(career, euro);
    if (me < 0) return 'Not in it';
    if (euro.winner === me) return 'Winners';
    for (let k = euro.ko.length - 1; k >= 0; k--) {
      const round = euro.ko[k];
      if (!round.ties || !round.ties.some(t => t.includes(me))) continue;
      if (!round.win) return `In the ${round.name.toLowerCase()}`;
      return k === euro.ko.length - 1 ? 'Runners-up' : round.win.includes(me) ? `In the ${euro.ko[k + 1].name.toLowerCase()}` : `Out in the ${round.name.toLowerCase()}`;
    }
    const stage = euro.groups ? 'group stage' : 'league phase';
    if (!euro.phase) return euro.ko[0].ties?.some(t => t.includes(me)) ? `In the ${euro.ko[0].name.toLowerCase()}` : 'Not in it';
    if (euro.ko[0].ties) return `Out in the ${stage}`;
    const members = euro.groups ? euro.groups.find(g => g.includes(me)) : euro.teams.map((_, i) => i), played = euro.days.some(d => d.stage < 0 && d.res);
    return played ? `${ord(phaseTable(euro, members).findIndex(r => r.i === me) + 1)} in the ${euro.groups ? 'group' : 'league phase'}` : `In the ${stage}`;
  }

  // Plays every round before `upTo` without you, e.g. after joining a club mid-season.
  function catchUp(league, upTo, rng) {
    for (let round = league.next || 0; round < Math.min(upTo, league.fixtures.length); round++) simulateOthers(league, round, null, rng);
    league.next = Math.max(league.next || 0, upTo);
  }
  function intlFixture(career) {
    const c = COUNTRY[career.country];
    const key = career.season + ':' + career.week;
    if (!career.intl.called || !intlWeeks(career).includes(career.week) || career.intl.done[key]) return null;
    // In the two seasons before a World Cup the windows hold qualifiers (D49).
    const q = wcQual(career), round = q && !q.host ? qualRound(career, q) : null;
    if (round != null) {
      const opp = round === 3 ? q.poOpp : null;
      if (round < 3) {
        const pair = Q_ROUNDS[round].find(p => p.includes(0)), home = nationSide(q.group[pair[0]]), away = nationSide(q.group[pair[1]]), isHome = pair[0] === 0;
        return { home, away, isHome, us: isHome ? home : away, them: isHome ? away : home, intl: true, key, wcq: { round }, label: `World Cup ${q.year} qualifier · matchday ${round + 1} of 3` };
      }
      const home = nationSide(c.id), them = nationSide(opp);
      return { home, away: them, isHome: true, us: home, them, intl: true, key, wcq: { round: 3 }, label: `World Cup ${q.year} play-off` };
    }
    const others = COUNTRIES.filter(item => item.id !== c.id);
    const opp = others[Math.floor(seeded(career.season * 31 + career.week)() * others.length)];
    const mine = { id: c.id, name: c.name, short: c.id, colors: c.kit, rating: c.nat };
    const them = { id: opp.id, name: opp.name, short: opp.id, colors: opp.kit, rating: opp.nat };
    return { home: mine, away: them, isHome: true, us: mine, them, intl: true, key, label: q && !q.host && wcqStatus(q).done ? 'Warm-up friendly' : 'International friendly' };
  }

  // ---------- World Cup and Ballon d'Or (D49) ----------
  // A World Cup every four years, in the summers of 2030, 2034, … (after seasons 4, 8, 12…, as season 1
  // is 2026/27): 48 nations, 12 groups of four, then a round of 32. Your nation qualifies in a group of
  // four over the two seasons before it. After every season, the Ballon d'Or night.
  // Nations that you cannot play for, there to fill the draw: [id, name, region, rating, kit].
  const WC_EXTRA = [
    ['SUI', 'Switzerland', 'europe', 77, ['#c8102e', '#f4f2e8']], ['DEN', 'Denmark', 'europe', 77, ['#c8102e', '#f4f2e8']],
    ['NOR', 'Norway', 'europe', 77, ['#c8102e', '#26365e']], ['AUT', 'Austria', 'europe', 76, ['#c8102e', '#f4f2e8']],
    ['TUR', 'Türkiye', 'europe', 76, ['#c8102e', '#f4f2e8']], ['SWE', 'Sweden', 'europe', 75, ['#f2c230', '#2f5f8a']],
    ['UKR', 'Ukraine', 'europe', 75, ['#f2c230', '#2f5f8a']], ['SRB', 'Serbia', 'europe', 74, ['#c8102e', '#26365e']],
    ['POL', 'Poland', 'europe', 74, ['#f4f2e8', '#c8102e']], ['SCO', 'Scotland', 'europe', 73, ['#26365e', '#f4f2e8']],
    ['CZE', 'Czechia', 'europe', 73, ['#c8102e', '#f4f2e8']], ['HUN', 'Hungary', 'europe', 73, ['#c8102e', '#3c7a4a']],
    ['WAL', 'Wales', 'europe', 72, ['#c8102e', '#3c7a4a']], ['GRE', 'Greece', 'europe', 72, ['#f4f2e8', '#2f5f8a']],
    ['IRL', 'Republic of Ireland', 'europe', 71, ['#3c7a4a', '#f4f2e8']],
    ['URU', 'Uruguay', 'samerica', 79, ['#8fc1e3', '#252921']], ['COL', 'Colombia', 'samerica', 78, ['#f2c230', '#26365e']],
    ['ECU', 'Ecuador', 'samerica', 77, ['#f2c230', '#26365e']], ['PAR', 'Paraguay', 'samerica', 74, ['#c8102e', '#f4f2e8']],
    ['CHI', 'Chile', 'samerica', 72, ['#c8102e', '#26365e']], ['PER', 'Peru', 'samerica', 71, ['#f4f2e8', '#c8102e']],
    ['VEN', 'Venezuela', 'samerica', 71, ['#8a2f3c', '#f4f2e8']], ['BOL', 'Bolivia', 'samerica', 67, ['#3c7a4a', '#f4f2e8']],
    ['CAN', 'Canada', 'namerica', 74, ['#c8102e', '#f4f2e8']], ['PAN', 'Panama', 'namerica', 71, ['#c8102e', '#26365e']],
    ['CRC', 'Costa Rica', 'namerica', 70, ['#c8102e', '#26365e']], ['JAM', 'Jamaica', 'namerica', 69, ['#f2c230', '#3c7a4a']],
    ['HON', 'Honduras', 'namerica', 68, ['#f4f2e8', '#2f5f8a']],
    ['CIV', "Côte d'Ivoire", 'africa', 76, ['#e07b39', '#f4f2e8']], ['EGY', 'Egypt', 'africa', 75, ['#c8102e', '#f4f2e8']],
    ['ALG', 'Algeria', 'africa', 75, ['#f4f2e8', '#3c7a4a']], ['CMR', 'Cameroon', 'africa', 74, ['#3c7a4a', '#c8102e']],
    ['GHA', 'Ghana', 'africa', 74, ['#f4f2e8', '#252921']], ['MLI', 'Mali', 'africa', 73, ['#f2c230', '#3c7a4a']],
    ['TUN', 'Tunisia', 'africa', 72, ['#c8102e', '#f4f2e8']], ['RSA', 'South Africa', 'africa', 71, ['#f2c230', '#3c7a4a']],
    ['BFA', 'Burkina Faso', 'africa', 71, ['#3c7a4a', '#c8102e']],
    ['IRN', 'Iran', 'asia', 75, ['#f4f2e8', '#c8102e']], ['AUS', 'Australia', 'asia', 74, ['#f2c230', '#3c7a4a']],
    ['KSA', 'Saudi Arabia', 'asia', 72, ['#f4f2e8', '#3c7a4a']], ['UZB', 'Uzbekistan', 'asia', 72, ['#f4f2e8', '#2f5f8a']],
    ['QAT', 'Qatar', 'asia', 71, ['#8a2f3c', '#f4f2e8']], ['IRQ', 'Iraq', 'asia', 70, ['#3c7a4a', '#f4f2e8']],
    ['JOR', 'Jordan', 'asia', 70, ['#f4f2e8', '#c8102e']], ['UAE', 'United Arab Emirates', 'asia', 69, ['#f4f2e8', '#c8102e']],
    ['NZL', 'New Zealand', 'oceania', 68, ['#f4f2e8', '#252921']]
  ];
  const NATIONS = [...COUNTRIES.map(c => ({ id: c.id, name: c.name, region: c.region, nat: c.nat, kit: c.kit })), ...WC_EXTRA.map(([id, name, region, nat, kit]) => ({ id, name, region, nat, kit }))];
  const NATION = Object.fromEntries(NATIONS.map(n => [n.id, n]));
  const nationSide = id => { const n = NATION[id]; return { id, name: n.name, short: id, colors: n.kit, rating: n.nat }; };
  // Places per region (45), and three more from the intercontinental play-offs. Each quota leaves room for
  // the two nations knocked out of your qualifying group (North and Central America has only seven nations here).
  const WC_QUOTA = { europe: 16, samerica: 6, namerica: 5, africa: 9, asia: 8, oceania: 1 };
  const WC_TEAMS = 48, GROUP_LETTERS = 'ABCDEFGHIJKL';
  // The summer a season ends in; a World Cup in the summers of 2030, 2034…
  const summerOf = season => 2026 + season;
  const isWcSummer = season => summerOf(season) % 4 === 2;
  // The World Cup a season's internationals lead to, and whether they are its qualifiers (the two seasons before).
  function wcCycle(season) {
    const end = summerOf(season), year = end + (6 - end % 4) % 4;
    return { year, qual: year - end <= 1 };
  }
  // Hosts: 2030 and 2034 as announced; later ones are the game's pick, a different region each time.
  const WC_HOSTS = { 2030: ['ESP', 'POR', 'MAR'], 2034: ['KSA'] };
  function wcHosts(year) {
    if (WC_HOSTS[year]) return WC_HOSTS[year];
    const regions = ['namerica', 'europe', 'asia', 'samerica', 'africa'], region = regions[((year - 2038) / 4 % 5 + 5) % 5];
    const top = NATIONS.filter(n => n.region === region).sort((a, b) => b.nat - a.nat).slice(0, 4);
    return [top[Math.floor(seeded(year * 13)() * top.length)].id];
  }
  const andList = list => list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0] || '';
  const hostNames = year => andList(wcHosts(year).map(id => NATION[id].name));
  // Qualifying: your nation (0) and three others; matchday k is played in the international windows.
  const Q_ROUNDS = [[[0, 1], [2, 3]], [[2, 0], [1, 3]], [[0, 3], [1, 2]]];
  // Where a qualifying round falls: matchdays 1–2 in the windows of the season before the World Cup,
  // matchday 3 and the play-off in the World Cup season.
  const qualAt = (q, k) => ({ season: q.year - 2026 - (k < 2 ? 1 : 0), idx: k === 3 ? 1 : k % 2 });
  function wcQual(career) {
    const { year, qual } = wcCycle(career.season);
    if (!qual) return null;
    const me = career.country;
    if (career.wcq && career.wcq.year === year && career.wcq.nation === me) return career.wcq;
    const hosts = wcHosts(year);
    if (hosts.includes(me)) {
      career.wcq = { year, nation: me, host: true };
      message(career, `World Cup ${year}: ${NATION[me].name} are hosts`, `${hostNames(year)} host the World Cup in the summer of ${year}, so ${NATION[me].name} qualify without playing. The international windows are friendlies.`);
      return career.wcq;
    }
    const rng = seeded(year * 41 + idHash(me));
    const pool = NATIONS.filter(n => n.region === NATION[me].region && n.id !== me && !hosts.includes(n.id)).sort((a, b) => b.nat - a.nat);
    // One rival from the top of the region, one from the middle and one from the bottom.
    const third = Math.max(1, Math.floor(pool.length / 3)), pick = list => list.length ? list[Math.floor(rng() * list.length)].id : null;
    const others = [pick(pool.slice(0, third)), pick(pool.slice(third, third * 2)), pick(pool.slice(third * 2))].filter(Boolean);
    for (const n of pool) if (others.length < 3 && !others.includes(n.id)) others.push(n.id);
    career.wcq = { year, nation: me, host: false, group: [me, ...others], res: [null, null, null], poOpp: null, playoff: null };
    message(career, `World Cup ${year} qualifying`, `${NATION[me].name} are in a group with ${andList(others.map(id => NATION[id].name))}: one match against each in the international windows of ${seasonLabel(year - 2027)} and ${seasonLabel(year - 2026)}. The top two go to the World Cup; third place plays a play-off.`);
    wcqCatchUp(career, seeded(year * 43));
    return career.wcq;
  }
  // The qualifying round played in this week's window, if any: 0–2, or 3 for the play-off.
  function qualRound(career, q) {
    const idx = intlWeeks(career).indexOf(career.week);
    if (idx < 0) return null;
    for (let k = 0; k < 3; k++) { const at = qualAt(q, k); if (at.season === career.season && at.idx === idx) return q.res[k] ? null : k; }
    const st = wcqStatus(q);
    return career.season === q.year - 2026 && idx === 1 && st.done && st.place === 3 && !q.playoff ? 3 : null;
  }
  function wcqTable(q) {
    const rows = q.group.map(id => ({ id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }));
    q.res.forEach((round, k) => round && round.forEach((r, j) => {
      const [a, b] = Q_ROUNDS[k][j], h = rows[a], x = rows[b];
      h.p++; x.p++; h.gf += r.hg; h.ga += r.ag; x.gf += r.ag; x.ga += r.hg;
      if (r.hg > r.ag) { h.w++; x.l++; h.pts += 3; } else if (r.hg < r.ag) { x.w++; h.l++; x.pts += 3; } else { h.d++; x.d++; h.pts++; x.pts++; }
    }));
    return rows.sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || NATION[b.id].nat - NATION[a.id].nat);
  }
  // Where qualifying stands: done (all three matchdays), your place, who is through, and the play-off.
  function wcqStatus(q) {
    if (!q || q.host) return { done: true, place: 0, qualified: q ? [q.nation] : [], host: !!q };
    const table = wcqTable(q), done = q.res.every(Boolean), place = table.findIndex(r => r.id === q.nation) + 1;
    const qualified = done ? table.slice(0, 2).map(r => r.id) : [];
    if (done && place === 3 && q.playoff?.win) qualified.push(q.nation);
    return { done, place, qualified, table, playoff: done && place === 3 ? (q.playoff ? (q.playoff.win ? 'won' : 'lost') : 'pending') : null };
  }
  function playQualRound(career, k, mine, rng) {
    const q = career.wcq, rate = id => NATION[id].nat;
    q.res[k] = Q_ROUNDS[k].map(([a, b]) => {
      if (mine && (a === 0 || b === 0)) return { hg: mine.hg, ag: mine.ag };
      const [hg, ag] = simScore(rate(q.group[a]), rate(q.group[b]), rng);
      return { hg, ag };
    });
    if (k < 2) return;
    const st = wcqStatus(q), name = NATION[q.nation].name;
    if (st.place <= 2) message(career, `${name} qualify for the World Cup!`, `${ord(st.place)} in the group: ${name} are going to the World Cup ${q.year} in ${hostNames(q.year)}.`);
    else if (st.place === 3) {
      const rival = NATIONS.filter(n => !q.group.includes(n.id) && !wcHosts(q.year).includes(n.id)).sort((a, b) => Math.abs(a.nat - rate(q.nation)) - Math.abs(b.nat - rate(q.nation)) || (a.region === NATION[q.nation].region) - (b.region === NATION[q.nation].region));
      q.poOpp = rival[Math.floor(rng() * Math.min(4, rival.length))].id;
      message(career, 'World Cup play-off', `${name} finished third in the group. One match against ${NATION[q.poOpp].name} decides it: win and ${name} go to the World Cup.`);
    } else message(career, `${name} miss the World Cup`, `Last in the qualifying group: no World Cup ${q.year} for ${name}. You can still watch it in the summer.`);
  }
  function playPlayoff(career, mine, rng) {
    const q = career.wcq, me = NATION[q.nation], opp = NATION[q.poOpp];
    const [hg, ag] = mine ? [mine.hg, mine.ag] : simScore(me.nat, opp.nat, rng);
    const t = settleTie([q.nation, q.poOpp], hg, ag, rng, mine ? mine.edge : [0, 0]);
    q.playoff = { hg, ag, pens: t.pens, win: t.win === q.nation };
    message(career, q.playoff.win ? `${me.name} qualify for the World Cup!` : `${me.name} miss the World Cup`, `The play-off: ${me.name} ${hg}–${ag} ${opp.name}${t.pens ? `, ${t.pens[0]}–${t.pens[1]} on penalties` : ''}. ${q.playoff.win ? `See you in ${hostNames(q.year)}.` : 'No World Cup this time.'}`);
  }
  // Qualifying matches whose window has passed are played without you (not called up, injured or away).
  function wcqCatchUp(career, rng = Math.random, all = false) {
    const q = career.wcq;
    if (!q || q.host) return;
    const past = k => { const at = qualAt(q, k); return at.season < career.season || (at.season === career.season && (all || career.week > intlWeeks(career)[at.idx])); };
    for (let k = 0; k < 3; k++) if (!q.res[k] && (k === 0 || q.res[k - 1]) && past(k)) playQualRound(career, k, null, rng);
    if (wcqStatus(q).playoff === 'pending' && past(3)) playPlayoff(career, null, rng);
  }
  // A qualifier you played (from finishMatch).
  function wcqRecord(career, plan, outcome, rng) {
    const q = career.wcq, k = plan.wcq.round, edge = clamp((ovr(career) - 70) / 300, -.05, .05);
    if (!q || q.host) return null;
    const hg = plan.isHome ? outcome.for : outcome.against, ag = plan.isHome ? outcome.against : outcome.for;
    if (k === 3) { if (q.playoff || wcqStatus(q).playoff !== 'pending') return null; playPlayoff(career, { hg, ag, edge: [edge, 0] }, rng); return { round: 3, playoff: q.playoff, pens: q.playoff.pens, status: wcqStatus(q) }; }
    if (q.res[k]) return null;
    playQualRound(career, k, { hg, ag }, rng);
    return { round: k, status: wcqStatus(q) };
  }

  // The tournament. Days: three group matchdays, then the round of 32 to the final (third place the same day).
  const WC_DAYS = [['Group stage, matchday 1', 5, 13], ['Group stage, matchday 2', 5, 18], ['Group stage, matchday 3', 5, 23], ['Round of 32', 5, 28], ['Round of 16', 6, 3], ['Quarter-finals', 6, 8], ['Semi-finals', 6, 13], ['Final', 6, 19]];
  const WC_KO = ['Round of 32', 'Round of 16', 'Quarter-final', 'Semi-final', 'Final', 'Third place'];
  const GROUP_MD = [[[0, 1], [2, 3]], [[0, 2], [3, 1]], [[3, 0], [1, 2]]];
  // Seeds 1–32 (group winners, runners-up, the best eight third-placed teams) in bracket order.
  const R32_ORDER = [[1, 32], [16, 17], [8, 25], [9, 24], [4, 29], [13, 20], [5, 28], [12, 21], [2, 31], [15, 18], [7, 26], [10, 23], [3, 30], [14, 19], [6, 27], [11, 22]];
  const wcDate = (wc, d) => { const [, m, day] = WC_DAYS[Math.min(d, WC_DAYS.length - 1)]; return `${day} ${MONTHS[m]} ${wc.year}`; };
  const wcRating = (wc, id) => NATION[id].nat + (wc.hosts.includes(id) ? 2 : 0);
  // A match at a neutral ground: which side counts as "home" is a coin toss.
  function wcScore(wc, a, b, rng) {
    if (rng() < .5) return simScore(wcRating(wc, a), wcRating(wc, b), rng);
    const [y, x] = simScore(wcRating(wc, b), wcRating(wc, a), rng);
    return [x, y];
  }
  // Who goes: the hosts, your qualifying group's top two (and a play-off winner), the best of each region by
  // its quota, and two from the play-offs. Then the draw: four pots by rating, hosts first, at most one
  // team per region in a group (two from Europe).
  function newWorldCup(career, rng) {
    const year = summerOf(career.season), hosts = wcHosts(year), q = career.wcq?.year === year ? career.wcq : null;
    rng ||= seeded(year * 7 + idHash(career.country));
    const inSet = new Set(hosts), out = new Set();
    if (q && !q.host) { const st = wcqStatus(q); for (const id of q.group) (st.qualified.includes(id) ? inSet : out).add(id); }
    const noisy = Object.fromEntries(NATIONS.map(n => [n.id, n.nat + rng() * 8 - 4]));
    const best = list => list.sort((a, b) => noisy[b.id] - noisy[a.id]);
    for (const [region, quota] of Object.entries(WC_QUOTA)) {
      let have = [...inSet].filter(id => NATION[id].region === region).length;
      for (const n of best(NATIONS.filter(x => x.region === region && !inSet.has(x.id) && !out.has(x.id)))) { if (have >= quota) break; inSet.add(n.id); have++; }
    }
    for (const n of best(NATIONS.filter(x => !inSet.has(x.id) && !out.has(x.id)))) { if (inSet.size >= WC_TEAMS) break; inSet.add(n.id); }
    const ordered = [...hosts, ...[...inSet].filter(id => !hosts.includes(id)).sort((a, b) => NATION[b].nat - NATION[a].nat || a.localeCompare(b))];
    const groups = Array.from({ length: 12 }, () => []);
    for (let p = 0; p < 4; p++) {
      const pot = ordered.slice(p * 12, p * 12 + 12), list = p ? shuffled(pot, rng) : [...hosts, ...shuffled(pot.filter(id => !hosts.includes(id)), rng)];
      for (const id of list) {
        const region = NATION[id].region, open = groups.map((_, i) => i).filter(i => groups[i].length === p);
        const ok = open.filter(i => groups[i].filter(x => NATION[x].region === region).length < (region === 'europe' ? 2 : 1));
        const from = ok.length ? ok : open;
        groups[from[p === 0 && hosts.includes(id) ? 0 : Math.floor(rng() * from.length)]].push(id);
      }
    }
    const me = career.country, squad = inSet.has(me) && !!career.intl?.called;
    const wc = { year, season: career.season, hosts, teams: ordered, groups, gres: groups.map(() => [null, null, null]), ko: WC_KO.map(name => ({ name, ties: null, res: null })), day: 0, squad, ban: 0, boot: 5 + Math.floor(rng() * 4), stats: { apps: 0, goals: 0, assists: 0, ratingSum: 0 }, winner: null, third: null, awards: [] };
    // The camp before the tournament: two weeks to heal.
    if (squad && career.injury) { career.injury.days = Math.max(0, career.injury.days - 14); if (!career.injury.days) career.injury = null; }
    const name = NATION[me].name, gi = groups.findIndex(g => g.includes(me));
    if (gi >= 0) message(career, `World Cup ${year}: the draw`, `${name} are in Group ${GROUP_LETTERS[gi]} with ${andList(groups[gi].filter(id => id !== me).map(id => NATION[id].name))}. ${squad ? 'You are in the squad!' : 'You are not in the squad: unlock Call-Up in the Country tree to play for your country.'}`);
    else message(career, `World Cup ${year}`, `${name} did not qualify. The World Cup in ${hostNames(year)} is on TV all summer.`);
    return wc;
  }
  function wcTable(wc, g) {
    const rows = wc.groups[g].map(id => ({ id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }));
    wc.gres[g].forEach((md, d) => md && md.forEach((r, j) => {
      const [a, b] = GROUP_MD[d][j], h = rows[a], x = rows[b];
      h.p++; x.p++; h.gf += r.hg; h.ga += r.ag; x.gf += r.ag; x.ga += r.hg;
      if (r.hg > r.ag) { h.w++; x.l++; h.pts += 3; } else if (r.hg < r.ag) { x.w++; h.l++; x.pts += 3; } else { h.d++; x.d++; h.pts++; x.pts++; }
    }));
    return rows.sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || NATION[b.id].nat - NATION[a.id].nat);
  }
  const rankRows = rows => [...rows].sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || NATION[b.id].nat - NATION[a.id].nat);
  // The best eight third-placed teams, and the round of 32 drawn so no tie repeats a group.
  function drawR32(wc) {
    const tables = wc.groups.map((_, g) => wcTable(wc, g));
    const thirds = rankRows(tables.map(t => t[2])).slice(0, 8);
    wc.thirds = thirds.map(r => r.id);
    const seeds = [...rankRows(tables.map(t => t[0])), ...rankRows(tables.map(t => t[1])), ...thirds].map(r => r.id);
    const ties = R32_ORDER.map(([a, b]) => [seeds[a - 1], seeds[b - 1]]);
    const groupOf = id => wc.groups.findIndex(g => g.includes(id));
    for (let i = 0; i < ties.length; i++) {
      if (groupOf(ties[i][0]) !== groupOf(ties[i][1])) continue;
      for (let j = 1; j < ties.length; j++) {
        const k = (i + j) % ties.length;
        if (groupOf(ties[i][0]) !== groupOf(ties[k][1]) && groupOf(ties[k][0]) !== groupOf(ties[i][1])) { [ties[i][1], ties[k][1]] = [ties[k][1], ties[i][1]]; break; }
      }
    }
    wc.ko[0].ties = ties;
  }
  // Your nation's match on the current day, if it is still in.
  function wcFixture(career) {
    const wc = career.wc, me = career.country;
    if (!wc || wc.day >= WC_DAYS.length || !wc.teams.includes(me)) return null;
    let pair = null, label = '';
    if (wc.day < 3) {
      const gi = wc.groups.findIndex(g => g.includes(me)), g = wc.groups[gi], p = GROUP_MD[wc.day].find(([a, b]) => g[a] === me || g[b] === me);
      pair = [g[p[0]], g[p[1]]]; label = `Group ${GROUP_LETTERS[gi]}, matchday ${wc.day + 1}`;
    } else for (const r of wc.day - 3 < 4 ? [wc.day - 3] : [4, 5]) {
      const t = wc.ko[r].ties?.find(x => x.includes(me));
      if (t) { pair = t; label = wc.ko[r].name; break; }
    }
    if (!pair) return null;
    const home = nationSide(pair[0]), away = nationSide(pair[1]), isHome = pair[0] === me;
    return { home, away, isHome, us: isHome ? home : away, them: isHome ? away : home, intl: true, key: `wc${wc.year}:${wc.day}`, wc: { day: wc.day, ko: wc.day >= 3, final: label === 'Final' }, label: `World Cup ${wc.year} · ${label}`, stage: label, date: wcDate(wc, wc.day) };
  }
  // Plays the current day: your nation's match with your score (or simulated), every other match simulated.
  function wcPlayDay(career, mine, rng = Math.random) {
    const wc = career.wc, d = wc.day, me = career.country;
    if (!wc || d >= WC_DAYS.length) return null;
    const fx = wcFixture(career);
    if (d < 3) {
      wc.groups.forEach((g, gi) => {
        wc.gres[gi][d] = GROUP_MD[d].map(([a, b]) => {
          if (mine && (g[a] === me || g[b] === me)) return { hg: mine.hg, ag: mine.ag };
          const [hg, ag] = wcScore(wc, g[a], g[b], rng);
          return { hg, ag };
        });
      });
      if (d === 2) drawR32(wc);
    } else {
      const k = d - 3;
      for (const r of k < 4 ? [k] : [4, 5]) {
        const round = wc.ko[r];
        round.res = round.ties.map(pair => {
          if (mine && pair.includes(me)) return settleTie(pair, mine.hg, mine.ag, rng, mine.edge);
          const [hg, ag] = wcScore(wc, pair[0], pair[1], rng);
          return settleTie(pair, hg, ag, rng, [0, 0]);
        });
      }
      const win = r => wc.ko[r].res.map(x => x.win), lose = r => wc.ko[r].res.map((x, i) => wc.ko[r].ties[i].find(id => id !== x.win));
      if (k < 3) { const w = win(k); wc.ko[k + 1].ties = Array.from({ length: w.length / 2 }, (_, i) => [w[i * 2], w[i * 2 + 1]]); }
      else if (k === 3) { wc.ko[4].ties = [win(3)]; wc.ko[5].ties = [lose(3)]; }
      else { wc.winner = wc.ko[4].res[0].win; wc.third = wc.ko[5].res[0].win; }
    }
    wc.day++;
    // A ban is served by a match your nation plays without you; four or five days pass between matchdays.
    if (fx && !mine && wc.ban) wc.ban = 0;
    for (let i = 0; i < 5 && career.injury; i++) healDay(career);
    const res = fx ? wcResult(career, d, fx) : null;
    if (res?.out) message(career, `${NATION[me].name} are out of the World Cup`, `${res.text}. ${wc.squad ? 'Head up: you gave everything.' : ''}`.trim());
    if (wc.day >= WC_DAYS.length) wcFinish(career);
    return res;
  }
  // What a day meant for your nation.
  function wcResult(career, d, fx) {
    const wc = career.wc, me = career.country, name = NATION[me].name;
    const out = { label: fx.stage, date: wcDate(wc, d), us: fx.us.name, them: fx.them.name, pens: null, out: false, progress: null, text: '' };
    if (d < 3) {
      const gi = wc.groups.findIndex(g => g.includes(me)), j = GROUP_MD[d].findIndex(([a, b]) => wc.groups[gi][a] === me || wc.groups[gi][b] === me);
      const r = wc.gres[gi][d][j], home = wc.groups[gi][GROUP_MD[d][j][0]] === me;
      out.score = home ? [r.hg, r.ag] : [r.ag, r.hg];
      if (d === 2) {
        const place = wcTable(wc, gi).findIndex(x => x.id === me) + 1;
        out.place = place;
        const through = wc.ko[0].ties.some(t => t.includes(me));
        out.progress = through ? 'through' : 'out'; out.out = !through;
        out.text = through ? `${ord(place)} in Group ${GROUP_LETTERS[gi]}: through to the round of 32` : `${ord(place)} in Group ${GROUP_LETTERS[gi]}: out`;
      } else { out.progress = 'group'; out.place = wcTable(wc, gi).findIndex(x => x.id === me) + 1; out.text = `${ord(out.place)} in Group ${GROUP_LETTERS[gi]} after matchday ${d + 1}`; }
      return out;
    }
    const k = d - 3, r = k < 4 ? k : wc.ko[4].ties[0].includes(me) ? 4 : 5, round = wc.ko[r], i = round.ties.findIndex(t => t.includes(me)), res = round.res[i], home = round.ties[i][0] === me;
    out.score = home ? [res.hg, res.ag] : [res.ag, res.hg];
    out.pens = res.pens && (home ? res.pens : [res.pens[1], res.pens[0]]);
    const won = res.win === me;
    if (r === 4) { out.progress = won ? 'won' : 'runners-up'; out.text = won ? `${name} are world champions!` : 'Runners-up: beaten in the final'; }
    else if (r === 5) { out.progress = won ? 'third' : 'fourth'; out.text = won ? 'Third place' : 'Fourth place'; }
    else if (r === 3) { out.progress = won ? 'through' : 'semi'; out.next = won ? 'Final' : 'Third place'; out.text = won ? 'Through to the final!' : 'Beaten in the semi-final: the third-place match is next'; }
    else { out.progress = won ? 'through' : 'out'; out.out = !won; out.next = won ? WC_KO[r + 1] : null; out.text = won ? `Through to the ${WC_KO[r + 1].toLowerCase()}` : `Out in the ${WC_KO[r].toLowerCase()}`; }
    return out;
  }
  // Where your nation finished (or stands).
  function wcStatus(career, wc = career.wc) {
    const me = career.country;
    if (!wc) return null;
    if (!wc.teams.includes(me)) return 'Did not qualify';
    if (wc.winner === me) return 'World champions';
    if (wc.ko[4].res && wc.ko[4].ties[0].includes(me)) return 'Runners-up';
    if (wc.ko[5].res && wc.ko[5].ties[0].includes(me)) return wc.third === me ? 'Third place' : 'Fourth place';
    for (let r = 3; r >= 0; r--) {
      const round = wc.ko[r];
      if (!round.ties?.some(t => t.includes(me))) continue;
      if (!round.res) return `In the ${round.name.toLowerCase()}`;
      return round.res.some(x => x.win === me) ? `In the ${(r === 3 ? 'final' : WC_KO[r + 1]).toLowerCase()}` : `Out in the ${round.name.toLowerCase()}`;
    }
    return wc.day >= 3 ? 'Out in the group stage' : 'Group stage';
  }
  // A World Cup match you played (from finishMatch): your stats, a ban for a red card, then the day.
  function wcRecord(career, plan, outcome, rating, rng) {
    const wc = career.wc, edge = clamp((ovr(career) - 70) / 300, -.05, .05);
    if (!wc || plan.wc.day !== wc.day) return null;
    Object.assign(wc.stats, { apps: wc.stats.apps + 1, goals: wc.stats.goals + outcome.goals, assists: wc.stats.assists + outcome.assists, ratingSum: wc.stats.ratingSum + rating });
    const res = wcPlayDay(career, { hg: plan.isHome ? outcome.for : outcome.against, ag: plan.isHome ? outcome.against : outcome.for, edge: plan.isHome ? [edge, 0] : [0, edge] }, rng);
    if (outcome.red && wc.day < WC_DAYS.length && !res?.out) { wc.ban = 1; message(career, 'Banned for the next World Cup match', 'A red card at the World Cup means you miss your nation\'s next match.'); }
    res.prize = res.progress === 'won' ? Math.round(weeklyIncome(career).wage * 6) : res.progress === 'through' ? Math.round(weeklyIncome(career).wage) : 0;
    return res;
  }
  // Simulate days (without you) until your nation plays next, or to the end.
  function wcSimulate(career, toEnd = false, rng = Math.random) {
    const wc = career.wc;
    while (wc && wc.day < WC_DAYS.length) {
      wcPlayDay(career, null, rng);
      if (!toEnd && wcFixture(career)) break;
    }
  }
  // The end of the tournament: the trophy, the awards and the news.
  function wcFinish(career) {
    const wc = career.wc, me = career.country, st = wc.stats, name = NATION[me].name, h = career.history[career.history.length - 1];
    const status = wcStatus(career);
    const add = (award, rep) => { wc.awards.push(award); career.awards.push({ season: career.season, name: award, league: `World Cup ${wc.year}` }); career.rep = Math.min(1000, career.rep + rep); if (h && h.season === career.season) (h.awards ||= []).push(award); };
    if (wc.winner === me && st.apps) {
      career.trophies.push(`World Cup ${wc.year}`); career.sp += 5; career.rep = Math.min(1000, career.rep + 80);
      if (career.life) career.life.followers += 20000;
      legendNews(career, LG.trophy(career, 'wc'));
    }
    if (st.apps) {
      const avg = st.ratingSum / st.apps;
      if (st.goals >= wc.boot) add(`World Cup Golden Boot (${st.goals} goal${st.goals > 1 ? 's' : ''})`, 25);
      if ((status === 'World champions' || status === 'Runners-up') && st.apps >= 5 && avg >= 7.8) add('World Cup Golden Ball', 35);
      if (career.age <= 21 && st.apps >= 3 && avg >= 7.3) add('World Cup Best Young Player', 15);
      if (h && h.season === career.season) h.wc = { year: wc.year, status, apps: st.apps, goals: st.goals };
    }
    message(career, `${NATION[wc.winner].name} win the World Cup ${wc.year}`, `They beat ${NATION[wc.ko[4].ties[0].find(id => id !== wc.winner)].name} in the final. ${wc.teams.includes(me) ? `${name}: ${status.toLowerCase()}.` : ''}`.trim());
  }

  // The Ballon d'Or: your place comes from your season (and the World Cup); the other 29 nominees are real
  // players (people.js) ranked by their club, role, age and a little luck, with their league goals and
  // title when they play in your league. Your own club's real players are left out (D48: your squad is made up).
  function ballonList(career, place) {
    const season = career.season, lg = career.league, champ = !career.youth && standings(lg)[0]?.team.id;
    const goals = Object.fromEntries((lg.scorers || []).map(r => [r.name, r.goals]));
    const pool = [];
    for (const [clubId, cl] of Object.entries(PP.CLUB)) {
      if (clubId === career.club || !CLUBS[clubId]) continue;
      cl.players.forEach((p, i) => {
        const age = ageIn(p.born, season);
        if (age != null && (age < 17 || age > 35)) return;
        const score = clubRating(CLUBS[clubId]) - i * 1.5 + { ST: 3, W: 2.5, CAM: 2, CM: 0 }[p.pos] - (age == null ? 1 : Math.max(0, Math.abs(age - 27) - 2) * .7)
          + (hash01(idHash(p.name) ^ (season * 7919)) - .5) * 10 + (goals[p.name] || 0) * .4 + (clubId === champ ? 4 : 0);
        pool.push({ name: p.name, club: clubId, score });
      });
    }
    pool.sort((a, b) => b.score - a.score);
    const nominated = place && place <= 30, list = pool.slice(0, nominated ? 29 : 30).map(r => ({ name: r.name, club: r.club }));
    if (nominated) list.splice(place - 1, 0, { name: career.name, club: career.youth ? null : career.club, me: true });
    return list;
  }
  // The night after the season (and after a World Cup): computed once, then shown.
  function ballon(career) {
    if (career.gala?.season === career.season) return career.gala;
    const sum = career.pendingSeason || seasonSummary(career), s = career.seasonStats;
    const rounds = career.league.fixtures.length, lgApps = s.lgApps ?? s.apps;
    const wc = career.wc?.season === career.season ? career.wc : null, w = wc?.stats || { goals: 0, assists: 0 };
    let place = null;
    if (!career.youth && lgApps >= rounds * .4) {
      const titles = (sum.champion ? 1 : 0) + (sum.cup?.status === 'Winners' ? 1 : 0) + (sum.euro?.status === 'Winners' ? 2 : 0) + (wc && wc.winner === career.country && w.apps ? 3 : 0);
      const score = (sum.avg || 0) * 10 + (s.goals + w.goals) * 1.2 + (s.assists + w.assists) * .6 + titles * 8 + career.rep / 50;
      const p = Math.round(30 - (score - 80) / 2.5);
      if (p <= 30) place = Math.max(1, p);
    }
    const year = summerOf(career.season), list = ballonList(career, place), winner = list[0];
    career.gala = { season: career.season, year, list, place, seen: false, speech: null };
    if (place && place <= 3 && !(career.awards || []).some(a => a.season === career.season && /^(Ballon d'Or|World Player of the Year)/.test(a.name))) {
      const name = place === 1 ? "Ballon d'Or" : `Ballon d'Or: ${ord(place)}`, h = career.history[career.history.length - 1];
      (career.awards ||= []).push({ season: career.season, name, league: "Ballon d'Or" });
      career.rep = Math.min(1000, career.rep + (place === 1 ? 60 : 20));
      if (h && h.season === career.season) (h.awards ||= []).push(name);
    }
    message(career, `Ballon d'Or ${year}`, place === 1 ? 'You won the Ballon d\'Or! The best player in the world.' : `${winner.name}${winner.club ? ` (${CLUBS[winner.club].name})` : ''} won it. ${place ? `You finished ${ord(place)}.` : 'You were not among the 30 nominees this time.'}`);
    return career.gala;
  }
  // The winner's speech: what you say has a small effect.
  const SPEECHES = {
    team: { label: 'Thank my team-mates', line: 'This is for the lads in the dressing room. Every pass, every run. It is ours.', fx: 'Your team-mates and manager loved it (+trust)' },
    fans: { label: 'Thank the fans', line: 'To the fans who sing every week, home and away: this one is yours.', fx: 'The fans loved it (+followers)' },
    family: { label: 'Thank my family', line: 'To my family, who drove me to every training session when I was small. Thank you.', fx: 'A moving speech (+reputation)' },
    more: { label: 'I want more', line: 'One is not enough. I am coming back next year for another.', fx: 'Hungry for more (+form)' }
  };
  function ballonSpeech(career, id) {
    const g = career.gala;
    if (!g || g.place !== 1 || g.speech || !SPEECHES[id]) return null;
    g.speech = id;
    if (id === 'team' && career.office?.club === career.club) career.office.trust = clamp(career.office.trust + 8, 0, 100);
    if (id === 'fans' && career.life) career.life.followers += 15000;
    if (id === 'family') career.rep = Math.min(1000, career.rep + 10);
    if (id === 'more') career.form = clamp((career.form ?? 60) + 10, 0, 100);
    if (career.life) career.life.followers += 10000;
    return SPEECHES[id];
  }
  // What is left of the summer before the transfer window: the World Cup (in its years), then the Ballon d'Or night.
  function summer(career) {
    if (career.week <= seasonLength(career)) return null;
    let wc = career.wc?.season === career.season ? career.wc : null;
    if (!wc && isWcSummer(career.season)) { wcQual(career); wcqCatchUp(career, seeded(career.season * 59), true); wc = career.wc = newWorldCup(career); }
    const wcLeft = !!wc && wc.day < WC_DAYS.length;
    const gala = wcLeft ? null : ballon(career);
    return { wc, wcLeft, gala, galaLeft: !!gala && !gala.seen };
  }
  const formEdge = career => ((career.form ?? 60) - 60) / 10;
  function squadRole(career, rating) {
    const diff = ovr(career) - rating + formEdge(career);
    return diff >= -3 ? 'Starter' : diff >= -8 ? 'Rotation' : 'Bench';
  }
  function teamStrength(career, side) {
    const role = squadRole(career, side.rating);
    const share = role === 'Starter' ? .3 : role === 'Rotation' ? .15 : .06;
    return side.rating + clamp((ovr(career) - side.rating) * share, -3, 6) + (effects(career).teamBoost || 0) + formEdge(career) * .6 + officeBoost(career);
  }
  function planMatch(career, fx, rng = Math.random) {
    // Cup ties rest the regulars: squad players start.
    let role = fx.cup && squadRole(career, fx.us.rating) === 'Bench' ? 'Rotation' : squadRole(career, fx.us.rating);
    // The manager promised you starts (D46).
    const promise = !fx.intl && career.office?.club === career.club ? career.office.promise : null;
    if (promise?.kind === 'start') role = 'Starter';
    else if (promise?.kind === 'chance' && role === 'Bench') role = 'Rotation';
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
    for (let i = 0; i < count; i++) events.push({ minute: Math.round(first + span * i + rng() * span * .8), side: 'me', type: 'moment', moment: pool[Math.floor(rng() * pool.length)] });
    events.sort((a, b) => a.minute - b.minute || (a.side === 'me' ? -1 : 1));
    return { role, events, us: fx.us, them: fx.them, isHome: fx.isHome, intl: !!fx.intl, key: fx.key, cup: !!fx.cup, round: fx.round, roundName: fx.roundName, cupName: fx.cupName, final: !!fx.final, euro: !!fx.euro, day: fx.day, stage: fx.stage, code: fx.code, leg: fx.leg, first: fx.first, compName: fx.compName, short: fx.short, wc: fx.wc || null, wcq: fx.wcq || null, label: fx.label || null, difficulty: clamp((them - us + 8) / 24, 0, 1) };
  }
  function rateMatch(career, outcome, plan) {
    const fx = effects(career);
    let rating = 6 + (outcome.goals * 1.1) + (outcome.assists * .8) + (outcome.stops * .5) - (outcome.misses * .3);
    // Passing counts a little: completed passes help, giving the ball away hurts twice as much.
    if (outcome.passes) rating += clamp((outcome.passDone - (outcome.passes - outcome.passDone) * 2) * .04, -.6, .6);
    rating += outcome.for > outcome.against ? .3 : outcome.for < outcome.against ? -.3 : 0;
    // A booking costs a little; a sending-off lets the team down (D41).
    rating -= (outcome.yellow ? .4 : 0) + (outcome.red ? 1.5 : 0);
    rating += fx.ratingBoost || 0;
    if (plan && plan.them.rating >= 78) rating += fx.bigGame || 0;
    // Playstyles that reward what you did: goals, assists and the tricks that came off.
    rating += ((fx.goalRating || 0) + (fx.celebRating || 0)) * outcome.goals + (fx.assistRating || 0) * outcome.assists + (fx.skillRating || 0) * Math.min(outcome.skills || 0, 6);
    // A clashing persona swings both ways.
    if (fx.volatile) rating = 6.5 + (rating - 6.5) * (1 + fx.volatile);
    return Math.round(clamp(rating, 3, 10) * 10) / 10;
  }
  // ---------- The body, the referee and the season's awards (D41) ----------
  // Injuries come from matches: a bad foul, or a sprint on tired legs. Each kind has a range of days out;
  // `w` weighs how likely it is for a minor (0), moderate (1) or serious (2) one.
  const INJURIES = [
    { id: 'deadleg', name: 'Dead leg', days: [1, 2], w: [6, 1, 0] },
    { id: 'ankle', name: 'Twisted ankle', days: [3, 6], w: [3, 4, 1] },
    { id: 'groin', name: 'Groin strain', days: [5, 9], w: [1, 3, 2] },
    { id: 'hamstring', name: 'Hamstring strain', days: [6, 12], w: [0, 4, 3] },
    { id: 'calf', name: 'Calf tear', days: [9, 15], w: [0, 1, 3] },
    { id: 'knee', name: 'Knee ligament sprain', days: [14, 24], w: [0, 0, 2] }
  ];
  const INJURY = Object.fromEntries(INJURIES.map(i => [i.id, i]));
  const physioCost = career => career.youth ? 40 : 160;
  function injure(career, severity = 1, rng = Math.random, id = null) {
    const sev = clamp(Math.round(severity), 0, 2);
    let kind = INJURY[id];
    if (!kind) {
      const total = INJURIES.reduce((a, i) => a + i.w[sev], 0);
      let r = rng() * total;
      kind = INJURIES.find(i => (r -= i.w[sev]) < 0) || INJURIES[0];
    }
    const days = kind.days[0] + Math.floor(rng() * (kind.days[1] - kind.days[0] + 1));
    // A worse injury on top of a niggle replaces it; a lesser one adds a day.
    if (career.injury && career.injury.days >= days) { career.injury.days++; career.injury.total++; return career.injury; }
    career.injury = { id: kind.id, name: kind.name, days, total: days, season: career.season, week: career.week };
    (career.injuries ||= []).push({ id: kind.id, season: career.season, week: career.week, days });
    message(career, `Injured: ${kind.name.toLowerCase()}`, `The medical team say you are out for about ${days} day${days > 1 ? 's' : ''}. Matches you miss while injured carry no penalty. See the physio (Fitness app) to get back sooner.`);
    return career.injury;
  }
  // One day of rest. Returns true on the day you are fit again.
  function healDay(career) {
    const inj = career.injury;
    if (!inj) return false;
    inj.days--;
    if (inj.days > 0) return false;
    career.injury = null;
    message(career, 'Fit again', `You are over the ${inj.name.toLowerCase()} and back in full training.`);
    return true;
  }
  // A physio session (once a day) takes a day off the time you are out.
  function physio(career) {
    const inj = career.injury, w = career.world, cost = physioCost(career);
    if (!inj) return 'You are not injured';
    if (w?.daily?.physio) return 'One session a day';
    if (career.money < cost) return `Needs ${SH.money(cost)}`;
    career.money -= cost; logMoney(career, 'Physio session', -cost);
    if (w) (w.daily ||= {}).physio = true;
    if (healDay(career)) return 'fit';
    return '';
  }
  // Why you cannot play today's match, or null. A suspension only rules out club matches.
  function unavailable(career, intl = false) {
    const inj = career.injury;
    if (inj) return { why: 'injured', short: 'Injured', text: `${inj.name}: ${inj.days} day${inj.days > 1 ? 's' : ''} to go` };
    if (!intl && career.ban > 0) return { why: 'banned', short: 'Suspended', text: `Suspended for ${career.ban} more match${career.ban > 1 ? 'es' : ''}` };
    return null;
  }
  // A club match played without you because you are injured or banned: no penalty, and one match of a ban served.
  function sitOut(career) {
    const why = unavailable(career);
    if (why?.why === 'banned') career.ban--;
    return why;
  }
  // Bookings: five in a season (club matches) mean a one-match ban; a second yellow one match, a straight red two.
  const YELLOW_LIMIT = 5;
  function discipline(career, plan, outcome) {
    const out = { yellow: !!outcome.yellow && !outcome.red, red: outcome.red || null, ban: 0, yellows: 0 };
    if (!outcome.yellow && !outcome.red) return out;
    const s = career.seasonStats, t = career.totals;
    if (plan.intl) return out;
    if (outcome.red) {
      out.ban = outcome.red === 'straight' ? 2 : 1;
      s.reds = (s.reds || 0) + 1; t.reds = (t.reds || 0) + 1;
      career.ban = (career.ban || 0) + out.ban;
      message(career, 'Sent off', `${outcome.red === 'straight' ? 'A straight red card' : 'Two yellow cards'} against ${plan.them.name}: you are banned for the next ${out.ban > 1 ? out.ban + ' club matches' : 'club match'}.`);
    } else {
      s.yellows = (s.yellows || 0) + 1; t.yellows = (t.yellows || 0) + 1;
      if (s.yellows % YELLOW_LIMIT === 0) {
        out.ban = 1; career.ban = (career.ban || 0) + 1;
        message(career, `${s.yellows} yellow cards`, `That is ${s.yellows} bookings this season: you are banned for the next club match.`);
      }
    }
    out.yellows = s.yellows || 0;
    return out;
  }
  // The body through a career: still filling out until 21, a little wiser from 28, losing pace from 30.
  function ageBody(career) {
    const a = career.age, ch = {};
    if (a <= 21) { ch.strength = 2; ch.stamina = 1; }
    if (a >= 28) ch.footballIQ = 1;
    if (a >= 30) { ch.sprintSpeed = -Math.min(4, a - 29); ch.acceleration = -Math.min(4, a - 29); }
    if (a >= 31) ch.agility = -1;
    if (a >= 32) ch.stamina = -Math.min(3, a - 31);
    if (a >= 34) ch.strength = -1;
    const done = [];
    for (const [sub, d] of Object.entries(ch)) {
      const before = career.stats[sub], after = clamp(before + d, 30, 99);
      if (after !== before) { career.stats[sub] = after; done.push([sub, after - before]); }
    }
    if (done.length) message(career, a <= 21 ? 'Growing stronger' : a >= 30 ? 'Getting older' : 'Experience', `At ${a}: ${done.map(([sub, d]) => `${LABEL[sub]} ${d > 0 ? '+' : ''}${d}`).join(', ')}.${a >= 30 ? ' Pace fades with age: lean on your finishing and football IQ.' : ''}`);
    return done;
  }
  // The league's leading scorers. Every club has two forwards who score its goals (your own club's are
  // the goals you did not score); the rest are spread around the squad. In a pro league they are the
  // club's real players (people.js, D48); youth sides and clubs without data get invented names.
  const RIVALS = ['Adeyemi', 'Bakker', 'Castillo', 'Dumont', 'Eriksson', 'Fofana', 'Gallo', 'Horvat', 'Ibarra', 'Jansen', 'Kowalczyk', 'Lemaire', 'Mbeki', 'Navarro', 'Okafor', 'Pereira', 'Quist', 'Rinaldi', 'Sandoval', 'Tanaka', 'Udeh', 'Varga', 'Wolff', 'Yilmaz', 'Zielinski', 'Arias', 'Brandt', 'Cissé', 'Diallo', 'Esposito', 'Ferreira', 'Grau', 'Hansen', 'Iwu', 'Jović', 'Kaya', 'Lindqvist', 'Moreau', 'Nakamura', 'Ortiz', 'Park', 'Reyes', 'Sørensen', 'Torres', 'Vasquez', 'Weiss', 'Yamada', 'Ziegler'];
  const SHARES = [.38, .2];
  function rivalScorers(league, backfill = null) {
    const out = [], used = new Set();
    league.teams.forEach(t => {
      const h = idHash(league.id + ':' + t.id), real = league.id !== 'youth' ? PP.players(t.id) : [];
      SHARES.forEach((share, k) => {
        const gf = backfill ? Math.max(0, (league.table[t.id]?.gf || 0) - (backfill.team === t.id ? backfill.goals : 0)) : 0;
        if (real[k]) { out.push({ name: real[k].name, team: t.id, share, goals: Math.round(gf * share) }); return; }
        // Every surname once per league.
        let i = Math.floor(hash01(h * 3 + k * 101) * RIVALS.length);
        while (used.has(i) && used.size < RIVALS.length) i = (i + 7) % RIVALS.length;
        used.add(i);
        out.push({ name: `${'ABCDEFGHJKLMNPRSTVW'[Math.floor(hash01(h + k * 17) * 19)]}. ${RIVALS[i]}`, team: t.id, share, goals: Math.round(gf * share) });
      });
    });
    return out;
  }
  // Saves from before D48 kept invented scorers: give a pro league's rows their real names (goals stay).
  function realScorers(league) {
    if (!league || league.id === 'youth' || !Array.isArray(league.scorers)) return;
    const k = {};
    for (const r of league.scorers) {
      const i = k[r.team] = (k[r.team] ?? -1) + 1, real = PP.players(r.team)[i];
      if (real) r.name = real.name;
    }
  }
  // Your own club's scorers are your team-mates (the game's own squad); two of them, for the season.
  function clubScorers(career) {
    const h = idHash(`${career.club}:scorers:${career.season}`) >>> 0, a = h % TEAMMATES.length;
    return [TEAMMATES[a], TEAMMATES[(a + 1 + (h >>> 5) % (TEAMMATES.length - 1)) % TEAMMATES.length]];
  }
  // The scorer rows as the player sees them: everyone at other clubs by name, your club's by your mates.
  function leagueScorers(career) {
    const league = career.league;
    if (!league.scorers) league.scorers = rivalScorers(league, { team: career.club, goals: career.seasonStats.lgGoals || 0 });
    const mates = clubScorers(career), k = { n: 0 };
    return league.scorers.map(r => r.team === career.club ? { ...r, name: mates[k.n++] || r.name, mate: true } : { ...r });
  }
  // `named`: goals a live match gave to a player by name; they go to that player, the rest by share.
  function credit(league, teamId, goals, salt, named = []) {
    if (!league.scorers) return;
    const mine = league.scorers.filter(r => r.team === teamId);
    for (const name of named) {
      if (goals <= 0) break;
      let r = mine.find(x => x.name === name);
      // A named player without a row yet (a club's third forward) gets one; the simulation never picks them.
      if (!r && league.id !== 'youth' && PP.players(teamId).some((p, i) => p.name === name && i === mine.length)) { r = { name, team: teamId, share: 0, goals: 0 }; league.scorers.push(r); mine.push(r); }
      if (r) { r.goals++; goals--; }
    }
    for (let i = 0; i < goals; i++) {
      let u = hash01(salt * 7 + i * 131 + 5);
      for (const r of mine) { if (u < r.share) { r.goals++; break; } u -= r.share; }
    }
  }
  function topScorers(career, n = 10) {
    const league = career.league;
    const name = id => team(league, id)?.short || team(league, id)?.name || '';
    const rows = leagueScorers(career).map(r => ({ name: r.name, team: r.team, club: name(r.team), goals: r.goals, me: false }));
    rows.push({ name: career.name, team: career.club, club: name(career.club), goals: career.seasonStats.lgGoals || 0, me: true });
    rows.sort((a, b) => b.goals - a.goals || (b.me ? 1 : 0) - (a.me ? 1 : 0) || a.name.localeCompare(b.name));
    return rows.slice(0, n).concat(rows.slice(n).filter(r => r.me));
  }
  // Player of the Month: when a new calendar month starts, the best of the last one, if you played three
  // or more club matches and averaged better than the month's best rival.
  const monthOf = (career, week) => dateFor(career.season, week, 1).m;
  function playerOfMonth(career) {
    const w = career.week;
    if (w < 3 || monthOf(career, w) === monthOf(career, w - 1)) return null;
    const month = monthOf(career, w - 1), games = (career.seasonStats.log || []).filter(g => monthOf(career, g.week) === month);
    if (games.length < 3) return null;
    const avg = games.reduce((a, g) => a + g.rating, 0) / games.length, rival = 7.3 + hash01(career.season * 389 + w * 41 + idHash(career.league.id)) * .7;
    if (avg <= rival) return null;
    const name = `${MONTHS[month]} Player of the Month`;
    (career.awards ||= []).push({ season: career.season, name });
    career.rep = Math.min(1000, career.rep + 10);
    if (career.life) career.life.followers += 400;
    message(career, name, `${career.league.name}: ${games.length} matches, ${games.reduce((a, g) => a + g.goals, 0)} goals, an average rating of ${avg.toFixed(1)}. +10 reputation.`);
    return { name, avg: Math.round(avg * 10) / 10, games: games.length };
  }
  // End-of-season awards: the Golden Boot, Player and Young Player of the Season. The world's best
  // player is voted at the Ballon d'Or night after the season (D49).
  function seasonAwards(career, summary) {
    const s = career.seasonStats, rounds = career.league.fixtures.length, lgApps = s.lgApps ?? s.apps;
    const list = [], top = topScorers(career, 1)[0];
    const league = career.league.name.split(' · ').pop();
    const add = (name, rep) => { list.push(name); career.awards.push({ season: career.season, name, league }); career.rep = Math.min(1000, career.rep + rep); };
    career.awards ||= [];
    if (top?.me && top.goals > 0) add(`Golden Boot (${top.goals} goals)`, 20);
    if (summary.avg >= 7.5 && lgApps >= rounds * .5) add('Player of the Season', 25);
    if (career.age <= 21 && summary.avg >= 7 && lgApps >= rounds * .4) add('Young Player of the Season', 12);
    return { list, vote: null };
  }
  function finishMatch(career, plan, outcome, rng = Math.random) {
    const rating = rateMatch(career, outcome, plan);
    const win = outcome.for > outcome.against, draw = outcome.for === outcome.against;
    const fxs = effects(career);
    const repGain = Math.max(1, Math.round(((rating - 5.5) * 6 + (win ? 4 : 0) + outcome.goals * 4 + (plan.intl ? 10 : 0) + (plan.euro ? 6 : 0) + (plan.wc ? 8 : 0)) * (1 + (fxs.repBoost || 0))));
    career.rep = Math.min(1000, career.rep + repGain);
    const s = career.seasonStats, t = career.totals;
    let cup = null, euro = null, wc = null, wcq = null;
    if (plan.intl) {
      career.intl.done[plan.key] = true;
      career.intl.caps++;
      career.intl.goals += outcome.goals;
      // A World Cup qualifier or a World Cup match (D49).
      if (plan.wcq) wcq = wcqRecord(career, plan, outcome, rng);
      if (plan.wc) wc = wcRecord(career, plan, outcome, rating, rng);
    } else {
      s.apps++; s.goals += outcome.goals; s.assists += outcome.assists; s.tackles += outcome.stops; s.ratingSum += rating;
      career.apps++;
    }
    if (plan.cup) {
      // Your shootout kick counts for a little.
      const edge = clamp((ovr(career) - 70) / 300, -.05, .05);
      career.cup.apps++;
      const ours = outcome.for, theirs = outcome.against;
      cup = playCupRound(career, plan.round, { hg: plan.isHome ? ours : theirs, ag: plan.isHome ? theirs : ours, edge: plan.isHome ? [edge, 0] : [0, edge] }, rng);
      if (cup.through) cup.prize = Math.round(weeklyIncome(career).wage * (cup.won ? 2 : .3 * (plan.round + 1)));
    } else if (plan.euro) {
      // Prize money for every win or draw, and more for each round reached.
      const edge = clamp((ovr(career) - 70) / 300, -.05, .05);
      career.euro.apps++;
      euro = playEuroDay(career, plan.day, { hg: plan.isHome ? outcome.for : outcome.against, ag: plan.isHome ? outcome.against : outcome.for, edge }, rng);
      euro.prize = Math.round(weeklyIncome(career).wage * ((win ? .5 : draw ? .15 : 0) + ({ qualified: 1, through: 1.5, won: 4 }[euro.progress] || 0)));
    } else if (!plan.intl) {
      const fx = fixture(career);
      record(career.league, fx.home.id, fx.away.id, fx.isHome ? outcome.for : outcome.against, fx.isHome ? outcome.against : outcome.for, { team: career.club, goals: outcome.goals },
        { team: fx.them.id, names: Array.isArray(outcome.theirs) ? outcome.theirs.filter(n => typeof n === 'string') : [] });
      s.lgApps = (s.lgApps || 0) + 1; s.lgGoals = (s.lgGoals || 0) + outcome.goals;
      career.league.results.push({ round: fx.round + 1, home: fx.home.id, away: fx.away.id, hg: fx.isHome ? outcome.for : outcome.against, ag: fx.isHome ? outcome.against : outcome.for });
      simulateOthers(career.league, fx.round, career.club, rng);
      career.league.next++;
    }
    const levels = addXP(career, 30 + rating * 8 + (win ? 20 : draw ? 8 : 0) + (plan.intl ? 25 : 0) + (cup?.through ? 10 : 0) + (cup?.won ? 60 : 0) + (plan.euro ? 15 : 0) + (euro?.progress === 'qualified' || euro?.progress === 'through' ? 20 : 0) + (euro?.progress === 'won' ? 100 : 0) + (wc?.progress === 'through' ? 20 : 0) + (wc?.progress === 'won' ? 150 : 0));
    t.apps++; t.goals += outcome.goals; t.assists += outcome.assists; t.tackles += outcome.stops;
    if (rating >= 8.5) t.motm++;
    const bonus = plan.cup ? cup.prize : plan.euro ? euro.prize : (win ? Math.round(weeklyIncome(career).wage * (plan.intl ? .5 : .25)) : 0) + (wc?.prize || 0);
    career.money += bonus;
    if (bonus) logMoney(career, plan.cup ? `${plan.cupName} prize` : plan.euro ? `${plan.short} prize money` : plan.wc ? 'World Cup bonus' : `Win bonus vs ${plan.them.short}`, bonus);
    if (cup?.won) career.rep = Math.min(1000, career.rep + 25);
    if (euro?.progress === 'won') career.rep = Math.min(1000, career.rep + 40);
    const change = rating >= 8 ? 8 : rating >= 7 ? 5 : rating >= 6 ? 1 : -6;
    career.form = clamp(Math.round((career.form ?? 60) + (change < 0 ? change * (1 - (fxs.formGuard || 0)) : change)), 0, 100);
    if (career.life) career.life.followers += Math.round((rating >= 8 ? 120 : rating >= 7 ? 50 : 15) * (1 + (fxs.followerBoost || 0)) + outcome.goals * (60 + (fxs.celebFans || 0)));
    const persona = career.persona ? PE.afterMatch(career.persona, plan, outcome, rating) : { amounts: {}, urges: [] };
    const legends = career.legends ? LG.afterMatch(career, plan, outcome, rating) : { xp: 0, levels: [], opened: [] };
    legendNews(career, legends.opened);
    for (const up of legends.levels) message(career, `${LG.LEGEND[up.id].short} mastery level ${up.lv}`, `${up.name}: ${LG.levelText(up.id, up.lv, PE.words ? fx => PE.words(fx).join(', ') : () => '')}.`);
    if (!plan.intl) (s.log ||= []).push({ week: career.week, rating, goals: outcome.goals });
    const boss = plan.intl ? null : officeAfterMatch(career, outcome, rating);
    const disc = discipline(career, plan, outcome);
    const injury = outcome.injury != null ? injure(career, outcome.injury, rng, outcome.injuryId) : null;
    return { rating, repGain, levels, win, draw, bonus, cup, euro, wc, wcq, persona, legends, disc, injury, boss };
  }
  // After a club match: the game plan is used up, trust follows your rating, and promises count down
  // or are earned (D46).
  function officeAfterMatch(career, outcome, rating) {
    const o = career.office;
    if (!o || o.club !== career.club) return null;
    const out = { trust: 0 };
    o.plan = null;
    out.trust += rating >= 8 ? 3 : rating >= 7 ? 1 : rating < 5.5 ? -2 : 0;
    const p = o.promise;
    if (p?.kind === 'start') { p.left--; if (p.left <= 0) o.promise = null; }
    else if (p?.kind === 'chance') {
      if (outcome.goals > 0 || rating >= 7.5) {
        o.promise = { kind: 'start', left: 3 }; out.trust += 5; out.earned = true;
        message(career, 'You earned your starts', 'The manager kept the promise: you start the next three club matches.');
      } else { o.promise = null; out.trust -= 2; out.missed = true; }
    }
    o.trust = clamp(o.trust + out.trust, 0, 100);
    if (o.captain === career.club && o.trust < 40) {
      o.captain = null; out.armband = true;
      message(career, 'Armband gone', 'The manager has given the captaincy to someone else. Win back their trust.');
    }
    return out;
  }
  // When a window opens: the player you tipped is signed, or not (D46).
  function officeWindow(career, rng = Math.random) {
    const o = career.office;
    if (!o || o.club !== career.club || !o.pitch) return null;
    const p = o.pitch, from = CLUBS[p.from]?.name || p.club || 'his club';
    o.pitch = null;
    const chance = clamp(.4 + (o.trust - 50) / 100, .15, .85);
    const done = rng() < chance;
    if (done) {
      o.signings.push({ name: p.name, from: p.from, club: career.club, season: career.season });
      o.trust = clamp(o.trust + 3, 0, 100);
      message(career, `Signed: ${p.name}`, `The manager backed your tip: ${p.name} joins from ${from}. The team around you is stronger.`);
    } else message(career, `No deal for ${p.name}`, `${from} would not sell ${p.name}. The manager tried.`);
    return { done, name: p.name };
  }
  // At the season's end: the target you agreed, goals or (for defenders) an average rating (D46).
  function officeSeason(career) {
    const o = career.office;
    if (!o || o.club !== career.club || !o.target || o.target.season !== career.season) return null;
    const t = o.target, s = career.seasonStats, rating = t.kind === 'rating';
    const got = rating ? (s.apps >= 5 ? Math.round(s.ratingSum / s.apps * 10) / 10 : 0) : s.goals || 0, met = got >= t.value;
    const said = v => rating ? `an average of ${v.toFixed(1)}` : `${v} goal${v === 1 ? '' : 's'}`;
    o.target = null;
    if (met) {
      const bonus = career.youth ? 1500 : Math.max(1500, round50((career.contract?.wage || 1000) * (t.bold ? 4 : 2)));
      career.money += bonus; logMoney(career, 'Target bonus', bonus);
      career.rep = Math.min(1000, career.rep + (t.bold ? 15 : 8));
      o.trust = clamp(o.trust + (t.bold ? 12 : 8), 0, 100);
      message(career, 'Target met', `${cap1(said(got))} against a target of ${said(t.value)}. The manager's bonus: ${SH.money(bonus)}, and +${t.bold ? 15 : 8} reputation.`);
    } else {
      o.trust = clamp(o.trust - (t.bold ? 8 : 5), 0, 100);
      message(career, 'Target missed', `${cap1(said(got))} against a target of ${said(t.value)}. The manager expected more.`);
    }
    return { met, got, value: t.value, kind: t.kind || 'goals' };
  }
  function simulateOthers(league, roundIndex, skipId, rng) {
    for (const [h, a] of league.fixtures[roundIndex]) {
      const home = league.teams[h], away = league.teams[a];
      if (home.id === skipId || away.id === skipId) continue;
      const [hg, ag] = simScore(home.rating, away.rating, rng);
      record(league, home.id, away.id, hg, ag);
      league.results.push({ round: roundIndex + 1, home: home.id, away: away.id, hg, ag });
    }
  }
  function logMoney(career, label, amount) {
    if (!career.life) return;
    career.life.tx.unshift({ label, amount, when: `S${career.season} W${career.week}` });
    career.life.tx.length = Math.min(career.life.tx.length, 30);
  }
  function weeklyIncome(career) {
    const fx = effects(career);
    const base = career.youth ? 300 : career.contract?.club === career.club ? career.contract.wage : clubBase(CLUBS[career.club]);
    const wage = Math.round(base * (1 + (fx.wageBoost || 0)));
    const followers = career.life ? career.life.followers : 0;
    const sponsor = career.rep >= 100 || followers >= 2000 ? Math.round((career.rep / 3 + followers / 300) * (1 + (fx.sponsorBoost || 0))) : 0;
    const agentFee = career.life?.agent ? Math.round(wage * SH.AGENTS[career.life.agent].cut) : 0;
    const interest = career.life ? Math.round(career.life.savings * .01) : 0;
    const rent = career.life ? SH.weeklyRent(career) : 0;
    return { wage, sponsor, agentFee, interest, rent };
  }
  function playWithout(career, fx, hg, ag, rng) {
    record(career.league, fx.home.id, fx.away.id, hg, ag);
    career.league.results.push({ round: fx.round + 1, home: fx.home.id, away: fx.away.id, hg, ag });
    simulateOthers(career.league, fx.round, career.club, rng);
    career.league.next++;
  }
  // A week with a continental match and a cup tie (after a move mid-season, or an older
  // save): the squad plays the league's midweek match and you are rested, with no penalty.
  function restIfBusy(career, rng = Math.random) {
    const tie = cupTie(career);
    if (matchSlot(career) !== 'mid' || !euroWeek(career) || !tie || tie.week !== career.week) return null;
    const fx = fixture(career), [hg, ag] = simScore(fx.home.rating, fx.away.rating, rng);
    playWithout(career, fx, hg, ag, rng);
    message(career, 'Rested this midweek', `A busy week with the ${career.euro.name} and the ${career.cup.name}: the squad played the league match without you (${fx.home.short} ${hg}–${ag} ${fx.away.short}).`);
    return { for: fx.isHome ? hg : ag, against: fx.isHome ? ag : hg };
  }
  // Sleeping through match day: the team plays without you.
  function missMatch(career, rng = Math.random) {
    const fx = fixture(career);
    if (!fx) return null;
    const [hg, ag] = simScore(fx.home.id === career.club ? fx.home.rating - 2 : fx.home.rating, fx.away.id === career.club ? fx.away.rating - 2 : fx.away.rating, rng);
    playWithout(career, fx, hg, ag, rng);
    // Injured or suspended: you watch from the stands, with no penalty (D41).
    const why = sitOut(career);
    if (!why) {
      career.rep = Math.max(0, career.rep - 8);
      career.form = clamp((career.form ?? 60) - Math.round(15 * (1 - (effects(career).formGuard || 0))), 0, 100);
    }
    const ours = fx.isHome ? hg : ag, theirs = fx.isHome ? ag : hg;
    message(career, why ? `From the stands (${why.short.toLowerCase()})` : 'You missed the match', `${fx.us.name} ${ours}–${theirs} ${fx.them.name} without you.${why ? '' : ' The manager is not impressed.'}`);
    return { for: ours, against: theirs, excused: why?.why || null };
  }
  // After the weekend match: next week, pay, windows, and season end.
  function advanceWeek(career, rng = Math.random) {
    career.week++;
    cupCatchUp(career, rng);
    euroCatchUp(career, rng);
    if (wcQual(career)) wcqCatchUp(career, rng);
    const events = [];
    // A move agreed before the window happens as it opens, at the start of the week.
    if (career.deal?.at === 'mid' && career.week >= windowWeek(career)) {
      if (career.week === windowWeek(career)) { joinClub(career, career.deal.club, rng, career.deal, { weekStart: true }); events.push('moved'); }
      else career.deal.at = 'summer';
    } else if (career.week <= seasonLength(career)) restIfBusy(career, rng);
    career.sessions = 2;
    const pay = weeklyIncome(career), n = seasonLength(career);
    const net = pay.wage + pay.sponsor + pay.interest - pay.agentFee - pay.rent;
    career.money = (career.money || 0) + net;
    logMoney(career, 'Wages', pay.wage);
    if (pay.sponsor) logMoney(career, 'Sponsors', pay.sponsor);
    if (pay.interest) logMoney(career, 'Savings interest', pay.interest);
    if (pay.agentFee) logMoney(career, 'Agent fee', -pay.agentFee);
    if (pay.rent) logMoney(career, 'Rent', -pay.rent);
    career.form = Math.round((career.form ?? 60) + (60 - (career.form ?? 60)) * .15);
    if (career.life) career.life.followers += Math.round((career.rep * 1.2 + SH.styleScore(career) * 6) * (1 + (effects(career).followerBoost || 0)));
    if (career.world) career.world.played = false;
    message(career, 'Payday', `+${pay.wage} wage${pay.sponsor ? `, +${pay.sponsor} sponsors` : ''}${pay.interest ? `, +${pay.interest} interest` : ''}${pay.agentFee ? `, −${pay.agentFee} agent` : ''}${pay.rent ? `, −${pay.rent} rent` : ''}.`);
    const open = Math.floor(n / 2) + 1;
    if (career.week === open && !events.includes('moved')) {
      officeWindow(career, rng);
      const offers = transferOffers(career, rng, !!(career.office?.listed && career.office.club === career.club));
      career.offers = offers.map(offer => ({ ...offer, window: 'mid' }));
      if (offers.length) { message(career, 'Transfer window open', `${offers.length} club${offers.length > 1 ? 's have' : ' has'} made an offer. The window closes after week ${open + 1}.`); events.push('window'); }
    }
    if (career.week === open + 2) career.offers = career.offers.filter(offer => offer.window !== 'mid');
    const potm = playerOfMonth(career);
    if (potm) { career.potm = potm; events.push('potm'); }
    if (career.week > n) events.push('season');
    return events;
  }
  const qualifySlots = career => continental(career)?.slots[career.league.id] || 0;
  function seasonSummary(career) {
    const table = standings(career.league);
    const place = table.findIndex(row => row.team.id === career.club) + 1;
    const s = career.seasonStats;
    return { place, table, apps: s.apps, goals: s.goals, assists: s.assists, tackles: s.tackles, avg: s.apps ? Math.round(s.ratingSum / s.apps * 10) / 10 : 0, champion: place === 1, clubName: team(career.league, career.club).name, cup: career.cup ? { name: career.cup.name, status: cupStatus(career) } : null, euro: career.euro ? { name: career.euro.name, status: euroStatus(career) } : null, qualify: qualifySlots(career) >= place ? continental(career).name : null };
  }
  function endSeason(career, rng = Math.random) {
    if (wcQual(career)) wcqCatchUp(career, rng, true);
    const summary = seasonSummary(career);
    career.history.push({ season: career.season, age: career.age, club: summary.clubName, apps: summary.apps, goals: summary.goals, assists: summary.assists, avg: summary.avg, place: summary.place, pos: career.playPos, cup: summary.cup?.status || null, euro: summary.euro?.status || null });
    if (summary.champion) { career.trophies.push(`${career.league.name} ${seasonLabel(career.season)}`); career.sp += 3; }
    const opened = summary.champion ? LG.trophy(career, 'league') : [];
    // The top of the table, and the continent's champions, play in it next season.
    const def = continental(career);
    career.qualified = def ? { season: career.season + 1, league: career.league.id, clubs: summary.table.slice(0, def.slots[career.league.id]).map(r => r.team.id), holder: career.euro?.winner != null && career.euro.season === career.season ? career.euro.teams[career.euro.winner].id : null } : null;
    summary.boss = officeSeason(career);
    officeWindow(career, rng);
    career.offers = transferOffers(career, rng, career.youth || !!(career.office?.listed && career.office.club === career.club)).map(offer => ({ ...offer, window: 'summer' }));
    summary.awards = seasonAwards(career, summary);
    summary.top = topScorers(career, 3);
    summary.cards = { yellows: career.seasonStats.yellows || 0, reds: career.seasonStats.reds || 0 };
    if (summary.awards.list.length) career.history[career.history.length - 1].awards = summary.awards.list;
    // A title, a Golden Boot or a season's average can open a specialty (D42).
    summary.legends = [...opened, ...LG.check(career)];
    legendNews(career, summary.legends.filter(id => !opened.includes(id)));
    if (opened.length) legendNews(career, opened);
    return summary;
  }
  // Interest depends on ability, reputation and, above all at first, where you are from.
  function transferOffers(career, rng = Math.random, guaranteed = false) {
    const rating = ovr(career), c = COUNTRY[career.country];
    const parent = career.youth ? career.league.teams.find(item => item.id === career.club)?.parent : null;
    const agent = career.life?.agent ? SH.AGENTS[career.life.agent] : null;
    const rows = [];
    for (const league of Object.values(LEAGUES)) for (const club of league.clubs) {
      if (club.id === career.club) continue;
      const r = clubRating(club);
      let link = league.id === c.league ? 30 : c.links.includes(league.id) ? 18 : league.region === c.region ? 4 : -16;
      if (link < 0) link += Math.min(16, career.rep / 40 + (agent ? agent.reach : 0));
      const fit = rating - r;
      if (fit < -9 - (agent ? 2 : 0) || fit > 16) continue;
      const score = 40 + link + fit * 2 + career.rep / 25 + (club.tier - 3) * 3 + (club.id === parent ? 30 : 0) + (agent ? agent.reach : 0) + (rng() * 20 - 10);
      rows.push({ club: club.id, score, link });
    }
    rows.sort((a, b) => b.score - a.score);
    let picked = rows.filter(row => row.score > 52).slice(0, agent ? 5 : 4);
    if (guaranteed && picked.length < 2) {
      const fallback = rows.length ? rows : Object.values(CLUBS).map(club => ({ club: club.id, score: -Math.abs(clubRating(club) - rating) + (club.league === c.league || c.links.includes(club.league) ? 40 : 0), link: 0 })).sort((a, b) => b.score - a.score);
      for (const row of fallback) { if (picked.length >= 2) break; if (!picked.includes(row)) picked.push(row); }
    }
    return picked.map(row => ({ club: row.club, role: roleFor(rating, clubRating(CLUBS[row.club])), link: row.link >= 30 ? 'home' : row.link >= 18 ? 'scouted' : 'abroad' }));
  }
  const roleFor = (rating, clubRatingValue) => { const d = rating - clubRatingValue; return d >= -3 ? 'Starter' : d >= -8 ? 'Rotation' : 'Bench'; };

  // ---------- Contracts and talks ----------
  // Every professional has a contract: a weekly wage and the last season it runs to. You can
  // talk to any club at any time; a move agreed outside a window happens when the next opens.
  const round50 = v => Math.max(0, Math.round(v / 50) * 50);
  const clubBase = club => Math.max(800, Math.round((clubRating(club) - 50) ** 2 * 9));
  const absWeek = career => career.season * 100 + career.week;
  const windowWeek = career => Math.floor(seasonLength(career) / 2) + 1;
  // A contract signed after the season's last match starts with the next season.
  const contractStart = career => career.week > seasonLength(career) ? career.season + 1 : career.season;
  function hash01(n) {
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  const idHash = id => [...id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 7);
  // What a club would pay you: its wage level, your ability against its own, and your name.
  function marketWage(career, clubId) {
    const club = CLUBS[clubId];
    return round50(clubBase(club) * clamp(1 + (ovr(career) - clubRating(club) + 3) * .025 + career.rep / 2000, .7, 1.6));
  }
  const maxYears = career => career.age <= 23 ? 5 : career.age <= 29 ? 4 : career.age <= 32 ? 3 : 2;
  const usualYears = career => career.age <= 23 ? 4 : career.age <= 29 ? 3 : 2;
  // The deal in a transfer offer, signed as it stands.
  function offerTerms(career, clubId) {
    const wage = marketWage(career, clubId);
    return { wage, years: usualYears(career), bonus: round50(wage * 2) };
  }
  // 'open' (a move happens now), 'before' (at this season's window), 'after' or 'summer'.
  function transferWindow(career) {
    const n = seasonLength(career), open = windowWeek(career);
    return career.week > n ? 'summer' : career.week >= open && career.week <= open + 1 ? 'open' : career.week < open ? 'before' : 'after';
  }
  const TALK_LEVELS = {
    keen: { label: 'Keen', open: 1.05, max: 1.35, bonus: [3, 8], patience: 4 },
    interested: { label: 'Interested', open: .95, max: 1.2, bonus: [2, 6], patience: 3 },
    doubtful: { label: 'Might listen', open: .85, max: 1.05, bonus: [1, 3], patience: 2 }
  };
  // How much a club wants you this week (the same scouting as the transfer windows).
  function clubInterest(career, clubId) {
    const club = CLUBS[clubId], fit = ovr(career) - clubRating(club);
    const agent = career.life?.agent ? SH.AGENTS[career.life.agent] : null;
    if (!career.youth && clubId === career.club) {
      if (career.renewed === career.season) return { level: 'no', renew: true, score: 0, reason: 'Signed this season' };
      const off = career.talkOff?.[clubId] || 0;
      if (off > absWeek(career)) return { level: 'no', renew: true, score: 0, reason: `Wait ${off - absWeek(career)} wk` };
      return { level: fit >= -3 ? 'keen' : fit >= -8 ? 'interested' : 'doubtful', renew: true, score: 999, reason: '' };
    }
    const off = career.talkOff?.[clubId] || 0;
    if (off > absWeek(career)) return { level: 'no', score: 0, reason: `Off for ${off - absWeek(career)} wk` };
    const offer = career.offers.some(item => item.club === clubId);
    const parent = career.youth ? career.league.teams.find(item => item.id === career.club)?.parent : null;
    if (!offer && clubId !== parent && fit < -9 - (agent ? 2 : 0)) return { level: 'no', score: 0, reason: 'Not ready yet' };
    if (!offer && fit > 16) return { level: 'no', score: 0, reason: 'Too small for you' };
    const c = COUNTRY[career.country], league = LEAGUES[club.league];
    let link = league.id === c.league ? 30 : c.links.includes(league.id) ? 18 : league.region === c.region ? 4 : -16;
    if (link < 0) link += Math.min(16, career.rep / 40 + (agent ? agent.reach : 0));
    const noise = hash01(idHash(clubId) + career.season * 977 + career.week * 131) * 20 - 10;
    const lastYear = career.contract && career.contract.until <= career.season ? 8 : 0;
    const score = 40 + link + fit * 2 + career.rep / 25 + (club.tier - 3) * 3 + (clubId === parent ? 30 : 0) + (agent ? agent.reach : 0) + noise + lastYear;
    let level = score >= 70 ? 'keen' : score >= 52 ? 'interested' : score >= 42 ? 'doubtful' : 'no';
    if (offer && (level === 'no' || level === 'doubtful')) level = 'interested';
    return { level, score: score + (offer ? 50 : 0), offer, reason: level === 'no' ? 'Not interested' : '' };
  }
  // Every club with some interest: your own club's renewal, offers, then the keenest and
  // the biggest first.
  const LEVEL_RANK = { keen: 3, interested: 2, doubtful: 1, no: 0 };
  function interestedClubs(career) {
    const rank = row => row.renew ? 9 : row.offer ? 8 : LEVEL_RANK[row.level];
    return Object.keys(CLUBS).map(id => ({ id, ...clubInterest(career, id) })).filter(row => row.level !== 'no' || row.renew)
      .sort((a, b) => rank(b) - rank(a) || clubRating(CLUBS[b.id]) - clubRating(CLUBS[a.id]) || b.score - a.score);
  }
  function openTalks(career, clubId) {
    if (career.deal) return { error: `You already agreed to join ${CLUBS[career.deal.club].name}` };
    if (career.talks?.club === clubId) return career.talks;
    const info = clubInterest(career, clubId);
    if (info.level === 'no') return { error: info.reason };
    const lv = TALK_LEVELS[info.level], agent = career.life?.agent ? SH.AGENTS[career.life.agent] : null;
    const market = marketWage(career, clubId), now = info.renew ? career.contract?.wage || 0 : 0;
    const wage = round50(Math.max(now, market * lv.open));
    const top = round50(Math.max(now * 1.1, market * lv.max * (1 + (agent ? agent.reach : 0) / 100)));
    const patience = lv.patience + (agent ? 1 : 0);
    career.talks = {
      club: clubId, renew: !!info.renew, level: info.level, patience, start: patience,
      offer: { wage, years: usualYears(career), bonus: round50(market * lv.bonus[0]) },
      max: { wage: top, bonus: round50(market * lv.bonus[1]), years: maxYears(career) },
      hint: agent ? round50(top * (.9 + agent.reach / 200)) : 0,
      line: info.renew ? 'The board want to keep you. Here is our offer.' : { keen: 'We really want you. Here is our offer.', interested: 'We like what we have seen. Here is our offer.', doubtful: 'We are not sure yet, but we will make an offer.' }[info.level]
    };
    return career.talks;
  }
  // Your demands. Within their limits, they accept; above them, they lose patience and move
  // halfway towards you; at the end of their patience, talks end for four weeks.
  function counterOffer(career, ask) {
    const t = career.talks;
    if (!t) return null;
    const want = { wage: round50(ask.wage), years: clamp(Math.round(ask.years), 1, 5), bonus: round50(ask.bonus) };
    const years = Math.min(want.years, t.max.years);
    if (want.wage <= t.max.wage && want.bonus <= t.max.bonus) {
      t.offer = { ...want, years };
      if (years < want.years) { t.line = `At your age we can offer ${years} season${years > 1 ? 's' : ''} at most. The rest is fine.`; return { result: 'counter' }; }
      t.line = 'You have a deal.';
      return { result: 'accepted' };
    }
    const greedy = want.wage > t.max.wage * 1.4 || want.bonus > t.max.bonus * 2;
    t.patience -= greedy ? 2 : 1;
    if (t.patience <= 0) {
      const club = CLUBS[t.club];
      career.talkOff = { ...(career.talkOff || {}), [t.club]: absWeek(career) + 4 };
      career.talks = null;
      message(career, t.renew ? 'Contract talks stalled' : `Talks with ${club.name} ended`, t.renew ? 'The board will talk again in a few weeks.' : `${club.name} walked away. They will not talk again for four weeks.`);
      return { result: 'broken' };
    }
    const meet = (now, asked, top) => asked <= top ? asked : Math.min(top, round50(now + (asked - now) / 2));
    t.offer = { wage: meet(t.offer.wage, want.wage, t.max.wage), bonus: meet(t.offer.bonus, want.bonus, t.max.bonus), years };
    t.line = t.offer.wage >= t.max.wage ? 'That is our limit on wages. We cannot go higher.' : greedy ? 'That is far too much. We will move a little.' : 'We can improve our offer a little.';
    return { result: 'counter' };
  }
  // Shake on the offer on the table: a renewal starts now, a move now (window open), at
  // this season's window or in the summer.
  function agree(career, rng = Math.random) {
    const t = career.talks;
    if (!t) return null;
    const terms = { ...t.offer }, club = CLUBS[t.club];
    career.talks = null;
    if (t.renew) {
      const until = contractStart(career) + terms.years - 1;
      career.contract = { club: t.club, wage: terms.wage, until };
      career.renewed = career.season;
      if (terms.bonus) { career.money += terms.bonus; logMoney(career, 'Signing bonus', terms.bonus); }
      message(career, 'New contract', `${SH.money(terms.wage)} a week at ${club.name} until ${seasonLabel(until)}.`);
      return { kind: 'renewed', terms, until };
    }
    const when = transferWindow(career);
    if (when === 'open') { joinClub(career, t.club, rng, terms); return { kind: 'moved', terms }; }
    career.deal = { club: t.club, ...terms, at: when === 'before' ? 'mid' : 'summer' };
    message(career, `Agreed: ${club.name}`, `You join ${club.name} ${career.deal.at === 'mid' ? `when the window opens in week ${windowWeek(career)}` : 'in the summer'}: ${SH.money(terms.wage)} a week for ${terms.years} season${terms.years > 1 ? 's' : ''}.`);
    return { kind: 'deal', at: career.deal.at, terms };
  }
  function cancelDeal(career) {
    if (!career.deal) return false;
    const club = CLUBS[career.deal.club];
    career.deal = null;
    career.rep = Math.max(0, career.rep - 15);
    career.talkOff = { ...(career.talkOff || {}), [club.id]: absWeek(career) + 4 };
    message(career, 'Deal called off', `You pulled out of the move to ${club.name}. It cost you some reputation.`);
    return true;
  }
  function joinClub(career, clubId, rng = Math.random, terms = null, opts = {}) {
    terms ||= offerTerms(career, clubId);
    const start = contractStart(career);
    if (career.deal && career.deal.club !== clubId) { message(career, 'Deal called off', `You signed elsewhere, so the move to ${CLUBS[career.deal.club].name} is off.`); career.rep = Math.max(0, career.rep - 15); }
    career.deal = null; career.talks = null; career.renewed = null;
    career.contract = { club: clubId, wage: terms.wage, until: start + terms.years - 1 };
    if (terms.bonus) { career.money += terms.bonus; logMoney(career, 'Signing bonus', terms.bonus); }
    const old = career.youth ? null : CLUBS[career.club];
    if (old) for (const node of allNodes(career)) if (node.tree === 'club' && career.unlocked[node.id]) { career.sp += node.cost; delete career.unlocked[node.id]; }
    const fromYouth = career.youth;
    career.youth = false;
    career.club = clubId;
    career.apps = 0;
    career.office = freshOffice(clubId);
    career.offers = [];
    const club = CLUBS[clubId];
    const midSeason = career.week > 1 && career.week <= seasonLength(career);
    // Matches already played this week (midweek) stay played at the new club.
    const was = career.league, wasRounds = was.plan?.[career.week - 1] || [];
    const doneThisWeek = wasRounds.length ? clamp((was.next || 0) - wasRounds[0], 0, wasRounds.length - 1) : 0;
    career.league = proLeague(club.league);
    if (midSeason) {
      career.week = Math.min(career.week, career.league.plan.length);
      const rounds = weekRounds(career);
      catchUp(career.league, rounds[Math.min(doneThisWeek, rounds.length - 1)], rng);
      // Another continent: its competition, with the matchdays gone already played.
      const def = continental(career), day = opts.weekStart ? 1 : career.world?.day || 1, gone = opts.weekStart || !career.world?.played;
      if (!career.euro || career.euro.season !== career.season || career.euro.id !== def.id) career.euro = newEuro(career, rng, null, career.week - (gone && day > MIDWEEK_DAY + 1 ? 0 : 1));
      else if (myEuroIndex(career) >= 0) message(career, `${career.euro.name}`, `${club.name} are in the ${career.euro.name}: you can play for them in it.`);
      // Played in the cup already? Then you are cup-tied; otherwise the new club's cup.
      const played = career.cup && career.cup.season === career.season && career.cup.apps;
      if (played) { if (!career.cup.out && !career.cup.won) { career.cup.tied = true; message(career, 'Cup-tied', `You played in the ${career.cup.name} for your old club, so you cannot play in a cup again this season.`); } }
      else career.cup = newCup(career, rng, career.week + (day > CUP_DAY + 1 && gone ? 1 : 0));
      restIfBusy(career, rng);
    } else if (career.week <= seasonLength(career)) { career.cup = newCup(career, rng); career.euro = newEuro(career, rng); }
    const owned = ownedAccessories(career);
    for (const key of Object.keys(career.acc)) if (!owned.has(key)) delete career.acc[key];
    career.equipped = career.equipped.filter(id => career.unlocked['move:' + id]).slice(0, moveSlots(career));
    if (career.world) { career.world.home = club.city; career.world.city = club.city; career.world.x = career.world.y = null; }
    message(career, `Signed for ${club.name}`, `${fromYouth ? 'Your first professional contract' : 'A new chapter'} in ${LEAGUES[club.league].name}: ${SH.money(terms.wage)} a week until ${seasonLabel(career.contract.until)}. You move to ${CITY[club.city].name}. Expected role: ${roleFor(ovr(career), clubRating(club))}.`);
  }
  function startSeason(career) {
    // A World Cup left unfinished is played out first (D49).
    if (career.wc && career.wc.season === career.season && career.wc.day < WC_DAYS.length) wcSimulate(career, true);
    career.season++;
    career.age++;
    career.week = 1;
    career.sessions = 2;
    career.seasonStats = freshSeason();
    career.offers = [];
    career.league = career.youth ? youthLeague(career.country) : proLeague(CLUBS[career.club].league);
    if (career.world) Object.assign(career.world, { day: 1, hour: 8, energy: maxEnergy(career), played: false, daily: {} });
    message(career, `Season ${career.season} begins`, `Age ${career.age}. ${career.league.name}.`);
    ageBody(career);
    // The summer heals most things; a long injury still has a little way to go.
    if (career.injury) { career.injury.days = Math.max(0, career.injury.days - 21); if (!career.injury.days) career.injury = null; }
    career.talks = null; career.deal = null;
    const deal = career.contract;
    if (!career.youth && deal && deal.until < career.season) {
      deal.wage = Math.max(deal.wage, marketWage(career, career.club)); deal.until = career.season + 1;
      message(career, 'Contract extended', `Your contract ran out, so ${CLUBS[career.club].name} gave you a new one: ${SH.money(deal.wage)} a week until ${seasonLabel(deal.until)}.`);
    } else if (!career.youth && deal && deal.until === career.season) message(career, 'Final year of your contract', 'Other clubs know you could leave: they are keener to talk. Or ask your club for a new deal.');
    career.cup = newCup(career);
    career.euro = newEuro(career);
    // The summer is over (D49): the World Cup and the awards night are cleared; a qualifying season draws its group.
    career.wc = null; career.gala = null;
    wcQual(career);
  }
  function seeded(seed) {
    let s = seed >>> 0 || 1;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  // Older saves: give them the open world (v2), then real leagues and the new trees (v3).
  function migrate(career) {
    if (career.v === 1) {
      career.v = 2;
      career.money = 600; career.form = 60; career.boots = [0, 1, 2, 3, 4];
      career.look = { skin: 2, hair: 1, hairColor: 0, boots: 0, number: 9, foot: 'Right', height: 'Average', celebration: CELEBRATIONS[0], ...career.look };
      career.world = freshWorld(HOME_CITY[career.country]);
    }
    if (career.v === 2) {
      career.v = 3;
      career.life = freshLife();
      career.look = { beard: 0, ...career.look };
      const week = career.week;
      if (career.youth) { career.league = youthLeague(career.country); career.club = career.league.teams[0].id; }
      else {
        if (!CLUBS[career.club]) return null;
        career.league = proLeague(CLUBS[career.club].league);
      }
      career.week = Math.min(week, career.league.plan.length);
      catchUp(career.league, weekRounds(career)[0], seeded(7));
      const home = homeCityFor(career);
      career.world = { ...freshWorld(home), day: career.world?.day || 1, hour: career.world?.hour || 8, energy: career.world?.energy ?? 100, played: !!career.world?.played };
      // Skill points from nodes that no longer exist come back.
      const valid = new Set(allNodes(career).map(n => n.id));
      for (const id of Object.keys(career.unlocked)) if (!valid.has(id)) { delete career.unlocked[id]; career.sp += 1; }
      career.equipped = career.equipped.filter(id => career.unlocked['move:' + id]);
    }
    return career;
  }
  // Saves from before two matches a week: rounds already played stay one a week, and
  // the rest of the season gains a midweek round (this week's too, unless it has passed).
  function twiceWeekly(career) {
    const league = career.league, rounds = league.fixtures.length, played = clamp(career.week - 1, 0, rounds);
    for (const r of league.results) r.round ??= r.week;
    league.next = played;
    const plan = Array.from({ length: played }, (_, i) => [i]);
    if (career.week > rounds) { league.plan = plan; return; }
    const w = career.world || {}, gone = !w.played && (w.day || 1) > MIDWEEK_DAY + 1;
    const all = [...league.fixtures, ...seasonFixtures(league.teams.length).slice(rounds)];
    let r = played;
    for (let week = career.week; week <= rounds; week++) {
      const both = !(week === career.week && gone);
      plan.push(both ? [r, r + 1] : [r]); r += both ? 2 : 1;
    }
    league.fixtures = all.slice(0, r); league.plan = plan;
  }
  function validate(data) {
    try {
      let career = typeof data === 'string' ? JSON.parse(data) : data;
      if (!career || typeof career !== 'object') return null;
      if (career.v === 1 || career.v === 2) career = migrate(career);
      if (!career || career.v !== 3 || !COUNTRY[career.country] || !POSITIONS[career.position] || !career.league?.teams?.length) return null;
      for (const sub of ALL_SUBS) if (!Number.isFinite(career.stats?.[sub])) return null;
      for (const key of ['level', 'xp', 'sp', 'rep', 'week', 'season', 'age', 'apps', 'money', 'form']) if (!Number.isFinite(career[key])) return null;
      const w = career.world;
      if (!w || !CITY[w.city] || !CITY[w.home] || !Number.isFinite(w.day) || !Number.isFinite(w.hour) || !Number.isFinite(w.energy)) return null;
      w.day = clamp(Math.round(w.day), 1, 7); w.hour = clamp(w.hour, 6, 30); w.energy = clamp(w.energy, 0, 200);
      w.daily ||= {}; w.quests ||= {};
      if (!career.life || typeof career.life !== 'object') career.life = freshLife();
      career.life = { ...freshLife(), ...career.life, outfit: { ...freshLife().outfit, ...(career.life.outfit || {}) } };
      if (!Array.isArray(career.boots)) career.boots = [0, 1, 2, 3, 4];
      if (!career.league.teams.some(item => item.id === career.club)) return null;
      if (!Array.isArray(career.league.plan)) twiceWeekly(career);
      // Saves from before the cup get one for the rest of this season, if enough weeks are left.
      if (career.cup && !Array.isArray(career.cup.rounds)) career.cup = null;
      if (career.cup === undefined) {
        const late = !w.played && w.day > CUP_DAY + 1;
        career.cup = career.week > seasonLength(career) ? null : newCup(career, seeded(career.season * 131 + career.week), Math.max(2, career.week + (late ? 1 : 0)));
      }
      // Saves from before the Champions League get this season's, with the matchdays gone
      // already played (yours without penalty), if its weeks still fit around the cup.
      if (career.euro && !Array.isArray(career.euro.days)) career.euro = null;
      if (career.euro === undefined) {
        const gone = !w.played && w.day > MIDWEEK_DAY + 1;
        career.euro = career.week > seasonLength(career) ? null : newEuro(career, seeded(career.season * 173 + career.week), null, career.week - (gone ? 0 : 1));
        if (career.euro && w.day <= MIDWEEK_DAY + 1) restIfBusy(career, seeded(career.season * 179 + career.week));
      }
      // Saves from before contracts keep the wage they had, until the end of next season.
      if (career.youth) career.contract = null;
      else if (!career.contract || career.contract.club !== career.club || !Number.isFinite(career.contract.wage) || !Number.isFinite(career.contract.until)) career.contract = { club: career.club, wage: clubBase(CLUBS[career.club]), until: career.season + 1 };
      if (!career.talkOff || typeof career.talkOff !== 'object') career.talkOff = {};
      if (career.talks && !(CLUBS[career.talks.club] && career.talks.offer && career.talks.max)) career.talks = null;
      if (career.deal && !(CLUBS[career.deal.club] && Number.isFinite(career.deal.wage))) career.deal = null;
      if (!POSITIONS[career.playPos] || ![career.position, ...career.learned].includes(career.playPos)) career.playPos = career.position;
      // Saves from before personalities get a persona point for every level already reached.
      career.persona = PE.normalize(career.persona, career.level);
      // Saves from before specialties (D42): the counters start from the trophies already won.
      if (!career.legends) {
        career.legends = LG.normalize(null, { trophies: career.trophies, leagueTitles: career.trophies.filter(t => Object.values(LEAGUES).some(l => t.startsWith(l.name + ' '))).length });
        career.legends.prog.euros = career.trophies.filter(t => Object.values(CONTINENTAL).some(c => t.startsWith(c.name + ' '))).length;
      }
      else career.legends = LG.normalize(career.legends);
      // A legend's move node unlocked before its move changed (D44) teaches the move it has now.
      for (const n of allNodes(career)) if (n.move && n.legend && career.unlocked[n.id]) career.unlocked['move:' + n.move] = true;
      // A celebration you no longer have (or Mix without Encore, D45) falls back to the first one.
      const cel = career.look.celebration;
      if (!(cel === MIX ? effects(career).celebMix : celebrations(career).includes(cel))) career.look.celebration = CELEBRATIONS[0];
      // Settings (D45): how your goal celebrations play: the full scene, a short card, or not at all.
      if (!career.settings || typeof career.settings !== 'object' || Array.isArray(career.settings)) career.settings = {};
      if (!CELEB_SETTINGS.includes(career.settings.celebrate)) career.settings.celebrate = 'full';
      // The manager's office (D46): old saves have none; a broken one starts afresh.
      const of = career.office;
      if (of != null && (typeof of !== 'object' || typeof of.trust !== 'number' || !Array.isArray(of.log) || !Array.isArray(of.signings) || typeof of.asked !== 'object' || !of.asked)) career.office = null;
      else if (of) { of.trust = clamp(Math.round(of.trust), 0, 100); if (of.plan && !GAME_PLANS[of.plan.id]) of.plan = null; if (of.promise && !['start', 'chance'].includes(of.promise.kind)) of.promise = null; }
      // Saves from before injuries, cards and awards (D41).
      if (career.injury && !(INJURY[career.injury.id] && Number.isFinite(career.injury.days) && career.injury.days > 0)) career.injury = null;
      career.injury ??= null;
      career.ban = Number.isFinite(career.ban) ? clamp(Math.round(career.ban), 0, 5) : 0;
      if (!Array.isArray(career.awards)) career.awards = [];
      // D49: the World Player of the Year became the Ballon d'Or; the World Cup, its qualifiers and the awards night.
      const renamed = n => typeof n === 'string' ? n.replace(/^World Player of the Year/, "Ballon d'Or") : n;
      career.awards.forEach(a => { if (a && a.name) a.name = renamed(a.name); });
      (career.history || []).forEach(h => { if (Array.isArray(h?.awards)) h.awards = h.awards.map(renamed); });
      const q = career.wcq;
      if (q != null && (typeof q !== 'object' || !Number.isFinite(q.year) || !NATION[q.nation] || (!q.host && (!Array.isArray(q.group) || q.group.length !== 4 || !q.group.every(id => NATION[id]) || !Array.isArray(q.res) || q.res.length !== 3)))) career.wcq = null;
      const wc = career.wc;
      if (wc != null && (typeof wc !== 'object' || !Number.isFinite(wc.year) || !Number.isFinite(wc.day) || !Array.isArray(wc.teams) || wc.teams.length !== WC_TEAMS || !wc.teams.every(id => NATION[id]) || !Array.isArray(wc.groups) || wc.groups.length !== 12 || !Array.isArray(wc.gres) || !Array.isArray(wc.ko) || wc.ko.length !== WC_KO.length || typeof wc.stats !== 'object' || !wc.stats)) career.wc = null;
      const gala = career.gala;
      if (gala != null && (typeof gala !== 'object' || !Array.isArray(gala.list) || !Number.isFinite(gala.season))) career.gala = null;
      const ss = career.seasonStats;
      if (ss) { ss.lgApps ??= ss.apps; ss.lgGoals ??= ss.goals; ss.yellows ??= 0; ss.reds ??= 0; if (!Array.isArray(ss.log)) ss.log = []; }
      if (!Array.isArray(career.league.scorers)) career.league.scorers = rivalScorers(career.league, { team: career.club, goals: ss?.lgGoals || 0 });
      realScorers(career.league);
      return career;
    } catch { return null; }
  }

  return {
    clamp, DISCLAIMER, MAINS, MAIN_LABEL, SUBS, LABEL, ALL_SUBS, MOVES, MOVE_COST, MOVE_LEVEL, ACCESSORIES, POSITIONS, POSITION_ORDER,
    COUNTRIES, COUNTRY, EXTRA_FLAGS, LEAGUES, CLUBS, STYLES, MENTORS, MENTOR, LESSON_LEVEL, LESSON_NAME, QUESTIONS, TEAMMATES, ARROW,
    CITIES, CITY, HOME_CITY, DAYS, MONTHS, MIDWEEK_DAY, CUP_DAY, MATCH_DAY, INTL_DAY, KICKOFF, HEIGHTS, CELEBRATIONS, ACADEMIES,
    distanceKm, flight, weeklyIncome, missMatch, homeCityFor, freshWorld, freshLife, clubsIn, seasonLength, seasonLabel, intlWeeks, dateText, logMoney,
    mainStat, overall, ovr, norm, newCareer, message, xpNeeded, addXP, SIDE_GAMES, sideGame, repTitle, clubRating, maxEnergy,
    trees, allNodes, lockReason, unlock, effects, moveSlots, movePool, knownMoves, toggleEquip,
    ownedAccessories, playablePositions, mentorUnlockLevel, lessonState, lessonGain, applyLesson,
    roundRobin, seasonFixtures, youthLeague, proLeague, simScore, standings, team, fixture, fixtureAt, weekRounds, matchSlot, clubResult, CUPS, newCup, cupTie, missCup, cupStatus, shootout, CONTINENTAL, newEuro, euroFixture, euroWeek, missEuro, euroCatchUp, euroStatus, restIfBusy, euroDayCode, euroDayLabel, phaseTable, ord, intlFixture, squadRole, teamStrength, planMatch, rateMatch,
    finishMatch, advanceWeek, seasonSummary, endSeason, transferOffers, roleFor, joinClub, startSeason, seeded, validate,
    marketWage, offerTerms, transferWindow, windowWeek, TALK_LEVELS, clubInterest, interestedClubs, openTalks, counterOffer, agree, cancelDeal,
    PE, investTrait, upgradePlaystyle, instinct, resolveUrge, resetPersona, LG, setLegend, legendNews, celebrations, celebrationFor, MIX, CELEB_SETTINGS,
    INJURIES, INJURY, injure, healDay, physio, physioCost, unavailable, sitOut, discipline, YELLOW_LIMIT, ageBody, topScorers, leagueScorers, clubScorers, PEOPLE: PP, yearOf, ageIn, NATIONS, NATION, nationSide, ballonList, WC_DAYS, WC_KO, GROUP_MD, GROUP_LETTERS, summerOf, isWcSummer, wcCycle, wcHosts, hostNames, wcQual, wcqTable, wcqStatus, wcFixture, wcPlayDay, wcSimulate, wcTable, wcStatus, wcDate, newWorldCup, ballon, ballonSpeech, SPEECHES, summer, playerOfMonth, seasonAwards,
    GAME_PLANS, office, trust, trustWord, officeBoost, officeAfterMatch, officeWindow, officeSeason, round50
  };
})();
if (typeof module !== 'undefined') module.exports = StrikerLogic;
