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
const StrikerShop = require('../football-striker/shop.js');
const StrikerTrees = require('../football-striker/trees.js');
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
    assert.equal(career.v, 3);
    assert.equal(Striker.validate(JSON.stringify(career)).name, 'Test');
  }
  // Country traits shape the starting player.
  assert(newPlayer('BRA').stats.flair > newPlayer('GER').stats.flair);
  assert(newPlayer('GER').stats.footballIQ > newPlayer('BRA').stats.footballIQ);
  // Academies are real clubs' youth teams.
  assert.equal(newPlayer('ENG').league.teams[0].name, 'Arsenal U18');
  assert.equal(newPlayer('BEL').league.teams[0].name, 'Anderlecht U18');
});

test('Football Striker uses real leagues, clubs, cities and mentors', () => {
  assert.equal(Object.keys(Striker.LEAGUES).length, 10);
  const clubs = Object.values(Striker.CLUBS);
  assert.equal(clubs.length, 100);
  assert.equal(new Set(clubs.map(club => club.name)).size, 100);
  for (const club of clubs) {
    assert(Striker.CITY[club.city], `${club.name} has a city`);
    assert.equal(Striker.CITY[club.city].country, club.league, `${club.name} plays in its own country`);
    assert(Striker.STYLES[club.style] && club.colors.length === 2);
  }
  assert.equal(Striker.CLUBS.ENG0.name, 'Manchester City');
  assert.equal(Striker.CLUBS.ESP0.name, 'Real Madrid');
  assert.equal(Striker.MENTORS.length, 27);
  for (const m of Striker.MENTORS) {
    assert(Striker.CITY[m.at], `${m.name} lives in a city`);
    assert(m.stats.every(stat => Striker.ALL_SUBS.includes(stat)));
    assert(m.kit && m.nick && m.intro && !/"/.test(m.intro), `${m.name} has a kit, a short name and a coaching tip`);
  }
  assert(Striker.MENTOR.messi && Striker.MENTOR.henry && Striker.MENTOR.son);
  assert.match(Striker.DISCLAIMER, /not affiliated/i);
  assert.equal(Striker.dateText(newPlayer()), 'Mon 3 Aug');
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
  assert.equal(Striker.seasonLength(career), 10);
  assert.equal(career.league.fixtures.length, 20, 'two rounds a week, so every pair meets four times');
  const meetings = {};
  for (const round of career.league.fixtures) {
    assert.equal(new Set(round.flat()).size, 6);
    for (const [home, away] of round) meetings[home + '-' + away] = (meetings[home + '-' + away] || 0) + 1;
  }
  assert.equal(Object.keys(meetings).length, 30);
  assert(Object.values(meetings).every(n => n === 2), 'two home games against each club');
  for (let week = 1; week <= 10; week++) {
    for (const slot of ['mid', 'weekend']) {
      assert.equal(Striker.matchSlot(career), slot);
      const plan = Striker.planMatch(career, Striker.fixture(career), rng);
      assert(plan.events.filter(event => event.type === 'moment').length >= 1);
      Striker.finishMatch(career, plan, { goals: 0, assists: 1, stops: 1, misses: 0, for: 1, against: 1 }, rng);
    }
    assert.equal(Striker.matchSlot(career), null, 'both of the week\'s matches are done');
    const events = Striker.advanceWeek(career, rng);
    assert.equal(events.includes('season'), week === 10);
  }
  const table = Striker.standings(career.league);
  assert(table.every(row => row.p === 20));
  const wins = table.reduce((sum, row) => sum + row.w, 0), draws = table.reduce((sum, row) => sum + row.d, 0);
  assert.equal(table.reduce((sum, row) => sum + row.pts, 0), wins * 3 + draws);
  assert.equal(table.reduce((sum, row) => sum + row.gf, 0), table.reduce((sum, row) => sum + row.ga, 0));
  assert.equal(career.seasonStats.apps, 20);
  assert.equal(Striker.clubResult(career, 19).hg, 1);
  // A professional league has ten clubs, 36 rounds and an eighteen-week season.
  const pro = newPlayer();
  Striker.joinClub(pro, 'GER0', seeded(2));
  assert.equal(pro.league.teams.length, 10);
  assert.equal(Striker.seasonLength(pro), 18);
  assert.equal(pro.league.fixtures.length, 36);
  assert.deepEqual(Striker.intlWeeks(pro), [5, 13]);
});

test('Football Striker stats grow only through lessons, paying only for better medals', () => {
  const career = newPlayer('ENG', 'ST');
  const before = career.stats.crossing;
  assert.equal(Striker.lessonState(career, Striker.MENTOR.beckham, 1).open, true, 'your country’s legend meets you at once');
  assert.equal(Striker.lessonState(career, Striker.MENTOR.beckham, 2).open, false);
  assert.equal(Striker.lessonState(career, Striker.MENTOR.henry, 1).open, false, 'legends from abroad wait for level 3');
  assert.equal(Striker.lessonState(career, Striker.MENTOR.haaland, 1).open, true, 'current stars meet you at once');
  assert.equal(Striker.lessonState(newPlayer('FRA'), Striker.MENTOR.henry, 1).open, true);
  const bronze = Striker.applyLesson(career, 'beckham', 1, 1);
  assert.equal(career.stats.crossing, before + 1);
  assert.equal(bronze.gains.crossing, 1);
  const gold = Striker.applyLesson(career, 'beckham', 1, 3);
  assert.equal(career.stats.crossing, before + 3, 'gold pays the difference over bronze');
  assert.equal(gold.bonusSp, 1, 'a first gold medal earns a skill point');
  const again = Striker.applyLesson(career, 'beckham', 1, 2);
  assert.deepEqual(again.gains, {}, 'a worse medal gives nothing new');
  assert.equal(career.stats.crossing, before + 3);
  career.stats.finishing = 98;
  career.level = 20;
  for (let tier = 1; tier <= 5; tier++) Striker.applyLesson(career, 'kane', tier, 3);
  assert.equal(career.stats.finishing, 99);
  // Matches give XP and reputation, never stats.
  const stats = JSON.stringify(career.stats);
  const plan = Striker.planMatch(career, Striker.fixture(career), seeded(1));
  Striker.finishMatch(career, plan, { goals: 2, assists: 0, stops: 0, misses: 0, for: 2, against: 0 }, seeded(2));
  assert.equal(JSON.stringify(career.stats), stats);
});

test('Football Striker levels grant skill points and gate eight skill trees', () => {
  const career = newPlayer('ITA', 'CB');
  assert.equal(career.sp, 3);
  const levels = Striker.addXP(career, Striker.xpNeeded(1) + Striker.xpNeeded(2) + Striker.xpNeeded(3) + Striker.xpNeeded(4));
  assert.deepEqual(levels.map(item => item.level), [2, 3, 4, 5]);
  assert.equal(career.sp, 3 + 2 + 2 + 2 + 3, 'two points a level and three on every fifth');
  const nodes = Striker.allNodes(career);
  const ids = nodes.map(node => node.id);
  assert.equal(new Set(ids).size, ids.length, 'node ids are unique');
  for (const node of nodes) for (const need of node.req.nodes || []) assert(ids.includes(need), `${node.id} needs ${need}`);
  const trees = new Set(nodes.map(node => node.tree));
  for (const [tree] of StrikerTrees.TREE_LIST.filter(([id]) => id !== 'club')) assert(trees.has(tree), `${tree} tree exists`);
  assert(nodes.length >= 110, `${nodes.length} nodes for a youth player`);
  const shield = nodes.find(node => node.id === 'move:shield');
  assert.equal(Striker.lockReason(career, shield), '');
  assert(Striker.unlock(career, 'move:shield'));
  assert.equal(career.unlocked['move:shield'], true);
  assert.match(Striker.lockReason(career, nodes.find(node => node.id === 'pos:CB:0:2')), /previous|level 6/i);
  assert.match(Striker.lockReason(career, nodes.find(node => node.id === 'move:roulette') || { req: {}, restricted: 'x' }), /.+/);
  // Physical perks raise max energy.
  const energy = Striker.maxEnergy(career);
  assert(Striker.unlock(career, 'phys:0:0'));
  assert.equal(Striker.maxEnergy(career), energy + 5);
  // Stars need a lower-star move first.
  const fresh = newPlayer('ITA', 'CB');
  fresh.level = 20; fresh.sp = 20; fresh.unlocked = {};
  assert.match(Striker.lockReason(fresh, Striker.allNodes(fresh).find(node => node.id === 'move:scoop')), /2★/);
});

test('Football Striker restricts skill moves by position until you become all-round', () => {
  const career = newPlayer('ESP', 'CB');
  career.level = 30; career.sp = 40;
  assert.equal(Striker.movePool(career).has('elastico'), false);
  assert.equal(Striker.unlock(career, 'move:elastico'), false, 'not in a centre-back tree');
  assert.match(Striker.allNodes(career).find(node => node.id === 'move:croqueta').restricted, /Learn CDM/);
  assert.equal(Striker.moveSlots(career), 2);
  assert.deepEqual(career.equipped, ['stopgo'], 'a centre-back starts with Stop and Go');
  assert(Striker.unlock(career, 'move:cruyff'));
  assert.equal(career.equipped.length, 2);
  assert(Striker.unlock(career, 'move:shield'));
  assert.equal(Striker.toggleEquip(career, 'shield'), false, 'slots are full');
  assert(Striker.unlock(career, 'learn:CDM'));
  assert.deepEqual(career.learned, ['CDM']);
  assert.equal(Striker.moveSlots(career), 3);
  assert.equal(Striker.toggleEquip(career, 'shield'), true);
  assert(Striker.movePool(career).has('croqueta'), 'learning CDM opens its moves');
  assert.equal(Striker.allNodes(career).find(node => node.id === 'move:croqueta').restricted, '');
  assert(Striker.unlock(career, 'ar:0'), 'versatility perks open after a learned position');
  assert.equal(Striker.moveSlots(career), 4);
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
  assert.equal(career.world.home, 'lyon');
  career.apps = 5; career.level = 5; career.sp = 5;
  assert(Striker.unlock(career, 'club:FRA4:a0'));
  assert(Striker.unlock(career, 'club:FRA4:fans'));
  assert.equal(career.sp, 3);
  Striker.joinClub(career, 'ENG2');
  assert.equal(career.sp, 5, 'club skill points come back');
  assert.equal(Object.keys(career.unlocked).some(id => id.startsWith('club:FRA4')), false);
  assert.equal(career.apps, 0);
  assert.equal(career.world.home, 'london');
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
  const noLife = newPlayer();
  delete noLife.life;
  assert.equal(Striker.validate(JSON.stringify(noLife)).life.phone, 'basic', 'missing life state is rebuilt');
});

test('Football Striker cities and flights are consistent', () => {
  for (const country of Striker.COUNTRIES) assert.equal(Striker.CITY[Striker.HOME_CITY[country.id]].country, country.id);
  assert.equal(Striker.CITIES.length, new Set(Striker.CITIES.map(c => c.id)).size);
  for (const city of Striker.CITIES) assert(['metro', 'city', 'town'].includes(city.size) && ['sea', 'river', 'none'].includes(city.water));
  const near = Striker.flight('london', 'madrid'), far = Striker.flight('london', 'tokyo');
  assert(near.cost < far.cost && near.hours < far.hours);
  assert(far.hours <= 14 && near.hours >= 1.5);
  assert.deepEqual(Striker.flight('lagos', 'london'), Striker.flight('london', 'lagos'));
  assert.deepEqual(Striker.clubsIn('liverpool').map(club => club.name), ['Liverpool', 'Everton']);
});

test('Football Striker pays wages and rent, rewards wins, and punishes missed matches', () => {
  const career = newPlayer('ENG', 'ST');
  assert.equal(career.money, 600);
  assert.equal(Striker.weeklyIncome(career).wage, 300, 'academy allowance');
  Striker.advanceWeek(career, seeded(1));
  assert.equal(career.money, 900);
  Striker.joinClub(career, 'ENG0');
  assert(Striker.weeklyIncome(career).wage > Striker.weeklyIncome(newPlayer()).wage * 10, 'a top club pays far more');
  assert.equal(career.world.home, 'manchester');
  const before = { rep: career.rep = 100, form: career.form };
  const missed = Striker.missMatch(career, seeded(3));
  assert(missed && Number.isInteger(missed.for));
  assert.equal(career.rep, before.rep - 8);
  assert.equal(career.form, before.form - 15);
  assert.equal(Striker.standings(career.league).reduce((n, row) => n + row.p, 0), 3 * 10, 'the missed round is still played, after the two rounds simulated on joining in week 2');
  assert.equal(career.league.next, 3);
  // Rent and savings interest arrive with the wages.
  career.life.homes.manchester = { tier: 2, owned: false };
  career.life.savings = 10000;
  const pay = Striker.weeklyIncome(career);
  assert.equal(pay.rent, StrikerShop.HOMES[2].rent);
  assert.equal(pay.interest, 100);
  const money = career.money;
  Striker.advanceWeek(career, seeded(4));
  assert.equal(career.money, money + pay.wage + pay.sponsor + pay.interest - pay.rent - pay.agentFee);
  const winner = newPlayer();
  const plan = Striker.planMatch(winner, Striker.fixture(winner), seeded(5));
  const cash = winner.money;
  const result = Striker.finishMatch(winner, plan, { goals: 2, assists: 0, stops: 0, misses: 0, for: 3, against: 0 }, seeded(6));
  assert(result.win && result.bonus > 0 && winner.money === cash + result.bonus);
  assert(winner.form > 60, 'a strong game lifts form');
  assert(winner.life.followers > 120, 'a strong game wins followers');
});

test('Football Striker shops sell clothes, gear, phones, cars, homes and food', () => {
  const career = newPlayer();
  career.money = 500000;
  const style = StrikerShop.styleScore(career);
  const jacket = StrikerShop.ITEM['leather-brown'];
  assert(StrikerShop.buy(career, jacket).ok);
  assert.equal(career.life.outfit.top, 'leather-brown', 'clothes are worn when bought');
  assert(StrikerShop.styleScore(career) > style);
  assert.equal(StrikerShop.buy(career, jacket).ok, false, 'no buying twice');
  const vest = StrikerShop.ITEM['gps-vest'];
  StrikerShop.buy(career, vest);
  assert.equal(Striker.effects(career).xpBoost, .03, 'gear bonuses count once owned');
  StrikerShop.buy(career, StrikerShop.ITEM['phone-pro']);
  assert.equal(career.life.phone, 'pro');
  assert(StrikerShop.owns(career, StrikerShop.ITEM['phone-smart']), 'a better phone covers the lesser ones');
  StrikerShop.buy(career, StrikerShop.ITEM['car-coupe']);
  assert.deepEqual(career.life.cars, ['car-coupe']);
  assert.equal(career.life.car, 'car-coupe');
  const food = StrikerShop.itemsFor('restaurant', 'mains', 'ITA');
  assert.equal(food.length, 4);
  assert.equal(food[0].name, 'Pasta al Pomodoro');
  const meal = StrikerShop.buy(career, food[0]);
  assert(meal.ok && meal.use.energy > 0 && meal.minutes === 60);
  assert.equal(StrikerShop.blockReason(career, StrikerShop.ITEM['rent-1']), 'Academy players live in club digs');
  Striker.joinClub(career, 'ITA0');
  assert(StrikerShop.buy(career, StrikerShop.ITEM['rent-2']).ok);
  assert.equal(StrikerShop.homeOf(career).name, 'Townhouse');
  assert.equal(Striker.maxEnergy(career), 110, 'a better home means more energy');
  const poor = newPlayer();
  assert.equal(StrikerShop.buy(poor, StrikerShop.ITEM['car-super']).text, 'Not enough money');
  assert.equal(StrikerShop.deposit(poor, 10000), 600, 'deposits stop at what you have');
  assert.equal(poor.money, 0);
  assert.equal(StrikerShop.withdraw(poor, 100), 100);
  assert.equal(StrikerShop.signAgent(poor, 'super'), false, 'the super-agency needs reputation and a fee');
  assert(StrikerShop.signAgent(poor, 'rookie'));
  assert.equal(Striker.effects(poor).wageBoost, .05);
  assert.equal(StrikerShop.money(1250000), '€1.25M');
  assert.equal(StrikerShop.money(-1500), '−€1,500');
});

test('Football Striker height shapes the player and replayed lessons only give a little XP', () => {
  const short = Striker.newCareer({ name: 'S', country: 'ENG', position: 'CM', look: { height: 'Short' } });
  const tall = Striker.newCareer({ name: 'T', country: 'ENG', position: 'CM', look: { height: 'Tall' } });
  assert(short.stats.agility > tall.stats.agility && tall.stats.strength > short.stats.strength);
  const career = newPlayer();
  const first = Striker.applyLesson(career, 'beckham', 1, 2);
  assert.equal(first.xp, 30 + 15 + 20);
  const replay = Striker.applyLesson(career, 'beckham', 1, 1);
  assert.equal(replay.xp, 10);
});

test('Football Striker upgrades version 1 and 2 saves to real clubs and the new trees', () => {
  const old = newPlayer('JPN', 'CB');
  old.v = 1; delete old.world; delete old.money; delete old.form; delete old.boots; delete old.life; old.sessions = 2;
  old.unlocked['perk:organiser'] = true; old.sp = 0;
  const upgraded = Striker.validate(JSON.stringify(old));
  assert.equal(upgraded.v, 3);
  assert.equal(upgraded.world.city, 'tokyo');
  assert.equal(upgraded.money, 600);
  assert.equal(upgraded.look.height, 'Average');
  assert.equal(upgraded.life.phone, 'basic');
  assert.equal(upgraded.unlocked['perk:organiser'], undefined, 'skills that no longer exist are refunded');
  assert.equal(upgraded.sp, 1);
  assert.equal(upgraded.league.teams[0].name, 'FC Tokyo U18');
  const pro = newPlayer('ENG', 'ST');
  Striker.joinClub(pro, 'ENG3');
  pro.v = 2; delete pro.life; pro.week = 4;
  const v3 = Striker.validate(JSON.stringify(pro));
  assert.equal(v3.v, 3);
  assert.equal(v3.league.teams.length, 10);
  assert.equal(Striker.standings(v3.league).reduce((n, row) => n + row.p, 0), 6 * 10, 'the rounds of weeks 1 to 3 are simulated');
  assert.equal(v3.league.next, 6);
  const broken = newPlayer(); broken.world.city = 'atlantis';
  assert.equal(Striker.validate(JSON.stringify(broken)), null);
});

// Football Striker drills and match engine, with the browser-only helpers stubbed.
function strikerSandbox() {
  global.StrikerArt = { C: {} }; global.StrikerFont = { measure: () => 10 }; global.OGAudio = { play() {} };
  global.OG = { reducedMotion: { matches: true } };
  global.StrikerWorld = { randomLook: () => ({ skin: 0, hair: 0, hairColor: 0, boots: 0 }) };
  delete require.cache[require.resolve('../football-striker/drills.js')];
  delete require.cache[require.resolve('../football-striker/matchplay.js')];
  return { Drills: require('../football-striker/drills.js'), Match: require('../football-striker/matchplay.js') };
}
const stats = v => Object.fromEntries(Striker.ALL_SUBS.map(k => [k, v]));
function withRandom(value, fn) { const real = Math.random; Math.random = () => value; try { return fn(); } finally { Math.random = real; } }

test('Crossing: a ring shown green is won by a teammate, and waiting too long gets the cross blocked', () => {
  const { Drills } = strikerSandbox();
  withRandom(.5, () => {
    const cfg = () => ({ mode: 'moment', d: .3, s: stats(.6), fx: {}, side: 'left', mentor: { nick: '' }, look: {}, kit: ['#000', '#fff'] });
    const drill = Drills.create('cross', cfg());
    drill.begin();
    let crossed = false;
    for (let frame = 0; frame < 600 && drill.phase === 'play'; frame++) {
      if (!crossed && drill.state === 'run' && frame % 3 === 0) {
        for (const r of drill.runners) {
          drill.aim = { x: Math.max(130, Math.min(510, r.x + r.vx * .8)), y: Math.max(58, Math.min(220, r.y + r.vy * .8)) };
          if (drill.good('whip')) { drill.deliver('whip'); crossed = true; break; }
        }
      }
      drill.update(1 / 30, { held: {} });
    }
    assert.ok(crossed, 'the hint finds a spot where a whipped cross would work');
    assert.ok(['goal', 'saved', 'over'].includes(drill.last), `the predicted runner wins the ball (${drill.last})`);
    assert.equal(drill.result.success, true);
    const idle = Drills.create('cross', cfg());
    idle.begin();
    for (let frame = 0; frame < 900 && idle.phase === 'play'; frame++) idle.update(1 / 30, { held: {} });
    assert.equal(idle.last, 'blocked', 'the full-back blocks a cross that never comes');
    assert.equal(idle.result.success, false);
  });
});

test('Take-on: running straight into a set defender loses the ball; a landed skill move gets you through', () => {
  const { Drills } = strikerSandbox();
  const make = () => { const d = Drills.create('takeon', { mode: 'moment', d: .3, s: stats(.5), fx: {}, moves: [{ name: 'Step Over', stars: 2 }], look: {}, kit: ['#000', '#fff'] }); d.begin(); return d; };
  withRandom(0, () => {
    const d = make();
    for (let frame = 0; frame < 400 && d.phase === 'play'; frame++) d.update(1 / 30, { held: { up: true } });
    assert.equal(d.result.success, false, 'a set defender wins the collision');
  });
  withRandom(.01, () => {
    const d = make();
    let used = false;
    for (let frame = 0; frame < 400 && d.phase === 'play'; frame++) {
      const gap = Math.hypot(d.def.x - d.me.x, d.def.y - d.me.y);
      if (!used && gap < 50) { d.key(1); used = true; }
      d.update(1 / 30, { held: used ? { up: true, right: true, run: true } : { up: true } });
    }
    assert.ok(used);
    assert.equal(d.result.success, true, 'the skill move leaves him for dead');
    assert.equal(d.result.move, 'Step Over');
    assert.ok(d.result.bonus.keeper > .1 && d.result.bonus.aim > .1, 'a skill move sets up a better shot');
  });
});

test('Match dribbling: the ball turns with you, and sprinting knocks it further ahead', () => {
  const { Match } = strikerSandbox();
  Match.init({ L: Striker, announce() {}, equippedAcc: () => ({}), career: () => ({ look: {} }) });
  const career = Striker.newCareer({ name: 'Dribble Test', country: 'ENG', position: 'ST' });
  const plan = Striker.planMatch(career, Striker.fixture(career)); plan.role = 'Starter';
  const m = Match.create({ plan, career, kitUs: ['#2f6b5e', '#f4f2e8'], difficulty: 'normal', nation: ['#fff', '#000'] });
  m.phase = 'live';
  for (const p of m.players) if (p.team === 1) { p.x = 9999; p.stun = 99; } // nobody to tackle
  m.me.x = 300; m.me.y = 200; m.ball.owner = m.me;
  for (let i = 0; i < 30; i++) Match.update(m, 1 / 60, { x: .6, y: .6 });
  assert.ok(m.ball.x > m.me.x + 2 && m.ball.y > m.me.y + 2, 'running down and right, the ball is down and right of you');
  const jog = m.me.off;
  for (let i = 0; i < 40; i++) Match.update(m, 1 / 60, { x: .71, y: .71, sprint: true });
  assert.ok(m.me.off > jog + 2, `sprinting knocks the ball further ahead (${jog.toFixed(1)} → ${m.me.off.toFixed(1)})`);
});

test('Dribbling course: steering through the gates and lanes and cutting past defenders beats sprinting straight up the middle', () => {
  const { Drills } = strikerSandbox();
  const real = Math.random;
  for (const seed of [3, 11, 29]) {
    const runCourse = careful => {
      Math.random = seeded(seed);
      const d = Drills.create('slalom', { d: 0, tier: 1, s: stats(.6), fx: {}, mentor: { nick: '' }, look: {}, kit: ['#000', '#fff'] });
      d.begin();
      let cut = 0;
      for (let frame = 0; frame < 3000 && d.phase === 'play'; frame++) {
        const b = d.ball(), held = {};
        const next = d.items.find(it => !it.done && (it.type === 'lane' ? it.d2 : it.d) > b.d - 2);
        if (!careful) held.up = true;
        else if (next) {
          if (next.type === 'gate') d.target = next.c;
          else if (next.type === 'lane') { const k = Math.max(next.d, Math.min(next.d2, b.d + 20)); d.target = next.c + next.bend * Math.sin(Math.max(0, Math.min(1, (k - next.d) / (next.d2 - next.d))) * Math.PI * 1.5); held.down = true; }
          else if (next.type === 'def') { const ahead = next.d - b.d; if (ahead < 55 && !cut) cut = 1; d.target = cut ? (cut++ < 11 ? d.x - 80 : next.x + 40) : next.x - 30; }
          if (next.type !== 'def') cut = 0;
        }
        d.update(1 / 60, { held });
      }
      return d;
    };
    let careful, reckless;
    try { careful = runCourse(true); reckless = runCourse(false); } finally { Math.random = real; }
    assert.ok(careful.result && reckless.result, 'both runs finish the course');
    assert.ok(careful.result.medal >= 2, `a careful run earns silver or better (${careful.result.summary}; ${careful.result.detail})`);
    assert.ok(careful.points > reckless.points + 5, `careful ${careful.points} vs reckless ${reckless.points} (seed ${seed})`);
  }
});

test('Joga Bonito: the right trick at the gold ring beats the defender; too early, too late or the wrong trick fails', () => {
  const { Drills } = strikerSandbox();
  withRandom(.5, () => {
    const make = moves => { const d = Drills.create('combo', { d: 0, tier: 1, s: stats(.5), fx: {}, moves: moves || [], mentor: { nick: '' } }); d.begin(); return d; };
    const until = (d, test) => { for (let i = 0; i < 900 && !test(); i++) d.update(1 / 60); };
    const answer = { slide: 'flick', lunge: 'cut', block: 'nutmeg', charge: 'spin' };
    const good = make([{ id: 'rainbow', name: 'Rainbow Flick', stars: 5 }]);
    until(good, () => good.def.delay <= 0 && good.gap() <= 37);
    const kind = good.def.kind;
    good.trick(answer[kind]);
    assert.equal(good.state, 'success'); assert.equal(good.perfect, 1, 'answered in the gold band');
    assert.ok(good.points >= 170, `the right trick, perfectly timed, scores in full (${good.points})`);
    const early = make();
    until(early, () => early.def.delay <= 0);
    early.trick(answer[early.def.kind]);
    assert.deepEqual(early.log, ['early'], 'answering before he commits is read');
    const wrong = make();
    until(wrong, () => wrong.def.delay <= 0 && wrong.gap() <= 37);
    wrong.trick(Object.values(answer).find(t => t !== answer[wrong.def.kind]));
    assert.deepEqual(wrong.log, ['wrong']);
    const late = make();
    until(late, () => late.state !== 'wait');
    assert.deepEqual(late.log, ['late'], 'waiting too long gets you tackled');
    assert.equal(Drills.trickOf('rainbow').label, 'FLICK'); assert.equal(Drills.trickOf('elastico').beats, 'lunge');
  });
});

test('Shooting: a placed shot in the corner scores, one at the keeper is saved, too much power skies it, a chip beats a rushing keeper', () => {
  const { Drills } = strikerSandbox();
  withRandom(.5, () => {
    const d = Drills.create('finishing', { d: 0, tier: 1, variant: 'finishing', s: stats(.7), fx: {}, mentor: { nick: '' } });
    d.begin();
    const take = (type, x, y, charge) => {
      d.key(['place', 'power', 'chip'].indexOf(type) + 1);
      d.aim = { x, y };
      for (let i = 0; i < 200 && d.charge < charge; i++) d.update(1 / 60, { held: { shoot: true } });
      d.update(1 / 60, { held: {} });
      const before = d.log.length;
      for (let i = 0; i < 400 && d.log.length === before; i++) d.update(1 / 60, { held: {} });
      const scored = d.log[d.log.length - 1], text = d.msg.text;
      for (let i = 0; i < 200 && d.state === 'after'; i++) d.update(1 / 60, { held: {} });
      return { scored, text };
    };
    assert.equal(d.scene.label, 'Edge of the box');
    let r = take('place', 186, 90, .62);
    assert.equal(r.scored, true, `top corner: ${r.text}`);
    r = take('place', d.keeperX, 150, .62);
    assert.equal(r.scored, false, 'straight at the keeper is saved'); assert.equal(r.text, 'Saved!');
    r = take('power', 320, 80, 1);
    assert.equal(r.text, 'Over the bar', 'too much power skies it');
    r = take('place', 300, 120, .62);
    d.shot = 3; d.reset();
    assert.match(d.scene.label, /rushes out/);
    r = take('chip', 210, 84, .5);
    assert.equal(r.scored, true, `chip over the rushing keeper: ${r.text}`);
  });
});

test('Side games: a first silver and a first gold each raise the stat once; repeat plays the same day earn half XP; old saves migrate', () => {
  const career = newPlayer();
  assert.deepEqual(career.life.games, {});
  assert.deepEqual(career.life.stickers, {});
  const base = career.stats.ballControl;
  let r = Striker.sideGame(career, 'keepy', { medal: 1, best: 20 }, true);
  assert.equal(r.stat, 0, 'bronze does not raise the stat');
  assert.equal(r.xp, 10); assert.equal(r.newBest, true);
  r = Striker.sideGame(career, 'keepy', { medal: 2, best: 30 }, false);
  assert.equal(r.stat, 1, 'first silver raises ball control');
  assert.equal(r.xp, 8, 'second play of the day earns half');
  r = Striker.sideGame(career, 'keepy', { medal: 2, best: 25 }, false);
  assert.equal(r.stat, 0, 'a second silver does not'); assert.equal(r.newBest, false); assert.equal(r.best, 30);
  r = Striker.sideGame(career, 'keepy', { medal: 3, best: 70 }, true);
  assert.equal(r.stat, 1, 'first gold raises it again');
  assert.equal(career.stats.ballControl, base + 2);
  assert.deepEqual(career.life.games.keepy, { plays: 4, best: 70, medal: 3 });
  const jump = newPlayer();
  r = Striker.sideGame(jump, 'crossbar', { medal: 3, best: 12 }, true);
  assert.equal(r.stat, 2, 'gold straight away counts both steps');
  const old = newPlayer();
  delete old.life.games; delete old.life.stickers; delete old.life.runs;
  const loaded = Striker.validate(JSON.parse(JSON.stringify(old)));
  assert.deepEqual([loaded.life.games, loaded.life.stickers, loaded.life.runs], [{}, {}, {}], 'an old save gains the new records');
});

function minigameSandbox() {
  const { Drills } = strikerSandbox();
  global.StrikerDrills = Drills;
  delete require.cache[require.resolve('../football-striker/minigames.js')];
  return require('../football-striker/minigames.js');
}
const gameCfg = (extra = {}) => ({ d: .3, s: stats(.6), look: {}, kit: ['#000', '#fff'], ...extra });

test('Keepy-uppy: a clean touch under the ball scores and keeps it up; missing it drops it and resets the run', () => {
  const MG = minigameSandbox();
  withRandom(.5, () => {
    const k = MG.create('keepy', gameCfg());
    k.begin();
    for (let i = 0; i < 60 && k.state !== 'live'; i++) k.update(1 / 60, { held: {} });
    assert.equal(k.state, 'live');
    // Let the ball fall into the foot zone, right in front of the player, then touch.
    for (let i = 0; i < 120 && 272 - k.ball.y > 16; i++) k.update(1 / 60, { held: {} });
    k.x = k.ball.x;
    assert.equal(k.touch(false), true);
    assert.equal(k.pts, 2, 'a clean foot touch is worth 2'); assert.equal(k.combo, 1);
    assert.ok(k.ball.vy < 0, 'the ball goes back up');
    // Walk away and let it drop.
    k.x = 560;
    for (let i = 0; i < 240 && k.state === 'live'; i++) k.update(1 / 60, { held: {} });
    assert.equal(k.state, 'drop'); assert.equal(k.combo, 0); assert.equal(k.drops, 1);
    // Time runs out and a medal is given by points.
    k.pts = 70; k.left = .01;
    k.update(1 / 60, { held: {} });
    assert.equal(k.result.medal, 3); assert.equal(k.result.best, 70);
  });
});

test('Crossbar challenge: ringing the bar scores, the corner most; the net and over the bar score nothing', () => {
  const MG = minigameSandbox();
  const c = MG.create('crossbar', gameCfg());
  c.begin();
  const shoot = (tx, ty) => { c.tx = tx; c.ty = ty; c.resolve(); return c.kind; };
  assert.equal(shoot(320, 150), 'bar'); assert.equal(c.pts, 3, 'dead centre is 3');
  assert.equal(shoot(205, 148), 'bar'); assert.equal(c.pts, 7, 'the corner by a post is 4');
  assert.equal(shoot(380, 152), 'bar'); assert.equal(c.pts, 9, 'elsewhere on the bar is 2');
  assert.equal(shoot(200, 200), 'post'); assert.equal(c.pts, 10);
  assert.equal(shoot(320, 200), 'net'); assert.equal(shoot(320, 120), 'miss'); assert.equal(shoot(480, 200), 'miss');
  assert.equal(c.pts, 10);
  // Stopping the markers: the first press fixes the line, the second the height.
  const d = MG.create('crossbar', gameCfg()); d.begin();
  d.update(.3); d.act(); assert.equal(d.state, 'aimY');
  d.update(.2); d.act(); assert.equal(d.state, 'runup');
  assert.equal(d.wind, 0, 'the first shot is calm');
});

test('Football tennis: a ball that bounces twice on one side or fails to cross the net loses the point', () => {
  const MG = minigameSandbox();
  withRandom(.5, () => {
    const v = MG.create('volley', gameCfg({ court: 'beach' }));
    v.begin();
    for (let i = 0; i < 80 && v.state !== 'rally'; i++) v.update(1 / 60, { held: {} });
    assert.equal(v.state, 'rally');
    // The opponent plays it onto my side and I never touch it.
    Object.assign(v.ball, { x: 200, y: 200, vx: 0, vy: 0 }); v.last = 'ai'; v.bounces = 0; v.me.x = 60;
    for (let i = 0; i < 400 && v.state === 'rally'; i++) v.update(1 / 60, { held: {} });
    assert.deepEqual(v.score, { me: 0, ai: 1 }); assert.match(v.msg.text, /Two bounces/);
    // My touch that drops on my own side.
    v.state = 'rally'; Object.assign(v.ball, { x: 200, y: 240, vx: 0, vy: 0 }); v.last = 'me'; v.bounces = 0;
    for (let i = 0; i < 60 && v.state === 'rally'; i++) v.update(1 / 60, { held: {} });
    assert.deepEqual(v.score, { me: 0, ai: 2 }); assert.match(v.msg.text, /Not over/);
    // A touch played from a good height clears the net.
    v.state = 'rally'; Object.assign(v.ball, { x: 150, y: 240, vx: 0, vy: 0 }); v.last = 'ai'; v.me.x = 150;
    assert.equal(v.touch(), true);
    let crossed = false;
    for (let i = 0; i < 200 && v.state === 'rally' && !crossed; i++) { v.update(1 / 60, { held: {} }); crossed = v.ball.x > 320; }
    assert.ok(crossed, 'the ball goes over the net');
    v.score = { me: 4, ai: 1 }; v.point('me', 'Test');
    assert.equal(v.result.medal, 3, 'winning by three is gold'); assert.equal(v.result.best, 4);
  });
});

test('Two matches a week: joining mid-week keeps the midweek game played, and older saves gain midweek rounds', () => {
  // Signing on Thursday after playing Wednesday's game: the new club's midweek round is already played.
  const mover = newPlayer('ENG', 'ST');
  const play = () => Striker.finishMatch(mover, Striker.planMatch(mover, Striker.fixture(mover), seeded(2)), { goals: 0, assists: 0, stops: 0, misses: 0, for: 1, against: 0 }, seeded(3));
  play(); play(); Striker.advanceWeek(mover, seeded(1)); play();
  assert.equal(Striker.matchSlot(mover), 'weekend');
  Striker.joinClub(mover, 'ENG2', seeded(4));
  assert.equal(mover.league.next, 3, 'weeks 1 and the midweek of week 2 are played');
  assert.equal(Striker.matchSlot(mover), 'weekend');
  // A save from before: eighteen rounds, one a week, now on Monday of week 5.
  const old = newPlayer('ENG', 'ST');
  Striker.joinClub(old, 'ENG3');
  const lg = old.league;
  lg.fixtures = Striker.roundRobin(10); delete lg.plan; delete lg.next;
  old.week = 5; old.world.day = 1;
  for (let round = 0; round < 4; round++) for (const [h, a] of lg.fixtures[round]) lg.results.push({ week: round + 1, home: lg.teams[h].id, away: lg.teams[a].id, hg: 1, ag: 0 });
  let up = Striker.validate(JSON.stringify(old));
  assert.equal(Striker.seasonLength(up), 18, 'the season keeps its weeks');
  assert.equal(up.league.next, 4);
  assert.deepEqual(up.league.plan.slice(3, 6), [[3], [4, 5], [6, 7]]);
  assert.equal(up.league.fixtures.length, 4 + 14 * 2);
  assert.equal(Striker.matchSlot(up), 'mid');
  assert.equal(up.league.results[0].round, 1, 'old results are numbered by round');
  // The same save on Friday: this week's midweek has gone, so only the weekend game is left.
  old.world.day = 5;
  up = Striker.validate(JSON.stringify(old));
  assert.deepEqual(up.league.plan[4], [4]);
  assert.equal(Striker.matchSlot(up), 'weekend');
  assert.equal(up.league.fixtures.length, 4 + 1 + 13 * 2);
});

test('Cups: real domestic cups with outside clubs, ties settled on penalties, a trophy for the winner', () => {
  const youth = newPlayer('SEN', 'ST');
  assert.equal(youth.cup.name, 'Senegal U18 Cup');
  assert.equal(youth.cup.teams.length, 8);
  assert.deepEqual(youth.cup.rounds.map(r => r.name), ['Quarter-final', 'Semi-final', 'Final']);
  for (const r of youth.cup.rounds) assert(!Striker.intlWeeks(youth).includes(r.week), 'cup weeks avoid international weeks');
  const career = newPlayer('ENG', 'ST');
  Striker.joinClub(career, 'ENG7', seeded(1));
  const cup = career.cup;
  assert.equal(cup.name, 'FA Cup');
  assert.equal(cup.teams.length, 16);
  assert(cup.teams.some(t => t.name === 'Wrexham'), 'clubs from outside the league take part');
  const leagueLow = Math.min(...career.league.teams.map(t => t.rating));
  assert(cup.teams.filter(t => !career.league.teams.some(l => l.id === t.id)).every(t => t.rating < leagueLow), 'and are rated below it');
  assert.deepEqual(cup.rounds.map(r => r.week), [2, 8, 12, 18]);
  assert.equal(new Set(cup.rounds[0].ties.flat()).size, 16, 'everyone is drawn once');
  // Every shootout has a winner.
  const rng = seeded(9);
  for (let i = 0; i < 300; i++) { const [a, b] = Striker.shootout(rng); assert.notEqual(a, b); assert(Math.max(a, b) <= 5 || Math.abs(a - b) === 1, `${a}–${b}`); }
  // A level tie goes to penalties; win them all and lift the cup.
  const pick = seeded(3);
  let ties = 0, wonOnPens = 0, prizes = 0;
  for (let k = 0; k < 4; k++) {
    const fx = Striker.cupTie(career);
    assert.equal(fx.round, k);
    if (k === 0) assert.equal(Striker.planMatch(career, { ...fx, us: { ...fx.us, rating: 99 } }, pick).role, 'Rotation', 'cup ties give squad players a start');
    const plan = Striker.planMatch(career, fx, pick);
    let r;
    for (let tries = 0; tries < 40; tries++) {
      const copy = JSON.parse(JSON.stringify(career));
      r = Striker.finishMatch(copy, plan, { goals: 0, assists: 0, stops: 0, misses: 0, for: 1, against: 1 }, seeded(100 + tries));
      if (r.cup.through) { Object.assign(career, copy); break; }
    }
    assert(r.cup.pens && r.cup.pens[0] > r.cup.pens[1], 'won on penalties');
    ties++; wonOnPens++; prizes += r.bonus;
    if (k < 3) assert.equal(r.cup.next, career.cup.rounds[k + 1].name);
  }
  assert.equal(ties, 4);
  assert(career.cup.won && prizes > 0);
  assert.deepEqual(career.trophies, ['FA Cup 2026/27']);
  assert.equal(Striker.cupStatus(career), 'Winners');
  assert.equal(career.cup.winner, career.cup.teams.findIndex(t => t.id === career.club));
});

test('Cups: missing a tie plays it without you, rounds you are out of are played as the weeks pass, and moving clubs mid-season', () => {
  const career = newPlayer('ESP', 'ST');
  Striker.joinClub(career, 'ESP9', seeded(1));
  const rep = career.rep = 50, form = career.form;
  const missed = Striker.missCup(career, seeded(2));
  assert(missed && Number.isInteger(missed.for));
  assert.equal(career.rep, rep - 8); assert.equal(career.form, form - 15);
  assert(career.cup.rounds[0].res, 'the whole round is played');
  // Out or not, by the end of the season every round is played and the cup has a winner.
  career.cup.out = career.cup.out || 'Round of 16';
  for (let week = 1; week <= 18; week++) { career.league.next = career.league.plan[week - 1].slice(-1)[0] + 1; Striker.advanceWeek(career, seeded(week)); }
  assert(career.cup.rounds.every(r => r.res), 'all rounds played');
  assert(Number.isInteger(career.cup.winner));
  // Played a cup tie, then signed elsewhere mid-season: cup-tied.
  const mover = newPlayer('ENG', 'ST');
  Striker.joinClub(mover, 'ENG8', seeded(3));
  mover.week = 3; mover.league.next = 4;
  const fx = Striker.cupTie(mover);
  Striker.finishMatch(mover, Striker.planMatch(mover, fx, seeded(4)), { goals: 0, assists: 0, stops: 0, misses: 0, for: 3, against: 0 }, seeded(5));
  assert.equal(mover.cup.apps, 1);
  mover.week = 10;
  Striker.joinClub(mover, 'GER0', seeded(6));
  assert.equal(mover.cup.tied, true);
  assert.equal(mover.cup.name, 'FA Cup', 'the old cup stays, marked cup-tied');
  assert.equal(Striker.cupTie(mover), null);
  // Not played in the cup yet: the new club's cup, squeezed into the weeks left.
  const fresh = newPlayer('ENG', 'ST');
  Striker.joinClub(fresh, 'ENG8', seeded(7));
  fresh.week = 10;
  Striker.joinClub(fresh, 'ITA0', seeded(8));
  assert.equal(fresh.cup.name, 'Coppa Italia');
  assert(fresh.cup.rounds.every(r => r.week >= 10 && r.week <= 18));
  // A save from before the cup gets one for the weeks left, or none if too few are left.
  const old = newPlayer('FRA', 'ST');
  Striker.joinClub(old, 'FRA0', seeded(9));
  delete old.cup; old.week = 6; old.world.day = 2;
  let up = Striker.validate(JSON.stringify(old));
  assert.equal(up.cup.name, 'Coupe de France');
  assert.equal(up.cup.rounds[0].week, 6);
  delete old.cup; old.week = 17;
  up = Striker.validate(JSON.stringify(old));
  assert.equal(up.cup, null, 'too late in the season for a cup');
});

test('Champions League: the top clubs qualify, a league phase against two clubs from each pot, two-legged knockouts and a trophy', () => {
  assert.equal(newPlayer('ENG', 'ST').euro, null, 'youth players are not in it');
  const career = newPlayer('ENG', 'ST');
  Striker.joinClub(career, 'ENG0', seeded(1));
  const euro = career.euro;
  assert.equal(euro.name, 'Champions League');
  assert.equal(euro.teams.length, 18);
  const count = id => euro.teams.filter(t => t.nat === id).length;
  assert.deepEqual(['ENG', 'ESP', 'ITA', 'GER', 'FRA', 'POR', 'NED'].map(count), [3, 3, 3, 3, 2, 2, 2]);
  assert.deepEqual(euro.days.map(d => d.week), [3, 4, 6, 7, 9, 10, 11, 14, 15, 16, 17]);
  for (const d of euro.days) assert(!career.cup.rounds.some(r => r.week === d.week) && !Striker.intlWeeks(career).includes(d.week), 'clear of cup ties and internationals');
  // Each club: six different opponents, two from each pot, three at home; once a matchday.
  const pot = i => Math.floor([...euro.teams.keys()].sort((a, b) => euro.teams[b].rating - euro.teams[a].rating || a - b).indexOf(i) / 6);
  const phase = euro.days.filter(d => d.stage < 0);
  assert.equal(phase.length, 6);
  for (const d of phase) assert.equal(new Set(d.fx.flat()).size, 18);
  euro.teams.forEach((t, i) => {
    const games = phase.flatMap(d => d.fx.filter(p => p.includes(i)));
    const opps = games.map(([h, a]) => h === i ? a : h);
    assert.equal(new Set(opps).size, 6);
    assert.equal(games.filter(([h]) => h === i).length, 3);
    assert.deepEqual([0, 1, 2].map(p => opps.filter(o => pot(o) === p).length), [2, 2, 2]);
  });
  assert.equal(Striker.euroWeek(career, 3), true);
  assert.equal(Striker.euroWeek(career, 2), false);
  assert.equal(Striker.euroFixture(career).code, 'MD1');
  // Win the league phase, then draw 1–1 in every knockout leg and win on penalties.
  const sp = career.sp, progress = [];
  for (let n = 0; n < 11; n++) {
    const fx = Striker.euroFixture(career);
    assert(fx, `match ${n + 1}`);
    const plan = Striker.planMatch(career, fx, seeded(n));
    if (fx.stage.startsWith('League phase')) { const r = Striker.finishMatch(career, plan, { goals: 1, assists: 0, stops: 0, misses: 0, for: 2, against: 1 }, seeded(n)); if (r.euro.progress) progress.push(r.euro.progress); continue; }
    let r;
    for (let tries = 0; tries < 60; tries++) {
      const copy = JSON.parse(JSON.stringify(career));
      r = Striker.finishMatch(copy, plan, { goals: 0, assists: 0, stops: 0, misses: 0, for: 1, against: 1 }, seeded(200 + tries));
      if (fx.leg === 1 || r.euro.progress !== 'out') { Object.assign(career, copy); break; }
    }
    if (fx.leg === 1) { assert.equal(r.euro.progress, null, 'nothing is settled after a first leg'); continue; }
    assert.deepEqual(r.euro.agg, fx.final ? [1, 1] : [2, 2]);
    assert(r.euro.pens[0] > r.euro.pens[1], 'won on penalties');
    progress.push(r.euro.progress);
  }
  assert.deepEqual(progress, ['qualified', 'through', 'through', 'won']);
  assert.deepEqual(career.trophies, ['Champions League 2026/27']);
  assert.equal(Striker.euroStatus(career), 'Winners');
  assert.equal(career.sp - sp >= 3, true);
  assert.equal(career.euro.apps, 11);
  // At the end of the season the top three, and the holders, are in next season's.
  career.week = 19;
  const sum = Striker.endSeason(career, seeded(5));
  assert.deepEqual(career.qualified.clubs, sum.table.slice(0, 3).map(r => r.team.id));
  assert.equal(career.qualified.holder, 'ENG0');
  Striker.startSeason(career);
  assert.equal(career.euro.season, 2);
  assert(career.euro.teams.some(t => t.id === 'ENG0'), 'holders defend it');
  for (const id of career.qualified.clubs.filter(id => id !== 'ENG0').slice(0, 2)) assert(career.euro.teams.some(t => t.id === id));
  // Not in the top clubs: not in it, with a message saying how to get there.
  const villa = newPlayer('ENG', 'ST');
  Striker.joinClub(villa, 'ENG7', seeded(2));
  assert.equal(Striker.euroStatus(villa), 'Not in it');
  assert.equal(Striker.euroFixture(villa), null);
  assert(villa.inbox.some(m => m.title === 'No Champions League this season' && m.body.includes('top 3')));
});

test('Champions League: the other continents, missed matches, moving mid-season and older saves', () => {
  const brazil = newPlayer('BRA', 'ST');
  Striker.joinClub(brazil, 'BRA0', seeded(1));
  assert.equal(brazil.euro.name, 'Copa Libertadores');
  assert.equal(brazil.euro.teams.length, 16);
  assert.equal(brazil.euro.groups.length, 4);
  assert.equal(brazil.euro.teams.filter(t => t.nat === 'BRA').length, 5);
  for (const g of brazil.euro.groups) assert.equal(brazil.euro.days.filter(d => d.stage < 0).flatMap(d => d.fx).filter(([h, a]) => g.includes(h) && g.includes(a)).length, 12, 'home and away in the group');
  const usa = newPlayer('USA', 'ST');
  Striker.joinClub(usa, 'USA0', seeded(2));
  assert.equal(usa.euro.name, 'CONCACAF Champions Cup');
  assert.deepEqual(usa.euro.ko.map(r => r.name), ['Round of 16', 'Quarter-final', 'Semi-final', 'Final']);
  assert.equal(usa.euro.ko[0].ties.length, 8);
  assert.deepEqual(usa.euro.days.map(d => d.week), [9, 10, 11, 14, 15, 16, 17]);
  const japan = newPlayer('JPN', 'ST');
  Striker.joinClub(japan, 'JPN0', seeded(3));
  assert.equal(japan.euro.name, 'AFC Champions League Elite');
  assert.deepEqual(japan.euro.ko.map(r => r.legs), [1, 1, 1], 'one-off finals');
  // Missing a match costs reputation and form; by the end of the season everything is played.
  const career = newPlayer('ESP', 'ST');
  Striker.joinClub(career, 'ESP0', seeded(4));
  const rep = career.rep = 50, form = career.form;
  const missed = Striker.missEuro(career, seeded(5));
  assert(missed && Number.isInteger(missed.for));
  assert.equal(career.rep, rep - 8); assert.equal(career.form, form - 15);
  for (let week = 1; week <= 18; week++) { career.league.next = career.league.plan[week - 1].slice(-1)[0] + 1; Striker.advanceWeek(career, seeded(week)); }
  assert(career.euro.days.every(d => d.res), 'every matchday played');
  assert(Number.isInteger(career.euro.winner));
  // Moving to another continent mid-season: its competition, with the weeks gone played.
  const mover = newPlayer('ENG', 'ST');
  Striker.joinClub(mover, 'ENG0', seeded(6));
  mover.week = 10; mover.league.next = 18; mover.world.day = 1;
  Striker.joinClub(mover, 'USA0', seeded(7));
  assert.equal(mover.euro.name, 'CONCACAF Champions Cup');
  assert(mover.euro.days.filter(d => d.week < 10).every(d => d.res) && mover.euro.days.filter(d => d.week >= 10).every(d => !d.res));
  // Moving to a club in it, in a week with its cup tie too: rested for the league midweek match.
  const inter = newPlayer('ENG', 'ST');
  Striker.joinClub(inter, 'ENG8', seeded(8));
  inter.week = 10; inter.league.next = 18; inter.world.day = 1;
  Striker.joinClub(inter, 'ITA0', seeded(9));
  assert.equal(inter.cup.name, 'Coppa Italia');
  assert.equal(Striker.euroWeek(inter), true);
  assert.equal(Striker.cupTie(inter).week, 10);
  assert.equal(Striker.matchSlot(inter), 'weekend', 'the midweek league match was played without you');
  assert.equal(inter.inbox[0].title === 'Rested this midweek' || inter.inbox.some(m => m.title === 'Rested this midweek'), true);
  // A save from before: this season's, fitted around its cup, with the weeks gone played.
  const old = newPlayer('ENG', 'ST');
  Striker.joinClub(old, 'ENG1', seeded(10));
  delete old.euro; delete old.cup; old.week = 6; old.world.day = 2; old.league.next = 10;
  let up = Striker.validate(JSON.stringify(old));
  assert.deepEqual(up.cup.rounds.map(r => r.week), [6, 10, 14, 18]);
  assert.equal(up.euro.days.length, 11);
  for (const d of up.euro.days) assert(!up.cup.rounds.some(r => r.week === d.week));
  assert(up.euro.days.filter(d => d.week < 6).every(d => d.res) && up.euro.days.filter(d => d.week >= 6).every(d => !d.res));
  assert.equal(up.rep, old.rep, 'no penalty for matchdays before the update');
  old.week = 19;
  up = Striker.validate(JSON.stringify(old));
  assert.equal(up.euro, null, 'none once the season is over');
});

test('Contract talks: any club at any time, counter-offers, deals at the window, renewals and older saves', () => {
  const career = newPlayer('ENG', 'ST');
  for (const key of Object.keys(career.stats)) career.stats[key] += 10;
  assert.equal(Striker.transferWindow(career), 'before');
  const keen = Striker.interestedClubs(career);
  assert(keen.length >= 3 && keen.every(row => row.level !== 'no'), 'clubs are interested in week 1');
  const rank = { keen: 3, interested: 2, doubtful: 1 };
  assert(keen.every((row, i) => i === 0 || rank[keen[i - 1].level] > rank[row.level] || (rank[keen[i - 1].level] === rank[row.level] && Striker.clubRating(Striker.CLUBS[keen[i - 1].id]) >= Striker.clubRating(Striker.CLUBS[row.id]))), 'keenest, then biggest, first');
  const id = keen[0].id;
  assert.equal(Striker.clubInterest(career, id).level, keen[0].level, 'interest holds for the week');
  const talks = Striker.openTalks(career, id);
  const first = { ...talks.offer };
  assert(first.wage > 0 && first.years >= 1 && talks.max.wage >= first.wage);
  // Asking for too much costs patience; the club moves towards you, never past its limit.
  let reply = Striker.counterOffer(career, { wage: first.wage * 1.6, years: first.years, bonus: first.bonus });
  assert.equal(reply.result, 'counter');
  assert(career.talks.offer.wage > first.wage && career.talks.offer.wage <= career.talks.max.wage);
  assert(career.talks.patience < talks.start);
  // Within its limits it says yes; the move waits for the window in week 6 (academy season).
  reply = Striker.counterOffer(career, { wage: career.talks.offer.wage, years: 2, bonus: career.talks.offer.bonus });
  assert.equal(reply.result, 'accepted');
  const agreed = { ...career.talks.offer };
  const deal = Striker.agree(career, seeded(1));
  assert.equal(deal.kind, 'deal'); assert.equal(career.deal.at, 'mid'); assert.equal(career.youth, true);
  assert(Striker.openTalks(career, keen[1].id).error, 'no other talks with a move agreed');
  let moved = false;
  while (career.week < 6) { const events = Striker.advanceWeek(career, seeded(career.week)); if (events.includes('moved')) moved = true; }
  assert(moved && !career.youth && career.club === id && career.deal === null);
  assert.deepEqual(career.contract, { club: id, wage: agreed.wage, until: 2 });
  assert(Striker.weeklyIncome(career).wage >= agreed.wage, 'paid what was agreed');
  assert.equal(career.league.next, Striker.weekRounds(career)[0], 'the new league picks up at the start of the week');
  // Walking away: four weeks without talks. Pushing too hard ends them the same way.
  const other = Striker.interestedClubs(career).find(row => !row.renew).id;
  const t2 = Striker.openTalks(career, other);
  while (career.talks) reply = Striker.counterOffer(career, { wage: t2.max.wage * 3, years: 3, bonus: 0 });
  assert.equal(reply.result, 'broken');
  assert.equal(Striker.clubInterest(career, other).level, 'no');
  assert(Striker.openTalks(career, other).error);
  // Your own club: a new contract starts now, with its bonus paid.
  const renew = Striker.openTalks(career, career.club);
  assert.equal(renew.renew, true);
  assert(renew.offer.wage >= career.contract.wage);
  const cash = career.money;
  assert.equal(Striker.agree(career).kind, 'renewed');
  assert.equal(career.money, cash + renew.offer.bonus);
  assert.equal(career.contract.wage, renew.offer.wage);
  assert.equal(Striker.clubInterest(career, career.club).level, 'no', 'one new deal a season');
  // In the window a move happens at once; after it, in the summer.
  const pro = newPlayer('ENG', 'ST');
  Striker.joinClub(pro, 'ENG8', seeded(2));
  assert.equal(pro.contract.club, 'ENG8');
  pro.week = 10; pro.league.next = 18;
  assert.equal(Striker.transferWindow(pro), 'open');
  const target = Striker.interestedClubs(pro).find(row => !row.renew).id;
  Striker.openTalks(pro, target);
  assert.equal(Striker.agree(pro, seeded(3)).kind, 'moved');
  assert.equal(pro.club, target);
  pro.week = 12;
  const later = Striker.interestedClubs(pro).find(row => !row.renew).id;
  Striker.openTalks(pro, later);
  assert.equal(Striker.agree(pro).at, 'summer');
  assert(Striker.cancelDeal(pro) && pro.deal === null);
  // An expired contract is extended at the start of a season.
  pro.contract.until = pro.season;
  pro.week = 19;
  Striker.startSeason(pro);
  assert.equal(pro.contract.until, pro.season + 1);
  // Saves from before contracts keep their wage.
  const old = newPlayer('ENG', 'ST');
  Striker.joinClub(old, 'ENG0', seeded(4));
  const wage = Striker.weeklyIncome(old).wage;
  delete old.contract; delete old.talkOff; delete old.talks; delete old.deal;
  const up = Striker.validate(JSON.stringify(old));
  assert.equal(up.contract.club, 'ENG0'); assert.equal(up.contract.until, up.season + 1);
  assert.equal(Striker.weeklyIncome(up).wage, Math.max(800, Math.round((Striker.clubRating(Striker.CLUBS.ENG0) - 50) ** 2 * 9)));
  assert(Number.isFinite(wage));
});

test('Personality: Core up to level 3, Side up to level 1, ties to the first to reach, dormant levels, signatures and clashes', () => {
  const PE = Striker.PE;
  const career = newPlayer('ENG', 'ST'), p = career.persona;
  assert.equal(p.pp, PE.START_PP);
  assert.deepEqual(PE.ranking(p), [], 'no persona before any point');
  assert.equal(PE.upgradeInfo(p, 'against').ok, false);
  p.pp = 100;
  // Rebel reaches 2 first; Showman reaches 2 later: the tie goes to Rebel.
  Striker.investTrait(career, 'rebel'); Striker.investTrait(career, 'showman'); Striker.investTrait(career, 'rebel'); Striker.investTrait(career, 'showman');
  assert.deepEqual(PE.ranking(p).slice(0, 2), ['rebel', 'showman']);
  assert.equal(PE.cap(p, 'rebel'), 3); assert.equal(PE.cap(p, 'showman'), 1); assert.equal(PE.cap(p, 'cold'), 0);
  assert.equal(PE.persona(p).title, 'The Flashy Renegade');
  // Level 1 for both; Side stops at 1; level 2 needs 4 points in the Core trait.
  assert(Striker.upgradePlaystyle(career, 'against'));
  assert(Striker.upgradePlaystyle(career, 'trickster'));
  assert.equal(PE.upgradeInfo(p, 'trickster').why, 'Side traits stop at Lv1');
  assert.equal(PE.upgradeInfo(p, 'speedster').ok, true, 'any Core playstyle can start');
  assert.match(PE.upgradeInfo(p, 'against').why, /Needs 4 Rebel points/);
  assert.equal(PE.upgradeInfo(p, 'clinical').why, 'Needs Ice Cold as Core or Side');
  Striker.investTrait(career, 'rebel'); Striker.investTrait(career, 'rebel');
  const before = p.pp;
  assert(Striker.upgradePlaystyle(career, 'against'));
  assert.equal(p.pp, before - 2, 'level 2 costs 2 PP');
  assert.match(PE.upgradeInfo(p, 'against').why, /Needs 7 Rebel points/);
  for (let i = 0; i < 3; i++) Striker.investTrait(career, 'rebel');
  assert(Striker.upgradePlaystyle(career, 'against'));
  assert.equal(PE.level(p, 'against'), 3);
  assert.equal(PE.upgradeInfo(p, 'against').why, 'Maxed');
  // Live effects follow the score.
  const losing = PE.live(p, { minute: 30, diff: -1, home: true, stronger: false, big: false, passDone: 0, talk: 'calm' });
  assert(losing.on.some(o => o.id === 'against') && losing.fx.aimSteady >= .1);
  const level = PE.live(p, { minute: 30, diff: 0, home: true, stronger: false, big: false, passDone: 0, talk: 'calm' });
  assert(!level.on.some(o => o.id === 'against') && !level.fx.aimSteady);
  // Static effects reach the career effects; Showman at Side gives Trickster level 1.
  assert.equal(Striker.effects(career).comboWindow >= .04, true);
  // Ice Cold overtakes Showman for the Side: Trickster sleeps.
  for (let i = 0; i < 3; i++) Striker.investTrait(career, 'cold');
  assert.deepEqual(PE.ranking(p).slice(0, 2), ['rebel', 'cold']);
  assert.equal(PE.owned(p, 'trickster'), 1); assert.equal(PE.level(p, 'trickster'), 0, 'dormant, not lost');
  // Ice Cold passes Rebel: Against the World drops to 1 while Rebel is the Side.
  while (p.pts.cold <= p.pts.rebel) Striker.investTrait(career, 'cold');
  assert.deepEqual(PE.ranking(p).slice(0, 2), ['cold', 'rebel']);
  assert.equal(PE.owned(p, 'against'), 3); assert.equal(PE.level(p, 'against'), 1);
  // Signature and clash: Ice Cold + Rebel is Gunslinger once Core 5 and Side 3.
  const who = PE.persona(p);
  assert.equal(who.signature, 'Gunslinger'); assert.equal(who.ready, true); assert.equal(who.clash, false);
  assert(Striker.effects(career).keeperSlow >= .05);
  const clash = PE.fresh(); clash.pts.showman = 6; clash.at.showman = 1; clash.pts.grinder = 3; clash.at.grinder = 2;
  assert.equal(PE.persona(clash).clash, true);
  assert.equal(PE.effects(clash).volatile, PE.CLASH_FX.volatile);
  // Ratings: per-goal, per-assist and per-skill playstyles, and a volatile swing.
  const plain = newPlayer('ENG', 'ST');
  const plan = { them: { rating: 70 }, us: { rating: 70 } };
  const out = { goals: 2, assists: 1, stops: 0, misses: 0, passes: 0, passDone: 0, skills: 3, for: 2, against: 1 };
  const base = Striker.rateMatch(plain, out, plan);
  plain.persona.pp = 50;
  for (let i = 0; i < 7; i++) Striker.investTrait(plain, 'cold');
  for (let i = 0; i < 3; i++) Striker.upgradePlaystyle(plain, 'poacher');
  assert.equal(PE.level(plain.persona, 'poacher'), 3);
  assert(Math.abs(Striker.rateMatch(plain, out, plan) - Math.min(10, base + .4)) < .11, 'Poacher 3 adds .2 per goal');
  const wild = newPlayer('ENG', 'ST');
  wild.persona = clash;
  const low = { goals: 0, assists: 0, stops: 0, misses: 3, passes: 4, passDone: 1, skills: 0, for: 0, against: 2 };
  assert(Striker.rateMatch(wild, low, plan) < Striker.rateMatch(newPlayer('ENG', 'ST'), low, plan), 'a clash makes bad days worse');
});

test('Personality: instinct from matches, lessons and side games, urges to embrace or let go, level-ups, reset and older saves', () => {
  const PE = Striker.PE;
  const career = newPlayer('ENG', 'ST'), p = career.persona;
  // How a match reads: tricks and home goals are Showman, passes and assists Team Player.
  const plan = { them: { rating: 80 }, us: { rating: 70 }, isHome: true, final: true };
  const amounts = PE.readMatch(plan, { goals: 2, assists: 1, stops: 2, misses: 1, passes: 9, passDone: 8, skills: 3, talk: 'attack', for: 3, against: 1 }, 8.6);
  assert.equal(amounts.showman, 3 * 1.5 + 2 * 3);
  assert.equal(amounts.team, 8 * .5 + 5);
  assert.equal(amounts.grinder, 4);
  assert.equal(amounts.cold, 2 * 6 + 5, 'big games count more for Ice Cold');
  assert.equal(amounts.leader, 3 + 3 + 6);
  // Meters become urges at 100; at most three wait, and a full meter holds until there is room.
  assert.equal(Striker.instinct(career, 'showman', 250), 2);
  assert.deepEqual(p.urges, ['showman', 'showman']);
  assert.equal(p.inst.showman, 50);
  assert.equal(Striker.instinct(career, 'cold', 100), 1);
  assert.equal(Striker.instinct(career, 'team', 100), 0, 'the list is full');
  assert.equal(p.inst.team, 100);
  // Embrace: a free point. Let go: XP. Room frees up the waiting meter.
  const pp = p.pp;
  const yes = Striker.resolveUrge(career, 0, true);
  assert.equal(yes.trait, 'showman'); assert.equal(p.pts.showman, 1); assert.equal(p.pp, pp, 'embracing costs nothing');
  assert(p.urges.includes('team'), 'the waiting meter became an urge');
  const xp = career.xp, lv = career.level;
  const no = Striker.resolveUrge(career, 0, false);
  assert.equal(no.embrace, false);
  assert(career.level > lv || career.xp > xp, 'letting go gives XP');
  assert.equal(p.pts.showman, 1);
  // Lessons feed Workhorse; side games feed their own traits.
  const g0 = p.inst.grinder;
  Striker.applyLesson(career, Striker.MENTORS[0].id, 1, 2);
  assert.equal(p.inst.grinder, g0 + 6, 'an improved medal');
  Striker.applyLesson(career, Striker.MENTORS[0].id, 1, 2);
  assert.equal(p.inst.grinder, g0 + 7, 'a repeat counts for little');
  const r = Striker.sideGame(career, 'keepy', { medal: 1, best: 20 }, true);
  assert.equal(r.trait, 'showman');
  // Level-ups add persona points: 1, or 2 on every fifth level.
  const before = p.pp, gained = Striker.addXP(career, 5000);
  assert.equal(p.pp - before, gained.reduce((n, g) => n + g.pp, 0));
  assert(gained.every(g => g.pp === (g.level % 5 === 0 ? 2 : 1)));
  // A full match result carries the urges it made.
  const fresh = newPlayer('ENG', 'ST');
  fresh.persona.inst.cold = 99;
  const fx = Striker.fixture(fresh), mplan = Striker.planMatch(fresh, fx, seeded(2));
  const res = Striker.finishMatch(fresh, mplan, { goals: 1, assists: 0, stops: 0, misses: 0, passes: 0, passDone: 0, skills: 0, for: 1, against: 0 }, seeded(3));
  assert.deepEqual(res.persona.urges, ['cold']);
  // Reset: PP spent comes back for a fee; embraced points do not.
  career.money = 100000;
  const spent = p.paid;
  Striker.investTrait(career, 'leader');
  const back = Striker.resetPersona(career);
  assert.equal(back.refund, spent + 1);
  assert.equal(career.money, 100000 - PE.resetCost(career.level));
  assert.deepEqual(PE.ranking(p), []);
  assert.equal(Striker.resetPersona(career), null, 'nothing to refund');
  // Older saves gain a persona with a point for each level reached; odd values are repaired.
  const old = JSON.parse(JSON.stringify(newPlayer('ENG', 'ST')));
  delete old.persona; old.level = 9;
  const up = Striker.validate(JSON.stringify(old));
  assert.equal(up.persona.pp, PE.START_PP + 8);
  const odd = JSON.parse(JSON.stringify(newPlayer('ENG', 'ST')));
  odd.persona.pts.rebel = 99; odd.persona.lv = { against: 7, nope: 2 }; odd.persona.urges = ['rebel', 'x', 'cold', 'team', 'leader'];
  odd.persona.pp = 0; odd.persona.paid = 5;
  const fixed = Striker.validate(JSON.stringify(odd));
  assert.equal(fixed.persona.pts.rebel, PE.MAX_POINTS);
  assert.deepEqual(fixed.persona.lv, { against: 3 });
  assert.equal(fixed.persona.pp, 3, 'a retired playstyle gives back the 1 + 2 PP it cost');
  assert.equal(fixed.persona.paid, 2);
  assert.deepEqual(fixed.persona.urges, ['rebel', 'cold', 'team']);
  // Every playstyle and pair has words for the screen.
  for (const ps of PE.PLAYSTYLES) for (const n of [1, 2, 3]) assert(PE.describe(ps.id, n).length > 8 && !/undefined|NaN/.test(PE.describe(ps.id, n)), ps.id);
  for (const key of Object.keys(PE.PAIRS)) assert(!/undefined|NaN/.test(PE.describePair(PE.PAIRS[key])), key);
  assert.equal(Object.keys(PE.PAIRS).length, 15);
  for (const t of PE.TRAITS) assert.equal(PE.of(t.id).length, 8);
  // Special moves: four special shots and two skill-move specials a trait, only while active.
  assert.deepEqual(PE.PLAYSTYLES.filter(ps => ps.special).map(ps => ps.id).sort(), ['barge', 'bulldozer', 'chip', 'curve', 'drawfoul', 'holdup', 'knockrun', 'knuckle', 'nolook', 'panna', 'power', 'roundgk', 'samba', 'upover', 'wallpass', 'zone']);
  for (const t of PE.TRAITS) assert(PE.of(t.id).filter(ps => ps.special && !['power', 'curve', 'chip', 'knuckle'].includes(ps.special.kind)).length === 2, t.id);
  const sp = PE.fresh(); sp.pts.cold = 4; sp.at.cold = 1; sp.pts.showman = 1; sp.at.showman = 2; sp.lv = { power: 2, curve: 1, chip: 1 };
  assert.deepEqual(PE.specials(sp), ['curve', 'chip', 'power']);
  sp.pts.rebel = 9; sp.at.rebel = 3;
  assert.deepEqual(PE.specials(sp), ['power'], 'Showman out of the top two: its specials sleep');
});

test('Playstyle icons: one original 16×16 icon for every playstyle and specialty, drawn in its colour', () => {
  const PSI = require('../football-striker/psicons.js'), PE = Striker.PE;
  // Every playstyle, and an emblem for each of the five specialties (D42).
  assert.deepEqual(Object.keys(PSI.ICONS).sort(), [...PE.PLAYSTYLES.map(ps => ps.id), ...Striker.LG.IDS.map(id => 'lg:' + id)].sort());
  const seen = new Set();
  for (const ps of [...PE.PLAYSTYLES, ...Striker.LG.IDS.map(id => ({ id: 'lg:' + id }))]) {
    const rows = PSI.ICONS[ps.id];
    assert.equal(rows.length, 16, ps.id);
    for (const row of rows) { assert.equal(row.length, 16, ps.id); for (const ch of row) assert(ch === '.' || ch in PSI.PAL || 'cdl'.includes(ch), `${ps.id}: ${ch}`); }
    assert(rows.join('').replace(/\./g, '').length >= 40, `${ps.id} has a picture`);
    assert(!seen.has(rows.join('')), `${ps.id} is its own icon`); seen.add(rows.join(''));
  }
  // Drawing paints the trait colour; greyed icons use no colour at all.
  const fills = [];
  const ctx = { set fillStyle(v) { fills.push(v); }, fillRect() {}, save() {}, restore() {}, translate() {} };
  assert.equal(PSI.draw(ctx, 'speedster', 0, 0, 2, '#b8483a'), true);
  assert(fills.includes('#b8483a'));
  fills.length = 0; PSI.draw(ctx, 'speedster', 0, 0, 1, '#b8483a', { dim: true });
  assert(fills.every(f => { const [r, g, b] = [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16)); return Math.max(r, g, b) - Math.min(r, g, b) <= 2; }));
  assert.equal(PSI.draw(ctx, 'nope', 0, 0), false);
});

test('Playstyles in matches: special shots, Speedster pace and Shot Blocker', () => {
  const { Match } = strikerSandbox();
  const PE = Striker.PE;
  let career = Striker.newCareer({ name: 'Special Test', country: 'ENG', position: 'ST' });
  Match.init({ L: Striker, announce() {}, equippedAcc: () => ({}), career: () => career });
  const make = c => { career = c; const plan = Striker.planMatch(c, Striker.fixture(c)); plan.role = 'Starter'; const m = Match.create({ plan, career: c, kitUs: ['#2f6b5e', '#f4f2e8'], difficulty: 'normal', nation: ['#fff', '#000'] }); m.phase = 'live'; return m; };
  const hold = (m, x, y) => { for (const o of m.players) if (!o.gk && !o.human) { o.x = 30; o.stun = 99; } m.me.x = x; m.me.y = y; m.ball.owner = m.me; m.ball.x = x + 6; m.ball.y = y; m.ball.z = 0; };
  // Without the playstyle the button does nothing.
  const none = make(Striker.newCareer({ name: 'Special Test', country: 'ENG', position: 'ST' }));
  hold(none, Match.PL - 230, Match.PWD / 2);
  assert.equal(Match.special(none, 'power'), false);
  // Power Shot: faster than any normal shot, keepers late, then a recharge.
  const c = Striker.newCareer({ name: 'Special Test', country: 'ENG', position: 'ST' });
  c.persona.pts.cold = 7; c.persona.at.cold = 1; c.persona.pts.showman = 3; c.persona.at.showman = 2; c.persona.lv = { power: 3, curve: 1 };
  for (const s of Striker.ALL_SUBS) c.stats[s] = 95; // a sure shooter, so the test is about the bend
  const m = make(c);
  hold(m, Match.PL - 230, Match.PWD / 2);
  m.aim = { x: 1, y: .8 };
  assert.equal(Match.special(m, 'power'), true);
  const b = m.ball, speed = Math.hypot(b.vx, b.vy);
  const fullPower = 340 + 340 * (.6 + .4 * m.my.power); // the hardest normal shot this player can hit
  assert.ok(Math.abs(speed - fullPower * 1.5) < 1, `a rocket 50% faster than full power (${Math.round(speed)})`);
  assert.equal(b.type, 'shot'); assert.ok(b.slow > 0); assert.equal(m.specCd.power, 6);
  hold(m, Match.PL - 230, Match.PWD / 2);
  assert.equal(Match.special(m, 'power'), false, 'recharging');
  // Curve Shot: struck outside the far post, it bends back in on target.
  hold(m, Match.PL - 260, Match.PWD / 2 - 120);
  m.aim = { x: 1, y: .8 };
  assert.equal(Match.special(m, 'curve'), true);
  const k = m.players.find(p => p.gk && p.team === 1), x0 = m.ball.x, y0 = m.ball.y, slope = m.ball.vy / m.ball.vx;
  assert.ok(y0 + slope * (Match.PL - x0) > Match.PWD / 2 + 38, 'it sets off heading wide of the post');
  let bend = 0, crossY = null;
  for (let i = 0; i < 200 && crossY === null; i++) {
    k.x = Match.PL + 400; // keeper out of the way
    const bx = m.ball.x, by = m.ball.y;
    Match.update(m, 1 / 60, { x: 0, y: 0 });
    bend = Math.max(bend, y0 + slope * (m.ball.x - x0) - m.ball.y);
    if (m.score[0] > 0 || m.ball.x >= Match.PL) crossY = by + (m.ball.y - by) * (Match.PL - bx) / Math.max(1e-6, m.ball.x - bx);
  }
  assert.ok(bend > 10, `it bends back (${bend.toFixed(1)})`);
  assert.equal(m.score[0], 1, `it goes in (crossed at ${crossY && crossY.toFixed(0)})`);
  // Speedster: a quicker player from kick-off.
  const quick = Striker.newCareer({ name: 'Special Test', country: 'ENG', position: 'ST' });
  quick.persona.pts.rebel = 7; quick.persona.at.rebel = 1; quick.persona.lv = { speedster: 3 };
  assert.ok(make(quick).me.speed > make(Striker.newCareer({ name: 'Special Test', country: 'ENG', position: 'ST' })).me.speed * 1.15);
  // Bruiser and Shot Blocker reach the match effects.
  const wall = Striker.newCareer({ name: 'Special Test', country: 'ENG', position: 'CB' });
  wall.persona.pts.grinder = 7; wall.persona.at.grinder = 1; wall.persona.lv = { block: 3, bruiser: 2 };
  const w = make(wall);
  assert.equal(w.fx.blockChance, .35); assert.equal(w.fx.strengthBoost, .1 + (Striker.effects(Striker.newCareer({ name: 'Special Test', country: 'ENG', position: 'CB' })).strengthBoost || 0));
});

test('Skill-move playstyles: each special does its own thing, and only when it can', () => {
  // Matchplay keeps the Math.random it finds when it loads: load it with a fixed one, so every roll here is a sure thing.
  const { Match } = withRandom(.1, () => strikerSandbox());
  let career;
  Match.init({ L: Striker, announce() {}, equippedAcc: () => ({}), career: () => career });
  const make = (trait, lv, pos = 'ST') => {
    const c = Striker.newCareer({ name: 'Skill Test', country: 'ENG', position: pos });
    c.persona.pts[trait] = 7; c.persona.at[trait] = 1; c.persona.lv = lv; career = c;
    const plan = Striker.planMatch(c, Striker.fixture(c)); plan.role = 'Starter';
    const m = Match.create({ plan, career: c, kitUs: ['#2f6b5e', '#f4f2e8'], difficulty: 'normal', nation: ['#fff', '#000'] });
    m.phase = 'live';
    // Everyone else out of the way unless a check brings them back.
    for (const o of m.players) if (!o.gk && !o.human) { o.x = 30; o.y = 30; o.stun = 99; }
    m.me.x = 600; m.me.y = 420; m.ball.owner = m.me; m.ball.x = 606; m.ball.y = 420; m.aim = { x: 1, y: 0 };
    return m;
  };
  const them = (m, x, y) => { const o = m.players.find(q => q.team === 1 && !q.gk && q.stun === 99); o.x = x; o.y = y; o.stun = 0; o.cd = 9; o.think = 9; return o; };
  const run = (m, n, inp = { x: 1, y: 0 }) => { let mine = false; for (let i = 0; i < n; i++) { Match.update(m, 1 / 60, inp); if (m.ball.owner === m.me) mine = true; } return mine; };
  const away = m => { m.ball.owner = null; m.ball.x = m.me.x + 6; return m; };

  // Panna: through the legs of the man in front; he is beaten, the ball is yours alone.
  let m = make('rebel', { panna: 3 });
  assert.equal(Match.special(m, 'panna'), false, 'nobody to beat');
  assert.equal(m.specCd.panna, undefined, 'a refused special costs no recharge');
  let o = them(m, 632, 420);
  assert.equal(Match.special(m, 'panna'), true);
  assert.equal(o.stun, 1.6); assert.equal(m.ball.type, 'knock'); assert.equal(m.ball.safeFor, m.me); assert.equal(m.specCd.panna, 6);
  const helper = them(m, 680, 420); helper.cd = 0; // on the ball's path, but it is not his
  for (let i = 0; i < 20; i++) { Match.update(m, 1 / 60, { x: 1, y: 0 }); assert.notEqual(m.ball.owner, helper); }
  assert(run(m, 60), 'you run on to it');
  // Knock and Run: the ball goes well ahead and you chase it down, quicker than a sprint.
  m = make('rebel', { knockrun: 3 });
  assert.equal(Match.special(m, 'knockrun'), true);
  assert(m.ball.vx > 300 && m.dashT > 0 && m.dashK === 1.45);
  assert(run(m, 80), 'you win the race');
  // Wall Pass: to a team-mate and straight back into your run; nobody can cut out either pass.
  m = make('team', { wallpass: 3 });
  const mate = m.players.find(p => p.team === 0 && !p.human && !p.gk && p.slot === 8);
  assert.equal(Match.special(m, 'wallpass'), false, 'no team-mate near');
  mate.x = 720; mate.y = 380; mate.stun = 0;
  assert.equal(Match.special(m, 'wallpass'), true);
  assert.equal(m.ball.intended, mate); assert.equal(m.ball.safeFor, mate);
  let returned = false;
  for (let i = 0; i < 150 && !returned; i++) { Match.update(m, 1 / 60, { x: 1, y: 0 }); if (m.ball.owner === m.me) returned = true; }
  assert(returned, 'the return comes back to you');
  // No-Look Pass: the pass is the receiver's alone, and defenders close to you are fooled.
  m = make('team', { nolook: 2 });
  mate.x = 0; const t = m.players.find(p => p.team === 0 && !p.human && !p.gk && p.slot === 8); t.x = 760; t.y = 420; t.stun = 0;
  o = them(m, 640, 440);
  assert.equal(Match.special(m, 'nolook'), true);
  assert.equal(m.ball.safeFor, t); assert.equal(o.stun, .7);
  // Hold-Up Play: untackleable while you shield it.
  m = make('leader', { holdup: 3 });
  o = them(m, 612, 420); o.cd = 0;
  assert.equal(Match.special(m, 'holdup'), true);
  assert(m.inv >= 2.5 && m.holdT > 2.5 && m.holdPass === .2);
  run(m, 120, { x: 0, y: 0 });
  assert.equal(m.ball.owner, m.me, 'nobody gets it off you');
  // Draw the Foul: his tackle is a foul, a free kick where you went down, his team ten yards back.
  m = make('leader', { drawfoul: 3 });
  o = them(m, 612, 420); o.cd = 0;
  assert.equal(Match.special(m, 'drawfoul'), true);
  for (let i = 0; i < 90 && m.phase === 'live'; i++) Match.update(m, 1 / 60, { x: 0, y: 0 });
  assert.equal(m.phase, 'restart'); assert.equal(m.ball.owner, m.me);
  assert(o.stun > 1); assert(Math.hypot(o.x - m.me.x, o.y - m.me.y) >= 69);
  // Up and Over: over everyone close in front, in the air, landing beyond the last of them.
  m = make('showman', { upover: 2 });
  const d1 = them(m, 640, 420), d2 = them(m, 660, 428), side = them(m, 600, 470);
  const flick = Match.special(m, 'upover');
  assert.equal(flick, true);
  assert(m.ball.vz > 100); assert.equal(d1.stun, .9); assert.equal(d2.stun, .9); assert.equal(side.stun, 0, 'not the man beside you');
  assert(run(m, 90), 'you collect it beyond them');
  // Samba Feet: every sharp turn wrong-foots the man near you.
  m = make('showman', { samba: 1 });
  assert.equal(Match.special(m, 'samba'), true);
  o = them(m, 625, 420);
  run(m, 20, { x: 1, y: 0 }); run(m, 3, { x: 0, y: 1 });
  assert(o.stun >= .9, 'he is left behind');
  // Shoulder Barge: only without the ball, from close to the man who has it.
  m = make('grinder', { barge: 3 }, 'CB');
  assert.equal(Match.special(m, 'barge'), false, 'not with the ball');
  o = them(m, 700, 420); m.ball.owner = o;
  assert.equal(Match.special(m, 'barge'), false, 'too far');
  m.me.x = 670;
  assert.equal(Match.special(m, 'barge'), true);
  assert.equal(m.ball.owner, m.me); assert(o.stun > 1);
  // Bulldozer: with the ball only; nobody can tackle you, and anyone you run into goes down.
  m = make('grinder', { bulldozer: 1 });
  assert.equal(Match.special(away(m), 'bulldozer'), false, 'not without the ball');
  m.ball.owner = m.me;
  assert.equal(Match.special(m, 'bulldozer'), true);
  o = them(m, 625, 420); o.cd = 0;
  assert(run(m, 12)); assert(o.stun > .4, 'flattened'); assert.equal(m.ball.owner, m.me);
  // Round the Keeper: near him he goes down the wrong way; far off it does nothing.
  m = make('cold', { roundgk: 3 });
  assert.equal(Match.special(m, 'roundgk'), false, 'the keeper is far away');
  m.me.x = Match.PL - 170; m.ball.x = m.me.x + 6;
  const k = m.players.find(p => p.gk && p.team === 1);
  assert.equal(Match.special(m, 'roundgk'), true);
  assert.equal(k.gs, 'down'); assert.equal(k.downT, 1.3);
  // In the Zone: everyone else runs slow until the ball leaves your feet.
  m = make('cold', { zone: 3 });
  o = them(m, 900, 420); o.stun = 5;
  assert.equal(Match.special(m, 'zone'), true);
  run(m, 30, { x: 0, y: 0 });
  assert(Math.abs(o.stun - (5 - .5 * .5)) < .02, `their clock runs at half speed (${o.stun.toFixed(3)})`);
  m.ball.owner = m.me; m.ball.x = m.me.x + 6;
  Match.update(m, 1 / 60, { x: 1, y: 0, shoot: true }); Match.update(m, 1 / 60, { x: 1, y: 0 });
  assert.equal(m.zoneT, 0, 'a shot ends it');
});

test('Special-shot cinematics: the match waits, a tap skips, and play goes on with the shot in flight', () => {
  global.StrikerCine = require('../football-striker/cinematics.js');
  const Cine = global.StrikerCine;
  try {
    const { Match } = strikerSandbox();
    const played = [];
    global.OGAudio = { play: s => played.push(s) };
    let career = Striker.newCareer({ name: 'Cine Test', country: 'ENG', position: 'ST' });
    career.persona.pts.cold = 7; career.persona.at.cold = 1; career.persona.lv = { power: 3, zone: 1 };
    Match.init({ L: Striker, announce() {}, equippedAcc: () => ({}), career: () => career, text() {} });
    const make = () => { const plan = Striker.planMatch(career, Striker.fixture(career)); plan.role = 'Starter'; const m = Match.create({ plan, career, kitUs: ['#2f6b5e', '#f4f2e8'], difficulty: 'normal', nation: ['#fff', '#000'] }); m.phase = 'live'; return m; };
    const hold = (m, x, y) => { m.specCd = {}; for (const o of m.players) if (!o.gk && !o.human) { o.x = 30; o.stun = 99; } m.me.x = x; m.me.y = y; m.ball.owner = m.me; m.ball.x = x + 6; m.ball.y = y; m.ball.z = 0; };
    global.OG.reducedMotion.matches = false;
    const m = make();
    hold(m, Match.PL - 230, Match.PWD / 2);
    assert.equal(Match.special(m, 'power'), true);
    assert.equal(m.cine.kind, 'power'); assert.equal(m.cine.still, false); assert.equal(m.cine.T, Cine.T);
    const b = m.ball, x0 = b.x, clock = m.clock, speed = Math.hypot(b.vx, b.vy);
    assert.ok(speed > 0 && b.type === 'shot', 'the shot is already struck');
    // The whole match holds still while it plays, and nothing else can be played.
    for (let i = 0; i < 30; i++) Match.update(m, 1 / 60, { x: 1, y: 0, shoot: true });
    assert.equal(b.x, x0); assert.equal(m.clock, clock); assert.equal(Math.hypot(b.vx, b.vy), speed);
    b.owner = m.me; assert.equal(Match.special(m, 'zone'), false); assert.equal(Match.skill(m, 'fakeshot'), false); b.owner = null;
    // It plays to the end on its own, with its three sounds, then the shot carries on.
    for (let i = 0; i < 200 && m.cine; i++) Match.update(m, 1 / 60, { x: 0, y: 0 });
    assert.equal(m.cine, null);
    assert.deepEqual(played.filter(s => ['flip', 'success', 'hit'].includes(s)).slice(0, 3), ['flip', 'success', 'hit']);
    Match.update(m, 1 / 60, { x: 0, y: 0 });
    assert.ok(b.x > x0, 'the ball flies on');
    // A tap in the first quarter second is the button press itself; after that, it skips to the end.
    hold(m, Match.PL - 230, Match.PWD / 2);
    assert.equal(Match.special(m, 'power'), true);
    Match.update(m, .1, { x: 0, y: 0 });
    assert.equal(Match.skipCine(m), false);
    Match.update(m, .2, { x: 0, y: 0 });
    Match.action(m);
    assert.ok(m.cine && m.cine.T - m.cine.t <= .2 + 1e-9, 'skipped to the closing flash');
    for (let i = 0; i < 14; i++) Match.update(m, 1 / 60, { x: 0, y: 0 });
    assert.equal(m.cine, null, 'gone within a fifth of a second');
    // Reduced motion: a short still card, with only the fanfare.
    global.OG.reducedMotion.matches = true;
    hold(m, Match.PL - 230, Match.PWD / 2);
    played.length = 0;
    assert.equal(Match.special(m, 'power'), true);
    assert.equal(m.cine.still, true); assert.equal(m.cine.T, Cine.STILL_T);
    for (let i = 0; i < 80 && m.cine; i++) Match.update(m, 1 / 60, { x: 0, y: 0 });
    assert.equal(m.cine, null); assert.deepEqual(played.filter(s => ['flip', 'success', 'hit'].includes(s)), ['success']);
    // Skill-move specials keep their popup and have no scene; every shot kind has one.
    assert.equal(['power', 'curve', 'chip', 'knuckle'].every(Cine.has), true);
    assert.equal(Cine.has('panna'), false);
    // Every scene draws at every moment without throwing.
    const grad = { addColorStop() {} };
    const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => grad), set: (o, k, v) => { o[k] = v; return true; } });
    for (const kind of ['power', 'curve', 'chip', 'knuckle']) for (const still of [false, true]) for (let t = 0; t <= Cine.length(still); t += .05) {
      m.cine = { id: kind, kind, name: 'Test', trait: 'cold', tc: '#2f5f8a', color: '#597fa1', t, T: Cine.length(still), still };
      Cine.draw(ctx, m, { A: {}, text() {} });
    }
    m.cine = null;
  } finally {
    delete global.StrikerCine;
    global.OG.reducedMotion.matches = true;
  }
});

test('Realism: injuries heal with rest and the physio, cards bring bans, and matches missed while out carry no penalty', () => {
  const rng = seeded(4);
  const c = Striker.newCareer({ name: 'Real Test', country: 'ENG', position: 'ST' });
  Striker.joinClub(c, 'ENG7');
  assert.equal(c.injury, null); assert.equal(c.ban, 0); assert.deepEqual(c.awards, []);
  // An injury: days out within its range, and you cannot play, for club or country.
  const inj = Striker.injure(c, 1, rng, 'hamstring');
  assert.equal(inj.id, 'hamstring'); assert.ok(inj.days >= 6 && inj.days <= 12);
  assert.equal(c.injuries.length, 1);
  assert.equal(Striker.unavailable(c).why, 'injured'); assert.equal(Striker.unavailable(c, true).why, 'injured');
  // A lesser knock on top adds a day; it does not replace it.
  const d0 = c.injury.days;
  Striker.injure(c, 0, rng, 'deadleg');
  assert.equal(c.injury.id, 'hamstring'); assert.equal(c.injury.days, d0 + 1);
  // The physio takes a day off, once a day, for a fee.
  c.money = 1000; c.world.daily = {};
  assert.equal(Striker.physio(c), ''); assert.equal(c.injury.days, d0); assert.equal(c.money, 1000 - Striker.physioCost(c));
  assert.equal(Striker.physio(c), 'One session a day');
  // Rest does the rest.
  let days = 0;
  while (!Striker.healDay(c)) days++;
  assert.equal(days, d0 - 1); assert.equal(c.injury, null); assert.equal(Striker.unavailable(c), null);
  assert.equal(Striker.physio(c), 'You are not injured');
  assert.equal(c.inbox[0].title, 'Fit again');
  // Missing a match injured costs nothing; missing it fit costs reputation and form.
  Striker.injure(c, 2, rng, 'knee');
  c.rep = 100; c.form = 70;
  assert.equal(Striker.missMatch(c, rng).excused, 'injured');
  assert.equal(c.rep, 100); assert.equal(c.form, 70);
  c.injury = null;
  assert.equal(Striker.missMatch(c, rng).excused, null);
  assert.equal(c.rep, 92); assert.ok(c.form < 70);
  // Five bookings in a season: a one-match ban for club matches only, served by sitting one out.
  const plan = Striker.planMatch(c, Striker.fixture(c));
  for (let i = 1; i <= 4; i++) assert.equal(Striker.discipline(c, plan, { yellow: 1 }).ban, 0);
  const fifth = Striker.discipline(c, plan, { yellow: 1 });
  assert.equal(fifth.ban, 1); assert.equal(fifth.yellows, Striker.YELLOW_LIMIT); assert.equal(c.ban, 1);
  assert.equal(Striker.unavailable(c).why, 'banned');
  assert.equal(Striker.unavailable(c, true), null, 'a club ban does not rule out internationals');
  const rep = c.rep;
  assert.equal(Striker.missMatch(c, rng).excused, 'banned');
  assert.equal(c.ban, 0); assert.equal(c.rep, rep);
  // A straight red: two matches. A second yellow: one. Cards for your country stay there.
  assert.equal(Striker.discipline(c, plan, { red: 'straight' }).ban, 2); assert.equal(c.ban, 2);
  assert.equal(Striker.discipline(c, plan, { red: 'second', yellow: 1 }).ban, 1); assert.equal(c.ban, 3);
  assert.equal(Striker.discipline(c, { ...plan, intl: true }, { red: 'straight' }).ban, 0); assert.equal(c.ban, 3);
  assert.equal(c.seasonStats.reds, 2); assert.equal(c.seasonStats.yellows, 5);
  // A match's card and injury reach the career.
  c.ban = 0;
  const res = Striker.finishMatch(c, Striker.planMatch(c, Striker.fixture(c)), { goals: 1, assists: 0, stops: 0, misses: 0, passes: 0, passDone: 0, skills: 0, for: 1, against: 0, yellow: 1, injury: 1, injuryId: 'ankle' }, rng);
  assert.equal(res.disc.yellow, true); assert.equal(res.disc.yellows, 6); assert.equal(res.disc.ban, 0);
  assert.equal(res.injury.id, 'ankle'); assert.equal(c.injury.id, 'ankle');
  // The body through a career: stronger until 21, slower from 30.
  const young = Striker.newCareer({ name: 'Young', country: 'ENG', position: 'ST' });
  young.age = 18; young.stats.strength = 60;
  Striker.ageBody(young);
  assert.equal(young.stats.strength, 62);
  const old = Striker.newCareer({ name: 'Old', country: 'ENG', position: 'ST' });
  old.age = 33; old.stats.sprintSpeed = 80; old.stats.acceleration = 80; old.stats.stamina = 80;
  Striker.ageBody(old);
  assert.equal(old.stats.sprintSpeed, 76); assert.equal(old.stats.acceleration, 76); assert.equal(old.stats.stamina, 78);
  assert.equal(old.inbox[0].title, 'Getting older');
});

test('Realism: the Golden Boot race, Player of the Month, season awards and older saves', () => {
  const rng = seeded(8);
  const c = Striker.newCareer({ name: 'Boot Test', country: 'ENG', position: 'ST' });
  Striker.joinClub(c, 'ENG7');
  // Two invented forwards per club, every surname once, and you among them.
  let rows = Striker.topScorers(c, 99);
  assert.equal(rows.length, c.league.teams.length * 2 + 1);
  assert.equal(rows.filter(r => r.me).length, 1);
  assert.equal(new Set(c.league.scorers.map(r => r.name.split(' ')[1])).size, c.league.scorers.length);
  // Each club's goals go to its forwards (yours to you), never more than the club scored.
  for (let i = 0; i < 6; i++) Striker.finishMatch(c, Striker.planMatch(c, Striker.fixture(c)), { goals: 2, assists: 0, stops: 0, misses: 0, passes: 0, passDone: 0, skills: 0, for: 3, against: 1 }, rng);
  assert.equal(c.seasonStats.lgGoals, 12); assert.equal(c.seasonStats.lgApps, 6);
  rows = Striker.topScorers(c, 3);
  assert.equal(rows[0].me, true); assert.equal(rows[0].goals, 12);
  let credited = 0;
  for (const t of c.league.teams) {
    const theirs = c.league.scorers.filter(r => r.team === t.id).reduce((a, r) => a + r.goals, 0);
    assert.ok(theirs <= c.league.table[t.id].gf - (t.id === c.club ? 12 : 0), t.id);
    credited += theirs;
  }
  assert.ok(credited > 0);
  // Outside the top n you are still listed, last.
  c.seasonStats.lgGoals = 0;
  rows = Striker.topScorers(c, 3);
  assert.equal(rows.length, 4); assert.equal(rows[3].me, true);
  // Player of the Month: the month turns, three or more matches, a fine average.
  c.seasonStats.log = Array.from({ length: 12 }, (_, i) => ({ week: 1 + (i >> 1), rating: 9.5, goals: 1 }));
  let potm = null, w = 3;
  for (; w < 8 && !potm; w++) { c.week = w; potm = Striker.playerOfMonth(c); }
  assert.ok(potm, 'awarded when the month turns'); assert.equal(potm.avg, 9.5);
  assert.ok(c.awards.some(a => a.name === potm.name));
  c.week = w; assert.equal(Striker.playerOfMonth(c), null, 'once a month');
  c.seasonStats.log.forEach(g => { g.rating = 6; });
  c.awards = []; c.week = w - 1;
  assert.equal(Striker.playerOfMonth(c), null, 'not for an ordinary month');
  // Season awards: top scorer and a great season at 20 (the world's best player is the Ballon d'Or night now, D49).
  const s = c.seasonStats;
  s.lgGoals = 60; s.goals = 60; s.assists = 20; s.lgApps = c.league.fixtures.length; c.age = 20;
  const rep = c.rep;
  const a = Striker.seasonAwards(c, { avg: 8.4, champion: true });
  assert.deepEqual(a.list, ['Golden Boot (60 goals)', 'Player of the Season', 'Young Player of the Season']);
  assert.equal(a.vote, null); assert.equal(c.rep, Math.min(1000, rep + 20 + 25 + 12));
  // An ordinary season wins nothing.
  s.lgGoals = 0; s.goals = 2; s.assists = 1; c.age = 26;
  const none = Striker.seasonAwards(c, { avg: 6.4 });
  assert.deepEqual(none.list, []); assert.equal(none.vote, null);
  // Older saves: no injury, ban, awards or scorers yet.
  const save = JSON.parse(JSON.stringify(c));
  delete save.injury; delete save.ban; delete save.awards; delete save.league.scorers;
  for (const k of ['lgApps', 'lgGoals', 'yellows', 'reds', 'log']) delete save.seasonStats[k];
  save.seasonStats.goals = 7;
  const v = Striker.validate(JSON.stringify(save));
  assert.equal(v.injury, null); assert.equal(v.ban, 0); assert.deepEqual(v.awards, []);
  assert.equal(v.seasonStats.lgGoals, 7); assert.equal(v.seasonStats.yellows, 0); assert.deepEqual(v.seasonStats.log, []);
  assert.equal(v.league.scorers.length, v.league.teams.length * 2);
  // A broken injury is dropped; a ban is kept in range.
  save.injury = { id: 'nope', days: 3 }; save.ban = 40;
  const v2 = Striker.validate(JSON.stringify(save));
  assert.equal(v2.injury, null); assert.equal(v2.ban, 5);
});

test('The referee: fouls and cards, free kicks with a wall, penalties, offside, tired legs and the weather', () => {
  // Every roll is .1: a challenge from behind is a foul and a booking; from the front at walking pace it is not.
  const { Match } = withRandom(.1, () => strikerSandbox());
  let career;
  Match.init({ L: Striker, announce() {}, equippedAcc: () => ({}), career: () => career });
  const make = (opts = {}, M = Match) => {
    const c = Striker.newCareer({ name: 'Ref Test', country: 'ENG', position: 'ST' }); career = c;
    const plan = Striker.planMatch(c, Striker.fixture(c)); plan.role = 'Starter';
    const m = M.create({ plan, career: c, kitUs: ['#2f6b5e', '#f4f2e8'], difficulty: 'normal', nation: ['#fff', '#000'], ...opts });
    m.phase = 'live';
    for (const o of m.players) if (!o.gk && !o.human) { o.x = 30; o.y = 30; o.stun = 99; }
    m.me.x = 600; m.me.y = 420; m.me.fx = 1; m.me.fy = 0; m.me.off = 8; m.ball.owner = m.me; m.ball.x = 606; m.ball.y = 420; m.aim = { x: 1, y: 0 };
    return m;
  };
  const defender = m => m.players.find(o => o.team === 1 && !o.gk && o.stun === 99);
  const challenge = (m, d, dx) => {
    m.phase = 'live'; m.ball.owner = m.me; m.ball.x = m.me.x + 6; m.ball.y = m.me.y; m.me.fx = 1; m.me.fy = 0; m.me.stun = 0;
    d.x = m.me.x + dx; d.y = m.me.y; d.stun = 0; d.cd = 0;
    const before = m.fouls[1];
    for (let i = 0; i < 40 && m.fouls[1] === before && m.ball.owner === m.me; i++) Match.update(m, 1 / 60, { x: 0, y: 0 });
  };
  // The conditions: rain makes the pitch wet (and is never hot); tired legs lower your stamina and raise the risk.
  let m = make({ weather: 'rain', hot: true, fit: .5 });
  assert.equal(m.wet, true); assert.equal(m.hot, false);
  assert.equal(m.stamina, .85); assert.ok(m.riskK > 1.4);
  assert.ok(m.ref.name && m.ref.strict >= .75 && m.ref.strict <= 1.3 && ['strict', 'fair', 'lenient'].includes(m.ref.word));
  m = make({ weather: 'sun', hot: true });
  assert.equal(m.wet, false); assert.equal(m.hot, true); assert.equal(m.stamina, 1); assert.equal(m.riskK, 1);
  // From behind: a foul, a yellow card, a free kick with the wall a proper distance back.
  m = make();
  const d = defender(m);
  challenge(m, d, -12);
  assert.equal(m.fouls[1], 1); assert.equal(m.out.fouled, 1);
  assert.equal(d.yc, 1); assert.equal(m.yel[1], 1);
  assert.equal(m.phase, 'restart'); assert.ok(m.fk);
  assert.ok(m.players.filter(o => o.team === 1 && !o.gk).every(o => Math.hypot(o.x - m.ball.x, o.y - m.ball.y) >= 99), 'the wall stands back');
  // The same man again: a second yellow, and he is off.
  challenge(m, d, -12);
  assert.equal(d.yc, 2); assert.equal(m.red[1], 1); assert.equal(d.sentOff, true);
  for (let i = 0; i < 3; i++) Match.update(m, 1 / 60, { x: 0, y: 0 });
  assert.equal(m.players.includes(d), false);
  // From the front, at walking pace: a fair challenge, no foul.
  m = make();
  challenge(m, defender(m), 14);
  assert.equal(m.fouls[1], 0);
  // On tired legs a foul from behind can leave a knock: you play on, a little slower.
  m = make({ fit: .5 });
  challenge(m, defender(m), -12);
  assert.equal(m.knock, true); assert.equal(m.out.injury, 0); assert.notEqual(m.phase, 'off');
  // A penalty: you take it, everyone else out of the box, the keeper guesses a side as you strike it.
  m = make();
  Match.penalty(m, 0);
  assert.equal(m.pen.taker, m.me); assert.equal(m.phase, 'restart');
  for (let i = 0; i < 120 && m.phase !== 'live'; i++) Match.update(m, 1 / 60, { x: 0, y: 0 });
  assert.equal(m.phase, 'live');
  assert.ok(m.players.filter(o => !o.gk && !o.human).every(o => o.x <= Match.PL - 206), 'nobody else in the box');
  const k = m.players.find(o => o.gk && o.team === 1);
  assert.ok(k.x > Match.PL - 30, 'the keeper is on his line');
  for (let i = 0; i < 30; i++) Match.update(m, 1 / 60, { x: 0, y: 1, shoot: true });
  for (let i = 0; i < 3; i++) Match.update(m, 1 / 60, { x: 0, y: 1 });
  assert.equal(m.pen.taken, true); assert.equal(k.plan, m.ball.kickT);
  assert.equal(m.out.pens, 1);
  // Offside: in their half, ahead of the ball and beyond the second-last defender.
  m = make();
  for (const o of m.players) if (o.team === 1 && !o.gk) o.x = Match.PL - 300;
  const mate = m.players.find(o => o.team === 0 && !o.human && !o.gk);
  mate.x = Match.PL - 520; mate.y = 400; m.ball.owner = mate; m.ball.x = mate.x + 6;
  m.me.x = Match.PL - 220;
  assert.equal(Match.offsideAt(m, m.me), true);
  assert.equal(Match.offsideLine(m, 0), Match.PL - 300);
  m.me.x = Match.PL - 320; assert.equal(Match.offsideAt(m, m.me), false, 'level or behind is onside');
  m.me.x = mate.x - 20; assert.equal(Match.offsideAt(m, m.me), false, 'behind the ball');
  for (const o of m.players) if (o.team === 1) o.x = 300;
  m.me.x = 500; mate.x = 200; m.ball.x = 206; assert.equal(Match.offsideAt(m, m.me), false, 'in your own half');
  // Sprinting on empty legs for long enough pulls a hamstring and ends your match (every roll a sure thing here).
  const Z = withRandom(0, () => strikerSandbox()).Match;
  Z.init({ L: Striker, announce() {}, equippedAcc: () => ({}), career: () => career });
  m = make({ fit: .5 }, Z);
  m.stamina = .05; m.redT = 4.5;
  Z.update(m, 1 / 60, { x: 1, y: 0 });
  assert.equal(m.phase, 'off'); assert.equal(m.offWhy, 'injury');
  assert.equal(m.out.injury, 1); assert.equal(m.out.injuryId, 'hamstring');
  Z.simulateRest(m);
  assert.equal(m.phase, 'ft');
});

test('Free kicks: a wall at 9.15 m, the keeper off-centre, power decides the height, short or direct, and theirs too', () => {
  // Every roll is .5: no aim error and no power wobble, so a strike goes exactly where it was aimed.
  const { Match } = withRandom(.5, () => strikerSandbox());
  let career;
  Match.init({ L: Striker, announce() {}, equippedAcc: () => ({}), career: () => career });
  const make = () => {
    const c = Striker.newCareer({ name: 'Free Kick', country: 'ENG', position: 'ST' }); career = c;
    const plan = Striker.planMatch(c, Striker.fixture(c)); plan.role = 'Starter';
    const m = Match.create({ plan, career: c, kitUs: ['#2f6b5e', '#f4f2e8'], difficulty: 'normal', nation: ['#fff', '#000'] });
    m.phase = 'live';
    return m;
  };
  const PL = Match.PL, PWD = Match.PWD;
  // Too far out, or in the box, is not a shot at goal.
  let m = make();
  Match.freeKick(m, 0, PL / 2, PWD / 2);
  assert.equal(m.phase, 'restart');
  assert.equal(Match.fkDirect(m, 0, PL - 100, PWD / 2), false, 'inside the box it would be a penalty');
  // 22 m out: a wall of four, 9.15 m from the ball, keeper on his line towards the open side.
  m = make();
  Match.freeKick(m, 0, PL - 270, 470);
  assert.equal(m.phase, 'fk');
  const fk = m.fk, ball = { x: fk.x, y: fk.y };
  assert.equal(fk.taker, m.me); assert.equal(m.ball.owner, m.me);
  assert.equal(fk.members.length, 4);
  for (const w of fk.members) assert.ok(Math.abs(Math.hypot(w.p.x - ball.x, w.p.y - ball.y) - Match.WALL) < 12, 'the wall stands 9.15 m back');
  assert.ok(m.players.filter(p => p.team === 1 && !p.gk).every(p => Math.hypot(p.x - ball.x, p.y - ball.y) >= Match.WALL - 1));
  assert.ok(Math.abs(fk.k.x - PL) < 12 && Math.sign(fk.k.y - PWD / 2) === -fk.near, 'the keeper steps towards the side the wall leaves open');
  // The clock waits while you line it up.
  const clock = m.clock;
  Match.update(m, 1 / 60, { x: 0, y: 0 });
  assert.equal(m.clock, clock);
  // Only Curl and Driven without a specialty.
  assert.deepEqual(Match.fkStyles(m), ['curl', 'driven']);
  assert.equal(Match.fkStyle(m, 2), false);
  m.fkExtra = ['knuckle'];
  assert.equal(Match.fkStyle(m, 2), true); assert.equal(fk.style, 'knuckle');
  Match.fkStyle(m, 0);
  // Over the wall at the near post: the green part of the meter is a band, not all of it.
  fk.aim.u = fk.near * .6; fk.aim.v = .8;
  const band = Match.fkBand(m, fk), green = band.map((ok, i) => ok ? i : -1).filter(i => i >= 0);
  assert.ok(green.length > 2 && green.length < 21, band.join());
  // Hit it in the green: it clears the wall and is on target (a goal, or the keeper has to deal with it).
  fk.charge = green[Math.floor(green.length / 2)] / 20; fk.charging = true;
  Match.update(m, 1 / 60, { x: 0, y: 0, shoot: false });
  assert.equal(m.phase, 'live'); assert.equal(m.ball.type, 'shot');
  let crossed = null, keeper = false;
  for (let i = 0; i < 200 && m.phase === 'live' && !crossed; i++) {
    Match.update(m, 1 / 60, { x: 0, y: 0 });
    assert.notEqual(m.ball.type, 'block', 'it should not hit the wall');
    if (m.ball.last && m.ball.last.gk) keeper = true;
    if (m.ball.x >= PL - 1) crossed = { y: m.ball.y, z: m.ball.z };
  }
  assert.ok(keeper || m.score[0] === 1 || (crossed && Math.abs(crossed.y - PWD / 2) < 38 && crossed.z < 24), JSON.stringify(crossed));
  // Soft and low at the middle of the wall: into the wall, and the ball breaks loose.
  m = make();
  Match.freeKick(m, 0, PL - 270, 470);
  m.fk.aim.u = m.fk.near * .45; m.fk.aim.v = .35; m.fk.charge = 0; m.fk.charging = true;
  Match.update(m, 1 / 60, { x: 0, y: 0 });
  let blocked = false;
  for (let i = 0; i < 60 && !blocked; i++) { Match.update(m, 1 / 60, { x: 0, y: 0 }); blocked = m.ball.type === 'block'; }
  assert.ok(blocked, 'into the wall');
  // PASS takes it short.
  m = make();
  Match.freeKick(m, 0, PL - 270, 470);
  Match.action(m);
  assert.equal(m.phase, 'restart'); assert.equal(m.ball.owner, m.me);
  // Their free kick: they line it up, then strike it.
  m = make();
  const shots = m.shots[1];
  Match.freeKick(m, 1, 290, 380);
  assert.equal(m.phase, 'fk'); assert.equal(m.fk.team, 1); assert.ok(m.fk.members.every(w => w.p.team === 0 && !w.p.human));
  for (let i = 0; i < 120 && m.phase === 'fk'; i++) Match.update(m, 1 / 60, { x: 0, y: 0 });
  assert.equal(m.phase, 'live'); assert.equal(m.shots[1], shots + 1); assert.ok(Math.hypot(m.ball.vx, m.ball.vy) > 200);
});

test('Specialties: five legends behind career challenges, a skill tree and mastery each, and their match moves', () => {
  const LG = Striker.LG;
  const c = Striker.newCareer({ name: 'Legend Test', country: 'ENG', position: 'ST' });
  assert.deepEqual(LG.IDS, ['magician', 'king', 'machine', 'warrior', 'maestro']);
  assert.deepEqual(LG.LEGENDS.map(l => l.name), ['Ronaldinho', 'Thierry Henry', 'Cristiano Ronaldo', 'Sergio Ramos', 'Zinedine Zidane']);
  for (const l of LG.LEGENDS) { assert.equal(l.challenges.length, 3); assert.equal(l.levels.length, 5); assert.equal(l.tree.length, 5); }
  // Locked at first: each legend's own tree (D43; its first row is the D42 perks) waits on its legend.
  const rowNodes = Striker.trees(c).nodes.filter(n => n.tree.startsWith('lg:') && /:\d$/.test(n.id));
  assert.equal(rowNodes.length, 25);
  assert.equal(Striker.lockReason(c, rowNodes.find(n => n.id === 'lg:magician:0')), "Unlock Ronaldinho's specialty first");
  assert.deepEqual(LG.specials(c.legends), []);
  // Ronaldinho: 30 skill moves, 15 assists and a direct free kick. Two of three is not enough.
  c.totals.assists = 15; c.legends.prog.skills = 30;
  assert.deepEqual(LG.check(c), []);
  assert.deepEqual(LG.challenges(c, 'magician').map(x => x.done), [true, true, false]);
  // A match with a free-kick goal finishes it: the specialty opens, becomes active and earns mastery.
  const plan = Striker.planMatch(c, Striker.fixture(c));
  const out = { goals: 1, assists: 1, stops: 0, skills: 5, passes: 10, passDone: 8, misses: 0, for: 2, against: 0, fkGoals: 1, penGoals: 0 };
  const r = Striker.finishMatch(c, plan, out, () => .5);
  assert.deepEqual(r.legends.opened, ['magician']);
  assert.equal(c.legends.active, 'magician');
  assert.equal(c.legends.prog.fkGoals, 1); assert.equal(c.legends.prog.skills, 35);
  assert.ok(c.inbox.some(msg => /Specialty unlocked: Ronaldinho/.test(msg.title)));
  c.level = 4; c.sp = 5;
  assert.equal(Striker.lockReason(c, rowNodes.find(n => n.id === 'lg:magician:0')), '');
  assert.ok(Striker.unlock(c, 'lg:magician:0'));
  // Mastery: level 1 is a passive; level 2 the signature move; only the active specialty counts.
  c.legends.xp.magician = LG.MASTERY[0];
  assert.equal(LG.level(c.legends, 'magician'), 1);
  assert.equal(Striker.effects(c).skillCdCut, .12);
  c.legends.xp.magician = LG.MASTERY[1];
  assert.deepEqual(LG.specials(c.legends), ['magician']);
  assert.equal(LG.special(c.legends, 'magician').tier, 1);
  c.legends.xp.magician = LG.MASTERY[3];
  assert.equal(LG.special(c.legends, 'magician').tier, 2);
  assert.equal(Striker.effects(c).fkUnder, 1, 'level 4: the Under free kick');
  // Level 3: a live effect while winning.
  assert.equal(LG.live(c.legends, { diff: 1 }).on[0].name, 'Samba Smile');
  assert.equal(LG.live(c.legends, { diff: 0 }).on.length, 0);
  // A mastered legend perk stays when another specialty is active.
  c.legends.xp.magician = LG.MASTERY[4];
  c.totals.goals = 50; c.totals.assists = 20;
  assert.deepEqual(LG.trophy(c, 'league'), ['king']);
  assert.equal(c.legends.prog.titles, 1);
  assert.ok(Striker.setLegend(c, 'king'));
  const fx = Striker.effects(c);
  assert.equal(fx.followerBoost >= .25, true, 'The Magician perk stays');
  assert.equal(fx.fkUnder, undefined, 'the rest of Ronaldinho goes with him');
  assert.equal(Striker.setLegend(c, 'machine'), false, 'a locked specialty cannot be active');
  // An older save gets its counters from the trophies it already has.
  const old = JSON.parse(JSON.stringify(c));
  delete old.legends; old.trophies = ['Premier League 2026/27', 'FA Cup 2026/27', 'Champions League 2027/28'];
  const v = Striker.validate(old);
  assert.deepEqual([v.legends.prog.titles, v.legends.prog.finals, v.legends.prog.euros], [1, 2, 1]);
  assert.equal(v.legends.active, null);
});

test('Specialty moves in a match: Elastico, In Behind, Rocket, Crunch and Roulette', () => {
  const { Match } = withRandom(.5, () => strikerSandbox());
  let career;
  Match.init({ L: Striker, announce() {}, equippedAcc: () => ({}), career: () => career });
  const c = Striker.newCareer({ name: 'Legend Moves', country: 'ENG', position: 'ST' }); career = c;
  for (const id of Striker.LG.IDS) { c.legends.open[id] = true; c.legends.xp[id] = Striker.LG.MASTERY[1]; }
  const plan = Striker.planMatch(c, Striker.fixture(c)); plan.role = 'Starter';
  const m = Match.create({ plan, career: c, kitUs: ['#2f6b5e', '#f4f2e8'], difficulty: 'normal', nation: ['#fff', '#000'] });
  m.phase = 'live';
  const opps = m.players.filter(o => o.team === 1 && !o.gk);
  const setup = () => { m.specCd = {}; m.me.x = 600; m.me.y = 420; m.me.stun = 0; m.me.fx = 1; m.me.fy = 0; m.me.off = 8; m.ball.owner = m.me; m.ball.x = 606; m.ball.y = 420; m.aim = { x: 1, y: 0 }; for (const o of opps) { o.x = 30; o.y = 30; o.stun = 0; } };
  // Only the active specialty's move works.
  setup(); c.legends.active = 'king';
  assert.equal(Match.special(m, 'lg:magician'), false);
  // Elastico: the man in front is beaten and the ball stays with you.
  c.legends.active = 'magician'; setup(); opps[0].x = 640; opps[0].y = 421;
  assert.equal(Match.special(m, 'lg:magician'), true);
  assert.ok(opps[0].stun >= 1); assert.equal(m.ball.owner, m.me); assert.equal(m.out.skills, 1); assert.equal(m.specCd['lg:magician'], 9);
  // In Behind: faster, and never offside while it lasts.
  c.legends.active = 'king'; setup(); m.ball.owner = null;
  assert.equal(Match.special(m, 'lg:king'), true);
  assert.ok(m.dashT > 0 && m.dashK > 1.2);
  m.me.x = Match.PL - 100; const mate = m.players.find(o => o.team === 0 && !o.human && !o.gk); m.ball.owner = mate; m.ball.x = mate.x = 500;
  assert.equal(Match.offsideAt(m, m.me), false);
  // Crunch: off the ball, and every tackle wins it.
  c.legends.active = 'warrior'; setup(); m.ball.owner = opps[1]; opps[1].x = 615; opps[1].y = 420; opps[1].r = 99;
  assert.equal(Match.special(m, 'lg:warrior'), true);
  m.tackleCd = 0; Match.action(m);
  assert.equal(m.ball.owner, m.me);
  // Roulette: everyone close is beaten.
  c.legends.active = 'maestro'; setup(); opps[2].x = 620; opps[2].y = 430; opps[3].x = 590; opps[3].y = 410;
  assert.equal(Match.special(m, 'lg:maestro'), true);
  assert.ok(opps[2].stun > 0 && opps[3].stun > 0);
  // Rocket: a special shot at goal.
  c.legends.active = 'machine'; setup(); m.me.x = Match.PL - 300; m.ball.x = m.me.x + 6;
  assert.equal(Match.special(m, 'lg:machine'), true);
  assert.equal(m.ball.type, 'shot'); assert.ok(m.ball.vx > 400);
});

test("Legends' own trees: 20 unlocks each with street wear, skill moves, celebrations, boots, gear and upgrades", () => {
  const LG = Striker.LG, SH = require('../football-striker/shop.js'), TR = require('../football-striker/trees.js');
  const c = Striker.newCareer({ name: 'Tree Test', country: 'ENG', position: 'CB' });
  // Not in the Skills app any more: each legend has a tree of its own.
  assert.ok(!TR.TREE_LIST.some(([id]) => id === 'legends'));
  const t = Striker.trees(c);
  for (const id of LG.IDS) {
    const nodes = t.nodes.filter(n => n.tree === 'lg:' + id);
    assert.equal(nodes.length, 20, id);
    assert.deepEqual(t.rows['lg:' + id].map(r => r[0]), ['Perks', 'Signature', 'Skill moves', 'Street wear', 'Celebrations', 'Kit and gear']);
    assert.deepEqual([...new Set(nodes.map(n => n.kind))].sort(), ['acc', 'boots', 'celeb', 'gear', 'move', 'perk', 'sig', 'wear']);
    for (const n of nodes) { assert.ok(n.name && n.desc, n.id); if (n.item) assert.equal(SH.ITEM[n.item].legend, id); }
  }
  // The legends' own moves never appear in the Moves tree, and no shop sells their items.
  assert.ok(!t.nodes.some(n => n.tree === 'moves' && TR.MOVES[n.move].legend));
  assert.ok(Object.keys(SH.SHOPS).every(shop => !SH.ITEMS.some(it => it.shop === shop && it.legend)));
  const node = id => Striker.trees(c).nodes.find(n => n.id === id);
  // Locked until the specialty opens; some unlocks need a mastery level too.
  assert.equal(Striker.lockReason(c, node('lg:magician:wear0')), "Unlock Ronaldinho's specialty first");
  c.legends.open.magician = true; c.legends.active = 'magician'; c.level = 20; c.sp = 60;
  assert.equal(Striker.lockReason(c, node('lg:magician:sig0')), 'Reach Ronaldinho mastery 2');
  // Street wear: a jersey goes to your wardrobe.
  assert.ok(Striker.unlock(c, 'lg:magician:wear0'));
  assert.equal(c.life.owned['lg-mag-home'], true);
  assert.deepEqual([SH.ITEM['lg-mag-home'].look, SH.ITEM['lg-mag-home'].trim, SH.ITEM['lg-mag-home'].pattern], ['jersey', '#2f8f5b', 'plain']);
  // A skill move: a CB can now use Ronaldinho's Samba Shuffle, and it is equipped.
  assert.equal(Striker.lockReason(c, node('lg:magician:mv0')), '');
  assert.ok(!Striker.movePool(c).has('sambashuffle'));
  assert.ok(Striker.unlock(c, 'lg:magician:mv0'));
  assert.ok(Striker.movePool(c).has('sambashuffle') && c.unlocked['move:sambashuffle'] && c.equipped.includes('sambashuffle'));
  assert.ok(Striker.toggleEquip(c, 'sambashuffle') && !c.equipped.includes('sambashuffle'));
  assert.ok(Striker.toggleEquip(c, 'sambashuffle') && c.equipped.includes('sambashuffle'));
  // A celebration is used at once and joins the list.
  assert.ok(Striker.unlock(c, 'lg:magician:cel0'));
  assert.equal(c.look.celebration, 'Samba dance');
  assert.ok(Striker.celebrations(c).includes('Samba dance') && Striker.celebrations(c).includes('Knee slide'));
  // Kit: the headband, then signature boots with an effect that applies once worn, then gear for the home.
  assert.ok(Striker.unlock(c, 'lg:magician:kit0'));
  assert.ok(Striker.ownedAccessories(c).has('headband'));
  assert.ok(Striker.unlock(c, 'lg:magician:kit1'));
  assert.ok(c.boots.includes(10));
  const before = Striker.effects(c).comboWindow || 0;
  c.look.boots = 10;
  assert.ok(Math.abs((Striker.effects(c).comboWindow || 0) - before - .04) < 1e-9, 'boots now work');
  assert.equal(Striker.lockReason(c, node('lg:magician:kit2')), 'Reach Ronaldinho mastery 5');
  c.legends.xp.magician = LG.MASTERY[4];
  const style = SH.styleScore(c);
  assert.ok(Striker.unlock(c, 'lg:magician:kit2'));
  assert.equal(SH.styleScore(c), style + 6);
  // Signature upgrades: Elastico recharges 1.5 s sooner and is 20% stronger.
  assert.ok(Striker.unlock(c, 'lg:magician:sig0') && Striker.unlock(c, 'lg:magician:sig1'));
  const fx = Striker.effects(c), sp = LG.special(c.legends, 'magician', fx).sp, base = LG.LEGEND.magician.special;
  assert.deepEqual(sp.cd, base.cd.map(v => v - 1.5));
  assert.deepEqual(sp.stun, base.stun.map(v => Math.round(v * 1.2 * 100) / 100));
  // A D42 save's perks keep their ids; the new unlocks are not refunded.
  assert.ok(Striker.unlock(c, 'lg:magician:0'));
  const v = Striker.validate(JSON.parse(JSON.stringify(c)));
  for (const id of ['lg:magician:0', 'lg:magician:wear0', 'lg:magician:mv0', 'lg:magician:kit2']) assert.ok(v.unlocked[id], id);
  assert.equal(v.sp, c.sp);
});

test("Jersey street wear: drawn with its trim and pattern, and the wardrobe's icon shows them", () => {
  // art.js is browser-only (no module.exports): evaluate it here.
  const A = new Function(require('fs').readFileSync(require('path').join(__dirname, '../football-striker/art.js'), 'utf8') + '\nreturn StrikerArt;')(), SH = require('../football-striker/shop.js');
  const fills = [];
  const ctx = { set fillStyle(v) { fills.push(v); }, fillRect() {}, save() {}, restore() {}, translate() {}, scale() {} };
  A.icon(ctx, SH.ITEM['lg-cr7-away'], 0, 0, 16);
  assert.ok(fills.includes('#252921') && fills.includes('#d9a441'), 'black with gold pinstripes');
  for (const it of SH.ITEMS.filter(i => i.look === 'jersey')) { assert.ok(/^#[0-9a-f]{6}$/i.test(it.trim), it.id); assert.ok(['plain', 'sash', 'stripes'].includes(it.pattern), it.id); }
  assert.equal(A.BOOTS.length, 15);
});

test('A legend move upgraded in its tree: In Behind recharges sooner in a match', () => {
  const { Match } = withRandom(.5, () => strikerSandbox());
  let career;
  Match.init({ L: Striker, announce() {}, equippedAcc: () => ({}), career: () => career });
  const c = Striker.newCareer({ name: 'Upgrade Test', country: 'ENG', position: 'ST' }); career = c;
  c.legends.open.king = true; c.legends.active = 'king'; c.legends.xp.king = Striker.LG.MASTERY[2];
  c.level = 20; c.sp = 20;
  assert.ok(Striker.unlock(c, 'lg:king:sig0'));
  const plan = Striker.planMatch(c, Striker.fixture(c)); plan.role = 'Starter';
  const m = Match.create({ plan, career: c, kitUs: ['#2f6b5e', '#f4f2e8'], difficulty: 'normal', nation: ['#fff', '#000'] });
  m.phase = 'live';
  assert.equal(m.fx.lgCd, 1.5);
  assert.equal(Match.special(m, 'lg:king'), true);
  assert.equal(m.specCd['lg:king'], 12 - 1.5);
});

test("Legends' skill moves: each of the 15 plays its own trick in a match, stronger with mastery", () => {
  const { Match } = withRandom(.01, () => strikerSandbox());
  const TR = require('../football-striker/trees.js');
  let career = Striker.newCareer({ name: 'Trick Test', country: 'ENG', position: 'CB' });
  Match.init({ L: Striker, announce() {}, equippedAcc: () => ({}), career: () => career, text() {} });
  const ids = Object.keys(TR.MOVES).filter(id => TR.MOVES[id].legend);
  assert.equal(ids.length, 15);
  assert.equal(new Set(ids.map(id => TR.MOVES[id].trick)).size, 15, 'a trick of its own each');
  for (const id of ids) assert.ok(TR.MOVES[id].does, id);
  // Every legend's three moves are its own.
  for (const l of Striker.LG.LEGENDS) assert.deepEqual(l.more.moves.map(id => TR.MOVES[id].legend), [l.id, l.id, l.id]);
  const make = () => {
    const plan = Striker.planMatch(career, Striker.fixture(career)); plan.role = 'Starter';
    const m = Match.create({ plan, career, kitUs: ['#2f6b5e', '#f4f2e8'], difficulty: 'normal', nation: ['#fff', '#000'] });
    m.phase = 'live';
    for (const o of m.players) if (!o.gk && !o.human) { o.x = 30; o.y = 30; o.stun = 0; }
    const o = m.players.find(q => q.team === 1 && !q.gk);
    m.me.x = Match.PL / 2; m.me.y = Match.PWD / 2; m.me.vx = 200; m.aim = { x: 1, y: 0 };
    o.x = m.me.x + 28; o.y = m.me.y;
    m.ball.owner = m.me; m.ball.x = m.me.x + 6; m.ball.y = m.me.y; m.ball.z = 0; m.skillCd = 0;
    return { m, o };
  };
  const play = id => { const s = make(); assert.equal(Match.skill(s.m, id), true, id); return s; };
  let s = play('sambashuffle'); assert.ok(s.o.stun >= .7 && s.m.lgGuardT >= 2 && s.m.lgGuardK === .55);
  assert.ok(s.m.popups.some(pp => pp.text === 'Samba Shuffle!' && pp.big), 'its name, big');
  assert.ok(s.m.lgTrail && s.m.lgTrail.color === Striker.LG.LEGEND.magician.color);
  s = play('cheekynutmeg'); assert.ok(s.m.popups.some(pp => pp.text === 'Cheeky Nutmeg!' && pp.sub === 'Through the legs!'), 'with its line under it');
  assert.ok(!s.m.ball.owner && s.m.ball.type === 'knock' && s.m.ball.safeFor === s.m.me && s.m.ball.vx > 0 && s.o.stun >= 1.1);
  s = play('sambalob'); assert.ok(s.m.ball.type === 'knock' && s.m.ball.vz > 0 && s.m.ball.z > 0);
  s = play('bridge'); assert.ok(s.m.ball.type === 'knock' && s.m.dashT >= .9 && s.o.stun >= 1);
  s = play('glideturn'); assert.ok(s.m.dashT >= 1.5 && s.m.dashK === 1.18 && s.m.buff.kind === 'glide');
  s = play('openup'); assert.ok(s.m.lgShot && Math.abs(s.m.lgShot.acc - .4) < 1e-9);
  // The shot that follows uses it up.
  for (let i = 0; i < 20; i++) Match.update(s.m, 1 / 60, { x: 1, y: 0, shoot: true });
  Match.update(s.m, 1 / 60, { x: 1, y: 0 });
  assert.ok(s.m.ball.type === 'shot' && s.m.lgShot === null && s.m.popups.some(pp => pp.text === 'Open Up'));
  s = play('stutter'); assert.ok(s.o.stun >= 1.3 && s.m.burst >= .9);
  s = play('machinechop'); assert.ok(s.m.foulT > s.m.inv && s.m.foulK === .5 && Math.abs(s.m.me.y - Match.PWD / 2) === 16);
  s = play('stepstrike'); assert.ok(s.m.lgShot && s.m.lgShot.power === .1);
  s = play('shoulderdrop'); assert.ok(s.o.vx > 100 && s.m.inv >= 1);
  s = play('ironshield'); assert.ok(s.m.inv >= 1.6 && s.m.holdT > 1.6 && s.m.holdPass > 0);
  s = play('dragswitch'); assert.ok(s.m.lgPass && s.m.lgPass.long);
  Match.action(s.m); assert.ok(s.m.ball.type === 'pass' && s.m.lgPass === null && s.m.lgPassNow === null, 'the pass uses it up');
  s = play('heeltoheel'); assert.ok(Math.abs(s.m.me.y - Match.PWD / 2) === 18 && s.o.stun >= .9);
  s = play('velvetdrag'); assert.ok(s.m.lgGuardT >= 2.5 && s.m.lgGuardK === .4);
  s = play('thepause'); assert.ok(s.m.lgPass && s.m.lgPass.firm === .15 && s.m.me.vx === 0 && s.o.stun >= .8);
  // With Ronaldinho active at mastery 5 the shuffle lasts 40% longer.
  career.legends.open.magician = true; career.legends.active = 'magician'; career.legends.xp.magician = Striker.LG.MASTERY[4];
  s = play('sambashuffle'); assert.ok(Math.abs(s.m.lgGuardT - 2.8) < 1e-9 && s.o.stun > .97);
  // Not with the ball, nothing happens.
  s = make(); s.m.ball.owner = null; assert.equal(Match.skill(s.m, 'bridge'), false);
});

test('Goal celebrations (D45): every celebration you can have is animated, with whole bones at every moment', () => {
  const Cel = require('../football-striker/celebrate.js'), TR = require('../football-striker/trees.js'), LG = require('../football-striker/legends.js');
  const legendCelebs = LG.IDS.flatMap(id => LG.celebrations(Object.fromEntries(LG.treeNodes(LG.LEGEND[id]).filter(n => n.kind === 'celeb').map(n => [`lg:${id}:${n.key}`, true]))));
  const all = [...Striker.CELEBRATIONS, ...legendCelebs, ...TR.CELEB_NAMES];
  assert.equal(Striker.CELEBRATIONS.length, 8); assert.equal(legendCelebs.length, 10); assert.equal(TR.CELEB_NAMES.length, 12);
  assert.equal(new Set(all).size, 30, 'thirty different celebrations');
  for (const id of all) assert.ok(Cel.has(id), `${id} has an animation`);
  assert.deepEqual(new Set(Cel.list()), new Set(all), 'and no animation is left over');
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const bones = [['hipA', 'kneeA', 5.2], ['kneeA', 'ankA', 5.1], ['hipB', 'kneeB', 5.2], ['kneeB', 'ankB', 5.1], ['shA', 'elA', 3.4], ['elA', 'haA', 3.1], ['shB', 'elB', 3.4], ['elB', 'haB', 3.1], ['neck', 'head', 3.1]];
  for (const id of all) {
    const a = Cel.ANIMS[id];
    assert.ok(a.peak > 0 && a.peak <= 3, `${id}: a moment for the still card`);
    let low = Infinity, moved = 0;
    const first = Cel.frame(id, 0).J;
    for (let t = 0; t <= 3.3; t += 1 / 15) {
      const { J, key } = Cel.frame(id, t);
      assert.ok(key.startsWith(id + '@'));
      for (const [k, v] of Object.entries(J)) if (Array.isArray(v)) assert.ok(v.every(Number.isFinite), `${id} ${k} at ${t}`);
      for (const [p, q, l] of bones) assert.ok(Math.abs(d(J[p], J[q]) - l) < 1e-6, `${id}: ${p}–${q} keeps its length at ${t}`);
      for (const k of ['ankA', 'ankB', 'kneeA', 'kneeB', 'haA', 'haB', 'head', 'hipA']) low = Math.min(low, J[k][2]);
      moved = Math.max(moved, ...['haA', 'haB', 'head', 'ankA'].map(k => d(J[k], first[k])));
    }
    assert.ok(low > -.01 && low < 1.5, `${id}: on the grass, not under it (${low.toFixed(2)})`);
    assert.ok(moved > 2, `${id}: it moves`);
  }
  // The hands land where the celebration says: a finger to the lips, a salute at the brow, a cupped ear.
  const near = (id, t, hand, part, r) => { const { J } = Cel.frame(id, t); assert.ok(d(J[hand], J[part]) < r, `${id}: ${hand} by the ${part} (${d(J[hand], J[part]).toFixed(2)})`); };
  near('Shush', 1.2, 'haB', 'head', 3.4); near('Salute', 1.4, 'haB', 'head', 3.2); near('Cup the ear', 1.4, 'haA', 'head', 4);
  near('Heart hands', 1.3, 'haA', 'haB', 1.6); near('Kiss the ball', 1.3, 'haA', 'haB', 2.2);
  // The flips go all the way round: upside down in the middle, on their feet at the end.
  for (const id of ['Backflip', 'Front flip', 'Cartwheel']) {
    const mid = Cel.frame(id, Cel.ANIMS[id].peak).J, end = Cel.frame(id, 3).J;
    assert.ok(mid.head[2] < mid.ankA[2], `${id}: upside down at its peak`);
    assert.ok(end.head[2] > end.ankA[2] + 15, `${id}: standing at the end`);
  }
  // Every frame draws without throwing, still or moving, into the scene and the preview.
  const grad = { addColorStop() {} };
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => grad), set: (o, k, v) => { o[k] = v; return true; } });
  const S = { A: { player() {} }, text() {} };
  const m = { me: { look: {}, kit: ['#c33', '#fff'], acc: {}, name: 'Test' }, kits: [['#c33', '#fff'], ['#33c', '#fff']], plan: { us: { name: 'Us' }, them: { name: 'Them' } }, score: [1, 0] };
  for (const id of all) for (const still of [false, true]) for (let t = 0; t <= Cel.length(still); t += .25) {
    m.celeb = { id, min: 12, t, T: Cel.length(still), still };
    Cel.draw(ctx, m, S);
    Cel.preview(ctx, S, id, 0, 0, 144, 80, t, {}, ['#c33', '#fff'], {}, still);
  }
});

test('The Celebrate tree (D45): celebrations to unlock, perks that pay off when you score, and Mix', () => {
  const c = Striker.newCareer({ name: 'Party Test', country: 'ENG', position: 'ST' });
  assert.deepEqual(c.settings, { celebrate: 'full' });
  const TR = require('../football-striker/trees.js');
  assert.ok(TR.TREE_LIST.some(([id, label]) => id === 'celebrate' && label === 'Celebrate'));
  assert.equal(TR.TREE_LIST.length, 9);
  const nodes = Striker.allNodes(c).filter(n => n.tree === 'celebrate');
  assert.equal(nodes.length, 17);
  assert.equal(nodes.filter(n => n.kind === 'celeb').length, 12);
  assert.equal(new Set(nodes.map(n => n.id)).size, 17);
  for (const n of nodes) { assert.ok(n.desc && n.cost > 0 && n.req.level > 0, n.id); if (n.x) assert.deepEqual(n.req.nodes, [n.id.replace(/\d+$/, x => x - 1)]); }
  // In order along each row; unlocking one adds it to your list and puts it on.
  c.level = 30; c.sp = 60;
  assert.match(Striker.lockReason(c, nodes.find(n => n.id === 'cel:2:1')), /Airplane|previous/i);
  assert.equal(Striker.celebrations(c).length, 8);
  assert.equal(Striker.unlock(c, 'cel:2:0'), true);
  assert.equal(c.look.celebration, 'Airplane');
  assert.equal(Striker.unlock(c, 'cel:2:1'), true);
  assert.deepEqual(Striker.celebrations(c).slice(8), ['Airplane', 'Cartwheel']);
  // Mix needs Encore; with it, a goal can bring any celebration you have.
  c.look.celebration = Striker.MIX; Striker.validate(c);
  assert.equal(c.look.celebration, Striker.CELEBRATIONS[0], 'no Mix without Encore');
  assert.equal(Striker.unlock(c, 'cel:p:0'), true);
  c.look.celebration = Striker.MIX; Striker.validate(c);
  assert.equal(c.look.celebration, Striker.MIX);
  const seen = new Set(); for (let i = 0; i < 10; i++) seen.add(Striker.celebrationFor(c, () => i / 10));
  assert.deepEqual([...seen].sort(), Striker.celebrations(c).slice().sort());
  c.look.celebration = 'Cartwheel'; assert.equal(Striker.celebrationFor(c), 'Cartwheel');
  // A celebration you do not have falls back; so does a broken setting.
  c.look.celebration = 'Front flip'; c.settings = { celebrate: 'loud' }; Striker.validate(c);
  assert.equal(c.look.celebration, Striker.CELEBRATIONS[0]); assert.equal(c.settings.celebrate, 'full');
  delete c.settings; Striker.validate(c); assert.deepEqual(c.settings, { celebrate: 'full' });
  // Perks: rating and followers for each goal.
  for (const id of ['cel:p:1', 'cel:p:2', 'cel:p:3', 'cel:p:4']) assert.equal(Striker.unlock(c, id), true, id);
  const fx = Striker.effects(c);
  assert.equal(fx.celebMix, 1); assert.equal(fx.celebStamina, .15); assert.equal(fx.celebFans, 160); assert.equal(fx.celebRush, .1); assert.equal(fx.celebRating, .15);
  const plain = Striker.newCareer({ name: 'Plain', country: 'ENG', position: 'ST' });
  const outcome = { goals: 2, assists: 0, stops: 0, misses: 0, for: 2, against: 1 };
  assert.equal(Math.round((Striker.rateMatch(c, outcome) - Striker.rateMatch(plain, outcome)) * 10) / 10, .3);
});

test('A goal you score plays your celebration: the match waits, a tap skips, Short is a still card, Off is none', () => {
  global.StrikerCelebrate = require('../football-striker/celebrate.js');
  const Cel = global.StrikerCelebrate;
  try {
    const { Match } = strikerSandbox();
    const played = [];
    global.OGAudio = { play: s => played.push(s) };
    const career = Striker.newCareer({ name: 'Goal Test', country: 'ENG', position: 'ST' });
    career.level = 30; career.sp = 60;
    for (const id of ['cel:1:0', 'cel:1:1', 'cel:p:0', 'cel:p:1', 'cel:p:2', 'cel:p:3']) assert.equal(Striker.unlock(career, id), true);
    career.look.celebration = 'Robot';
    Match.init({ L: Striker, announce() {}, equippedAcc: () => ({}), career: () => career, text() {} });
    const plan = Striker.planMatch(career, Striker.fixture(career)); plan.role = 'Starter';
    const m = Match.create({ plan, career, kitUs: ['#2f6b5e', '#f4f2e8'], difficulty: 'normal', nation: ['#fff', '#000'] });
    m.phase = 'live';
    const score = () => {
      m.phase = 'live';
      for (const k of m.players) if (k.gk && k.team === 1) { k.x = Match.PL; k.y = 60; }
      const b = m.ball; b.owner = null; b.last = m.me; b.x = Match.PL - 6; b.y = Match.PWD / 2; b.z = 1; b.vx = 500; b.vy = 0; b.vz = 0; b.type = 'shot';
      for (let i = 0; i < 10 && m.phase === 'live'; i++) Match.update(m, 1 / 60, { x: 0, y: 0 });
    };
    global.OG.reducedMotion.matches = false;
    m.stamina = .3;
    const goals = m.score[0];
    score();
    assert.equal(m.score[0], goals + 1); assert.equal(m.out.goals, 1);
    assert.deepEqual([m.celeb.id, m.celeb.still, m.celeb.T], ['Robot', false, Cel.T]);
    assert.ok(m.stamina >= .45 && m.stamina < .47, 'Crowd Fever gives stamina back');
    assert.equal(m.rushT, 15, 'Goal Rush starts');
    assert.ok(m.log.some(l => /Robot!/.test(l.text || l)), 'the commentary names it');
    // The match holds still, play waits, and it ends on its own.
    const clock = m.clock, wait = m.wait;
    for (let i = 0; i < 60; i++) Match.update(m, 1 / 60, { x: 1, y: 0 });
    assert.equal(m.clock, clock); assert.equal(m.wait, wait); assert.equal(m.phase, 'goal');
    for (let i = 0; i < 400 && m.celeb; i++) Match.update(m, 1 / 60, { x: 0, y: 0 });
    assert.equal(m.celeb, null); assert.ok(played.includes('flip'));
    // Then the restart comes as usual, and Goal Rush runs down.
    for (let i = 0; i < 400 && m.phase === 'goal'; i++) Match.update(m, 1 / 60, { x: 0, y: 0 });
    assert.notEqual(m.phase, 'goal');
    m.phase = 'live'; for (let i = 0; i < 60; i++) Match.update(m, 1 / 60, { x: 0, y: 0 });
    assert.ok(m.rushT < 15 && m.rushT > 13, 'Goal Rush counts down in play');
    // A tap (the action button) skips to the end.
    score();
    Match.update(m, .3, { x: 0, y: 0 });
    Match.action(m);
    assert.ok(m.celeb.T - m.celeb.t <= .2 + 1e-9);
    for (let i = 0; i < 14; i++) Match.update(m, 1 / 60, { x: 0, y: 0 });
    assert.equal(m.celeb, null);
    // Short: a still card; reduced motion too. Off: straight on, but the perks still pay.
    career.settings.celebrate = 'short'; score();
    assert.deepEqual([m.celeb.still, m.celeb.T], [true, Cel.STILL_T]);
    m.celeb = null; career.settings.celebrate = 'full'; global.OG.reducedMotion.matches = true; score();
    assert.equal(m.celeb.still, true);
    m.celeb = null; career.settings.celebrate = 'off'; m.stamina = .2; score();
    assert.ok(!m.celeb, 'no scene'); assert.equal(m.phase, 'goal'); assert.ok(m.stamina > .2); assert.equal(m.out.celebs, 5);
    // Their goals bring no celebration.
    career.settings.celebrate = 'full'; m.phase = 'live';
    const b = m.ball; b.owner = null; b.last = m.players.find(p => p.team === 1 && !p.gk); b.x = 6; b.y = Match.PWD / 2; b.z = 1; b.vx = -500; b.vy = 0;
    for (const k of m.players) if (k.gk && k.team === 0) { k.x = 0; k.y = 60; }
    for (let i = 0; i < 10 && m.phase === 'live'; i++) Match.update(m, 1 / 60, { x: 0, y: 0 });
    assert.equal(m.phase, 'goal'); assert.ok(!m.celeb);
  } finally { delete global.StrikerCelebrate; }
});

// ---------- The manager's office (D46) ----------
const Boss = require('../football-striker/manager.js');
const officeCareer = (club = 'ENG3', position = 'ST', stat = 70) => {
  const c = Striker.newCareer({ name: 'Office Test', country: 'ENG', position, look: { skin: 0, hair: 0, hairColor: 0, boots: 0, number: 9, foot: 'Right' } });
  if (club) Striker.joinClub(c, club, seeded(2));
  for (const k of Object.keys(c.stats)) c.stats[k] = stat;
  return c;
};
const playClubMatch = (c, outcome, rng = seeded(5)) => {
  const plan = Striker.planMatch(c, Striker.fixture(c), rng);
  const res = Striker.finishMatch(c, plan, { goals: 0, assists: 0, stops: 0, misses: 0, for: 1, against: 1, ...outcome }, rng);
  return { plan, res };
};

test('Every club has its real manager (D48), a caretaker where the job is empty; academies have a director', () => {
  const youth = officeCareer(null), a = officeCareer('ENG3'), b = officeCareer('ESP0');
  const ma = Boss.manager(a), again = Boss.manager(officeCareer('ENG3'));
  assert.deepEqual(ma, again, 'the same club, the same manager');
  assert.equal(ma.name, 'Xabi Alonso'); assert.equal(ma.real, true); assert.equal(Boss.manager(b).name, 'José Mourinho');
  assert.equal(ma.age, 2026 - 1981, 'ages from the birth year, in the autumn the season starts');
  assert.equal(Boss.manager(a, 'ENG2').years, 2026 - 2019 + 1, 'Arteta: years at the club from his first season');
  assert.equal(Boss.manager(youth).title, 'Academy director'); assert.equal(Boss.manager(youth).real, false); assert.equal(ma.title, 'Manager');
  const styles = new Set();
  let caretakers = 0;
  for (const id of Object.keys(Striker.CLUBS)) {
    const m = Boss.manager(a, id), real = Striker.PEOPLE.club(id).manager;
    styles.add(m.style);
    assert.ok(Boss.STYLES[m.style] && /^\d(-\d)+$/.test(m.formation) && m.look.skin >= 0 && m.look.skin <= 5, id);
    if (real) {
      assert.equal(m.name, real.name); assert.equal(m.style, real.style); assert.equal(m.title, 'Manager');
      assert.ok(m.age == null ? !real.born : m.age >= 30 && m.age <= 75, `${m.name} ${m.age}`);
      assert.ok(m.years >= 1);
    } else {
      caretakers++;
      assert.equal(m.title, 'Caretaker manager'); assert.match(m.name, /^[A-Z][a-z]+ [A-Z][a-z]+$/);
      assert.ok(!Striker.TEAMMATES.includes(m.name.split(' ')[1]));
    }
  }
  assert.ok(caretakers <= 5, 'nearly every club has its real manager');
  assert.equal(styles.size, 4);
  // A manager whose birth year is not known gives no age, rather than a wrong one.
  const unsure = Object.keys(Striker.CLUBS).find(id => Striker.PEOPLE.club(id).manager && !Striker.PEOPLE.club(id).manager.born);
  const mu = Boss.manager(officeCareer(unsure), unsure);
  assert.equal(mu.age, null);
  assert.doesNotMatch(Boss.hear(officeCareer(unsure), 'Tell me about yourself, boss.').says, /null|undefined|NaN/);
});

test('Real players at every club (D48): two scorers each, legends left out, unique names per league', () => {
  const legends = new Set(Striker.MENTORS.map(m => m.name));
  for (const [id, club] of Object.entries(Striker.CLUBS)) {
    const list = Striker.PEOPLE.players(id);
    assert.equal(list.length, 3, id);
    for (const p of list) {
      assert.ok(['ST', 'W', 'CAM', 'CM'].includes(p.pos) && p.key && p.name.includes(p.key.split(' ')[0].replace(/-.*/, '')), `${id} ${p.name}`);
      assert.ok(!legends.has(p.name), `${p.name} is a legend you train with, not a club player here`);
      assert.ok(!p.born || 2025 - p.born >= 18, `${p.name}: adults only`);
    }
  }
  for (const lg of Object.values(Striker.LEAGUES)) {
    const keys = lg.clubs.flatMap(cl => Striker.PEOPLE.players(cl.id).map(p => p.key.toLowerCase()));
    assert.equal(new Set(keys).size, keys.length, `${lg.name}: one player per key`);
  }
  // The league's scorers: real players at the other clubs; your club's are your team-mates.
  const c = officeCareer('ENG3'), rows = Striker.leagueScorers(c);
  assert.equal(rows.length, c.league.teams.length * 2);
  const arsenal = rows.filter(r => r.team === 'ENG2').map(r => r.name);
  assert.deepEqual(arsenal, ['Viktor Gyökeres', 'Bukayo Saka']);
  const ours = rows.filter(r => r.team === 'ENG3');
  assert.deepEqual(ours.map(r => r.name), Striker.clubScorers(c));
  assert.ok(ours.every(r => r.mate && Striker.TEAMMATES.includes(r.name)));
  assert.ok(c.league.scorers.filter(r => r.team === 'ENG3').every(r => !Striker.TEAMMATES.includes(r.name)), 'stored rows keep the club\'s real names');
  // The two mates play up front in the squad.
  const sq = Boss.squad(c), [s1, s2] = Striker.clubScorers(c);
  assert.equal(sq.find(p => p.name === s1).pos, 'ST'); assert.ok(['ST', 'W'].includes(sq.find(p => p.name === s2).pos));
  assert.ok(Striker.topScorers(c, 99).some(r => r.name === 'Bukayo Saka' && r.club === 'ARS'));
  // The academy's U18 league keeps invented names (no real minors).
  const y = officeCareer(null);
  assert.ok(Striker.leagueScorers(y).filter(r => !r.mate).every(r => /^[A-Z]\. [A-Z]/.test(r.name)));
});

test('Old saves get the real scorers (D48), goals kept; a live goal is credited to its named scorer', () => {
  const c = officeCareer('ENG3');
  c.league.scorers.forEach((r, i) => { r.name = `N. Old${i}`; r.goals = i; });
  const v = Striker.validate(JSON.stringify(c));
  const ars = v.league.scorers.filter(r => r.team === 'ENG2');
  assert.deepEqual(ars.map(r => r.name), ['Viktor Gyökeres', 'Bukayo Saka']);
  assert.deepEqual(ars.map(r => r.goals), [4, 5], 'goals stay');
  // A live match: the other side's goals go to the players the commentary named.
  const d = officeCareer('ENG3'), fx = Striker.fixture(d), them = Striker.PEOPLE.players(fx.them.id);
  const res = playClubMatch(d, { for: 0, against: 3, theirs: [them[1].name, them[2].name, 'Somebody Else'] });
  assert.ok(res.res);
  const rows = d.league.scorers.filter(r => r.team === fx.them.id), goals = n => rows.find(r => r.name === n)?.goals || 0;
  assert.equal(goals(them[1].name), 1); assert.equal(goals(them[2].name), 1, 'a third forward gets a row of their own');
  assert.equal(rows.reduce((a, r) => a + r.goals, 0), 3, 'the unnamed goal goes by share');
  assert.equal(Striker.validate(JSON.stringify(d)).league.scorers.filter(r => r.team === fx.them.id).length, 3);
});

test('The office knows real players by the names people use (D48)', () => {
  const c = officeCareer('ENG3');
  const act = q => Boss.understand(c, q).act;
  assert.deepEqual(act('What do you think of Gyokeres?'), { topic: 'rival', arg: 'Viktor Gyökeres' }, 'accents optional');
  assert.deepEqual(act('what about saka'), { topic: 'rival', arg: 'Bukayo Saka' });
  assert.deepEqual(act('tell me about Foden'), { topic: 'rival', arg: 'Phil Foden' }, 'a club\'s third named player too');
  assert.deepEqual(act('what about Vinicius'), { topic: 'rival', arg: 'Vinícius Júnior' }, 'by the name people use');
  assert.deepEqual(act('what about Jonathan David'), { topic: 'rival', arg: 'Jonathan David' }, 'abroad, by full name');
  assert.equal(act('what about david'), null, 'a common name alone is not someone abroad');
  assert.deepEqual(act('What do you think of Haland?'), { topic: 'legend', arg: 'haaland' }, 'legends stay legends');
  let says = Boss.hear(c, 'What do you think of Saka?').says;
  assert.match(says, /^Bukayo Saka of Arsenal: 25, their winger, 0 league goals\./);
  says = Boss.hear(c, 'tell me about Hojlund').says;
  assert.match(says, /Rasmus Højlund of Napoli: 23, their striker\..*They play in Italy, not in our league\./);
  says = Boss.hear(c, 'is palmer good').says;
  assert.match(says, /^Cole Palmer\? Not in my squad this season\. Up front I have /);
  // The shortlist: real positions and ages.
  const list = Boss.shortlist(c);
  assert.ok(list.length && list.every(p => p.from !== 'ENG3' && Striker.PEOPLE.player(p.name).pos === p.pos));
  // Claude's rules: the game's version of a real manager, and nothing about real lives.
  const rules = Boss.brainTurns(c, [{ who: 'me', text: 'hi' }])[0].content;
  assert.match(rules, /You are Xabi Alonso, the manager of Chelsea/);
  assert.match(rules, /Xabi Alonso is a real football manager; you play the game's version of them\./);
  assert.match(rules, /say nothing about anyone's private life/);
  assert.match(rules, /Their forwards: /);
  // A suggested signing can name a player abroad, never one of the club's own real players.
  assert.match(Boss.decide(c, { decision: 'suggest_signing', player: 'Lautaro Martínez' }).says, /Lautaro Martínez from Inter/);
  const d = officeCareer('ENG3');
  assert.throws(() => Boss.decide(d, { decision: 'suggest_signing', player: 'Cole Palmer' }), /not in our squad/);
});

test('Every topic answers from your career, for academy and first-team players', () => {
  for (const c of [officeCareer(null), officeCareer('ENG3'), officeCareer('ITA0', 'CB')]) {
    assert.match(Boss.open(c).says, /Office|What is on your mind/);
    for (const t of Boss.TOPICS) {
      const r = Boss.talk(c, { topic: t.id });
      assert.equal(r.you, t.you);
      assert.ok(r.says.length > 10 && !/undefined|NaN|\[object|null/.test(r.says), `${t.id}: ${r.says}`);
      for (const o of r.options) { const r2 = Boss.talk(c, o.act); assert.ok(r2.says && !/undefined|NaN|\[object/.test(r2.says), `${t.id} → ${o.label}: ${r2.says}`); }
    }
    assert.ok(c.office.log.length <= 16);
  }
  // Facts in the answers are the career's.
  const c = officeCareer('ENG3');
  c.seasonStats.apps = 4; c.seasonStats.goals = 3; c.seasonStats.assists = 1; c.seasonStats.ratingSum = 30;
  assert.match(Boss.talk(c, { topic: 'form' }).says, /4 matches, 3 goals, 1 assist, an average of 7\.5/);
  c.injury = { id: Striker.INJURIES[0].id, name: Striker.INJURIES[0].name, days: 3, total: 3 };
  assert.match(Boss.talk(c, { topic: 'fitness' }).says, /3 days to go/);
  assert.match(Boss.talk(c, { topic: 'contract' }).says, new RegExp(`until ${Striker.seasonLabel(c.contract.until).replace('/', '\\/')}`));
  assert.match(Boss.talk(c, { topic: 'match' }).says, new RegExp(Striker.fixture(c).them.name));
});

test('The manager understands questions typed in your own words', () => {
  const c = officeCareer('ENG3');
  const topic = q => Boss.understand(c, q).act?.topic;
  assert.equal(topic('Can I get a pay rise?'), 'contract');
  assert.equal(topic('I want to extend my contract'), 'contract');
  assert.deepEqual(Boss.understand(c, 'Why am I always on the bench?').act, { topic: 'why', arg: 'role' });
  assert.equal(topic('Give me more playing time'), 'minutes');
  assert.equal(topic('I want to leave this club'), 'leave');
  assert.equal(topic("I don't want to leave"), 'stay');
  assert.equal(topic('What do you think of Novak?'), 'mate');
  assert.equal(Boss.understand(c, 'what about novak').act.arg, 'Novak');
  assert.equal(topic('Who is our best player?'), 'mates');
  assert.equal(topic('Who are the best strikers in the league?'), 'stars');
  assert.equal(topic('Is Liverpool interested in me?'), 'club');
  assert.equal(Boss.understand(c, 'is liverpool watching me').act.arg, 'ENG1');
  assert.deepEqual(Boss.understand(c, 'Should we press high on Saturday?').act, { topic: 'match', arg: 'press' });
  assert.deepEqual(Boss.understand(c, 'Can we sign a striker?').act, { topic: 'pitch', arg: 'ST' });
  assert.deepEqual(Boss.understand(c, 'I will score 25 goals this season').act, { topic: 'target', arg: 25 });
  assert.equal(topic('Can I be captain?'), 'captain');
  assert.deepEqual(Boss.understand(c, 'Will we win the league?').act, { topic: 'predict', arg: 'league' });
  assert.equal(topic('How is the season going?'), 'table');
  assert.equal(topic('Am I in the right position? I could play winger'), 'position');
  assert.equal(topic('when do I get called up by england'), 'country');
  assert.equal(topic('tell me a joke'), 'joke');
  assert.equal(topic('hello boss'), 'hello');
  assert.equal(topic('you are useless'), 'rude');
  assert.equal(topic('qwerty zxcv'), undefined);
  // Typed questions go through the same answers; nonsense gets a polite nudge with topics.
  const r = Boss.hear(c, 'qwerty zxcv');
  assert.equal(r.you, 'qwerty zxcv'); assert.equal(r.topic, 'unknown'); assert.equal(r.options.length, 3);
  assert.equal(Boss.hear(c, '   '), null);
  // Rudeness costs trust; accents in club names are fine.
  const before = c.office.trust; Boss.hear(c, 'you are an idiot'); assert.equal(c.office.trust, before - 3);
  assert.ok(Boss.understand(c, 'what about atletico madrid').act.topic === 'club');
});

test('The manager reads typos, remembers the talk and follows up (D47)', () => {
  const c = officeCareer('ENG3');
  const act = q => Boss.understand(c, q).act;
  assert.equal(act('can we tlak about my contarct').topic, 'contract');
  assert.deepEqual(act('What do you think of Haland?'), { topic: 'legend', arg: 'haaland' });
  assert.match(Boss.hear(c, 'What do you think of Haland?').says, /Erling Haaland\? .*Manchester/);
  // Pronouns go to whoever we were just talking about.
  Boss.hear(c, 'What do you think of Novak?');
  assert.deepEqual(act('and him?'), { topic: 'mate', arg: 'Novak' });
  assert.deepEqual(act('is he better than messi'), { topic: 'compare', arg: [{ kind: 'mate', id: 'Novak' }, { kind: 'legend', id: 'messi' }] });
  // "Yes" takes the manager's suggestion; "why?" explains the last answer; "no" takes the way out.
  const plan = Boss.hear(c, 'How do we beat the next team?');
  const rec = plan.options.find(o => o.primary).act.arg;
  assert.equal(Boss.hear(c, 'yes').topic, 'match');
  assert.equal(c.office.plan.id, rec);
  const why = Boss.hear(c, 'why?');
  assert.equal(why.topic, 'why'); assert.match(why.says, new RegExp(Striker.GAME_PLANS[rec].name));
  Boss.hear(c, 'I want to leave');
  assert.equal(Boss.hear(c, 'no').topic, 'stay'); assert.equal(c.office.listed, false);
  assert.match(Boss.hear(c, 'tell me more').says, /window/);
  assert.deepEqual(act('yes'), { topic: 'ack' }); assert.equal(Boss.hear(c, 'ok').topic, 'ack');
  // A broken memory from an old or edited save is ignored.
  c.office.ctx = 'nonsense';
  assert.deepEqual(act('why'), { topic: 'why', arg: null }); assert.equal(Boss.hear(c, 'why').topic, 'why');
});

test('Direct answers: numbers, starting places, predictions, comparisons, advice and feelings (D47)', () => {
  const c = officeCareer('ENG3');
  c.seasonStats.apps = 5; c.seasonStats.goals = 4; c.seasonStats.assists = 2; c.seasonStats.ratingSum = 36;
  assert.match(Boss.hear(c, 'How many goals do I have?').says, /^4 goals this season in 5 matches\./);
  const money = Boss.hear(c, 'How much do I earn and when does my contract end?');
  assert.equal(money.topic, 'facts'); assert.match(money.says, new RegExp(Striker.seasonLabel(c.contract.until).replace('/', '\\/')));
  assert.match(Boss.hear(c, 'do you trust me?').says, /out of 100/);
  // Will I start? The answer follows the squad role.
  const role = Striker.squadRole(c, Striker.team(c.league, c.club).rating);
  assert.match(Boss.hear(c, 'Will I start on Saturday?').says, role === 'Starter' ? /^Yes/ : role === 'Rotation' ? /^Maybe/ : /^No/);
  assert.equal(Boss.understand(c, 'Can we beat them on Saturday?').act.arg, 'match');
  assert.deepEqual(Boss.understand(c, 'Will we go down?').act, { topic: 'predict', arg: 'drop' });
  assert.match(Boss.hear(c, 'Can we win the league?').says, /favourites|We can|surprise|Survival/);
  // Comparisons use the real numbers.
  const novak = Boss.squad(c).find(p => p.name === 'Novak');
  assert.match(Boss.hear(c, 'Am I better than Novak?').says, new RegExp(`you ${Striker.ovr(c)}, Novak ${novak.rating}`));
  // Advice names the weakest detail and a legend who teaches it.
  for (const k of Object.keys(c.stats)) c.stats[k] = 70;
  c.stats.vision = 40;
  const tip = Boss.hear(c, 'What should I work on?');
  assert.equal(tip.topic, 'advice'); assert.match(tip.says, /Vision/); assert.match(tip.says, /(Andrea Pirlo|Xavi Hernández|Luka Modrić|Kevin De Bruyne)/);
  const liverpool = Object.values(Striker.CLUBS).find(x => x.name === 'Liverpool').id;
  assert.deepEqual(Boss.understand(c, 'Should I join Liverpool?').act, { topic: 'advice', arg: liverpool });
  assert.match(Boss.hear(c, 'should i leave?').says, /^(Honestly|Not yet|I will be honest|I do not like)/);
  // Feelings: the manager listens, and that is worth a little trust once a week.
  const t0 = c.office.trust;
  assert.equal(Boss.hear(c, "I'm nervous about the next match").topic, 'feel');
  assert.equal(c.office.trust, t0 + 1);
  Boss.hear(c, 'I feel so nervous'); assert.equal(c.office.trust, t0 + 1);
  // A dream club is remembered and mentioned later.
  Boss.hear(c, 'My dream is to play for Real Madrid');
  const madrid = Object.values(Striker.CLUBS).find(x => x.name === 'Real Madrid').id;
  assert.equal(c.office.dream, madrid);
  assert.match(Boss.talk(c, { topic: 'club', arg: madrid }).says, /Your dream club/);
  assert.match(Boss.hear(c, 'what is offside?').says, /second-last defender/);
  // Several questions: up to two answers; rudeness anywhere is rudeness.
  const two = Boss.hear(c, 'Can I be captain? And what about the transfer window?');
  assert.equal(two.topic, 'captain+transfers');
  const before = c.office.trust;
  assert.equal(Boss.hear(c, 'hello. you are useless. will i start?').topic, 'rude'); assert.equal(c.office.trust, before - 3);
});

test('What Claude reads on claude.ai, and the one tool it may use (D47)', () => {
  const c = officeCareer('ENG3');
  c.seasonStats.apps = 3; c.seasonStats.goals = 2; c.seasonStats.ratingSum = 21;
  const mgr = Boss.manager(c);
  const turns = Boss.brainTurns(c, [{ who: 'boss', text: 'Come in.' }, { who: 'me', text: 'Can I start?' }], { tools: true });
  assert.equal(turns[0].role, 'user'); assert.equal(turns[turns.length - 1].role, 'user');
  assert.deepEqual(turns.slice(1).map(t => t.role), ['assistant', 'user']);
  assert.match(turns[0].content, new RegExp(`You are ${mgr.name}, the manager of ${Striker.team(c.league, c.club).name}`));
  assert.match(turns[0].content, /3 matches, 2 goals/);
  assert.match(turns[0].content, /office_decision/);
  assert.doesNotMatch(turns[0].content, /cannot make club decisions/);
  assert.match(Boss.brainTurns(c, [{ who: 'me', text: 'hi' }], { tools: false })[0].content, /cannot make club decisions/);
  assert.ok(turns[0].content.length < 12000);
  // History is trimmed and a talk that ends on the manager still ends on a user turn.
  const long = Array.from({ length: 30 }, (_, i) => ({ who: i % 2 ? 'me' : 'boss', text: `line ${i}` }));
  const t2 = Boss.brainTurns(c, long.slice(0, 29));
  assert.ok(t2.length <= 14); assert.equal(t2[t2.length - 1].role, 'user');
  // The tool makes the same decisions as the buttons.
  const p = Boss.decide(c, { decision: 'game_plan', plan: 'counter' });
  assert.equal(c.office.plan.id, 'counter'); assert.match(p.forClaude.decision, /Hit them on the break/);
  const leave = Boss.decide(c, { decision: 'transfer_request' });
  assert.equal(c.office.listed, false); assert.deepEqual(leave.forClaude.buttons, ['Yes, I want to leave', 'No, I will stay']);
  assert.equal(leave.options[0].act.arg, 'yes');
  assert.throws(() => Boss.decide(c, { decision: 'give_me_money' }), /must be one of/);
  assert.throws(() => Boss.decide(c, { decision: 'suggest_signing', player: 'Novak' }), /already plays for us/);
  const tg = Boss.decide(c, { decision: 'season_target', target: 'fair' });
  assert.equal(c.office.target.bold, false); assert.match(tg.says, /Done:/);
  // Claude's words are made safe for the pixel font and the chat bubble.
  assert.equal(Boss.tidy('**Look**, kid — “you’re” good 👍\n- really 😀 Já está ótimo. Привет'), 'Look, kid — "you\'re" good really Já está ótimo.');
  const cut = Boss.tidy('This is a sentence. '.repeat(40));
  assert.ok(cut.length <= 420); assert.match(cut, /\.$/);
  // What the built-in ear still does when Claude answers.
  const t0 = c.office.trust; Boss.notice(c, 'you are useless'); assert.equal(c.office.trust, t0 - 3);
  Boss.notice(c, 'I grew up supporting Liverpool'); assert.equal(c.office.dream, Object.values(Striker.CLUBS).find(x => x.name === 'Liverpool').id);
});

test('A game plan from the office changes the next match, then expires', () => {
  const c = officeCareer('ENG3');
  const base = Striker.effects(c);
  const r = Boss.talk(c, { topic: 'match', arg: 'counter' });
  assert.match(r.says, /Hit them on the break it is/);
  assert.deepEqual(c.office.plan, { id: 'counter', week: c.week, season: c.season });
  const fx = Striker.effects(c);
  assert.equal((fx.burstBoost || 0) - (base.burstBoost || 0), .5);
  assert.equal((fx.longPass || 0) - (base.longPass || 0), .2);
  const { res } = playClubMatch(c, { goals: 1, for: 2, against: 0 });
  assert.equal(c.office.plan, null); assert.ok(res.boss);
  assert.equal(Striker.effects(c).burstBoost || 0, base.burstBoost || 0);
  // Stale plans do not count; low trust means the manager's own plan.
  c.office.plan = { id: 'press', week: c.week - 3, season: c.season };
  assert.equal(Striker.effects(c).tackleWindow || 0, base.tackleWindow || 0);
  c.office.trust = 20; c.office.plan = null;
  const rec = Boss.talk(c, { topic: 'match' }).options.find(o => o.primary).act.arg;
  const pick = Object.keys(Striker.GAME_PLANS).find(id => id !== rec);
  assert.match(Boss.talk(c, { topic: 'match', arg: pick }).says, /We play my way/);
  assert.equal(c.office.plan.id, rec, 'the manager overrules');
});

test('Playing time: promises of starts are kept, and chances can be earned', () => {
  const c = officeCareer('ENG0', 'ST', 55);
  assert.equal(Striker.squadRole(c, Striker.fixture(c).us.rating), 'Bench');
  c.office = null; Striker.office(c).trust = 50;
  const r = Boss.talk(c, { topic: 'minutes' });
  assert.match(r.says, /Next match you get more minutes/);
  assert.equal(c.office.promise.kind, 'chance');
  assert.equal(Striker.planMatch(c, Striker.fixture(c), seeded(1)).role, 'Rotation', 'the chance comes off the bench earlier');
  // Asking again the same week does not help.
  const t = c.office.trust; Boss.talk(c, { topic: 'minutes' }); assert.ok(c.office.trust <= t);
  playClubMatch(c, { goals: 1 });
  assert.deepEqual(c.office.promise, { kind: 'start', left: 3 });
  assert.ok(c.inbox.some(m => m.title === 'You earned your starts'));
  for (let i = 0; i < 3; i++) { const { plan } = playClubMatch(c, {}); assert.equal(plan.role, 'Starter'); }
  assert.equal(c.office.promise, null);
  // High trust and good form: a straight promise. Low trust: a no, and a little less trust.
  const d = officeCareer('ENG0', 'ST', 55); Striker.office(d).trust = 90; d.form = 80;
  Boss.talk(d, { topic: 'minutes' }); assert.deepEqual(d.office.promise, { kind: 'start', left: 2 });
  const e = officeCareer('ENG0', 'ST', 55); Striker.office(e).trust = 20;
  Boss.talk(e, { topic: 'minutes' }); assert.equal(e.office.promise, null); assert.equal(e.office.trust, 18);
});

test('Transfer talk: tipped signings, transfer requests and contract backing', () => {
  const c = officeCareer('ENG3');
  const list = Boss.talk(c, { topic: 'pitch' });
  assert.ok(list.options.length >= 2);
  const tip = list.options[0].act;
  Boss.talk(c, tip);
  assert.equal(c.office.pitch.name, tip.arg.name);
  assert.match(Boss.talk(c, { topic: 'pitch' }).says, /One at a time/);
  const before = Striker.teamStrength(c, Striker.fixture(c).us);
  c.office.trust = 100;
  const out = Striker.officeWindow(c, () => 0);
  assert.equal(out.done, true); assert.equal(c.office.pitch, null); assert.equal(c.office.signings.length, 1);
  assert.ok(Math.abs(Striker.teamStrength(c, Striker.fixture(c).us) - before - .6) < 1e-9, 'the signing makes the team stronger');
  assert.ok(c.inbox.some(m => m.title === `Signed: ${tip.arg.name}`));
  // Asking to leave: a confirmation first, then the list, and offers are sure to come.
  assert.equal(Boss.talk(c, { topic: 'leave' }).options.length, 2);
  assert.equal(c.office.listed, false);
  const trust = c.office.trust;
  Boss.talk(c, { topic: 'leave', arg: 'yes' });
  assert.equal(c.office.listed, true); assert.equal(c.office.trust, trust - 12);
  assert.ok(Striker.transferOffers(c, seeded(3), true).length >= 2);
  Boss.talk(c, { topic: 'stay' }); assert.equal(c.office.listed, false);
  // Contract: the manager sends you to the board, and trust buys patience.
  const r = Boss.talk(c, { topic: 'contract' });
  assert.ok(r.options.some(o => o.act.topic === 'talks'));
  assert.equal(Boss.talk(c, { topic: 'talks' }).action, 'talks');
  const talks = Boss.backTalks(c);
  assert.equal(talks.renew, true); assert.equal(talks.backed, true); assert.equal(talks.patience, talks.start); assert.match(talks.line, /put in a word/);
  // A new club means a new manager and a fresh office.
  Striker.joinClub(c, 'ESP0', seeded(4));
  assert.equal(Striker.office(c).club, 'ESP0'); assert.equal(c.office.trust, 50); assert.equal(c.office.signings.length, 0);
});

test('Season targets pay a bonus at the end; the armband needs matches, a place and trust', () => {
  const c = officeCareer('ENG3', 'ST', 80);
  const offer = Boss.talk(c, { topic: 'target' });
  assert.equal(offer.options.length, 3);
  Boss.talk(c, { topic: 'target', arg: 'bold' });
  const t = c.office.target;
  assert.equal(t.kind, 'goals'); assert.equal(t.bold, true); assert.ok(t.value >= 3);
  c.seasonStats.goals = t.value;
  const money = c.money, rep = c.rep;
  const res = Striker.officeSeason(c);
  assert.equal(res.met, true); assert.ok(c.money > money); assert.equal(c.rep, rep + 15); assert.equal(c.office.target, null);
  // Defenders get an average-rating target.
  const d = officeCareer('ENG3', 'CB', 80);
  Boss.talk(d, { topic: 'target', arg: 'safe' });
  assert.deepEqual([d.office.target.kind, d.office.target.value], ['rating', 6.8]);
  d.seasonStats.apps = 10; d.seasonStats.ratingSum = 60;
  assert.equal(Striker.officeSeason(d).met, false);
  // Captaincy.
  const k = officeCareer('ENG3', 'ST', 90);
  assert.match(Boss.talk(k, { topic: 'captain' }).says, /10 more matches/);
  k.apps = 12; k.office.trust = 80; k.office.asked = {};
  assert.match(Boss.talk(k, { topic: 'captain' }).says, /armband is yours/);
  assert.equal(k.office.captain, 'ENG3');
  k.office.trust = 39; Striker.officeAfterMatch(k, { goals: 0 }, 6.5);
  assert.equal(k.office.captain, null, 'losing trust costs the armband');
  assert.ok(k.inbox.some(m => m.title === 'Armband gone'));
});

test('Old and broken office saves load', () => {
  const c = officeCareer('ENG3');
  const old = JSON.parse(JSON.stringify(c)); delete old.office;
  const v = Striker.validate(old); assert.equal(v.office, undefined); assert.equal(Striker.office(v).trust, 50);
  const bad = JSON.parse(JSON.stringify(c)); bad.office = { trust: 'lots' };
  assert.equal(Striker.validate(bad).office, null);
  const odd = JSON.parse(JSON.stringify(c)); Striker.office(odd); odd.office.trust = 140; odd.office.plan = { id: 'nope', week: 1, season: 1 }; odd.office.promise = { kind: 'forever' };
  const ok = Striker.validate(odd).office;
  assert.deepEqual([ok.trust, ok.plan, ok.promise], [100, null, null]);
});

// ---------- D49: the World Cup and the Ballon d'Or night ----------
const wcCareer = (country = 'ENG', club = 'ENG3', called = true, stat = 80) => {
  const c = Striker.newCareer({ name: 'Cup Test', country, position: 'ST', look: { skin: 0, hair: 0, hairColor: 0, boots: 0, number: 9, foot: 'Right' } });
  if (club) Striker.joinClub(c, club, seeded(2));
  for (const k of Object.keys(c.stats)) c.stats[k] = stat;
  c.intl.called = called;
  return c;
};
const playIntl = (c, fx, outcome, rng = seeded(9)) => Striker.finishMatch(c, Striker.planMatch(c, fx, rng), { goals: 0, assists: 0, stops: 0, misses: 0, for: 1, against: 1, ...outcome }, rng);
// The summer of a World Cup season, its qualifying played, the tournament drawn.
const wcSummer = (country = 'ENG', called = true) => {
  const c = wcCareer(country, 'ENG3', called);
  c.season = 4; c.week = Striker.seasonLength(c) + 1;
  const su = Striker.summer(c);
  return { c, su, wc: c.wc };
};

test('World Cups fall every four years from the summer of 2030, with qualifying in the two seasons before', () => {
  assert.equal(Striker.summerOf(1), 2027);
  assert.deepEqual([1, 2, 3, 4, 5, 8, 12].map(Striker.isWcSummer), [false, false, false, true, false, true, true]);
  assert.deepEqual(Striker.wcCycle(1), { year: 2030, qual: false });
  assert.deepEqual(Striker.wcCycle(3), { year: 2030, qual: true });
  assert.deepEqual(Striker.wcCycle(4), { year: 2030, qual: true });
  assert.deepEqual(Striker.wcCycle(5), { year: 2034, qual: false });
  assert.deepEqual(Striker.wcCycle(7), { year: 2034, qual: true });
  assert.deepEqual(Striker.wcHosts(2030), ['ESP', 'POR', 'MAR']);
  assert.equal(Striker.hostNames(2030), 'Spain, Portugal and Morocco');
  assert.deepEqual(Striker.wcHosts(2034), ['KSA']);
  const later = Striker.wcHosts(2038);
  assert.equal(later.length, 1); assert.equal(Striker.NATION[later[0]].region, 'namerica');
  assert.deepEqual(Striker.wcHosts(2038), later, 'the same host every time');
  assert.equal(Striker.NATIONS.length, 64);
  assert.equal(new Set(Striker.NATIONS.map(n => n.id)).size, 64);
});

test('Qualifiers fill the international windows, labelled, and a host nation plays friendlies', () => {
  const c = wcCareer();
  assert.equal(Striker.wcQual(c), null, 'season 1 is not a qualifying season');
  let fx = (c.week = Striker.intlWeeks(c)[0], Striker.intlFixture(c));
  assert.equal(fx.wcq, undefined); assert.equal(fx.label, 'International friendly');
  c.season = 3;
  const q = Striker.wcQual(c);
  assert.equal(q.year, 2030); assert.equal(q.group.length, 4); assert.equal(q.group[0], 'ENG');
  assert.ok(q.group.slice(1).every(id => Striker.NATION[id].region === 'europe' && !['ESP', 'POR'].includes(id)));
  assert.ok(c.inbox.some(m => /World Cup 2030 qualifying/.test(m.title)));
  const weeks = Striker.intlWeeks(c);
  c.week = weeks[0]; fx = Striker.intlFixture(c);
  assert.deepEqual(fx.wcq, { round: 0 }); assert.equal(fx.label, 'World Cup 2030 qualifier · matchday 1 of 3');
  const r0 = playIntl(c, fx, { goals: 2, for: 3, against: 0 });
  assert.equal(r0.wcq.round, 0); assert.equal(r0.wcq.status.done, false);
  assert.equal(Striker.wcqTable(q).find(r => r.id === 'ENG').pts, 3);
  assert.equal(Striker.intlFixture(c), null, 'played once');
  c.week = weeks[1]; fx = Striker.intlFixture(c);
  assert.equal(fx.wcq.round, 1); playIntl(c, fx, { for: 2, against: 0 });
  c.season = 4; c.week = Striker.intlWeeks(c)[0]; fx = Striker.intlFixture(c);
  assert.equal(fx.label, 'World Cup 2030 qualifier · matchday 3 of 3');
  const r2 = playIntl(c, fx, { for: 2, against: 1 });
  assert.equal(r2.wcq.status.done, true); assert.equal(r2.wcq.status.place, 1);
  assert.ok(r2.wcq.status.qualified.includes('ENG'));
  c.week = Striker.intlWeeks(c)[1]; fx = Striker.intlFixture(c);
  assert.equal(fx.wcq, undefined); assert.equal(fx.label, 'Warm-up friendly');
  // Spain host 2030: no qualifiers.
  const s = wcCareer('ESP', 'ESP0'); s.season = 3;
  assert.equal(Striker.wcQual(s).host, true);
  assert.deepEqual(Striker.wcqStatus(s.wcq), { done: true, place: 0, qualified: ['ESP'], host: true });
  s.week = Striker.intlWeeks(s)[0];
  assert.equal(Striker.intlFixture(s).wcq, undefined);
});

test('Third in the qualifying group means a one-match play-off', () => {
  const c = wcCareer(); c.season = 3;
  const q = Striker.wcQual(c);
  // Two heavy defeats, then a big win over the group's last team: third.
  q.res[0] = [{ hg: 0, ag: 5 }, { hg: 5, ag: 0 }];
  q.res[1] = [{ hg: 5, ag: 0 }, { hg: 5, ag: 0 }];
  c.season = 4; c.week = Striker.intlWeeks(c)[0];
  const r = playIntl(c, Striker.intlFixture(c), { for: 9, against: 0 });
  assert.equal(r.wcq.status.place, 3); assert.equal(r.wcq.status.playoff, 'pending');
  assert.ok(q.poOpp && !q.group.includes(q.poOpp));
  c.week = Striker.intlWeeks(c)[1];
  const fx = Striker.intlFixture(c);
  assert.equal(fx.label, 'World Cup 2030 play-off'); assert.equal(fx.wcq.round, 3); assert.equal(fx.them.id, q.poOpp);
  const p = playIntl(c, fx, { for: 2, against: 0 });
  assert.equal(p.wcq.playoff.win, true);
  assert.equal(Striker.wcqStatus(q).playoff, 'won'); assert.ok(Striker.wcqStatus(q).qualified.includes('ENG'));
});

test('Qualifiers you miss are played without you, and the play-off too', () => {
  const c = wcCareer('ENG', 'ENG3', false);
  c.season = 4; c.week = Striker.seasonLength(c) + 1;
  const q = Striker.wcQual(c);
  Striker.endSeason(c, seeded(4));
  assert.ok(q.res.every(Boolean));
  assert.notEqual(Striker.wcqStatus(q).playoff, 'pending');
});

test('The World Cup: 48 nations by region, 12 groups of four, hosts drawn first', () => {
  for (const country of ['ENG', 'BRA', 'JPN', 'NGA', 'USA']) {
    const { c, su, wc } = wcSummer(country);
    assert.equal(su.wcLeft, true); assert.equal(su.gala, null, 'the night comes after the World Cup');
    assert.equal(wc.year, 2030); assert.equal(wc.teams.length, 48); assert.equal(new Set(wc.teams).size, 48);
    for (const h of ['ESP', 'POR', 'MAR']) assert.ok(wc.teams.includes(h));
    assert.deepEqual(wc.groups.slice(0, 3).map(g => g[0]), ['ESP', 'POR', 'MAR']);
    assert.equal(wc.groups.length, 12); assert.ok(wc.groups.every(g => g.length === 4));
    assert.deepEqual([...wc.groups.flat()].sort(), [...wc.teams].sort());
    const count = r => wc.teams.filter(id => Striker.NATION[id].region === r).length;
    for (const [r, n] of Object.entries({ europe: 16, samerica: 6, namerica: 5, africa: 9, asia: 8, oceania: 1 })) assert.ok(count(r) >= n, `${r} has ${count(r)}`);
    const q = c.wcq, st = Striker.wcqStatus(q);
    for (const id of q.group) assert.equal(wc.teams.includes(id), st.qualified.includes(id), `${id} follows qualifying`);
    assert.equal(wc.squad, wc.teams.includes(country));
  }
});

test('A whole World Cup: a round of 32 without repeat ties, a winner and a third place', () => {
  const { c, wc } = wcSummer('ENG', false);
  assert.equal(wc.squad, false);
  Striker.wcPlayDay(c, null, seeded(3)); Striker.wcPlayDay(c, null, seeded(4)); Striker.wcPlayDay(c, null, seeded(5));
  const r32 = wc.ko[0].ties, groupOf = id => wc.groups.findIndex(g => g.includes(id));
  assert.equal(r32.length, 16); assert.equal(new Set(r32.flat()).size, 32);
  assert.ok(r32.every(([a, b]) => groupOf(a) !== groupOf(b)));
  for (let g = 0; g < 12; g++) { const t = Striker.wcTable(wc, g); assert.ok(r32.flat().includes(t[0].id) && r32.flat().includes(t[1].id)); assert.ok(!r32.flat().includes(t[3].id)); }
  assert.equal(wc.thirds.length, 8);
  Striker.wcSimulate(c, true, seeded(6));
  assert.equal(wc.day, Striker.WC_DAYS.length);
  assert.ok(wc.winner && wc.third);
  assert.deepEqual(wc.ko.map(r => r.ties.length), [16, 8, 4, 2, 1, 1]);
  assert.ok(wc.ko[4].ties[0].includes(wc.winner));
  assert.ok(c.inbox.some(m => m.title === `${Striker.NATION[wc.winner].name} win the World Cup 2030`));
  assert.equal(c.trophies.includes('World Cup 2030'), false, 'not without playing');
  const su = Striker.summer(c);
  assert.equal(su.wcLeft, false); assert.ok(su.gala); assert.equal(su.galaLeft, true);
});

test('Winning the World Cup in the squad: matches, the trophy, the awards and a prize', () => {
  const { c, wc } = wcSummer('ENG');
  assert.equal(wc.squad, true);
  const rng = seeded(12), money = c.money;
  let fx, played = 0;
  while ((fx = Striker.wcFixture(c))) {
    assert.match(fx.label, /^World Cup 2030 · /);
    const r = playIntl(c, fx, { goals: 2, assists: 1, for: 3, against: 0 }, rng);
    assert.ok(r.wc); played++;
    if (wc.day < 3) assert.equal(r.wc.progress, 'group');
  }
  assert.equal(played, 8, 'three group matches and five knockouts');
  assert.equal(wc.winner, 'ENG'); assert.equal(Striker.wcStatus(c), 'World champions');
  assert.ok(c.trophies.includes('World Cup 2030'));
  assert.deepEqual(wc.stats.apps, 8); assert.equal(wc.stats.goals, 16);
  assert.ok(wc.awards.some(a => a.startsWith('World Cup Golden Boot')));
  assert.ok(c.awards.some(a => a.league === 'World Cup 2030'));
  assert.ok(c.money > money);
});

test('A red card at the World Cup bans you from the next match, served by watching it', () => {
  const { c, wc } = wcSummer('ENG');
  const r = playIntl(c, Striker.wcFixture(c), { for: 1, against: 1, red: 70 });
  assert.equal(r.wc.progress, 'group'); assert.equal(wc.ban, 1);
  assert.ok(Striker.wcFixture(c), 'the next match is there');
  Striker.wcPlayDay(c, null, seeded(2));
  assert.equal(wc.ban, 0); assert.equal(wc.day, 2);
});

test("The Ballon d'Or: 30 real nominees, your place from your season, awarded once", () => {
  const c = wcCareer('ENG', 'ENG3'); c.season = 2; c.week = Striker.seasonLength(c) + 1;
  const list = Striker.ballonList(c, null);
  assert.equal(list.length, 30); assert.equal(new Set(list.map(n => n.name)).size, 30);
  assert.ok(list.every(n => n.club && n.club !== 'ENG3' && Striker.CLUBS[n.club]));
  const mine = Striker.ballonList(c, 5);
  assert.equal(mine.length, 30); assert.equal(mine[4].me, true); assert.equal(mine[4].name, 'Cup Test');
  // A great season: first.
  const s = c.seasonStats; s.apps = s.lgApps = c.league.fixtures.length; s.goals = 50; s.assists = 15;
  c.pendingSeason = { avg: 8.4, champion: true };
  const rep = c.rep, g = Striker.ballon(c);
  assert.equal(g.place, 1); assert.equal(g.year, 2028); assert.equal(g.list[0].me, true); assert.equal(g.seen, false);
  assert.ok(c.awards.some(a => a.name === "Ballon d'Or" && a.season === 2));
  assert.equal(c.rep, Math.min(1000, rep + 60));
  assert.equal(Striker.ballon(c), g, 'the same night when asked again');
  assert.equal(c.awards.filter(a => a.name === "Ballon d'Or").length, 1);
  // The speech, once, for the winner.
  const followers = c.life.followers;
  assert.equal(Striker.ballonSpeech(c, 'fans').label, 'Thank the fans');
  assert.equal(c.life.followers, followers + 25000);
  assert.equal(Striker.ballonSpeech(c, 'team'), null);
  // An ordinary season, a youth player or too few league games: not nominated.
  const o = wcCareer('ENG', 'ENG3'); o.season = 2; o.week = Striker.seasonLength(o) + 1;
  o.seasonStats.apps = o.seasonStats.lgApps = o.league.fixtures.length; o.pendingSeason = { avg: 6.5 };
  assert.equal(Striker.ballon(o).place, null); assert.ok(Striker.ballon(o).list.every(n => !n.me));
  const y = wcCareer('ENG', null); y.season = 2; y.week = Striker.seasonLength(y) + 1; y.pendingSeason = { avg: 9 };
  assert.equal(Striker.ballon(y).place, null);
  const few = wcCareer('ENG', 'ENG3'); few.season = 2; few.week = Striker.seasonLength(few) + 1;
  Object.assign(few.seasonStats, { apps: 5, lgApps: 5, goals: 30 }); few.pendingSeason = { avg: 9.5, champion: true };
  assert.equal(Striker.ballon(few).place, null);
});

test('The summer: no World Cup outside its years, and a new season clears the summer', () => {
  const c = wcCareer(); c.season = 2;
  assert.equal(Striker.summer(c), null, 'not during the season');
  c.week = Striker.seasonLength(c) + 1;
  c.pendingSeason = Striker.endSeason(c, seeded(3));
  const su = Striker.summer(c);
  assert.equal(su.wc, null); assert.equal(su.wcLeft, false); assert.ok(su.gala); assert.equal(su.galaLeft, true);
  su.gala.seen = true;
  assert.equal(Striker.summer(c).galaLeft, false);
  delete c.pendingSeason; Striker.startSeason(c);
  assert.equal(c.gala, null); assert.equal(c.wc, null);
  // An unfinished World Cup is played out before the new season.
  const { c: d, wc } = wcSummer('ENG', false);
  d.pendingSeason = Striker.endSeason(d, seeded(3)); delete d.pendingSeason;
  Striker.startSeason(d);
  assert.equal(wc.day, Striker.WC_DAYS.length); assert.ok(wc.winner); assert.equal(d.wc, null);
});

test("Saves: broken World Cup data is dropped, and the old world vote becomes the Ballon d'Or", () => {
  const { c } = wcSummer('ENG');
  c.awards.push({ season: 1, name: 'World Player of the Year', league: 'Premier League' });
  c.history.push({ season: 1, awards: ['World Player of the Year: 2nd'] });
  const ok = Striker.validate(JSON.stringify(c));
  assert.equal(ok.wc.teams.length, 48); assert.equal(ok.wcq.year, 2030);
  assert.ok(ok.awards.some(a => a.name === "Ballon d'Or")); assert.deepEqual(ok.history.at(-1).awards, ["Ballon d'Or: 2nd"]);
  const bad = JSON.parse(JSON.stringify(c));
  bad.wc.teams.pop(); bad.wcq.group = ['ENG']; bad.gala = { season: 4 };
  const v = Striker.validate(JSON.stringify(bad));
  assert.equal(v.wc, null); assert.equal(v.wcq, null); assert.equal(v.gala, null);
});

// ---------- Crossing in matches (D50) ----------
function crossMatch(level, setup) {
  const { Match } = strikerSandbox();
  const career = Striker.newCareer({ name: 'Cross Test', country: 'ENG', position: 'RW' });
  Striker.joinClub(career, 'ENG3', Striker.seeded(2));
  for (const k of Object.keys(career.stats)) career.stats[k] = level;
  Match.init({ L: Striker, announce() {}, equippedAcc: () => ({}), career: () => career, text() {} });
  const plan = Striker.planMatch(career, Striker.fixture(career)); plan.role = 'Starter';
  const m = Match.create({ plan, career, kitUs: ['#2f6b5e', '#f4f2e8'], difficulty: 'normal', nation: ['#fff', '#000'] });
  m.phase = 'live';
  m.ball.owner = m.me; m.ball.lastTeam = 0;
  if (setup) setup(m, Match);
  m.ball.x = m.me.x; m.ball.y = m.me.y;
  return { Match, m, career };
}
const runFrames = (Match, m, n, until) => { for (let i = 0; i < n; i++) { Match.update(m, 1 / 60, { x: 0, y: 0 }); if (until && until()) return true; } return false; };

test('CROSS (D50): from the right wing the forwards attack the box, and a team-mate meets it first time', () => {
  let crosses = 0, met = 0, shots = 0;
  for (let trial = 0; trial < 16; trial++) {
    const { Match, m } = crossMatch(70, m => { m.me.x = 1120 + trial * 4; m.me.y = 720; });
    // You hold it on the wing while the runs are made (nobody closes you down in this test).
    for (let i = 0; i < 420; i++) { m.inv = 1; m.me.x = Math.min(m.me.x, 1240); Match.update(m, 1 / 60, { x: 0, y: 0 }); }
    assert.equal(m.ball.owner, m.me);
    assert.ok(Match.canCross(m));
    const st = m.players.find(p => p.team === 0 && p.slot === 9);
    assert.ok(st.x > Match.PL - 210 && Math.abs(st.y - Match.PWD / 2) < 70, `the striker is in the box (${st.x | 0}, ${st.y | 0})`);
    m.aim = { x: -.2, y: -1 };
    const before = m.shots[0];
    assert.equal(Match.cross(m), true); crosses++;
    assert.equal(m.ball.owner, null); assert.equal(m.ball.type, 'pass'); assert.ok(m.ball.cross && m.ball.vz > 100, 'whipped in the air');
    assert.ok(m.assistArm, 'an assist is armed');
    runFrames(Match, m, 120, () => (m.out.crossHits || 0) > 0 || m.ball.owner);
    if (m.out.crossHits) { met++; if (m.shots[0] === before + 1 && m.ball.type === 'shot') shots++; }
    assert.equal(m.out.crosses, 1);
  }
  assert.equal(crosses, 16);
  assert.ok(met >= 8, `most crosses are met first time (${met}/16)`);
  assert.equal(shots, met, 'every first-time finish is a shot at goal');
});

test('CROSS (D50): refused in your own half, unlit without the ball, and a short one is a low cut-back', () => {
  const { Match, m } = crossMatch(70, m => { m.me.x = 400; m.me.y = 600; });
  assert.equal(Match.canCross(m), false);
  assert.ok(!Match.cross(m));
  assert.equal(m.ball.owner, m.me, 'you keep the ball');
  assert.ok(m.popups.some(p => /their half/.test(p.text)), 'a hint says why');
  m.ball.owner = null;
  m.me.x = 1100;
  assert.equal(Match.canCross(m), false, 'no cross without the ball');
  // Near the byline with a team-mate a few yards away in the box: pulled back along the ground.
  const { Match: M2, m: m2 } = crossMatch(70, (m, M) => {
    m.me.x = M.PL - 60; m.me.y = M.PWD / 2 + 150;
    for (const p of m.players) if (!p.human && !p.gk) { p.x = p.team ? M.PL - 300 : 500; p.y = 100; }
    const mate = m.players.find(p => p.team === 0 && p.slot === 9);
    mate.x = M.PL - 150; mate.y = M.PWD / 2 + 60; mate.vx = mate.vy = 0;
  });
  m2.aim = { x: -.8, y: -.6 };
  assert.equal(M2.cross(m2), true);
  assert.equal(m2.ball.cross.kind, 'low'); assert.equal(m2.ball.vz, 0);
  assert.ok(m2.popups.some(p => p.text === 'Cut-back!'));
});

test('CROSS (D50): the Crossing stat and the delivery perks make the cross truer', () => {
  const quality = (level, perk) => {
    const { Match, m } = crossMatch(level, m => { m.me.x = 1150; m.me.y = 760; if (perk) m.fx.crossSlow = perk; });
    m.aim = { x: 0, y: -1 };
    assert.equal(Match.cross(m), true);
    return m.ball.cross.q;
  };
  const low = quality(40), mid = quality(70), high = quality(95), perked = quality(70, .12);
  assert.ok(low < mid && mid < high, `${low} < ${mid} < ${high}`);
  assert.ok(perked > mid);
  assert.ok(high <= .97);
});

test('CROSS (D50): a defender who reaches the cross first heads it away', () => {
  let cleared = 0;
  for (let trial = 0; trial < 6; trial++) {
    const { Match, m } = crossMatch(70, (m, M) => {
      m.me.x = 1150; m.me.y = 760;
      // No team-mate up: it goes into the space by the penalty spot, where a centre-back stands.
      for (const p of m.players) if (!p.human && !p.gk) { p.x = p.team ? 300 : 200; p.y = 100 + p.slot * 50; }
      const cb = m.players.find(p => p.team === 1 && p.slot === 2);
      cb.x = M.PL - M.SPOT - 10; cb.y = M.PWD / 2 - 30; cb.vx = cb.vy = 0;
    });
    m.aim = { x: 0, y: -1 };
    assert.equal(Match.cross(m), true);
    assert.equal(m.ball.intended, null, 'into space');
    runFrames(Match, m, 90, () => m.popups.some(p => p.text === 'Headed clear') || (m.ball.owner && m.ball.owner.team === 1));
    if (m.popups.some(p => p.text === 'Headed clear') || (m.ball.owner && m.ball.owner.team === 1)) cleared++;
  }
  assert.ok(cleared >= 4, `the defender deals with it (${cleared}/6)`);
});

test('Team-mates keep up (D51): forwards run with your attack instead of jogging, and are a touch quicker', () => {
  const { Match, m } = crossMatch(80, m => { m.me.x = 500; m.me.y = 700; });
  const fwd = m.players.filter(p => p.team === 0 && !p.human && (p.slot === 8 || p.slot === 9));
  const x0 = fwd.map(p => p.x), me0 = m.me.x;
  for (let i = 0; i < 240; i++) { m.inv = 2; Match.update(m, 1 / 60, { x: 1, y: 0, sprint: true }); }
  assert.equal(m.ball.owner, m.me);
  const mine = (m.me.x - me0) / 4;
  fwd.forEach((p, i) => assert.ok((p.x - x0[i]) / 4 > mine * .8, `slot ${p.slot} keeps up: ${((p.x - x0[i]) / 4) | 0} vs your ${mine | 0} px/s`));
  // Same rating, same pace formula: your side's outfield players are a little quicker than theirs.
  const pace = p => p.speed / (128 + (p.r - 60) * 1.5);
  for (const p of m.players.filter(q => !q.human && !q.gk)) assert.ok(Math.abs(pace(p) - (p.team ? 1 : 1.06)) < 1e-9);
});

// ---------- Bigger goals and team-mates who finish (D52) ----------
function mateOnBall(m, M, { keeperOut = false, marker = false } = {}) {
  const C = M.PWD / 2, st = m.players.find(p => p.team === 0 && p.slot === 9);
  for (const p of m.players) if (!p.gk && !p.human && p !== st) { p.x = p.team ? 300 : 200; p.y = 60 + p.slot * 60; p.vx = p.vy = 0; }
  m.me.x = M.PL - 380; m.me.y = C + 200;
  st.x = M.PL - 170; st.y = C + 30; st.think = 0;
  if (marker) { const cb = m.players.find(p => p.team === 1 && p.slot === 2); cb.x = st.x + 20; cb.y = st.y + 40; }
  const k = m.players.find(p => p.team === 1 && p.gk);
  if (keeperOut) { k.x = M.PL - 60; k.y = C - 120; }
  m.ball.owner = st; m.ball.last = st; m.ball.lastTeam = 0;
  return { st, k };
}

test('The goal is bigger (D52): 96 px wide and 30 high, so a shot a little inside the old post counts', () => {
  const { Match, m } = crossMatch(70);
  assert.equal(Match.GOAL, 48); assert.equal(Match.BAR, 30);
  const C = Match.PWD / 2;
  const fire = (y, z) => {
    m.phase = 'live';
    for (const k of m.players) if (k.gk && k.team === 1) { k.x = Match.PL; k.y = 60; }
    const mate = m.players.find(p => p.team === 0 && p.slot === 9);
    const b = m.ball; b.owner = null; b.last = mate; b.lastTeam = 0; b.x = Match.PL - 6; b.y = y; b.z = z; b.vx = 500; b.vy = 0; b.vz = 0; b.type = 'shot';
    const s0 = m.score[0];
    for (let i = 0; i < 10 && m.phase === 'live'; i++) Match.update(m, 1 / 60, { x: 0, y: 0 });
    return m.score[0] > s0;
  };
  assert.equal(fire(C + 44, 4), true, 'between the new posts (wide of the old ones)');
  assert.equal(fire(C - 44, 27), true, 'under the new bar (over the old one)');
  assert.equal(fire(C + 54, 4), false, 'wide of the new post');
});

test('Team-mates (D52) shoot at an open goal at once and take a clear chance instead of passing, even when you call for it', () => {
  // The keeper out of the way: a shot within a few frames.
  for (let trial = 0; trial < 6; trial++) {
    const { Match, m } = crossMatch(70, (m, M) => mateOnBall(m, M, { keeperOut: true }));
    let shot = false;
    for (let i = 0; i < 12 && !shot; i++) { m.callT = 2; m.inv = 2; Match.update(m, 1 / 60, { x: 0, y: 0 }); shot = m.shots[0] > 0; }
    assert.ok(shot, 'an open goal is hit at once');
    assert.equal(m.passes[0], 0);
  }
  // The keeper set and a defender close by: a shot, never a pass back to you.
  let shots = 0;
  for (let trial = 0; trial < 10; trial++) {
    const { Match, m } = crossMatch(70, (m, M) => mateOnBall(m, M, { marker: true }));
    for (let i = 0; i < 120 && !m.shots[0] && !m.passes[0]; i++) { m.callT = 2; m.inv = 2; Match.update(m, 1 / 60, { x: 0, y: 0 }); }
    assert.equal(m.passes[0], 0, 'no pass with a clear sight of goal');
    if (m.shots[0]) shots++;
  }
  assert.ok(shots >= 9, `clear chances are taken (${shots}/10)`);
});

test("A team-mate's shot soon after your pass (D52) leaves the keeper slower to react", () => {
  const slowAfter = armed => {
    const { Match, m } = crossMatch(70, (m, M) => mateOnBall(m, M, { marker: true }));
    if (armed) m.assistArm = { t: m.t };
    for (let i = 0; i < 120 && !m.shots[0]; i++) { m.inv = 2; Match.update(m, 1 / 60, { x: 0, y: 0 }); }
    assert.equal(m.shots[0], 1);
    return m.ball.slow;
  };
  assert.ok(slowAfter(true) > .15);
  assert.equal(slowAfter(false), 0);
});

// ---------- Music list (D53) ----------
const StrikerMusic = require('../football-striker/music.js');
const musicRig = (rows = []) => {
  const store = {
    all: async () => rows.slice(),
    put: async r => { const i = rows.findIndex(x => x.id === r.id); if (i >= 0) rows[i] = r; else rows.push(r); },
    del: async id => { const i = rows.findIndex(x => x.id === id); if (i >= 0) rows.splice(i, 1); }
  };
  const audios = [], opened = [];
  const makeAudio = () => {
    const a = { src: '', dataset: {}, volume: 1, currentTime: 0, duration: 200, paused: true, ev: {},
      addEventListener(k, f) { (this.ev[k] ||= []).push(f); }, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; },
      removeAttribute() { this.src = ''; }, load() {} };
    audios.push(a); return a;
  };
  let n = 0;
  const music = StrikerMusic.create({ store, makeAudio, url: b => `blob:${b.name}:${++n}`, free() {}, open: u => { opened.push(u); return {}; } });
  return { music, rows, audios, opened };
};
const tick = () => new Promise(r => setTimeout(r, 0));

test('The music list (D53) holds the seven songs asked for, in order, with their artists', () => {
  assert.deepEqual(StrikerMusic.SONGS.map(s => `${s.title} | ${s.artist}`), [
    'Pain | PinkPantheress',
    'The Largest | BigXthaPlug',
    'Ni**as in Paris | JAY-Z & Kanye West',
    'Sugar on My Tongue | Tyler, the Creator',
    '90210 | Travis Scott ft. Kacy Hill',
    'Pink + White | Frank Ocean',
    'Father Stretch My Hands, Pt. 1 | Kanye West'
  ]);
  for (const s of StrikerMusic.SONGS) {
    assert.ok(s.album && s.year > 2000, s.title);
    assert.match(StrikerMusic.searchUrl(s), /^https:\/\/www\.youtube\.com\/results\?search_query=/);
  }
  assert.equal(new Set(StrikerMusic.SONGS.map(s => s.id)).size, 7);
  assert.equal(StrikerMusic.clock(75.4), '1:15');
  assert.equal(StrikerMusic.tidy('my_warm-up song.mp3'), 'my warm-up song');
});

test('Music (D53) plays only your own files, steps round the list and keeps your files', async () => {
  const { music, rows, audios, opened } = musicRig();
  await music.loading;
  assert.equal(music.playable().length, 0);
  assert.equal(music.play('pain'), false, 'no file, no sound');
  assert.equal(music.setFile('father', { name: 'notes.txt', type: 'text/plain' }), false);
  assert.match(music.note, /not an audio file/);
  assert.equal(music.setFile('pain', { name: 'pain.mp3', type: 'audio/mpeg' }), 'pain');
  assert.equal(music.setFile('sugar', { name: 'sugar.m4a', type: 'audio/mp4' }), 'sugar');
  const own = music.setFile(null, { name: 'Warm_up.wav', type: 'audio/wav' });
  assert.ok(own.startsWith('own:'));
  assert.equal(music.list().length, 8);
  assert.equal(music.song(own).title, 'Warm up');
  assert.ok(music.toggle());
  assert.equal(music.current, 'pain');
  assert.equal(audios[0].src, 'blob:pain.mp3:1');
  assert.equal(music.next(), true); assert.equal(music.current, 'sugar');
  audios[0].ev.ended[0]();
  assert.equal(music.current, own, 'the next song with a file plays when one ends');
  assert.equal(music.next(), true); assert.equal(music.current, 'pain', 'round to the top');
  assert.equal(music.prev(), true); assert.equal(music.current, own);
  audios[0].currentTime = 30; music.prev();
  assert.equal(audios[0].currentTime, 0, 'back to the start of a song under way');
  assert.equal(music.current, own);
  music.pause(); assert.equal(music.playing, false);
  assert.equal(music.setVolume(1.4), 1); assert.equal(music.setVolume(.25), .3); assert.equal(audios[0].volume, .3);
  assert.ok(music.find('paris'));
  assert.match(opened[0], /search_query=JAY-Z/);
  await tick();
  assert.deepEqual(rows.map(r => r.id).sort(), ['_settings', own, 'pain', 'sugar'].sort());
  // A fresh start finds them again.
  const again = musicRig(rows).music;
  await again.loading;
  assert.deepEqual(again.playable().map(s => s.id), ['pain', 'sugar', own]);
  assert.equal(again.volume, .3);
  again.remove(own); again.remove('pain'); await tick();
  assert.equal(again.list().length, 7);
  assert.deepEqual(rows.map(r => r.id).sort(), ['_settings', 'sugar']);
});

test('Music (D53) without storage still plays for the session and says so', async () => {
  const failing = { all: async () => { throw new Error('blocked'); }, put: async () => {}, del: async () => {} };
  const music = StrikerMusic.create({ store: failing, makeAudio: () => ({ dataset: {}, addEventListener() {}, play() {}, pause() {}, removeAttribute() {}, load() {} }), url: () => 'blob:x', free() {} });
  await music.loading;
  assert.equal(music.persist, false);
  assert.match(music.note, /until you close the page/);
  assert.equal(music.setFile('90210', { name: '90210.mp3', type: 'audio/mpeg' }), '90210');
  assert.ok(music.play());
  const none = StrikerMusic.create({ store: null, makeAudio: () => null });
  await none.loading;
  assert.equal(none.loaded, true);
  assert.equal(none.persist, false);
});
