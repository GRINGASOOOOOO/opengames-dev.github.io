const test = require('node:test');
const assert = require('node:assert/strict');
const Maze = require('../labyrinth/logic.js');
const Snake = require('../snake/logic.js');
const Flap = require('../flap/logic.js');
const Blocks = require('../blocks/logic.js');
const Football = require('../football-cards/logic.js');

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

test('Football card data is complete, unique, and every album set has players', () => {
  const ids = new Set();
  for (const card of Football.cards) {
    assert(!ids.has(card.id), card.id);
    ids.add(card.id);
    assert(Football.positions.includes(card.pos), card.id);
    assert(Football.eras.includes(card.era), card.id);
    assert(Football.nations[card.nation], card.id);
    assert(card.ovr >= 70 && card.ovr <= 99, card.id);
    assert.equal(card.stats.length, 6);
    assert(card.stats.every(value => value >= 25 && value <= 99));
    assert.match(Football.kitOf(card), /^[svhxdclb] [0-9a-f]{3,6} [0-9a-f]{3,6}$/);
    assert(Football.data.clubs[card.club], `${card.id} has no kit for ${card.club}`);
  }
  assert(Football.cards.length > 2400);
  for (const key of Football.setKeys) {
    const [region, era] = key.split('-');
    assert(Football.setCards(region, era).length >= 10, key);
  }
});

test('Football packs follow the chosen era and nation, sizes, and rarity guarantees', () => {
  const rng = seeded(3), rank = { common: 0, rare: 1, epic: 2, legend: 3 };
  for (const filter of [{}, { era: '70s' }, { nation: 'BRA' }, { nation: 'WLD', era: '90s' }, { nation: 'NED', era: '70s' }, { nation: 'URU', era: '60s' }]) {
    for (const [tier, pack] of Object.entries(Football.packs)) {
      if (!Football.canOpen(tier, filter)) continue;
      for (let i = 0; i < 40; i++) {
        const cards = Football.openPack(tier, filter, rng);
        assert.equal(cards.length, pack.size);
        assert(cards.every(card => (!filter.era || card.era === filter.era) && (!filter.nation || card.region === filter.nation)));
        assert.equal(new Set(cards).size, cards.length, 'no repeats within a pack');
        assert(cards.every((card, j) => !j || cards[j - 1].ovr <= card.ovr), 'best card last');
        if (pack.guarantee) assert(cards.some(card => rank[card.rarity] >= rank[pack.guarantee]));
      }
    }
  }
  assert.equal(Football.canOpen('legend', { nation: 'URU', era: '70s' }), false);
  assert.deepEqual(Football.openPack('legend', { nation: 'URU', era: '70s' }, rng), []);
  const tally = { common: 0, rare: 0, epic: 0, legend: 0 };
  for (let i = 0; i < 600; i++) Football.openPack('standard', {}, rng).forEach(card => tally[card.rarity]++);
  assert(tally.common > tally.rare && tally.rare > tally.epic && tally.epic > tally.legend && tally.legend > 0);
});

test('Football chemistry links nation, era, and club, and needs a suitable position', () => {
  const byName = (name, era) => Football.cards.find(card => card.name === name && card.era === era);
  const dutch = Football.opponent('classic', ['NED', '70s'], null, seeded(1));
  const chemistry = Football.chemistry(dutch.lineup, dutch.formation);
  assert(chemistry.total >= 28, `classic side chemistry ${chemistry.total}`);
  assert(chemistry.per.every(value => value >= 0 && value <= 3));
  const lineup = dutch.lineup.slice();
  const keeper = Football.formations[dutch.formation].findIndex(([pos]) => pos === 'GK');
  lineup[keeper] = byName('Cruyff', '70s');
  lineup[lineup.findIndex((card, i) => i !== keeper && card.name === 'Cruyff')] = byName('Rep', '70s') === lineup[keeper] ? null : byName('Geels', '70s');
  assert.equal(Football.chemistry(lineup, dutch.formation).per[keeper], 0, 'an outfield player in goal gets no chemistry');
  assert.equal(Football.fit('CM', 'DM'), 'near');
  assert.equal(Football.fit('GK', 'ST'), 'off');
  const loners = ['Pelé', 'Puskás', 'Zidane', 'Kane', 'Maldini', 'Kahn', 'Iniesta', 'Van Dijk', 'Eusébio', 'Suárez', 'Messi'].map(name => Football.cards.find(card => card.name === name));
  assert(Football.chemistry(loners, '4-3-3').total <= 6);
  const rating = Football.rate(dutch.lineup, dutch.formation);
  assert(rating.complete && rating.ovr >= 84 && rating.att > 0 && rating.def > 0);
});

test('Football best XI uses natural positions, never repeats a player, and the starter XI is common', () => {
  for (const formation of Object.keys(Football.formations)) {
    const lineup = Football.bestXI(Football.cards, formation);
    assert(lineup.every((card, i) => card && Football.fit(card.pos, Football.formations[formation][i][0]) === 'exact'), formation);
    assert.equal(new Set(lineup.map(Football.person)).size, 11);
    assert(Football.rate(lineup, formation).ovr >= 92);
  }
  for (let seed = 0; seed < 20; seed++) {
    const { formation, lineup } = Football.starterXI(seeded(seed));
    assert(lineup.every((card, i) => card.rarity === 'common' && card.pos === Football.formations[formation][i][0]));
    assert.equal(new Set(lineup.map(Football.person)).size, 11);
  }
});

test('Football formations: fourteen shapes, each with a profile that changes the match', () => {
  const names = Object.keys(Football.formations);
  assert.deepEqual(names, ['4-3-3', '4-4-2', '4-2-3-1', '4-1-4-1', '4-4-1-1', '4-3-2-1', '4-1-2-1-2', '4-2-2-2', '4-2-4', '3-5-2', '3-4-3', '3-4-1-2', '5-3-2', '5-4-1']);
  // The first four keep their slots, so saved XIs stay where they were.
  assert.deepEqual(Football.formations['4-3-3'].map(([pos]) => pos), ['GK', 'LB', 'CB', 'CB', 'RB', 'CM', 'DM', 'CM', 'LW', 'ST', 'RW']);
  assert.deepEqual(Football.formations['3-5-2'].map(([pos]) => pos), ['GK', 'CB', 'CB', 'CB', 'LW', 'CM', 'DM', 'CM', 'RW', 'ST', 'ST']);
  for (const name of names) {
    const slots = Football.formations[name], info = Football.formationInfo[name];
    assert.equal(slots.length, 11, name);
    assert.equal(slots[0][0], 'GK');
    assert.equal(slots.filter(([pos]) => pos === 'GK').length, 1);
    assert(slots.every(([pos, x, y]) => Football.positions.includes(pos) && x >= 0 && x <= 1 && y >= 0 && y <= 1));
    // The outfield numbers match the name: 4-2-3-1 has four at the back.
    assert.equal(slots.filter(([pos, , y]) => pos !== 'GK' && y < .35).length, Number(name[0]), `${name} back line`);
    assert(info && info.att + info.mid + info.def === 9 && [info.att, info.mid, info.def, info.width].every(value => value >= 1 && value <= 5) && info.text.length > 10, name);
  }
  // The same players with different shapes, against a plain 4-3-3.
  const rng = seeded(41);
  const xi = Array.from({ length: 6 }, () => Football.bestXI(Football.cards, '4-3-3', { target: 86, rng }));
  function series(shape, count = 160, setup = () => {}) {
    const total = { possession: 0, shots: 0, against: 0, headers: 0, attempts: 0, gf: 0, ga: 0, late: 0, early: 0 };
    for (let i = 0; i < count; i++) {
      const match = Football.createMatch({ lineup: xi[i % 6], formation: '4-3-3' }, { lineup: xi[(i + 3) % 6], formation: '4-3-3' });
      match.home.shape = { ...match.home.shape, ...shape };
      setup(match);
      Football.simulate(match, rng);
      const stats = Football.matchStats(match);
      total.possession += stats.possession[0];
      total.shots += stats.shots[0];
      total.against += stats.shots[1];
      total.gf += match.score[0];
      total.ga += match.score[1];
      for (const event of match.events) {
        if (event.side === 'home' && ['goal', 'save', 'miss', 'post', 'block'].includes(event.type)) { total.attempts++; if (event.kind === 'header') total.headers++; }
        if (event.type === 'goal') { if (event.minute > 60) total.late++; else if (event.minute <= 30) total.early++; }
      }
    }
    return total;
  }
  const crowded = series({ mid: 5, att: 2, def: 2 }), thin = series({ mid: 1, att: 4, def: 4 });
  assert(crowded.possession > thin.possession + 160 * 8, `more in midfield, more of the ball: ${crowded.possession / 160} against ${thin.possession / 160}`);
  const bus = series({ att: 1, mid: 3, def: 5 }), open = series({ att: 5, mid: 3, def: 1 });
  assert(bus.against < open.against * .85, 'five at the back concedes fewer shots');
  assert(open.shots > bus.shots * 1.15, 'an attacking shape takes more shots');
  const wide = series({ width: 5 }), narrow = series({ width: 1 });
  assert(wide.headers / wide.attempts > narrow.headers / narrow.attempts + .04, 'a wide shape crosses more');
  // Legs tire: more goals in the last half hour than the first.
  assert(wide.late + narrow.late > wide.early + narrow.early, 'more goals come late');
  // A side reduced to ten from the start is outplayed.
  const ten = series({}, 300, match => match.home.off.push(2));
  const eleven = series({}, 300);
  assert(ten.gf < eleven.gf && ten.ga > eleven.ga && ten.possession < eleven.possession, 'ten men score less and concede more');
});

test('Football matches last 90 minutes, record every goal, and favour the stronger side', () => {
  const rng = seeded(11);
  const squads = {};
  const team = (target, formation, i) => (squads[target + formation] ||= Array.from({ length: 6 }, () => ({ lineup: Football.bestXI(Football.cards, formation, { target, rng }), formation })))[i % 6];
  function series(home, away, mentality = 0, count = 300) {
    const result = { win: 0, draw: 0, loss: 0, goals: 0, against: 0 };
    for (let i = 0; i < count; i++) {
      const match = Football.createMatch(team(home, '4-3-3', i), team(away, '4-4-2', i + 1));
      match.mentality = mentality;
      Football.simulate(match, rng);
      assert.equal(match.minute, 90);
      assert.equal(match.finished, true);
      assert.equal(Football.playMinute(match, rng), null);
      const goals = match.events.filter(event => event.type === 'goal');
      assert.equal(goals.filter(event => event.side === 'home').length, match.score[0]);
      assert.equal(goals.filter(event => event.side === 'away').length, match.score[1]);
      assert(match.events.every(event => event.minute >= 1 && event.minute <= 90 && event.text && event.chain.every(slot => slot >= 0 && slot < 11)));
      result[match.score[0] > match.score[1] ? 'win' : match.score[0] < match.score[1] ? 'loss' : 'draw']++;
      result.goals += match.score[0];
      result.against += match.score[1];
    }
    return result;
  }
  const even = series(80, 80);
  assert(even.goals / 300 > 1 && even.goals / 300 < 2, `even goals ${even.goals / 300}`);
  assert(even.win > 60 && even.loss > 60 && even.draw > 40);
  const stronger = series(86, 80);
  assert(stronger.win / 300 > .6, `stronger side won ${stronger.win / 300}`);
  const attack = series(80, 80, 1), defend = series(80, 80, -1);
  assert(attack.goals + attack.against > defend.goals + defend.against, 'attacking opens the game up');
});

test('Football opponents, offers, and rewards scale with strength and difficulty', () => {
  const rng = seeded(5);
  const offers = Football.offers(80, 'normal', rng);
  assert.equal(offers.length, 4);
  assert.equal(offers[3].kind, 'classic');
  assert(offers.slice(0, 3).every((offer, i) => !i || offers[i - 1].ovr <= offer.ovr));
  for (const offer of offers) {
    assert.equal(offer.lineup.filter(Boolean).length, 11);
    assert.equal(new Set(offer.lineup.map(Football.person)).size, 11);
  }
  const classic = Football.opponent('classic', ['BRA', '70s'], null, rng);
  assert(classic.lineup.filter(card => card.nation === 'BRA' && card.era === '70s').length >= 9);
  assert(Football.matchReward(85, 'win', 'normal') > Football.matchReward(78, 'win', 'normal'));
  assert(Football.matchReward(80, 'win', 'hard') > Football.matchReward(80, 'win', 'easy'));
  assert(Football.matchReward(80, 'win', 'normal') > Football.matchReward(80, 'draw', 'normal'));
  assert(Football.matchReward(80, 'loss', 'normal', 2) > 0);
  // Match coins: 570 for a normal win over an OVR 80 side, 25 more a goal.
  assert.equal(Football.matchReward(80, 'win', 'normal'), 285);
  assert.equal(Football.matchReward(80, 'win', 'normal', 3), 315);
  assert.equal(Football.matchReward(80, 'draw', 'normal', 1), 140);
  assert.equal(Football.matchReward(80, 'loss', 'normal'), 55);
  assert.equal(Football.matchReward(60, 'win', 'easy'), 80, 'the floor of 100, at easy');
});

test('Football careers order a player\'s versions, and evolution climbs to a better later version', () => {
  const find = (name, club) => Football.cards.find(card => card.name === name && card.club === club);
  const santos = find('Neymar', 'Santos'), barcelona = find('Neymar', 'Barcelona');
  assert.deepEqual(Football.careerOf(santos).map(card => card.club), ['Santos', 'Barcelona', 'PSG', 'Al-Hilal', 'Santos']);
  assert.equal(barcelona.id, 'bra-10s-neymar', 'an existing card keeps its id when a version is added');
  assert.equal(santos.id, 'bra-10s-neymar-santos');
  assert.deepEqual(Football.evolutionOf(santos), { target: barcelona, xpNeeded: 8, cost: 300 });
  assert.equal(Football.evolutionOf(barcelona), null, 'every later Neymar is rated lower, so Barcelona is the peak');
  let card = find('Cristiano Ronaldo', 'Sporting CP');
  const path = [card.club];
  while (Football.evolutionOf(card)) { card = Football.evolutionOf(card).target; path.push(card.club); }
  assert.deepEqual(path, ['Sporting CP', 'Manchester United', 'Real Madrid']);
  assert.equal(Football.evolutionOf(find('Bergkamp', 'Ajax')).target.club, 'Arsenal', 'a lower version in between is skipped');
  let evolvable = 0;
  for (const card of Football.cards) {
    const start = card.era === '60s' ? 1950 : Football.eraYear(card.era) - 5;
    assert(card.year >= start && card.year <= Football.eraYear(card.era) + 4, `${card.id} year ${card.year}`);
    const evo = Football.evolutionOf(card);
    if (!evo) continue;
    evolvable++;
    assert.equal(Football.person(evo.target), Football.person(card));
    assert(evo.target.year >= card.year && evo.target.ovr > card.ovr);
    assert(evo.xpNeeded >= 5 && evo.cost >= 20);
  }
  assert(evolvable > 450, `${evolvable} cards can evolve`);
});

test('Football match XP rewards playing, winning, goals, and assists', () => {
  const rng = seeded(21);
  for (let i = 0; i < 40; i++) {
    const team = formation => ({ lineup: Football.bestXI(Football.cards, formation, { target: 82, rng }), formation });
    const match = Football.simulate(Football.createMatch(team('4-3-3'), team('4-4-2')), rng);
    const won = match.score[0] > match.score[1];
    const expected = Array(11).fill(won ? 2 : 1);
    for (const event of match.events) {
      if (event.side !== 'home' || event.type !== 'goal') continue;
      expected[event.player] += 2;
      if (event.assist != null) expected[event.assist] += 1;
    }
    assert.deepEqual(Football.matchXP(match), expected);
  }
  assert(Football.matchEssence.win > Football.matchEssence.draw && Football.matchEssence.draw > Football.matchEssence.loss);
});

test('Football penalties: a right guess often saves, five kicks each then sudden death', () => {
  const rng = seeded(31);
  const shooter = Football.byId['bra-10s-neymar'], keeper = Football.byId['ger-10s-neuer'];
  const rate = (aim, dive) => { let goals = 0; for (let i = 0; i < 4000; i++) goals += Football.penaltyKick(shooter, keeper, aim, dive, rng) === 'goal'; return goals / 4000; };
  assert(rate(1, -1) > .9, 'the wrong way is almost always a goal');
  assert(rate(1, 1) < .6, 'the right way saves often');
  assert(rate(0, 0) < .25, 'a keeper who stays put stops most centre kicks');
  const team = (from, formation) => ({ lineup: Football.bestXI(Football.pool({ nation: from }), formation), formation });
  let kicks = 0, goals = 0;
  for (let i = 0; i < 300; i++) {
    const shootout = Football.autoShootout(team('BRA', '4-3-3'), team('ITA', '4-4-2'), rng);
    assert(shootout.done && ['home', 'away'].includes(shootout.winner));
    assert.notEqual(shootout.score[0], shootout.score[1]);
    const [h, a] = shootout.taken;
    assert(h === a || h === a + 1, 'home kicks first and sides alternate');
    if (h > 5) assert.equal(h, a, 'sudden death ends after a pair of kicks');
    assert(shootout.kicks.every(kick => kick.side === 'away' || shootout.teams.home.lineup[kick.slot].pos !== 'GK'));
    kicks += shootout.kicks.length;
    goals += shootout.score[0] + shootout.score[1];
  }
  assert(goals / kicks > .7 && goals / kicks < .86, `conversion ${goals / kicks}`);
  // Three misses in a row against three goals ends it after six kicks.
  const scripted = Football.createShootout(team('BRA', '4-3-3'), team('ARG', '4-3-3'));
  const always = value => () => value;
  for (let i = 0; i < 3; i++) { Football.takeKick(scripted, 1, 1, always(0)); Football.takeKick(scripted, 1, -1, always(.99)); }
  assert.deepEqual(scripted.score, [0, 3]);
  assert.equal(scripted.done, true);
  assert.equal(scripted.winner, 'away');
});

test('Football cups: eight sides, round-robin groups, semi-finals, a final, and a champion', () => {
  const rng = seeded(41);
  for (const id of Football.cupIds) {
    const cup = Football.drawCup(id, 84, { era: '80s', difficulty: 'normal' }, rng);
    assert.equal(cup.teams.length, 8);
    assert.equal(cup.teams[0].me, true);
    assert.equal(new Set(cup.teams.slice(1).map(team => team.name)).size, 7, `${id} has seven different rivals`);
    for (const team of cup.teams.slice(1)) {
      assert.equal(team.ids.filter(Boolean).length, 11);
      assert.equal(new Set(team.ids.map(cardId => Football.person(Football.byId[cardId]))).size, 11);
    }
    if (id === 'era') assert(cup.teams.slice(1).every(team => team.key[1] === '80s'));
    if (id === 'legends') assert(cup.teams.slice(1).every(team => team.kind === 'classic'));
    // Each group plays every pairing once.
    const pairs = [0, 1, 2].flatMap(round => Football.cupFixtures(cup, round)).map(pair => pair.join('-'));
    assert.equal(new Set(pairs).size, 12);
    for (let team = 0; team < 8; team++) assert.equal(pairs.filter(pair => pair.split('-').map(Number).includes(team)).length, 3);
  }
  // A club that wins everything is champion; the bracket follows the tables.
  const cup = Football.drawCup('challenge', 84, {}, rng);
  let played = 0;
  while (Football.cupNext(cup)) {
    const next = Football.cupNext(cup);
    assert.equal(next.knockout, next.round >= 3);
    Football.cupRecord(cup, next.round === 4 ? 1 : 3, next.round === 4 ? 1 : 0, next.round === 4 ? [5, 4] : null);
    Football.cupAdvance(cup, rng);
    played++;
  }
  assert.equal(played, 5);
  assert.equal(cup.round, 5);
  assert.equal(Football.cupPlacing(cup), 'champion');
  assert.equal(Football.cupChampion(cup), 0);
  assert.equal(Football.standings(cup, 0)[0].team, 0);
  assert.equal(Football.standings(cup, 0)[0].pts, 9);
  assert.equal(cup.results.length, 15, 'twelve group matches, two semi-finals, one final');
  assert(cup.results.filter(result => result.round >= 3).every(result => result.score[0] !== result.score[1] || result.pens));
  // A club that loses every group match is out, and the rest of the cup is played at once.
  const out = Football.drawCup('nations', 84, {}, rng);
  while (Football.cupNext(out)) { Football.cupRecord(out, 0, 2); Football.cupAdvance(out, rng); }
  assert.equal(Football.cupPlacing(out), 'group');
  assert.equal(out.round, 5);
  assert.notEqual(Football.cupChampion(out), 0);
  assert.equal(Football.standings(out, 0)[3].team, 0);
  // Ties in points fall to goal difference, then goals scored.
  const table = { teams: cup.teams, results: [{ round: 0, a: 0, b: 1, score: [1, 1] }, { round: 0, a: 2, b: 3, score: [3, 3] }] };
  assert.deepEqual(Football.standings(table, 0).map(row => row.team), [2, 3, 0, 1]);
});

test('Football events: special cards, objectives that count during play, and challenge sides', () => {
  assert.equal(Football.events.length, 116);
  assert.deepEqual([...new Set(Football.events.map(event => event.group))].sort(), ['Clubs', 'Eras', 'Leagues & Cups', 'Legends', 'Nations', 'Positions', 'Specials', 'Super']);
  assert.equal(new Set(Football.events.map(event => event.id)).size, 116, 'event ids are unique');
  const regular = Football.events.filter(event => !event.super);
  assert.equal(regular.length, 113, 'three of them are Super events');
  // The first two waves never share a player; the third wave may bring one
  // back, but never puts one player in two of its own events. In the fourth
  // wave the GOATs pick alone, then nine events share out the rest. The
  // fifth, sixth, and seventh waves work like the third, but in the seventh
  // Born Leaders and Evergreens each pick alone first. The eighth wave is in
  // three parts: the Fabulous Fifties alone, then eight nations, then five
  // more eras.
  const third = ['worldcup', 'europe', 'brasileirao', 'chefs', 'beyond'];
  const fifth = ['ballon', 'freekick', 'magicians', 'stars', 'premier', 'laliga', 'seriea', 'bundesliga', 'ligue1'];
  const wave5 = ['tricksters', 'aerial', 'snipers', 'clasico', 'chelsea', 'arsenal', 'city', 'psg', 'dortmund', 'giants'];
  const wave6 = ['poachers', 'clutch', 'enforcers', 'crossers', 'penalties', 'ballwinners', 'spurs', 'atletico', 'rome', 'superclasico', 'napoli', 'eredivisie'];
  const wave7 = ['sweepers', 'doubles', 'treble', 'lastdance', 'giantkillers', 'readers', 'boxtobox', 'icons', 'heroes', 'uncrowned'];
  const nations8 = ['belgium', 'croatia', 'denmark', 'scotland', 'poland', 'yugoslavia', 'soviet', 'czech'];
  const eras8 = ['mixtape', 'sixties', 'seventies', 'y2k', 'thennow'];
  const fourth = ['goats', ...fifth], tiers = [third, ['goats'], fifth, wave5, wave6, ['leaders'], ['evergreens'], wave7, ['fifties'], nations8, eras8];
  const people = {}, tierPeople = tiers.map(() => ({}));
  for (const event of regular) {
    const list = Football.eventCards[event.id], top = tiers.some(ids => ids.includes(event.id));
    assert.equal(list.length, 12, event.id);
    assert(list[0].ovr >= 110, `${event.id}'s headline card reaches 110`);
    if (top) assert.equal(list[0].ovr, 120, `${event.id}'s headline card reaches 120`);
    assert.equal(event.packCost, event.id === 'goats' ? 15000 : top ? 7500 : 3750, `${event.id} pack price`);
    assert.equal(event.tierCost, top ? 7500 : 3750, `${event.id} tier price`);
    assert.equal(event.objectives.length, 3);
    for (const card of list) {
      const base = Football.byId[card.base];
      assert.equal(card.special, event.id);
      assert.equal(card.id, `ev-${event.id}-${base.id}`);
      assert.equal(card.ovr, Math.min(Football.eventMax, base.ovr + event.boost));
      assert(card.stats.every(value => value <= Football.eventMax));
      assert.equal(Football.person(card), Football.person(base));
      assert.equal(Football.byId[card.id], card);
      assert.equal(Football.evolutionOf(card), null, 'event cards do not evolve');
      const seen = top ? tierPeople[tiers.findIndex(ids => ids.includes(event.id))] : people;
      if (event.id !== 'kids') { assert(!seen[Football.person(card)], `${card.name} is in two events`); seen[Football.person(card)] = event.id; }
    }
    assert(list.slice(1).every((card, i) => i === 0 || list[i].ovr >= card.ovr), 'after the headline, cards run from best to worst');
    assert(list.every(card => card.ovr <= list[0].ovr), 'no card beats the headline');
  }
  assert(!Football.cards.some(card => card.special), 'event cards never come from packs or album sets');
  assert.equal(Football.specials.length, 1365);
  assert(Football.specials.filter(card => card.rarity === 'mythic').length >= 400, 'most event cards are Mythic');
  assert(Football.specials.filter(card => card.rarity === 'galactic').length >= 320, 'every headline and the top tier are Galactic');
  assert(Football.specials.every(card => card.ovr >= 102), 'every event card is Mythic or better');
  assert.equal(Football.maxOvr, 130);
  assert.equal(Football.eventMax, 120);
  assert.equal(Math.max(...Football.specials.filter(card => !Football.eventById[card.special].super).map(card => card.ovr)), 120, 'the best regular event cards reach 120');
  assert.equal(Math.max(...Football.specials.map(card => card.ovr)), 130, 'Super cards reach the maximum');
  assert.deepEqual(Football.eventCards.fame.slice(0, 3).map(card => card.ovr), [120, 120, 120], 'Pelé, Maradona, and Messi reach 120');
  assert(Football.specials.filter(card => card.ovr >= 100 && card.ovr < 110).every(card => card.rarity === 'mythic'));
  assert(Football.specials.filter(card => card.ovr >= 110 && card.ovr <= 120).every(card => card.rarity === 'galactic'));
  assert(Football.specials.filter(card => card.ovr > 120).every(card => card.rarity === 'cosmic' && Football.eventById[card.special].super), 'only Super cards are Cosmic');
  assert([...third, ...fourth, ...wave5, ...wave6, 'leaders', 'evergreens', ...wave7, 'fifties', ...nations8, ...eras8].every(id => Football.eventCards[id].every(card => card.rarity === 'galactic')), 'every card from the third wave on is Galactic');
  assert(Football.cards.every(card => card.ovr < 100 && !['mythic', 'galactic'].includes(card.rarity)), 'base cards stay below 100');
  // Earlier event cards keep their ids as events grow, and headlines stay put.
  for (const id of ['ev-derby-bra-00s-ronaldinho', 'ev-derby-bra-80s-zico', 'ev-derby-bra-60s-garrincha', 'ev-derby-bra-10s-neymar', 'ev-derby-arg-90s-batistuta', 'ev-derby-arg-10s-aguero', 'ev-derby-arg-70s-kempes', 'ev-derby-arg-60s-sivori']) assert.equal(Football.byId[id]?.special, 'derby', id);
  assert.equal(Football.eventCards.kids[0].id, 'ev-kids-fra-10s-mbappe-monaco');
  assert.equal(Football.eventCards.boot[0].id, 'ev-boot-hun-60s-puskas');
  // The second wave picks after the first, so the first wave's later cards stay too.
  assert.deepEqual(Football.eventCards.boot.slice(8).map(card => card.id), ['ev-boot-mex-80s-hugo-sanchez', 'ev-boot-swe-10s-ibrahimovic', 'ev-boot-wal-60s-john-charles', 'ev-boot-eng-00s-rooney']);
  assert.deepEqual(Football.eventCards.oneclub.slice(-2).map(card => card.id), ['ev-oneclub-eng-60s-hurst', 'ev-oneclub-eng-00s-scholes']);
  // The second wave: club, era, and region events hold the right players.
  const clubOf = { madrid: 'Real Madrid', barca: 'Barcelona', bayern: 'Bayern', milan: 'Milan', juve: 'Juventus', inter: 'Inter', liverpool: 'Liverpool', united: 'Manchester United', ajax: 'Ajax' };
  for (const [id, club] of Object.entries(clubOf)) assert(Football.eventCards[id].every(card => card.club === club), id);
  const eraOf = { retro: ['60s', '70s'], eighties: ['80s'], nineties: ['90s'], millennium: ['00s'], modern: ['10s'], nextgen: ['20s'] };
  for (const [id, list] of Object.entries(eraOf)) assert(Football.eventCards[id].every(card => list.includes(card.era)), id);
  for (const id of ['africa', 'asia', 'nordic', 'celtic', 'eastern', 'americas']) {
    const nations = new Set(Football.eventCards[id].map(card => card.nation));
    assert(![...nations].some(code => Football.regions.includes(code)), `${id} holds no big-nation players`);
    assert(nations.size >= 3, `${id} mixes nations`);
  }
  assert(Football.eventCards.numberten.every(card => card.pos === 'AM'));
  assert(Football.eventCards.speed.every(card => card.pos !== 'GK' && Football.byId[card.base].stats[0] >= 90), 'Speed Demons are fast');
  assert.equal(Football.eventCards.madrid[0].id, 'ev-madrid-ger-80s-schuster-real-madrid');
  // The third wave: World Cup winners, European champions, the Brasileirão,
  // Italy's creators, and clubs beyond the top 5 leagues.
  assert(Football.worldCupKeys.length > 200);
  for (const key of Football.worldCupKeys) assert(Football.cards.some(card => Football.person(card) === key), `${key} has a card`);
  assert.equal(Football.worldCupCards.length, Football.worldCupKeys.length);
  const winnerCard = name => Football.worldCupCards.find(card => card.name === name);
  assert.equal(winnerCard('Pelé').id, 'bra-60s-pele', 'the best version from a winning decade');
  assert.equal(winnerCard('Zoff').era, '70s', 'or from the nearest decade');
  assert.equal(winnerCard('Messi').era, '20s', 'Messi won in 2022');
  assert(Football.eventCards.worldcup.every(card => Football.worldCupWinner(card)));
  assert(!Football.worldCupWinner(Football.byId['bra-80s-zico']), 'Zico never won it');
  assert(Football.eventCards.europe.every(card => Football.europeWinners[card.era].includes(card.club)));
  assert(Football.eventCards.brasileirao.every(card => Football.brazilClubs.includes(card.club)));
  assert(Football.eventCards.chefs.every(card => card.nation === 'ITA' && card.pos !== 'GK' && !['RB', 'CB', 'LB'].includes(card.pos)));
  assert(Football.eventCards.beyond.every(card => !Football.top5.has(card.club)));
  assert(Football.brazilClubs.every(club => !Football.top5.has(club)) && Football.top5.has('Monaco') && !Football.top5.has('Ajax'));
  assert.deepEqual(third.map(id => Football.eventCards[id][0].name), ['Maradona', 'Messi', 'Pelé', 'Roberto Baggio', 'Cruyff'], 'the greats are shared out');
  assert(Football.eventCards.fame.some(card => card.name === 'Pelé') && Football.eventCards.brasileirao.some(card => card.name === 'Pelé'), 'the third wave may bring a player back');
  // The fourth wave: the GOATs are the best at every position, plus the two
  // best of the rest, all at 120, with Pelé as the headline.
  const goats = Football.eventCards.goats;
  assert(goats.every(card => card.ovr === 120));
  assert.equal(goats[0].name, 'Pelé');
  for (const pos of Football.positions) assert(goats.some(card => card.pos === pos), `a GOAT at ${pos}`);
  assert(['Cruyff', 'Cristiano Ronaldo', 'Messi', 'Maradona', 'Yashin', 'Maldini'].every(name => goats.some(card => card.name === name)));
  assert.equal(Football.ballonKeys.length, 47);
  for (const key of Football.ballonKeys) assert(Football.cards.some(card => Football.person(card) === key), `${key} has a card`);
  assert.equal(Football.ballonCards.length, 47);
  assert.equal(Football.ballonCards.find(card => card.name === 'Messi').id, 'arg-10s-messi');
  assert.equal(Football.ballonCards.find(card => card.name === 'Cruyff').era, '70s', 'the version from the decade of the award');
  assert(!Football.ballonWinner(Football.byId['bra-60s-pele']), 'Pelé never won the Ballon d’Or');
  assert(Football.eventCards.ballon.every(card => Football.ballonWinner(card)));
  for (const key of Football.freeKickTakers) assert(Football.cards.some(card => Football.person(card) === key), `${key} has a card`);
  assert(Football.eventCards.freekick.every(card => Football.freeKickTakers.includes(Football.person(card))));
  assert(['Juninho', 'Beckham', 'Pirlo', 'Zico'].every(name => Football.eventCards.freekick.some(card => card.name === name)), 'the specialists lead');
  assert(Football.eventCards.magicians.every(card => ['CM', 'AM', 'RW', 'LW', 'ST'].includes(card.pos)));
  assert(Football.eventCards.stars.every(card => card.era === '20s'));
  const leagueOf = { premier: 'ENG', laliga: 'ESP', seriea: 'ITA', bundesliga: 'GER', ligue1: 'FRA' };
  for (const [id, code] of Object.entries(leagueOf)) assert(Football.eventCards[id].every(card => Football.leagueClubs[code].includes(card.club)), id);
  assert.equal(Football.top5.size, Object.values(Football.leagueClubs).flat().length, 'the top 5 are the five leagues, with no club in two');
  assert.deepEqual(fifth.map(id => Football.eventCards[id][0].name), ['Messi', 'Zico', 'Maradona', 'Haaland', 'Best', 'Cristiano Ronaldo', 'Platini', 'Beckenbauer', 'Dembélé']);
  assert(fifth.every(id => Football.eventById[id].packCost === 7500));
  assert.equal(Football.eventById.goats.packCost, 15000, 'the GOATs draft costs double');
  // The fifth wave: play-style events hold players with that style, and club
  // events hold only those clubs' players.
  const hasStyle = (card, id) => Football.stylesOf(card).some(style => style.id === id);
  for (const [id, style] of [['tricksters', 'trickster'], ['aerial', 'aerial'], ['snipers', 'longshot']]) assert(Football.eventCards[id].every(card => hasStyle(card, style)), id);
  const clubsOf = { clasico: ['Real Madrid', 'Barcelona'], chelsea: ['Chelsea'], arsenal: ['Arsenal'], city: ['Manchester City'], psg: ['PSG'], dortmund: ['Borussia Dortmund'], giants: ['Benfica', 'Porto', 'Sporting CP'] };
  for (const [id, clubs] of Object.entries(clubsOf)) assert(Football.eventCards[id].every(card => clubs.includes(card.club)), id);
  assert(wave5.every(id => Football.eventById[id].packCost === 7500 && Football.eventCards[id][0].ovr === 120));
  assert.deepEqual(['clasico', 'chelsea', 'arsenal', 'city'].map(id => Football.eventCards[id][0].name), ['Messi', 'Hazard', 'Henry', 'Haaland']);
  // The sixth wave: six more play styles, two derbies, three clubs, and the
  // Dutch league.
  for (const [id, style] of [['poachers', 'poacher'], ['clutch', 'clutch'], ['enforcers', 'enforcer'], ['crossers', 'crosser'], ['penalties', 'spotkick'], ['ballwinners', 'tackler']]) assert(Football.eventCards[id].every(card => hasStyle(card, style)), id);
  const sixthClubs = { spurs: ['Tottenham'], atletico: ['Atlético Madrid'], rome: ['Roma', 'Lazio'], superclasico: ['Boca Juniors', 'River Plate'], napoli: ['Napoli'], eredivisie: Football.dutchClubs };
  for (const [id, clubs] of Object.entries(sixthClubs)) assert(Football.eventCards[id].every(card => clubs.includes(card.club)), id);
  assert(['Roma', 'Lazio'].every(club => Football.eventCards.rome.some(card => card.club === club)), 'both sides of Rome');
  assert(['Boca Juniors', 'River Plate'].every(club => Football.eventCards.superclasico.some(card => card.club === club)), 'both sides of Buenos Aires');
  assert(wave6.every(id => Football.eventById[id].packCost === 7500 && Football.eventCards[id][0].ovr === 120));
  assert.equal(Football.eventById.eredivisie.group, 'Leagues & Cups');
  assert.deepEqual(['penalties', 'superclasico', 'napoli', 'eredivisie'].map(id => Football.eventCards[id][0].name), ['Pelé', 'Maradona', 'Careca', 'Gullit']);
  // The seventh wave: six Legends events and six Specials.
  const legends = Football.events.filter(event => event.group === 'Legends').map(event => event.id);
  assert.deepEqual(legends, ['fame', 'kings', 'goats', 'ballon', 'treble', 'heroes', 'icons', 'doubles', 'uncrowned', 'lastdance']);
  assert.equal(Football.events.filter(event => event.group === 'Specials').length, 24);
  assert(['leaders', 'evergreens', ...wave7].every(id => Football.eventById[id].packCost === 7500 && Football.eventCards[id][0].ovr === 120));
  assert(Football.eventCards.treble.every(card => Football.trebleWinners[card.era].includes(card.club)), 'treble sides in their decades');
  const heroNations = Football.eventCards.heroes.map(card => card.nation);
  assert.equal(new Set(heroNations).size, 12, 'one hero per nation');
  for (const card of Football.eventCards.heroes) assert(!Football.cards.some(other => other.nation === card.nation && other.ovr > Football.byId[card.base].ovr), `${card.name} is the best of ${card.nation}`);
  const iconClubs = Football.eventCards.icons.map(card => card.club);
  assert.equal(new Set(iconClubs).size, 12, 'one icon per club');
  for (const card of Football.eventCards.icons) assert(!Football.cards.some(other => other.club === card.club && other.ovr > Football.byId[card.base].ovr), `${card.name} is the best at ${card.club}`);
  assert(Football.eventCards.doubles.every(card => Football.worldCupWinner(card) && Football.europeSide(card)), 'World Cup winners at a European champion');
  assert(Football.eventCards.uncrowned.every(card => !Football.worldCupWinner(card) && !Football.ballonWinner(card)));
  for (const card of Football.eventCards.lastdance) {
    const career = Football.careerOf(card);
    assert.equal(career[career.length - 1].id, card.base, `${card.name}'s last card`);
    assert(career.length >= 3 && career.some(version => version.ovr > Football.byId[card.base].ovr), `${card.name} is past the peak`);
  }
  for (const [id, style] of [['leaders', 'leader'], ['sweepers', 'sweeper'], ['boxtobox', 'engine'], ['readers', 'interceptor']]) assert(Football.eventCards[id].every(card => hasStyle(card, style)), id);
  assert(Football.eventCards.sweepers.every(card => card.pos === 'GK'));
  assert(Football.eventCards.evergreens.every(card => new Set(Football.careerOf(card).map(version => version.era)).size >= 3), 'careers across three decades');
  assert(Football.eventCards.giantkillers.every(card => Football.top5.has(card.club) && Football.cards.filter(other => other.club === card.club).length <= 8), 'smaller clubs in the big five leagues');
  assert.deepEqual(['leaders', 'evergreens', 'icons', 'heroes', 'lastdance'].map(id => Football.eventCards[id][0].name), ['Beckenbauer', 'Messi', 'Maradona', 'Pelé', 'Zico']);
  // The eighth wave: eight more nations and six more eras.
  const groupIds = group => Football.events.filter(event => event.group === group).map(event => event.id);
  assert.deepEqual(groupIds('Nations').slice(-8), nations8);
  assert.equal(groupIds('Nations').length, 26);
  assert.deepEqual(groupIds('Eras').slice(-6), ['fifties', 'sixties', 'seventies', 'mixtape', 'y2k', 'thennow']);
  assert.equal(groupIds('Eras').length, 13);
  assert(['fifties', ...nations8, ...eras8].every(id => Football.eventById[id].packCost === 7500 && Football.eventCards[id][0].ovr === 120));
  for (const [id, codes, who] of [['belgium', ['BEL'], 'Belgian'], ['croatia', ['CRO'], 'Croatian'], ['denmark', ['DEN'], 'Danish'], ['scotland', ['SCO'], 'Scottish'],
    ['poland', ['POL'], 'Polish'], ['yugoslavia', ['YUG', 'SRB'], 'Yugoslav or Serbian'], ['soviet', ['URS', 'RUS', 'UKR'], 'Soviet, Russian, or Ukrainian'], ['czech', ['TCH', 'CZE', 'SVK'], 'Czech or Slovak']]) {
    assert(Football.eventCards[id].every(card => codes.includes(card.nation)), id);
    assert.equal(Football.eventById[id].objectives[0].text, `Win 3 matches with five ${who} players in your XI`);
  }
  assert(['YUG', 'SRB'].every(code => Football.eventCards.yugoslavia.some(card => card.nation === code)), 'Yugoslavia and Serbia');
  assert(['URS', 'RUS', 'UKR'].every(code => Football.eventCards.soviet.some(card => card.nation === code)), 'the USSR, Russia, and Ukraine');
  assert(Football.eventCards.fifties.every(card => Football.byId[card.base].year < 1960), 'stars before 1960');
  assert(Football.eventCards.sixties.every(card => card.era === '60s') && Football.eventCards.seventies.every(card => card.era === '70s'));
  for (const [id, pair] of [['mixtape', ['70s', '80s']], ['y2k', ['90s', '00s']], ['thennow', ['10s', '20s']]]) {
    assert(Football.eventCards[id].every(card => pair.includes(card.era) && pair.every(era => Football.careerOf(card).some(version => version.era === era))), `${id}: careers across ${pair.join(' and ')}`);
  }
  assert.equal(Football.eventById.y2k.objectives[0].text, 'Win 3 matches with five ’90s or ’00s players in your XI');
  assert.deepEqual(['fifties', 'soviet', 'czech', 'mixtape', 'sixties', 'seventies', 'y2k', 'thennow'].map(id => Football.eventCards[id][0].name),
    ['Puskás', 'Yashin', 'Nedvěd', 'Maradona', 'Pelé', 'Cruyff', 'Ronaldo', 'Messi']);
  // Objectives. A feat must be repeated (three times, or twice for rare
  // ones) and a total is doubled; each keeps its goal from before as `old`.
  const progress = {};
  const match = (gf, ga, extra = {}) => ({ type: 'match', gf, ga, win: gf > ga || extra.shootout === 'won', hatTrick: false, chem: 20, topNation: 2, eras: {}, kind: 'nation', difficulty: 'normal', ...extra });
  const times = (n, summary) => Array.from({ length: n }, () => Football.applyObjectives(progress, summary)).flat();
  assert.deepEqual(Football.eventById.gloves.objectives.map(objective => [objective.text, objective.goal, objective.old]),
    [['Keep 6 clean sheets', 6, 3], ['Win 2 matches 1–0', 2, 1], ['Win 2 penalty shootouts', 2, 1]]);
  assert.deepEqual(Football.eventById.boot.objectives.map(objective => objective.text), ['Score 24 goals', 'Win 2 matches by three goals or more', 'Score 2 hat-tricks']);
  let done = Football.applyObjectives(progress, match(1, 0));
  assert(!done.some(item => item.event === 'gloves'), 'one 1–0 win is not two');
  done = Football.applyObjectives(progress, match(1, 0));
  assert(done.some(item => item.event === 'gloves' && item.index === 1), 'two 1–0 wins');
  assert.deepEqual(progress.gloves.p, [2, 2, 0]);
  Football.applyObjectives(progress, match(4, 0, { hatTrick: true }));
  assert.deepEqual(progress.boot.p, [6, 1, 1]);
  done = Football.applyObjectives(progress, match(4, 0, { hatTrick: true }));
  assert(done.some(item => item.event === 'boot' && item.index === 1) && done.some(item => item.event === 'boot' && item.index === 2));
  assert.equal(Football.applyObjectives(progress, match(4, 0, { hatTrick: true })).filter(item => item.event === 'boot').length, 0, 'an objective completes once');
  times(2, match(1, 1, { shootout: 'won' }));
  assert.equal(progress.gloves.p[2], 2);
  times(2, { type: 'evolve' });
  times(2, { type: 'cup', placing: 'champion' });
  times(2, { type: 'set' });
  assert.equal(progress.kids.p[1], 2);
  assert.deepEqual(progress.fame.p.slice(0, 2), [2, 2]);
  assert.equal(Football.eventReady(progress, 'boot'), false);
  Football.applyObjectives(progress, match(8, 0));
  assert.equal(Football.eventReady(progress, 'boot'), true);
  // Club, era, region, and many-nations objectives: three wins each.
  assert.equal(Football.applyObjectives({}, match(2, 0, { clubs: { 'Real Madrid': 3 } })).some(item => item.event === 'madrid'), false, 'one win with the theme is not three');
  done = times(3, match(2, 0, { clubs: { 'Real Madrid': 3 }, eras: { '80s': 5 }, nations: { NGA: 2, SEN: 1, BRA: 1, ARG: 1, FRA: 1, ESP: 1 } }));
  for (const [event, index] of [['madrid', 0], ['eighties', 0], ['africa', 0], ['globetrotters', 0]]) assert(done.some(item => item.event === event && item.index === index), `${event} ${index}`);
  assert(!done.some(item => item.event === 'barca' && item.index === 0), 'other clubs do not count');
  assert(!done.some(item => item.event === 'americas' && item.index === 0), 'two players from the Americas are not five');
  Football.applyObjectives(progress, match(1, 2, { clubs: { Barcelona: 5 } }));
  assert.equal(progress.barca.p[0], 0, 'a defeat does not count');
  done = times(3, match(1, 0, { worldCup: 5, europe: 3, beyond: 4, clubs: { Santos: 2, Flamengo: 1 }, nations: { ITA: 3 } }));
  for (const [event, index] of [['worldcup', 0], ['brasileirao', 0], ['beyond', 0], ['chefs', 0]]) assert(done.some(item => item.event === event && item.index === index), `${event} ${index}`);
  assert(!done.some(item => item.event === 'europe' && item.index === 0), 'three European champions are not four');
  done = times(3, match(2, 1, { ballon: 3, clubs: { Milan: 2, Juventus: 2, Bayern: 3 } }));
  for (const [event, index] of [['ballon', 0], ['seriea', 0]]) assert(done.some(item => item.event === event && item.index === index), `${event} ${index}`);
  assert(!done.some(item => item.event === 'bundesliga' && item.index === 0), 'three Bundesliga players are not four');
  // Fifth-wave objectives: fouls won, headers and long-range goals, and play styles in the XI.
  done = times(3, match(2, 0, { fouled: 3, kindGoals: { header: 1, long: 1 }, styles: { trickster: 3, aerial: 1 }, clubs: { Chelsea: 3 } }));
  for (const [event, index] of [['tricksters', 0], ['tricksters', 1], ['aerial', 0], ['snipers', 0], ['chelsea', 0]]) assert(done.some(item => item.event === event && item.index === index), `${event} ${index}`);
  assert(!done.some(item => item.event === 'aerial' && item.index === 1), 'one Aerial player is not two');
  // Only joined events count, at most three, and never on Easy. An evolution
  // or a set has no difficulty and counts; Super events need no slot.
  assert.equal(Football.eventSlots, 3);
  const slots = {};
  Football.applyObjectives(slots, match(2, 0), ['boot', 'kids']);
  assert.deepEqual(Object.keys(slots).filter(id => !Football.eventById[id].super).sort(), ['boot', 'kids']);
  Football.applyObjectives(slots, match(3, 0, { difficulty: 'easy' }), ['boot']);
  assert.equal(slots.boot.p[0], 2, 'a match on Easy does not count');
  Football.applyObjectives(slots, match(3, 0, { difficulty: 'hard' }), ['boot']);
  assert.equal(slots.boot.p[0], 5);
  Football.applyObjectives(slots, { type: 'evolve' }, ['kids']);
  assert.equal(slots.kids.p[1], 1);
  Football.applyObjectives(slots, { ...match(1, 0, { difficulty: 'hard' }), myOvr: 112, challenge: true }, []);
  assert.equal(slots.titans.p[0], 1, 'Super objectives count without a slot');
  // The challenge side mixes in the event's cards.
  const rival = Football.eventOpponent('boot', 85, seeded(5));
  assert.equal(rival.lineup.filter(Boolean).length, 11);
  assert(rival.lineup.some(card => card.special === 'boot'));
  assert(rival.ovr >= 85 + 3 + Football.twists.boot.edge - 2, `boot side ${rival.ovr}`);
  // A Galactic event's side fields its headline but stays near the club:
  // three above it, less what the challenge's twist takes off.
  for (const id of ['worldcup', 'fame', 'goats', 'laliga']) {
    const side = Football.eventOpponent(id, 100, seeded(6)), aim = 103 + Football.twists[id].edge;
    assert(side.lineup.includes(Football.eventCards[id][0]), `${id} fields its headline`);
    assert(side.ovr >= aim - 2 && side.ovr <= aim + 5, `${id} side ${side.ovr}, aim ${aim}`);
  }
  // Even for a strong club, the GOATs are not a wall of 120s.
  const goatSide = Football.eventOpponent('goats', 111, seeded(7));
  assert.equal(goatSide.lineup.filter(card => card.special === 'goats').length, 1);
  assert(goatSide.ovr <= 116, `goats side ${goatSide.ovr}`);
  // Match summaries.
  const rng = seeded(8);
  for (let i = 0; i < 30; i++) {
    const side = formation => ({ lineup: Football.bestXI(Football.pool({ nation: 'BRA' }), formation, { target: 84, rng }), formation });
    const played = Football.simulate(Football.createMatch(side('4-3-3'), side('4-4-2')), rng);
    const summary = Football.matchSummary(played, { kind: 'era', difficulty: 'hard' });
    assert.equal(summary.gf, played.score[0]);
    assert.equal(summary.topNation, 11);
    assert.equal(Object.values(summary.clubs).reduce((total, n) => total + n, 0), 11, 'every starter counts for a club');
    const most = Math.max(0, ...Object.values(played.events.filter(e => e.side === 'home' && e.type === 'goal').reduce((tally, e) => ({ ...tally, [e.player]: (tally[e.player] || 0) + 1 }), {})));
    assert.equal(summary.hatTrick, most >= 3);
  }
});

test('Football team packs, event packs, event cards in packs, and opponents for strong clubs', () => {
  const rng = seeded(61);
  assert(Football.teams.length >= 50 && Football.teams.includes('Barcelona') && Football.teams.includes('Real Madrid'));
  assert(Football.teams.every(club => Football.teamCounts[club] >= 12 && Football.data.clubs[club]));
  // Team packs draw only that club's players (except an event card of the same club).
  for (const tier of ['standard', 'premium', 'legend']) {
    for (let i = 0; i < 60; i++) {
      const cards = Football.openPack(tier, { era: 'ANY', nation: 'ANY', club: 'Barcelona' }, rng);
      assert(cards.length === Football.packs[tier].size);
      assert(cards.every(card => card.club === 'Barcelona'));
      assert(cards.filter(card => card.special).every(card => Football.eventCards[card.special][0] !== card), 'headline cards never come from packs');
    }
  }
  assert.equal(Football.canOpen('legend', { club: 'Barcelona' }), true);
  // Event cards turn up now and then, more often in bigger packs, and match the pack.
  const share = tier => { let hits = 0; for (let i = 0; i < 2000; i++) hits += Football.openPack(tier, {}, rng).some(card => card.special); return hits / 2000; };
  const standard = share('standard'), legend = share('legend');
  assert(standard > .003 && standard < .025, `standard ${standard}`);
  assert(legend > .08 && legend < .17, `legend ${legend}`);
  for (let i = 0; i < 300; i++) {
    const cards = Football.openPack('legend', { era: '70s', nation: 'NED' }, rng);
    assert(cards.every(card => card.era === '70s' && card.nation === 'NED'));
  }
  // An event pack: three cards, at most one of the event (never the
  // challenge card; it can be one you have), the rest Rare or better.
  const owned = new Set(Football.eventCards.boot.slice(1, 11).map(card => card.id));
  let repeats = 0, withEvent = 0;
  for (let i = 0; i < 400; i++) {
    const cards = Football.openEventPack('boot', rng, owned);
    assert.equal(cards.length, 3);
    const event = cards.filter(card => card.special === 'boot');
    assert(event.length <= 1);
    if (event.length) {
      withEvent++;
      assert.notEqual(event[0], Football.eventCards.boot[0], 'never the challenge card');
      repeats += owned.has(event[0].id);
    }
    assert(cards.filter(card => !card.special).every(card => card.rarity !== 'common'));
  }
  assert(withEvent > 120 && withEvent < 200, `about 40% of drafts hold an event card (${withEvent} of 400)`);
  assert(repeats > withEvent * .75, `with ten of eleven owned, most event cards repeat one (${repeats} of ${withEvent})`);
  // Drafts: pool A is the three best after the challenge card (the featured
  // players), pool B the next four, and the last four are the rest. Only 40%
  // of drafts hold an event card: pool A in 0.4% and pool B in 1.6%; the game
  // guarantees one you are missing after 50 and 20 drafts without one.
  assert.equal(Football.draftEventChance, .4);
  assert.deepEqual(Object.fromEntries(Object.entries(Football.draftPools).map(([pool, info]) => [pool, [info.size, info.chance, info.pity]])), { a: [3, .004, 50], b: [4, .016, 20] });
  for (const event of Football.events.filter(event => !event.super)) {
    const featured = Football.eventFeatured(event.id), rest = Football.eventCards[event.id].slice(1), odds = Football.draftOdds(event.id);
    assert.equal(featured.length, 3, event.id);
    assert(!featured.includes(Football.eventCards[event.id][0]), `${event.id}: the challenge card is never featured`);
    assert(rest.every(card => featured.includes(card) || card.ovr <= featured[2].ovr), `${event.id}: featured are the best`);
    assert.deepEqual(Football.eventPool(event.id, 'a'), featured, `${event.id}: pool A is the featured players`);
    assert.deepEqual(odds.map(item => item.pool), ['a', 'a', 'a', 'b', 'b', 'b', 'b', null, null, null, null], event.id);
    assert(odds.every((item, i) => !i || item.card.ovr <= odds[i - 1].card.ovr), `${event.id}: best first`);
    assert(Math.abs(odds.reduce((sum, item) => sum + item.chance, 0) - Football.draftEventChance) < 1e-9, event.id);
    assert(odds.every(item => Football.poolOf(item.card) === item.pool), `${event.id}: poolOf agrees`);
  }
  assert.equal(Football.poolOf(Football.eventCards.boot[0]), null, 'the challenge card is in no pool');
  assert.equal(Football.poolOf(Football.byId['arg-10s-messi']), null, 'nor is a regular card');
  {
    const draftRng = seeded(41), seen = { a: 0, b: 0, null: 0, none: 0 }, runs = 30000;
    for (let i = 0; i < runs; i++) {
      const card = Football.openEventPack('boot', draftRng, new Set()).find(card => card.special === 'boot');
      seen[card ? Football.poolOf(card) : 'none']++;
    }
    assert(Math.abs(seen.none / runs - .6) < .02, `no event card in ${seen.none / runs}`);
    assert(Math.abs(seen.a / runs - .004) < .0015, `pool A share ${seen.a / runs}`);
    assert(Math.abs(seen.b / runs - .016) < .004, `pool B share ${seen.b / runs}`);
  }
  // A guaranteed draft gives a missing player from its pool; with none
  // missing there it draws as usual.
  for (const pool of ['a', 'b']) {
    const list = Football.eventPool('boot', pool), have = new Set(list.slice(1).map(card => card.id));
    for (let i = 0; i < 20; i++) {
      const pick = Football.openEventPack('boot', rng, have, { pool }).find(card => card.special === 'boot');
      assert.equal(pick.id, list[0].id, `the missing pool ${pool} player`);
    }
    const all = new Set(list.map(card => card.id));
    for (let i = 0; i < 20; i++) {
      const pick = Football.openEventPack('boot', rng, all, { pool }).find(card => card.special === 'boot');
      assert(pick !== Football.eventCards.boot[0], `with all of pool ${pool} owned, it draws as usual`);
    }
  }
  // Clubs rated above 90 meet sides that use event cards.
  const offers = Football.offers(100, 'normal', rng);
  assert(offers.slice(0, 3).some(offer => offer.lineup.some(card => card.special)));
  const dream = offers.find(offer => offer.kind === 'dream');
  assert(dream && dream.ovr >= 95, 'a Mythic-level club meets a Dream XI');
  assert(!Football.offers(85, 'normal', rng).some(offer => offer.kind === 'dream'));
  assert(Football.offers(80, 'normal', rng).slice(0, 3).every(offer => offer.lineup.every(card => !card.special)));
  // Galactic clubs meet sides near their level, up to 116.
  const top = Football.offers(115, 'normal', seeded(62));
  assert(top.slice(0, 3).some(offer => offer.ovr >= 110), 'a Galactic club meets a match');
  // Galactic duplicates are worth the most, then Mythic.
  assert(Football.rarityInfo.galactic.value > Football.rarityInfo.mythic.value && Football.essence.galactic.duplicate > Football.essence.mythic.duplicate);
  assert(Football.rarityInfo.mythic.value > Football.rarityInfo.legend.value && Football.essence.mythic.duplicate > Football.essence.legend.duplicate);
});

test('Football event objectives read comebacks, late winners, and who scored', () => {
  const card = id => Football.byId[id];
  const home = ['bra-60s-gilmar', 'bra-70s-carlos-alberto', 'bra-80s-oscar', 'bra-60s-bellini', 'bra-90s-roberto-carlos', 'bra-70s-clodoaldo', 'bra-80s-socrates', 'bra-70s-gerson', 'bra-60s-garrincha', 'bra-60s-pele', 'bra-60s-zagallo'].map(card);
  assert(home.every(Boolean));
  const match = { score: [2, 1], home: { lineup: home, rating: { chem: 30, ovr: 90 } }, away: { rating: { ovr: 92 } }, events: [
    { side: 'away', type: 'goal', minute: 10, player: 9 },
    { side: 'home', type: 'goal', minute: 40, player: 9, assist: 8 },
    { side: 'home', type: 'goal', minute: 86, player: 1 }
  ] };
  const summary = Football.matchSummary(match, { mode: 'cup' });
  assert.equal(summary.comeback, true);
  assert.equal(summary.late, true);
  assert.equal(summary.assists, 1);
  assert.deepEqual(summary.goalsBy, { ST: 1, RB: 1 });
  assert.equal(summary.goalsNation.BRA, 2);
  assert.equal(summary.topClub >= 3, true);
  // Nine World Cup winners (not Oscar or Sócrates), one from a European champion side (Real Madrid ’90s), ten beyond the top 5 leagues,
  // and no Ballon d’Or winner: before 1995 it was only for Europeans.
  assert.deepEqual([summary.worldCup, summary.europe, summary.beyond, summary.ballon], [9, 1, 10, 0]);
  const progress = {};
  const once = Football.applyObjectives(progress, summary).map(item => item.event + item.index);
  assert(!once.includes('tango2'), 'one comeback is not two');
  const done = once.concat(...[1, 2].map(() => Football.applyObjectives(progress, summary).map(item => item.event + item.index)));
  for (const expected of ['tango2', 'garra1', 'steel1', 'wall2', 'fullbacks0']) assert(done.includes(expected), expected);
  assert.equal(progress.samba.p[1], 6, 'Brazilian goals count for Samba Stars');
  assert.equal(progress.champagne.p[2], 3, 'cup wins count for Champagne Football');
  const loss = Football.matchSummary({ ...match, score: [1, 2], events: match.events.slice(0, 2).concat({ side: 'away', type: 'goal', minute: 88, player: 9 }) });
  assert.equal(loss.comeback, false);
  assert.equal(loss.late, false);
});

test('Football regular cards play two above their listed ratings, keeping their rarity and event cards as they were', () => {
  assert.equal(Football.regularLift, 2);
  // Pelé is listed at 97 for the ’60s and 88 at the Cosmos.
  assert.equal(Football.byId['bra-60s-pele'].ovr, 99);
  assert.equal(Football.byId['bra-70s-pele-new-york-cosmos'].ovr, 90);
  const count = {};
  for (const card of Football.cards) {
    assert(card.ovr >= 74 && card.ovr <= 99, card.id);
    assert.equal(card.rarity, Football.rarityOf(card.ovr).id, card.id);
    assert(card.stats.every(value => value >= 25 && value <= 99), card.id);
    count[card.rarity] = (count[card.rarity] || 0) + 1;
  }
  // The rarity thresholds moved up with the ratings, so every card keeps its rarity.
  assert.deepEqual(count, { common: 785, rare: 1152, epic: 481, legend: 107 });
  assert.deepEqual(['legend', 'epic', 'rare'].map(id => Football.rarityInfo[id].min), [92, 88, 84]);
  // Event cards keep their ratings: each boost is two lower over the lifted card.
  // Puskás is listed at 94; the Golden Boot lifts him to 110, 14 over his lifted 96.
  assert.equal(Football.byId['hun-60s-puskas'].ovr, 96);
  assert.equal(Football.eventById.boot.boost, 14);
  assert.equal(Football.byId['ev-boot-hun-60s-puskas'].ovr, 110);
  assert.deepEqual(Football.eventCards.fame.slice(0, 3).map(card => [card.name, card.ovr]), [['Maradona', 120], ['Messi', 120], ['Pelé', 120]]);
});

test('Football play styles come from stats and position: up to three each, stronger on event cards', () => {
  const ids = new Set(Football.playStyles.map(style => style.id)), keeperOnly = new Set(['shotstopper', 'spotsaver', 'commander', 'sweeper', 'distributor']);
  const count = {};
  for (const card of Football.cards) {
    const styles = Football.stylesOf(card), list = styles.map(style => style.id);
    assert(styles.length <= 3 && new Set(list).size === list.length && list.every(id => ids.has(id)), card.id);
    assert(styles.every(style => style.plus === false), `${card.id} base cards have no plus styles`);
    if (card.pos === 'GK') assert(list.every(id => keeperOnly.has(id) || id === 'leader'), `${card.id} keeper styles`);
    else assert(list.every(id => !keeperOnly.has(id)), `${card.id} outfield styles`);
    (count[card.rarity] ||= []).push(styles.length);
  }
  const mean = list => list.reduce((sum, n) => sum + n, 0) / list.length;
  assert(mean(count.common) < .3 && mean(count.legend) > 2, `commons ${mean(count.common)}, legends ${mean(count.legend)}`);
  const styles = id => Football.stylesOf(Football.byId[id]).map(style => style.id);
  assert.deepEqual(styles('arg-10s-messi'), ['dribbler', 'rapid', 'deadball']);
  assert(styles('bra-60s-pele').includes('finisher'));
  assert(styles('ita-00s-buffon').includes('spotsaver') && styles('ita-00s-buffon').includes('shotstopper'));
  assert.equal(Football.playStyles.length, 23);
  // Every style turns up on some cards, and none is on most of them.
  const seen = {};
  for (const card of Football.cards) for (const style of Football.stylesOf(card)) seen[style.id] = (seen[style.id] || 0) + 1;
  for (const style of Football.playStyles) assert(seen[style.id] >= 10 && seen[style.id] < Football.cards.length / 4, `${style.id}: ${seen[style.id]}`);
  assert(styles('bra-10s-neymar').includes('trickster') && styles('ger-10s-neuer').includes('sweeper') && styles('esp-10s-sergio-ramos').includes('enforcer'));
  assert(styles('ned-10s-van-dijk').includes('aerial') && styles('ita-00s-pirlo').includes('deadball'));
  // An event card keeps its base card's styles, as plus styles.
  for (const card of Football.packSpecials) {
    const own = Football.stylesOf(card), base = Football.stylesOf(Football.byId[card.base]);
    assert.deepEqual(own.map(style => style.id), base.map(style => style.id), card.id);
    assert(own.every(style => style.plus), card.id);
  }
  const messi = Football.byId['arg-10s-messi'], special = Football.packSpecials.find(card => card.base === messi.id);
  assert.equal(Football.styleOf(messi, 'dribbler'), 1);
  assert.equal(Football.styleOf(special, 'dribbler'), 1.6);
  assert.equal(Football.styleOf(messi, 'aerial'), 0);
  // Spot-Kick takers score more penalties; Penalty Savers save more.
  const rate = (shooter, keeper) => { const rng = seeded(4); let goals = 0; for (let i = 0; i < 4000; i++) goals += Football.penaltyKick(shooter, keeper, 1, 1, rng) === 'goal'; return goals / 4000; };
  // Listed finishing of 90 and 92, plus the lift every regular card gets.
  const lift = Football.regularLift;
  const plain = Football.cards.find(card => card.pos === 'ST' && card.stats[1] === 90 + lift && !styles(card.id).includes('spotkick'));
  const cool = Football.cards.find(card => card.pos === 'ST' && card.stats[1] === 92 + lift && styles(card.id).includes('spotkick'));
  // The same keeper without Penalty Saver: diving below the style's mark, same rating.
  const buffon = Football.byId['ita-00s-buffon'], noSaver = { ...buffon, id: 'test-buffon-no-saver', stats: [85, ...buffon.stats.slice(1)] };
  assert(plain && cool && !Football.stylesOf(noSaver).some(style => style.id === 'spotsaver'));
  assert(rate(cool, noSaver) > rate(plain, noSaver));
  assert(rate(plain, buffon) < rate(plain, noSaver) - .03, 'Penalty Savers save more');
});

test('Football matches have set pieces, fouls, cards, corners, and statistics that add up', () => {
  const rng = seeded(21), kinds = {}, kindGoals = {}, totals = {};
  const team = formation => ({ lineup: Football.bestXI(Football.cards, formation, { target: 86, rng }), formation });
  const add = (key, value) => totals[key] = (totals[key] || 0) + value;
  const shotTypes = ['goal', 'save', 'miss', 'post', 'block'];
  for (let i = 0; i < 200; i++) {
    const match = Football.simulate(Football.createMatch(team('4-3-3'), team('4-4-2')), rng), stats = Football.matchStats(match);
    const off = { home: new Set(), away: new Set() };
    match.events.forEach((event, n) => {
      assert(['goal', 'save', 'miss', 'post', 'block', 'tackle', 'foul', 'offside'].includes(event.type));
      assert(['open', 'long', 'header', 'breakaway', 'freekick', 'penalty'].includes(event.kind));
      assert(event.xg >= 0 && event.xg <= 1);
      if (['foul', 'tackle', 'offside'].includes(event.type)) assert.equal(event.xg, 0, 'no shot, no xG');
      if (event.type === 'foul') assert(event.foul != null && /\S/.test(event.text));
      if (event.kind === 'penalty' || (event.kind === 'freekick' && event.foul != null)) assert(event.chain.length === 1 && event.player === event.chain[0] && event.foul != null, 'set pieces have one taker');
      if (event.booking != null) assert.equal(event.booking, event.foul);
      // Stoppage minutes come at 45 and 90 only.
      if (event.plus) assert([45, 90].includes(event.minute) && event.plus <= match.added[event.minute === 45 ? 0 : 1]);
      // A corner brings a header from the corner taker's delivery; a counter follows a won ball.
      if (event.setPiece === 'corner') assert(event.kind === 'header' && event.chain.length === 2 && event.chain[0] !== event.player);
      if (event.counter) { const before = match.events[n - 1]; assert(before && before.side !== event.side && ['tackle', 'block'].includes(before.type), 'a counter follows a won ball'); }
      // A player sent off takes no further part; keepers are never sent off.
      const defending = event.side === 'home' ? 'away' : 'home';
      assert(![...event.chain, event.player].some(slot => off[event.side].has(slot)), 'a sent-off player plays on');
      if (event.other != null) assert(!off[defending].has(event.other));
      if (event.red != null) { assert.notEqual(Football.formations[match[defending].formation][event.red][0], 'GK'); off[defending].add(event.red); add('red', 1); }
      if (shotTypes.includes(event.type)) { kinds[event.kind] = (kinds[event.kind] || 0) + 1; if (event.type === 'goal') kindGoals[event.kind] = (kindGoals[event.kind] || 0) + 1; }
      if (event.kind === 'penalty') add('pens', 1);
    });
    for (const name of ['home', 'away']) assert.deepEqual([...off[name]], match[name].off, 'red cards match the players sent off');
    assert(match.added[0] >= 1 && match.added[0] <= 4 && match.added[1] >= 2 && match.added[1] <= 8, `stoppage ${match.added}`);
    assert(match.minute === 90 && match.plus === match.added[1]);
    assert.equal(stats.possession[0] + stats.possession[1], 100);
    for (const s of [0, 1]) {
      assert(stats.shots[s] >= stats.onTarget[s] && stats.onTarget[s] >= match.score[s], 'shots ≥ on target ≥ goals');
      assert(stats.fouls[s] >= stats.yellow[s]);
      assert.equal(stats.saves[s], stats.onTarget[1 - s] - match.score[1 - s]);
    }
    for (const key of ['shots', 'onTarget', 'xg', 'corners', 'offsides', 'fouls', 'yellow', 'saves']) add(key, stats[key][0] + stats[key][1]);
    add('goals', match.score[0] + match.score[1]);
    const marks = Football.playerRatings(match, 'home');
    assert.equal(marks.length, 11);
    assert(marks.every(mark => mark >= 3 && mark <= 10));
  }
  for (const kind of ['open', 'long', 'header', 'breakaway', 'freekick', 'penalty']) assert(kinds[kind] > 0, kind);
  const rate = kind => (kindGoals[kind] || 0) / kinds[kind];
  assert(rate('penalty') > .6 && rate('penalty') < .92, `penalties ${rate('penalty')}`);
  assert(rate('long') < rate('open') && rate('freekick') < rate('open'), 'long shots and free kicks are harder');
  // Per side, per match, about what a top league sees: a dozen shots, a
  // third on target, five corners, two offsides, ten fouls, two bookings;
  // per match, under three goals, a penalty in every third, and a red card
  // in about one in ten.
  const side = key => totals[key] / 400, game = key => (totals[key] || 0) / 200;
  const within = (value, low, high, label) => assert(value > low && value < high, `${label} ${value}`);
  within(side('shots'), 10, 14.5, 'shots a side');
  within(side('onTarget'), 3.6, 5.6, 'on target a side');
  within(side('corners'), 3.8, 6.2, 'corners a side');
  within(side('offsides'), 1.2, 3, 'offsides a side');
  within(side('fouls'), 8, 13, 'fouls a side');
  within(side('yellow'), 1.3, 2.6, 'yellow cards a side');
  within(side('saves'), 2.2, 4.2, 'saves a side');
  within(game('goals'), 2.3, 3.4, 'goals a match');
  within(game('xg') / game('goals'), .8, 1.2, 'expected goals against goals');
  within(game('pens'), .12, .55, 'penalties a match');
  within(game('red'), .02, .25, 'red cards a match');
  // A scorer's mark beats a team-mate who did nothing.
  const lineup = team('4-3-3'), match = Football.createMatch(lineup, team('4-3-3'));
  match.events.push({ minute: 10, side: 'home', type: 'goal', player: 10, assist: 9, chain: [9, 10], kind: 'open', xg: .3 });
  match.score = [1, 0];
  const marks = Football.playerRatings(match, 'home');
  assert(marks[10] > marks[8] && marks[9] > marks[8] && marks[0] > 6);
});

test('Football market: listings, prices, search, direct sales, and no coins to be made by trading', () => {
  const rng = seeded(8);
  for (let round = 0; round < 30; round++) {
    const items = Football.marketListings(rng), cards = items.map(item => Football.byId[item.id]);
    assert.equal(items.length, Football.market.size);
    assert.equal(cards.filter(card => card.special).length, Football.market.events);
    assert.deepEqual([Football.market.size, Football.market.events], [24, 6]);
    assert.equal(new Set(cards.map(Football.person)).size, items.length, 'one card per player');
    assert(items.every(item => item.r >= .8 && item.r <= 1.05) && cards.every(Football.tradeable));
    assert(cards.every((card, i) => i === 0 || cards[i - 1].ovr >= card.ovr), 'best first');
  }
  // Challenge prizes (each event's first card) cannot be traded; everything else can.
  for (const event of Football.events) {
    const [head, ...rest] = Football.eventCards[event.id];
    assert.equal(Football.tradeable(head), false, event.id);
    assert(event.super ? !rest.some(Football.tradeable) : rest.every(Football.tradeable), event.id);
  }
  for (const card of Football.cards.concat(Football.packSpecials)) {
    const price = Football.marketPrice(card), cheapest = Football.listingPrice({ id: card.id, r: .8 }), dearest = Football.listingPrice({ id: card.id, r: 1.05 });
    const value = Football.sellValue(card), sale = Football.salePrice(card);
    assert(cheapest > sale && sale > 0, `${card.id}: buy ${cheapest}, sell ${sale}`);
    assert(sale <= value, `${card.id}: a sale pays no more than the card's value`);
    assert(Football.buyNowPrice(card) >= dearest && Football.buyNowPrice(card) > price, `${card.id}: buy now never undercuts a listing`);
    if (card.special) assert(value <= Football.eventById[card.special].tierCost * .24, `${card.id}: a duplicate event card pays what it did before packs cost more`);
  }
  const pricey = id => Football.marketPrice(Football.byId[id]);
  assert(pricey('arg-10s-messi') > pricey('ita-00s-pirlo'), 'a higher rating costs more');
  // Regular players cost two and a half times their first price (Messi was
  // 3,700, Pirlo 1,150); what they sell for is unchanged (940 and 340).
  assert.equal(pricey('arg-10s-messi'), 9300);
  assert.equal(pricey('ita-00s-pirlo'), 2900);
  assert.deepEqual(['arg-10s-messi', 'ita-00s-pirlo'].map(id => Football.salePrice(Football.byId[id])), [940, 340]);
  assert.equal(Football.market.refresh, 375, 'a new list costs 375');
  // Search: by name, club, nation, or event, accents ignored; event cards only on request.
  const pele = Football.marketSearch('pele');
  assert(pele.length >= 3 && pele.every(card => /Pelé/.test(card.name)) && pele.some(card => card.special) && pele.every(Football.tradeable));
  assert.deepEqual(Football.marketSearch('m'), []);
  assert(Football.marketSearch('', { events: true }).every(card => card.special));
  assert(Football.marketSearch('barcelona', { limit: 50 }).every(card => card.club === 'Barcelona' || /Barcelona/.test(card.club)));
  // Up to 60 results; a position group narrows them, and lists the best on its own.
  assert.equal(Football.marketSearch('', { events: true }).length, 60);
  for (const [group, positions] of Object.entries(Football.positionGroups)) {
    const found = Football.marketSearch('', { group });
    assert(found.length === 60 && found.every(card => positions.includes(card.pos)), group);
    assert(Football.marketSearch('brazil', { group }).every(card => card.nation === 'BRA' && positions.includes(card.pos)), `${group} Brazilians`);
  }
  assert.deepEqual(Object.values(Football.positionGroups).flat().sort(), [...Football.positions].sort(), 'every position is in one group');
  // Selling is direct: no bids or waiting, at 85% of value.
  assert.equal(Football.market.sale, .85);
  assert.equal(Football.marketOffer, undefined);
  assert.equal(Football.salePrice(Football.byId['arg-10s-messi']), Football.niceCoins(Football.sellValue(Football.byId['arg-10s-messi']) * .85));
  // Harder odds: fewer good cards and event cards in every pack and draft.
  assert.deepEqual(Football.packs.standard.odds, { common: 62, rare: 28, epic: 9, legend: 1 });
  assert.deepEqual(Football.packs.premium.odds, { common: 25, rare: 48, epic: 23, legend: 4 });
  assert.deepEqual(Football.packs.legend.odds, { common: 0, rare: 55, epic: 37, legend: 8 });
  assert.deepEqual(Object.values(Football.packs).map(pack => pack.eventChance), [.01, .05, .12]);
  assert.deepEqual(Football.eventPack.odds, { rare: 80, epic: 17, legend: 3 });
  // Pack prices: two and a half times the first ones.
  assert.deepEqual(Object.values(Football.packs).map(pack => pack.cost), [750, 2000, 5000]);
  assert.equal(Football.eventPack.cost, 3750);
  // On average, selling a whole Standard pack returns less than its price.
  const { cost, size, odds } = Football.packs.standard, total = Object.values(odds).reduce((sum, n) => sum + n, 0);
  const meanSale = rarity => { const list = Football.cards.filter(card => card.rarity === rarity); return list.reduce((sum, card) => sum + Football.salePrice(card), 0) / list.length; };
  const resale = size * Object.entries(odds).reduce((sum, [rarity, n]) => sum + n / total * meanSale(rarity), 0);
  assert(resale < cost * .5, `a Standard pack resells for ${Math.round(resale)} of ${cost}`);
});

test('Football squad picker: search and filters narrow a slot\'s list', () => {
  const pool = Football.cards.concat(Football.packSpecials);
  // Every word must match a name, club, nation, or event, accents ignored.
  const messi = Football.byId['arg-10s-messi'];
  assert(Football.cardMatches(messi, '') && Football.cardMatches(messi, 'MESSI') && Football.cardMatches(messi, 'messi argentina'));
  assert(!Football.cardMatches(messi, 'messi brazil'));
  assert(pool.filter(card => Football.cardMatches(card, 'pele')).every(card => /Pelé/.test(card.name)));
  // Fits keeps the slot's own and nearby positions, best in that slot first.
  const fits = Football.squadChoices(pool, 'ST');
  assert(fits.length && fits.every(card => Football.fit(card.pos, 'ST') !== 'off'));
  const here = card => card.ovr * Football.fitMultiplier(card.pos, 'ST');
  assert(fits.every((card, i) => !i || here(fits[i - 1]) >= here(card)), 'sorted by rating in the slot');
  // A position group, a rarity, an era, and event cards each narrow it.
  const keepers = Football.squadChoices(pool, 'ST', { show: 'GK' });
  assert(keepers.length && keepers.every(card => card.pos === 'GK'));
  assert.equal(Football.squadChoices(pool, 'ST', { show: 'ALL' }).length, pool.length);
  const mixed = Football.squadChoices(pool, 'CM', { show: 'ALL', rarity: 'legend', era: '90s' });
  assert(mixed.length && mixed.every(card => card.rarity === 'legend' && card.era === '90s'));
  const events = Football.squadChoices(pool, 'CB', { show: 'DEF', events: true });
  assert(events.length && events.every(card => card.special && Football.positionGroups.DEF.includes(card.pos)));
  assert(Football.squadChoices(pool, 'LW', { show: 'ALL', query: 'brazil' }).every(card => card.nation === 'BRA'));
  // Sorts: highest OVR, name, and newest (the reverse of the order won).
  const byOvr = Football.squadChoices(pool, 'GK', { show: 'ALL', sort: 'ovr' });
  assert(byOvr.every((card, i) => !i || byOvr[i - 1].ovr >= card.ovr));
  const byName = Football.squadChoices(pool.slice(0, 40), 'GK', { show: 'ALL', sort: 'name' });
  assert(byName.every((card, i) => !i || byName[i - 1].name.localeCompare(card.name) <= 0));
  const won = pool.slice(0, 5);
  assert.deepEqual(Football.squadChoices(won, 'GK', { show: 'ALL', sort: 'new' }).map(card => card.id), won.map(card => card.id).reverse());
  assert.deepEqual(won.map(card => card.id), pool.slice(0, 5).map(card => card.id), 'the list itself is left as it was');
});

test('football club levels, summary, and achievements', () => {
  // Level n + 1 needs 100 + 50(n − 1) more XP than level n.
  assert.deepEqual([1, 2, 3, 5, 10, 20].map(Football.levelStart), [0, 100, 250, 700, 2700, 10450]);
  assert.equal(Football.clubLevel(0).level, 1);
  assert.equal(Football.clubLevel(99).level, 1);
  assert.equal(Football.clubLevel(100).level, 2);
  assert.deepEqual(Football.clubLevel(260), { level: 3, xp: 260, from: 250, to: 450 });
  const top = Football.clubLevel(1e9);
  assert.equal(top.level, Football.maxLevel);
  assert.equal(top.to, null);
  assert.deepEqual(Football.levelReward(4), { coins: 200, pack: null });
  assert.deepEqual(Football.levelReward(10), { coins: 500, pack: 'premium' });
  // The summary reads a save; junk values count as zero.
  const xi = Football.starterXI(seeded(4)).lineup.map(card => card.id);
  const save = {
    owned: [...xi, 'arg-10s-messi', 'not-a-card'], record: { w: 3, d: 1, l: 2, gf: 11, ga: 'x' }, trophies: { nations: 2, era: 1 },
    events: { goats: { won: true }, magicians: { won: false } }, sets: ['SAM-10s'], packs: 7, squads: [{}, {}],
    tally: { clean: 2, hat: 1, big: 4, pens: -3, bought: 1, sold: 0, crafted: 0, evolved: 0 }
  };
  const club = Football.clubSummary(save, { complete: true, ovr: 84, chem: 30 });
  assert.equal(club.played, 6);
  assert.equal(club.ga, 0);
  assert.equal(club.trophies, 3);
  assert.equal(club.cupsWon, 2);
  assert.equal(club.eventsWon, 1);
  assert.equal(club.cards, 12);
  assert.equal(club.shootouts, 0);
  assert.equal(club.ovr, 84);
  assert.equal(Football.clubSummary(save, { complete: false, ovr: 84, chem: 30 }).ovr, 0, 'an incomplete XI counts for nothing');
  assert.equal(Football.clubXP(club), 20 * 6 + 20 * 3 + 3 * 11 + 150 * 3 + 200);
  assert.equal(Football.clubXP(Football.clubSummary({})), 0);
  // Achievements: unique ids, known groups, a positive goal and reward each.
  const ids = new Set(Football.achievements.map(item => item.id));
  assert.equal(ids.size, Football.achievements.length);
  assert(Football.achievements.length >= 30);
  for (const item of Football.achievements) {
    assert(Football.achievementGroups.includes(item.group), item.id);
    assert(item.goal >= 1 && item.reward > 0 && item.name && item.text, item.id);
    assert.equal(Football.achievementById[item.id], item);
  }
  const progress = Football.achievementProgress(club, ['first-win']);
  const get = id => progress.find(item => item.id === id);
  assert.equal(get('first-win').claimed, true);
  assert.equal(get('hat-trick').done, true);
  assert.equal(get('hat-trick').claimed, false);
  assert.equal(get('wins-10').value, 3);
  assert.equal(get('wins-10').done, false);
  assert.equal(get('special-guest').done, true);
  // Progress never shows more than the goal.
  assert.equal(Football.achievementProgress({ ...club, wins: 999 }).find(item => item.id === 'wins-10').value, 10);
  // A fresh club has nothing to claim.
  assert(Football.achievementProgress(Football.clubSummary({})).every(item => !item.done));
});

test('Football event challenges each have their own twist: a start and a goal', () => {
  const twists = Football.twists, ids = Football.events.filter(event => !event.super).map(event => event.id);
  assert.deepEqual(Object.keys(twists).sort(), ids.slice().sort());
  // No two events share a twist, and every kind of start is used.
  const pairs = new Set(ids.map(id => `${twists[id].setup}|${twists[id].goalText}`));
  assert.equal(pairs.size, ids.length);
  assert.deepEqual([...new Set(ids.map(id => twists[id].setup))].sort(), Object.keys(Football.twistSetups).sort());
  for (const id of ids) {
    const twist = twists[id];
    assert(twist.tag && twist.startText && twist.goalText && twist.line, id);
    assert(Number.isInteger(twist.edge) && twist.edge >= -20 && twist.edge <= 8, `${id} edge ${twist.edge}`);
  }
  assert.equal(twists.liverpool.startText, '0–3 down at half-time; a draw goes to penalties');
  assert.equal(twists.samba.goalText, 'Win with a goal from a Brazilian');
  assert.equal(twists.samba.tag, 'Second half');
  assert.equal(twists.catenaccio.tag, 'Clean sheet');
  assert.equal(twists.sweepers.tag, 'Knockout');
  assert.equal(twists.czech.goalText, 'Win without missing a kick');

  // Matches can start late, behind, as golden goal, or with no time left.
  const pick = (target, formation = '4-3-3') => Football.bestXI(Football.cards.filter(card => Math.abs(card.ovr - target) <= 3), formation, { target });
  const home = { name: 'Home', lineup: pick(95), formation: '4-3-3' }, away = { name: 'Away', lineup: pick(90), formation: '4-3-3' };
  const late = Football.createMatch(home, away, Football.twistSetups.late);
  assert.equal(late.minute, 60);
  assert.deepEqual(late.score, [0, 1]);
  Football.simulate(late, seeded(4));
  assert.equal(late.minute, 90);
  assert(late.events.every(event => event.minute > 60));
  const pens = Football.createMatch(home, away, Football.twistSetups.pens);
  assert.equal(pens.finished, true);
  assert.equal(Football.playMinute(pens, seeded(1)), null);
  for (let seed = 1; seed <= 30; seed++) {
    const golden = Football.simulate(Football.createMatch(home, away, Football.twistSetups.golden), seeded(seed));
    assert(golden.score[0] + golden.score[1] <= 1, 'a golden goal ends the match');
    if (golden.score[0] + golden.score[1]) assert(golden.minute < 90 || golden.events.at(-1).type === 'goal');
  }

  // A score already on the board counts towards comebacks and late winners.
  const comeback = Football.createMatch(home, away, Football.twistSetups.behind);
  comeback.events.push({ side: 'home', type: 'goal', player: 9, minute: 50 }, { side: 'home', type: 'goal', player: 10, assist: 9, minute: 84 });
  comeback.score = [2, 1];
  const summary = Football.matchSummary(comeback);
  assert.equal(summary.comeback, true);
  assert.equal(summary.late, true, 'the winner came at 1–1 after 80 minutes');
  assert.deepEqual(summary.start, [0, 1]);
  assert.equal(summary.scorers.length, 2);
  assert.equal(summary.assisters[0], home.lineup[9]);
  assert.equal(summary.topScorer, 1);

  // Goals: each challenge needs a win, and its own extra.
  const base = { win: true, gf: 2, ga: 1, start: [0, 0], kindGoals: {}, scorers: [], assisters: [], assists: 0, topScorer: 1, late: false };
  assert.equal(Football.twistMet('power', base), false, 'Powerhouses need a two-goal margin');
  assert.equal(Football.twistMet('power', { ...base, gf: 3 }), true);
  assert.equal(Football.twistMet('power', { ...base, gf: 3, win: false }), false);
  assert.equal(Football.twistMet('catenaccio', { ...base, gf: 2, ga: 0 }), true);
  assert.equal(Football.twistMet('catenaccio', { ...base, gf: 2, ga: 1 }), false);
  assert.equal(Football.twistMet('sweepers', { ...base, gf: 1, ga: 0 }), true);
  assert.equal(Football.twistMet('sweepers', { ...base, gf: 2, ga: 0 }), false, 'only 1–0 will do');
  assert.equal(Football.twistMet('readers', { ...base, gf: 2, ga: 1, start: [0, 1] }), true, 'the goal they started with does not count against a clean sheet');
  assert.equal(Football.twistMet('readers', { ...base, gf: 3, ga: 2, start: [0, 1] }), false);
  const brazilian = Football.cards.find(card => card.nation === 'BRA'), argentine = Football.cards.find(card => card.nation === 'ARG');
  assert.equal(Football.twistMet('samba', { ...base, scorers: [argentine] }), false);
  assert.equal(Football.twistMet('samba', { ...base, scorers: [argentine, brazilian] }), true);
  assert.equal(Football.twists.samba.fits(brazilian), true);
  assert.equal(Football.twistMet('aerial', { ...base, kindGoals: { header: 1 } }), true);
  assert.equal(Football.twistMet('aerial', { ...base, kindGoals: { long: 1 } }), false);
  // A goal of one kind names the play styles that help it.
  assert.deepEqual(twists.aerial.helps, ['Aerial', 'Crosser']);
  assert.deepEqual(twists.speed.helps, ['Rapid']);
  const aerialCard = Football.cards.find(card => Football.stylesOf(card).some(style => style.id === 'aerial'));
  const keeper = Football.cards.find(card => card.pos === 'GK');
  assert.equal(twists.aerial.aids(aerialCard), true);
  assert.equal(twists.aerial.aids(keeper), false);
  assert.equal(twists.samba.helps, null);
  const shootout = { kicks: [{ side: 'home', result: 'goal' }, { side: 'away', result: 'save' }, { side: 'home', result: 'goal' }] };
  assert.equal(Football.twistMet('czech', { ...base, gf: 0, ga: 0 }, shootout), true);
  assert.equal(Football.twistMet('czech', { ...base, gf: 0, ga: 0 }, { kicks: [...shootout.kicks, { side: 'home', result: 'save' }] }), false);
  assert.equal(Football.twistMet('czech', { ...base, gf: 0, ga: 0 }), false, 'no shootout, no clean sheet of kicks');
  assert.equal(Football.twistMet('gloves', { ...base, gf: 0, ga: 0 }, shootout), true, 'the keeper saved one');
  assert.equal(Football.twistMet('gloves', { ...base, gf: 0, ga: 0 }, { kicks: shootout.kicks.filter(kick => kick.side === 'home') }), false);

  // A harder twist faces a weaker XI.
  const average = id => { let sum = 0; for (let seed = 1; seed <= 12; seed++) sum += Football.eventOpponent(id, 95, seeded(seed)).ovr; return sum / 12; };
  assert(Football.twists.liverpool.edge < Football.twists.wall.edge);
  assert(average('liverpool') < average('wall'));

  // Every twist can be met: a 95-rated club, fielding players who fit (or
  // whose styles help) when the goal asks for them, meets each one in some of
  // 60 tries.
  const rng = seeded(9);
  for (const id of ids) {
    const twist = twists[id], pool = Football.cards.filter(card => Math.abs(card.ovr - 95) <= 8);
    const lineup = Football.bestXI(pool, '4-3-3', { target: 95, bias: card => (twist.fits && twist.fits(card)) || (twist.aids && twist.aids(card)) ? -150 : 0 });
    let met = 0;
    for (let i = 0; i < 60 && !met; i++) {
      const opp = Football.eventOpponent(id, Football.rate(lineup, '4-3-3').ovr, rng);
      const match = Football.simulate(Football.createMatch({ name: 'Me', lineup, formation: '4-3-3' }, opp, twist.start), rng);
      let shoot = null;
      if (twist.start.knockout && match.score[0] === match.score[1]) shoot = Football.autoShootout({ lineup, formation: '4-3-3' }, opp, rng);
      if (Football.twistMet(id, Football.matchSummary(match, { shootout: shoot ? (shoot.winner === 'home' ? 'won' : 'lost') : null }), shoot)) met++;
    }
    assert(met > 0, `${id} was never met`);
  }
});

test('Football Super events: three rounds on Hard for Cosmic cards up to 130', () => {
  const ids = Football.superEvents.map(event => event.id);
  assert.deepEqual(ids, ['immortals', 'titans', 'guardians']);
  assert.equal(Football.rarityInfo.cosmic.min, 121);
  assert(Football.rarityInfo.cosmic.value > Football.rarityInfo.galactic.value && Football.essence.cosmic.dissolve > Football.essence.galactic.dissolve);
  const prizes = { immortals: ['Cruyff', 'Maradona', 'Pelé'], titans: ['Mbappé', 'Cristiano Ronaldo', 'Messi'], guardians: ['Maldini', 'Beckenbauer', 'Yashin'] };
  for (const event of Football.superEvents) {
    assert(event.super && event.group === 'Super' && Football.eventById[event.id] === event);
    assert.equal(event.objectives.length, 3);
    // Three cards, one per round: 123, 126, then 130. The 130 is the headline.
    const cards = [0, 1, 2].map(round => Football.superPrize(event.id, round));
    assert.deepEqual(cards.map(card => card.name), prizes[event.id]);
    assert.deepEqual(cards.map(card => card.ovr), [123, 126, 130]);
    assert.equal(Football.eventCards[event.id][0], cards[2]);
    for (const card of cards) {
      const base = Football.byId[card.base];
      assert.equal(card.rarity, 'cosmic');
      assert.equal(card.special, event.id);
      assert.equal(Football.person(card), Football.person(base));
      assert(card.stats.every(value => value <= Football.maxOvr));
      assert.equal(Football.tradeable(card), false, `${card.id} never trades`);
      assert(!Football.packSpecials.includes(card), `${card.id} never comes from a pack`);
    }
    assert.deepEqual(Football.openEventPack(event.id, seeded(3)), [], 'Super events have no drafts');
    // Every round has its own twist, and the rounds differ.
    const rounds = Football.superRounds[event.id];
    assert.equal(rounds.length, 3);
    assert.equal(new Set(rounds.map(twist => twist.line)).size, 3, `${event.id} rounds differ`);
    rounds.forEach((twist, round) => {
      assert.equal(Football.twistOf(event.id, round), twist);
      assert(Number.isInteger(twist.edge) && twist.edge >= -3, `${event.id} round ${round + 1} edge ${twist.edge}`);
    });
    // The side is never weaker than the club, and never below the round's floor.
    for (const [round, myOvr] of [[0, 90], [1, 116], [2, 120], [2, 100]]) {
      const side = Football.superOpponent(event.id, round, myOvr, seeded(round * 7 + myOvr));
      assert.equal(side.lineup.length, 11);
      assert(new Set(side.lineup.map(card => card.id)).size === 11, 'no card plays twice');
      assert(side.lineup.includes(Football.superPrize(event.id, round)), `${event.id} round ${round + 1} fields its prize`);
      assert(side.ovr >= Football.superTarget(event.id, round, myOvr), `${event.id} round ${round + 1} vs ${myOvr}: side ${side.ovr}`);
      assert.equal(side.lift, side.ovr - Football.rate(side.lineup, side.formation).ovr, 'a side short of its target is lifted to it');
      assert(Football.superTarget(event.id, round, myOvr) >= Math.max(Football.superFloor[round], myOvr));
      assert.equal(Football.eventOpponent(event.id, myOvr, seeded(1), round).round, round);
    }
  }
  assert(Football.superFloor.every((floor, i) => i === 0 || floor > Football.superFloor[i - 1]), 'floors climb');
  // No pack, market listing, or regular event pack ever holds a Cosmic card.
  const rng = seeded(41);
  for (let i = 0; i < 30; i++) assert(!Football.marketListings(rng).some(item => Football.byId[item.id].rarity === 'cosmic'));
  for (const event of Football.events.filter(event => !event.super).slice(0, 20)) assert(!Football.openEventPack(event.id, rng).some(card => card.rarity === 'cosmic'));
  // A round's twist is met only by a win that meets its goal.
  const summary = extra => ({ win: true, gf: 3, ga: 0, start: [0, 0], scorers: [], topScorer: 1, late: false, ...extra });
  assert.equal(Football.twistMet('immortals', summary(), null, 1), true, 'three goals');
  assert.equal(Football.twistMet('immortals', summary({ gf: 2 }), null, 1), false);
  assert.equal(Football.twistMet('immortals', summary({ win: false }), null, 0), false);
  assert.equal(Football.twistMet('titans', summary({ topScorer: 2 }), null, 2), true, 'a brace');
  assert.equal(Football.twistMet('titans', summary(), null, 2), false);
  assert.equal(Football.twistMet('guardians', summary({ ga: 1, start: [1, 1] }), null, 0), true, 'no goals after 1–1');
  assert.equal(Football.twistMet('guardians', summary({ ga: 1 }), null, 2), false);
  // The objectives are hard ones: Hard matches, cups, and challenge wins.
  const progress = {}, base = { type: 'match', gf: 1, ga: 0, win: true, hatTrick: false, chem: 20, topNation: 2, eras: {}, difficulty: 'normal', myOvr: 100 };
  Football.applyObjectives(progress, { ...base, gf: 5 });
  assert.deepEqual(progress.immortals.p, [0, 0, 0], 'a big win on Normal does not count');
  Football.applyObjectives(progress, { ...base, gf: 5, difficulty: 'hard' });
  assert.deepEqual(progress.immortals.p, [0, 0, 1]);
  assert.deepEqual(progress.guardians.p, [1, 0, 0], 'a clean sheet on Hard');
  assert.deepEqual(progress.titans.p, [0, 0, 0], 'an XI rated 100 is too weak');
  Football.applyObjectives(progress, { ...base, difficulty: 'hard', myOvr: 112, challenge: true });
  assert.deepEqual(progress.titans.p, [1, 0, 1]);
  Football.applyObjectives(progress, { type: 'cup', placing: 'champion', difficulty: 'hard' });
  assert.equal(progress.immortals.p[1], 1, 'a cup won on Hard');
});

test('Football managers: data, packs, and tactics that change how a side passes and shoots', () => {
  const plans = Football.tacticIds.filter(id => id !== 'balanced');
  assert.equal(plans.length, 9);
  assert(Football.managers.length >= 70);
  assert.equal(new Set(Football.managers.map(manager => manager.id)).size, Football.managers.length);
  for (const manager of Football.managers) {
    assert(manager.manager && manager.id.startsWith('mgr-'), manager.name);
    assert(plans.includes(manager.tactic), `${manager.name} has a tactic`);
    assert(Football.nations[manager.nation] && Football.eras.includes(manager.era), manager.name);
    assert(manager.ovr >= 79 && manager.ovr <= 97, manager.name);
    assert.match(Football.managerKit(manager), /^[a-z] [0-9a-f]{3,6} [0-9a-f]{3,6}$/, `${manager.name}'s kit`);
    const strength = Football.managerStrength(manager), boost = Football.managerBoost(manager);
    assert(strength >= .55 && strength <= 1 && boost >= 0 && boost <= 1.4, manager.name);
  }
  for (const id of plans) assert(Football.managerPool(id).length >= 7, `${id} has managers`);
  // Every tactic names the tactics it beats and loses to.
  for (const id of plans) {
    const edges = Football.tacticEdges[id];
    for (const other of [...edges.strong, ...edges.weak]) assert(plans.includes(other) && other !== id, `${id} against ${other}`);
  }
  assert(Football.tacticEdges.press.strong.includes('tiki') && Football.tacticEdges.tiki.weak.includes('press'));
  // A pack gives one manager of its tactic, at about the listed odds.
  const rng = seeded(8), tally = {};
  for (const id of plans) for (let i = 0; i < 20; i++) { const got = Football.openManagerPack(id, rng); assert.equal(got.length, 1); assert.equal(got[0].tactic, id); }
  for (let i = 0; i < 6000; i++) { const [manager] = Football.openManagerPack(null, rng); tally[manager.rarity] = (tally[manager.rarity] || 0) + 1; }
  for (const [rarity, share] of Object.entries(Football.managerPack.odds)) assert(Math.abs(tally[rarity] / 6000 * 100 - share) < 2.5, `${rarity}: ${tally[rarity]}`);
  assert(Football.managerPack.cost > Football.managerPack.anyCost);
  assert.equal(Football.starterManager(rng).rarity, 'common');
  // A plan at strength 0 is Balanced; a manager plays theirs at their strength.
  const flat = ({ id, k, route, ...rest }) => rest;
  assert.deepEqual(flat(Football.planOf('tiki', 0)), flat(Football.planOf('balanced', 1)));
  assert(Football.planOf('tiki', .5).passes > Football.planOf('balanced').passes && Football.planOf('tiki', .5).passes < Football.planOf('tiki', 1).passes);
  const team = (formation, seed) => ({ lineup: Football.bestXI(Football.cards, formation, { target: 86, rng: seeded(seed) }), formation });
  const boss = Football.managers.find(manager => manager.tactic === 'wing');
  const match = Football.createMatch({ ...team('4-3-3', 1), manager: boss.id }, { ...team('4-4-2', 2), ...Football.opponentTactic('Rivals', 'hard') });
  assert.equal(match.home.plan.id, 'wing');
  assert.equal(match.home.plan.k, Football.managerStrength(boss));
  assert.equal(match.away.plan.id, Football.opponentTactic('Rivals').tactic, 'a computer side always plays the same way');
  assert.equal(match.away.plan.k, .9);
  // In matches: Tiki-Taka keeps the ball and passes most, Route One goes
  // long and wins headers, Wing Play crosses, Shoot on Sight shoots from
  // distance, and a High Press beats Tiki-Taka.
  function run(tactic, against = 'balanced', n = 160) {
    const sim = seeded(tactic.length * 31 + against.length), out = { points: 0, possession: 0, passes: 0, accuracy: 0, shots: 0, headers: 0, long: 0 };
    for (let i = 0; i < n; i++) {
      const forms = ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2'], a = team(forms[i % 4], 100 + i % 12), b = team(forms[(i + 1) % 4], 200 + i % 12);
      const m = Football.simulate(Football.createMatch({ ...a, tactic, intensity: tactic === 'balanced' ? 0 : 1 }, { ...b, tactic: against, intensity: against === 'balanced' ? 0 : 1 }), sim), stats = Football.matchStats(m);
      out.points += m.score[0] > m.score[1] ? 3 : m.score[0] === m.score[1] ? 1 : 0;
      out.possession += stats.possession[0] / n; out.passes += stats.passes[0] / n; out.accuracy += stats.accuracy[0] / n;
      for (const event of m.events) if (event.side === 'home' && ['goal', 'miss', 'post', 'save', 'block'].includes(event.type) && !event.setPiece) {
        out.shots++;
        if (event.kind === 'header') out.headers++;
        if (event.kind === 'long') out.long++;
      }
    }
    return { ...out, ppg: out.points / n, headerShare: out.headers / out.shots, longShare: out.long / out.shots };
  }
  const base = run('balanced'), tiki = run('tiki'), direct = run('direct'), wing = run('wing'), shoot = run('shoot');
  assert(tiki.passes > base.passes * 1.6 && tiki.accuracy > 88 && tiki.possession > base.possession + 5, `tiki ${tiki.passes} ${tiki.accuracy} ${tiki.possession}`);
  assert(direct.passes < base.passes * .7 && direct.accuracy < 72 && direct.headerShare > base.headerShare, `direct ${direct.passes} ${direct.accuracy}`);
  assert(wing.headerShare > base.headerShare * 1.5, `wing headers ${wing.headerShare} vs ${base.headerShare}`);
  assert(shoot.longShare > base.longShare * 1.6 && shoot.shots > base.shots, `long shots ${shoot.longShare} vs ${base.longShare}`);
  assert(run('press', 'tiki', 300).ppg > run('tiki', 'press', 300).ppg + .15, 'a high press beats tiki-taka');
});
