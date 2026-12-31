# Verification record

For future changes, use the [evaluation matrix](docs/GAME_DEVELOPMENT.md#evaluation-and-handoff)
and [decision record](docs/DECISIONS.md). The passes below describe the original
four games and the focused-layout review; they do not automatically cover future
games or changes.

## Recording future verification

Append or update evidence for each meaningful implementation change: date and
scope, commands/suites, browser versions and environment, viewports/difficulties,
manual visual/play checks, payload measurements when changed, and failures or
untested devices. Distinguish automated emulation from physical-device checks.
Preserve historical scope instead of relabeling old results as current passes.
Documentation-only edits need link and source-contract checks, not gameplay runs.

## Baseline environment

Verified on 2026-09-09 in desktop Chromium (Google Chrome) and Playwright Firefox.
The app was served with Python's static HTTP server and opened directly using
`file://`. Browser tooling was installed outside the project.

## Passed

- Five Node test groups, including 120 seeded mazes and Snake's collision,
  growth, food placement, reversal, queued turn, and full-board rules.
- Desktop 1280×900, phone 390×844, small phone 320×568, and landscape 844×390:
  all game boards fit, with no horizontal page overflow.
- Generated-maze completion through keyboard input; pause and immediate reset.
- Snake fruit collection, score persistence, collision, pause, and instant replay.
- Memory mismatch timing, blocked third-card input, paused pair evaluation,
  keyboard navigation, difficulty changes during play, completion, and reset.
- Memory's 20-card Hard board has touch targets at least 44×44 CSS pixels on
  a 320-pixel-wide phone. Its 5×4 layout is an intentional adjustment to the
  example 6×6 board in `PLAN.md`.
- Whac-A-Mole hit detection, double-hit protection, nonrepeating hole selection,
  numeric keyboard input, 30-second round completion, pause, and instant replay.
- Touch taps and a browser-injected touch swipe; 2× canvas backing resolution.
- Synthetic standard-gamepad stick, D-pad, action, and pause inputs.
- Hidden-page pause with a simulated 60-second absence; no simulation advancement.
- All four games remain playable when storage, audio, and gamepad APIs throw.
- Sound toggle, difficulty persistence, and Chromium fullscreen entry/exit.
- Direct file playback for all games in Chromium and Firefox.
- No JavaScript page errors or browser console errors in the integration suite.
- JavaScript syntax, local HTML links, fragment targets, and duplicate-ID checks.
- Visual inspection of the homepage and game layouts, including small-phone
  Memory/Labyrinth, landscape Memory, card flips, and mole pop-up rendering.

Each game is under **40 KB uncompressed**, including every shared asset. All
homepage and game runtime files together are under 90 KB. Documentation and
optional tests are separate from game payloads.

## Focused-layout review

The shared game shell removes subtitles, decorative section labels, footers,
and always-visible instructions. Fullscreen hides the title and home link.
Difficulty, sound, and optional instructions are available through settings.

The focus suite checks all four games in Chromium and Firefox at 1440×900,
768×1024, 800×600, 390×844, 320×568, 844×390, and 568×320. It checks page scroll,
board and control bounds, side-by-side tablet/desktop layouts, larger fullscreen
boards, unobstructed game cells, menu bounds, native fullscreen entry/exit,
Escape, prior pause-state preservation, and the no-Fullscreen-API fallback.

Firefox headless switches to its virtual monitor dimensions for native
fullscreen. Those checks use the actual fullscreen viewport; phone fullscreen
layouts are additionally checked in Chromium and with the API fallback.

## Flap and Blocks (2026-10-09)

Scope: two new games (Flap, Blocks) and two backward-compatible shared changes:
non-square `OG.canvasView` sizing and the `repeat` argument passed by `OGInput`.
All six games were rerun, since the shared helpers changed.

Environment: Linux; Google Chrome 154 (via `CHROME_PATH`) and Playwright
Firefox 155 (revision 1543). Only Node 18 was installed, and Playwright
requires Node 20+. So the browser suites ran under Bun 1.4 with an existing
Playwright 1.63 install outside the repository (`NODE_PATH`). The logic suite
ran under Node 18. Served by `python3 -m http.server` on port 8093
(`TEST_URL=http://127.0.0.1:8093/`; 8080 was occupied).

Passed:

- `node --test tests/logic.test.cjs`: 16 tests. New Flap tests cover hover
  start, gravity, safe ceiling, ground/post crashes, rejected input after a
  crash, one point per post, gap bounds/shift limits over 30 seeds per
  difficulty, even spacing, and an autopilot clearing 50 posts on every
  difficulty for 10 seeds. New Blocks tests cover seven-piece bags,
  rotation cycles, wall/stack blocking, wall kicks, O not rotating, level
  gravity, lock delay with reset, multi-line and split clears with collapse,
  line/drop scoring, level-up every 10 lines, and top-out.
- `tests/browser.cjs`, Chromium and Firefox: all six games at 1280×900, 390×844,
  320×568, 844×390, with no horizontal overflow, Flap square and Blocks 1:2
  boards, and DPR-sized buffers on both axes. Flap: hover until the first
  tap/click, keyboard flaps, scoring, pause freezing the bird, ground crash,
  replay with Space and R, and best score persisting across a reload. Blocks:
  Up rotates once while held, X/Z, wall stop, soft drop, hard-drop line clear,
  pause freezing gravity, Easy gravity timing, top-out with the best-score
  message, Enter replay, the on-screen Drop button, and the Next label. Direct
  `file://` playback for all six games. No console or page errors.
- `tests/input-browser.cjs` (Chromium, touch emulation, DPR 2): Flap touch tap
  and gamepad A / D-pad up flaps, gamepad pause. Blocks tap-to-rotate, drag to
  move without also rotating, gamepad A hard drop, and held D-pad up rotating
  once. All six games stay playable when storage, audio, and gamepad APIs throw.
- `tests/focus-browser.cjs`, Chromium and Firefox: all six games at all seven
  viewports, normal and native fullscreen. No scroll, no clipped board, no
  controls over the board, side panel where expected, settings reachable,
  Escape, preserved pause state, and fullscreen fallback. The first run caught
  Blocks' well shrinking in 768×1024 fullscreen; it now uses the side-panel
  focus layout there.
- JavaScript syntax, local links/assets, and duplicate-ID checks on all pages.
- Visual inspection of screenshots: Flap at 1440×900, 390×844, 844×390 (ready,
  hover, flight, game over). Blocks at 1440×900, 390×844, 320×568, 844×390,
  normal and focused. The new homepage cards.

Payload, uncompressed and including shared runtime files: Flap 40.2 KB, Blocks
48.1 KB; the other four games remain 37–39 KB. All homepage and game runtime
files total 131 KB.

Not verified: no human playtest of feel (flap strength, gap fairness, Blocks
key-repeat timing, which follows the OS), no physical phones, tablets, Safari,
or hardware gamepads, and no audible sound check. Blocks' well is small in
short landscape and on 320×568 phones (about 14px cells), though its controls
are 44px buttons and whole-board gestures; physical-device feel there is
untested.

### Blocks drawing fix and asset versioning (2026-10-09, later)

The user reported a stretched, smeared Blocks well. It was reproduced by serving
the previous `shared/ui.js` to the new Blocks page: the old helper made a square
buffer and passed no height, so the fill and clear were skipped and frames
accumulated. Fixed with versioned asset URLs (D13), and Blocks now derives its
drawing height from the width. Tiles were redesigned at the user's request
and inspected at 390×844 and 1440×900, along with the matching homepage
preview. Reran: logic suite (16 pass); `browser.cjs` in Chromium and Firefox,
now also asserting one asset token across all pages; `input-browser.cjs`; and
`focus-browser.cjs` in Chromium only (Firefox not rerun for this change, which
did not affect layout CSS). Cache behaviour itself is not automated; the token
check guards the convention.

## Football Striker (2026-11-29)

Scope: a new career game (`football-striker/`), its homepage card and source
links, a shared accent token in `shared/style.css`, and the asset token bump to
`?v=2026-11-29` on every page. No shared JavaScript changed.

Environment: Linux container; Node 22.23; Playwright 1.63 with its bundled
Chromium 158, outside the repository. Served by `python3 -m http.server 8080`.
Firefox was not installed in this environment, so every browser suite ran with
`SKIP_FIREFOX=1`; **Firefox is untested for this change.**

Passed:

- `node --test tests/logic.test.cjs`: 23 tests (7 new). Starting players for all
  18 countries × 9 positions (overall 45–60, one starting move, valid save);
  double round-robin fixtures and a full simulated season with consistent
  points and goal totals; lesson medals paying only the difference, stat cap 99,
  and matches never changing stats; level-up skill points and tree gates;
  position-restricted moves, slots, and learning a position; scouting from
  home/linked leagues over 20 seeds each for Nigeria, Japan, and Brazil; club
  skill refunds on transfer; malformed-save rejection.
- `tests/browser.cjs` (Chromium, touch-enabled context): all seven games at
  1280×900, 390×844, 320×568, 844×390 with no overflow, one asset token, a 16:9
  Football Striker screen, and DPR-sized canvas buffers. Football Striker,
  through real canvas clicks and keys: create a Nigerian striker with the name
  field, check the saved career and stats panel, start a Nigerian legend's
  sprint lesson (one session spent), keyboard sprinting, Escape pause freezing
  the runner, R restarting without spending another session, finishing the
  lesson for XP and medals, a match whose key moments run through their drills
  to full time, week advance, and the career reloading. Direct `file://`
  playback for all games. No console or page errors.
- `tests/input-browser.cjs` (Chromium): all seven games stay playable when
  storage, audio, and gamepad APIs throw; Football Striker reaches player
  creation without storage.
- `tests/focus-browser.cjs` (Chromium): all seven games at all seven viewports,
  normal and native fullscreen, with no scroll, clipping, or controls over the
  board; settings, Escape, pause preservation, and the fullscreen fallback.
- Scripted playthrough (not committed) with forced results: all 14 mentors'
  lessons, every match-moment type, skill-tree unlocks on all five tabs, all
  player tabs, league, inbox, season review, and signing a first professional
  contract; no page errors.
- Simulated-player balance runs (not committed), 8 runs per drill at stat
  52/tier 1 up to stat 85/tier 5, with human-like reaction delays. They found
  and fixed an unbeatable goalkeeper, an unreachable endurance bronze, a tackle
  window shorter than human reaction time, an unwinnable strength gold, and a
  too-easy slalom. After tuning, tier 1 medals are reachable at starting
  stats and higher tiers get harder.
- Visual inspection of screenshots at 1100×700, iPhone 13 portrait and
  landscape (normal and focused): title, all creation steps, hub, mentors,
  mentor, every drill, results, trees, player tabs, league, match (pre, live,
  moments), season review, and the homepage card.

Payload, uncompressed: Football Striker 210 KB of game files, 236 KB with
shared runtime files, within D10's 500 KB target. All homepage and game runtime
files total 352 KB.

Not verified: human playtesting of drill feel and season pacing, physical
phones/tablets, Safari, Firefox, hardware gamepads (not claimed for this game),
audible sound, and long multi-season careers beyond the scripted first
transfer. On portrait phones the 640×360 screen is small (about 350 CSS px
wide); the page asks players to turn sideways, and several canvas list buttons
are 30–40 game units tall, which is under 44 CSS px unless the screen is shown
at about 1.1× or larger (landscape fullscreen on most phones).

## Football Striker open world (2026-11-29, later)

Scope: the hub menu replaced by walkable cities (new `world.js`), a daily
clock with energy, money and form, flights, side jobs, shops, the phone apps,
richer match day, height and celebrations, and save version 2. Only Football
Striker files, its tests and docs changed; shared code did not.

Environment: as in the previous section (Node 22.23, Playwright 1.63 with
Chromium 158, `python3 -m http.server`). Firefox still unavailable: untested.

Passed:

- `node --test tests/logic.test.cjs`: 27 tests (4 new): home and league cities,
  one mentor per city, symmetric flights with sensible cost/time; wages, win
  bonus, form, and a missed match still being played and costing reputation
  and form; height trade-offs; 10 XP for replaying a lesson; upgrading a
  version 1 save and rejecting an unknown city.
- `tests/browser.cjs` (Chromium): the rewritten Football Striker flow creates a
  Nigerian striker who starts in Lagos, walks with held keys, moves with a
  synthetic touch joystick, takes a taxi from the phone map, meets the Lagos
  legend on the beach, starts a lesson (energy 100 → 70, time 08:00 → 10:15),
  pauses and restarts it without extra cost, finishes it, sleeps five nights at
  home to Saturday (the home door opens the home dialog every time), plays the
  match through the half-time talk and every key moment to full time, ends on
  week 2 with the match recorded, and reloads. All other games still pass.
- `tests/input-browser.cjs` and `tests/focus-browser.cjs` (Chromium): pass.
- Scripted checks (not committed): all screens on the phone, calendar, mentor
  directory, airport world map and a London → Madrid flight, café, boot shop,
  barber, gym, a boot delivery from pick-up to reward, a hotel night abroad,
  squad training, night lighting at 21:30, and a visual tour of London, Madrid,
  Rio (beach, park, stadium) and Tokyo (park, track, river). No page errors.
  These found and fixed: passers-by stealing the "go home" prompt, the taxi
  list cutting off the beach, low-contrast stadium signs, the objective arrow
  covering the minimap, a clipped objective line, and missing look defaults.
- Headless Chromium at 1280×800, DPR 2: about 60 frames per second while
  walking; generating a city takes about 40 ms.

Payload, uncompressed: Football Striker 328 KB of game files, 354 KB with
shared runtime files (D10 target 500 KB). All homepage and game runtime files:
469 KB.

Not verified: human play of the open world (pace of a week, walking distances,
joystick feel on a real phone), physical devices, Safari, Firefox, sound, and
seasons beyond the first transfer in the open world. The lost-ball quest and
street football were exercised through code paths shared with tested features,
not end to end.

## Device checks still needed

Touch and mobile layouts were tested through desktop browser emulation, not
physical Android/iOS devices. Physical touchscreen feel, hardware gamepads,
Safari/iOS, and audible sound quality still need hands-on checks before calling
all of `PLAN.md`'s device-specific acceptance items complete. These limitations
are not covered by the automated passing results above.

GitHub Pages deployment has not been verified as part of these checks.
The static files, relative paths, `.nojekyll`, and publishing instructions are ready; no service-worker offline cache is included
in this first release.

## Repeat the checks

See `README.md` for setup. Run the built-in logic suite, `tests/browser.cjs` for
Chromium and Firefox integration, and `tests/input-browser.cjs` for Chromium's
input and unavailable-API cases. `tests/focus-browser.cjs` covers responsive
layout, fullscreen, the settings menu, and the fullscreen fallback. For physical playtesting, use the device and
interaction checklist in section 20 of `PLAN.md`.

## Football Striker real names, 640×360 pixels, trees, towns, shops, phone (2026-11-29, latest)

Scope: D16. New files `font.js`, `trees.js`, `shop.js`, `phone.js`,
`treeview.js`, `stores.js`; rewritten `logic.js` (real leagues, clubs, cities,
mentors, save v3), `world.js` (three city sizes, traffic lights, weather),
`game.js` (fixed 640×360 buffer, pixel font, driving, new screens) and art
additions. The asset token moved to `2026-11-29.3` on every page; shared code
did not change.

Environment: Node 22.23, Playwright with Chromium (`SKIP_FIREFOX=1`; Firefox is
not installed here), `python3 -m http.server`.

Passed:

- `node --test tests/logic.test.cjs`: 29 tests. Football Striker's set was
  rewritten for v3 (12 tests): starting players for every country and position,
  real academies (Arsenal U18, Anderlecht U18); 10 leagues × 10 real clubs in
  their own countries' cities, 27 mentors with kits and coaching tips, the
  fan-game notice, real calendar dates; 10- and 18-round double round robins;
  lesson gains (own-country legends and current stars at level 1, foreign
  legends later, a skill point for a first gold); eight trees with unique ids,
  valid prerequisites, at least 110 nodes, star order for moves and energy
  perks; position-restricted moves opening through All-Round; scouting by
  country and club-skill refunds; wages, rent, savings interest, missed matches;
  shops (worn clothes, gear bonuses, phone tiers, cars, restaurant menus by
  country, rent gating for academy players, homes adding energy, bank, agents,
  money formatting); upgrades from v1 and v2 saves with refunds.
- `tests/browser.cjs` (Chromium): every page loads with one token; the Football
  Striker buffer is 640×360 at every responsive size and shown at exactly
  640×360 CSS px on a 1000 px wide page; a Senegalese striker starts at ASC
  Jaraaf U18 in Dakar with welcome messages, walks, uses the touch joystick,
  takes a taxi from the phone map, trains with Sadio Mané (energy 100 → 70,
  08:00 → 10:15), pauses and restarts the drill, buys an espresso (−€2), opens
  the skill trees from the phone, sleeps five nights in the home screen, plays
  Saturday's match to full time and reloads the save. Other games still pass.
- `tests/input-browser.cjs` (Chromium): passes.
- `tests/focus-browser.cjs` (Chromium): all seven viewport sizes with native
  fullscreen pass. It first hung at 320×568: a longer controls hint made the
  settings panel taller than the screen, covering its own summary and the
  fullscreen button. The hint was shortened back to five lines.
- Keyboard on the skill trees: Q / E switch trees, arrows move between nodes
  and the board follows, Space selects (and unlocks a selected node).
- Scripted checks (not committed): every city generates with all 24 required
  doors reachable (towns 111×98 tiles, London 163×99 with four stadiums);
  screenshots of all eleven shop interiors and catalogues, bank, agency, TV
  interview, home, wardrobe, airport with region tabs, museum, stadium dialog,
  city map, calendar (18-week season), league table, phone home screen,
  messages with replies, garage, skill trees (moves and role), night lighting,
  driving out of the home driveway onto the road, and a season end that signs a
  youth player to Flamengo and moves them to Rio de Janeiro. No page errors.
  These found and fixed: a global name clash between scripts, a missing minus
  glyph, the home car park having no driveway, overlapping shop tabs, oversized
  car icons, a label over the home window and the season label (2026/26).
- Headless Chromium at 1280×800, DPR 2: 60 frames per second running through
  London at night; entering London takes about 0.4 s.

Payload, uncompressed: Football Striker 521 KB of game files, 547 KB with shared
runtime files, above D10's 500 KB target because of the real-world data and the
new systems; all homepage and game runtime files: 652 KB.

Not verified: human play (week pacing with shops and driving, readability of the
5×7 font on phones), physical devices, Safari, Firefox, sound, the accuracy of
every club colour and mentor likeness, and long careers across several
transfers.

## Football Striker freer week and playable matches (2026-11-30)

Scope: D17. New `matchplay.js`; `game.js` match, calendar, training and input
changes; tests and docs. Asset token `2026-11-30.1` on every page. Shared code
did not change.

Environment: as above (Chromium only; Firefox not installed).

Passed:

- `node --test tests/logic.test.cjs`: 29 tests (rules unchanged).
- `tests/focus-browser.cjs` and `tests/input-browser.cjs` (Chromium): pass.
- `tests/browser.cjs` (Chromium): the Football Striker flow now kicks off a
  playable match, checks that the arrow keys move your player across the pitch
  and (when you start and take the kick-off) that holding and releasing K
  shoots, then uses "Sim to FT", continues to week 2 with the match and a
  rating recorded, and reloads. Everything else still passes.
- Scripted checks (not committed): screenshots of the pre-match panel, live
  play (joystick, PASS/TACKLE/CALL, SHOOT/SPRINT, skill-move column, radar,
  scoreboard, commentary line), charging a shot, a skill move, a bench player
  coming on at 75' with the earlier score simulated, the result panel, and the
  Match button taking you from the city into a match. Two squad training
  sessions in a row on a Sunday evening: the second is allowed with smaller
  rewards, and finishing it after midnight rolls the clock to Monday 01:00
  with the unplayed Sunday match recorded as missed. No page errors.
- Headless balance simulation (not committed): 12 whole matches per case with
  a simple bot steering your player (chase the ball, run at goal, shoot from
  about 170 units) and all other players on the AI. Equal teams: 1.75–1.00
  goals on average, 1.33 by your player; ten points weaker: 0.42–0.83;
  ten points stronger: 3.58–0.17. Shots about 8–21 a side. Earlier tunings
  found the human far faster than the AI (8 goals a game), opposing keepers
  saving almost everything and teammates feeding only you; speeds, tackling,
  keeper reach and passing preferences were adjusted.

Payload, uncompressed: Football Striker 548 KB of game files, 574 KB with shared
runtime files (over D10's 500 KB target, as noted in D16).

Not verified: how matches feel to a human on a phone (two-thumb play, button
sizes at small scales), Firefox, Safari, physical devices, international
matches played through to the end, and the AI across very different team
ratings beyond the cases above. Gamepad and D-pad directions move your player
in matches (each repeat holds the direction briefly), but this was not checked
with a real controller.

## Football Striker passing and save codes (2026-12-01)

Changes: passing rework in `matchplay.js` (ringed pass target, lead passes,
through balls, lofted passes, receivers meeting the ball, defenders reading
passes, one-twos, pass counts in the rating and result screen); Save code
screen, backups and close-time saving in `game.js`, a phone Settings entry,
styles, tests and docs. Asset token `2026-12-01.1` on every page.

- `node --test tests/logic.test.cjs`: 29 passed.
- `SKIP_FIREFOX=1 node tests/browser.cjs` (Chromium): all checks passed with no
  console errors. The Football Striker flow now also gives your player the
  ball, checks a teammate is ringed, presses Space and checks the pass goes to
  that teammate; opens Save code on the title screen and checks the code; then
  clears the save, pastes the code into a fresh game and checks the career
  (name, week 2, one appearance) comes back.
- Scripted checks (not committed), Chromium: the code copies to the clipboard
  in full (1.7 KB for a new career); a nonsense code is refused; loading over
  another career asks first, then keeps the replaced one, which "Bring back"
  restores; an unreadable save (`{"v":99}`) is kept aside and the title says
  so; with `localStorage` throwing, the title warns and a pasted code still
  loads the career for the session. Screenshots of the Save code screen at
  1280×800 and 844×390 (touch), and of the pass ring, through-ball marker and
  LOB label in a live match.
- Headless simulation (not committed), 60 matches per case, with a "sensible
  player" bot (carries the ball at goal, passes to the ringed teammate when
  closed down, shoots in range, finds space and calls for the ball):
  - Before (previous engine): equal teams 1.27–0.53; ten points weaker
    0.40–1.17; ten points stronger 1.88–0.25.
  - After: equal 1.57–1.15; weaker 0.48–1.63; stronger 1.72–0.45. Your passes
    complete about 85–90% (a passing-only bot: about 50% before, 88–92% after;
    teammates' passes to you lose about 9%, down from 39% in an early version
    of the rework). Ground and through passes about 90–95%; lofted passes
    reach their target almost always once the receiver can chest them down.
  - Opponents still score somewhat more than before against stronger teams.

Not verified: how passing and the ring feel to a human on a phone, copying a
save code inside the Claude app's file viewer (its storage and clipboard rules
are unknown here), Safari and Firefox (no Firefox in this environment),
physical devices, and downloads in sandboxed views (the Save as file button
says to use Copy code if nothing downloads).

## Football Striker crossing drill, take-on and dribbling (2026-12-02)

Changes: new crossing and take-on drills in `drills.js` (now also exported for
Node), close control, knock-ons, cuts and shielding in `matchplay.js`, match
instructions, three new Node tests, docs. Asset token `2026-12-02.1`.

- `node --test tests/logic.test.cjs`: 32 passed. New: a crossing ring that the
  hint shows green is won by a teammate, and a cross that never comes is
  blocked; running straight into a set defender loses the ball, a landed skill
  move gets you through with a shot bonus; in a match the ball follows a
  diagonal run and sprinting knocks it further ahead.
- `SKIP_FIREFOX=1` `tests/browser.cjs`, `tests/focus-browser.cjs` and
  `tests/input-browser.cjs` (Chromium): all passed, no console errors. The
  single-file build also runs from `file://` with no errors.
- Scripted checks (not committed), Chromium: squad training as a left winger
  with the crossing moment and then the take-on forced, from the training
  ground dialog through the drill to the result dialog, with screenshots of
  the intro card, the aim ring with dashed runs, the L/W/F hint and outlined
  delivery button, a cross in flight, a take-on approach, a wrong-footed
  defender and a loose sprint touch. No page errors.
- Headless drill simulations (not committed):
  - Crossing, 40 lessons per case with bots that sweep the ring over the runs
    and cross when it turns green: average 30–46% of the maximum points;
    crossing 0.3 → 0.8 raises it (misses 30 → 3 of 240); harder difficulty
    lowers it; crossing at the penalty spot without aiming scores almost
    nothing. Squad training crosses: 62–83% create a chance.
  - Take-on, 200 tries per case (difficulty 0.3, stats 0.5 unless noted):
    sprinting straight at him 10%; jogging at him 36%; going wide 0% (help
    arrives); approaching and cutting 81–99% depending on stats and
    difficulty (slower: often several cuts); one skill move 61% (76% with
    stats 0.8).
- Headless match simulation, 60 matches per case, "sensible player" bot:
  equal teams 1.42–1.23, ten points weaker 0.75–1.67, ten points stronger
  1.30–0.60 (2026-12-01: 1.57–1.15, 0.48–1.63, 1.72–0.45). A version with
  jockeying defenders and a stronger knock-on penalty dropped equal teams to
  0.50–1.72, so both were taken out or softened.

Not verified: how the drills feel by hand on a phone (two-thumb take-on, the
aim ring by tap), Safari, Firefox and physical devices.

## Football Striker saving to your Claude account (2026-12-02, later)

Changes: save events and a `savedAt` stamp in `game.js`, the account check on
the title screen, `tools/claude-cloud-save.js` and `tools/build-single-file.py`,
docs. Asset token `2026-12-02.2`. Published to the user's claude.ai page
(versions 3 and 4) with the `db` and `user` capabilities.

- `node --test tests/logic.test.cjs`: 32 passed.
- `SKIP_FIREFOX=1 node tests/browser.cjs` (Chromium): all passed, no console
  errors. The focus and input suites were not rerun: the site's layout and
  controls did not change.
- Scripted check (not committed), Chromium, of the claude.ai build wrapped as
  the viewer wraps it, with a stand-in for the viewer's `db` and `user`
  capabilities: a device with a career writes it to the account (1.7 KB,
  compressed); a fresh device with nothing saved loads it from the account;
  walking in the city updates the account copy when the page is hidden; an
  older copy on a device is replaced by the newer account copy and does not
  overwrite it; with browser storage blocked, the career still comes back
  from the account. No page errors.

Not verified: the real claude.ai storage (the account copy only exists once the
user opens the page; the stand-in follows the documented calls), the Claude
mobile app, other people viewing the page (only the owner, or people at
Contributor or above, can write), and Safari and Firefox.

## Football Striker dribbling course (2026-12-02, latest)

Changes: the dribbling lesson drill (`slalom` in `drills.js`), one new Node
test, docs. Asset token `2026-12-02.3`. The claude.ai page was updated.

- `node --test tests/logic.test.cjs`: 33 passed. New: on three seeded
  courses a careful run (steering round poles and through lanes, cutting
  past defenders) earns silver or better and beats sprinting straight up
  the middle by more than five points.
- `SKIP_FIREFOX=1 node tests/browser.cjs` (Chromium): all passed, no console
  errors.
- Scripted check (not committed), Chromium: Mitoma's first lesson from the
  Tokyo mentor through the intro card to a finished course and its result
  (gates, poles, lanes, defenders, time), with screenshots of the poles with
  their arrows, a beaten defender and the pads. No page errors.
- Headless simulation (not committed), 60 runs per case, with a keyboard-like
  bot (holds left or right until roughly lined up, aiming a few pixels off):
  lesson 1 mostly silver or gold (score 0.82–0.84), lesson 3 mostly silver,
  lesson 5 bronze or silver at stats 0.5 and silver at 0.8. A bot that steers
  precisely gets more golds; lanes and the tight weave on lesson 5 are the
  hardest parts.

Not verified: how the course feels by hand on a phone (thumb pads), Safari,
Firefox and physical devices.

## Football Striker skill school and shooting drill (2026-12-02, latest)

Changes: the skill-move lesson (`combo`) and the shooting drill (`shoot`, all
variants) in `drills.js`, two new Node tests, docs. Asset token
`2026-12-02.4`. The claude.ai page was updated.

- `node --test tests/logic.test.cjs`: 35 passed. New: a move landed in the
  gold ring scores in full, while too early, too late and a wrong arrow each
  fail; a placed shot into the top corner scores, one at the keeper is saved,
  a full-power shot at the top of the goal goes over, and a chip beats a
  keeper who rushes out.
- `SKIP_FIREFOX=1 node tests/browser.cjs` (Chromium): all passed, no console
  errors.
- Scripted checks (not committed), Chromium: Ronaldinho's first lesson
  (eight moves landed, screenshots of the timing rings and a perfect move with
  a streak); Kane's finishing lesson and Ronaldo's long-range lesson played by
  keyboard and tap-to-aim (screenshots of the aim ring and shot buttons, a
  rushing keeper, a free kick with the wall). No page errors.
- Headless simulations (not committed). Skill school, 200 runs per case with
  a bot that times the last arrow for the gold ring with random timing error:
  ±0.15 s gives mostly gold or silver; ±0.3 s mostly bronze or silver;
  harder lessons and 4–5 star moves lower it. Shooting, 200 lessons per case
  with a bot that aims near the corners and releases in the green band (chips
  when the keeper rushes out, goes round the wall): goals per shot at stats
  0.5 about 60% (finishing) to 70% (power) and 50–64% (long range) on lesson
  3, 15–27% on lesson 5, and 75–95% on lesson 1; better stats score more. A
  bot shooting at the middle never scores. Real players aim less precisely
  than this bot.

Not verified: how the drills feel by hand on a phone (two-thumb aiming and
holding a shot button, the arrow pads), Safari, Firefox and physical devices.

## Football Striker graphics pass (2026-12-11)

Changes: outlined, cached people in `art.js` and grass grain on turf; ground
textures, baked shadows, cloud shadows, warm light and a vignette in
`world.js`; the stadium, crowd, mown pitch, shadows, ball streak, goal
effects, camera shake and floodlights in `matchplay.js`; docs. Asset token
`2026-12-11.1`. The claude.ai page was updated.

- `node --test tests/logic.test.cjs`: 35 passed.
- `SKIP_FIREFOX=1` `tests/browser.cjs`, `tests/focus-browser.cjs` and
  `tests/input-browser.cjs` (Chromium): all passed, no console errors.
- Scripted checks (not committed), Chromium: screenshots of the city at
  11:00, 17:48 (in rain) and 21:00, a match at 15:00 and at 20:30, a forced
  goal (confetti, bulging net, crowd up), the stands enlarged, and the
  finishing drill. Frame time in headless Chromium at 1280×800: city and a
  night match both a steady 16.7 ms (60 fps). No page errors.

Not verified: frame rate on phones (the crowd is three full-size layers and
the city bakes its shadows when it is built), Safari, Firefox and physical
devices.

### Graphics pass, continued (2026-12-14)

Changes: the title backdrop in `game.js`; the side-on training ground, crowd
strip and real players in the passing drill in `drills.js`; docs. Asset token
`2026-12-14.1`. The claude.ai page was updated.

- `node --test tests/logic.test.cjs`: 35 passed.
- `SKIP_FIREFOX=1 node tests/browser.cjs` (Chromium): all passed, no console
  errors. The focus and input suites were not rerun: page layout and controls
  did not change.
- Scripted checks (not committed), Chromium: screenshots of the title screen
  (before and after moving the right floodlight clear of the Save code
  button) and of the passing, tackling, strength and sprint drills drawn
  through a throwaway harness page (removed afterwards). No page errors.

## Football Striker Joga Bonito (2026-12-14, later)

Changes: the skill-move lesson (`combo` in `drills.js`) and `trickOf`; move
descriptions in `trees.js`, `treeview.js` and the equip list in `game.js`;
the Node test; docs. Asset token `2026-12-14.2`. The claude.ai page was
updated.

- `node --test tests/logic.test.cjs`: 35 passed. Replaced test: the right
  trick in the gold band beats the defender with a perfect; answering before
  he commits, the wrong trick and waiting too long each fail; `trickOf` maps
  moves to tricks. Every one of the 37 moves maps to a trick (checked).
- `SKIP_FIREFOX=1 node tests/browser.cjs` (Chromium): all passed, no console
  errors.
- Scripted check (not committed), Chromium: Ronaldinho's first lesson in Rio
  from the intro card to a gold result (screenshots of a SLIDE tell with the
  defender going to ground, a perfect spin with a streak, and the four trick
  buttons with the player's own moves). No page errors.
- Headless simulation (not committed), 300 lessons per case, a bot that
  answers at the gold band with random timing error and sometimes presses
  the wrong trick: ±0.1 s and no misreads gives gold; ±0.2 s with 5%
  misreads mostly silver or gold on lesson 1 and bronze or silver on lesson 3;
  lesson 5 with ±0.2 s and 10% misreads mostly bronze.

Not verified: how it feels by hand on a phone, Safari, Firefox and physical
devices.

## Football Striker realistic characters (2026-12-14, latest)

Changes: all people sprites in `art.js` (walkers, portraits, runners, keeper,
wall and defender); positions of labels and arrows above heads in
`game.js`, `matchplay.js` and `world.js`; run frames in `drills.js`,
`game.js` and `stores.js`; docs. Asset token `2026-12-14.3`. The claude.ai
page was updated.

- `node --test tests/logic.test.cjs`: 35 passed.
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `focus-browser.cjs` and
  `input-browser.cjs` (Chromium): all passed, no console errors.
- Scripted checks (not committed), Chromium, at 3× zoom: a gallery of every
  haircut, beard, skin tone, hat and outfit in four directions and four walk
  frames; portraits at sizes 1 to 6; the run cycle; keeper ready and diving
  both ways, the wall and the pressing defender. Then in the game: the city,
  a playable match, the sprint, shooting, tackling, strength and Joga Bonito
  drills, the title, the new-career dialog, the player screen, the mentor list
  and a mentor's page. No page errors.

Not verified: how it looks on a phone in the hand, Safari, Firefox and
physical devices.

## Football Striker Joga Bonito without fakes (2026-12-14, latest)

Changes: the skill-move lesson (`combo` in `drills.js`) no longer has
defenders switch their tell; its intro text no longer warns of fakes; docs
(D24 amended). Asset token `2026-12-14.4`. The claude.ai page was updated.

- `node --test tests/logic.test.cjs`: 35 passed.
- `SKIP_FIREFOX=1 node tests/browser.cjs` (Chromium): all passed, no console
  errors.
- Headless simulation (not committed): 200 lessons at the hardest setting
  with no input, 1,600 defenders. The tell each defender shows never changes
  (0 changes, no "He switched!"). The same script on the previous code found
  517 changes.

Not verified: how it feels by hand on a phone, Safari, Firefox and physical
devices.

## Football Striker dribbling courses without poles (2026-12-14)

Changes: the dribbling course (`slalom` in `drills.js`): neither the silk
course (Zidane) nor the quick-feet course (Messi, Mitoma) has a pole section;
open stretches take their place; the pole code, intro line and result count
are gone; medals scale to the course's points. The dribbling-course test's
bot no longer steers round poles, and its title no longer mentions them.
Docs (D21 amended). Asset token `2026-12-14.6`. The claude.ai page was
updated.

- `node --test tests/logic.test.cjs`: 35 passed (a careful run still earns
  silver or better and beats a reckless one).
- `SKIP_FIREFOX=1 node tests/browser.cjs` (Chromium): all passed, no console
  errors.
- Headless simulation (not committed), 100 courses each, with the careful
  bot from the logic test: no poles in either course (the previous code had
  4 per silk course and 8 per quick-feet course). Gold rate: silk 82% (78%
  before), quick-feet 65% (62% to 64% before), the rest mostly silver.
- Scripted screenshots (not committed): both courses in play show gates,
  lanes and defenders, with no poles.

Not verified: how it feels by hand on a phone, Safari, Firefox and physical
devices.

## Football Striker country maps (2026-12-14)

**Changes:**
- New `football-striker/cityart.js`, with country themes, paving patterns,
  the building painter, trees, lamps, street furniture and landmarks.
- `world.js` builds residential blocks, one special district per country,
  park landmarks and verge furniture from the theme.
- `world.js` paints the ground and road markings from the theme.
- Left-hand traffic in England and Japan.
- Local taxi and bus colours.

Docs: D26. Asset token `2026-12-14.7`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 35 passed.
- `SKIP_FIREFOX=1 node tests/browser.cjs` (Chromium): all passed with no
  console errors. This includes the Dakar walk and the taxi rides to the
  mentor, the café, home and the stadium.
- `SKIP_FIREFOX=1 node tests/focus-browser.cjs` and
  `node tests/input-browser.cjs`: passed. Firefox is not installed in this
  container.
- Scripted screenshots (not committed) of the capital or best-known city of
  all 18 countries, plus Girona (a town), Miami (a suburb city), Guadalajara,
  Rosario, Porto and Osaka. Every city generated and drew with no page
  errors. They were checked by eye whole-map and close up: the districts,
  terraces, compounds, the medina, canal rows, eixample corners, suburbs,
  the shrine, the zócalo and the Grand-Place.
- Headless timing (not committed):
  - Generating a city takes 50 to 250 ms; it was 100 to 150 ms before the
    change.
  - Drawing a frame at night takes about 1.0 ms in Tokyo, Rio, London, New
    York and Casablanca, as before (1.0 to 1.3 ms).

**Not verified:** how it looks and runs by hand on a phone, Safari, Firefox
and physical devices.

## Football Striker music list (2026-12-31, latest)

**Changes** (D53): new `music.js` (the user's seven songs, a player for the
player's own audio files kept in IndexedDB, a YouTube search per song); a
Music app on every phone (`phone.js`); Help in two pages with a Music block
(`game.js`); `index.html` loads `music.js`; `source.html` links it. The game
carries no recordings.

Docs: D53, the music contract and its IndexedDB store in
GAME_DEVELOPMENT.md. Asset token `2026-12-31.3`. The claude.ai page was
updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 100 passed (97 before, three new). The
  tests check that:
  - the list holds the seven songs in the user's order with their artists,
    albums and years, and each has a YouTube search link;
  - with a stand-in store and audio element: no file means no sound; a text
    file is refused; files for two songs and one added song play; next and
    previous step round the list, skipping songs without a file; a song's
    end plays the next; previous goes back to the start of a song under
    way; volume is held to 0–1 in tenths; the files and volume are stored
    and found again on a fresh start; removing takes them out;
  - when storage fails it plays for the session and says so; with no store
    and no audio it still loads.
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs` passed.
- Chromium, the debug copy, basic phone and smartphone (screenshots looked
  at, no console errors): Music on the second home page; the list of seven
  with none ready; a song card; "Add your copy" through the real file
  picker with a generated 4 s tone (WAV) played at once (time moving);
  "Find it" asked for `youtube.com/results?search_query=BigXthaPlug%20The%20Largest`
  in a new tab (the page itself could not load from this sandbox, whose
  network does not allow YouTube; later runs stubbed `window.open`); an
  added song of the player's own; pause, next, the song's end playing the
  next; the list's second page; music still playing after closing the phone
  in the city; after a reload both files were still on the list.
- Chromium emulating a Pixel 7 with touch: a tap on "Add your copy" opened
  the file picker; pause and play by tap.
- Help: both pages drawn; the Matches block, before below the screen, shows
  in full on page 2 with Music.
- The single-file builds (plain and `--claude` inside a page body) load
  with no console errors and carry `StrikerMusic` with its seven songs.

Not checked: a real song file (only generated tones); Safari and Firefox;
a phone or tablet in hand; inside claude.ai, whether its frame allows the
file picker, IndexedDB and a new tab (the app falls back to playing for the
session, and says when a tab was refused).

## Football Striker bigger goals and team-mates' finishing (2026-12-31)

**Changes** (D52): `matchplay.js`: the goal is 96 by 30 px (was 76 by 24);
your team-mates on the ball shoot at once at an open goal and take a clear
chance instead of passing (carrying it closer when unmarked and far out),
aim away from the keeper, harder and lower, and within 4 s of your pass the
keeper is slower to their shot; the cross header's keeper delay trimmed;
`GOAL` and `BAR` exported.

Docs: D52, a later-change note on D51, the `GOAL`/`BAR` contract. Asset
token `2026-12-31.2`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 97 passed (94 before, three new). The
  tests check that:
  - the goal is 48 and 30; a shot 44 px from the middle low, or 44 px out at
    27 high, scores; 54 px out goes wide;
  - with the keeper out of the way a team-mate shoots within 12 frames and
    never passes, six times out of six, while you call for the ball; with
    the keeper set and a defender close, he never passes and shoots in at
    least nine of ten tries;
  - a team-mate's shot just after your pass carries the keeper delay, and
    one without your pass does not.
- Headless measurements (not committed), 150 tries each, a team-mate
  130–220 px out with a defender near: keeper out of the way, 150 shots and
  137 goals (before: 112 shots, 101 goals, 5 passes); keeper set, 150 shots,
  8 goals; just after your pass, 150 shots, 48 goals (before, keeper set:
  84 shots, 21 goals, 9 passes). Your shots from the box at random height
  and power: 9% (stats 55) and 11% (stats 80), before 7% and 11%. 24 first
  halves with you standing still: 17–29 goals, before 10–24. 300 staged
  crosses at Crossing 40, 70 and 95: 6%, 7% and 19% goals (D50: 4%, 6%,
  15%).
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs` passed.
- Chromium, the debug copy (screenshots looked at, no console errors): the
  bigger goal in front of you; a team-mate with the keeper out of the way
  scoring at once after your pass, with "Assist!" and the assist counted;
  a free kick 20 metres out in the first-person view, the wider goal behind
  the wall.
- The single-file builds (plain and `--claude` inside a page body) load
  with no console errors.

Not checked: a whole match played by hand; a phone or tablet in hand; the
other side's finishing, which did not change.

## Football Striker team-mates' pace (2026-12-31)

**Changes** (D51): `matchplay.js`: your team-mates are 6% quicker than the
same rating on the other side, run (112% of their pace) to a spot more than
70 px away while your team attacks and at full pace back when it breaks
down, and carry the ball at full pace instead of 86%.

Docs: D51. Asset token `2026-12-31.1`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 94 passed (93 before, one new): with
  you sprinting up the right wing for four seconds, the striker and the far
  winger cover more than 80% of your distance, and every team-mate's pace is
  1.06 times the rating formula while the other side's is 1.
- A headless measurement (not committed), sprinting up the right wing for
  four seconds: before, you went 148 (all stats 55) or 173
  (stats 80) px/s and the forwards 87–126; after, the forwards 87–160 (the
  near winger stays wide, as before).
- 24 first halves with you standing still (not committed): goals 4–18 and
  shots 24–99 before; 7–21 and 32–94 after.
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs` passed.
- Chromium, the debug copy: the CROSS flow from D50 again (wing cross with
  L, a tap on the button, own half refused), no console errors.
- The single-file builds (plain and `--claude` inside a page body) load
  with no console errors.

Not checked: a whole match played by hand; a phone or tablet in hand.

## Football Striker CROSS button in matches (2026-12-30)

**Changes** (D50):
- `matchplay.js`: a CROSS action (touch button, L or C key) with the ball in
  the other half: the team-mate the stick points at in or near the box, or
  the space by the penalty spot, marked by a gold ring (an arrow at the
  screen edge when off the screen); a whipped cross to head height, or a low
  cut-back when close; forwards attack the box when you are wide in their
  final third; a first-time header or volley at goal, which the marking
  defender can win; headed clearances; Crossing and the delivery perks set
  its accuracy.
- `game.js`: the L and C keys, a shorter pre-match card with a CROSS line,
  help text. `trees.js`: the delivery perks' labels.

Docs: D50 and the `StrikerMatch.cross` contract. Asset token `2026-12-30.1`.
The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 93 passed (89 before, four new). The
  tests check that:
  - from the right wing, after the runs, the striker is in the box, CROSS
    plays a whipped ball in the air, arms an assist and counts the cross,
    and at least half of 16 crosses are met first time, each as a shot at
    goal;
  - in your own half CROSS is refused with a hint and you keep the ball,
    it is unlit without the ball, and from near the byline to a team-mate
    close by it is a low cut-back;
  - Crossing 40 < 70 < 95 gives a truer cross, a delivery perk adds to it,
    and it is capped;
  - with nobody up, a centre-back by the penalty spot heads the cross away.
- A headless simulation (not committed): 300 crosses from the right wing in
  a staged attack at each of Crossing 40, 70 and 95 gave 4%, 6% and 15%
  goals.
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs` passed.
- Chromium, a debug copy of the game with a test hook (screenshots looked
  at, no console errors): the pre-match card on a wet day fits above its
  buttons; a Chelsea right winger on the wing with the CROSS button lit and
  the gold arrow pointing at the striker; L crossed it in and the striker
  headed it at goal (saved once, blocked once); a tap on the CROSS button
  from the left wing crossed it and it was headed; in his own half the
  button was dimmed and L gave "Get into their half to cross"; far from the
  box with nobody up, the arrow pointed at the penalty spot.
- The single-file builds (plain and `--claude`, the latter loaded inside a
  page body as claude.ai does) have the cross and load with no console
  errors.

Not checked: a whole match played by hand with crosses (the flows above set
the player on the wing through the test hook); a phone or tablet in hand
(touch was a mouse click on the canvas in Chromium); a gamepad cross (there
is no gamepad button for it).

## Football Striker World Cup and Ballon d'Or night (2026-12-29)

**Changes** (D49):
- `logic.js`: 64 nations (46 new, with regions, ratings and kits); a World
  Cup in the summers of 2030, 2034…; qualifying in the international windows
  of the two seasons before (a group of four, a play-off for third), played
  without you when you are not called up; the 48-team tournament (draw,
  groups, round of 32 to the final, bans, prizes, trophy, Golden Boot,
  Golden Ball, Best Young Player); the Ballon d'Or night after every season
  (30 nominees, the other 29 real players from `people.js`), replacing the
  World Player vote; speeches; `summer`; save checks and the rename of old
  awards. The North and Central America quota is 5, so it can always be
  met after two of its nations are knocked out of your group.
- New `summer.js`: the World Cup screen (your group, all groups, knockout
  rounds, next match, your tournament) and the night (red carpet, hall,
  nominees, reveal, speech; on TV for others).
- `game.js`: the Summer panel on the season review, World Cup matches,
  match labels for qualifiers and the World Cup, result lines, a red card's
  note in internationals ("Sent off" no longer says "banned for 0 club
  matches"), help text.
- `art.js`: 43 new flags.

Docs: D49, plus a "later change" note on D41. Asset token `2026-12-29.5`.
The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 89 passed (78 before, one changed,
  eleven new). The tests check that:
  - World Cups are in 2030, 2034, 2038 with qualifying in the two seasons
    before; hosts are Spain, Portugal and Morocco, then Saudi Arabia, then a
    North or Central American nation; 64 unique nations;
  - qualifiers fill both windows with their labels, then a warm-up
    friendly; a host nation (Spain) plays friendlies; third place gets a
    play-off against a nation from outside the group, and winning it
    qualifies; missed qualifiers and the play-off are played without you;
  - for England, Brazil, Japan, Nigeria and the USA: 48 unique nations, the
    hosts first in groups A to C, every region's quota, your group's
    qualifiers in and the others out;
  - a whole tournament: 16 round-of-32 ties with no repeat of a group, every
    group's top two through and fourth out, eight thirds, a winner and a
    third place; no trophy without playing; the night comes after it;
  - eight matches played and won in the squad give the trophy, the Golden
    Boot, World Cup awards and a prize; a red card bans you from the next
    match, served by letting it pass;
  - the Ballon d'Or list has 30 unique real nominees, none from your club;
    a great season is first, awarded once with +60 reputation; one speech
    only; no nomination for an ordinary season, an academy player or too
    few league matches;
  - the summer outside a World Cup year, a new season clearing it, an
    unfinished World Cup played out; broken `wc`, `wcq` and `gala` dropped
    on load, and the old vote renamed.
- A four-season simulation (not committed): England, called up, qualified
  first in its group, won the 2030 World Cup, the Golden Boot and the Golden
  Ball, and finished first at the Ballon d'Or.
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs` passed.
- Chromium, a debug copy of the game with a test hook (screenshots looked
  at, no console errors):
  - a Chelsea striker in the 2030 summer: the Summer panel, the World Cup
    screen (group, all groups, knockouts), a group match and a round of 16
    match from the World Cup screen with their labels and result lines, the
    tournament won, the review's lines, the red carpet in a Tuxedo, the
    nominees, 3rd and 2nd, the winner on stage with confetti, a speech, and
    the transfer window after it;
  - a player without Call-Up: "Not in the squad", watching one match,
    simulating to the final, the night on TV driven by the keyboard;
  - a qualifier against Switzerland from the international window, with
    "1st in the qualifying group" after it;
  - a sheet of all 64 flags.
- The single-file builds (plain and `--claude`, the latter loaded inside a
  page body as claude.ai does) have `StrikerSummer` and load with no
  console errors.

Not checked: a World Cup played by hand with the controls (matches were
simulated from the pre-match screen); a penalty shoot-out in a World Cup
knockout on screen (the logic is the cup's); screen-reader output.

## Football Striker real managers and players (2026-12-29)

**Changes** (D48):
- New `people.js` (`StrikerPeople`): for each of the 100 first-team clubs,
  the real manager (97; Boavista, New York City FC and Cerezo Osaka get a
  made-up caretaker) and three real attacking players, with positions,
  birth years (0 when unsure) and the names people use for them.
- `logic.js`: the league's scorers are real players (your club's rows show
  two made-up team-mates), old saves renamed with goals kept, a live
  match's named goals credited to their scorers, `yearOf` and `ageIn`.
- `manager.js`, `office.js`: the club's real manager in the office; the
  manager knows the league's players, your club's (not in "my squad") and
  players abroad; real positions and ages in the shortlist; the brief names
  the next opponent's forwards; Claude's rules say it plays the game's
  version of a real manager and say nothing about private lives. The desk
  nameplate shortens long names ("M. Allegri", "van den Brom").
- `matchplay.js`: the other team's forwards carry their names into the
  commentary (shots, cards, offside, goals, penalties).
- `font.js`: dotless ı.

Sources: managers from web searches on 2026-12-29 (league and season pages,
club news), which sometimes disagreed; players from knowledge of mid-2026
squads. Nothing here was checked against an official live source, so some
people will have moved on.

Docs: D48, plus "later change" notes on D41 and D46. Asset token
`2026-12-29.4`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 78 passed (75 before, one rewritten,
  three new). The tests check that:
  - every club has its real manager (name, style, title, age 30–75 or none
    when the birth year is unknown, years at the club), at most five
    caretakers with made-up names, academies' directors made up, and all
    four styles appear;
  - every club has three real players with valid positions, no legend
    among them, adults only, and one player per key in each league;
  - the scorers' table shows Gyökeres and Saka for Arsenal, two team-mates
    for your own club (who also play ST and W in the squad), invented
    names in the U18 league; old saves get the real names with goals kept;
  - a live match's goals go to the named players (a third forward gets a
    row that survives a reload), the rest by share;
  - the office understands "Gyokeres" (no accent), "saka", "Foden",
    "Vinicius", "Jonathan David" (abroad), not "david" alone, and "Haland"
    as the legend; it answers Saka's age and position, Højlund as abroad,
    Palmer as "not in my squad"; the shortlist uses real positions;
    Claude's rules name Xabi Alonso as the game's version of a real
    manager; a suggested signing works for Lautaro and refuses Palmer.
- A data check (not committed): 100 clubs, positions valid, keys unique
  per league and clear of legends and team-mates, every name's characters
  drawable by the pixel font.
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs` passed.
- Chromium, a debug copy of the game with a test hook: the Top scorers
  view of a Chelsea career (Ekitiké, Woltemade, Marmoush, Gyökeres, Šeško
  drawn with their accents; Vidal, a team-mate, for Chelsea); the office
  with Xabi Alonso; nameplates for Napoli (M. Allegri), Twente (van den
  Brom), New York City FC (a caretaker) and Sevilla; typed questions; a
  simulated match against Manchester City with Foden, Semenyo and
  Marmoush named on the pitch, "Marmoush" in the commentary and his goal
  in `out.theirs`; no console errors.
- The single-file builds (plain and `--claude`, the latter loaded inside a
  page body as claude.ai does) load `StrikerPeople` before `StrikerLogic`
  with no console errors.

Not checked: a full season played by hand; the Claude manager on claude.ai
with a real Claude answer (its prompt was checked in the tests).

## Football Striker smarter manager (2026-12-29)

**Changes** (D47):
- `manager.js`: typo reading, this week's talk remembered (`office.ctx`) for
  "why?", "yes", "no", "tell me more" and "he/him", up to two questions per
  message, and direct answers (numbers, trust, "will I start?",
  predictions, comparisons, advice including offers, feelings, the legends,
  a dream club, football knowledge, bragging, apologies); `brief`,
  `brainTurns`, `DECIDE`/`decide`, `tidy` and `notice` for Claude.
- `office.js`: Claude's answers stream into the bubble, a Stop button, the
  "who answers" strip with a switch, and fallbacks to the built-in manager.
- New `tools/claude-manager-brain.js`, included only in the claude.ai build.

Docs: D47, plus "later change" notes on D20 and D46. Asset token
`2026-12-29.3`. The artifact declares `sample` (with `db` and `user`) and
the claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 75 passed (72 before plus 3 new; two
  D46 expectations changed: "Why am I always on the bench?" is now an
  explanation, "Will we win the league?" a prediction). The new tests check
  typos, pronouns, "yes" taking the recommended plan, "why?" naming it,
  "no" withdrawing a transfer request, a broken memory in a save; the
  numbers, starting-place, prediction, comparison, advice (weakest detail
  and a legend who teaches it), feelings (+1 trust once a week), dream club,
  football-knowledge and multi-question answers; and for Claude: the turns
  start and end with the player, hold the facts and the tool rule (or the
  no-tool rule), trim history, the tool makes the same decisions as the
  buttons, refuses unknown decisions and team-mates as signings, `tidy`
  cleans markdown, emoji, curly quotes and other scripts and cuts long
  answers, and `notice` still charges rudeness and keeps a dream club.
- A Node script asked about 60 typed questions of a test career and the
  answers were read by hand; misreadings found that way ("and him?",
  "them" read as a player, "thanks boss", repeated contract facts, trait
  grammar) were fixed.
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs` passed.
- Chromium with a debug copy: on the normal page there is no Claude strip
  and the built-in manager answers two questions in one message, "why?" and
  a misspelt legend. On a copy with a stand-in claude.ai host (a fake
  `sample` that streams canned text and calls the tool): the strip shows,
  the answer streams into the bubble, the prompt has the facts and the
  tool, "Should we press high?" ran `office_decision` and set the plan,
  with the words written before the decision dropped and the markdown,
  emoji and curly quote cleaned; a transfer request showed the confirmation
  buttons without listing the player; Stop cancelled an answer; the switch
  sent the next question to the built-in manager (no Claude call); a usage
  limit and a refusal fell back to the built-in manager with a notice, and
  after the refusal the strip went away. Also an emulated iPhone 13 in
  landscape; no console errors.
- The single-file claude.ai build (`tools/build-single-file.py --claude`)
  loads with no errors and, with the stand-in host, finds Claude ready with
  tools.

**Not tested:** real answers from Claude on claude.ai (the consent prompt,
the answers' quality and speed, usage limits): only the stand-in host was
used here.

## Football Striker manager's office (2026-12-29)

**Changes** (D46):
- New `manager.js` (`StrikerManager`): a made-up manager for every club (an
  academy director for youth players) with a name, face, age, formation and
  one of four styles; 13 topics with follow-up choices; typed questions
  understood from keywords and names (team-mates, the league's scorers,
  clubs, positions, game plans, numbers); answers from the career.
- New `office.js` (`StrikerOffice`): the office screen with the room, the
  manager behind the desk, the talk as chat bubbles, topic buttons, and a
  real text box placed over the canvas by `game.js`.
- `logic.js`: `career.office` (trust, promises of starts, the next match's
  game plan with match effects, season targets with a bonus, tipped
  signings that strengthen the team, transfer requests that make offers
  certain, the armband), `officeAfterMatch`, `officeWindow`, `officeSeason`,
  old saves. `world.js`: the Office building at every training ground.
  `game.js`: the door, the screen, talks and the clubs list returning to
  the office, the plan on the pre-match screen, help text.

Docs: D46, plus "later change" notes on D16 and D33. Asset token
`2026-12-29.2`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 72 passed (64 before plus 8 new). The
  new tests check that:
  - each club keeps one made-up manager and academies have a director; all
    four styles appear and names vary;
  - every topic and every follow-up answers without gaps for an academy
    player, a striker and a centre-back, and the facts (matches, goals,
    rating, injury days, contract end, next opponent) are the career's;
  - 22 typed questions reach the right topic, including names, a club with
    an accent, a negation ("I don't want to leave"), a game plan, a
    position and a number; nonsense gets a nudge; rudeness costs trust;
  - a game plan adds its effects to the next club match only, expires after
    it, and is overruled at low trust;
  - promises: a chance moves a bench player to rotation, a goal earns three
    starts, which are kept; high trust gives a straight promise, low trust a
    no;
  - a tipped signing joins at the window and makes the team 0.6 stronger; a
    transfer request needs a confirmation, costs trust and makes offers
    certain; staying undoes it; contract talks get the manager's word at
    high trust; a new club brings a fresh office;
  - season targets pay at the end (goals, or rating for defenders); the
    armband needs matches and trust, and is lost below 40 trust;
  - old and broken `office` saves load.
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs` passed.
- Chromium screenshots of a debug copy: the Office building and its prompt
  beside the training ground; the office screen; typed questions answered
  after the thinking dots; the game plan, signing shortlist, contract,
  captaincy and More pages; contract talks opened from the office and Back
  returning to the office with the talk kept; keyboard focus on the topic
  buttons; an emulated iPhone 13 in landscape (the text box sits over its
  spot on the canvas); no console errors.

## Football Striker goal celebrations (2026-12-29)

**Changes** (D45):
- New `celebrate.js` (`StrikerCelebrate`): 30 keyframed celebrations (8
  standard, 10 from legends' trees, 12 from the new tree), hand targets
  reached by two-bone IK, the full-screen scene after your goal, a still
  card, and a small preview.
- `art.js`: `player`, a jointed outfield player in your kit and look, painted
  from a pose and cached.
- `trees.js`, `logic.js`: the Celebrate tree (12 celebrations in three rows,
  five perks), celebrations from it in `celebrations`, `celebrationFor` (Mix),
  the perks (stamina, followers, a 15 s speed boost, rating), a `settings`
  field, and old saves' celebrations checked.
- `matchplay.js`: `m.celeb` holds the match still while it plays; a tap or
  Space skips it. `phone.js`: "Goal celebrations: full scene, short card or
  off". `treeview.js`: a preview in each celebration's detail, a picker on
  the Celebrate tab, "Use Mix" on Encore. `game.js`: tap to skip, help text.

Docs: D45, plus "later change" notes on D16, D40 and D43. Asset token
`2026-12-29.1`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 64 passed (61 before plus 3 new), three
  runs in a row. The new tests check that:
  - all 30 celebrations have an animation, none is left over, and each moves;
  - every bone keeps its length at every frame, and the body stays on the
    grass;
  - the shush, salute, cupped ear, heart hands and kissed ball put the hands
    where they belong, and the flips are upside down at their peak and
    standing at the end;
  - every frame of every scene, card and preview draws;
  - the tree has 17 nodes unlocked in order;
  - celebrations join your list and are put on;
  - Mix needs Encore and brings every celebration you have;
  - bad saved values fall back, and the rating and follower perks add up;
  - in a match, your goal starts the scene with your celebration, holds the
    clock and the restart, ends on its own, is skipped by a tap, and is a
    still card with Short or reduced motion and absent with Off;
  - Crowd Fever and Goal Rush apply; and the other side's goals bring no
    scene.
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs`: passed.
- Chromium screenshots (scripts in the scratchpad):
  - all 30 celebrations side by side at their key moment and at three other
    moments;
  - the Celebrate tab with the picker playing;
  - a locked and an unlocked celebration's preview, and Encore and Goal Rush;
  - a legend's celebration in its tree;
  - the phone Settings app;
  - real goals in a match with Moonwalk, Samba dance and Backflip, then a tap
    to skip, the Short card and Off.

  No console errors.
  - Fixes from these: hands meant to touch the face or chest landed short
    (now placed by IK); sleeves blended into the shirt (now outlined); the
    shirt's hem showed through the shorts; Henry's Statue pose and Ronaldo's
    Spin and land now match their descriptions (knees down with arms out; a
    half-turn in the air).
- Single file: 1300 KB (1253 before); the smoke test passed.

## Football Striker legends' skill moves (2026-12-28)

**Changes** (D44):
- `trees.js`, `legends.js`: 15 legend moves, three per legend and none shared
  (ten new: Cheeky Nutmeg, Samba Lob, Glide Turn, Open Up, Machine Chop,
  Step-Over Strike, Iron Shield, Drag and Switch, Velvet Drag, The Pause),
  each with a `trick` and a line saying what it does.
- `matchplay.js`: `legendTouch` (the legend's colour; +8% success and +8% a
  mastery level when that legend is active) and `legendTrick` (15 effects:
  freezes, nutmeg, lob, bridge, glide, shot and pass windows, a chop that
  draws fouls, a shoulder barge, a shield, weaker tackles); the shot and
  pass that use a window; a trail in the legend's colour; coloured match
  buttons; a line under a big popup.
- `logic.js`: a move node unlocked before D44 teaches its new move.
- `drills.js`: every legend move is a lesson trick. `treeview.js`: the
  tree's intro mentions the moves.

Docs: D44, plus a "later change" note on D43. Asset token `2026-12-28.3`.
The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 61 passed (60 before plus 1 new), three
  runs in a row. The new test plays each of the 15 moves in a match with a
  defender in front and checks its own effect: the freeze and weaker
  tackles, the ball through the legs and in the air, the dash round him, the
  glide, the shot window used up by the next shot, the foul trap, the barge,
  the shield, the pass window used up by the next pass, the change of
  direction, the pause; and with Ronaldinho active at mastery 5 the shuffle
  lasts 40% longer. Without the ball nothing happens.
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs`: passed.
- Chromium screenshots (a script in the scratchpad, with dribbling raised so
  every move lands): five legend moves in a real match, before and after,
  with three defenders close; the legend trees' move details and intro. No
  console errors.
  - Fixes from these: the line under the name overlapped it (now drawn
    beneath it); Ronaldo's dark green name was hard to read on the grass (the
    colour is now lightened); the tree's move text was cut off (shortened,
    with the mastery note moved to the tree's intro).
- Single file: 1253 KB (1243 before); the smoke test passed.

## Football Striker legend trees and the darker Specialties screen (2026-12-28)

**Changes** (D43):
- `game.js`: the Specialties screen redrawn in the screenshot's layout (a
  dark list with locks, a detail panel with "Inspired by …", the signature
  move, unlock criteria with current numbers in yellow or mastery, a large
  portrait in grey while locked, and two buttons); the new `legendtree`
  screen with drag, wheel and Q / E; help text; legend moves left out of
  the move counts.
- `treeview.js`: a dark legend mode with a banner, no tabs, item icons on the
  nodes, glyphs for signature upgrades and celebrations, and actions for each
  kind (Equip, Wear, Use it, At home).
- `legends.js`: six rows and 20 unlocks per legend, portrait looks, and the
  signature upgrades (`boosted`); exports `ROWS`, `treeNodes`, `taughtMoves`,
  `celebrations`, `boosted`.
- `trees.js`: a tree per legend (`lg:<id>`), out of `TREE_LIST`; five
  legend-only moves.
- `logic.js`: what each unlock gives, the mastery lock, boot effects applied,
  legend moves in the move pool, `celebrations`.
- `shop.js`: 30 items no shop sells (10 jerseys, 10 more street wear, 5 boots,
  5 memorabilia). `art.js`: jerseys in walker, portrait and icon; five boot
  colours; memorabilia icons. `stores.js`: wardrobe pages and a 15-pair boots
  grid. `drills.js`, `matchplay.js`: tricks for the new moves and upgraded
  signature moves.

Docs: D43, plus "later change" notes on D16 and D42. GAME_DEVELOPMENT.md
notes that D43 adds no save field. Asset token `2026-12-28.2`. The claude.ai
page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 60 passed (57 before plus 3 new). The D42
  test now finds the perks in each legend's tree. The new tests cover these
  points:
  - no Specialty tab in the Skills app; 20 nodes per legend in six named rows
    with all eight kinds; no shop sells a legend item; legend moves stay out
    of the Moves tree;
  - locked until the specialty opens, and "Reach Ronaldinho mastery 2";
  - a jersey goes to the wardrobe with its trim and pattern; a CB can use and
    unequip Samba Shuffle; a celebration is used and listed; the headband;
    boots join the bag and their effect counts once worn; memorabilia adds
    style; Elastico recharges 1.5 s sooner and is 20% stronger;
  - the save check keeps every new unlock and refunds nothing;
  - a jersey's icon draws its colours; every jersey has a trim and pattern;
    15 boot colours;
  - in a match, an upgraded In Behind recharges 1.5 s sooner.
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs`: passed.
- Chromium screenshots (a script in the scratchpad, clicking the real
  buttons): the Specialties screen for an unlocked and four locked legends;
  the tree button opens Ronaldinho's tree, Q / E goes to Henry's, Back returns
  to the Specialties screen on Henry and then to the phone; unlocks of each
  kind and their detail panels; the Skills app has no Specialty tab; the
  wardrobe's tops page and 15 boots; all ten jerseys in four directions, as
  icons and portraits. No console errors.
  - Fixes from these: the blurb and criteria ran into the portrait (the text
    column is now 182 px); the mastery note was cut short (now two lines).
- Single file: 1243 KB (1214 before); the smoke test passed.

## Football Striker free kicks and legends' specialties (2026-12-28)

**Changes** (D42):
- `matchplay.js`:
  - direct free kicks within about 33 m, outside the box: a wall of 2 to 5 at
    9.15 m (`WALL` 115, was 100), four attackers with markers, and the keeper
    shaded to the open side;
  - your free kick: a behind-the-ball view with an aim marker, styles (Curl,
    Driven, and Knuckle and Under from specialties), a power meter with a
    green band, a jumping wall, a keeper who reads it late, and SHORT;
  - their free kicks, with a small panel;
  - the legends' signature moves: Elastico, In Behind (never offside while
    it lasts), Rocket, Crunch and Roulette, and their live badges;
  - exports added: `fkStyle`, `FK_STYLES`, `fkStyles`, `fkDirect`, `fkBand`,
    `freeKick`, `WALL`.
- `legends.js` (new): five legends with challenges, mastery XP and levels,
  effects, live effects, moves and a five-perk tree row each.
- `logic.js`: the save field and its upgrade, challenge counters, mastery
  after matches, specialties opened after matches, trophies and seasons,
  effects, and tree locks.
- `trees.js`, `persona.js`, `psicons.js`, `phone.js`, `game.js`,
  `treeview.js`: the Specialty tree, phrases, five emblems, the Specialty
  app, the Specialties screen, free-kick keys, full-time notes and help.

Docs: D42, plus "later change" notes on D36, D37, D39, D40 and D41.
GAME_DEVELOPMENT.md lists `legends.js` and the new save field. Asset token
`2026-12-28.1`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 57 passed (54 before plus 3 new), three
  runs in a row. The new tests cover these points:
  - free kicks: too far out or in the box is not direct; at 22 m a wall of
    four 9.15 m back, everyone else back too, the keeper on his line to the
    open side; the clock waits; only two styles without a specialty; the
    green band is a band, and a strike in it clears the wall and is on
    target or reaches the keeper; soft and low goes into the wall; PASS takes
    it short; their free kick is lined up and struck;
  - specialties: five legends, three challenges, five levels and five tree
    perks each; locked rows and their reason; two of three challenges is not
    enough; a free-kick goal opens Ronaldinho, makes him active and sends a
    message; mastery levels give the passive, the move and its tier, the
    Under style and the live effect; a league title opens Henry; a mastered
    perk stays when another specialty is active; a locked one cannot be
    active; an older save gets its counts from its trophies;
  - in a match: only the active specialty's move works; Elastico beats the
    man in front and keeps the ball; In Behind speeds you up and you are
    never offside; Crunch wins the ball; Roulette beats everyone close;
    Rocket is a shot;
  - the icon test now also covers the five emblems.
- Free-kick simulations in Node (the real flight, wall and keeper code, 200
  kicks each at the best power ±0.04):
  - curl over the wall at the near post, knuckle and under score about 20 to
    40%; poor choices 0 to 15%; under and driven at the near post hit the
    wall most;
  - their free kicks score about 17%.
  - Fixes from these: the green band first covered the whole meter (every
    power was aimed at the marker), and the curl solver diverged; the first
    balance was too easy (curl at the near post scored 80%), so aim error,
    a power wobble and the keeper's position were added; theirs first scored
    29%.
- Chromium, debug copy, screenshots: our free kick (aim, power, flight, after),
  the Under style, their free kick and its flight; Elastico, the live badge,
  the Rocket cinematic, In Behind, Crunch and Roulette; the full-time notes;
  the phone with the Specialty app and badge; the Specialties screen (active,
  and Henry and Ramos locked); the Specialty tree (open and locked); the
  Persona button. No page errors. Fixes made from them:
  - the wall and keeper are drawn as players with legs, socks and boots, and
    the camera sits lower;
  - the camera cuts to the free kick at once;
  - the level rows wrap to two lines and the locked bars are wider;
  - Ronaldinho's emblem is redrawn; two descriptions are reworded.
- `SKIP_FIREFOX=1 node tests/browser.cjs` failed 2 of 7 runs at "holding and
  releasing K shoots". The cause was already there before D42: a D41 foul on
  you while charging stops the shot. The last commit's match code, run with
  the same inputs in Node, lost the shot to a foul just as often. The check
  now moves the defenders away first; 3 runs after that passed.
  `SKIP_FIREFOX=1 node tests/focus-browser.cjs` and `node
  tests/input-browser.cjs` passed.
- Built single file: 1214 KB, with the new code present. Smoke test: no
  errors.

**Limitations:** checked in headless Chromium and Node only, not on a physical
phone. Free-kick rates come from scripted kicks, not real players. How long a
specialty takes to open and master over a real career is estimated, not
played through.

## Football Striker realism: referee, injuries, weather and awards (2026-12-27)

**Changes** (D41):
- `matchplay.js`:
  - a named referee with a strictness, drawn on the pitch;
  - fouls on you, by you and between other players, with free kicks (wall
    100 px back) and penalties;
  - yellow and red cards (two yellows make a red; a sent-off player leaves);
  - offside on passes to you, with a dashed line and tag;
  - rain (skid, keeper spills, slips, streaks) and heat;
  - match fitness from energy, knocks, injuries and hamstring pulls;
  - a new `off` phase when you are sent off or helped off.
  - Exports added: `offsideAt`, `offsideLine`, `penalty`, `SPOT`.
- `logic.js`:
  - career injuries (six kinds, days out, healing, physio) and bans (red
    cards, every fifth yellow);
  - no penalty for matches missed while injured or banned;
  - ageing at each new season;
  - two invented forwards per club and a top-scorers list;
  - Player of the Month and the season awards, with the World Player of the
    Year vote;
  - the save upgrade fills the new fields.
- `game.js`:
  - the conditions line before kick-off, the sent-off and injured panel, and
    full-time notes for cards and injuries;
  - "Watch from the stands" from the Match button and stadium, with the HUD
    badge, locks while injured and the internationals excuse;
  - the league's Top scorers view;
  - awards on the season review and in the museum's trophy cabinet.
- `phone.js`: the Fitness app shows the injury, a Physio button and your cards.

Docs: D41, plus "later change" notes on D30, D31, D32 and D39.
GAME_DEVELOPMENT.md notes the new save fields. Asset token `2026-12-27.1`. The
claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 54 passed (51 before plus 3 new), three
  runs in a row. The new tests cover these points:
  - injuries: days within range, a lesser knock adds a day, the physio once a
    day for its fee, healing to "Fit again";
  - a match missed injured or banned costs nothing, one missed fit costs 8
    reputation and form;
  - the fifth yellow card bans you for club matches only, and sitting out
    serves it; a straight red bans for two, a second yellow for one, and
    international cards are ignored;
  - a match's card and injury reach the career;
  - ageing at 18 and 33;
  - every club's forwards are listed, with unique surnames, and are never
    credited more than their club scored; you are listed even outside the top
    n;
  - Player of the Month is given when the month turns, once, and not for an
    ordinary month;
  - all four season awards for a great season, none for an ordinary one;
  - older saves gain the new fields, a broken injury is dropped and a ban is
    capped;
  - in a match: rain is never hot and low fitness lowers stamina; a tackle
    from behind is a foul, a booking and a free kick with the wall back; the
    same man again is sent off and leaves; a front-on tackle at walking pace
    is fair; tired legs take a knock and play on; a penalty clears the box,
    keeps the keeper on his line, and he commits as it is struck; offside in
    their half beyond the second-last defender, not when level, behind the
    ball or in your own half; a hamstring pull on empty legs ends your match.
- Headless bot matches (Node, the real match code, a bot that dribbles, passes,
  shoots and tackles), per match:
  - sunny, 60 matches: about 12 fouls, 1.63 yellow and 0.07 red cards; you
    were fouled 2.03 times, gave away 1.95 fouls and were booked 0.3 times,
    with no red cards; about 0.5 penalties; injuries 0.07 and knocks 0.05;
  - on tired legs, 60 matches: injuries 0.08;
  - in rain, 40 matches: about 14 fouls, injuries 0.05 and knocks 0.2.
  - The first version was far too harsh (0.38 red cards and 0.33 injuries for
    you per match, the injuries mostly hamstrings from constant sprinting).
    The foul, card and hamstring chances were lowered until the rates above.
- Penalties, in scripted batches: a firm placed kick scored about 74%, a full-power one
  about 48%, theirs about 71%. Two fixes came from this: the keeper now
  guesses as the kick is struck (at first he saved almost everything from 12
  yards), and penalties rise less (full power went over the bar every time).
- Offside, 20 each: passes to an offside you were flagged every time; onside
  passes were received every time.
- Whole seasons in Node: a youth season (14 league goals won the under-18
  Golden Boot and Young Player, a ban served mid-season, "Growing stronger" at
  the next season) and a pro season (24 goals against a top rival's 31, Young
  Player of the Season, 14th in the world vote, two Player of the Month
  awards).
- Chromium, debug copy, screenshots: the conditions line in the rain; rain
  streaks and splashes; your penalty with the box cleared and the aiming hint;
  the kick and the keeper's dive; their penalty in the rain; the referee
  holding up a red card; card counts on the scoreboard; the offside line and
  tag; the sent-off and injured panels; full-time notes; the HUD injury badge
  and Match button; the "Watch from the stands" dialog and its result (no
  reputation lost, the next fixture played without you); the Fitness app with
  the physio; the
  Top scorers view and the table; the season review with four awards; the
  trophy cabinet. No page errors. Fixes made from them:
  - the full-time notes have more room;
  - award names drop the league name (it is already on the screen), so long
    ones are no longer cut off;
  - rival surnames are unique within a league;
  - the Top scorers button no longer covers the column headings.
- A free kick from Draw the Foul now places the wall at once, as the existing
  skill-move test expects.
- Built single file: 1156 KB, with the new code present. Smoke test: no
  errors.
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs` all passed, with
  no console errors, once the local server was running.

**Limitations:** checked in headless Chromium and Node only, not on a physical
phone. Rates come from a bot, not real players, who may sprint, tackle and get
tired differently. Rain and heat follow the in-game weather, so a given match
day was not tested in every city.

## Football Striker special-shot cinematics (2026-12-20)

**Changes:**
- New `cinematics.js` (D40, `StrikerCine`): a 2.3 s full-screen scene for each
  special shot. It opens with a white flash, letterbox bars and a cut-in (trait
  colour band, portrait, icon, surname and the shot's name). Then comes a scene
  of its own: Power Shot side on with a fire trail; Curve Shot from behind,
  bending into the top corner at a night game; Chip Shot in slow motion over a
  leaping keeper at sunset; Knuckleball from the keeper's eyes. Every frame is
  drawn from the elapsed time alone.
- `matchplay.js`: special shots set `m.cine` after the strike instead of the
  big popup. `update()` holds the whole match while it plays. Added
  `skipCine()` (exported); `action()` skips; specials and skill moves are
  refused while it plays. With reduced motion it is a still 1.1 s card.
- `game.js`: a tap anywhere on the board skips it. `index.html` loads the new
  file and `source.html` links it.

Docs: D40, plus "later change" notes on D35 (which still stands for skill
moves) and D37. Asset token `2026-12-20.4`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 51 passed (50 before plus 1 new), three
  runs in a row. The new test covers these points:
  - the shot is struck before the scene;
  - 30 frames of updates during it move nothing (ball, clock and speed are
    unchanged), and a special or skill move is refused;
  - it ends on its own with the whoosh, fanfare and strike sounds, then the
    ball flies on;
  - a press in the first 0.25 s does not skip it; `action()` after that skips
    to the last 0.2 s, and it is gone 14 frames later;
  - the reduced-motion card lasts 1.1 s with only the fanfare;
  - skill-move specials have no scene;
  - every scene, moving and still, draws at every 0.05 s into a stub context
    without throwing.
- Chromium, debug copy:
  - Screenshots of all four scenes at ten moments each, with the game loop
    held so the times are exact. They show the flash, the cut-in sliding in,
    the name slamming in, each scene's beats (run-up, strike, fire trail;
    straight line, bend and late dive; charge, leap and float; swerve, ghosts
    and gloves) and the flash out to the pitch.
  - Fixes made from them:
    - the name no longer overlaps the icon;
    - the curve and chip keepers are larger (the chip keeper was hidden under
      the letterbox);
    - Power Shot uses the drawn-back and strike poses;
    - the curve ends inside the post;
    - the curve and chip balls start above the bottom bar.
  - The reduced-motion card is static, with no bars.
  - Skips: a tap on the board, Space, J and Enter each ended the scene, with
    play live and the ball moved about 155 px afterwards. The number key 1
    fired the Knuckleball and started its scene. No page errors.
- Built single file: 1116 KB, and `StrikerCine` with all four scenes is
  present. Smoke test: no errors; 48 playstyles load in the wrapped page.
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs` all passed on the
  first run, with no console errors.

**Limitations:** checked in headless Chromium only, not on a physical phone.
Scene frame rate was not measured on a slow device. The scene's look does not
depend on how the real shot ends, by design (it stops before the ball
arrives).

## Football Striker skill-move playstyles (2026-12-20)

**Changes:**
- `persona.js` (D39): 12 new skill-move specials, two per trait (Panna, Knock
  and Run, Wall Pass, No-Look Pass, Hold-Up Play, Draw the Foul, Up and Over,
  Samba Feet, Shoulder Barge, Bulldozer, Round the Keeper, In the Zone), so
  each trait has eight playstyles. Each kind has its own level wording.
- `matchplay.js`: `special()` sends non-shot kinds to a new `trick()`. Added:
  a ball "only for" window (`safeT`, `safeFor`), timed effects with a ring
  round your player, the In the Zone slow-down and blue wash, a free kick from
  Draw the Foul, and the off-ball Shoulder Barge button rule.
- `psicons.js`: 12 new icons (48 in all). `game.js`: Persona list rows of
  21 px to fit eight, and new help text.

Docs: D39, plus "later change" notes on D37 and D38. Asset token
`2026-12-20.3`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 50 passed (49 before plus 1 new).
  - Updated: eight playstyles a trait, 16 specials with two skill-move
    specials a trait, and an icon for each of the 48.
  - New test: matchplay loaded with a fixed random number, so every roll is
    certain. It covers all twelve specials: refusals cost no recharge (no
    defender, no team-mate, keeper too far, barge too far or with the ball,
    Bulldozer without it); Panna's ball cannot be taken by a defender on its
    path; the Wall Pass returns to you; Draw the Foul gives a free kick with
    the tackler 70 px back; Up and Over beats the two men in front but not
    the one beside you; Round the Keeper puts him down for 1.3 s; In the Zone
    runs their clock at half speed and a shot ends it.
  - Passed 5 times in a row.
- Headless trials (40 each, real random numbers): Panna, Knock and Run, Hold-Up
  Play, Up and Over, Bulldozer and In the Zone 40/40. Draw the Foul won a free
  kick 40/40, Shoulder Barge 39/40. The Wall Pass return and the No-Look pass
  reached their player 40/40. Round the Keeper scored 40/40, against 21/40 for
  the same run without it.
- Bot matches (4–6 per row, 70-rated sides):
  - no playstyles about 7.5–8 goals;
  - the first Bulldozer took Workhorse to 16–24 goals, so it was cut (see
    D39); Workhorse with its specials is now 11.3 against 10.75 without;
  - Workhorse + Rebel still about 21–22, but the same bot with only the Fake
    Shot tree move and no specials also scored 21, so that is an existing
    stacking issue, not the new specials;
  - the other pairs ran 2.5–10.75. The bot plays its pass specials near
    goal, which lowers the Team Player numbers.
- Chromium, debug copy:
  - Persona screen for all six traits with a new special selected: eight rows
    fit above the persona panel; detail panel text fits in three lines per
    level.
  - Match: five special buttons (Flick, Samba, Power, Round, Zone) with icons;
    Up and Over flicked the ball over two defenders ("Over 2 of them"); In the
    Zone showed its wash and a "10s" recharge; Round the Keeper put the keeper
    down; the Shoulder Barge button lit up without the ball while an opponent
    had it, and the barge won the ball; Draw the Foul gave "Free kick!" with
    the ball at your feet. No page errors.
  - The small note popup now sits above the special's big name, not over it.
- Built single file: 1091 KB. Smoke test: no errors; 48 playstyles load in the
  wrapped page.
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs` all passed on the
  first run, with no console errors.

**Limits:** the twelve were tuned with headless trials and a simple bot, not
with real players. Big popups from specials used within two seconds of each
other still overlap, as other popups already do. No physical-device test.

## Football Striker playstyle icons (2026-12-20)

**Changes:**
- New `football-striker/psicons.js` (D38): 36 original 16×16 pixel icons, one
  per playstyle, in trait colours, with a greyed state.
- `game.js`: icons in the Persona list and at 2× in the detail panel.
- `matchplay.js`: icons on the special-shot buttons (greyed with the seconds
  left while recharging) and on the live playstyle chips.
- `index.html` (script after `art.js`) and `source.html`.

Docs: D38, development guide file link. Asset token `2026-12-20.2`. The
claude.ai page was updated.

**Checks:**
- Icon review: an authoring script rendered all 36 on one sheet at 8×, 2× and
  1×, on light and dark backgrounds. Seven were redrawn after review: Quick
  Step's boot, Long Legs, Chip Shot, Curve Shot, Long Ball, Long Ranger and
  Late Show.
- `node --test tests/logic.test.cjs`: 49 passed (48 before plus 1 new). The new
  test checks:
  - every playstyle has exactly one icon of 16 × 16 palette letters, with at
    least 40 painted pixels, and no two icons are the same;
  - drawing uses the trait colour, greyed icons are colourless, and an unknown
    id draws nothing.
- Chromium, debug copy:
  - Persona screen for all six traits, with Ice Cold Core and Showman Side and
    some playstyles learned: icons beside every name, greyed where not learned,
    and the 2× icon on a tinted tile in the detail panel (Power Shot, Curve
    Shot).
  - Match: the Knuckleball and Power Shot buttons show their icons. After
    firing Power Shot its button showed a greyed icon with "6s". The
    "Against the World" and "Giant Killer" chips showed their fist and
    slingshot icons. No page errors.
- Built single file: 1071 KB. Smoke test: no errors. `StrikerPsIcons` loads
  with 36 icons in the wrapped page.
- `SKIP_FIREFOX=1 node tests/browser.cjs`:
  - the first run failed once at "holding and releasing K shoots" (0 shots, so
    the player seems to have lost the ball while charging);
  - the next two runs passed with no console errors;
  - this round changed only drawing code, so it looks like an existing random
    tackle in that step.
- `SKIP_FIREFOX=1 node tests/focus-browser.cjs` and `node tests/input-browser.cjs`:
  passed.

**Limitations:**
- How readable the icons are at 1× was judged on screenshots, not on a phone.
- The flaky shooting step in `tests/browser.cjs` is noted but not fixed.
- Firefox was skipped.

## Football Striker football playstyles and special shots (2026-12-20)

**Changes:**
- `persona.js`: 36 football-ability playstyles replace D36's 24 (six per trait).
  Four are special shots. Retired ids are refunded in save repair.
- `matchplay.js`: new effect hooks and the four special shots, with keepers
  late against them. Live pace boosts now apply mid-match.
- `game.js`: Persona screen list and detail panel; special buttons and keys in
  matches; one Help line.

Docs: D37 (and a supersede note on D36), development guide save note. Asset
token `2026-12-20.1`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 48 passed (47 before plus 1 new). The
  persona tests now use the new ids, Poacher Lv3 adds +0.2 per goal, and each
  trait has 6 playstyles. New checks:
  - a retired playstyle refunds its 1 + 2 PP;
  - `specials()` lists only active special shots, and they sleep when their
    trait leaves the top two;
  - in a match, the special button does nothing without the playstyle;
  - Power Shot Lv3 leaves at exactly 1.5× this player's full-power shot speed,
    with a 6 s recharge, and refuses while recharging;
  - Curve Shot sets off wide of the post, bends back more than 10 px and goes
    in (passed 30 runs out of 30 with real randomness);
  - Speedster Lv3 is more than 15% faster from kick-off;
  - Shot Blocker and Bruiser reach the match effects.
- Headless shot simulator (no defenders, keeper only, 120 shots per spot):

  | Shot | Box | Edge | Long | Tight angle |
  | --- | --- | --- | --- | --- |
  | Normal, 65 stats | 56% (keeper rushes out) | 0% | 0% | 24% |
  | Power Lv1, 65 stats | 15% | 14% | 13% | 28% |
  | Power Lv3, 75 stats | 25% | 47% | 53% | 12% |
  | Curve Lv1, 65 stats | 27% | 55% | 37% | 21% |
  | Chip Lv1, 65 stats | 57% (keeper rushes out) | 3% | 0% | 0% |
  | Knuckle Lv1, 65 stats | 8% | 27% | 48% | 12% |

  Many Power and Knuckleball shots are parried rather than held.
- Bot matches (a bot that runs at goal and shoots; 6–8 matches each):
  - no playstyles: 7.7 goals a match;
  - each trait's full Lv3 set: 5.9–11.9;
  - Workhorse stacked most, so Bruiser was trimmed.

  No errors in about 60 full matches.
- Chromium, debug copy:
  - **Persona screen, driven by canvas clicks:**
    - 7 Rebel and 3 Showman points;
    - Speedster to Lv3 and Knuckleball learned (toast: "its button appears
      with your skill moves in matches");
    - Curve Shot Lv1, with the Side cap shown on the button;
    - every trait's list and detail panel looked at.
  - **Match:**
    - Knuckle and Curler sit first in the skill column, showing READY;
    - speed 147 with tapPower 0.18;
    - the Knuckleball button fired a wobbling shot with a 10 s recharge;
    - key 2 fired the Curve Shot, a curl of −154 px/s².
  - **The D36 flow rerun:** urge embraced, Ice Cold overtaking Showman, live
    Against the World, "Lift them" switching on Half-Time Speech, Rallying Cry
    and Mutiny at 85', and full-time persona amounts. No page errors.
- `SKIP_FIREFOX=1 node tests/browser.cjs`: all browser checks passed, no
  console errors.
- `SKIP_FIREFOX=1 node tests/focus-browser.cjs` and `node tests/input-browser.cjs`:
  passed.
- Single-file build: 1052 KB. Smoke test: no errors. The built page has 6
  traits and 36 playstyles.

**Limitations:**
- The shot rates come from a keeper-only simulator. Defenders, rebounds and the
  player's own choices will move them in real matches.
- The bot-match totals use a simple bot, not human play.
- Firefox was skipped, as in earlier rounds.
- No physical device was used.

## Football Striker personality traits and playstyles (2026-12-19)

**Changes:**
- New `football-striker/persona.js` (D36).
- Wired into `logic.js` (effects, ratings, PP at level-ups, instinct from
  matches, lessons and side games, urges, fresh start, save repair).
- `matchplay.js`: live playstyles, chips, the "Lift them" talk and a
  skill-move count.
- `game.js`: Persona screen, half-time and full-time cards, lesson result,
  side-game dialog, Help.
- `phone.js`: Persona app and badge, tagged replies, persona reactions.
- `index.html` and `source.html`.

Docs: D36, development guide save note and file link. Asset token
`2026-12-19.1`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 47 passed (45 before plus 2 new), covering:
  - Core level 3 and Side level 1 caps, and ties going to the first to reach;
  - the 4/7-point needs, and dormant levels after rank changes;
  - live effects following the score;
  - signatures (Gunslinger), clashes and volatile ratings;
  - Poacher +0.35 per goal;
  - instinct amounts, urges (at most 3, with a full meter waiting), embrace
    and let go;
  - Workhorse from lessons and side-game traits;
  - PP per level, urges in a real `finishMatch`;
  - fresh start refund and fee;
  - older saves (2 + 1 PP per level) and repair of odd persona values;
  - text for every playstyle and pair.
- Simulated 60 matches with typical stats: 10 urges (Team Player 3, Showman 2,
  Rebel 2, others 1). An earlier tuning gave 40, which was cut to about a third.
- Chromium, debug copy (rerun on the final code):
  - **Persona screen:** empty, Rebel Core with Showman Side, Side cap message,
    an urge embraced, Ice Cold overtaking Showman (Silk shown asleep), and a
    Showman–Workhorse clash. All of it was driven by canvas clicks.
  - **Keyboard:** Down, Right, Enter put a point into Rebel and announced the
    new Core.
  - **Match:**
    - Against the World switched on when a goal down (shot steadiness
      +0.04 at Side level 1).
    - The half-time card showed four talks; "Lift them" switched on Half-Time
      Speech.
    - At 85' Rallying Cry and the Mutiny signature joined, shown as top-right
      chips with one combined popup.
    - The full-time card showed "+1 PP". Its urge line was seen with the
      earlier tuning. In the final run, 11 Team Player instinct left the
      primed meter at 91, so no urge.
  - **Phone:**
    - The Persona app and badge appear.
    - The manager's "You ignored my instructions again today." arrived.
    - Replying "I won us the game" gave Rebel instinct +12 and +1 form.
  - No page errors.
- Found and fixed during these checks:
  - **Reactions never fired:** the phone's day roll barely moves between
    matches (about 0.34–0.48 all season), so persona reactions now use their
    own hashed roll (35.5% over three simulated seasons).
  - **Popups overlapped:** popups for playstyles switching on together
    overlapped, so they are merged into one.
  - **Clipped text:** blurbs, the instinct line and lock messages were cut off
    and have been shortened.
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs`: passed.
- Single-file build (1038 KB) and smoke check: no errors.
  `StrikerLogic.PE` in the built page has 6 traits and 24 playstyles.

## Football Striker skill moves back to normal (2026-12-18)

**Changes:** the 2026-12-17 skill move clips are undone (D35).
`football-striker/skills.js` is deleted. `art.js`, `matchplay.js`,
`drills.js`, `index.html` and `tests/logic.test.cjs` match commit 18ffa8d
(`git diff 18ffa8d -- football-striker tests` is empty).

Docs: D35 (D34 is marked withdrawn). Asset token `2026-12-18.1`, so
browsers do not keep the 2026-12-17 files. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 45 passed, the same set as the contract
  talks release. The three clip tests went with the clips.
- `SKIP_FIREFOX=1 node tests/browser.cjs`, `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs`: passed.
- Single-file build and smoke check: no errors, and no `StrikerSkills` in the
  page.
- A Chromium match: step over, elastico and roulette were played from the
  skill buttons' code path with no page errors.

## Football Striker realistic skill moves (2026-12-17, withdrawn 2026-12-18)

**Changes:** new `football-striker/skills.js`; `art.js`, `matchplay.js`,
`drills.js` and `index.html`.
- All 37 skill moves are clips of a jointed player (two-bone IK legs) and a
  simulated ball (gravity, bounce, friction, spin), drawn with the new
  `StrikerArt.athlete`.
- They play in matches (16 directions, mirrored by the stick), in the
  take-on drill and in Joga Bonito.

Docs: D34. Asset token `2026-12-17.1`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 48 passed. Three tests are new:
  - **Every clip.** There is one clip for each move. It lasts 0.5–1.2 s, with
    no leg stretched past its length, planted feet still (under 1.6 px), hips
    above 6, feet and ball never below the grass, and the ball under control at
    the end (or sent on, for a flick). A rebuilt clip is identical, and a
    mirrored elastico ends on the other side.
  - **In a match.** A landed step over keeps the ball with him, the marker
    bites and he keeps it. A rainbow lifts the ball over 20 px. A failed
    elastico loses the ball with nobody biting. The marker never comes within
    10.5 px during a move.
  - **Take-on.** The step over clip plays, the defender bites and you are
    through.

  The older take-on test (moves without clips) still passes.
- A lint script over every clip, with the frames at 30 fps, reports:
  - leg overreach: at most 0.1 px;
  - hips: no lower than 7.5 except brief feint dips;
  - feet: never through the ball;
  - shins: brushing the ball by under 1.9 px in a few spins and turns.
- Contact sheets of 12 moves (frames at 4–5×) and in-match strips of 8 moves
  against a marker (step over, elastico, Cruyff, nutmeg, rainbow, tornado,
  flick up volley, failed elastico and roulette) were checked by eye. Both
  drills were driven in Chromium with no page errors.
- `SKIP_FIREFOX=1 node tests/browser.cjs`: passed twice in a row. One run
  straight after the local server started failed one equality check; it did
  not repeat, and the suite also passed on the previous commit.
  `SKIP_FIREFOX=1 node tests/focus-browser.cjs` and
  `node tests/input-browser.cjs`: passed.
- Single-file build and smoke check: no errors.

## Football Striker contract talks (2026-12-16)

**Changes:** `football-striker/logic.js`, `game.js` and `stores.js`.
- Contracts with a wage and an end season; talks with any club (or your own)
  at any time, with counter-offers, patience and hidden limits; agreed moves
  happen at once in a window, at the next mid-season window, or in the summer.
- Clubs list (interested clubs and every league), talks screen, offer cards
  with the wage and a Negotiate button, the agreed move on the season review,
  buttons on the Transfers screen and at the agency, and a help line.

Docs: D33. Asset token `2026-12-16.2`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 45 passed. The new test gives an academy
  player clubs interested in week 1, sorted by level and size, with interest
  that holds for the week; a demand 60% above the offer costs patience and
  gets a better offer within the club's limit; a demand within it is accepted;
  the deal waits for week 6, closes other talks, then moves the player at the
  start of that week with the agreed wage and end season (2), and the new
  league picks up at the week's first round. Pushing too hard ends talks (that
  club then says no); a renewal pays its bonus, sets the new wage and allows
  one a season; at week 10 a deal moves at once, at week 12 it waits for the
  summer and can be called off; an expired contract is extended at the start
  of a season; an older save keeps its old wage. The existing wage test (an
  academy allowance of 300, a top club paying over ten times as much, payday
  arithmetic) still passes.
- A Node run of four seasons for six careers (England, Brazil, Japan, USA,
  Nigeria, Spain), with random talks and demands on a quarter of the weeks and
  every week saved and read back through `validate`: 23 moves at once or at
  the window, 29 deals agreed, 13 summer moves, 32 talks broken off, 2
  renewals; the contract always matched the club and no errors.
- `SKIP_FIREFOX=1 node tests/browser.cjs` (Chromium): all passed with no
  console errors, before and after the token bump. `SKIP_FIREFOX=1 node
  tests/focus-browser.cjs` and `node tests/input-browser.cjs`: passed.
  Firefox is not installed in this container.
- The claude.ai build (1002 KB) passed the smoke run with no errors.
- Scripted runs on a debug build, not committed, clicking the canvas. At West
  Ham in week 3: Transfers showed the contract line and "Talk to any club";
  the list showed the renewal first and MLS and Eredivisie clubs keen; the
  Premier League page showed the big clubs "Not ready yet" with Talk disabled.
  Talks with Seattle Sounders: eight + presses and a counter-offer moved
  their wage from €1,950 to €2,350 and cost a heart; accepting agreed a move
  for week 10. Playing on to the Saturday of week 9 and finishing the match
  moved the player to Seattle ("The window is open: you are a Seattle
  Sounders player!") with the agreed wage. A renewal at West Ham, in an earlier
  run, raised the wage from €2,250 to €4,350. At Nantes in week 10 with an agent, the talks screen
  showed the agent's estimate and five hearts, and accepting moved the player
  to Nantes at once. A Real Sociedad player's summer deal showed on the
  clubs screen and the season review; Join moved them to Bilbao. A Brazilian
  academy player's season review showed three offers with wages and "All 4
  offers and talks", which opened the list with the offers first. Back from
  a list opened at the agency returned to the agency. The help page and agency were
  checked by eye. No page errors.

**Not verified:** a whole season of talks played by hand, on a phone, Safari,
Firefox and physical devices.

## Football Striker Champions League (2026-12-16, later)

**Changes:** `football-striker/logic.js`, `game.js` and `phone.js`.
- A continental competition for professional clubs: the Champions League in
  Europe, the Copa Libertadores, the CONCACAF Champions Cup and the AFC
  Champions League Elite elsewhere.
- Qualification from the top of last season's table; a league phase, groups or
  a seeded knockout draw, then two-legged (or one-off) knockouts and a final.
- Matches on Tuesday or Wednesday, moving that week's midweek league match to
  Thursday or Friday. Champions app, competition screen, calendar, match
  screens, news, help and season review.

Docs: D32. Asset token `2026-12-16.1`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 44 passed. Two new tests check the
  Champions League's 18 clubs (3, 3, 3, 3, 2, 2, 2 by country), its weeks
  (3, 4, 6, 7, 9, 10, 11, 14, 15, 16, 17), clear of cup ties and internationals;
  that each club's six league-phase opponents are all different, two from each
  pot, three at home, once a matchday; winning the league phase and every
  knockout tie on penalties after 1–1 legs gives 'qualified', 'through',
  'through', 'won' and the trophy; the top three and the holders go into next
  season's; Aston Villa are not in it and get a message saying top 3. They also
  check the Libertadores groups (home and away), the Champions Cup's seeded
  round of 16 and weeks, the AFC's one-off knockouts, a missed match (8
  reputation, 15 form), every matchday played by the end of the season, a move
  to MLS mid-season (weeks gone played), a move to Inter in a week with its
  cup tie (rested for the midweek league match), and an older save at week 6
  (fitted around its cup, weeks gone played with no penalty) or after the
  season (none).
- Whole seasons simulated in Node for Manchester City, Aston Villa, Real
  Madrid, Flamengo, Inter Miami and Vissel Kobe, winning every continental
  match in some: knockouts, aggregates and penalties resolved, a winner every
  time, next season's draw built from the final table.
- `SKIP_FIREFOX=1 node tests/browser.cjs` (Chromium): all passed with no
  console errors. `SKIP_FIREFOX=1 node tests/focus-browser.cjs` and
  `node tests/input-browser.cjs`: passed. Firefox is not installed in this
  container.
- Scripted runs on a debug build, not committed. At Manchester City the
  Champions League window opened on Tuesday of week 3 ("Champions League
  matchday 1: play it today or tomorrow"); a 3–1 win gave "3rd in the league
  phase. League match on Thursday or Friday."; Wednesday had no match and
  Thursday opened the midweek league match. Sleeping through the Wednesday of
  a quarter-final second leg played it without you. This first run showed
  that sleeping from Saturday to Sunday, after the weekend match had moved the
  season on a week, played the next week's matchday early; fixed, and the run
  repeated. The league phase table, the knockout bracket (Champions League,
  Libertadores, a won Champions Cup), groups, a club not in it, the calendar,
  the match intro and full time, the phone, the news, the help page and the
  season review were checked by eye. No page errors.

**Not verified:** playing a whole continental run by hand, on a phone, Safari,
Firefox and physical devices.

## Football Striker cup (2026-12-16)

**Changes:** `football-striker/logic.js`, `game.js` and `phone.js`.
- A knockout cup every season: 16 clubs (the league and six real outside
  clubs) in league countries, an 8-team U18 cup for youth players.
- Open draw each round, single ties on Thursday or Friday, penalties if level.
- Cup app, cup screen, calendar marks, match intro and full time, news and
  season review lines.

Docs: D31. Asset token `2026-12-15.5`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 42 passed. New tests check cup sizes,
  names and outside clubs rated below the league; ties in weeks 2, 8, 12 and
  18 in England, missing international weeks; 300 shootouts that never end
  level; Rotation in place of Bench for cup ties; winning four ties on
  penalties gives the trophy "FA Cup 2026/27" and status Winners; missing a
  tie costs 8 reputation and 15 form; the week moving on finishes the cup;
  cup-tied after playing and moving, a fresh Coppa Italia from week 10 if not;
  old saves get a cup from week 6, or none at week 17.
- A whole simulated season in Node (England): four ties, the trophy, 40
  appearances, the season ending after week 18, every round with results.
- `SKIP_FIREFOX=1 node tests/browser.cjs` (Chromium): all passed with no
  console errors. `SKIP_FIREFOX=1 node tests/focus-browser.cjs` and
  `node tests/input-browser.cjs`: passed. Firefox is not installed in this
  container.
- Scripted runs on a debug build, not committed: at Aston Villa the cup window
  opened on Thursday of week 2 ("FA Cup round of 16: play it today or
  tomorrow"); a 1–1 lost 5–6 on penalties showed "Out of the FA Cup" and an
  inbox message. A youth season in Brazil won through the rules gave the
  trophies "Brazil U18 Cup 2026/27" and "Brazil · U18 League 2026/27". The
  bracket, full time, calendar, match intro, phone, news and season review
  were checked by eye. No page errors.

**Not verified:** playing a whole cup run by hand, on a phone, Safari,
Firefox and physical devices.

## Football Striker two matches a week (2026-12-15, latest)

**Changes:** `football-striker/logic.js`, `game.js` and `phone.js`.
- A midweek match (Tuesday or Wednesday) and a weekend match (Saturday or
  Sunday) every week; internationals on Thursday.
- Leagues play each pair four times: 36 rounds in 18 weeks, 20 in 10 for the
  under-18 league.
- Older saves gain midweek rounds for the rest of the season.

Docs: D30. Asset token `2026-12-15.4`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 40 passed. The season test now plays
  a midweek and a weekend match each week, checks that each pair meets four
  times with two home games each, and that the season still ends after week
  10. New tests cover joining a club after a midweek match and upgrading an
  old save on a Monday and on a Friday. Tests for joining mid-season and
  upgrading v2 saves now count two rounds a week.
- `SKIP_FIREFOX=1 node tests/browser.cjs` (Chromium): all passed with no
  console errors. The Football Striker check now sleeps to Tuesday, plays the
  midweek match at the stadium (the week stays 1 of 10), sleeps to Saturday
  and plays that match, then reloads the save and loads the save code.
- `SKIP_FIREFOX=1 node tests/focus-browser.cjs` and
  `node tests/input-browser.cjs`: passed. Firefox is not installed in this
  container.
- A scripted week on a debug build, not committed: sleeping through Wednesday
  plays the midweek match without you ("The team played without you on
  Wednesday", form −15); Saturday's match starts as the weekend match and moves
  to week 2; the next Tuesday's match starts as midweek and keeps week 2.
  Screenshots of the calendar, the league screen, the match intro and the
  phone's news were checked by eye. No page errors.

**Not verified:** how two matches a week feel over a whole season by hand, on
a phone, Safari, Firefox and physical devices.

## Football Striker side jobs and games (2026-12-15, later)

**Changes:** `football-striker/minigames.js` (new), `game.js`, `logic.js`,
`phone.js`, `art.js` and `drills.js`.
- Five side jobs in every city: a runaway dog, a lost tourist, a selfie tour,
  the run club and a sticker hunt.
- Four side games: keepy-uppy, the crossbar challenge, football tennis and
  quiz night at the café.
- An Activities app on the phone that lists and tracks them.
- New career fields `life.games`, `life.stickers` and `life.runs`.

Docs: D29. Asset token `2026-12-15.3`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 39 passed. New tests cover side-game
  stat rises, half XP on repeat plays and migrating old saves; a clean
  keepy-uppy touch and a drop; crossbar, post, net and miss scoring; and
  football tennis's two-bounce and not-over faults, a touch that clears the
  net and the gold medal.
- `SKIP_FIREFOX=1 node tests/browser.cjs` (Chromium): all passed with no
  console errors.
- `SKIP_FIREFOX=1 node tests/focus-browser.cjs` and
  `node tests/input-browser.cjs`: passed. Firefox is not installed in this
  container.
- A scripted play-through on a debug build, not committed, in Rio, London,
  Tokyo, Dakar and Amsterdam: every new NPC stands on walkable ground and
  opens its dialog. The tourist, the selfie tour (three of three), the run
  club, all five stickers (with the set prize), all four games (stat rise at
  silver, records saved), quiz night's dialog and the Activities app's two
  tabs and tracking work. No page errors.
- Path-following bots, not committed: every run club route finished in 8
  cities × 6 runs, using 57–69% of the time allowed; every dog caught in
  8 × 5 tries, in 5 to 11 seconds.
- Timing bots for the side games, not committed, pressing with errors of 20,
  50 and 70 ms. The medals they earn are in D29.
- Screenshots, not committed: the three side games on each backdrop, the
  dog, the tourist, the run, the phone app and the world markers. Checked by
  eye.

**Not verified:** how the games feel by hand on a phone, Safari, Firefox and
physical devices. Balance was checked against scripted players only.

## Football Striker goalkeepers (2026-12-15)

**Changes:** `football-striker/matchplay.js`, `art.js` and `drills.js`.
- Match keepers: a jointed body with set, shuffle, ballistic dives, jumps,
  claims, smothers, landing and getting up. Saves happen where the ball meets
  the body, with catches, parries and tips over the bar.
- The ball's predicted path now includes bounces (used by keepers and
  receivers).
- Keepers hold, throw and punt the ball, and kick goal kicks.
- The shooting drill's keeper dives along an arc, lands and gets up, and the
  ball is caught, parried, tipped over or drops into the net.

Docs: D28. Asset token `2026-12-15.2`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 35 passed. This includes the shooting
  drill's corner, save, skied and chip cases.
- `SKIP_FIREFOX=1 node tests/browser.cjs` (Chromium): all passed with no
  console errors.
- `SKIP_FIREFOX=1 node tests/focus-browser.cjs` and
  `node tests/input-browser.cjs`: passed. Firefox is not installed in this
  container.
- Headless match simulations, not committed: 180 whole matches per row, as a
  passive midfielder, a passive striker and an active striker, before and
  after. The results are in D28.
- A headless shot lab, not committed: 30 set shots from three angles at the
  keeper, and a per-shot log of where goals passed the keeper's body. These
  were used to tune reaction, reach and the dive.
- The own-goal check from D27, rerun: none in 189 claims.
- Scripted contact sheets, not committed: match dives (low and high, towards
  and away from the camera), a catch and hold, a punt, and four drill shots.
  Checked by eye. No page errors.
- Headless timing, not committed: 1.2 to 1.8 ms a frame during dives, and
  about 0.4 ms to paint a new pose. Two frames of about 30 ms were the pixel
  font drawing "Saved!" for the first time, which predates this change.

**Not verified:** how saves feel by hand on a phone, Safari, Firefox and
physical devices. Balance was checked against scripted players only.

## Football Striker bigger matches (2026-12-15)

**Changes:** `football-striker/matchplay.js` only.
- A 1320 × 840 pitch, marked to scale, with a bigger stadium and radar.
- 225-second halves.
- AI ranges and pass speeds scaled to the pitch; everyone about 10% faster.
- A keeper's kick from behind his own line is no longer an own goal.

Docs: D27. Asset token `2026-12-15.1`. The claude.ai page was updated.

**Checks:**
- `node --test tests/logic.test.cjs`: 35 passed. This includes match
  dribbling, which runs on the bigger pitch.
- `SKIP_FIREFOX=1 node tests/browser.cjs` (Chromium): all passed with no
  console errors. This includes kick-off, moving, shooting with K and passing
  to the ringed teammate.
- `SKIP_FIREFOX=1 node tests/focus-browser.cjs` and
  `node tests/input-browser.cjs`: passed. Firefox is not installed in this
  container.
- Headless match simulations, not committed: 50 whole matches per row with a
  passive and an active scripted player, as a striker, midfielder and
  centre-back, before and after. The results are in D27.
- A headless own-goal check, not committed: the striker carries the ball into
  the net and the keeper claims it. There were 123 own goals in 197 claims
  before the fix and none after.
- Scripted screenshots, not committed: the whole stadium, play by day, and
  play under floodlights, before and after. Checked by eye: the markings, the
  goals, the boards, the crowd and the radar. No page errors.
- Headless timing, not committed: about 1.3 ms a frame, and 90 to 100 ms to
  build the stadium at kick-off.

**Not verified:** how matches feel by hand on a phone, Safari, Firefox and
physical devices. Balance was checked against scripted players only.
