const test = require('node:test');
const assert = require('node:assert/strict');
const Maze = require('../labyrinth/logic.js');
const Snake = require('../snake/logic.js');
const Flap = require('../flap/logic.js');
const Blocks = require('../blocks/logic.js');
const Striker = require('../football-striker/logic.js');

function seeded(seed) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}

test('Every maze is a connected tree with closed boundaries and reciprocal walls', () => {
  for (const size of [7, 11, 17]) {
    for (let seed = 0; seed < 40; seed++) {
      const maze = Maze.generate(size, seeded(seed));
      const visited = new Set([0]), stack = [0];
      let openings = 0;
      maze.cells.forEach((walls, index) => {
        const x = index % size, y = Math.floor(index / size);
        for (const d of Object.values(Maze.directions)) {
          const nx = x + d.x, ny = y + d.y;
          if (nx < 0 || nx >= size || ny < 0 || ny >= size) assert.equal(walls[d.wall], true);
          else {
            assert.equal(walls[d.wall], maze.cells[ny * size + nx][d.opposite]);
            if (!walls[d.wall]) openings++;
          }
        }
      });
      while (stack.length) {
        const index = stack.pop();
        const player = { x: index % size, y: Math.floor(index / size) };
        for (const name of Object.keys(Maze.directions)) {
          const next = Maze.move(maze, player, name), key = next.y * size + next.x;
          if (!visited.has(key)) { visited.add(key); stack.push(key); }
        }
      }
      assert.equal(visited.size, size * size);
      assert.equal(openings / 2, size * size - 1);
      const start = { x: 0, y: 0 };
      assert.equal(Maze.move(maze, start, 'up'), start);
      assert.equal(Maze.move(maze, start, 'left'), start);
    }
  }
});

test('Snake rejects reversals and safely buffers two rapid turns', () => {
  const state = Snake.create();
  assert.equal(Snake.turn(state, 'left'), false);
  assert.equal(Snake.turn(state, 'up'), true);
  assert.equal(Snake.turn(state, 'down'), false);
  assert.equal(Snake.turn(state, 'left'), true);
  assert.equal(Snake.turn(state, 'down'), false);
  Snake.step(state);
  assert.equal(state.direction, 'up');
  Snake.step(state);
  assert.equal(state.direction, 'left');
  assert.equal(state.over, false);
});

test('Snake grows only when eating, and food never overlaps its body', () => {
  const state = Snake.create(20, seeded(1));
  state.food = { x: state.body[0].x + 1, y: state.body[0].y };
  assert.equal(Snake.step(state, seeded(2)), 'eat');
  assert.equal(state.body.length, 4);
  assert.equal(state.score, 1);
  for (let seed = 0; seed < 100; seed++) {
    const food = Snake.foodFor(state.body, state.size, seeded(seed));
    assert(!state.body.some(p => p.x === food.x && p.y === food.y));
  }
  state.food = { x: 0, y: 0 };
  assert.equal(Snake.step(state), 'move');
  assert.equal(state.body.length, 4);
});

test('Walls and the body cause a loss; entering the departing tail is allowed', () => {
  const wall = Snake.create();
  wall.body = [{ x: 19, y: 5 }, { x: 18, y: 5 }, { x: 17, y: 5 }];
  assert.equal(Snake.step(wall), 'collision');
  assert.equal(Snake.step(wall), 'over');
  const tail = Snake.create();
  tail.body = [{ x: 2, y: 2 }, { x: 2, y: 3 }, { x: 1, y: 3 }, { x: 1, y: 2 }];
  tail.direction = 'left'; tail.food = { x: 10, y: 10 };
  assert.equal(Snake.step(tail), 'move');
  const body = Snake.create();
  body.body = [{ x: 2, y: 2 }, { x: 2, y: 3 }, { x: 3, y: 3 }, { x: 3, y: 2 }, { x: 4, y: 2 }];
  assert.equal(Snake.step(body), 'collision');
});

test('Filling the board wins without attempting to place food in a full grid', () => {
  const state = {
    size: 2, body: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }],
    direction: 'right', queue: [], food: { x: 1, y: 0 }, score: 0, over: false, won: false
  };
  assert.equal(Snake.step(state), 'won');
  assert.equal(state.food, null);
  assert.equal(state.body.length, 4);
  assert.equal(state.won, true);
});

const STEP = 1 / 240;
function fly(state, seconds) {
  let result;
  for (let t = 0; t < seconds && !state.over; t += STEP) result = Flap.step(state, STEP);
  return result;
}

test('Flap waits for the first flap, then falls under gravity and stops at the ceiling', () => {
  const state = Flap.create('normal', seeded(1));
  assert.equal(fly(state, 3), 'wait');
  assert.equal(state.bird.y, .44);
  assert.equal(state.posts.length, 0);
  assert.equal(Flap.flap(state), true);
  const start = state.bird.y;
  fly(state, .1);
  assert(state.bird.y < start, 'a flap lifts the bird');
  fly(state, .5);
  assert(state.bird.vy > 0, 'gravity turns the climb into a fall');
  const ceiling = Flap.create('normal', seeded(1));
  for (let i = 0; i < 12; i++) { Flap.flap(ceiling); fly(ceiling, .05); }
  assert.equal(ceiling.over, false);
  assert(ceiling.bird.y >= Flap.radius);
});

test('Flap ends on the ground and on a post, and rejects flaps afterwards', () => {
  const ground = Flap.create('easy', seeded(2));
  Flap.flap(ground);
  assert.equal(fly(ground, 5), 'crash');
  assert.equal(ground.over, true);
  assert.equal(Flap.flap(ground), false);
  assert.equal(Flap.step(ground, STEP), 'over');
  const post = Flap.create('normal', seeded(3));
  Flap.flap(post);
  post.posts = [{ x: Flap.birdX - .02, y: post.bird.y + .4, scored: false }];
  assert.equal(Flap.step(post, STEP), 'crash');
  const clear = Flap.create('normal', seeded(3));
  Flap.flap(clear);
  clear.posts = [{ x: Flap.birdX - .02, y: clear.bird.y, scored: false }];
  assert.notEqual(Flap.step(clear, STEP), 'crash');
});

test('Flap scores each post once as the bird passes its middle', () => {
  const state = Flap.create('normal', seeded(4));
  Flap.flap(state);
  state.bird.vy = 0;
  state.posts = [{ x: Flap.birdX - Flap.postWidth / 2 + .0005, y: state.bird.y, scored: false }];
  assert.equal(Flap.step(state, STEP), 'score');
  assert.equal(state.score, 1);
  assert.notEqual(Flap.step(state, STEP), 'score');
  assert.equal(state.score, 1);
});

test('Flap gaps stay on the board, within reach of the last gap, and spaced evenly', () => {
  for (const [level, config] of Object.entries(Flap.levels)) {
    for (let seed = 0; seed < 30; seed++) {
      const random = seeded(seed), state = Flap.create(level, random);
      let previous = null;
      for (let i = 0; i < 40; i++) {
        const y = Flap.gapFor(state, previous, random);
        assert(y - config.gap / 2 >= Flap.margin - 1e-9 && y + config.gap / 2 <= Flap.ground - Flap.margin + 1e-9);
        if (previous != null) assert(Math.abs(y - previous) <= config.shift + 1e-9);
        previous = y;
      }
    }
  }
  const state = Flap.create('hard', seeded(5));
  Flap.flap(state);
  for (let i = 0; i < 2000; i++) { state.bird.y = .44; state.bird.vy = 0; Flap.step(state, STEP); state.over = false; }
  for (let i = 1; i < state.posts.length; i++) assert(Math.abs(state.posts[i].x - state.posts[i - 1].x - Flap.spacing) < 1e-9);
});

test('A simple steady pilot can clear many posts on every difficulty', () => {
  for (const level of Object.keys(Flap.levels)) {
    for (let seed = 0; seed < 10; seed++) {
      const state = Flap.create(level, seeded(seed));
      Flap.flap(state);
      while (!state.over && state.score < 50) {
        const next = state.posts.find(post => post.x + Flap.postWidth > Flap.birdX - Flap.radius);
        const target = next ? next.y + .03 : .44;
        if (state.bird.y > target && state.bird.vy > 0) Flap.flap(state);
        Flap.step(state, STEP);
      }
      assert.equal(state.score, 50, `${level} seed ${seed} crashed at ${state.score}`);
    }
  }
});

function emptyBlocks(name = 'T', level = 'normal') {
  const state = Blocks.create(level, seeded(1));
  state.piece = { name, r: 0, x: 3, y: 0 };
  return state;
}

test('Blocks deals every shape once per bag of seven', () => {
  for (let seed = 0; seed < 20; seed++) {
    const state = Blocks.create('normal', seeded(seed));
    const dealt = [state.piece.name];
    while (dealt.length < 14) { Blocks.hardDrop(state); dealt.push(state.piece.name); state.grid.forEach(row => row.fill('')); }
    assert.deepEqual(dealt.slice(0, 7).sort(), Blocks.names.slice().sort());
    assert.deepEqual(dealt.slice(7).sort(), Blocks.names.slice().sort());
  }
});

test('Blocks rotations return home and keep four cells; walls and stacks block moves', () => {
  for (const name of Blocks.names) {
    const piece = { name, r: 0, x: 3, y: 2 };
    const home = JSON.stringify(Blocks.cellsOf(piece).sort());
    for (let r = 0; r < 4; r++) assert.equal(new Set(Blocks.cellsOf({ ...piece, r }).map(String)).size, 4);
    assert.equal(JSON.stringify(Blocks.cellsOf({ ...piece, r: 4 % 4 }).sort()), home);
  }
  const state = emptyBlocks('T');
  for (let i = 0; i < 10; i++) Blocks.shift(state, -1);
  assert.equal(state.piece.x, 0);
  assert.equal(Blocks.shift(state, -1), false);
  state.grid[1][3] = 'Z';
  assert.equal(Blocks.shift(state, 1), false);
  assert.equal(state.piece.x, 0);
});

test('Blocks rotation kicks off a wall instead of failing', () => {
  const state = emptyBlocks('I');
  state.piece = { name: 'I', r: 1, x: -2, y: 4 };
  assert(Blocks.fits(state, state.piece));
  assert.equal(Blocks.rotate(state, 1), true);
  assert(Blocks.cellsOf(state.piece).every(([x]) => x >= 0 && x < Blocks.width));
  const o = emptyBlocks('O');
  assert.equal(Blocks.rotate(o, 1), false);
});

test('Blocks gravity follows the level, and pieces lock only after the lock delay', () => {
  const state = emptyBlocks('T', 'easy');
  assert.equal(Blocks.interval(1), 1000);
  Blocks.update(state, 999);
  assert.equal(state.piece.y, 0);
  Blocks.update(state, 1);
  assert.equal(state.piece.y, 1);
  state.piece.y = Blocks.ghost(state).y;
  assert.equal(Blocks.update(state, Blocks.lockDelay - 1), 'wait');
  assert.equal(Blocks.shift(state, 1), true);
  assert.equal(Blocks.update(state, Blocks.lockDelay - 1), 'wait', 'moving on the floor resets the delay');
  assert.equal(Blocks.update(state, 1), 'lock');
  assert(state.grid[Blocks.height - 1].some(Boolean));
  assert.equal(state.piece.y, 0);
});

test('Blocks clears full rows, collapses the stack, and scores by level', () => {
  const state = emptyBlocks('I', 'normal');
  for (const y of [19, 18, 17, 16]) for (let x = 0; x < 10; x++) if (x !== 9) state.grid[y][x] = 'O';
  state.grid[15][0] = 'Z';
  state.piece = { name: 'I', r: 1, x: 7, y: 0 };
  const drop = Blocks.ghost(state).y - state.piece.y;
  assert.equal(Blocks.hardDrop(state), 'clear');
  assert.deepEqual(state.cleared, [16, 17, 18, 19]);
  assert.equal(state.lines, 4);
  assert.equal(state.score, 800 * 3 + drop * 2);
  assert.equal(state.grid[19][0], 'Z');
  assert.equal(state.grid.flat().filter(Boolean).length, 1);
  const split = emptyBlocks('I');
  for (let x = 0; x < 10; x++) { split.grid[19][x] = 'O'; split.grid[17][x] = 'O'; }
  split.grid[18][0] = 'J'; split.grid[19][4] = '';
  split.piece = { name: 'O', r: 0, x: 8, y: 0 };
  split.grid[17][8] = split.grid[17][9] = '';
  split.grid[16][3] = 'S';
  Blocks.hardDrop(split);
  assert.deepEqual(split.cleared, [17]);
  assert.equal(split.grid[17][3], 'S');
  assert.equal(split.grid[18][0], 'J');
  assert.equal(split.grid[19][4], '');
});

test('Blocks levels rise every ten lines, and a blocked spawn ends the game', () => {
  const state = emptyBlocks('I', 'hard');
  assert.equal(state.level, 6);
  state.lines = 9;
  for (let x = 0; x < 6; x++) state.grid[19][x] = 'O';
  state.piece = { name: 'I', r: 0, x: 6, y: 0 };
  assert.equal(Blocks.hardDrop(state), 'clear');
  assert.equal(state.level, 7);
  const full = emptyBlocks('T');
  for (let y = 2; y < 20; y++) for (let x = 0; x < 10; x++) if (x !== y % 10) full.grid[y][x] = 'O';
  full.grid[1].fill('L'); full.grid[1][0] = '';
  let result;
  for (let i = 0; i < 4 && result !== 'over'; i++) result = Blocks.hardDrop(full);
  assert.equal(result, 'over');
  assert.equal(full.over, true);
  assert.equal(Blocks.shift(full, 1), false);
  assert.equal(Blocks.update(full, 5000), 'over');
});

// ---------- Football Striker ----------
const newPlayer = (country = 'ENG', position = 'ST') => Striker.newCareer({ name: 'Test', country, position, look: { skin: 0, hair: 0, hairColor: 0, boots: 0, number: 9, foot: 'Right' } });

test('Football Striker careers start believable for every country and position', () => {
  for (const country of Striker.COUNTRIES) for (const position of Striker.POSITION_ORDER) {
    const career = newPlayer(country.id, position);
    const rating = Striker.ovr(career);
    assert(rating >= 45 && rating <= 60, `${country.id} ${position} starts at ${rating}`);
    for (const sub of Striker.ALL_SUBS) assert(career.stats[sub] >= 25 && career.stats[sub] <= 72);
    assert.equal(career.equipped.length, 1);
    assert.equal(Striker.MOVES[career.equipped[0]].stars, 1);
    assert(Striker.POSITIONS[position].moves.includes(career.equipped[0]));
    assert.equal(career.league.teams.length, 6);
    assert.equal(career.club, career.league.teams[0].id);
    assert.equal(Striker.validate(JSON.stringify(career)).name, 'Test');
  }
  // Country traits shape the starting player.
  assert(newPlayer('BRA').stats.flair > newPlayer('GER').stats.flair);
  assert(newPlayer('GER').stats.footballIQ > newPlayer('BRA').stats.footballIQ);
});

test('Football Striker leagues are complete double round robins', () => {
  const rounds = Striker.roundRobin(6), pairs = new Set();
  assert.equal(rounds.length, 10);
  for (const round of rounds) {
    assert.equal(new Set(round.flat()).size, 6);
    for (const [home, away] of round) pairs.add(home + '-' + away);
  }
  assert.equal(pairs.size, 30);
  const career = newPlayer('JPN', 'CM');
  const rng = seeded(4);
  for (let week = 1; week <= 10; week++) {
    const plan = Striker.planMatch(career, Striker.fixture(career), rng);
    assert(plan.events.filter(event => event.type === 'moment').length >= 1);
    Striker.finishMatch(career, plan, { goals: 0, assists: 1, stops: 1, misses: 0, for: 1, against: 1 }, rng);
    const events = Striker.advanceWeek(career, rng);
    assert.equal(events.includes('season'), week === 10);
  }
  const table = Striker.standings(career.league);
  assert(table.every(row => row.p === 10));
  const wins = table.reduce((sum, row) => sum + row.w, 0), draws = table.reduce((sum, row) => sum + row.d, 0);
  assert.equal(table.reduce((sum, row) => sum + row.pts, 0), wins * 3 + draws);
  assert.equal(table.reduce((sum, row) => sum + row.gf, 0), table.reduce((sum, row) => sum + row.ga, 0));
  assert.equal(career.seasonStats.apps, 10);
});

test('Football Striker stats grow only through lessons, paying only for better medals', () => {
  const career = newPlayer('ENG', 'ST');
  const before = career.stats.crossing;
  assert.equal(Striker.lessonState(career, Striker.MENTOR.price, 1).open, true);
  assert.equal(Striker.lessonState(career, Striker.MENTOR.price, 2).open, false);
  assert.equal(Striker.lessonState(career, Striker.MENTOR.obi, 1).open, false, 'legends wait for level 2');
  assert.equal(Striker.lessonState(newPlayer('NGA'), Striker.MENTOR.obi, 1).open, true, 'your country’s legend meets you at once');
  const bronze = Striker.applyLesson(career, 'price', 1, 1);
  assert.equal(career.stats.crossing, before + 1);
  assert.equal(bronze.gains.crossing, 1);
  Striker.applyLesson(career, 'price', 1, 3);
  assert.equal(career.stats.crossing, before + 3, 'gold pays the difference over bronze');
  const again = Striker.applyLesson(career, 'price', 1, 2);
  assert.deepEqual(again.gains, {}, 'a worse medal gives nothing new');
  assert.equal(career.stats.crossing, before + 3);
  career.stats.finishing = 98;
  career.level = 20;
  for (let tier = 1; tier <= 5; tier++) Striker.applyLesson(career, 'becker', tier, 3);
  assert.equal(career.stats.finishing, 99);
  // Matches give XP and reputation, never stats.
  const stats = JSON.stringify(career.stats);
  const plan = Striker.planMatch(career, Striker.fixture(career), seeded(1));
  Striker.finishMatch(career, plan, { goals: 2, assists: 0, stops: 0, misses: 0, for: 2, against: 0 }, seeded(2));
  assert.equal(JSON.stringify(career.stats), stats);
});

test('Football Striker levels grant skill points and gate the trees', () => {
  const career = newPlayer('ITA', 'CB');
  assert.equal(career.sp, 2);
  const levels = Striker.addXP(career, Striker.xpNeeded(1) + Striker.xpNeeded(2) + Striker.xpNeeded(3) + Striker.xpNeeded(4));
  assert.deepEqual(levels.map(item => item.level), [2, 3, 4, 5]);
  assert.equal(career.sp, 2 + 1 + 1 + 1 + 2, 'every fifth level gives a bonus point');
  const nodes = Striker.positionNodes(career);
  const shield = nodes.find(node => node.id === 'move:shield');
  assert.equal(Striker.lockReason(career, shield), '');
  assert(Striker.unlock(career, 'move:shield'));
  assert.equal(career.unlocked['move:shield'], true);
  const fox = Striker.allNodes(career).find(node => node.id === 'perk:organiser');
  assert.match(Striker.lockReason(career, fox), /level 9/);
  assert.equal(Striker.unlock(career, 'perk:organiser'), false);
});

test('Football Striker restricts skill moves by position until you become all-round', () => {
  const career = newPlayer('ESP', 'CB');
  career.level = 30; career.sp = 40;
  assert.equal(Striker.movePool(career).has('elastico'), false);
  assert.equal(Striker.unlock(career, 'move:elastico'), false, 'not in a centre-back tree');
  assert.equal(Striker.moveSlots(career), 2);
  assert.deepEqual(career.equipped, ['dragback'], 'a centre-back starts with Drag Back');
  assert(Striker.unlock(career, 'move:cruyff'));
  assert.equal(career.equipped.length, 2);
  assert(Striker.unlock(career, 'move:shield'));
  assert.equal(Striker.toggleEquip(career, 'shield'), false, 'slots are full');
  assert(Striker.unlock(career, 'learn:CDM'));
  assert.deepEqual(career.learned, ['CDM']);
  assert.equal(Striker.moveSlots(career), 3);
  assert.equal(Striker.toggleEquip(career, 'shield'), true);
  assert(Striker.movePool(career).has('croqueta'), 'learning CDM opens its moves');
  assert(Striker.positionNodes(career).some(node => node.id === 'move:croqueta' && node.via === 'CDM'));
  assert.match(Striker.lockReason(career, Striker.positionNodes(career).find(node => node.id === 'learn:LB')), /level 11|skill point|^$/);
  assert.deepEqual(Striker.playablePositions(career), ['CB', 'CDM']);
});

test('Football Striker scouting starts from your country and refunds club skills on transfer', () => {
  const leaguesFor = (country, seed) => {
    const career = newPlayer(country, 'ST');
    for (const sub of Striker.ALL_SUBS) career.stats[sub] += 8;
    const offers = Striker.transferOffers(career, seeded(seed), true);
    assert(offers.length >= 2 && offers.length <= 4);
    return offers.map(offer => Striker.CLUBS[offer.club].league);
  };
  for (let seed = 0; seed < 20; seed++) {
    for (const league of leaguesFor('NGA', seed)) assert(['ENG', 'FRA', 'POR'].includes(league), `Nigeria → ${league}`);
    for (const league of leaguesFor('JPN', seed)) assert(['JPN', 'GER', 'NED'].includes(league), `Japan → ${league}`);
    for (const league of leaguesFor('BRA', seed)) assert(['BRA', 'POR', 'ESP'].includes(league), `Brazil → ${league}`);
  }
  const career = newPlayer('FRA', 'RW');
  Striker.joinClub(career, 'FRA4');
  assert.equal(career.youth, false);
  assert.equal(career.league.id, 'FRA');
  career.apps = 5; career.level = 5; career.sp = 5;
  assert(Striker.unlock(career, 'club:FRA4:a'));
  assert(Striker.unlock(career, 'club:FRA4:fans'));
  assert.equal(career.sp, 3);
  Striker.joinClub(career, 'ENG2');
  assert.equal(career.sp, 5, 'club skill points come back');
  assert.equal(Object.keys(career.unlocked).some(id => id.startsWith('club:FRA4')), false);
  assert.equal(career.apps, 0);
});

test('Football Striker rejects malformed saves', () => {
  assert.equal(Striker.validate('not json'), null);
  assert.equal(Striker.validate(JSON.stringify({ v: 2 })), null);
  const career = newPlayer();
  career.stats.flair = 'lots';
  assert.equal(Striker.validate(JSON.stringify(career)), null);
  const repaired = newPlayer();
  repaired.playPos = 'GK';
  assert.equal(Striker.validate(JSON.stringify(repaired)).playPos, 'ST');
});

test('Football Striker cities, flights and homes are consistent', () => {
  for (const country of Striker.COUNTRIES) assert.equal(Striker.CITY[Striker.HOME_CITY[country.id]].country, country.id);
  for (const league of Object.keys(Striker.LEAGUES)) assert.equal(Striker.CITY[Striker.LEAGUE_CITY[league]].country, league);
  const mentorCities = Striker.MENTORS.map(m => m.at);
  assert.equal(new Set(mentorCities).size, mentorCities.length, 'one mentor per city');
  for (const id of mentorCities) assert(Striker.CITY[id]);
  const near = Striker.flight('london', 'madrid'), far = Striker.flight('london', 'tokyo');
  assert(near.cost < far.cost && near.hours < far.hours);
  assert(far.hours <= 14 && near.hours >= 1.5);
  assert.deepEqual(Striker.flight('lagos', 'london'), Striker.flight('london', 'lagos'));
});

test('Football Striker pays wages, rewards wins, and punishes missed matches', () => {
  const career = newPlayer('ENG', 'ST');
  assert.equal(career.money, 600);
  assert.equal(Striker.weeklyIncome(career).wage, 300, 'academy allowance');
  Striker.advanceWeek(career, seeded(1));
  assert.equal(career.money, 900);
  Striker.joinClub(career, 'ENG0');
  assert(Striker.weeklyIncome(career).wage > Striker.weeklyIncome(newPlayer()).wage, 'a top club pays more');
  assert.equal(career.world.home, 'london');
  const before = { rep: career.rep = 100, form: career.form };
  const missed = Striker.missMatch(career, seeded(3));
  assert(missed && Number.isInteger(missed.for));
  assert.equal(career.rep, before.rep - 8);
  assert.equal(career.form, before.form - 15);
  assert.equal(Striker.standings(career.league).reduce((n, row) => n + row.p, 0), career.week * 6, 'the missed round is still played, after the round simulated on joining');
  const winner = newPlayer();
  const plan = Striker.planMatch(winner, Striker.fixture(winner), seeded(5));
  const money = winner.money;
  const result = Striker.finishMatch(winner, plan, { goals: 2, assists: 0, stops: 0, misses: 0, for: 3, against: 0 }, seeded(6));
  assert(result.win && result.bonus > 0 && winner.money === money + result.bonus);
  assert(winner.form > 60, 'a strong game lifts form');
});

test('Football Striker height shapes the player and replayed lessons only give a little XP', () => {
  const short = Striker.newCareer({ name: 'S', country: 'ENG', position: 'CM', look: { height: 'Short' } });
  const tall = Striker.newCareer({ name: 'T', country: 'ENG', position: 'CM', look: { height: 'Tall' } });
  assert(short.stats.agility > tall.stats.agility && tall.stats.strength > short.stats.strength);
  const career = newPlayer();
  const first = Striker.applyLesson(career, 'price', 1, 2);
  assert.equal(first.xp, 30 + 15 + 20);
  const replay = Striker.applyLesson(career, 'price', 1, 1);
  assert.equal(replay.xp, 10);
});

test('Football Striker upgrades version 1 saves into the open world', () => {
  const old = newPlayer('JPN', 'CB');
  old.v = 1; delete old.world; delete old.money; delete old.form; delete old.boots; old.sessions = 2;
  const upgraded = Striker.validate(JSON.stringify(old));
  assert.equal(upgraded.v, 2);
  assert.equal(upgraded.world.city, 'tokyo');
  assert.equal(upgraded.money, 600);
  assert.equal(upgraded.look.height, 'Average');
  const broken = newPlayer(); broken.world.city = 'atlantis';
  assert.equal(Striker.validate(JSON.stringify(broken)), null);
});
