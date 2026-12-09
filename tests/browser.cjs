/* Optional integration checks. See README for the external Playwright setup. */
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, firefox } = require('playwright');
const base = process.env.TEST_URL || 'http://127.0.0.1:8080/';
const games = ['labyrinth', 'snake', 'memory', 'whac-a-mole', 'flap', 'blocks', 'football-cards'];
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
      // Football Cards uses a portrait board on portrait screens and a wide one otherwise.
      else if (game === 'football-cards') assert(Math.abs(box.width / box.height - (viewport.width > viewport.height ? 1.32 : .72)) < .02, `${label} football-cards: board ratio ${box.width / box.height}`);
      else if (game !== 'memory') assert(Math.abs(box.width - box.height) < 2, `${label} ${game}: nonsquare board`);
      assert(box.y + box.height <= viewport.height + 1, `${label} ${game}: board below viewport at ${viewport.width}×${viewport.height}`);
      await press(page, '[data-difficulty="easy"]');
      assert.equal(await page.locator('[data-difficulty="easy"]').getAttribute('aria-pressed'), 'true');
      await press(page, '#sound');
      assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'true');
      await press(page, '#sound');
      if (game === 'labyrinth' || game === 'snake' || game === 'flap' || game === 'blocks') {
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

  // Football Cards: packs by era and nation, squad building, album, and a full match.
  await visit(page, 'football-cards');
  // The main screen loads, then lists the accounts; this enters the one in play.
  const enter = async () => {
    await page.clock.runFor(1600);
    assert.equal(await page.locator('#fc-home').isVisible(), true, 'the main screen comes first');
    await press(page, '.fc-account.is-active [data-action="account-play"]');
    assert.equal(await page.locator('#fc-home').isVisible(), false);
  };
  await page.evaluate(() => { for (const key of Object.keys(localStorage)) if (key.startsWith('opengames:football-cards:')) localStorage.removeItem(key); });
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  const club = () => page.evaluate(() => JSON.parse(localStorage.getItem('opengames:football-cards:save')));
  assert.equal(await page.locator('#coins').textContent(), '1,000');
  assert.equal((await club()).xi.filter(Boolean).length, 11, 'a new club starts with a full XI');
  assert.equal(await page.locator('#pause').isDisabled(), true);
  assert.equal(await page.locator('#restart').isDisabled(), true);
  // The club page comes first: badge, level, record, and achievements.
  assert.equal(await page.locator('#fc-tab-club').getAttribute('aria-selected'), 'true');
  assert.equal(await page.locator('.fc-club-name').textContent(), 'My Club');
  assert.match(await page.locator('.fc-club-level b').textContent(), /^Level 1$/);
  assert.equal(await page.locator('.fc-ach-claim').count(), 0, 'a new club has nothing to claim');
  assert.equal(await page.locator('.fc-ach').count(), await page.evaluate(() => FootballLogic.achievements.length));
  await press(page, '[data-action="tab"][data-value="packs"]');
  await press(page, '[data-action="nation"][data-value="BRA"]');
  await press(page, '[data-action="era"][data-value="70s"]');
  assert.match(await page.locator('.fc-pack-name').textContent(), /Brazil ’70s/);
  // Each pack type shows its chance per card; Standard is chosen again below.
  assert.equal(await page.locator('.fc-odds').getAttribute('aria-label'), 'Chance per card: Common 62%, Rare 28%, Epic 9%, Legend 1%');
  await press(page, '[data-action="tier"][data-value="legend"]');
  assert.equal(await page.locator('.fc-odds').getAttribute('aria-label'), 'Chance per card: Rare 55%, Epic 37%, Legend 8%');
  assert.equal(await page.locator('.fc-pack').evaluate(el => el.classList.contains('tier-legend')), true);
  await press(page, '[data-action="tier"][data-value="standard"]');
  assert.equal(await page.locator('[data-action="tier"][data-value="standard"]').getAttribute('aria-pressed'), 'true');
  await press(page, '[data-action="open"]');
  assert.equal(await page.locator('.fc-flip').count(), 5);
  const opened = (await club()).owned.filter(id => id.startsWith('bra-70s-'));
  assert(opened.length >= 1 && opened.length <= 6, 'five pack cards, plus any starter from the same set');
  assert.equal((await club()).coins, Number((await page.locator('#coins').textContent()).replace(',', '')));
  await page.locator('[data-key="flip-0"]').focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('.fc-flip.is-open').count(), 1);
  await press(page, '[data-action="reveal-all"]');
  assert.equal(await page.locator('.fc-flip.is-open').count(), 5);
  await press(page, '[data-key="flip-4"]');
  assert.equal(await page.locator('#fc-sheet').isVisible(), true);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#fc-sheet').isVisible(), false);
  await press(page, '[data-action="opening-done"]');
  await press(page, '[data-action="tab"][data-value="squad"]');
  await press(page, '[data-action="auto"]');
  assert.equal(await page.locator('.fc-slot.fc-player').count(), 11);
  await press(page, '[data-action="slot"][data-value="0"]');
  assert.equal(await page.locator('#fc-sheet-title').textContent(), 'Choose GK');
  // The pitch's players stack by depth, but never above a sheet.
  assert.equal(await page.locator('.fc-pitch-panel').evaluate(el => getComputedStyle(el).isolation), 'isolate');
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.fc-slot')].filter(slot => {
    const box = slot.getBoundingClientRect(), hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return hit && !hit.closest('#fc-sheet');
  }).length), 0, 'no squad player shows through the picker');
  // Search and filters narrow the picker; typing keeps focus; Clear resets.
  const pickRows = () => page.locator('#fc-pick-results .fc-row').count();
  const pickOpen = async () => { if (await page.locator('.fc-pick-more').isVisible() && await page.locator('.fc-pick-more').getAttribute('aria-expanded') === 'false') await press(page, '.fc-pick-more'); };
  const fitting = await pickRows();
  assert(fitting > 0);
  await page.locator('#fc-pick-search').fill('zzqq');
  assert.equal(await pickRows(), 0);
  assert.match(await page.locator('#fc-pick-count').textContent(), /No players match/);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'fc-pick-search', 'typing keeps the search focused');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#fc-pick-search').inputValue(), '');
  assert.equal(await pickRows(), fitting, 'Escape clears the search and keeps the sheet');
  await pickOpen();
  await press(page, '[data-action="pick-show"][data-value="ALL"]');
  const everyone = await pickRows();
  assert(everyone >= fitting);
  const name = await page.locator('#fc-pick-results .fc-row-main b').last().textContent();
  await page.locator('#fc-pick-search').fill(name.toUpperCase());
  const named = await page.locator('#fc-pick-results .fc-row-main b').allTextContents();
  assert(named.length >= 1 && named.every(text => text.toLowerCase().includes(name.toLowerCase())), 'search finds players by name');
  await page.locator('#fc-pick-search').fill('');
  const rarity = (await page.locator('#fc-pick-results .fc-row-ovr').first().getAttribute('class')).match(/rarity-(\w+)/)[1];
  await pickOpen();
  await page.selectOption('[data-pick="rarity"]', rarity);
  const kinds = await page.locator('#fc-pick-results .fc-row-ovr').evaluateAll(els => els.map(el => el.className));
  assert(kinds.length && kinds.every(text => text.includes('rarity-' + rarity)), 'the rarity filter keeps one rarity');
  await press(page, '[data-action="pick-clear"]');
  assert.equal(await pickRows(), fitting, 'Clear goes back to natural fits');
  assert.equal(await page.locator('[data-pick="rarity"]').inputValue(), 'ALL');
  assert.equal(await page.locator('#fc-pick-clear').isVisible(), false);
  const swap = page.locator('.fc-row:not(:disabled)').first();
  if (await swap.count()) {
    const id = await swap.getAttribute('data-value');
    await swap.click({force:true});
    assert.equal((await club()).xi[0], id);
  } else await page.keyboard.press('Escape');
  // The formation sheet lists all fourteen shapes with their profiles.
  await press(page, '[data-action="formations"]');
  assert.equal(await page.locator('.fc-form-tile').count(), 14);
  assert.equal(await page.locator('.fc-form-tile[aria-pressed="true"]').getAttribute('data-value'), '4-3-3');
  assert.match(await page.locator('[data-value="5-4-1"]').getAttribute('aria-label'), /^5-4-1\. Park the bus.*attack 1, midfield 3, defence 5, width 3 of 5$/);
  await press(page, '[data-action="formation"][data-value="3-5-2"]');
  assert.equal(await page.locator('#fc-sheet').isVisible(), false, 'choosing a formation closes the sheet');
  assert.equal(await page.locator('.fc-slot.fc-player').count(), 11);
  assert.equal((await club()).formation, '3-5-2');
  assert.match(await page.locator('[data-action="formations"]').getAttribute('aria-label'), /^Formation 3-5-2\. /);
  await press(page, '[data-action="formations"]');
  await press(page, '[data-action="formation"][data-value="4-1-2-1-2"]');
  assert.equal((await club()).formation, '4-1-2-1-2');
  assert.equal(await page.locator('.fc-slot.fc-player').count(), 11, 'the XI moves into the diamond');
  await press(page, '[data-action="formations"]');
  await press(page, '[data-action="formation"][data-value="3-5-2"]');
  await press(page, '[data-action="tab"][data-value="album"]');
  assert.match(await page.locator('[data-key="cell-BRA-70s"]').getAttribute('aria-label'), new RegExp(`^Brazil 70s: ${opened.length} of ${await page.evaluate(() => FootballLogic.setCards('BRA', '70s').length)}$`));
  await press(page, '[data-key="cell-BRA-70s"]');
  assert.equal(await page.locator('.fc-set .fc-card-button').count(), opened.length);
  await press(page, '[data-action="tab"][data-value="match"]');
  assert.equal(await page.locator('.fc-offer').count(), 4);
  await press(page, '[data-action="play"][data-value="0"]');
  assert.equal(await page.locator('#fc-live').isVisible(), true);
  assert.equal(await page.locator('#pause').isDisabled(), false);
  await page.clock.runFor(6000);
  const minute = parseInt(await page.locator('#fc-clock').textContent());
  assert(minute >= 3, `match clock ${minute}`);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#overlay-title').textContent(), 'Paused');
  const frozen = await page.locator('#fc-clock').textContent();
  await page.clock.runFor(5000);
  assert.equal(await page.locator('#fc-clock').textContent(), frozen);
  await press(page, '#overlay-action');
  await page.clock.runFor(2000);
  await page.keyboard.press('r');
  assert.equal(await page.locator('#fc-clock').textContent(), '0′', 'R replays the match from kick-off');
  assert.equal(await page.locator('#fc-score').textContent(), '0–0');
  await press(page, '[data-action="mentality"][data-value="1"]');
  assert.equal(await page.locator('[data-action="mentality"][data-value="1"]').getAttribute('aria-pressed'), 'true');
  await press(page, '[data-action="speed"]');
  assert.equal(await page.locator('#fc-speed').textContent(), '2×');
  await press(page, '[data-action="speed"]');
  assert.equal(await page.locator('#fc-speed').textContent(), '4×');
  const before = (await club()).coins;
  // At 4× a match takes about 30 seconds, depending on how many chances it has.
  await page.clock.runFor(60000);
  assert.equal(await page.locator('#overlay').isVisible(), true, 'a match at 4× ends within a minute');
  assert.match(await page.locator('#overlay-title').textContent(), /^(Win|Draw|Loss) \d+–\d+$/);
  const earned = (await club()).coins - before;
  assert(earned >= 20, `earned ${earned}`);
  assert.match(await page.locator('#overlay-message').textContent(), new RegExp(`\\+${earned} coins`));
  const record = (await club()).record;
  assert.equal(record.w + record.d + record.l, 1);
  await press(page, '#overlay-action');
  assert.equal(await page.locator('#fc-live').isVisible(), false);
  assert.equal(await page.locator('#pause').isDisabled(), true);
  // Skip finishes a match at once; changing difficulty mid-match abandons it.
  if (await page.locator('.fc-opening').count()) await press(page, '[data-action="reveal-all"]');
  await press(page, '[data-action="tab"][data-value="match"]');
  await press(page, '[data-action="play"][data-value="1"]');
  await press(page, '[data-action="skip"]');
  assert.match(await page.locator('#overlay-title').textContent(), /^(Win|Draw|Loss) \d+–\d+$/);
  await press(page, '#overlay-action');
  // A scripted match: a second yellow in the second minute, then the clock
  // jumps to 43 and runs into first-half stoppage time.
  if (await page.locator('.fc-opening').count()) await press(page, '[data-action="reveal-all"]');
  await page.evaluate(() => {
    const original = window.realPlayMinute = FootballLogic.playMinute;
    FootballLogic.playMinute = (match, rng) => {
      if (match.minute === 1 && !match.scripted) {
        match.scripted = true;
        match.minute = 2;
        match.away.booked.push(2);
        match.away.off.push(2);
        const event = { minute: 2, plus: 0, side: 'home', chain: [9], player: 9, fouled: 9, foul: 2, booking: 2, red: 2, second: true, other: null, type: 'foul', kind: 'open', xg: 0, text: 'Second yellow: sent off!' };
        match.events.push(event);
        return event;
      }
      if (match.minute === 2 && match.scripted === true) { match.scripted = 'jumped'; match.minute = 43; }
      return original(match, rng);
    };
  });
  await press(page, '[data-action="tab"][data-value="match"]');
  await press(page, '[data-action="play"][data-value="1"]');
  await page.clock.runFor(3000);
  assert.equal(await page.locator('#fc-timeline li.is-red').count(), 1);
  assert.match(await page.locator('#fc-timeline li.is-red').textContent(), /^2′ .+, second yellow, sent off$/);
  let stoppage = null;
  // The match runs at 4× from earlier, so look often.
  for (let i = 0; i < 600 && !stoppage; i++) {
    await page.clock.runFor(40);
    const text = await page.locator('#fc-clock').textContent();
    if (/^45\+\d′$/.test(text)) stoppage = text;
  }
  assert(stoppage, 'the clock runs into stoppage time at 45');
  await press(page, '[data-action="skip"]');
  const report = await page.locator('#fc-report').textContent();
  assert.match(report, /Offsides/);
  assert.match(report, /Red cards/, 'a red card shows in the match report');
  await page.evaluate(() => { FootballLogic.playMinute = window.realPlayMinute; });
  await press(page, '#overlay-action');
  if (await page.locator('.fc-opening').count()) await press(page, '[data-action="reveal-all"]');
  await press(page, '[data-action="tab"][data-value="match"]');
  await press(page, '[data-action="play"][data-value="2"]');
  await press(page, '[data-difficulty="hard"]');
  assert.equal(await page.locator('#fc-live').isVisible(), false);
  assert.equal(await page.locator('#overlay').isVisible(), false);
  assert.equal(await page.locator('#pause').textContent(), 'Pause');
  assert.equal(await page.locator('.fc-offer').count(), 4);
  const saved = await club();
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  assert.equal(await page.locator('#coins').textContent(), saved.coins.toLocaleString('en'));
  assert.deepEqual((await club()).owned, saved.owned);
  // A malformed save falls back to a fresh club instead of breaking the page.
  await page.evaluate(() => localStorage.setItem('opengames:football-cards:save', '{"v":1,"owned":["nobody"],"coins":"lots"}'));
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  assert.equal(await page.locator('#coins').textContent(), '1,000');
  await press(page, '#settings summary');
  await press(page, '#fc-reset');
  assert.equal(await page.locator('#fc-reset').textContent(), 'Tap again to reset');
  await page.clock.runFor(5000);
  assert.equal(await page.locator('#fc-reset').textContent(), 'Reset club', 'reset needs a second tap within four seconds');
  await press(page, '#settings summary');
  // A save from before crafting upgrades in place, keeping coins, cards, and record.
  await page.evaluate(() => {
    const starter = FootballLogic.starterXI(FootballLogic.seeded(3));
    localStorage.setItem('opengames:football-cards:save', JSON.stringify({ v: 1, coins: 2345, owned: [...starter.lineup.map(card => card.id), 'bra-70s-zico', 'ita-00s-pirlo'], formation: '4-3-3', xi: starter.lineup.map(card => card.id), sets: [], record: { w: 2, d: 0, l: 1 }, packs: 3 }));
  });
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  let lab = await club();
  assert.equal(lab.v, 9);
  assert.deepEqual(lab.joined, [], 'an older save with no event progress joins nothing');
  // Two wins and a loss make 100 club XP: level 2, without back pay (coins stay 2,345 below).
  assert.deepEqual([lab.form, lab.claimed, lab.level], [[], [], 2], 'an older save starts at its earned level');
  assert.equal(lab.club.name, 'My Club');
  assert.deepEqual(lab.tally, { clean: 0, hat: 0, big: 0, pens: 0, bought: 0, sold: 0, crafted: 0, evolved: 0 });
  assert.equal(lab.market.items.length, 24, 'an older save gets a market list');
  assert.deepEqual(lab.market, { items: lab.market.items }, 'the market keeps only its listings');
  assert.deepEqual(lab.stats, {});
  assert.deepEqual(lab.squads.map(squad => [squad.name, squad.formation]), [['My XI', '4-3-3']], 'an older save gets one squad, My XI');
  assert.equal(lab.active, 0);
  assert.equal(lab.cup, null);
  assert.deepEqual(lab.trophies, {});
  assert.equal(lab.coins, 2345);
  assert.equal(lab.owned.length, 13);
  assert.deepEqual(lab.record, { w: 2, d: 0, l: 1, gf: 0, ga: 0 });
  assert.equal(lab.essence, 0);
  // Version 8 made regular objectives harder. An objective completed under
  // its old goal stays completed (its card was paid), the rest keep their
  // progress, and the club joins the three open events it is furthest along in.
  await page.evaluate(() => {
    const key = 'opengames:football-cards:save', save = JSON.parse(localStorage.getItem(key));
    Object.assign(save, { v: 7, savedAt: Date.now(), events: { boot: { p: [12, 1, 0], won: false }, gloves: { p: [1, 0, 0], won: false }, samba: { p: [1, 6, 1], won: false },
      kids: { p: [2, 0, 0], won: false }, madrid: { p: [1, 1, 10], won: true }, tango: { p: [0, 3, 0], won: false } } });
    delete save.joined;
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  lab = await club();
  assert.equal(lab.v, 9);
  assert.deepEqual(lab.events.boot.p, [24, 2, 0], 'two Golden Boot objectives stay completed');
  assert.deepEqual(lab.events.samba.p, [3, 12, 2], 'a finished event stays finished');
  assert.deepEqual(lab.events.madrid.p, [3, 2, 10]);
  assert.deepEqual(lab.events.tango.p, [0, 3, 0], 'progress short of the old goal carries over');
  assert.deepEqual(lab.joined, ['boot', 'tango', 'kids'], 'the three open events furthest along');
  await page.evaluate(() => {
    const key = 'opengames:football-cards:save', save = JSON.parse(localStorage.getItem(key));
    Object.assign(save, { events: {}, joined: [] });
    localStorage.setItem(key, JSON.stringify(save));
  });
  // Version 2's +1 levels are refunded as essence (30 + 60 for two Common levels).
  await page.evaluate(() => {
    const key = 'opengames:football-cards:save', save = JSON.parse(localStorage.getItem(key));
    save.v = 2; save.essence = 410; save.evo = { [save.xi[9]]: 2 }; save.savedAt = Date.now();
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  lab = await club();
  assert.equal(lab.essence, 500);
  assert.equal(lab.evo, undefined);
  // Version 9 added managers: an older club gets a Common one for every squad.
  assert.equal(lab.v, 9);
  assert.equal(lab.managers.length, 1);
  assert.equal(await page.evaluate(id => FootballLogic.managerById[id].rarity, lab.managers[0]), 'common');
  assert(lab.squads.every(squad => squad.manager === lab.managers[0]));
  // Career evolution: Santos Neymar with 8 XP evolves into Barcelona Neymar in the same XI slot.
  await page.evaluate(() => {
    const key = 'opengames:football-cards:save', save = JSON.parse(localStorage.getItem(key));
    save.owned.push('bra-10s-neymar-santos'); save.xi[8] = 'bra-10s-neymar-santos'; save.xp = { 'bra-10s-neymar-santos': 9 }; save.savedAt = Date.now();
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  await press(page, '[data-action="tab"][data-value="squad"]');
  assert.match(await page.locator('[data-key="slot-8"]').getAttribute('aria-label'), /Santos.*ready to evolve$/);
  await press(page, '[data-action="tab"][data-value="lab"]');
  await press(page, '[data-action="evolve"][data-value="bra-10s-neymar-santos"]');
  lab = await club();
  assert(!lab.owned.includes('bra-10s-neymar-santos'));
  assert(lab.owned.includes('bra-10s-neymar'));
  assert.equal(lab.xi[8], 'bra-10s-neymar');
  assert.equal(lab.xp['bra-10s-neymar'], 1, 'spare XP carries over');
  assert.equal(lab.essence, 200);
  assert.equal(await page.locator('.fc-evolved-from').textContent(), `Evolved from Santos Neymar · ${await page.evaluate(() => FootballLogic.byId['bra-10s-neymar-santos'].ovr)}`);
  assert.equal(await page.evaluate(() => FootballLogic.byId['bra-10s-neymar-santos'].ovr), 86, 'listed at 84, plus the lift for regular cards');
  assert.equal(await page.locator('.fc-career-step').count(), 5, 'Santos, Barcelona, PSG, Al-Hilal, Santos');
  await page.keyboard.press('Escape');
  await press(page, '[data-action="lab-mode"][data-value="craft"]');
  await press(page, '[data-action="lab-nation"][data-value="BRA"]');
  await press(page, '[data-action="lab-era"][data-value="70s"]');
  await press(page, '[data-action="craft"][data-value="bra-70s-everaldo"]');
  lab = await club();
  assert(lab.owned.includes('bra-70s-everaldo'));
  assert.equal(lab.essence, 140);
  assert.equal(await page.locator('#fc-sheet-title').textContent(), 'Everaldo');
  await page.keyboard.press('Escape');
  await press(page, '[data-action="lab-mode"][data-value="dissolve"]');
  await press(page, '[data-action="dissolve"][data-value="bra-70s-zico"]');
  assert((await club()).owned.includes('bra-70s-zico'), 'one tap only arms a dissolve');
  await press(page, '[data-action="dissolve"][data-value="bra-70s-zico"]');
  lab = await club();
  assert(!lab.owned.includes('bra-70s-zico'));
  assert.equal(lab.essence, 240);
  // Matches pay essence and give every starter XP.
  await press(page, '[data-action="tab"][data-value="match"]');
  await press(page, '[data-action="play"][data-value="0"]');
  await press(page, '[data-action="skip"]');
  assert.match(await page.locator('#overlay-message').textContent(), /\+\d+ essence/);
  lab = await club();
  assert(lab.essence > 240);
  assert(lab.xi.filter(Boolean).every(id => lab.xp[id] >= 1));
  // Club stats, goals for and against, and a report with statistics and ratings.
  assert(lab.xi.filter(Boolean).every(id => lab.stats[id][0] === 1), 'every starter has played one game');
  assert.deepEqual([lab.record.gf, lab.record.ga], (await page.locator('#fc-score').textContent()).split('–').map(Number));
  const statRows = await page.locator('.fc-report-stats .fc-rs').count(), reds = /Red cards/.test(await page.locator('.fc-report-stats').innerHTML());
  assert.equal(statRows, reds ? 12 : 11, 'eleven rows with passes and pass accuracy, and a twelfth when anyone was sent off');
  assert.match(await page.locator('.fc-report-stats').innerHTML(), /Possession %[\s\S]*Passes[\s\S]*Pass accuracy %/);
  assert.equal(await page.locator('.fc-report-marks li').count(), 11);
  assert.match(await page.locator('.fc-report-stats').innerHTML(), /Expected goals[\s\S]*Yellow cards/);
  await press(page, '#overlay-action');
  // A host page's newer copy replaces the club; an older copy is ignored.
  const offer = delta => page.evaluate(delta => {
    const save = JSON.parse(localStorage.getItem('opengames:football-cards:save'));
    window.dispatchEvent(new CustomEvent('football-cards:remote-save', { detail: { ...save, coins: 4242 + delta, savedAt: save.savedAt + delta } }));
    return JSON.parse(localStorage.getItem('opengames:football-cards:save')).coins;
  }, delta);
  assert.notEqual(await offer(-1000), 3242);
  assert.equal(await offer(1000), 5242);
  assert.equal(await page.locator('#coins').textContent(), '5,242');
  // Rewards (event cards and packs) are revealed after a match; this clears them.
  const clearRewards = async () => {
    for (let i = 0; i < 8 && await page.locator('.fc-opening').count(); i++) {
      if (await page.locator('[data-action="reveal-all"]').count()) await press(page, '[data-action="reveal-all"]');
      await press(page, '[data-action="opening-done"]');
    }
  };
  const edit = change => page.evaluate(change => {
    const key = 'opengames:football-cards:save', save = JSON.parse(localStorage.getItem(key));
    new Function('save', 'L', change)(save, FootballLogic);
    save.savedAt = Date.now() + 60000;
    localStorage.setItem(key, JSON.stringify(save));
  }, change);
  // Club: achievements to claim, the badge and name, recent results, and level-ups.
  await edit(`save.record = { w: 5, d: 0, l: 0, gf: 1, ga: 0 }; save.level = 2; save.claimed = [];
    save.form = [{ r: 'w', s: [1, 0], o: 'Harbour City', p: null }, { r: 'l', s: [0, 2], o: 'Northgate', p: null }];`);
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  assert.equal(await page.locator('#fc-tab-club').getAttribute('aria-selected'), 'true', 'the club page opens first');
  const claims = await page.locator('.fc-ach-claim').count();
  assert(claims >= 1 && await page.locator('[data-action="claim"][data-value="first-win"]').count() === 1, 'a win makes First Win ready');
  assert.equal(await page.locator('#fc-tab-club').getAttribute('aria-label'), `Club, ${claims} achievement${claims > 1 ? 's' : ''} to claim`);
  assert.deepEqual(await page.locator('.fc-result .fc-result-team').allTextContents(), ['Harbour City', 'Northgate']);
  let clubSave = await club();
  await press(page, '[data-action="claim"][data-value="first-win"]');
  assert.equal((await club()).coins, clubSave.coins + 50, 'First Win pays 50 coins');
  assert.deepEqual((await club()).claimed, ['first-win']);
  assert.equal(await page.locator('[data-action="claim"][data-value="first-win"]').count(), 0, 'an achievement pays once');
  assert.equal(await page.locator('.fc-ach-claim').count(), claims - 1);
  // The badge editor: shape, emblem, colours, and the club's name.
  await press(page, '[data-action="badge-open"]');
  assert.equal(await page.locator('#fc-sheet-title').textContent(), 'Club badge');
  await press(page, '[data-action="badge-emblem"][data-value="crown"]');
  await press(page, '[data-action="badge-shape"][data-value="round"]');
  await press(page, '[data-action="badge-c1"][data-value="3"]');
  assert.equal(await page.locator('[data-action="badge-c1"][data-value="3"]').getAttribute('aria-pressed'), 'true');
  await page.locator('#fc-club-name').fill('  Harbour   Lions ');
  await press(page, '[data-key="club-name-save"]');
  clubSave = await club();
  assert.deepEqual([clubSave.club.name, clubSave.club.shape, clubSave.club.emblem, clubSave.club.c1], ['Harbour Lions', 'round', 'crown', 3]);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#fc-sheet').isVisible(), false);
  assert.equal(await page.locator('.fc-club-name').textContent(), 'Harbour Lions');
  // Club XP comes at full time: 203 XP plus 49 for a 3–0 win passes level 3 (250 XP), which pays 150 coins.
  await page.evaluate(() => { FootballLogic.simulate = match => { match.minute = 90; match.finished = true; match.score = [3, 0]; return match; }; });
  await press(page, '[data-action="go"][data-value="match"]');
  assert.equal(await page.locator('#fc-tab-match').getAttribute('aria-selected'), 'true');
  await press(page, '[data-action="play"][data-value="0"]');
  await press(page, '[data-action="skip"]');
  assert.match(await page.locator('#overlay-message').textContent(), /Club level 3! \+150 coins/);
  clubSave = await club();
  assert.equal(clubSave.level, 3);
  assert.deepEqual(clubSave.form[0], { ...clubSave.form[0], r: 'w', s: [3, 0] });
  assert.equal(clubSave.form.length, 3);
  assert(clubSave.tally.clean >= 1, 'a clean sheet is counted');
  await press(page, '#overlay-action');
  await clearRewards();
  await press(page, '[data-action="tab"][data-value="club"]');
  assert.match(await page.locator('.fc-club-level b').textContent(), /^Level 3$/);
  assert.equal(await page.locator('.fc-result').count(), 3);
  // Market: buy a listing, filter by position, search and buy, and sell directly.
  // An early version 6 save's transfer list is dropped; its players stay owned.
  await edit(`save.coins = 60000; const messi = L.packSpecials.find(card => card.base === 'arg-10s-messi').id;
    save.market.items = [{ id: 'arg-10s-messi', r: .85 }, { id: messi, r: 1 }, ...L.marketListings(L.seeded(9)).filter(item => !/messi/.test(item.id)).slice(0, 22)];
    save.market.listed = [{ id: save.owned[0], offer: { club: L.teams[0], price: 900 } }];`);
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  let market = await club();
  assert.equal(market.market.listed, undefined, 'the old transfer list is dropped');
  await press(page, '[data-action="tab"][data-value="market"]');
  assert.equal(await page.locator('.fc-tabs [role="tab"]').count(), 7);
  assert.equal(await page.locator('.fc-listing').count(), 24);
  assert.equal(await page.locator('.fc-listing').first().locator('.fc-card-styles i').count(), 3, 'play styles on the card face');
  const messiPrice = await page.evaluate(() => FootballLogic.listingPrice({ id: 'arg-10s-messi', r: .85 }));
  await press(page, '[data-action="buy"][data-value="0"]');
  market = await club();
  assert(market.owned.includes('arg-10s-messi'));
  assert.equal(market.coins, 60000 - messiPrice);
  assert.equal(market.market.items.length, 23, 'a bought listing leaves the list');
  assert.equal(await page.locator('#fc-sheet-title').textContent(), 'Messi');
  assert.equal(await page.locator('.fc-playstyles li').count(), 3);
  assert.match(await page.locator('.fc-playstyles').textContent(), /Dribbler.*Rapid.*Dead Ball/);
  await page.keyboard.press('Escape');
  // Position chips narrow the listings, and on their own list that position's best players.
  await press(page, '[data-action="market-group"][data-value="GK"]');
  const positionsShown = selector => page.evaluate(selector => [...document.querySelectorAll(selector)].map(el => FootballLogic.byId[el.dataset.value].pos), selector);
  assert((await positionsShown('.fc-listing [data-action="card"]')).every(pos => pos === 'GK'), 'only keepers listed');
  const keepers = await positionsShown('#fc-market-results [data-action="card"]');
  assert(keepers.length === 60 && keepers.every(pos => pos === 'GK'), 'the 60 best keepers');
  await page.locator('#fc-market-search').fill('yashin');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'fc-market-search', 'typing keeps focus in the search');
  await press(page, '#fc-market-results [data-action="buy-now"][data-value="urs-60s-yashin"]');
  assert((await club()).owned.includes('urs-60s-yashin'));
  await page.keyboard.press('Escape');
  await press(page, '[data-action="market-group"][data-value="ALL"]');
  const prize = await page.evaluate(() => FootballLogic.eventCards.goats[0].id);
  await page.locator('#fc-market-search').fill('pele');
  assert(await page.locator('#fc-market-results .fc-lab-row').count() >= 3);
  assert.equal(await page.locator(`#fc-market-results [data-value="${prize}"]`).count(), 0, 'challenge prizes are not for sale');
  // Selling is direct: two taps, and the coins arrive at once. No lists or bids.
  await press(page, '[data-action="market-mode"][data-value="sell"]');
  assert.equal(await page.locator('[data-action="list"], [data-action="accept"], [data-action="unlist"]').count(), 0, 'no transfer list or bids');
  const sale = id => page.evaluate(id => FootballLogic.salePrice(FootballLogic.byId[id]), id);
  market = await club();
  await press(page, '[data-action="sell"][data-value="urs-60s-yashin"]');
  assert((await club()).owned.includes('urs-60s-yashin'), 'one tap only arms a sale');
  await press(page, '[data-action="sell"][data-value="urs-60s-yashin"]');
  assert(!(await club()).owned.includes('urs-60s-yashin'));
  assert.equal((await club()).coins, market.coins + await sale('urs-60s-yashin'));
  // From the player's sheet too.
  market = await club();
  await press(page, '.fc-lab-row [data-action="card"][data-value="arg-10s-messi"]');
  assert.match(await page.locator('[data-key="sell"]').textContent(), /^Sell · /);
  await press(page, '[data-key="sell"]');
  await press(page, '[data-key="sell"]');
  assert(!(await club()).owned.includes('arg-10s-messi'));
  assert.equal((await club()).coins, market.coins + await sale('arg-10s-messi'));
  // Squad players are not for sale.
  assert.equal(await page.locator(`[data-action="sell"][data-value="${market.xi[0]}"]`).count(), 0, 'squad players stay');
  const listedBefore = JSON.stringify((await club()).market.items);
  await press(page, '[data-action="tab"][data-value="match"]');
  await press(page, '[data-action="play"][data-value="0"]');
  await press(page, '[data-action="skip"]');
  market = await club();
  assert.notEqual(JSON.stringify(market.market.items), listedBefore, 'new listings after a match');
  assert.equal(market.market.items.length, 24);
  await press(page, '#overlay-action');
  await clearRewards();
  // Cups: the entry fee, group matches and tables, penalties in a knockout, and withdrawing.
  // Three joined events ask for cup match wins; only joined events count.
  await edit("save.coins = 5000; save.joined = L.events.filter(event => !event.super && event.objectives.some(objective => /cup matches$/.test(objective.text))).slice(0, 3).map(event => event.id);");
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  await press(page, '[data-action="tab"][data-value="match"]');
  assert.equal(await page.locator('[data-action="tab"][data-value="match"]').textContent(), 'Play');
  await press(page, '[data-action="play-mode"][data-value="cups"]');
  assert.equal(await page.locator('.fc-cup-card').count(), 4);
  await press(page, '[data-action="cup-enter"][data-value="challenge"]');
  // Every "Win N cup matches" objective, as [event, goal, progress], read from the save.
  const cupWinProgress = () => page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('opengames:football-cards:save'));
    return FootballLogic.events.flatMap(event => event.objectives.map((objective, i) => /cup matches$/.test(objective.text) ? [event.id, objective.goal, save.events[event.id]?.p[i] || 0] : null).filter(Boolean));
  });
  const cupWinsBefore = await cupWinProgress();
  assert(cupWinsBefore.length >= 5, 'several events ask for cup match wins');
  await page.evaluate(() => { FootballLogic.simulate = match => { match.minute = 90; match.finished = true; match.score = [2, 0]; return match; }; });
  let cupClub = await club();
  assert.equal(cupClub.coins, 4800);
  assert.equal(cupClub.cup.id, 'challenge');
  assert.equal(cupClub.cup.teams.length, 8);
  assert.equal(await page.locator('.fc-table').count(), 2);
  await press(page, '[data-action="cup-play"]');
  assert.match(await page.locator('#fc-stage').textContent(), /^Challenge Cup · Group 1/);
  await press(page, '[data-action="skip"]');
  assert.match(await page.locator('#overlay-message').textContent(), /Next: Group 2/);
  assert.equal(await page.locator('#fc-report').isVisible(), true, 'full time shows the match report');
  assert.equal(await page.locator('#overlay').evaluate(el => el.classList.contains('fc-overlay-bar')), true);
  cupClub = await club();
  assert.equal(cupClub.cup.results.length, 4, 'the whole first round of group matches is played');
  assert.equal(cupClub.cup.round, 1);
  const cupJoined = cupClub.joined;
  assert.equal(cupJoined.length, 3);
  assert.deepEqual((await cupWinProgress()).map(([, , n]) => n), cupWinsBefore.map(([id, goal, n]) => cupJoined.includes(id) ? Math.min(goal, n + 1) : n), 'a cup match win counts for the joined events only');
  await press(page, '#overlay-action');
  await clearRewards();
  assert.equal(await page.locator('#overlay').evaluate(el => el.classList.contains('fc-overlay-bar')), false);
  // A semi-final that ends level goes to penalties: the club aims, and Auto finishes it.
  await edit(`const cup = L.drawCup('nations', 86, {}, L.seeded(9));
    for (let round = 0; round < 3; round++) { L.cupRecord(cup, 3, 0); L.cupAdvance(cup, L.seeded(round)); }
    save.cup = cup;`);
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  await page.evaluate(() => { FootballLogic.simulate = match => { match.minute = 90; match.finished = true; match.score = [1, 1]; return match; }; });
  await press(page, '[data-action="tab"][data-value="match"]');
  await press(page, '[data-action="play-mode"][data-value="cups"]');
  assert.match(await page.locator('[data-key="cup-play"]').getAttribute('aria-label'), /^Play Semi-final/);
  await press(page, '[data-action="cup-play"]');
  await press(page, '[data-action="skip"]');
  assert.equal(await page.locator('#fc-shoot-controls').isVisible(), true, 'a knockout draw goes to penalties');
  assert.equal(await page.locator('#fc-play-controls').isVisible(), false);
  assert.match(await page.locator('#fc-clock').textContent(), /^Pens 0–0$/);
  assert.match(await page.locator('#fc-shoot-group').getAttribute('aria-label'), /^Aim .+'s penalty$/);
  await press(page, '[data-action="kick"][data-value="1"]');
  await page.clock.runFor(2500);
  assert.match(await page.locator('#fc-shoot-group').getAttribute('aria-label'), /^Dive to stop /);
  const cupWinsBeforePens = await cupWinProgress(), pensJoined = (await club()).joined;
  await press(page, '[data-action="auto-pens"]');
  assert.match(await page.locator('#overlay-title').textContent(), /^(Win|Loss) 1–1 · \d+–\d+ pens$/);
  const pensWon = /^Win/.test(await page.locator('#overlay-title').textContent());
  assert.deepEqual((await cupWinProgress()).map(([, , n]) => n), cupWinsBeforePens.map(([id, goal, n]) => Math.min(goal, n + (pensWon && pensJoined.includes(id) ? 1 : 0))), 'a knockout won on penalties is a cup match win; one lost is not');
  cupClub = await club();
  const semi = cupClub.cup.results.find(result => result.round === 3 && (result.a === 0 || result.b === 0));
  assert(semi.pens && semi.pens[0] !== semi.pens[1]);
  await press(page, '#overlay-action');
  await clearRewards();
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  if ((await club()).cup?.round <= 4) {
    await press(page, '[data-action="tab"][data-value="match"]');
    await press(page, '[data-action="play-mode"][data-value="cups"]');
    await press(page, '[data-action="cup-withdraw"]');
    assert((await club()).cup, 'one tap only arms withdrawing');
    await press(page, '[data-action="cup-withdraw"]');
    assert.equal((await club()).cup, null);
  }
  // Events: objectives, an event pack, the challenge, and the event album.
  await edit('save.coins = 5000; save.events = { boot: { p: [24, 2, 0], won: false } }; save.joined = [];');
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  await press(page, '[data-action="tab"][data-value="match"]');
  await press(page, '[data-action="play-mode"][data-value="events"]');
  assert.equal(await page.locator('.fc-event-tile').count(), 116);
  assert.equal(await page.locator('.fc-event-tile.is-super').count(), 3, 'three Super events');
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('.fc-event-tile .fc-event-icon')].filter(svg => !svg.querySelector('path, circle, rect') || svg.innerHTML.includes('undefined')).length), 0, 'every event has its own icon');
  // The event furthest along is featured; group chips jump down the list.
  assert.equal(await page.locator('.fc-event-feature').getAttribute('data-value'), 'boot');
  assert.equal(await page.locator('.fc-evslot.is-free').count(), 3, 'three free slots');
  await press(page, '[data-action="event-jump"][data-value="Clubs"]');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Clubs');
  assert.deepEqual(await page.locator('.fc-album-sub').allTextContents(), ['Super', 'Legends', 'Leagues & Cups', 'Positions', 'Nations', 'Clubs', 'Eras', 'Specials']);
  await press(page, '[data-action="event-open"][data-value="boot"]');
  assert.equal(await page.locator('.fc-objectives li').count(), 3);
  assert.equal(await page.locator('.fc-objectives li.is-done').count(), 2);
  assert.equal(await page.locator('[data-action="event-play"]').isDisabled(), true, 'the challenge needs all three objectives');
  // Joining: only joined events count, three at a time. Leaving keeps the
  // progress; with every slot taken, an event can be swapped in.
  assert.match(await page.locator('.fc-join').textContent(), /Not joined.*3 of 3 slots free/);
  await press(page, '[data-action="event-join"]');
  assert.deepEqual((await club()).joined, ['boot']);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.key), 'event-leave', 'focus moves to Leave');
  await press(page, '[data-action="event-leave"]');
  assert.deepEqual((await club()).joined, []);
  assert.deepEqual((await club()).events.boot.p, [24, 2, 0], 'leaving keeps the progress');
  await press(page, '[data-action="event-join"]');
  for (const id of ['samba', 'tango']) {
    await press(page, '[data-action="event-back"]');
    await press(page, `[data-action="event-open"][data-value="${id}"]`);
    await press(page, '[data-action="event-join"]');
  }
  await press(page, '[data-action="event-back"]');
  assert.equal(await page.locator('.fc-evslot button').count(), 3);
  assert.equal(await page.locator('.fc-event-tile.is-joined').count(), 3);
  assert.equal(await page.locator('.fc-events-stats div').nth(3).textContent(), 'Joined3/3');
  await press(page, '[data-action="event-open"][data-value="gloves"]');
  assert.equal(await page.locator('[data-action="event-join"]').count(), 0);
  assert.equal(await page.locator('[data-action="event-swap"]').count(), 3, 'every slot is taken: swap one out');
  await press(page, '[data-action="event-swap"][data-out="tango"]');
  assert.deepEqual((await club()).joined, ['boot', 'samba', 'gloves']);
  await press(page, '[data-action="event-back"]');
  assert.equal(await page.locator('.fc-event-feature').getAttribute('data-value'), 'boot', 'the joined event furthest along is featured');
  // A 4–0 win on Easy counts for nothing; on Hard it finishes Golden Boot's
  // objectives, which frees its slot.
  await edit('save.events.boot.p = [24, 1, 2];');
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  await page.evaluate(() => { FootballLogic.simulate = match => { match.minute = 90; match.finished = true; match.score = [4, 0]; return match; }; });
  await press(page, '#settings summary');
  await press(page, '[data-difficulty="easy"]');
  await press(page, '#settings summary');
  await press(page, '[data-action="tab"][data-value="match"]');
  await press(page, '[data-action="play-mode"][data-value="friendly"]');
  await press(page, '[data-action="play"][data-value="0"]');
  await press(page, '[data-action="skip"]');
  assert.match(await page.locator('#overlay-message').textContent(), /Event objectives do not count on Easy/);
  assert.deepEqual((await club()).events.boot.p, [24, 1, 2]);
  await press(page, '#overlay-action');
  await clearRewards();
  await press(page, '#settings summary');
  await press(page, '[data-difficulty="hard"]');
  await press(page, '#settings summary');
  await press(page, '[data-action="tab"][data-value="match"]');
  await press(page, '[data-action="play"][data-value="0"]');
  await press(page, '[data-action="skip"]');
  assert.match(await page.locator('#overlay-message').textContent(), /Golden Boot: Win 2 matches by three goals or more ✓.*Golden Boot: challenge unlocked, and a slot is free/);
  assert.deepEqual((await club()).joined, ['samba', 'gloves']);
  await press(page, '#overlay-action');
  await clearRewards();
  await press(page, '[data-action="tab"][data-value="match"]');
  await press(page, '[data-action="play-mode"][data-value="events"]');
  await press(page, '[data-action="event-open"][data-value="boot"]');
  assert.equal(await page.locator('.fc-join').count(), 0, 'a finished event needs no slot');
  // An earlier pack may have dropped a Golden Boot card, so count the new one.
  const bootBefore = (await club()).owned.filter(id => id.startsWith('ev-boot-')).length, bootCoins = (await club()).coins;
  await press(page, '[data-action="event-pack"]');
  assert.equal(await page.locator('.fc-flip').count(), 3, 'an event card and two others');
  // The event card can repeat one the club has; a duplicate pays coins back.
  await press(page, '[data-action="reveal-all"]');
  const bootDraft = await page.locator('.fc-flip').evaluateAll(els => els.map(el => [el.dataset.value, el.getAttribute('aria-label')]));
  const bootRefund = bootDraft.reduce((sum, [, label]) => sum + Number(label.match(/duplicate, \+(\d+) coins/)?.[1] || 0), 0);
  const bootGain = bootDraft.filter(([id, label]) => id.startsWith('ev-boot-') && !/duplicate/.test(label)).length;
  const bootCards = bootDraft.filter(([id]) => id.startsWith('ev-boot-')).length;
  assert(bootCards <= 1, 'at most one Golden Boot card');
  assert.match(await page.locator('.fc-opening-sum').textContent(), bootCards ? /^1 Golden Boot card · / : /^No Golden Boot card this time · /);
  cupClub = await club();
  assert.equal(cupClub.coins, bootCoins - 3750 + bootRefund, 'a first-wave event draft costs 3,750');
  assert.equal(cupClub.owned.filter(id => id.startsWith('ev-boot-')).length, bootBefore + bootGain);
  await clearRewards();
  assert.equal(await page.locator('[data-action="event-pack"]').count(), 1, 'an event pack returns to the event');
  await edit("save.events.boot.p = [24, 2, 2];");
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  // The Golden Boot challenge starts a goal down and needs three goals: a
  // 2–1 win leaves it open, a 3–1 win completes it.
  await page.evaluate(() => { window.fcScore = [2, 1]; FootballLogic.simulate = match => { match.minute = 90; match.finished = true; match.score = [...window.fcScore]; return match; }; });
  await press(page, '[data-action="tab"][data-value="match"]');
  await press(page, '[data-action="play-mode"][data-value="events"]');
  assert.equal(await page.locator('[data-action="event-open"][data-value="boot"] .fc-event-twist').textContent(), '0–1 from kick-off');
  await press(page, '[data-action="event-open"][data-value="boot"]');
  assert.deepEqual(await page.locator('.fc-twist p').allTextContents(), ['StartKick off a goal down', 'To winWin with three goals or more']);
  assert.equal(await page.locator('.fc-event-head .fc-scene.scene-embers i').count(), 16, 'the Golden Boot page has rising embers');
  await press(page, '[data-action="event-play"]');
  assert.match(await page.locator('#fc-stage').textContent(), /^Golden Boot challenge · 0–1 from kick-off$/);
  assert.equal(await page.locator('#fc-score').textContent(), '0–1', 'the challenge kicks off a goal down');
  await press(page, '[data-action="skip"]');
  assert.match(await page.locator('#overlay-message').textContent(), /Twist: kick off a goal down · Challenge still open: you needed to win with three goals or more/);
  assert.equal((await club()).events.boot.won, false);
  await press(page, '#overlay-action');
  await clearRewards();
  await page.evaluate(() => { window.fcScore = [3, 1]; });
  await press(page, '[data-action="tab"][data-value="match"]');
  await press(page, '[data-action="play-mode"][data-value="events"]');
  await press(page, '[data-action="event-open"][data-value="boot"]');
  await press(page, '[data-action="event-play"]');
  await press(page, '[data-action="skip"]');
  assert.match(await page.locator('#overlay-message').textContent(), /Golden Boot complete/);
  cupClub = await club();
  const headline = await page.evaluate(() => FootballLogic.eventCards.boot[0].id);
  assert.equal(cupClub.events.boot.won, true);
  assert(cupClub.owned.includes(headline));
  await press(page, '#overlay-action');
  await clearRewards();
  await press(page, '[data-action="tab"][data-value="album"]');
  assert.equal(await page.locator('[data-key="cell-EV-boot"]').getAttribute('aria-label'), `Golden Boot event cards: ${bootBefore + bootGain + 1} of 12`, 'any new draft card and the headline');
  await press(page, '[data-key="cell-EV-boot"]');
  await press(page, `[data-key="card-${headline}"]`);
  assert.equal(await page.locator('[data-action="dissolve"]').count(), 0, 'event cards cannot be dissolved');
  assert.equal(await page.locator('[data-action="evolve"]').count(), 0);
  await page.keyboard.press('Escape');
  await press(page, '[data-action="tab"][data-value="lab"]');
  await press(page, '[data-action="lab-mode"][data-value="dissolve"]');
  assert.equal(await page.locator('[data-action="dissolve"][data-value^="ev-"]').count(), 0);
  // Super events: three rounds on Hard, each paying a Cosmic card. Round 1 of
  // Immortals starts at 1–1 with 20 minutes left and needs a win; round 2
  // needs three goals, so a 2–0 win leaves it open.
  await edit('save.coins = 1000; save.events.immortals = { p: [5, 1, 1], won: false, r: 0 };');
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  await page.evaluate(() => { window.fcScore = [2, 1]; FootballLogic.simulate = match => { match.minute = 90; match.finished = true; match.score = [...window.fcScore]; return match; }; });
  await press(page, '[data-action="tab"][data-value="match"]');
  await press(page, '[data-action="play-mode"][data-value="events"]');
  assert.equal(await page.locator('[data-action="event-open"][data-value="immortals"] .fc-event-twist').textContent(), '3 rounds · Hard');
  await press(page, '[data-action="event-open"][data-value="immortals"]');
  assert.equal(await page.locator('.fc-round').count(), 3);
  assert.equal(await page.locator('.fc-round.is-current').count(), 1);
  assert.equal(await page.locator('[data-action="event-pack"]').count(), 0, 'Super events have no drafts');
  const cruyff = await page.evaluate(() => FootballLogic.superPrize('immortals', 0).id);
  await press(page, '[data-action="event-play"]');
  assert.match(await page.locator('#fc-stage').textContent(), /^Immortals · round 1 of 3 · Hard · 1–1 at 70′$/);
  assert.equal(await page.locator('#fc-score').textContent(), '1–1');
  await press(page, '[data-action="skip"]');
  assert.match(await page.locator('#overlay-message').textContent(), /Immortals round 1 won: Cruyff 123 and \+1,250 coins\. Round 2 is next/);
  cupClub = await club();
  assert.equal(cupClub.events.immortals.r, 1);
  assert.equal(cupClub.events.immortals.won, false);
  assert(cupClub.owned.includes(cruyff));
  assert(cupClub.coins >= 2250, 'the round pays 1,250 coins on top of the match');
  await press(page, '#overlay-action');
  await clearRewards();
  await page.evaluate(() => { window.fcScore = [2, 0]; });
  await press(page, '[data-action="tab"][data-value="match"]');
  await press(page, '[data-action="play-mode"][data-value="events"]');
  await press(page, '[data-action="event-open"][data-value="immortals"]');
  assert.equal(await page.locator('.fc-round.is-won').count(), 1);
  await press(page, '[data-action="event-play"]');
  assert.match(await page.locator('#fc-stage').textContent(), /^Immortals · round 2 of 3 · Hard/);
  await press(page, '[data-action="skip"]');
  assert.match(await page.locator('#overlay-message').textContent(), /Round 2 still open: you needed to win with three goals or more/);
  assert.equal((await club()).events.immortals.r, 1, 'a missed round can be played again');
  await press(page, '#overlay-action');
  await clearRewards();
  // A Cosmic card cannot be sold, bought, dissolved, or evolved.
  await press(page, '[data-action="tab"][data-value="album"]');
  await press(page, '[data-key="cell-EV-immortals"]');
  await press(page, `[data-key="card-${cruyff}"]`);
  assert.match(await page.locator('.fc-detail-actions').textContent(), /Challenge prize: it cannot be bought or sold/);
  assert.equal(await page.locator('.fc-detail-actions [data-action="sell"], .fc-detail-actions [data-action="dissolve"], .fc-detail-actions [data-action="evolve"]').count(), 0);
  await page.keyboard.press('Escape');
  // Team packs and event packs in the Packs tab.
  await edit('save.coins = 10000;');
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  await press(page, '[data-action="tab"][data-value="packs"]');
  await press(page, '[data-action="pack-source"][data-value="team"]');
  await press(page, '[data-action="club"][data-value="Real Madrid"]');
  await press(page, '[data-action="team-era"][data-value="00s"]');
  assert.match(await page.locator('.fc-pack-name').textContent(), /^Real Madrid ’00s pack$/);
  const ownedBefore = (await club()).owned.length;
  await press(page, '[data-action="open"]');
  const teamCards = await page.locator('.fc-flip').evaluateAll(els => els.map(el => el.dataset.value));
  assert.equal(teamCards.length, 5);
  assert(await page.evaluate(() => [...document.querySelectorAll('.fc-flip')].length === 5));
  await press(page, '[data-action="reveal-all"]');
  const teamOpened = await page.locator('.fc-flip').evaluateAll(els => els.map(el => el.dataset.value));
  assert(await page.evaluate(ids => ids.every(id => FootballLogic.byId[id].club === 'Real Madrid' && FootballLogic.byId[id].era === '00s'), teamOpened), 'a team pack holds that club and era');
  assert((await club()).owned.length > ownedBefore);
  await press(page, '[data-action="opening-done"]');
  await press(page, '[data-action="pack-source"][data-value="event"]');
  assert.equal(await page.locator('[data-action="pack-event-group"]').count(), 7);
  assert.equal(await page.locator('[data-action="pack-event"]').count(), 10, 'the Legends group: the first four and the seventh wave’s six');
  await press(page, '[data-action="pack-event"][data-value="kings"]');
  assert.match(await page.locator('.fc-draft-title').textContent(), /^Kings of the Era draft$/);
  // The draft shows the event's three featured players, best first.
  const kingsStars = await page.evaluate(() => FootballLogic.eventFeatured('kings').map(card => card.id));
  assert.deepEqual(await page.locator('.fc-draft-star').evaluateAll(els => els.map(el => el.dataset.value)), kingsStars);
  await press(page, '[data-action="open-event"][data-value="1"]');
  await press(page, '[data-action="reveal-all"]');
  const eventOpened = await page.locator('.fc-flip').evaluateAll(els => els.map(el => el.dataset.value));
  assert.equal(eventOpened.length, 3);
  assert(eventOpened.filter(id => id.startsWith('ev-kings-')).length <= 1, 'a draft may hold no event card');
  assert.match(await page.locator('.fc-opening-title').textContent(), /^Kings of the Era draft$/);
  await press(page, '[data-action="opening-done"]');
  assert.equal(await page.locator('[data-action="open-event"]').count(), 2, 'back to the event drafts: one draft or ten');
  // Pool A (the featured players) is guaranteed every 50th draft without
  // one, pool B (the next four) every 20th. An old save's one count, the
  // drafts since a featured player, carries over as pool A's.
  const draftRows = () => page.locator('.fc-draft-odds b').allTextContents();
  const toKings = async () => {
    await page.reload();
    await page.clock.runFor(40);
    await enter();
    await press(page, '[data-action="tab"][data-value="packs"]');
    await press(page, '[data-action="pack-source"][data-value="event"]');
    await press(page, '[data-action="pack-event"][data-value="kings"]');
  };
  await edit(`save.drafts = { kings: 9 }; save.coins = 100000;`);
  await toKings();
  assert.deepEqual(await draftRows(), ['41 drafts', '20 drafts']);
  assert.deepEqual(await page.locator('.fc-draft-pill').allTextContents(), ['Pool A', 'Pool B']);
  // With both due, pool A comes first and pool B in the next draft.
  await edit(`const pools = new Set([...L.eventPool('kings', 'a'), ...L.eventPool('kings', 'b')].map(card => card.id));
    save.owned = save.owned.filter(id => !pools.has(id)); save.drafts = { kings: { a: 49, b: 19 }, brasileirao: { b: 19 } };`);
  await toKings();
  assert.deepEqual(await draftRows(), ['Next draft', 'After pool A']);
  const kingsCost = await page.evaluate(() => FootballLogic.eventById.kings.packCost);
  const kingsB = await page.evaluate(() => FootballLogic.eventPool('kings', 'b').map(card => card.id));
  await press(page, '[data-action="open-event"][data-value="1"]');
  await press(page, '[data-action="reveal-all"]');
  const guaranteed = await page.locator('.fc-flip').evaluateAll(els => els.map(el => el.dataset.value));
  assert.equal(guaranteed.filter(id => kingsStars.includes(id)).length, 1, 'the 50th draft gives a pool A player');
  assert.deepEqual((await club()).drafts.kings, { b: 19 }, 'pool A starts again; pool B is still due');
  await press(page, '[data-action="opening-done"]');
  assert.deepEqual(await draftRows(), ['50 drafts', 'Next draft']);
  await press(page, '[data-action="open-event"][data-value="1"]');
  await press(page, '[data-action="reveal-all"]');
  const guaranteedB = await page.locator('.fc-flip').evaluateAll(els => els.map(el => el.dataset.value));
  assert.equal(guaranteedB.filter(id => kingsB.includes(id)).length, 1, 'then the 20th draft gives a pool B player');
  assert.deepEqual((await club()).drafts.kings, { a: 1 }, 'pool B starts again');
  await press(page, '[data-action="opening-done"]');
  assert.deepEqual(await draftRows(), ['49 drafts', '20 drafts']);
  // Ten drafts: ten times the price, thirty cards, up to ten of the event's.
  const tenBefore = (await club()).coins;
  await press(page, '[data-action="open-event"][data-value="10"]');
  assert.equal(await page.locator('.fc-flip').count(), 30);
  assert.match(await page.locator('.fc-opening-title').textContent(), /^Kings of the Era · 10 drafts$/);
  await press(page, '[data-action="reveal-all"]');
  const dupCoins = (await page.locator('.fc-flip').evaluateAll(els => els.map(el => el.getAttribute('aria-label'))))
    .reduce((sum, label) => sum + Number(label.match(/duplicate, \+(\d+) coins/)?.[1] || 0), 0);
  assert.equal((await club()).coins, tenBefore - kingsCost * 10 + dupCoins, 'ten drafts cost ten times one');
  const tenOpened = await page.locator('.fc-flip').evaluateAll(els => els.map(el => el.dataset.value));
  const tenKings = tenOpened.filter(id => id.startsWith('ev-kings-')).length;
  assert(tenKings <= 10, 'at most one event card a draft');
  assert.match(await page.locator('.fc-opening-sum').textContent(), new RegExp(`^${tenKings ? `${tenKings} Kings of the Era cards? · ` : 'No Kings of the Era card this time · '}`), 'the summary counts the event cards');
  assert.equal(await page.locator('[data-action="open-again"]').textContent(), `Again · ${(kingsCost * 10).toLocaleString('en')}`);
  await press(page, '[data-action="opening-done"]');
  // The i button shows what a draft holds; More goes to the event's cards.
  await press(page, '[data-action="draft-info"]');
  assert.equal(await page.locator('#fc-draft-info').isVisible(), true);
  assert.match(await page.locator('#fc-draft-info').textContent(), /Only 40% of drafts hold a Kings of the Era card, and it can be one you already have; the other cards are Rare or better\. Pool A \(the three best\) comes in 0\.4% of drafts, and every 50th draft without one gives you one you are missing\. Pool B \(the next four\) comes in 1\.6%, and every 20th draft without one gives you one\./);
  assert.equal(await page.locator('[data-action="draft-info"]').getAttribute('aria-expanded'), 'true');
  await press(page, '[data-action="draft-more"]');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'fc-draft-cards');
  await press(page, '[data-action="pack-event-group"][data-value="Clubs"]');
  assert.equal(await page.locator('[data-action="pack-event"]').count(), 21, 'twenty-one club events');
  assert.equal(await page.locator('[data-action="pack-event"][aria-pressed="true"]').getAttribute('data-value'), 'madrid', 'a group opens on its first event');
  await press(page, '[data-action="pack-event"][data-value="ajax"]');
  assert.match(await page.locator('.fc-draft-title').textContent(), /^Ajax School draft$/);
  assert(await page.locator('[data-action="pack-event"][aria-pressed="true"]').evaluate(el => {
    const row = el.parentElement.getBoundingClientRect(), chip = el.getBoundingClientRect();
    return chip.left >= row.left - 1 && chip.right <= row.right + 1 && chip.top >= row.top - 1 && chip.bottom <= row.bottom + 1;
  }), 'the chosen event stays in view in the rail');
  // Fifth-wave club events are top tier too.
  await press(page, '[data-action="pack-event"][data-value="giants"]');
  assert.match(await page.locator('.fc-draft-title').textContent(), /^Portuguese Giants draft$/);
  assert.equal(await page.locator('[data-action="open-event"][data-value="1"]').getAttribute('aria-label'), '1 draft for 7,500 coins');
  // So are the sixth wave's: the Superclásico's featured players are its best after Maradona.
  await press(page, '[data-action="pack-event"][data-value="superclasico"]');
  assert.match(await page.locator('.fc-draft-title').textContent(), /^Superclásico draft$/);
  assert.equal(await page.locator('[data-action="open-event"][data-value="1"]').getAttribute('aria-label'), '1 draft for 7,500 coins');
  assert.deepEqual(await page.locator('.fc-draft-star').evaluateAll(els => els.map(el => el.dataset.value)), await page.evaluate(() => FootballLogic.eventCards.superclasico.slice(1, 4).map(card => card.id)));
  // The top tier: Leagues & Cups event packs cost 7,500 and hold Galactic cards.
  await press(page, '[data-action="pack-event-group"][data-value="Leagues & Cups"]');
  assert.deepEqual(await page.locator('[data-action="pack-event"]').evaluateAll(els => els.map(el => el.dataset.value)), ['worldcup', 'europe', 'brasileirao', 'beyond', 'premier', 'laliga', 'seriea', 'bundesliga', 'ligue1', 'eredivisie']);
  assert.equal(await page.locator('[data-action="open-event"][data-value="1"]').getAttribute('aria-label'), '1 draft for 7,500 coins');
  await press(page, '[data-action="pack-event"][data-value="eredivisie"]');
  assert.match(await page.locator('.fc-draft-title').textContent(), /^Eredivisie Legends draft$/);
  assert(await page.locator('[data-action="pack-event"][aria-pressed="true"]').evaluate(el => {
    const row = el.parentElement.getBoundingClientRect(), chip = el.getBoundingClientRect();
    return chip.left >= row.left - 1 && chip.right <= row.right + 1 && chip.top >= row.top - 1 && chip.bottom <= row.bottom + 1;
  }), 'the last event in a long rail stays in view');
  await press(page, '[data-action="pack-event-group"][data-value="Legends"]');
  await press(page, '[data-action="pack-event"][data-value="goats"]');
  assert.equal(await page.locator('[data-action="open-event"][data-value="1"]').getAttribute('aria-label'), '1 draft for 15,000 coins', 'the GOATs draft costs double');
  assert.equal(await page.locator('[data-action="open-event"][data-value="10"]').getAttribute('aria-label'), '10 drafts for 150,000 coins');
  // The seventh wave adds six Legends and six Specials events.
  assert.deepEqual(await page.locator('[data-action="pack-event"]').evaluateAll(els => els.map(el => el.dataset.value)), ['fame', 'kings', 'goats', 'ballon', 'treble', 'heroes', 'icons', 'doubles', 'uncrowned', 'lastdance']);
  await press(page, '[data-action="pack-event"][data-value="lastdance"]');
  assert.match(await page.locator('.fc-draft-title').textContent(), /^The Last Dance draft$/);
  assert.equal(await page.locator('[data-action="open-event"][data-value="1"]').getAttribute('aria-label'), '1 draft for 7,500 coins');
  await press(page, '[data-action="pack-event-group"][data-value="Specials"]');
  assert.equal(await page.locator('[data-action="pack-event"]').count(), 24, 'twenty-four Specials events');
  await press(page, '[data-action="pack-event"][data-value="giantkillers"]');
  assert.match(await page.locator('.fc-draft-title').textContent(), /^Giant Killers draft$/);
  assert(await page.locator('[data-action="pack-event"][aria-pressed="true"]').evaluate(el => {
    const row = el.parentElement.getBoundingClientRect(), chip = el.getBoundingClientRect();
    return chip.left >= row.left - 1 && chip.right <= row.right + 1 && chip.top >= row.top - 1 && chip.bottom <= row.bottom + 1;
  }), 'the last of twenty-four events stays in view');
  // The eighth wave adds eight Nations and six Eras events, all top tier.
  await press(page, '[data-action="pack-event-group"][data-value="Nations"]');
  assert.equal(await page.locator('[data-action="pack-event"]').count(), 26, 'twenty-six nation events');
  await press(page, '[data-action="pack-event"][data-value="czech"]');
  assert.match(await page.locator('.fc-draft-title').textContent(), /^Czech Mates draft$/);
  assert.equal(await page.locator('[data-action="open-event"][data-value="1"]').getAttribute('aria-label'), '1 draft for 7,500 coins');
  assert(await page.locator('[data-action="pack-event"][aria-pressed="true"]').evaluate(el => {
    const row = el.parentElement.getBoundingClientRect(), chip = el.getBoundingClientRect();
    return chip.left >= row.left - 1 && chip.right <= row.right + 1 && chip.top >= row.top - 1 && chip.bottom <= row.bottom + 1;
  }), 'the last of twenty-six nations stays in view');
  await press(page, '[data-action="pack-event-group"][data-value="Eras"]');
  assert.deepEqual(await page.locator('[data-action="pack-event"]').evaluateAll(els => els.map(el => el.dataset.value)),
    ['retro', 'eighties', 'nineties', 'millennium', 'modern', 'nextgen', 'stars', 'fifties', 'sixties', 'seventies', 'mixtape', 'y2k', 'thennow']);
  await press(page, '[data-action="pack-event"][data-value="y2k"]');
  assert.match(await page.locator('.fc-draft-title').textContent(), /^Y2K draft$/);
  assert.deepEqual(await page.locator('.fc-draft-star').evaluateAll(els => els.map(el => el.dataset.value)), await page.evaluate(() => FootballLogic.eventCards.y2k.slice(1, 4).map(card => card.id)));
  await press(page, '[data-action="pack-event-group"][data-value="Leagues & Cups"]');
  await press(page, '[data-action="pack-event"][data-value="brasileirao"]');
  assert.match(await page.locator('.fc-draft-title').textContent(), /^Heroes of the Brasileirão draft$/);
  const coinsBefore = (await club()).coins;
  await press(page, '[data-action="open-event"][data-value="1"]');
  await press(page, '[data-action="reveal-all"]');
  const topOpened = await page.locator('.fc-flip').evaluateAll(els => els.map(el => el.dataset.value));
  assert.equal(topOpened.filter(id => id.startsWith('ev-brasileirao-')).length, 1, 'a due pool B guarantee always holds the event card');
  const topRefund = (await page.locator('.fc-flip').evaluateAll(els => els.map(el => el.getAttribute('aria-label'))))
    .reduce((sum, label) => sum + Number(label.match(/duplicate, \+(\d+) coins/)?.[1] || 0), 0);
  assert.equal((await club()).coins, coinsBefore - 7500 + topRefund, 'a Galactic draft costs 7,500');
  assert.equal(await page.locator('.fc-flip.rarity-galactic .fc-card-stars').count() >= 1, true, 'a Galactic card shows its stars');
  assert.match(await page.locator('.fc-flip.rarity-galactic .fc-card-ribbon').first().textContent(), /^Brasileirão Heroes$/, 'a long event name has a short ribbon');
  await press(page, '[data-action="opening-done"]');
  await edit('save.coins += 6000;');
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  await press(page, '[data-action="tab"][data-value="packs"]');
  // Manager packs: one manager of the pack's tactic, who joins the club and
  // can be appointed from the Squad tab's manager sheet.
  await press(page, '[data-action="pack-source"][data-value="manager"]');
  assert.equal(await page.locator('[data-action="pack-tactic"]').count(), 10, 'any tactic and the nine tactics');
  await press(page, '[data-action="pack-tactic"][data-value="press"]');
  assert.equal(await page.locator('.fc-pack-name').textContent(), 'High Press');
  const beforeBoss = await club();
  await press(page, '[data-action="open-manager"]');
  assert.equal(await page.locator('.fc-flip').count(), 1);
  await press(page, '[data-action="flip"]');
  const boss = await page.locator('.fc-flip').getAttribute('data-value'), bossInfo = await page.evaluate(id => ({ ...FootballLogic.managerById[id], value: FootballLogic.managerValue[FootballLogic.managerById[id].rarity] }), boss);
  assert.equal(bossInfo.tactic, 'press', 'a High Press pack holds a High Press manager');
  let afterBoss = await club();
  assert(afterBoss.managers.includes(boss));
  assert.equal(afterBoss.coins, beforeBoss.coins - 3000 + (beforeBoss.managers.includes(boss) ? bossInfo.value : 0));
  assert.match(await page.locator('.fc-flip').getAttribute('aria-label'), new RegExp(`^${bossInfo.name}, manager, High Press, rated ${bossInfo.ovr}`));
  await press(page, '[data-action="opening-done"]');
  await press(page, '[data-action="tab"][data-value="squad"]');
  await press(page, '[data-action="manager-open"]');
  assert.equal(await page.locator('#fc-sheet-title').textContent(), 'Manager');
  await press(page, `[data-key="appoint-${boss}"]`);
  afterBoss = await club();
  assert.equal(afterBoss.squads[afterBoss.active].manager, boss);
  assert.equal(await page.locator(`[data-key="appoint-${boss}"]`).getAttribute('aria-pressed'), 'true');
  await press(page, `[data-key="manager-${boss}"]`);
  assert.equal(await page.locator('#fc-sheet-title').textContent(), bossInfo.name);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#fc-sheet-title').textContent(), 'Manager', 'closing the card goes back to the manager sheet');
  await page.keyboard.press('Escape');
  assert.match(await page.locator('[data-key="manager-open"]').getAttribute('aria-label'), new RegExp(`^Manager: ${bossInfo.name}, High Press`));
  // Matches play the manager's way, and the report shows both tactics.
  await press(page, '[data-action="tab"][data-value="match"]');
  assert.match(await page.locator('[data-key="offer-0"]').getAttribute('aria-label'), /\. They play [A-Z]/);
  await press(page, '[data-action="play"][data-value="0"]');
  assert.match(await page.locator('#fc-commentary').textContent(), new RegExp(`${bossInfo.short}'s side plays High Press; .+ play `));
  await press(page, '[data-action="skip"]');
  assert.match(await page.locator('.fc-report-tactics').textContent(), new RegExp(`High Press · ${bossInfo.short}`));
  await press(page, '#overlay-action');
  await clearRewards();
  // Squads: create and name one, start an empty one, keep squad players from
  // dissolving, rename, delete with two taps, and switch the squad a match uses.
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  await press(page, '[data-action="tab"][data-value="squad"]');
  await press(page, '[data-action="squads"]');
  assert.equal(await page.locator('#fc-sheet-title').textContent(), 'Squads');
  await page.fill('#fc-new-squad', '  Dream   Team ');
  await page.press('#fc-new-squad', 'Enter');
  let squads = await club();
  assert.equal(squads.squads.length, 2);
  assert.equal(squads.active, 1);
  assert.equal(squads.squads[1].name, 'Dream Team', 'names are trimmed and spaces collapsed');
  assert.deepEqual(squads.squads[1].xi, squads.squads[0].xi, 'Copy this XI copies the players');
  assert.equal(squads.squads[1].manager, squads.squads[0].manager, 'and the manager');
  assert.match(await page.locator('[data-key="squad-name"]').getAttribute('aria-label'), /^Squad: Dream Team\. 2 squads/);
  await press(page, '[data-action="squads"]');
  await page.fill('#fc-new-squad', 'Kids');
  await press(page, '[data-key="new-squad-empty"]');
  squads = await club();
  assert.equal(squads.squads[2].name, 'Kids');
  assert.equal(squads.xi.filter(Boolean).length, 0, 'Start empty has no players');
  await press(page, '[data-action="tab"][data-value="match"]');
  assert.match(await page.locator('.fc-match.is-blocked').textContent(), /needs 11 players/);
  const kept = squads.squads[0].xi.find(Boolean);
  await press(page, '[data-action="tab"][data-value="lab"]');
  await press(page, '[data-action="lab-mode"][data-value="dissolve"]');
  assert.equal(await page.locator(`[data-action="dissolve"][data-value="${kept}"]`).count(), 0, 'players in another squad cannot be dissolved');
  await press(page, '[data-action="tab"][data-value="squad"]');
  await press(page, '[data-action="squads"]');
  await press(page, '[data-action="squad-rename"][data-value="1"]');
  await page.fill('#fc-rename', 'Galácticos');
  await page.press('#fc-rename', 'Enter');
  assert.equal((await club()).squads[1].name, 'Galácticos');
  await press(page, '[data-action="squad-rename"][data-value="0"]');
  await page.press('#fc-rename', 'Escape');
  assert.equal(await page.locator('#fc-rename').count(), 0, 'Escape cancels a rename');
  await press(page, '[data-action="squad-delete"][data-value="2"]');
  assert.equal((await club()).squads.length, 3, 'one tap only arms a delete');
  await press(page, '[data-action="squad-delete"][data-value="2"]');
  squads = await club();
  assert.deepEqual(squads.squads.map(squad => squad.name), ['My XI', 'Galácticos']);
  assert.equal(squads.active, 1, 'deleting the active squad moves to its neighbour');
  await press(page, '[data-action="squad-pick"][data-value="0"]');
  squads = await club();
  assert.equal(squads.active, 0);
  assert.deepEqual(squads.xi, squads.squads[0].xi);
  await press(page, '[data-action="tab"][data-value="match"]');
  await press(page, '[data-action="play"][data-value="0"]');
  assert.equal(await page.locator('.fc-bug-team .fc-side').first().textContent(), 'My XI', 'the score bug shows the squad name');
  await press(page, '[data-action="skip"]');
  await press(page, '#overlay-action');
  await clearRewards();
  await page.reload();
  await page.clock.runFor(40);
  await enter();
  assert.deepEqual((await club()).squads.map(squad => squad.name), ['My XI', 'Galácticos'], 'squads survive a reload');
  // Accounts: the main screen lists them; each is its own club with its own save.
  const accounts = () => page.evaluate(() => JSON.parse(localStorage.getItem('opengames:football-cards:accounts')));
  const mainCoins = (await club()).coins;
  assert.equal(await page.locator('.fc-club-owner').textContent(), 'Account · Player 1', 'a club from before accounts is account one');
  await press(page, '[data-action="home"]');
  assert.equal(await page.locator('#fc-home').isVisible(), true);
  assert.equal(await page.locator('.fc-account').count(), 1);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.key), 'account-main', 'focus starts on the account in play');
  assert.match(await page.locator('.fc-account.is-active [data-action="account-play"]').getAttribute('aria-label'), new RegExp(`^Continue as Player 1: Harbour Lions, level \\d+, rated \\d+, ${mainCoins.toLocaleString('en')} coins\\. Played today\\.$`));
  await press(page, '[data-action="account-new"]');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'fc-account-name');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#fc-account-name').count(), 0, 'Escape goes back to the list');
  await press(page, '[data-action="account-new"]');
  await page.fill('#fc-account-name', '  Leo  ');
  assert.equal(await page.locator('#fc-home-club').textContent(), 'Leo FC');
  await page.press('#fc-account-name', 'Enter');
  assert.equal(await page.locator('#fc-home').isVisible(), false, 'a new account starts at once');
  assert.equal(await page.locator('.fc-club-name').textContent(), 'Leo FC');
  assert.equal(await page.locator('.fc-club-owner').textContent(), 'Account · Leo');
  assert.equal(await page.locator('#coins').textContent(), '1,000');
  let list = await accounts();
  assert.deepEqual(list.list.map(entry => entry.name), ['Player 1', 'Leo']);
  const leo = list.list[1].id;
  assert.match(leo, /^[a-z0-9]{8}$/);
  const leoSave = () => page.evaluate(id => JSON.parse(localStorage.getItem('opengames:football-cards:save:' + id)), leo);
  assert.equal((await leoSave()).club.name, 'Leo FC');
  assert.equal((await leoSave()).owned.length, 11, 'a new account starts with a starter XI');
  assert.equal((await club()).coins, mainCoins, 'the first club is untouched');
  await press(page, '[data-action="tab"][data-value="packs"]');
  await press(page, '[data-action="open"]');
  await clearRewards();
  assert((await leoSave()).coins < 1000, "Leo's account spends its own coins");
  assert.equal((await club()).coins, mainCoins);
  // The Club tab leads back; the list shows both, Leo's first.
  await press(page, '[data-action="tab"][data-value="club"]');
  await press(page, '[data-action="home"]');
  assert.equal(await page.locator('.fc-account').count(), 2);
  assert.equal(await page.locator('.fc-account.is-active [data-action="account-play"]').getAttribute('data-value'), leo);
  await press(page, '[data-action="account-play"][data-value="main"]');
  assert.equal(await page.locator('#coins').textContent(), mainCoins.toLocaleString('en'));
  assert.equal(await page.locator('.fc-club-owner').textContent(), 'Account · Player 1');
  await page.reload();
  await page.clock.runFor(40);
  assert.equal(await page.locator('.fc-home-bar').count(), 1, 'the main screen opens with a loading bar');
  await enter();
  assert.equal(await page.locator('.fc-club-owner').textContent(), 'Account · Player 1', 'the last account in play is remembered');
  // A host page's list merges in; its newer copy of an account's club wins.
  await page.evaluate(leo => {
    const mine = JSON.parse(localStorage.getItem('opengames:football-cards:accounts'));
    const theirs = { ...mine, savedAt: mine.savedAt + 1, list: [...mine.list, { id: 'zz9host1', name: 'Mia', created: Date.now(), played: Date.now(), info: { club: mine.list[0].info.club, level: 4, ovr: 90, coins: 777, cards: 40 } }] };
    const save = JSON.parse(localStorage.getItem('opengames:football-cards:save:' + leo));
    window.dispatchEvent(new CustomEvent('football-cards:remote-save', { detail: { account: leo, save: { ...save, coins: 4321, savedAt: save.savedAt + 5 }, accounts: theirs } }));
  }, leo);
  list = await accounts();
  assert.deepEqual(list.list.map(entry => entry.name), ['Player 1', 'Leo', 'Mia']);
  assert.equal((await leoSave()).coins, 4321, 'a newer copy of another account is kept for later');
  assert.equal((await club()).coins, mainCoins, 'the club in play is not touched');
  // Manage: rename and delete (two taps; the last account cannot go).
  await press(page, '[data-action="home"]');
  assert.equal(await page.locator('.fc-account').count(), 3);
  await press(page, '[data-action="account-manage"]');
  await press(page, `[data-action="account-rename"][data-value="${leo}"]`);
  assert.equal(await page.locator('#fc-account-name').inputValue(), 'Leo');
  await page.fill('#fc-account-name', 'Leonardo');
  await press(page, '.fc-home-go');
  assert.equal((await accounts()).list[1].name, 'Leonardo');
  assert.equal((await leoSave()).club.name, 'Leo FC', 'renaming an account leaves the club name');
  await press(page, '[data-action="account-delete"][data-value="zz9host1"]');
  assert.equal((await accounts()).list.length, 3, 'one tap only arms a delete');
  await press(page, '[data-action="account-delete"][data-value="zz9host1"]');
  list = await accounts();
  assert.deepEqual(list.list.map(entry => entry.name), ['Player 1', 'Leonardo']);
  assert.deepEqual(list.gone, ['zz9host1'], 'a deleted account stays deleted when lists merge');
  await press(page, `[data-action="account-delete"][data-value="${leo}"]`);
  await press(page, `[data-action="account-delete"][data-value="${leo}"]`);
  assert.equal(await leoSave(), null, 'its club goes too');
  assert.equal(await page.locator('[data-action="account-delete"][data-value="main"]').isDisabled(), true, 'the last account cannot be deleted');
  // Six accounts at most.
  for (let i = 2; i <= 6; i++) {
    await press(page, '[data-action="account-new"]');
    await page.fill('#fc-account-name', `Player ${i}`);
    await press(page, '.fc-home-go');
    await press(page, '[data-action="home"]');
  }
  assert.equal(await page.locator('.fc-account').count(), 6);
  assert.equal(await page.locator('[data-action="account-new"]').isDisabled(), true);
  await press(page, '[data-action="account-play"][data-value="main"]');
  console.log(`${label}: Football Cards packs, keyboard reveal, squad, squad picker search and filters, album, match pause/replay/skip, difficulty change, saving, reset, save upgrades and refunds, career evolution (regular cards two above their listing), Lab crafting/dissolving, match XP, remote restore, cups with group tables and penalties, special events (all 116, with their icons), Super event rounds on Hard with Cosmic prizes, event cards, team packs, event drafts (featured players, pool A and pool B guarantees, repeats, ten drafts), named squads, accounts on the main screen (new, switch, rename, delete, host merge), pack odds, the featured event and group jumps, the club page (achievements, badge editor, name, results, level-ups), the transfer market (buy, position filters, search, direct sales), play styles, managers (packs, appointing, tactics in the match and report), and match statistics and ratings passed`);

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
