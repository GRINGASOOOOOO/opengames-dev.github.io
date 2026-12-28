/* Optional integration checks. See README for the external Playwright setup. */
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, firefox } = require('playwright');
const base = process.env.TEST_URL || 'http://127.0.0.1:8080/';
const games = ['labyrinth', 'snake', 'memory', 'whac-a-mole', 'flap', 'blocks', 'football-striker'];
const errors = [];
let assetToken;

async function visit(page, game) {
  await page.goto(base + (game ? game + '/' : '') + 'index.html');
  await page.clock.runFor(40);
}
async function press(page, selector) {
  if (selector.includes('data-difficulty') || selector === '#sound') {
    if (!await page.locator('#settings').evaluate(el => el.open)) await page.locator('#settings summary').click({force:true});
  }
  await page.locator(selector).click({force:true});
  if (selector === '#sound') await page.locator('#settings summary').click({force:true});
}
async function run(browser, label, touch = false) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, hasTouch: touch, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(`${label}: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error') errors.push(`${label}: ${message.text()}`); });
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T12:01:00Z'));

  // Responsive layout, shared controls, and canvas display density.
  for (const viewport of [{width:1280,height:900},{width:390,height:844},{width:320,height:568},{width:844,height:390}]) {
    await page.setViewportSize(viewport);
    for (const game of ['', ...games]) {
      await visit(page, game);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${label} ${game} overflows at ${viewport.width}`);
      // One release token on every local asset keeps cached shared and game files in step.
      const tokens = await page.evaluate(() => [...document.querySelectorAll('script[src], link[rel="stylesheet"]')].map(el => (el.getAttribute('src') || el.getAttribute('href')).split('?v=')[1]));
      assert(tokens.length && tokens.every(token => token && token === tokens[0]), `${label} ${game}: unversioned or mixed asset URLs ${tokens}`);
      assetToken ||= tokens[0];
      assert.equal(tokens[0], assetToken, `${label} ${game}: asset version differs from other pages`);
      if (!game) { assert.equal(await page.locator('.game-card').count(), 7); continue; }
      const box = await page.locator('#board').boundingBox();
      // Blocks' tall well is limited by height in short landscape views.
      assert(Math.max(box.width, box.height) >= 180 && box.width <= 1000, `${label} ${game}: invalid board ${box.width}`);
      if (game === 'blocks') assert(Math.abs(box.width * 2 - box.height) < 3, `${label} blocks: well is not 1:2`);
      else if (game === 'football-striker') assert(Math.abs(box.width / box.height - 16 / 9) < .02, `${label} football-striker: screen is not 16:9`);
      else if (game !== 'memory') assert(Math.abs(box.width - box.height) < 2, `${label} ${game}: nonsquare board`);
      assert(box.y + box.height <= viewport.height + 1, `${label} ${game}: board below viewport at ${viewport.width}×${viewport.height}`);
      await press(page, '[data-difficulty="easy"]');
      assert.equal(await page.locator('[data-difficulty="easy"]').getAttribute('aria-pressed'), 'true');
      await press(page, '#sound');
      assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'true');
      await press(page, '#sound');
      if (game === 'football-striker') {
        // A true 640×360 pixel buffer, scaled by CSS.
        assert(await page.locator('#board').evaluate(canvas => canvas.width === 640 && canvas.height === 360), `${label} football-striker: buffer is not 640×360`);
      } else if (game === 'labyrinth' || game === 'snake' || game === 'flap' || game === 'blocks') {
        assert(await page.locator('#board').evaluate(canvas => Math.abs(canvas.width - canvas.getBoundingClientRect().width * devicePixelRatio) < 2 && Math.abs(canvas.height - canvas.getBoundingClientRect().height * devicePixelRatio) < 2));
      }
    }
  }
  console.log(`${label}: responsive layouts and shared controls passed`);
  await page.setViewportSize({width:1000,height:900});

  // Solve a generated maze through the same keyboard handler a player uses.
  await visit(page, 'labyrinth');
  await page.evaluate(() => {
    const generate = MazeLogic.generate;
    MazeLogic.generate = (...args) => { window.testMaze = generate(...args); return window.testMaze; };
  });
  await press(page, '#restart');
  const solution = await page.evaluate(() => {
    const maze = window.testMaze, queue = [[0, []]], visited = new Set([0]);
    const names = ['up', 'right', 'down', 'left'], offsets = [-maze.size, 1, maze.size, -1];
    while (queue.length) {
      const [index, route] = queue.shift();
      if (index === maze.size * maze.size - 1) return route;
      maze.cells[index].forEach((wall, d) => {
        const next = index + offsets[d];
        if (!wall && !visited.has(next)) { visited.add(next); queue.push([next, [...route, names[d]]]); }
      });
    }
  });
  await page.locator('#board').focus();
  await page.keyboard.press('ArrowUp');
  assert.equal(await page.locator('#moves').textContent(), '0');
  const keyFor = direction => 'Arrow' + direction[0].toUpperCase() + direction.slice(1);
  await page.keyboard.press(keyFor(solution[0]));
  await page.clock.runFor(1100);
  await press(page, '#pause');
  const time = await page.locator('#time').textContent();
  await page.clock.runFor(3000);
  assert.equal(await page.locator('#time').textContent(), time);
  await press(page, '#overlay-action');
  await page.locator('#board').focus();
  for (const direction of solution.slice(1)) await page.keyboard.press(keyFor(direction));
  assert.equal(await page.locator('#overlay-title').textContent(), 'Maze complete');
  assert.equal(Number(await page.locator('#moves').textContent()), solution.length);
  await press(page, '#overlay-action');
  assert.equal(await page.locator('#moves').textContent(), '0');
  console.log(`${label}: Labyrinth solved, paused, and restarted`);

  await visit(page, 'snake');
  await press(page, '[data-difficulty="normal"]');
  await page.evaluate(() => {
    const create = SnakeLogic.create;
    SnakeLogic.create = (...args) => {
      const state = create(...args);
      state.food = {x: state.body[0].x + 1, y: state.body[0].y};
      return state;
    };
  });
  await press(page, '#restart');
  assert.equal(await page.locator('#overlay').isVisible(), false);
  await page.clock.runFor(155);
  assert.equal(await page.locator('#score').textContent(), '1');
  await page.keyboard.press('Escape');
  await page.clock.runFor(5000);
  assert.equal(await page.locator('#overlay-title').textContent(), 'Paused');
  await press(page, '#overlay-action');
  await page.clock.runFor(2200);
  assert.equal(await page.locator('#overlay-title').textContent(), 'Game over');
  const snakeScore = await page.locator('#score').textContent();
  assert(Number(snakeScore) >= 1);
  assert.equal(await page.locator('#best').textContent(), snakeScore);
  await press(page, '#overlay-action');
  assert.equal(await page.locator('#overlay').isVisible(), false);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal(await page.locator('#pause').textContent(), 'Resume');
  await page.reload();
  assert.equal(await page.locator('#best').textContent(), snakeScore);
  console.log(`${label}: Snake scoring, loss, replay, focus pause, and persistence passed`);

  await visit(page, 'memory');
  await press(page, '[data-difficulty="normal"]');
  const shapes = await page.locator('.card-front svg').evaluateAll(nodes => nodes.map(node => node.innerHTML));
  const different = shapes.findIndex(shape => shape !== shapes[0]);
  const third = shapes.findIndex((_, index) => index !== 0 && index !== different);
  await press(page, '.memory-card:nth-child(1)');
  await press(page, `.memory-card:nth-child(${different + 1})`);
  await press(page, `.memory-card:nth-child(${third + 1})`);
  assert.equal(await page.locator('.revealed').count(), 2);
  assert.equal(await page.locator('#moves').textContent(), '1');
  await press(page, '#pause');
  await page.clock.runFor(2000);
  assert.equal(await page.locator('.revealed').count(), 2);
  await press(page, '#overlay-action');
  await page.clock.runFor(900);
  assert.equal(await page.locator('.revealed').count(), 0);
  await press(page, '#restart');
  await page.locator('.memory-card').first().focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.memory-card:nth-child(2)').evaluate(el => el === document.activeElement), true);
  await page.keyboard.press('Space');
  assert.equal(await page.locator('.revealed').count(), 1);
  await press(page, '[data-difficulty="easy"]');
  assert.equal(await page.locator('.memory-card').count(), 4);
  await page.clock.runFor(1200);
  assert.equal(await page.locator('.revealed').count(), 0);
  const pairs = await page.locator('.card-front svg').evaluateAll(nodes => {
    const groups = {};
    nodes.forEach((node,index) => (groups[node.innerHTML] ||= []).push(index));
    return Object.values(groups);
  });
  for (const pair of pairs) for (const index of pair) await press(page, `.memory-card:nth-child(${index + 1})`);
  assert.equal(await page.locator('#overlay-title').textContent(), 'All pairs found');
  assert.equal(await page.locator('#pairs').textContent(), '2 / 2');
  await press(page, '#overlay-action');
  assert.equal(await page.locator('.matched').count(), 0);
  console.log(`${label}: Memory rapid input, mismatch pause, keyboard, completion, and reset passed`);

  await visit(page, 'whac-a-mole');
  await press(page, '#overlay-action');
  const hole = await page.locator('.hole.up').evaluate(el => [...el.parentElement.children].indexOf(el));
  if (touch) await page.locator('.hole.up').tap();
  else await press(page, '.hole.up');
  await press(page, `.hole:nth-child(${hole + 1})`);
  assert.equal(await page.locator('#score').textContent(), '1');
  await page.clock.runFor(350);
  const next = await page.locator('.hole.up').evaluate(el => [...el.parentElement.children].indexOf(el));
  assert.notEqual(next, hole);
  await page.keyboard.press(String(next + 1));
  assert.equal(await page.locator('#score').textContent(), '2');
  await page.clock.runFor(400);
  await press(page, '#pause');
  const left = await page.locator('#time').textContent();
  await page.clock.runFor(5000);
  assert.equal(await page.locator('#time').textContent(), left);
  await press(page, '#overlay-action');
  await page.clock.runFor(30000);
  assert.equal(await page.locator('#time').textContent(), '0:00');
  assert.equal(await page.locator('#overlay-title').textContent(), 'Round complete');
  await press(page, '#overlay-action');
  assert.equal(await page.locator('#score').textContent(), '0');
  assert.equal(await page.locator('#overlay').isVisible(), false);
  await press(page, '#restart');
  assert.equal(await page.locator('#overlay').isVisible(), false);
  console.log(`${label}: Mole touch/click, double-hit protection, keyboard, timer, and replay passed`);

  // Flap: the bird hovers until the first flap, then posts pass while it keeps flying.
  await visit(page, 'flap');
  await press(page, '[data-difficulty="normal"]');
  await page.evaluate(() => {
    const create = FlapLogic.create;
    // Wide gaps centred at the start height let a steady flap rhythm keep scoring.
    FlapLogic.create = level => { window.testFlap = create(level, () => .5); window.testFlap.gap = .7; return window.testFlap; };
  });
  await press(page, '#restart');
  assert.equal(await page.locator('#overlay').isVisible(), false);
  await page.clock.runFor(3000);
  assert.equal(await page.evaluate(() => window.testFlap.started), false);
  assert.equal(await page.evaluate(() => window.testFlap.posts.length), 0);
  await page.locator('#board').focus();
  if (touch) await page.locator('#board').tap();
  else await page.locator('#board').click();
  assert.equal(await page.evaluate(() => window.testFlap.started), true);
  for (let i = 0; i < 16; i++) { await page.clock.runFor(600); await page.keyboard.press(i % 2 ? 'Space' : 'ArrowUp'); }
  const flapScore = Number(await page.locator('#score').textContent());
  assert(flapScore >= 2, `Flap scored ${flapScore}`);
  await page.keyboard.press('Escape');
  const flown = await page.evaluate(() => JSON.stringify(window.testFlap.bird));
  await page.clock.runFor(5000);
  assert.equal(await page.locator('#overlay-title').textContent(), 'Paused');
  assert.equal(await page.evaluate(() => JSON.stringify(window.testFlap.bird)), flown);
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#overlay').isVisible(), false);
  await page.clock.runFor(4000);
  assert.equal(await page.locator('#overlay-title').textContent(), 'Game over');
  const flapFinal = await page.locator('#score').textContent();
  assert(Number(flapFinal) >= flapScore);
  assert.equal(await page.locator('#best').textContent(), flapFinal);
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#overlay').isVisible(), false);
  assert.equal(await page.locator('#score').textContent(), '0');
  await page.keyboard.press('r');
  assert.equal(await page.locator('#overlay').isVisible(), false);
  await page.reload();
  assert.equal(await page.locator('#best').textContent(), flapFinal);
  console.log(`${label}: Flap hover start, pointer/keyboard flaps, scoring, pause, crash, replay, and persistence passed`);

  // Blocks: keyboard moves/rotations, a line clear, paused gravity, top-out, and replay.
  await visit(page, 'blocks');
  await press(page, '[data-difficulty="easy"]');
  await page.evaluate(() => {
    const create = BlocksLogic.create;
    BlocksLogic.create = (...args) => {
      const state = window.testBlocks = create(...args);
      // Leave a one-wide hole in the bottom row and start with an upright I piece.
      for (let x = 0; x < 9; x++) state.grid[19][x] = 'O';
      state.piece = { name: 'I', r: 1, x: 3, y: 0 };
      return state;
    };
  });
  await press(page, '#restart');
  await page.locator('#board').focus();
  const cells = () => page.evaluate(() => JSON.stringify(BlocksLogic.cellsOf(window.testBlocks.piece)));
  const upright = await cells();
  await page.keyboard.press('ArrowUp');
  assert.notEqual(await cells(), upright, 'Up rotates');
  await page.keyboard.down('ArrowUp'); await page.keyboard.down('ArrowUp'); await page.keyboard.up('ArrowUp');
  assert.equal(await page.evaluate(() => window.testBlocks.piece.r), 3, 'held Up rotates once');
  await page.keyboard.press('z');
  await page.keyboard.press('z');
  assert.equal(await page.evaluate(() => window.testBlocks.piece.r), 1);
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(() => Math.max(...BlocksLogic.cellsOf(window.testBlocks.piece).map(c => c[0]))), 9);
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.evaluate(() => window.testBlocks.piece.y), 1);
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#lines').textContent(), '1');
  assert(Number(await page.locator('#score').textContent()) >= 100);
  assert.equal(await page.evaluate(() => window.testBlocks.grid[19].filter(Boolean).length), 1);
  const fallingY = await page.evaluate(() => window.testBlocks.piece.y);
  await page.locator('#pause').click({force:true});
  await page.clock.runFor(5000);
  assert.equal(await page.evaluate(() => window.testBlocks.piece.y), fallingY);
  await press(page, '#overlay-action');
  await page.clock.runFor(1100);
  assert.equal(await page.evaluate(() => window.testBlocks.piece.y), fallingY + 1, 'Easy gravity drops a row each second');
  await page.locator('#board').focus();
  for (let i = 0; i < 40 && !(await page.locator('#overlay').isVisible()); i++) await page.keyboard.press('Space');
  assert.equal(await page.locator('#overlay-title').textContent(), 'Game over');
  const blocksScore = await page.locator('#score').textContent();
  assert.match(await page.locator('#overlay-message').textContent(), new RegExp(`Best ${blocksScore}$`));
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#overlay').isVisible(), false);
  assert.equal(await page.locator('#lines').textContent(), '0');
  await page.locator('[data-direction="left"]').click({force:true});
  await press(page, '#drop');
  assert.equal(await page.evaluate(() => window.testBlocks.grid.flat().filter(Boolean).length), 13);
  assert.match(await page.locator('#next').getAttribute('aria-label'), /^Next piece: [IOTSZJL]$/);
  console.log(`${label}: Blocks rotation, held-key guard, movement, line clear, pause, top-out, and replay passed`);

  // Football Striker: create a player, walk the city, train with a mentor, pause/restart a drill,
  // play the midweek match, sleep to Saturday, play that match, and reload the save.
  await visit(page, 'football-striker');
  await page.evaluate(() => localStorage.removeItem('opengames:football-striker:career'));
  await visit(page, 'football-striker');
  await page.evaluate(() => {
    const create = StrikerDrills.create; StrikerDrills.create = (...args) => (window.testDrill = create(...args));
    const generate = StrikerWorld.generate; StrikerWorld.generate = (...args) => (window.testWorld = generate(...args));
    const match = StrikerMatch.create; StrikerMatch.create = (...args) => (window.testMatch = match(...args));
  });
  const fsBox = await page.locator('#board').boundingBox();
  const fsTap = async (x, y) => { await page.mouse.click(fsBox.x + x / 640 * fsBox.width, fsBox.y + y / 360 * fsBox.height); await page.clock.runFor(60); };
  const fsKey = async key => { await page.clock.runFor(400); await page.keyboard.press(key); await page.clock.runFor(60); };
  const fsSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('opengames:football-striker:career')));
  const announced = () => page.locator('#announcement').textContent();
  // Taxi from the phone's city map to a place by kind (mentors are listed first).
  const fsTaxi = async kind => {
    await fsKey('m'); await fsTap(294, 305); // Map, in the phone's dock
    const index = await page.evaluate(want => {
      const w = window.testWorld, mentors = StrikerLogic.MENTORS.filter(m => m.at === w.city.id).length;
      return want === 'mentor' ? 0 : w.places.findIndex(p => p.kind === want) + mentors;
    }, kind);
    assert(index >= 0 && index < 13, `${kind} is on the first page of the taxi list`);
    await fsTap(540, 66 + index * 20 + 9);
  };
  await fsTap(320, 239);
  assert.equal(await page.locator('#player-name').isVisible(), true);
  await page.locator('#player-name').fill('Test Striker');
  await fsTap(271, 264); // Senegal
  await fsTap(569, 331);
  await fsTap(119, 89); // Striker
  await fsTap(569, 331); await fsTap(569, 331); await fsTap(569, 331);
  assert.equal(await page.locator('#player-name').isVisible(), false);
  let fs = await fsSave();
  assert.equal(fs.name, 'Test Striker'); assert.equal(fs.country, 'SEN'); assert.equal(fs.position, 'ST');
  assert.equal(fs.world.city, 'dakar', 'a Senegalese player grows up in Dakar');
  assert.equal(fs.league.teams[0].name, 'ASC Jaraaf U18', 'the academy is a real club');
  assert.equal(fs.v, 3);
  assert(fs.life.threads.mum.length && fs.life.threads.manager.length, 'the phone receives welcome messages');
  assert.deepEqual(await page.locator('#board').evaluate(canvas => [canvas.width, canvas.height, Math.round(canvas.getBoundingClientRect().width)]), [640, 360, 640], 'shown at exactly 640×360 outside focus mode');
  const startOvr = Number(await page.locator('#ovr').textContent());
  assert(startOvr >= 45 && startOvr <= 60, `start overall ${startOvr}`);
  assert.equal(await page.locator('#week').textContent(), '1/10');
  await fsTap(513, 322); // close the welcome dialog
  // Walking with held keys moves the player through the city.
  const startX = fs.world.x;
  await page.keyboard.down('ArrowLeft'); await page.clock.runFor(700); await page.keyboard.up('ArrowLeft');
  await page.clock.runFor(9000);
  fs = await fsSave();
  assert(fs.world.x < startX - 20, `walking left moves the player (${startX} → ${fs.world.x})`);
  // A touch drag on the left half works as a joystick.
  const touchMove = async (dx) => {
    const at = { x: fsBox.x + fsBox.width * .15, y: fsBox.y + fsBox.height * .75 };
    await page.locator('#board').dispatchEvent('pointerdown', { pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: at.x, clientY: at.y });
    await page.locator('#board').dispatchEvent('pointermove', { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: at.x + dx, clientY: at.y });
    await page.clock.runFor(600);
    await page.locator('#board').dispatchEvent('pointerup', { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: at.x + dx, clientY: at.y });
  };
  await touchMove(60);
  await page.clock.runFor(9000);
  assert((await fsSave()).world.x > fs.world.x + 15, 'touch joystick moves the player');
  // Sadio Mané teaches sprinting on Dakar's beach.
  await fsTaxi('mentor');
  await fsKey('Space');
  await fsTap(444, 74);
  assert.equal(await page.evaluate(() => window.testDrill.title), 'Sprint duel');
  await fsKey('Space');
  assert.equal(await page.evaluate(() => window.testDrill.phase), 'play');
  fs = await fsSave();
  assert.equal(fs.world.energy, 70, 'a lesson costs energy');
  assert.equal(fs.world.hour, 10.25, 'taxi and lesson cost time');
  await page.clock.runFor(2600);
  for (let i = 0; i < 10; i++) { await page.keyboard.press(i % 2 ? 'ArrowRight' : 'ArrowLeft'); await page.clock.runFor(125); }
  const ran = await page.evaluate(() => window.testDrill.x);
  assert(ran > 0, 'sprinting moves the runner');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#overlay-title').textContent(), 'Paused');
  await page.clock.runFor(3000);
  assert.equal(await page.evaluate(() => window.testDrill.x), ran, 'paused drills stay still');
  await press(page, '#overlay-action');
  await page.keyboard.press('r');
  assert.equal(await page.evaluate(() => window.testDrill.phase), 'intro', 'R restarts the drill');
  await fsKey('Space');
  assert.equal((await fsSave()).world.energy, 70, 'restarting does not cost more energy');
  await page.clock.runFor(2600);
  for (let i = 0; i < 140 && await page.evaluate(() => window.testDrill.phase === 'play'); i++) { await page.keyboard.press(i % 2 ? 'ArrowRight' : 'ArrowLeft'); await page.clock.runFor(110); }
  await page.clock.runFor(2000);
  fs = await fsSave();
  assert.equal(fs.medals.mane.length, 5);
  assert(fs.xp > 0 || fs.level > 1, 'lessons give XP');
  await fsKey('Space'); // Done
  await fsTap(45, 20); // back to the city
  // Shops sell real things: buy an espresso at the café.
  await fsTaxi('cafe');
  await fsKey('Space');
  assert.match(await announced(), /^Shop/);
  const cash = (await fsSave()).money;
  await fsTap(524, 324); // Buy and eat the selected espresso
  assert.equal((await fsSave()).money, cash - 2, 'the espresso costs €2');
  await fsTap(45, 20);
  // The phone opens the skill trees.
  await fsKey('m'); await fsTap(350, 305);
  assert.match(await announced(), /Skill trees/);
  await fsTap(45, 20); await fsTap(504, 327);
  // Sleep at home until Tuesday and play the midweek match, simulated to full time.
  await fsTaxi('home');
  await fsKey('Space');
  assert.match(await announced(), /^Home/, 'the home door opens your home');
  await fsKey('Space');
  fs = await fsSave();
  assert.equal(fs.world.day, 2, 'one night later it is Tuesday');
  await fsTaxi('stadium');
  await fsKey('Space'); await fsKey('Space'); // stadium → Play the match
  await fsKey('Space'); // Kick off
  await fsTap(595, 15); // Sim to full time
  assert.match(await announced(), /^Full time/);
  await fsKey('Space');
  assert.equal(await page.locator('#week').textContent(), '1/10', 'the week goes on after the midweek match');
  fs = await fsSave();
  assert.equal(fs.seasonStats.apps, 1);
  assert.equal(fs.league.next, 1);
  // Then sleep at home until Saturday.
  await fsTaxi('home');
  for (let day = 2; day < 6; day++) {
    await fsKey('Space');
    assert.match(await announced(), /^Home/, 'the home door opens your home');
    await fsKey('Space');
  }
  fs = await fsSave();
  assert.equal(fs.world.day, 6, 'four more nights and it is Saturday');
  assert.equal(fs.world.energy, 100);
  assert.match(await page.evaluate(() => document.querySelector('#announcement').textContent), /Sat|morning/);
  // Match day: report to the stadium and play the match yourself.
  await fsTaxi('stadium');
  await fsKey('Space'); await fsKey('Space'); // stadium → Play the match
  await fsKey('Space'); // Kick off
  const live = () => page.evaluate(() => { const m = window.testMatch; return { phase: m.phase, x: m.me.x, has: m.ball.owner === m.me, shots: m.shots[0], role: m.plan.role }; });
  let state = await live();
  assert.equal(state.phase, 'live', 'kick-off starts a playable match');
  if (state.role === 'Starter') assert(state.has, 'a starting striker takes the kick-off');
  const pitchX = state.x;
  await page.keyboard.down('ArrowRight'); await page.clock.runFor(700); await page.keyboard.up('ArrowRight');
  state = await live();
  assert(state.x > pitchX + 40, `arrow keys move your player on the pitch (${pitchX} → ${state.x})`);
  if (state.has) {
    // Defenders stand off for this check: a tackle or foul (D41) while you charge would stop the shot.
    await page.evaluate(() => { const m = window.testMatch; for (const o of m.players) if (o.team === 1 && !o.gk) { o.x = Math.max(40, m.me.x - 320); o.vx = o.vy = 0; } });
    await page.keyboard.down('k'); await page.clock.runFor(500); await page.keyboard.up('k'); await page.clock.runFor(100);
    assert.equal((await live()).shots, state.shots + 1, 'holding and releasing K shoots');
  }
  // PASS goes to the ringed teammate the preview shows.
  await page.evaluate(() => { const m = window.testMatch; m.ball.owner = m.me; m.ball.lastTeam = 0; m.aim = { x: 1, y: 0 }; });
  await page.clock.runFor(50);
  const preview = await page.evaluate(() => { const m = window.testMatch; return { target: m.passPlan ? m.players.indexOf(m.passPlan.t) : -1, passes: m.out.passes }; });
  assert(preview.target >= 0, 'with the ball, a teammate is ringed as the pass target');
  await page.keyboard.press('Space');
  const played = await page.evaluate(() => { const m = window.testMatch; return { passes: m.out.passes, to: m.players.indexOf(m.ball.intended) }; });
  assert.equal(played.passes, preview.passes + 1, 'Space plays the pass');
  assert.equal(played.to, preview.target, 'the pass goes to the ringed teammate');
  await page.clock.runFor(50);
  await fsTap(595, 15); // Sim to full time
  assert.match(await announced(), /^Full time/);
  await fsKey('Space');
  assert.equal(await page.locator('#week').textContent(), '2/10');
  fs = await fsSave();
  assert.equal(fs.seasonStats.apps, 2);
  assert.equal(fs.league.next, 2);
  assert.equal(fs.world.played, true);
  assert(fs.seasonStats.ratingSum > 0, 'the match gave you a rating');
  await page.reload();
  await page.clock.runFor(100);
  assert.notEqual(await page.locator('#ovr').textContent(), '–', 'the saved career loads');
  // Save code: the title's Save code screen shows a code for this career.
  await fsTap(578, 23);
  assert.equal(await page.locator('.save-panel').isVisible(), true, 'Save code shows the code box');
  await page.waitForFunction(() => document.querySelector('.save-code').value.includes('FS'));
  const saveCode = await page.locator('.save-code').inputValue();
  assert.match(saveCode, /^Football Striker save · Test Striker/);
  await fsTap(43, 20); // Back
  assert.equal(await page.locator('.save-panel').isVisible(), false);
  await fsTap(320, 227);
  assert.equal(await page.locator('#week').textContent(), '2/10');
  // A new version or device: no save, paste the code, load it.
  await visit(page, '');
  await page.evaluate(() => localStorage.removeItem('opengames:football-striker:career'));
  await visit(page, 'football-striker');
  assert.equal(await page.locator('#ovr').textContent(), '–');
  await fsTap(578, 23);
  await page.locator('.save-code').fill(saveCode);
  await page.locator('[data-act=load]').click();
  await page.waitForFunction(() => document.querySelector('#week').textContent === '2/10');
  fs = await fsSave();
  assert.equal(fs.name, 'Test Striker', 'a pasted save code brings the career back');
  assert.equal(fs.seasonStats.apps, 2);
  console.log(`${label}: Football Striker creation, 640×360 buffer, walking, touch joystick, taxi, lesson, pause/restart, café, phone, sleep, midweek and weekend matches with passing, saved career, and save code passed`);

  // No web server is required. All pages also load through file://.
  for (const game of games) {
    await page.goto(pathToFileURL(path.resolve(__dirname, '..', game, 'index.html')).href);
    assert.equal(await page.locator('#board').count(), 1);
    await press(page, '[data-difficulty="easy"]');
    if (game === 'memory') {
      await press(page, '.memory-card:first-child');
      assert.equal(await page.locator('.revealed').count(), 1);
    } else if (game !== 'labyrinth') {
      if (await page.locator('#overlay').isVisible()) await press(page, '#overlay-action');
      assert.equal(await page.locator('#overlay').isVisible(), false);
    }
  }
  console.log(`${label}: direct file playback passed`);
  // Large Memory deck keeps every card comfortably tappable on a small phone.
  await page.setViewportSize({width:320,height:568});
  await visit(page, 'memory');
  await press(page, '[data-difficulty="hard"]');
  assert.equal(await page.locator('.memory-card').count(), 20);
  const cardBox = await page.locator('.memory-card').first().boundingBox();
  assert(cardBox.width >= 44 && cardBox.height >= 44, `Small-phone card too small: ${JSON.stringify(cardBox)}`);
  console.log(`${label}: hard Memory touch targets passed`);
  await context.close();
}

(async () => {
  const chrome = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {}) });
  try { await run(chrome, 'Chromium', true); } finally { await chrome.close(); }
  if (!process.env.SKIP_FIREFOX) {
    const fox = await firefox.launch({ headless:true });
    try { await run(fox, 'Firefox'); } finally { await fox.close(); }
  }
  assert.deepEqual(errors, [], 'Browser console errors');
  console.log('All browser checks passed; no console errors.');
})().catch(error => { console.error(error); process.exitCode = 1; });
