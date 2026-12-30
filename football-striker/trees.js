/* Football Striker skill trees. Pure data and layout; StrikerLogic supplies the career.
   Every node has an id, a tree, a grid position (x = column, y = row), a cost in skill
   points, requirements, and either an effect (fx), a skill move, an accessory or a position. */
const StrikerTrees = (() => {
  const M = (name, stars, family, combo) => ({ name, stars, family, combo: combo.split(' ').map(c => ({ L: 'left', R: 'right', U: 'up', D: 'down' })[c]) });
  // In Ronaldinho's and Okocha's lessons each move is a trick that beats one kind of challenge.
  const trickText = id => { const t = typeof StrikerDrills !== 'undefined' && StrikerDrills.trickOf ? StrikerDrills.trickOf(id) : null; return t ? ` · a ${t.label} trick: beats a ${t.beats}` : ''; };
  const legendMoves = byLegend => Object.fromEntries(Object.entries(byLegend).flatMap(([legend, list]) => list.map(([id, name, stars, family, combo, trick, does]) => [id, { ...M(name, stars, family, combo), legend, trick, does }])));
  const MOVES = {
    fakeshot: M('Fake Shot', 1, 'Feints', 'R L'), bodyfeint: M('Body Feint', 1, 'Feints', 'L R'), stopgo: M('Stop and Go', 1, 'Feints', 'D R'),
    feintexit: M('Feint and Exit', 2, 'Feints', 'L U R'), fakepass: M('Fake Pass', 2, 'Feints', 'R U D'), chop: M('Ronaldo Chop', 4, 'Feints', 'R D R L'), hocus: M('Hocus Pocus', 4, 'Feints', 'U L D R U'),
    dragback: M('Drag Back', 1, 'Turns', 'D U'), cruyff: M('Cruyff Turn', 2, 'Turns', 'D L U'), shield: M('Shield Turn', 2, 'Turns', 'D D R'), heelchop: M('Heel Chop', 2, 'Turns', 'R D L'),
    roulette: M('Roulette', 3, 'Turns', 'D R U L'), scoop: M('Scoop Turn', 3, 'Turns', 'D U L'), spin: M('Spin Turn', 4, 'Turns', 'U L D R'), berba: M('Berba Spin', 4, 'Turns', 'D R D L'), tornado: M('Tornado Spin', 5, 'Turns', 'L U R D L'),
    ballroll: M('Ball Roll', 1, 'Rolls', 'L L'), lanechange: M('Lane Change', 2, 'Rolls', 'L L R'), croqueta: M('La Croqueta', 3, 'Rolls', 'L R L'), dragheel: M('Drag to Heel', 3, 'Rolls', 'D L R'), heelroll: M('Heel to Ball Roll', 4, 'Rolls', 'D U L L'),
    stepover: M('Step Over', 2, 'Step-overs', 'U R U'), revstep: M('Reverse Step Over', 3, 'Step-overs', 'U L U'), doublestep: M('Double Step Over', 3, 'Step-overs', 'U R U R'),
    elastico: M('Elastico', 4, 'Step-overs', 'R D L U'), revelastico: M('Reverse Elastico', 4, 'Step-overs', 'L D R U'), tripleelastico: M('Triple Elastico', 5, 'Step-overs', 'R D L R D L'),
    juggle: M('Ball Juggle', 1, 'Flicks', 'U U'), heelflick: M('Heel Flick', 2, 'Flicks', 'U D R'), nutmeg: M('Nutmeg', 3, 'Flicks', 'U D U'), ballhop: M('Ball Hop', 3, 'Flicks', 'U U D'),
    rabona: M('Rabona', 4, 'Flicks', 'R R D L'), rainbow: M('Rainbow Flick', 5, 'Flicks', 'D U U D U'), sombrero: M('Sombrero Flick', 5, 'Flicks', 'U U D L R'),
    aroundworld: M('Around the World', 5, 'Flicks', 'U R D L U'), seal: M('Seal Dribble', 5, 'Flicks', 'U U U D D'), flickvolley: M('Flick Up Volley', 5, 'Flicks', 'U D U U'),
    // Legends' moves (D43; each with its own effect in matches since D44): learned only in a legend's
    // tree, never in the Moves tree. `trick` names the effect in StrikerMatch; `does` says what it does.
    ...legendMoves({
      magician: [
        ['sambashuffle', 'Samba Shuffle', 3, 'Rolls', 'L R R L', 'dance', 'Shuffle the ball side to side: everyone within reach freezes, and their tackles are weaker for 2 s.'],
        ['cheekynutmeg', 'Cheeky Nutmeg', 3, 'Flicks', 'U D L', 'nutmeg', 'Through the legs of the man in front: he turns the wrong way while you run on to it.'],
        ['sambalob', 'Samba Lob', 4, 'Flicks', 'U U R', 'lob', 'Scoop it over the head of the man in front and collect it on the other side.']
      ],
      king: [
        ['bridge', 'Bridge', 3, 'Feints', 'R R U', 'bridge', 'Knock it past one side of the man in front and sprint round the other.'],
        ['glideturn', 'Glide Turn', 3, 'Turns', 'D R R', 'glide', 'Turn away and glide: 18% faster for 1.5 s, and you get some breath back.'],
        ['openup', 'Open Up', 4, 'Feints', 'R U R', 'finesse', 'Open your body: a shot in the next 1.6 s is 40% truer.']
      ],
      machine: [
        ['stutter', 'Stutter Step', 2, 'Feints', 'D D U', 'freeze', 'Stutter, then go: the man in front is frozen for longer while you burst past.'],
        ['machinechop', 'Machine Chop', 3, 'Feints', 'R D D L', 'chop', 'Chop it sharply across him: those close are beaten, and a lunge at you in the next 1.6 s is often a foul.'],
        ['stepstrike', 'Step-Over Strike', 4, 'Step-overs', 'U R U U', 'strike', 'Step over and set yourself: a shot in the next 1.4 s is 35% truer and 10% harder.']
      ],
      warrior: [
        ['shoulderdrop', 'Shoulder Drop', 2, 'Feints', 'L D R', 'barge', 'Drop the shoulder into the closest man: he is knocked off balance and cannot tackle you for 1 s.'],
        ['ironshield', 'Iron Shield', 3, 'Turns', 'D D L', 'shield', 'Plant yourself over the ball: tackles cannot take it for 1.6 s, and your next pass is truer.'],
        ['dragswitch', 'Drag and Switch', 3, 'Turns', 'D U R', 'switch', 'Drag it back and look up: a pass in the next 2 s is truer and loses nothing over distance.']
      ],
      maestro: [
        ['heeltoheel', 'Heel to Heel', 3, 'Flicks', 'U D D', 'swerve', 'Heel it across behind your standing leg: a sharp change of direction that beats those in front.'],
        ['velvetdrag', 'Velvet Drag', 3, 'Rolls', 'L R R', 'velvet', 'Drag it past the closest man with the sole: tackles on you are much weaker for 2.5 s.'],
        ['thepause', 'The Pause', 4, 'Feints', 'D D D', 'pause', 'Stop on the ball: those around you hesitate, and a pass in the next 2.5 s is truer and firmer.']
      ]
    })
  };
  const FAMILIES = ['Feints', 'Turns', 'Rolls', 'Step-overs', 'Flicks'];
  const MOVE_POOL = {
    ST: ['fakeshot', 'bodyfeint', 'stopgo', 'fakepass', 'chop', 'dragback', 'roulette', 'berba', 'scoop', 'ballroll', 'dragheel', 'stepover', 'doublestep', 'juggle', 'heelflick', 'nutmeg', 'rabona', 'sombrero', 'aroundworld', 'flickvolley'],
    W: ['fakeshot', 'bodyfeint', 'stopgo', 'feintexit', 'chop', 'hocus', 'heelchop', 'spin', 'tornado', 'ballroll', 'lanechange', 'croqueta', 'stepover', 'revstep', 'doublestep', 'elastico', 'revelastico', 'tripleelastico', 'juggle', 'nutmeg', 'ballhop', 'rainbow', 'seal'],
    CAM: ['bodyfeint', 'fakepass', 'feintexit', 'hocus', 'dragback', 'cruyff', 'roulette', 'scoop', 'berba', 'ballroll', 'croqueta', 'heelroll', 'dragheel', 'stepover', 'revstep', 'elastico', 'juggle', 'heelflick', 'nutmeg', 'rabona', 'sombrero', 'aroundworld', 'rainbow'],
    CM: ['bodyfeint', 'stopgo', 'fakepass', 'feintexit', 'dragback', 'cruyff', 'shield', 'roulette', 'scoop', 'ballroll', 'croqueta', 'lanechange', 'heelroll', 'stepover', 'juggle', 'heelflick'],
    CDM: ['stopgo', 'fakepass', 'dragback', 'cruyff', 'shield', 'scoop', 'roulette', 'ballroll', 'croqueta', 'juggle'],
    CB: ['stopgo', 'fakepass', 'dragback', 'cruyff', 'shield', 'scoop', 'ballroll', 'juggle'],
    FB: ['fakeshot', 'bodyfeint', 'stopgo', 'feintexit', 'dragback', 'cruyff', 'heelchop', 'spin', 'ballroll', 'lanechange', 'croqueta', 'stepover', 'doublestep', 'juggle', 'heelflick']
  };
  const SLOTS = { ST: 4, W: 5, CAM: 5, CM: 3, CDM: 2, CB: 2, FB: 3 };
  const MOVE_COST = [0, 1, 1, 2, 2, 3], MOVE_LEVEL = [0, 1, 3, 6, 10, 15];
  const ACCESSORIES = {
    headband: 'Headband', hairband: 'Alice Band', longSleeves: 'Long Sleeves', armSleeve: 'Arm Sleeve',
    snood: 'Snood', sockTape: 'Sock Tape', gloves: 'Gloves', captainArmband: "Captain's Armband",
    goldBoots: 'Gold Boots', nationalWristband: 'National Wristband', nationalBoots: 'National Boots'
  };
  const STYLES = {
    possession: { name: 'Possession', a: ['Tiki-Taka', { passWindow: .08 }], b: ['Metronome', { passClock: .7 }] },
    press: { name: 'High Press', a: ['Gegenpress', { tackleWindow: .07 }], b: ['Relentless', { staminaDrain: -.1 }] },
    counter: { name: 'Counter-Attack', a: ['Lightning Break', { tapPower: .05 }], b: ['Clinical Counter', { keeperSlow: .05 }] },
    fortress: { name: 'Fortress', a: ['Back-Line Drill', { tackleWindow: .06 }], b: ['Aerial Threat', { crossSlow: .07 }] },
    flair: { name: 'Flair', a: ['Joga Bonito', { comboWindow: .08 }], b: ['Showtime', { xpBoost: .05 }] },
    direct: { name: 'Direct', a: ['Route One', { powerSlow: .07 }], b: ['Target Man', { strengthBoost: .08 }] }
  };
  // Role mastery: three branches of six, plus kit. [name, fx]
  const ROLE = {
    ST: { branches: [
      ['Finisher', [['Composure', { keeperSlow: .04 }], ['Placement', { targetSize: .08 }], ['Clinical', { keeperSlow: .05 }], ['Near Post', { aimSteady: .05 }], ['Ice Veins', { keeperSlow: .06 }], ['Golden Boot', { ratingBoost: .2, keeperSlow: .04 }]]],
      ['Power', [['Laces', { powerSlow: .05 }], ['Thunder', { powerSlow: .05 }], ['Long Range', { aimSteady: .05 }], ['Knuckle', { powerSlow: .06 }], ['Rocket', { powerSlow: .06, aimSteady: .04 }], ['Goal of the Season', { ratingBoost: .2, repBoost: .1 }]]],
      ['Movement', [['Off the Shoulder', { tapPower: .04 }], ['Channel Runs', { tapPower: .04 }], ['Fox in the Box', { extraMoment: 1 }], ['Hold-Up Play', { strengthBoost: .08 }], ['Poacher', { assistChance: .05, keeperSlow: .03 }], ['Talisman', { teamBoost: 1 }]]]
    ], gear: ['headband', 'goldBoots', 'armSleeve'] },
    W: { branches: [
      ['Pace', [['Burst', { tapPower: .04 }], ['Jet Heels', { tapPower: .04 }], ['Second Wind', { staminaDrain: -.08 }], ['Afterburner', { tapPower: .05 }], ['Track Star', { staminaDrain: -.1 }], ['Lightning', { tapPower: .06, ratingBoost: .1 }]]],
      ['Trickery', [['Quick Feet', { comboWindow: .06 }], ['Close Control', { controlTight: .06 }], ['Showman', { comboWindow: .07 }], ['Glue Touch', { controlTight: .07 }], ['Mesmerise', { comboWindow: .08 }], ['Magician', { comboWindow: .06, repBoost: .1 }]]],
      ['Delivery', [['Whipped Cross', { crossSlow: .06 }], ['Cut Inside', { aimSteady: .05 }], ['Byline Cross', { crossSlow: .06 }], ['Far Post', { assistChance: .05 }], ['Curler', { aimSteady: .06 }], ['Assist King', { assistChance: .08, extraMoment: 1 }]]]
    ], gear: ['longSleeves', 'hairband', 'sockTape'] },
    CAM: { branches: [
      ['Vision', [['Scan', { passClock: .5 }], ['Through Ball', { passWindow: .06 }], ['Killer Pass', { passWindow: .06 }], ['Weighted Pass', { passClock: .7 }], ['Eyes in the Back', { passWindow: .07 }], ['Maestro', { assistChance: .08, teamBoost: .5 }]]],
      ['Creativity', [['Feint', { comboWindow: .06 }], ['Pirouette', { controlTight: .06 }], ['Flair', { comboWindow: .07 }], ['Disguise', { passWindow: .05 }], ['Artistry', { comboWindow: .07 }], ['Number Ten', { ratingBoost: .2 }]]],
      ['Shooting', [['Edge of the Box', { aimSteady: .05 }], ['Trivela', { powerSlow: .05 }], ['Curve', { aimSteady: .05 }], ['Free Kicks', { powerSlow: .06 }], ['Top Bins', { targetSize: .1 }], ['Golazo', { keeperSlow: .06, repBoost: .1 }]]]
    ], gear: ['armSleeve', 'sockTape', 'headband'] },
    CM: { branches: [
      ['Engine', [['Box to Box', { staminaDrain: -.08 }], ['Lungs', { maxEnergy: 5 }], ['Tireless', { staminaDrain: -.1 }], ['Recovery Runs', { tapPower: .04 }], ['Marathon', { maxEnergy: 5 }], ['Heartbeat', { teamBoost: 1 }]]],
      ['Tempo', [['Metronome', { passClock: .6 }], ['One-Touch', { passWindow: .06 }], ['Switch Play', { crossSlow: .06 }], ['Dictator', { passWindow: .07 }], ['Conductor', { passClock: .8 }], ['Orchestra', { assistChance: .07, teamBoost: .5 }]]],
      ['Steel', [['Ball Winner', { tackleWindow: .05 }], ['Duels', { strengthBoost: .06 }], ['Second Balls', { tackleWindow: .06 }], ['Pressing', { tackleWindow: .06 }], ['Shield', { strengthBoost: .07 }], ['Midfield General', { ratingBoost: .2 }]]]
    ], gear: ['snood', 'sockTape', 'gloves'] },
    CDM: { branches: [
      ['Destroyer', [['Hard Tackle', { tackleWindow: .05 }], ['Interceptor', { iqReveal: .1 }], ['Enforcer', { strengthBoost: .07 }], ['Sweeper', { tackleWindow: .06 }], ['Wall', { strengthBoost: .08 }], ['Destroyer', { tackleWindow: .06, teamBoost: .5 }]]],
      ['Reader', [['Positioning', { iqReveal: .1 }], ['Anticipation', { tackleWindow: .05 }], ['Screen', { iqReveal: .12 }], ['Cover', { formGuard: .1 }], ['Read the Game', { iqReveal: .15 }], ['Anchor', { teamBoost: 1 }]]],
      ['Distribution', [['Recycle', { passClock: .5 }], ['Long Ball', { crossSlow: .06 }], ['Quarterback', { passWindow: .06 }], ['Line Breaker', { passWindow: .06 }], ['Deep Playmaker', { passClock: .8 }], ['Regista', { assistChance: .07 }]]]
    ], gear: ['snood', 'gloves', 'headband'] },
    CB: { branches: [
      ['Stopper', [['Last Ditch', { tackleWindow: .05 }], ['Block', { tackleWindow: .05 }], ['No Entry', { tackleWindow: .06 }], ['Recovery', { tapPower: .04 }], ['Rearguard', { tackleWindow: .07 }], ['Brick Wall', { teamBoost: 1, ratingBoost: .1 }]]],
      ['Aerial', [['Leap', { strengthBoost: .06 }], ['Bully', { strengthBoost: .07 }], ['Set Pieces', { extraMoment: 1 }], ['Physical', { strengthBoost: .07 }], ['Colossus', { strengthBoost: .08 }], ['Commander', { teamBoost: 1 }]]],
      ['Leader', [['Organiser', { teamBoost: .5 }], ['Talker', { formGuard: .08 }], ['Calm', { iqReveal: .1 }], ['Vice-Captain', { teamBoost: .5 }], ['Rock', { formGuard: .1 }], ['Captain Fantastic', { ratingBoost: .2, repBoost: .1 }]]]
    ], gear: ['headband', 'captainArmband', 'gloves'] },
    FB: { branches: [
      ['Overlap', [['Overlap', { crossSlow: .06 }], ['Underlap', { passWindow: .05 }], ['Early Cross', { crossSlow: .06 }], ['Engine', { staminaDrain: -.08 }], ['Wing-Back', { tapPower: .05 }], ['Flying Full-Back', { assistChance: .06 }]]],
      ['Lockdown', [['Jockey', { tackleWindow: .05 }], ['Show Outside', { tackleWindow: .05 }], ['Recovery Pace', { tapPower: .04 }], ['Lockdown', { tackleWindow: .07 }], ['Duel Master', { strengthBoost: .06 }], ['Shutdown', { teamBoost: 1 }]]],
      ['Stamina', [['Lungs', { maxEnergy: 5 }], ['Up and Down', { staminaDrain: -.08 }], ['Fresh Legs', { maxEnergy: 5 }], ['Second Wind', { staminaDrain: -.08 }], ['Iron Man', { formGuard: .1 }], ['Ever-Present', { ratingBoost: .2 }]]]
    ], gear: ['sockTape', 'longSleeves', 'gloves'] }
  };
  const TIER_COST = [1, 1, 2, 2, 3, 4], TIER_LEVEL = [1, 3, 6, 10, 15, 22];
  const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
  // General trees: rows of [name, fx, cost, level, extra requirements].
  const GENERAL = {
    physical: { rows: ['Conditioning', 'Efficiency', 'Athletics'], nodes: [
      [['Conditioning I', { maxEnergy: 5 }, 1, 2], ['Conditioning II', { maxEnergy: 5 }, 2, 6], ['Conditioning III', { maxEnergy: 5 }, 2, 12], ['Peak Condition', { maxEnergy: 10 }, 3, 22]],
      [['Efficiency I', { energySave: .05 }, 1, 3], ['Efficiency II', { energySave: .05 }, 2, 8], ['Efficiency III', { energySave: .05 }, 2, 14], ['Iron Body', { staminaDrain: -.1 }, 3, 20]],
      [['Quick Feet', { walkSpeed: .1 }, 1, 1], ['Athlete', { tapPower: .04 }, 2, 5], ['Recovery', { formGuard: .08 }, 2, 10], ['Freak Athlete', { tapPower: .05, maxEnergy: 5 }, 3, 25]]
    ] },
    mentality: { rows: ['Composure', 'Leadership', 'Big games'], nodes: [
      [['Composure I', { keeperSlow: .03 }, 1, 2], ['Composure II', { keeperSlow: .03 }, 2, 7], ['Composure III', { keeperSlow: .03 }, 2, 13], ['Ice Cold', { keeperSlow: .05, ratingBoost: .1 }, 3, 24]],
      [['Leader I', { teamBoost: .5 }, 1, 4], ['Leader II', { teamBoost: .5 }, 2, 9], ['Leader III', { teamBoost: .5 }, 2, 15], ['Inspire', { teamBoost: 1 }, 3, 26]],
      [['Big Game I', { bigGame: .2 }, 1, 3], ['Resilience', { formGuard: .1 }, 2, 8], ['Big Game II', { bigGame: .2 }, 2, 11], ['Clutch', { extraMoment: 1 }, 3, 20]]
    ] },
    fame: { rows: ['Social', 'Business', 'Lifestyle'], nodes: [
      [['Social I', { followerBoost: .1 }, 1, 1], ['Social II', { followerBoost: .1 }, 1, 5], ['Social III', { followerBoost: .1 }, 2, 10], ['Influencer', { followerBoost: .2 }, 3, 18, { rep: 300 }]],
      [['Sponsors I', { sponsorBoost: .1 }, 1, 3], ['Negotiator', { wageBoost: .05 }, 2, 8], ['Sponsors II', { sponsorBoost: .1 }, 2, 14], ['Brand Ambassador', { sponsorBoost: .2, wageBoost: .05 }, 3, 20, { rep: 400 }]],
      [['Bargain Hunter', { shopDiscount: .05 }, 1, 2], ['Frequent Flyer', { travelDiscount: .15 }, 1, 6], ['Media Darling', { interviewBoost: 1 }, 2, 11], ['Bargain Hunter II', { shopDiscount: .05 }, 2, 16], ['Superstar', { repBoost: .15, followerBoost: .2 }, 4, 25, { rep: 600 }]]
    ] }
  };
  const FX_TEXT = {
    keeperSlow: v => `Keepers react ${pct(v)} later`, targetSize: v => `Corner targets ${pct(v)} bigger`, aimSteady: v => `Aim sways ${pct(v)} less`,
    powerSlow: v => `Power meter ${pct(v)} slower`, tapPower: v => `Sprint steps carry ${pct(v)} more`, staminaDrain: v => `Tire ${pct(-v)} slower`,
    comboWindow: v => `Skill windows ${pct(v)} longer`, controlTight: v => `Ball stays ${pct(v)} closer`, passWindow: v => `Lanes close ${pct(v)} slower`,
    passClock: v => `+${v}s on the pass clock`, crossSlow: v => `Cross marker ${pct(v)} slower; truer match crosses`, tackleWindow: v => `Tackle window ${pct(v)} wider`,
    iqReveal: () => 'Spot fake touches sooner', strengthBoost: v => `${pct(v)} stronger in duels`, extraMoment: v => `+${v} key moment per match`,
    assistChance: v => `Teammates finish ${pct(v)} more`, teamBoost: v => `Team +${v} rating`, ratingBoost: v => `+${v} match rating`,
    xpBoost: v => `+${pct(v)} XP`, repBoost: v => `+${pct(v)} reputation`, moveSlots: v => `+${v} skill move slot`, maxEnergy: v => `+${v} max energy`,
    energySave: v => `Lessons and training cost ${pct(v)} less energy`, walkSpeed: v => `Walk and run ${pct(v)} faster`, formGain: v => `+${pct(v)} form from training`,
    formGuard: v => `Lose ${pct(v)} less form`, followerBoost: v => `+${pct(v)} followers`, sponsorBoost: v => `+${pct(v)} sponsor money`,
    wageBoost: v => `+${pct(v)} wages`, shopDiscount: v => `${pct(v)} off in shops`, travelDiscount: v => `${pct(v)} off flights and taxis`,
    interviewBoost: () => 'Better TV interviews', bigGame: v => `+${v} rating against top teams`,
    // Specialty perks (D42; each legend's tree since D43)
    fkSkill: v => `Free kicks ${pct(v)} truer`, fkUnder: () => 'Free kicks: the Under style', fkKnuckle: () => 'Free kicks: the Knuckle style',
    skillStun: v => `Beaten defenders down ${pct(v)} longer`, skillRating: v => `+${v} rating per skill move`, boxAim: v => `Shots in the box ${pct(v)} steadier`,
    cutChance: v => `Sharp turns +${pct(v)} to wrong-foot`, pressureAim: v => `Shots ${pct(v)} steadier with a defender close`, staminaRegen: v => `Stamina back ${pct(v)} faster`,
    tackleStun: v => `Tackled players down ${pct(v)} longer`, interceptReach: v => `+${v} reach to cut out passes`, touchTight: v => `Ball ${pct(v)} closer at a sprint`,
    mateRating: v => `Team-mates +${v} rating`, longShot: v => `Distance costs ${pct(v)} less accuracy`,
    // Legend trees (D43)
    lgCd: v => `Signature move recharges ${v}s sooner`, lgBoost: v => `Signature move ${pct(v)} stronger`,
    // The Celebrate tree (D45)
    celebMix: () => 'Mix: a different celebration each goal', celebStamina: v => `+${pct(v)} stamina back when you score`,
    celebFans: v => `+${v} followers a goal`, celebRush: v => `${pct(v)} faster for 15 s after you score`, celebRating: v => `+${v} rating a goal`
  };
  const pct = v => `${Math.round(v * 100)}%`;
  const describe = fx => Object.entries(fx || {}).map(([k, v]) => FX_TEXT[k] ? FX_TEXT[k](v) : k).join(' · ');
  const scaleFx = (fx, k) => Object.fromEntries(Object.entries(fx).map(([key, v]) => [key, Math.round(v * k * 1000) / 1000]));
  // The Skills app's trees. Each legend's tree ('lg:<id>', D43) opens from the Specialties screen instead.
  const TREE_LIST = [['moves', 'Moves'], ['position', 'Role'], ['allround', 'All-Round'], ['physical', 'Physical'], ['mentality', 'Mind'], ['fame', 'Fame'], ['celebrate', 'Celebrate'], ['country', 'Country'], ['club', 'Club']];
  // The Celebrate tree (D45): three rows of celebrations to unlock and a row of perks that pay off when
  // you score. Each celebration is animated in celebrate.js. [name, cost, level, what it is]
  const CELEB_TREE = {
    rows: ['Crowd', 'Swagger', 'Acrobatic', 'Showtime'],
    celebs: [
      [['Fist pump', 1, 1, 'pump your fist and bounce'], ['Cup the ear', 1, 3, 'lean in and cup an ear to the crowd'], ['Shush', 2, 7, 'a finger to your lips for the away end'], ['Point to the fans', 2, 11, 'point to the fans, both hands, jumping']],
      [['Salute', 1, 2, 'stand to attention and salute'], ['Robot', 1, 5, 'a stiff, jerky robot dance'], ['Take a bow', 2, 9, 'a deep bow, then arms up'], ['Moonwalk', 3, 14, 'glide backwards, hand on your head']],
      [['Airplane', 1, 4, 'arms out, banking like a plane'], ['Cartwheel', 2, 8, 'a cartwheel, then arms up'], ['Belly slide', 2, 12, 'dive and slide on your front'], ['Front flip', 3, 18, 'a running front somersault']]
    ],
    perks: [['Encore', { celebMix: 1 }, 1, 3], ['Crowd Fever', { celebStamina: .15 }, 1, 6], ['Showboat', { celebFans: 80 }, 2, 10], ['Goal Rush', { celebRush: .1 }, 2, 14], ['Main Character', { celebRating: .15, celebFans: 80 }, 3, 20]]
  };
  const CELEB_NAMES = CELEB_TREE.celebs.flat().map(c => c[0]);

  // info: { group, primary, learned, pool(Set), positions, learnable, country, clubId, clubStyle, youth }
  function build(info) {
    const nodes = [], rows = {};
    // Skill moves: rows are families, columns are stars.
    let row = 0;
    rows.moves = [];
    for (const family of FAMILIES) {
      rows.moves.push([family, row]);
      const ids = Object.keys(MOVES).filter(id => MOVES[id].family === family && !MOVES[id].legend);
      const perStar = {};
      for (const id of ids) {
        const m = MOVES[id], k = perStar[m.stars] = (perStar[m.stars] || 0);
        perStar[m.stars]++;
        const allowed = info.pool.has(id);
        const owner = allowed ? null : info.positions.find(p => MOVE_POOL[p.group].includes(id));
        nodes.push({ id: 'move:' + id, tree: 'moves', kind: 'move', move: id, name: m.name, stars: m.stars, cost: MOVE_COST[m.stars], x: m.stars - 1, y: row + k,
          req: { level: MOVE_LEVEL[m.stars], anyMove: m.stars > 1 ? m.stars - 1 : 0 },
          restricted: allowed ? '' : owner ? `Learn ${owner.id} (All-Round) to use` : 'Not available to your positions',
          desc: `${'★'.repeat(m.stars)} ${family.toLowerCase()} move${trickText(id)}` });
      }
      row += Math.max(1, ...Object.values(perStar));
    }
    // Role mastery
    const role = ROLE[info.group];
    rows.position = role.branches.map(([name], i) => [name, i]).concat([['Kit', 3]]);
    role.branches.forEach(([branch, list], b) => list.forEach(([name, fx], t) => nodes.push({
      id: `pos:${info.group}:${b}:${t}`, tree: 'position', kind: 'perk', name, fx, desc: describe(fx), cost: TIER_COST[t], x: t, y: b,
      req: { level: TIER_LEVEL[t], ovr: t === 5 ? 72 : 0, nodes: t ? [`pos:${info.group}:${b}:${t - 1}`] : [] }, branch
    })));
    role.gear.forEach((acc, i) => nodes.push({ id: `gear:${info.group}:${i}`, tree: 'position', kind: 'acc', acc, name: ACCESSORIES[acc], desc: 'Kit accessory. Toggle it in the Wardrobe app.', cost: [1, 2, 2][i], x: i * 2, y: 3, req: { level: [2, 8, 14][i], nodes: i ? [`gear:${info.group}:${i - 1}`] : [] } }));
    // All-Round: learn positions, then versatility perks.
    rows.allround = [['Positions', 0], ['Versatility', 1]];
    info.learnable.forEach((pos, i) => {
      const learned = info.learned.includes(pos);
      const extra = info.positions.find(p => p.id === pos);
      nodes.push({ id: 'learn:' + pos, tree: 'allround', kind: 'learn', pos, name: 'Learn ' + pos, cost: 3, x: i, y: 0,
        desc: `Play as ${extra ? extra.name : pos}. Opens its skill moves and +1 move slot.`, req: { level: learned ? 0 : 6 + 5 * info.learned.length } });
    });
    [['Utility Player', { moveSlots: 1 }, 2, 8, 1], ['Adaptable', { formGuard: .05 }, 2, 10, 1], ['Polyvalent', { moveSlots: 1 }, 3, 16, 2], ['Tactical Brain', { teamBoost: .5 }, 3, 18, 2], ['Total Footballer', { ratingBoost: .2, xpBoost: .05 }, 4, 26, 3]]
      .forEach(([name, fx, cost, level, need], i) => nodes.push({ id: 'ar:' + i, tree: 'allround', kind: 'perk', name, fx, desc: `${describe(fx)}. Needs ${need} learned position${need > 1 ? 's' : ''}.`, cost, x: i, y: 1, req: { level, learned: Math.min(need, info.learnable.length), nodes: i ? ['ar:' + (i - 1)] : [] } }));
    // Physical, mentality, fame
    for (const [tree, def] of Object.entries(GENERAL)) {
      rows[tree] = def.rows.map((name, i) => [name, i]);
      const prefix = tree.slice(0, 4);
      def.nodes.forEach((list, r) => list.forEach(([name, fx, cost, level, extra], c) => nodes.push({
        id: `${prefix}:${r}:${c}`, tree, kind: 'perk', name, fx, desc: describe(fx), cost, x: c, y: r,
        req: { level, ...(extra || {}), nodes: c ? [`${prefix}:${r}:${c - 1}`] : [] }
      })));
    }
    // Celebrate (D45): celebrations along three rows, perks along the fourth.
    rows.celebrate = CELEB_TREE.rows.map((name, i) => [name, i]);
    CELEB_TREE.celebs.forEach((list, r) => list.forEach(([name, cost, level, what], x) => nodes.push({
      id: `cel:${r}:${x}`, tree: 'celebrate', kind: 'celeb', celeb: name, name, cost, x, y: r, desc: `Goal celebration: ${what}.`,
      req: { level, nodes: x ? [`cel:${r}:${x - 1}`] : [] }
    })));
    CELEB_TREE.perks.forEach(([name, fx, cost, level], x) => nodes.push({
      id: `cel:p:${x}`, tree: 'celebrate', kind: 'perk', name, fx, cost, x, y: 3, desc: describe(fx),
      req: { level, nodes: x ? [`cel:p:${x - 1}`] : [] }
    }));
    // Country
    const c = info.country;
    rows.country = [['Pride', 0], ['Heritage', 1], ['International', 2]];
    const country = [
      ['ctry:colours', 'National Colours', 'acc', { acc: 'nationalWristband' }, 1, 1, 0, 0, []],
      ['ctry:boots', 'National Boots', 'acc', { acc: 'nationalBoots' }, 2, 4, 1, 0, ['ctry:colours']],
      ['ctry:anthem', 'Anthem', 'perk', { fx: { formGain: .1 } }, 2, 8, 2, 0, ['ctry:boots']],
      ['ctry:flag', 'Flag Bearer', 'perk', { fx: { followerBoost: .1 } }, 2, 12, 3, 0, ['ctry:anthem']],
      ['ctry:heritage', `${c.heritage.name} I`, 'perk', { fx: scaleFx(c.heritage.fx, .5) }, 1, 2, 0, 1, []],
      ['ctry:heritage2', `${c.heritage.name} II`, 'perk', { fx: scaleFx(c.heritage.fx, .5) }, 2, 7, 1, 1, ['ctry:heritage']],
      ['ctry:heritage3', `${c.heritage.name} III`, 'perk', { fx: c.heritage.fx }, 3, 14, 2, 1, ['ctry:heritage2']],
      ['ctry:callup', 'Call-Up', 'callup', { fx: {}, ovr: 66, rep: 80 }, 2, 6, 0, 2, ['ctry:heritage']],
      ['ctry:regular', 'Regular Starter', 'perk', { fx: { ratingBoost: .1 }, caps: 3 }, 2, 9, 1, 2, ['ctry:callup']],
      ['ctry:vice', 'Vice-Captain', 'perk', { fx: { teamBoost: .5 }, caps: 8 }, 2, 12, 2, 2, ['ctry:regular']],
      ['ctry:hero', 'National Hero', 'perk', { fx: { xpBoost: .1, ratingBoost: .2 }, caps: 15, ovr: 76 }, 3, 16, 3, 2, ['ctry:vice']],
      ['ctry:icon', 'National Icon', 'perk', { fx: { repBoost: .1, followerBoost: .1 }, caps: 25 }, 4, 22, 4, 2, ['ctry:hero']]
    ];
    for (const [id, name, kind, o, cost, level, x, y, need] of country) nodes.push({
      id, tree: 'country', kind, name, acc: o.acc, fx: o.fx, cost, x, y,
      desc: kind === 'callup' ? `Join the ${c.name} squad. Two internationals a season, big reputation gains.` : o.acc ? `${ACCESSORIES[o.acc]} in ${c.name} colours.` : describe(o.fx),
      req: { level, ovr: o.ovr || 0, rep: o.rep || 0, caps: o.caps || 0, nodes: need }
    });
    // Club (current professional club only)
    rows.club = [];
    if (!info.youth && info.clubId) {
      const style = STYLES[info.clubStyle], key = 'club:' + info.clubId + ':';
      rows.club = [[style.a[0], 0], [style.b[0], 1], ['Club life', 2]];
      ['a', 'b'].forEach((branch, y) => [.5, .5, 1].forEach((k, t) => nodes.push({
        id: `${key}${branch}${t}`, tree: 'club', kind: 'perk', name: `${style[branch][0]} ${ROMAN[t]}`, fx: scaleFx(style[branch][1], k), desc: describe(scaleFx(style[branch][1], k)),
        cost: t + 1, x: t, y, req: { level: [1, 6, 12][t], apps: [0, 6, 15][t], nodes: t ? [`${key}${branch}${t - 1}`] : [] }
      })));
      [['fans', 'Fan Favourite', { repBoost: .2 }, 1, 2], ['dressing', 'Dressing Room', { teamBoost: .5 }, 2, 6], ['captain', 'Club Captain', { teamBoost: .5 }, 2, 12, 'captainArmband'], ['icon', 'Club Icon', { moveSlots: 1 }, 3, 25], ['legend', 'Club Legend', { ratingBoost: .2, xpBoost: .05 }, 4, 50]]
        .forEach(([id, name, fx, cost, apps, acc], i, all) => nodes.push({ id: key + id, tree: 'club', kind: acc ? 'acc' : 'perk', acc, name, fx, desc: `${describe(fx)}${acc ? " · captain's armband" : ''}`, cost, x: i, y: 2, req: { level: 1 + i * 3, apps, nodes: i ? [key + all[i - 1][0]] : [] } }));
    }
    // Legends' trees (D43): one tree per legend ('lg:<id>'), six rows (legends.js treeNodes), opened by
    // unlocking that specialty. Items come from shop.js through info.item.
    for (const l of info.legends || []) {
      const tree = 'lg:' + l.id;
      rows[tree] = l.rows.map((name, i) => [name, i]);
      for (const n of l.nodes) {
        const before = n.x ? l.nodes.find(o => o.row === n.row && o.x === n.x - 1) : null;
        const item = n.item ? info.item(n.item) : n.kind === 'boots' ? info.item('boots-' + n.boots) : null;
        const mv = n.move ? MOVES[n.move] : null;
        const node = { id: `lg:${l.id}:${n.key}`, tree, kind: n.kind, name: n.name, fx: n.fx, cost: n.cost, x: n.x, y: n.row, legend: l.id, desc: n.desc || '',
          req: { level: n.level, legend: l.id, mastery: n.mastery || 0, nodes: before ? [`lg:${l.id}:${before.key}`] : [] } };
        if (n.fx) node.desc = describe(n.fx);
        if (mv) Object.assign(node, { move: n.move, name: mv.name, stars: mv.stars, desc: `${mv.does} Any position.` });
        if (item) Object.assign(node, { item: item.id, name: item.name, desc: item.fx && Object.keys(item.fx).length ? `${item.desc} ${describe(item.fx)}.` : item.desc });
        if (n.kind === 'boots') node.boots = n.boots;
        if (n.kind === 'acc') Object.assign(node, { acc: n.acc, name: ACCESSORIES[n.acc], desc: 'Match kit accessory. Toggle it in the Wardrobe app.' });
        if (n.kind === 'celeb') Object.assign(node, { celeb: n.celeb, desc: `Goal celebration: ${n.desc.toLowerCase()}.` });
        nodes.push(node);
      }
    }
    return { nodes, rows };
  }
  return { MOVES, FAMILIES, MOVE_POOL, SLOTS, MOVE_COST, MOVE_LEVEL, ACCESSORIES, STYLES, ROLE, TREE_LIST, CELEB_TREE, CELEB_NAMES, build, describe };
})();
if (typeof module !== 'undefined') module.exports = StrikerTrees;
