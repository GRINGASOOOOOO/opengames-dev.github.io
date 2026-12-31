# Adding and maintaining games

Read [the decision record](DECISIONS.md) for why the collection works this way.
This guide documents the current implementation contracts and the steps for
adding a game. [README.md](../README.md) contains runnable setup commands;
[TESTING.md](../TESTING.md) records evidence rather than future requirements.

## Choose the smallest suitable starting point

| Need | Reference |
| --- | --- |
| Canvas board with discrete moves | [Labyrinth HTML](../labyrinth/index.html), [game](../labyrinth/game.js), [pure logic](../labyrinth/logic.js) |
| Continuous simulation with collision and score | [Snake game](../snake/game.js), [pure logic](../snake/logic.js) |
| Accessible DOM grid, selection, rectangular sizing | [Memory HTML](../memory/index.html), [game](../memory/game.js), [styles](../memory/style.css) |
| Timed direct targets and pointer/keyboard actions | [Whac-A-Mole game](../whac-a-mole/game.js), [styles](../whac-a-mole/style.css) |
| Real-time physics, one-button input, hover-until-first-action start | [Flap game](../flap/game.js), [pure logic](../flap/logic.js) |
| Rectangular canvas, extra on-screen buttons, held vs. repeated input | [Blocks game](../blocks/game.js), [pure logic](../blocks/logic.js), [layout](../blocks/style.css) |
| True 640×360 pixel buffer with a bitmap font, in-canvas menus and keyboard focus, saved progress, several mini-games, a scrolling tile world, pannable skill trees, shops, an in-game phone and a playable top-down match with AI and multi-touch controls | [Football Striker game](../football-striker/game.js), [world](../football-striker/world.js), [country looks](../football-striker/cityart.js), [drills](../football-striker/drills.js), [side games](../football-striker/minigames.js), [rules and data](../football-striker/logic.js), [personality and playstyles](../football-striker/persona.js), [legends' specialties](../football-striker/legends.js), [playstyle icons](../football-striker/psicons.js), [special-shot cinematics](../football-striker/cinematics.js), [goal celebrations](../football-striker/celebrate.js), [real managers and players](../football-striker/people.js), [the manager's talk](../football-striker/manager.js), [the office screen](../football-striker/office.js), [art](../football-striker/art.js) |

Create a lowercase hyphenated directory with index.html and game.js. Add style.css
only for game-specific drawing/layout and logic.js when useful for rule tests.
Game scripts use an IIFE to keep state private. Pure logic files expose a named
browser binding and conditional `module.exports` for Node tests; no bundler is
needed. Keep random generation injectable in rule functions for seeded tests.
There is no automatic game registry, routing layer, or shared game-state engine.

## Page and shared-helper contract

Copy an existing entry page and adapt its game-specific content. Load
`../shared/style.css`, then optional local style.css. Deferred script order is
`audio.js`, `ui.js`, `input.js` from shared/, optional local logic.js, then game.js.
Keep viewport-fit=cover, metadata, shared favicon, skip link, and noscript text.
Use relative paths for runtime assets and navigation.

Every local stylesheet and script URL carries one release token, currently
`?v=2026-12-31.3`, on every page (homepage and source page included). When any
runtime CSS/JS file changes, replace the token on all pages. Otherwise a browser
or GitHub Pages cache can pair a new game file with an old shared helper; this
happened during Blocks development and broke its drawing. The browser suite
fails on missing or mixed tokens. Query strings are ignored for `file://`.

The shell has this structure (omit the D-pad when it does not fit the game):

```text
body.game-page[data-game="unique-slug"]
  .skip-link → #main
  header.game-header → back link + h1
  main#main.game-main
    .game-layout
      .play-area
        #board.board                 canvas or DOM grid
        #overlay.overlay             sibling of board, initially hidden
          #overlay-title
          #overlay-message
          button#overlay-action
      .stats                         game-specific stat IDs
      .game-toolbar
        .primary-controls → #pause, #restart
        .view-controls
          details#settings.game-settings
            summary.icon-button
            .settings-content
              [data-difficulty="easy|normal|hard"] buttons
              button#sound
              #control-hint.control-hint
          button#fullscreen.icon-button
      .dpad → [data-direction="up|down|left|right"] buttons (optional)
    #announcement.sr-only[role="status"][aria-live="polite"]
```

Preserve these IDs/classes: shared JS queries them directly and does not mount
or generate the shell. Copy the summary/fullscreen SVGs and accessible labels
from an existing page. Set the overlay's aria-labelledby and the board's
aria-label/aria-describedby. Canvas needs tabindex=0 and meaningful fallback
text. DOM targets should be real buttons with a single selected tab stop and
arrow navigation, following Memory/Mole. Decorative SVGs use aria-hidden=true.

### UI (`window.OG` in shared/ui.js)

| API | Contract |
| --- | --- |
| `OG.createUI({ restart, togglePause })` | Create once after the DOM exists. Reads the game slug and saved difficulty; binds shell controls. It does not initialize game state or run a clock. |
| `ui.difficulty` | Read-only getter: easy, normal, or hard. Invalid saved strings fall back to normal. |
| `restart(true)` callback | Shared Restart and difficulty selection request immediate play. Puzzle callbacks may ignore the argument. Cancel prior work and reset board, timers, score, selection, overlay, and pause state. Call initial `restart()` only after helpers and targets are initialized. |
| `togglePause()` callback | Game owns the paused state; ignore where inapplicable (e.g. completed game). Always synchronize changes with `ui.setPaused(paused)`. |
| `ui.showOverlay(title, message, label, callback, focus = true)` | Makes board inert, displays result/pause/start, announces it, and normally focuses its action. Pass false for initial Ready states when appropriate. |
| `ui.hideOverlay()` | Hides overlay, clears board inertness, and restores board/target focus if focus was on the overlay. |
| `ui.setPaused(value)` | Updates the helper's pause state and button text/aria-pressed. Does not pause simulation by itself. Settings restoration depends on this state being accurate. |
| `ui.announce(message)` | Updates the polite status region. Use meaningful state changes, not frame-by-frame announcements. |
| `OG.storage.get(key, fallback)` / `.set(key, value)` | Adds `opengames:` prefix. Get returns stored string or fallback; set stringifies. Handles denied storage. Validate numeric values in the game. |
| `OG.formatTime(seconds)` | Nonnegative whole minutes:seconds. Convert millisecond timers before calling. |
| `OG.canvasView(canvas, draw)` | Callback receives `(context, width, height)` in CSS pixels; square boards may use width alone. Resizes the backing buffer to the displayed box × DPR and observes layout; returned `.draw()` requests a redraw. Guard draw before game state is initialized. | Football Striker instead keeps a fixed 640×360 buffer and scales it with CSS (D16).
| `OG.reducedMotion.matches` | Live media-query state for JS animation; suppress decorative interpolation/pulses when true. |

Current storage keys are `opengames:sound`, `opengames:<slug>:difficulty`,
`opengames:<slug>:best:<difficulty>` where a best score exists, and
`opengames:football-striker:career` (a validated JSON career, version 3 with
upgrade paths from versions 1 and 2; see D14–D16; `validate` also fills in
and repairs the `persona` field for saves from before D36, refunds the PP
of playstyles retired in D37, and adds the D41 fields: `injury`, `ban`,
`awards`, the season's league goals, cards and match log, and the league's
`scorers`, and D42's `legends` {prog, open, active, xp, seen}, with older
saves' title, final and continental counts taken from their trophies; D43
adds no field: unlocks in the legends' trees are `unlocked` ids, and their
items, boots and celebrations go in `life.owned`, `boots` and `look`; D45
adds `settings` {celebrate: full, short or off}, filled in for older saves,
and `validate` resets a celebration the career no longer has; D46 adds
`office` {club, trust, log, asked, promise, plan, target, pitch, signings,
listed, captain}, made on the first visit to the manager's office and reset
for a broken save, and D47 adds the optional office fields `ctx` (this
week's talk: topic, who it was about, what "yes" and "no" mean) and `dream`
(a club id), both ignored when malformed; D48 adds no field: `validate`
renames an older save's pro-league `scorers` to the clubs' real players from
`people.js`, keeping their goals; D49 adds `wcq` (World Cup qualifying:
{year, nation, host} plus, when not a host, {group (4 nation ids, yours
first), res (3 matchdays), poOpp, playoff}), `wc` (the tournament: {year,
season, hosts, teams (48), groups (12 × 4), gres, ko (6 rounds of {name,
ties, res}), day (0–8), squad, ban, boot, stats, winner, third, awards}) and
`gala` (the Ballon d'Or night: {season, year, list (30 nominees, `me` on
yours), place, seen, speech}), each set to null when malformed, and renames
"World Player of the Year" awards to "Ballon d'Or"), plus
`opengames:football-striker:career-backup` (the career last replaced by a new
career or a loaded save code) and `opengames:football-striker:career-unreadable`
(a save this version could not read, kept untouched; see D18). Football
Striker's save codes are its career JSON, deflate-compressed where the browser
has `CompressionStream` and base64-encoded, after a `FSZ1:` (or plain `FS1:`)
marker; decoding accepts either, with or without the title line, or raw save
JSON, and always goes through `StrikerLogic.validate`. Each real change to
the career also stamps `savedAt` and fires a `football-striker:saved` window
event with the saved JSON; a host can answer with `football-striker:load`
(`{ json }`, taken only when newer and on the title or creation screen) and
report its state with `football-striker:cloud` (`checking`, `on`, `saving`,
`saved`, `off`). Only the claude.ai build (`tools/build-single-file.py
--claude`, see D20) listens. That build also adds `window.StrikerOfficeBrain`
(D47, `tools/claude-manager-brain.js`): `state` (`checking`, `ready`, `off`),
`on`, `usable()`, `toggle()` and `ask(career, history, { onText, onDecision,
signal })`, which the office uses for typed questions when it is usable;
`football-striker:brain` in `localStorage` keeps the player's choice. Football
Striker's music list (D53) keeps the player's own audio files, outside the
career and its save codes, in the IndexedDB database
`opengames-football-striker-music` (store `songs`, keyed by `id`: a song of
the list's id such as `pain`, an added song's `own:…` id, or `_settings` with
`volume` 0–1); a record without a blob, or for a song no longer on the list, is
skipped. Where IndexedDB is denied the files last until the page closes. Helpers do not
save game sessions.

Football Striker's real people (D48) live in `football-striker/people.js`,
loaded before `logic.js` (node: `require('./people.js')`) as `StrikerPeople`
and re-exported as `StrikerLogic.PEOPLE`: `CLUB[id]` is `{ manager: { name,
born, since, style } | null, players: [{ name, pos, born, key }] }` for every
first-team club, `club(id)`, `players(id)` (three, in order: the first two
are the club's scorers), `player(name)` (with `club`), `keyOf(p)` and
`AS_OF`. `born` 0 means unknown: `StrikerLogic.ageIn(born, season)` then
returns null and screens show no age; `yearOf(season)` is 2025 + season.
Read the league's scorers through `leagueScorers(career)` (copies; your
club's rows replaced by `clubScorers(career)` team-mates, marked `mate`),
not `career.league.scorers`. A live match's result passes
`theirs` (the other side's scorers' full names, from `m.out.theirs`) to
`finishMatch`, which credits those goals to the named rows first. Your
team-mates and the academies' U18 scorers stay invented.

The World Cup and the Ballon d'Or (D49): `StrikerLogic.NATIONS` (64 nations
{id, name, region, nat, kit}) and `NATION[id]`; `summerOf(season)` (2026 +
season), `isWcSummer`, `wcCycle(season)` ({year, qual}), `wcHosts(year)`,
`hostNames(year)`; `wcQual(career)` makes or returns `career.wcq` in a
qualifying season (null otherwise), `wcqStatus(q)` {done, place, qualified,
table, playoff}; `intlFixture` returns qualifiers with `wcq: {round}` and a
`label`, and `planMatch` passes `wc`, `wcq` and `label` on. `summer(career)`
(null until the season's last week has passed) makes the World Cup in its
summer and the Ballon d'Or night after it: {wc, wcLeft, gala, galaLeft}.
`wcFixture(career)` is your nation's next match (null when out or done);
play it through `planMatch`/`finishMatch` (result `wc`: {text, progress,
score, pens, out, prize}) or let it pass with `wcPlayDay(career, null)` or
`wcSimulate(career, toEnd)`. `ballon(career)` computes the night once a
season; `ballonSpeech(career, id)` (ids in `SPEECHES`) only for a winner.
`summer.js` (`StrikerSummer(S)`, loaded after `office.js` and before
`game.js`) draws the `worldcup` and `gala` screens; `game.js` gives it
`S.startWcMatch(fx)`.

Crossing in matches (D50): `StrikerMatch.cross(m)` plays the human's cross
(true when played) and `StrikerMatch.canCross(m)` says whether it can be
(live, your ball, no penalty pending, in the other half); `game.js` calls
`cross` for the L and C keys and the `m-cross` touch button does the same.
A cross in flight carries `ball.cross` ({kind: 'whip' or 'low', q}),
cleared when anyone takes the ball or kicks it; `m.crossPlan` is the
preview drawn while you have the ball; `m.out.crosses` and
`m.out.crossHits` count crosses and first-time finishes from them (not
saved). `StrikerMatch.GOAL` (48, half the goal's width) and `BAR` (30, the
crossbar's height) set the match goal (D52); anything that aims at, draws or
judges the goal reads them.

Music (D53): `music.js` (`StrikerMusic`, loaded before `phone.js`) is the
music list and its player; the game ships no recordings. `StrikerMusic.SONGS`
is the list ({id, title, artist, album, year, q}); the page-wide player
(`StrikerMusic.create(deps)` for tests, with `store`, `makeAudio`, `url`,
`free` and `open` stand-ins) has `list()`, `setFile(id or null, file)`,
`remove`, `play`, `pause`, `toggle`, `next`, `prev`, `setVolume`, `progress`,
`find(id)` (a YouTube search in a new tab), `pick(id or null)` (a file picker)
and `gesture(fn)`, which runs `fn` at once for a mouse or key and on the
following click for a touch, as browsers want for file pickers, new tabs and
first sounds. The phone's `music` app draws it. Choose a unique slug and document any new persisted key,
default, validation, and reset behavior. Never rely on storage for core play.

Settings/fullscreen lifecycle is owned by createUI. Do not add competing
Escape/fullscreen listeners or directly toggle settings.open from game code.
The settings helper uses the pause flag and overlay visibility to decide whether
to resume. Inertness only blocks DOM interaction; game callbacks still need
state guards for global keyboard and gamepad input.

### Input (`window.OGInput` in shared/input.js)

`OGInput.bind({ surface, direction, action, pause, restart, hold = false,
swipe = true })` binds once per page. Direction receives up/down/left/right and
a second `repeat` boolean: true for held-key repeats, held on-screen button
repeats, and held gamepad repeats. Blocks uses it so held ↑ rotates once while
held ←/→/↓ keep moving.
Action/start/replay behavior is game-owned; the helper does not know game state.

- Arrows/WASD map to direction; Space/Enter to action outside native interactive
  controls; Escape to pause after the UI's capture handler; R to restart.
- Modifier shortcuts, form editing, and settings keyboard interactions are
  excluded. Custom game keyboard handlers must also respect these contexts.
- Optional `[data-direction]` buttons support pointer capture and keyboard click.
  `hold: true` permits repeats; Labyrinth uses it, Snake uses queued turns.
- Directional swipes use a 20 CSS-pixel threshold. Use `swipe: false` for direct
  target games; those games attach pointer/keyboard handlers themselves.
- Gamepad polling is enabled when a direction callback exists. The first pad's
  D-pad/left stick maps to direction (0.45 axis threshold), A to action, Start
  to pause. Actions are edge-triggered; hold controls movement repeat. Hidden
  pages and open settings suppress gamepad actions. Optional API failure must
  not break other inputs.

For pointerdown-based actions, avoid processing the same pointer again through
click. The existing DOM games accept click when `event.detail === 0` for keyboard
activation. Keep touch-action restrictions on the board/controls, not the whole
site. Do not disable browser zoom in viewport metadata.

### Audio (`window.OGAudio` in shared/audio.js)

Use `OGAudio.play(name)` with move, flip, hit, eat, success, or failure. Unknown
names currently fall back to flip. `.enabled` and `.toggle()` are used by the
shared settings UI. Audio unlocks on player pointer/key gestures. Keep feedback
short, optional, and paired with visible state. Adding an effect belongs in the
shared helper only if it is useful; document any new audio assets and provenance.

## Lifecycle and rules

Explicitly identify ready, playing, paused, and completed states applicable to
the game. Guard actions before mutating state. Keep scoring, collisions, and
completion separate from visual interpolation. Stop loops on pause/completion
and cancel previous frame handles on restart so replay cannot multiply timers.

Use elapsed timestamps for real-time behavior and fixed simulation steps where
needed (Snake is the reference). On resume, reset the frame timestamp so absence
does not become catch-up time. Use remaining active-play time for delayed actions
such as a mismatched pair; wall-clock setTimeout must not resolve gameplay while
paused. Handle visibilitychange and window blur in the game: shared createUI
does not install the game's background-pause handlers. Require deliberate resume.

Test terminal input, rapid actions, restart while paused, difficulty changes
mid-action, and repeated replay. Initialization must leave an immediately usable
board or a single in-board Play action. No mandatory tutorial or setup sequence.

## Design implementation

[shared/style.css](../shared/style.css) owns common tokens, shell, buttons,
settings, fullscreen, and reduced motion. Root [style.css](../style.css) owns
homepage/source layouts. Keep per-game selectors scoped to a board class or
body[data-game]; do not accidentally alter another game's shell.

| Token / convention | Current value |
| --- | --- |
| Paper / ink / muted / line | #f8f7f2 / #252921 / #65685e / #dedfd4 |
| Brand orange and focus outline | #bd411c; 3px visible outline with offset |
| Default (Labyrinth) accent / tint | #416149 / #e4ecdf |
| Snake accent / tint | #3c6045 / #e3eddf |
| Memory accent / tint | #785783 / #eee3f0 |
| Whac-A-Mole accent / tint | #92542b / #f2e4ce |
| Flap accent / tint | #3f6377 / #e1eaee |
| Blocks accent / tint | #50557a / #e6e6ef |
| Football Striker accent / tint | #2f6b5e / #dfece8 |
| Main font stack | Trebuchet MS, Segoe UI, sans-serif |
| Small editorial labels | Courier New, monospace; homepage/source only where appropriate |
| Controls | 44px minimum target height; icon/D-pad buttons 44×44px |
| Surface treatment | Restrained 9–12px radii, thin borders, minimal shadow except popovers |

New games may add a harmonious accent/tint and readable board colors. Check
contrast, keyboard focus, selected/disabled states, and distinguish critical
states by shape, text, or symbols as well as color. Small stat labels are the
existing baseline, not proof of an accessibility audit. Keep instructional text
inside settings and only essential stats visible. Use concise status/result copy.
Animations should acknowledge actions without delaying the next one. Shared CSS
reduces transition/animation duration; canvas animations need the JS check too.

The shell switches to a 160px side panel at >=700px width or >=540px landscape.
Board size is constrained by both viewport dimensions, with a 900px normal and
1000px focused outer-size cap. Short landscape has special spacing/popover
height rules. CSS focus mode accounts for dynamic viewport height and safe-area
insets; never replace it with width-only board sizing.

For rectangular DOM boards, set both the board's aspect-ratio and
`document.body.style.setProperty('--board-ratio', width / height)`, as Memory
does. The variable must be on the body because shared sizing consumes it there.
Rectangular canvases need the same treatment in CSS: Blocks sets
`--board-ratio: .5` and `aspect-ratio: 1 / 2` in its own stylesheet, and
OG.canvasView sizes the buffer from the displayed box. A tall board is limited
by height, so Blocks also reserves room for its control row on phones and uses
the side-panel focus layout on portrait screens at least 600px wide. A new board shape or large stat panel
requires extending layout checks rather than forcing the old square assumption.

## New-game integration checklist

1. Define the mechanic, start/end conditions, scoring, difficulty (if useful),
   controls, and renderer. Record any new decision in DECISIONS.md.
2. Build the game directory from the closest reference; update slug, title,
   description, accessible board name, stat IDs, input hint, and local scripts.
   Preserve shared shell contracts and implement the lifecycle above.
3. Add original art and any scoped styling; set board ratio and accent/tint.
   Keep targets comfortably tappable at the hardest difficulty on small phones.
4. Add a whole-card link and lightweight SVG preview to ../index.html. Update
   preview color, sequential number, collection count, and “Seven”/“07” copy in
   metadata or descriptions to match the actual collection. Do not add a loader
   or runtime registry just to populate a few cards.
5. Add readable GitHub file links to ../source.html using the canonical repo's
   `blob/main/<slug>/...` paths. Update README's game/control/difficulty table,
   introduction, project map as needed, and any changed input claims.
6. Extend the explicit game lists in tests/browser.cjs, tests/focus-browser.cjs,
   and the unavailable-API loop in tests/input-browser.cjs. Update the homepage
   card-count assertion (currently 7). Inspect square-board assumptions, minimum
   board sizes, startup handling, and selectors instead of adding the slug blind.
   Add start-to-finish tests for the new mechanic and applicable input cases.
7. Run the evaluation below, inspect visuals, record actual results/limitations
   in TESTING.md, and update this guide if a shared contract changed. Existing
   games must continue to pass after shared modifications.

## Evaluation and handoff

Use README's commands for `node --test tests/logic.test.cjs` and the three external
Playwright suites. Node's rule tests need Node 18+; browser tooling is documented
for Node 20+. `CHROME_PATH` overrides Chromium's executable; `TEST_URL` overrides
the HTTP origin and should end in `/`. `SKIP_FIREFOX=1` applies to browser/focus
suites; `SKIP_CHROMIUM=1` applies only to the focus suite. The input suite is
Chromium-only. These checks are local scripts, not a configured CI workflow.

| Area | Required evaluation for a new game |
| --- | --- |
| Rules | Win/loss/draw as applicable, legal/illegal moves, boundary conditions, scoring, random-generation invariants, rapid/repeated input. Add deterministic tests when logic warrants them. |
| Lifecycle | First play, pause/resume, immediate restart, difficulty changes during play/pause/result, terminal input, repeated replay, hidden/blurred page and long absence. |
| Layout | 1440×900, 768×1024, 800×600, 390×844, 320×568, 844×390, 568×320; normal and focused mode; hardest/largest board; resize/orientation mid-play. |
| Focus/settings | No page scroll, clipped board, or controls covering targets; open popup stays reachable; preserve prior pause state; native enter/exit and browser Escape; fallback when fullscreen is missing/rejected. |
| Input/accessibility | Natural mouse clicks, taps/swipes as claimed, keyboard-only start-to-finish and visible focus, meaningful names, touch targets >=44×44px, appropriate gamepad, reduced motion, no color-only critical state. |
| Optional APIs | Denied storage, missing/failed audio and gamepad APIs, sound on/off, preference persistence and malformed saved values; play remains available. |
| Rendering/performance | DPR 2 canvas, responsive drawing, smooth animation, no accumulating loops, no console/page errors, no runtime network dependencies; record uncompressed payload including shared files. |
| Distribution | Direct file:// and static HTTP navigation/assets; source/license links; GitHub Pages path compatibility. Verify deployment separately if it is part of the task. |
| Human play | Understand goal within seconds, controls respond predictably, difficulty feels fair, feedback is clear, replay is immediate, art/copy fit the collection. Inspect screenshots and play without forced automation clicks. |

The integration suite uses a controlled clock for gameplay; the focus suite uses
real rendering and fullscreen events. It takes atomic geometry snapshots and
retries read-only checks briefly while layout settles. Do not fake rendering time
or widen tolerances to hide persistent clipping. Headless Firefox may fullscreen
to virtual-monitor dimensions; measure actual innerWidth/innerHeight and retain
separate phone/fallback checks. Existing forced-click helpers test behavior but
cannot establish that a player can reach every control unaided.

Do physical Android/touchscreen playtesting, desktop Chromium and Firefox, and
hardware gamepad testing when support is claimed. Include Safari/iOS when
practical. Record unavailable devices as untested. Layout emulation, synthetic
pads, and muted automation do not establish physical feel, full accessibility,
or audio quality. The original four-game measurements in TESTING.md are dated
historical evidence; remeasure totals when adding assets/games.

For the handoff, state what was added, any changed decision and why, tests run
with browsers/viewports, manual inspection, payload, and unresolved limitations.
Do not invent passes. For documentation-only changes, verify local links and
contracts against source; gameplay suites need not be rerun.
