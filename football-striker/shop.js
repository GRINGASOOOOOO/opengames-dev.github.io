/* Football Striker shops: catalogues, prices and the pure rules for buying, wearing,
   eating, renting and banking. Brands are invented; places and food are real. */
const StrikerShop = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ITEMS = [];
  const add = (shop, cat, list) => list.forEach(item => ITEMS.push({ shop, cat, ...item }));

  // ---------- Pro Sport ----------
  const BOOT_NAMES = ['Shadow Classic', 'Arctic Pro', 'Blaze Speed', 'Ocean Control', 'Volt Strike', 'Pulse Flair', 'Steel Power', 'Royal Elite', 'Jade Touch', 'Sun King'];
  const BOOT_FX = [{}, { controlTight: .02 }, { tapPower: .03 }, { controlTight: .03 }, { powerSlow: .03 }, { comboWindow: .03 }, { strengthBoost: .03 }, { keeperSlow: .03 }, { passWindow: .03 }, { aimSteady: .03 }];
  const BOOT_PRICE = [0, 0, 0, 0, 0, 160, 190, 240, 280, 320];
  add('sport', 'boots', BOOT_NAMES.map((name, i) => ({ id: 'boots-' + i, kind: 'boots', boots: i, name, price: BOOT_PRICE[i], style: 2 + Math.floor(BOOT_PRICE[i] / 80), fx: BOOT_FX[i], desc: i < 5 ? 'Starter pair from the academy kit room.' : 'Firm-ground boots. Wear them for every drill and match.' })));
  add('sport', 'training', [
    { id: 'gps-vest', name: 'GPS Tracking Vest', price: 450, fx: { xpBoost: .03 }, desc: 'Logs every sprint so coaches can fine-tune your sessions.' },
    { id: 'bands', name: 'Resistance Bands', price: 60, fx: { energySave: .03 }, desc: 'Warm up properly and training costs less energy.' },
    { id: 'agility-ladder', name: 'Agility Ladder', price: 90, fx: { walkSpeed: .03 }, desc: 'Fast feet on and off the pitch.' },
    { id: 'smart-ball', name: 'Smart Ball', price: 220, fx: { comboWindow: .03 }, desc: 'A sensor ball that scores your touches.' },
    { id: 'rebounder', name: 'Rebound Net', price: 180, fx: { controlTight: .03 }, desc: 'First-touch practice at home.' },
    { id: 'massage-gun', name: 'Massage Gun', price: 260, fx: { maxEnergy: 5 }, desc: 'Recover faster between days.' },
    { id: 'shin-pro', name: 'Carbon Shin Pads', price: 120, fx: { strengthBoost: .02 }, desc: 'Light and tough. Go into tackles with confidence.' },
    { id: 'keeper-gloves', name: 'Training Gloves', price: 70, style: 1, desc: 'For the cold mornings.', acc: 'gloves' }
  ].map(item => ({ kind: 'gear', ...item })));
  add('sport', 'recovery', [
    { id: 'protein', name: 'Protein Shake', price: 6, use: { energy: 12 }, desc: 'Quick recovery after training.' },
    { id: 'isotonic', name: 'Isotonic Drink', price: 3, use: { energy: 6 }, desc: 'Electrolytes for a quick top-up.' },
    { id: 'energy-gel', name: 'Energy Gel', price: 4, use: { energy: 8, form: -1 }, desc: 'Fast sugar. Not something to live on.' },
    { id: 'recovery-kit', name: 'Recovery Kit', price: 45, use: { energy: 25, form: 2 }, desc: 'Foam roller, compression socks, ice packs.' }
  ].map(item => ({ kind: 'use', minutes: 10, ...item })));

  // ---------- Atelier (fashion) ----------
  const COL = { white: '#f4f2e8', black: '#252921', navy: '#26365e', grey: '#8a8f96', red: '#b8483a', green: '#3c7a4a', sand: '#d9c3a0', pink: '#e8a0b8', sky: '#8fc1e3', orange: '#e07b39', gold: '#d9a441', purple: '#6b4a9a', olive: '#6b7a3a', brown: '#7a5236', cream: '#efe4cf', denim: '#4a6a9a' };
  const wear = (slot, style, list) => list.map(([id, name, price, s, colour, desc]) => ({ id, kind: 'wear', slot, look: style, name, price, style: s, color: COL[colour] || colour, desc }));
  add('fashion', 'tops', [
    ...wear('top', 'tee', [['tee-white', 'Basic Tee · White', 15, 1, 'white', 'Plain cotton tee.'], ['tee-black', 'Basic Tee · Black', 15, 1, 'black', 'Goes with everything.'], ['tee-red', 'Basic Tee · Red', 15, 1, 'red', 'Bold and simple.']]),
    ...wear('top', 'polo', [['polo-navy', 'Piqué Polo · Navy', 45, 2, 'navy', 'Smart-casual.'], ['polo-green', 'Piqué Polo · Green', 45, 2, 'green', 'Clubhouse classic.']]),
    ...wear('top', 'hoodie', [['hoodie-grey', 'Fleece Hoodie · Grey', 60, 2, 'grey', 'Warm and comfy.'], ['hoodie-black', 'Fleece Hoodie · Black', 60, 2, 'black', 'The training-ground look.'], ['hoodie-pink', 'Fleece Hoodie · Pink', 65, 3, 'pink', 'Pastel season.']]),
    ...wear('top', 'shirt', [['shirt-sky', 'Oxford Shirt · Sky', 80, 3, 'sky', 'Crisp button-down.'], ['shirt-white', 'Linen Shirt · White', 95, 3, 'white', 'Summer evenings.']]),
    ...wear('top', 'track', [['track-navy', 'Track Jacket · Navy', 90, 3, 'navy', 'Retro zip-up.'], ['track-orange', 'Track Jacket · Orange', 90, 3, 'orange', 'Seventies terrace style.']]),
    ...wear('top', 'jacket', [['bomber-olive', 'Bomber Jacket · Olive', 220, 5, 'olive', 'Satin finish.'], ['denim-jacket', 'Denim Jacket', 160, 4, 'denim', 'Never goes out of style.'], ['puffer-black', 'Puffer Coat · Black', 340, 6, 'black', 'Big, warm and very photographed.'], ['leather-brown', 'Leather Jacket · Brown', 680, 8, 'brown', 'Soft Italian leather.']]),
    ...wear('top', 'suit', [['suit-navy', 'Tailored Suit · Navy', 1400, 12, 'navy', 'Made to measure for awards nights.'], ['suit-cream', 'Linen Suit · Cream', 1250, 11, 'cream', 'Summer wedding ready.'], ['tux-black', 'Tuxedo', 2600, 16, 'black', 'For the Ballon d\'Or gala.']])
  ]);
  add('fashion', 'bottoms', [
    ...wear('bottom', 'jeans', [['jeans-blue', 'Slim Jeans · Blue', 50, 1, 'denim', 'Everyday denim.'], ['jeans-black', 'Slim Jeans · Black', 55, 2, 'black', 'Dark wash.']]),
    ...wear('bottom', 'joggers', [['joggers-grey', 'Joggers · Grey', 40, 1, 'grey', 'Rest-day essential.'], ['joggers-black', 'Tech Joggers · Black', 75, 2, 'black', 'Tapered fit.']]),
    ...wear('bottom', 'shorts', [['shorts-sand', 'Chino Shorts · Sand', 35, 1, 'sand', 'Beach-town staple.'], ['shorts-navy', 'Swim Shorts · Navy', 30, 1, 'navy', 'For the coast.']]),
    ...wear('bottom', 'chinos', [['chinos-sand', 'Chinos · Sand', 70, 2, 'sand', 'Clean and easy.'], ['chinos-olive', 'Cargo Trousers · Olive', 85, 3, 'olive', 'Utility style.']]),
    ...wear('bottom', 'trousers', [['trousers-navy', 'Wool Trousers · Navy', 180, 4, 'navy', 'Pairs with the suit.'], ['trousers-black', 'Tailored Trousers · Black', 220, 5, 'black', 'Sharp crease.'], ['trousers-cream', 'Linen Trousers · Cream', 160, 4, 'cream', 'Light and breezy.']])
  ]);
  add('fashion', 'shoes', wear('shoes', 'shoe', [
    ['sneaker-white', 'Court Sneakers · White', 70, 2, 'white', 'Clean white trainers.'], ['sneaker-black', 'Runners · Black', 90, 2, 'black', 'Comfortable all day.'],
    ['sneaker-retro', 'Retro Runners · Orange', 120, 3, 'orange', 'Seventies running shoe.'], ['slides', 'Pool Slides', 25, 1, 'black', 'The dressing-room essential.'],
    ['boots-chelsea', 'Chelsea Boots · Brown', 260, 5, 'brown', 'Suede, made to last.'], ['loafers', 'Leather Loafers · Black', 380, 6, 'black', 'Polished for the gala.'],
    ['hype-sneaker', 'Limited Sneakers · Gold', 900, 9, 'gold', 'Only 500 pairs exist.']
  ]));
  add('fashion', 'hats', wear('hat', 'cap', [['cap-black', 'Baseball Cap · Black', 25, 1, 'black', 'Low-key.'], ['cap-white', 'Baseball Cap · White', 25, 1, 'white', 'Summer cap.']])
    .concat(wear('hat', 'beanie', [['beanie-red', 'Beanie · Red', 20, 1, 'red', 'Cosy match-day beanie.'], ['beanie-navy', 'Beanie · Navy', 20, 1, 'navy', 'Classic knit.']]))
    .concat(wear('hat', 'bucket', [['bucket-sand', 'Bucket Hat · Sand', 35, 2, 'sand', 'Festival favourite.'], ['bucket-black', 'Bucket Hat · Black', 35, 2, 'black', 'Terrace style.']]))
    .concat(wear('hat', 'fedora', [['fedora', 'Felt Fedora', 140, 4, 'brown', 'A bold choice.']])));
  add('fashion', 'extras', wear('glasses', 'shades', [['shades-black', 'Sunglasses · Black', 120, 3, 'black', 'Hide the tired eyes.'], ['shades-gold', 'Aviators · Gold', 260, 5, 'gold', 'Pilot style.']])
    .concat(wear('glasses', 'specs', [['specs-round', 'Round Glasses', 180, 3, 'brown', 'Clear lenses, clever look.']])));

  // ---------- Jeweller ----------
  add('jeweller', 'watches', wear('watch', 'watch', [
    ['watch-sport', 'Sports Watch', 250, 2, 'black', 'Rubber strap, stopwatch.'], ['watch-steel', 'Steel Diver', 4800, 8, '#b9bcc2', '300 m water resistant.'],
    ['watch-gold', 'Gold Chronograph', 18500, 14, 'gold', 'Swiss movement, solid gold.'], ['watch-ice', 'Iced-Out Watch', 62000, 22, '#e6f2f2', 'Diamonds everywhere.']
  ]));
  add('jeweller', 'chains', wear('chain', 'chain', [
    ['chain-silver', 'Silver Chain', 180, 3, '#b9bcc2', 'Sterling silver.'], ['chain-gold', 'Gold Chain', 2200, 7, 'gold', '18-carat gold.'],
    ['chain-cuban', 'Cuban Link', 9500, 12, 'gold', 'Heavy and loud.'], ['pendant-ball', 'Football Pendant', 3400, 9, 'gold', 'A gold ball on a fine chain.']
  ]));
  add('jeweller', 'rings', [
    { id: 'studs', kind: 'gear', name: 'Diamond Studs', price: 1800, style: 6, desc: 'Small, sparkly earrings.' },
    { id: 'ring-signet', kind: 'gear', name: 'Signet Ring', price: 900, style: 4, desc: 'Engraved with your initials.' },
    { id: 'bracelet', kind: 'gear', name: 'Tennis Bracelet', price: 5600, style: 9, desc: 'A line of diamonds.' }
  ]);

  // ---------- TechZone ----------
  const PHONES = {
    basic: { name: 'Basic Phone', price: 0, apps: 13, fx: {}, frame: '#3f454f', screen: 'small' },
    smart: { name: 'Smartphone', price: 350, apps: 18, fx: { followerBoost: .05 }, frame: '#252921', screen: 'medium' },
    pro: { name: 'Pro Phone', price: 1100, apps: 22, fx: { followerBoost: .1 }, frame: '#5a6670', screen: 'large' },
    ultra: { name: 'Ultra Phone', price: 1900, apps: 24, fx: { followerBoost: .15, xpBoost: .02 }, frame: '#7a6a4a', screen: 'large' }
  };
  const PHONE_ORDER = ['basic', 'smart', 'pro', 'ultra'];
  add('tech', 'phones', PHONE_ORDER.slice(1).map(id => ({ id: 'phone-' + id, kind: 'phone', phone: id, name: PHONES[id].name, price: PHONES[id].price, fx: PHONES[id].fx, style: PHONE_ORDER.indexOf(id) * 2, desc: id === 'smart' ? 'Adds Pitchgram, News, Camera, Gallery and Flights.' : id === 'pro' ? 'Adds Fitness and Weather. Bigger, brighter screen.' : 'Adds the Scout app. Gold-trim frame.' })));
  add('tech', 'audio', [
    { id: 'earbuds', name: 'Wireless Earbuds', price: 150, style: 1, fx: { energySave: .02 }, desc: 'Focus music for training.' },
    { id: 'headphones', name: 'Studio Headphones', price: 400, style: 4, fx: { formGuard: .03 }, desc: 'Block out the noise before kick-off.' },
    { id: 'speaker', name: 'Dressing-Room Speaker', price: 280, style: 2, fx: { teamBoost: .2 }, desc: 'You pick the pre-match playlist.' }
  ].map(item => ({ kind: 'gear', ...item })));
  add('tech', 'gadgets', [
    { id: 'smartwatch', name: 'Smartwatch', price: 330, style: 2, fx: { energySave: .02 }, desc: 'Tracks sleep and heart rate.' },
    { id: 'tablet', name: 'Tablet', price: 600, fx: { xpBoost: .02 }, desc: 'Watch your match clips back.' },
    { id: 'console', name: 'Games Console', price: 500, fx: { formGuard: .03 }, desc: 'Switch off after a bad game.' },
    { id: 'drone', name: 'Camera Drone', price: 900, fx: { followerBoost: .05 }, desc: 'Aerial shots for your feed.' },
    { id: 'vr', name: 'VR Headset', price: 750, fx: { iqReveal: .05 }, desc: 'Replay matches from the pitch.' },
    { id: 'cryo', name: 'Home Cryo Chamber', price: 14000, fx: { maxEnergy: 10 }, desc: 'Three minutes at −110 °C.' }
  ].map(item => ({ kind: 'gear', ...item })));

  // ---------- AutoCity Motors ----------
  const CARS = [
    ['car-hatch', 'City Hatchback', 18000, '#4a8bc2', 'hatch', 1.0, 'Easy to park, cheap to run.'],
    ['car-saloon', 'Executive Saloon', 46000, '#3f454f', 'saloon', 1.1, 'Leather seats, quiet ride.'],
    ['car-suv', 'Family SUV', 68000, '#f4f2e8', 'suv', 1.05, 'Big, safe and high up.'],
    ['car-coupe', 'Sports Coupé', 115000, '#b8483a', 'coupe', 1.3, 'Rear-wheel drive. Behave.'],
    ['car-electric', 'Electric GT', 140000, '#2fb38a', 'saloon', 1.35, 'Silent, instant torque.'],
    ['car-super', 'Supercar', 290000, '#f2c94c', 'super', 1.55, 'V12, scissor doors.'],
    ['car-classic', 'Classic Roadster', 85000, '#26365e', 'coupe', 1.15, 'Restored 1960s convertible.']
  ];
  add('cars', 'cars', CARS.map(([id, name, price, color, body, speed, desc], i) => ({ id, kind: 'car', name, price, color, body, speed, style: 3 + Math.round(price / 25000), desc })));

  // ---------- Prime Estates ----------
  const HOMES = [
    { tier: 0, name: 'Club Flat', rent: 0, buy: 0, energy: 0, style: 0, desc: 'One bedroom, provided by the club.' },
    { tier: 1, name: 'City Apartment', rent: 350, buy: 240000, energy: 5, style: 2, desc: 'Two bedrooms, close to the training ground.' },
    { tier: 2, name: 'Townhouse', rent: 900, buy: 620000, energy: 10, style: 5, desc: 'Garden, home gym, quiet street.' },
    { tier: 3, name: 'Penthouse', rent: 2400, buy: 1650000, energy: 15, style: 10, desc: 'Top floor, city views, private lift.' },
    { tier: 4, name: 'Villa', rent: 4200, buy: 3200000, energy: 20, style: 15, desc: 'Pool, cinema room, recovery suite.' }
  ];
  add('estate', 'rent', HOMES.slice(1).map(h => ({ id: 'rent-' + h.tier, kind: 'home', tier: h.tier, mode: 'rent', name: h.name, price: h.rent * 2, weekly: h.rent, style: h.style, desc: `${h.desc} Rent ${h.rent}/week (two weeks deposit). +${h.energy} max energy.` })));
  add('estate', 'buy', HOMES.slice(1).map(h => ({ id: 'buy-' + h.tier, kind: 'home', tier: h.tier, mode: 'buy', name: h.name, price: h.buy, style: h.style + 2, desc: `${h.desc} Yours to keep. No rent. +${h.energy} max energy.` })));

  // ---------- Food ----------
  const FOOD = {
    ENG: [['Full Breakfast', 14, 30, -1], ['Fish and Chips', 13, 28, -2], ['Sunday Roast', 22, 35, 1], ['Shepherd\'s Pie', 15, 30, 1]],
    ESP: [['Paella', 18, 32, 2], ['Tortilla Española', 9, 22, 1], ['Tapas Selection', 20, 30, 1], ['Gazpacho', 8, 15, 2]],
    ITA: [['Pasta al Pomodoro', 12, 30, 2], ['Margherita Pizza', 11, 28, 0], ['Risotto', 16, 30, 1], ['Tiramisù', 7, 12, -2]],
    GER: [['Bratwurst', 8, 22, -1], ['Schnitzel', 17, 32, 0], ['Pretzel', 4, 12, 0], ['Käsespätzle', 13, 30, -1]],
    FRA: [['Croque Monsieur', 10, 22, -1], ['Ratatouille', 15, 26, 3], ['Steak Frites', 26, 35, 0], ['Crêpes', 8, 14, -2]],
    POR: [['Bacalhau à Brás', 15, 30, 2], ['Francesinha', 14, 34, -2], ['Grilled Sardines', 13, 26, 3], ['Pastel de Nata', 2, 8, -1]],
    NED: [['Stamppot', 13, 30, 1], ['Bitterballen', 8, 16, -2], ['Herring Sandwich', 6, 16, 2], ['Stroopwafel', 3, 8, -1]],
    BEL: [['Moules-Frites', 22, 32, 1], ['Carbonnade', 18, 32, 0], ['Waffle', 5, 10, -2], ['Stoemp', 12, 28, 1]],
    CRO: [['Ćevapi', 11, 28, 0], ['Black Risotto', 17, 30, 2], ['Štrukli', 9, 22, -1], ['Peka', 24, 36, 1]],
    BRA: [['Feijoada', 16, 36, 0], ['Açaí Bowl', 9, 18, 3], ['Pão de Queijo', 5, 12, 0], ['Picanha', 28, 38, 1]],
    ARG: [['Asado', 30, 38, 0], ['Empanadas', 9, 20, 0], ['Milanesa', 14, 30, 0], ['Choripán', 7, 20, -1]],
    USA: [['Burger and Fries', 14, 32, -3], ['Poke Bowl', 16, 26, 3], ['BBQ Ribs', 24, 36, -2], ['Pancakes', 10, 24, -2]],
    MEX: [['Tacos al Pastor', 9, 26, 0], ['Enchiladas', 12, 28, 0], ['Pozole', 11, 28, 2], ['Chilaquiles', 9, 24, 0]],
    NGA: [['Jollof Rice', 9, 32, 1], ['Suya', 8, 22, 1], ['Egusi Soup', 10, 28, 2], ['Puff-Puff', 3, 10, -2]],
    SEN: [['Thieboudienne', 10, 32, 2], ['Yassa Chicken', 10, 28, 2], ['Mafé', 9, 30, 1], ['Fataya', 3, 12, -1]],
    MAR: [['Chicken Tagine', 12, 30, 2], ['Couscous', 10, 30, 2], ['Harira', 5, 20, 2], ['Pastilla', 14, 26, 0]],
    JPN: [['Sushi Set', 22, 26, 3], ['Ramen', 12, 30, 0], ['Onigiri', 3, 12, 1], ['Katsu Curry', 13, 32, -1]],
    KOR: [['Bibimbap', 11, 28, 3], ['Bulgogi', 16, 30, 1], ['Kimchi Stew', 10, 26, 2], ['Korean Fried Chicken', 15, 30, -2]]
  };
  const CAFE = [
    { id: 'espresso', name: 'Espresso', price: 2, use: { energy: 6 }, minutes: 10, desc: 'A quick shot.' },
    { id: 'flat-white', name: 'Flat White', price: 4, use: { energy: 8 }, minutes: 15, desc: 'Silky milk, double shot.' },
    { id: 'smoothie', name: 'Green Smoothie', price: 6, use: { energy: 10, form: 1 }, minutes: 15, desc: 'Spinach, banana, ginger.' },
    { id: 'oats', name: 'Overnight Oats', price: 6, use: { energy: 16, form: 1 }, minutes: 20, desc: 'Slow-release energy.' },
    { id: 'croissant', name: 'Croissant', price: 3, use: { energy: 10, form: -1 }, minutes: 15, desc: 'Buttery and flaky.' },
    { id: 'avocado-toast', name: 'Avocado Toast', price: 9, use: { energy: 18, form: 1 }, minutes: 25, desc: 'Sourdough, chilli, lime.' }
  ];
  add('cafe', 'menu', CAFE.map(item => ({ kind: 'use', ...item })));
  add('market', 'snacks', [
    { id: 'banana', name: 'Bananas', price: 2, use: { energy: 6, form: 1 }, desc: 'Potassium for the legs.' },
    { id: 'nuts', name: 'Mixed Nuts', price: 4, use: { energy: 8 }, desc: 'Healthy fats.' },
    { id: 'crisps', name: 'Crisps', price: 2, use: { energy: 5, form: -2 }, desc: 'Not in the nutrition plan.' },
    { id: 'chocolate', name: 'Chocolate Bar', price: 2, use: { energy: 6, form: -2 }, desc: 'Sweet, quick, regretful.' }
  ].map(item => ({ kind: 'use', minutes: 5, ...item })));
  add('market', 'drinks', [
    { id: 'water', name: 'Spring Water', price: 1, use: { energy: 3 }, desc: 'Stay hydrated.' },
    { id: 'juice', name: 'Orange Juice', price: 3, use: { energy: 5, form: 1 }, desc: 'Fresh squeezed.' },
    { id: 'cola', name: 'Cola', price: 2, use: { energy: 5, form: -2 }, desc: 'Sugar rush.' },
    { id: 'coconut', name: 'Coconut Water', price: 3, use: { energy: 6, form: 1 }, desc: 'Natural electrolytes.' }
  ].map(item => ({ kind: 'use', minutes: 5, ...item })));
  add('market', 'meals', [
    { id: 'meal-prep', name: 'Meal-Prep Box', price: 12, use: { energy: 22, form: 2 }, desc: 'Chicken, rice and greens.' },
    { id: 'salad', name: 'Grain Salad', price: 7, use: { energy: 14, form: 2 }, desc: 'Quinoa, feta, vegetables.' },
    { id: 'frozen-pizza', name: 'Frozen Pizza', price: 5, use: { energy: 20, form: -3 }, desc: 'The manager would not approve.' }
  ].map(item => ({ kind: 'use', minutes: 20, ...item })));

  // ---------- Physio, barber ----------
  add('physio', 'treatment', [
    { id: 'massage', name: 'Sports Massage', price: 70, use: { energy: 30 }, minutes: 60, desc: 'Deep tissue work on tired legs.' },
    { id: 'ice-bath', name: 'Ice Bath', price: 30, use: { energy: 20, form: 1 }, minutes: 30, desc: 'Ten minutes at 10 °C.' },
    { id: 'physio-session', name: 'Physio Session', price: 120, use: { energy: 35, form: 3 }, minutes: 90, desc: 'Mobility, strength and treatment.' },
    { id: 'psych', name: 'Sports Psychologist', price: 150, use: { form: 8 }, minutes: 60, desc: 'Talk through pressure and confidence.' },
    { id: 'hyperbaric', name: 'Hyperbaric Chamber', price: 260, use: { energy: 50, form: 2 }, minutes: 90, desc: 'Pure oxygen. Elite recovery.' }
  ].map(item => ({ kind: 'use', ...item })));

  const BARBER = {
    hair: [['Buzz Cut', 0, 12], ['Short Crop', 1, 18], ['Curls', 2, 22], ['Long Hair', 3, 25], ['Mohawk', 4, 30], ['Bald', 5, 10], ['Man Bun', 6, 28], ['Fade', 7, 22], ['Twists', 8, 35], ['Quiff', 9, 26]],
    colour: [['Black', 0, 0], ['Dark Brown', 1, 40], ['Brown', 2, 40], ['Blonde', 3, 60], ['Ginger', 4, 60], ['Platinum', 5, 80], ['Blue', 6, 90], ['Pink', 7, 90]],
    beard: [['Clean Shaven', 0, 8], ['Stubble', 1, 10], ['Full Beard', 2, 15], ['Goatee', 3, 12], ['Moustache', 4, 12]]
  };
  const BARBER_ITEMS = [];
  for (const [cat, list] of Object.entries(BARBER)) for (const [name, value, price] of list) BARBER_ITEMS.push({ id: `barber-${cat}-${value}`, shop: 'barber', cat, kind: 'look', field: cat === 'hair' ? 'hair' : cat === 'colour' ? 'hairColor' : 'beard', value, name, price, minutes: 30, desc: cat === 'colour' ? 'Hair colour.' : cat === 'beard' ? 'Beard trim.' : 'Haircut.' });
  ITEMS.push(...BARBER_ITEMS);

  // ---------- Agencies ----------
  const AGENTS = {
    rookie: { name: 'Northstar Sports', cut: .05, reach: 4, rep: 0, fx: { wageBoost: .05 }, fee: 0, desc: 'Young agency. Small fee, local contacts.' },
    global: { name: 'Global Talent Group', cut: .08, reach: 8, rep: 150, fx: { wageBoost: .1, sponsorBoost: .1 }, fee: 2500, desc: 'Contacts in every big league.' },
    super: { name: 'Apex Football Management', cut: .12, reach: 14, rep: 400, fx: { wageBoost: .15, sponsorBoost: .2 }, fee: 15000, desc: 'The super-agency. The biggest clubs answer the phone.' }
  };

  const SHOPS = {
    sport: { name: 'Pro Sport', sign: 'PRO SPORT', cats: [['boots', 'Boots'], ['training', 'Training'], ['recovery', 'Recovery']], wall: '#2f5f8a', floor: '#d9d2c0', keeper: 'Shop assistant' },
    fashion: { name: 'Atelier', sign: 'ATELIER', cats: [['tops', 'Tops'], ['bottoms', 'Bottoms'], ['shoes', 'Shoes'], ['hats', 'Hats'], ['extras', 'Eyewear']], wall: '#e8dcc6', floor: '#b8a58a', keeper: 'Stylist' },
    jeweller: { name: 'Lumière Jewellers', sign: 'LUMIÈRE', cats: [['watches', 'Watches'], ['chains', 'Chains'], ['rings', 'Jewellery']], wall: '#252921', floor: '#3f3a34', keeper: 'Jeweller' },
    tech: { name: 'TechZone', sign: 'TECHZONE', cats: [['phones', 'Phones'], ['audio', 'Audio'], ['gadgets', 'Gadgets']], wall: '#e6e9ec', floor: '#b9c4cc', keeper: 'Tech advisor' },
    cars: { name: 'AutoCity Motors', sign: 'AUTOCITY', cats: [['cars', 'Showroom']], wall: '#cfd6dc', floor: '#8a8f96', keeper: 'Sales manager' },
    estate: { name: 'Prime Estates', sign: 'PRIME ESTATES', cats: [['rent', 'To rent'], ['buy', 'For sale']], wall: '#efe4cf', floor: '#9c6b55', keeper: 'Estate agent' },
    market: { name: 'FreshMart', sign: 'FRESHMART', cats: [['snacks', 'Snacks'], ['drinks', 'Drinks'], ['meals', 'Meals']], wall: '#f3efe4', floor: '#c9c4b4', keeper: 'Cashier' },
    restaurant: { name: 'Restaurant', sign: 'RESTAURANT', cats: [['mains', 'Menu']], wall: '#8a2f3c', floor: '#7a5236', keeper: 'Waiter' },
    cafe: { name: 'Café', sign: 'CAFÉ', cats: [['menu', 'Menu']], wall: '#7a5236', floor: '#c9a88a', keeper: 'Barista' },
    physio: { name: 'Physio Clinic', sign: 'PHYSIO', cats: [['treatment', 'Treatments']], wall: '#e6f2f2', floor: '#b9d4d4', keeper: 'Physio' },
    barber: { name: 'Barber', sign: 'BARBER', cats: [['hair', 'Cuts'], ['colour', 'Colour'], ['beard', 'Beard']], wall: '#d9c3a0', floor: '#252921', keeper: 'Barber' }
  };
  // ---------- Specialty rewards (D43) ----------
  // Unlocked in a legend's tree (legends.js), never sold: no shop lists the 'legend' shop.
  // A jersey is a street-wear football shirt: a colour, a trim and a pattern (plain, sash or stripes).
  const jersey = (legend, id, name, color, trim, pattern, s, desc) => ({ id, kind: 'wear', slot: 'top', look: 'jersey', name, price: 0, style: s, color, trim, pattern, desc, legend });
  const lgWear = (legend, slot, look, list) => wear(slot, look, list).map(item => ({ ...item, price: 0, legend }));
  add('legend', 'streetwear', [
    jersey('magician', 'lg-mag-home', 'Samba Jersey · Gold', '#f2c94c', '#2f8f5b', 'plain', 4, 'A retro number ten shirt in canary gold.'),
    jersey('magician', 'lg-mag-away', 'Samba Jersey · Blue', '#2f5fb3', '#f2c94c', 'plain', 4, 'The away shirt, blue with gold trim.'),
    ...lgWear('magician', 'top', 'track', [['lg-mag-track', 'Carnival Track Top', 0, 4, 'green', 'Green and loud, for the beach and the bus.']]),
    ...lgWear('magician', 'hat', 'bucket', [['lg-mag-hat', 'Smile Bucket Hat', 0, 3, 'gold', 'Sunshine on your head.']]),
    jersey('king', 'lg-king-home', 'Far Corner Jersey · Red', '#cf3f36', '#f4f2e8', 'plain', 4, 'Red with white trim, collar up.'),
    jersey('king', 'lg-king-away', 'Far Corner Jersey · Navy', '#26365e', '#cf3f36', 'sash', 4, 'Navy with a red sash.'),
    ...lgWear('king', 'top', 'hoodie', [['lg-king-hoodie', 'Number 14 Hoodie', 0, 4, 'black', 'A big 14 on the back.']]),
    ...lgWear('king', 'hat', 'beanie', [['lg-king-beanie', 'Statue Beanie', 0, 3, 'red', 'Cold nights in north London style.']]),
    jersey('machine', 'lg-cr7-home', 'Seven Jersey · White', '#f4f2e8', '#d9a441', 'plain', 4, 'All white, gold trim, number seven.'),
    jersey('machine', 'lg-cr7-away', 'Seven Jersey · Black', '#252921', '#d9a441', 'stripes', 5, 'Black with gold pinstripes.'),
    ...lgWear('machine', 'top', 'jacket', [['lg-cr7-jacket', 'Machine Bomber', 0, 5, 'green', 'Satin green, for the airport photos.']]),
    ...lgWear('machine', 'glasses', 'shades', [['lg-cr7-shades', 'Champion Aviators', 0, 5, 'gold', 'Gold frames for the trophy parade.']]),
    jersey('warrior', 'lg-ram-home', 'Warrior Jersey · White', '#f4f2e8', '#3a5ba0', 'plain', 4, 'White with a navy collar.'),
    jersey('warrior', 'lg-ram-away', 'Warrior Jersey · Red', '#b8283a', '#f2c94c', 'sash', 4, 'Red with a golden sash.'),
    ...lgWear('warrior', 'top', 'track', [['lg-ram-track', "Captain's Track Top", 0, 4, '#3a5ba0', 'Navy, zipped to the chin.']]),
    ...lgWear('warrior', 'chain', 'chain', [['lg-ram-chain', 'Warrior Chain', 0, 5, 'gold', 'Heavy gold, worn after big wins.']]),
    jersey('maestro', 'lg-zid-home', 'Maestro Jersey · Blue', '#2a4a9a', '#f4f2e8', 'plain', 4, 'Deep blue with a white collar.'),
    jersey('maestro', 'lg-zid-away', 'Maestro Jersey · Stripes', '#f4f2e8', '#5a8fd6', 'stripes', 4, 'White with sky-blue stripes.'),
    ...lgWear('maestro', 'top', 'shirt', [['lg-zid-shirt', 'Maestro Linen Shirt', 0, 4, 'cream', 'Calm and elegant.']]),
    ...lgWear('maestro', 'watch', 'watch', [['lg-zid-watch', 'Maestro Watch', 0, 6, 'gold', 'A slim gold watch for a quiet genius.']])
  ]);
  // Signature boots: boot indexes 10–14 (art.js BOOTS), worn like any other pair.
  add('legend', 'boots', [
    ['magician', 'Samba Gold', { comboWindow: .04 }], ['king', 'Far Corner Red', { tapPower: .04 }], ['machine', 'Seven Speed', { powerSlow: .04 }],
    ['warrior', 'Warrior Steel', { strengthBoost: .04 }], ['maestro', 'Maestro Velvet', { controlTight: .04 }]
  ].map(([legend, name, fx], i) => ({ id: 'boots-' + (10 + i), kind: 'boots', boots: 10 + i, name, price: 0, style: 5, fx, legend, desc: 'Signature boots from a legend\'s tree.' })));
  // Memorabilia for your home: style points.
  add('legend', 'memorabilia', [
    ['magician', 'lg-mag-frame', 'Framed Magician Shirt', 6, 'A signed number ten shirt in a gold frame.'],
    ['king', 'lg-king-ball', 'Signed Match Ball', 5, 'Signed by the whole title-winning side.'],
    ['machine', 'lg-cr7-boot', 'Golden Boot Replica', 6, 'Polished every morning.'],
    ['warrior', 'lg-ram-band', "Framed Captain's Armband", 5, 'From a final you will never forget.'],
    ['maestro', 'lg-zid-print', 'Final Night Print', 5, 'A print of a perfect volley on a final night.']
  ].map(([legend, id, name, s, desc]) => ({ id, kind: 'gear', name, price: 0, style: s, legend, desc })));
  const ITEM = Object.fromEntries(ITEMS.map(item => [item.id, item]));
  // Restaurant menus come from the country of the city you are in.
  function restaurantItems(countryId) {
    return (FOOD[countryId] || FOOD.ENG).map(([name, price, energy, form], i) => ({ id: `food-${countryId}-${i}`, shop: 'restaurant', cat: 'mains', kind: 'use', name, price, use: { energy, form }, minutes: 60, desc: form > 1 ? 'Healthy choice. The nutritionist approves.' : form < 0 ? 'Delicious, but heavy before a match.' : 'A local favourite.' }));
  }
  function itemsFor(shopId, cat, countryId) {
    if (shopId === 'restaurant') return restaurantItems(countryId);
    return ITEMS.filter(item => item.shop === shopId && item.cat === cat);
  }
  function findItem(id) {
    if (ITEM[id]) return ITEM[id];
    const m = /^food-([A-Z]{3})-(\d)$/.exec(id);
    return m ? restaurantItems(m[1])[+m[2]] : null;
  }

  // ---------- Rules ----------
  const life = career => career.life;
  const discount = (career, fx) => 1 - clamp((fx.shopDiscount || 0), 0, .3);
  const priceFor = (career, item, fx = {}) => Math.round(item.price * discount(career, fx));
  function owns(career, item) {
    const l = life(career);
    if (item.kind === 'boots') return career.boots.includes(item.boots);
    if (item.kind === 'phone') return PHONE_ORDER.indexOf(l.phone) >= PHONE_ORDER.indexOf(item.phone);
    if (item.kind === 'car') return l.cars.includes(item.id);
    if (item.kind === 'home') { const h = l.homes[career.world.home]; return !!h && h.tier >= item.tier && (item.mode === 'rent' || h.owned); }
    if (item.kind === 'look') return career.look[item.field] === item.value;
    return !!l.owned[item.id];
  }
  function isActive(career, item) {
    const l = life(career);
    if (item.kind === 'wear') return l.outfit[item.slot] === item.id;
    if (item.kind === 'boots') return career.look.boots === item.boots;
    if (item.kind === 'phone') return l.phone === item.phone;
    return item.kind === 'gear' && !!l.owned[item.id];
  }
  function equipped(career, item) {
    const l = life(career);
    if (item.kind === 'wear') return l.outfit[item.slot] === item.id;
    if (item.kind === 'boots') return career.look.boots === item.boots;
    if (item.kind === 'phone') return l.phone === item.phone;
    if (item.kind === 'car') return l.car === item.id;
    if (item.kind === 'look') return career.look[item.field] === item.value;
    if (item.acc) return !!career.acc[item.acc];
    return false;
  }
  function blockReason(career, item, fx = {}) {
    if (item.kind === 'use') return career.money < priceFor(career, item, fx) ? 'Not enough money' : '';
    if (item.kind === 'look') return equipped(career, item) ? 'Current look' : career.money < priceFor(career, item, fx) ? 'Not enough money' : '';
    if (owns(career, item)) return 'Owned';
    if (item.kind === 'home' && career.youth) return 'Academy players live in club digs';
    if (career.money < priceFor(career, item, fx)) return 'Not enough money';
    return '';
  }
  // Returns { ok, text, use? }. The game applies time and energy for consumables.
  function buy(career, item, fx = {}) {
    const reason = blockReason(career, item, fx);
    if (reason) return { ok: false, text: reason };
    const l = life(career), price = priceFor(career, item, fx);
    career.money -= price;
    if (price) { l.tx.unshift({ label: item.name, amount: -price, when: `S${career.season} W${career.week}` }); l.tx.length = Math.min(l.tx.length, 30); }
    if (item.kind === 'use') return { ok: true, text: `${item.name}`, use: item.use, minutes: item.minutes || 10 };
    if (item.kind === 'look') { career.look[item.field] = item.value; return { ok: true, text: `New look: ${item.name}`, minutes: item.minutes }; }
    if (item.kind === 'boots') { career.boots.push(item.boots); career.look.boots = item.boots; return { ok: true, text: `${item.name} on` }; }
    if (item.kind === 'phone') { l.phone = item.phone; return { ok: true, text: `${item.name} set up` }; }
    if (item.kind === 'car') { l.cars.push(item.id); l.car = item.id; l.carAt = null; return { ok: true, text: `${item.name} delivered to your home` }; }
    if (item.kind === 'home') { l.homes[career.world.home] = { tier: item.tier, owned: item.mode === 'buy' }; return { ok: true, text: item.mode === 'buy' ? `You bought a ${item.name}` : `You rented a ${item.name}` }; }
    l.owned[item.id] = true;
    if (item.kind === 'wear') l.outfit[item.slot] = item.id;
    if (item.acc) career.acc[item.acc] = true;
    return { ok: true, text: `Bought ${item.name}` };
  }
  function toggle(career, item) {
    const l = life(career);
    if (!owns(career, item)) return false;
    if (item.kind === 'wear') { l.outfit[item.slot] = l.outfit[item.slot] === item.id && (item.slot !== 'top' && item.slot !== 'bottom' && item.slot !== 'shoes') ? null : item.id; return true; }
    if (item.kind === 'boots') { career.look.boots = item.boots; return true; }
    if (item.kind === 'car') { l.car = item.id; return true; }
    if (item.acc) { career.acc[item.acc] = !career.acc[item.acc]; return true; }
    return false;
  }
  function styleScore(career) {
    const l = life(career);
    let score = 0;
    for (const id of Object.values(l.outfit)) if (id && ITEM[id]) score += ITEM[id].style || 0;
    for (const id of Object.keys(l.owned)) { const item = ITEM[id]; if (item && item.kind === 'gear' && item.style) score += item.style; }
    score += ITEM['boots-' + career.look.boots]?.style || 0;
    if (l.car && ITEM[l.car]) score += Math.round(ITEM[l.car].style / 2);
    const home = l.homes[career.world?.home];
    if (home) score += HOMES[home.tier].style;
    return score;
  }
  function homeOf(career) {
    const h = life(career).homes[career.world?.home];
    return h ? { ...HOMES[h.tier], owned: h.owned } : HOMES[0];
  }
  const homeEnergy = career => career.life ? homeOf(career).energy : 0;
  function weeklyRent(career) {
    let total = 0;
    for (const h of Object.values(life(career).homes)) if (!h.owned) total += HOMES[h.tier].rent;
    return total;
  }
  function deposit(career, amount) {
    amount = Math.floor(clamp(amount, 0, career.money));
    career.money -= amount; life(career).savings += amount;
    return amount;
  }
  function withdraw(career, amount) {
    amount = Math.floor(clamp(amount, 0, life(career).savings));
    life(career).savings -= amount; career.money += amount;
    return amount;
  }
  function signAgent(career, id) {
    const a = AGENTS[id];
    if (!a || career.rep < a.rep || career.money < a.fee || life(career).agent === id) return false;
    career.money -= a.fee;
    life(career).agent = id;
    return true;
  }
  const outfitItems = career => Object.fromEntries(Object.entries(life(career).outfit).map(([slot, id]) => [slot, id ? ITEM[id] : null]));
  function money(n) {
    const sign = n < 0 ? '−' : '', v = Math.abs(Math.round(n));
    if (v >= 1e6) return `${sign}€${(v / 1e6).toFixed(v >= 1e7 ? 1 : 2).replace(/\.?0+$/, '')}M`;
    return `${sign}€${v.toLocaleString('en-GB')}`;
  }
  const carOf = career => life(career).car ? ITEM[life(career).car] : null;

  return { ITEMS, ITEM, SHOPS, PHONES, PHONE_ORDER, HOMES, AGENTS, CARS, BARBER, FOOD, COL, itemsFor, findItem, priceFor, owns, isActive, equipped, blockReason, buy, toggle, styleScore, homeOf, homeEnergy, weeklyRent, deposit, withdraw, signAgent, outfitItems, money, carOf };
})();
if (typeof module !== 'undefined') module.exports = StrikerShop;
